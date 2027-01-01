"""Sews what the recipe names onto a garment that has been cut: seams make it stiffer, elastic and belts draw it in, zips and buttons open it."""

import numpy as np
from scipy.spatial import cKDTree
from . import mesh
from .areas import Problem
from .notions import HEM, finish, notion, spots


class Sewn:
    """
    x, f      the garment as it is put on, and its triangles
    same      for every point the one it was before a zip was cut open; the two sides of a zip are one place
    pair      closed points of all zips and buttons: (one side, the other side)
    pair_zip, pair_open, pair_shut   the zip each belongs to; at how much of it the point lets go, and is closed again
    hard      edges (point, point, how many times harder the fabric folds there)
    pull      for every point the way along a belt or elastic, and how much of the length is left
    grip      for every point how it presses into the skin: times the tension of the fabric, N/m of its own, metres it stands out
    zips      what can be opened, by name; lines: everything sewn on, with its points
    layer     the garment each point belongs to"""


def ordered(v, tags, k):
    """the points along line k, one row for every piece of it"""
    out = []
    for path, whole in mesh.chain(tags[tags[:, 2] == k, :2]):
        if not whole and abs(v[path[-1], 1] - v[path[0], 1]) > 0.02 and v[path[-1], 1] > v[path[0], 1]:
            path = path[::-1]  # from the top down
        out.append((path, whole))
    return sorted(out, key=lambda p: -len(p[0]))


def edged(piece):
    """the open edges that have a finish of their own. A line runs so that the fabric is on its left"""
    wanted, v, f, out = piece.recipe.get("edges") or {}, piece.v, piece.f, []
    if not wanted:
        return out
    P, rings = piece.places, mesh.loops(f)
    sides, high = set(map(tuple, mesh.half_edges(f).tolist())), [v[r, 1].mean() for r in rings]
    skirt = min(high)
    for r, y in zip(rings, high):
        low = y < skirt + 0.05 and y < P.y.min() + 0.15 * np.ptp(P.y)
        kind = "hem" if low else "arms" if abs(v[r, 0].mean()) > 0.05 else "neck"
        r = r if (int(r[0]), int(r[1])) in sides else r[::-1]
        for q in finish(kind, wanted[kind]) if kind in wanted else ():
            path, whole = np.r_[r, r[0]], True
            if q["kind"] == "crystals":  # they are seen from the front only
                on = P.z[r] > piece.area.ridge_z
                if piece.area.neckline["shape"] == "straight":  # and not on the straps
                    on &= np.abs(P.x[r]) < 0.96 * piece.area.neckline["side"] * piece.area.w
                if not on.all():
                    first = np.flatnonzero(on & ~np.roll(on, 1))[0]
                    path, whole = np.roll(r, -first)[: np.argmin(np.r_[np.roll(on, -first), False])], False
            if len(path) < 3:
                continue
            q |= dict(fabric=piece.recipe.get("fabric", "cotton"), colour=q["colour"] or piece.recipe.get("colour"))
            long = np.linalg.norm(np.diff(v[path], axis=0), axis=1).sum()
            out.append(dict(q, path=path, whole=whole, long=long, spots=np.zeros(0)))
    unknown = set(wanted) - {"neck", "arms", "hem"}
    if unknown:
        finish(unknown.pop(), {})
    return out


def governed(t, at):
    """an undone button frees the stretch down to the next one; the first also frees what is above it"""
    return at[np.maximum(np.searchsorted(at, t + 1e-9, "right") - 1, 0)]


