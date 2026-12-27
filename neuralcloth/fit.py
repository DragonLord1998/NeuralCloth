"""How tight a garment sits. Around limbs and trunk its rest shape gets shorter or longer, lengthwise it stays as it was cut. The new
shape is written into the very tensors the running solver reads: on a graphics card it keeps their addresses, so nothing may be made anew."""

import numpy as np
import torch
from .cut import GAP

LOOSEST, TIGHTEST = -0.15, 0.30  # as a part of what was cut
SPEED = 0.5  # how much of the cut the shape changes in a second, so that nothing jumps

unit = lambda a: torch.nn.functional.normalize(a, dim=-1)
dot = lambda a, b: (a * b).sum(-1, keepdim=True)


class Shape:
    """the rest shape as the solver reads it: two sides of every triangle, and the edges"""

    def __init__(self, geometry):
        self.G = geometry
        r, self.f, self.e = geometry["rest"], geometry["faces"].long(), geometry["edges"].long()
        self.first, self.second = r[self.f[:, 1]] - r[self.f[:, 0]], r[self.f[:, 2]] - r[self.f[:, 0]]
        self.edge = r[self.e[:, 1]] - r[self.e[:, 0]]
        self.firm = 1.0

    def gather(self, pull):
        """elastic and belts shorten it along their line; pull: for each point a direction and how much is left"""

        def short(q, i):
            along = unit(pull[i, :3].sum(1))
            return q - (1 - pull[i, 3].mean(1))[:, None] * dot(q, along) * along

        self.first, self.second, self.edge = short(self.first, self.f), short(self.second, self.f), short(self.edge, self.e)
        self.write(self.first, self.second, self.edge)

    def write(self, a, b, e):
        G, c = self.G, torch.linalg.cross(a, b)
        long, twice = a.norm(dim=1), c.norm(dim=1)
        D = torch.zeros_like(G["dm_inverse"])  # the inverse of ((|a|, a·b / |a|), (0, |a x b| / |a|))
        D[:, 0, 0] = 1 / long
        D[:, 0, 1] = -(a * b).sum(1) / (long * twice)
        D[:, 1, 1] = long / twice
        G["dm_inverse"].copy_(D)
        G["face_area"].copy_(twice / 2 * self.firm)
        G["rest_edge_length"].copy_(e.norm(dim=1))


class Tight:
    """glides to the wanted tightness; one number for each garment, 0.12 for 12 % tighter than cut"""

    def __init__(self, shape, turn, radius, layer, want, many):
        """turn, radius: what `around` gives; layer: for each point the garment it belongs to"""
        self.shape, self.layer = shape, layer
        # it was cut a little away from the skin, to have room when it is put on; it is sewn as if it lay on the skin
        self.less = (GAP / radius).clamp(0, 0.25)
        part = lambda q, i: torch.einsum("nac,nc->na", turn[i].mean(1), q)
        self.parts = [part(q, i) for q, i in ((shape.first, shape.f), (shape.second, shape.f), (shape.edge, shape.e))]
        self.now = torch.zeros(many, device=layer.device)
        self.set(want)
        self.now.copy_(self.to)
        self.set(want)

    def set(self, want):
        """a number for all garments, or one for each"""
        n = len(self.now)
        w = [float(np.clip(v, LOOSEST, TIGHTEST)) for v in (want if isinstance(want, (list, tuple)) else [want] * n)]
        self.to = torch.tensor((w + [0.0] * n)[:n], device=self.now.device)
        self.there = bool(torch.equal(self.to, self.now))

    def step(self, dt):
        if self.there:
            return
        self.now += (self.to - self.now).clamp(-SPEED * dt, SPEED * dt)
        self.there = bool(torch.equal(self.to, self.now))
        self.write()

    def write(self):
        s, less = self.shape, self.less + self.now[self.layer]
        short = lambda q, part, i: q - less[i].mean(1)[:, None] * part
        s.write(short(s.first, self.parts[0], s.f), short(s.second, self.parts[1], s.f), short(s.edge, self.parts[2], s.e))
