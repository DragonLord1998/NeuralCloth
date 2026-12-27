# Clothes in a page

`js/clothes.js` moves clothes on the graphics card with WebGPU. The page needs no server besides one that hands out files.

## Two halves

**Cutting and sewing** stay in Python and need only NumPy and SciPy. They can run beforehand, or in the page itself with Pyodide. The result is one packet of plain arrays:

```python
from neuralcloth import Clothes
from neuralcloth.prepare import pack, write

clothes = Clothes(character, ["garments/trousers.json", "garments/tshirt.json"], detail="coarse")
write("dressed.cloth", clothes.prepare())  # as a file, 3 to 5 MB
packet = pack(clothes.prepare())  # as bytes, for Pyodide
```

or `python -m neuralcloth prepare garments/tshirt.json --character alex.glb --out tshirt.cloth`.

For Pyodide, build a wheel (`pip wheel --no-deps .`) of this repo and of the NeuralCharacterEngine, and install them with `micropip.install(url, deps=False)`: torch and warp, which `pip` would fetch as well, are only imported when the simulation runs in Python. The tests cut, sew and prepare with torch blocked; inside Pyodide itself it has not been tried yet.

The packet belongs to one character: it holds the shape of the skin that the fabric lies on. For somebody else the same recipe is cut again.

**Moving** happens in the page:

```js
import { createClothes, readPrepared } from './js/clothes.js';

const clothes = await createClothes(device, readPrepared(bytes));
await clothes.putOn(bones, offset); // 0.8 s of movement from the pose of the fitting into this one

// for every picture, each with a submit of its own
clothes.step(encoder, { bones, offset }, dt);
```

| Given | |
| --- | --- |
| `bones` | bones x 12 numbers, the upper three rows of the matrix of every bone, as `Character.matrices` of the engine gives them. A `Float32Array`; or a `GPUBuffer`, and then `hips: [x, y, z]` along with it. An array is better: from it the solver sees how fast the movement is, and takes more steps where that is needed |
| `offset` | points x 3, metres: how far soft tissue has moved each point of the character before the bones move it. `Float32Array`, `GPUBuffer` or nothing |
| `dt` | seconds since the last picture |

| Comes back, on the card | |
| --- | --- |
| `clothes.drawn` | place and direction of every point, 6 floats each |
| `clothes.wet` | how wet it is there, 0 to 1 |
| `clothes.dents` | points of the character x 3, metres: how far the clothes press the skin in. To be added to `offset` when the skin is drawn, not when `step` is called |
| `clothes.pressure` | how hard they press there, newtons per square metre |

Each is `{ buffer, offset, size }` and can be bound as a vertex buffer or copied. `clothes.faces`, `clothes.parts` (`[fabric, colour, from, to]`), `clothes.home` and `clothes.hidden` (what of the character lies under fabric) do not change.

| To do with it | |
| --- | --- |
| `open(i, 0..1)` | zip or row of buttons number i |
| `tighten(percent)` | all garments, or an array with one number for each |
| `soak(0..1, place, reach)` | water, everywhere or around a place |
| `blow([x, y, z])` | wind, metres a second |
| `touch([{ at, radius }])` | up to four balls that push the fabric: hands, a pointer |
| `reset()`, `putOn(...)` | from the beginning. Needed when `clothes.state.lost` is true: then the character went into quite another pose from one picture to the next |

## How it works

The energies and all their numbers are those of the solver in Python ([`neuralcloth/settings.py`](../neuralcloth/settings.py) and `fabrics.json`): stretch, folds, inertia, weight, contact and friction. What differs is how the lowest energy is found. NeDO asks a trained network for the next step. Here every point looks for its own best place while its neighbours hold still, colour after colour, so that no two neighbours move at once. This way of solving is known as vertex block descent (Chen, Liu, Yang and Yuksel, 2024), and the second rule below is close to that of offset geometric contact (Chen and others, 2025). The code was written for this repo; none of theirs is in it.

Two rules keep fabric from running through fabric:

1. First everything moves along with the air around the body, a field on a grid with cells of 9 cm. It changes so little from place to place that no two layers can change sides in it. Where folds lie squeezed together, they agree on their way before.
2. After that no point goes further than 0.42 times its distance to the next fabric before all distances are measured again.

It asks for nothing beyond what every WebGPU device has: 8 storage buffers per shader, and with the garments of this repo no buffer larger than 10 MB.

## Compared with Python

`python tests/test_browser.py` runs the same garment and movement in both, see its first lines for what it needs.
