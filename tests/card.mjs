// The same without a browser: node tests/card.mjs <folder with the data>
// It needs the package `webgpu`, which is the WebGPU of Chrome for Node. WEBGPU: where its index.js is, if it is not installed here
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { play } from './play.mjs';

const { create, globals } = await import(process.env.WEBGPU ? pathToFileURL(process.env.WEBGPU) : 'webgpu');
Object.assign(globalThis, globals);
const folder = process.argv[2];
const get = async (name) => {
  const b = await readFile(join(folder, name));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
};
let said;
try {
  said = await play(create([]), get, (name, data) => writeFile(join(folder, name), new Uint8Array(data.buffer, data.byteOffset, data.byteLength)));
} catch (e) {
  said = { trouble: e.message };
}
console.log(JSON.stringify(said));
process.exit(said.trouble ? 1 : 0);
