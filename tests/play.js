// Moves prepared clothes through a movement and hands the places of the fabric back; used by browser.html and card.mjs
import { createClothes, readPrepared } from '../js/clothes.js';

const joined = (list) => {
  const out = new Float32Array(list.reduce((n, a) => n + a.length, 0));
  let at = 0;
  for (const a of list) {
    out.set(a, at);
    at += a.length;
  }
  return out;
};

// get(name) gives the bytes of a file, put(name, array) keeps one
export async function play(gpu, get, put) {
  const task = JSON.parse(new TextDecoder().decode(await get('task.json')));
  const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('this browser has no WebGPU');
  const device = await adapter.requestDevice(); // nothing beyond what every card has
  const troubles = [];
  device.addEventListener('uncapturederror', (e) => troubles.length < 5 && troubles.push(e.error.message));
  const packet = readPrepared(await get('clothes.cloth'));
  const bones = new Float32Array(await get('bones.bin')),
    one = 12 * packet.parent.length,
    pictures = bones.length / one;
  let t = performance.now();
  const clothes = await createClothes(device, packet, task.options);
  const said = {
    card: `${adapter.info.vendor} ${adapter.info.architecture} ${adapter.info.description}`,
    made: performance.now() - t,
    colours: clothes.colours,
  };
  const at = (k) => ({ bones: bones.subarray(one * k, one * (k + 1)) });
  t = performance.now();
  await clothes.putOn(at(0).bones, null);
  await device.queue.onSubmittedWorkDone();
  said.on = performance.now() - t;
  if (task.zip) clothes.open(...task.zip);
  if (task.soak) clothes.soak(task.soak);
  const places = [await clothes.fabric()],
    shown = [];
  const slow = [];
  for (let k = 1; k < pictures; k++) {
    t = performance.now();
    const encoder = device.createCommandEncoder();
    clothes.step(encoder, at(k), task.dt);
    device.queue.submit([encoder.finish()]);
    await device.queue.onSubmittedWorkDone();
    slow.push(performance.now() - t);
    if (task.every && k % task.every === 0) places.push(await clothes.fabric());
    if (task.shown && task.shown.includes(k)) shown.push(await clothes.shown());
  }
  slow.sort((a, b) => a - b);
  said.picture = slow[slow.length >> 1];
  said.slowest = slow[slow.length - 1];
  said.steps = clothes.state.steps;
  said.rounds = clothes.state.rounds;
  said.troubles = troubles;
  await put('fabric.bin', joined(places));
  if (shown.length) await put('shown.bin', joined(shown));
  await put('dents.bin', await clothes.dented());
  await put('wet.bin', await clothes.wetness());
  return said;
}
