// The cloth designer on iPhone, iPad and with a mouse: every tab, undo, a file, two fingers, and that clothes of other fabrics still sit.
// The repos NeuralShaders and NeuralCharacterEngine have to lie next to this one.
//
//   PLAYWRIGHT=<folder of playwright> CHROME=<a Chromium with WebGPU> node tests/designer.mjs [iPhone | iPad | mouse | fabrics | tailored | turn | hand | fasten | nedo] [a folder for pictures]
//   SLOW=1 without a graphics card
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const here = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  root = path.join(here, '..'),
  page = `/${path.basename(here)}/designer/`,
  { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'),
  [only, folder] = process.argv.slice(2),
  kinds = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', woff2: 'font/woff2' };
const server = createServer(async (q, r) => {
  const name = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html');
  try {
    const body = await readFile(path.join(root, path.normalize(name)));
    r.writeHead(200, { 'content-type': kinds[name.split('.').pop()] || 'application/octet-stream' }).end(body);
  } catch {
    r.writeHead(name === '/favicon.ico' ? 204 : 404).end();
  }
}).listen(0, '127.0.0.1');
await new Promise((go) => server.on('listening', go));

const patience = process.env.SLOW ? 8 : 1;
let bad = 0;
const say = (ok, text) => {
  if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'NOT'} ${text}`);
};
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--headless=new', '--no-sandbox', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=vulkan'],
});

async function visit(width, height, touch) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }),
    p = await context.newPage(),
    wrong = [];
  p.on('pageerror', (e) => wrong.push(e.message));
  p.on('console', (m) => m.type() === 'error' && wrong.push(m.text()));
  // a computer without a graphics card: the next picture begins once the last one is done, or hundreds wait in line and the page never starts
  if (process.env.SLOW)
    await p.addInitScript(() => {
      const ask = GPUAdapter.prototype.requestDevice,
        soon = window.requestAnimationFrame.bind(window),
        cards = [];
      GPUAdapter.prototype.requestDevice = async function (...a) {
        const d = await ask.apply(this, a);
        cards.push(d.queue);
        return d;
      };
      window.requestAnimationFrame = (f) => soon(() => Promise.all(cards.map((q) => q.onSubmittedWorkDone())).then(() => f(performance.now())));
    });
  await p.goto(`http://127.0.0.1:${server.address().port}${page}`);
  await p.waitForFunction(() => window.designer, null, { timeout: 45000 * patience, polling: 200 });
  const press = async (text) => {
    const q = p.locator('button:visible', { hasText: new RegExp(`^${text}$`) }).first();
    await (touch ? q.tap({ timeout: 5000 * patience }) : q.click({ timeout: 5000 * patience }));
  };
  // the clothes that the design names are on, and nobody works on them
  const settled = (more = 0, most = 20000) =>
    p
      .waitForFunction(() => designer.wear.id === designer.design.wear && !designer.wear.busy && !designer.wear.wardrobe.mending, null, { timeout: most * patience })
      .then(() => p.waitForTimeout(more * patience));
  const now = () =>
    p.evaluate(() => {
      const c = designer.wear.wardrobe.clothes;
      return { design: designer.design, id: designer.wear.id, bare: designer.wear.bare, tight: designer.wear.tight, pose: designer.figure.name, eye: { ...designer.room.eye }, state: c && { ...c.state }, made: c?.parts.map((q) => q[0]) };
    });
  return { context, p, wrong, press, settled, now };
}
const sits = ({ state: s }) => !s.lost && s.off < 0.05 && s.through < 0.01 && s.crossed < 30;

