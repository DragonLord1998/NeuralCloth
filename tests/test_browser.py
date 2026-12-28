"""The simulation for pages (js/clothes.js) against the one in Python: the same garment, the same movement.

npm install webgpu                                   the WebGPU of Chrome for Node, about 140 MB
python tests/test_browser.py                         all of it, on whatever graphics card there is
python tests/test_browser.py sway                    only tests with this in their name
BROWSER=1 python tests/test_browser.py               in a real browser instead, see browser.mjs

NODE names another node than the one that is found."""

import json
import os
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
from bodies import person  # noqa: E402
from neuralcloth import Clothes  # noqa: E402
from neuralcloth.prepare import moving, write  # noqa: E402
from neuralcloth.touch import crossings_of  # noqa: E402
from neuralcloth.wardrobe import read as small, shape_of  # noqa: E402

SAID = []


class NotRun(Exception):
    """something is missing that this test needs"""


def say(text):
    SAID.append(text)


def whole(long, name, most=2.0):
    """a garment that comes apart shows in threads that stay long. While somebody moves, a few may be drawn out for a moment: at any time 999 of 1000 are
    shorter than 1.6 times as cut, none reaches `most`, and none stays above 1.6 for longer than 6 pictures, 0.2 s"""
    over, stays, longest = long > 1.6, np.zeros(long.shape[1], int), 0
    for now in over:
        stays = np.where(now, stays + 1, 0)
        longest = max(longest, int(stays.max()))
    assert abs(long.mean() - 1) < 0.02 and long.max() < most, (name, long.mean(), long.max())
    assert over.mean(1).max() < 1e-3 and longest <= 6, (name, over.sum(1).max(), long.shape[1], longest)


def threads(p, x):
    """how long every thread is, 1 is as it was cut"""
    e = p["edges"].astype(int)
    long = np.linalg.norm(p["edge"] - p["edge_less"][:, None] * p["edge_round"], axis=1)
    return np.linalg.norm(x[..., e[:, 0], :] - x[..., e[:, 1], :], axis=-1) / long


class Run:
    """moves clothes in the page and, if wanted, in Python"""

    def __init__(self, who, garments, motion, seconds, moments=None, python=True, jump=None):
        c = person(who)
        self.k = k = Clothes(c, [HERE / f"garments/{g}.json" for g in garments], detail="coarse", hz=60)
        m = nce.Motion.load(motion if isinstance(motion, Path) else HERE / f"examples/{motion}.motion.json")
        self.p, n = k.prepare(), round(30 * seconds)
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            write(d / "clothes.cloth", self.p)
            bones = moving(c, m)[: n + 1]
            if jump:  # somebody puts the character somewhere else: from this picture on, so many metres away
                bones[jump[0] :, :, [3, 7, 11]] += np.array(jump[1], np.float32)
            bones.tofile(d / "bones.bin")
            (d / "task.json").write_text(json.dumps(dict(dt=1 / 30, moments=moments or {})))
            script = "browser.mjs" if os.environ.get("BROWSER") else "card.mjs"
            r = subprocess.run([os.environ.get("NODE", "node"), str(HERE / "tests" / script), str(d)], capture_output=True, text=True)
            lines = [q for q in r.stdout.splitlines() if q.startswith("{")]
            assert lines, r.stderr[-500:]
            self.said = json.loads(lines[-1])
            assert not self.said.get("trouble") and not self.said["troubles"], self.said
            read = lambda name, wide: np.fromfile(d / name, np.float32).reshape(-1, wide)
            self.page = read("fabric.bin", 4).reshape(n + 1, -1, 4)[:, :, :3]
            self.shown, self.dents, self.wet = read("shown.bin", 6), read("dents.bin", 4), read("wet.bin", 4)[:, 0]
        if python:
            out = []
            for i in range(n + 1):
                T, hips = m.on(c, i / 30)
                for what, *given in (moments or {}).get(i, ()):
                    getattr(k, what)(*given)
                if i:
                    k.step(T, c.places(T, hips), 1 / 30)
                else:
                    k.put_on(T, c.places(T, hips))
                out.append(k.fabric.copy())
            self.python = np.stack(out)

    def threads(self, x):
        return threads(self.p, x)

    def crossings(self, x):
        return sum(crossings_of(np.ascontiguousarray(q), self.p["faces"].astype(np.int32), self.p["same"].astype(np.int32)) for q in x)

    def hem(self, x, garment):
        """how high its lower edge is, and its upper one"""
        on, y = self.p["layer"] == garment, self.p["x"][:, 1]
        low, high = on & (y < y[on].min() + 0.04), on & (y > y[on].max() - 0.04)
        return x[:, low, 1].mean(1), x[:, high, 1].mean(1)


