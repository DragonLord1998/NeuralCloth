# Roadmap of NeuralCloth

**Status on 28 December 2026:** works, online: three outfits for Alex and four for Sam, which find back to their place after falls, jumps and sitting. More dresses are being sewn.

This list is brought up to date whenever something of it goes online. "Done" means: tested and online.

## Done

- [x] Garments from small recipes that fit any character, with zips, buttons, belts, straps and elastic
- [x] Clothes in a web page with WebGPU, in real time even on a laptop from 2018 while movements are calm
- [x] A wardrobe for pages, with a light setting for small graphics cards that it chooses by itself
- [x] Clothes stay on in jumps, falls and getting up, and get wet
- [x] Outfits for several shapes of a character: a page takes the ones that were sewn for the body it draws
- [x] After a fall, a jump or sitting, clothes go back in a third of a second to where they sat well, and an arm that sticks through a garment is noticed
- [x] T-shirt with trousers, shirt with skirt, and for Sam hoodie with shorts are in the list again, for all shapes

## In progress

- [ ] A tightness slider that glides, from 15 percent looser to 30 percent tighter, with its own limits for each outfit
- [ ] Hems that do not swing up once more, by up to 6 cm, two seconds after a fall
- [ ] Waistbands that hold where they sit: trousers slide down by up to 5 cm now until they rest on the hips
- [ ] Six new dresses: sundress, bodycon dress, evening gown, shirt dress, wrap dress and jumpsuit (first versions sewn)
- [ ] [NeDO](https://github.com/zhojyu/nedo) with DAT, rebuilt for WebGPU: single steps match the original, and the dresses run in a page. A limit at the skin and more speed are still missing
- [ ] Fabric says how hard it presses, so that soft tissue can answer

## Next

- [ ] NeDO on fast graphics cards, today's solver on slower devices, chosen by a short measurement at the start
- [ ] Arms that no longer catch in the fabric while sitting
- [ ] Fewer drawn-out threads on the seat in a squat with the light setting: up to 3.5 of 100 at once now

What is known not to work well yet stands in the [README](README.md).
