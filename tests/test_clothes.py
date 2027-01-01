"""Everything that can be measured about a garment: how it is cut, how it hangs, how it presses, and that it stays whole and stays on.

python tests/test_clothes.py          all of it, on the processor
python tests/test_clothes.py belt     only tests with this in their name"""

import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(HERE), str(HERE / "tests"), str(HERE.parent / "NeuralCharacterEngine")]

import nce  # noqa: E402
from bodies import PEOPLE, person  # noqa: E402
from neuralcloth import Clothes, Problem, mesh  # noqa: E402
from neuralcloth.body import Body  # noqa: E402
from neuralcloth.cut import cut  # noqa: E402
from neuralcloth.outfit import deep  # noqa: E402
from neuralcloth.film import Film  # noqa: E402
from neuralcloth.prepare import pack  # noqa: E402
from neuralcloth.settings import SNAG  # noqa: E402
from neuralcloth.sew import sew  # noqa: E402
from neuralcloth.touch import crossings_of  # noqa: E402

COARSE = 0.032
OPENINGS = dict(tshirt=4, tank_top=4, shirt=4, trousers=3, shorts=3, skirt=2, dress=4, hoodie=4, dungarees=5)
OPENINGS |= dict(sundress=4, bodycon_dress=4, evening_gown=4, shirt_dress=4, wrap_dress=4, jumpsuit=5)
OPENINGS |= dict.fromkeys(("jeans", "chinos", "joggers", "leggings", "denim_shorts", "suit_trousers"), 3)
OPENINGS |= dict.fromkeys(("mini_skirt", "pencil_skirt", "pleated_skirt", "leather_skirt"), 2)
OPENINGS |= dict.fromkeys(("sports_top", "corset_top", "jumper", "waistcoat", "denim_jacket", "suit_jacket", "blazer", "biker_jacket", "trench_coat"), 4)
OPENINGS |= dict.fromkeys(("blouse", "fitted_shirt", "ribbed_jumper"), 4)
OPENINGS |= dict(saree_skirt=2, lehenga=2, churidar=3, silk_blouse=4, choli=4, kurta=4, anarkali=4) | dict.fromkeys(("pallu", "dupatta_green", "dupatta_pink"), 1)
SAID = []


def say(text):
    SAID.append(text)


def recipe(name):
    return json.loads((HERE / "garments" / f"{name}.json").read_text())


def motion(name):
    return nce.Motion.load(HERE / "examples" / f"{name}.motion.json")


def whole(p):
    """one piece, no edge with more than two triangles, no triangle twice, all looking outwards"""
    f = p.f
    many = np.unique(np.sort(mesh.half_edges(f), 1), axis=0, return_counts=True)[1]
    way = np.unique(mesh.half_edges(f), axis=0)
    return mesh.pieces(len(p.v), f).max() == 0 and many.max() == 2 and len(way) == 3 * len(f)


def play(k, m, first, last, fps=30, each=None):
    """plays a part of a movement; the worst of every number that check() gives"""
    c, worst = k.character, {}
    turns, hips = m.on(c, first)
    k.put_on(turns, c.places(turns, hips))
    for i in range(1, round((last - first) * fps) + 1):
        turns, hips = m.on(c, first + i / fps)
        places = c.places(turns, hips)
        k.step(turns, places, 1 / fps)
        for name, v in k.check().items():
            worst[name] = max(worst.get(name, 0), v)
        if each:
            each(turns, places)
    return worst, turns, places


def slipped(k, turns, places, points):
    """how far these points of the fabric lie from where they would be, had they stuck to the body"""
    at = k.cloth.lies(k.posed.matrices(turns, places)).cpu().numpy()
    return np.linalg.norm(k.fabric - at, axis=1)[points]


def outwards(body, x):
    """the direction in which the skin looks that is nearest to these places"""
    return body.n[cKDTree(body.v).query(x)[1]]


def test_every_recipe():
    body = Body(person())
    assert set(OPENINGS) == {p.stem for p in (HERE / "garments").glob("*.json")}, "every garment is tested"
    for name, many in OPENINGS.items():
        body.deep = deep(body, [recipe(name)])
        p = cut(body, recipe(name), COARSE)
        s = sew(p)
        assert whole(p), f"{name} is whole"
        assert len(mesh.loops(p.f)) == many, f"{name} has {many} openings"
        assert crossings_of(s.x, s.f, s.same) == 0, f"{name} does not run through itself"
        there = set(map(tuple, mesh.edges(s.f).tolist()))
        for q in s.lines:
            for side in ("path", "twin"):
                assert all(tuple(sorted(e)) in there for e in zip(q[side][:-1].tolist(), q[side][1:].tolist())), (
                    f"{name}: both sides of the {q['kind']}"
                )
        off = body.field()(p.v)
        assert off.min() > 0.006, f"{name} begins outside of the skin"
        out = (mesh.normals(p.v, p.f) * outwards(body, p.v)).sum(1) > 0
        assert out.mean() > 0.98, f"{name}: the outer side of the fabric is the outer side of its triangles, {out.mean():.2f}"
        long = np.linalg.norm(p.v[(e := mesh.edges(p.f))[:, 0]] - p.v[e[:, 1]], axis=1)
        assert 0.8 * COARSE < np.median(long) < 1.2 * COARSE and long.max() < 2 * COARSE
        say(f"{name}: {len(p.v)} points, {many} openings, {1e3 * off.min():.0f} mm off the skin")


