# Recipes

A recipe is a small JSON file. It says where a garment begins and ends **on the body**, not how many centimetres it has. So the same file fits everybody: the places are looked up on the character that will wear it. `garments/` holds fifteen of them; copy one and change it.

```json
{
  "garment": 1,
  "name": "Skirt",
  "fabric": "wool",
  "colour": "#6b2f3a",
  "covers": { "from": "waist", "to": "thigh 75%" },
  "flare": 9,
  "room": { "waist": 0.3, "hip": 0.8, "hem": 1.5 },
  "sewn": [
    { "kind": "belt", "at": "waist - 2 cm", "width": 3, "draw": 7 },
    { "kind": "zip", "at": "back", "from": "waist - 5 cm", "to": "hip - 1 cm" }
  ]
}
```

Centimetres are meant for a body 1.70 m tall. On others they grow or shrink with the height, and what is measured across the shoulders (`side`, `width` of the straps) with the width of the shoulders.

## Places

| Words | Meaning |
| --- | --- |
| `neck`, `shoulder`, `armpit`, `chest`, `waist`, `hip`, `crotch`, `knee`, `ankle` | heights, measured on the body: the waist is where the trunk is thinnest, the hip where it is widest |
| `thigh 40%`, `shin 90%` | so far down from the crotch to the knee, or from the knee to the ankle |
| `upper arm 60%`, `forearm 90%`, `elbow`, `wrist` | along an arm |
| `hip + 2 cm`, `waist - 3 cm` | higher or lower; along an arm: further out or in |

## What it covers

| Field | Meaning |
| --- | --- |
| `covers.from`, `covers.to` | the upper and the lower end; `"from": "neck"` makes a garment for the upper body |
| `covers.legs` | instead of `to`: it has two legs, and they end here |
| `covers.sleeves` | sleeves up to here; without it there are armholes |
| `covers.hood` | `true`: a hood around the head |
| `covers.widens` | the height from which on `flare` counts, instead of the waist: close over the hips and wide below |
| `neckline` | `shape`: `round`, `v`, `square` or `straight`; `front`, `back`: how deep, `side`: how far from the middle it meets the shoulder, all in cm. `"collar": 3` instead: it goes 3 cm up the neck. Shape `neck` is a ring close around the foot of the neck that ends `up` cm above it, also on somebody whose shoulders are high. `bend` (round): 2 is a circle, 8 nearly a square, 1 a V. `dip` (straight): so many cm lower in the middle of the front |
| `straps` | for garments without sleeves: `width` of the shoulder part and how far the `armhole` goes below the armpit, in cm. `reach`: so many cm in front of the shoulder it ends, so that it does not cut into a full chest |
| `cut` | `close` (usual) follows the body; `straight` falls straight down from the chest |
| `spans` | for what lies over a chest: the fabric goes straight across the hollow in the middle, and below the widest place it turns back in no steeper than so many degrees from upright, 20 to 80. `true` is 60, for a tailored shirt; 40 suits a jacket, which bridges more |
| `flare` | degrees by which a skirt or dress gets wider downwards |
| `room` | cm between body and fabric beyond the least that is needed, 0 to 5: one number, or by place: `chest`, `waist`, `hip`, `hem`, `thigh`, `knee`, `ankle`, `sleeves`, `cuffs`, and `all` for the rest |
| `snug` | percent by which it is tighter than cut, 0 to 30, or looser, down to -15 |
| `edges` | a finish for the open edges `neck`, `arms`, `hem`: `{"ruffle": 2}` is a ruffle of 2 cm, `{"crystals": 1}` has one every centimetre of the front; `colour`, if it is not that of the fabric. Both are only drawn, the fabric moves as if they were not there |
| `print` | `{"pattern": "stripes", "colour": "#7d9cc4", "size": 3}`: `stripes`, `flowers` or `leaves` in a second colour, repeated every `size` cm. Handed on as the fifth entry of a part in `clothes.parts`; whoever draws the fabric has to know prints, or it is plain |

