"""Cuts a garment for a body: a layer of fabric around it, as wide as the recipe says, that ends where the recipe says, with a line of
edges wherever something will be sewn on. What it is cut to is also what it wants to be: it hangs without tension."""

import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter
from . import mesh
from .areas import FAR, Area, Places, Problem, steps
from .body import BAND
from .field import Grid

GAP = 0.0085  # metres between skin and fabric at the start
LAYER = 0.0075  # metres between one garment and the next one over it
WAYS = 64  # directions in which the width of a slice is looked at
FINE = 0.022  # metres: how long the edges of the fabric are, if nothing else is said
MOST = 26000  # points of all garments together


class Piece:
    """a garment that is cut but not sewn yet"""

    def __init__(self, area, v, f, tags, lines, places, solid, size):
        self.area, self.recipe, self.v, self.f, self.tags, self.lines = area, area.recipe, v, f, tags, lines
        self.places, self.solid, self.size = places, solid, size


def hanging(grid, skin, top, bottom, flare=0.0, widens=None, turns=0.0):
    """fabric falls straight from the widest place above it: how far every place of the grid is from such a tube. widens: the height from which on
    it gets wider, usually the top. turns: how far it may come back in below the widest place, metres a metre; 0 hangs straight"""
    a = np.linspace(0, 2 * np.pi, WAYS, endpoint=False)
    way = np.stack((np.cos(a), np.sin(a)))
    ny, h = grid.a.shape[1], grid.h
    j = np.clip(np.round((skin[:, 1] - grid.lo[1]) / h).astype(int), 0, ny - 1)
    reach = np.full((ny, WAYS), -np.inf)
    np.maximum.at(reach, j, skin[:, [0, 2]] @ way)
    first, last = (int(round((y - grid.lo[1]) / h)) for y in (top, bottom))
    out = np.full(grid.a.shape, np.inf)
    x, z = (grid.lo[k] + h * np.arange(grid.a.shape[k]) for k in (0, 2))
    at = np.stack(np.meshgrid(x, z, indexing="ij"), -1).reshape(-1, 2) @ way
    so_far = np.full(WAYS, -np.inf)
    for y in range(min(first, ny - 1), max(last, 0) - 1, -1):
        so_far = np.maximum(so_far - turns * h, reach[y])
        if not np.isfinite(so_far).all():
            continue
        down = (first - y) * h
        near = 0.02 * (1 - steps(down / 0.05))  # it begins on the body, without a step
        wider = down if widens is None else max(0.0, widens - (grid.lo[1] + y * h))
        out[:, y] = ((at - so_far).max(1) - flare * wider + near).reshape(len(x), len(z))
    return out


