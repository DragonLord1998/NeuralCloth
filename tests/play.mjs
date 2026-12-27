// Moves prepared clothes through a movement and hands the places of the fabric back; used by browser.html and card.mjs
import { LOOK } from '../examples/look.js';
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

// get(name) gives the bytes of a file, put(name, array) keeps one. task.json: { dt, options, moments: { picture: [[what, ...with], ...] } }
export async function play(gpu, get, put) {
  const task = JSON.parse(new TextDecoder().decode(await get('task.json')));
  const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('there is no WebGPU here');
  const device = await adapter.requestDevice(); // nothing beyond what every card has
  const troubles = [];
  device.addEventListener('uncapturederror', (e) => troubles.length < 5 && troubles.push(e.error.message));
  const packet = readPrepared(await get('clothes.cloth'));
  const bones = new Float32Array(await get('bones.bin')),
    one = 12 * packet.parent.length,
    pictures = bones.length / one;
  let t = performance.now();
  const clothes = await createClothes(device, packet, task.options);
  const said = { card: `${adapter.info.vendor} ${adapter.info.architecture}`, made: performance.now() - t, points: packet.x.length / 3 };
  const at = (k) => ({ bones: bones.subarray(one * k, one * (k + 1)) });
  t = performance.now();
  await clothes.putOn(at(0).bones, null);
  await device.queue.onSubmittedWorkDone();
  said.on = performance.now() - t;
  const places = [await clothes.fabric()],
    slow = [];
  for (let k = 1; k < pictures; k++) {
    for (const [what, ...given] of task.moments?.[k] || []) clothes[what](...given);
    t = performance.now();
    const encoder = device.createCommandEncoder();
    clothes.step(encoder, at(k), task.dt);
    device.queue.submit([encoder.finish()]);
    await device.queue.onSubmittedWorkDone();
    slow.push(performance.now() - t);
    places.push(await clothes.fabric());
  }
  slow.sort((a, b) => a - b);
  // the page that everybody opens first must be able to draw as well
  const look = device.createShaderModule({ code: LOOK });
  for (const m of (await look.getCompilationInfo()).messages) if (m.type === 'error') troubles.push(`examples/look.js: ${m.message}`);
  Object.assign(said, { picture: slow[slow.length >> 1], slowest: slow[slow.length - 1], ...clothes.state, troubles });
  await put('fabric.bin', joined(places));
  await put('shown.bin', await clothes.shown());
  await put('dents.bin', await clothes.dented());
  await put('wet.bin', await clothes.wetness());
  device.destroy();
  return said;
}
