"""Where a garment was sewn together, for drawing: seams, and lines of thread that are meant to be seen. They change nothing in how the fabric moves.

A page gets them as lines in the garment as it was cut; NeuralShaders draws the crease, the thread and the worn edges from that (src/seams.js there)."""

import numpy as np
from .areas import Places, Problem

KNOWN = ("seam", "stitch")
PIPED = ("fleece", "jersey", "rib", "knit", "satin", "silk", "nylon", "neoprene", "velvet")  # on these a coloured seam is a cord, on others it is thread


def piped(q, fabric):
    return q["kind"] == "seam" and "colour" in q and fabric in PIPED


def usual(area, recipe):
    """the seams that every garment of this kind has, whether its recipe names them or not"""
    named = {(q.get("at"), q.get("kind")) for q in recipe.get("sewn", [])}
    out = [] if ("sides", "seam") in named else ["sides"]
    if area.upper and not area.hood:
        out += ["shoulders"]
        out += ["collar"] * bool(area.neckline["collar"])
    if area.sleeve is not None:
        out += ["armholes", "sleeve seams"]
    if area.legs:
        out += ["inseam", "crotch seam"]
    return [dict(kind="seam", at=q) for q in out]


def lines_of(area, item):
    """-> [(c, where)], as Area.lines, and the seams that only threads.py knows"""
    k, L, z = area.k, area.body.level, area.ridge_z
    at = item.get("at")
    if at == "armholes":
        return [(lambda P: 0.15 * (P.arm - 0.45), lambda P, s=s: (P.x * s > 0) & (P.y > L["armpit"] - 6 * k)) for s in (1, -1)]
    if at == "shoulders":
        return [(lambda P: P.z - z, lambda P, s=s: (P.x * s > 0) & (P.arm < 0.45) & (P.y > L["armpit"] + 4 * k)) for s in (1, -1)]
    if at == "sleeve seams":  # below the arm
        y = lambda P: np.interp(np.abs(P.x), [area.body.shoulder[0], area.body.elbow[0], area.body.wrist[0]], [b[1] for b in (area.body.shoulder, area.body.elbow, area.body.wrist)])
        middle = lambda P: np.interp(np.abs(P.x), [area.body.shoulder[0], area.body.elbow[0], area.body.wrist[0]], [b[2] for b in (area.body.shoulder, area.body.elbow, area.body.wrist)])
        return [(lambda P: P.z - middle(P), lambda P, s=s: (P.x * s > 0) & (P.arm > 0.45) & (P.y < y(P))) for s in (1, -1)]
    if at == "inseam":
        return [(lambda P: P.z - z, lambda P, s=s: (P.x * s > 0) & (P.x * s < 0.45 * area.body.wide) & (P.y < L["crotch"] + 1 * k)) for s in (1, -1)]
    if at == "crotch seam":
        return [(lambda P: P.x, lambda P, s=s: (P.y < (min(area.top, L["waist"]) - 5 * k)) & (P.y > L["crotch"] - 6 * k) & ((P.z - z) * s > 0) & (P.arm < 0.3)) for s in (1, -1)]
    if at == "collar":
        foot = lambda P: L["neck"] + 1 * k - P.y - 0.5 * np.minimum(P.z - area.body.middle, 10 * k) + 5 / k / 100 * np.minimum(np.abs(P.x), 9 * k) ** 2
        return [(foot, lambda P: (P.arm < 0.5) & (np.abs(P.x) < 1.6 * area.body.throat))]
    return area.lines(item)


def contour(v, f, c, good):
    """the lines on a mesh along which c is 0 -> [points in a row]"""
    t, s = c[f], np.where(c[f] >= 0, 1, -1)
    cut = (np.abs(s.sum(1)) == 1) & (np.ptp(t, 1) < 0.2)  # a rule that jumps has no line there
    ends, at = {}, {}
    for tri in f[cut].tolist():
        two = []
        for a, b in ((0, 1), (1, 2), (2, 0)):
            a, b = sorted((tri[a], tri[b]))
            if (c[a] >= 0) != (c[b] >= 0):
                w = c[a] / (c[a] - c[b])
                if (good[a] if w < 0.5 else good[b]):
                    at[a, b] = v[a] * (1 - w) + v[b] * w
                    two.append((a, b))
        if len(two) == 2:
            ends.setdefault(two[0], []).append(two[1])
            ends.setdefault(two[1], []).append(two[0])
    out, left = [], set(ends)
    while left:
        start = next((e for e in left if len(ends[e]) == 1), None) or min(left)
        row, here = [start], start
        left.discard(start)
        while True:
            there = next((e for e in ends[here] if e in left), None)
            if there is None:
                break
            row.append(there)
            left.discard(there)
            here = there
        ring = len(row) > 3 and len(ends[start]) == 2 and start in ends[here]
        p = np.array([at[e] for e in row])
        for _ in range(4):  # the line goes from triangle to triangle; only its run counts
            q = 0.25 * np.roll(p, 1, 0) + 0.5 * p + 0.25 * np.roll(p, -1, 0)
            p = q if ring else np.r_[p[:1], q[1:-1], p[-1:]]
        p = np.r_[p, p[:1]] if ring else p
        out.append(p)
    return out


