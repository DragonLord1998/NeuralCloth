"""Cloth that is tight presses into the skin. The fabric's own tension tells how hard: where stretched fabric bends round the body, it
pushes inwards. Elastic, belts, hems and seams press harder than plain fabric, each along its line and as wide as it is. Soft parts give
way more than firm ones, and what is pressed away swells up beside the edge, as flesh keeps its volume. The body the fabric lies on
moves along, so the fabric sinks in and its tension falls until both agree."""

import numpy as np
import torch
from scipy.spatial import cKDTree
from .notions import EASING

NARROW, WIDE = 0.005, 0.017  # metres: how far pressure spreads in the skin, and how far flesh that is pressed away goes
NEIGHBOURS, CLOSE = 56, 19  # points of the skin that feel each other: all within twice WIDE, and those that NARROW reaches
BESIDE = 0.75  # the part of the flesh pressed away that comes out again close by
BROAD = 0.25  # under a wide tight area flesh has nowhere to go: it gives way only by this part
ROOM = 0.4  # so much free skin around is enough to give way fully
FREE = 0.0010  # metres: skin that would go in further than this does not swell
SWELL = 0.0045  # metres: it does not come out further than about this
LESS = 8.0  # flesh goes where it is pressed less: how clearly
GIVE = 1.2e-3  # metres each newton per square metre presses soft flesh in; the simulated fabrics give way far more than real ones, so this makes up for it
LAG = 0.20  # seconds; faster, skin and fabric would shake each other
REST = 2.0  # newton per square metre: how cloth shakes, which presses nothing in
WEIGHT = 2.5  # neither does what it weighs: so many times its weight, spread over where it lies on the skin
NEAR = 0.016  # fabric further away than this presses nothing
HUG = 4.0  # newton per square metre at which fabric lies on the skin itself instead of a safe distance above it
EVERY = 24  # pictures until every point of the fabric has looked for its place on the whole body again


