"""Moves sewn garments with the solver NeDO, and catches what a solver cannot know: a hand that nails a sleeve to the hip, a fall that tears
at everything, a zip whose sides lie on top of each other.

    cloth = Cloth(body, posed, sewn, [feel of each garment], device="cpu")
    cloth.step(skin, matrices, dt)      # the skin and the bones at the end of this step
    cloth.x                             # where the fabric is"""

from dataclasses import replace
import numpy as np
import torch
from . import solver as nedo
from .fabrics import blend, material
from .fit import Shape, Tight, around
from .mesh import normals
from .press import Press
from .room import Room
from .touch import Surface, crossed, inside, keep_clear, lift

RADIUS, OWN = 0.009, 0.004  # metres: at which fabric feels the body, and fabric feels fabric
FIRM = 1e4  # N/m with which skin holds off each point of the fabric; much more, and the solver goes wild when legs move fast
ZIP_K, ZIP_OPEN, ZIP_CLOSE = 300.0, 2.0, 1.0  # stitch stiffness in N/m; how much of a zip opens or closes in a second
WAIT, TRIES, BACK = 0.2, 5, 0.15  # a closing zip that hangs for so many seconds tries again, so many times, and goes back by this much more each time
APART = 0.15  # seconds in which the sides of an open zip fall apart; a hard push instead would tear the threads at the slider
FLAT = 0.3  # metres a second at which a gaping closed point is pressed open; faster ones throw the sides apart again
PART, FIN = 250.0, 200.0  # how strongly the sides of an open zip fall apart, and a gaping closed point is pressed open, m/s2
TORN = 2.5  # when many edges are this many times as long as they were cut, the computation has got out of hand
SNAG = 3.4  # an edge this many times as long as it was cut hangs on something
PINCHED = 6.0  # an edge this many times as long as it was cut is held between two parts of the body
CAUGHT = 15.0  # beyond this the whole garment flies apart within a few pictures
FASTEST = 8.0  # m/s; hands reach about 6
SAFE = 0.004  # metres above the skin at which fabric is put back
GROUND = 0.006  # metres the floor lies lower for the solver: it keeps fabric off by RADIUS, which would be visible there
WIDE = 15.0  # metres of floor to each side; it goes along in steps when somebody walks far
JUMP = 0.5  # metres: when the hips go further than this in one step, the character was put somewhere else
STRIDE = 0.02  # metres: on the processor the skin under the clothes goes no further than this in one step, if FINEST allows it
FINEST = 240  # steps a second
LONGER, SETTLED = 3, 0.05  # up to so many times the usual iterations, while each one still lowers the energy by this part
CLING = 25.0  # how fast tight fabric takes on the speed of the skin, parts of it in a second
AIR = 1.2  # kilograms a cubic metre, for wind


