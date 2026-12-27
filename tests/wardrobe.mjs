// A page that uses js/wardrobe.js, without the page: node tests/wardrobe.mjs <folder>, called by test_browser.py.
// The folder holds task.json: { character, glb, wear: [ids], pictures, setting, room }, and bones.bin, a movement that is played forwards and backwards.
// For every outfit it leaves <id>.bin, the places of the fabric in every picture.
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
const { character, setting = 'full', room = [] } = task;
said.wrong = await failed(openWardrobe(device, { character, from, glb: '00' }));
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
let picture = 0;
// one picture of the page: the time it took on the processor and on the card
async function draw(dt = 1 / 30) {
  const k = picture++ % (2 * all - 2),
    at = k < all ? k : 2 * all - 2 - k,
    t = performance.now(),
    encoder = device.createCommandEncoder();
  wardrobe.step(encoder, { bones: bones.subarray(one * at, one * (at + 1)), offset: null }, dt);
  device.queue.submit([encoder.finish()]);
  await device.queue.onSubmittedWorkDone();
  return performance.now() - t;
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
// goes on drawing at 30 pictures a second until the work is done
async function meanwhile(work) {
  let done = false;
  const gaps = [],
    begun = performance.now();
  work.finally(() => (done = true)).catch(() => {});
  while (!done) {
    const was = performance.now();
    await draw();
    await new Promise((go) => setTimeout(go, Math.max(0, 33 - (performance.now() - was))));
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
  const change = await meanwhile(
    wardrobe.wear(id, null, async (clothes) => {
      await new Promise((go) => setTimeout(go, 50));
      early = [wardrobe.worn === had, clothes.drawn.buffer instanceof GPUBuffer];
    }),
  );
  if (task.work) Object.assign(wardrobe.clothes.work, task.work); // to try other numbers than those of the settings
  const places = [],
    slow = [];
  for (let k = 0; k < task.pictures; k++) {
    slow.push(await draw());
    places.push(await wardrobe.clothes.fabric());
  }
  const out = new Float32Array(places.length * places[0].length);
  places.forEach((p, k) => out.set(p, k * p.length));
  await writeFile(join(folder, `${id}.bin`), new Uint8Array(out.buffer));
  said.outfits[id] = { change, early, worn: wardrobe.worn, points: places[0].length / 4, slowest: Math.max(...slow), usual: middle(slow) };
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
console.log(JSON.stringify(said));
process.exit(0);
