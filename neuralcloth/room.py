"""Room for fabric between an arm and the trunk, between the legs, between a raised thigh and the belly, and between the body and the floor.

A hand that rests on a thigh, or an arm that hangs beside the ribs, would hold the fabric in between like a vice and tear at it. For the
fabric, and only for the fabric, a limb gets thinner where it comes close to the rest: its points move towards the bone."""

import numpy as np
from scipy.spatial import cKDTree

ARMS = ("upper_arm", "forearm", "hand", "thumb", "index", "middle", "ring", "little")
CLOSE, TOUCH = 0.042, 0.014  # metres between an arm and the rest: here it begins, here it is at its most
LEGS = (0.026, 0.006)  # the same between a leg and the rest
MOST = 0.85  # so much of the way to the bone
QUICK, SLOW = 9.0, 3.0  # how fast a limb gives way and comes back, parts of it in a second
FLOOR = 0.010  # metres: for the fabric nothing of the body is lower than this


def limbs_of(body):
    """for every point of the skin the place on its bone, in the numbers of the file, the bone, and how much it may give way; and the pairs
    of a limb and what it comes close to: (its points, the points of the rest, (where it begins, where it is at its most))"""
    c, J, x = body.c, body.c.joints, body.common
    main = body.bones[np.arange(len(x)), body.weights.argmax(1)]
    role = np.array([body.role[j] for j in main])
    is_ = lambda names, s: np.array([r.startswith(names) and r.endswith(s) for r in role])
    leg = ("thigh", "shin", "foot", "toes")
    arm, left, right = is_(ARMS, "_l") | is_(ARMS, "_r"), is_(leg, "_l"), is_(leg, "_r")
    # a raised thigh meets the belly, and fabric hangs between them
    pairs = ((arm, ~arm, (CLOSE, TOUCH)), (left, ~left & ~arm, LEGS), (right, ~right & ~arm, LEGS))
    sets = [(np.flatnonzero(a), np.flatnonzero(b), k) for a, b, k in pairs]
    child = {}
    for j, p in enumerate(c.parent):
        child.setdefault(int(p), j)
    a, b = J[main], np.array([J[child.get(int(j), int(j))] for j in main])
    d = b - a
    k = np.clip(((x - a) * d).sum(1) / np.maximum((d * d).sum(1), 1e-9), 0, 1)[:, None]
    # the place on the bone next to every point, in the numbers of the file, so that the bones move it
    core = np.einsum("nba,nb->na", c.made[main], a + d * k - J[main]) + c.file_joints[main]
    free = np.ones(len(x))
    for limb, rest, (close, _) in sets:  # the arm pit and the place where the thighs meet belong to both sides
        free[limb] = np.minimum(free[limb], np.clip((cKDTree(body.v[rest]).query(body.v[limb])[0] - 0.010) / close, 0, 1))
    return core, main, free, sets


class Room:
    def __init__(self, body, device):
        import torch

        core, main, self.free, self.sets = limbs_of(body)
        self.core, self.main = torch.tensor(core, dtype=torch.float32, device=device), torch.tensor(main, dtype=torch.long, device=device)
        self.much = np.zeros(len(core))

    def __call__(self, x, M, dt):
        """x: the skin; M: the matrices of the bones"""
        import torch

        p, want = x.cpu().numpy(), np.zeros(len(x))
        for limb, rest, (close, touch) in self.sets:
            lo, hi = p[limb].min(0) - close, p[limb].max(0) + close
            there = rest[((p[rest] > lo) & (p[rest] < hi)).all(1)]
            if len(there):
                far = cKDTree(p[there]).query(p[limb], distance_upper_bound=close)[0]
                want[limb] = np.clip((close - np.minimum(far, close)) / (close - touch), 0, 1) * self.free[limb]
        self.much += np.clip(want - self.much, -SLOW * dt, QUICK * dt)
        if self.much.any():
            A = M[self.main]
            core = torch.einsum("nab,nb->na", A[..., :3], self.core) + A[..., 3]
            x = x + (core - x) * torch.tensor(MOST * self.much, dtype=x.dtype, device=x.device)[:, None]
        else:
            x = x.clone()
        x[:, 1].clamp_(min=FLOOR)
        return x
