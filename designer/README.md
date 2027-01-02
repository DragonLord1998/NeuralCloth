# Cloth designer

<https://dragonlord1998.github.io/NeuralCloth/designer/> dresses Alex in the browser. It needs WebGPU: a current Chrome, Edge, Safari or Firefox, and on an iPhone or iPad iOS or iPadOS 26.

- **Clothes:** 31 ready-sewn outfits, four of them Indian, or the suit alone. What is seen is cut from flat pieces and sewn, with pockets, stitches and buttons; it rides on the coarser fabric that is simulated ([how](../README.md#cut-like-a-tailor-moved-by-the-simulation)).
- **Fabric:** for each garment one of 17 materials, a colour and a pattern; buttons, belts and trims have colours of their own. A garment is cut anew from the material: silk is light and flows, leather is heavy and stands.
- **Fit:** tighter or looser while it is worn, as far as the outfit is good for, and dry to soaked.
- **Move:** seven poses, a walk, a twirl, and wind.
- **Hands:** take one of Alex's hands and lead it. The arm follows, the back leans along if the hand goes too far, and they look at it. It stays where you leave it, also in a walk or a twirl. A tap on the hand lets it sink, and so does choosing a pose. On a touch screen two fingers can lead both hands.
- **Top right:** undo and redo; under the three dots a photo, and the design as a file to save and to open again. The last design is still there at the next visit.
- **How cloth moves,** also under the three dots: Automatic takes [NeDO with DAT](../README.md#nedo-with-dat-on-a-page) if the device is fast enough and the quick solver of this repo otherwise; NeDO + DAT and Quick choose one of them. Clothes with sleeves are always moved by the quick solver for now.

Whoever begins on a hand leads it, and whoever begins on the clothes pulls at the fabric; beside them one finger or the mouse turns the view, two fingers or the wheel come closer, two fingers or the right button move it. On an iPhone and on an upright iPad the panel lies below Alex, otherwise beside. `?wear=bodycon_dress` opens with an outfit, `?ui=touch` and `?ui=desk` change what counts as a touch screen.

Alex wears the suit that belongs to the model. Under clothes it gives way to skin at arms, legs and neck; bust, hips and seat stay covered by it.

## How it is made

There is no server. The page loads its parts from their own repos while it runs: Alex from [NeuralCharacterEngine](https://github.com/DragonLord1998/NeuralCharacterEngine), skin, hair and fabric from [NeuralShaders](https://github.com/DragonLord1998/NeuralShaders), and the clothes from `js/wardrobe.js` of this one. What Alex is made of, 4K skin included, is said in `src/people.js` of NeuralShaders for all pages of the series, so a change there is seen here as well. From copies: put the three folders side by side, start `python -m http.server` in the folder above, and open `/NeuralCloth/designer/`.

| File | What it does |
| --- | --- |
| `main.js` | the design, undo, files, buttons and fingers |
| `panel.js` | the panel with its four pages |
| `wear.js` | puts clothes on and says of what they are |
| `figure.js` | Alex: poses, walk, twirl, and where they look |
| `reach.js` | the arm that follows a hand somebody leads |
| `room.js` | the fitting room, its light, and the view |

### An arm that follows

`reach.js` works out the arm anew for every picture, about half a millisecond for each on a computer. From shoulder to hand there is one circle on which the elbow can lie. Of its places the arm takes the one where it keeps clear of the body, turns the shoulder no further than a shoulder goes, and hangs most comfortably. The elbow bends 146° at most, the collarbone goes up with a raised arm, and the hand moves at 3 m/s at most so that sleeves keep up. The limits come from common figures for joints, and what is comfortable is set by judgement. The body is taken as slices two centimetres apart, cut from Alex's own shape. A hand led into the body comes out in front of it, towards whoever looks on.

Not looked at yet: one hand or arm can go through the other, and the chosen place is not saved with the design.

## What is not here yet

Garments of your own, and more presets; see the [roadmap](../Roadmap.md). The wide skirt of the evening gown can tangle when Alex moves fast; "Straighten the clothes" puts it right.

The font is Hanken Grotesk, SIL Open Font License, see `fonts/OFL.txt`.
