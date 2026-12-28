"""Triangle meshes: cutting them along lines, making them even, and opening them along a line. Only numpy and scipy."""

import numpy as np
from scipy import sparse
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

EDGE = -1  # the number of the outer edge of the fabric; lines are counted from 0


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def half_edges(f):
    return np.concatenate((f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]))


def edges(f):
    return np.unique(np.sort(half_edges(f), 1), axis=0)


def border(f):
    """edges with a triangle on one side only"""
    e, many = np.unique(np.sort(half_edges(f), 1), axis=0, return_counts=True)
    return e[many == 1]


def gaps(f):
    """Rings of points around everything that is open. Whether a place is inside of the skin is told by how many times a line from there
    crosses it, so what counts are the edges with an odd number of triangles. Every point has an even number of those, so they always
    form rings, also where several slits meet or three triangles share an edge"""
    e, many = np.unique(np.sort(half_edges(f), 1), axis=0, return_counts=True)
    to = {}
    for a, b in e[many % 2 == 1].tolist():
        to.setdefault(a, []).append(b)
        to.setdefault(b, []).append(a)
    rings = []
    while to:
        path, at = [next(iter(to))], {}
        at[path[0]] = 0
        while True:
            a = path[-1]
            b = to[a].pop()
            to[b].remove(a)
            for p in (a, b):
                if not to[p]:
                    del to[p]
            if b in at:  # a ring is closed; what led to it goes on
                k = at[b]
                rings.append(np.array(path[k:]))
                for p in path[k + 1 :]:
                    del at[p]
                path = path[: k + 1]
                if b not in to:
                    break
            else:
                at[b] = len(path)
                path.append(b)
    return rings


def crosses(v, f):
    return np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])


def areas(v, f):
    return 0.5 * np.linalg.norm(crosses(v, f), axis=1)


def normals(v, f):
    c, n = crosses(v, f), np.zeros_like(v)
    for k in range(3):
        np.add.at(n, f[:, k], c)
    return unit(n)


def pieces(n, f):
    """for every point the number of the piece it belongs to"""
    e = half_edges(f)
    return connected_components(sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1]


def compact(v, f, *more):
    """without points that no triangle uses. `more`: other numbers for every point"""
    used, i = np.unique(f, return_inverse=True)
    return (v[used], i.reshape(-1, 3), *[m[used] for m in more])


def renumber(tags, to):
    """the edges on lines (from, to, line) after the points got new numbers; edges that are gone are left out"""
    t = np.column_stack((np.sort(to[tags[:, :2]], 1), tags[:, 2]))
    return np.unique(t[(t[:, 0] != t[:, 1]) & (t[:, 0] >= 0)], axis=0)


