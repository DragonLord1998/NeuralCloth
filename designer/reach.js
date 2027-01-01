// A hand that somebody takes and leads somewhere, and the arm that follows it. Everything here is reckoned as the chest sees it, in the numbers of the file: x to
// Alex's left, y up, z forward, metres. So a hand that was put somewhere goes along when Alex turns or walks.
//
// The elbow bends one way only, the upper arm turns about itself no further than a shoulder lets it, the collarbone goes up with a raised arm, and the back leans after a
// hand that is led out of reach. Of all places where the elbow may be, it goes where the arm keeps clear of the body and hangs most comfortably.
const ACROSS = 0.02, // metres between two slices of the body
  FIRM = 16, // how hard the hand follows, 1/s: it is there after about a quarter of a second
  FARTHEST = 0.45, // metres that it hurries after at most, so that no sleeve is torn along: some 2.6 m/s
  FASTEST = 3, // metres a second that it moves at most, for the sake of sleeves,
  HASTE = 60, // and metres a second each second that this changes
  TAKES = 0.3, // seconds until an arm is led altogether
  BACK = 1.1, // seconds on its way back to the pose
  BENDS = 2.55, // radians that an elbow bends at most
  GAP = 0.008, // metres between hand and body
  TWIST = [-1.5, 1.25], // radians that the upper arm turns about itself: outward, inward
  AROUND = 1.9; // radians that the elbow goes round to each side of where it likes to be

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const plus = (a, b, s = 1) => [a[0] + s * b[0], a[1] + s * b[1], a[2] + s * b[2]];
const size = (v) => Math.hypot(v[0], v[1], v[2]);
const unit = (v) => v.map((a) => a / Math.max(size(v), 1e-9));
const near = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const soft = (u) => ((u = near(u, 0, 1)), u * u * (3 - 2 * u));
const times = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]));
const back = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const turned = (m, v) => [0, 1, 2].map((i) => m[3 * i] * v[0] + m[3 * i + 1] * v[1] + m[3 * i + 2] * v[2]);
const upright = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1]; // about z
function about([x, y, z], a) {
  const s = Math.sin(a),
    c = Math.cos(a),
    k = 1 - c;
  return [c + k * x * x, k * x * y - s * z, k * x * z + s * y, k * x * y + s * z, c + k * y * y, k * y * z - s * x, k * x * z - s * y, k * y * z + s * x, c + k * z * z];
}
// the axis a turn goes round, and how far
function roundOf(m) {
  const w = [m[7] - m[5], m[2] - m[6], m[3] - m[1]],
    twice = size(w);
  return [twice > 1e-7 ? w.map((v) => v / twice) : [1, 0, 0], Math.atan2(twice, m[0] + m[4] + m[8] - 1)];
}
const between = (a, b, u) => {
  if (u >= 1) return b;
  const [axis, angle] = roundOf(times(back(a), b));
  return times(a, about(axis, angle * u));
};
// the turn whose first column is `along`, and whose second is as near to `hinge` as that allows
function frame(along, hinge) {
  const x = unit(along),
    y = unit(plus(hinge, x, -dot(hinge, x))),
    z = cross(x, y);
  return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
}