try {
  for (const [device, width, height] of [['iPhone', 402, 874], ['iPad', 1180, 820], ['mouse', 1440, 860]]) {
    if (only && only !== device) continue;
    const touch = device !== 'mouse',
      { context, p, wrong, press, settled, now } = await visit(width, height, touch),
      shot = (name) => folder && p.screenshot({ path: path.join(folder, `${device}_${name}.png`) });
    await settled(1200);
    let a = await now();
    say(a.id === 'sundress' && a.bare === 1 && sits(a), `${device}: Alex wears the sundress, and it sits`);
    const look = await p.evaluate(() => ({ ui: document.documentElement.dataset.ui, side: document.documentElement.dataset.side, wide: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('button, input, a')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.height && !e.closest('#grip') && e.type !== 'color' && Math.min(b.width, b.height) < 40; }).length }));
    say(look.ui === (device === 'iPhone' ? 'phone' : 'wide') && look.side === (device === 'iPhone' ? 'bottom' : 'right') && look.wide <= 0, `${device}: its own layout, nothing sticks out`);
    say(!look.small, `${device}: everything is large enough for a finger`);
    await shot('open');

    await press('Shirt and skirt');
    await settled(800);
    a = await now();
    say(a.id === 'shirt_skirt' && sits(a), `${device}: another outfit is put on, and it sits`);
    await press('Fabric');
    await press('Silk');
    await settled(1200);
    a = await now();
    say(a.made[0] === 'silk' && sits(a), `${device}: the skirt is made of silk now, and it sits`);
    await press('Colour');
    await (touch ? p.locator('[title=Petrol]:visible').tap() : p.locator('[title=Petrol]:visible').click());
    await press('Pattern');
    await press('Stripes');
    await p.waitForTimeout(500);
    a = await now();
    const skirt = a.design.looks.shirt_skirt.Skirt;
    say(skirt.colour === '#1f6f78' && skirt.pattern === 'stripes' && !a.design.looks.shirt_skirt.Shirt, `${device}: colour and stripes, on the skirt alone`);
    await shot('fabric');
    await p.locator('#undo').click();
    await p.waitForTimeout(300);
    const back = await now();
    await p.locator('#redo').click();
    await p.waitForTimeout(300);
    a = await now();
    say(!back.design.looks.shirt_skirt.Skirt.pattern && a.design.looks.shirt_skirt.Skirt.pattern === 'stripes', `${device}: undo and redo`);

    await press('Fit');
    await p.locator('#tightness').fill('8');
    await p.waitForTimeout(700);
    a = await now();
    say(a.tight === 8 && a.design.tight.shirt_skirt === 8 && sits(a), `${device}: tighter by 8 %, and it sits`);
    await press('Move');
    await press('Hands on hips');
    await p.locator('#wind').fill('4');
    await settled(1800);
    a = await now();
    say(a.pose === 'Hands on hips' && a.design.wind === 4 && !a.state.lost, `${device}: hands on hips, in the wind`);
    await shot('move');

    if (touch) {
      const wire = await context.newCDPSession(p),
        send = (type, ...at) => wire.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) }),
        x = device === 'iPhone' ? 200 : 380,
        beside = 24,
        was = (await now()).eye;
      await send('touchStart', [beside, 300]);
      for (let k = 1; k < 7; k++) await send('touchMove', [beside + 14 * k, 300]);
      await send('touchEnd');
      await p.waitForFunction((yaw) => Math.abs(designer.room.eye.yaw - yaw) > 0.3, was.yaw, { timeout: 2000 * patience, polling: 100 }).catch(() => {});
      const turned = (await now()).eye;
      say(Math.abs(turned.yaw - was.yaw) > 0.3 && turned.far === was.far, `${device}: one finger beside them turns`);
      const holds = () => p.evaluate(() => designer.wear.wardrobe.clothes.held);
      const [cx, cy] = await p.evaluate(() => {
        // where the middle of the clothes is on the page
        const { room, wear, figure } = designer,
          v = room.last,
          at = figure.where('hips').map((q, i) => q + [0, 0.12, 0][i] - v.eye[i]),
          along = (w) => at.reduce((s, q, i) => s + q * w[i], 0),
          deep = along(v.ahead),
          box = room.canvas.getBoundingClientRect();
        return [box.left + (((along(v.right) / deep / v.t / v.wide + v.cx + 1) / 2) * box.width), box.top + (((1 - along(v.up) / deep / v.t - v.cy) / 2) * box.height)];
      });
      await send('touchStart', [cx, cy]);
      await p.waitForFunction(() => designer.wear.wardrobe.clothes.held, null, { timeout: 20000 * patience, polling: 300 }).catch(() => {});
      for (let k = 1; k < 5; k++) await send('touchMove', [cx + 10 * k, cy]);
      await p
        .waitForFunction(() => ((h) => h && Math.hypot(...h.to.map((q, i) => q - h.from[i])) > 0.02)(designer.wear.wardrobe.clothes.held), null, { timeout: 2000 * patience, polling: 100 })
        .catch(() => {});
      const held = await holds();
      await send('touchEnd');
      await p.waitForFunction(() => !designer.wear.wardrobe.clothes.held, null, { timeout: 2000 * patience, polling: 100 }).catch(() => {});
      say(held && Math.hypot(...held.to.map((q, i) => q - held.from[i])) > 0.02 && !(await holds()), `${device}: one finger on the clothes pulls at them, and lets go`);
      await send('touchStart', [x - 30, 300], [x + 30, 300]);
      for (let k = 1; k < 7; k++) await send('touchMove', [x - 30 - 9 * k, 300], [x + 30 + 9 * k, 300]);
      await send('touchEnd');
      say((await now()).eye.far < turned.far * 0.6, `${device}: two fingers come closer`);
      if (device === 'iPhone') {
        const tall = () => p.evaluate(() => document.querySelector('#deck').getBoundingClientRect().height),
          open = await tall();
        await p.locator('#grip').tap();
        say((await tall()) < open - 150, `${device}: the panel folds`);
        await p.locator('#grip').tap();
      }
    }
    // a file goes out and comes in again; nonsense changes nothing
    const kept = (await now()).design;
    await p.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }));
    await p.locator('#more').click();
    const [file] = await Promise.all([p.waitForEvent('download'), press('Save this design')]);
    const saved = await readFile(await file.path());
    await p.locator('#file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"wear":"nothing of this kind","looks":{}}') });
    await p.waitForTimeout(200);
    const after = (await now()).design;
    await press('Clothes');
    if ((await p.locator('#page').isVisible()) === false) await press('Clothes');
    await p.locator('.tile', { hasText: 'Suit only' }).click();
    await settled(200);
    await p.waitForFunction(() => designer.wear.bare === 0, null, { timeout: 2000 * patience, polling: 100 }).catch(() => {}); // from the next picture on
    a = await now();
    say(a.id === '' && a.bare === 0, `${device}: without clothes Alex wears the whole suit`);
    await p.locator('#file').setInputFiles({ name: 'design.json', mimeType: 'application/json', buffer: saved });
    await settled(500);
    say(isDeepStrictEqual(after, kept) && isDeepStrictEqual((await now()).design, kept), `${device}: a design is saved and opened again`);
    say(!wrong.length, `${device}: no error${wrong.length ? `: ${[...new Set(wrong)].slice(0, 3).join(' / ')}` : ''}`);
    await context.close();
  }
  if (!only || only === 'fabrics') {
    const { context, p, wrong, settled, now } = await visit(700, 500, false);
    await settled(500);
    for (const fabric of ['silk', 'denim', 'knit', 'leather', 'neoprene']) {
      await p.evaluate((fabric) => designer.on.change('Sundress', { fabric }), fabric);
      await settled(1800);
      const a = await now();
      say(a.made[0] === fabric && sits(a), `a sundress of ${fabric} sits: ${(100 * a.state.off).toFixed(1)} % off, ${a.state.crossed} crossed`);
    }
    say(!wrong.length, `no error${wrong.length ? `: ${wrong[0]}` : ''}`);
    await context.close();
  }
  if (!only || only === 'tailored') {
    // the fine clothes stay with the simulated ones, standing and in a walk, and take another colour and fabric
    const { context, p, wrong, settled } = await visit(700, 500, false);
    for (const id of ['saree', 'shirt_jeans']) {
      await p.evaluate(() => designer.on.does('Relaxed')); // to change while walking takes a computer without a graphics card ten minutes
      await p.evaluate((id) => designer.on.wear(id), id);
      await p.waitForFunction((id) => designer.wear.id === id && designer.wear.fabric, id, { timeout: 60000 * patience, polling: 200 });
      for (const does of ['Relaxed', 'Walk']) {
        await p.evaluate((does) => designer.on.does(does), does);
        await settled(1500);
        const { many, far, lost } = await p.evaluate(async () => {
          const { room, wear } = designer,
            { moved, points } = wear.fabric,
            { drawn, home } = wear.wardrobe.clothes,
            n = home.length / 3,
            size = 32 * points + 24 * n,
            got = room.device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }),
            e = room.device.createCommandEncoder();
          e.copyBufferToBuffer(moved, 0, got, 0, 32 * points);
          e.copyBufferToBuffer(drawn.buffer, drawn.offset || 0, got, 32 * points, 24 * n);
          room.device.queue.submit([e.finish()]);
          await got.mapAsync(GPUMapMode.READ);
          const all = new Float32Array(got.getMappedRange()),
            fine = all.subarray(0, 8 * points),
            sim = all.subarray(8 * points),
            cells = new Set(),
            at = (x, y, z) => `${Math.round(x / 0.03)},${Math.round(y / 0.03)},${Math.round(z / 0.03)}`;
          for (let i = 0; i < n; i++)
            for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) cells.add(at(sim[6 * i] + 0.03 * a, sim[6 * i + 1] + 0.03 * b, sim[6 * i + 2] + 0.03 * c));
          let far = 0,
            lost = 0;
          for (let i = 0; i < points; i++) {
            const [x, y, z] = fine.subarray(8 * i, 8 * i + 3);
            if (!Number.isFinite(x + y + z)) lost++;
            else if (!cells.has(at(x, y, z))) far++;
          }
          return { many: points, far, lost };
        });
        say(!lost && far < 0.002 * many, `${id}, ${does}: of ${many} fine points ${far} are more than some 5 cm from the simulated fabric, ${lost} are nowhere`);
      }
    }
    say(await p.evaluate(() => designer.wear.fabric.tailored === true), 'what is drawn is the tailored outfit');
    await p.evaluate(() => designer.on.does('Relaxed'));
    await p.evaluate(() => designer.on.change('Shirt', { fabric: 'denim', colour: '#aa2211' }));
    await settled(1500);
    say(await p.evaluate(() => designer.wear.fabric.tailored === true), 'also in another fabric and colour');
    say(!wrong.length, `tailored clothes without an error${wrong.length ? `: ${wrong[0]}` : ''}`);
    await context.close();
  }
  if (!only || only === 'turn') {
    // Two fast rounds, 60 pictures for a second however slow the card is: leggings stay where they are, a skirt flies out and comes back, nobody puts them back
    const { context, p, wrong, settled } = await visit(400, 520, false);
    await settled(500);
    await p.evaluate(() => {
      const real = requestAnimationFrame.bind(window);
      let next = null,
        at = performance.now() + 1e5;
      window.requestAnimationFrame = (f) => ((next = f), 1);
      window.pictures = async (many) => {
        while (!next) await new Promise(real);
        const { state } = designer.wear.wardrobe.clothes,
          most = { off: 0, lost: false };
        designer.room.draw = () => {};
        for (let k = 0; k < many; k++) {
          const f = next;
          next = null;
          f((at += 1000 / 60));
          await designer.room.device.queue.onSubmittedWorkDone();
          await new Promise((go) => setTimeout(go));
          most.off = Math.max(most.off, state.off);
          most.lost ||= state.lost;
        }
        return { ...most, now: state.off };
      };
    });
    for (const [wear, name, far] of [['sports', 'leggings', 0.4], ['sundress', 'a skirt', Infinity]]) {
      await p.evaluate((wear) => designer.on.wear(wear), wear);
      await p.waitForFunction((wear) => designer.wear.id === wear && !designer.wear.busy, wear, { polling: 200, timeout: 60000 * patience });
      await p.evaluate(() => pictures(20));
      const a = await p.evaluate(() => (designer.on.does('Twirl'), pictures(160))),
        b = await p.evaluate(() => pictures(90));
      say(a.off < far && !a.lost && !b.lost && b.now < 0.1, `${name} in two fast rounds: ${a.off.toFixed(2)} off at most, ${b.now.toFixed(2)} afterwards`);
    }
    say(!wrong.length, `no error${wrong.length ? `: ${wrong[0]}` : ''}`);
    await context.close();
  }
  if (!only || only === 'fasten') {
    const { context, p, wrong, press, settled } = await visit(402, 874, true),
      wire = await context.newCDPSession(p),
      send = (type, ...at) => wire.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) });
    // where on the page the fastener is now, and where the lower end of a zip
    const where = (kind, k = 0) =>
        p.evaluate(
          async ([kind, k]) => {
            const { room, wear } = designer,
              v = room.last,
              box = room.canvas.getBoundingClientRect(),
              h = (await wear.wardrobe.clothes.handles()).filter((h) => h.kind === kind)[k],
              on = (place) => {
                const to = place.map((q, i) => q - v.eye[i]),
                  along = (w) => to.reduce((s, q, i) => s + q * w[i], 0),
                  deep = along(v.ahead);
                return [box.left + ((along(v.right) / deep / v.t / v.wide + v.cx + 1) / 2) * box.width, box.top + ((1 - along(v.up) / deep / v.t - v.cy) / 2) * box.height];
              };
            return { at: on(h.place), end: h.path && on(h.path.at(-1).place) };
          },
          [kind, k],
        ),
      ask = (name, ...a) => p.evaluate(([name, a]) => designer.wear.wardrobe.clothes[name](...a), [name, a]),
      comes = (name, want) => p.waitForFunction(([name, want]) => `${designer.wear.wardrobe.clothes[name](0)}` === want, [name, want], { timeout: 3000 * patience, polling: 100 }).then(() => true, () => false), // prettier-ignore
      front = () => p.evaluate(() => (designer.on.wind(0), designer.on.does('Relaxed'), designer.nearTo('top'), Object.assign(designer.room.eye, { yaw: 0, pitch: 0.05 })));
    const shown = () => p.locator('#does').textContent();
    await press('Jumpsuit');
    await settled(300);
    await front();
    await p.waitForTimeout(800 * patience);
    let { at, end } = await where('zip');
    await send('touchStart', at);
    await p.waitForTimeout(400 * patience);
    for (let k = 1; k <= 6; k++) {
      await send('touchMove', at.map((v, i) => v + ((end[i] - v) * k) / 12));
      await p.waitForTimeout(60 * patience);
    }
    await send('touchEnd');
    const open = await ask('opened', 0);
    say(open > 0.3 && open < 0.75 && /^Zip \d+ % open$/.test(await shown()), `the slider goes where the finger goes: half way down the zip is ${Math.round(100 * open)} % open`);
    if (folder) await p.screenshot({ path: `${folder}/zip.png` });
    ({ at } = await where('belt'));
    await send('touchStart', at);
    await p.waitForTimeout(400 * patience);
    for (let k = 1; k <= 4; k++) await send('touchMove', [at[0] + 25 * k, at[1]]);
    await p.waitForTimeout(200 * patience);
    await send('touchEnd');
    say(Math.abs((await ask('buckled', 0)) - 10) < 1.5, `the buckle dragged to the right draws the belt in: ${await shown()}`);
    await press('Blazer and jeans');
    await settled(300);
    await front();
    await p.waitForTimeout(800 * patience);
    ({ at } = await where('button', 1));
    await p.touchscreen.tap(...at);
    const second = await comes('undone', 'false,true,false,false,false');
    await p.waitForTimeout(600 * patience);
    if (folder) await p.screenshot({ path: `${folder}/button.png` });
    ({ at } = await where('button', 1));
    await p.touchscreen.tap(...at);
    say(second && (await comes('undone', 'false,false,false,false,false')), 'a tap undoes a button, and only that one; another does it up');
    say(!wrong.length, `zips, buttons and belts without an error${wrong.length ? ': ' + wrong.slice(0, 2).join(' | ') : ''}`);
    await context.close();
  }
  if (!only || only === 'hand') {
    const { context, p, wrong, press, settled, now } = await visit(402, 874, true),
      wire = await context.newCDPSession(p),
      send = (type, ...at) => wire.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) });
    await press('Shirt and skirt');
    await settled(300);
    // a hand is led out to the side and stays there; a tap lets it sink, a pose as well
    const handOn = (out = [0, 0, 0]) =>
        p.evaluate((out) => {
          const { room, figure } = designer,
            v = room.last,
            box = room.canvas.getBoundingClientRect(),
            to = figure.where('middle_1_l').map((q, i) => q + out[i] - v.eye[i]),
            along = (w) => to.reduce((s, q, i) => s + q * w[i], 0),
            deep = along(v.ahead);
          return [box.left + ((along(v.right) / deep / v.t / v.wide + v.cx + 1) / 2) * box.width, box.top + ((1 - along(v.up) / deep / v.t - v.cy) / 2) * box.height];
        }, out),
      handNow = () => p.evaluate(() => designer.figure.where('middle_1_l')),
      rested = () => p.waitForFunction(() => !designer.figure.reach.busy, null, { timeout: 5000 * patience, polling: 100 }).then(() => true, () => false); // prettier-ignore
    // without wind: in a strong one a shirt slips in many a movement, with the poses too
    await p.evaluate(() => (designer.on.wind(0), designer.on.does('Relaxed'), designer.wear.wardrobe.clothes.back(0.2)));
    await p.waitForFunction(() => designer.figure.still, null, { timeout: 5000 * patience, polling: 100 });
    await p.evaluate(() => Object.assign(designer.room.eye, { yaw: 0.2, pitch: 0.07 }));
    await p.waitForTimeout(300 * patience);
    const handWas = await handNow(),
      begin = await handOn(),
      end = await handOn([0.12, 0.45, 0]),
      eyeWas = (await now()).eye;
    await send('touchStart', begin);
    for (let k = 1; k <= 12; k++) {
      await send('touchMove', begin.map((v, i) => v + ((end[i] - v) * k) / 12));
      await p.waitForTimeout(30 * patience);
    }
    // until it has arrived, however few pictures a second there are
    const off = (q) => Math.hypot(q[0] - end[0], q[1] - end[1]);
    let there = await handOn();
    for (let k = 0; k < 40 && off(there) > 5; k++) {
      await p.waitForTimeout(100 * patience);
      there = await handOn();
    }
    await send('touchEnd');
    await p.waitForTimeout(500 * patience);
    const handIs = await handNow(),
      resting = await handOn();
    // a slow computer lets the arm leap, so the clothes get the time to come after it
    await p.waitForFunction(() => ((s) => !s.lost && s.off < 0.1)(designer.wear.wardrobe.clothes.state), null, { timeout: 10000 * patience, polling: 300 }).catch(() => {});
    const a = await now();
    say(off(there) < 8 && handIs[1] - handWas[1] > 0.3 && Math.hypot(there[0] - resting[0], there[1] - resting[1]) < 4, `a hand: one finger leads a hand, ${off(there).toFixed(1)} pixels from it, and it stays`);
    say(a.eye.yaw === eyeWas.yaw && !(await p.evaluate(() => designer.wear.wardrobe.clothes.held)) && !a.state.lost && a.state.off < 0.1, `a hand: meanwhile the view stands still, and the clothes sit afterwards: ${(100 * a.state.off).toFixed(1)} % off`);
    await send('touchStart', resting);
    await send('touchEnd');
    say((await rested()) && Math.hypot(...(await handNow()).map((v, i) => v - handWas[i])) < 0.03, `a hand: a tap lets the hand sink again`);
    say(!wrong.length, `a hand: no error${wrong.length ? `: ${wrong[0]}` : ''}`);
    await context.close();
  }
  if (!only || only === 'nedo') {
    // chosen in the menu, NeDO moves the clothes, hands them over where it cannot and takes them again, also other ones; and "Quick" ends it. A slow card may take
    // half a second for a picture, so pictures are counted, not seconds
    const { context, p, wrong, settled, now } = await visit(560, 640, false),
      shot = (name) => folder && p.screenshot({ path: path.join(folder, `nedo_${name}.png`) }),
      works = () => p.evaluate(() => designer.wear.wardrobe.works),
      takes = (what) => p.waitForFunction((what) => designer.wear.wardrobe.works === what, what, { timeout: 60000 * patience, polling: 100 }).then(() => true, () => false), // prettier-ignore
      pictures = (n) => p.evaluate((n) => new Promise((go) => (function next(k) { k ? requestAnimationFrame(() => next(k - 1)) : go(); })(n)), n); // prettier-ignore
    await settled(500);
    say((await works()) !== 'nedo', 'NeDO: not at once');
    await p.locator('#more').click();
    await p.locator('[data-solver=nedo]').click();
    say(await takes('nedo'), 'NeDO: moves the sundress once it is chosen');
    await pictures(12);
    await shot('menu');
    await p.locator('#more').click();
    let a = await now();
    say(sits(a) && a.state.crossed === 0, `NeDO: the sundress sits: ${(100 * a.state.off).toFixed(1)} % off, ${a.state.crossed} crossed`);
    await p.evaluate(() => (designer.on.does('Walk'), designer.on.wind(5), designer.on.wet(0.6)));
    await pictures(24);
    a = await now();
    say((await works()) === 'nedo' && sits(a), `NeDO: also in a walk, wet and in the wind: ${(100 * a.state.off).toFixed(1)} % off, ${a.state.crossed} crossed`);
    await shot('walk');
    await p.evaluate(() => (designer.on.wind(0), designer.on.wet(0), designer.on.does('Relaxed'), designer.on.wear('bodycon_dress')));
    await settled(0, 90000);
    say(await takes('nedo'), 'NeDO: goes on with other clothes');
    await p.evaluate(() => designer.on.tight(5));
    await pictures(16);
    a = await now();
    await shot('tight');
    say(sits(a), `NeDO: the bodycon dress sits, tighter too: ${(100 * a.state.off).toFixed(1)} % off, ${a.state.crossed} crossed`);
    await p.evaluate(() => designer.wear.wardrobe.clothes.back(0.3));
    await pictures(2);
    say((await works()) !== 'nedo', 'NeDO: hands over while the clothes are straightened');
    say(await takes('nedo'), 'NeDO: and takes them again');
    await p.evaluate(() => void designer.on.wear('tshirt_trousers'));
    await settled(0, 90000);
    say(await takes('nedo'), 'NeDO: takes clothes with sleeves too');
    await p.evaluate(() => designer.on.does('Walk'));
    await pictures(20);
    a = await now();
    say(a.state.off < 1 && !a.state.through && (await works()) === 'nedo', `NeDO: and keeps them in the walk: ${(100 * a.state.off).toFixed(1)} % off, ${a.state.crossed} crossed`);
    // two losses in a short time, as when an arm goes into the body
    for (let k = 0; k < 2; k++) {
      await takes('nedo');
      await p.evaluate(() => void (designer.wear.wardrobe.clothes.state.lost = true));
      await pictures(3);
    }
    await p.waitForTimeout(1500);
    await p.locator('#more').click();
    const left = await p.evaluate(() => [designer.wear.wardrobe.left, designer.wear.wardrobe.works, document.querySelector('#solver-now').textContent]);
    say(left[0] && left[1] !== 'nedo' && /twice/.test(left[2]), 'NeDO: lets go of clothes it lost twice, and the menu says so');
    await p.locator('#more').click();
    await p.evaluate(() => (designer.on.does('Relaxed'), void designer.on.wear('dress')));
    await settled(0, 90000);
    say(await takes('nedo'), 'NeDO: and goes on with the next ones');
    await p.locator('#more').click();
    await p.locator('[data-solver=auto]').click();
    await pictures(3);
    say((await works()) !== 'nedo', 'NeDO: "Quick" ends it');
    await settled(500);
    say(sits(await now()), 'NeDO: and the clothes go on sitting');
    say(!wrong.length, `NeDO: no error${wrong.length ? `: ${wrong[0]}` : ''}`);
    await context.close();
  }
} catch (e) {
  say(false, String(e).slice(0, 400));
}
await browser.close();
server.close();
console.log(bad ? `${bad} wrong` : 'all checks passed');
process.exit(bad ? 1 : 0);
