"""What is sewn onto a garment: zips, buttons, belts, straps, elastic, seams. Here is what each of them does to the fabric, how it presses
into the skin, and the small parts one sees: teeth, buttons, leather, buckles."""

import numpy as np
from .areas import Problem

# opens: it can be undone. stiff: how many times harder the fabric folds along it. half: metres to each side it reaches.
# pulls: newtons a metre of its own when it is drawn out. thick: metres it stands out on the inside. times: how many times the
# fabric's own tension counts there. left: how much of the length remains. every: centimetres between two of them.
KINDS = {
    "seam": dict(stiff=4.0, half=0.004, thick=0.0020, times=1.6),
    "stitch": dict(stiff=2.5, half=0.004, thick=0.0015, times=1.5),
    "zip": dict(opens=True, stiff=3.0, colour="#b8b3a6"),
    "buttons": dict(opens=True, stiff=2.0, every=8.0, colour="#efe7d6"),
    "hooks": dict(opens=True, stiff=2.0, every=2.0, colour="#b9bcc2"),
    "slit": dict(cut=True),
    "elastic": dict(stiff=1.5, half=0.010, pulls=48.0, left=0.85, thick=0.0010),
    "drawstring": dict(stiff=1.5, half=0.008, pulls=42.0, left=0.85, thick=0.0010, colour="#f3ead8"),
    "belt": dict(stiff=6.0, half=0.017, pulls=45.0, left=0.94, thick=0.0010, colour="#4e2f1c", metal="#c9ccd2"),
    "strap": dict(stiff=5.0, half=0.013, pulls=45.0, left=0.99, thick=0.0010, colour="#2b2622", metal="#c9ccd2"),
}
HEM = dict(half=0.009, thick=0.0015, times=1.5)  # every open edge is turned in and sewn
EASING = 1.0  # elastic drawn out far pulls hardly harder than drawn out a little


def notion(item):
    """a line of a recipe, with everything filled in that was not said"""
    kind = item.get("kind")
    if kind not in KINDS:
        raise Problem(f"“{kind}” cannot be sewn on. Known: {', '.join(KINDS)}")
    q = {"opens": False, "cut": False, "stiff": 1.0, "half": 0.0, "pulls": 0.0, "left": 1.0, "thick": 0.0, "times": 1.0, **KINDS[kind], "kind": kind}
    if "width" in item:
        q["half"] = float(item["width"]) / 200
    if "draw" in item:  # in percent
        q["left"] = 1 - float(item["draw"]) / 100
        if not 0.4 <= q["left"] <= 1.05:
            raise Problem(f"{kind}: draw is how many percent it is drawn in, 0 to 60")
    q.update({k: item[k] for k in ("colour", "every", "metal") if k in item})
    if kind == "elastic":
        q["pulls"] *= min(1.5, 0.15 / max(1 - q["left"], 0.01))  # what gathers a lot is a soft, long elastic
    q["open"] = float(item.get("open", 0.0))
    return q


def spots(length, every):
    """where the buttons of a line sit: evenly, and close to both ends"""
    edge = min(0.014, every * 0.5)
    n = int(round((length - 2 * edge) / every)) + 1
    return np.linspace(edge, length - edge, n) if n > 1 and length > 3 * edge else np.array([length / 2])


# ---- the parts one sees ----
class Track:
    """a line of points of the fabric; things are placed at a length along it"""

    def __init__(self, x, path, whole=False):
        self.path, self.whole = np.asarray(path), whole
        self.s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x[self.path], axis=0), axis=1))]
        self.long = self.s[-1]

    def at(self, s):
        s = np.asarray(s, float) % self.long if self.whole else np.clip(s, 0, self.long)
        i = np.clip(np.searchsorted(self.s, s, "right") - 1, 0, len(self.path) - 2)
        return self.path[i], self.path[i + 1], (s - self.s[i]) / np.maximum(self.s[i + 1] - self.s[i], 1e-9)


