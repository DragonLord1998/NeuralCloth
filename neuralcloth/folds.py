"""Small folds for pictures of somebody who stands still. Tight fabric that has slid up gathers at the waist in folds a finger wide, far too
small for the points that are simulated. Here a much finer fabric is laid over the simulated one and only forms what that cannot: its threads
keep their length, it bends, stays near the simulated fabric and never goes below it. After "Wrinkle Meshes" by Mueller and Chentanez, 2010."""

import numpy as np
from scipy import sparse
from . import mesh


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def beside(n, e):
    """a matrix that gives every point the mean of its neighbours"""
    G = sparse.coo_matrix((np.ones(2 * len(e)), (e.T.ravel(), e[:, ::-1].T.ravel())), (n, n)).tocsr()
    return sparse.diags(1 / np.maximum(np.asarray(G.sum(1)).ravel(), 1)) @ G


def hinges(f):
    """the two points across every edge that has a triangle on both sides"""
    h = np.sort(mesh.half_edges(f), 1)
    across = np.concatenate((f[:, 2], f[:, 0], f[:, 1]))
    o = np.lexsort(h.T[::-1])
    h, across = h[o], across[o]
    same = (h[1:] == h[:-1]).all(1)
    return np.stack((across[:-1][same], across[1:][same]), 1)


def pulls(n, pairs, share):
    """matrices for `rounds`: from points to threads, and from threads back to the mean of their pulls"""
    k = np.arange(len(pairs))
    D = sparse.coo_matrix((np.r_[-np.ones(len(k)), np.ones(len(k))], (np.r_[k, k], np.r_[pairs[:, 0], pairs[:, 1]])), (len(k), n)).tocsr()
    return D, (-0.5 * share) * D.T.tocsr(), np.bincount(pairs.ravel(), minlength=n) * share


def lift(x, f, clear, wide=0.03, step=0.0015, rounds=14):
    """brings fabric off the skin without a dent or a bump: where one point has to go out, everything within `wide` metres goes along, a little
    at a time. clear: from points to the same points, no closer to the skin than allowed"""
    e = mesh.edges(f)
    G = beside(len(x), e)
    near = G.copy()
    near.data[:] = 1
    rings = max(2, int(wide / np.linalg.norm(x[e[:, 1]] - x[e[:, 0]], axis=1).mean()))
    for _ in range(rounds):
        out = mesh.normals(x, f)
        far = np.minimum(np.linalg.norm(clear(x) - x, axis=1), step)
        if far.max() < 2e-4:
            break
        for _ in range(rings // 2):
            far = np.maximum(far, near.multiply(far).max(axis=1).toarray().ravel())
        for _ in range(rings**2 // 2):
            far = G @ far
        x = x + out * far[:, None]
    return x


def fold(x, f, spare, size=0.015, up=(0, 1, 0), most=0.005, rounds=300, seed=7):
    """x, f: fine fabric, with at least four points to a fold. spare: for every point how much longer than its place it is along `up`; 0.1 is
    10 percent. size: metres from one fold to the next. most: how far a fold may stand out. Points at an edge of the fabric stay where they are"""
    n, up, dice = len(x), np.asarray(up, float), np.random.default_rng(seed)
    e = mesh.edges(f)
    across, G, out = hinges(f), beside(n, e), mesh.normals(x, f)
    free = np.ones(n)
    free[np.unique(mesh.border(f))] = 0

    def noise(wide):
        a = dice.normal(size=n)
        for _ in range(wide):
            a = G @ a
        return (a - a.mean()) / max(a.std(), 1e-12)

    def longer(p, more):
        d = x[p[:, 1]] - x[p[:, 0]]
        long = np.linalg.norm(d, axis=1)
        part = np.abs(d @ up) / np.maximum(long, 1e-12)
        return long * np.sqrt((part * (1 + more[p].mean(1))) ** 2 + 1 - part**2)

    near, far = noise(60), noise(250)
    more = np.maximum(spare, 0) * np.clip(1 + 0.25 * noise(14), 0.3, 1.8)
    # it begins as a wave of the size wished for, bent and broken off by chance: folds of that size grow, and none is straight as a ruler
    high = size / np.pi * np.sqrt(more) * np.clip(0.72 + 0.6 * near, 0.08, 1)
    top = np.minimum(2.2 * high, most) * free
    ways = [(*pulls(n, p, share), longer(p, more)) for p, share in ((e, 1.0), (across, 0.25))]
    base, wave = x, np.sin(2 * np.pi * (x @ up / size + 0.22 * near + 0.8 * far))
    x = base + out * np.minimum(high * (1 + wave), top)[:, None]
    many = np.maximum(sum(w[2] for w in ways), 1e-6)[:, None]
    v = np.zeros_like(x)
    for t in range(rounds):
        s = np.zeros_like(x)
        for D, back, _, rest in ways:
            d = D @ x
            long = np.linalg.norm(d, axis=1)
            s += back @ (d * ((long - rest) / np.maximum(long, 1e-12))[:, None])
        r = x + 1.5 * s / many + v * (0.85 if t < rounds - 60 else 0.3) - base
        h = (r * out).sum(1)
        side = (r - out * h[:, None]) * 0.98
        side *= np.minimum(1, 0.004 / np.maximum(np.linalg.norm(side, axis=1), 1e-12))[:, None]
        new = base + (side + out * np.clip(0.997 * h, 0, top)[:, None]) * free[:, None]
        v, x = new - x, new
    return x
