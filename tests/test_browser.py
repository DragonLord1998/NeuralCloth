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

HERE = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(HERE), str(HERE / "tests"), str(HERE.parent / "NeuralCharacterEngine")]

import nce  # noqa: E402
from bodies import person  # noqa: E402
from neuralcloth import Clothes  # noqa: E402
from neuralcloth.prepare import moving, write  # noqa: E402
from neuralcloth.touch import crossings_of  # noqa: E402
from neuralcloth.wardrobe import read as small  # noqa: E402

SAID = []


def say(text):
    SAID.append(text)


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


def test_seat():
    """a squat onto a box, so low that the character sinks 2 to 3 cm into it: the dress stays on top"""
    who, motion = "alex", HERE.parent / "NeuralCharacterEngine/examples/moves/squat.motion.json"
    c, m = person(who), nce.Motion.load(motion)
    at = [c.places(*m.on(c, i / 30)) for i in range(round(30 * m.seconds) + 1)]
    low = int(np.argmin([p[c.roles["hips"]][1] for p in at]))
    x, _, z = at[low][c.roles["hips"]]
    top = min(at[low][c.roles[f"thigh_{s}"]][1] for s in "lr") - 0.07
    seat = [float(v) for v in (x, top / 2, z - 0.10, 0.6, top, 0.3, 0.0)]
    r = Run(who, ["dress"], motion, (low + 15) / 30, {1: [["furnish", [seat]]]}, python=False)
    inside = np.minimum.reduce([seat[3 + q] / 2 - np.abs(r.page[:, :, q] - seat[q]) for q in range(3)])  # how deep each point is in the box
    lies = (np.abs(r.page[low, :, 1] - top) < 0.01) & (inside[low] > -0.01)
    assert r.crossings(r.page) == 0 and inside[2:].max() < 0.006 and lies.sum() > 8, (r.crossings(r.page), inside[2:].max(), lies.sum())
    say(
        f"{lies.sum()} points of the dress lie on the seat, none goes deeper than {1e3 * inside[2:].max():.1f} mm; {r.said['picture']:.0f} ms a picture"
    )


def dressed(who, motion="sway", wear=None, pictures=45, **task):
    """js/wardrobe.js puts one ready outfit on after the other, while the character moves -> what it says, and for each outfit its places"""
    glb = HERE.parent / f"NeuralCharacterEngine/examples/{who}.glb"
    bones = moving(nce.load(glb), nce.Motion.load(HERE / f"examples/{motion}.motion.json"))
    wear = wear or [q["id"] for q in json.loads((HERE / "outfits/outfits.json").read_text(encoding="utf-8"))]
    with tempfile.TemporaryDirectory() as d:
        d = Path(d)
        bones.tofile(d / "bones.bin")
        (d / "task.json").write_text(json.dumps(dict(character=who, glb=str(glb), wear=wear, frames=len(bones), pictures=pictures, **task)))
        r = subprocess.run([os.environ.get("NODE", "node"), str(HERE / "tests/wardrobe.mjs"), str(d)], capture_output=True, text=True)
        lines = [q for q in r.stdout.splitlines() if q.startswith("{")]
        assert lines, f"node ended with {r.returncode}: {r.stderr[-500:]}"
        said = json.loads(lines[-1])
        assert not said["troubles"], said["troubles"]
        return said, {o: np.fromfile(d / f"{o}.bin", np.float32).reshape(pictures, -1, 4)[:, :, :3] for o in wear}


def test_wardrobe():
    """the ready outfits, for both characters: nothing crosses, and the page goes on drawing while clothes are changed"""
    for who in ("sam", "alex"):
        said, places = dressed(who)
        assert "another version" in said["wrong"] and "no clothes for nobody" in said["stranger"] and "no outfit" in said["unknown"], said
        assert said["suit"] == [None, None, 0, True, False] and said["off"] == [False, None, None], (said["suit"], said["off"])
        assert said["mind"] == [False, True, list(places)[1]], said["mind"]
        for o, x in places.items():
            q = said["outfits"][o]
            about, a = small(HERE / f"outfits/{who}/{o}.cloth")
            bad = sum(crossings_of(np.ascontiguousarray(p), a["faces"].astype(np.int32), a["same"].astype(np.int32)) for p in x)
            assert bad == 0 and q["worn"] == o and q["change"]["answer"] and q["early"] == [True, True], (who, o, bad, q)
            long = threads(a, x)
            assert abs(long.mean() - 1) < 0.02 and long.max() < 2, (who, o, long.mean(), long.max())
            say(
                f"{who}, {about['name']}: {q['points']} points, 0 crossings and no thread longer than {long.max():.2f} in {len(x)} pictures, {q['usual']:.0f} ms a picture; on after "
                f"{q['change']['seconds']:.1f} s, meanwhile {q['change']['pictures']} pictures, the longest gap {q['change']['longest']:.0f} ms"
            )


if __name__ == "__main__":
    bad, many = 0, 0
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
            for text in SAID:
                print("        " + text)
            sys.stdout.flush()
    print(f"{many} tests, {bad} wrong")
    sys.exit(bad > 0 or not many)
