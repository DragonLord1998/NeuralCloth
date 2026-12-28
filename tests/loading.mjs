// How js/wardrobe.js loads when the server is busy, without a graphics card and without a net: node tests/loading.mjs
// The answers are made up here, and nobody really waits. Prints one line of JSON per case: what came out, how often it asked, how long it would have waited
import { openWardrobe } from '../js/wardrobe.js';

const list = JSON.stringify({ outfits: {} });
const busy = () => new Response('', { status: 503 }),
  many = () => new Response('', { status: 429 }),
  gone = () => new Response('', { status: 404 }),
  good = () => new Response(list),
  silent = () => {
    throw new TypeError('no answer');
  },
  half = () => new Response(list.slice(0, 5)); // broken off

let waited = [];
globalThis.setTimeout = (go, ms) => {
  waited.push(ms);
  queueMicrotask(go);
};
for (const [name, answers] of Object.entries({
  busy_then_good: [busy, many, good],
  silent_then_good: [silent, half, silent, good],
  always_busy: [busy, busy, busy, busy, good],
  gone: [gone, good],
})) {
  let asked = 0;
  waited = [];
  globalThis.fetch = async () => answers[asked++]();
  // the list has nobody in it, so a list that was read ends with just this complaint
  const said = await openWardrobe(null, { character: 'nobody', from: 'https://example.org/' }).then(
    () => 'opened',
    (error) => error.message,
  );
  console.log(JSON.stringify({ name, read: said.startsWith('there are no clothes for'), said, asked, waited }));
}