def solid(body, area, below=()):
    """everything the garment lies around: the body, wider where the recipe leaves room, and what is worn under it"""
    g = body.field()
    F = g.a.copy()
    near = np.abs(F) < BAND * 0.98
    if getattr(body, "layer", [None])[0] is not g:
        v, f = g.surface(0.0)
        few = Grid(g.lo, 3 * g.h, np.zeros([n // 3 + 2 for n in F.shape]))
        close = np.abs(g(few.places().reshape(-1, 3))) < BAND * 0.99
        body.layer = g, v, Places(body, v), few, close, Places(body, few.places().reshape(-1, 3)[close])
    _, skin, S, few, close, P = body.layer
    room = area.room(P)  # it changes slowly from place to place: every third one is enough
    few.a[:] = room.mean()
    few.a.reshape(-1)[close] = room
    F[near] -= few(g.places()[near])
    k, c = area.k, area.recipe
    flare = np.tan(np.radians(float(c.get("flare", 0))))
    L = body.level
    trunk = S.arm < 0.25
    if area.one_tube or c.get("cut", "close") == "straight":
        start = min(area.top, L["waist"] if c.get("cut", "close") == "close" else L["armpit"] + 2 * k)
        on = trunk & (S.head < 0.3)
        extra = area.room(Places(None, q=np.array([[0.0, start, 0.0]]), limbs=np.zeros((1, 3))))[0]
        F = np.minimum(F, hanging(g, skin[on], start, area.bottom - 0.08, flare, area.widens) - extra)
    if c.get("spans"):  # cut in panels, fabric goes straight across a chest instead of into the hollow between its sides
        steep = 60.0 if c["spans"] is True else float(c["spans"])  # degrees: how far from upright it may turn in below the chest
        if not 20 <= steep <= 80:
            raise Problem("spans is true, or 20 to 80 degrees")
        low = L["waist"] - 6 * k
        over = hanging(g, skin[trunk & (S.head < 0.3)], L["armpit"] + 6 * k, low, turns=np.tan(np.radians(steep)))
        y = g.places()[..., 1]
        ends = np.maximum(steps((y - L["armpit"] - 1 * k) / (5 * k)), 1 - steps((y - low) / (6 * k)))
        F = np.minimum(F, np.where(np.isfinite(over), over, BAND * 4) + 0.06 * ends)
    if area.hood:  # wide round the head, and running into the shoulders below the neck
        tube = hanging(g, skin[S.head > 0.5], L["top"] + 0.03, L["neck"] - 14 * k) - 1.5 * k
        F = np.minimum(F, tube + 0.7 * np.maximum(L["neck"] + 1 * k - g.places()[..., 1], 0))
    F = np.where(np.isfinite(F), F, BAND * 4)
    # no sharp folds where the parts meet, but nowhere closer to the skin than the fabric has to be
    F = np.minimum(gaussian_filter(F, 0.012 * k / g.h), g.a)
    for piece in below:  # over the other garment, wherever that one is
        inside, about = np.full(F.shape, -1.0), piece.solid.a < 0.05  # also the hollow between a loose one and the skin
        inside[about] = piece.area(Places(body, g.places()[about]))
        if piece.area.one_tube:
            low = g.places()[..., 1] < L["crotch"] + 0.05
            inside[low] = g.places()[..., 1][low] - piece.area.bottom
        F = np.minimum(F, np.maximum(piece.solid.a - LAYER, -(inside + 0.03)))
    return Grid(g.lo, g.h, F)


def places(body, area, p):
    """where points of the garment are in the common pose. In a skirt, between the legs, there is no skin close by: only the height counts"""
    P = Places(body, p)
    if area.one_tube:
        L = body.level
        t = steps((L["hip"] - p[:, 1]) / 0.05)[:, None]
        hang = np.column_stack((p[:, 0], L["hip"] - (L["hip"] - p[:, 1]) / np.cos(np.radians(9)), p[:, 2]))
        P.q = np.where(P.arm[:, None] < 0.3, P.q * (1 - t) + hang * t, P.q)
    return P


class Length(Area):
    """a length of cloth that nobody cut: it covers no part of the body for good"""

    def __call__(self, P):
        return np.full(len(P.q), -FAR)


def lay(body, recipe, size, below):
    """A length of cloth that is only laid on, as the upper end of a saree or a dupatta. `laid` says where its two long edges run, places in metres on somebody
    1.70 m tall, and `pins` where on its way from 0 to 1 it is pinned to what lies under it"""
    area = Length(body, recipe)
    F = solid(body, area, below)
    a, b = (np.array(recipe["laid"][k], float) * body.k for k in "ab")
    way = np.r_[0, np.cumsum(np.linalg.norm(np.diff((a + b) / 2, axis=0), axis=1))]
    t = np.linspace(0, way[-1], int(way[-1] / size) + 1)
    a, b = CubicSpline(way, a)(t), CubicSpline(way, b)(t)
    m = max(3, int(round(np.linalg.norm(a - b, axis=1).mean() / size)) + 1)
    x = a[:, None] + np.linspace(0, 1, m)[None, :, None] * (b - a)[:, None]
    n = len(t)
    for _ in range(60):  # out of what is under it, and smooth
        p = x.reshape(-1, 3)
        p = p + F.slope(p) * np.clip(GAP + 0.004 - F(p), 0, 0.01)[:, None]
        x = p.reshape(n, m, 3)
        if _ < 50:
            x[1:-1] += 0.25 * (x[2:] + x[:-2] - 2 * x[1:-1])
            x[:, 1:-1] += 0.25 * (x[:, 2:] + x[:, :-2] - 2 * x[:, 1:-1])
    i = np.arange(n * m).reshape(n, m)
    p, q, r, s = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
    odd = ((np.arange(n - 1)[:, None] + np.arange(m - 1)) % 2).ravel()[:, None]
    f = np.concatenate((np.where(odd, np.c_[p, q, r], np.c_[p, q, s]), np.where(odd, np.c_[p, r, s], np.c_[q, r, s])))
    v = x.reshape(-1, 3)
    if (mesh.normals(v, f) * F.slope(v)).sum() < 0:
        f = f[:, ::-1]
    piece = Piece(area, v, f, np.zeros((0, 3), int), [], places(body, area, v), F, size)
    piece.pins = [i[int(round(at * (n - 1)))] for at in recipe["laid"].get("pins", [])]
    return piece


def cut(body, recipe, size=FINE, below=()):
    """recipe: what to make, see docs/recipes.md. size: how long the edges of its triangles are, metres. below: pieces worn under it"""
    if "laid" in recipe:
        return lay(body, recipe, size, below)
    area = Area(body, recipe)
    F = solid(body, area, below)
    rough = F
    if 0.5 * size > 1.2 * F.h:  # no finer than needed for this fabric; its points are put on the exact surface afterwards
        rough = Grid(F.lo, 0.5 * size, np.zeros([int(n * F.h / (0.5 * size)) for n in F.a.shape]))
        rough.a = F(rough.places().reshape(-1, 3)).reshape(rough.a.shape)
    v, f = rough.surface(GAP)
    if not len(f):
        raise Problem("nothing is left of this garment")
    P = places(body, area, v)
    v, f, q, limbs = mesh.keep(v, f, area(P), P.q, P.limbs)
    part = mesh.pieces(len(v), f)[f[:, 0]] if len(f) else np.zeros(0, int)
    big = np.bincount(part, mesh.areas(v, f)) if len(f) else np.zeros(1)
    if big.max() < 0.01 * body.k**2:
        raise Problem(f"{recipe.get('name', 'This garment')} covers nothing of this body")
    # above a round neckline a scrap is left on each shoulder: 1 percent of a dress, 7 of a short top
    v, f, q, limbs = mesh.compact(v, f[big[part] > 0.15 * big.max()], q, limbs)
    tags, lines = np.zeros((0, 3), int), []
    for item in recipe.get("sewn", []):
        for c, where in area.lines(item):
            P = Places(None, q=q, limbs=limbs)
            before = len(tags)
            v, f, _, tags, q, limbs = mesh.split_along(v, f, c(P), tags, len(lines), where(P), (q, limbs))
            if len(tags) == before:
                raise Problem(f"{recipe.get('name', 'This garment')}: the {item['kind']} at “{item.get('at', item.get('along', 'front'))}” lies outside of the fabric")
            lines.append(item)
    R = mesh.Remesher(v, f, tags, size, lambda p: F.onto(p, GAP))
    v, f, tags = R.run()
    piece = Piece(area, v, f, tags, lines, places(body, area, v), F, size)
    if recipe.get("holds"):  # its hem is pinned to what lies under it, so that a heavy skirt hangs from the shoulders too
        e, many = np.unique(np.sort(f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1), axis=0, return_counts=True)
        rim = e[many == 1]
        loop = mesh.pieces(len(v), np.c_[rim, rim[:, 1]])
        low = rim[v[rim[:, 0], 1].argmin(), 0]
        piece.pins = [np.flatnonzero((loop == loop[low]) & np.isin(np.arange(len(v)), rim))]
    return piece
