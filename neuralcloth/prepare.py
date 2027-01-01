"""Everything the simulation in a browser needs, as one packet of plain arrays: js/clothes.js moves it on the graphics card, without Python.

    packet = Clothes(character, ["garments/tshirt.json"]).prepare()     # {name: array}, and "about": what is no array
    write("tshirt.cloth", packet)

The numbers of the fabrics and of the solver are part of the packet, so that both simulations always use the same ones."""

import json
import struct
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from . import mesh, settings
from .cut import GAP
from .fabrics import fabric

MARK = b"NCLOTH01"
KINDS = {"f4": "f32", "u4": "u32", "u2": "u16", "u1": "u8"}
GRAIN = 0.02  # metres between the places by which the parts of the body feel each other
SEEN, NEIGHBOURS = 0.045, 56  # metres from the fabric within which skin can be pressed, and how many points of it feel each other


def around(body, x, normal, limbs):
    """for each point of the fabric a 3 x 3 matrix that keeps of a direction only its part around the limb, and how far it is from the
    middle of that limb. Everything in the fitting pose"""
    turns, places = body.fitting
    r, way, middle = body.c.roles, np.tile([0.0, 1.0, 0.0], (len(x), 1)), np.tile([0.0, 0.0, body.middle], (len(x), 1))
    middle[:, 1] = x[:, 1]
    for k, names in ((0, ("upper_arm", "forearm", "hand")), (2, ("thigh", "shin", "foot"))):
        for s, sign in (("l", 1), ("r", -1)):
            p = np.array([places[r[f"{n}_{s}"]] for n in names])
            best, near = np.full(len(x), np.inf), np.zeros_like(x)
            axis = np.zeros_like(x)
            for a, b in zip(p[:-1], p[1:]):
                d = b - a
                t = np.clip((x - a) @ d / (d @ d), -0.3, 1.2)[:, None]
                far = np.linalg.norm(x - a - t * d, axis=1)
                m = far < best
                best[m], near[m], axis[m] = far[m], (a + t * d)[m], d / np.linalg.norm(d)
            on = (limbs[:, k] > 0.5) & (x[:, 0] * sign > 0)
            way[on], middle[on] = axis[on], near[on]
    w = np.cross(way, normal)
    w /= np.maximum(np.linalg.norm(w, axis=1, keepdims=True), 1e-6)
    out = x - middle
    out -= (out * way).sum(1, keepdims=True) * way
    return w[:, :, None] * w[:, None], np.maximum(np.linalg.norm(out, axis=1), 0.025)


def hinges(f):
    """every edge between two triangles: the two corners beside it, then its own ends, turned as the solver wants them"""
    h = mesh.half_edges(f)
    beside = np.concatenate((f[:, 2], f[:, 0], f[:, 1]))
    n = f.max() + 1
    code = np.sort(h, 1) @ [n, 1]
    o = np.argsort(code, kind="stable")
    twice = np.flatnonzero(code[o][:-1] == code[o][1:])
    a, b = o[twice], o[twice + 1]
    return np.column_stack((beside[a], beside[b], h[a]))


def shorter(q, i, pull):
    """elastic and belts shorten the fabric along their line"""
    way = mesh.unit(pull[i, :3].sum(1))
    return q - (1 - pull[i, 3].mean(1))[:, None] * (q * way).sum(1, keepdims=True) * way


def rest(body, sewn):
    """the shape the fabric wants to have: two sides of every triangle, and every edge; and the part of each that runs around the body,
    which gets shorter when the garment gets tighter: side - (less + tighter) * part"""
    x, f, e = sewn.x, sewn.f, mesh.edges(sewn.f)
    i, w = body.bind(x)
    turn, radius = around(body, x, mesh.normals(x, f), np.einsum("nk,nkc->nc", w, body.limbs[i]))
    less = np.clip(GAP / radius, 0, 0.25)  # it was cut a little away from the skin; it is sewn as if it lay on it
    out = {}
    for name, q, i in (("first", x[f[:, 1]] - x[f[:, 0]], f), ("second", x[f[:, 2]] - x[f[:, 0]], f), ("edge", x[e[:, 1]] - x[e[:, 0]], e)):
        q = shorter(q, i, sewn.pull)
        out[name], out[f"{name}_round"], out[f"{name}_less"] = q, np.einsum("nac,nc->na", turn[i].mean(1), q), less[i].mean(1)
    del out["second_less"]  # the same as that of the first
    return dict(out, edges=e)


