"""Which part of the body a garment covers, told in words that fit every character: "waist", "thigh 40%", "hip - 3 cm".

Everything here is computed in the common pose, where arms point to the sides and legs straight down. Centimetres are meant for a body of
1.70 m and grow or shrink with the character. See docs/recipes.md for all the words."""

import re
import numpy as np

WORDS = re.compile(r"^\s*([a-z ]+?)\s*(?:(\d+(?:\.\d+)?)\s*%)?\s*(?:([+-])\s*(\d+(?:\.\d+)?)\s*cm)?\s*$")
HEIGHTS = ("neck", "shoulder", "armpit", "chest", "waist", "hip", "crotch", "knee", "ankle", "head", "top")
LIMBS = {"upper arm": ("shoulder", "elbow"), "forearm": ("elbow", "wrist"), "thigh": ("crotch", "knee"), "shin": ("knee", "ankle")}
SHOULDER = 17.4  # centimetres from the middle to the joint of the shoulder on somebody 1.70 m tall
FAR = 1.0  # metres; "this rule says nothing here"


class Problem(ValueError):
    """something in a recipe that its writer can change; the text says what"""


def steps(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


class Places:
    """points near the skin: q, where they are in the common pose, and how much of an arm, of the head and of a leg they are"""

    def __init__(self, body, p=None, q=None, limbs=None):
        self.q = body.back(p) if q is None else q
        if limbs is None:
            i, w = body.bind(p)
            if not hasattr(body, "limbs"):
                hand = ("upper_arm", "forearm", "hand", "thumb", "index", "middle", "ring", "little")
                body.limbs = np.stack((body.share(*hand), body.share("neck", "head", "eye"), body.share("thigh", "shin", "foot", "toes")), 1)
            limbs = np.einsum("nk,nkc->nc", w, body.limbs[i])
        self.limbs = limbs

    x = property(lambda s: s.q[:, 0])
    y = property(lambda s: s.q[:, 1])
    z = property(lambda s: s.q[:, 2])
    arm = property(lambda s: s.limbs[:, 0])
    head = property(lambda s: s.limbs[:, 1])

    def __getitem__(self, i):
        return Places(None, q=self.q[i], limbs=self.limbs[i])


class Area:
    """the part of the body that one recipe covers"""

    def __init__(self, body, recipe):
        self.body, self.recipe, self.k = body, recipe, body.k / 100  # centimetres of the recipe -> metres
        self.w = body.shoulder[0] / SHOULDER  # the same for what is measured across the shoulders: they are narrow or broad at any height
        c = recipe.get("covers", {})
        L = body.level
        self.legs = "legs" in c
        self.bottom = self.height(c["legs"] if self.legs else c.get("to", "hip"))
        self.one_tube = not self.legs and self.bottom < L["crotch"] + 3 * self.k  # a skirt, a dress, a long shirt
        self.upper = c.get("from", "neck") == "neck"
        self.top = body.level["neck"] if self.upper else self.height(c["from"])
        if self.top - self.bottom < 6 * self.k:
            raise Problem(f"{recipe.get('name', 'This garment')}: it ends above where it begins")
        self.sleeve = self.along_arm(c["sleeves"]) if c.get("sleeves") else None
        self.hood = bool(c.get("hood"))
        self.neckline = {"shape": "round", "front": 7, "back": 2, "side": 8, "collar": 0, "dip": 0, **recipe.get("neckline", {})}
        self.widens = self.height(c["widens"]) if c.get("widens") else None  # from where on a skirt gets wider, instead of the waist
        self.straps = {"width": 6, "armhole": 3, **recipe.get("straps", {})} if self.sleeve is None else None
        self.ridge()
        self.fullest()

    # ---- words ----
    def read(self, words):
        m = WORDS.match(str(words).lower())
        if not m:
            raise Problem(f"“{words}” is no place on the body")
        name, part, sign, cm = m.groups()
        more = float(cm or 0) * self.k * (-1 if sign == "-" else 1)
        return name, None if part is None else float(part) / 100, more

    def height(self, words):
        name, part, more = self.read(words)
        L = self.body.level
        if name in LIMBS and LIMBS[name][0] in L and name not in ("upper arm", "forearm"):
            a, b = (L[n] for n in LIMBS[name])
            return a + (b - a) * (part or 0) + more
        if name not in HEIGHTS or part is not None:
            raise Problem(f"“{words}” is no height on the body. Known: {', '.join(HEIGHTS)}, thigh 0-100%, shin 0-100%")
        return L[name] + more

    def along_arm(self, words):
        name, part, more = self.read(words)
        at = dict(shoulder=self.body.shoulder[0], elbow=self.body.elbow[0], wrist=self.body.wrist[0])
        if name in ("upper arm", "forearm"):
            a, b = (at[n] for n in LIMBS[name])
            return a + (b - a) * (part or 0) + more
        if name not in at:
            raise Problem(f"“{words}” is no place on an arm. Known: shoulder, elbow, wrist, upper arm 0-100%, forearm 0-100%")
        return at[name] + more

    def ridge(self):
        """how high the shoulder is at every distance from the middle: there front and back meet"""
        b, x = self.body, self.body.common
        on = b.trunk | (b.share("collar") > 0.2)
        self.across = np.linspace(0, b.shoulder[0] * 1.1, 24)
        high = [x[on & (np.abs(np.abs(x[:, 0]) - a) < 0.014 * b.k), 1] for a in self.across]
        self.high = np.array([h.max() if len(h) else np.nan for h in high])
        ok = np.isfinite(self.high)
        self.high = np.minimum(np.interp(self.across, self.across[ok], self.high[ok]), b.level["neck"] + 6 * self.k)
        near = [x[on & (np.abs(np.abs(x[:, 0]) - a) < 0.014 * b.k)] for a in self.across]
        self.ridge_z = float(np.median([p[p[:, 1].argmax(), 2] for p in near[6:18] if len(p)]))

    def fullest(self):
        """how full the chest is, 0 to 1, and from which height on fabric is held by it instead of slipping below it"""
        b, x, k, L = self.body, self.body.common, self.k, self.body.level
        heights = np.arange(L["chest"], L["armpit"] + 4.1 * k, 0.5 * k)
        front = np.array([np.quantile(x[b.trunk & (np.abs(x[:, 1] - y) < 1.2 * k), 2], 0.98) for y in heights])
        recedes = front.max() - front[-1]
        self.full = steps((recedes / k - 4.5) / 4)
        self.held = heights[np.flatnonzero(front > front.max() - 0.25 * recedes)[-1]]

    def hold(self, y):
        """An edge that ends on or below a full chest slides under it and stands off: such an edge is cut higher. Whatever ends well below
        the chest is meant to"""
        on = y > self.body.level["chest"] - 8 * self.k
        return np.where(on, y + np.maximum(self.held - y, 0) * self.full, y)

    def shoulder(self, x):
        return np.interp(np.abs(x), self.across, self.high)

    # ---- the edges, as distances: more than nothing inside of the garment ----
    def neck(self, P):
        n, k = self.neckline, self.k
        side = max(n["side"] * self.w, 1.05 * self.body.throat)
        x, y = np.abs(P.x), P.y
        rest = self.shoulder(side)
        lean = 0.5 * np.minimum(P.z - self.body.middle, 10 * k)  # lower under the chin, but no further down over a full chest
        if n["collar"]:  # up the neck, all the way round
            up = self.body.level["neck"] + (n["collar"] + 1) * k
            return np.where(P.arm > 0.6, FAR, up - y - lean)
        if n["shape"] == "neck":  # a ring round the foot of the neck, higher towards the shoulders, wherever those are
            up = self.body.level["neck"] + (n.get("up", 2) - 0.8) * k
            return np.where(P.arm > 0.6, FAR, up - y - lean + 5 / k / 100 * np.minimum(x, 9 * k) ** 2)
        front = steps((P.z - self.ridge_z) / (3 * k) + 0.5)
        down = np.maximum((n["back"] + (n["front"] - n["back"]) * front) * k, 0.4 * k)
        a, b = x / side, np.maximum(rest - y, 0) / down
        shape = n["shape"]
        if shape not in ("round", "v", "square", "straight"):
            raise Problem(f"“{shape}” is no neckline. Known: round, v, square, straight, neck")
        bend = float(n.get("bend", 2))  # of a round one: 2 is a circle, more is closer to a square, less closer to a V
        if not 1 <= bend <= 8:
            raise Problem("the bend of a neckline is a number from 1, a V, to 8, nearly a square")
        far = a + b if shape == "v" else np.maximum(a, b) if shape == "square" else np.hypot(a, b) if bend == 2 else (a**bend + b**bend) ** (1 / bend)
        if shape == "straight":  # the bodice ends level; straps go over the shoulders
            edge = rest - down
            dip = n["dip"] * k * front * np.exp(-((x / (3 * k)) ** 2))  # lower in the middle of the front
            far = 1 + (edge + (self.hold(edge) - edge) * front - dip - y) / down
        return np.where(P.arm > 0.6, FAR, (far - 1) * np.minimum(side, np.maximum(down, 2 * k)))

    def armhole(self, P):
        """without sleeves the fabric ends in a curve round the arm"""
        s, k, L = self.straps, self.k, self.body.level
        reach = s.get("reach")
        low = float(self.hold(L["armpit"] - s["armhole"] * k))
        inner = (self.neckline["side"] + s["width"]) * self.w
        outer = max(0.9 * self.body.wide, inner + 2 * k)
        x, y = np.abs(P.x), P.y
        high = self.shoulder(inner)
        a, b = np.clip((outer - x) / (outer - inner), 0, None), np.clip((high - y) / (high - low), 0, None)
        s = np.where(y < low, low + FAR - y, np.where(x < inner, FAR, (np.hypot(a, b) - 1) * (outer - inner)))
        s = np.minimum(s, np.where(x < inner, FAR, (0.5 - P.arm) * 0.15))  # and never on the arm itself
        if reach is None:
            return s
        return np.maximum(s, np.minimum(P.z - self.ridge_z - reach * k, (0.3 - P.arm) * 0.3))  # a full chest in front of the arm stays covered

    def strap(self, P):
        """straps over the shoulders above a level bodice"""
        s, n, w = self.straps, self.neckline, self.w
        middle = (n["side"] + s["width"] / 2) * w
        return np.where(P.arm > 0.4, -FAR, s["width"] * w / 2 - np.abs(np.abs(P.x) - middle))

    def face(self, P):
        """the opening of a hood"""
        L, k = self.body.level, self.k
        eyes = L["head"] + 0.35 * (L["top"] - L["head"])
        a, b = P.x / (8.5 * k), (P.y - eyes) / (11.5 * k)
        ahead = (P.z - self.body.middle) / (3 * k) - 1.2
        return np.where(ahead < 0, FAR, (np.hypot(a, b) - 1) * 8.5 * k)

    def cuff(self, P):
        return np.where(P.arm > 0.3, self.sleeve - np.abs(P.x), FAR)

    def __call__(self, P):
        """how far inside of the garment each place is; its edges are where this is 0"""
        s = P.y - self.bottom
        if not self.upper:
            return np.minimum(s, np.where(P.arm > 0.4, -FAR, self.top - P.y))
        if self.hood:
            s = np.minimum(s, self.face(P))
        else:
            s = np.minimum(s, self.neck(P))
        if self.sleeve is not None:
            return np.minimum(s, self.cuff(P))
        s = np.minimum(s, self.armhole(P))
        if self.neckline["shape"] == "straight":
            s = np.maximum(s, np.minimum(self.strap(P), P.y - self.bottom))
        return s

    # ---- how wide it is ----
    def room(self, P):
        """how much further from the skin than it must be, in metres; told in the recipe at some places, and evenly in between"""
        want = self.recipe.get("room", 1.0)
        want = want if isinstance(want, dict) else {"all": want}
        rest, k = float(want.get("all", 1.0)), self.k
        for name in want:
            if name not in ("all", "neck", "chest", "waist", "hip", "hem", "thigh", "knee", "ankle", "sleeves", "cuffs"):
                raise Problem(f"room at “{name}” is not known")
            if not -1 <= float(want[name]) <= 5:
                raise Problem(f"room at “{name}” is told in centimetres, from -1 to 5; wider clothes have a straight cut or a flare")
        L = dict(self.body.level, thigh=self.height("thigh 40%"), hem=self.bottom)
        at = sorted((L[n], float(v)) for n, v in want.items() if n in L)
        r = np.interp(P.y, *zip(*at)) if at else np.full(len(P.q), rest)
        if self.sleeve is not None:
            a, b = float(want.get("sleeves", rest)), float(want.get("cuffs", want.get("sleeves", rest)))
            t = (np.abs(P.x) - self.body.shoulder[0]) / max(self.sleeve - self.body.shoulder[0], 1e-6)
            r = r + (a + (b - a) * np.clip(t, 0, 1) - r) * steps(P.arm * 1.6 - 0.3)
        # on top of the shoulders and at the neck cloth lies on the skin
        lies = steps((P.y - (self.body.level["armpit"] + 2 * k)) / (5 * k)) * (1 - steps(P.arm * 1.6 - 0.3))
        return (r + (np.minimum(r, 0.4) - r) * lies) * k

    # ---- lines on it ----
    def lines(self, item):
        """the lines of one entry of `sewn`, see `line`. `on`: only on the front or on the back; `along`: a way from place to place instead of `at`"""
        on = item.get("on")
        if on not in (None, "front", "back"):
            raise Problem(f"“{on}”: a line can be on the front or on the back")
        if "along" in item:
            return self.way(item["along"], on or "front", item.get("both", False))
        out = self.line(item.get("at", "front"), item.get("from"), item.get("to"))
        if on is None:
            return out
        sign = 1 if on == "front" else -1
        return [(c, lambda P, where=where: where(P) & ((P.z - self.ridge_z) * sign > 0)) for c, where in out]

    def way(self, spots, on, both):
        """from place to place, from the top down: [[cm to the character's left, height], ...]. both: also on the other side"""
        try:
            x = np.array([float(s[0]) for s in spots]) * self.w
            y = np.array([self.bottom - 0.05 if str(s[1]) == "hem" else self.height(s[1]) for s in spots])
        except (TypeError, IndexError, ValueError) as e:
            raise Problem(f"along: every place is [cm from the middle, height], such as [10, \"waist\"]. {e}") from None
        if len(y) < 2 or (np.diff(y) >= 0).any():
            raise Problem("along: name at least two places, from the top down")
        sign = 1 if on == "front" else -1
        there = lambda P: (P.y < y[0]) & (P.y > y[-1]) & ((P.z - self.ridge_z) * sign > 0) & (P.arm < 0.3)
        return [(lambda P, s=s: P.x * s - np.interp(-P.y, -y, x), lambda P, s=s: there(P) & (P.x * s > 0 if both else True)) for s in ((1, -1) if both else (1,))]

    def line(self, words, a=None, b=None):
        """a line on the garment -> [(c, where)]: it runs where c(P) is 0, but only at places for which where(P) is true.
        a, b: from and to which height"""
        k, L, B = self.k, self.body.level, self.body
        high = np.inf if a in (None, "top") else self.height(a)
        low = -np.inf if b in (None, "bottom") else self.height(b)
        between = lambda P: (P.y < high) & (P.y > low)
        name = str(words).lower()
        m = re.match(r"^(front|back)\s*([+-]\s*\d+(?:\.\d+)?)?(?:\s*cm)?$", name)
        if m:
            sign, x = (1, float((m[2] or "0").replace(" ", "")) * k) if m[1] == "front" else (-1, float((m[2] or "0").replace(" ", "")) * k)
            middle = self.ridge_z if x else B.middle
            return [(lambda P: P.x - x, lambda P: between(P) & ((P.z - middle) * sign > 0) & (P.arm < 0.3))]
        if name == "over the shoulders" or name == "braces":
            x = (self.neckline["side"] + (self.straps["width"] / 2 if self.straps else 4)) * self.w
            return [(lambda P, s=s: P.x * s - x, lambda P: between(P) & (P.arm < 0.7)) for s in (1, -1)]
        if name == "sides":
            z = self.ridge_z
            out = lambda P, s: between(P) & (P.x * s > 0.45 * B.wide) & (P.arm < 0.45) & (P.y < L["armpit"] - 1 * k)
            return [(lambda P: P.z - z, lambda P, s=s: out(P, s)) for s in (1, -1)]
        if name in ("hem", "bottom"):
            c = lambda P: P.y - (self.bottom + 1.6 * k)
            if self.legs:
                return [(c, lambda P, s=s: (P.x * s > 0) & (P.arm < 0.4)) for s in (1, -1)]
            return [(c, lambda P: P.arm < 0.4)]
        if name in ("cuffs", "sleeves"):
            if self.sleeve is None:
                raise Problem("there are no sleeves for this line")
            return [(lambda P: np.abs(P.x) - (self.sleeve - 1.6 * k), lambda P, s=s: (P.x * s > 0) & (P.arm > 0.4)) for s in (1, -1)]
        if name == "top":
            if self.upper:
                return [(lambda P: self.neck(P) - 1.4 * k, lambda P: P.arm < 0.6)]
            return [(lambda P: P.y - (self.top - 1.6 * k), lambda P: P.arm < 0.4)]
        if self.read(name)[0] in ("upper arm", "forearm", "elbow", "wrist"):
            x = self.along_arm(name)
            return [(lambda P: np.abs(P.x) - x, lambda P, s=s: (P.x * s > 0) & (P.arm > 0.4)) for s in (1, -1)]
        y = self.height(name)
        if y < L["crotch"] and self.legs:
            return [(lambda P: P.y - y, lambda P, s=s: (P.x * s > 0) & (P.arm < 0.4)) for s in (1, -1)]
        return [(lambda P: P.y - y, lambda P: P.arm < 0.4)]
