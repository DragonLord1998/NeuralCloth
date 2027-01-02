# Fine clothes that ride on the simulated ones

What the graphics card simulates has a point every 3 cm. That is enough to fall and fold, and far too coarse for a pocket. So every outfit of Alex also has a fine version here: cut from flat pieces, sewn, draped, with seams, stitches, buttons and photographed fabric. It does not fall by itself. Each of its points holds on to the simulated fabric next to it, and [NeuralShaders](https://github.com/DragonLord1998/NeuralShaders) (`createTailored`) moves and draws it. [`js/tailored.js`](../js/tailored.js) reads the files.

| File | What is in it |
| --- | --- |
| `tailored.json` | `shape`: a sum over the body they were cut for; on any other the simulated clothes are drawn as before. `outfits`: for each, the fine garments, the `part` of the simulated outfit each belongs to. `tuck`: how high the waistband is that a top goes into. `fabrics`: size of each swatch in mm. `sums`: one for each file, so that a browser does not keep an old one |
| `g/<garment>.bin` | gzip: points, normals, places on the flat pieces in mm, triangles, and where stitches, buttons and crystals sit |
| `g/<garment>.webp` | the relief of the flat pieces: creases at seams, hems, edges of pockets |
| `g/_<outfit>.mask` | what one garment hides of another, and how far a top goes into the waistband |
| `fabrics/<name>_c, _n, _o.webp` | a swatch that repeats: colour, normal, and shadow, roughness and metal |

`loose` marks a length of cloth that is only laid on, `pleated` one whose folds were pressed in.

**Where the fabrics come from.** The swatches are pictures made by an image model (Google's Nano Banana 3), not photographs of real cloth, and normal, roughness and shadow were worked out from their brightness. They look right; nobody measured them.

**What is not true of real clothes.** The saree is a pleated skirt and a pallu, not one length of six metres. Small folds of the fine version are those of somebody who stands still: they move along, but no new ones of that size appear.