## Lengths of cloth

A pallu or a dupatta is not cut to the body, it is laid on. Then `laid` stands beside `covers`:

| Field | Meaning |
| --- | --- |
| `laid.a`, `laid.b` | where its two long edges run: a list of places `[x, y, z]` in metres on somebody 1.70 m tall, scaled to whoever wears it. A smooth line goes through them |
| `laid.pins` | where on its way, from 0 to 1, it is pinned to what lies under it. A pin is never opened |

`"holds": true` on a garment of the upper body pins its hem to what lies under it, as the choli does with the lehenga: a heavy skirt then hangs from the shoulders too and does not slide down.

It is pushed out of what is worn under it and then falls by itself. See `garments/pallu.json`.

## Fabrics

`cotton`, `linen`, `denim`, `canvas`, `flannel`, `jersey`, `rib`, `knit`, `fleece`, `wool`, `felt`, `silk`, `satin`, `velvet`, `leather`, `nylon`, `neoprene`. Their numbers are in [`neuralcloth/fabrics.json`](../neuralcloth/fabrics.json): weight, how hard they stretch and fold, how they rub, and how they look. Real threads hardly stretch at all. These do, because the solver could not follow real ones; the values are chosen so that each fabric falls and folds as it should.

## Sewn on

Every entry of `sewn` has a `kind` and a place `at`.

| Kind | What it does |
| --- | --- |
| `zip` | can be opened, from the top down; `"hidden": true`: its teeth are not seen |
| `buttons`, `hooks` | can be opened, one after the other; `every`: cm between two; `size` of buttons, 1 is usual; `"fixed": true`: only sewn on, they open nothing |
| `slit` | stays open |
| `elastic`, `drawstring` | draws the fabric in; `width` in cm, `draw`: by how many percent |
| `belt` | the same, stiffer, with a buckle in front; also `metal` for its colour |
| `strap` | a leather strap |
| `seam`, `stitch` | makes the fabric stiffer along the line; with a `colour` one sees its thread |
| `seam`, `stitch`: `"hidden": true` | only stiffer, nothing to see |
| `ribbon` | a flat band of `width` cm |
| `crystals` | small shining stones, one every `every` cm |

`at` is one of `front`, `back`, `front + 6 cm` (to the character's left), `sides`, `over the shoulders` (from the back over both shoulders to the front), `top`, `hem`, `cuffs`, or any place from the table above, for a line around the body or both limbs. Lines that run up and down may have `from` and `to`. `"on": "front"` or `"back"` keeps only that half of a line. Instead of `at`, `"along": [[10, "chest"], [7, "waist"], [12, "hem"]]` goes from place to place, from the top down: cm to the character's left and a height; it runs in front or, with `"on": "back"`, behind, and with `"both": true` on both sides of the middle. `colour` and, for things that open, `open` (0 to 1) can be added.

Every outer edge is hemmed without being told.

`elastic` may have `"loops": [6, 3.4]`: so many belt loops of the garment's own fabric, so many cm high.

## Only drawn

Sides, shoulders, armholes, sleeves, collar, inseam and crotch have seams without being told. More of them go into `"drawn"`, a list like `sewn` of `seam` and `stitch` only. They change nothing in how the fabric moves, so they cost nothing there and may lie as they like. With `"along"` they may go back up and round a corner, which those of `sewn` cannot: a back pocket of jeans is

```json
{"kind": "stitch", "along": [[3.6, "hip + 3 cm"], [11.6, "hip + 3.6 cm"], [11.2, "hip - 6.4 cm"], [7.6, "hip - 9 cm"], [4, "hip - 7 cm"], [3.6, "hip + 3 cm"]], "on": "back", "both": true}
```

The thread has the first `colour` that a `seam` or `stitch` of `sewn` names, else one close to the fabric. On stretchy and shiny fabrics a seam with a colour is a cord, as before.
