"""Water in the fabric: it soaks in, creeps from thread to thread and slowly downwards, makes the fabric heavier, and dries."""

import torch
from .fabrics import fabric

CREEP = 0.6  # how fast it evens out between neighbouring points, parts of the difference in a second
DOWN = 0.25  # and how fast it sinks
DRIPS = 0.7  # above this it drips off
DAMP = 0.3  # fabric that is no wetter than this gives off less and less
DRY = 240.0  # seconds until a thin, soaked fabric is dry in moving air; heavy ones take longer


class Water:
    def __init__(self, cloth):
        self.cloth, m = cloth, cloth.model
        feel = lambda k: cloth.on([fabric(n)[k] for n in cloth.feels])[cloth.layer]
        self.drinks, self.long = feel("drinks"), DRY * feel("weighs") * feel("drinks") / 0.2
        self.dry = m.vertex_mass.clone()
        self.wet = torch.zeros_like(self.dry)  # for every point 0, dry, to 1, soaked
        self.edges = cloth.edges

    def soak(self, how_much, where=None, reach=0.08):
        """where: places in the room, n x 3, that the water reaches; without it all of the fabric. how_much: 0 to 1"""
        a = torch.full_like(self.wet, float(how_much))
        if where is not None:
            far = torch.cdist(self.cloth.x, self.cloth.on(where).view(-1, 3)).amin(1)
            a = a * (1.5 - far / reach).clamp(0, 1)
        self.wet = torch.maximum(self.wet, a.clamp(0, 1))
        self.weigh()

    def step(self, dt):
        if not bool(self.wet.any()):
            return
        w, (i, j) = self.wet, self.edges.T
        have = self.dry * self.drinks  # kilograms that each point can hold
        x = self.cloth.x
        fall = ((x[i, 1] - x[j, 1]) / (x[i] - x[j]).norm(dim=1).clamp_min(1e-6)).clamp(-1, 1)
        same = self.cloth.layer[i] == self.cloth.layer[j]
        go = (CREEP * (w[i] - w[j]) + DOWN * torch.where(fall > 0, w[i], w[j]) * fall) * same * torch.minimum(have[i], have[j]) * dt / 3
        kilos = (w * have).index_add_(0, i, -go).index_add_(0, j, go)
        w = (kilos / have).clamp_min(0)
        w = torch.where(w > DRIPS, w - (w - DRIPS) * min(1.0, 0.4 * dt), w)
        w = w - (w / DAMP).clamp(0.1, 1) * dt / self.long
        self.wet = torch.where(w < 1e-3, torch.zeros_like(w), w.clamp(0, 1))
        self.weigh()

    def weigh(self):
        self.cloth.model.vertex_mass.copy_(self.dry * (1 + self.drinks * self.wet))
