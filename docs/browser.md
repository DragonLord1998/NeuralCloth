# Clothes in a page

`js/clothes.js` moves clothes on the graphics card with WebGPU. The page needs no server besides one that hands out files.

## Ready outfits

For Alex and Sam there are outfits that lie here ready-sewn. `js/wardrobe.js` fetches them, puts them on and changes them:

```js
import { openWardrobe } from 'https://dragonlord1998.github.io/NeuralCloth/js/wardrobe.js';

const wardrobe = await openWardrobe(device, { character: 'alex', glb: bytes }); // glb is not needed; with it a wrong version of the character is noticed
wardrobe.outfits; // [{ id: 'dress', name: 'Dress', group: 'Dresses', colour: '#1f6f78', picture: 'https://.../dress.webp' }, ...]; wardrobe.picture shows the suit alone

// draw(clothes) makes what your page needs to draw the new clothes, and may take its time
let fabric, next;
const draw = async ({ home, faces, parts, drawn, wet }) => (next = await createFabric(device, options, { points: home, faces, parts, drawn, wet }));
if (await wardrobe.wear('tshirt_trousers', { bones, offset }, draw)) {
  fabric = next;
  character.dents(wardrobe.dents);
  character.hide(wardrobe.hidden);
}

// for every picture, each with a submit of its own
wardrobe.step(encoder, { bones, offset }, dt);
```

