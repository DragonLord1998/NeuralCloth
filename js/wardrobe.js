// Ready-sewn outfits for the characters of the series, for a page that only wants to say what is worn:
//
//   import { openWardrobe } from 'https://dragonlord1998.github.io/NeuralCloth/js/wardrobe.js';
//   const wardrobe = await openWardrobe(device, { character: 'alex' });
//   wardrobe.outfits;                                                     // [{ id: 'tshirt_trousers', name: 'T-shirt and trousers' }, ...]
//   await wardrobe.wear('tshirt_trousers', { bones, offset }, draw);      // the old outfit stays on until the new one lies on the body
//   wardrobe.step(encoder, { bones, offset }, dt);                        // once for every picture
//   wardrobe.drawn, .wet, .faces, .parts, .home;                          // to draw the fabric from
//   wardrobe.dents, .hidden;                                              // for the skin
//
// bones and offset are the same as in clothes.js. The characters wear a suit that belongs to their skin; clothes go on over it.
import { createClothes } from './clothes.js';
import { readSmall, whole } from './packet.js';

const HERE = new URL('../', import.meta.url).href;

// steps a second, in slow movements and at most in fast ones. light costs little more than half, see the README. Fewer rounds within a step would save
// more, but then fast movements draw threads out too far
export const SETTINGS = {
  full: { hz: 60, finest: 240 },
  light: { hz: 30, finest: 120 },
};

const hex = (bytes) => [...new Uint8Array(bytes)].map((v) => v.toString(16).padStart(2, '0')).join('');

// character: its name in browser.json. glb: the bytes of the character that the page draws, or their SHA-256: then it is an error if the clothes were
// made for another version of it. from: where the files lie, if not beside this module
export async function openWardrobe(device, { character, glb = null, setting = 'full', from = HERE }) {
  const load = async (file, how) => {
    const answer = await fetch(new URL(file, from), how);
    if (!answer.ok) throw new Error(`${file} cannot be loaded (${answer.status})`);
    return answer;
  };
  const list = (await (await load('browser.json', { cache: 'no-cache' })).json()).outfits,
    own = list[character];
  if (!own) throw new Error(`there are no clothes for ${character}, only for ${Object.keys(list).join(' and ')}`);
  if (glb && typeof glb !== 'string') glb = globalThis.crypto?.subtle ? hex(await crypto.subtle.digest('SHA-256', glb)) : null;
  if (glb && glb !== own.glb) throw new Error(`the clothes were made for another version of ${character}`);
  const small = async ({ file, sum }) => readSmall(await (await load(`${file}?${sum}`)).arrayBuffer());
  const body = await small({ file: own.body, sum: own.sum }),
    points = body.own.length;
  const nothing = device.createBuffer({
    size: 12 * points,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_SRC,
    label: 'clothes: no dents',
  });

  let clothes = null, // what is worn
    before = null, // what was worn before it: a page may still be drawing it
    id = null,
    last = null, // the newest pose
    turn = 0;

  const change = (next, name) => {
    before?.destroy();
    before = clothes;
    clothes = next;
    id = name;
  };

  // `now`: how the character stands, needed only if `step` has not told it yet. draw(clothes): makes what the page needs to draw the new clothes, and may
  // take its time; it gets drawn, wet, faces, parts and home. Then the new outfit takes the place of the old one, and this says true; or false,
  // if something else was asked for meanwhile
  async function wear(name, now = null, draw = null) {
    const outfit = own.wear.find((o) => o.id === name);
    if (!outfit) throw new Error(`there is no outfit ${name} for ${character}`);
    last = now || last;
    if (!last) throw new Error('to put clothes on, it takes the pose: { bones, offset }');
    const mine = ++turn;
    const prepared = await whole(body, await small(outfit));
    if (mine !== turn) return false;
    const next = await createClothes(device, prepared, SETTINGS[setting]);
    let done = !draw;
    try {
      const drawing = Promise.resolve(draw?.(next)).finally(() => (done = true));
      drawing.catch(() => {}); // told below
      let on = await next.putOn(() => (mine === turn ? last : null));
      for (let was = performance.now(); on && !done; on = mine === turn) {
        // it lies on the body, but the page is not ready to draw it: it goes on moving along
        const time = performance.now(),
          encoder = device.createCommandEncoder();
        next.step(encoder, last, Math.min(0.1, Math.max(0.005, (time - was) / 1000)));
        was = time;
        device.queue.submit([encoder.finish()]);
        await device.queue.onSubmittedWorkDone();
      }
      await drawing;
      if (!on || mine !== turn) {
        next.destroy();
        return false;
      }
    } catch (e) {
      next.destroy();
      throw e;
    }
    change(next, name);
    return true;
  }

  return {
    character,
    outfits: own.wear.map(({ id, name }) => ({ id, name })),
    wear,
    // the clothes off, down to the suit
    off() {
      turn++;
      change(null, null);
    },
    step(encoder, now, dt) {
      last = now;
      clothes?.step(encoder, now, dt);
    },
    // percent; above 0 tighter than the recipe says. For what is worn now
    tighten: (percent) => clothes?.tighten(percent),
    // 'full' or 'light', from the next picture on
    use(name) {
      if (!SETTINGS[name]) throw new Error(`there is no setting ${name}`);
      setting = name;
      if (clothes) Object.assign(clothes.work, SETTINGS[name]);
    },
    get setting() {
      return setting;
    },
    // the id of what is worn, or null
    get worn() {
      return id;
    },
    // everything else that createClothes offers: touch, blow, soak, open, ... null when nothing is worn over the suit
    get clothes() {
      return clothes;
    },
    get drawn() {
      return clothes?.drawn || null;
    },
    get wet() {
      return clothes?.wet || null;
    },
    get faces() {
      return clothes?.faces || new Uint32Array(0);
    },
    get parts() {
      return clothes?.parts || [];
    },
    get home() {
      return clothes?.home || new Float32Array(0);
    },
    get dents() {
      return clothes?.dents || { buffer: nothing, offset: 0, size: 12 * points };
    },
    get hidden() {
      return clothes?.hidden || new Uint8Array(points);
    },
    destroy() {
      turn++;
      for (const q of [clothes, before, nothing]) q?.destroy();
      clothes = before = id = null;
    },
  };
}
