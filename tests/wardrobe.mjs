// A page that uses js/wardrobe.js, without the page: node tests/wardrobe.mjs <folder>, called by test_browser.py.
// The folder holds task.json: { character, glb, wear: [ids], pictures, setting, room, leap, once }, and bones.bin, a movement that is played forwards and backwards.
// For every outfit it leaves <id>.bin, the places of the fabric in every picture. With `once` the movement begins when the outfit is on, is played once, and
// ends in so many pictures of standing still; then <id>.home.bin says for every picture where on the body the fabric belongs, and how far it hangs from the skin.
// `rate`: how many pictures a second the page draws, 30 if nothing is said; the movement has 30 moments a second, and is as fast as ever.
// With `soft` there is soft.bin, how far soft tissue moves every point of the character, for each moment of the movement. With `seen`, a list of pictures,
// <id>.seen.bin holds what is drawn in these: places and looks of the fabric, then the dents in the skin; <id>.faces.bin the triangles of it.
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openWardrobe } from '../js/wardrobe.js';

const { create, globals } = await import(process.env.WEBGPU ? pathToFileURL(process.env.WEBGPU) : 'webgpu');
Object.assign(globalThis, globals);
const folder = process.argv[2],
  root = fileURLToPath(new URL('../', import.meta.url));
const task = JSON.parse(await readFile(join(folder, 'task.json'), 'utf8'));
const server = createServer(async (ask, answer) => {
  const data = await readFile(join(root, new URL(ask.url, 'http://here').pathname)).catch(() => null);
  answer.writeHead(data ? 200 : 404).end(data);
});
await new Promise((go) => server.listen(0, '127.0.0.1', go));
const from = `http://127.0.0.1:${server.address().port}/`;

const gpu = (globalThis.keptGpu = create([])); // if nobody held on to it, it would be cleared away while it works
const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' }),
  device = await adapter.requestDevice(),
  troubles = [];
device.addEventListener('uncapturederror', (e) => troubles.length < 5 && troubles.push(e.error.message));
const failed = (work) => work.then(() => null, (e) => e.message); // prettier-ignore
const said = { card: `${adapter.info.vendor} ${adapter.info.architecture}`, troubles, outfits: {} };
const { character, setting = 'full', room = [], rate = 30 } = task;
said.wrong = await failed(openWardrobe(device, { character, from, glb: '00' }));
const strange = new Uint8Array(await readFile(task.glb)); // one place moved
strange[28 + new DataView(strange.buffer).getUint32(12, true) + 102] ^= 1;
said.moved = await failed(openWardrobe(device, { character, from, glb: strange }));
said.stranger = await failed(openWardrobe(device, { character: 'nobody', from }));

const start = performance.now();
const wardrobe = await openWardrobe(device, { character, from, setting, glb: await readFile(task.glb) });
said.opened = performance.now() - start;
said.listed = wardrobe.outfits;
wardrobe.furnish(room);

const file = await readFile(join(folder, 'bones.bin')),
  bones = new Float32Array(file.buffer, file.byteOffset, file.length / 4),
  all = task.frames,
  one = bones.length / all;
const soft = task.soft ? await readFile(join(folder, 'soft.bin')).then((b) => new Float32Array(b.buffer, b.byteOffset, b.length / 4)) : null,
  much = soft ? soft.length / all : 0;
// a page may have a character of another shape than the one that lies here
said.fits = [];
for (const sum of task.shapes || []) {
  const other = await openWardrobe(device, { character, from, setting, glb: sum });
  said.fits.push([sum, (await other.wear(task.wear[0], { bones: bones.subarray(0, one), offset: null })) && other.worn === task.wear[0]]);
  other.destroy();
}

let picture = 0,
  moment = 0, // of the movement, in this picture
  waits = false; // the movement