def feel(sewn, names):
    """what each triangle, fold and point is made of"""
    x, f = sewn.x, sewn.f
    fabrics = [fabric(n) for n in names]
    of = lambda k, i: np.array([q[k] for q in fabrics], float)[sewn.layer[i]]
    area = mesh.areas(x, f)
    h = hinges(f)
    hard = np.ones(len(h))
    if len(sewn.hard):
        code = lambda a: np.sort(sewn.same[a.astype(int)], 1) @ [len(x), 1]
        c, back = np.unique(code(sewn.hard[:, :2]), return_inverse=True)
        most = np.zeros(len(c))
        np.maximum.at(most, back.ravel(), sewn.hard[:, 2])
        own = code(h[:, 2:])
        k = np.searchsorted(c, own).clip(max=len(c) - 1)
        hard = np.where(c[k] == own, most[k], 1.0)
    return dict(
        stretch=of("stretch", f[:, 0]),
        area=of("area", f[:, 0]),
        hinge=h,
        fold=of("fold", h[:, 0]) * np.linalg.norm(x[h[:, 3]] - x[h[:, 2]], axis=1) * hard,
        mass=np.bincount(f.ravel(), np.repeat(area * of("weighs", f[:, 0]) / 3, 3), minlength=len(x)),
        on_skin=of("on_skin", np.arange(len(x))),
        on_cloth=of("on_cloth", np.arange(len(x))),
        drinks=of("drinks", np.arange(len(x))),
        dry_long=settings.DRY * of("weighs", np.arange(len(x))) * of("drinks", np.arange(len(x))) / 0.2,
    )


def limbs(body):
    """what `Room` needs: for every point of the skin the place on its bone, and which few places tell how close a limb is to the rest"""
    from .room import limbs_of

    core, main, free, sets = limbs_of(body)
    v = body.v
    few = lambda i: i[np.unique(np.round(v[i] / GRAIN).astype(int), axis=0, return_index=True)[1]]
    out = dict(core=core, main=main, free=free, limb=[], limb_set=[], other=[], other_set=[])
    near, share = np.zeros((len(v), 3), int), np.zeros((len(v), 3))
    first, about = 0, []
    for s, (limb, rest_, how) in enumerate(sets):
        a, b = few(limb), few(rest_)
        d, k = cKDTree(v[a]).query(v[limb], 3)
        w = 1 / (d + 0.002)
        near[limb], share[limb] = first + k, w / w.sum(1, keepdims=True)
        first += len(a)
        about.append(dict(close=how[0], touch=how[1], limbs=len(a), others=len(b)))
        for key, q in (("limb", a), ("limb_set", np.full(len(a), s)), ("other", b), ("other_set", np.full(len(b), s))):
            out[key].append(q)
    out |= {k: np.concatenate(out[k]) for k in ("limb", "limb_set", "other", "other_set")}
    return dict(out, limb_near=near, limb_share=share), about


def pressed(body, sewn):
    """the skin that fabric can press, and which points of it feel each other, the nearest first"""
    v, n = body.v, body.n
    under = np.flatnonzero(cKDTree(sewn.x).query(v, distance_upper_bound=SEEN)[0] < SEEN)
    d, i = cKDTree(v).query(v[under], min(NEIGHBOURS, len(v)), distance_upper_bound=2 * settings.BROADER)
    none = i >= len(v)
    i[none] = 0
    none |= np.einsum("nkd,nd->nk", n[i], n[under]) <= 0.2  # the other side of a thin part
    return dict(under=under, feels=np.where(none, under[:, None], i), feels_off=none)


