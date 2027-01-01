// A hand that somebody leads, without a browser: does it get there, without a jerk, without going into the body, and does the arm go back to the pose?
// The repos NeuralShaders and NeuralCharacterEngine have to lie next to this one.
//
//   node tests/reach.mjs
import { readFile } from 'node:fs/promises';
import { readPerson } from '../../NeuralShaders/src/index.js';
import { Figure } from '../designer/figure.js';

let bad = 0;
const say = (ok, text) => {
  if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'NOT'} ${text}`);
};
const { mesh } = await readPerson('alex', async (at) => new Uint8Array(await readFile(new URL(at))).buffer);
const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const cm = (v) => `${(100 * v).toFixed(1)} cm`;

function alex(pose = 'Relaxed') {
  const f = Object.assign(new Figure(), { mesh, drawing: { pose() {}, eyes() {} } });
  f.know();
  f.does(pose);
  f.u = 1;
  f.step(0, null);
  return f;
}
// the place on the hand that is held, now
const held = (f, side) => {
  const j = 12 * f.at[`hand_${side}`],
    g = f.reach.arms[side].grip;
  return [0, 1, 2].map((r) => f.bones[j + 4 * r] * g[0] + f.bones[j + 4 * r + 1] * g[1] + f.bones[j + 4 * r + 2] * g[2] + f.bones[j + 4 * r + 3]);
};
// the points of hand and forearm, and how deep the deepest lies in the body as the slices have it
const ROLES = Object.fromEntries(Object.entries(mesh.extras.neural_character.roles).map(([r, n]) => [r, mesh.joints.indexOf(n)]));
const main = Array.from({ length: mesh.points.length / 3 }, (_, i) => {
  let best = 4 * i;
  for (let k = 1; k < 4; k++) if (mesh.weights[4 * i + k] > mesh.weights[best]) best = 4 * i + k;
  return mesh.bones[best];
});
const under = (j, top) => j >= 0 && (j === top || under(mesh.up[j], top));
const skin = Object.fromEntries(['l', 'r'].map((s) => [s, main.flatMap((j, i) => (i % 7 === 0 && under(j, ROLES[`forearm_${s}`]) ? [i] : []))]));
function deepest(f, side) {
  let most = 0;
  const b = f.bones;
  for (const i of skin[side]) {
    const j = 12 * main[i],
      p = [0, 1, 2].map((r) => b[j + 4 * r] * mesh.points[3 * i] + b[j + 4 * r + 1] * mesh.points[3 * i + 1] + b[j + 4 * r + 2] * mesh.points[3 * i + 2] + b[j + 4 * r + 3]);
    most = Math.max(most, f.reach.depth(b, p));
  }
  return most;
}
const bend = (f, side) => {
  const [s, e, h] = ['upper_arm', 'forearm', 'hand'].map((r) => f.where(`${r}_${side}`)),
    u = e.map((v, i) => v - s[i]),
    w = h.map((v, i) => v - e[i]);
  return Math.acos(Math.min(1, u.reduce((q, v, i) => q + v * w[i], 0) / Math.hypot(...u) / Math.hypot(...w)));
};

const eye = [0.5, 1, 4];
// where to lead the left hand (x is Alex's left), and whether an arm gets there
const PLACES = {
  'out to the side': [[0.65, 1.25, 0.1], true],
  'straight up': [[0.25, 1.85, 0.05], true],
  'in front of the belly': [[0.05, 1.0, 0.3], true],
  'to the other shoulder': [[-0.12, 1.3, 0.2], true],
  'to the chin': [[0.02, 1.42, 0.2], true],
  'into the chest': [[0.02, 1.15, 0], false],
  'into the head': [[0, 1.55, 0], false],
  'far in front': [[0.15, 1.2, 1.2], false],
  'far behind': [[0.2, 1.1, -1], false],
  'to the floor': [[0.4, 0, 0.5], false],
  'through the body to the other hip': [[-0.2, 0.9, 0.0], false],
};
for (const [name, [to, gets]] of Object.entries(PLACES)) {
  const f = alex(),
    DT = 1 / 60,
    from = f.where('middle_1_l');
  f.reach.take('l', from, f.bones);
  let fastest = 0,
    jerk = 0,
    deep = 0,
    lastSpeed = null,
    was = f.where('hand_l'),
    elbowWas = f.where('forearm_l');
  for (let k = 0; k < 150; k++) {
    const u = Math.min(1, k / 40);
    f.reach.lead('l', from.map((v, i) => v + u * (to[i] - v)), eye);
    f.step(DT, eye);
    const now = f.where('hand_l'),
      elbow = f.where('forearm_l'),
      speed = now.map((v, i) => (v - was[i]) / DT);
    fastest = Math.max(fastest, gap(now, was) / DT, gap(elbow, elbowWas) / DT);
    if (lastSpeed) jerk = Math.max(jerk, gap(speed, lastSpeed));
    [was, elbowWas, lastSpeed] = [now, elbow, speed];
    if (k % 5 === 0) deep = Math.max(deep, deepest(f, 'l'));
  }
  const off = gap(held(f, 'l'), to),
    still = deepest(f, 'l'),
    finite = f.bones.every(Number.isFinite);
  say(
    finite && (!gets || off < 0.02) && fastest < 4.5 && jerk < 1.5 && still < 0.015 && bend(f, 'l') < 2.7,
    `${name}: ${cm(off)} from the finger, at most ${fastest.toFixed(1)} m/s, ${jerk.toFixed(1)} m/s from picture to picture, ${cm(deep)} deep on the way, ${cm(still)} there, elbow ${Math.round((bend(f, 'l') * 180) / Math.PI)}°`,
  );
  // put there, it stays; a pose takes it back
  f.reach.lets('l');
  const put = f.where('hand_l');
  for (let k = 0; k < 60; k++) f.step(DT, eye);
  const stays = gap(put, f.where('hand_l'));
  f.does('Relaxed');
  let leap = 0,
    at = f.where('hand_l');
  deep = 0;
  for (let k = 0; k < 100; k++) {
    f.step(DT, eye);
    leap = Math.max(leap, gap(at, f.where('hand_l')) / DT);
    at = f.where('hand_l');
    if (k % 5 === 0) deep = Math.max(deep, deepest(f, 'l'));
  }
  const fresh = alex();
  say(stays < 0.03 && !f.reach.busy && gap(at, fresh.where('hand_l')) < 0.02 && leap < 4, `   stays (${cm(stays)}), and goes back: at most ${leap.toFixed(1)} m/s, ${cm(deep)} deep on the way`);
}
{
  const f = alex('Hands on hips');
  console.log('   for comparison, "Hands on hips" itself:', cm(deepest(f, 'l')), ', "Relaxed":', cm(deepest(alex(), 'l')));
  const t = performance.now();
  for (const s of ['l', 'r']) f.reach.take(s, f.where(`middle_1_${s}`), f.bones);
  for (let k = 0; k < 200; k++) f.step(1 / 60, eye);
  console.log(`   both arms: ${((performance.now() - t) / 200).toFixed(2)} ms a picture`);
}
{
  // what a finger finds
  const f = alex(),
    way = (to) => {
      const d = to.map((v, i) => v - eye[i]),
        l = Math.hypot(...d);
      return d.map((v) => v / l);
    };
  for (const s of ['l', 'r']) say(f.reach.find(f.bones, eye, way(f.where(`middle_1_${s}`)))?.side === s, `the ${s === 'l' ? 'left' : 'right'} hand is found`);
  say(!f.reach.find(f.bones, eye, way(f.where('chest'))), 'the chest is no hand');
  say(!f.reach.find(f.bones, [-4, 0.9, 0], [1, 0, 0]) || f.reach.find(f.bones, [-4, 0.9, 0], [1, 0, 0]).side === 'r', 'nor is one found through the body');
}
{
  // in a walk and a twirl a hand that was put somewhere goes along
  const f = alex('Walk');
  f.reach.take('r', f.where('middle_1_r'), f.bones);
  for (let k = 0; k < 60; k++) (f.reach.lead('r', [-0.3, 1.5, 0.35], eye), f.step(1 / 60, eye));
  f.reach.lets('r');
  const far = () => gap(f.where('hand_r'), f.where('chest')),
    a = far();
  f.does('Twirl');
  let most = 0;
  for (let k = 0; k < 120; k++) (f.step(1 / 60, eye), (most = Math.max(most, Math.abs(far() - a))));
  say(most < 0.03, `put somewhere, it goes along in a walk and a twirl: ${cm(most)}`);
}
console.log(bad ? `${bad} wrong` : 'all checks passed');
process.exit(bad ? 1 : 0);