def test_lengths_of_cloth_are_pinned():
    k = Clothes(person(), [recipe(name) for name in ("lehenga", "choli", "dupatta_green")], detail="coarse")
    S = k.sewn
    assert k.crossed_at_start == 0 and [z["kind"] for z in k.zips] == ["pin", "pin"], "the choli holds the skirt, and the dupatta is pinned once"
    for z, (upper, lower) in enumerate(((1, (0,)), (2, (0, 1)))):
        a, b = S.pair[S.pair_zip == z].T
        far = np.linalg.norm(S.x[a] - S.x[b], axis=1)
        assert (S.layer[a] == upper).all() and np.isin(S.layer[b], lower).all() and far.max() < 0.05, (z, far.max())
        say(f"{k.zips[z]['garment']}: {len(a)} pins, at most {1000 * far.max():.0f} mm to close")


def test_listed_outfits_have_no_holes():
    """what stands in the list of outfits, cut for Alex and Sam: a full chest must not come through a neckline or an armhole and leave a hole beside it"""
    names = sorted({g for o in json.loads((HERE / "outfits/outfits.json").read_text()) if "group" in o for g in o["garments"]})
    for who in ("alex", "sam"):
        body = Body(person(who))
        piece = {name: cut(body, recipe(name), COARSE) for name in names}
        many = {name: len(mesh.loops(p.f)) for name, p in piece.items()}
        assert many == {name: OPENINGS[name] for name in names}, (who, many)
        for (
            name,
            p,
        ) in piece.items():  # a line that ends right beside a corner must not leave an edge without length: in movement it is drawn out many times
            e = mesh.edges(p.f)
            short = np.linalg.norm(p.v[e[:, 0]] - p.v[e[:, 1]], axis=1).min()
            assert short > 0.1 * COARSE, (who, name, f"an edge of {1e3 * short:.2f} mm")
    say(f"{', '.join(names)}: only the openings they should have and no edge shorter than {100 * COARSE:.1f} mm, on both")


def test_what_is_sewn_on_lies_outside():
    """buttons, teeth, belts and buckles are on the side of the fabric that one sees"""
    for name in ("hoodie", "shirt", "trousers", "dungarees"):
        k = Clothes(person(), [recipe(name)], detail="coarse")
        T, x = k.trims, k.cut.astype(float)
        below = x[T.a] + (x[T.b] - x[T.a]) * T.w[:, None]
        high = 1e3 * ((x[len(x) - T.n :] - below) * outwards(k.body, below)).sum(1)[T.off[:, 2] > 0.001]
        assert (high > 0).mean() > 0.95, (name, (high > 0).mean())
        say(f"{name}: {T.n} points of what is sewn on, the outer ones on average {high.mean():.1f} mm above the fabric")


def test_every_neckline_and_kind():
    body, top, legs = Body(person()), recipe("tank_top"), recipe("trousers")
    many = 0
    for shape in ("v", "square", "straight", "neck"):
        p = cut(body, {**top, "neckline": {**top["neckline"], "shape": shape}}, COARSE)
        assert whole(p) and len(mesh.loops(p.f)) == 4, shape
    # what is sewn on, on what, how many lines that makes, whether they go all the way round, how many openings are left
    for base, item, lines, ring, openings in (
        (top, dict(kind="hooks", at="back"), 1, False, 3),
        (top, dict(kind="buttons", at="front + 6 cm", **{"from": "chest"}), 1, False, 4),
        (top, dict(kind="slit", at="sides", **{"from": "waist"}), 2, False, 4),
        (top, dict(kind="drawstring", at="hem"), 1, True, 4),
        (top, dict(kind="stitch", at="top"), 1, True, 4),
        (top, dict(kind="strap", at="waist"), 1, True, 4),
        (legs, dict(kind="elastic", at="hem", draw=25), 2, True, 3),
        (legs, dict(kind="seam", at="knee"), 2, True, 3),
        (legs, dict(kind="zip", at="front", **{"from": "top", "to": "hip"}), 1, False, 3),
    ):
        s = sew(cut(body, {**base, "sewn": [item]}, COARSE))
        assert [q["whole"] for q in s.lines] == [ring] * lines and len(mesh.loops(s.f)) == openings, item
        assert crossings_of(s.x, s.f, s.same) == 0, item
        many += 1
    say(f"4 more necklines and {many} things to sew on, all cut and sewn without a crossing")


