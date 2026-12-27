"""The fabric solver NeDO (https://github.com/zhojyu/nedo, Apache-2.0) on a graphics card or on the processor.

NeDO is written for NVIDIA cards. Three things stand in the way of the processor, and all three are worked around here, without
changing its files: it asks for the stream of a card, it compiles its network with Triton, and it looks for contacts with CUDA code."""

import hashlib
import importlib.util
import os
import sys
import types
import urllib.request
from pathlib import Path
import torch
import warp as wp

COMMIT = "c9134bfb432291fb196ecbac6e19c8f402718c62"
WEIGHTS = "checkpoints/2026-12-05.pt"
SUM = "2be06733c735120e89ad008b1a79e216290a3026db9b83d5cb6389e06b3c498f"


class Nothing:
    """stands for Triton where it is not installed: its functions are only described when NeDO is loaded, and never called on the processor"""

    def __getattr__(self, name):
        return Nothing()

    def __getitem__(self, name):
        return self

    def __call__(self, *a, **k):
        return a[0] if a and callable(a[0]) else self


def without_triton():
    if "triton" in sys.modules or importlib.util.find_spec("triton"):
        return
    for name in ("triton", "triton.language", "triton.language.extra", "triton.language.extra.cuda", "triton.language.extra.cuda.libdevice"):
        m = types.ModuleType(name)
        m.__path__ = []
        m.__getattr__ = lambda k: Nothing()
        sys.modules[name] = m
        above, _, last = name.rpartition(".")
        if above:
            setattr(sys.modules[above], last, m)
    top = sys.modules["triton"]
    top.jit = lambda f=None, **k: f if f else (lambda g: g)
    top.cdiv = lambda a, b: (a + b - 1) // b
    top.next_power_of_2 = lambda n: 1 << max(int(n) - 1, 0).bit_length()


def load():
    """the parts of NeDO that are used here. A copy of its repo can be named in NEDO; otherwise the installed package is taken"""
    if os.environ.get("NEDO") and os.environ["NEDO"] not in sys.path:
        sys.path.insert(0, os.environ["NEDO"])
    without_triton()
    wp.config.quiet = True
    from nedo import warp_utils
    from nedo.config import Material, PhysicsConfig, SolverConfig
    from nedo.energy import StitchEnergy
    from nedo.model import ModelBuilder
    from nedo.nn.fused import FusedOptimizer
    from nedo.nn.network import LearnedOptimizer
    from nedo.solver.solver import Solver
    from nedo.state import ContactPairs, Control, State

    if not hasattr(warp_utils.KernelLauncher, "on_card"):
        fused, launch = FusedOptimizer.supports, warp_utils.KernelLauncher.launch
        warp_utils.KernelLauncher.on_card = launch

        def either(self, kernel, count, inputs, *, device=None):
            dev = warp_utils._arg_device(inputs[0]) if device is None else wp.get_device(device)
            if dev.is_cuda:
                return launch(self, kernel, count, inputs, device=device)
            wp.launch(kernel, count, inputs=[warp_utils._to_warp_arg(v) for v in inputs], device=dev)

        warp_utils.KernelLauncher.launch = either
        FusedOptimizer.supports = staticmethod(lambda n: next(n.parameters()).is_cuda and fused(n))
    return types.SimpleNamespace(
        Material=Material,
        PhysicsConfig=PhysicsConfig,
        SolverConfig=SolverConfig,
        StitchEnergy=StitchEnergy,
        ModelBuilder=ModelBuilder,
        LearnedOptimizer=LearnedOptimizer,
        Solver=Solver,
        ContactPairs=ContactPairs,
        Control=Control,
        State=State,
    )


def weights():
    """the trained network of NeDO (0.5 MB): from the copy named in NEDO, or fetched once from its repo and checked"""
    if os.environ.get("NEDO"):
        p = Path(os.environ["NEDO"]) / WEIGHTS
        if p.exists():
            return p
    p = Path(os.environ.get("XDG_CACHE_HOME", Path.home() / ".cache")) / "neuralcloth" / f"nedo-{Path(WEIGHTS).name}"
    if not p.exists():
        with urllib.request.urlopen(f"https://raw.githubusercontent.com/zhojyu/nedo/{COMMIT}/{WEIGHTS}", timeout=60) as r:
            data = r.read()
        if hashlib.sha256(data).hexdigest() != SUM:
            raise ValueError("the network of NeDO that was fetched is not the one this version was tested with")
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data)
    return p


def network(N, device):
    d = torch.load(weights(), map_location="cpu", weights_only=True)
    net = N.LearnedOptimizer(**d["config"]["network"])
    net.load_state_dict(d["network"])
    return net.to(device).eval().requires_grad_(False)


