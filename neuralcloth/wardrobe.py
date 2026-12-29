"""Outfits that a page can load ready-sewn, as small as they can be: python -m neuralcloth outfits alex.glb sam.glb

outfits/outfits.json says which there are. For every character one file holds what is the same in all outfits, the skin, and one file for each
outfit the rest. Numbers are kept in 65536 steps between the lowest and the highest of their column, 0.03 mm for a place on the body. What a page
can work out by itself is left out (js/packet.js). The files are written again only if something in them has changed."""

import gzip
import hashlib
import json
import struct
from pathlib import Path
import numpy as np
from .areas import Problem

MARK = b"NCLOTH02"
HERE = Path(__file__).resolve().parents[1]
BODY = (
    "skin skin_faces bones weights pick own soft core free limb limb_set other other_set limb_near limb_share scouts parent joints fitting"
).split()  # the same for every outfit
LEFT = "skin_start main feels feels_off".split()  # worked out in the page
UNIT = "weights limb_share still_shares".split()  # rows that add up to one
SIZES = {"u1": 8, "u2": 16, "u4": 32}


def sum_of(data):
    return hashlib.sha256(data).hexdigest()


def shape_of(glb):
    """a sum over what the clothes depend on in a character's file: places, faces, weights and bones. Marks, normals and colours may change without it"""
    long = int.from_bytes(glb[12:16], "little")
    d = json.loads(glb[20 : 20 + long])
    parts = [(*(p["attributes"][k] for k in ("POSITION", "JOINTS_0", "WEIGHTS_0")), p["indices"]) for m in d["meshes"] for p in m["primitives"]]
    views = [d["bufferViews"][d["accessors"][i]["bufferView"]] for i in sum(parts, ()) + tuple(s["inverseBindMatrices"] for s in d["skins"])]
    starts = [28 + long + v.get("byteOffset", 0) for v in views]
    return sum_of(b"".join(glb[a : a + v["byteLength"]] for a, v in zip(starts, views)))


def coded(q, how, bits):
    """whole numbers in columns -> bytes that shrink well. down: only how each row differs from the one before; across: how the columns of a
    row differ from its first"""
    q = q.astype(np.int64)
    d = q.copy()
    if "across" in how:
        d[:, 1:] -= q[:, :1]
    if "down" in how:
        first = d[:, :1] if "across" in how else d
        first[1:] = np.diff(first.copy(), axis=0)
    if how:  # small differences to both sides become small numbers
        half = 1 << (bits - 1)
        d = (d + half) % (1 << bits) - half
        d = d << 1 ^ d >> 63
    return b"".join((d >> s & 255).astype(np.uint8).T.tobytes() for s in range(0, bits, 8))


def squeeze(a):
    """one array -> how to read it, and its bytes"""
    a = np.asarray(a)
    out, q = dict(shape=a.shape), a.reshape(len(a), -1) if a.size else a.reshape(0, 1)
    if a.dtype.kind == "f":
        low, high = (q.min(0), q.max(0)) if a.size else (np.zeros(1), np.zeros(1))
        step = np.where(high > low, (high.astype(float) - low) / 65535, 1.0)
        whole = np.round((q - low.astype(float)) / step)
        lost = np.abs(whole * step + low - q)
        # stiffness goes over many powers of ten: there the steps would be too coarse for the small ones, and all bytes stay
        if q.shape[1] == 1 and (lost > 1e-3 * np.abs(q)).any() and q.min(initial=0) >= 0 and (q[q > 0].min(initial=1) < 1e-3 * high).any():
            return out | dict(kind="f32", how=""), b"".join(
                np.ascontiguousarray(q).view(np.uint8).reshape(len(q), -1)[:, s].tobytes() for s in range(4)
            )
        out |= dict(kind="step", low=[float(v) for v in low], step=[float(v) for v in step])
        q, bits = whole, 16
    else:
        bits = SIZES[a.dtype.str[1:]]
        if bits == 32 and q.max(initial=0) < 65536:
            bits = 16
        out |= dict(kind=f"u{bits}")
    tries = [""] if bits == 8 else ["", "down"] + (["across", "across down"] if q.shape[1] > 1 else [])
    data = {how: coded(q, how, bits) for how in tries}
    how = min(tries, key=lambda h: len(gzip.compress(data[h], 6, mtime=0)))
    return out | dict(how=how), data[how]


