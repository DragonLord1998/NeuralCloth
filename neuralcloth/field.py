"""How far every place is from a closed skin, on a grid, and the surface at any distance from it. Only numpy and scipy, so that it runs in a
browser too."""

import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree
from . import mesh

CLOSE, WIDE = 0.0045, 0.010  # metres between the places on the skin that distances are measured to, for what is near it and for the rest
NEAR = 0.026  # metres; further away the wide net is as good
CORNERS = np.array([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)])
EDGES = np.array([(0, 1), (1, 2), (3, 2), (0, 3), (4, 5), (5, 6), (7, 6), (4, 7), (0, 4), (1, 5), (2, 6), (3, 7)])
SIDES = ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))  # corners in turn, seen from outside


def cube_table():
    """for each of the 256 ways in which the corners of a cube lie inside or outside: the triangles that part them, by edges of the cube.
    On every side of the cube the corners inside are cut off one by one, so that neighbouring cubes always agree"""
    edge = {frozenset(e): k for k, e in enumerate(EDGES.tolist())}
    out = np.full((256, 5, 3), -1)
    for code in range(256):
        into, then = [code >> c & 1 for c in range(8)], {}
        for side in SIDES:
            for k in range(4):
                a, b = side[k], side[(k + 1) % 4]
                if into[a] and not into[b]:  # the line goes from here back to where the inside began
                    j = k
                    while into[side[j - 1]]:
                        j -= 1
                    then[edge[frozenset((a, b))]] = edge[frozenset((side[j], side[j - 1]))]
        n = 0
        while then:
            ring = [next(iter(then))]
            while (q := then.pop(ring[-1])) != ring[0]:
                ring.append(q)
            for k in range(1, len(ring) - 1):
                out[code, n] = ring[0], ring[k + 1], ring[k]  # counterclockwise, seen from outside
                n += 1
    return out


TABLE = cube_table()


class Grid:
    """numbers on a regular grid, and the places between them"""

    def __init__(self, lo, h, a):
        self.lo, self.h, self.a = np.asarray(lo, float), h, a

    def places(self):
        return np.stack(np.meshgrid(*(self.lo[k] + self.h * np.arange(self.a.shape[k]) for k in range(3)), indexing="ij"), -1)

    def __call__(self, p):
        return ndimage.map_coordinates(self.a, ((p - self.lo) / self.h).T, order=1, mode="nearest")

    def slope(self, p):
        e = np.eye(3) * self.h * 0.5
        return mesh.unit(np.stack([self(p + e[k]) - self(p - e[k]) for k in range(3)], 1))

    def onto(self, p, level, rounds=2):
        """the places moved to where the grid has this value"""
        for _ in range(rounds):
            p = p - self.slope(p) * np.clip(self(p) - level, -self.h, self.h)[:, None]
        return p

    def surface(self, level):
        """the surface where the grid has this value, looking to where it is more -> points, triangles"""
        a, n = self.a - level, np.array(self.a.shape)
        cell = np.zeros(n - 1, np.uint8)
        for k, (x, y, z) in enumerate(CORNERS):
            cell |= (a[x : n[0] - 1 + x, y : n[1] - 1 + y, z : n[2] - 1 + z] < 0).astype(np.uint8) << k
        at = np.argwhere((cell > 0) & (cell < 255))
        tri = TABLE[cell[tuple(at.T)]]
        row, k = np.nonzero(tri[:, :, 0] >= 0)
        if not len(row):
            return np.zeros((0, 3)), np.zeros((0, 3), np.int64)
        e = tri[row, k]
        step = np.array([n[1] * n[2], n[2], 1])
        from_, to = ((at[row][:, None] + CORNERS[EDGES[e, s]]) @ step for s in (0, 1))
        code, f = np.unique(np.stack((from_.ravel(), to.ravel()), 1) @ [a.size, 1], return_inverse=True)
        p, q = code // a.size, code % a.size
        u, w = a.ravel()[p], a.ravel()[q]
        spot = lambda i: np.stack(np.unravel_index(i, n), 1)
        # not quite at the corners, so that no triangle shrinks to nothing
        t = np.clip(u / (u - w), 0.01, 0.99)[:, None]
        return self.lo + self.h * (spot(p) * (1 - t) + spot(q) * t), f.reshape(-1, 3)


def expand(many):
    """for rows that each stand for several: the row, and the number within it"""
    row = np.repeat(np.arange(len(many)), many)
    return row, np.arange(len(row)) - np.repeat(np.cumsum(many) - many, many)


