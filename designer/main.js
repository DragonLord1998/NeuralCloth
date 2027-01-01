// The cloth designer: one design, what may be done with it, and the picture. The parts come live from the other repos of the series.
import { Figure, MOVE_NAMES, POSE_NAMES } from './figure.js';
import { Panel, el } from './panel.js';
import { Room } from './room.js';
import { Wear } from './wear.js';

const $ = (q) => document.querySelector(q),
  canvas = $('#view'),
  deck = $('#deck'),
  menu = $('#menu'),
  notice = $('#notice'),
  FIRST = 'sundress';

const copy = (v) => JSON.parse(JSON.stringify(v));
// what somebody designs: which outfit, the look and the fit of every outfit that was changed, and what happens around it
let design = { wear: '', looks: {}, tight: {}, wind: 0, wet: 0, pose: 'Relaxed' };
const past = [],
  future = [];
let settled = copy(design),
  room,
  figure,
  wear,
  panel,
  asked = 0;

function say(title, text = '', brief = false) {
  notice.className = brief ? 'brief' : '';
  notice.replaceChildren(el('b', { textContent: title }), text && el('p', { textContent: text }));
  notice.hidden = !title;
  clearTimeout(say.timer);
  if (brief) say.timer = setTimeout(() => (notice.hidden = true), 2600);
}
const step = (share) => notice.style.setProperty('--done', `${Math.round(100 * share)}%`);

// ---- what the design says, on Alex ----
const lookOf = (d) => d.looks[d.wear] || {},
  made = (d) => JSON.stringify([d.wear, Object.entries(lookOf(d)).filter(([, l]) => l.fabric).map(([k, l]) => [k, l.fabric])]);
let worn = made(design);

async function show() {
  const mine = ++asked,
    d = copy(design),
    next = made(d);
  wear.blow(d.wind);
  if (Math.abs(wear.wet - d.wet) > 0.001) wear.soak(d.wet);
  if (figure.name !== d.pose) figure.does(d.pose);
  if (next === worn) {
    if (d.wear) await wear.redraw(lookOf(d));
    if (d.wear && wear.tight !== (d.tight[d.wear] || 0)) wear.tighten(d.tight[d.wear] || 0);
    return;
  }
  worn = next;
  const other = d.wear !== wear.id;
  if (d.wear) say(other ? 'Dressing Alex' : 'Cutting it from the new fabric', '', true);
  clearTimeout(say.timer);
  if (!other && d.wear) wear.redraw(lookOf(d)); // the new fabric is seen at once, and falls like it a moment later
  try {
    const on = await wear.wear(d.wear, lookOf(d), d.tight[d.wear] || 0);
    if (!on || mine !== asked) return on && show();
    say('');
    panel?.show();
  } catch (e) {
    console.error(e);
    worn = '';
    say('These clothes could not be loaded', 'Check the connection, then choose them again.', true);
  }
}

// ---- undo ----
function done() {
  if (JSON.stringify(settled) === JSON.stringify(design)) return;
  past.push(settled);
  if (past.length > 200) past.shift();
  future.length = 0;
  settled = copy(design);
  keep();
}
function go(from, to) {
  if (!from.length) return;
  to.push(settled);
  design = from.pop();
  settled = copy(design);
  keep();
  show();
  panel.show();
}
function keep() {
  $('#undo').disabled = !past.length;
  $('#redo').disabled = !future.length;
  try {
    localStorage.setItem('neuralcloth.design', JSON.stringify(settled));
  } catch {} // a browser that keeps nothing: then the design lives as long as the page
}
// a design from a file or from the last visit, as far as it makes sense here
function read(d) {
  const has = (id) => id === '' || wear.outfits.some((o) => o.id === id),
    colour = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c),
    number = (v, lo, hi) => Math.max(lo, Math.min(hi, +v || 0));
  if (!d || typeof d !== 'object' || !has(d.wear)) return null;
  const looks = {},
    tight = {};
  for (const [id, look] of Object.entries(d.looks || {}))
    if (id && has(id))
      looks[id] = Object.fromEntries(
        Object.entries(look || {}).map(([key, l]) => [
          key.slice(0, 40),
          {
            ...(l?.fabric in wear.fabrics && { fabric: l.fabric }),
            ...(colour(l?.colour) && { colour: l.colour }),
            ...(colour(l?.colour2) && { colour2: l.colour2 }),
            ...(['', 'stripes', 'flowers', 'leaves'].includes(l?.pattern) && { pattern: l.pattern }),
            ...(l?.size && { size: number(l.size, 1, 24) }),
          },
        ]),
      );
  for (const o of wear.outfits) if (d.tight?.[o.id]) tight[o.id] = number(d.tight[o.id], o.loosest, o.tightest);
  return { wear: d.wear, looks, tight, wind: number(d.wind, 0, 8), wet: number(d.wet, 0, 1), pose: [...POSE_NAMES, 'Walk'].includes(d.pose) ? d.pose : 'Relaxed' };
}

