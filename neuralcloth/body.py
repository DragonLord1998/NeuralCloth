"""The body under the clothes: the closed skin of any character, its measurements, and how it moves.

Garments are cut in the fitting pose, arms half down and legs a little apart, so that sleeves and trouser legs have room. Places on the
body are always told in the common pose of the series, where arms point to the sides and legs straight down."""

import numpy as np
import torch
from scipy import ndimage, sparse
from scipy.spatial import cKDTree
import warp as wp
from . import mesh

TALL = 1.70  # recipes give centimetres on a body this tall; on others they grow or shrink with it
ARMS_DOWN, LEGS_OUT = np.radians(42), np.radians(9)
TRUNK = ("hips", "spine", "chest", "collar_l", "collar_r")
BAND = 0.072  # metres around the skin in which distances are known exactly: as far as clothes are cut away from it
KNOWN = {}  # distance fields that have been computed, by body


@wp.kernel(enable_backward=False)
def distance(mesh_id: wp.uint64, p: wp.array(dtype=wp.vec3), far: float, out: wp.array(dtype=float)):
    q = wp.mesh_query_point_sign_winding_number(mesh_id, p[wp.tid()], far)
    out[wp.tid()] = 99.0
    if q.result:
        out[wp.tid()] = q.sign * wp.length(p[wp.tid()] - wp.mesh_eval_position(mesh_id, q.face, q.u, q.v))