def box(a, b, c, r=0.0):
    """a small block: half its length along the line, across it, and its height above the fabric; r tapers the top"""
    p = np.array([[x * (a - r * z), y * (b - r * z), z * c] for z in (0, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    f = [(4, 5, 6), (4, 6, 7)] + [t for k in range(4) for t in ((k, (k + 1) % 4, 4 + (k + 1) % 4), (k, 4 + (k + 1) % 4, 4 + k))]
    return p, np.array(f)


def disc(r, height, n=12):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    ring = lambda q, z: np.column_stack((q * np.cos(a), q * np.sin(a), np.full(n, z)))
    p = np.concatenate((ring(r, 0), ring(r, height * 0.7), ring(r * 0.78, height), ring(r * 0.6, height * 0.75), [[0, 0, height * 0.75]]))
    i = np.arange(n)
    j = (i + 1) % n
    f = [np.column_stack(q) for k in range(3) for q in ((k * n + i, k * n + j, (k + 1) * n + j), (k * n + i, (k + 1) * n + j, (k + 1) * n + i))]
    return p, np.concatenate((*f, np.column_stack((3 * n + i, 3 * n + j, np.full(n, 4 * n)))))


class Trims:
    """small solid parts that ride on the fabric: every corner knows two neighbouring points of a line and how far it is from them,
    along the line, across it and away from the skin"""

    def __init__(self):
        self.a, self.b, self.w, self.off, self.f, self.parts, self.n, self.slide = [], [], [], [], [], [], 0, []

    def add(self, name, colour, track, s, shape, shift=(0, 0, 0)):
        """the same shape at every length s"""
        s = np.atleast_1d(np.asarray(s, float))
        if not len(s):
            return
        p, f = shape
        a, b, w = (np.repeat(q, len(p)) for q in track.at(s))
        self.put(name, colour, a, b, w, np.tile(p + np.asarray(shift, float), (len(s), 1)), np.concatenate([f + k * len(p) for k in range(len(s))]))

    def put(self, name, colour, a, b, w, off, f):
        first = sum(map(len, self.f))
        self.a.append(a)
        self.b.append(b)
        self.w.append(w)
        self.off.append(off)
        self.f.append(f + self.n)
        self.n += len(a)
        self.parts.append((name, colour, first, first + len(f)))

    def band(self, name, colour, track, half, high):
        """a strip of leather over the fabric"""
        n = max(4, int(np.ceil(track.long / 0.012)))
        s = np.linspace(0, track.long, n, endpoint=not track.whole)
        cross = np.array([[0, -half, 0.0], [0, -half * 0.94, high], [0, half * 0.94, high], [0, half, 0.0]])
        a, b, w = (np.repeat(q, 4) for q in track.at(s))
        i = np.arange(n if track.whole else n - 1)[:, None] * 4 + np.arange(3)
        j = (i + 4) % (4 * n)
        f = np.concatenate((np.stack((i, j, j + 1), -1).reshape(-1, 3), np.stack((i, j + 1, i + 1), -1).reshape(-1, 3)))
        self.put(name, colour, a, b, w, np.tile(cross, (n, 1)), f)

    def ready(self):
        if not self.n:
            return False
        for k in ("a", "b", "w", "off", "f"):
            setattr(self, k, np.concatenate(getattr(self, k)))
        return True

    def without(self, hidden):
        """leaves out what sits on these points of the fabric"""
        stay, parts, n = ~hidden[self.a[self.f]].all(1), [], 0
        for name, colour, a, b in self.parts:
            many = int(stay[a:b].sum())
            if many:
                parts.append((name, colour, n, n + many))
            n += many
        self.f, self.parts = self.f[stay], parts

    def places(self, x, normal):
        """where all corners are now"""
        mix = lambda q: q[self.a] * (1 - self.w[:, None]) + q[self.b] * self.w[:, None]
        long = lambda q: q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-9)
        t = long(x[self.b] - x[self.a])
        n = mix(normal)
        n = long(n - t * (n * t).sum(1, keepdims=True))
        return mix(x) + t * self.off[:, :1] + np.cross(n, t) * self.off[:, 1:2] + n * self.off[:, 2:]


def dress_up(trims, q, x, path, twin, whole, spots_at):
    """the visible parts of one line. path, twin: the points on its two sides, the same if it does not open"""
    a = Track(x, path, whole)
    b = Track(x, twin, whole)
    kind = q["kind"]
    if kind == "zip":
        step = 0.0052
        s = np.arange(step / 2, a.long, step)
        for track, side in ((a, 1), (b, -1)):
            tooth = box(0.0012, 0.0021, 0.0022)
            trims.add("metal", q["colour"], track, s + side * step / 4, tooth, (0, side * 0.0012, 0.0006))
            tape = box(0.5 * step, 0.0035, 0.0006)
            trims.add("cotton", "#2b3038", track, s, tape, (0, side * 0.0065, 0.0004))
    elif kind == "buttons":
        trims.add("horn", q["colour"], a, spots_at * a.long, disc(0.0058, 0.0026), (0, 0.004, 0.001))
    elif kind == "hooks":
        trims.add("metal", q["colour"], a, spots_at * a.long, box(0.0012, 0.005, 0.0012), (0, 0, 0.0008))
    elif kind in ("belt", "strap"):
        trims.band("leather", q["colour"], a, q["half"], 0.0042)
        if kind == "belt" and q["ring"]:
            front = a.s[x[a.path][:, 2].argmax()]
            h, metal = q["half"], q["metal"]
            for part, shift in (
                (box(0.0022, h + 0.005, 0.003), (-0.021, 0, 0.0045)),
                (box(0.0022, h + 0.005, 0.003), (0.021, 0, 0.0045)),
                (box(0.023, 0.0022, 0.003), (0, h + 0.004, 0.0045)),
                (box(0.023, 0.0022, 0.003), (0, -h - 0.004, 0.0045)),
                (box(0.021, 0.0013, 0.002), (0, 0, 0.0065)),
            ):
                trims.add("metal", metal, a, front, part, shift)
        elif kind == "strap":
            for s in (0.012, a.long - 0.012):
                trims.add("metal", q["metal"], a, s, disc(0.0035, 0.002), (0, 0, 0.0045))
    elif kind == "drawstring":
        trims.band("cotton", q["colour"], a, 0.0022, 0.003)