class Press:
    def __init__(self, v, normal, area, soft, device, size, radius):
        """v: the skin; soft: 0 to 1 for every point; size: metres between the points of the fabric; radius: at which distance the
        solver begins to push fabric off the skin"""
        self.dev, self.n, self.radius = device, len(v), radius
        # between its points coarse fabric cuts the corner of a round limb: it has to stay a little above the skin
        self.over = size**2 / 0.4
        self.reach = max(NARROW, 0.4 * size)  # and each of its points pushes for all the fabric around it
        many = min(NEIGHBOURS, self.n - 1)
        far, near = cKDTree(v).query(v, many, distance_upper_bound=2 * WIDE)
        none = near >= self.n
        near[none] = 0
        none |= np.einsum("nkd,nd->nk", normal[near], normal) <= 0.2  # the other side of a thin part

        def shares(size):
            w = np.where(none, 0, np.exp(-0.5 * (np.where(none, 9, far) / size) ** 2)) * area[near]
            return self.on(w / np.maximum(w.sum(1, keepdims=True), 1e-12))

        self.around = torch.tensor(near, dtype=torch.long, device=device)
        self.close = self.around[:, :CLOSE].contiguous()  # the nearest ones come first
        self.narrow, self.wide = shares(NARROW)[:, :CLOSE].contiguous(), shares(WIDE)
        self.area = self.on(np.maximum(area, 1e-7))
        s = np.clip(np.asarray(soft, float), 0, 1)
        self.give, self.most = self.on(GIVE * s), self.on(0.002 + 0.012 * s)
        self.loose = self.on(np.clip(s / 0.4, 0.1, 1))  # skin right on the bone cannot swell
        self.beside = self.loose[self.around] * self.wide
        self.turn, self.weight, self.rest = 0, 0.0, REST
        self.clear()

    def on(self, a):
        return torch.tensor(np.ascontiguousarray(a), dtype=torch.float32, device=self.dev)

    def clear(self):
        self.sink, self.hug, self.load, self.up = (torch.zeros(self.n, device=self.dev) for _ in range(4))
        self.near, self.busy = None, False

    def wear(self, G, feel, grip, firm, mass):
        """the fabric: its triangles, their rest shape, which `Tight` changes in place, and how it resists being stretched.
        grip: for each point how many times the fabric's own tension counts, how stiff in N/m the thing sewn on it is, and how many
        metres it stands out on the inside. firm: how many times stiffer than `feel` each point is, or None"""
        self.weight = 9.81 * float(mass.sum())
        self.f, self.dm, self.size = G["faces"].long(), G["dm_inverse"], G["face_area"]
        self.mu, self.bulk = feel["stretch"], feel["area"] + feel["stretch"]
        g = grip[self.f].mean(1)
        mu = self.mu if firm is None else self.mu * firm[self.f[:, :1]]
        self.own, self.sewn, self.ridge = g[:, :1], g[:, 1:2] / mu, grip[:, 2]
        self.mine = torch.zeros(len(grip), device=self.dev).index_add_(0, self.f.flatten(), self.size.repeat_interleave(3) / 3)
        self.clear()

    def pull(self, x):
        """the force of the stretched fabric on each of its points: the formula of the solver, with the grip of what is sewn on"""
        f, D, dot = self.f, self.dm, lambda a, b: (a * b).sum(1, keepdim=True)
        a, b = x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]
        u, w = a * D[:, :1, 0] + b * D[:, 1:, 0], a * D[:, :1, 1] + b * D[:, 1:, 1]
        c = torch.linalg.cross(u, w)
        r = dot(c, c).clamp_min(1e-12).sqrt()
        k = (self.bulk * (r - 1) - self.mu) / r
        longest = (dot(u, u) + dot(w, w) - 1).clamp_min(1).sqrt()  # nearly, for fabric drawn out one way
        size = self.size[:, None] * (self.own + self.sewn / (1 + EASING * (longest - 1)))
        p, q = size * (self.mu * u + k * torch.linalg.cross(w, c)), size * (self.mu * w + k * torch.linalg.cross(c, u))
        g, h = p * D[:, :1, 0] + q * D[:, :1, 1], p * D[:, 1:, 0] + q * D[:, 1:, 1]
        return torch.zeros_like(x).index_add_(0, f[:, 0], g + h).index_add_(0, f[:, 1], -g).index_add_(0, f[:, 2], -h)

    def follow(self, x, p):
        """the nearest point of the skin for each point of the fabric. It slides, so its neighbours are looked at every time, and the
        whole body for a few"""
        n = len(x)
        if self.near is None or len(self.near) != n:
            self.near = torch.cat([torch.cdist(q, p).argmin(1) for q in x.split(2048)])
            return
        k = torch.arange(self.turn % EVERY, n, EVERY, device=self.dev)
        self.turn += 1
        self.near[k] = torch.cdist(x[k], p).argmin(1)
        j = self.close[self.near]
        self.near = j.gather(1, ((x[:, None] - p[j]) ** 2).sum(2).argmin(1, keepdim=True))[:, 0]

    def spread(self, load, up, x, p):
        """the pressure on the skin, what stands out of the fabric there, and how far off it is kept. Each point of the fabric pushes on all the skin close to it,
        so that nothing jumps when it slides"""
        j = self.close[self.near]
        w = torch.exp(((x[:, None] - p[j]) ** 2).sum(2) / (-2 * self.reach**2)) * self.area[j]
        w = w / w.sum(1).clamp_min(1e-12)[:, None]
        w = torch.stack((w * load[:, None], w * self.ridge[:, None], w * up[:, None], w * (up > 0)[:, None], w), 2).view(-1, 5)
        P, ridge, up, held, all_ = torch.zeros(self.n, 5, device=self.dev).index_add_(0, j.flatten(), w).unbind(1)
        return P / self.area, ridge / all_.clamp_min(0.05), up / held.clamp_min(0.05)

    @staticmethod
    def smear(a, near, share):
        return torch.linalg.vecdot(a[near], share)

    def dent(self, P):
        """how far the skin goes in under the pressure P. Beside it, where nothing presses, the flesh comes out again"""
        w = self.give * (P - self.rest).clamp_min(0)
        s = w * w + FREE**2
        room = torch.linalg.vecdot(s[:, None] / (s[:, None] + (LESS * w * w)[self.around]), self.beside)
        free = self.loose / (1 + (w / FREE) ** 2)
        w = self.smear(self.most * torch.tanh(w / self.most), self.close, self.narrow)
        w = w * (BROAD + (1 - BROAD) * (room / ROOM).clamp_max(1))
        out = free * self.smear(BESIDE * w / room.clamp_min(0.2), self.around, self.wide)
        return w - SWELL * torch.tanh(out / SWELL)

    @torch.no_grad()
    def step(self, x, p, m, dt):
        """x: fabric; p, m: the skin now, without what is pressed in, and which way it looks. Afterwards `sink`: how far each point goes
        in, metres, `hug`: 0 to 1, how closely fabric lies there"""
        self.follow(x, p)
        i = self.near
        r = x - p[i]
        h = (r * m[i]).sum(1)
        on = (h < NEAR) & (h > -0.02 - self.sink[i]) & ((r * r).sum(1) < 0.03**2)
        self.lies = on
        load = (-(self.pull(x) * m[i]).sum(1)).clamp_min(0) * on
        above = h + self.off()[i]  # how high over its surface the solver holds the fabric
        up = (above - self.over).clamp_min(0) * (on & (above < self.radius))
        P, ridge, up = self.spread(load, up, x, p)
        lies = float((self.mine * on).sum())
        self.rest = REST + WEIGHT * self.weight / max(lies, 0.01)
        k, tight = 1 - np.exp(-dt / LAG), ((P - self.rest) / HUG).clamp(0, 1)
        self.sink = self.sink + (self.dent(P) + ridge * tight * self.loose - self.sink) * k
        self.hug = self.hug + (tight - self.hug) * k
        self.up = self.up + (up - self.up) * k
        self.load, self.busy = P, True

    def off(self):
        """how far below the skin the surface lies that the solver may use"""
        return self.sink + self.hug * self.up