def alike(r, apart, names):
    """page and Python: as long threads, nothing crosses, the same places"""
    a, b = r.threads(r.page), r.threads(r.python)
    far = 1e3 * np.linalg.norm(r.page - r.python, axis=2)
    assert r.crossings(r.page) == 0, "fabric runs through fabric"
    assert abs(a.mean() - b.mean()) < 0.01 and a.max() < max(1.3, 1.1 * b.max()), (a.mean(), b.mean(), a.max(), b.max())
    assert far.mean() < apart, far.mean()
    say(
        f"{r.said['points']} points: threads {a.mean():.3f} times as cut and at most {a.max():.2f}, in Python {b.mean():.3f} and {b.max():.2f}; "
        f"0 crossings in {len(r.page)} pictures; on average {far.mean():.0f} mm from where Python has it"
    )
    for g, name in enumerate(names):
        (low, high), (low_, high_) = r.hem(r.page, g), r.hem(r.python, g)
        say(
            f"{name}: hem within {1e3 * np.abs(low - low_).max():.0f} mm of the one in Python, upper edge within {1e3 * np.abs(high - high_).max():.0f} mm"
        )
    say(f"{r.said['card']}: {r.said['picture']:.0f} ms for a picture of 33 ms, the slowest {r.said['slowest']:.0f} ms")


def test_sway():
    r = Run("sam", ["trousers", "tshirt"], "sway", 2)
    alike(r, 15, ("trousers", "T-shirt"))
    for g in (0, 1):
        for a, b in zip(r.hem(r.page, g), r.hem(r.python, g)):
            assert np.abs(a - b).max() < 0.02, (g, np.abs(a - b).max())


def test_elastic_presses():
    r = Run("sam", ["shorts"], "sway", 2)
    alike(r, 15, ("shorts",))
    a, b = 1e3 * r.dents[:, 0], 1e3 * r.k.cloth.press.sink.cpu().numpy()
    in_a, in_b = a[a > 2], b[b > 2]
    assert abs(in_a.max() - in_b.max()) < 4 and 0.5 < len(in_a) / len(in_b) < 2, (in_a.max(), in_b.max(), len(in_a), len(in_b))
    say(
        f"the elastic presses in {np.quantile(in_a, 0.9):.1f} mm, at most {in_a.max():.1f}; in Python {np.quantile(in_b, 0.9):.1f} and {in_b.max():.1f}"
    )


def test_zip_and_water():
    """opens at once, gets wet at 1 s, closes again after 2 s"""
    r = Run("sam", ["hoodie"], "sway", 4, {1: [["open", 0, 1]], 30: [["soak", 1]], 60: [["open", 0, 0]]}, python=False)
    pair = r.p["pair"].astype(int)
    gap = 1e3 * np.linalg.norm(r.page[:, pair[:, 0]] - r.page[:, pair[:, 1]], axis=2)
    shut = r.p["pair_open"] > 0.3  # the recipe leaves it open a quarter at the top
    assert gap[0][shut].max() < 3 and np.median(gap[58]) > 50, (gap[0][shut].max(), np.median(gap[58]))
    assert np.median(gap[-1]) < 1 and gap[-1].max() < 5, (np.median(gap[-1]), gap[-1].max())
    assert r.crossings(r.page) == 0 and r.threads(r.page).max() < 2.5, r.threads(r.page).max()
    assert 0.5 < r.wet.mean() < 1, r.wet.mean()
    say(
        f"the sides of the closed zip are at most {gap[0][shut].max():.1f} mm apart, open {np.median(gap[58]):.0f} mm, "
        f"closed again {np.median(gap[-1]):.1f} mm and at its top end {gap[-1].max():.1f} mm"
    )
    say(f"3 s after the rain the fabric still holds {100 * r.wet.mean():.0f} % of the water, the longest thread was {r.threads(r.page).max():.2f}")


