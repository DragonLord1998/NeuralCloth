"""One or several garments worn by a character.

clothes = Clothes(character, ["garments/trousers.json", "garments/tshirt.json"])
clothes.step(turns, places, dt)
clothes.points, clothes.faces, clothes.parts"""

import json
import re
from functools import cached_property
from pathlib import Path
import numpy as np
from . import mesh
from .areas import Area, Places, Problem
from .body import Body
from .cut import FINE, MOST, cut
from .fabrics import fabric
from .notions import Trims, dress_up
from .threads import piped, threads
from .sew import join, pin, sew

DETAIL = {"fine": 0.013, "normal": FINE, "coarse": 0.032}  # metres between the points of the fabric
PRINTS = ("stripes", "flowers", "leaves")
GLIDE = 0.8  # seconds from the fitting pose into the first pose


def read(recipe):
    """a recipe: a dict, or the name of a file"""
    if isinstance(recipe, dict):
        return recipe
    r = json.loads(Path(recipe).read_text())
    if r.get("garment") != 1:
        raise Problem(f"{recipe} is no garment of this series")
    return r


def between(a, b, t):
    """turns between two sets of turns, the short way"""
    d = np.einsum("jba,jbc->jac", a, b)
    angle = np.arccos(np.clip((np.trace(d, axis1=1, axis2=2) - 1) / 2, -1, 1))
    axis = np.stack((d[:, 2, 1] - d[:, 1, 2], d[:, 0, 2] - d[:, 2, 0], d[:, 1, 0] - d[:, 0, 1]), 1)
    size = np.linalg.norm(axis, axis=1, keepdims=True)
    half = size[:, 0] < 1e-6  # not turned at all, or half round
    if half.any():
        w, v = np.linalg.eigh((d[half] + d[half].transpose(0, 2, 1)) / 2)
        axis[half], size[half] = v[:, :, -1], 1.0
    axis = axis / size
    K = np.zeros_like(d)
    K[:, 0, 1], K[:, 0, 2], K[:, 1, 2] = -axis[:, 2], axis[:, 1], -axis[:, 0]
    K -= K.transpose(0, 2, 1)
    s = (angle * t)[:, None, None]
    return a @ (np.eye(3) + np.sin(s) * K + (1 - np.cos(s)) * K @ K)


def printed(recipe):
    """the print of a fabric, as a page gets it: {"pattern": "stripes", "colour": "#7d9cc4", "size": 3} in the recipe"""
    p = recipe.get("print")
    if p is None:
        return None
    if not isinstance(p, dict) or p.get("pattern") not in PRINTS or not re.fullmatch("#[0-9a-f]{6}", str(p.get("colour"))) or not 0.5 <= float(p.get("size", 0)) <= 60:
        raise Problem(f"print: name a pattern ({', '.join(PRINTS)}), its colour (#rrggbb) and its size, the centimetres until it repeats, 0.5 to 60")
    return dict(pattern=p["pattern"], colour2=p["colour"], size=float(p["size"]))



def deep(body, recipes):
    """so many cells of the grid are missing in front and behind for the widest of these skirts; up to 5 cm less than it asks for does no harm"""
    most = 0
    for r in recipes:
        if r.get("flare") and "laid" not in r:
            area = Area(body, r)
            start = min(area.top, body.level["waist"]) if area.widens is None else area.widens
            most = max(most, np.tan(np.radians(float(r["flare"]))) * (start - area.bottom) - 0.16 * body.k)
    return int(np.ceil((most + 0.03) / (0.0105 * body.k))) if most > 0.05 else 0