`createFabric`, `dents` and `hide` are those of [NeuralShaders](https://github.com/DragonLord1998/NeuralShaders). `bones` and `offset` are described below.

- `wear` works in the background: the page goes on drawing and calls `step` as always. The old outfit stays on until the new one lies on the body, in the pose the character has by then, and `draw` is done. Then they change places at once and `wear` says `true`. It says `false` if `wear` or `off` was called again meanwhile; what `draw` made is then not needed. What the old outfit was drawn from stays valid until the next change.
- `off()` takes the outfit off. The characters wear a suit that is part of their skin, and that is where it ends: `drawn` is `null`, and `dents` are all 0. Tell `character.dents` again.
- `tighten(percent)` makes what is worn tighter, or looser below 0. It glides there, so a slider can call it as often as the finger moves: tighter in a third of a second, looser by 30 percent a second at most, because fabric that grows faster than it can spread crumples. Necklines, armholes and shoulders stay as they were cut, and so do belts, elastic and drawstrings. It goes no further than the outfit is good for: `outfits` tells `loosest` and `tightest` for each of them. At 0 everything is exactly as it was cut, and there another outfit begins.
- `furnish(rows)` tells what stands in the room, once, for everything that is worn from then on. The rows are described below.
- The wardrobe has two settings. `full` is for fast graphics cards, `light` for small ones that have a room, skin and hair to draw as well; what they cost is in the README. By itself it begins with `full` and changes to `light` when the pictures of about two seconds took longer than 28 ms on average, judged by the `dt` given to `step`. If they then stay below 18 ms for ten seconds it tries `full` once more. The clothes stay the same, only the work for each picture changes, so nobody sees it. `use('full')`, `use('light')` and `use('auto')` decide it yourself, also at the start with `openWardrobe(device, { character, setting: 'light' })`; `works` says which it is now.
- `use('best')` lets [NeDO with DAT](../README.md#nedo-with-dat-on-a-page) move the clothes if the device is fast enough for it, and is `auto` otherwise; `use('nedo')` takes it however long it needs. Clothes that it loses twice within 20 seconds, as when an arm goes deep into the body, stay with the other solver; then `left` is true until something else is worn. Its 1.4 MB are only loaded then. `works` says `nedo` while it moves the fabric, and `refused` is true when it was tried and is too slow, or does not run. Ask for the device with `shader-f16` if the card has it, that makes it quicker. With `createClothes` alone it is `await clothes.ride()` and `clothes.walk()`. Mind the terms of its weights.
- `clothes` is everything else, for what is worn: `open`, `soak`, `blow`, `touch`, `pressure`, `state`, all described below. It is `null` when nothing is worn over the suit.
- `mending` is true while clothes go back to their place after a jump or a fall, 0.35 s, and while they are put on once more out of sight. The wardrobe does that by itself. Whoever stands still in a pose, and whoever wears a jacket over other clothes, gets caught clothes put on anew in that pose, because the place they would go back to belongs to another one: there several layers cross. A single garment glides to where the new ones lie, several are exchanged at once.
- `destroy()` frees the graphics card.

The outfits are written by `python -m neuralcloth outfits alex.glb sam.glb` after the list in [`outfits/outfits.json`](../outfits/outfits.json), which can be longer: a line there and the command, that is all. `"for": ["sam"]` in a line says for whom it is, without it for everybody; `wardrobe.outfits` names only what is there for this character. `"loosest"` and `"tightest"` in a line are the ends of the slider for this outfit, -15 and 30 percent without them: a number, or one for each character, `{"alex": 20, "sam": 30}`. `"arms"` is for thick layers, such as a jacket over a shirt and trousers: by so many degrees the lowered arms have to hang further out, or fabric jams between hand and hip. The page that moves the character reads it as `wardrobe.outfits[…].arms`. It refuses combinations that cross as they are sewn. Each character has one file with the shape of its skin, which all outfits share, and one for each outfit. They hold numbers in steps of 1/65536 of their range, 0.03 mm on the body, and leave out what a page can work out itself. Each says from which .glb, by its SHA-256, and from which recipes it was made, and a test compares. A character can have several shapes, and a page may have any of them: `also` in `browser.json` lists those after the first, each with files of its own, written by `python -m neuralcloth outfits alex.glb --beside`. `shape` there is a sum over what the clothes depend on: places, faces, weights and bones. A new file of the character with other marks, normals or colours needs nothing new. `"group"` in a line is a heading for a list, and `wardrobe.outfits` hands it on with `id`, `name` and the `colour` of the outermost garment.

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
await clothes.putOn(bones, offset); // 0.8 s of movement from the pose of the fitting into this one. For somebody who moves on: putOn(() => ({ bones, offset }))

// for every picture, each with a submit of its own
clothes.step(encoder, { bones, offset }, dt);
```

| Given | |
| --- | --- |
| `bones` | bones x 12 numbers, the upper three rows of the matrix of every bone, as `Character.matrices` of the engine gives them, in the order of `Character.names`. That is not the order in the file: whoever draws the character with NeuralShaders says so once with `character.order(names)`, or arms and legs fly apart. A `Float32Array`; or a `GPUBuffer` that can be copied from, and then `hips: [x, y, z]` along with it. An array is better: from it the solver sees how fast the movement is, and takes more steps where that is needed |
| `offset` | points x 3, metres: how far soft tissue has moved each point of the character before the bones move it. `Float32Array`, `GPUBuffer` or nothing |
| `dt` | seconds since the last picture |

| Comes back, on the card | |
| --- | --- |
| `clothes.drawn` | place and direction of every point, 6 floats each |
| `clothes.wet` | how wet it is there, 0 to 1 |
| `clothes.dents` | points of the character x 3, metres: how far the clothes press the skin in. Under fabric that lies close it is 7 mm more, so that no skin looks through between two points of the fabric. To be added to `offset` when the skin is drawn, not when `step` is called |
| `clothes.pressure` | how hard they press there, newtons per square metre |

Each is `{ buffer, offset, size }` and can be bound as a vertex buffer or copied. `clothes.faces`, `clothes.parts` (`[fabric, colour, from, to]`, for a printed fabric as fifth `{ pattern, colour2, size }`, and as sixth where it was sewn, `{ colour, lines }`, for NeuralShaders) and `clothes.home` do not change. `clothes.hidden` is there for pages that call `character.hide`, and says that nothing is hidden: where a sleeve slips back, the arm has to be there.

| To do with it | |
| --- | --- |
| `open(i, 0..1)` | zip or row of buttons number i. The slider of a zip rides along; buttons come undone one after the other from the top, and are done up from the bottom |
| `undo(i, k, true)` | button k of row i alone, counted from the top; `false` does it up |
| `opened(i)`, `undone(i)` | how far it is open, 0 to 1; for a row, which buttons are undone |
| `buckle(i, percent)`, `buckled(i)` | belt number i tighter than it was sewn, or looser below 0, by 20 at most. It glides there by 30 percent a second. `belts` says which garments have one |
| `await handles()` | what a finger can take hold of, where it is now: `[{ kind: 'zip', 'button' or 'belt', of, k, place, looks, path }]`. `of` is the number for `open`, `undo` and `buckle`, `k` which button, `looks` which way it faces, `path` for a zip the places along it, each with `far` from 0 to 1. What lies under another garment is left out |
| `fastened` | all of that at once; can be handed to other clothes of the same outfit |
| `tighten(percent, seconds)` | all garments, or an array with one number for each; `seconds`: how long it glides when they get tighter, 0.3 if nothing is said. `share` tells how much of it every triangle gets, 0 to 1 |
| `soak(0..1, place, reach)` | water, everywhere or around a place |
| `blow([x, y, z])` | wind, metres a second |
| `touch([{ at, radius }])` | up to four balls that push the fabric: hands, a pointer |
| `await grab(eye, way)`, `pulls(place)`, `lets()` | a finger that takes hold of the fabric where a line of sight meets it, pulls it to a place in the room, and lets go. `grab` answers with the place it holds, or null where there is no fabric. It pulls with 120 N a metre and at most 22 cm far. The rest of the fabric comes along, as threads give only by a few percent |
| `furnish(rows)` | what stands in the room, for clothes to lie on: rows of x, y, z of the middle, width, height, depth, turn, as [NeuralHome](https://github.com/DragonLord1998/NeuralHome) gives them. All of a flat can be given once; the 8 next to the hips count. The character may sink into them by up to 12 cm |
| `work` | how much is done for a picture: `hz` steps a second, `sweeps` and `agrees` for each. Can be changed at any time. `folds`: how often in a picture small folds look for their place, see [`js/folds.js`](../js/folds.js); 0 when the clothes are made: without them |
| `back(seconds)` | whatever has happened to the clothes: in so many seconds every point goes back to where it lay on the body when they sat well, along with whoever wears them. On the way it runs through other fabric; `clothes.homeward` says how many seconds are left. Where they lay well is remembered when they are put on, and once more when somebody stands still |
| `reset()`, `putOn(...)` | from the beginning. `putOn` ends by counting how well they sit |
| `state` | what the card counts up to 10 times a second: how many points are more than 4 cm further from their place on the body than fabric can hang there (`astray`, a share), how many triangles are drawn out to twice their size though there is a better place for them (`drawn`, a share; one that is drawn out to four times its size counts as ten), how often a thread runs through fabric (`crossed`), and how often the bone of an arm or a leg does, as when an arm sticks through the side of a shirt (`through`); an upper arm that a movement pushes into the chest itself does not count there. `off` is all of them in one number, from 1 on a garment is off. `lost` says that `back` is needed: once after every fall and every jump, as soon as somebody stands and has their arms down, and after sitting when they stand still; when they stand or walk and more than 4 of 100 points are astray or 1.5 of 100 triangles drawn out, but after a squat not in the first second; and at rest also when a few threads are drawn out or 10 have run through fabric. An arm that sticks in the fabric is enough. In the lap of somebody who sits they would go through each other: there `tangled` is said instead. While somebody lies on the floor nothing is done, for there is no better place to go to. After a leap into quite another pose from one picture to the next, as when a tab was hidden, both are true. `tangled` says that `back` alone does not help: where they lay well fabric runs through fabric in this pose, and the clothes have to be put on anew. The wardrobe sees to both by itself: the new ones are put on out of sight, and those that are worn go to where these lie, in a lap at once |

## How it works

The energies and all their numbers are those of the solver in Python ([`neuralcloth/settings.py`](../neuralcloth/settings.py) and `fabrics.json`): stretch, folds, inertia, weight, contact and friction. What differs is how the lowest energy is found. NeDO asks a trained network for the next step. Here every point looks for its own best place while its neighbours hold still, colour after colour, so that no two neighbours move at once. This way of solving is known as vertex block descent (Chen, Liu, Yang and Yuksel, 2024), and the second rule below is close to that of offset geometric contact (Chen and others, 2025). The code was written for this repo; none of theirs is in it. One energy is not in Python: beyond a few percent the threads of a fabric are taut, see "A pull goes on through the fabric" in the README.

Three rules keep clothes on the body and fabric from running through fabric:

1. Every point knows the place on the body where it was put on, and goes along with it first: a sleeve with the arm, trousers with the legs, and what hangs wide with the hips, turning as they turn. How much each bone counts is mixed along the fabric, so that sleeve and chest are not torn apart when an arm goes up. A point may slide along its limb by a hand's breadth and hang as far to the side as the garment is wide there; beyond that it is held back. What is left of its own way it shares with the air around it, a field on a grid with cells of 9 cm. If a limb has gone past a point or a thread, so that it lies deep in the body, the skin lets go of it until it is back at its place.
2. A long way is gone in pieces, up to 12 in a step, none longer than half as far as fabric looks around itself. Before each piece, folds that lie squeezed together agree on their way, and every pair that is close looks whether it would run into each other on it. Then its points wait and catch up later. If that is not enough, all of the fabric goes with the hips in one piece.
3. After that no point goes further than 0.42 times its distance to the next fabric before all distances are measured again.

It asks for nothing beyond what every WebGPU device has: 8 storage buffers per shader, and with the garments of this repo no buffer larger than 10 MB.

## Compared with Python

`python tests/test_browser.py` runs the same garment and movement in both, see its first lines for what it needs.
