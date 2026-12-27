"""Fabrics: how they move and how they look, see fabrics.json.

weighs    kilograms a square metre
stretch   newtons a metre against being drawn out, area the same against changing its area
fold      how hard it folds
on_skin, on_cloth   friction
drinks    how many times its own weight in water it holds when it is soaked
colour, rough, fuzz, thread   its usual colour, roughness 0 to 1, how much its fibres glow at the edge, metres between threads

The numbers for stretching are far smaller than those of real fabric: a real thread hardly gives way at all, and the solver could not
follow it. They are tuned so that each fabric falls and folds as it should."""

import json
from pathlib import Path
import numpy as np
from .areas import Problem

FABRICS = json.loads((Path(__file__).parent / "fabrics.json").read_text())
FEEL = dict(weighs="density", stretch="tri_ke", area="tri_ka", fold="edge_ke", on_skin="friction", on_cloth="cloth_friction")
# more parts of a garment than its fabric; drawn, not simulated
TRIMS = {"metal": dict(rough=0.3, fuzz=0.0, thread=0.0), "horn": dict(rough=0.35, fuzz=0.0, thread=0.0)}


def fabric(name):
    if name not in FABRICS:
        raise Problem(f"“{name}” is no fabric. Known: {', '.join(FABRICS)}")
    return FABRICS[name]


def look(name):
    """how rough and fuzzy it is; of fabrics, and of buttons and buckles"""
    return TRIMS.get(name) or fabric(name)


def blend(names):
    """one material for the solver that lies between those of several garments; how each differs from it is worked into its own points"""
    q = [fabric(n) for n in names]
    return {k: float(np.exp(np.mean([np.log(f[k]) for f in q]))) for k in FEEL}


def material(N, feel):
    return N.Material(**{FEEL[k]: float(v) for k, v in feel.items()})
