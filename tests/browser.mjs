// Opens tests/browser.html in a real browser without a window: node tests/browser.mjs <folder with the data>
// PLAYWRIGHT: where its index.mjs is, if it is not installed here; CHROME: another Chrome than its own
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { basename, extname, join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT) : 'playwright').then((m) => m.default || m);
const root = fileURLToPath(new URL('..', import.meta.url)),
  data = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const server = createServer(async (ask, answer) => {
  const path = normalize(decodeURIComponent(new URL(ask.url, 'http://x').pathname));
  const file = path.startsWith('/data/') ? join(data, basename(path)) : join(root, path);
  try {
    if (ask.method === 'PUT' && path.startsWith('/data/')) {
      const parts = [];
      for await (const p of ask) parts.push(p);
      await writeFile(file, Buffer.concat(parts));
      answer.writeHead(204).end();
    } else {
      const bytes = await readFile(file);
      answer.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(bytes);
    }
  } catch {
    answer.writeHead(404).end();
  }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  channel: process.env.CHROME ? undefined : 'chromium', // the full browser: the small one has no WebGPU
  args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=vulkan', '--enable-webgpu-developer-features'],
});
let result = { trouble: 'it did not finish' };
try {
  const page = await browser.newPage();
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.error('[page]', m.text().slice(0, 1500)));
  page.on('pageerror', (e) => console.error('[page]', e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/tests/browser.html`);
  await page.waitForFunction('window.result', null, { timeout: 1000 * (process.env.WAIT || 100) });
  result = await page.evaluate('window.result');
} catch (e) {
  result.trouble = e.message;
} finally {
  await browser.close();
  server.close();
}
console.log(JSON.stringify(result));
process.exit(result.trouble ? 1 : 0);
