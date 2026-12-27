"""Questions to surfaces: which edges run through a triangle, which points lie under the skin, and how to get them out again."""

import numpy as np
import torch
import warp as wp

wp.config.quiet = True
wp.init()


class Surface:
    """triangles with a tree for fast questions"""

    def __init__(self, x, f):
        self.x = x.detach().float().contiguous().clone()
        self.f = f.to(torch.int32).reshape(-1).contiguous()
        self.wx, self.wf = wp.from_torch(self.x, dtype=wp.vec3), wp.from_torch(self.f)
        self.mesh = wp.Mesh(self.wx, self.wf)

    def update(self, x):
        self.x.copy_(x)
        self.mesh.refit()


@wp.func
def runs_through(x: wp.array(dtype=wp.vec3), a: wp.vec3, b: wp.vec3, u: int, v: int, w: int) -> bool:
    """does the edge a-b run through the triangle u, v, w? In double precision, as layers of fabric lie close together"""
    o = wp.vec3d(wp.float64(x[u][0]), wp.float64(x[u][1]), wp.float64(x[u][2]))
    A = wp.vec3d(wp.float64(a[0]), wp.float64(a[1]), wp.float64(a[2])) - o
    B = wp.vec3d(wp.float64(b[0]), wp.float64(b[1]), wp.float64(b[2])) - o
    P = wp.vec3d(wp.float64(x[v][0]), wp.float64(x[v][1]), wp.float64(x[v][2])) - o
    Q = wp.vec3d(wp.float64(x[w][0]), wp.float64(x[w][1]), wp.float64(x[w][2])) - o
    N = wp.cross(P, Q)
    s0 = wp.dot(N, A)
    s1 = wp.dot(N, B)
    if s0 * s1 > wp.float64(0.0) or s0 == s1:
        return False
    c = A + (B - A) * (s0 / (s0 - s1))
    zero = wp.float64(0.0)
    return wp.dot(N, wp.cross(P, c)) >= zero and wp.dot(N, wp.cross(Q - P, c - P)) >= zero and wp.dot(N, wp.cross(-Q, c - Q)) >= zero


@wp.kernel(enable_backward=False)
def crossings(
    mesh: wp.uint64,
    x: wp.array(dtype=wp.vec3),
    f: wp.array(dtype=int),
    e: wp.array(dtype=wp.vec2i),
    same: wp.array(dtype=int),
    hits: wp.array(dtype=int),
    marks: wp.array(dtype=int),
):
    """counts edges that cross a triangle which shares none of their points; the two sides of a zip count as one point. marks: the points involved"""
    i = e[wp.tid()][0]
    j = e[wp.tid()][1]
    q = wp.mesh_query_aabb(mesh, wp.min(x[i], x[j]), wp.max(x[i], x[j]))
    t = int(0)
    while wp.mesh_query_aabb_next(q, t):
        u, v, w = f[3 * t], f[3 * t + 1], f[3 * t + 2]
        p, r = same[i], same[j]
        if p == same[u] or p == same[v] or p == same[w] or r == same[u] or r == same[v] or r == same[w]:
            continue
        if not runs_through(x, x[i], x[j], u, v, w):
            continue
        wp.atomic_add(hits, 0, 1)
        marks[i] = 1
        marks[j] = 1
        marks[u] = 1
        marks[v] = 1
        marks[w] = 1


@wp.kernel(enable_backward=False)
def under(mesh: wp.uint64, x: wp.array(dtype=wp.vec3), deep: float, hits: wp.array(dtype=int), most: wp.array(dtype=float)):
    p = x[wp.tid()]
    q = wp.mesh_query_point_sign_normal(mesh, p, deep)
    if q.result and q.sign < 0.0:
        wp.atomic_add(hits, 0, 1)
        wp.atomic_max(most, 0, wp.length(p - wp.mesh_eval_position(mesh, q.face, q.u, q.v)))