def split_along(v, f, s, tags=None, line=None, where=None, more=()):
    """new edges exactly where s is 0; nothing is taken away. s: a number for every point; line: how the new edges are called;
    where: for every point, whether the line exists there"""
    s = np.where(np.abs(s) < 1e-7, 1e-7, s)
    tags = np.zeros((0, 3), int) if tags is None else tags
    e = edges(f)
    over = (s[e[:, 0]] > 0) != (s[e[:, 1]] > 0)
    if where is not None:
        over &= where[e].all(1)
    e = e[over]
    if not len(e):
        return v, f, s, tags, *more
    n = len(v)
    t = (s[e[:, 0]] / (s[e[:, 0]] - s[e[:, 1]])).clip(0.02, 0.98)[:, None]
    mix = lambda a: np.concatenate((a, a[e[:, 0]] * (1 - t.reshape(-1, *[1] * (a.ndim - 1))) + a[e[:, 1]] * t.reshape(-1, *[1] * (a.ndim - 1))))
    code = e[:, 0] * n + e[:, 1]

    def at(a, b):
        """the new point on the edge a-b, or -1"""
        c = np.minimum(a, b) * n + np.maximum(a, b)
        i = np.searchsorted(code, c).clip(max=len(code) - 1)
        return np.where(code[i] == c, n + i, -1)

    m = np.stack([at(f[:, k], f[:, (k + 1) % 3]) for k in range(3)], 1)
    cut = (m >= 0).sum(1)
    out, new = [f[cut == 0]], []
    for k in range(3):
        a, b, c = f[:, k], f[:, (k + 1) % 3], f[:, (k + 2) % 3]
        o = (cut == 2) & (m[:, (k + 1) % 3] < 0)  # the corner a is alone on its side
        p, q = m[o, k], m[o, (k + 2) % 3]
        out += [np.stack((a[o], p, q), 1), np.stack((p, b[o], c[o]), 1), np.stack((p, c[o], q), 1)]
        new.append(np.stack((p, q), 1))
        o = (cut == 1) & (m[:, k] >= 0)  # where the line ends, only one edge of the triangle is cut
        p = m[o, k]
        out += [np.stack((a[o], p, c[o]), 1), np.stack((p, b[o], c[o]), 1)]
    old = tags
    if len(tags):  # edges of other lines that have been cut in two
        i = at(tags[:, 0], tags[:, 1])
        k = i >= 0
        old = np.concatenate((tags[~k], np.column_stack((tags[k, 0], i[k], tags[k, 2])), np.column_stack((tags[k, 1], i[k], tags[k, 2]))))
    if line is not None:
        new = np.concatenate(new)
        old = np.concatenate((old, np.column_stack((new, np.full(len(new), line)))))
    old[:, :2] = np.sort(old[:, :2], 1)
    return mix(v), np.concatenate(out), np.concatenate((s, np.zeros(len(e)))), np.unique(old, axis=0), *[mix(a) for a in more]


def keep(v, f, s, *more):
    """the part of the mesh where s > 0, cut exactly along s = 0"""
    v, f, s, _, *more = split_along(v, f, s, more=more)
    f = f[(s[f].sum(1) > 0) & (s[f] > -1e-6).all(1)]
    return compact(v, f, *more)


def turned(before, after):
    """triangles that a change would turn over or squash"""
    a, b = np.linalg.norm(before, axis=1), np.linalg.norm(after, axis=1)
    return ((before * after).sum(1) < 0.3 * a * b) | (b < 0.05 * a)


