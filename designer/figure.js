// Alex: how they stand, walk, turn and look at whoever looks at them. Clothes hang the better the smoother this is, so one pose always flows into the next.
import { createCharacter, readPerson } from '../../NeuralShaders/src/index.js';
import { Reach } from './reach.js';

const TAU = 2 * Math.PI;
const BEHIND = 0.045; // seconds that the flesh is drawn behind the newest moment: so its worker has time
const OFTEN = 1 / 32; // and between two moments

const times = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]));
const turned = (m, v) => [0, 1, 2].map((i) => m[3 * i] * v[0] + m[3 * i + 1] * v[1] + m[3 * i + 2] * v[2]);
const about = {
  x: (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)],
  y: (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)],
  z: (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1],
};
const near = (v, most) => Math.max(-most, Math.min(most, v));
const bump = (p, at, wide) => Math.exp(-(((((p - at + 1.5) % 1) - 0.5) / wide) ** 2)); // once in every round

// The file has the arms stretched out. For each arm: lowered, swung forward, turned about its own length, elbow, forearm towards the body, hand.
// For each leg: forward, outward, knee, foot down. Radians; [left, right] or one number for both
const POSES = {
  Stand: { lower: 1.25, swing: 0.04, twist: 0.3, elbow: 0.26, inward: 0.2 },
  Relaxed: { lower: [1.26, 1.22], swing: [0.02, 0.1], twist: 0.35, elbow: [0.24, 0.44], inward: [0.22, 0.26], leg: [0.02, 0.1], out: [0.03, 0.1], knee: [0.02, 0.2], roll: 0.045, lean: -0.05, yaw: 0.05 },
  'Hands on hips': { lower: 0.77, swing: -0.45, twist: 1.14, elbow: 1.73, inward: -0.19, out: 0.06, hand: 0.59 },
  'Arms out': { lower: 0.03, elbow: 0.04 },
  'Arms up': { lower: -1.02, swing: 0.1, elbow: 0.24, collar: 0.24 },
  'One step': { lower: 1.22, swing: [-0.26, 0.3], twist: 0.2, elbow: [0.2, 0.42], inward: 0.16, leg: [0.42, -0.24], knee: [0.1, 0.16], foot: [-0.1, 0.34], yaw: -0.05 },
  'Bend down': { lower: 1.12, swing: 0.72, twist: 0.1, elbow: 0.22, bend: 0.95, leg: -0.02, knee: 0.12, foot: 0 },
};
// Hands that end up behind the body would go straight through it: on the way there and back the arms go this much further out, and are straighter
const AROUND = { 'Hands on hips': { lower: -0.28, elbow: -0.35, swing: -0.1 } };
export const POSE_NAMES = Object.keys(POSES);
export const MOVE_NAMES = ['Walk', 'Twirl'];
const EMPTY = { lower: 1.23, swing: 0, twist: 0, elbow: 0, inward: 0, hand: 0, collar: 0, leg: 0, out: 0, knee: 0, foot: 0, roll: 0, lean: 0, yaw: 0, bend: 0, nod: 0, side: 0, rise: 0 };
const PAIRS = ['lower', 'swing', 'twist', 'elbow', 'inward', 'hand', 'collar', 'leg', 'out', 'knee', 'foot'];
const full = (pose) =>
  Object.fromEntries(Object.entries({ ...EMPTY, ...pose }).map(([k, v]) => [k, PAIRS.includes(k) ? (Array.isArray(v) ? v : [v, v]) : v]));
const mixed = (a, b, u) =>
  Object.fromEntries(Object.keys(a).map((k) => [k, Array.isArray(a[k]) ? a[k].map((v, i) => v + (b[k][i] - v) * u) : a[k] + (b[k] - a[k]) * u]));