export class Reach {
  // mesh: as readPerson gives it; at: { role: joint }
  constructor(mesh, at) {
    const { places, up, points, bones, weights } = mesh;
    Object.assign(this, { at, arms: {}, place: (j) => [places[3 * j], places[3 * j + 1], places[3 * j + 2]] });
    this.sides = ['l', 'r'].filter((s) => [`collar_${s}`, `upper_arm_${s}`, `forearm_${s}`, `hand_${s}`, `middle_3_${s}`].every((r) => at[r] >= 0));
    const part = (j) => {
      for (const s of ['l', 'r']) for (const r of ['hand', 'forearm', 'upper_arm', 'collar']) for (let k = j; k >= 0; k = up[k]) if (k === at[`${r}_${s}`]) return `${r}_${s}`;
      return '';
    };
    const parts = Array.from(up, (_, j) => part(j)),
      heap = new Map(),
      wide = {};
    // The body in slices across every bone, and how thick the arms are
    for (let i = 0; i < points.length / 3; i++) {
      let j = bones[4 * i],
        most = weights[4 * i];
      for (let k = 1; k < 4; k++) if (weights[4 * i + k] > most) [j, most] = [bones[4 * i + k], weights[4 * i + k]];
      const p = [points[3 * i], points[3 * i + 1], points[3 * i + 2]],
        its = parts[j];
      if (its && !its.startsWith('collar')) {
        const [from, to] = its.startsWith('hand') ? [`hand_${its.at(-1)}`, `middle_3_${its.at(-1)}`] : its.startsWith('fore') ? [its, `hand_${its.at(-1)}`] : [its, `forearm_${its.at(-1)}`],
          a = this.place(at[from]),
          w = unit(plus(this.place(at[to]), a, -1)),
          d = plus(p, a, -1),
          r = Math.sqrt(Math.max(0, dot(d, d) - dot(d, w) ** 2));
        (wide[its] ||= []).push(r);
        continue;
      }
      if (its) j = at.chest;
      if (!heap.has(j)) heap.set(j, []);
      heap.get(j).push(p);
    }
    this.thick = Object.fromEntries(Object.entries(wide).map(([k, r]) => [k, r.sort((a, b) => a - b)[Math.floor(r.length * (k.startsWith('hand') ? 0.5 : 0.7))]]));
    this.body = [];
    for (const [bone, all] of heap) {
      if (all.length < 40) continue; // eyes
      const low = all.reduce((v, p) => Math.min(v, p[1]), Infinity),
        high = all.reduce((v, p) => Math.max(v, p[1]), -Infinity),
        slices = [];
      for (let y = low; y <= high + ACROSS / 2; y += ACROSS) {
        const here = all.filter((p) => Math.abs(p[1] - y) < ACROSS);
        if (here.length < 4) {
          slices.push(slices.at(-1) || null);
          continue;
        }
        const [l, r, b, f] = [0, 2].flatMap((a) => [here.reduce((v, p) => Math.min(v, p[a]), Infinity), here.reduce((v, p) => Math.max(v, p[a]), -Infinity)]);
        slices.push([(l + r) / 2, (b + f) / 2, (r - l) / 2, (f - b) / 2]);
      }
      const first = slices.find(Boolean);
      if (first) this.body.push({ bone, low, high, slices: slices.map((s) => s || first) });
    }
  }

  get busy() {
    return Object.keys(this.arms).length > 0;
  }

  // the sides whose hand somebody holds now
  get held() {
    return Object.values(this.arms).filter((a) => a.how === 'held');
  }

  // how the back follows, for the pose: { bend, lean, turn }
  get leans() {
    const out = { bend: 0, lean: 0, turn: 0 };
    for (const { side, lean: a, way } of Object.values(this.arms)) {
      const m = side === 'l' ? 1 : -1;
      out.bend += a * (0.5 * Math.max(-0.2, way[2]) + 0.4 * Math.max(0, -way[1]));
      out.lean -= a * 0.24 * way[0];
      out.turn -= a * m * 0.35 * way[2];
    }
    return out;
  }