def sprinkle(v, f, apart):
    """places all over the triangles, no further apart than this -> places, and the triangle of each"""
    long = np.sqrt(np.max([((v[f[:, k]] - v[f[:, k - 1]]) ** 2).sum(1) for k in range(3)], 0))
    n = np.maximum(np.ceil(long / apart), 1).astype(int)
    row, k = expand((n + 1) * (n + 2) // 2)
    # number k of a triangle of dots: line i, place j
    i = ((np.sqrt(8 * k + 1) - 1) / 2 + 1e-9).astype(int)
    j = k - i * (i + 1) // 2
    m = n[row]
    a, b, c = (v[f[row, q]] for q in range(3))
    return a + (b - a) * ((i - j) / m)[:, None] + (c - a) * (j / m)[:, None], row


def to_triangle(p, a, b, c):
    """how far each place is from its own triangle"""
    ab, ac, ap = b - a, c - a, p - a
    dot = lambda u, w: np.einsum("ij,ij->i", u, w)
    d00, d01, d11, d20, d21 = dot(ab, ab), dot(ab, ac), dot(ac, ac), dot(ap, ab), dot(ap, ac)
    den = np.maximum(d00 * d11 - d01 * d01, 1e-30)
    s, t = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
    best = np.where((s >= 0) & (t >= 0) & (s + t <= 1), ((ap - ab * s[:, None] - ac * t[:, None]) ** 2).sum(1), np.inf)
    for u, w in ((a, ab), (a, ac), (b, c - b)):
        k = np.clip(dot(p - u, w) / np.maximum(dot(w, w), 1e-30), 0, 1)[:, None]
        best = np.minimum(best, ((p - u - w * k) ** 2).sum(1))
    return np.sqrt(best)


def within(v, f, lo, h, size):
    """which places of the grid lie inside: along every column it is counted how often the skin is entered and left"""
    # the columns stand a hair beside the grid, so that none runs along an edge
    x = (v - lo) / h + np.array([1.3e-6, 2.7e-6, 0])
    T = x[f]
    first = np.ceil(T[:, :, :2].min(1)).astype(int)
    last = np.floor(T[:, :, :2].max(1)).astype(int)
    first, last = np.maximum(first, 0), np.minimum(last, np.array(size[:2]) - 1)
    many = np.maximum(last - first + 1, 0)
    row, k = expand(many[:, 0] * many[:, 1])
    i, j = first[row, 0] + k // np.maximum(many[row, 1], 1), first[row, 1] + k % np.maximum(many[row, 1], 1)
    hit, side = np.ones(len(row), bool), np.zeros(len(row))
    w = np.zeros((len(row), 3))
    for q in range(3):
        a, b = f[row, (q + 1) % 3], f[row, (q + 2) % 3]
        turn = np.where(a < b, 1.0, -1.0)  # both triangles at an edge compute the very same number
        a, b = np.minimum(a, b), np.maximum(a, b)
        w[:, q] = turn * ((x[b, 0] - x[a, 0]) * (j - x[a, 1]) - (x[b, 1] - x[a, 1]) * (i - x[a, 0]))
    up, down = (w > 0).all(1), (w < 0).all(1)
    hit = up | down
    side = np.where(up, 1, -1)[hit]
    w, r = w[hit] / w[hit].sum(1, keepdims=True), row[hit]
    z = np.clip(np.ceil((w * T[r][:, :, 2]).sum(1)).astype(int), 0, size[2])
    count = np.zeros((size[0], size[1], size[2] + 1), np.int32)
    np.add.at(count, (i[hit], j[hit], z), side)
    return np.cumsum(count, 2)[:, :, :-1] != 0


def around(v, f, h, room, band):
    """a grid with how far it is to the skin, less than nothing inside, and never more than `band`"""
    lo = v.min(0) - room
    size = tuple((np.ceil((np.ptp(v, axis=0) + 2 * room) / h).astype(int) + 1).tolist())
    g = Grid(lo, h, np.full(size, band))
    skin, own = sprinkle(v, f, WIDE)
    tree = cKDTree(skin)
    rough = Grid(lo, 4 * h, np.zeros([n // 4 + 2 for n in size]))
    d = tree.query(rough.places().reshape(-1, 3), distance_upper_bound=band + 8 * h)[0].reshape(rough.a.shape)
    near = np.isfinite(d).repeat(4, 0).repeat(4, 1).repeat(4, 2)[: size[0], : size[1], : size[2]]
    at = np.argwhere(near)
    d, i = tree.query(lo + h * at, distance_upper_bound=band)
    ok = np.isfinite(d)
    at, d, i = at[ok], d[ok], own[i[ok]]
    m = d < NEAR
    skin, own = sprinkle(v, f, CLOSE)
    i[m] = own[cKDTree(skin).query(lo + h * at[m])[1]]
    g.a[tuple(at.T)] = np.minimum(to_triangle(lo + h * at, *(v[f[i, k]] for k in range(3))), band)
    g.a[within(v, f, lo, h, size)] *= -1
    return g
