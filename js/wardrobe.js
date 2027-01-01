// Ready-sewn outfits for the characters of the series, for a page that only wants to say what is worn:
//
//   import { openWardrobe } from 'https://dragonlord1998.github.io/NeuralCloth/js/wardrobe.js';
//   const wardrobe = await openWardrobe(device, { character: 'alex' });
//   wardrobe.outfits;                                                     // [{ id: 'tshirt_trousers', name: 'T-shirt and trousers', picture: 'https://…webp' }, ...]
//   await wardrobe.wear('tshirt_trousers', { bones, offset }, draw);      // the old outfit stays on until the new one lies on the body
//   await wardrobe.wear('shirt_skirt', now, draw, { fabrics: { Skirt: 'silk' } });   // the same cut out of another fabric of fabrics.json
//   wardrobe.step(encoder, { bones, offset }, dt);                        // once for every picture
//   wardrobe.drawn, .wet, .faces, .parts, .home;                          // to draw the fabric from
//   wardrobe.dents, .hidden;                                              // for the skin
//   await wardrobe.presses();                                             // N/m2 at every point of the character, for flesh that gives way; null: nothing is worn
//
// bones and offset are the same as in clothes.js. The characters wear a suit that belongs to their skin; clothes go on over it.
import { createClothes } from './clothes.js';
import { readSmall, whole } from './packet.js';
import { madeOf } from './refabric.js';

const HERE = new URL('../', import.meta.url).href;
const BACK = 0.35; // seconds in which clothes go back to their place

// how much is done for one picture, see `work` in clothes.js, and the README for what it costs. light is for small graphics cards that have other
// things to draw as well: threads are drawn out more in fast movements and on a seat, but nothing crosses
export const SETTINGS = {
  full: { hz: 60, finest: 240, stride: 0.02, sweeps: 8, slow: 1, folds: 6 },
  light: { hz: 24, finest: 240, stride: 0.05, sweeps: 6, slow: 4, folds: 3 },
};
// auto: light as soon as the pictures of two seconds took longer than this on average, full again if they are quick for ten seconds; but only once, or it would
// go back and forth for ever
const SLOW = 0.028,
  QUICK = 0.018;
// best: NeDO + DAT, see nedo.js, once pictures have been quick for as many seconds and if it needs no longer than this for one of them (ms); given up for good when
// pictures take longer than TIRED on average for a second. Otherwise it is auto
const FORGETS = 20, // seconds in which it is forgotten that NeDO lost the clothes once
  RESTED = 3,
  WITHIN = 9,
  TIRED = 0.021;
const KNOWN = ['auto', 'best', 'nedo', ...Object.keys(SETTINGS)];

// A server that is busy (429, 5xx), or no answer at all: seconds to wait before each new try. Anything else, such as 404, will not get better
const AGAIN = [0.5, 1.5, 4];

// read: what to do with the answer. It belongs to the try, because a file can also break off halfway
async function load(url, read, how) {
  for (let k = 0; ; k++) {
    let why;
    try {
      const answer = await fetch(url, how);
      if (answer.ok) return await read(answer);
      why = answer.status;
    } catch (error) {
      why = error.message;
    }
    if (k === AGAIN.length || (typeof why === 'number' && why !== 429 && why < 500)) throw new Error(`${url} cannot be loaded (${why})`);
    await new Promise((go) => setTimeout(go, 1000 * AGAIN[k]));
  }
}

const hex = (bytes) => [...new Uint8Array(bytes)].map((v) => v.toString(16).padStart(2, '0')).join('');

// a sum over what the clothes depend on in a character's file: places, faces, weights and bones. Marks, normals and colours may change without it
async function shapeOf(glb) {
  const bytes = new Uint8Array(glb.buffer || glb, glb.byteOffset || 0, glb.byteLength),
    long = new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true),
    { accessors, bufferViews, meshes, skins } = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + long)));
  const parts = meshes.flatMap((m) => m.primitives.flatMap(({ attributes: a, indices }) => [a.POSITION, a.JOINTS_0, a.WEIGHTS_0, indices]));
  const lists = [...parts, ...skins.map((s) => s.inverseBindMatrices)].map((i) => {
    const { byteOffset = 0, byteLength } = bufferViews[accessors[i].bufferView];
    return bytes.subarray(28 + long + byteOffset, 28 + long + byteOffset + byteLength);
  });
  return hex(await crypto.subtle.digest('SHA-256', await new Blob(lists).arrayBuffer()));
}