# ---- contacts on the processor ----
@wp.func
def gap(a: wp.vec3, b: wp.vec3, c: wp.vec3, p: wp.vec3):
    """distance from p to the triangle a b c"""
    ab = b - a
    ac = c - a
    ap = p - a
    d1 = wp.dot(ab, ap)
    d2 = wp.dot(ac, ap)
    if d1 <= 0.0 and d2 <= 0.0:
        return wp.length(ap)
    bp = p - b
    d3 = wp.dot(ab, bp)
    d4 = wp.dot(ac, bp)
    if d3 >= 0.0 and d4 <= d3:
        return wp.length(bp)
    vc = d1 * d4 - d3 * d2
    if vc <= 0.0 and d1 >= 0.0 and d3 <= 0.0:
        return wp.length(ap - ab * (d1 / wp.max(d1 - d3, 1e-20)))
    cp = p - c
    d5 = wp.dot(ab, cp)
    d6 = wp.dot(ac, cp)
    if d6 >= 0.0 and d5 <= d6:
        return wp.length(cp)
    vb = d5 * d2 - d1 * d6
    if vb <= 0.0 and d2 >= 0.0 and d6 <= 0.0:
        return wp.length(ap - ac * (d2 / wp.max(d2 - d6, 1e-20)))
    va = d3 * d6 - d5 * d4
    if va <= 0.0 and d4 - d3 >= 0.0 and d5 - d6 >= 0.0:
        return wp.length(bp - (c - b) * ((d4 - d3) / wp.max((d4 - d3) + (d5 - d6), 1e-20)))
    return wp.abs(wp.dot(ap, wp.normalize(wp.cross(ab, ac))))


@wp.kernel(enable_backward=False)
def points_near(
    mesh: wp.uint64,
    x: wp.array(dtype=wp.vec3),
    f: wp.array(dtype=wp.int32, ndim=2),
    r: float,
    start: wp.array(dtype=wp.int32),
    out: wp.array(dtype=wp.int32),
    n: wp.array(dtype=wp.int32),
):
    """the triangles within r of every point; the first round counts, the second writes them down"""
    i = wp.tid()
    p = x[i]
    d = wp.vec3(r, r, r)
    q = wp.mesh_query_aabb(mesh, p - d, p + d)
    t = int(0)
    c = int(0)
    while wp.mesh_query_aabb_next(q, t):
        a, b, e = f[t, 0], f[t, 1], f[t, 2]
        if i == a or i == b or i == e:
            continue
        if gap(x[a], x[b], x[e], p) >= r:
            continue
        if out.shape[0] > 0:
            out[start[i] + c] = t
        c += 1
    n[i] = c


@wp.kernel(enable_backward=False)
def edges_near(
    tree: wp.uint64,
    x: wp.array(dtype=wp.vec3),
    f: wp.array(dtype=wp.int32, ndim=2),
    r: float,
    start: wp.array(dtype=wp.int32),
    out: wp.array(dtype=wp.int32),
    n: wp.array(dtype=wp.int32),
):
    """the edges within r of every edge, each pair once"""
    i = wp.tid()
    a, b = f[i, 0], f[i, 1]
    d = wp.vec3(r, r, r)
    q = wp.bvh_query_aabb(tree, wp.min(x[a], x[b]) - d, wp.max(x[a], x[b]) + d)
    t = int(0)
    c = int(0)
    while wp.bvh_query_next(q, t):
        if t <= i:
            continue
        g, h = f[t, 0], f[t, 1]
        if a == g or a == h or b == g or b == h:
            continue
        s = wp.closest_point_edge_edge(x[a], x[b], x[g], x[h], 1e-9)
        if s[2] >= r:
            continue
        if out.shape[0] > 0:
            out[start[i] + c] = t
        c += 1
    n[i] = c


class Finder:
    """finds the same pairs of points and triangles, and of edges, as the search on the graphics card"""

    def __init__(self, model, config=None):
        self.model, self.config, self.pairs = model, config, None

    @staticmethod
    def look(kernel, tree, x, f, r, rows):
        n, none = wp.zeros(rows, dtype=wp.int32, device="cpu"), wp.zeros(0, dtype=wp.int32, device="cpu")
        wp.launch(kernel, rows, inputs=[tree, x, f, r, none, none, n], device="cpu")
        c = wp.to_torch(n)
        s = torch.cat((c.new_zeros(1), c.cumsum(0, dtype=torch.int32)))
        out = wp.zeros(max(int(s[-1]), 1), dtype=wp.int32, device="cpu")
        first = torch.repeat_interleave(torch.arange(rows, dtype=torch.int32), c.long())
        wp.launch(kernel, rows, inputs=[tree, x, f, r, wp.from_torch(s.contiguous()), out, n], device="cpu")
        return first, wp.to_torch(out)[: int(s[-1])]

    @staticmethod
    def without(a, b, width, keys):
        """neighbours in the fabric are no contacts"""
        if not keys.numel() or not len(a):
            return a, b
        k = a.long() * width + b.long()
        far = keys[torch.searchsorted(keys, k).clamp(max=len(keys) - 1)] != k
        return a[far], b[far]

    @torch.no_grad()
    def detect(self, positions, radius, *, edge_eps=None, capture=False):
        M, r = self.model, float(radius)
        p = positions.float().contiguous().clone()
        x, F, E = wp.from_torch(p, dtype=wp.vec3), M.faces.int().contiguous(), M.edges.int().contiguous()
        mesh = wp.Mesh(x, wp.from_torch(F.reshape(-1).contiguous()))
        a, b = self.look(points_near, mesh.id, x, wp.from_torch(F), r, len(p))
        a, b = self.without(a, b, len(F), M.vertex_triangle_filter)
        u, v = p[E[:, 0].long()], p[E[:, 1].long()]
        tree = wp.Bvh(wp.from_torch(torch.minimum(u, v), dtype=wp.vec3), wp.from_torch(torch.maximum(u, v), dtype=wp.vec3))
        c, d = self.look(edges_near, tree.id, x, wp.from_torch(E), r, len(E))
        c, d = self.without(c, d, len(E), M.edge_edge_filter)
        from nedo.state import ContactPairs

        self.pairs = (len(a), len(c))
        return ContactPairs(*(q.int().contiguous() for q in (a, b, c, d)))