def round_z(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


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
        """the surface where the grid has this value, looking outwards"""
        wp.init()
        m = wp.MarchingCubes(*self.a.shape, device="cpu")
        m.surface(wp.array(self.a.astype(np.float32), dtype=float, device="cpu"), float(level))
        v, f = m.verts.numpy().astype(float), m.indices.numpy().reshape(-1, 3).astype(np.int64)
        if not len(f):
            return v, f
        v = v * self.h + self.lo
        f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
        return v, f if (mesh.crosses(v, f) * self.slope(v[f].mean(1))).sum() > 0 else f[:, ::-1]


class Body:
    """
    v, f        the skin as one closed mesh, in the fitting pose
    common      the same points in the common pose
    level       heights by name ('waist', 'hip', 'chest', ...), in the common pose, metres
    pick, own   which point of the character each point of the skin is, and the other way round (-1: an eye or something loose)
    """

    def __init__(self, character, softness=None):
        """softness: 0 (skin on bone) to 1 (belly) for every point of the character; without it, it is told from the shape of the body"""
        self.c = c = character
        self.skin()
        self.k = c.height / TALL
        self.sides()
        self.measure()
        self.fitting = self.fitting_pose()
        self.v = self.posed(*self.fitting)
        self.n = mesh.normals(self.v, self.f)
        self.tree = cKDTree(self.v)
        self.soft = self.flesh() if softness is None else np.clip(np.asarray(softness, float), 0, 1)[self.pick]

    # ---- one closed skin ----
    def skin(self):
        c = self.c
        x, first, i = np.unique(np.round(c.file_points, 5), axis=0, return_index=True, return_inverse=True)
        i = i.ravel()
        f = i[c.faces]
        f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
        _, once = np.unique(np.sort(f, 1), axis=0, return_index=True)
        f = f[np.sort(once)]
        part = mesh.pieces(len(x), f)[f[:, 0]]
        size = np.bincount(part, mesh.areas(x, f))
        f = f[size[part] > 0.02 * size.max()]  # eyes, lashes, teeth: nothing that clothes lie on
        used = np.unique(f)
        new = np.full(len(x), -1)
        new[used] = np.arange(len(used))
        self.f, self.pick, self.own = new[f], first[used], new[i]
        self.file, self.bones, self.weights = c.file_points[self.pick], c.bones[self.pick], c.weights[self.pick]
        self.open = 0
        for ring in mesh.gaps(self.f):  # every hole and slit gets a lid
            self.open += 1
            have = {tuple(e) for e in mesh.half_edges(self.f).tolist()}
            a, b = ring, np.roll(ring, -1)
            if (int(a[0]), int(b[0])) in have:
                a, b = b, a
            n, q = len(self.file), ring[np.linalg.norm(self.file[ring] - self.file[ring].mean(0), axis=1).argmin()]
            self.file = np.r_[self.file, self.file[ring].mean(0)[None]]
            self.pick, self.bones, self.weights = (
                np.r_[self.pick, self.pick[q]],
                np.r_[self.bones, self.bones[[q]]],
                np.r_[self.weights, self.weights[[q]]],
            )
            self.f = np.r_[self.f, np.column_stack((a, b, np.full(len(a), n)))]
        self.common = self.posed(np.tile(np.eye(3), (len(c.parent), 1, 1)), c.joints)

    def posed(self, turns, places, offset=None):
        """the skin in any pose. offset: how far each point of the character has moved before the bones move it"""
        x = self.file if offset is None else self.file + np.asarray(offset, float)[self.pick]
        M = self.c.matrices(turns, places)[self.bones]
        return np.einsum("nk,nkab,nb->na", self.weights, M[..., :3], x) + np.einsum("nk,nka->na", self.weights, M[..., 3])

    # ---- parts and measurements ----
    def sides(self):
        """the role every bone goes along with"""
        c, by = self.c, {j: r for r, j in self.c.roles.items()}
        self.role = [""] * len(c.parent)
        for j, p in enumerate(c.parent):
            self.role[j] = by.get(j) or (self.role[p] if p >= 0 else "hips")

    def share(self, *starts):
        """how much of every point of the skin hangs on the bones of these parts"""
        on = np.array([r.startswith(starts) for r in self.role])
        return (self.weights * on[self.bones]).sum(1)

    def girth(self, y, on):
        """length of the shortest band around the points of a slice, and how wide and deep it is"""
        p = self.common[on & (np.abs(self.common[:, 1] - y) < 0.012 * self.k)][:, [0, 2]]
        if len(p) < 8:
            return None
        a = np.linspace(0, 2 * np.pi, 64, endpoint=False)
        reach = (p @ np.stack((np.cos(a), np.sin(a)))).max(0)
        return reach.mean() * 2 * np.pi, *np.ptp(p, 0)

    def measure(self):
        J, r, k, x = self.c.joints, self.c.roles, self.k, self.common
        at = lambda n: (J[r[f"{n}_l"]] + J[r[f"{n}_r"]] * [-1, 1, 1]) / 2
        self.shoulder, self.elbow, self.wrist = at("upper_arm"), at("forearm"), at("hand")
        self.thigh, self.knee, self.ankle = at("thigh"), at("shin"), at("foot")
        arm, head = self.share("upper_arm", "forearm", "hand", "thumb", "index", "middle", "ring", "little"), self.share("neck", "head", "eye")
        self.trunk = (arm < 0.3) & (head < 0.3)
        neck, top = J[r["neck"]], J[r["head"]]
        between = (np.abs(x[:, 0]) < 0.012 * k) & self.trunk & (x[:, 1] > self.knee[1])
        crotch = float(x[between, 1].min()) if between.any() else self.thigh[1] - 0.06 * k
        look = lambda lo, hi: [(g[0], y) for y in np.linspace(lo, hi, 40) if (g := self.girth(y, self.trunk))]
        low, chest = J[r["hips"], 1], J[r["chest"], 1]
        slim = look(low + 0.02 * k, chest + 0.35 * (neck[1] - chest))
        waist = min(slim)[1] if slim else (low + chest) / 2
        hip = max(look(crotch + 0.02 * k, waist) or [(0, low)])[1]
        under = (arm > 0.3) & (arm < 0.7) & (x[:, 1] < self.shoulder[1])
        armpit = float(np.quantile(x[under, 1], 0.1)) if under.any() else self.shoulder[1] - 0.06 * k
        chest = max(look(waist + 0.05 * k, max(armpit, waist + 0.08 * k)))[1]
        self.level = dict(neck=float(neck[1]), shoulder=float(self.shoulder[1]), armpit=armpit, chest=chest, waist=waist, hip=hip, crotch=crotch)
        self.level.update(knee=float(self.knee[1]), ankle=float(self.ankle[1]), head=float(top[1]), top=self.c.height)
        self.middle = float(neck[2])
        g = {n: self.girth(self.level[n], self.trunk) for n in ("chest", "waist", "hip")}
        self.around = {n: q[0] for n, q in g.items() if q}
        self.wide = g["chest"][1] / 2
        n = [q for y in np.linspace(neck[1], top[1], 12) if (q := self.girth(y, head > 0.3))]
        self.throat = min(n)[0] / (2 * np.pi) if n else 0.06 * k

    def flesh(self):
        """how soft each place is: by how much lies between skin and bone, and how the trunk is built. A guess that serves any body"""
        J, c, x = self.c.joints, self.c, self.common
        main = self.bones[np.arange(len(x)), self.weights.argmax(1)]
        child = {}
        for j, p in enumerate(c.parent):
            child.setdefault(int(p), j)
        a = J[main]
        b = np.array([J[child.get(int(j), int(j))] for j in main])
        d = b - a
        t = np.clip(((x - a) * d).sum(1) / np.maximum((d * d).sum(1), 1e-9), 0, 1)
        thick = np.linalg.norm(x - a - d * t[:, None], axis=1) / self.k
        most = dict(hips=0.75, spine=0.8, chest=0.4, collar=0.25, upper_arm=0.6, thigh=0.8, shin=0.5, forearm=0.4, neck=0.3)
        firm = np.array([next((v for n, v in most.items() if self.role[j].startswith(n)), 0.12) for j in main])
        limb = np.array([self.role[j].startswith(("upper_arm", "forearm", "thigh", "shin")) for j in main])
        soft = firm * np.where(limb, np.clip((thick - 0.02) / 0.05, 0.15, 1), 1)
        soft = np.where(np.array([self.role[j].startswith("shin") for j in main]) & (self.n[:, 2] > 0.5), 0.12, soft)  # the edge of the shin
        e = mesh.half_edges(self.f)
        A = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(x),) * 2).tocsr()
        A = sparse.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
        for _ in range(8):
            soft = 0.5 * soft + 0.5 * (A @ soft)
        return soft

    # ---- the fitting pose ----
    def fitting_pose(self):
        c = self.c
        turns = np.tile(np.eye(3), (len(c.parent), 1, 1))
        own = {c.roles[f"{n}_{s}"]: round_z(w * a) for n, a in (("upper_arm", -ARMS_DOWN), ("thigh", LEGS_OUT)) for s, w in (("l", 1), ("r", -1))}
        for j, p in enumerate(c.parent):
            turns[j] = own[j] if j in own else turns[p] if p >= 0 else turns[j]
        return turns, c.places(turns)

    def bind(self, p, many=6, reach=0.02):
        """how points close to the skin hang on the bones -> bones, weights of the nearest places of the skin"""
        d, i = self.tree.query(p, many)
        w = np.exp(-(((d - d[:, :1]) / (reach * self.k)) ** 2))
        w /= w.sum(1, keepdims=True)
        return i, w

    def back(self, p):
        """where points close to the skin would be in the common pose"""
        turns, places = self.fitting
        out = np.empty_like(p)
        for a in range(0, len(p), 50000):
            q = p[a : a + 50000]
            i, w = self.bind(q)
            W = np.zeros((len(q), len(turns)))
            for k in range(i.shape[1]):
                np.add.at(W, (np.arange(len(q))[:, None], self.bones[i[:, k]]), w[:, k, None] * self.weights[i[:, k]])
            R = np.einsum("nj,jab->nab", W, turns)
            t = W @ (places - np.einsum("jab,jb->ja", turns, self.c.joints))
            out[a : a + 50000] = np.linalg.solve(R, (q - t)[..., None])[..., 0]
        return out

    def field(self, h=None):
        """how far it is to the skin, on a grid around the body in the fitting pose; less than nothing inside"""
        h = h or 0.0105 * self.k
        key = (hash(self.v.astype(np.float32).tobytes()), round(h, 6))
        if key in KNOWN:
            return KNOWN[key]
        wp.init()
        room = np.array([0.16, 0.06, 0.16]) * self.k
        lo = self.v.min(0) - room
        size = np.ceil((np.ptp(self.v, axis=0) + 2 * room) / h).astype(int) + 1
        g = Grid(lo, h, np.full(tuple(size), 99.0, np.float32))
        rough = Grid(lo, 4 * h, np.zeros(tuple(size // 4 + 2)))
        d = self.tree.query(rough.places().reshape(-1, 3), distance_upper_bound=BAND + 9 * h)[0].reshape(rough.a.shape)
        near = np.isfinite(d).repeat(4, 0).repeat(4, 1).repeat(4, 2)[: size[0], : size[1], : size[2]]
        p = g.places()[near]
        m = wp.Mesh(
            wp.array(self.v.astype(np.float32), dtype=wp.vec3, device="cpu"),
            wp.array(self.f.astype(np.int32).ravel(), dtype=int, device="cpu"),
            support_winding_number=True,
        )
        out = wp.zeros(len(p), dtype=float, device="cpu")
        wp.launch(distance, len(p), inputs=[m.id, wp.array(p.astype(np.float32), dtype=wp.vec3, device="cpu"), BAND, out], device="cpu")
        g.a[near] = out.numpy()
        far = g.a > 50  # nothing is near: outside if it hangs together with the edge of the grid, else deep inside
        group, _ = ndimage.label(far)
        inside = far & (group != group[0, 0, 0])
        g.a[far] = BAND
        g.a[inside] = -BAND
        g.a = g.a.astype(np.float64)
        KNOWN[key] = g
        while len(KNOWN) > 4:
            KNOWN.pop(next(iter(KNOWN)))
        return g


class Posed:
    """the skin in any pose, as tensors on the device the fabric is computed on"""

    def __init__(self, body, device):
        t = lambda a, k=torch.float32: torch.tensor(np.asarray(a), dtype=k, device=device)
        self.body, self.device = body, device
        self.file, self.bones, self.weights, self.f = t(body.file), t(body.bones, torch.long), t(body.weights), t(body.f, torch.long)
        self.pick = t(body.pick, torch.long)

    def matrices(self, turns, places):
        return torch.tensor(self.body.c.matrices(np.asarray(turns, float), np.asarray(places, float)), dtype=torch.float32, device=self.device)

    def move(self, M, x, bones, weights):
        """points of the file, moved by the bones they hang on"""
        A = (weights[:, :, None, None] * M[bones]).sum(1)
        return torch.einsum("nab,nb->na", A[..., :3], x) + A[..., 3]

    def __call__(self, turns, places, offset=None):
        x = self.file if offset is None else self.file + torch.as_tensor(np.asarray(offset, np.float32), device=self.device)[self.pick]
        return self.move(self.matrices(turns, places), x, self.bones, self.weights)

    def normals(self, x):
        f = self.f
        c = torch.linalg.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]])
        n = torch.zeros_like(x)
        for k in range(3):
            n.index_add_(0, f[:, k], c)
        return torch.nn.functional.normalize(n, dim=1)