const on = {
  resized: () => layout(),
  done,
  wear(id) {
    if (id === design.wear) return;
    design.wear = id;
    done();
    panel.show();
    show();
  },
  change(key, part) {
    const look = (design.looks[design.wear] ||= {});
    look[key] = { ...look[key], ...part };
    const sliding = 'size' in part && Object.keys(part).length === 1;
    if ('fabric' in part || 'pattern' in part) done();
    show();
    if (!sliding && !(document.activeElement?.type === 'color')) panel.show();
  },
  tight(percent) {
    design.tight[design.wear] = percent;
    wear.tighten(percent);
  },
  wind(speed) {
    design.wind = speed;
    wear.blow(speed);
  },
  wet(much) {
    design.wet = much;
    wear.soak(much);
  },
  does(name) {
    if (name === 'Twirl') return figure.does(name);
    design.pose = name;
    figure.does(name);
    done();
    panel.show();
  },
};

// ---- where the panel stands, and how much of the picture is free ----
const askedFor = new URLSearchParams(location.search).get('ui'),
  root = document.documentElement;
function layout() {
  const W = innerWidth,
    H = innerHeight,
    phone = Math.min(W, H) < 600,
    side = W > H && (phone || W >= 860) ? 'right' : W >= 860 && H > 600 && !phone && W / H > 0.95 ? 'right' : 'bottom';
  root.dataset.ui = phone ? 'phone' : 'wide';
  root.dataset.side = side;
  root.dataset.touch = askedFor ? String(askedFor === 'touch') : String(matchMedia('(pointer: coarse)').matches);
  if (!room) return;
  const box = deck.hidden ? null : deck.getBoundingClientRect();
  goal = { left: 0, top: 48, right: box && side === 'right' ? W - box.left : 0, bottom: (box && side === 'bottom' ? H - box.top : 0) + 62 }; // and the buttons for the view
  root.style.setProperty('--below', `${goal.bottom - 62}px`);
  root.style.setProperty('--beside', `${goal.right}px`);
  if (!layout.once) ((layout.once = true), Object.assign(room.free, goal));
}
let goal = null;

// ---- the picture ----
let last = 0,
  wantsPhoto = null;
function draw(time) {
  requestAnimationFrame(draw);
  const dt = Math.min(0.1, (time - last) / 1000 || 0.016);
  last = time;
  if (goal) for (const k of Object.keys(goal)) room.free[k] += (goal[k] - room.free[k]) * (1 - Math.exp(-dt * 14));
  figure.step(dt, room.last?.eye);
  if (wear) wear.step(dt, room.time);
  room.draw(dt, wear ? wear.things : [figure.drawing], { tall: figure.tall, places: figure.places });
  if (wantsPhoto) {
    const got = wantsPhoto;
    wantsPhoto = null;
    canvas.toBlob(got, 'image/png');
  }
}

