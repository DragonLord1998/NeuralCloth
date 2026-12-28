"""How much of what always has to stay covered can be seen past the clothes: hips, seat and bust, which the characters mark in the fourth byte of `_MARKS` on
their suit. Somebody looks from 16 sides, level and from 15 and 35 degrees above. Tight fabric presses the skin in, so a line of sight begins 15 mm below the
skin that is told here. What only shows through a crack of less than 3 mm, as along a closed zip, does not count."""

import json
import struct
import numpy as np
import warp as wp
from neuralcloth import mesh
from neuralcloth.body import Body

NUMBERS = {5121: ("u1", 1), 5123: ("<u2", 2), 5125: ("<u4", 4), 5126: ("<f4", 4)}
WIDTHS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
WAYS = np.array([[np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)] for a in np.arange(16) * np.pi / 8 for b in np.radians([0, 15, 35])])


@wp.kernel
def looks(
    fabric: wp.uint64,
    skin: wp.uint64,
    x: wp.array(dtype=wp.vec3),
    below: wp.array(dtype=wp.vec3),
    way: wp.array(dtype=wp.vec3),
    hidden: wp.array(dtype=wp.int32),
):
    i = wp.tid()
    far = wp.mesh_query_ray(fabric, below[i], way[i], 2.0)
    close = wp.mesh_query_ray(fabric, below[i], wp.normalize(x[i] - below[i]), 0.02)
    body = wp.mesh_query_ray(skin, x[i], way[i], 2.0)
    hidden[i] = wp.where(far.result or close.result or body.result, 1, 0)


def marked(path, b):
    """the points of the skin that always have to stay covered"""
    raw = path.read_bytes()
    size = struct.unpack("<I", raw[12:16])[0]
    g, data = json.loads(raw[20 : 20 + size]), raw[28 + size :]

    def numbers(i):
        a = g["accessors"][i]
        v = g["bufferViews"][a["bufferView"]]
        kind, wide = NUMBERS[a["componentType"]]
        many = WIDTHS[a["type"]]
        at = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        return np.ndarray((a["count"], many), kind, data, at, (v.get("byteStride", wide * many), wide)).copy()

    marks, seen = [], {}
    for node in g["nodes"]:
        if "mesh" not in node or "skin" not in node:
            continue
        for part in g["meshes"][node["mesh"]]["primitives"]:
            a = part["attributes"]
            if part.get("mode", 4) != 4 or "JOINTS_0" not in a:
                continue
            key = (node["skin"], *sorted(a.items()))  # parts may share one list of points
            if key not in seen:
                seen[key] = len(marks)
                marks.append(np.full(g["accessors"][a["POSITION"]]["count"], 255.0))
            if "suit" in g["materials"][part["material"]].get("name", "").lower() and "_MARKS" in a:
                i = np.unique(numbers(part["indices"]))
                marks[seen[key]][i] = numbers(a["_MARKS"])[i, 3]
    marks, on = np.concatenate(marks), np.full(len(b.file), 255.0)
    assert len(marks) == len(b.own), (len(marks), len(b.own))
    np.minimum.at(on, b.own[b.own >= 0], marks[b.own >= 0])
    assert (on <= 55).sum() > 100, "this character marks nothing that has to stay covered"
    return np.flatnonzero(on <= 55)


class Covered:
    """path: the .glb of character c"""

    def __init__(self, path, c):
        self.b = Body(c)
        self.points = marked(path, self.b)
        self.low = self.b.common[self.points][:, 1] < self.b.level["waist"]  # hips and seat; the others are at the bust

    def shows(self, x, faces, bones, skin=None):
        """x: places of the fabric, bones: 12 numbers each -> which of `points` can be seen. skin: where it is drawn, if x is what is drawn too. There it is
        pressed in already, by centimetres on a seat, and a line of sight begins right below it"""
        b, mine = self.b, self.points
        m = np.asarray(bones, float).reshape(-1, 3, 4)[b.bones]
        s = np.einsum("nk,nkab,nb->na", b.weights, m[..., :3], b.file) + np.einsum("nk,nka->na", b.weights, m[..., 3]) if skin is None else skin
        deep = 0.015 if skin is None else 0.002
        out = mesh.normals(s, b.f)
        points, indices = (lambda a: wp.array(a.astype(np.float32), dtype=wp.vec3)), (lambda f: wp.array(f.astype(np.int32).ravel(), dtype=wp.int32))
        fabric, skin = wp.Mesh(points(x), indices(faces)), wp.Mesh(points(s), indices(b.f))
        i, j = np.nonzero(out[mine] @ WAYS.T > 0.2)

        def free(i, j, aside=0.0):
            hidden, at, up = wp.zeros(len(i), dtype=wp.int32), s[mine[i]] + aside, out[mine[i]]
            wp.launch(looks, len(i), [fabric.id, skin.id, points(at + 0.002 * up), points(at - deep * up), points(WAYS[j])], [hidden])
            return hidden.numpy() == 0

        ok = free(i, j)
        i, j = i[ok], j[ok]
        if len(i):
            u = np.cross(WAYS[j], [0, 1, 0.01])
            u *= 0.003 / np.linalg.norm(u, axis=1, keepdims=True)
            v = np.cross(WAYS[j], u)
            i = i[sum(free(i, j, o).astype(int) for o in (u, -u, v, -v)) >= 3]
        return np.unique(i)