// the number of the place that lies next to `at`, no further than a centimetre
function nearest(places, at) {
  let best = 0.01,
    found = -1;
  for (let i = 0; i < places.length / 3; i++) {
    const d = Math.hypot(places[3 * i] - at[0], places[3 * i + 1] - at[1], places[3 * i + 2] - at[2]);
    if (d < best) [best, found] = [d, i];
  }
  if (found < 0) throw new Error('the bones of this character do not begin where those of the clothes do');
  return found;
}

// character: its name in browser.json. glb: the bytes of the character that the page draws, or their SHA-256: then it is an error if the clothes were
// made for another shape of it. `also` in browser.json lists more shapes, each with files of its own. from: where the files lie, if not beside this module
// places: J x 3, where the bones of the page's character begin, if the page counts them in another order than NeuralCharacterEngine does, say in that of the file
export async function openWardrobe(device, { character, glb = null, setting = 'auto', from = HERE, places = null }) {
  const list = (await load(new URL('browser.json', from), (answer) => answer.json(), { cache: 'no-cache' })).outfits,
    first = list[character];
  if (!first) throw new Error(`there are no clothes for ${character}, only for ${Object.keys(list).join(' and ')}`);
  let version = first;
  if (glb && (typeof glb === 'string' || globalThis.crypto?.subtle)) {
    const sums = typeof glb === 'string' ? [glb] : [hex(await crypto.subtle.digest('SHA-256', glb)), await shapeOf(glb).catch(() => null)];
    version = [first, ...(first.also || [])].find((q) => sums.includes(q.glb) || (q.shape && sums.includes(q.shape)));
  }
  if (!version) throw new Error(`the clothes were made for another version of ${character}`);
  const own = { ...first, ...version },
    address = (file) => file && new URL(file, from).href;
  const small = async ({ file, sum }) => readSmall(await load(new URL(`${file}?${sum}`, from), (answer) => answer.arrayBuffer()));
  const body = await small({ file: own.body, sum: own.sum }),
    points = body.own.length;
  // for every bone of the clothes the one of the page that begins at the same place
  const same = places && Uint32Array.from({ length: body.joints.length / 3 }, (_, j) => nearest(places, body.joints.subarray(3 * j, 3 * j + 3)));
  const ordered = (now) => {
    if (!same || !now) return now;
    const bones = new Float32Array(12 * same.length);
    same.forEach((from, j) => bones.set(now.bones.subarray(12 * from, 12 * from + 12), 12 * j));
    return { ...now, bones };
  };
  const nothing = device.createBuffer({
    size: 12 * points,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_SRC,
    label: 'clothes: no dents',
  });

  // no skin is hidden: a sleeve slips back, and the arm has to be there. `dents` keeps it below the fabric that lies on it
  const hidden = new Uint8Array(points);
  let clothes = null, // what is worn
    before = null, // what was worn before it: a page may still be drawing it
    id = null,
    cut = null, // what the clothes were made from
    tight = null, // percent, if somebody asked for it
    mending = false,
    reading = false, // how hard they press is on its way
    given = null, // where the body itself gives way to that
    last = null, // the newest pose
    room = [], // the boxes to lie on
    light = setting === 'light',
    usual = 0.02, // seconds between two pictures, on average
    quick = 0, // for so many seconds
    back = 0, // how often it went back to full
    turn = 0,
    riding = setting === 'nedo', // whether NeDO is wanted for whatever is worn,
    refused = false, // and whether this device is too slow for it
    tired = 0, // for so many seconds
    caught = 0, // how often it lost what is worn; each time is forgotten after a while
    left = null, // clothes it lost too often: the solver of this repo keeps those
    known = null; // the fabrics, once somebody has asked for them

  const fabricsKnown = () => (known ||= load(HERE + 'neuralcloth/fabrics.json', (a) => a.json()).catch((e) => ((known = null), Promise.reject(e))));
  const lighten = (yes) => {
    light = yes;
    if (clothes) Object.assign(clothes.work, SETTINGS[light ? 'light' : 'full']);
  };
  const mount = (next) => {
    riding = true; // whatever is worn next goes with it as well
    if (!next || next === left) return;
    next.ride(setting === 'best' ? { within: WITHIN } : {}).then(
      (yes) => yes || next !== clothes || !riding || dismount(),
      (error) => next === clothes && riding && (console.warn('NeDO does not work here:', error), dismount()),
    );
  };
  const dismount = () => {
    riding = false;
    refused = true;
    tired = quick = 0;
    usual = QUICK;
    clothes?.walk();
  };
  // called with the time since the last picture
  const watch = (dt) => {
    usual += (Math.min(dt, 0.05) - usual) * Math.min(1, dt / 2); // over about two seconds, so that one hitch changes nothing
    quick = usual < QUICK ? quick + dt : 0;
    if (setting === 'best') {
      tired = clothes.rides && usual > TIRED ? tired + dt : 0;
      if (tired > 1) dismount();
      else if (!riding && !refused && !light && quick > RESTED) mount(clothes);
      if (riding && clothes !== left) return; // until it is known whether that is why pictures take long
    }
    if (!light && usual > SLOW) lighten(true);
    else if (light && quick > 10 && back++ < 1) lighten(false);
  };
  const change = (next, name, prepared) => {
    before?.destroy();
    before = clothes;
    clothes = next;
    id = name;
    cut = prepared;
    tight = null;
    caught = 0;
    if (riding) mount(clothes);
  };

  // Where the clothes lay when they sat well, fabric may run through fabric in another pose. Then the same clothes are put on once more out of sight, in this
  // pose, and those that are worn go to where these lie; in somebody's lap, in movement and with several layers at once. If the new ones do not sit well either, as in a pose without room for clothes, all stays as it is
  async function mend() {
    const torn = clothes,
      pose = () => (clothes === torn ? last : null);
    mending = true;
    torn.state.tangled = false;
    try {
      const fresh = await createClothes(device, cut, torn.work);
      fresh.furnish(room);
      if (given) fresh.gives(given);
      if (tight !== null) fresh.tighten(tight);
      let on = true;
      for (let tries = 3; tries && on && (tries === 3 || fresh.state.lost); tries--) on = await fresh.putOn(pose);
      // Whoever stands still sees them glide there. Whoever has moved on would see them glide to where they lay in another pose, and cross on the way.
      // Several layers do so already if the pose changes just then
      const glides = torn.stands && torn.rests && torn.sewn.garments.length < 2;
      if (on && pose() && !glides && fresh.state.off < Math.max(torn.state.off, 0.05)) torn.lieLike(fresh);
      else if (on && pose() && glides && fresh.state.off < 0.05) {
        torn.aimAt(fresh);
        torn.back(BACK);
      }
      await device.queue.onSubmittedWorkDone();
      fresh.destroy();
    } finally {
      mending = false;
    }
  }

  // `now`: how the character stands, needed only if `step` has not told it yet. draw(clothes): makes what the page needs to draw the new clothes, and may
  // take its time; it gets drawn, wet, faces, parts and home. Then the new outfit takes the place of the old one, and this says true; or false,
  // if something else was asked for meanwhile
  async function wear(name, now = null, draw = null, { fabrics = null } = {}) {
    const outfit = own.wear.find((o) => o.id === name);
    if (!outfit) throw new Error(`there is no outfit ${name} for ${character}`);
    last = ordered(now) || last;
    if (!last) throw new Error('to put clothes on, it takes the pose: { bones, offset }');
    const mine = ++turn;
    const sewn = await whole(body, await small(outfit)),
      prepared = fabrics ? madeOf(sewn, fabrics, await fabricsKnown()) : sewn;
    prepared.about.hands ??= own.hands;
    if (mine !== turn) return false;
    // putting on asks a lot of the card: meanwhile what is still worn does without NeDO
    if (riding) clothes?.walk();
    const goesOn = () => riding && mine === turn && clothes && mount(clothes);
    const next = await createClothes(device, prepared, SETTINGS[light ? 'light' : 'full']);
    next.furnish(room);
    if (given) next.gives(given);
    let done = !draw;
    try {
      const drawing = Promise.resolve(draw?.(next)).finally(() => (done = true));
      drawing.catch(() => {}); // told below
      let on = true;
      // somebody who moves wildly may leap ahead of it; after three tries it is worn as it is, and `mend` goes on with it
      for (let tries = 3; tries && on && (tries === 3 || next.state.lost); tries--) on = await next.putOn(() => (mine === turn ? last : null));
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
        goesOn();
        return false;
      }
    } catch (e) {
      next.destroy();
      goesOn();
      throw e;
    }
    next.furnish(room); // both may have changed while it was put on
    if (given) next.gives(given);
    Object.assign(next.work, SETTINGS[light ? 'light' : 'full']);
    change(next, name, prepared);
    return true;
  }

  return {
    character,
    shape: own.shape, // a sum over the body that the clothes were made for
    outfits: own.wear.map(({ id, name, group, colour, picture, loosest = -15, tightest = 30, arms = 0 }) => ({ id, name, group, colour, picture: address(picture), loosest, tightest, arms })),
    picture: address(own.picture), // of the suit alone
    wear,
    // all fabrics by name: { cotton: { about, colour, ... }, ... }
    fabrics: fabricsKnown,
    // the clothes off, down to the suit
    off() {
      turn++;
      change(null, null, null);
    },
    step(encoder, now, dt) {
      last = now = ordered(now);
      if ((setting === 'auto' || setting === 'best') && clothes) watch(dt);
      if (clothes?.other && clothes === left) clothes.walk(); // not before: the last picture still made use of it
      // After a leap from one pose into quite another, as when a tab was hidden for a while, fabric may have run through fabric; in a wild fall a garment may be
      // drawn out or slip off, and after a jump it may stay up. Then it goes back to its place on the body while one looks on
      clothes?.step(encoder, now, dt);
      caught = Math.max(0, caught - dt / FORGETS);
      if (clothes?.state.lost) {
        // an arm that goes into the body takes the fabric along, and NeDO finds no way out again: it is not to try that for ever
        if (clothes.rides && ++caught > 1.5) left = clothes;
        clothes.back(BACK);
        clothes.state.lost = false;
      }
      if (clothes?.state.tangled && !mending) mend().catch((e) => console.error(e));
    },
    // true while the clothes are put right after a leap
    get mending() {
      return mending || !!clothes?.homeward;
    },
    // percent; above 0 tighter than the recipe says. For what is worn now, and no further than this outfit is good for, see `outfits`. It glides there in a
    // third of a second, so a slider can call it as often as it likes
    tighten(percent) {
      if (!clothes) return;
      const { loosest = -15, tightest = 30 } = own.wear.find((o) => o.id === id);
      tight = Math.min(tightest, Math.max(loosest, percent));
      clothes.tighten(tight);
    },
    // what stands in the room, as `furnish` of clothes.js wants it; for everything that is worn from now on
    furnish(rows) {
      room = rows;
      clothes?.furnish(rows);
    },
    // 'full', 'light', or 'auto': then the time between the pictures decides. 'nedo': NeDO + DAT moves the fabric whenever it can, however long it takes. 'best': it does
    // if the device is fast enough, otherwise as 'auto'. From the next picture on, NeDO a second or two later, and nobody sees the change
    use(name) {
      if (!KNOWN.includes(name)) throw new Error(`there is no setting ${name}`);
      if (name === setting) return;
      setting = name;
      refused = false;
      left = null;
      quick = tired = caught = 0;
      if (SETTINGS[name] || name === 'nedo') lighten(name === 'light');
      if (name === 'nedo') return mount(clothes);
      riding = false;
      clothes?.walk();
    },
    // what it works with now: 'full', 'light' or 'nedo'
    get works() {
      return clothes?.rides ? 'nedo' : light ? 'light' : 'full';
    },
    get setting() {
      return setting;
    },
    // whether NeDO was tried and is too slow here, or does not work
    get refused() {
      return refused;
    },
    // whether NeDO has given up on what is worn now, because it lost it twice in a short time
    get left() {
      return !!clothes && clothes === left;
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
      return hidden;
    },
    // where the body itself gives way to what clothes press with: `flesh.felt` of NeuralBody, or null. May be said again for every picture
    gives(share) {
      if (share === given) return;
      given = share;
      clothes?.gives(share);
    },
    // How hard the clothes press on every point of the character, N/m2, a few pictures late. A page asks some times a second, never for every picture, and
    // hands it to `flesh.wears` of NeuralBody. null while nothing is worn, or while the last answer is still on its way
    async presses() {
      const from = clothes?.pressure;
      if (!from || reading) return null;
      reading = true;
      const { size } = from;
      const copy = device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ, label: 'clothes: how hard they press' });
      try {
        const encoder = device.createCommandEncoder();
        encoder.copyBufferToBuffer(from.buffer, from.offset, copy, 0, size);
        device.queue.submit([encoder.finish()]);
        await copy.mapAsync(GPUMapMode.READ);
        return new Float32Array(copy.getMappedRange().slice(0));
      } finally {
        copy.destroy();
        reading = false;
      }
    },
    destroy() {
      turn++;
      for (const q of [clothes, before, nothing]) q?.destroy();
      clothes = before = id = null;
    },
  };
}