async function hand(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (root.dataset.touch === 'true' && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}

// ---- which solver moves the cloth: a matter of the device, not of the design ----
const SOLVER = 'neuralcloth.solver';
function solver(name) {
  wear.wardrobe.use(name);
  try {
    localStorage.setItem(SOLVER, name);
  } catch {}
  solverNow();
}
function solverNow() {
  const { setting, works, refused, worn, left } = wear.wardrobe,
    rides = works === 'nedo';
  for (const b of document.querySelectorAll('[data-solver]')) b.ariaPressed = String(b.dataset.solver === setting);
  const text = !worn
    ? 'Alex wears only the suit.'
    : setting === 'auto'
      ? 'The solver of this page moves the cloth. It runs on every device.'
      : left
        ? 'The quick solver moves the cloth. NeDO + DAT lost hold of these clothes twice, so it waits for the next ones.'
        : setting === 'nedo'
        ? rides
          ? 'A small neural network moves the cloth, and DAT keeps it from running through anything.'
          : refused
            ? 'NeDO does not work in this browser, so the quick solver goes on.'
            : 'NeDO is getting ready. The quick solver goes on until then.'
        : rides
          ? 'This device is fast enough for NeDO + DAT, so it moves the cloth.'
          : refused
            ? 'The quick solver moves the cloth, as this device is too slow for NeDO + DAT.'
            : 'The quick solver moves the cloth. NeDO + DAT takes over if this device is fast enough.';
  if ($('#solver-now').textContent !== text) $('#solver-now').textContent = text;
}

// ---- buttons ----
const VIEWS = {
  face: { far: 0.26, pitch: 0.02, yaw: 0.35 },
  top: { far: 0.52, pitch: 0.04, yaw: 0.35 },
  all: { far: 1, pitch: 0.07, yaw: 0.42 },
  back: { far: 1, pitch: 0.07, yaw: Math.PI - 0.3 },
};
function nearTo(name) {
  const v = VIEWS[name],
    head = figure.where('head')[1],
    y = { face: head + 0.06, top: head - 0.3 }[name];
  room.glide({ ...v, at: [0, y ? y - (figure.tall / 2 - 0.02) : 0, 0] });
  for (const b of $('#near').children) b.ariaPressed = String(b.dataset.near === name);
}
const away = () => {
  menu.hidden = true;
  $('#more').ariaExpanded = 'false';
};
function buttons() {
  $('#undo').onclick = () => go(past, future);
  $('#redo').onclick = () => go(future, past);
  $('#more').onclick = () => {
    menu.hidden = !menu.hidden;
    $('#more').ariaExpanded = String(!menu.hidden);
    solverNow();
  };
  for (const b of document.querySelectorAll('[data-solver]')) b.onclick = () => solver(b.dataset.solver);
  setInterval(() => menu.hidden || solverNow(), 400);
  for (const b of $('#near').children) b.onclick = () => nearTo(b.dataset.near);
  $('#photo').onclick = async () => {
    away();
    const blob = await new Promise((got) => (wantsPhoto = got));
    if (blob) hand(blob, 'alex.png');
  };
  $('#save').onclick = () => {
    away();
    hand(new Blob([JSON.stringify(design, null, 1)], { type: 'application/json' }), 'design.json');
  };
  $('#open').onclick = () => {
    away();
    $('#file').click();
  };
  $('#file').onchange = async () => {
    const file = $('#file').files[0];
    $('#file').value = '';
    if (!file) return;
    const d = read(await file.text().then(JSON.parse).catch(() => null));
    if (!d) return say('This file is not a design from the cloth designer', '', true);
    design = d;
    done();
    show();
    panel.show();
  };
  $('#again').onclick = () => {
    away();
    wear.wardrobe.clothes?.back(0.5);
  };
  $('#fresh').onclick = () => {
    away();
    delete design.looks[design.wear];
    delete design.tight[design.wear];
    Object.assign(design, { wind: 0, wet: 0 });
    done();
    show();
    panel.show();
  };
  addEventListener('pointerdown', (e) => !menu.hidden && !e.target.closest('#menu, #more') && away());
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return away();
    if (e.target.matches('input')) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z') (e.preventDefault(), e.shiftKey ? go(future, past) : go(past, future));
    else if (mod && e.key.toLowerCase() === 'y') (e.preventDefault(), go(future, past));
    else if (!mod && document.activeElement === canvas) {
      const way = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowUp: [0, 16], ArrowDown: [0, -16] }[e.key];
      if (way) (e.preventDefault(), room.turn(...way));
      if ('+='.includes(e.key)) room.closer(1.15);
      if (e.key === '-') room.closer(1 / 1.15);
    }
  });
}

