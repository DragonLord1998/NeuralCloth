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


def make(characters, only=None):
    """sews all outfits for these characters and writes them down in browser.json"""
    where, refused = HERE / "browser.json", []
    text = where.read_text(encoding="utf-8")
    listed = json.loads(text).get("outfits", {})
    for c in map(Path, characters):
        folder = HERE / "outfits" / c.stem
        folder.mkdir(parents=True, exist_ok=True)
        rows = {q["id"]: q for q in listed.get(c.stem, {}).get("wear", [])}
        for outfit in known(c.stem):
            if only and outfit["id"] not in only:
                continue
            try:
                body, rest = sew(c, outfit)
            except Problem as e:
                refused.append(str(e))
                rows.pop(outfit["id"], None)
                continue
            sums = []
            for name, (arrays, about) in (("body", body), (outfit["id"], rest)):
                data, file = pack(arrays, about), folder / f"{name}.cloth"
                if not file.is_file() or gzip.decompress(file.read_bytes()) != gzip.decompress(data):
                    file.write_bytes(data)
                    print(f"{file.relative_to(HERE)}: {len(data) / 1e3:.0f} KB")
                sums.append(sum_of(file.read_bytes())[:12])
            listed[c.stem] = dict(glb=body[1]["glb"], hands=rest[1]["hands"], body=f"outfits/{c.stem}/body.cloth", sum=sums[0], wear=[])
            rows[outfit["id"]] = dict(id=outfit["id"], name=outfit["name"], file=f"outfits/{c.stem}/{outfit['id']}.cloth", sum=sums[1])
            listed[c.stem]["wear"] = [rows[o["id"]] for o in known(c.stem) if o["id"] in rows]
    where.write_text(text.rstrip().removesuffix("}").rstrip().split(',\n  "outfits":')[0] + ",\n" + listing(listed) + "\n}\n", encoding="utf-8")
    if refused:
        raise Problem("; ".join(refused))


def listing(listed):
    """one line for each outfit"""
    line = lambda q: json.dumps(q, ensure_ascii=False)
    rows = []
    for name, q in sorted(listed.items()):
        head = "".join(f"      {line(k)}: {line(v)},\n" for k, v in q.items() if k != "wear")
        rows.append(f'    {line(name)}: {{\n{head}      "wear": [\n' + ",\n".join(f"        {line(o)}" for o in q["wear"]) + "\n      ]\n    }")
    return '  "outfits": {\n' + ",\n".join(rows) + "\n  }"