// p: how much of a round of two steps is over. The left heel comes down at 0
function walking(p) {
  const leg = (p) => {
    const forward = 0.1 + 0.33 * Math.cos(TAU * (p - 0.94)),
      knee = 0.08 + 0.2 * bump(p, 0.13, 0.08) + 0.95 * bump(p, 0.72, 0.1),
      down = bump(p, 0.27, 0.2); // the sole lies flat
    return [forward, knee, (forward - knee) * Math.min(1, down * 1.3) + 0.32 * bump(p, 0.6, 0.08) - 0.12 * bump(p, 0.95, 0.07)];
  };
  const l = leg(p),
    r = leg((p + 0.5) % 1),
    c = Math.cos(TAU * p);
  return full({
    leg: [l[0], r[0]],
    knee: [l[1], r[1]],
    foot: [l[2], r[2]],
    lower: 1.24,
    swing: [-0.3 * c, 0.3 * c],
    twist: 0.25,
    inward: 0.18,
    elbow: [0.3 - 0.14 * c, 0.3 + 0.14 * c],
    yaw: 0.09 * c,
    roll: 0.05 * Math.sin(TAU * p),
    side: 0.016 * Math.sin(TAU * p),
  });
}

export class Figure {
  // file: the bytes of alex.glb, which the wardrobe wants to see as well
  static async create(device, options) {
    const bytes = async (at) => {
      const r = await fetch(at);
      if (!r.ok) throw Error(`${new URL(at).pathname.split('/').pop()} could not be loaded`);
      return r.arrayBuffer();
    };
    // what Alex is made of is said in NeuralShaders, for every page of the series
    const { mesh, file } = await readPerson('alex', bytes),
      drawing = await createCharacter(device, options, mesh),
      it = Object.assign(new Figure(), { file, mesh, drawing });
    it.know();
    return it;
  }

  know() {
    const { joints, extras, places, points } = this.mesh,
      roles = extras.neural_character.roles;
    this.at = Object.fromEntries(Object.entries(roles).map(([role, name]) => [role, joints.indexOf(name)]));
    this.place = (j) => [places[3 * j], places[3 * j + 1], places[3 * j + 2]];
    let top = 0;
    for (let i = 1; i < points.length; i += 3) top = Math.max(top, points[i]);
    Object.assign(this, { tall: top, pose: full(POSES.Relaxed), from: null, to: full(POSES.Relaxed), u: 1, name: 'Relaxed', walk: 0, stride: 0, spin: null, facing: 0, time: 0, room: 0, wide: 0 });
    this.reach = new Reach(this.mesh, this.at);
    this.looks = { eye_l: [0, 0], eye_r: [0, 0], head: [0, 0] };
    this.soles = ['l', 'r'].flatMap((s) => {
      const a = this.place(this.at[`foot_${s}`]),
        b = this.place(this.at[`toes_${s}`]);
      return [
        [this.at[`foot_${s}`], [a[0], 0, a[2] - 0.05]],
        [this.at[`foot_${s}`], [b[0], 0, b[2]]],
        [this.at[`toes_${s}`], [b[0], 0, b[2] + 0.05]],
      ];
    });
  }

  // Flesh that hangs, swings and gives way to arms, hands and tight clothes. Without NeuralBody beside this folder Alex is as firm as the file has them
  async soften() {
    const { createFlesh } = await import('../../NeuralBody/js/flesh.js');
    const { points, normals, faces, joints } = this.mesh;
    this.flesh = await createFlesh({ character: new URL('../../NeuralBody/flesh/alex.flesh', import.meta.url), points, normals, faces, names: joints });
  }

  // one of POSE_NAMES or 'Walk'; 'Twirl' happens once, whatever else they do
  does(name) {
    if (name === 'Twirl') return void (this.spin ||= { since: 0, from: this.facing, slow: this.room > 0 });
    this.around = AROUND[name] ? { ...AROUND[name], there: true } : AROUND[this.name];
    this.reach.rest(); // arms that somebody put somewhere go along with the new pose
    this.name = name;
    this.from = this.pose;
    this.u = 0;
    this.to = name === 'Walk' ? null : full(POSES[name] || POSES.Relaxed);
  }

  get still() {
    return !this.reach.busy && this.u >= 1 && this.to && !this.spin;
  }

