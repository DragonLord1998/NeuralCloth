// Makes the pictures of the outfits and the one on the card of the start page again, as the cloth designer shows them: whenever Alex or a garment looks different.
//
//   PLAYWRIGHT=<folder of playwright> CHROME=<a Chromium with WebGPU> node tools/pictures.mjs [outfit,outfit,... or cover]
//
// The folders NeuralShaders and NeuralCharacterEngine have to lie next to this one. Without a name it makes all outfits
// (some minutes on a computer without a graphics card). They go to outfits/pictures/alex/, 264 x 376, and designer/cover.webp, 800 x 800.
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  root = path.join(here, '..'),
  { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'),
  [asked] = process.argv.slice(2);
const kinds = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', wasm: 'application/wasm' };
const server = createServer(async (q, r) => {
  const name = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html');
  try {
    const body = await readFile(path.join(root, path.normalize(name)));
    r.writeHead(200, { 'content-type': kinds[name.split('.').pop()] || 'application/octet-stream' }).end(body);
  } catch {
    r.writeHead(404).end();
  }
}).listen(0, '127.0.0.1');
await new Promise((go) => server.on('listening', go));

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--headless=new', '--no-sandbox', '--disable-accelerated-2d-canvas', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=vulkan', '--disable-gpu-watchdog', ...(process.env.FLAGS?.split(' ') || [])],
});
try {
  const cover = asked === 'cover',
    p = await browser.newPage({ viewport: cover ? { width: 800, height: 800 } : { width: 264, height: 376 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => console.log(e.message));
  // Time stands still between the pictures of the page, so a slow computer makes the same ones as a fast one.
  await p.addInitScript(() => {
    localStorage.setItem('neuralcloth.solver', 'auto');
    const waiting = [];
    let now = 0;
    window.requestAnimationFrame = (f) => waiting.push(f);
    window.nextPicture = () => waiting.splice(0).forEach((f) => f(now));
    window.pass = async (seconds) => {
      const { room, wear, figure } = designer,
        see = room.draw;
      // only the movement; what it looks like counts once, at the end
      room.draw = () => {};
      for (const to = now + 1000 * seconds; now < to; ) {
        now += 1000 / 30;
        nextPicture();
        await room.device.queue.onSubmittedWorkDone();
      }
      room.draw = see;
      room.free = { left: 0, top: 0, right: 0, bottom: 0 };
      room.goal = null;
      Object.assign(room.eye, window.eye);
      const hair = figure.drawing.hair.moves;
      hair.first = true; // combed
      for (const m of [room.screen.fit.moving, room.screen.fit.still]) m.scale = 1; // all points, however long it takes
      room.draw(1 / 30, wear.things, { tall: figure.tall, places: figure.places });
      // read from the texture itself: a screenshot without a screen can stay black
      const from = room.context.getCurrentTexture(),
        { width, height } = from,
        row = Math.ceil((width * 4) / 256) * 256,
        got = room.device.createBuffer({ size: row * height, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }),
        e = room.device.createCommandEncoder();
      e.copyTextureToBuffer({ texture: from }, { buffer: got, bytesPerRow: row }, [width, height]);
      room.device.queue.submit([e.finish()]);
      await got.mapAsync(GPUMapMode.READ);
      const all = new Uint8Array(got.getMappedRange()),
        data = new ImageData(width, height),
        turned = from.format.startsWith('bgra');
      for (let y = 0, i = 0; y < height; y++)
        for (let x = 0; x < width; x++, i += 4) {
          const at = y * row + 4 * x;
          data.data.set([all[at + (turned ? 2 : 0)], all[at + 1], all[at + (turned ? 0 : 2)], 255], i);
        }
      const large = Object.assign(document.createElement('canvas'), { width, height }),
        small = Object.assign(document.createElement('canvas'), { width: innerWidth, height: innerHeight }),
        to2d = small.getContext('2d');
      large.getContext('2d').putImageData(data, 0, 0);
      to2d.imageSmoothingQuality = 'high';
      to2d.drawImage(large, 0, 0, innerWidth, innerHeight);
      return small.toDataURL('image/webp', 0.88).split(',')[1];
    };
  });
  await p.goto(`http://127.0.0.1:${server.address().port}/NeuralCloth/designer/${cover ? '?wear=sundress' : `?wear=${asked ? asked.split(',')[0] : 'dress'}`}`);
  await p.waitForFunction(() => window.designer, null, { timeout: 180000, polling: 200 });
  await p.addStyleTag({ content: 'body > :not(canvas) { display: none !important }' });
  const all = await p.evaluate(() => ['suit', ...designer.wear.outfits.map((o) => o.id)]); // the suit alone has no id
  for (const id of cover ? ['sundress'] : asked ? asked.split(',') : all) {
    await p.evaluate((id) => designer.on.wear(id === 'suit' ? '' : id), id);
    await p.waitForFunction((id) => (id === 'suit' ? !designer.wear.id : designer.wear.id === id && !!designer.wear.fabric), id, { timeout: 120000, polling: 200 });
    const picture = await p.evaluate(async (cover) => {
      window.eye = { yaw: cover ? 0.42 : 0.35, pitch: cover ? 0.12 : 0.07, far: cover ? 1.05 : 0.715, at: [0, cover ? -0.05 : 0.02, 0] };
      if (cover) designer.on.does('Hands on hips');
      return pass(2);
    }, cover);
    await writeFile(path.join(here, cover ? 'designer/cover.webp' : `outfits/pictures/alex/${id}.webp`), Buffer.from(picture, 'base64'));
    console.log(cover ? 'cover' : id);
  }
} finally {
  await browser.close();
  server.close();
}
