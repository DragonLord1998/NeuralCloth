"""Makes the two example movements: sway.motion.json, slow, and wild.motion.json, fast. Both are written down here as angles, and fit every
character. Run: python examples/make_motions.py alex.glb
The character is only needed to put the feet, and in a fall the back, on the floor."""

import sys
from pathlib import Path
import numpy as np
import nce
from nce import Motion
from scipy.spatial.transform import Rotation

FPS = 30
ABOVE = dict(spine="hips", chest="spine", neck="chest", head="neck")
for s in "lr":
    ABOVE |= {f"collar_{s}": "chest", f"upper_arm_{s}": f"collar_{s}", f"forearm_{s}": f"upper_arm_{s}", f"hand_{s}": f"forearm_{s}"}
    ABOVE |= {f"thigh_{s}": "hips", f"shin_{s}": f"thigh_{s}", f"foot_{s}": f"shin_{s}"}
ROLES = ["hips", *ABOVE]


def key(t, *points):
    """a number that glides from one (time, value) to the next"""
    for (a, x), (b, y) in zip(points, points[1:]):
        if t < b:
            k = np.clip((t - a) / (b - a), 0, 1)
            return x + (y - x) * k * k * (3 - 2 * k)
    return points[-1][1]


def make(c, pose, seconds, name):
    """pose(t) -> degrees around x, y and z in which each bone is turned against the one above it, the place of the hips on the floor plan,
    and how high the lowest point is above the floor. Heights are parts of the height of the hips"""
    turns, places = [], []
    for t in np.arange(int(seconds * FPS) + 1) / FPS:
        angles, x, z, high = pose(t)
        T = {}
        for r in ROLES:
            own = Rotation.from_euler("zxy", np.array(angles.get(r, (0, 0, 0)))[[2, 0, 1]], degrees=True)
            T[r] = T[ABOVE[r]] * own if r in ABOVE else own
        turns.append([T[r].as_quat() for r in ROLES])
        R = nce.motion.spread(c, {r: q.as_matrix() for r, q in T.items()})
        low = c.skin(R, c.places(R, np.zeros(3)))[:, 1].min()
        places.append((x, high - low / c.tall, z))
    return Motion(ROLES, turns, places, FPS, name=name, about=dict(licence="CC0 1.0", made="written down as angles"))


def arms(left, right, forward=0, bend=12):
    """degrees below level"""
    return dict(upper_arm_l=(0, -forward, -left), upper_arm_r=(0, forward, right), forearm_l=(0, -bend, 0), forearm_r=(0, bend, 0))


def legs(lift_l=0, bend_l=0, lift_r=0, bend_r=0, apart=4):
    p = dict(thigh_l=(-lift_l, 0, apart), thigh_r=(-lift_r, 0, -apart), shin_l=(bend_l, 0, 0), shin_r=(bend_r, 0, 0))
    return p | dict(foot_l=(lift_l - bend_l, 0, -apart), foot_r=(lift_r - bend_r, 0, apart))


def sway(t):
    side, down = np.sin(t * np.pi / 2) * key(t, (0, 0), (1, 1)), key(t, (0, 74), (3, 74), (4.2, -55), (4.8, -55), (6, 74))
    p = arms(down, down) | legs()
    p |= dict(hips=(0, 8 * side, 2 * side), spine=(3, 8 * side, -5 * side), chest=(0, 10 * side, -5 * side), head=(0, -10 * side, 4 * side))
    return p, 0.04 * side, 0, 0


def wild(t):
    turn = key(t, (0.4, 0), (1.3, 360))
    out = key(t, (0, 74), (0.4, 74), (0.8, 5), (1.2, 5), (1.5, 60), (1.7, 10), (2.1, 60), (2.4, -40), (2.8, 20), (3.4, 40))
    kick = key(t, (1.35, 0), (1.6, 95), (1.85, 0))
    deep = key(t, (1.85, 0), (2.1, 55), (2.25, 0), (2.6, 30), (3.0, 45), (3.4, 25))  # both knees: down, jump, and folding in the fall
    back = key(t, (2.5, 0), (3.05, 84))
    p = arms(out, out, forward=key(t, (1.3, 0), (1.6, 40), (1.9, -20), (2.4, 0))) | legs(deep + kick, 2 * deep + 0.3 * kick, deep, 2 * deep)
    p |= dict(hips=(-back, turn, 0), spine=(0.15 * back, 0, 0), chest=(0.1 * back, 0, 0), head=(0.2 * back, 0, 0))
    return p, 0, key(t, (2.55, 0), (3.05, -0.45)), key(t, (2.2, 0), (2.38, 0.22), (2.56, 0))


if __name__ == "__main__":
    here, c = Path(__file__).parent, nce.load(sys.argv[1])
    make(c, sway, 6, "sway").save(here / "sway.motion.json")
    make(c, wild, 4, "wild").save(here / "wild.motion.json")
