# NeuralCloth

Clothes that are cut, sewn and worn: fabric, zips, buttons, belts, straps and elastic.

**[Open the demo](https://dragonlord1998.github.io/NeuralCloth/)**. The cloth designer: 31 outfits for Alex, four of them Indian, with fabric, colour, pattern and fit of every piece, seven poses, a walk and a twirl, wind and water, zips to drag, buttons to tap, belts to draw in, and hands to lead wherever you like. It runs in the browser and needs WebGPU: a current Chrome, Edge, Safari or Firefox; on an iPad or iPhone, system version 26 or later. Nothing is installed.

[![The cloth designer: Alex twirls in a sundress, the fabric turns blue, then an evening gown is chosen and twirls too](docs/demo.gif)](https://dragonlord1998.github.io/NeuralCloth/)

**Status: works.** 47 garments can be cut, sewn, put on and moved on characters of different sizes. In a web page, on the graphics card, calm movements run in real time even on a laptop from 2018; the fastest moments of a jump or a fall take longer there. In Python, on the processor, the same takes 9 to 35 times as long as the movement.

**Where it stands (1 January 2027):** works: a cloth designer in the browser, and 31 outfits for Alex and 28 for Sam, from a sundress to a trench coat over jeans. They find back to their place after falls, jumps and sitting, and can be made tighter or looser while they are worn. New: every outfit of Alex is drawn with [cloth cut from flat pieces](#cut-like-a-tailor-moved-by-the-simulation), and there is an Indian collection: saree, lehenga choli, anarkali and kurta. On fast devices [NeDO with DAT](#nedo-with-dat-on-a-page) moves the clothes, with sleeves too. New in Python: small folds for tight fabric on somebody who stands still. What is done, in progress and next: [Roadmap.md](Roadmap.md).

## Try it

**Cloth designer:** <https://dragonlord1998.github.io/NeuralCloth/designer/>. Dress Alex, choose fabric, colour and pattern of every piece, make it tighter or looser, and see it move, in the wind and wet. It has layouts of its own for iPhone, iPad and a mouse: [how it works](designer/README.md).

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

For Alex and Sam outfits lie here ready-sewn: six dresses and a jumpsuit, fourteen outfits of two pieces, such as shirt and jeans, tank top and mini skirt or jumper and chinos, six with a jacket, coat or waistcoat over them, and for Sam also hoodie and shorts. A page loads them while it runs:

```js
import { openWardrobe } from 'https://dragonlord1998.github.io/NeuralCloth/js/wardrobe.js';

const wardrobe = await openWardrobe(device, { character: 'alex' });
await wardrobe.wear('tshirt_trousers', { bones, offset }, draw); // in the background; what was worn before stays on until this is on
wardrobe.step(encoder, { bones, offset }, dt); // once for every picture
```

The same cut out of another fabric, which then also falls and stretches like it: `wardrobe.wear('shirt_skirt', now, draw, { fabrics: { Skirt: 'silk' } })`, with the names of `await wardrobe.fabrics()`. `bones` are counted as NeuralCharacterEngine does. A page that counts them in another order, such as that of the file, passes `places`, where each of them begins, to `openWardrobe`.

The first outfit is about 0.7 MB to load, every other one 0.2 to 0.3 MB. All of it is described in [docs/browser.md](docs/browser.md).

For other characters and combinations, cut and sew once, then let the graphics card of the visitor do the rest with WebGPU:

```
python -m neuralcloth prepare garments/trousers.json garments/tshirt.json --character alex.glb --motion examples/sway.motion.json --out dressed.cloth
python -m http.server
```

and open `http://localhost:8000/examples/browser.html`. How to use it in a page of your own, also with cutting in the page: [docs/browser.md](docs/browser.md).

### The dresses

![Six dresses on Alex and Sam, from the front and from behind](docs/dresses.webp)

All six lie in `outfits/` ready-sewn and are in the list that a page reads. The slit of the gown begins 12 cm below the crotch, so that nothing of what stays covered shows in it.

| Dress | Fabric | Cut and what is sewn on |
| --- | --- | --- |
| Sundress | printed cotton | narrow straps, elastic waist, wide skirt to below the knee, ruffles at neck and hem |
| Bodycon dress | neoprene | wide round neckline, to the middle of the thigh, seams that follow the body, hidden zip behind |
| Evening gown | velvet | narrow straps, crystals along the neckline, ribbon at the waist, slit at one leg, almost to the floor |
| Shirt dress | striped cotton | buttons all the way down, sleeves to the elbow, leather belt, to above the knee |
| Wrap dress | printed silk | deep V, short sleeves, tied at the waist, slanted seam in front, to the knee |
| Jumpsuit | linen | zip in front, short sleeves, leather belt with a golden buckle, long legs |

**Do they stay on?** The three in the list were put through a jump, sitting down on a sofa, a push that throws the character down with getting up again, and the same push beside a low table, on Alex and on Sam, with the `light` setting, and pass these tests, on a page with 30 pictures a second and on one with only 8. One other test, `arm_in_the_chest`, is red. It walks Alex four times: with the dress, the shirt dress and the wrap dress, on some machines with the jumpsuit or the T-shirt too, the page says for some pictures that an arm sticks through the fabric where the test finds one that is only pushed into the chest, or none.

In the middle of the fall skin lies in front of the fabric for a moment: a third of the way through at up to 159 points of Alex in a loose dress and up to 55 in a tight one, on Sam at up to 27. Two thirds through it is no more than 14, and standing again no more than 1. In a deep squat it is up to 31. How that looks, and whether the older dress does the same, is still to be compared.

### Cut like a tailor, moved by the simulation

The fabric that is simulated has a point every 3 cm: enough to fall, far too few for a pocket. So each outfit of Alex has a second, fine version in [`tailored/`](tailored/README.md): panels cut flat, sewn and draped, with darts, yokes, pockets, lapels, topstitching, buttons, and swatches with colour, normal, roughness and metal. On a page every fine point holds on to the simulated fabric beside it, on the graphics card, and [NeuralShaders](https://github.com/DragonLord1998/NeuralShaders) draws it. The simulation stays what it was: nothing gets slower there, and zips, buttons, tugging, wind and water work on the coarse fabric that carries the fine one.

- **Only Alex**, in exactly the shape they were cut for. Sam, and Alex in another shape, wear the simulated fabric itself, as before.
- **Change a fabric** in the designer, and the same cut is drawn in the swatch nearest to it. A colour dyes the swatch.
- **The Indian collection** is laid, not only cut: pallu and dupattas are lengths of cloth, pinned at the shoulder (`laid` in [docs/recipes.md](docs/recipes.md#lengths-of-cloth)). The saree is a pleated skirt and a pallu, not one length of six metres.
- **Small folds do not form anew.** Those of the fine version were made standing still; the simulated fabric adds its own, larger ones.

### Zips, buttons and belts

In the cloth designer they answer to a finger, whether Alex stands or walks:

- **Zip:** drag its slider. The fabric opens down to where the slider is and falls apart above it. Every zip has one, also a hidden one behind.
- **Button or hook:** tap it. Each one holds a stretch of the front of its own, so one in the middle can be undone while its neighbours hold.
- **Belt:** drag the buckle, to the right tighter, to the left looser, by 20 percent at most. Only the fabric under the belt changes.

The suit always stays on underneath. What lies under another garment cannot be reached. Buttons that are only sewn on for looks open nothing. While something is open, NeDO rests and the solver of this repo moves the clothes. For a page of your own: `open`, `undo`, `buckle` and `handles` in [docs/browser.md](docs/browser.md).

### Tighter and looser

`wardrobe.tighten(percent)` makes what is worn tighter or looser while it is worn, for a slider on a page. Not everything takes part:

- **Necklines, armholes and shoulders stay as they were cut.** The effect begins 1 cm from such an edge and is complete 23 cm away from it; below a shoulder it grows over 6 cm. Under a closed collar the bust therefore gets nearly all of it, under a deep V about half. When everything got tighter, the straps of the dress slid towards the neck, by 1.5 cm on Sam, and the neckline opened.
- **Belts, elastic and drawstrings stay as they were sewn** unless somebody drags the buckle. They already draw in by 4 to 20 percent, and that is what keeps a garment where it sits. Tighter they would climb to the narrowest place of the waist, looser they would let go of it.
- Everything else, that is waist, hips, skirt, legs and sleeves, gets the full number. A tight skirt also sits higher: at its tightest, the hem of the dress rises by 3 cm on Alex and by 5 cm on Sam, that of the shirt dress by 3 cm.

It glides there. Tighter takes a third of a second. Looser goes by 30 percent a second at most: when a skirt suddenly gets wider than it can spread, it crumples, and its hem turns in until it has fallen out again.

Tight fabric also pulls at zips and button fronts, by up to 5 mm. They are drawn closed all the same, since in a real garment a strip of fabric lies under them.

Tight fabric lies on the skin and presses it in as belts do, but it does not press deeper the tighter it is. That is for a small trained network, later.

How far the slider goes was measured for each outfit on Alex and Sam: standing, walking and after a fall. It ends where more of what has to stay covered would be seen than at 0, also in the neckline and in the armholes.

| Outfit | Looser, percent | Tighter, percent |
| --- | --- | --- |
| Dress | 2 | 20 on Alex, 30 on Sam |
| Shirt dress | 9 | 30 |
| Wrap dress | 10 | 30 |
| Jumpsuit | 6 | 30 |
| Sundress, bodycon dress, evening gown | 0 | 10, not measured yet |
| T-shirt and trousers | 4 | 30 |
| Shirt and skirt, hoodie and shorts | 15 | 30 |

The tank top is cut with wide armholes and stays as it was cut: the plain suit shows in them at the side of the chest, on Sam more than on Alex. The dress has the narrowest limits because it has a deep V and no sleeves: looser, its armholes gape, and tighter, the V opens on Alex. The short, wide sleeves of the T-shirt also let one look in soon when it gets looser. Shirt dress, wrap dress and jumpsuit are cut loose already, by 6, 5 and 9 percent, and together with that the end is at 15.

**Sitting is not part of that rule.** Skirts and knee-length dresses slide up while somebody sits, more so when they are tight, and then the plain suit shows between the thighs from the front. In the dress on Alex that is on average 290 of the 1287 points at hips and seat at 0, and 395 at 20 percent; on Sam 20 of 477 at 0, and 40 at 30 percent. Keeping them down is a task of its own, see [Roadmap.md](Roadmap.md).

### How close clothes sit

The clothes are cut after pictures of four outfits on Alex's own figure, which an image generator made from renders of this page: tailored at the waist, tops tucked into high trousers, straight across the chest. What that took:

- **Fabric spans hollows.** A tailored front does not go into the hollow in the middle of a chest, nor under it at once; `spans` in a recipe says how steeply it may turn back in. Jackets turn in less than shirts.
- **Less room.** Most pieces lie 1 to 2 cm from the skin where it was 2 to 3, jeans 7 mm all the way down the leg, which is as near as the cutter goes.
- **Alex's legs were too thin for the pictures.** No cut can make up for that, so the legs themselves became fuller, see [NeuralCharacterEngine](https://github.com/DragonLord1998/NeuralCharacterEngine#characters).
- **No folds where there is no room.** Small folds only come where the fabric is 2 to 5 cm away from the body. Close to the skin it is lifted softly and bends as a whole, or every point of the coarse net shows as a bump. The exception are creases, as in the hollow of a bent knee, see [folds in the web page](#in-python).

Blouse and jeans from the front, widths in cm, a leg alone below the hips:

| | picture | ours |
|---|---|---|
| Hips | 36.9 | 35.0 |
| Thigh | 18.2 | 16.4 |
| Above the knee | 13.1 | 12.4 |
| Knee | 11.5 | 11.1 |
| Calf | 11.5 | 11.1 |
| Ankle | 7.6 | 6.5 |

Both were counted in the pixels of pictures with the same camera, so they are right to about 0.3 cm. The generator drew the chest and waist of some pictures narrower than Alex is; of those only the style was taken. Still different: the cuffs of the picture are gathered more, and its jeans have belt loops and pockets where ours have seams.

Fabric that hangs freely keeps some length to spare for its folds. It has that only across the way it is pulled, and where nothing pulls the folds hang down: with length to spare in all directions the fabric was covered in dents. The folds of the pictures are still sharper, above all at the buttons of the shirt and at the waist of the jumper.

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

**Small folds.** Tight fabric slides up a little and gathers at the waist in folds a finger wide. The points that are simulated lie too far apart for that. For a picture of somebody who stands upright, `folded` lays a much finer fabric over them that forms only these folds:

```python
points, faces, garment = clothes.folded(spare=10, size=0.015)  # 10 percent of fabric too much, a fold every 15 mm
```

For the bodycon dress on Alex and Sam that is about 50,000 points and takes some seconds on a processor. The idea is from "Wrinkle Meshes" by Müller and Chentanez (2010). How much fabric is too much, and where, is said by hand (`bottom`, `top`): it does not follow from the simulation yet, and it is not made for pictures of a movement or for the web page.

**Folds in the web page.** What is simulated there has a point about every 3 cm, 1,000 to 3,000 in an outfit, so it can only be squeezed where real fabric would fold: around the hips of loose trousers by up to 10 percent. [`js/folds.js`](js/folds.js) turns what is squeezed into folds. It lays a finer fabric over the simulated one, with a point about every 4 mm: 65,000 in the dress, 123,000 in shirt and jeans. It does so in two layers, first wide folds, then small ones on top. Every fine point has one number, how high it stands above the smooth fabric, so nothing can get tangled, and folds stay where they are from picture to picture. Folds run the way the fabric is pulled. How wide and deep they get, and how much squeezing a fabric takes before it folds, is set for each of the 17 fabrics by eye, against pictures; it is not measured. The idea is again from "Wrinkle Meshes", the round surface from "Curved PN Triangles" by Vlachos and others (2001).

**Creases in tight clothes** were checked against a much slower simulation with a point every 16 mm: [symplect3d](https://github.com/tuzuminami/symplect3d), by itself, with Alex's shirt and jeans in four poses. Tight fabric is almost smooth there too, except where a joint bends it. What tells best where its folds lie is how far the coarse fabric is bent other than it was cut. So fabric that lies close now folds there, and only there. In a squat, how high folds of 1 to 3 cm stand, in mm as a root mean square, where the slow simulation has most of them and where it has least:

| | slow simulation | before | now |
|---|---|---|---|
| Jeans, creases | 1.44 | 0.62 | 0.71 |
| Jeans, smooth parts | 0.17 | 0.07 | 0.08 |
| Shirt, creases | 1.57 | 0.30 | 0.34 |
| Shirt, smooth parts | 0.16 | 0.11 | 0.10 |

With a knee raised the creases gain 10 % in the jeans and 18 % in the shirt; with both arms up nothing gets higher, but the folds on the back run cleaner. So they are still much flatter than in the slow simulation. Versions that came closer in height looked like crumpled paper. Loose clothes fold as before.

What it does not do: the folds do not touch each other or push the body, a fold stands up at most 3 cm, and where one garment lies over another, the lower one gets no folds that stand up and the upper one none that go down, so that nothing comes through. How long it takes on a phone has not been measured yet.

**A pull goes on through the fabric.** Real threads hardly give way: whoever pulls a shirt at one place pulls the rest of it along, and its sides draw in. The numbers for stretch are soft here, so with them alone a finger drew out one place like rubber. Now every fabric gives by its share and is taut after that: 2 % for denim and satin, 2.5 % for other woven ones, 12 % for jersey, 22 % for rib. It gets longer beyond that only as far as it gets narrower. These shares are set by judgement, not measured. Only the solver of this page does it: the one in Python and NeDO still have the soft numbers alone.

**In a fast turn** what lies close to the body goes round with it, and a skirt flies out. Before, leggings wound themselves round the legs, and a dress jumped back to its place in the middle of the turn. At the end of two fast rounds up to 6 % of the triangles of a skirt are drawn out to twice their size for a moment. What is tight is held harder only once somebody has turned on by 34° in one direction: a page that stalls lets the pose leap, which looks like a turn for one picture. In the clean first dressings of `blouse_jeans` counted before and after that rule, 1 of 3 became 5 of 5.

**Two faults that only hard use shows**, both fixed on 2027-01-01. Fabric that jams in a jump presses so hard that the shader's `tanh` gave no number on some graphics drivers; up to 5,600 points of the skin under it then had no dent and no place. In a jump with arms up `blouse_jeans` had a limb in its fabric in 79 pictures, and in none in the same jump after the fix. And the two sides of a button front folded in slightly different directions, so that it gaped by up to 6 mm; now they share one direction, and the gap is 0.0 mm on `fitted_trousers` and `shirt_jeans` at their tightest.

## Completed

- [x] Recipes that name places on the body instead of centimetres, so that one file fits everybody: T-shirt, tank top, shirt, trousers, shorts, skirt, dress, hoodie, dungarees, and the six of the picture below. How to write one: [docs/recipes.md](docs/recipes.md)
- [x] Cutting and sewing on the body: necklines, sleeves, legs, hoods, straps, hems, seams
- [x] Seams where real clothes have them, pockets, yokes, flies and darts, belt loops: every garment hands over where it was sewn, and [NeuralShaders](https://github.com/DragonLord1998/NeuralShaders) draws crease, stitches, thick hems and the grain of denim from it. That changes nothing in how the fabric moves. Corners of pockets are a little uneven, because the points of the fabric are 3 cm apart
- [x] 17 fabrics, from silk to leather, that weigh, stretch, fold and rub differently
- [x] Zips, buttons and hooks that open and close; belts, leather straps, elastic and drawstrings that press into the skin
- [x] Several garments on top of each other, loose ones also tucked into close ones
- [x] Every outfit of Alex cut from flat pieces, with real pockets, seams and buttons and its own swatches, carried by the simulated fabric
- [x] An Indian collection: saree, lehenga choli, anarkali and kurta, with lengths of cloth that are laid on and pinned
- [x] Fast movements: a turn, a kick, a jump and a fall on the back
- [x] Fabric that takes up water, gets heavier, passes it on and dries
- [x] The same in a web page with WebGPU, in real time ([docs/browser.md](docs/browser.md))
- [x] Outfits that lie here ready-sewn for the characters of the series, and a wardrobe that changes them while the page goes on drawing
- [x] On a page, clothes that stay on in a jump, in a fall and when getting up again. After a jump or a fall they go back to where they sat well, in a third of a second, as soon as somebody stands
- [x] 19 more garments: jeans, chinos, joggers, leggings, denim shorts, suit trousers, four skirts, a sports top, a corset top, a jumper, a waistcoat, four jackets and a trench coat; 15 new outfits of them
- [x] On a page, several layers, up to a jacket over a shirt and trousers, stay apart when the pose changes: what is caught is put on anew in that pose, out of sight, instead of going back through the others
- [x] On a page, clothes that lie on chairs, sofas and beds: the boxes of a home, as NeuralHome gives them
- [x] Cutting and sewing with nothing but NumPy and SciPy, so that they can run in a page as well
- [x] [NeDO](https://github.com/zhojyu/nedo) with DAT on a page, for fast graphics cards, by way of [NeDO-Web-Sim](https://github.com/scottstts/NeDO-Web-Sim): [below](#nedo-with-dat-on-a-page)

## Planned

In progress:

- [ ] NeDO on a page: measured on fast cards, on a seat, and with hands that touch the fabric
- [ ] Waistbands that hold where they sit
- [ ] Tight clothes and soft tissue worked out together

Next:

- [ ] Draw and sew garments of your own in the browser
- [ ] Skirts and dresses that stay down while somebody sits
- [x] Small folds in the web page
- [x] Threads that go taut: a pull at one place draws in the rest
- [x] In the cloth designer: fabric to grab and pull, and a body whose flesh moves under the clothes
- [x] In the cloth designer: Alex's hands to take and lead, and the arm and its sleeve follow
- [x] In the cloth designer: zips, buttons and belts that open and tighten under a finger, while Alex moves
- [ ] The cloth designer tried on a real iPhone and iPad, and in Firefox

The full list, brought up to date with every change: [Roadmap.md](Roadmap.md).

## From a web page, while it runs

Everything here is also at `https://dragonlord1998.github.io/NeuralCloth/`, as it lies in this folder, a minute after every change. A page can load it from there without a copy or a build: `import { createClothes } from 'https://dragonlord1998.github.io/NeuralCloth/js/clothes.js'`. `browser.json` says what there is to load. [NeuralStudio](https://github.com/DragonLord1998/NeuralStudio) takes its parts that way.

## NeDO with DAT on a page

A page can have its clothes moved by [NeDO](https://github.com/zhojyu/nedo), a small neural network that says how all points of the fabric go best, with DAT, which lets nothing run through anything. The part that runs in WebGPU is [NeDO-Web-Sim](https://github.com/scottstts/NeDO-Web-Sim) 0.7.0 by scottstts, unchanged in [`vendor/nedo-web-sim`](vendor/nedo-web-sim). [`js/nedo.js`](js/nedo.js) gives it our garments point by point: cut, weight, stretch, folds, friction, water and wind. In the [cloth designer](https://dragonlord1998.github.io/NeuralCloth/designer/) it is under the three dots, "How cloth moves"; in a page of your own it is `wardrobe.use('best')` or `use('nedo')`.

- **Automatic** (`best`) tries it out once pictures have been quick for three seconds, and keeps it if it needs less than 9 ms for one. Otherwise the solver of this repo goes on. On our laptop the trial is one hitch of 0.3 s.
- **Who does what:** NeDO moves what somebody wears who stands, walks, dances or twirls, with sleeves and without. Putting on, straightening, leaps, furniture, hands and open zips stay with the solver of this repo; the two hand over to each other within half a second, and nobody sees it. How deep clothes press the skin is worked out as before.
- **Skin that lies deeper:** where fabric is put on, its points lie on the skin, but its flat triangles cut through whatever bulges between them. DAT only holds what is clear of each other at the start. So the skin that NeDO feels lies 5 mm further in, and keeps the fabric away by as much more.
- **Limbs that swing:** DAT lets nothing go further in one step than to about half of the gap in front of it, and a leg goes 17 mm in a step. So skin and fabric first go along with the body, every piece of fabric with the limb it was put on over, and NeDO works out the rest.
- **How well it sits**, on Alex in two seconds of walking, with the solver of this repo in brackets: in the sundress, the bodycon dress and the dress no thread runs through fabric (none), and at most 0.05 % of the triangles are drawn out (0.3 %). The evening gown gets caught once and is put right (the same).
- **Sleeves** need arms that stay out of the body: DAT lets nothing through, so a sleeve is caught where an upper arm sinks into the chest. In the cloth designer no arm goes deeper than 13 mm, in no pose and on no way from one to another. There all five outfits with sleeves came through walking, all seven poses and a twirl; no limb went through the fabric, up to 20 threads of the jumpsuit ran through other fabric for a moment, and only the jumpsuit had to be straightened once. In a movement whose arms go 5 cm into the chest they are lost after 0.3 to 1.9 seconds. Clothes that NeDO loses twice within 20 seconds stay with the solver of this repo until something else is worn (`left`).
- **What it costs:** 300 to 370 ms for a picture on an Intel UHD 620 from 2018, where the solver of this repo needs 12 to 21 ms. That is too slow there. It has not been measured on fast cards or on an iPad yet.

**Terms:** the code of both is under the Apache License 2.0. The authors of NeDO ask that their trained weights be treated [as non-commercial, for research only](https://github.com/zhojyu/nedo/issues/3). Whoever sells something with this should leave the setting at `auto`, `full` or `light`; then neither the port nor the weights are loaded.

## What is open

- The way over an NVIDIA card in Python (`--device cuda`) has never been run. Expect mistakes there.
- In Python with only 60 steps a second (`--steps 60`), the hoodie on Alex comes apart when they fall on their back. With the usual 120 it stays whole, and in the page as well.
- In fast movements single threads are drawn out to two or three times their length for a moment.
- When both arms are thrown up, a spot of the skin comes through a sleeve on Alex for up to a tenth of a second, and the edge of a short sleeve looks torn for a moment. On Sam none was found.
- A hood is worn up, and it does not know about hair: long hair comes through it. So the hoodie is not among the outfits of Alex. On Sam the hood slides back until the top of the head is bare.
- While somebody lies on the floor on a page, fabric that is jammed under them or in an armpit is drawn out: up to 300 of 4982 threads by more than 3 cm, single ones by up to 47 cm, folds run through each other in up to 1500 places, and arms come out through the fabric. In a jump with both arms up single threads are drawn out by up to 28 cm. As soon as they stand everything goes back to where it sat well. This was measured with `light`, 30 and 10 pictures a second and every outfit: 6 falls in 40 runs, 2 jumps in 28, all of it twice. In 38 and 37 of the falls and in all jumps no thread was more than 3 cm too long later than 0.2 s after they stood; one fall of Sam in T-shirt and trousers took 1.0 s each time. The tests allow 1.5 s. On this way of 0.35 s fabric runs through fabric. If some of it is crossed afterwards, the wardrobe puts the clothes on once more out of sight and lets them go there. Of falls with furniture one is tried: between a sofa and a low table, with a leg on the table and the table in the skirt. On a page that draws only 6 pictures a second the dress of Sam used to hang 11 cm too high two seconds after that, now it is 2 cm. Two seconds after somebody has got up, a skirt that is put right once more may swing up by 4 to 6 cm for less than half a second. After one fall at 8 pictures a second a corner of Alex' dress did so for 0.75 s; the test knows this one case and allows 5 cm for half a second everywhere else.
- When somebody sits down, clothes can stay out of shape in the lap, and on Alex an upper arm often comes through the side of the T-shirt or the dress. In a walk as well, because the movement pushes the arm into the chest itself, with or without clothes, and it takes fabric along on its way out: in the first 33 pictures of a walk an arm was outside of the T-shirt in 10 and of the shirt in 25, of the dress in none. After sitting they go back when that somebody stands still again, up to 1.6 s after they have got up. The tests allow 2 s.
- While Alex sits, a few triangles of a skirt beside a hand or under the thighs can be drawn as a long strip that stands off the leg. As cut it is worst: in the skirt up to 14 cm for about four seconds, in the dress 6 cm for one second while they sit down. At the tight end it came in some runs only, up to 9 cm for a third of a second at most. To make it happen again: Alex, `light`, 30 pictures a second, slider at 0. Let them stand for 45 pictures in the first pose of `sofa_sit.motion.json` from NeuralMotion, then play it, with a box for the seat as `seat_under` in `tests/test_browser.py` makes it. The dress shows it in about pictures 100 to 136 while they sit down, up to 17 cm long. The shirt and skirt show it from picture 100 on, and in some runs again between 241 and 354, up to 36 cm long. Counted were edges of drawn triangles above the seat that are longer than 10 cm and more than 5 cm off the skin. Shirt dress and wrap dress did not show it.
- After a movement up to 8 points of the shirt on Alex can lie on the wrong side of the waist of a skirt, plain or pleated, and up to 10 points of their arms show in front of the dress. That was so in the plain skirt and the dress before clothes went back by themselves as well. In the sports top, the corset top and the tank top up to 9 points of Alex's arms lie over the edge of the armholes, under a jacket up to 46 of 1900 points of the shirt or top come out on the wrong side, the closed front of the trench coat opens by up to 3 mm at one spot while Alex walks, and up to 5 points of the jumper's hem lie under the pencil skirt. The tests allow 3 points for every other outfit, and these numbers for these alone.
- When the hoodie of Sam is pushed aside so far that an arm sticks in it, it comes back to within 19 mm on the laptop. On a fast card, an RTX 3090, 37 to 39 mm were left, and the test, which allows 30, fails there.
- On the first step of a walk Alex' knee comes into the hem of the dress for a tenth of a second; points of the hem lie up to 4 cm under the skin then.
- Friction only holds what moves, so what hangs on a waistband slides down until it rests on the hips. In a minute of standing the trousers of Sam settle by 5 cm and their shorts by 3.4 cm, most of it in the first ten seconds, trousers and skirt of Alex and the skirt of Sam by 1.5 to 2.4 cm. After a fall the pleated skirt of Sam hangs 6 cm lower than before. Dresses and shirts stay where they are.
- When the T-shirt has just been put on Alex, a thread or two in the armpit stay caught for up to 0.6 s, at up to 2.5 times their length. The test allows that for this T-shirt alone; for all others the limit is 2 times, and a fifth of a second.
- A garment that is torn while somebody stays in a low pose, sitting or leaning over, is put right after 1.3 s only. It waits on purpose: much of what is drawn out in a lap comes right by itself, and a second set put on there does not sit well either. The test allows 1.5 s. Whoever gets up does not wait.
- In fast movements in Python up to 21 points of the fabric at once lay under the skin, the deepest 28 mm. What is drawn is lifted out of it, `clothes.check()` tells it. Under a belt single points dip in by a millimetre or two.
- The page has been tried on one graphics card only, an Intel UHD 620, with Chromium. Cutting inside the page with Pyodide has not been tried.
- On Alex, dungarees over a T-shirt, dungarees between shirt and hoodie, and a T-shirt and shirt together in trousers cross at 3 to 12 places as sewn. The other 15 of 18 combinations tried on Sam and Alex do not.
- On a page clothes also lie on the boxes of a room; in Python they touch the body, other clothes and the floor only. Hair they touch nowhere.
- Where a character sits on its own dress or skirt, threads are held from both sides and drawn out: to two or three times their length, with the `light` setting to three to seven times, single ones to nine. With `light`, in 6 s of squats, up to 3.5 of 100 threads were longer than 1.6 times at once; how many depends on the moment in which the clothes were put on. The test allows 3 of 100 in the middle one of five moments. Single points of a dress dip into the seat: with `full` by up to 12 mm, with `light` by 20 to 27 mm in 3 of 14 runs, else less. The character itself sits 2 to 3 cm deep in it.
- On Alex, the hems of the hoodie and of the shorts are drawn out to almost twice their length for about a tenth of a second when a hand turns round right beside them.
- The dents in the skin are in `clothes.skin` and on the page, but not in the exported .glb.
- In a deep squat the suit shows through the seat of the dress and of five of the six new recipes on Alex, all but the sundress, for about a second. The bodycon dress also slides up there and while sitting, as a short close dress does.
- The hem of the evening gown can get caught between the shins while walking, and its corner beside the slit folds over now and then.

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

**Movement costs about a third less since then**, because what is near is searched for less often. `light`, old and new code in turns in one run, all pictures of the movement, the processor at 3.0 to 3.4 GHz:

| Walking | Mean, before | Mean, now | Nine of ten pictures, now | Slowest, now |
| --- | --- | --- | --- | --- |
| Alex, T-shirt and trousers | 37 ms | **24 ms** | 44 ms | 56 ms |
| Alex, Dress | 23 ms | **17 ms** | 27 ms | 42 ms |
| Alex, Shirt and skirt | 19 ms | **14 ms** | 17 ms | 32 ms |
| Sam, T-shirt and trousers | 40 ms | **26 ms** | 47 ms | 61 ms |
| Sam, Dress | 22 ms | **16 ms** | 26 ms | 36 ms |
| Sam, Shirt and skirt | 25 ms | **18 ms** | 32 ms | 40 ms |
| Sam, Hoodie and shorts | 24 ms | **17 ms** | 29 ms | 40 ms |

A squat takes 10 to 16 ms on average instead of 12 to 24, standing 9 to 12 ms as before. The table above is from before that.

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

The cloth designer has a test of its own, with real touches, in the sizes of iPhone, iPad and a computer. The folders NeuralShaders and NeuralCharacterEngine have to lie next to this one:

```
PLAYWRIGHT=<folder of playwright> CHROME=<a Chromium with WebGPU> node tests/designer.mjs
```

`node tests/reach.mjs` leads a hand to eleven places without a browser, in a few seconds: it gets there, moves without a jerk, stays out of the body, and goes back to the pose.

The pictures in the list of outfits and `designer/cover.webp` are saved, so they do not change by themselves when Alex or a garment does. This makes them again, in the same surroundings; names of outfits, or `cover`, make only those:

```
PLAYWRIGHT=<folder of playwright> CHROME=<a Chromium with WebGPU> node tools/pictures.mjs
```

Without a graphics card run it once at a time: three side by side took so long to load that two gave up. The pictures were last made on 2027-01-01, with the clothes cut from flat pieces.

## The Neural series

Seven repos that fit together. Each one is meant to work alone, and all of them will share one character format and one motion format.

| Repo | What it does | Demo |
| --- | --- | --- |
| [NeuralCharacterEngine](https://github.com/DragonLord1998/NeuralCharacterEngine) | Loads a character and moves it: balance, pushes, falls, getting up, blending, gaze, touch | [open](https://dragonlord1998.github.io/NeuralCharacterEngine/) |
| [NeuralBody](https://github.com/DragonLord1998/NeuralBody) | Soft tissue, muscles, tendons, ribs and lungs, and how much blood and sweat reach the skin | [open](https://dragonlord1998.github.io/NeuralBody/) |
| [NeuralShaders](https://github.com/DragonLord1998/NeuralShaders) | How a character looks: skin, eyes, lips, nails, hair, sweat and wetness | [open](https://dragonlord1998.github.io/NeuralShaders/) |
| [NeuralMotion](https://github.com/DragonLord1998/NeuralMotion) | Turns text into animations that are cleaned, looped and ready to blend | [open](https://dragonlord1998.github.io/NeuralMotion/) |
| **NeuralCloth** (you are here) | Cuts, sews and simulates clothes: fabrics, zips, buttons, belts, straps, elastic | [open](https://dragonlord1998.github.io/NeuralCloth/) |
| [NeuralHome](https://github.com/DragonLord1998/NeuralHome) | A furnished flat where a character can use everything | [open](https://dragonlord1998.github.io/NeuralHome/) |
| [NeuralStudio](https://github.com/DragonLord1998/NeuralStudio) | Puts all parts together in one app | [open](https://dragonlord1998.github.io/NeuralStudio/) |

## Characters

No character is kept in this repo, only the shape of their skin in `outfits/`, under the terms of the character. The examples, the tests and the ready outfits use two adults from [NeuralCharacterEngine](https://github.com/DragonLord1998/NeuralCharacterEngine):

- **Alex** is by [DragonLord1998](https://github.com/DragonLord1998), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): use it for anything, but name the author. The head is a changed version of the head of [GNM](https://github.com/google/GNM) by Google (Apache License 2.0). Alex wears a suit that is part of the character; the garments go over it.
- **Sam** is an average adult, free for any use (CC0), made from the body data of [MakeHuman](https://github.com/makehumancommunity/makehuman), which is CC0 too.

A .glb written with `wear` contains the character, so the terms of the character go with it. The recipes in `garments/` were written for this repo.

## Built on

- [NeDO](https://github.com/zhojyu/nedo), the solver that moves the fabric: Apache License 2.0. It is installed from its own repo at one fixed commit and is not changed; what the processor needs differently is in [`neuralcloth/solver.py`](neuralcloth/solver.py). The solver for pages in `js/clothes.js` does not contain it: it minimises the same energies in another way. Its trained network is fetched from the same place. Its authors trained it with garments from HOOD and ContourCraft, movements from VTO-Dataset and the SMPL body model. None of that data is here, but some of it has terms of its own; look at them before you sell something made with it.
- [NeDO-Web-Sim](https://github.com/scottstts/NeDO-Web-Sim) 0.7.0, NeDO with DAT in WebGPU: Apache License 2.0, unchanged in `vendor/nedo-web-sim` with its licence and notice; without its files for rigid bodies. About its weights see [NeDO with DAT on a page](#nedo-with-dat-on-a-page).
- [Warp](https://github.com/NVIDIA/warp) (Apache License 2.0), [PyTorch](https://github.com/pytorch/pytorch), [NumPy](https://github.com/numpy/numpy) and [SciPy](https://github.com/scipy/scipy) (BSD licences).

## Licence

The code is under the [Apache License 2.0](LICENSE). Models, anatomy and movements made by others keep their own licences, which are named next to the files.