@wp.kernel(enable_backward=False)
def rescue(
    mesh: wp.uint64,
    moved: wp.array(dtype=wp.vec3),
    x: wp.array(dtype=wp.vec3),
    v: wp.array(dtype=wp.vec3),
    gap: float,
    deep: float,
    out: wp.array(dtype=int),
):
    """a point that a fast limb has run over lies under the skin, and contact would keep it there: put it back on top, moving along with the skin"""
    n = wp.tid()
    q = wp.mesh_query_point_sign_normal(mesh, x[n], deep)
    if not q.result or q.sign >= 0.0:
        return
    a, b, c = wp.mesh_get_index(mesh, 3 * q.face), wp.mesh_get_index(mesh, 3 * q.face + 1), wp.mesh_get_index(mesh, 3 * q.face + 2)
    w = 1.0 - q.u - q.v
    x[n] = wp.mesh_eval_position(mesh, q.face, q.u, q.v) + wp.mesh_eval_face_normal(mesh, q.face) * gap
    v[n] = moved[a] * q.u + moved[b] * q.v + moved[c] * w
    wp.atomic_add(out, 0, 1)


@wp.kernel(enable_backward=False)
def clear(mesh: wp.uint64, x: wp.array(dtype=wp.vec3), gap: wp.array(dtype=float)):
    """moves a point that is closer to the skin than its gap out to that distance"""
    n = wp.tid()
    q = wp.mesh_query_point_sign_normal(mesh, x[n], 0.02)
    if q.result:
        c = wp.mesh_eval_position(mesh, q.face, q.u, q.v)
        d = (x[n] - c) * q.sign
        far = wp.length(d)
        if far * q.sign < gap[n]:
            way = wp.mesh_eval_face_normal(mesh, q.face)
            if far > 1e-4:
                way = d / far
            x[n] = c + way * gap[n]


def crossed(surface, edges, same):
    """how many edges run through triangles, and which points are involved"""
    dev = surface.x.device
    hits, marks = torch.zeros(1, dtype=torch.int32, device=dev), torch.zeros(len(surface.x), dtype=torch.int32, device=dev)
    e, s = edges.to(torch.int32).contiguous(), same.to(torch.int32).contiguous()
    wp.launch(
        crossings,
        len(e),
        inputs=[
            surface.mesh.id,
            surface.wx,
            surface.wf,
            wp.from_torch(e, dtype=wp.vec2i),
            wp.from_torch(s),
            wp.from_torch(hits),
            wp.from_torch(marks),
        ],
        device=surface.wx.device,
    )
    return int(hits[0]), marks > 0


def crossings_of(v, f, same=None):
    """the same for a mesh made of numbers"""
    from .mesh import edges

    s = np.arange(len(v)) if same is None else np.asarray(same)
    t = lambda a, k: torch.tensor(np.ascontiguousarray(a), dtype=k)
    return crossed(Surface(t(v, torch.float32), t(f, torch.int32)), t(edges(np.asarray(f)), torch.int32), t(s, torch.int32))[0]


def inside(surface, x, deep=0.05):
    """how many of these points lie under the surface, and how deep the deepest one, metres"""
    hits, most = torch.zeros(1, dtype=torch.int32, device=x.device), torch.zeros(1, device=x.device)
    where = [surface.mesh.id, wp.from_torch(x.contiguous(), dtype=wp.vec3), deep, wp.from_torch(hits), wp.from_torch(most)]
    wp.launch(under, len(x), inputs=where, device=surface.wx.device)
    return int(hits[0]), float(most[0])


def lift(surface, moved, x, v, gap, deep=0.05):
    """puts every point that lies under the surface, down to this depth, back on top of it; how many there were"""
    out = torch.zeros(1, dtype=torch.int32, device=x.device)
    V = lambda a: wp.from_torch(a.contiguous(), dtype=wp.vec3)
    wp.launch(rescue, len(x), inputs=[surface.mesh.id, V(moved), V(x), V(v), gap, deep, wp.from_torch(out)], device=surface.wx.device)
    return int(out[0])


def keep_clear(surface, x, gap):
    """the same points, nowhere closer to the surface than their gaps"""
    x = x.contiguous().clone()
    g = wp.from_torch(gap.contiguous())
    wp.launch(clear, len(x), inputs=[surface.mesh.id, wp.from_torch(x, dtype=wp.vec3), g], device=surface.wx.device)
    return x
