"""How fast is this computer? python tests/speed.py [cpu|cuda]

One picture is 1/30 s of movement; 33 ms or less would be real time. The arms go up during the measurement."""

import sys
import time
from test_clothes import HERE, motion, person
from neuralcloth import Clothes

device = sys.argv[1] if len(sys.argv) > 1 else "cpu"
c, m = person(), motion("sway")
print(f"{'':28}{'points':>7}{'cut, sewn':>11}{'put on':>8}{'a picture':>11}{'slower than real time':>23}")
for names, detail, hz in (
    (["shorts"], "coarse", 60),
    (["tshirt"], "coarse", 60),
    (["trousers", "tshirt"], "coarse", 60),
    (["tshirt"], "normal", 120),
    (["trousers", "tshirt"], "normal", 120),
):
    t = [time.perf_counter()]
    k = Clothes(c, [HERE / f"garments/{n}.json" for n in names], device, detail, hz if device == "cpu" else None)
    t.append(time.perf_counter())
    turns, hips = m.on(c, 3.0)
    k.put_on(turns, c.places(turns, hips))
    t.append(time.perf_counter())
    for i in range(1, 31):
        turns, hips = m.on(c, 3.0 + i / 30)
        k.step(turns, c.places(turns, hips), 1 / 30)
        k.points
    t.append(time.perf_counter())
    one = (t[3] - t[2]) / 30
    print(
        f"{' + '.join(names) + ', ' + detail:28}{len(k.sewn.x):7}{t[1] - t[0]:9.1f} s{t[2] - t[1]:6.1f} s{1e3 * one:8.0f} ms{30 * one:21.1f} x",
        flush=True,
    )