def test_touch_and_jump():
    """a ball of 6 cm pushes into the loose front of the T-shirt, then the character stands 2 m further from one picture to the next"""
    first = Run("sam", ["tshirt"], "sway", 0.2, python=False)
    x, y = first.page[-1], first.p["x"]
    front = int(np.argmin(np.abs(y[:, 0]) + np.abs(y[:, 1] - np.quantile(y[:, 1], 0.15)) - y[:, 2]))
    at = x[front] + [0, 0, 0.045]
    r = Run(
        "sam", ["tshirt"], "sway", 2, {8: [["touch", [dict(at=at.tolist(), radius=0.06)]]], 25: [["touch", []]]}, python=False, jump=(40, [2, 0, 0])
    )
    near = lambda i: 1e3 * np.linalg.norm(r.page[i] - at, axis=1).min()
    way = r.page[40:, :, 0].mean(1) - r.page[39, :, 0].mean()
    assert near(8 - 1) < 50 and near(24) > 58, (near(7), near(24))
    assert np.abs(way - 2).max() < 0.1 and r.threads(r.page[40:]).max() < 1.5 and r.crossings(r.page) == 0, (way, r.threads(r.page[40:]).max())
    say(f"the ball pushes the fabric away: {near(7):.0f} mm from its middle before, {near(24):.0f} mm after; 60 mm is where it ends")
    say(f"after the jump the T-shirt is still on, its longest thread {r.threads(r.page[40:]).max():.2f}")


def test_wild():
    """a turn, a kick, a jump and a fall on the back"""
    for who, garments in (("alex", ["dress"]), ("alex", ["hoodie"]), ("sam", ["trousers", "tshirt"])):
        r = Run(who, garments, "wild", 4, python=False)
        a, bad = r.threads(r.page), r.crossings(r.page)
        # when the head hits the floor, a few threads of the hood under it are drawn out to 3.2 times their length for 0.3 s
        assert bad == 0 and a.max() < 3.5 and a[-1].max() < 1.6, (who, garments, bad, a.max(), a[-1].max())
        say(f"{who}, {' and '.join(garments)}: 0 crossings, longest thread {a.max():.2f}, {r.said['picture']:.0f} ms a picture")


MOVES = HERE.parent / "NeuralCharacterEngine/examples/moves"


def seat_under(c, motion):
    """a box so high that the character sinks 2 to 3 cm into it -> the lowest picture, the height of the seat, the box"""
    m = nce.Motion.load(motion)
    at = [c.places(*m.on(c, i / 30)) for i in range(round(30 * m.seconds) + 1)]
    low = int(np.argmin([p[c.roles["hips"]][1] for p in at]))
    x, _, z = at[low][c.roles["hips"]]
    top = min(at[low][c.roles[f"thigh_{s}"]][1] for s in "lr") - 0.07
    return low, top, [float(v) for v in (x, top / 2, z - 0.10, 0.6, top, 0.3, 0.0)]


def inside(x, box):
    """how deep each point is in a box that is not turned, metres; negative outside"""
    return np.minimum.reduce([box[3 + q] / 2 - np.abs(x[:, :, q] - box[q]) for q in range(3)])


def test_seat():
    """a squat onto a box: the dress stays on top. The character itself is 2 to 3 cm deep in the box there, and what lies between the two may dip in by 12 mm:
    0.01 was measured since a skirt goes with the hips and not with the legs any more, 0.006 before"""
    who, motion = "alex", MOVES / "squat.motion.json"
    low, top, seat = seat_under(person(who), motion)
    r = Run(who, ["dress"], motion, (low + 15) / 30, {1: [["furnish", [seat]]]}, python=False)
    deep = inside(r.page, seat)
    lies = (np.abs(r.page[low, :, 1] - top) < 0.01) & (deep[low] > -0.01)
    assert r.crossings(r.page) == 0 and deep[2:].max() < 0.012 and lies.sum() > 8, (r.crossings(r.page), deep[2:].max(), lies.sum())
    say(
        f"{lies.sum()} points of the dress lie on the seat, none goes deeper than {1e3 * deep[2:].max():.1f} mm; {r.said['picture']:.0f} ms a picture"
    )


def listed(who):
    """what browser.json says for the character as it lies here: there may be another shape of it too"""
    first = json.loads((HERE / "browser.json").read_text(encoding="utf-8"))["outfits"][who]
    shape = shape_of((HERE.parent / f"NeuralCharacterEngine/examples/{who}.glb").read_bytes())
    return next(q for q in (first, *first.get("also", ())) if q["shape"] == shape)