class Clothes:
    """
    points   n x 3, metres, in the room: where fabric, belts, buttons and teeth are now
    faces    m x 3
    parts    [(fabric, colour, from, to), ...]: which of the faces are made of what
    prints   for each of the parts None, or its print: {'pattern', 'colour2', 'size'}; this package hands it on and does not draw it
    cut      n x 3: the same points as they were cut and sewn, for patterns on the fabric
    skin     for every point of the character: how far the clothes press it in, in the numbers of its file (add it like the offset of the body)
    hidden   for every point of the character: it lies under fabric and need not be drawn
    wet      for every point 0, dry, to 1, soaked
    zips     what can be opened: [{'kind', 'garment', 'at'}, ...]"""

    def __init__(self, character, recipes, device="cpu", detail="normal", hz=None, iterations=None, smooth=None, softness=None, press=True):
        """recipes: from the inside to the outside. device: "cpu" or "cuda". detail: "coarse", "normal", "fine", or metres between the points
        of the fabric; coarse fabric is several times faster. smooth: draw it with four times the triangles, which is usual unless the fabric is fine"""
        self.character, self.device = character, device
        if str(device).startswith("cuda"):
            import torch

            if not torch.cuda.is_available():
                raise Problem("there is no NVIDIA card here that can be used; take device='cpu'")
        self.finely = dict(hz=hz, iterations=iterations, press=press)
        recipes = [read(r) for r in ([recipes] if isinstance(recipes, (dict, str, Path)) else recipes)]
        if not recipes:
            raise Problem("no garment was named")
        self.feels = [r.get("fabric", "cotton") for r in recipes]
        self.recipes, self.size = recipes, DETAIL[detail] if isinstance(detail, str) else float(detail)
        self.body = Body(character, softness)
        self.body.deep = deep(self.body, recipes)
        self.pieces = []
        for r in recipes:
            fabric(r.get("fabric", "cotton"))
            self.pieces.append(cut(self.body, r, self.size, self.pieces))
        self.sewn = pin(join([sew(p) for p in self.pieces]), self.pieces)
        if len(self.sewn.x) > MOST:
            raise Problem("these garments have too many points together; take a coarser detail")
        self.zips = [{k: z[k] for k in ("kind", "garment", "at")} for z in self.sewn.zips]
        self.smooth = self.size > 0.015 if smooth is None else smooth
        self.drawing()
        self.covering()
        self.worn = False

    # ---- the simulation is loaded when it is needed: cutting and sewing work without torch, also in a browser ----
    @cached_property
    def cloth(self):
        import torch
        from .posed import Posed
        from .simulate import Cloth

        self.posed = Posed(self.body, torch.device(self.device))
        tight = [float(r.get("snug", 0)) / 100 for r in self.recipes]
        return Cloth(
            self.body, self.posed, self.sewn, self.feels, self.device, self.finely["hz"], self.finely["iterations"], tight, self.finely["press"]
        )

    @cached_property
    def water(self):
        from .water import Water

        return Water(self.cloth)

    @cached_property
    def crossed_at_start(self):
        """how often the fabric runs through itself as it was sewn"""
        from .touch import crossings_of

        return crossings_of(self.sewn.x, self.sewn.f, self.sewn.same)

    # ---- what is drawn ----
    def drawing(self):
        S, f = self.sewn, self.sewn.f
        order = np.argsort(S.layer[f[:, 0]], kind="stable")
        f = f[order]
        layer = S.layer[f[:, 0]]
        self.finer = None
        if self.smooth:
            self.finer, g = mesh.finer(len(S.x), f)
            e = mesh.edges(f)
            code, n = e[:, 0] * len(S.x) + e[:, 1], len(S.x)
            half = lambda a, b: n + np.searchsorted(code, np.minimum(a, b) * n + np.maximum(a, b))
            o = np.argsort(np.tile(layer, 4), kind="stable")
            f, layer = g[o], np.tile(layer, 4)[o]
        x = S.x if self.finer is None else self.finer @ S.x
        self.trims = Trims()
        belts = [q for q in S.lines if q["kind"] == "belt"]
        for k, q in enumerate(belts):
            q["belt"] = k
        for q in S.lines:
            a, b = q["path"], q["twin"]
            if self.finer is not None:
                weave = lambda p: np.r_[np.column_stack((p[:-1], half(p[:-1], p[1:]))).ravel(), p[-1]]
                a, b = weave(a), weave(b)
            r = self.recipes[S.layer[q["path"][0]]]
            cloth = r.get("fabric", "cotton")
            q |= dict(piped=piped(q, cloth), look=(cloth, r.get("colour") or fabric(cloth)["colour"]))
            dress_up(self.trims, q, x, a, b, q["whole"], q["spots"])
        self.shown = f  # the faces of the fabric alone
        self.parts = []
        for i, r in enumerate(self.recipes):
            k = np.flatnonzero(layer == i)
            self.parts.append((r.get("fabric", "cotton"), r.get("colour") or fabric(r.get("fabric", "cotton"))["colour"], int(k[0]), int(k[-1]) + 1))
        self.faces = f
        if self.trims.ready():
            self.trims.without(self.beneath(len(x)))
            self.trims.first([p[:2] for p in self.parts])
            self.faces = np.concatenate((f, self.trims.f + len(x)))
            self.parts += [(n, c, a + len(f), b + len(f)) for n, c, a, b in self.trims.parts]
        self.faces = self.faces.astype(np.int32)
        prints = {q[:2]: printed(r) for q, r in zip(self.parts, self.recipes)}
        few, self.prints = [], []  # a buckle has five bars, but it is one part
        for i, (name, colour, a, b) in enumerate(self.parts):
            p = prints.get((name, colour)) if i >= len(self.recipes) else printed(self.recipes[i])
            if few and few[-1][:2] == (name, colour) and self.prints[-1] == p:
                few[-1] = (name, colour, few[-1][2], b)
            else:
                few.append((name, colour, a, b))
                self.prints.append(p)
        self.parts = few
        self.threads = threads(self)
        size = self.size / (2 if self.smooth else 1)  # between its points a triangle cuts the corner of a round limb
        own = (
            S.layer
            if self.finer is None
            else S.layer[self.finer.argmax(1).A1 if hasattr(self.finer.argmax(1), "A1") else np.asarray(self.finer.argmax(1)).ravel()]
        )
        self.above = (0.001 + size**2 / 0.08 + 0.0015 * own).astype(np.float32)  # metres from the skin at which it is drawn at least
        self.cut = self.draw(S.x, False)

    def draw(self, x, clear=True):
        """the points that are shown: rounder than the simulated ones if wished, nowhere under the skin, and with everything that is sewn on"""
        x = x if self.finer is None else self.finer @ x
        if clear:
            x = self.cloth.clear(x, self.above)
        if self.trims.n:
            x = np.concatenate((x, self.trims.places(x, mesh.normals(x, self.shown))))
        return x.astype(np.float32)

    def beneath(self, n):
        """points that lie well inside of a garment worn over them: a buckle there would stick out through it"""
        S, under = self.sewn, np.zeros(len(self.sewn.x))
        if len(self.pieces) > 1:
            P = Places(self.body, S.x)
            for j, p in enumerate(self.pieces):
                under = np.maximum(under, (S.layer < j) * (p.area(P) > 0.03 * self.body.k))
        return (under if n == len(under) else self.finer @ under) > 0.4

    def covering(self):
        """which points of the character lie well inside of a garment"""
        P = Places(self.body, self.body.v)
        P.q = self.body.common
        on = np.zeros(len(self.body.v), bool)
        for p in self.pieces:
            on |= p.area(P) > 0.035 * self.body.k
        self.hidden = np.zeros(len(self.character.points), bool)
        have = self.body.own >= 0
        self.hidden[have] = on[self.body.own[have]]

    @property
    def points(self):
        return self.draw(self.cloth.x.cpu().numpy())

    @property
    def fabric(self):
        """the points of the fabric as they are simulated, without smoothing and trimmings"""
        return self.cloth.x.cpu().numpy()

    @property
    def skin(self):
        out = np.zeros((len(self.character.points), 3))
        if self.cloth.press:
            b = self.body
            n = mesh.normals(b.file, b.f)
            have = b.own >= 0
            out[have] = (-n * self.cloth.press.sink.cpu().numpy()[:, None])[b.own[have]]
        return out

    # ---- moving ----
    def put_on(self, turns, places, dt=1 / 30, offset=None, seconds=GLIDE):
        """from the fitting pose into this one, simulated: takes a while on a slow processor. `step` does it by itself the first time"""
        turns, places = np.asarray(turns, float), np.asarray(places, float)
        self.cloth.reset()
        A, hips = self.body.fitting[0], self.character.roles["hips"]
        n = max(2, round(seconds / dt))
        for k in range(n + 1):
            t = k / n
            t = t * t * (3 - 2 * t)
            T = between(A, turns, t)
            P = self.character.places(T, self.body.fitting[1][hips] * (1 - t) + places[hips] * t)
            self.go(T, P, dt, None if offset is None else np.asarray(offset) * t)
        self.worn = True

    def go(self, turns, places, dt, offset):
        self.water.step(dt)
        cloth = self.cloth
        cloth.step(self.posed(turns, places, offset), self.posed.matrices(turns, places), dt)

    def step(self, turns, places, dt, offset=None):
        """turns: J x 3 x 3, how the bones are turned in the room; places: J x 3, where they begin; dt: seconds since the last step;
        offset: how far each point of the character has moved before the bones move it (soft tissue)"""
        if not self.worn:
            self.put_on(turns, places, offset=offset)
        self.go(np.asarray(turns, float), np.asarray(places, float), dt, offset)

    def settle(self, seconds=0.5, dt=1 / 30, turns=None, places=None):
        """lets it hang for a while"""
        for _ in range(max(1, round(seconds / dt))):
            self.go(*((turns, places) if turns is not None else self.body.fitting), dt, None)

    def folded(self, spare=10, size=0.015, bottom=None, top=None):
        """small folds where tight fabric has slid up, for a picture of somebody who stands upright: takes seconds, not for every picture of a
        movement. spare: percent of fabric too much between the heights `bottom` and `top`, metres; usual is from the hips to below the bust.
        size: metres from one fold to the next. -> points, triangles, and for each triangle the number of its garment; without zips and buttons"""
        from .folds import fold, lift, smooth

        S, L, k = self.sewn, self.body.level, self.body.k
        x, f, y, layer = self.fabric, S.f, S.x[:, 1], S.layer[S.f[:, 0]]
        apart = self.size
        while apart > size / 3.5:
            M, g = mesh.finer(len(x), f)
            x, y, f, layer, apart = M @ x, M @ y, g, np.tile(layer, 4), apart / 2
        if len(x) > 40 * MOST:
            raise Problem("folds this small need too many points; take a larger size")
        clear = lambda x, gap=np.full(len(x), 0.0015): self.cloth.clear(x, gap)
        x = lift(x, f, clear)
        bottom, top = L["hip"] if bottom is None else bottom, L["chest"] - 0.09 * k if top is None else top
        if not top > bottom:
            raise Problem("folded: `top` has to lie above `bottom`")
        rise = min(0.13 * k, 0.6 * (top - bottom))
        where = smooth(bottom, bottom + rise, y) * (1 - smooth(top, top + 0.04 * k, y))
        return lift(fold(x, f, spare / 100 * where, size), f, clear), f.astype(np.int32), layer

    # ---- things one can do with it ----
    def open(self, i, how_far):
        """opens zip or row of buttons number i (see `zips`): 0 closed, 1 all the way"""
        self.cloth.zip_to[i] = float(np.clip(how_far, 0, 1))

    def tighten(self, percent):
        """tighter (above 0) or looser than the recipe says: a number for all garments, or one for each"""
        n = len(self.recipes)
        p = percent if isinstance(percent, (list, tuple)) else [percent] * n
        self.cloth.tight.set([(float(r.get("snug", 0)) + q) / 100 for r, q in zip(self.recipes, p)])

    def soak(self, how_much=1.0, where=None, reach=0.08):
        """water on the clothes: everywhere, or around these places in the room, metres. It makes them heavier, spreads and dries"""
        self.water.soak(how_much, where, reach)

    @property
    def wet(self):
        """for every drawn point how wet it is, 0 to 1"""
        w = self.water.wet.cpu().numpy()
        w = w if self.finer is None else self.finer @ w
        return np.concatenate((w, np.zeros(len(self.cut) - len(w)))).astype(np.float32)

    def blow(self, wind):
        """wind, metres a second"""
        self.cloth.wind = np.asarray(wind, float)

    def prepare(self):
        """everything js/clothes.js needs to move these clothes in a browser, as plain arrays; needs no torch. See prepare.py"""
        from .prepare import prepare

        return prepare(self)

    def check(self):
        """crossings of the fabric with itself, points in the skin, how far the longest edge is drawn out"""
        return self.cloth.check()
