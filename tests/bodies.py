"""Three adults to try clothes on: Alex, somebody much shorter and lighter, and somebody taller and heavier. The two others are made from
Alex: the joints move apart or together, and the flesh around the bones gets thicker or thinner."""

import os
from pathlib import Path
import numpy as np
import nce

HERE = Path(__file__).resolve().parents[1]


def alex_file():
    """from $ALEX, or from the engine if its folder lies beside this one"""
    for p in (os.environ.get("ALEX"), HERE.parent / "NeuralCharacterEngine/examples/alex.glb", HERE / "alex.glb"):
        if p and Path(p).is_file():
            return p
    raise SystemExit("where is alex.glb? Get it from the examples of NeuralCharacterEngine and set ALEX to its path")


def person(tall=1.0, wide=1.0):
    """tall: how much taller than Alex; wide: how much thicker everything is around the bones, on top of that"""
    c = nce.load(alex_file())
    if tall == wide == 1:
        return c
    J, x, child = c.joints, c.points, {}
    for j, p in enumerate(c.parent):
        child.setdefault(int(p), j)
    core = np.zeros_like(x)
    for k in range(c.bones.shape[1]):
        a = J[c.bones[:, k]]
        d = np.array([J[child.get(int(j), int(j))] for j in c.bones[:, k]]) - a
        t = np.clip(((x - a) * d).sum(1) / np.maximum((d * d).sum(1), 1e-9), 0, 1)[:, None]
        core += c.weights[:, k, None] * (a + t * d)
    head = np.isin(c.main(), [c.roles[r] for r in ("neck", "head", "eye_l", "eye_r")])
    w = np.where(head, 1 + (wide - 1) * 0.3, wide)[:, None]
    y = (core + (x - core) * w) * tall
    y[:, 1] -= y[:, 1].min()
    out = nce.Character(
        c.names, list(c.parent), J * tall, y, c.faces, c.bones, c.weights, roles={r: c.names[j] for r, j in c.roles.items()}, parts=c.parts
    )
    out.uv, out.looks = c.uv, c.looks
    return out


PEOPLE = {"Alex": {}, "shorter and lighter": dict(tall=0.89, wide=0.93), "taller and heavier": dict(tall=1.10, wide=1.22)}