// one picture of the page: the time it took on the processor and on the card
async function draw(dt = 1 / rate) {
  const now = Math.round((picture * 30) / rate),
    k = task.once ? Math.min(now, all - 1) : now % (2 * all - 2),
    at = k < all ? k : 2 * all - 2 - k,
    t = performance.now(),
    encoder = device.createCommandEncoder();
  if (!waits) picture++;
  moment = at;
  wardrobe.step(encoder, { bones: bones.subarray(one * at, one * (at + 1)), offset: soft && soft.subarray(much * at, much * (at + 1)) }, dt);
  device.queue.submit([encoder.finish()]);
  await device.queue.onSubmittedWorkDone();
  return performance.now() - t;
}
// what is drawn now
async function drawn() {
  const parts = [];
  for (const { buffer, offset, size } of [wardrobe.drawn, wardrobe.dents]) {
    const copy = device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }),
      encoder = device.createCommandEncoder();
    encoder.copyBufferToBuffer(buffer, offset, copy, 0, size);
    device.queue.submit([encoder.finish()]);
    await copy.mapAsync(GPUMapMode.READ);
    parts.push(new Float32Array(copy.getMappedRange().slice(0)));
    copy.destroy();
  }
  return Float32Array.from([...parts[0], ...parts[1]]);
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
// goes on drawing at this rate until the work is done
async function meanwhile(work) {
  let done = false;
  const gaps = [],
    begun = performance.now();
  work.finally(() => (done = true)).catch(() => {});
  while (!done) {
    const was = performance.now();
    await draw();
    await new Promise((go) => setTimeout(go, Math.max(0, 1000 / rate - (performance.now() - was))));
    gaps.push(performance.now() - was);
  }
  return { answer: await work, seconds: (performance.now() - begun) / 1000, pictures: gaps.length, longest: Math.max(...gaps), usual: middle(gaps) };
}