def sew(piece):
    v, f, name = piece.v, piece.f, piece.recipe.get("name", "garment")
    n, S = len(v), Sewn()
    lines, cuts, rows, S.zips = [], [], {}, []
    for k, item in enumerate(piece.lines):
        q = notion(item)
        paths = ordered(v, piece.tags, k)
        if not paths:
            raise Problem(f"{name}: there is no fabric where the {q['kind']} should be")
        for path, whole in paths[:1] if q["opens"] else paths:
            if len(path) < 3:
                continue
            s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(v[path], axis=0), axis=1))]
            line = dict(q, path=path, whole=whole, long=s[-1], spots=spots(s[-1], q["every"] / 100) / s[-1] if "every" in q else np.zeros(0))
            if q["opens"] or q["cut"]:
                cuts.append(np.stack((path[:-1], path[1:]), 1))
            if q["opens"]:
                t = s / s[-1]
                lets = governed(t, line["spots"]) if "every" in q else t
                for a, b, c in zip(path.tolist(), lets, t):
                    rows[a] = (len(S.zips), b, c)
                line["zip"] = len(S.zips)
                S.zips.append(dict(kind=q["kind"], garment=name, at=str(item.get("at", item.get("on", "front"))), long=s[-1], open=q["open"]))
            lines.append(line)
    lines += edged(piece)
    g, origin = mesh.open_up(f, n, np.concatenate(cuts)) if cuts else (f.copy(), np.arange(n))
    new = np.arange(n, len(origin))
    closed = np.array([a in rows for a in origin[new].tolist()], bool)
    S.x, S.f, S.same = v[origin], g, origin
    S.pair = np.stack((new[closed], origin[new[closed]]), 1).reshape(-1, 2)
    r = np.array([rows[a] for a in S.pair[:, 1].tolist()]).reshape(-1, 3)
    S.pair_zip, S.pair_open, S.pair_shut = r[:, 0].astype(int), r[:, 1], r[:, 2]
    e = mesh.edges(f)
    hard, pull, grip = [np.zeros((0, 3))], np.tile([0.0, 0, 0, 1], (n, 1)), np.tile([1.0, 0, 0], (n, 1))
    soften = 0.35 * piece.size  # nothing is sharper than the mesh
    for q in lines:
        path = q["path"]
        if q["stiff"] > 1:
            hard.append(np.column_stack((np.sort(np.stack((path[:-1], path[1:]), 1), 1), np.full(len(path) - 1, q["stiff"]))))
        if not q["half"]:
            continue
        p = track(v[path])
        d, j = cKDTree(p).query(v)
        on = np.clip((q["half"] + soften - d) / soften, 0, 1)
        if q["pulls"]:
            if q["half"] > 0.006 and q["stiff"] > 3:  # leather is stiff over its whole width
                w = e[(on[e] > 0.5).all(1)]
                hard.append(np.column_stack((w, np.full(len(w), q["stiff"]))))
            less = np.exp(-((np.maximum(d - q["half"], 0) / max(0.014, 0.5 * piece.size)) ** 2)) * (1 - q["left"])
            m = 1 - less < pull[:, 3]
            pull[m] = np.column_stack((mesh.unit(np.gradient(p, axis=0))[j[m]], 1 - less[m]))
            grip[:, 0] = np.minimum(grip[:, 0], 1 - on)
            grip[:, 1] = np.maximum(grip[:, 1], q["pulls"] * on)
        else:
            grip[:, 0] = np.maximum(grip[:, 0], 1 + (q["times"] - 1) * on)
        grip[:, 2] = np.maximum(grip[:, 2], q["thick"] * on)
    rim = np.unique(mesh.border(f))
    if len(rim):
        on = np.clip((HEM["half"] + soften - cKDTree(v[rim]).query(v)[0]) / soften, 0, 1)
        grip[:, 0] = np.where(grip[:, 1] > 0, grip[:, 0], np.maximum(grip[:, 0], 1 + (HEM["times"] - 1) * on))
        grip[:, 2] = np.maximum(grip[:, 2], HEM["thick"] * on)
    S.hard, S.pull, S.grip = np.concatenate(hard), pull[origin], grip[origin]
    other = np.arange(n)
    other[origin[new]] = new
    there, S.lines = set(map(tuple, mesh.edges(g).tolist())), []
    for q in lines:
        if q["opens"] or q["cut"]:
            S.lines.append(dict(q, twin=other[q["path"]]))
        else:
            for path, whole in crossing(q["path"], q["whole"], other, there):
                long = np.linalg.norm(np.diff(S.x[path], axis=0), axis=1).sum()
                S.lines.append(dict(q, path=path, twin=path, whole=whole, ring=q["whole"], long=long))
    S.layer, S.size = np.zeros(len(S.x), int), piece.size
    return S


def pin(S, pieces):
    """A length of cloth is pinned to the nearest points of the garments under it. A pin is a row of buttons that nobody opens"""
    first = 0
    for k, p in enumerate(pieces):
        for row in getattr(p, "pins", ()):
            free = np.setdiff1d(np.flatnonzero(S.layer < k), S.pair)
            own, other = [], []
            for a in (row + first).tolist():
                left = np.setdiff1d(free, other)
                own.append(a)
                other.append(int(left[np.linalg.norm(S.x[left] - S.x[a], axis=1).argmin()]))
            S.pair = np.concatenate((S.pair, np.stack((own, other), 1)))
            more = np.ones(len(own))
            S.pair_zip = np.r_[S.pair_zip, (more * len(S.zips)).astype(int)]
            S.pair_open, S.pair_shut = np.r_[S.pair_open, more], np.r_[S.pair_shut, 0 * more]
            S.zips.append(dict(kind="pin", garment=p.recipe.get("name", "garment"), at="", long=1.0, open=0.0))
            S.lines = S.lines or []
        first += int((S.layer == k).sum())
    return S


def crossing(path, whole, other, there):
    """A belt or an elastic that crosses a zip is open where the zip is: a ring becomes a band from one of its sides to the other"""
    pieces = []
    for a, b in zip(path[:-1].tolist(), path[1:].tolist()):
        p, q = next((p, q) for p in (a, other[a]) for q in (b, other[b]) if (min(p, q), max(p, q)) in there)
        if pieces and pieces[-1][-1] == p:
            pieces[-1].append(q)
        else:
            pieces.append([p, q])
    if whole and len(pieces) > 1 and pieces[-1][-1] == pieces[0][0]:
        pieces[0] = pieces.pop() + pieces[0][1:]
    return [(np.array(p), whole and p[0] == p[-1]) for p in pieces if len(p) > 2]


def track(p, step=0.003):
    """the same line with small even steps"""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    t = np.linspace(0, s[-1], max(3, int(np.ceil(s[-1] / step)) + 1))
    return np.stack([np.interp(t, s, p[:, k]) for k in range(3)], 1)


def join(all_):
    """several garments as one: every number that points at a point or a zip moves on by what came before"""
    if len(all_) == 1:
        return all_[0]
    S, n, z = Sewn(), 0, 0
    keep = {k: [] for k in ("x", "f", "same", "pair", "pair_zip", "pair_open", "pair_shut", "hard", "pull", "grip", "layer")}
    S.zips, S.lines, S.size = [], [], min(q.size for q in all_)
    for i, q in enumerate(all_):
        more = dict(f=n, same=n, pair=n, pair_zip=z, hard=np.array([n, n, 0]), layer=i)
        for k in keep:
            keep[k].append(getattr(q, k) + more.get(k, 0))
        S.zips += q.zips
        for l in q.lines:
            S.lines.append(dict(l, path=l["path"] + n, twin=l["twin"] + n, **({"zip": l["zip"] + z} if "zip" in l else {})))
        n, z = n + len(q.x), z + len(q.zips)
    for k, a in keep.items():
        setattr(S, k, np.concatenate(a))
    return S