  // how deep a place of the body's own numbers is inside one of its parts, with r around it: [metres, the way out]
  #inside(part, p, r) {
    const { low, high, slices } = part;
    if (p[1] < low || p[1] > high) return null;
    const k = (p[1] - low) / ACROSS,
      a = slices[Math.min(slices.length - 1, Math.floor(k))],
      b = slices[Math.min(slices.length - 1, Math.floor(k) + 1)],
      u = k - Math.floor(k),
      s = [0, 1, 2, 3].map((q) => a[q] + u * (b[q] - a[q])),
      x = p[0] - s[0],
      z = p[2] - s[1],
      far = Math.hypot(x, z),
      share = Math.hypot(x / (s[2] + r), z / (s[3] + r));
    if (share >= 1) return null;
    return [far / Math.max(share, 1e-6) - far, far > 1e-6 ? [x / far, 0, z / far] : [0, 0, 1]];
  }

  // How deep it is in the deepest of all parts, and the way out, to which all say something: with the deepest alone the way would leap where two parts meet.
  // parts: [{ part, turn, by }] as `solve` makes them, from the chest's numbers to those of the part
  #deep(parts, p, r) {
    let most = 0,
      out = [0, 0, 0];
    for (const { part, turn, by } of parts) {
      const got = this.#inside(part, plus(turned(turn, p), by), r);
      if (!got) continue;
      most = Math.max(most, got[0]);
      out = plus(out, turned(back(turn), got[1]), got[0] ** 2);
    }
    return [most, unit(out)];
  }

  // Which hand a line of sight meets: from the eye, way 1 long, slack: metres that it may miss it. -> { side, at: the place on the hand, miss } or null. bones: J x 12
  find(bones, from, way, slack = 0) {
    let best = null;
    for (const side of this.sides) {
      const knots = ['hand', 'middle_1', 'middle_3'].map((r) => this.#now(bones, this.at[`${r}_${side}`]));
      knots[2] = plus(knots[2], plus(knots[2], knots[1], -1), 0.3); // to the tips
      for (let k = 0; k < 2; k++)
        for (let u = 0; u <= 1; u += 0.1) {
          const at = plus(knots[k], plus(knots[k + 1], knots[k], -1), u),
            deep = dot(plus(at, from, -1), way),
            miss = size(plus(at, plus(from, way, deep), -1));
          if (deep > 0 && (!best || miss < best.miss)) best = { side, at, miss, deep };
        }
    }
    if (!best || best.miss > 0.035 + slack) return null;
    // not through the body
    for (const part of this.body)
      for (let far = Math.max(0, best.deep - 0.8); far < best.deep - 0.05; far += 0.015)
        if (this.#inside(part, this.#file(bones, part.bone, plus(from, way, far)), 0)) return null;
    return best;
  }

  // how deep a place in the room is inside the body, in metres
  depth(bones, p) {
    return this.body.reduce((most, part) => Math.max(most, this.#inside(part, this.#file(bones, part.bone, p), 0)?.[0] || 0), 0);
  }

  #now(bones, j, p = this.place(j)) {
    return [0, 1, 2].map((r) => dot(bones.slice(12 * j + 4 * r, 12 * j + 4 * r + 3), p) + bones[12 * j + 4 * r + 3]);
  }

  // a place in the room in the numbers of the file, for somebody who sits on that bone
  #file(bones, j, p) {
    const d = [0, 1, 2].map((r) => p[r] - bones[12 * j + 4 * r + 3]);
    return [0, 1, 2].map((c) => d[0] * bones[12 * j + c] + d[1] * bones[12 * j + 4 + c] + d[2] * bones[12 * j + 8 + c]);
  }

  // somebody takes a hand at this place in the room
  take(side, at, bones) {
    const was = this.arms[side],
      hand = this.at[`hand_${side}`],
      grip = this.#file(bones, hand, at);
    this.arms[side] = { lean: 0, way: [0, 0, 1], u: 0, round: null, ...was, side, grip, how: 'held', to: at, eye: null, x: this.#file(bones, this.at.chest, at), v: [0, 0, 0], went: [0, 0, 0] };
  }

  // and leads it there; eye: where somebody looks from, so that a hand in front of the body comes towards them
  lead(side, to, eye) {
    const arm = this.arms[side];
    if (arm?.how === 'held') Object.assign(arm, { to, eye });
  }

  // lets go: it stays there
  lets(side) {
    const arm = this.arms[side];
    if (arm?.how === 'held') arm.how = 'put';
  }

  // the arms go back to what the pose says
  rest(side) {
    for (const arm of Object.values(this.arms)) if (!side || arm.side === side) if (arm.how !== 'back') Object.assign(arm, { how: 'back', since: 0, start: arm.x, leant: arm.lean });
  }

  // bones: J x 12 as the pose alone has them; own: joint -> its turn, in which the arms are changed; room: more metres between arm and body, for thick clothes
  solve(dt, bones, own, room = 0) {
    const { at, place } = this,
      chest = at.chest,
      R = (j) => [0, 1, 2].flatMap((r) => [...bones.slice(12 * j + 4 * r, 12 * j + 4 * r + 3)]),
      parts = this.body.map((part) => {
        // from the chest's numbers into the room and from there into those of the part
        const j = part.bone,
          B = back(R(j)),
          d = [0, 1, 2].map((r) => bones[12 * chest + 4 * r + 3] - bones[12 * j + 4 * r + 3]);
        return { part, turn: times(B, R(chest)), by: turned(B, d) };
      });
    for (const arm of Object.values(this.arms)) {
      const s = arm.side,
        m = s === 'l' ? 1 : -1,
        J = Object.fromEntries(['collar', 'upper_arm', 'forearm', 'hand'].map((r) => [r, at[`${r}_${s}`]])),
        P = Object.fromEntries(Object.entries(J).map(([r, j]) => [r, place(j)])),
        posed = (j, p) => this.#file(bones, chest, this.#now(bones, j, p)),
        same = [1, 0, 0, 0, 1, 0, 0, 0, 1],
        handOwn = own.get(J.hand) || same,
        palm = plus(P.hand, turned(handOwn, plus(arm.grip, P.hand, -1))), // where it is held, if only the wrist were turned
        L1 = size(plus(P.forearm, P.upper_arm, -1)),
        L2 = size(plus(palm, P.forearm, -1)),
        most = 0.995 * (L1 + L2),
        least = Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(BENDS)),
        thick = { upper: this.thick[`upper_arm_${s}`] + room, fore: this.thick[`forearm_${s}`] + room, hand: this.thick[`hand_${s}`] + GAP + room / 2 };

      // ---- where the hand shall be ----
      const poseHand = posed(J.hand, arm.grip);
      let goal = arm.x,
        share = 1;
      if (arm.how === 'held') {
        goal = this.#file(bones, chest, arm.to);
        arm.u = Math.min(1, arm.u + dt / TAKES);
      } else if (arm.how === 'back') {
        arm.since += dt;
        const u = arm.since / BACK;
        goal = plus(arm.start, plus(poseHand, arm.start, -1), soft(u));
        share = 1 - soft((u - 0.45) / 0.55);
        if (u >= 1) {
          delete this.arms[s];
          continue;
        }
      }
      // The collarbone goes up and forward with the arm
      const first = unit(plus(arm.x, P.upper_arm, -1)),
        high = Math.asin(near(first[1], -1, 1)),
        Rc = times(about([0, 1, 0], -m * 0.14 * Math.max(0, first[2]) * soft((size(plus(arm.x, P.upper_arm, -1)) / most - 0.7) / 0.3)), upright(m * 0.3 * soft((high + 0.5) / 1.9))),
        S = plus(P.collar, turned(Rc, plus(P.upper_arm, P.collar, -1)));

      // The back leans after a hand that is out of reach, and comes up again once it is not
      const wish = plus(goal, S, -1);
      if (arm.how === 'held') {
        const way = unit(wish),
          k = 1 - Math.exp(-dt * 8);
        arm.way = unit(plus(arm.way.map((v) => v * (1 - k)), way, k));
        arm.lean = near(arm.lean + dt * 7 * near(size(wish) - 0.985 * (L1 + L2), -0.2, 0.2), 0, 1);
      } else if (arm.how === 'back') arm.lean = arm.leant * (1 - soft(arm.since / BACK));

      const reachable = (p) => {
        let d = plus(p, S, -1);
        const far = size(d),
          // an arm goes back a little way only, and the less the higher it is
          behind = -most * (0.55 - 0.3 * near(d[1] / Math.max(far, 1e-6) + 0.6, 0, 1));
        if (d[2] < behind) d = [d[0], d[1], behind];
        const now = size(d);
        return plus(S, d, now > 1e-6 ? near(now, least, most) / now : 1);
      };
      // a place in the body comes out of it, towards whoever looks on while they lead the hand, otherwise to the front
      const open = (arm.how === 'held' && arm.eye && unit(plus(this.#file(bones, chest, arm.eye), goal, -1))) || [0, 0, 1],
        clear = (p) => {
          const deep = (far) => this.#deep(parts, plus(p, open, far), thick.hand)[0] > 0;
          if (!deep(0)) return p;
          let far = 0.02;
          while (deep(far) && far < 0.6) far += 0.02;
          let low = far - 0.02;
          for (let k = 0; k < 5; k++) deep((low + far) / 2) ? (low = (low + far) / 2) : (far = (low + far) / 2);
          return plus(p, open, far);
        };
      if (arm.how === 'held') goal = reachable(clear(reachable(goal)));
      else if (arm.how === 'back') goal = plus(goal, plus(clear(goal), goal, -1), share);

      // it follows, without a jerk
      let off = plus(arm.x, goal, -1);
      const far = size(off);
      if (far > FARTHEST) off = off.map((v) => (v * FARTHEST) / far);
      const e = Math.exp(-FIRM * dt),
        c = plus(arm.v, off, FIRM).map((v) => v * dt),
        was = arm.x;
      let x = plus(plus(arm.x, off, -1), plus(off, c), e);
      arm.v = plus(arm.v, c, -FIRM).map((v) => v * e);

      // ---- where the elbow is: on a circle around the line from shoulder to hand ----
      const elbow = (x, round) => {
        const d = plus(x, S, -1),
          l = near(size(d), least, most),
          a = unit(d),
          cosine = near((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), -1, 1),
          likes = [0.35 * m, -0.55, -0.75 + 0.9 * Math.max(0, a[1])], // down and back; out to the side when the hand is high
          p = unit(plus(likes, a, -dot(likes, a))),
          q = cross(a, p).map((v) => v * m),
          r = plus(p.map((v) => v * Math.cos(round)), q, Math.sin(round));
        return { a, p, q, r, at: plus(plus(S, a, cosine * L1), r, Math.sqrt(1 - cosine * cosine) * L1) };
      };
      const upperTurn = (k) => {
        const h = cross(k.a, k.r).map((v) => v * m); // the hinge of the elbow
        return [times(frame(plus(k.at, S, -1), h), back(frame(plus(P.forearm, P.upper_arm, -1), [0, 1, 0]))), h];
      };
      const costs = (round) => {
        const k = elbow(x, round),
          [T] = upperTurn(k),
          local = times(back(Rc), T),
          twist = 2 * Math.atan2(local[7] - local[5], 1 + local[0] + local[4] + local[8]),
          over = Math.max(0, twist - TWIST[1], TWIST[0] - twist);
        let sum = 0.4 * round * round + 0.3 * (round - (arm.round ?? 0)) ** 2 + 8 * over * over;
        const hit = (p, r) => (sum += 4000 * this.#deep(parts, p, r)[0] ** 2);
        for (const u of [0.6, 0.8, 1]) hit(plus(S, plus(k.at, S, -1), u), thick.upper * 0.8);
        for (const u of [0.25, 0.5, 0.75]) hit(plus(k.at, plus(x, k.at, -1), u), thick.fore);
        return sum;
      };
      // as the pose has it, to begin with
      const poseElbow = posed(J.forearm, P.forearm),
        roundNow = () => {
          const k = elbow(x, 0),
            d = plus(poseElbow, S, -1),
            side = [dot(d, k.p), dot(d, k.q)];
          return Math.hypot(...side) > 0.01 ? near(Math.atan2(side[1], side[0]), -AROUND, AROUND) : 0;
        };
      arm.round ??= roundNow();
      let best = 0,
        lowest = Infinity;
      for (let k = -8; k <= 8; k++) {
        const c = costs((k * AROUND) / 8);
        if (c < lowest) [lowest, best] = [c, (k * AROUND) / 8];
      }
      for (let step = AROUND / 16; step > 0.01; step /= 2)
        for (const q of [best - step, best + step]) {
          const c = Math.abs(q) <= AROUND ? costs(q) : Infinity;
          if (c < lowest) [lowest, best] = [c, q];
        }
      arm.round += (best - arm.round) * (1 - Math.exp(-dt * 10));

      // Whatever of hand and forearm is still in the body now pushes the hand out
      const tipOf = (f) => plus(place(at[`${f}_3_${s}`]), plus(place(at[`${f}_3_${s}`]), place(at[`${f}_2_${s}`]), -1), 0.8),
        tip = tipOf('middle'),
        restArm = frame(plus(palm, P.forearm, -1), [0, 1, 0]);
      // and never in a leap
      const calm = (x) => {
        if (dt < 1e-4) return x;
        let now = plus(x, was, -1).map((v) => v / dt);
        const more = plus(now, arm.went, -1),
          much = size(more);
        if (much > HASTE * dt) now = plus(arm.went, more, (HASTE * dt) / much);
        const fast = size(now);
        if (fast > FASTEST) now = now.map((v) => (v * FASTEST) / fast);
        return plus(was, now, dt);
      };
      let k, upper, fore, done = false;
      for (let t = 0; ; t++) {
        if (t === 10 || done) x = calm(x);
        x = reachable(x);
        k = elbow(x, arm.round);
        const [T, h] = upperTurn(k);
        upper = T;
        // Hanging, the back of the hand looks out to the side; raised, it looks up or back. Half of that turn is in the forearm, half in the wrist
        const f = unit(plus(x, k.at, -1)),
          roll = -m * (0.25 + 0.75 * soft((0.3 - f[1]) / 1.2)) * 0.5;
        fore = times(about(f, roll), times(frame(f, h), back(restArm)));
        arm.roll = about(f, roll);
        if (t === 10 || done) break;
        const turn = times(arm.roll, times(fore, handOwn)),
          onHand = (p) => plus(x, turned(turn, plus(p, arm.grip, -1)));
        let deepest = 0,
          way = null;
        for (const [p, r] of [[x, thick.hand], [onHand(P.hand), thick.hand], [onHand(tip), thick.hand * 0.8], ...(at[`thumb_3_${s}`] >= 0 ? [[onHand(tipOf('thumb')), thick.hand * 0.5]] : []), [plus(k.at, plus(x, k.at, -1), 0.25), thick.fore], [plus(k.at, plus(x, k.at, -1), 0.6), thick.fore]]) {
          const [deep, out] = this.#deep(parts, p, r);
          if (deep > deepest) [deepest, way] = [deep, out];
        }
        if (deepest < 1e-4) {
          done = true;
          continue;
        }
        // a little way in, straight out again; further in, rather to where there is room
        x = plus(x, unit(plus(way, open, near(deepest / 0.03, 0, 1))), deepest * share);
      }
      arm.x = x;
      if (dt > 1e-4) {
        // what held it back takes its speed as well
        arm.went = plus(x, was, -1).map((v) => v / dt);
        const l = size(arm.went),
          f = size(arm.v);
        if (f > l + 0.05) arm.v = arm.v.map((v) => (v * l) / f);
      }

      // ---- the turns of the joints ----
      const much = soft(arm.u) * share,
        put = (j, turn) => own.set(j, between(own.get(j) || same, turn, much));
      const handTurn = times(back(fore), times(arm.roll, times(fore, handOwn)));
      put(J.collar, Rc);
      put(J.upper_arm, times(back(Rc), upper));
      put(J.forearm, times(back(upper), fore));
      put(J.hand, handTurn);
    }
  }
}