await draw();
said.suit = [
  wardrobe.worn,
  wardrobe.drawn,
  wardrobe.faces.length,
  wardrobe.dents.size / 12 === wardrobe.hidden.length,
  wardrobe.hidden.some((v) => v),
];
said.unknown = await failed(wardrobe.wear('nothing'));
for (const id of task.wear) {
  const had = wardrobe.worn;
  let early = null;
  if (task.once) [picture, waits] = [0, true];
  const change = await meanwhile(
    wardrobe.wear(id, null, async (clothes) => {
      await new Promise((go) => setTimeout(go, 50));
      early = [wardrobe.worn === had, clothes.drawn.buffer instanceof GPUBuffer];
    }),
  );
  if (task.work) Object.assign(wardrobe.clothes.work, task.work); // to try other numbers than those of the settings
  if (task.tight) wardrobe.tighten(task.tight);
  const finger = task.finger || []; // where a finger holds the slider in every picture; it is told twice in each, as by a page that draws 60 of them a second
  waits = false;
  const places = [],
    homes = [],
    looks = [],
    moments = [],
    slow = [],
    back = [], // the pictures in which the clothes go back to their place
    through = []; // those in which an arm or a leg sticks in the fabric, as the card counts
  let mended = 0, // times
    hidden = 0; // points of the skin
  for (let k = 0; k < (task.once ? Math.ceil((all * rate) / 30) + task.once : task.pictures); k++) {
    const was = wardrobe.mending;
    if (k < finger.length) for (const part of [0.5, 1]) wardrobe.tighten(finger[k] * part + (finger[k - 1] || 0) * (1 - part));
    slow.push(await draw());
    if (wardrobe.mending && !was) mended++;
    if (wardrobe.clothes.homeward) back.push(k);
    if (wardrobe.clothes.state.through) through.push(k);
    if (task.once) homes.push(await wardrobe.clothes.belongs());
    places.push(await wardrobe.clothes.fabric());
    if (task.seen?.includes(k)) {
      looks.push(await drawn());
      moments.push(moment);
    }
    hidden = Math.max(hidden, wardrobe.hidden.filter((v) => v).length);
  }
  const keep = async (list, name) => {
    const out = new Float32Array(list.length * list[0].length);
    list.forEach((p, k) => out.set(p, k * p.length));
    await writeFile(join(folder, name), new Uint8Array(out.buffer));
  };
  await keep(places, `${id}.bin`);
  if (task.once) await keep(homes, `${id}.home.bin`);
  if (task.seen) {
    await keep(looks, `${id}.seen.bin`);
    await writeFile(join(folder, `${id}.faces.bin`), new Uint8Array(Uint32Array.from(wardrobe.faces).buffer));
  }
  said.outfits[id] = {
    change,
    early,
    worn: wardrobe.worn,
    points: places[0].length / 4,
    slowest: Math.max(...slow),
    usual: middle(slow),
    mended,
    back,
    crossed: wardrobe.clothes.state.crossed,
    through,
    hidden,
    moments,
    share: Array.from(wardrobe.clothes.share || []),
  };
}
// from one pose into quite another between two pictures, as when the tab was hidden: the clothes are put right, and it is the same clothes that are worn.
// Whether the leap tears them depends on the shape of the character, so they are torn on purpose: the front half is pushed through the back
if (task.leap) {
  const worn = wardrobe.clothes,
    places = [];
  const stay = async (at) => {
    picture = at;
    await draw();
    await new Promise((go) => setTimeout(go, 5));
  };
  for (let k = 0; k < 40; k++) await stay(task.leap[0]);
  const lay = await worn.fabric(),
    deep = lay.filter((_, i) => i % 4 === 2).sort(),
    half = deep[deep.length >> 1];
  places.push(lay.map((v, i) => (i % 4 === 2 && v > half ? v - 0.25 : v)));
  device.queue.writeBuffer(worn.inside.X, 0, places[0]);
  await stay(task.leap[1]);
  said.leap = { until: 0, pictures: 0 };
  for (; !wardrobe.mending && said.leap.until < 60; said.leap.until++) await stay(task.leap[1]);
  said.leap.mending = wardrobe.mending;
  for (; wardrobe.mending && said.leap.pictures < 2000; said.leap.pictures++) await stay(task.leap[1]);
  const over = !wardrobe.mending;
  for (let k = 0; k < 10; k++) await stay(task.leap[1]);
  places.push(await worn.fabric());
  Object.assign(said.leap, { over, same: wardrobe.clothes === worn });
  const out = new Float32Array(2 * places[0].length);
  places.forEach((p, k) => out.set(p, k * p.length));
  await writeFile(join(folder, 'leap.bin'), new Uint8Array(out.buffer));
}
// somebody who stands there with an arm through the side of the garment: all of its points are pushed aside at once, metres
if (task.shove) {
  const worn = wardrobe.clothes;
  const stay = async (count) => {
    let most = 0;
    for (let k = 0; k < count; k++) {
      picture = 0;
      await draw();
      await new Promise((go) => setTimeout(go, 5));
      most = Math.max(most, worn.state.through);
    }
    return most;
  };
  const before = await stay(60),
    lay = await worn.fabric();
  device.queue.writeBuffer(
    worn.inside.X,
    0,
    lay.map((v, i) => v + (task.shove[i % 4] || 0)),
  );
  said.shove = { before, through: await stay(3 * rate), after: worn.state.through, same: wardrobe.clothes === worn };
  const lies = await worn.fabric(),
    far = Array.from({ length: lay.length / 4 }, (_, i) => Math.hypot(...[0, 1, 2].map((k) => lies[4 * i + k] - lay[4 * i + k])));
  said.shove.far = far.sort((a, b) => a - b)[Math.floor(0.95 * far.length)];
}
// slow pictures: it changes to the light setting by itself, and what is worn stays the same
wardrobe.use('full');
const same = wardrobe.clothes;
wardrobe.use('auto');
said.auto = [wardrobe.works];
for (let k = 0; k < 60; k++) await draw(1 / 20);
said.auto.push(wardrobe.works, wardrobe.clothes === same, wardrobe.clothes.work.hz);
// somebody who changes their mind: only the last wish counts
const [a, b] = [wardrobe.wear(task.wear[0]), wardrobe.wear(task.wear[task.wear.length > 1 ? 1 : 0])];
said.mind = [(await meanwhile(a)).answer, (await meanwhile(b)).answer, wardrobe.worn];
const last = wardrobe.wear(task.wear[0]);
wardrobe.off();
said.off = [(await meanwhile(last)).answer, wardrobe.worn, wardrobe.drawn];
await draw();
wardrobe.destroy();
await device.queue.onSubmittedWorkDone();
// not before all of it has gone: a pipe takes 64 kB at once, and with many pictures there is more to say
process.stdout.write(JSON.stringify(said) + '\n', () => process.exit(0));