// One finger or the mouse turns, two fingers come closer and move the picture, as in the character creator. Whoever begins on the clothes
// pulls at them, and whoever begins on a hand of Alex leads it
function hint(shown) {
  const had = 'neuralcloth.touched';
  try {
    if (!shown) localStorage.setItem(had, '1');
    else if (localStorage.getItem(had)) return;
  } catch {}
  $('#hint').hidden = !shown;
}
// what has just been done to a zip, a button or a belt
let gone = 0;
function does(text, stays = false) {
  clearTimeout(gone);
  $('#hint').hidden = true;
  Object.assign($('#does'), { textContent: text, hidden: !text });
  if (!stays) gone = setTimeout(() => ($('#does').hidden = true), 1400);
}
function hands() {
  const down = new Map();
  const REACH = { zip: 22, belt: 22, button: 18 }, // so many pixels a finger may miss them by
    TAP = [7, 450]; // what moves no further, and is over sooner, in ms
  let pull = null; // { id, at: the place of the fabric that is held, far: how far it is from the eye }, or only { id } until it is known whether there is fabric
  const led = new Map(); // finger -> the hand it leads: { side, deep: how far it is from the eye, from: where it began, far: how far it has gone, since }
  const clothes = () => wear?.wardrobe.clothes;
  const sight = (x, y) => {
    const box = canvas.getBoundingClientRect();
    return room.ray(x - box.left, y - box.top);
  };
  const along = (way) => way.reduce((s, v, i) => s + v * room.last.ahead[i], 0);
  // the hand of Alex under a finger that may miss it by so many pixels; not one that a finger has already
  const handAt = (x, y, pixels) => {
    if (!room.last || !figure) return null;
    const { from, way } = sight(x, y),
      found = figure.reach.find(figure.bones, from, way, pixels * room.last.pixel);
    return found && ![...led.values()].some((l) => l.side === found.side) ? { ...found, deep: found.deep * along(way) } : null;
  };
  const takeHand = (id, { side, at, deep }, x, y, since) => {
    const { from, way } = sight(x, y),
      to = from.map((v, i) => v + (deep / along(way)) * way[i]);
    figure.reach.take(side, at, figure.bones);
    led.set(id, { side, deep, miss: at.map((v, i) => v - to[i]), from: [x, y], far: 0, since });
    canvas.style.cursor = 'grabbing';
    hint(false);
  };
  const leadHand = (l, x, y) => {
    const { from, way } = sight(x, y);
    l.far = Math.max(l.far, Math.hypot(x - l.from[0], y - l.from[1]));
    if (l.far > 5) figure.reach.lead(l.side, from.map((v, i) => v + (l.deep / along(way)) * way[i] + l.miss[i]), from);
  };
  // it stays where it was led; a tap lets it sink back to the pose
  const letHand = (id, when = Infinity) => {
    const l = led.get(id);
    if (!l) return;
    led.delete(id);
    figure.reach.lets(l.side);
    if (l.far <= 5 && when - l.since < 400) figure.reach.rest(l.side);
    canvas.style.cursor = '';
  };
  const reach = (e) => {
    const { from, way } = sight(e.clientX, e.clientY),
      far = pull.deep / along(way);
    clothes()?.pulls(from.map((v, i) => v + far * way[i]));
  };
  // the slider, buckle or button under a finger. cloth: where it meets the fabric; what lies behind that is not in sight
  const fastener = (all, { from, way }, cloth) => {
    const { pixel } = room.last,
      deepOf = (at) => at.reduce((s, v, i) => s + (v - from[i]) * way[i], 0);
    let best = null,
      least = 1;
    for (const h of all) {
      const deep = deepOf(h.place);
      if (deep <= 0 || h.looks.reduce((s, v, i) => s + v * way[i], 0) > 0.15 || (cloth && deep > deepOf(cloth) + 0.06)) continue;
      const beside = Math.hypot(...h.place.map((v, i) => v - from[i] - deep * way[i])) / Math.max(REACH[h.kind] * pixel * deep, 0.011);
      if (beside < least) [least, best] = [beside, h];
    }
    return best;
  };
  const undo = (h) => {
    const worn = clothes(),
      undone = !worn.undone(h.of)[h.k];
    worn.undo(h.of, h.k, undone);
    does(undone ? 'Button undone' : 'Button done up');
    hint(false);
  };
  // the slider goes where the finger is along the zip, as she stands by now; the buckle to the right draws the belt in, to the left lets it out
  const work = (mine, x, y) => {
    const worn = clothes(),
      h = mine.holds;
    if (!worn) return;
    if (h.kind === 'belt') {
      worn.buckle(h.of, mine.was + (x - mine.from[0]) / 10);
      const v = Math.round(worn.buckled(h.of));
      return does(v ? `Belt ${Math.abs(v)} % ${v > 0 ? 'tighter' : 'looser'}` : 'Belt as sewn', true);
    }
    const { from, way } = sight(x, y),
      now = worn.opened(h.of);
    let least = Infinity,
      far = now;
    for (const q of h.path) {
      const d = q.place.map((v, i) => v - from[i]),
        deep = d.reduce((s, v, i) => s + v * way[i], 0),
        beside = Math.hypot(...d.map((v, i) => v - deep * way[i])) + 0.02 * Math.abs(q.far - now); // rather near to where it is than far away
      if (beside < least) [least, far] = [beside, q.far];
    }
    worn.open(h.of, far);
    does(far < 0.01 ? 'Zip closed' : far > 0.99 ? 'Zip open' : `Zip ${Math.round(100 * far)} % open`, true);
    if (mine.reads) return;
    mine.reads = true;
    worn
      .handles()
      .then((all) => (mine.holds = all.find((o) => o.kind === 'zip' && o.of === h.of) || h))
      .catch(() => {})
      .finally(() => (mine.reads = false));
  };
  const lets = () => {
    if (pull?.holds) does($('#does').textContent);
    clothes()?.lets();
    pull = null;
    canvas.style.cursor = '';
  };
  const take = async (e) => {
    const mine = (pull = { id: e.pointerId, from: [e.clientX, e.clientY], to: null, since: e.timeStamp }),
      { from, way } = sight(e.clientX, e.clientY),
      beside = handAt(e.clientX, e.clientY, 26), // no hand right there, but one next to it, if there is no fabric either
      worn = clothes(),
      [all, at] = await Promise.all([worn.handles().catch(() => []), worn.grab(from, way).catch(() => null)]),
      found = clothes() === worn && room.last ? fastener(all, { from, way }, at) : null;
    if (found?.kind === 'button') {
      if (mine.taps) undo(found); // the finger has gone already
      else mine.button = found;
    } else if (found && pull === mine) {
      worn.lets();
      Object.assign(mine, { holds: found, was: found.kind === 'belt' ? worn.buckled(found.of) : 0 });
      canvas.style.cursor = 'grabbing';
      hint(false);
      work(mine, ...(mine.to || mine.from));
      return;
    }
    if (!at && beside && pull === mine) {
      pull = null;
      takeHand(e.pointerId, beside, ...mine.from, e.timeStamp);
      if (mine.to) leadHand(led.get(e.pointerId), ...mine.to);
      return;
    }
    // there is no fabric: what the finger did meanwhile turns the picture, also if it has gone again by now
    if (!at && mine.to && down.size < 2) room.turn(mine.to[0] - mine.from[0], mine.to[1] - mine.from[1]);
    if (pull !== mine || clothes() !== worn) return worn.lets(); // the finger has gone meanwhile, or a second one has come
    if (!at) return void (pull = null);
    mine.deep = at.reduce((s, v, i) => s + (v - from[i]) * room.last.ahead[i], 0);
    if (mine.to) reach({ clientX: mine.to[0], clientY: mine.to[1] });
    canvas.style.cursor = 'grabbing';
    hint(false);
  };
  const pair = () => {
    const [a, b] = [...down.values()];
    return { gap: Math.hypot(a[0] - b[0], a[1] - b[1]), at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    down.set(e.pointerId, [e.clientX, e.clientY, e.button === 2 || e.shiftKey]);
    const turns = e.button === 2 || e.shiftKey,
      free = !turns && down.size === led.size + 1, // all other fingers lead a hand
      mine = free && handAt(e.clientX, e.clientY, e.pointerType === 'mouse' ? 2 : 10);
    if (mine) return takeHand(e.pointerId, mine, e.clientX, e.clientY, e.timeStamp);
    if (down.size > 1) {
      lets();
      for (const id of [...led.keys()]) letHand(id);
    } else if (!turns && room.last) {
      if (clothes()) return void take(e);
      const beside = handAt(e.clientX, e.clientY, 26);
      if (beside) takeHand(e.pointerId, beside, e.clientX, e.clientY, e.timeStamp);
    }
  };
  canvas.onpointermove = (e) => {
    const was = down.get(e.pointerId);
    if (!was) {
      // a mouse sees what there is to take
      if (e.pointerType === 'mouse') canvas.style.cursor = handAt(e.clientX, e.clientY, 2) ? 'grab' : '';
      return;
    }
    if (led.has(e.pointerId)) {
      down.set(e.pointerId, [e.clientX, e.clientY, was[2]]);
      return leadHand(led.get(e.pointerId), e.clientX, e.clientY);
    }
    if (pull?.id === e.pointerId) {
      down.set(e.pointerId, [e.clientX, e.clientY, was[2]]);
      if (pull.holds) return work(pull, e.clientX, e.clientY);
      if (Math.hypot(e.clientX - pull.from[0], e.clientY - pull.from[1]) > TAP[0]) pull.moved = true;
      if (!pull.deep) return void (pull.to = [e.clientX, e.clientY]); // in a moment it is known whether there is fabric; until then the picture waits
      return reach(e);
    }
    const before = down.size === 2 && pair();
    down.set(e.pointerId, [e.clientX, e.clientY, was[2]]);
    for (const b of $('#near').children) b.ariaPressed = 'false';
    if (before) {
      const now = pair();
      if (before.gap > 1) room.closer(now.gap / before.gap);
      room.slide(now.at[0] - before.at[0], now.at[1] - before.at[1]);
    } else if (down.size === 1) was[2] ? room.slide(e.clientX - was[0], e.clientY - was[1]) : room.turn(e.clientX - was[0], e.clientY - was[1]);
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    down.delete(e.pointerId);
    letHand(e.pointerId, e.timeStamp);
    if (pull?.id !== e.pointerId) return;
    if (!pull.moved && e.type === 'pointerup' && e.timeStamp - pull.since < TAP[1]) pull.button ? undo(pull.button) : (pull.taps = true);
    lets();
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.addEventListener('wheel', (e) => (e.preventDefault(), room.closer(Math.exp(-e.deltaY * (e.deltaMode ? 0.03 : 0.0012)))), { passive: false });
}

async function start() {
  layout();
  addEventListener('resize', layout);
  room = await Room.create(canvas);
  if (!room)
    return say(
      'This browser cannot show the fitting room',
      /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1
        ? 'It needs WebGPU: iOS or iPadOS 26 or later, in Safari.'
        : 'It needs WebGPU: a current Chrome, Edge, Safari or Firefox.',
    );
  room.device.lost.then((i) => i.reason !== 'destroyed' && say('The graphics card has stopped', 'Load the page again. Your design is kept.'));
  step(0.1);
  figure = await Figure.create(room.device, room.options);
  step(0.6);
  figure.step(0, null);
  requestAnimationFrame(draw);
  hands();
  const opened = await Wear.open(room, figure);
  step(0.8);
  wear = opened;
  figure.soften().catch((e) => console.warn('without soft flesh:', e.message)); // it comes when it is there, nobody waits for it
  let how = null;
  try {
    how = localStorage.getItem(SOLVER);
  } catch {}
  wear.wardrobe.use(['best', 'nedo', 'auto'].includes(how) ? how : 'best');
  let kept = null;
  try {
    kept = JSON.parse(localStorage.getItem('neuralcloth.design'));
  } catch {}
  design = read(kept) || { ...design, wear: new URLSearchParams(location.search).get('wear') || FIRST };
  if (!wear.outfits.some((o) => o.id === design.wear) && design.wear) design.wear = FIRST;
  settled = copy(design);
  panel = new Panel(deck, { wear, on, poses: POSE_NAMES, moves: MOVE_NAMES, now: () => ({ ...design, tight: design.tight[design.wear] || 0 }) });
  buttons();
  deck.hidden = false;
  layout();
  await show();
  say('');
  hint(true); // until they have pulled once
  window.designer = { room, figure, wear, panel, on, get design() { return design; }, nearTo }; // for the tests
}
start().catch((e) => {
  console.error(e);
  say('The fitting room could not be opened', 'Check the connection and load the page again.');
});