  step(dt, eye) {
    this.time += dt;
    if (!this.to) this.walk = (this.walk + dt * 0.86) % 1;
    const goal = this.to || walking(this.walk);
    this.u = Math.min(1, this.u + dt / 1.1);
    const u = this.u * this.u * (3 - 2 * this.u);
    this.pose = u < 1 ? mixed(this.from, goal, u) : goal;
    if (u < 1 && this.around) {
      const far = Math.sin(Math.PI * (this.around.there ? u : 1 - u) ** 2);
      for (const k of ['lower', 'elbow', 'swing']) this.pose[k] = this.pose[k].map((v) => v + far * this.around[k]);
    }
    // under a jacket there is less room between arm and body: so many radians the lowered arms hang further out
    this.wide += near(this.room - this.wide, dt * 0.2);
    if (this.wide) this.pose = { ...this.pose, lower: this.pose.lower.map((v) => v - this.wide * Math.max(0, Math.min(1, v))) };
    let open = 0;
    if (this.spin) {
      // In two fast rounds a jacket stays behind the body by up to 30 cm and gets caught in what is under it. So whoever wears one turns round once, calmly
      const [rounds, long] = this.spin.slow ? [1, 3.4] : [2, 2.6],
        s = Math.min(1, (this.spin.since += dt) / long);
      this.facing = this.spin.from + TAU * rounds * (s - Math.sin(TAU * s) / TAU); // soft at both ends
      open = Math.sin(Math.PI * s) ** 2;
      if (s === 1) (this.facing = this.spin.from), (this.spin = null);
    }
    const breath = 0.006 * Math.sin(1.5 * this.time);
    this.bones = this.stand(open ? mixed(this.pose, { ...this.pose, lower: this.pose.lower.map((v) => Math.min(v, 0.75)) }, open) : this.pose, breath, eye, dt);
    this.drawing.pose(this.bones);
    this.softly();
    this.drawing.eyes({ blink: true });
  }

  softly() {
    const { flesh, time } = this;
    if (!flesh) return;
    if (!(time - this.told < OFTEN)) {
      this.told = time;
      flesh.moment({ time, bones: this.bones.slice(), air: 0.25 + 0.25 * Math.sin(1.5 * time), arms: true });
    }
    const skin = flesh.at(time - BEHIND);
    if (skin) this.drawing.offset((this.by = skin.offset), skin.normals);
  }