def stuck(body, x):
    """how every point of the fabric would go along with the bones, if it stuck to the skin: for a character that is put somewhere else"""
    turns, places = body.fitting
    M = body.c.matrices(turns, places)
    i, w = body.bind(x, reach=0.03)
    W = np.zeros((len(x), len(M)))
    for k in range(i.shape[1]):
        np.add.at(W, (np.arange(len(x))[:, None], body.bones[i[:, k]]), w[:, k, None] * body.weights[i[:, k]])
    most = np.argsort(-W, 1)[:, :6]
    share = np.take_along_axis(W, most, 1)
    share /= share.sum(1, keepdims=True)
    A = np.einsum("nk,nkab->nab", share, M[most])
    return dict(still=np.linalg.solve(A[..., :3], (x - A[..., 3])[..., None])[..., 0], still_bones=most, still_shares=share)


def near(body, x, reach=0.10, many=128):
    """a few points of the skin that can come upon the fabric soon: how fast they move tells how many steps a picture needs"""
    d, _ = cKDTree(x).query(body.v, distance_upper_bound=reach)
    i = np.flatnonzero(np.isfinite(d))
    return i[np.linspace(0, len(i) - 1, min(many, len(i))).astype(int)]


def scouts(x, many=512):
    """points spread evenly over the whole skin: always the one that is furthest from all before it. From the nearest one of them the nearest
    point of the skin is found by sliding"""
    out, far = [0], np.linalg.norm(x - x[0], axis=1)
    while len(out) < min(many, len(x)):
        out.append(int(far.argmax()))
        far = np.minimum(far, np.linalg.norm(x - x[out[-1]], axis=1))
    return np.array(out)


def prepare(clothes):
    from .notions import EASING

    k, b, S, c = clothes, clothes.body, clothes.sewn, clothes.character
    room, sets = limbs(b)
    a = dict(
        x=S.x, faces=S.f, layer=S.layer, same=S.same, grip=S.grip, pair=S.pair, pair_zip=S.pair_zip, pair_open=S.pair_open, pair_shut=S.pair_shut,
        **rest(b, S), **feel(S, k.feels), **stuck(b, S.x), **room, **pressed(b, S), near=near(b, S.x), scouts=scouts(b.v),
        skin=b.file, skin_faces=b.f, bones=b.bones, weights=b.weights, pick=b.pick, own=b.own, soft=b.soft, skin_start=b.v,
        parent=np.maximum(np.asarray(c.parent), -1) + 1, joints=c.file_joints, fitting=c.matrices(*b.fitting).reshape(-1, 12),
        shown=k.faces, cut=k.cut, above=k.above, hidden=k.hidden,
    )  # fmt: skip
    if k.finer is not None:
        m = k.finer.tocsr()
        a |= dict(finer_start=m.indptr, finer_from=m.indices, finer_share=m.data)
    if k.trims.n:
        t = k.trims
        a |= dict(trim_a=t.a, trim_b=t.b, trim_w=t.w + 2 * t.firm, trim_off=t.off)  # 2 more: it is firm, see drawTrims
    handles, belts = held(k, a)
    small = lambda names: {n.lower(): float(getattr(settings, n)) for n in names.split()}
    about = dict(
        prepared=1,
        garments=[dict(name=r.get("name", "garment"), fabric=q, snug=float(r.get("snug", 0)) / 100) for r, q in zip(k.recipes, k.feels)],
        # a page that knows no prints or threads sees the plain colour; the first parts are the garments, in the same order
        parts=[list(p) + ([q, k.threads[i]] if i < len(k.threads) else [q] if q else []) for i, (p, q) in enumerate(zip(k.parts, k.prints))],
        zips=[dict(z, long=float(q["long"]), open=float(q["open"])) for z, q in zip(k.zips, S.zips)],
        belts=belts,
        handles=handles,
        fabric_faces=len(k.shown),
        size=float(S.size),
        height=float(c.height),
        hips=int(c.roles["hips"]),
        hands=hands(c),
        rooms=sets,
        press=small("NARROW BROADER BESIDE BROAD ROOM FREE SWELL LESS GIVE LAG REST WEIGHT NEAR HUG CLOSE") | dict(easing=EASING),
        moves=small("RADIUS OWN FIRM ZIP_K ZIP_OPEN ZIP_CLOSE APART FLAT PART FIN FASTEST GROUND CLING AIR JUMP STRIDE FINEST"),
        water=small("CREEP DOWN DRIPS DAMP DRY"),
        solver=dict(gravity=9.81, damping=0.6, own_firm=1000.0, slip=0.05),
    )
    out = {}
    for name, q in a.items():
        q = np.asarray(q)
        if name == "own":
            q = np.where(q < 0, len(b.pick), q)  # an eye: it belongs to no point of the skin
        kind = np.float32 if q.dtype.kind == "f" else np.uint8 if q.dtype.kind == "b" else np.uint32
        out[name] = np.ascontiguousarray(q, kind)
    # numbers of skin points and bones fit into two bytes on all but the finest characters
    for name in ("skin_faces", "feels", "pick", "own", "bones", "main", "still_bones", "limb", "other", "limb_near", "under", "near", "scouts"):
        if out[name].max(initial=0) < 65536:
            out[name] = out[name].astype(np.uint16)
    return dict(out, about=about)