class Cloth:
    def __init__(self, body, posed, sewn, feels, device="cpu", hz=None, iterations=None, tight=0.0, press=True):
        """feels: of each garment, how its fabric moves (see fabrics.json); hz, iterations: how finely time is cut, and how long is
        looked for the best place in every step"""
        self.body, self.posed, self.sewn, self.feels, self.dev = body, posed, sewn, feels, torch.device(device)
        card = self.dev.type == "cuda"
        self.hz, self.iterations, self.card = hz or (240 if card else 120), iterations or 5, card
        self.N = nedo.load()
        self.net = nedo.network(self.N, self.dev)
        self.wind, self.room = np.zeros(3), Room(body, self.dev)
        self.press = Press(body.v, body.n, self.skin_area(), body.soft, self.dev, sewn.size, RADIUS) if press else None
        self.build(tight)
        self.reset()

    def skin_area(self):
        b = self.body
        a = np.linalg.norm(np.cross(b.v[b.f[:, 1]] - b.v[b.f[:, 0]], b.v[b.f[:, 2]] - b.v[b.f[:, 0]]), axis=1) / 6
        return np.bincount(b.f.ravel(), np.repeat(a, 3), minlength=len(b.v))

    def on(self, a, kind=torch.float32):
        return torch.tensor(np.ascontiguousarray(a), dtype=kind, device=self.dev)

    # ---- making the model ----
    def build(self, tight):
        S, N, L = self.sewn, self.N, torch.long
        self.start, self.f, self.same = self.on(S.x), self.on(S.f, L), self.on(S.same, L)
        self.layer, self.pair = self.on(S.layer, L), self.on(S.pair, L)
        n = len(S.x)
        self.pair_zip, self.pair_open, self.pair_shut = self.on(S.pair_zip, L), self.on(S.pair_open), self.on(S.pair_shut)
        self.stitch = torch.cat((self.pair, self.pair[:, 1:]), 1)  # one side, the other side twice: a spring between two points
        builder = N.ModelBuilder(self.start, self.f, stitches=(self.stitch, torch.zeros(len(S.pair), device=self.dev)) if len(S.pair) else None)
        G, mass, hinge = builder._build_geometry()
        shape = Shape(G)
        shape.gather(self.on(S.pull))
        limbs = np.einsum("nk,nkc->nc", *(lambda i, w: (w, self.body.limbs[i]))(*self.body.bind(S.x)))
        turn, radius = around(self.body, S.x, normals(S.x, S.f), limbs)
        self.tight = Tight(shape, self.on(turn), self.on(radius), self.layer, tight, len(self.feels))
        hinge = hinge * self.stiffer(G["bending_indices"][:, 2:], n)
        # garments of different fabrics share one material of the solver: what makes each of them different is put into its own points
        both, self.firm = blend(self.feels), None
        if len(set(self.feels)) > 1:
            from .fabrics import fabric

            ratio = lambda k: self.on([fabric(q)[k] / both[k] for q in self.feels])[self.layer]
            self.firm = ratio("stretch")
            hinge, mass = hinge * ratio("fold")[G["bending_indices"][:, 2].long()], mass * ratio("weighs")
            shape.firm = self.firm[shape.f[:, 0]]
        self.tight.write()
        builder._geometry = (G, mass, hinge)
        P = N.PhysicsConfig(
            dt=1 / self.hz,
            damping_rate=0.6,
            body_contact_radius=RADIUS,
            body_contact_stiffness=FIRM,
            cloth_contact_radius=OWN,
            friction_eps=0.05,
        )
        rings = 1 if self.card or S.size > 0.018 else 2  # fine fabric has many neighbours close by: on the processor they are left out to save time
        C = N.SolverConfig(
            iterations=self.iterations,
            cuda_graph=self.card,
            dat=True,
            reuse_contacts=True,
            collision_backend="counting" if self.card else "grid",
            filter_rings=rings,
            query_radius=0.02,
        )
        self.model = builder.build(material(N, both), P, filter_rings=rings)
        b = len(self.body.v)  # the corners of the floor come after the points of the skin
        ground = self.on([[b, b + 2, b + 1], [b, b + 3, b + 2]], L)
        self.solver = N.Solver(
            self.model, self.net, torch.cat((self.posed.f, ground)), config=C, detector=None if self.card else nedo.Finder(self.model)
        )
        if len(S.pair):
            self.stitches = self.stitch.clone()
            none = torch.zeros(0, dtype=L, device=self.dev)
            self.solver.energy = N.StitchEnergy(self.solver.energy, self.stitches, torch.zeros(len(S.pair), device=self.dev), ZIP_K, none, 0.0)
            self.flaps()
        if self.press:
            self.press.wear(G, both, self.on(S.grip), self.firm, mass)
        self.edges = self.model.edges.long()
        self.many_at = (
            torch.zeros(n, device=self.dev).index_add_(0, self.edges.flatten(), torch.ones(self.edges.numel(), device=self.dev)).clamp_min(1)
        )
        i, w = self.body.bind(S.x, reach=0.03)
        self.lies_on, self.lies_by, self.dressed = self.on(i, L), self.on(w), self.on(np.unique(i), L)
        self.own, self.skin = Surface(self.start, self.f), Surface(self.on(self.body.v), self.posed.f)

    def stiffer(self, hinges, n):
        """how many times harder the fabric folds along each of these edges"""
        out = torch.ones(len(hinges), device=self.dev)
        if not len(self.sewn.hard):
            return out
        e, to = np.sort(self.sewn.hard[:, :2].astype(int), 1), np.zeros(n, int)
        to[: len(self.sewn.same)] = self.sewn.same  # both sides of a zip are as stiff
        own = to[hinges.cpu().numpy()]
        own.sort(1)
        code, most = np.unique(e[:, 0] * n + e[:, 1], return_inverse=True)
        value = np.ones(len(code))
        np.maximum.at(value, most.ravel(), self.sewn.hard[:, 2])
        c = own[:, 0] * n + own[:, 1]
        i = np.searchsorted(code, c).clip(max=len(code) - 1)
        return self.on(np.where(code[i] == c, value[i], 1.0))

    # ---- beginnings ----
    def reset(self):
        """back to how it was put on, in the fitting pose"""
        self.state = self.N.State(self.start.clone(), torch.zeros_like(self.start))
        z = self.sewn.zips
        self.zip_to, self.zip_at = [q["open"] for q in z], [q["open"] for q in z]
        self.shutting, self.waited, self.back, self.tries = [False] * len(z), [0.0] * len(z), [0.0] * len(z), [0] * len(z)
        self.was = self.hips = None
        self.carried, self.apart, self.long, self.many, self.wild, self.caught, self.pinched, self.quiet = 0.0, None, 1.0, 0.0, 0, 0, 0, 0.0
        self.loosened, self.rush, self.saved, self.since = 0, False, 0, 0.0
        self.off = torch.zeros(len(self.body.v), device=self.dev)
        if self.press:
            self.press.clear()
        if len(self.sewn.pair):
            self.run_zips(0, True)

    @property
    def x(self):
        return self.state.positions

    def forget(self):
        """the solver goes on from its last map of contacts: it needs a new one when things have been put somewhere else"""
        self.state.collision_snapshot = None
        if graph := self.solver.iteration_graph:
            graph.resident = graph.snapshot_source = None

    def put(self, x, v):
        self.state = self.N.State(x.contiguous(), v.contiguous())
        self.forget()

    # ---- one picture ----
    def step(self, skin, M, dt):
        """skin: its points at the end of this step; M: the matrices of the bones then"""
        m = self.posed.normals(skin)
        self.tight.step(dt)
        self.run_zips(dt)
        if self.press and self.press.busy:
            to = self.press.off()
            self.off = to if float((to - self.off).abs().max()) > 3e-5 else self.off
        target = self.room(skin - m * self.off[:, None], M, dt)
        hips = skin.mean(0)
        if self.was is None:
            self.was = target
        elif float((hips - self.hips).norm()) > JUMP:
            self.elsewhere(target, M)
        self.hips = hips
        n = max(1, round(dt * self.hz))
        if not self.card:  # there a step may be of any length: short ones only while something moves fast
            far = float((target - self.was)[self.dressed].norm(dim=1).max())
            n = max(n, min(int(np.ceil(far / STRIDE)), round(dt * FINEST)))
            self.model.config = replace(self.model.config, dt=dt / n)
        self.steps = n
        way = [self.was + (target - self.was) * ((k + 1) / n) for k in range(n)]
        before = way[-2] if n > 1 else self.was
        speed = (target - before) * (n / dt)
        if not self.carry(M, target, speed, dt):
            on = self.floor(hips)
            way = [torch.cat((b, on)) for b in way]
            C, prev = [], torch.cat((self.was, on))
            for b in way:
                C.append(self.N.Control(prev, b))
                prev = b
            busy = self.rush or self.wind.any() or any(self.zip_at)
            h = min(2, n) if busy else n
            for k in range(0, n, h):
                self.spread(h * dt / n)
                self.fins(h * dt / n)
                self.blow(h * dt / n)
                self.cling(speed, h * dt / n)
                self.solve(C[k : k + h])
                self.brake()
                self.above()
            self.free(target, speed)
            self.measure()
        self.was = target
        self.since += dt
        if (
            self.press and not self.carried and self.since > (0 if self.card else 0.08)
        ):  # skin gives way slowly: on the processor not in every picture
            self.press.step(self.x, skin, m, self.since)
            self.since = 0.0
        self.bared = skin - m * self.press.sink[:, None] if self.press else skin

    def floor(self, hips):
        """the floor under the character as four more points of the skin"""
        x, z = (2 * WIDE / 3 * round(float(hips[k]) / (2 * WIDE / 3)) for k in (0, 2))
        return self.on([[x + a * WIDE, -GROUND, z + b * WIDE] for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])

    def solve(self, controls):
        """on the card a fixed number of iterations, which is what makes it fast; on the processor as many as it takes"""
        S, state = self.solver, self.state
        if self.card:
            return S.step_many(state, controls)
        for c in controls:
            S.prepare(state, c)
            last = np.inf
            for i in range(LONGER * self.iterations):
                late = i >= self.iterations - 2
                r = S.iterate(state, c, compute_energy=late)
                S.accept(state, r)
                if late:
                    now = float(r.energy)
                    if i >= self.iterations - 1 and last - now < SETTLED * abs(now):
                        break
                    last = now
            S.finish(state)

    # ---- zips and buttons ----
    def order(self):
        """when each point opens or closes. Buttons let go one by one, but everything closes point by point: closed all at once, one side
        could come to rest on top of the other"""
        return torch.where(torch.tensor(self.shutting, device=self.dev)[self.pair_zip], self.pair_shut, self.pair_open)

    def run_zips(self, dt, all_at_once=False):
        """a zip opens and closes one stitch after another; open stitches point at themselves and pull nothing"""
        if not len(self.pair) or (not all_at_once and self.zip_at == self.zip_to and not any(self.shutting)):
            return
        for z, (a, b) in enumerate(zip(self.zip_at, self.zip_to)):
            if all_at_once or b > a or b == a and not self.shutting[z]:
                self.shutting[z] = False
                self.zip_at[z] = b if all_at_once else min(b, a + ZIP_OPEN * dt)
                continue
            m = self.pair_zip == z
            if not self.shutting[z]:
                self.shutting[z] = True
                self.waited[z] = self.back[z] = 0.0
                self.tries[z] = 0
                o = m & (self.pair_open < a)
                a = min(max(a, float(self.pair_shut[o].max()) + 1e-4) if o.any() else a, 1 - 1e-4)  # from the last button that is still closed
            if self.back[z] > a:
                self.zip_at[z] = min(self.back[z], a + ZIP_OPEN * dt)
                continue
            self.back[z] = 0.0
            gape = m & (self.pair_shut >= a) & ((self.x[self.pair[:, 0]] - self.x[self.pair[:, 1]]).norm(dim=1) > 0.003)
            far = bool(gape.any())
            self.waited[z] = self.waited[z] + dt if far else 0.0
            if far and self.waited[z] < WAIT and self.tries[z] < TRIES:
                self.zip_at[z] = a
                continue  # not faster than the fabric comes together
            if far and self.tries[z] < TRIES:  # one side rests on the other: open it beyond that point and try again
                self.tries[z] += 1
                self.waited[z] = 0.0
                self.back[z] = min(1 - 1e-4, max(a, float(self.pair_shut[gape].max())) + BACK * self.tries[z])
                self.zip_at[z] = a
                continue
            self.waited[z] = 0.0
            self.zip_at[z] = max(b, a - ZIP_CLOSE * dt)
            self.shutting[z] = a > b  # at the end once more, for the last points
        at = torch.tensor(self.zip_at, device=self.dev, dtype=torch.float32)[self.pair_zip]
        loose = (self.order() < at - 1e-6) | (at >= 1)
        self.stitches.copy_(torch.where(loose[:, None], self.pair[:, :1].expand(-1, 3), self.stitch))

    def flaps(self):
        """for the two sides of every zip: which points lie next to them, so that an open zip can fall apart"""
        n = len(self.start)
        e = torch.cat((self.f[:, [0, 1]], self.f[:, [1, 2]], self.f[:, [2, 0]]))
        e = torch.unique(torch.cat((e, e.flip(1))), dim=0)
        on = torch.zeros(n, dtype=torch.bool, device=self.dev)
        on[self.pair] = True
        e, self.sides = e[on[e[:, 0]] & ~on[e[:, 1]]], []
        for k in (0, 1):
            row = torch.full((n,), -1, device=self.dev)
            row[self.pair[:, k]] = torch.arange(len(self.pair), device=self.dev)
            r = row[e[:, 0]]
            r, c = r[r >= 0], e[r >= 0, 1]
            self.sides.append((r, c, torch.bincount(r, minlength=len(self.pair)).clamp(min=1)[:, None]))
        self.zip_long = self.on([q["long"] for q in self.sewn.zips])[self.pair_zip]

    def spread(self, dt):
        """the two sides of an open zip move apart, more the further they are from the slider"""
        if not len(self.pair) or not any(self.zip_at):
            return
        at = torch.tensor(self.zip_at, device=self.dev, dtype=torch.float32)[self.pair_zip]
        want = ((at - self.order()).clamp(min=0) * self.zip_long * 0.55).clamp(max=0.07)
        x, v = self.x, self.state.velocity
        gap = (x[self.pair[:, 0]] - x[self.pair[:, 1]]).norm(dim=1)
        speed = ((want - gap) / (2 * APART)).clamp_min(0) * (want > 0)  # each side goes half of the way
        for k, (r, c, m) in enumerate(self.sides):
            a = self.pair[:, k]
            d = torch.nn.functional.normalize(torch.zeros_like(x[a]).index_add_(0, r, x[c]) / m - x[a], dim=-1)
            d = d * (speed - (v[a] * d).sum(1)).clamp_min(0).clamp_max(PART * dt)[:, None] * (speed > 0)[:, None]  # only what is missing
            v.index_add_(0, a, d)
            v.index_add_(0, c, d[r] * 0.7)

    def fins(self, dt):
        """where a closed point still gapes, the two sides stand up like a fin with one edge on the other: press them open, so the edges can meet"""
        if not len(self.pair):
            return
        x, v = self.x, self.state.velocity
        g = (x[self.pair[:, 0]] - x[self.pair[:, 1]]).norm(dim=1)
        on = ((self.stitches[:, 1] != self.pair[:, 0]) & (g > 0.002) & (g < 0.02)).to(x.dtype)[:, None]
        if not on.any():
            return
        a, b = (torch.zeros_like(x[self.pair[:, 0]]).index_add_(0, r, x[c]) / m for r, c, m in self.sides)
        d = torch.nn.functional.normalize(a - b, dim=-1) * on
        for (r, c, _), k in zip(self.sides, (1, -1)):
            out = d[r] * k
            v.index_add_(0, c, out * (FLAT - (v[c] * out).sum(1)).clamp_min(0).clamp_max(FIN * dt)[:, None])

    def cling(self, speed, dt):
        """Belts, elastic and snug fabric hold on to the skin. Friction alone is not enough for that here: the simulated fabrics are softer
        than real ones, and press and rub less"""
        if not self.press or self.press.near is None:
            return
        tight = self.press.hug[self.press.near] * self.press.lies
        if tight.any():
            v = self.state.velocity
            v += (speed[self.press.near] - v) * (tight * (1 - np.exp(-CLING * dt)))[:, None]

    def blow(self, dt):
        """wind pushes on every triangle that stands in its way"""
        if not self.wind.any():
            return
        x, v, f = self.x, self.state.velocity, self.f
        w = self.on(self.wind) - v[f].mean(1)
        a = torch.linalg.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]) / 2
        push = AIR / 2 * a * ((w * a).sum(1) / a.norm(dim=1).clamp_min(1e-9))[:, None] * w.norm(dim=1)[:, None]
        by = (push * (dt / 3)).repeat_interleave(3, 0) / self.model.vertex_mass[f.flatten()][:, None]
        v.index_add_(0, f.flatten(), by.clamp(-1, 1))

    def clear(self, x, above):
        """points that are drawn, no closer to the skin than this, so that it never shows through"""
        self.skin.update(self.bared)
        return keep_clear(self.skin, self.on(x), self.on(above)).cpu().numpy().astype(float)

    # ---- the safety net ----
    def lies(self, M):
        """where the fabric would be if it stuck to the skin as it did when it was put on"""
        if not hasattr(self, "still"):
            T, P = self.body.fitting
            M0 = self.posed.matrices(T, P)
            W = torch.zeros(len(self.start), len(M0), device=self.dev)
            j, w = self.posed.bones[self.lies_on], self.posed.weights[self.lies_on] * self.lies_by[..., None]
            W.scatter_add_(1, j.flatten(1), w.flatten(1))
            A = torch.einsum("nj,jab->nab", W, M0)
            self.still, self.still_by = torch.linalg.solve(A[..., :3], (self.start - A[..., 3])[..., None])[..., 0], W
        A = torch.einsum("nj,jab->nab", self.still_by, M)
        return torch.einsum("nab,nb->na", A[..., :3], self.still) + A[..., 3]

    def elsewhere(self, target, M):
        """the character was put somewhere else: the clothes go along"""
        x = self.even(self.lies(M))
        v = torch.zeros_like(x)
        self.skin.update(target)
        lift(self.skin, v, x, v, SAFE, 0.15)
        self.put(x, v)
        self.was = target

    def carry(self, M, target, speed, dt):
        """Thrown over, a body can tear at its clothes harder than they can be computed. Then they stay on it as they were put on, and move
        with it until that is over. True: the fabric has its place for this picture"""
        if not self.carried:
            if not (self.many > 0.1 or self.wild > 1 or not torch.isfinite(self.x).all()):
                return False
            self.quiet, self.apart, self.saved = 0.0, None, self.saved + 1
        self.carried = min(1.0, self.carried + dt / 0.13)
        x, was = self.lies(M), self.x
        if self.apart is None:
            self.apart = (was - x).nan_to_num(posinf=0, neginf=0).clamp(-0.3, 0.3)
        x = self.even(x + self.apart * (1 - self.carried) ** 2)
        v = ((x - was) / dt).nan_to_num(posinf=0, neginf=0).contiguous()
        self.quiet = self.quiet + dt if self.carried == 1.0 else 0.0
        self.skin.update(target)
        lift(self.skin, speed, x, v, SAFE, 0.15)
        x[:, 1].clamp_(min=0)
        self.put(x, v if self.quiet else torch.zeros_like(x))
        # crossings would stay for good once the solver has them: it lets go when there are none, and after a while in any case
        if self.quiet > 0.2 and (self.check()["crossings"] == 0 or self.quiet > 4.0):
            self.carried, self.long, self.many, self.wild = 0.0, 1.0, 0.0, 0
        return True

    def even(self, x):
        """where the legs spread, fabric that moves with them would be drawn out between them: it shares the way out among its threads"""
        e, rest = self.edges, self.model.rest_edge_length
        for _ in range(30):
            d = x[e[:, 1]] - x[e[:, 0]]
            n = d.norm(dim=1)
            on = n > 1.25 * rest
            pull = d * (0.5 * (1 - 1.25 * rest / n.clamp_min(1e-9)) * on)[:, None]
            many = torch.zeros(len(x), device=x.device).index_add_(0, e.flatten(), on.float().repeat_interleave(2)).clamp_min(1)
            x = x + 1.4 * torch.zeros_like(x).index_add_(0, e.flatten(), torch.stack((pull, -pull), 1).view(-1, 3)) / many[:, None]
        return x.contiguous()

    def measure(self):
        """how far the longest thread is drawn out, and how many are. A few that hang on something are let go: at once if they are pinched
        hard, else after a second"""
        ratio = self.model.edge_ratios(self.x)
        self.long, self.many = torch.stack((ratio.max(), (ratio > TORN).float().mean())).nan_to_num(99.0).tolist()
        self.pinched = self.pinched + 1 if self.long > PINCHED else 0
        self.wild = self.wild + 1 if self.long > CAUGHT else 0
        self.caught = self.caught + 1 if self.long > SNAG else 0
        if self.pinched == 2 or self.caught == 30:
            self.caught = 0
            self.loosen(ratio)

    def loosen(self, ratio):
        """a few threads that hang on something: these points go back between their neighbours, unless that runs them through other fabric"""
        x, e = self.x, self.edges
        mine = torch.zeros(len(x), device=x.device)
        mine[e[ratio > SNAG * 0.6].flatten()] = 1
        for _ in range(2):
            mine = mine.scatter_reduce(0, e.flatten(), mine[e.flip(1)].flatten(), "amax")
        y = x.clone()
        for _ in range(12):
            y = torch.where(mine[:, None] > 0, torch.zeros_like(y).index_add_(0, e.flatten(), y[e.flip(1)].reshape(-1, 3)) / self.many_at[:, None], y)
        before, state = self.check()["crossings"], self.state
        y, v = y.contiguous(), (state.velocity * (1 - mine[:, None])).contiguous()
        self.skin.update(self.was)
        lift(self.skin, torch.zeros_like(self.was), y, v, SAFE)  # between its neighbours is not always outside of the body
        self.put(y, v)
        self.loosened += 1
        if self.check()["crossings"] > before:
            self.state = state

    def brake(self):
        """fabric that was caught between arm and body snaps back like a rubber band: no part of it gets faster than this"""
        v = self.state.velocity
        speed = v.norm(dim=1, keepdim=True)
        self.rush = float(speed.max()) > 0.7 * FASTEST
        if self.rush:
            v.mul_((FASTEST / speed.clamp_min(1e-6)).clamp(max=1.0))

    def above(self):
        """nothing falls through the floor, however fast"""
        x, v = self.x, self.state.velocity
        low = x[:, 1] < 0
        if low.any():
            v[low, 1] = v[low, 1].clamp_min(0)
            x[:, 1].clamp_(min=0)

    def free(self, target, speed):
        """fabric that a fast movement has left under the skin comes out again, unless it would then run through other fabric"""
        x, v = self.x, self.state.velocity
        x0, v0 = x.clone(), v.clone()
        self.skin.update(target)
        if not lift(self.skin, speed, x, v, SAFE):
            return
        for _ in range(4):
            self.own.update(x)
            wrong = crossed(self.own, self.edges, self.same)[1] & (x != x0).any(1)
            if not wrong.any():
                return
            x[wrong], v[wrong] = x0[wrong], v0[wrong]
        x.copy_(x0)
        v.copy_(v0)

    # ---- numbers ----
    def check(self):
        """crossings: edges of the fabric that run through it; in_skin: points under the skin; longest: how far the longest edge is drawn out"""
        self.own.update(self.x)
        self.skin.update(getattr(self, "bared", self.was if self.was is not None else self.on(self.body.v)))
        return dict(
            crossings=crossed(self.own, self.edges, self.same)[0],
            in_skin=inside(self.skin, self.x),
            longest=round(float(self.model.edge_ratios(self.x).max()), 3),
            saved=self.saved,
            loosened=self.loosened,
        )
