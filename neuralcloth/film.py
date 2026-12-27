"""Dresses a character, lets it move, and keeps every picture: for a .glb that other programs open, for numpy, and for the page of this repo."""

import numpy as np
from nce.gltf import Writer
from . import mesh
from .fabrics import look


class Film:
    def __init__(self, clothes, fps=30):
        self.clothes, self.fps, self.c = clothes, fps, clothes.character
        self.points, self.dents, self.poses = [], [], []

    def take(self, turns, places):
        """keeps how everything is now"""
        self.points.append(self.clothes.points)
        self.dents.append(self.clothes.cloth.press.sink.cpu().numpy().copy() if self.clothes.cloth.press else np.zeros(len(self.clothes.body.v)))
        self.poses.append((np.array(turns), np.array(places)))

    def play(self, motion, until=None, tell=None):
        """the whole movement from its beginning; tell(part, check) is called after every picture"""
        n = max(1, round((motion.seconds if until is None else until) * self.fps))
        for i in range(n + 1):
            turns, hips = motion.on(self.c, i / self.fps)
            places = self.c.places(turns, hips)
            if i:
                self.clothes.step(turns, places, 1 / self.fps)
            else:
                self.clothes.put_on(turns, places)
            self.take(turns, places)
            if tell:
                tell(i / n)
        return self

    # ---- files ----
    def save(self, path, every=2):
        """.glb: the character in its clothes, moving, for Blender, three.js and others; there every second picture is enough.
        .npz: all numbers"""
        if str(path).endswith(".npz"):
            return self.npz(path)
        if not str(path).endswith(".glb"):
            raise ValueError("films are kept as .glb or .npz")
        return self.glb(path, every)

    def npz(self, path):
        """points: pictures x n x 3, in the room; faces; part_...: which of the faces are made of what; cut: the points as they were cut;
        skin: pictures x (every point of the character's welded skin), how many metres it is pressed in; of: where each point of the
        character is in that skin, or -1"""
        k = self.clothes
        names, colours, first, last = zip(*k.parts)
        np.savez_compressed(
            path,
            points=np.array(self.points, np.float32),
            faces=k.faces,
            cut=k.cut,
            part_fabric=names,
            part_colour=colours,
            part_faces=np.array([first, last]).T,
            skin=np.array(self.dents, np.float32),
            of=k.body.own,
            turns=np.array([p[0] for p in self.poses], np.float32),
            places=np.array([p[1] for p in self.poses], np.float32),
            fps=self.fps,
        )

    def glb(self, path, every):
        c, k, w, shots = self.c, self.clothes, Writer(), list(range(0, len(self.points), every))
        times = w.add(np.array(shots, np.float32) / self.fps)
        nodes, channels, samplers, materials, meshes = [], [], [], [], []

        def moves(node, what, values):
            samplers.append(dict(input=times, output=w.add(values.astype(np.float32)), interpolation="LINEAR"))
            channels.append(dict(sampler=len(samplers) - 1, target=dict(node=node, path=what)))

        # every bone as it is turned and where it is, seen from the bone it hangs on
        M = np.array([c.matrices(*self.poses[i]) for i in shots])
        R, at = M[..., :3], np.einsum("tjab,jb->tja", M[..., :3], c.file_joints) + M[..., 3]
        for j, p in enumerate(c.parent):
            own, place = R[:, j], at[:, j]
            if p >= 0:
                own, place = np.einsum("tba,tbc->tac", R[:, p], own), np.einsum("tba,tb->ta", R[:, p], place - at[:, p])
            q = turns_of(own)
            nodes.append(dict(name=c.names[j], translation=place[0].tolist(), rotation=q[0].tolist()))
            if p >= 0:
                nodes[p].setdefault("children", []).append(j)
            moves(j, "translation", place)
            moves(j, "rotation", q)
        inverse = np.tile(np.eye(4, dtype=np.float32), (len(c.parent), 1, 1))
        inverse[:, 3, :3] = -c.file_joints  # column by column, as the format wants it
        skin = dict(joints=list(range(len(c.parent))), inverseBindMatrices=w.add(inverse.reshape(-1, 16)))

        # the character, without the skin that lies well under fabric
        x, first, own = np.unique(np.column_stack((c.file_points, c.uv)).astype(np.float32), axis=0, return_index=True, return_inverse=True)
        weights = c.weights[first] / c.weights[first].sum(1, keepdims=True)
        shape = dict(
            POSITION=w.add(x[:, :3], target=34962),
            NORMAL=w.add(self.normals()[first].astype(np.float32), target=34962),
            TEXCOORD_0=w.add(x[:, 3:], target=34962),
            JOINTS_0=w.add(c.bones[first].astype(np.uint16), target=34962),
            WEIGHTS_0=w.add(weights.astype(np.float32), target=34962),
        )
        seen, pictures, prims = ~k.hidden[c.faces].all(1), [], []
        for name, a, b in c.parts:
            f = own.ravel()[c.faces[a:b][seen[a:b]]]
            if not len(f):
                continue
            seems = c.looks.get(name, {})
            surface = dict(
                baseColorFactor=[*(float(v) for v in seems.get("colour", (0.6, 0.6, 0.6))[:3]), 1.0], metallicFactor=0.0, roughnessFactor=0.6
            )
            if seems.get("picture"):
                kind, data = seems["picture"]
                w.bin += b"\0" * (-len(w.bin) % 4)
                w.views.append(dict(buffer=0, byteOffset=len(w.bin), byteLength=len(data)))
                w.bin += data
                pictures.append(dict(bufferView=len(w.views) - 1, mimeType=kind))
                surface["baseColorTexture"] = dict(index=len(pictures) - 1)
            prims.append(dict(attributes=shape, indices=w.add(f.astype(np.uint32).ravel(), target=34963), material=len(materials)))
            materials.append(dict(name=name, pbrMetallicRoughness=surface))
        meshes.append(dict(name="character", primitives=prims))
        nodes.append(dict(name="character", mesh=0, skin=0))

        # the clothes: one shape for every picture, and one after the other is switched on
        P = [self.points[i] for i in shots]
        N = [mesh.normals(p.astype(float), k.faces).astype(np.float32) for p in P]
        shape = dict(POSITION=w.add(P[0], target=34962), NORMAL=w.add(N[0], target=34962))
        targets = [dict(POSITION=w.add(p - P[0], target=34962), NORMAL=w.add(n - N[0], target=34962)) for p, n in zip(P[1:], N[1:])]
        prims = []
        for name, colour, a, b in k.parts:
            feel, light = look(name), [((int(colour[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (1, 3, 5)]
            metal = 1.0 if name == "metal" else 0.0
            materials.append(
                dict(
                    name=name,
                    doubleSided=True,
                    pbrMetallicRoughness=dict(baseColorFactor=[*light, 1.0], metallicFactor=metal, roughnessFactor=feel["rough"]),
                )
            )
            q = dict(attributes=shape, indices=w.add(k.faces[a:b].astype(np.uint32).ravel(), target=34963), material=len(materials) - 1)
            prims.append(q | (dict(targets=targets) if targets else {}))
        cloth = dict(name="clothes", primitives=prims)
        if targets:
            cloth["weights"] = [0.0] * len(targets)
        meshes.append(cloth)
        nodes.append(dict(name="clothes", mesh=1))
        if targets:
            moves(len(nodes) - 1, "weights", np.eye(len(shots), dtype=np.float32)[:, 1:].reshape(-1))
        rest = dict(textures=[dict(source=i) for i in range(len(pictures))], images=pictures) if pictures else {}
        loose = [j for j, p in enumerate(c.parent) if p < 0] + list(range(len(c.parent), len(nodes)))
        w.save(
            path,
            scene=0,
            scenes=[dict(nodes=loose)],
            extras=dict(neural_character=dict(version=1, roles={r: c.names[j] for r, j in c.roles.items()})),
            nodes=nodes,
            meshes=meshes,
            skins=[skin],
            materials=materials,
            animations=[dict(name="film", channels=channels, samplers=samplers)],
            **rest,
        )

    def normals(self):
        """of every point of the character, in the numbers of its file"""
        b = self.clothes.body
        n, have = np.zeros((len(self.c.points), 3)), b.own >= 0
        n[have] = mesh.normals(b.file, b.f)[b.own[have]]
        n[~have] = (0, 0, 1)
        return n

    def skin(self, i):
        """the skin in picture i, with what the clothes press in"""
        b = self.clothes.body
        x = b.posed(*self.poses[i])
        return x - mesh.normals(x, b.f) * self.dents[i][:, None]


def turns_of(R):
    """3 x 3 -> x, y, z, w, without jumps from one picture to the next"""
    from scipy.spatial.transform import Rotation

    q = Rotation.from_matrix(R.reshape(-1, 3, 3)).as_quat().reshape(*R.shape[:-2], 4)
    for i in range(1, len(q)):
        q[i] = np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -q[i], q[i])
    return q
