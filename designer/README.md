# Cloth designer

<https://dragonlord1998.github.io/NeuralCloth/designer/> dresses Alex in the browser. It needs WebGPU: a current Chrome, Edge, Safari or Firefox, and on an iPhone or iPad iOS or iPadOS 26.

- **Clothes:** nine ready-sewn outfits, or the suit alone.
- **Fabric:** for each garment one of 17 materials, a colour and a pattern; buttons, belts and trims have colours of their own. A garment is cut anew from the material: silk is light and flows, leather is heavy and stands.
- **Fit:** tighter or looser while it is worn, as far as the outfit is good for, and dry to soaked.
- **Move:** seven poses, a walk, a twirl, and wind.
- **Top right:** undo and redo; under the three dots a photo, and the design as a file to save and to open again. The last design is still there at the next visit.
- **How cloth moves,** also under the three dots: Automatic takes [NeDO with DAT](../README.md#nedo-with-dat-on-a-page) if the device is fast enough and the quick solver of this repo otherwise; NeDO + DAT and Quick choose one of them. Clothes with sleeves are always moved by the quick solver for now.

Whoever begins on the clothes pulls at the fabric; beside them one finger or the mouse turns the view, two fingers or the wheel come closer, two fingers or the right button move it. On an iPhone and on an upright iPad the panel lies below Alex, otherwise beside. `?wear=bodycon_dress` opens with an outfit, `?ui=touch` and `?ui=desk` change what counts as a touch screen.

Alex wears the suit that belongs to the model. Under clothes it gives way to skin at arms, legs and neck; bust, hips and seat stay covered by it.

## How it is made

There is no server. The page loads its parts from their own repos while it runs: Alex from [NeuralCharacterEngine](https://github.com/DragonLord1998/NeuralCharacterEngine), skin, hair and fabric from [NeuralShaders](https://github.com/DragonLord1998/NeuralShaders), and the clothes from `js/wardrobe.js` of this one. What Alex is made of, 4K skin included, is said in `src/people.js` of NeuralShaders for all pages of the series, so a change there is seen here as well. From copies: put the three folders side by side, start `python -m http.server` in the folder above, and open `/NeuralCloth/designer/`.

| File | What it does |
| --- | --- |
| `main.js` | the design, undo, files, buttons and fingers |
| `panel.js` | the panel with its four pages |
| `wear.js` | puts clothes on and says of what they are |
| `figure.js` | Alex: poses, walk, twirl, and where they look |
| `room.js` | the fitting room, its light, and the view |

## What is not here yet

Garments of your own, and more presets; see the [roadmap](../Roadmap.md). The wide skirt of the evening gown can tangle when Alex moves fast; "Straighten the clothes" puts it right.

The font is Hanken Grotesk, SIL Open Font License, see `fonts/OFL.txt`.