def sewn(who, outfit=None):
    """a file that was made for this character: an outfit, or its body"""
    mine = listed(who)
    return small(HERE / (mine["body"] if outfit is None else next(o["file"] for o in mine["wear"] if o["id"] == outfit)))


def dressed(who, motion=HERE / "examples/sway.motion.json", wear=None, pictures=45, soft=None, **task):
    """js/wardrobe.js puts one ready outfit on after the other, while the character moves -> what it says, and for each outfit its places.
    soft: how far soft tissue moves the points of the character, for every moment of the movement"""
    glb = HERE.parent / f"NeuralCharacterEngine/examples/{who}.glb"
    bones = motion if isinstance(motion, np.ndarray) else moving(nce.load(glb), nce.Motion.load(motion))
    wear = wear or [q["id"] for q in listed(who)["wear"]]
    with tempfile.TemporaryDirectory() as d:
        d = Path(d)
        bones.tofile(d / "bones.bin")
        if soft is not None:
            soft.astype(np.float32).tofile(d / "soft.bin")
            task["soft"] = True
        (d / "task.json").write_text(json.dumps(dict(character=who, glb=str(glb), wear=wear, frames=len(bones), pictures=pictures, **task)))
        r = subprocess.run([os.environ.get("NODE", "node"), str(HERE / "tests/wardrobe.mjs"), str(d)], capture_output=True, text=True)
        lines = [q for q in r.stdout.splitlines() if q.startswith("{")]
        assert lines, f"node ended with {r.returncode}: {r.stderr[-500:]}"
        said = json.loads(lines[-1])
        assert not said["troubles"], said["troubles"]
        names = wear + ["leap"] * ("leap" in task)
        if "once" in task:
            pictures = len(bones) + task["once"]
            for o in wear:
                said["outfits"][o]["home"] = np.fromfile(d / f"{o}.home.bin", np.float32).reshape(pictures, -1, 4)
        for o in wear if "seen" in task else ():
            said["outfits"][o]["seen"] = np.fromfile(d / f"{o}.seen.bin", np.float32).reshape(len(task["seen"]), -1)
            said["outfits"][o]["faces"] = np.fromfile(d / f"{o}.faces.bin", np.uint32).reshape(-1, 3).astype(int)
        return said, {o: np.fromfile(d / f"{o}.bin", np.float32).reshape(2 if o == "leap" else pictures, -1, 4)[:, :, :3] for o in names}


def test_loading_again():
    """a busy server or none at all is asked three times more, a file that is not there only once"""
    out = subprocess.run(
        [os.environ.get("NODE", "node"), str(HERE / "tests/loading.mjs")], capture_output=True, text=True, timeout=60, check=True
    ).stdout
    got = {q["name"]: q for q in map(json.loads, out.splitlines())}
    for name, read, waited in [
        ("busy_then_good", True, [500, 1500]),
        ("silent_then_good", True, [500, 1500, 4000]),
        ("always_busy", False, [500, 1500, 4000]),
        ("gone", False, []),
    ]:
        q = got[name]
        assert q["read"] == read and q["waited"] == waited and q["asked"] == len(waited) + 1, q
    assert "404" in got["gone"]["said"] and "503" in got["always_busy"]["said"], got


def test_wardrobe():
    """the ready outfits, for both characters: nothing crosses, and the page goes on drawing while clothes are changed"""
    list_ = json.loads((HERE / "browser.json").read_text(encoding="utf-8"))["outfits"]
    for who in ("sam", "alex"):
        shapes = [q["shape"] for q in (list_[who], *list_[who].get("also", ()))]  # each is dressed once, with its own files
        said, places = dressed(who, shapes=shapes)
        assert said["fits"] == [[s, True] for s in shapes] and "another version" in said["moved"], (who, said["fits"], said["moved"])
        assert "another version" in said["wrong"] and "no clothes for nobody" in said["stranger"] and "no outfit" in said["unknown"], said
        assert said["suit"] == [None, None, 0, True, False] and said["off"] == [False, None, None], (said["suit"], said["off"])
        assert said["auto"][:3] == ["full", "light", True], said["auto"]
        assert said["mind"] == [False, True, list(places)[:2][-1]], said["mind"]
        for o, x in places.items():
            q = said["outfits"][o]
            about, a = sewn(who, o)
            bad = sum(crossings_of(np.ascontiguousarray(p), a["faces"].astype(np.int32), a["same"].astype(np.int32)) for p in x)
            assert bad == 0 and q["worn"] == o and q["change"]["answer"] and q["early"] == [True, True], (who, o, bad, q)
            long = threads(a, x)
            whole(long, f"{who}, {about['name']}")
            say(
                f"{who}, {about['name']}: {q['points']} points, 0 crossings and no thread longer than {long.max():.2f} in {len(x)} pictures, {q['usual']:.0f} ms a picture; on after "
                f"{q['change']['seconds']:.1f} s, meanwhile {q['change']['pictures']} pictures, the longest gap {q['change']['longest']:.0f} ms"
            )