def drawn(piece, item):
    """a way from place to place over the front or the back, as Area.way tells it, but in any direction: for pockets"""
    area, P, v, f = piece.area, piece.places, piece.v, piece.f
    on, out = item.get("on", "front"), []
    try:
        way = np.array([(float(s[0]) * area.w, area.height(s[1])) for s in item["along"]])
    except (TypeError, IndexError, ValueError) as e:
        raise Problem(f"along: every place is [cm from the middle, height], such as [10, \"waist\"]. {e}") from None
    side = ((P.z - area.ridge_z) * (1 if on == "front" else -1) > -0.01) & (P.arm < 0.3)
    f = f[side[f].all(1)]
    flat = np.column_stack((P.x, P.y))[f]
    a, e, g = flat[:, 0], flat[:, 1] - flat[:, 0], flat[:, 2] - flat[:, 0]
    whole = e[:, 0] * g[:, 1] - e[:, 1] * g[:, 0]
    ok = np.abs(whole) > 1e-10
    f, a, e, g, whole = f[ok], a[ok], e[ok], g[ok], whole[ok]
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(way, axis=0), axis=1))]
    t = np.unique(np.r_[s, np.linspace(0, s[-1], max(2, int(s[-1] / 0.005)))])
    for sign in (1, -1) if item.get("both") else (1,):
        row = []
        for q in np.column_stack((sign * np.interp(t, s, way[:, 0]), np.interp(t, s, way[:, 1]))):
            d = q - a
            u, w = (d[:, 0] * g[:, 1] - d[:, 1] * g[:, 0]) / whole, (e[:, 0] * d[:, 1] - e[:, 1] * d[:, 0]) / whole
            inside = np.minimum(np.minimum(u, w), 1 - u - w)
            k = int(inside.argmax())
            if inside[k] > -1e-6:
                row.append(v[f[k]].T @ [1 - u[k] - w[k], u[k], w[k]])
        if len(row) > 1:
            out.append(np.array(row[::sign]))  # the second row of thread is on the same side of both
    return out


def even(p, step=0.006):
    """the same line with even steps, short enough for a page"""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    t = np.linspace(0, s[-1], max(2, int(np.ceil(s[-1] / step)) + 1))
    return np.stack([np.interp(t, s, p[:, k]) for k in range(3)], 1), s[-1]


def threads(clothes):
    """for every garment {"colour": of its thread, if it is meant to stand out, "lines": [[kind, x, y, z, x, y, z, ...], ...]}, tenths of a millimetre.
    kind 0: a seam, 1: only thread"""
    out = []
    for i, (piece, recipe) in enumerate(zip(clothes.pieces, clothes.recipes)):
        fabric, rows = recipe.get("fabric", "cotton"), []
        colour = next((q["colour"] for q in recipe.get("sewn", []) if q["kind"] in KNOWN and "colour" in q and not piped(q, fabric)), None)
        v, f, P = piece.v, piece.f, piece.places
        mine = [q for q in recipe.get("sewn", []) if q["kind"] in KNOWN and not q.get("hidden")]  # hidden: it only makes the fabric stiffer there
        drawn_only = recipe.get("drawn", [])
        for k, item in enumerate(drawn_only + mine + usual(piece.area, recipe)):
            if item.get("kind") not in KNOWN:
                raise Problem(f"{recipe.get('name', 'garment')}: “{item.get('kind')}” cannot be drawn. Known: {', '.join(KNOWN)}")
            if "along" in item and k < len(drawn_only):  # those of `sewn` are cut by Area.way
                rows += [(item["kind"], p) for p in drawn(piece, item)]
                continue
            for c, where in lines_of(piece.area, item):
                rows += [(item["kind"], p) for p in contour(v, f, np.asarray(c(P), float), where(P))]
        lines = []
        for kind, p in rows:
            p, long = even(p)
            if long > 0.02:
                lines.append([KNOWN.index(kind), *np.round(1e4 * p).astype(int).ravel().tolist()])
        out.append(dict(lines=lines) | ({"colour": colour} if colour else {}))
    return out