def loose(entry, data):
    """what `squeeze` made -> the array again"""
    n, kind, how = entry["shape"][0], entry["kind"], entry["how"]
    wide = int(np.prod(entry["shape"][1:], initial=1))
    bits = {"f32": 32, "step": 16}.get(kind) or int(kind[1:])
    b = np.frombuffer(data, np.uint8, n * wide * bits // 8, entry["at"]).reshape(bits // 8, wide, n).astype(np.int64)
    q = sum(b[s] << 8 * s for s in range(bits // 8)).T
    if kind == "f32":
        return q.astype(np.uint32).view(np.float32).reshape(entry["shape"])
    if how:
        q = q >> 1 ^ -(q & 1)
        if "down" in how:
            k = 1 if "across" in how else wide
            q[:, :k] = np.cumsum(q[:, :k], 0)
        if "across" in how:
            q[:, 1:] += q[:, :1]
        q %= 1 << bits
    if kind == "step":
        return (q * np.array(entry["step"]) + entry["low"]).astype(np.float32).reshape(entry["shape"])
    return q.astype({8: np.uint8, 16: np.uint16, 32: np.uint32}[bits]).reshape(entry["shape"])


def pack(arrays, about):
    entries, data, at = {}, [], 0
    for name, a in arrays.items():
        e, raw = squeeze(a)
        entries[name] = e | dict(at=at) | (dict(unit=1) if name in UNIT else {})
        data.append(raw)
        at += len(raw)
    head = json.dumps(dict(about=about, arrays=entries), separators=(",", ":")).encode()
    return gzip.compress(MARK + struct.pack("<I", len(head)) + head + b"".join(data), 9, mtime=0)


def read(path):
    b = gzip.decompress(Path(path).read_bytes())
    long = struct.unpack("<I", b[8:12])[0]
    head = json.loads(b[12 : 12 + long])
    return head["about"], {k: loose(e, b[12 + long :]) for k, e in head["arrays"].items()}


def orderly(f):
    """triangles in the order of their points: that says the same in half as many bytes"""
    k = f.argmin(1)
    f = np.stack([f[np.arange(len(f)), (k + i) % 3] for i in range(3)], 1)
    return f[np.lexsort(f.T[::-1])]


def split(packet):
    """a packet of `Clothes.prepare` -> what belongs to the character, and what to the outfit"""
    a = {k: v for k, v in packet.items() if k not in LEFT and k != "about"}
    a["skin_faces"] = orderly(a["skin_faces"])
    return {k: a[k] for k in BODY}, {k: v for k, v in a.items() if k not in BODY}


def recipes(outfit):
    """the sum of all that says how an outfit is made"""
    files = [HERE / f"garments/{g}.json" for g in outfit["garments"]] + [HERE / "neuralcloth/fabrics.json"]
    return sum_of(b"".join(json.dumps(json.loads(f.read_text(encoding="utf-8")), sort_keys=True).encode() for f in files))


def sew(character, outfit):
    """-> body and outfit, each as (arrays, about)"""
    import nce
    from . import Clothes

    glb = sum_of(Path(character).read_bytes())
    k = Clothes(nce.load(character), [HERE / f"garments/{g}.json" for g in outfit["garments"]], detail=outfit.get("detail", "coarse"))
    wrong = k.crossed_at_start
    if wrong:
        raise Problem(f"{Path(character).stem}: {outfit['name']} runs through itself in {wrong} places as it is sewn")
    packet = k.prepare()
    body, rest = split(packet)
    skin = sum_of(b"".join(q.tobytes() for q in body.values()))[:16]  # an outfit fits only the body file it was made with
    about = packet["about"] | dict(id=outfit["id"], name=outfit["name"], glb=glb, skin=skin, recipes=recipes(outfit))
    return (body, dict(glb=glb, skin=skin)), (rest, about)


def known(who=None):
    """the list of outfits, or only those for one character: a line without "for" is for everybody"""
    return [q for q in json.loads((HERE / "outfits/outfits.json").read_text(encoding="utf-8")) if who is None or who in q.get("for", [who])]


def shown(outfit, who):
    """what a page can show in a list: the heading it stands under, if it has one, the colour of its outermost garment, and between how many percent it may be
    made looser and tighter, if it has limits of its own. A limit is a number, or one for each character: {"alex": 15, "sam": 30}. How many degrees the arms
    have to hang further out, if it is a jacket over other clothes. And a picture of it, if there is one"""
    outer = json.loads((HERE / f"garments/{outfit['garments'][-1]}.json").read_text(encoding="utf-8"))
    limits = {k: v.get(who) if isinstance(v, dict) else v for k, v in outfit.items() if k in ("loosest", "tightest", "arms")}
    row = {k: outfit[k] for k in ("id", "name", "group") if k in outfit} | {k: v for k, v in limits.items() if v is not None}
    return row | ({"colour": outer["colour"]} if "colour" in outer else {}) | picture(who, outfit["id"])


def picture(who, name):
    file = f"outfits/pictures/{who}/{name}.webp"
    return {"picture": file} if (HERE / file).is_file() else {}


def make(characters, only=None, beside=False):
    """sews all outfits for these characters and writes them down in browser.json. beside: a character with a new shape gets files of its own, so that pages
    which still have the old one stay dressed as they are"""
    where, refused = HERE / "browser.json", []
    text = where.read_text(encoding="utf-8")
    listed = json.loads(text).get("outfits", {})
    for c in map(Path, characters):
        glb, shape, first = sum_of(c.read_bytes()), shape_of(c.read_bytes()), listed.setdefault(c.stem, {})
        version = next((q for q in (first, *first.get("also", ())) if q.get("shape") == shape), None)
        new = version is None and beside
        if new:
            version = dict(body=f"outfits/{c.stem}-{shape[:8]}/body.cloth")
        elif version is None:
            version = first
        else:  # to the clothes it is the same: the files stay as they are, and keep the name of the one they were sewn for
            glb = version["glb"]
        folder = Path(version.get("body", f"outfits/{c.stem}/body.cloth")).parent
        (HERE / folder).mkdir(parents=True, exist_ok=True)
        rows = {q["id"]: q for q in version.get("wear", [])}
        for outfit in known(c.stem):
            if only and outfit["id"] not in only:
                continue
            try:
                body, rest = sew(c, outfit)
            except Problem as e:
                refused.append(str(e))
                rows.pop(outfit["id"], None)
                continue
            body[1]["glb"] = rest[1]["glb"] = glb
            sums = []
            for name, (arrays, about) in (("body", body), (outfit["id"], rest)):
                data, file = pack(arrays, about), HERE / folder / f"{name}.cloth"
                if not file.is_file() or gzip.decompress(file.read_bytes()) != gzip.decompress(data):
                    file.write_bytes(data)
                    print(f"{file.relative_to(HERE)}: {len(data) / 1e3:.0f} KB")
                sums.append(sum_of(file.read_bytes())[:12])
            rows[outfit["id"]] = dict(**shown(outfit, c.stem), file=f"{folder.as_posix()}/{outfit['id']}.cloth", sum=sums[1])
            version.update(glb=glb, shape=shape, hands=rest[1]["hands"], body=f"{folder.as_posix()}/body.cloth", sum=sums[0])
            version["wear"] = [rows[o["id"]] for o in known(c.stem) if o["id"] in rows]
            first.update(picture(c.stem, "suit"))
            if new:
                first["also"], new = [*first.get("also", ()), version], False
    where.write_text(text.rstrip().removesuffix("}").rstrip().split(',\n  "outfits":')[0] + ",\n" + listing(listed) + "\n}\n", encoding="utf-8")
    if refused:
        raise Problem("; ".join(refused))


def listing(listed):
    """one line for each outfit"""
    line = lambda q: json.dumps(q, ensure_ascii=False)

    def lines(q, left):
        rows = [f"{line(k)}: {line(q[k])}" for k in ("picture", "glb", "shape", "hands", "body", "sum") if k in q]
        for name, ones in (("wear", [line(o) for o in q["wear"]]), ("also", [lines(o, left + "    ") for o in q.get("also", ())])):
            if ones:
                rows.append(f"{line(name)}: [\n" + ",\n".join(f"{left}    {o}" for o in ones) + f"\n{left}  ]")
        return "{\n" + ",\n".join(f"{left}  {r}" for r in rows) + f"\n{left}}}"

    return '  "outfits": {\n' + ",\n".join(f"    {line(name)}: {lines(q, '    ')}" for name, q in sorted(listed.items()) if q) + "\n  }"