def held(k, a):
    """What a finger can take hold of while the clothes are worn: sliders of zips, buttons, buckles. `slide_path`, `slide_far`: the points of the drawn fabric
    along every zip and how far along it each is, metres; `belt`, `belt_much`: for every triangle the belt over it, from 1, and how much of it lies there"""
    from .sew import track

    S, out, path, far, n = k.sewn, [], [], [], 0
    gone = k.beneath(k.trims.n and len(k.above)) if k.trims.n else None
    for h in k.trims.handles:
        if gone[k.trims.a[h["first"]]]:  # it lies under another garment
            continue
        h = dict(h)
        if "path" in h:
            path.append(h.pop("path"))
            far.append(h.pop("far"))
            h["path"] = [n, n + len(path[-1])]
            n += len(path[-1])
        out.append(h)
    if path:
        a |= dict(slide_path=np.concatenate(path), slide_far=np.concatenate(far).astype(float))
    belts = [q for q in S.lines if q["kind"] == "belt"]
    if belts:
        middle, which, much = S.x[S.f].mean(1), np.zeros(len(S.f), int), np.zeros(len(S.f))
        for i, q in enumerate(belts):
            d = cKDTree(track(S.x[q["path"]])).query(middle)[0]
            on = np.clip((q["half"] + S.size - d) / S.size, 0, 1) * (S.layer[S.f[:, 0]] == S.layer[q["path"][0]])
            which, much = np.where(on > much, i + 1, which), np.maximum(on, much)
        a |= dict(belt=which, belt_much=much)
    return out, [dict(garment=int(S.layer[q["path"][0]])) for q in belts]


def hands(character):
    """the bones of the hands, if it has any"""
    return [int(character.roles[r]) for r in ("hand_l", "hand_r") if r in character.roles]


def moving(character, motion, fps=30):
    """a movement for a page that cannot work one out itself: the matrices of all bones, pictures x bones x 12"""
    at = [motion.on(character, i / fps) for i in range(round(motion.seconds * fps) + 1)]
    return np.array([character.matrices(T, character.places(T, hips)) for T, hips in at], np.float32).reshape(len(at), -1, 12)


def pack(packet):
    """the packet as bytes: the mark, how long the list is, the list as JSON, and the arrays one after the other"""
    arrays, data, at = {}, [], 0
    for name, a in packet.items():
        if name != "about":
            raw = a.tobytes()
            arrays[name] = dict(kind=KINDS[a.dtype.str[1:]], shape=a.shape, at=at)
            data.append(raw + bytes(-len(raw) % 4))
            at += len(data[-1])
    head = json.dumps(dict(about=packet["about"], arrays=arrays), separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    return MARK + struct.pack("<I", len(head)) + head + b"".join(data)


def write(path, packet):
    Path(path).write_bytes(pack(packet))
    return Path(path)