def test_where_it_is_sewn():
    """what a page draws as seams and thread: it changes nothing in the fabric, lies on it, and a pocket is a closed way on each side"""
    from neuralcloth.threads import threads

    plain = {k: v for k, v in recipe("jeans").items() if k != "drawn"}
    a, b = (Clothes(person(), [r], detail=COARSE) for r in (plain, recipe("jeans")))
    assert np.array_equal(a.sewn.x, b.sewn.x) and np.array_equal(a.sewn.f, b.sewn.f)
    (few,), (many,) = threads(a), threads(b)
    lines = many["lines"]
    assert many["colour"] == "#d08a3c" and len(few["lines"]) < len(lines)
    way = [np.array(q[1:], float).reshape(-1, 3) / 1e4 for q in lines]
    points = b.pieces[0].v
    off = max(np.sqrt(((w[:, None] - points[None]) ** 2).sum(2)).min(1).max() for w in way)
    assert off < 0.025, off  # never further from a point of the fabric than the middle of a triangle
    pockets = [w for q, w in zip(lines, way) if q[0] == 1 and np.linalg.norm(w[0] - w[-1]) < 0.002 and w[:, 2].max() < b.pieces[0].area.ridge_z + 0.02]
    assert len(pockets) >= 2
    try:
        Clothes(person(), [{**plain, "drawn": [{"kind": "zip", "at": "waist"}]}], detail=COARSE)
        raise AssertionError("a zip cannot be only drawn")
    except Problem:
        pass
    say(f"jeans: {len(lines)} lines to draw, at most {1000 * off:.0f} mm from a point of the fabric, {len(pockets)} closed ways behind")


def test_ways_edges_and_prints():
    """lines from place to place, lines on one side only, ruffles and crystals on open edges, buttons that open nothing, hidden zips, prints"""
    body, top = Body(person()), recipe("tank_top")
    long = {**top, "covers": {"from": "neck", "to": "knee"}}
    way = {"along": [[4, "chest"], [8, "waist"], [12, "hem"]]}
    for base, item, lines, openings in (
        (long, {"kind": "seam", **way}, 1, 4),
        (long, {"kind": "seam", "both": True, "on": "back", **way}, 2, 4),
        (long, {"kind": "slit", **way}, 1, 4),
        (top, {"kind": "elastic", "at": "waist", "on": "back"}, 1, 4),
        (top, {"kind": "buttons", "at": "front", "fixed": True}, 1, 4),
        (top, {"kind": "ribbon", "at": "waist"}, 1, 4),
    ):
        p = cut(body, {**base, "sewn": [item]}, COARSE)
        s = sew(p)
        assert len(s.lines) == lines and len(mesh.loops(s.f)) == openings and crossings_of(s.x, s.f, s.same) == 0, item
        assert not s.zips, "nothing here can be opened"
        for q in s.lines:
            x = p.places.q[np.asarray(q["path"])[q["path"] < len(p.v)]]
            if item.get("on") == "back":
                assert x[:, 2].max() < p.area.ridge_z + 0.02, item
            if "along" in item:  # it is where it was wanted
                want = np.interp(-x[:, 1], [-body.level["chest"], -body.level["waist"], -p.area.bottom], np.array([4, 8, 12]) * p.area.w)
                assert np.abs(np.abs(x[:, 0]) - want).max() < 0.02, (item, np.abs(np.abs(x[:, 0]) - want).max())
    k = Clothes(
        body.c,
        {**long, "edges": {"neck": {"crystals": 1}, "hem": {"ruffle": 2}}, "print": {"pattern": "stripes", "colour": "#102030", "size": 3}},
        detail="coarse",
    )
    plain = Clothes(body.c, long, detail="coarse")
    parts = [(name, b - a) for name, _, a, b in k.parts]
    assert [n for n, _ in parts] == [top["fabric"], "metal"] and parts[0][1] > len(plain.faces), "a ruffle is of the same fabric, crystals shine"
    assert k.cut[:, 1].min() < plain.cut[:, 1].min() - 0.015, "the ruffle hangs below the hem"
    listed = json.loads(json.dumps(k.prepare()["about"]["parts"] if isinstance(k.prepare()["about"], dict) else []))
    assert listed[0][4] == dict(pattern="stripes", colour2="#102030", size=3) and len(listed[1]) == 4, listed
    zips = [Clothes(body.c, {**top, "sewn": [{"kind": "zip", "at": "back", "to": "waist", "hidden": h}]}, detail="coarse") for h in (False, True)]
    seen = [[len(q.trims.a), len(q.trims.handles)] for q in zips]
    assert seen[1] == [16, 1] and seen[0][0] > 200 and len(zips[1].zips) == 1, f"a hidden zip opens, and only its slider is seen: {seen}"
    wide = [
        cut(body, {**recipe("skirt"), "covers": {"from": "waist", "to": "knee", **more}, "flare": 20, "sewn": []}, COARSE).v
        for more in ({}, {"widens": "crotch"})
    ]
    girth = [[np.ptp(v[np.abs(v[:, 1] - y) < 0.03][:, 0]) for y in (body.v[:, 1].min() + body.level["hip"], v[:, 1].min() + 0.03)] for v in wide]
    assert girth[1][0] < girth[0][0] - 0.03 and girth[1][1] < girth[0][1], "it is close to the hips and gets wider from the crotch on"
    say("lines from place to place, on one side, ruffles, crystals, prints, fixed buttons, hidden zips and a flare that begins lower")