def test_squeezed():
    """dress and skirt between a character and a seat, with fewer sweeps than any setting has: folds are squeezed to less than a millimetre there, and
    still nothing may cross. Before every pair checked where it would end, the dress crossed itself in 5 places here"""
    seat = seat_under(nce.load(HERE.parent / "NeuralCharacterEngine/examples/alex.glb"), MOVES / "squat.motion.json")[2]
    said, places = dressed("alex", MOVES / "squat.motion.json", ["dress"], 90, setting="light", room=[seat], work=dict(sweeps=4))
    for o, x in places.items():
        a = sewn("alex", o)[1]
        bad = [crossings_of(np.ascontiguousarray(p), a["faces"].astype(np.int32), a["same"].astype(np.int32)) for p in x]
        assert sum(bad) == 0, (o, bad)
    say(f"{' and '.join(places)}: no crossings in {len(x)} pictures each")


def in_front(points, looks, fabric, near=0.015):
    """which points of the skin are seen in front of fabric that should cover them: fabric lies up to `near` beneath, and none above"""
    a, u, v = fabric[:, 0], fabric[:, 1] - fabric[:, 0], fabric[:, 2] - fabric[:, 0]
    mid = fabric.mean(1)
    wide = np.linalg.norm(fabric - mid[:, None], axis=2).max(1)
    tree = cKDTree(mid)

    def hit(which, way, far):
        """does a ray from these points run into fabric before it is `far` long?"""
        got = np.zeros(len(which), bool)
        for begin in np.arange(0, far, 0.03):  # piece by piece, so that only what is near is looked at
            end = min(far, begin + 0.03)
            near_by = tree.query_ball_point(points[which] + way * (begin + end) / 2, (end - begin) / 2 + wide.max())
            i = np.repeat(np.arange(len(which)), [len(q) for q in near_by])
            j = np.concatenate([np.asarray(q, int) for q in near_by]) if len(i) else np.zeros(0, int)
            r = way[i]
            n = np.cross(r, v[j])
            det = (u[j] * n).sum(1)
            det = np.where(np.abs(det) < 1e-14, 1e-14, det)
            s = points[which][i] - a[j]
            m = np.cross(s, u[j])
            b, c, t = (s * n).sum(1) / det, (r * m).sum(1) / det, (v[j] * m).sum(1) / det
            got[i[(b >= 0) & (c >= 0) & (b + c <= 1) & (t >= begin) & (t <= end)]] = True
        return got

    under = np.arange(len(points))
    under = under[hit(under, -looks[under], near)]
    return under[~hit(under, looks[under], 0.3)]