  // the bones, J x 12, with the lower foot on the podium
  stand(p, breath, eye, dt) {
    const { reach } = this;
    let after = 0;
    if (reach.busy) {
      const { bend, lean, turn } = reach.leans;
      p = { ...p, bend: p.bend + bend, lean: p.lean + lean };
      after = turn;
    }
    const { up } = this.mesh,
      many = up.length,
      turn = new Array(many),
      at = new Array(many),
      own = new Map(),
      { x, y, z } = about,
      set = (role, ...turns) => this.at[role] >= 0 && own.set(this.at[role], turns.reduce(times));
    this.gaze(reach.held[0]?.to || eye); // whoever takes their hand is looked at there
    const { head, eye_l, eye_r } = this.looks;
    set('hips', y(this.facing + p.yaw), x(p.bend * 0.55), z(p.roll));
    set('spine', x(p.bend * 0.25 + breath), z(-p.roll * 0.8 + p.lean), y(-p.yaw));
    set('chest', x(p.bend * 0.18 - breath), z(-p.roll * 0.4), y(-p.yaw * 0.8 + after));
    set('neck', y(head[0] * 0.4), x(head[1] * 0.4 - p.bend * 0.15 + p.nod));
    set('head', y(head[0] * 0.6), x(head[1] * 0.6 - p.bend * 0.1), z(-p.lean * 0.6));
    set('eye_l', y(eye_l[0]), x(eye_l[1]));
    set('eye_r', y(eye_r[0]), x(eye_r[1]));
    for (const [i, s, m] of [[0, 'l', 1], [1, 'r', -1]]) {
      set(`collar_${s}`, z(m * p.collar[i]));
      set(`upper_arm_${s}`, x(-p.swing[i]), z(-m * p.lower[i]), x(p.twist[i]));
      set(`forearm_${s}`, z(-m * p.inward[i]), y(-m * p.elbow[i]));
      set(`hand_${s}`, z(-m * p.hand[i]));
      set(`thigh_${s}`, x(-p.leg[i] - p.bend * 0.55), z(m * p.out[i] - p.roll));
      set(`shin_${s}`, x(p.knee[i]));
      set(`foot_${s}`, x(p.foot[i] || p.leg[i] - p.knee[i]), z(-m * p.out[i]));
      for (const f of ['index', 'middle', 'ring', 'little']) for (const k of [1, 2, 3]) set(`${f}_${k}_${s}`, z(-m * (0.12 + 0.05 * k)));
    }
    const settle = (j) => {
      if (turn[j]) return;
      const a = up[j],
        me = own.get(j) || [1, 0, 0, 0, 1, 0, 0, 0, 1];
      if (a < 0) return void ([turn[j], at[j]] = [me, this.place(j)]);
      settle(a);
      const d = turned(turn[a], this.place(j).map((v, k) => v - this.place(a)[k]));
      turn[j] = times(turn[a], me);
      at[j] = at[a].map((v, k) => v + d[k]);
    };
    const out = new Float32Array(12 * many);
    const lay = (j) => {
      settle(j);
      const back = turned(turn[j], this.place(j));
      for (let r = 0; r < 3; r++) out.set([...turn[j].slice(3 * r, 3 * r + 3), at[j][r] - back[r]], 12 * j + 4 * r);
    };
    for (let j = 0; j < many; j++) lay(j);
    const low = Math.min(...this.soles.map(([j, q]) => out[12 * j + 4] * q[0] + out[12 * j + 5] * q[1] + out[12 * j + 6] * q[2] + out[12 * j + 7])),
      hips = this.at.hips,
      place = (r) => out[12 * hips + 4 * r] * this.place(hips)[0] + out[12 * hips + 4 * r + 1] * this.place(hips)[1] + out[12 * hips + 4 * r + 2] * this.place(hips)[2] + out[12 * hips + 4 * r + 3];
    const by = [p.side * Math.cos(this.facing) - place(0), -low, -p.side * Math.sin(this.facing) - place(2)];
    for (let j = 0; j < many; j++) for (let r = 0; r < 3; r++) out[12 * j + 4 * r + 3] += by[r];
    if (reach.busy) {
      reach.solve(dt, out, own, this.room * 0.06);
      const moved = new Set(reach.sides.map((s) => this.at[`collar_${s}`]));
      for (let j = 0; j < many; j++) if (moved.has(j) || moved.has(up[j])) moved.add(j), (turn[j] = null);
      for (const j of moved) {
        lay(j);
        for (let r = 0; r < 3; r++) out[12 * j + 4 * r + 3] += by[r];
      }
    }
    return out;
  }

  // head and eyes turn towards whoever looks on, as far as is comfortable
  gaze(eye) {
    if (!eye || !this.bones) return;
    const j = 12 * this.at.chest,
      b = this.bones,
      to = this.where('head').map((v, a) => eye[a] - v),
      [x, y, z] = [0, 1, 2].map((a) => b[j + a] * to[0] + b[j + 4 + a] * to[1] + b[j + 8 + a] * to[2]),
      side = Math.atan2(x, z),
      high = -Math.atan2(y, Math.hypot(x, z)),
      sees = Math.abs(side) < 1.5 && !this.spin,
      goal = { head: sees ? [near(side, 0.5) * 0.7, near(high, 0.3) * 0.5] : [0, 0] };
    goal.eye_l = goal.eye_r = sees ? [near(side - this.looks.head[0], 0.4), near(high - this.looks.head[1], 0.2)] : [0, 0];
    for (const [k, to] of Object.entries(goal)) this.looks[k] = this.looks[k].map((v, i) => v + (to[i] - v) * (k === 'head' ? 0.05 : 0.2));
  }

  // where a joint is now
  where(role) {
    const j = this.at[role],
      p = this.place(j),
      b = this.bones;
    return [0, 1, 2].map((r) => b[12 * j + 4 * r] * p[0] + b[12 * j + 4 * r + 1] * p[1] + b[12 * j + 4 * r + 2] * p[2] + b[12 * j + 4 * r + 3]);
  }

  get places() {
    return ['head', 'hand_l', 'hand_r', 'foot_l', 'foot_r'].map((role) => this.where(role));
  }
}