WITHOUT = """
import sys
class No:
    def find_spec(self, name, path=None, target=None):
        if name.split(".")[0] in ("torch", "warp", "nedo", "trimesh", "yaml"):
            raise ImportError(name + " was asked for")
sys.meta_path.insert(0, No())
sys.path[:0] = [r"{here}/tests", r"{here}"]
from bodies import person
from neuralcloth import Clothes
k = Clothes(person(), r"{here}/garments/shorts.json", detail="coarse")
print(len(k.sewn.x), "points,", len(k.faces), "faces, a packet of", len(k.prepare()), "arrays")
"""


def test_cut_and_sewn_without_torch():
    r = subprocess.run([sys.executable, "-c", WITHOUT.format(here=HERE)], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[-300:]
    say(f"as in a browser, where there is no torch: {r.stdout.strip()}")


def test_prepared_for_the_browser():
    """the packet for js/clothes.js holds the same fabric as the solver in Python"""
    k = Clothes(person("sam"), [HERE / "garments/hoodie.json"], detail="coarse")
    p, m = k.prepare(), k.cloth.model
    key = lambda h: np.sort(h[:, 2:], 1) @ [100000, 1]
    a, b = np.argsort(key(m.bending_indices.numpy())), np.argsort(key(p["hinge"].astype(int)))
    less = lambda q, by: p[q] - p[by][:, None] * p[f"{q}_round"]
    u, v, inverse = less("first", "first_less"), less("second", "first_less"), m.dm_inverse.numpy()
    long, twice = np.linalg.norm(u, axis=1), np.linalg.norm(np.cross(u, v), axis=1)
    for name, mine, its in (
        ("faces", p["faces"], m.faces.numpy()),
        ("folds", p["fold"][b], m.bending_weight.numpy()[a]),
        ("mass", p["mass"], m.vertex_mass.numpy()),
        ("shape", np.column_stack((1 / long, -(u * v).sum(1) / (long * twice), long / twice)), inverse[:, [0, 0, 1], [0, 1, 1]]),
        ("threads", np.linalg.norm(less("edge", "edge_less"), axis=1), m.rest_edge_length.numpy()),
    ):
        assert np.abs(mine.astype(float) - its).max() < 1e-4 * np.abs(its).max(), name
    say(f"{len(p['x'])} points, {len(p['fold'])} folds, {len(pack(p)) / 1e6:.1f} MB: rest shape, mass and folds are those of the solver")


def test_every_skin_is_closed():
    block = np.array(
        [(0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7), (0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7)]
    )
    assert mesh.gaps(block) == []
    for torn in (block[1:], block[[0, 2, 3, 5, 6, 8, 9]], np.r_[block, [(0, 2, 6)]]):  # a hole, holes that touch, a triangle too many
        n, closed = 8, torn
        for ring in mesh.gaps(torn):
            closed = np.r_[closed, np.column_stack((ring, np.roll(ring, -1), np.full(len(ring), n)))]
            n += 1
        assert n > 8 and mesh.gaps(closed) == []
    for who, how in PEOPLE.items():
        b = Body(person(**how))
        assert mesh.gaps(b.f) == [], who
        say(f"{who}: {b.open} holes and slits closed")


def test_skirt_hangs_level():
    for name in ("sam", "alex"):
        k = Clothes(person(name), HERE / "garments/skirt.json", detail="coarse", hz=60)
        hem, most = k.sewn.x[:, 1] < k.sewn.x[:, 1].min() + 0.02, 0
        for _ in range(4):
            k.settle(0.1)
            most = max(most, float(k.cloth.state.velocity.norm(dim=1).max()))
        y, q = k.fabric[hem, 1], k.check()
        assert most < 1.5 and np.ptp(y) < 0.08 and q["crossings"] == 0 and q["longest"] < 1.3, (name, most, np.ptp(y), q)
        say(f"{name}: never faster than {most:.1f} m/s, the hem is level to {1e3 * np.ptp(y):.0f} mm, longest thread {q['longest']}")


def test_one_recipe_four_people():
    for who, how in PEOPLE.items():
        c = person(**how)
        b = Body(c)
        L = b.level
        shirt, shorts = (cut(b, recipe(n), COARSE) for n in ("tshirt", "shorts"))
        assert whole(shirt) and whole(shorts) and len(mesh.loops(shirt.f)) == 4 and len(mesh.loops(shorts.f)) == 3, who
        # the shirt ends 2 cm below the hip on somebody 1.70 m tall, its sleeves at 60 % of the upper arm; the shorts at 45 % of the thigh
        P, k = shirt.places, c.height / 1.70
        trunk, arm = P.arm < 0.3, P.arm > 0.5
        assert abs(P.y[trunk].min() - (L["hip"] + 0.02 * k)) < 0.012, who
        ends = b.shoulder[0] + 0.6 * (b.elbow[0] - b.shoulder[0])
        assert abs(np.abs(P.x[arm]).max() - ends) < 0.015, who
        down = L["crotch"] + 0.45 * (L["knee"] - L["crotch"])
        assert abs(shorts.places.y.min() - down) < 0.02, who
        assert abs(shorts.places.y.max() - (L["waist"] - 0.02 * k)) < 0.012, who
        assert min(b.field()(shirt.v).min(), b.field()(shorts.v).min()) > 0.006, who
        say(f"{who}: {c.height:.2f} m, waist {100 * b.around['waist']:.0f} cm; shirt and shorts end where the recipe says")


def test_hangs_on_four_people():
    for who, how in PEOPLE.items():
        k = Clothes(person(**how), HERE / "garments/tshirt.json", detail="coarse", hz=60)
        k.settle(0.7)
        q = k.check()
        assert q["crossings"] == 0 and q["in_skin"] == 0 and q["longest"] < 1.3 and q["saved"] == 0, (who, q)
        x = k.points
        assert np.isfinite(x).all() and len(x) == len(k.cut) and k.faces.max() < len(x)
        say(f"{who}: 0 crossings, longest thread {q['longest']}, pressed in {1e3 * k.cloth.press.sink.max():.1f} mm by a loose shirt")


def test_belt_and_elastic_press():
    for name, low, high in (("shorts", 0.002, 0.015), ("trousers", 0.002, 0.015)):
        k = Clothes(person(), HERE / f"garments/{name}.json", detail="coarse", hz=60)
        line = next(q for q in k.sewn.lines if q["kind"] in ("elastic", "belt"))
        path = np.asarray(line["path"])
        x = k.sewn.x[path]
        cut_long = np.linalg.norm(np.diff(x, axis=0), axis=1).sum()
        k.settle(0.8)
        e = k.cloth.edges.cpu().numpy()
        rest = {tuple(sorted(q)): r for q, r in zip(e.tolist(), k.cloth.model.rest_edge_length.cpu().numpy())}
        short = sum(rest[tuple(sorted(q))] for q in zip(path[:-1].tolist(), path[1:].tolist()))
        # how long a tape would be around the skin right under it
        b = k.body
        near = x - b.field().slope(x) * b.field()(x)[:, None]
        around = np.linalg.norm(np.diff(near, axis=0), axis=1).sum()
        assert short < 0.97 * around, f"{name}: the {line['kind']} is shorter than the body there"
        sink = k.cloth.press.sink.cpu().numpy()
        under = np.unique(b.tree.query(near)[1])
        away = np.abs(b.v[:, 1] - near[:, 1].mean()) > 0.12
        assert low < sink[under].max() < high and sink[under].mean() > 3 * abs(sink[away].mean()), f"{name} presses only where it is tight"
        q = k.check()
        assert q["crossings"] == 0 and q["deep"] < 2 and q["longest"] < 1.5, q  # under a belt single points touch the skin
        assert [p[0] for p in k.parts] == (["denim", "leather", "metal"] if name == "trousers" else ["nylon"]), k.parts
        say(
            f"{name}: {line['kind']} cut {100 * cut_long:.0f} cm, drawn to {100 * short:.0f} cm around {100 * around:.0f} cm of skin; "
            f"presses in {1e3 * sink[under].mean():.1f} mm, at most {1e3 * sink[under].max():.1f} mm"
        )


def test_two_layers():
    k = Clothes(person(), [HERE / "garments/trousers.json", HERE / "garments/tshirt.json"], detail="coarse", hz=60)
    assert k.crossed_at_start == 0
    assert [p[0] for p in k.parts] == ["denim", "jersey"], "a belt well under a shirt is not drawn: its buckle would stick out"
    ends = [p[2] for p in k.parts] + [len(k.faces)]
    assert ends == sorted(ends) and all(a[3] == b[2] for a, b in zip(k.parts, k.parts[1:])), "the parts follow one another"
    k.settle(0.5)
    q = k.check()
    assert q["crossings"] == 0 and q["in_skin"] == 0 and q["saved"] == 0, q
    say(f"trousers under a T-shirt: {len(k.sewn.x)} points, 0 crossings at the start and after half a second")
    # loose fabric tucked into close fabric. A T-shirt under dungarees still crosses a little on Alex, see the README
    for who, inner, outer in (("sam", "shirt", "trousers"), ("alex", "shirt", "trousers"), ("sam", "tshirt", "dungarees")):
        k = Clothes(person(who), [recipe(inner), recipe(outer)], detail="coarse")
        assert k.crossed_at_start == 0, (who, inner, outer, k.crossed_at_start)
    say("a shirt goes into trousers on Sam and Alex, and a T-shirt under dungarees on Sam, without a crossing")


def test_slow_movement():
    k = Clothes(person(), HERE / "garments/tshirt.json", detail="coarse", hz=60)
    worst, turns, places = play(k, motion("sway"), 2.8, 4.6)  # the arms go up
    assert worst["crossings"] == 0 and worst["saved"] == 0 and worst["longest"] < 2, worst
    far = slipped(k, turns, places, slice(None))
    assert np.median(far) < 0.06
    say(f"arms go up: {worst}, the shirt lies {1e3 * np.median(far):.0f} mm from where it began")


def test_fast_movement():
    k = Clothes(person(), HERE / "garments/shorts.json", detail="coarse", hz=60)
    band = next(q for q in k.sewn.lines if q["kind"] == "elastic")["path"]
    worst, turns, places = play(k, motion("wild"), 1.3, 3.4)  # a kick, a jump, and a fall on the back
    assert worst["crossings"] <= 3 and worst["saved"] == 0 and worst["longest"] < 3.5, worst
    assert k.check()["crossings"] == 0
    far = slipped(k, turns, places, band)
    assert np.median(far) < 0.05, "they stay on"
    assert k.fabric[:, 1].min() >= 0, "nothing falls through the floor"
    say(f"kick, jump and fall: {worst}, the waistband lies {1e3 * np.median(far):.0f} mm from where it was put on")


def test_zip_opens_and_closes():
    k = Clothes(person(), HERE / "garments/skirt.json", detail="coarse", hz=60)
    assert [z["kind"] for z in k.zips] == ["zip"]
    pair = k.sewn.pair
    gap = lambda: np.linalg.norm(k.fabric[pair[:, 0]] - k.fabric[pair[:, 1]], axis=1).max()
    k.settle(0.3)
    shut, most = gap(), 0
    k.open(0, 1)
    for _ in range(10):
        k.settle(0.1)
        most = max(most, k.check()["longest"])
    wide = gap()
    k.open(0, 0)
    for _ in range(12):
        k.settle(0.1)
        most = max(most, k.check()["longest"])
    again, q = gap(), k.check()
    assert most < 1.5 and q["loosened"] == 0, f"the sides are thrown apart: a thread drawn out {most} times"
    assert shut < 0.002 and wide > 0.008 and again < 0.003, (shut, wide, again)
    assert q["crossings"] == 0, q
    say(f"zip: its sides are {1e3 * shut:.1f} mm apart, {1e3 * wide:.0f} mm when open, {1e3 * again:.1f} mm when closed again")


def test_tighter():
    k = Clothes(person(), HERE / "garments/tank_top.json", detail="coarse", hz=60)
    k.settle(0.5)
    wide = lambda: np.linalg.norm((x := k.fabric[near])[:, [0, 2]] - x[:, [0, 2]].mean(0), axis=1).mean()
    near = np.flatnonzero(np.abs(k.sewn.x[:, 1] - k.body.level["waist"]) < 0.03)
    before, a = wide(), k.cloth.press.sink.max().item()
    k.tighten(15)
    k.settle(1.0)
    after, b = wide(), k.cloth.press.sink.max().item()
    q = k.check()
    assert after < before - 0.001 and b > a and q["crossings"] == 0, (before, after, a, b, q)
    say(f"15 % tighter: {1e3 * (before - after):.1f} mm closer at the waist, presses in {1e3 * b:.1f} instead of {1e3 * a:.1f} mm")


def test_small_folds():
    from neuralcloth.folds import beside

    for who in ("alex", "sam"):
        k = Clothes(person(who), HERE / "garments/bodycon_dress.json", detail="coarse", hz=60)
        k.tighten(12)
        k.settle(0.5)
        t = time.time()
        x, f, layer = k.folded()
        t = time.time() - t
        flat = k.folded(spare=0)[0]
        L, y = k.body.level, flat[:, 1]
        high = np.linalg.norm(x - flat, axis=1)
        waist, still = np.abs(y - L["waist"]) < 0.04, (y < L["hip"] - 0.02) | (y > L["chest"] - 0.04)
        G, inner = beside(len(x), mesh.edges(f)), np.ones(len(x), bool)
        inner[np.unique(mesh.border(f))] = False

        def far(a):
            b = a
            for _ in range(30):
                b = G @ b
            return a - b

        bumps = np.abs(far((far(x) * mesh.normals(x, f)).sum(1)))[inner & (y > L["chest"] - 0.04) & (y < L["armpit"])]  # what is round goes out with the second time
        deep = np.linalg.norm(k.cloth.clear(x, np.zeros(len(x))) - x, axis=1).max()
        assert np.quantile(high[waist], 0.95) > 0.001 and high.max() < 0.012 and high[still].max() < 1e-3, (who, np.quantile(high[waist], 0.95), high.max(), high[still].max())
        assert np.quantile(bumps, 0.999) < 0.004 and deep < 1e-3 and len(layer) == len(f), (who, np.quantile(bumps, 0.999), deep)
        say(f"small folds on {who}: {len(x)} points in {t:.0f} s, {1e3 * np.quantile(high[waist], 0.95):.1f} mm high at the waist, elsewhere {1e3 * high[still].max():.2f}, bumps {1e3 * np.quantile(bumps, 0.999):.1f} mm, {1e3 * deep:.2f} mm in the skin")


def test_caught_threads_are_let_go():
    k = Clothes(person(), HERE / "garments/tshirt.json", detail="coarse", hz=60)
    k.settle(0.3)
    x = k.cloth.x.clone()
    hem = int(x[:, 1].argmin())
    x[hem, 1] -= 0.15  # as if the hem had caught on something
    k.cloth.put(x, k.cloth.state.velocity)
    drawn = float(k.cloth.model.edge_ratios(k.cloth.x).max())
    k.cloth.loosen(k.cloth.model.edge_ratios(k.cloth.x))
    q = k.check()
    after = float(k.cloth.model.edge_ratios(k.cloth.x).max())
    assert drawn > SNAG and after < 0.6 * SNAG and q["crossings"] == 0 and q["loosened"] == 1, (drawn, after, q)
    say(f"a thread drawn out {drawn:.1f} times is let go again: {after:.2f} times, 0 crossings")


def test_water():
    k = Clothes(person(), HERE / "garments/tshirt.json", detail="coarse", hz=60)
    k.settle(0.6)
    mass, low = lambda: float(k.cloth.model.vertex_mass.sum()), lambda: np.sort(k.fabric[:, 1])[:20].mean()
    dry, hem = mass(), low()
    k.soak(1.0)
    k.settle(0.6)
    soaked, wet_hem = mass(), low()
    assert 2.4 * dry < soaked <= 3.01 * dry, "jersey holds twice its weight"
    assert wet_hem < hem - 0.001 and k.check()["crossings"] == 0, "and hangs lower"
    k.water.wet.zero_()
    k.soak(1.0, where=[k.fabric[k.sewn.x[:, 1].argmax()]], reach=0.05)
    first = float((k.water.wet > 0.01).float().mean())
    for _ in range(75):
        k.water.step(1 / 5)
    assert float((k.water.wet > 0.01).float().mean()) > 3 * first, "a wet spot spreads"
    for _ in range(9000):
        k.water.step(1 / 5)
    assert float(k.water.wet.max()) == 0 and abs(mass() - dry) < 1e-6 * dry, "and dries"
    assert len(k.wet) == len(k.points)
    say(f"soaked: {soaked / dry:.1f} times as heavy, the hem hangs {1e3 * (hem - wet_hem):.0f} mm lower; a wet spot spreads and dries")


def test_files():
    c = person()
    k = Clothes(c, HERE / "garments/shorts.json", detail="coarse", hz=60)
    film = Film(k).play(motion("sway"), 0.4)
    with tempfile.TemporaryDirectory() as d:
        film.save(Path(d) / "a.npz")
        film.save(Path(d) / "a.glb", every=2)
        q = np.load(Path(d) / "a.npz")
        assert q["points"].shape == (13, len(k.cut), 3) and q["skin"].shape[0] == 13 and q["part_faces"][-1, 1] == len(q["faces"])
        g = nce.gltf.Glb(Path(d) / "a.glb")
        cloth = g.json["meshes"][1]["primitives"][0]
        last = g.array(cloth["attributes"]["POSITION"]) + g.array(cloth["targets"][-1]["POSITION"])
        assert np.abs(last - film.points[12]).max() < 1e-5
        n = nce.load(Path(d) / "a.glb")  # the character in it can be loaded again
        assert set(c.roles) == set(n.roles) and abs(n.height - c.height) < 1e-3
    say("films are written as .npz and .glb and read back")


def test_mistakes_are_explained():
    body = Body(person())
    for change, word in (
        (dict(fabric="cardboard"), "cardboard"),
        (dict(covers={"from": "neck", "to": "knees"}), "knees"),
        (dict(covers={"from": "hip", "to": "waist"}), "above"),
        (dict(room={"elbow": 2}), "elbow"),
        (dict(sewn=[{"kind": "glue", "at": "front"}]), "glue"),
        (dict(sewn=[{"kind": "seam", "along": [[4, "waist"], [4, "chest"]]}]), "top down"),
        (dict(sewn=[{"kind": "seam", "along": [[4, "chest"], [4, "wrong"]]}]), "wrong"),
        (dict(sewn=[{"kind": "seam", "at": "waist", "on": "left"}]), "left"),
        (dict(edges={"hem": {"fringe": 2}}), "ruffle"),
        (dict(edges={"waist": {"ruffle": 2}}), "hem"),
        (dict(neckline={"bend": 0}), "bend"),
        (dict(print={"pattern": "clouds", "colour": "#ffffff", "size": 3}), "stripes"),
    ):
        r = {**recipe("tshirt"), **change}
        try:
            if "fabric" in change or "print" in change:
                Clothes(body.c, r)
            else:
                sew(cut(body, r, COARSE))
        except Problem as e:
            assert word in str(e), f"{e} names {word}"
        else:
            raise AssertionError(f"{change} should not work")
    say("mistakes in a recipe are named")


def test_list_for_the_browser():
    """browser.json names what a page can load from here while it runs: every module of Python that cuts or simulates, and nothing that is not there"""
    root = Path(__file__).resolve().parents[1]
    d = json.loads((root / "browser.json").read_text(encoding="utf-8"))
    for name, p in d["python"].items():
        there = {f.name for f in (root / p["at"]).glob("*.py")} - {"__main__.py", "film.py", "show.py", "wardrobe.py"}
        assert there == set(p["files"]), f"{name}: {there ^ set(p['files'])}"
    for f in (*d.get("modules", {}).values(), *(f for v in d.get("files", {}).values() for f in v)):
        assert (root / f).is_file(), f
    for name, first in d["outfits"].items():
        for q in (first, *first["wear"], *(o for v in first.get("also", ()) for o in v["wear"])):
            assert (root / q["picture"]).is_file(), f"no picture of {q.get('id', 'the suit')} for {name}"
    assert {f.name for f in (root / "garments").glob("*.json")} == {Path(f).name for f in d["files"]["garments"]}


def test_ready_outfits():
    """what lies in outfits/ was made from the characters and recipes as they are now, and browser.json lists it. If not: python -m neuralcloth outfits"""
    from neuralcloth import wardrobe as w

    root = Path(__file__).resolve().parents[1]
    listed, size = json.loads((root / "browser.json").read_text(encoding="utf-8"))["outfits"], 0
    glb = {name: root.parent / f"NeuralCharacterEngine/examples/{name}.glb" for name in listed}
    here = {}
    for name, q in ((name, v) for name, first in listed.items() for v in (first, *first.get("also", ()))):
        about, body = w.read(root / q["body"])
        assert q["glb"] == about["glb"], name
        if w.shape_of(glb[name].read_bytes()) == q["shape"]:
            here[name] = q
            assert [o["id"] for o in q["wear"]] == [o["id"] for o in w.known(name)], name
        for o in q["wear"]:  # an older version keeps what it had
            made = next(m for m in w.known(name) if m["id"] == o["id"])
            assert w.shown(made, name).items() <= o.items() or here.get(name) is not q, (name, o)
            of, a = w.read(root / o["file"])
            assert of["skin"] == about["skin"] and of["glb"] == q["glb"] and (of["recipes"] == w.recipes(made) or here.get(name) is not q), (
                f"{name}, {o['name']}: something has changed since it was sewn"
            )
            assert a["under"].max() < len(body["skin"]) and len(a["hidden"]) == len(body["own"])
            say(f"{name}, {o['name']}: {len(a['x'])} points, {(root / o['file']).stat().st_size / 1e3:.0f} KB")
        for file, sum_ in ((q["body"], q["sum"]), *((o["file"], o["sum"]) for o in q["wear"])):
            data = (root / file).read_bytes()
            size += len(data)
            assert w.sum_of(data).startswith(sum_), file
    say(f"all of them together {size / 1e6:.1f} MB")
    assert set(here) == set(listed), f"{set(listed) - set(here)} has changed since its clothes were sewn"
    # and one of them sewn anew
    _, (now, _) = w.sew(glb["sam"], w.known()[0])
    _, then = w.read(root / listed["sam"]["wear"][0]["file"])
    assert (now["faces"] == then["faces"]).all() and np.abs(now["x"] - then["x"]).max() < 1e-4, "the sewing has changed: make the outfits anew"


if __name__ == "__main__":
    bad, many, all_of_it = 0, 0, time.time()
    for name, run in list(globals().items()):
        if name.startswith("test_") and (len(sys.argv) < 2 or any(w in name for w in sys.argv[1:])):
            many += 1
            SAID.clear()
            t = time.time()
            try:
                run()
                print(f"ok    {name[5:].replace('_', ' ')} ({time.time() - t:.0f} s)")
            except AssertionError as e:
                bad += 1
                print(f"WRONG {name[5:].replace('_', ' ')}: line {sys.exc_info()[2].tb_next.tb_lineno}: {str(e)[:300]}")
            for text in SAID:
                print("        " + text)
            sys.stdout.flush()
    print(f"{many} tests in {time.time() - all_of_it:.0f} s, {bad} wrong")
    sys.exit(bad > 0 or not many)