def test_no_suit_in_front():
    """skin and the suit painted on it stay behind the fabric that covers them: every outfit, both characters, standing and stepping to the side, both settings,
    with and without soft tissue. Looked at are all points of the skin as they are drawn, but not the hands, and not the ears: a hood ends behind them.
    Up to 3 points at once are let through: they lie 3 to 10 mm apart. Before the skin under fabric was drawn deeper, it were 10 to 240 at once on Alex"""
    try:
        sys.path.append(str(HERE.parent / "NeuralBody"))
        from neuralbody.body import Body
    except ImportError as e:
        raise NotRun(f"soft tissue needs NeuralBody beside this folder: {e}") from None
    wrong, seen = [], [0, 15, 28, 36, 44, 59]
    for who in ("alex", "sam"):
        c, motion = nce.load(HERE.parent / f"NeuralCharacterEngine/examples/{who}.glb"), nce.Motion.load(MOVES / "step_touch.motion.json")
        bones, body, moves = moving(c, motion).reshape(-1, len(c.names), 3, 4), Body(c), []
        for i in range(len(bones)):
            T, hips = motion.on(c, i / 30)
            body.step(T, c.places(T, hips), dt=1 / 30)
            moves.append(body.offset.copy())
        moves = np.array(moves)
        _, b = sewn(who)
        n, at = len(b["skin"]), np.zeros(len(b["skin"]), int)
        real = np.flatnonzero(b["own"] < n)
        at[b["own"][real]] = real  # one of the points of the file for every point of the skin
        shares = b["weights"].astype(float) / b["weights"].sum(1, keepdims=True)
        f = b["skin_faces"].astype(int)
        away = np.array(["hand" in q or any(w in q for w in ("thumb", "index", "middle", "ring", "pinky", "little")) for q in c.names])[
            b["bones"][:, 0]
        ]
        away |= np.array(["head" in q for q in c.names])[b["bones"][:, 0]] & (abs(b["skin"][:, 0]) > 0.065)
        for soft in (None, moves):
            for setting in ("light", "full"):
                said, _ = dressed(who, bones.reshape(len(bones), -1), pictures=60, soft=soft, seen=seen, setting=setting)
                for o, q in said["outfits"].items():
                    bad = []
                    for look, k in zip(q["seen"], q["moments"]):
                        dents = look[-3 * len(b["own"]) :].reshape(-1, 3)
                        fabric = look[: -3 * len(b["own"])].reshape(-1, 6)[:, :3].astype(float)
                        rest = np.c_[b["skin"] + dents[at] + (0 if soft is None else soft[k][at]), np.ones(n)]
                        x = sum(shares[:, j, None] * np.einsum("nab,nb->na", bones[k][b["bones"][:, j]], rest) for j in range(shares.shape[1]))
                        way, across = np.zeros_like(x), np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]])
                        for j in range(3):
                            np.add.at(way, f[:, j], across)
                        way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-12)
                        out = in_front(x, way, fabric[q["faces"]])
                        out = out[~away[out]]
                        bad.append(len(out))
                        parts = [c.names[j] for j in b["bones"][out, 0]]
                    text = f"{who}, {o}, {setting}, {'without' if soft is None else 'with'} soft tissue: points in front of the fabric {bad}"
                    say(text + (f", the last at {sorted(set(parts))}" if bad[-1] else ""))
                    if max(bad) > 3:
                        wrong.append(text)
    assert not wrong, wrong


def test_leap():
    """from one pose into quite another between two pictures, as after a tab was hidden: fabric may run through fabric, and the wardrobe puts it right"""
    for who, wear in (("alex", "dress"), ("sam", "dress")):
        said, places = dressed(who, HERE / "examples/wild.motion.json", [wear], 5, setting="light", leap=[72, 84])
        a, q = sewn(who, wear)[1], said["leap"]
        torn, mended = (crossings_of(np.ascontiguousarray(p), a["faces"].astype(np.int32), a["same"].astype(np.int32)) for p in places["leap"])
        assert q["mending"] and q["over"] and q["same"] and mended == 0, (wear, q, torn, mended)
        say(f"{wear}: {torn} crossings right after the leap, none {q['pictures']} pictures later")


def test_light():
    """the setting for small graphics cards, stepping to the side and sitting down, each outfit in one of them: nothing crosses, at most 3 of 100 threads
    are drawn out to more than 1.6 times their length at once, and nothing goes deeper into the seat than 3 cm. So deep is the skin itself where it sits, and
    the fabric lies outside of it: in 3 of 14 runs the dress on Alex went in by 20 to 27 mm"""
    for who, turn in (("alex", 0), ("sam", 1)):
        seat = seat_under(nce.load(HERE.parent / f"NeuralCharacterEngine/examples/{who}.glb"), MOVES / "squat.motion.json")[2]
        for motion, wear, room in (("step_touch", "dress", []), ("squat", "dress", [seat])):
            said, places = dressed(who, MOVES / f"{motion}.motion.json", [wear], 90, setting="light", room=room)
            about, a = sewn(who, wear)
            x, q = places[wear], said["outfits"][wear]
            bad = sum(crossings_of(np.ascontiguousarray(p), a["faces"].astype(np.int32), a["same"].astype(np.int32)) for p in x)
            long = threads(a, x)
            say(
                f"{who}, {about['name']}, {motion}: {bad} crossings in {len(x)} pictures, longest thread {long.max():.2f}, {q['usual']:.0f} ms a picture"
            )
            assert bad == 0 and abs(long.mean() - 1) < 0.03 and (long > 1.6).mean(1).max() < 0.03, (who, wear, motion, bad, long.mean())
            assert not room or inside(x, seat).max() < 0.03, (who, wear, inside(x, seat).max())


