# NeuralCloth

Clothes that are cut, sewn and worn: fabric, zips, buttons, belts, straps and elastic.

**Status: works.** Nine garments can be cut, sewn, put on and moved on characters of different sizes. In a web page, on the graphics card, calm movements run in real time even on a laptop from 2018; the fastest moments of a jump or a fall take longer there. In Python, on the processor, the same takes 9 to 35 times as long as the movement.

**Where it stands (28 December 2026):** works, online: the dress can be worn in the studio. More outfits are being sewn. What is done, in progress and next: [Roadmap.md](Roadmap.md).

## Try it

You need Python 3.12 or newer, git, and a character of the series, for example `examples/alex.glb` from [NeuralCharacterEngine](https://github.com/DragonLord1998/NeuralCharacterEngine).

```
git clone https://github.com/DragonLord1998/NeuralCloth
cd NeuralCloth
pip install .

# a page in the browser: choose clothes and a movement, look at it from all sides
python -m neuralcloth show garments/*.json --character alex.glb --motion examples/*.motion.json

# or write a file: .glb for other programs, .npz for numpy
python -m neuralcloth wear garments/tshirt.json --character alex.glb --motion examples/sway.motion.json --detail coarse --steps 60 --out tshirt.glb
```

Several garments are named from the inside to the outside: `wear garments/trousers.json garments/tshirt.json`. The first start fetches the trained network of the solver once and checks its sum.

### In a page, without a server

For Alex and Sam outfits lie here ready-sewn, and a page loads them while it runs. In the list is only the dress for now. T-shirt and trousers, shirt and skirt, and for Sam hoodie and shorts lie in `outfits/` as well, but after a fall or a jump they can take several seconds to sit right again, and in one fall a forearm stayed stuck through the side of the T-shirt:

```js
import { openWardrobe } from 'https://dragonlord1998.github.io/NeuralCloth/js/wardrobe.js';

const wardrobe = await openWardrobe(device, { character: 'alex' });
await wardrobe.wear('dress', { bones, offset }, draw); // in the background; what was worn before stays on until this is on
wardrobe.step(encoder, { bones, offset }, dt); // once for every picture
```

The first outfit is about 0.7 MB to load, every other one 0.2 to 0.3 MB. All of it is described in [docs/browser.md](docs/browser.md).

For other characters and combinations, cut and sew once, then let the graphics card of the visitor do the rest with WebGPU:

```
python -m neuralcloth prepare garments/trousers.json garments/tshirt.json --character alex.glb --motion examples/sway.motion.json --out dressed.cloth
python -m http.server
```

and open `http://localhost:8000/examples/browser.html`. How to use it in a page of your own, also with cutting in the page: [docs/browser.md](docs/browser.md).

### In Python

```python
import nce
from neuralcloth import Clothes

character = nce.load("alex.glb")
clothes = Clothes(character, ["garments/trousers.json", "garments/tshirt.json"], device="cpu", detail="coarse")
clothes.step(turns, places, 1 / 30)  # how the bones are turned and where they are
clothes.points, clothes.faces  # the fabric now
clothes.parts  # [(fabric, colour, from, to), ...] in triangles
clothes.skin, clothes.hidden  # how far the skin is pressed in, and what lies under fabric
clothes.open(0, 1.0)  # the first zip or row of buttons, 0 shut to 1 open
clothes.soak(1.0)  # water: heavier, spreads, dries
```

The first `step` also puts the clothes on, which takes longer.

## What works

- [x] Recipes that name places on the body instead of centimetres, so that one file fits everybody: T-shirt, tank top, shirt, trousers, shorts, skirt, dress, hoodie, dungarees. How to write one: [docs/recipes.md](docs/recipes.md)
- [x] Cutting and sewing on the body: necklines, sleeves, legs, hoods, straps, hems, seams
- [x] 17 fabrics, from silk to leather, that weigh, stretch, fold and rub differently
- [x] Zips, buttons and hooks that open and close; belts, leather straps, elastic and drawstrings that press into the skin
- [x] Several garments on top of each other, loose ones also tucked into close ones
- [x] Fast movements: a turn, a kick, a jump and a fall on the back
- [x] Fabric that takes up water, gets heavier, passes it on and dries
- [x] The same in a web page with WebGPU, in real time ([docs/browser.md](docs/browser.md))
- [x] Outfits that lie here ready-sewn for the characters of the series, and a wardrobe that changes them while the page goes on drawing
- [x] On a page, clothes that stay on in a jump, in a fall and when getting up again; if a garment slips off all the same, the wardrobe notices and puts it on anew
- [x] On a page, clothes that lie on chairs, sofas and beds: the boxes of a home, as NeuralHome gives them
- [x] Cutting and sewing with nothing but NumPy and SciPy, so that they can run in a page as well

## From a web page, while it runs

Everything here is also at `https://dragonlord1998.github.io/NeuralCloth/`, as it lies in this folder, a minute after every change. A page can load it from there without a copy or a build: `import { createClothes } from 'https://dragonlord1998.github.io/NeuralCloth/js/clothes.js'`. `browser.json` says what there is to load. [NeuralStudio](https://github.com/DragonLord1998/NeuralStudio) takes its parts that way.

## What is open

- The way over an NVIDIA card in Python (`--device cuda`) has never been run. Expect mistakes there.
- In Python with only 60 steps a second (`--steps 60`), the hoodie on Alex comes apart when they fall on their back. With the usual 120 it stays whole, and in the page as well.
- In fast movements single threads are drawn out to two or three times their length for a moment.
- When both arms are thrown up, a spot of the skin comes through a sleeve on Alex for up to a tenth of a second, and the edge of a short sleeve looks torn for a moment. On Sam none was found.
- A hood is worn up, and it does not know about hair: long hair comes through it. So the hoodie is not among the outfits of Alex. On Sam the hood slides back until the top of the head is bare.
- In a wild fall on a page, up to a sixth of the threads are drawn out for a while, and some fabric can run through fabric. In 11 of 15 falls tried with `light`, from a hard push, half of them onto furniture, a garment slipped so far that the wardrobe put it on anew; in all 15 every garment sat where it belongs in the end. One sees that as a jump of the fabric from one picture to the next. While somebody gets up from the floor or out of a deep squat, trousers can stay tangled for a second or two until there is room to put them right.
- In fast movements in Python up to 21 points of the fabric at once lay under the skin, the deepest 28 mm. What is drawn is lifted out of it, `clothes.check()` tells it. Under a belt single points dip in by a millimetre or two.
- The page has been tried on one graphics card only, an Intel UHD 620, with Chromium. Cutting inside the page with Pyodide has not been tried.
- On Alex, dungarees over a T-shirt, dungarees between shirt and hoodie, and a T-shirt and shirt together in trousers cross at 3 to 12 places as sewn. The other 15 of 18 combinations tried on Sam and Alex do not.
- On a page clothes also lie on the boxes of a room; in Python they touch the body, other clothes and the floor only. Hair they touch nowhere.
- Where a character sits on its own dress or skirt, a few threads are held from both sides and drawn out: to two or three times their length, with the `light` setting to three to five times. Single points of a dress dip into the seat: with `full` by up to 12 mm, with `light` by 20 to 27 mm in 3 of 14 runs, else less. The character itself sits 2 to 3 cm deep in it.
- On Alex, the hems of the hoodie and of the shorts are drawn out to almost twice their length for about a tenth of a second when a hand turns round right beside them.
- The dents in the skin are in `clothes.skin` and on the page, but not in the exported .glb.

## Measured

On a laptop with two cores and the graphics in its processor (Intel i3-8130U, UHD 620), while other work was going on. One picture is 1/30 s of movement, so real time is 33 ms.

**The ready outfits in a page**, time on the graphics card for one picture, simulation only. The wardrobe has two settings and changes between them by itself, see [docs/browser.md](docs/browser.md): `full` for fast cards and for looking closely, `light` for small ones that draw a room, skin and hair as well. Only the work for a picture differs, the clothes are the same.

| Outfit | Points | `full`: standing | walking | sitting down | `light`: standing | walking | sitting down |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Alex, T-shirt and trousers | 1682 | 16 ms | 39 ms | 27 ms | **7 ms** | **21 ms** | **16 ms** |
| Alex, Dress | 1073 | 12 ms | 19 ms | 20 ms | **5 ms** | **12 ms** | **14 ms** |
| Alex, Shirt and skirt | 1720 | 16 ms | 27 ms | 32 ms | **8 ms** | **14 ms** | **18 ms** |
| Sam, T-shirt and trousers | 1798 | 15 ms | 43 ms | 29 ms | **7 ms** | **23 ms** | **18 ms** |
| Sam, Dress | 1052 | 11 ms | 18 ms | 18 ms | **5 ms** | **12 ms** | **12 ms** |
| Sam, Shirt and skirt | 1785 | 16 ms | 27 ms | 31 ms | **8 ms** | **18 ms** | **22 ms** |
| Sam, Hoodie and shorts | 1775 | 16 ms | 30 ms | 32 ms | **9 ms** | **16 ms** | **18 ms** |

This is the picture in the middle of 74, `light` and `full` in turns in the same run, the processor at 3.4 GHz. It was measured before the suits of the two were smoothed, which changed the points by about 1 %. Fast moments take longer, because each picture is then divided into more steps. While walking, as [NeuralCharacterEngine](https://github.com/DragonLord1998/NeuralCharacterEngine) walks them, one picture in ten took more than 23 to 42 ms with `light` and 32 to 57 ms with `full`, in trousers more than 63 to 70 ms and 92 to 99 ms, as shins go up to 15 cm from one picture to the next. No fabric ran through fabric in any of it, counted in every third picture. While walking, one thread in a thousand is drawn out to 1.4 to 2.7 times its length with `light`, most in the hoodie on Sam, and to 1.3 to 1.8 times with `full`.

`light` took 5 to 7 ms standing and 5 to 15 ms in movement before the clothes were made to stay on in jumps and falls.

A coarser cut for `light` would not help much: the dress has 40 % fewer points than the other outfits and saves only 2 to 4 ms while standing. And a change of the cut would be seen.

**Other garments in a page**, by `tests/card.mjs`, measured before the search for what is near was made faster:

| Garments | Movement | Points | One picture | Slowest |
| --- | --- | --- | --- | --- |
| Shorts, coarse | calm | 496 | 15 ms | 69 ms |
| Hoodie, coarse | calm | 1294 | 19 ms | 62 ms |
| T-shirt, normal | calm | 1557 | 20 ms | |
| Trousers and T-shirt, coarse | calm | 1796 | 21 ms | 34 ms |
| Trousers and T-shirt, between | calm | 2918 | 27 ms | |
| Trousers and T-shirt, normal | calm | 3711 | 31 ms | |
| Tank top, coarse | wild | 510 | 17 ms | 96 ms |
| Dress, coarse | wild | 1061 | 22 ms | 92 ms |
| Trousers and T-shirt, coarse | wild | 1796 | 35 ms | 121 ms |

So about 3000 points are the limit here with something left for drawing. The example page, with drawing, took 23 ms a picture for trousers and T-shirt on Alex, coarse, in Chromium. The wild movement is a turn, a kick, a jump and a fall within 4 s; its fastest moments take longer than they last. When other programs used the same graphics card, some of these took two to three times as long.

In none of these pictures did fabric run through fabric. The longest thread was 1.1 to 1.3 times as long as cut in the calm movement and 1.6 to 3.2 times in the wild one, with all nine garments on Alex.

**Against Python**, the same garments and the same calm movement for 2 s: threads are on average 1.005 times as long as cut in the page and 1.006 times in Python, no hem and no waistband is further than 5 mm from where Python has it, and the elastic of the shorts presses in at most 12 mm in the page and 13 mm in Python.

**In Python**, on the processor, coarse, 60 steps a second, the wild movement:

| Garment | Sam: one picture | Longest thread | Alex: one picture | Longest thread |
| --- | --- | --- | --- | --- |
| Shorts | 307 ms | 1.5 | 384 ms | 1.6 |
| Tank top | 303 ms | 2.1 | 354 ms | 1.9 |
| T-shirt | 442 ms | 1.9 | 482 ms | 2.4 |
| Trousers | 593 ms | 2.2 | 666 ms | 2.4 |
| Dress | 605 ms | 1.9 | 705 ms | 2.3 |
| Dungarees | 723 ms | 2.1 | 815 ms | 2.7 |
| Shirt | 747 ms | 2.3 | 814 ms | 2.4 |
| Skirt | 458 ms | 1.9 | 544 ms | 1.5 |
| Hoodie | 1164 ms | 3.8 | comes apart; 1178 ms with 120 steps | 3.7 |

Fabric ran through fabric in none of them but the hoodie on Alex, and with 120 steps a second not there either. After this table was made, the cutting changed a little, which moves the points by a few millimetres. Shorts, tank top, T-shirt and trousers on Sam were measured again: no crossings, longest threads 1.5, 2.6, 2.3 and 2.0. Cutting and sewing one garment takes 5 to 15 s, putting it on about as long.

A belt cut to 80 cm draws together to 70 cm around a waist of 73 cm and presses in 9 mm, at most 13 mm. An elastic in shorts, 81 cm long, draws together to 64 cm around 72 cm of skin and presses in 8 mm, at most 12 mm.

## Tests

```
python tests/test_clothes.py            # all, takes several minutes
python tests/test_clothes.py zip water  # only some
python tests/speed.py                   # how fast is this computer?

npm install webgpu                      # the WebGPU of Chrome for Node, about 140 MB
python tests/test_browser.py            # the simulation for pages against the one in Python
python tests/test_browser.py stays_on   # a jump, sitting down, a fall and getting up, in every outfit; the fall needs: pip install mujoco
python tests/test_browser.py no_suit    # no skin in front of the fabric that covers it; needs a NeuralBody folder beside this one
```

They look for `sam.glb` and `alex.glb` in a NeuralCharacterEngine folder beside this one, or in the folder that `CHARACTERS` names.

## The Neural series

Seven repos that fit together. Each one is meant to work alone, and all of them will share one character format and one motion format.

| Repo | What it does |
| --- | --- |
| [NeuralCharacterEngine](https://github.com/DragonLord1998/NeuralCharacterEngine) | Loads a character and moves it: balance, pushes, falls, getting up, blending, gaze, touch |
| [NeuralBody](https://github.com/DragonLord1998/NeuralBody) | Soft tissue, muscles, tendons, ribs and lungs, and how much blood and sweat reach the skin |
| [NeuralShaders](https://github.com/DragonLord1998/NeuralShaders) | How a character looks: skin, eyes, lips, nails, hair, sweat and wetness |
| [NeuralMotion](https://github.com/DragonLord1998/NeuralMotion) | Turns text into animations that are cleaned, looped and ready to blend |
| **NeuralCloth** (you are here) | Cuts, sews and simulates clothes: fabrics, zips, buttons, belts, straps, elastic |
| [NeuralHome](https://github.com/DragonLord1998/NeuralHome) | A furnished flat where a character can use everything |
| [NeuralStudio](https://github.com/DragonLord1998/NeuralStudio) | Puts all parts together in one app |

## Characters

No character is kept in this repo, only the shape of their skin in `outfits/`, under the terms of the character. The examples, the tests and the ready outfits use two adults from [NeuralCharacterEngine](https://github.com/DragonLord1998/NeuralCharacterEngine):

- **Alex** is by [DragonLord1998](https://github.com/DragonLord1998), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): use it for anything, but name the author. The head is a changed version of the head of [GNM](https://github.com/google/GNM) by Google (Apache License 2.0). Alex wears a suit that is part of the character; the garments go over it.
- **Sam** is an average adult, free for any use (CC0), made from the body data of [MakeHuman](https://github.com/makehumancommunity/makehuman), which is CC0 too.

A .glb written with `wear` contains the character, so the terms of the character go with it. The recipes in `garments/` were written for this repo.

## Built on

- [NeDO](https://github.com/zhojyu/nedo), the solver that moves the fabric: Apache License 2.0. It is installed from its own repo at one fixed commit and is not changed; what the processor needs differently is in [`neuralcloth/solver.py`](neuralcloth/solver.py). The simulation for pages does not contain it: it minimises the same energies in another way. Its trained network is fetched from the same place. Its authors trained it with garments from HOOD and ContourCraft, movements from VTO-Dataset and the SMPL body model. None of that data is here, but some of it has terms of its own; look at them before you sell something made with it.
- [Warp](https://github.com/NVIDIA/warp) (Apache License 2.0), [PyTorch](https://github.com/pytorch/pytorch), [NumPy](https://github.com/numpy/numpy) and [SciPy](https://github.com/scipy/scipy) (BSD licences).

## Licence

The code is under the [Apache License 2.0](LICENSE). Models, anatomy and movements made by others keep their own licences, which are named next to the files.