class Remesher:
    """makes the triangles of a mesh even, with edges of about one length. Its outer edges and the lines on it stay where they are.

    v, f     the mesh
    tags     edges that lie on lines: (point, point, line)
    size     the length every edge should have
    pull     a function that puts points back onto the surface the mesh was made from"""

    def __init__(self, v, f, tags, size, pull=None):
        self.v, self.f, self.size, self.pull = v.astype(float).copy(), f.astype(np.int64).copy(), size, pull
        b = border(self.f)
        self.tags = np.unique(np.concatenate((tags, np.column_stack((b, np.full(len(b), EDGE))))).astype(np.int64), axis=0)
        self.fixed = self.corners()
        self.weld()
        self.rails = {}
        for line in np.unique(self.tags[:, 2]):
            e = self.tags[self.tags[:, 2] == line, :2]
            t = np.linspace(0, 1, 8, endpoint=False)[:, None, None]
            p = (self.v[e[:, 0]] * (1 - t) + self.v[e[:, 1]] * t).reshape(-1, 3)
            self.rails[int(line)] = (cKDTree(p), p)

    def corners(self):
        """points that never move: where lines meet or end, and where an outer edge has a sharp corner"""
        n = len(self.v)
        many = np.bincount(self.tags[:, :2].ravel(), minlength=n)
        fixed = (many > 0) & (many != 2)
        nb = [[] for _ in range(n)]
        for a, b, _ in self.tags.tolist():
            nb[a].append(b)
            nb[b].append(a)
        far, sharp = 0.7 * self.size, []

        def go(a, b):
            """a place further along the line, so that the small steps of the first mesh do not count as corners"""
            long, was = np.linalg.norm(self.v[b] - self.v[a]), a
            while long < far and many[b] == 2:
                was, b = b, nb[b][0] if nb[b][1] == was else nb[b][1]
                long += np.linalg.norm(self.v[b] - self.v[was])
                if b == a:
                    break
            return self.v[b]

        for a in np.flatnonzero(many == 2):
            p, q = unit(self.v[a] - go(a, nb[a][0])), unit(go(a, nb[a][1]) - self.v[a])
            if p @ q < 0.6:
                sharp.append((p @ q, a))
        taken = []
        for _, a in sorted(sharp):  # of several points at one corner the sharpest
            if all(np.linalg.norm(self.v[a] - self.v[b]) > far for b in taken):
                taken.append(a)
        fixed[taken] = True
        return fixed

    def weld(self):
        """where a line ends within a hair of a corner or of another line's end, the two become one point: neither of them moves later, and an edge without
        length would stay"""
        left = edges(self.f)
        while True:
            e = left[self.fixed[left].all(1) & (self.far(left) < 0.1 * self.size)]
            if not len(e):
                return
            a, b = sorted(e[self.far(e).argmin()].tolist(), key=lambda p: -(self.tags[:, :2] == p).sum())  # b goes, a stays
            near = [np.setdiff1d(self.f[(self.f == p).any(1)], (a, b)) for p in (a, b)]
            if len(np.intersect1d(*near)) != ((self.f == a).any(1) & (self.f == b).any(1)).sum():  # they share more than the points across: it would fold
                left = left[(left != sorted((a, b))).any(1)]
                continue
            to = np.arange(len(self.v)) - (np.arange(len(self.v)) > b)
            to[b] = to[a]
            f = to[self.f]
            self.v, self.f = np.delete(self.v, b, 0), f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
            self.tags = renumber(self.tags, to)
            self.fixed, left = self.corners(), edges(self.f)

    # ---- what belongs to an edge ----
    def table(self):
        """all edges, the triangles on both sides (-1: none), and whether each lies on a line"""
        h = half_edges(self.f)
        s = np.sort(h, 1)
        n = len(self.v)
        code, first, back, many = np.unique(s[:, 0] * n + s[:, 1], return_index=True, return_inverse=True, return_counts=True)
        t = np.tile(np.arange(len(self.f)), 3)
        o = np.argsort(back.ravel(), kind="stable")
        at = np.r_[0, np.cumsum(many)][:-1]
        two = np.full((len(code), 2), -1)
        two[:, 0] = t[o[at]]
        m = many > 1
        two[m, 1] = t[o[at[m] + 1]]
        c = self.tags[:, 0] * n + self.tags[:, 1]
        return np.stack((code // n, code % n), 1), two, np.isin(code, c), many

    def far(self, e):
        return np.linalg.norm(self.v[e[:, 0]] - self.v[e[:, 1]], axis=1)

    # ---- the four steps ----
    def split(self):
        """long edges get a point in the middle"""
        for _ in range(12):
            e, two, _, _ = self.table()
            long = self.far(e)
            go = np.flatnonzero(long > 1.34 * self.size)
            if not len(go):
                return
            # in every triangle only its longest edge, so that no triangle is cut twice at once
            best = np.zeros(len(self.f))
            for k in (0, 1):
                on = two[go, k] >= 0
                np.maximum.at(best, two[go[on], k], long[go[on]])
            ok = np.ones(len(go), bool)
            for k in (0, 1):
                on = two[go, k] >= 0
                ok[on] &= long[go[on]] >= best[two[go[on], k]] - 1e-15
            go = go[ok]
            taken = np.zeros(len(self.f), bool)
            free = []
            for i in go.tolist():  # equally long edges of one triangle
                t = [q for q in two[i] if q >= 0]
                if not taken[t].any():
                    taken[t] = True
                    free.append(i)
            self.halve(e[free], two[free])

    def halve(self, e, two):
        n = len(self.v)
        new = np.arange(n, n + len(e))
        self.v = np.concatenate((self.v, self.v[e].mean(1)))
        self.fixed = np.r_[self.fixed, np.zeros(len(e), bool)]
        extra = []
        for k in (0, 1):
            on = two[:, k] >= 0
            t, a, b, m = two[on, k], e[on, 0], e[on, 1], new[on]
            old = self.f[t]
            one, other = old.copy(), old.copy()
            one[old == b[:, None]] = np.repeat(m, 1)
            other[old == a[:, None]] = np.repeat(m, 1)
            self.f[t] = one
            extra.append(other)
        self.f = np.concatenate((self.f, *extra))
        code, own = self.tags[:, 0] * n + self.tags[:, 1], e[:, 0] * n + e[:, 1]
        i = np.searchsorted(own, code) if (np.diff(own) > 0).all() else None
        if i is None:
            o = np.argsort(own)
            i = o[np.searchsorted(own[o], code).clip(max=len(own) - 1)]
        i = i.clip(max=len(own) - 1)
        hit = own[i] == code
        T = self.tags
        mid = new[i[hit]]
        self.tags = np.concatenate((T[~hit], np.column_stack((T[hit, 0], mid, T[hit, 2])), np.column_stack((T[hit, 1], mid, T[hit, 2]))))

    def alone(self, e, rank, every):
        """of these edges those that come first in their whole neighbourhood, so that they can all be changed at once"""
        n = len(self.v)
        best = np.full(n, np.inf)
        for k in (0, 1):
            np.minimum.at(best, e[:, k], rank)
        for _ in range(2):
            wide = best.copy()
            np.minimum.at(wide, every[:, 0], best[every[:, 1]])
            np.minimum.at(wide, every[:, 1], best[every[:, 0]])
            best = wide
        return (best[e[:, 0]] == rank) & (best[e[:, 1]] == rank)

    def collapse(self):
        """the ends of short edges become one point"""
        tried = set()
        for _ in range(60):
            n = len(self.v)
            e, two, on, _ = self.table()
            long = self.far(e)
            line = np.zeros(n, bool)
            line[self.tags[:, :2]] = True
            ok = (long < 0.74 * self.size) & ~(self.fixed[e].all(1)) & (on | ~line[e].all(1))
            if tried:
                ok &= ~np.isin(e[:, 0] * n + e[:, 1], np.fromiter(tried, np.int64))
            go = np.flatnonzero(ok)
            if not len(go):
                return
            # the two ends may share only the points across from the edge
            A = sparse.coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr()
            shared = np.asarray(A[e[go, 0]].multiply(A[e[go, 1]]).sum(1)).ravel()
            go = go[shared == (two[go] >= 0).sum(1)]
            if not len(go):
                return
            o = np.argsort(long[go], kind="stable")
            rank = np.empty(len(go))
            rank[o] = np.arange(len(go))
            go = go[self.alone(e[go], rank, e)]
            a, b = e[go, 0], e[go, 1]
            swap = (self.fixed[b] & ~self.fixed[a]) | (line[b] & ~line[a])  # b goes, a stays
            a, b = np.where(swap, b, a), np.where(swap, a, b)
            still = self.fixed[a] | (line[a] & ~line[b])
            place = np.where(still[:, None], self.v[a], (self.v[a] + self.v[b]) / 2)
            v = self.v.copy()
            v[a] = v[b] = place
            who = np.full(n, -1)  # the edge that moves a point
            who[a] = who[b] = np.arange(len(a))
            w = who[self.f]
            mine = w.max(1)
            gone = ((w == mine[:, None]) & (w >= 0)).sum(1) >= 2
            t = np.flatnonzero((mine >= 0) & ~gone)
            bad = turned(crosses(self.v, self.f[t]), crosses(v, self.f[t]))
            x = v[self.f[t]]
            bad |= np.linalg.norm(x - np.roll(x, 1, 1), axis=2).max(1) > 1.5 * self.size
            no = np.zeros(len(a), bool)
            no[mine[t[bad]]] = True
            lo, hi = np.minimum(a, b), np.maximum(a, b)
            if no.all():
                tried |= set((lo * n + hi).tolist())
                continue
            a, b, place = a[~no], b[~no], place[~no]
            self.v[a] = place
            to = np.arange(n)
            to[b] = a
            f = to[self.f]
            f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
            new = np.full(n, -1)
            left = np.unique(f)
            new[left] = np.arange(len(left))
            skip = np.array([(p, q) for p, q in zip(lo[no], hi[no])] + [(k // n, k % n) for k in tried], np.int64).reshape(-1, 2)
            self.f, self.v, self.fixed = new[f], self.v[left], self.fixed[left]
            self.tags = renumber(self.tags, new[to])
            skip = new[to[skip]]
            skip = np.sort(skip[(skip >= 0).all(1)], 1)
            tried = set((skip[:, 0] * len(left) + skip[:, 1]).tolist())

    def flip(self):
        """the diagonal of two triangles is laid the other way where that gives every point more nearly six neighbours"""
        for _ in range(6):
            n = len(self.v)
            e, two, on, _ = self.table()
            go = np.flatnonzero(~on & (two >= 0).all(1))
            a, b = e[go, 0], e[go, 1]
            f1, f2 = self.f[two[go, 0]], self.f[two[go, 1]]
            c, d = f1.sum(1) - a - b, f2.sum(1) - a - b
            many = np.bincount(e.ravel(), minlength=n)
            want = np.full(n, 6)
            want[self.tags[:, :2]] = 6
            want[border(self.f)] = 4
            off = lambda i, by: (many[i] + by - want[i]) ** 2
            gain = off(a, 0) + off(b, 0) + off(c, 0) + off(d, 0) - off(a, -1) - off(b, -1) - off(c, 1) - off(d, 1)
            code = e[:, 0] * n + e[:, 1]
            there = np.isin(np.minimum(c, d) * n + np.maximum(c, d), code)
            ok = (gain > 0) & ~there & (c != d)
            # a comes before b in the first triangle or after it
            ahead = ((f1 == a[:, None]) & (np.roll(f1, -1, 1) == b[:, None])).any(1)
            p, q = np.where(ahead, a, b), np.where(ahead, b, a)
            one, other = np.stack((p, d, c), 1), np.stack((d, q, c), 1)
            v = self.v
            N = crosses(v, f1) + crosses(v, f2)
            for t in (one, other):
                w = crosses(v, t)
                ok &= (w * N).sum(1) > 0.5 * np.linalg.norm(w, axis=1) * np.linalg.norm(N, axis=1)
                ok &= np.linalg.norm(w, axis=1) > 0.15 * self.size**2
            k = np.flatnonzero(ok)
            if not len(k):
                return
            rank = np.empty(len(k))
            rank[np.lexsort((k, -gain[k]))] = np.arange(len(k))
            k = k[self.alone(e[go[k]], rank, e)]
            self.f[two[go[k], 0]], self.f[two[go[k], 1]] = one[k], other[k]

    def relax(self):
        """every point moves to the middle of its neighbours, along the surface; points on a line only along that line"""
        n = len(self.v)
        e = edges(self.f)
        near = lambda e: sparse.coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr()
        A = near(e)
        mid = A @ self.v / np.maximum(np.asarray(A.sum(1)), 1)
        N = normals(self.v, self.f)
        d = mid - self.v
        d -= (d * N).sum(1, keepdims=True) * N
        line = np.zeros(n, bool)
        line[self.tags[:, :2]] = True
        B = near(np.unique(self.tags[:, :2], axis=0))
        d[line] = (B @ self.v / np.maximum(np.asarray(B.sum(1)), 1) - self.v)[line]
        d[self.fixed] = 0
        w = self.v + 0.6 * d
        for number, (tree, p) in self.rails.items():
            i = np.unique(self.tags[self.tags[:, 2] == number, :2])
            i = i[~self.fixed[i]]
            w[i] = p[tree.query(w[i])[1]]
        if self.pull is not None:
            w[~line] = self.pull(w[~line])
        bad = np.unique(self.f[turned(crosses(self.v, self.f), crosses(w, self.f))])
        w[bad] = self.v[bad]
        self.v = w

    def run(self, rounds=8):
        for k in range(rounds):
            self.split()
            self.collapse()
            self.flip()
            self.relax()
            self.relax()
        self.flip()
        return self.v, self.f, self.tags[self.tags[:, 2] != EDGE]


def chain(e):
    """edges in any order -> the points along the line, and whether it is a ring; one for every separate piece"""
    nb = {}
    for a, b in np.asarray(e).tolist():
        nb.setdefault(a, []).append(b)
        nb.setdefault(b, []).append(a)
    out, left = [], set(nb)
    for ends in (True, False):
        for a in sorted(nb):
            if a not in left or ends and len(nb[a]) == 2:
                continue
            path = [a]
            left.discard(a)
            while True:
                go = [b for b in nb[path[-1]] if b in left]
                if not go:
                    break
                path.append(go[0])
                left.discard(go[0])
            if len(path) > 1:
                out.append((np.array(path + path[:1] if not ends and len(path) > 2 else path), not ends and len(path) > 2))
    return out


def loops(f):
    """the open edges as rings of points, one for every opening"""
    return [p[:-1] for p, whole in chain(border(f)) if whole]


def open_up(f, n, cut):
    """separates the triangles along these edges -> triangles, and for every point the one it came from. The side to the left of
    the edges, as they are directed, keeps the old points, so that a side of a zip is the same side all along"""
    ways = set(map(tuple, np.asarray(cut).tolist()))
    keeps = {(t, p) for t, c in enumerate(f.tolist()) for k in range(3) if (c[k], c[(k + 1) % 3]) in ways for p in (c[k], c[(k + 1) % 3])}
    cut = {(min(a, b), max(a, b)) for a, b in np.asarray(cut).tolist()}
    g, origin, around = f.copy(), list(range(n)), {a: [] for e in cut for a in e}
    for t, corners in enumerate(f.tolist()):
        for a in corners:
            if a in around:
                around[a].append(t)
    for a, T in around.items():
        beside = {}
        for t in T:
            for b in f[t].tolist():
                if b != a and (min(a, b), max(a, b)) not in cut:
                    beside.setdefault(b, []).append(t)
        left, parts = set(T), []
        while left:
            part, todo = set(), [min(left)]
            while todo:
                t = todo.pop()
                if t not in part:
                    part.add(t)
                    todo += [u for b in f[t].tolist() if b != a for u in beside.get(b, []) if u not in part]
            left -= part
            parts.append(part)
        parts.sort(key=lambda part: not any((t, a) in keeps for t in part))
        for part in parts[1:]:
            for t in part:
                g[t][f[t] == a] = len(origin)
            origin.append(a)
    return g, np.array(origin)


def finer(n, f, open_edges=()):
    """one step of Loop's rule as a matrix: a coarse garment is drawn with four times the triangles, and round. -> matrix, triangles"""
    e = edges(f)
    code = e[:, 0] * n + e[:, 1]
    at = lambda a, b: n + np.searchsorted(code, np.minimum(a, b) * n + np.maximum(a, b))
    m = [at(f[:, k], f[:, (k + 1) % 3]) for k in range(3)]
    g = np.concatenate((np.stack((f[:, 0], m[0], m[2]), 1), np.stack((f[:, 1], m[1], m[0]), 1), np.stack((f[:, 2], m[2], m[1]), 1), np.stack(m, 1)))
    h = np.sort(half_edges(f), 1)
    i, across = np.searchsorted(code, h[:, 0] * n + h[:, 1]), np.concatenate((f[:, 2], f[:, 0], f[:, 1]))
    many = np.bincount(i, minlength=len(e))
    rim = many == 1
    row, col, w = [], [], []
    add = lambda r, c, x: (row.append(r), col.append(c), w.append(np.broadcast_to(x, np.shape(r)).astype(float)))
    k = np.arange(len(e))
    for q in (0, 1):
        add(n + k, e[:, q], np.where(rim, 0.5, 0.375))
    add(n + i[~rim[i]], across[~rim[i]], 0.125)
    ring = np.zeros(n, bool)
    ring[e[rim]] = True
    deg = np.bincount(e.ravel(), minlength=n)
    b = np.where(deg == 3, 3 / 16, 3 / (8 * np.maximum(deg, 1)))
    p = np.arange(n)
    add(p, p, np.where(ring, 0.75, 1 - deg * b))
    for q in (0, 1):
        inner = ~ring[e[:, q]]
        add(e[inner, q], e[inner, 1 - q], b[e[inner, q]])
        add(e[rim, q], e[rim, 1 - q], 0.125)
    M = sparse.coo_matrix((np.concatenate(w), (np.concatenate(row), np.concatenate(col))), (n + len(e), n)).tocsr()
    return sparse.diags(1 / np.asarray(M.sum(1)).ravel()) @ M, g
