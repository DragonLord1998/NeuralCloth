# Roadmap of NeuralCloth

**Status on 29 December 2026:** works, online: a cloth designer in the browser, and 24 outfits for Alex and 25 for Sam, from a sundress to a trench coat over jeans. They find back to their place after falls, jumps and sitting, and can be made tighter or looser while they are worn. New in Python: small folds for tight fabric on somebody who stands still.

This list is brought up to date whenever something of it goes online. "Done" means: tested and online.

## Done

- [x] Garments from small recipes that fit any character, with zips, buttons, belts, straps and elastic
- [x] Clothes in a web page with WebGPU, in real time even on a laptop from 2018 while movements are calm
- [x] A wardrobe for pages, with a light setting for small graphics cards that it chooses by itself
- [x] In the designer Alex looks as in NeuralShaders, 4K skin included, and every change to Alex there comes here by itself
- [x] Clothes stay on in jumps, falls and getting up, and get wet
- [x] Outfits for several shapes of a character: a page takes the ones that were sewn for the body it draws
- [x] After a fall, a jump or sitting, clothes go back in a third of a second to where they sat well, and an arm that sticks through a garment is noticed
- [x] 19 more garments and nine new outfits of two pieces, for Alex and Sam: shirt and jeans, tank top with mini skirt or joggers, sports top and leggings, corset top and leather skirt, jumper with pencil skirt or chinos, T-shirt and denim shorts, shirt and pleated skirt
- [x] Six outfits with a jacket, coat or waistcoat over other clothes: suit and shirt, waistcoat, trench coat, biker jacket, denim jacket, blazer. Arms hang ten degrees further out in them, and in the cloth designer whoever wears one turns round once, calmly
- [x] What is caught in a pose is put on anew in that pose, out of sight, instead of going back through other layers: outfits of two pieces come through all poses of the cloth designer without a crossing, those with a jacket with 4 at most
- [x] T-shirt with trousers, shirt with skirt, and for Sam hoodie with shorts are in the list again, for all shapes
- [x] Shirt dress, wrap dress and jumpsuit for Alex and Sam, with prints, belts, buttons, a zip and seams that go from place to place; recipes also know ruffles, crystals, ribbon, a hidden zip and more necklines
- [x] A tightness slider that glides, up to 30 percent tighter and 15 looser, with limits of its own for each outfit. Necklines, armholes, belts and elastic stay as they were cut, so that straps stay in place and nothing opens
- [x] Hems that hang still after the clothes have gone back: they no longer swing up once more, by up to 9 cm, two seconds after a fall or after getting out of bed
- [x] Sundress, bodycon dress and evening gown are in the list as well
- [x] Small folds at the waist of tight clothes, for a picture of somebody who stands still (`folded`, in Python)
- [x] A [cloth designer](https://dragonlord1998.github.io/NeuralCloth/designer/) in the browser: clothes, fabric, colour, pattern, fit, poses, wind and water, with layouts of its own for iPhone and iPad
- [x] Ready-sewn outfits out of any of the 17 fabrics: weight, stretch, folds and friction change with it
- [x] The address of this repo opens the cloth designer
- [x] [NeDO](https://github.com/zhojyu/nedo) with DAT moves the clothes in the cloth designer, with sleeves too, by way of [NeDO-Web-Sim](https://github.com/scottstts/NeDO-Web-Sim): by itself where the graphics card is fast enough, or chosen in the menu
- [x] Every ready outfit has a picture that a page can show in its list, for Alex and for Sam (`wardrobe.outfits[…].picture`)
- [x] All 24 outfits of Alex are sewn again for the body whose breasts hang 6 cm lower; the shirt is cut 5 mm closer at waist and hem, on Sam too, so that a jacket lies on it without a crossing
- [x] Those of Alex show the new skin and hair, and `tools/pictures.mjs` makes them again whenever Alex changes
- [x] Cloth designer: with hands on hips the hands lie on the hips. They were 8 cm inside, and pulled the dress up

## In progress

- [ ] Waistbands that hold where they sit: trousers slide down by up to 5 cm now until they rest on the hips
- [ ] Sundress, bodycon dress and evening gown: measure how loose and how tight each can be worn; until then the slider goes from 0 to 10 percent
- [ ] The new dresses on a full body: in a deep squat the suit comes through at the seat of five of them, the hem of the evening gown gets caught between the shins while walking, and its corner beside the slit folds over now and then
- [ ] NeDO on a page: measured on fast graphics cards and on an iPad with M4
- [ ] Tight clothes and soft tissue worked out together: a tight dress lies straight across the bust instead of following it, presses it flatter and holds it up. A first exact simulation does that for one standing body; it is not in this repo yet
- [ ] Fabric says how hard it presses, so that soft tissue can answer

## Next

- [ ] Cloth designer: draw and sew garments of your own in the browser
- [ ] Cloth designer: tried on a real iPhone and iPad, and in Firefox
- [x] Small folds in the web page: about 100,000 points over the 2,000 that are simulated
- [x] Threads that go taut, so that a pull at one place draws in the rest, and tight clothes that stay in place in a fast turn
- [x] Cloth designer: take one of Alex's hands and lead it; the arm, the back and the sleeve follow, and it stays out of the body
- [x] Cloth designer: drag the slider of a zip, tap a button, drag a buckle, while Alex stands or walks
- [ ] The same in Python and with NeDO, and the shares by which fabrics give from measurements
- [x] Grabbing the fabric with a finger in the cloth designer, and soft flesh under the clothes there
- [ ] Folds in still pictures (`folded`) that come from how far the fabric has slid instead of from a number
- [ ] Skirts and knee-length dresses that stay down while somebody sits. Now they slide up, more so when tight, and the plain suit then shows between the thighs
- [ ] No long strips beside a hand or under the thighs while Alex sits in a skirt or in the dress. How to make them happen again stands in the README
- [ ] A deep V that stays closed when a dress gets very tight. Because of it the dress goes to 20 percent only on Alex, and to 30 on Sam
- [ ] Pockets, turned cuffs and a collar with a body of its own for shirt dress and jumpsuit
- [ ] NeDO also on a seat, with hands that touch the fabric, and with open zips; until then the solver of this repo does those
- [ ] Arms that no longer catch in the fabric while sitting
- [ ] Page and test agree on which arm sticks through the fabric in a walk and which is only pushed into the chest. The test `arm_in_the_chest` is red until then
- [ ] Fewer drawn-out threads on the seat in a squat with the light setting: up to 3.5 of 100 at once now

What is known not to work well yet stands in the [README](README.md).