def fall_of(who, way=0.0, force=750.0):
    """a push that throws the character down, and getting up again, as the engine makes it, 30 pictures a second"""
    engine = nce.Engine(nce.load(HERE.parent / f"NeuralCharacterEngine/examples/{who}.glb"), seed=1)
    for _ in range(60):
        engine.step(1 / 60)
    engine.push("chest", None, np.array([np.sin(way), 0, np.cos(way)]) * force)
    rows, stands, states = [], 0, set()
    for k in range(60 * 20):
        engine.step(1 / 60)
        states.add(engine.state)
        if k % 2 == 0:
            rows.append(np.asarray(engine.matrices, np.float32)[:, :3].copy())
        stands = stands + 1 if engine.state == "standing" and k > 60 else 0
        if stands > 30:
            break
    assert "falling" in states and stands, states
    return np.stack(rows)


def still_on(name, motions, rest=300):
    """every outfit on both characters through one movement and ten seconds of standing still, setting light. In the middle of it a garment may slip and be put
    right. When it is over, every garment is on as it was put on: not one point in a hundred is further from its place on the body than fabric can hang there,
    that is 10 cm and twice its distance to the skin; hardly a thread is drawn out, nothing crosses, and no skin was hidden meanwhile"""
    wrong = []
    for who, motion in motions.items():
        said, places = dressed(who, motion, setting="light", once=rest)
        for o, x in places.items():
            q = said["outfits"][o]
            about, a = sewn(who, o)
            away = np.linalg.norm(x - q["home"][:, :, :3], axis=2) > 0.1 + 2 * q["home"][:, :, 3]
            away = np.stack([away[:, a["layer"] == k].mean(1) for k in np.unique(a["layer"])]).max(0)  # of the garment that is worst off
            drawn = (threads(a, x) > 1.6).mean(1)
            bad = crossings_of(np.ascontiguousarray(x[-1]), a["faces"].astype(np.int32), a["same"].astype(np.int32))
            text = (
                f"{who}, {about['name']}, {name}: in 100 points {100 * away.max():.1f} away from their place at worst, {100 * away[-1]:.1f} after; in 100 "
                f"threads {100 * drawn.max():.1f} drawn out at worst, {100 * drawn[-1]:.1f} after; {bad} crossings after, the card says {q['crossed']}; put "
                f"right {q['mended']} times; {q['usual']:.0f} ms a picture"
            )
            say(text)
            if bad or q["crossed"] or away[0] or away[-1] > 0.01 or drawn[-1] > 0.005 or q["hidden"]:
                wrong.append(text)
    assert not wrong, wrong


def test_stays_on_jumping():
    still_on("jump with arms up", {who: HERE.parent / "NeuralMotion/motions/jump_joy.motion.json" for who in ("alex", "sam")})


def test_stays_on_sitting_down():
    still_on("sitting down", {who: HERE.parent / "NeuralMotion/motions/sofa_sit.motion.json" for who in ("alex", "sam")})


def test_stays_on_falling():
    try:
        import mujoco  # noqa: F401
    except ImportError:
        raise NotRun("the engine that makes the fall needs mujoco: pip install mujoco") from None
    still_on("fall and getting up", {who: fall_of(who) for who in ("alex", "sam")})


if __name__ == "__main__":
    bad, many, missed = 0, 0, 0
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
                print(f"WRONG {name[5:].replace('_', ' ')}: line {sys.exc_info()[2].tb_next.tb_lineno}: {str(e)[:400]}")
            except NotRun as e:
                missed += 1
                print(f"NOT RUN {name[5:].replace('_', ' ')}: {e}")
            for text in SAID:
                print("        " + text)
            sys.stdout.flush()
    print(f"{many} tests, {bad} wrong" + (f", {missed} not run" if missed else ""))
    sys.exit(bad > 0 or not many)
