# NeuralCloth

Clothes that are cut, sewn and worn: fabric, zips, buttons, belts, straps and elastic.

**Status: works on the processor, slowly.** Nine garments can be cut, sewn, put on and simulated on characters of different sizes. A graphics card is needed for real time; that way is written but has not been tested yet.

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

In Python:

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
- [x] Several garments on top of each other
- [x] Fast movements: a turn, a kick, a jump and a fall on the back
- [x] Fabric that takes up water, gets heavier, passes it on and dries

## What is open

- The way over an NVIDIA card (`--device cuda`) has never been run. Expect mistakes there.
- Threads stretch more than real ones. In fast movements single threads are drawn out to about twice their length for a moment.
- Fine detail is very slow on the processor.
- Clothes touch the body, other clothes and the floor, but no furniture and no hair.
- The dents in the skin are in `clothes.skin` and on the page, but not in the exported .glb.

## Measured

On a laptop with two cores (Intel i3-8130U), without a graphics card, coarse detail, 60 steps a second. One picture is 1/30 s of movement, so real time would be 33 ms.

The fast example movement, `examples/wild.motion.json`: a turn, a kick, a jump and a fall within 4 s, on Sam, 1.66 m tall.

| Garment | One picture | Fabric through fabric, worst picture | Longest thread, times as cut |
| --- | --- | --- | --- |
| Shorts | 288 ms | 0 | 1.5 |
| Tank top | 282 ms | 0 | 2.2 |
| T-shirt | 457 ms | 0 | 2.5 |
| Skirt | 458 ms | 0 | 1.9 |
| Dress | 545 ms | 0 | 1.8 |
| Dungarees | 728 ms | 0 | 2.0 |
| Shirt | 717 ms | 4 places | 2.0 |

Cutting and sewing one garment takes 2 to 5 s, putting it on about 5 s. So a card is needed for real time: here even shorts are nine times too slow.

A belt cut to 80 cm draws together to 70 cm around a waist of 73 cm and presses in 9 mm, at most 13 mm. An elastic in shorts, 81 cm long, draws together to 64 cm around 72 cm of skin and presses in 8 mm, at most 12 mm.

## Tests

```
python tests/test_clothes.py            # all, takes several minutes
python tests/test_clothes.py zip water  # only some
python tests/speed.py                   # how fast is this computer?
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

No character is kept in this repo. The examples and tests use two adults from [NeuralCharacterEngine](https://github.com/DragonLord1998/NeuralCharacterEngine):

- **Alex** is by [DragonLord1998](https://github.com/DragonLord1998), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): use it for anything, but name the author. The head is a changed version of the head of [GNM](https://github.com/google/GNM) by Google (Apache License 2.0). Alex wears a suit that is part of the character; the garments go over it.
- **Sam** is an average adult, free for any use (CC0), made from the body data of [MakeHuman](https://github.com/makehumancommunity/makehuman), which is CC0 too.

A .glb written with `wear` contains the character, so the terms of the character go with it. The recipes in `garments/` were written for this repo.

## Built on

- [NeDO](https://github.com/zhojyu/nedo), the solver that moves the fabric: Apache License 2.0. It is installed from its own repo at one fixed commit and is not changed; what the processor needs differently is in [`neuralcloth/solver.py`](neuralcloth/solver.py). Its trained network is fetched from the same place. Its authors trained it with garments from HOOD and ContourCraft, movements from VTO-Dataset and the SMPL body model. None of that data is here, but some of it has terms of its own; look at them before you sell something made with it.
- [Warp](https://github.com/NVIDIA/warp) (Apache License 2.0), [PyTorch](https://github.com/pytorch/pytorch), [NumPy](https://github.com/numpy/numpy) and [SciPy](https://github.com/scipy/scipy) (BSD licences).

## Licence

The code is under the [Apache License 2.0](LICENSE). Models, anatomy and movements made by others keep their own licences, which are named next to the files.
