// Clothes on the graphics card, for a page without a server. What they are made of comes from Python: neuralcloth/prepare.py.
//
//   import { createClothes, readPrepared } from './clothes.js';
//   const clothes = await createClothes(device, readPrepared(await (await fetch('tshirt.cloth')).arrayBuffer()));
//   clothes.step(encoder, { bones, offset }, dt);   // bones: J x 12, rows of 3 x 4, as Character.matrices gives them; offset: n x 3, metres.
//                                                   // Each a Float32Array, or a GPUBuffer that is used as it is
//   clothes.drawn                                   // { buffer, offset, size }: place and direction of every point, 24 bytes each, to draw from
//   clothes.dents                                   // the same for the skin: n x 3, how far the clothes press it in; add it to the offset
//   clothes.wet, clothes.pressure                   // the same: how wet each point of the fabric is, how hard each point of the skin is pressed
//   await clothes.ride({ within: 8 }); clothes.walk()   // NeDO moves the fabric from now on whenever it can, see nedo.js, if one picture takes it no more than 8 ms; and no longer
//   clothes.faces, clothes.parts, clothes.home, clothes.hidden     // what does not change
import { clothesCode } from './clothes.wgsl.js';
import { createFolds } from './folds.js';
import { looksOf, readPrepared, slowly } from './packet.js';

export { readPrepared };

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const FRAME = 736,
  PULLS = 120, // newtons a metre between a finger and the fabric it holds
  FARTHEST = 0.22, // metres that it can pull at most
  SLOT = 768; // bytes of a set of numbers for the shaders, and between two of them
const THINGS = 8; // boxes of a room that are looked at in one picture, those next to the hips
const BOXES = 4096;
const AIR = 32; // knots of the grid of air to each side; it repeats, so it is as large as the space that clothes take up: 2.9 m
const STEPS = 16; // at most in one picture
const LEGS = 12; // pieces of its way in one step, at most
const SETTLES = [0.5, 30]; // seconds after clothes were put on, went back or leapt, until NeDO goes on with them; four times as long whenever they got lost with it, at most so long
const LOOKS = 16; // how often they can look in one piece whether somebody has to wait

// for every one of n things the places in which it occurs -> where its row begins, and the rows
function rows(n, ids, what = (k) => k) {
  const start = new Uint32Array(n + 1);
  for (const i of ids) start[i + 1]++;
  for (let i = 0; i < n; i++) start[i + 1] += start[i];
  const next = start.slice(0, n),
    of = new Uint32Array(ids.length);
  ids.forEach((i, k) => (of[next[i]++] = what(k)));
  return [start, of];
}

// points that pull on each other get different colours -> the points in the order of their colours, and [first, how many] of each.
// The card works colour by colour, and each costs about the same however many points it has: the fewer the better
function* colours(n, groups) {
  const sets = Array.from({ length: n }, () => new Set());
  for (const [ids, size] of groups)
    for (let k = 0; k < ids.length; k += size) {
      for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) if (ids[k + a] !== ids[k + b]) sets[ids[k + a]].add(ids[k + b]);
      if (k % (500 * size) === 0) yield;
    }
  const near = sets.map((s) => [...s]);
  yield;
  let colour = new Int32Array(n).fill(-1),
    many = 0;
  for (const i of Uint32Array.from({ length: n }, (_, i) => i).sort((a, b) => near[b].length - near[a].length)) {
    const taken = new Set(near[i].map((j) => colour[j]));
    let c = 0;
    while (taken.has(c)) c++;
    colour[i] = c;
    many = Math.max(many, c + 1);
  }
  for (;;) {
    yield;
    const better = many > 2 && (yield* fewer(near, colour, many - 1));
    if (!better) break;
    colour = better;
    many--;
  }
  const order = [],
    turns = [];
  for (let c = 0; c < many; c++) {
    const start = order.length;
    for (let i = 0; i < n; i++) if (colour[i] === c) order.push(i);
    turns.push([start, order.length - start]);
  }
  return [Uint32Array.from(order), turns];
}

// the same with so many colours, or null if that is not found soon. One point after the other that has a neighbour of its own colour takes the colour
// that is best for it, and does not go back to the old one for a while. Among equals the last one is taken: with the first it goes round in circles
function* fewer(near, old, many, tries = 2000) {
  const n = near.length,
    colour = old.map((c, i) => (c < many ? c : i % many)),
    has = new Uint8Array(n * many), // how many neighbours of each colour
    until = new Uint32Array(n * many);
  near.forEach((list, i) => list.forEach((j) => has[i * many + colour[j]]++));
  const wrong = new Set();
  const look = (i) => (has[i * many + colour[i]] ? wrong.add(i) : wrong.delete(i));
  for (let i = 0; i < n; i++) look(i);
  for (let k = 1; wrong.size; k++) {
    if (k > tries) return null;
    if (k % 50 === 0) yield;
    let best = Infinity,
      who = -1,
      to = 0;
    for (const i of wrong)
      for (let c = 0; c < many; c++) {
        const more = has[i * many + c] - has[i * many + colour[i]];
        if (c !== colour[i] && more <= best && until[i * many + c] < k) [best, who, to] = [more, i, c];
      }
    if (who < 0) continue;
    const was = colour[who];
    until[who * many + was] = k + 8 + ((7 * k) % 11);
    colour[who] = to;
    for (const j of near[who]) {
      has[j * many + was]--;
      has[j * many + to]++;
      look(j);
    }
    look(who);
  }
  return colour;
}

const length = (a, i) => Math.hypot(a[3 * i], a[3 * i + 1], a[3 * i + 2]);

// one row of a bone's matrix times a place
const dot4 = (m, o, a, i) => m[o] * a[i] + m[o + 1] * a[i + 1] + m[o + 2] * a[i + 2] + m[o + 3];

// the matrix that takes a bone from where it was to where it is now
function carried(was, now) {
  const out = [];
  for (let r = 0; r < 3; r++) {
    const row = [0, 1, 2].map((c) => [0, 1, 2].reduce((s, k) => s + now[4 * r + k] * was[4 * c + k], 0));
    out.push(...row, now[4 * r + 3] - row[0] * was[3] - row[1] * was[7] - row[2] * was[11]);
  }
  return out;
}

// the first, second, ... of `many` equal pieces of such a movement, less the place itself, so that it says how far a place goes. at: the middle it turns around
function pieceOf(move, at, piece, many) {
  const R = (r, c) => move[4 * r + c],
    w = [R(2, 1) - R(1, 2), R(0, 2) - R(2, 0), R(1, 0) - R(0, 1)],
    twice = Math.hypot(...w), // the sine of the angle, times two
    angle = Math.atan2(twice, R(0, 0) + R(1, 1) + R(2, 2) - 1) / many,
    [x, y, z] = w.map((v) => v / Math.max(twice, 1e-9)),
    s = Math.sin(angle),
    k = 1 - Math.cos(angle),
    goes = [0, 1, 2].map((r) => dot4(move, 4 * r, at, 0) - at[r]),
    from = at.map((v, r) => v + (goes[r] * piece) / many),
    turn = [
      [-k * (y * y + z * z), k * x * y - s * z, k * x * z + s * y],
      [k * x * y + s * z, -k * (x * x + z * z), k * y * z - s * x],
      [k * x * z - s * y, k * y * z + s * x, -k * (x * x + y * y)],
    ];
  return turn.flatMap((row, r) => [...row, goes[r] / many - row[0] * from[0] - row[1] * from[1] - row[2] * from[2]]);
}
const only = (way) => [1, 0, 0, way[0], 0, 1, 0, way[1], 0, 0, 1, way[2]]; // a movement that turns nothing

// how much the places of the skin around every place count that fabric can press
function* shares(p, area, size, many) {
  const all = p.feels.length / p.under.length,
    out = new Float32Array(p.under.length * many),
    x = p.skin_start;
  for (let u = 0; u < p.under.length; u++) {
    const i = 3 * p.under[u];
    let sum = 1e-12;
    for (let k = 0; k < many; k++) {
      if (p.feels_off[u * all + k]) continue;
      const j = p.feels[u * all + k],
        d = (x[i] - x[3 * j]) ** 2 + (x[i + 1] - x[3 * j + 1]) ** 2 + (x[i + 2] - x[3 * j + 2]) ** 2;
      sum += out[u * many + k] = Math.exp((-0.5 * d) / size ** 2) * area[j];
    }
    for (let k = 0; k < many; k++) out[u * many + k] /= sum;
    if (u % 256 === 255) yield;
  }
  return out;
}

// How much of what somebody asks for with a slider every triangle gets. Nothing at necklines, armholes and shoulders, which stay as they were cut: tight fabric
// over the chest would draw the straps to the neck and lay bare what they cover. Nothing in belts, elastic and drawstrings either. They have a draw of their
// own, and that is what holds a garment where it sits: tighter they would climb to the narrowest place, looser they would let go. All of it everywhere else
const SHOULDER = 0.05, // metres below the joint from which on clothes are as they were cut
  EDGE = 0.01, // the same around a neckline or an armhole
  FADES = [0.06, 0.22]; // metres over which it grows from nothing to all, below the shoulder and away from such an edge
export function* sharesOf(p, hands) {
  const many = p.faces.length / 3,
    share = new Float32Array(many).fill(1),
    tops = hands.map((h) => p.parent[p.parent[h] - 1] - 1).filter((j) => j >= 0),
    grows = (far, over) => Math.min(1, Math.max(0, far / over));
  for (let q = 0; q < 3 * many; q++) if (p.grip[3 * p.faces[q] + 1] > 0) share[Math.floor(q / 3)] = 0; // something pulls there
  if (!tops.length) return share;
  const high = Math.min(...tops.map((j) => p.joints[3 * j + 1])) - SHOULDER,
    wide = Math.max(...tops.map((j) => Math.abs(p.joints[3 * j])));
  const edge = openingsOf(p)
    .filter((all) => all.some((i) => p.x[3 * i + 1] > high)) // hems and waists lie lower,
    .filter((all) => all.reduce((sum, i) => sum + Math.abs(p.x[3 * i]), 0) / all.length < wide + FADES[0]) // ends of sleeves out on the arm
    .flat();
  const lowest = edge.reduce((low, i) => Math.min(low, p.x[3 * i + 1]), Infinity);
  for (let k = 0; k < many; k++) {
    const [x, y, z] = [0, 1, 2].map((c) => (p.x[3 * p.faces[3 * k] + c] + p.x[3 * p.faces[3 * k + 1] + c] + p.x[3 * p.faces[3 * k + 2] + c]) / 3);
    if (share[k]) share[k] = Math.max(grows(high - y, FADES[0]), grows(Math.abs(x) - wide, FADES[0]));
    if (!share[k] || y < lowest - EDGE - FADES[1]) continue;
    let near = Infinity;
    for (const i of edge) near = Math.min(near, Math.hypot(p.x[3 * i] - x, p.x[3 * i + 1] - y, p.x[3 * i + 2] - z));
    share[k] = Math.min(share[k], grows(near - EDGE, FADES[1]));
    if (k % 256 === 255) yield;
  }
  return share;
}

// the open edges of clothes: for each the points around it. Zips and buttons are closed
function openingsOf(p) {
  const closed = new Set(p.pair),
    times = new Map(),
    next = new Map();
  for (let q = 0; q < p.faces.length; q++) {
    const [a, b] = [p.same[p.faces[q]], p.same[p.faces[q % 3 === 2 ? q - 2 : q + 1]]].sort((a, b) => a - b),
      ends = a * 0x100000 + b;
    times.set(ends, (times.get(ends) || 0) + 1);
  }
  for (const [ends, n] of times) {
    const [a, b] = [Math.floor(ends / 0x100000), ends % 0x100000];
    if (n > 1 || (closed.has(a) && closed.has(b))) continue;
    next.set(a, [...(next.get(a) || []), b]);
    next.set(b, [...(next.get(b) || []), a]);
  }
  const found = [],
    seen = new Set();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const all = [start];
    seen.add(start);
    for (const i of all) for (const j of next.get(i)) if (!seen.has(j)) (seen.add(j), all.push(j));
    found.push(all);
  }
  return found;
}

const BUCKLES = 0.3; // how fast a belt is drawn in or let out, a second: 0.3 is 30 %

// the rest shape for the shader: the inverse of the triangle laid flat, and its area. own, tighter: for every garment, 0.1 for 10 %, as the recipe says and as
// it is wanted now; share: for every triangle, see above; null: nothing but the recipe is asked for. belts: how much tighter each of them is buckled
function restOf(p, own, tighter, share, belts) {
  const { first, first_round, second, second_round } = p,
    out = new Float32Array((4 * p.faces.length) / 3);
  for (let k = 0; k < out.length / 4; k++) {
    const g = p.layer[p.faces[3 * k]],
      by = p.first_less[k] + own[g] + (share ? share[k] * (tighter[g] - own[g]) : 0) + (belts && p.belt?.[k] ? p.belt_much[k] * belts[p.belt[k] - 1] : 0);
    let aa = 0,
      ab = 0,
      bb = 0;
    for (let q = 3 * k; q < 3 * k + 3; q++) {
      const a = first[q] - by * first_round[q],
        b = second[q] - by * second_round[q];
      aa += a * a;
      ab += a * b;
      bb += b * b;
    }
    const long = Math.sqrt(aa),
      twice = Math.sqrt(Math.max(aa * bb - ab * ab, 0));
    out.set([1 / long, -ab / (long * twice), long / twice, twice / 2], 4 * k);
  }
  return out;
}

// Threads hardly give way. The numbers for stretch are soft, so that folds come easily and a few sweeps are enough, and with them alone a pull would draw one
// place out like rubber and leave the rest alone. So every fabric gives by this share, and then it is taut: whoever pulls on, pulls the rest along
const GIVES = { jersey: 0.12, rib: 0.22, knit: 0.18, fleece: 0.12, neoprene: 0.12, velvet: 0.06, leather: 0.02, canvas: 0.015, denim: 0.02, satin: 0.02, felt: 0.03 };
const WOVEN = 0.025,
  NARROWS = 0.6, // and it can get longer by as much more as it gets narrower, times this: fabric that is pulled draws in at its sides
  SLIM = 0.8, // but no more once it is so narrow
  SITS_SO = 0.01; // where it is drawn out more as it is worn, it is taut from there on
function tautOf(p, rest) {
  const { x, faces, layer, about } = p,
    of = {},
    out = new Float32Array(faces.length / 3);
  for (const [name, , a] of about.parts) {
    const v = p.shown[3 * a],
      i = p.finer_start ? p.finer_from[p.finer_start[v]] : v;
    if (layer[i] !== undefined) of[layer[i]] ??= GIVES[name] ?? WOVEN;
  }
  for (let k = 0; k < out.length; k++) {
    const [a, b, c] = [0, 1, 2].map((q) => 3 * faces[3 * k + q]),
      [d, s, e] = rest.subarray(4 * k, 4 * k + 3),
      u = [0, 1, 2].map((q) => x[b + q] - x[a + q]),
      f = u.map((v) => v * d),
      g = u.map((v, q) => v * s + (x[c + q] - x[a + q]) * e),
      half = (dot(f, f) + dot(g, g)) / 2,
      apart = Math.hypot((dot(f, f) - dot(g, g)) / 2, dot(f, g));
    const now = Math.sqrt(half + apart) + NARROWS * Math.max(Math.sqrt(Math.max(half - apart, 0)), SLIM);
    out[k] = Math.max(1 + NARROWS + (of[layer[faces[3 * k]]] ?? WOVEN), now + SITS_SO);
  }
  return out;
}

// a garment is off when more than this share of its points is far from their place, or of its triangles drawn out to twice their size, or when threads run
// through fabric more than this often
const OFF = { astray: 0.04, drawn: 0.03, crossed: 10, stretched: 0.015, spikes: 0.002, there: 0.01 }; // the last three: drawn out in movement, at rest, and
// where they would go back to
const TAU = 2 * Math.PI;
const RIDES = { astray: 3, trouble: 0.5 }; // NeDO lets fabric lie where it comes to lie, without a thread running through anything: so many times as much of it may be far
// from its place, and it is off by so much before that counts in the long run; 0.05 without it
const WHIRLS = { from: 2.5, after: 0.8, far: 0.6 }; // radians a second from which on a skirt flies out, and seconds until it has come down again.
// far: radians that they have to turn on in one direction before what is tight is held harder. A slow page lets the pose leap, and that is no whirl
const GLIDES = 0.3; // seconds in which clothes get tighter
const LOOSENS = 0.3; // so much wider do they get in a second at most: fabric that grows faster than it can spread crumples, and the hem turns in
// How the fabric goes along with the bones, see `place` in clothes.wgsl.js. In the file every point goes with the skin that is nearest to it. Between
// sleeve and chest that changes from one point to the next, and when the arm goes up, the threads there would be torn apart. So the shares are mixed
// along the fabric: the further it hangs from the skin, the more
function* softened(p, turns = 8) {
  const n = p.x.length / 3,
    used = [...new Set(p.still_bones)], // the bones that move this outfit
    bones = used.length,
    nth = new Uint32Array(p.fitting.length / 12),
    S = p.skin_start,
    loose = new Float32Array(n);
  used.forEach((j, k) => (nth[j] = k));
  for (let i = 0; i < n; i++) {
    let best = 1e9;
    for (let k = 0; k < S.length; k += 9)
      best = Math.min(best, (S[k] - p.x[3 * i]) ** 2 + (S[k + 1] - p.x[3 * i + 1]) ** 2 + (S[k + 2] - p.x[3 * i + 2]) ** 2);
    const t = Math.min(1, Math.max(0, (Math.sqrt(best) - 0.01) / 0.02));
    loose[i] = 0.1 + 0.8 * t * t * (3 - 2 * t);
    if (i % 128 === 127) yield;
  }
  // sewn points are one
  const slot = new Map(),
    one = Uint32Array.from(p.same, (v) => slot.get(v) ?? (slot.set(v, slot.size), slot.size - 1)),
    many = slot.size,
    members = new Float32Array(many),
    mix = new Float32Array(many),
    links = new Map();
  let now = new Float32Array(many * bones),
    next = new Float32Array(many * bones);
  for (let i = 0; i < n; i++) members[one[i]]++;
  for (let i = 0; i < n; i++) {
    mix[one[i]] += loose[i] / members[one[i]];
    for (let k = 6 * i; k < 6 * i + 6; k++) now[one[i] * bones + nth[p.still_bones[k]]] += p.still_shares[k] / members[one[i]];
  }
  for (let k = 0; k < p.edges.length; k += 2) {
    const [a, b] = [one[p.edges[k]], one[p.edges[k + 1]]];
    if (a !== b) links.set(Math.min(a, b) * many + Math.max(a, b), [a, b]);
  }
  yield;
  const ties = new Float32Array(many),
    pairs = [...links.values()];
  for (const [a, b] of pairs) (ties[a]++, ties[b]++);
  for (let t = 0; t < turns; t++) {
    next.fill(0);
    for (const [a, b] of pairs)
      for (let j = 0; j < bones; j++) {
        next[a * bones + j] += now[b * bones + j] / ties[a];
        next[b * bones + j] += now[a * bones + j] / ties[b];
      }
    for (let i = 0; i < many; i++) {
      const m = ties[i] ? mix[i] : 0;
      for (let j = i * bones; j < (i + 1) * bones; j++) next[j] = now[j] + m * (next[j] - now[j]);
    }
    [now, next] = [next, now];
    yield;
  }
  const still = new Float32Array(3 * n),
    still_bones = new Uint32Array(6 * n),
    still_shares = new Float32Array(6 * n);
  for (let i = 0; i < n; i++) {
    const own = now.subarray(one[i] * bones, (one[i] + 1) * bones),
      best = [...own.keys()].sort((a, b) => own[b] - own[a]).slice(0, 6), // where to find them in `used`
      all = best.reduce((sum, j) => sum + own[j], 0),
      m = new Float64Array(12);
    best.forEach((j, k) => {
      still_bones[6 * i + k] = used[j];
      still_shares[6 * i + k] = own[j] / all;
      for (let q = 0; q < 12; q++) m[q] += (own[j] / all) * p.fitting[12 * used[j] + q];
    });
    still.set(
      undone(
        m,
        [0, 1, 2].map((q) => p.x[3 * i + q]),
      ),
      3 * i,
    );
    if (i % 128 === 127) yield;
  }
  return { still, still_bones, still_shares };
}
// the place that the three rows m take to x
function undone(m, x) {
  const v = [0, 1, 2].map((r) => x[r] - m[4 * r + 3]),
    c = (r, k) =>
      m[4 * ((r + 1) % 3) + ((k + 1) % 3)] * m[4 * ((r + 2) % 3) + ((k + 2) % 3)] -
      m[4 * ((r + 1) % 3) + ((k + 2) % 3)] * m[4 * ((r + 2) % 3) + ((k + 1) % 3)],
    det = m[0] * c(0, 0) + m[1] * c(0, 1) + m[2] * c(0, 2);
  return [0, 1, 2].map((k) => (c(0, k) * v[0] + c(1, k) * v[1] + c(2, k) * v[2]) / det);
}

// Where every limb goes, for the points of the fabric in it: along the bone that carries them, in the numbers of the file. A bone that has several
// others or none hanging on it goes on in the direction it has come from
function limbsOf(p, hands) {
  const J = p.joints,
    joints = p.parent.length,
    kids = Array.from({ length: joints }, () => []),
    n = p.x.length / 3;
  p.parent.forEach((q, j) => q && kids[q - 1].push(j));
  const from = (a, b) => [0, 1, 2].map((q) => J[3 * b + q] - J[3 * a + q]),
    way = kids.map((k, j) => {
      const w = k.length === 1 ? from(j, k[0]) : p.parent[j] ? from(p.parent[j] - 1, j) : [0, 1, 0],
        l = Math.hypot(...w);
      return l > 1e-4 ? w.map((v) => v / l) : [0, 1, 0];
    });
  const long_way = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) long_way.set(way[p.still_bones[6 * i]], 3 * i);
  // the bones of a hand with its fingers, and those of the arm it hangs on
  const inHand = new Uint8Array(joints),
    inArm = new Uint8Array(joints);
  const all = (j, into) => {
    into[j] = 1;
    for (const k of kids[j]) all(k, into);
  };
  for (const h of hands) {
    all(h, inHand);
    let top = h;
    for (let k = 0; k < 2 && p.parent[top]; k++) top = p.parent[top] - 1;
    all(top, inArm);
  }
  const of_hand = Uint32Array.from(p.main, (j) => inHand[j]),
    skin_arm = Uint32Array.from(p.main, (j) => inArm[j]),
    of_arm = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let much = 0;
    for (let k = 6 * i; k < 6 * i + 6; k++) if (inArm[p.still_bones[k]]) much += p.still_shares[k];
    of_arm[i] = much > 0.3 ? 1 : 0;
  }
  const { with_hips, inLeg } = aroundBoth(p, kids, all);
  // for sleeves and trouser legs, the place on the bone inside that a point goes around; for all the rest the point itself
  const inside = Float32Array.from(p.home_still);
  for (let i = 0; i < n; i++) {
    const j = p.home_bones[6 * i];
    if (j !== p.still_bones[6 * i] || !(inArm[j] || (inLeg[j] && !with_hips[i]))) continue;
    const along = [0, 1, 2].reduce((sum, q) => sum + (inside[3 * i + q] - J[3 * j + q]) * way[j][q], 0);
    for (let q = 0; q < 3; q++) inside[3 * i + q] = J[3 * j + q] + along * way[j][q];
  }
  return { long_way, of_hand, skin_arm, of_arm, with_hips, inside };
}

// Trousers have a tube for every leg, and each goes the way of its leg. A skirt, or the hem of a shirt, goes around both: if every point of it went with the
// leg that is nearest, a kick would draw it out between the two. So it goes with the hips, the more so the more it lies on the legs
function aroundBoth(p, kids, all) {
  const n = p.x.length / 3,
    y = (j) => p.joints[3 * j + 1],
    leg = []; // of every bone that belongs to a leg: which leg
  let legs = 0;
  for (const top of kids[p.about.hips]) {
    const into = [];
    all(top, into);
    const its = Object.keys(into);
    if (Math.min(...its.map(y)) > 0.5 * y(p.about.hips)) continue;
    legs++;
    for (const j of its) leg[j] = legs;
  }
  // points that hang together, by those that are joined
  const groups = () => {
    const first = Int32Array.from({ length: n }, (_, i) => i),
      find = (i) => {
        while (first[i] !== i) i = first[i] = first[first[i]];
        return i;
      };
    p.same.forEach((a, b) => (first[find(a)] = find(b))); // sewn points are one
    return [find, (a, b) => (first[find(a)] = find(b))];
  };
  const [garment, sewn] = groups(),
    [edge, along] = groups(),
    threads = new Map();
  for (let k = 0; k < p.faces.length; k++) {
    const a = p.faces[k],
      b = p.faces[k % 3 === 2 ? k - 2 : k + 1],
      [low, high] = [p.same[a], p.same[b]].sort((u, v) => u - v),
      name = low * n + high;
    sewn(a, b);
    threads.set(name, threads.has(name) ? null : [a, b]);
  }
  const open = [...threads.values()].filter(Boolean); // where the fabric ends
  for (const [a, b] of open) along(a, b);
  // an edge of the fabric that goes around one leg only makes trousers
  const lies = new Map();
  for (const i of new Set(open.flat())) {
    const much = lies.get(edge(i)) || [0, 0, 0];
    for (let k = 6 * i; k < 6 * i + 6; k++) much[leg[p.home_bones[k]] || 0] += p.home_shares[k];
    lies.set(edge(i), much);
  }
  const trousers = new Set();
  for (const [i, [rest, ...on]] of lies) if (Math.max(...on) > 3 * (rest + Math.min(...on))) trousers.add(garment(i));
  const with_hips = Float32Array.from({ length: n }, (_, i) => {
    if (trousers.has(garment(i))) return 0;
    let much = 0;
    for (let k = 6 * i; k < 6 * i + 6; k++) if (leg[p.still_bones[k]]) much += p.still_shares[k];
    return Math.min(1, 4 * much);
  });
  return { with_hips, inLeg: leg };
}

// a hand as a rounded rod: { bone, from, to, thick }, in the numbers of the file
// Upper arms, forearms, thighs and shins: the bone and the one it ends at. `hips`: what the legs hang on
function bonesOfLimbs(p, hands, hips) {
  const high = (j) => p.joints[3 * j + 1],
    kids = (j) => [...p.parent.keys()].filter((k) => p.parent[k] === j + 1),
    lowest = (j) => Math.min(high(j), ...kids(j).map(lowest)),
    out = [];
  for (const h of hands) {
    const fore = p.parent[h] - 1,
      upper = p.parent[fore] - 1;
    if (upper >= 0) out.push([upper, fore], [fore, h]);
  }
  for (const top of kids(hips)) {
    if (lowest(top) > 0.5 * high(hips)) continue;
    for (let j = top, k = 0; k < 2 && kids(j).length; k++) {
      const next = kids(j).sort((a, b) => lowest(a) - lowest(b))[0];
      out.push([j, next]);
      j = next;
    }
  }
  return out;
}

function rodOf(p, h) {
  const at = [0, 1, 2].map((q) => p.joints[3 * h + q]),
    kids = new Set([h]);
  p.parent.forEach((q, j) => q && kids.has(q - 1) && kids.add(j));
  const mine = [...p.main.keys()].filter((i) => kids.has(p.main[i])),
    mid = [0, 1, 2].map((q) => mine.reduce((s, i) => s + p.skin[3 * i + q], 0) / mine.length - at[q]),
    long = Math.hypot(...mid),
    n = mid.map((v) => v / long);
  let aside = 0;
  for (const i of mine) {
    const d = [0, 1, 2].map((q) => p.skin[3 * i + q] - at[q]),
      l = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
    aside += Math.max(0, d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - l * l);
  }
  return { bone: h, from: at.map((v, q) => v + 0.3 * mid[q]), to: at.map((v, q) => v + 1.4 * mid[q]), thick: 1.2 * Math.sqrt(aside / mine.length) };
}

const skins = new WeakMap(); // the tables of the skins seen so far: somebody who changes clothes keeps the skin

function* skinTables(p, b) {
  const [row, of] = rows(b, p.skin_faces, (k) => Math.floor(k / 3));
  yield;
  const [look] = yield* looksOf(p.skin, p.skin_faces);
  yield;
  const [, area] = yield* looksOf(p.skin_start, p.skin_faces);
  yield;
  // one point of the skin stands for all points of the character that lie there; number b collects those that belong to no skin, the eyes
  const [ownRow, ownOf] = rows(b + 1, p.own);
  return { skin_row: row, skin_of: of, skin_look: look, skin_area: area, own_row: ownRow, own_of: ownOf };
}

// all that never changes while the clothes are worn, one array after the other, and where each begins
function* tablesOf(p, snug) {
  p.places ||= yield* softened(p); // kept, as clothes are made anew when they are put right
  p = { ...p, ...p.places, home_still: p.still, home_bones: p.still_bones, home_shares: p.still_shares };
  const about = p.about,
    n = p.x.length / 3,
    m = p.faces.length / 3,
    e = p.edges.length / 2,
    b = p.skin.length / 3,
    felt = p.feels.length / p.under.length,
    points = p.above.length + (p.trim_a ? p.trim_a.length : 0),
    pairs = p.pair.length / 2;
  const [faceRow, faceOf] = rows(n, p.faces, (k) => 4 * Math.floor(k / 3) + (k % 3));
  const [hingeRow, hingeOf] = rows(n, p.hinge, (k) => 4 * Math.floor(k / 4) + (k % 4));
  const [edgeRow, edgeTo] = rows(n, p.edges, (k) => p.edges[k ^ 1]);
  yield;
  const [shownRow, shownOf] = rows(points, p.shown, (k) => Math.floor(k / 3));
  yield;
  const [order, turns] = yield* colours(n, [
    [p.faces, 3],
    [p.hinge, 4],
    [p.pair, 2],
  ]);
  const zipOf = new Uint32Array(n);
  for (let k = 0; k < 2 * pairs; k++) zipOf[p.pair[k]] = k + 1;
  if (!skins.has(p.skin)) skins.set(p.skin, yield* skinTables(p, b));
  const skin = skins.get(p.skin);
  const underAt = new Uint32Array(b);
  p.under.forEach((i, k) => (underAt[i] = k + 1));
  const sets = new Float32Array(4 * about.rooms.length),
    setBounds = new Uint32Array(sets.buffer);
  let firstOther = 0;
  about.rooms.forEach((r, i) => {
    sets[4 * i] = r.close;
    sets[4 * i + 1] = r.touch;
    setBounds[4 * i + 2] = firstOther;
    setBounds[4 * i + 3] = firstOther += r.others;
  });
  yield;
  // how long edges usually are, and how far it is from the middle of a triangle to its corners: only a few are longer
  const edgeLong = new Float32Array(e),
    faceWide = new Float32Array(m),
    usually = (list) => 1.1 * list.sort()[Math.floor(0.995 * (list.length - 1))];
  for (let k = 0; k < e; k++) edgeLong[k] = length(p.edge, k);
  for (let k = 0; k < 3 * m; k += 3) {
    let a = 0,
      b = 0,
      c = 0;
    for (let q = k; q < k + 3; q++) {
      const v = p.first[q],
        w = p.second[q];
      a += (v + w) ** 2;
      b += (2 * v - w) ** 2;
      c += (2 * w - v) ** 2;
    }
    faceWide[k / 3] = Math.sqrt(Math.max(a, b, c)) / 3;
  }
  yield;
  const rest = restOf(p, snug, snug, null);
  yield;
  const still = {
    ...Object.fromEntries(
      (
        'skin skin_faces bones weights pick core main soft limb limb_set other limb_near limb_share faces edges same hinge fold stretch mass drinks dry_long ' +
        'on_skin on_cloth grip pair pair_zip pair_open pair_shut still still_bones still_shares home_still home_bones home_shares under feels above shown scouts'
      )
        .split(' ')
        .map((k) => [k, p[k]]),
    ),
    area: p.area.map((a, k) => a + p.stretch[k]),
    rest,
    taut: tautOf(p, rest),
    ...limbsOf(p, about.hands || []),
    free_skin: p.free,
    face_row: faceRow,
    face_of: faceOf,
    hinge_row: hingeRow,
    hinge_of: hingeOf,
    edge_row: edgeRow,
    edge_to: edgeTo,
    shown_row: shownRow,
    shown_of: shownOf,
    order,
    zip_of: zipOf,
    zip_long: Float32Array.from(about.zips, (z) => z.long),
    ...skin,
    under_at: underAt,
    sets: setBounds,
    felt_broad: yield* shares(p, skin.skin_area, about.press.broader, felt),
    felt_narrow: yield* shares(p, skin.skin_area, about.press.narrow, 19),
    finer_start: p.finer_start || Uint32Array.from({ length: n + 1 }, (_, i) => i),
    finer_from: p.finer_from || Uint32Array.from({ length: n }, (_, i) => i),
    finer_share: p.finer_share || new Float32Array(n).fill(1),
    trim_a: p.trim_a || [],
    trim_b: p.trim_b || [],
    trim_w: p.trim_w || new Float32Array(0),
    trim_off: p.trim_off || new Float32Array(0),
    given: new Float32Array(p.soft.length), // see `gives`
    grab: new Float32Array(4 * n), // see `grab`: how much a finger holds each point, and where that lies beside the finger
  };
  const at = {};
  let size = 0;
  for (const [k, a] of Object.entries(still)) {
    at[k] = size;
    size += Math.max(a.length, 1);
  }
  const words = new Uint32Array(size),
    floats = new Float32Array(words.buffer);
  yield;
  for (const [k, a] of Object.entries(still)) (a instanceof Float32Array ? floats : words).set(a, at[k]);
  return { at, words, turns, long: usually(edgeLong), wide: usually(faceWide) };
}

export async function createClothes(device, prepared, options = {}) {
  const p = prepared,
    about = p.about,
    // how much is done for one picture: steps a second, in slow and in fast movements, and how far the skin may go in one of them, metres; how often each
    // step finds out where all has to go, and how often neighbours agree on their speed. rounds: how often a step looks for what is near, 0 as it needs.
    // slow: in how many pictures what changes slowly is worked out, limbs that come close and how the clothes press
    work = { hz: 60, finest: about.moves.finest, stride: about.moves.stride, sweeps: 8, agrees: 4, waits: 3, rounds: 0, slow: 1, folds: 0, ...options };
  const n = p.x.length / 3,
    m = p.faces.length / 3,
    e = p.edges.length / 2,
    b = p.skin.length / 3,
    u = p.under.length,
    felt = p.feels.length / u,
    fabric = p.above.length,
    trims = p.trim_a ? p.trim_a.length : 0,
    points = fabric + trims,
    skinPoints = p.hidden.length;
  const own = about.garments.map((g) => g.snug),
    share = await slowly(sharesOf(p, about.hands || []));
  let tighter = own,
    wanted = tighter, // somebody has asked for it, and it glides there
    glides = 0; // for so many seconds more

  const { at, words, turns, long, wide } = await slowly(tablesOf(p, tighter));
  const where = at;
  let neighbours = null;
  const beside_ = (i) => {
    if (!neighbours) {
      neighbours = Array.from({ length: n }, () => []);
      for (let k = 0; k < p.edges.length; k += 2) (neighbours[p.edges[k]].push(p.edges[k + 1]), neighbours[p.edges[k + 1]].push(p.edges[k]));
      for (let k = 0; k < (p.pair?.length || 0); k += 2) (neighbours[p.pair[k]].push(p.pair[k + 1]), neighbours[p.pair[k + 1]].push(p.pair[k])); // buttons and zips
    }
    return neighbours[i];
  };
  const VT = 20,
    EE = 16,
    align = (bytes) => Math.ceil(bytes / 256) * 256;
  const dentsAt = align(24 * points), // where they begin in the buffer that is drawn from, bytes
    wetAt = dentsAt + align(12 * skinPoints),
    gapsAt = wetAt + 4 * points, // how far each point of the fabric is from the skin: only for the small folds, see folds.js
    pressureAt = wetAt + align(8 * points);
  const count = {
    N: n, F: m, E: e, B: b, L: p.limb.length,
    SCOUTS_: p.scouts.length, U: u, FELT: felt, BOXES, AIR_WIDE: AIR, VT_MOST: VT, EE_MOST: EE, SHOWN_FABRIC: fabric, TRIMS: trims, HIPS: about.hips, DENTS: dentsAt / 4, WETS: wetAt / 4, PRESSURE: pressureAt / 4, GAPS: gapsAt / 4,
  }; // prettier-ignore
  const seek = Math.max(0.02, 0.6 * about.size);
  const more = {
    air_cell: 0.09,
    tilt: 0.35, // as TILT in notions.py
    seek,
    // half the smallest step between numbers as large as the last edge: what the size of a ball can lose, see `linked`
    lost: 2 ** (Math.ceil(Math.log2(Math.max(m, e) + 2)) - 25),
    // so wide that everything within reach lies in the same box or one beside it; what is longer has a list of its own
    face_cell: seek + wide,
    edge_cell: seek + long,
    over: about.size ** 2 / 0.4,
    pushes: Math.max(about.press.narrow, 0.4 * about.size),
    weighs: 9.81 * p.mass.reduce((a, c) => a + c, 0),
  };

  // ---- buffers ----
  const use = GPUBufferUsage,
    made = [];
  const buffer = (bytes, usage, label) => {
    const q = device.createBuffer({ size: Math.max(16, Math.ceil(bytes / 4) * 4), usage, label });
    made.push(q);
    return q;
  };
  const store = use.STORAGE | use.COPY_DST | use.COPY_SRC;
  const joints = p.parent.length;
  const S = buffer(words.byteLength, store, 'clothes: tables'),
    X = buffer(16 * 14 * n, store, 'clothes: fabric'),
    kept = buffer(16 * n, store, 'clothes: where they lay'), // while they go somewhere else once
    K = buffer(16 * (7 * b + p.limb.length + p.scouts.length + m + e), store | use.VERTEX, 'clothes: skin'),
    A = buffer(4 * (10 * n + 5 * u + 1 + 2 * BOXES + 3 + 4 * AIR ** 3 + n + b + 5 + n), store, 'clothes: sums'),
    C = buffer(4 * (n * (2 + VT) + e * (1 + EE)), store, 'clothes: lists'),
    M = buffer(48 * joints, store, 'clothes: bones'),
    O = buffer(12 * skinPoints, store, 'clothes: offset'),
    D = buffer(pressureAt + 4 * skinPoints, store | use.VERTEX, 'clothes: drawn'),
    frames = buffer(SLOT * (STEPS + 1), use.UNIFORM | use.COPY_DST, 'clothes: numbers'),
    turnSlots = buffer(256 * (turns.length + 3 + LEGS + 2 * LOOKS), use.UNIFORM | use.COPY_DST, 'clothes: turns');
  device.queue.writeBuffer(S, 0, words);
  [
    ...turns,
    [0, fabric],
    [fabric, trims],
    [1, 0],
    ...Array.from({ length: LEGS }, (_, k) => [k + 1, 0]),
    ...Array.from({ length: 2 * LOOKS }, (_, k) => [k % 2, (k >> 1) + 1]),
  ].forEach((q, i) => device.queue.writeBuffer(turnSlots, 256 * i, Uint32Array.from([...q, 0, 0])));

  // ---- programs ----
  const uniform = (binding, bytes) => ({ binding, visibility: GPUShaderStage.COMPUTE, buffer: { hasDynamicOffset: true, minBindingSize: bytes } });
  const storage = (binding, type = 'storage') => ({ binding, visibility: GPUShaderStage.COMPUTE, buffer: { type } });
  const layout = device.createBindGroupLayout({
    entries: [uniform(0, FRAME), uniform(1, 16), storage(2, 'read-only-storage'), storage(3), storage(4), storage(5), storage(6), storage(7, 'read-only-storage'), storage(8, 'read-only-storage'), storage(9)],
  }); // prettier-ignore
  const place = (bone, j) => [...p.joints.slice(3 * j, 3 * j + 3), bone],
    limbs = bonesOfLimbs(p, about.hands || [], about.hips).map(([bone, end]) => [place(bone, bone), place(bone, end)]);
  const module = device.createShaderModule({
    code: clothesCode(at, count, { ...about, limbs, moves: { ...about.moves, ...more } }),
    label: 'clothes',
  });
  const problems = (await module.getCompilationInfo()).messages.filter((q) => q.type === 'error');
  if (problems.length)
    throw new Error(
      problems
        .slice(0, 5)
        .map((q) => `clothes, line ${q.lineNum}: ${q.message}`)
        .join('\n'),
    );
  const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] });
  const names =
    'place skinMove skinLook limbFeel skinPlace scout seek lie still begin drift leg agreeAll agree sure go guess finish slacken remember check clear sort find hold touchAll settle ' +
    'pressClear pressLoad pressOne pressTwo pressThree soak dry jumpFabric jumpSkin carry drawPlace drawLook drawTrims drawDents';
  // two at a time: all at once would keep every core busy, and the page could not draw meanwhile
  const pipes = {},
    todo = names.split(' ');
  const build = async () => {
    while (todo.length) {
      const k = todo.shift();
      pipes[k] = await device.createComputePipelineAsync({ layout: pipelineLayout, compute: { module, entryPoint: k }, label: k });
    }
  };
  await Promise.all([build(), build()]);
  let group, boundTo;
  const bind = (bones, offset) => {
    if (group && boundTo[0] === bones && boundTo[1] === offset) return;
    boundTo = [bones, offset];
    const entries = [
      { buffer: frames, size: FRAME },
      { buffer: turnSlots, size: 16 },
      ...[S, X, K, A, C, bones, offset, D].map((q) => ({ buffer: q })),
    ];
    group = device.createBindGroup({ layout, entries: entries.map((resource, binding) => ({ binding, resource })) });
  };

  // ---- moving ----
  // A zip is open from its upper end down to the slider. Buttons come undone one by one, in any order: each of them holds the stretch down to the next
  // one, and what is left of it when the next one is undone is HOLD metres. The whole row stands half open, so that what comes before the half lets go
  // and what comes behind it holds. With all undone it is open from end to end
  const LETS = 0.25,
    HOLDS = 2,
    HOLD = 0.012,
    BUTTONS = 0.14; // seconds from one button to the next
  const zips = about.zips.map((z) => (z.kind === 'zip' || z.kind === 'pin' ? { at: z.open, to: z.open } : { at: 0.5, to: 0.5 }));
  const rows = about.zips.map((z, i) => {
    if (z.kind === 'zip' || z.kind === 'pin') return null;
    const own = [...(p.pair_zip || []).keys()].filter((k) => p.pair_zip[k] === i),
      lets = Float32Array.from(own, (k) => p.pair_open[k]),
      at = [...new Set(lets)].sort((a, b) => a - b);
    const undone = at.map((t) => t < z.open - 1e-6);
    return { own, lets, at, undone, now: [...undone], waits: 0 }; // as it is wanted, as it is now
  });
  const orders = rows.some(Boolean) ? [Float32Array.from(p.pair_open), Float32Array.from(p.pair_shut)] : [p.pair_open, p.pair_shut];
  function button(i) {
    const { own, lets, at: spots, now } = rows[i];
    own.forEach((k, j) => {
      const one = spots.indexOf(lets[j]),
        free = now[one] || (now[one + 1] && (p.pair_shut[k] - lets[j]) * about.zips[i].long > HOLD);
      orders[0][k] = orders[1][k] = free ? LETS : HOLDS;
    });
    device.queue.writeBuffer(S, 4 * where.pair_open, orders[0]);
    device.queue.writeBuffer(S, 4 * where.pair_shut, orders[1]);
    zips[i].to = now.every(Boolean) ? 1 : 0.5;
  }
  // one button after the other, undone from the top, done up from the bottom
  function buttons(dt) {
    rows.forEach((q, i) => {
      if (!q || (q.waits = Math.max(0, q.waits - dt))) return;
      let k = q.undone.findIndex((v, j) => v && !q.now[j]);
      if (k < 0) k = q.undone.findLastIndex((v, j) => !v && q.now[j]);
      if (k < 0) return;
      q.now[k] = q.undone[k];
      q.waits = BUTTONS;
      button(i);
    });
  }
  rows.forEach((q, i) => q && button(i));
  // the slider of a zip rides where the zip is open to
  const handles = about.handles || [],
    sliders = handles.filter((h) => h.kind === 'zip');
  function slide(h) {
    const [from, to] = h.path,
      far = Math.min(zips[h.of].at, 1) * p.slide_far[to - 1];
    let k = from + 1;
    while (k < to - 1 && p.slide_far[k] < far) k++;
    const fill = (name, v, Kind) => device.queue.writeBuffer(S, 4 * (where[name] + h.first), new Kind(h.many).fill(v));
    fill('trim_a', p.slide_path[k - 1], Uint32Array);
    fill('trim_b', p.slide_path[k], Uint32Array);
    fill('trim_w', (far - p.slide_far[k - 1]) / Math.max(p.slide_far[k] - p.slide_far[k - 1], 1e-9), Float32Array);
  }
  // how much tighter each belt is buckled than it was sewn, 0.1 for 10 %
  let belts = (about.belts || []).map(() => 0),
    buckled = belts;
  // as `isOpen` in clothes.wgsl.js
  const shut = (k) => {
    const { at, to } = zips[p.pair_zip[k]];
    return !(at >= 1 || (at > to ? orders[1] : orders[0])[k] < at - 1e-6);
  };
  let wind = [0, 0, 0],
    balls = [],
    held = null, // a finger that pulls: { to, from }
    boxes = [],
    drop = null,
    wet = false,
    first = true,
    before = null,
    since = 0,
    picture = 0,
    homeward = 0, // seconds, see `back`
    goesBack = 0, // the same in the first picture, then 0
    keeps = false, // `kept` has to go back into its place
    nedo = null, // the other solver,
    destroyed = false,
    calls = 0, // how often somebody asked for it or did not want it any more
    lately = null, // the newest pose
    rides = false, // whether it moved the fabric in the last picture,
    settled = 0, // for so many seconds nothing has kept it from doing so,
    waits = SETTLES[0]; // and it takes over after so many
  // lost: put into quite another pose at once, or no longer worn as it was put on; `back` makes that good. astray: the share of its points that are far
  // from their place on the body. drawn: the share of its triangles that are drawn out. crossed: how often a thread runs through fabric. through: how often
  // the bone of an arm or a leg does. off: all in one number, from 1 on a garment is off. tangled: going back did not help
  const state = { steps: 0, rounds: 0, lost: false, astray: 0, drawn: 0, crossed: 0, through: 0, off: 0, tangled: false };
  const numbers = new ArrayBuffer(SLOT * (STEPS + 1)),
    f32 = new Float32Array(numbers),
    u32 = new Uint32Array(numbers);
  const hipsOf = (bones) => {
    const j = about.hips,
      q = [p.joints[3 * j], p.joints[3 * j + 1], p.joints[3 * j + 2], 1];
    return [0, 1, 2].map((r) => q.reduce((s, v, k) => s + v * bones[12 * j + 4 * r + k], 0));
  };

  // how far the skin near the clothes goes in one picture, beyond what the hips do: told by a few of its points
  let were = null;
  function travels(bones, hips, keep = true) {
    const are = new Float32Array(3 * p.near.length);
    p.near.forEach((i, k) => {
      for (let q = 0; q < 4; q++) {
        const w = p.weights[4 * i + q],
          o = 12 * p.bones[4 * i + q];
        for (let r = 0; r < 3; r++) are[3 * k + r] += w * dot4(bones, o + 4 * r, p.skin, 3 * i);
      }
    });
    let far = 0;
    if (were)
      for (let k = 0; k < p.near.length; k++)
        far = Math.max(far, Math.hypot(...[0, 1, 2].map((r) => are[3 * k + r] - dot4(hips, 4 * r, were, 3 * k))));
    if (keep) were = are;
    return far;
  }
  // the same for soft flesh, which swings on when the bones have come to rest: how far it has gone on them since the last picture
  const swings = Uint32Array.from({ length: b }, (_, i) => i).filter((i) => p.soft[i] > 0.45).map((i) => 3 * p.pick[i]);
  let swung = null;
  function sways(offset) {
    if (!(offset instanceof Float32Array)) return (swung = null) || 0;
    const now = new Float32Array(3 * swings.length);
    let far = 0;
    for (let k = 0; k < swings.length; k++) {
      let d = 0;
      for (let q = 0; q < 3; q++) {
        now[3 * k + q] = offset[swings[k] + q];
        if (swung) d += (now[3 * k + q] - swung[3 * k + q]) ** 2;
      }
      far = Math.max(far, d);
    }
    swung = now;
    return Math.sqrt(far);
  }
  let hipsWere = null;
  const rods = (about.hands || []).map((h) => rodOf(p, h)),
    rodEnds = (bones) => rods.map(({ bone, from, to }) => [from, to].map((a) => [0, 1, 2].map((r) => dot4(bones, 12 * bone + 4 * r, a, 0)))); // both ends of both hands
  let handsWere = null;
  const hipBone = (bones) => bones.slice(12 * about.hips, 12 * about.hips + 12);

  // the boxes of the room next to this place, as the shaders want them
  function around([x, y, z]) {
    const near = [];
    for (const [a, b, c, wide, high, deep, turn = 0] of boxes) {
      const s = Math.sin(turn),
        k = Math.cos(turn),
        beyond = [(x - a) * k - (z - c) * s, y - b, (x - a) * s + (z - c) * k].map((v, q) => Math.max(0, Math.abs(v) - [wide, high, deep][q] / 2));
      const far = Math.hypot(...beyond);
      if (far < about.height) near.push([far, a, b, c, s, wide / 2, high / 2, deep / 2, k]);
    }
    return near.sort((p, q) => p[0] - q[0]).slice(0, THINGS);
  }

  // Several times a second the card counts whether the clothes are still worn as they were put on, and a picture later the numbers are read. After a fall or a
  // jump they go back in any case, as soon as somebody stands and has their arms down, and after sitting when they stand still. Whoever stands or walks has
  // them put right if they are drawn out or far from their place, or a limb sticks in them, and at rest also if they have run through each other; a few threads
  // after a second. If it comes back, it is left alone for twice as long each time. In the lap of somebody who sits they would go through each other, see below
  const slipsAt = A.size - 4 * n, // which points run through other fabric for a while
    checkedAt = slipsAt - 20,
    OFTEN = 0.1, // seconds
    RESTS = 0.1,
    SITS = 1,
    UP = 0.85; // so high are the hips of somebody who stands, at least
  let rest = OFTEN, // seconds until it is counted again
    counted = false, // and not read yet
    trouble = 0, // added up
    tries = 0, // to put it right
    there = 0, // the share of triangles that would be drawn out in this pose where they sat well
    patience = 1,
    calm = 0, // for so many seconds hardly anything has moved
    upright = false, // about as in the fitting pose, on their feet
    highWas = 0,
    facedWas = 0,
    whirls = 0, // for so many seconds they still count as whirling round
    turned = 0, // so far they have whirled in one direction, radians
    firmly = 0, // for so many seconds what is tight is held harder for it
    rises = false, // they are getting up, or have come up and not gone down again
    tall = 0, // for so many seconds they have stood quite upright
    alone = 0, // for so many seconds of that they are left to fall down by themselves
    fallen = false, // they lie, or have not got up yet
    shaken = false, // they have fallen or jumped, and nobody has looked after the clothes since
    sat = false, // the same after sitting
    known = 0, // how they sit when they sit well: 1 in some pose, 2 in one of somebody who stands
    remembers = false; // in this picture
  function look(dt, far, bones) {
    const stood = upright,
      moved = calm < RESTS;
    calm = far < 0.3 * dt && tighter === wanted ? calm + dt : 0; // a slider that moves them is no rest either
    const [high, straight] = bones ? stands(bones) : [0, 0],
      lands = Math.abs(high - highWas) > 0.5 * dt; // or takes off
    if (Math.abs(high - highWas) > 0.1 * dt) rises = high > highWas;
    const faced = bones ? Math.atan2(bones[12 * about.hips + 2], bones[12 * about.hips + 10]) : 0,
      round = Math.abs(faced - facedWas);
    const fast = Math.min(round, TAU - round) > WHIRLS.from * dt,
      by = Math.atan2(Math.sin(faced - facedWas), Math.cos(faced - facedWas));
    whirls = fast ? WHIRLS.after : Math.max(0, whirls - dt);
    turned = fast ? (turned * by < 0 ? 0 : turned) + by : 0;
    firmly = Math.abs(turned) > WHIRLS.far ? WHIRLS.after : Math.max(0, firmly - dt);
    facedWas = faced;
    highWas = high;
    upright = high > UP && straight > 0.9;
    tall = upright && high >= 0.95 ? tall + dt : 0;
    // whoever only bends down has their hips up
    fallen = straight < 0.6 && high < UP && !!bones ? true : fallen && !upright;
    if (fallen || high > 1.08) [shaken, alone] = [true, 0];
    else if (!upright) {
      alone = 1;
      if (calm >= SITS && high < UP) sat = true;
    }
    if ((upright && !stood) || (moved && calm >= RESTS)) patience = 1;
    if (homeward) {
      rest = 0; // so that it is counted as soon as they are back
      return false;
    }
    if (counted) {
      counted = false;
      rest = Infinity;
      told()
        .then(() => {
          rest = OFTEN;
          if (state.off < 0.01 && calm > 0.3 && upright && known < 2) remembers = true;
          const over = shaken || (sat && tall && calm >= RESTS);
          if (!upright || (!over && tall < alone)) {
            // In somebody's lap they cannot go back, only be put on anew as they sit there. The same between two squats: somebody who goes down again while they
            // go back would sit in the midst of them. On the floor there is no room for that. Whoever gets up does not wait for it as long as somebody who sits:
            // on a wide seat a dress stays pushed up, and the next squat would pull at it
            trouble = !fallen && state.off >= 0.05 ? trouble + Math.min(Math.max(state.off, 0.2), 1) / (rises ? 2 : 8) : 0;
            if (trouble < patience) return;
            state.tangled = true;
            trouble = 0;
            patience *= 2;
            return;
          }
          // With both arms up there may be no better place to go to, and in a twirl a skirt is meant to be somewhere else. Without NeDO it would tangle there
          if (there >= OFF.there || lands || high > 1.04 || whirls > 0) return;
          if (over) {
            shaken = sat = false;
            [trouble, patience, tries] = [0, 1, 0];
            if (!rides || state.off >= 0.05) state.lost = true; // NeDO mostly brings them through that whole
            return;
          }
          const still = calm >= RESTS,
            seen = Math.max(slipped(), state.drawn / OFF.stretched, state.through),
            now = still ? Math.max(seen, state.drawn / OFF.spikes, state.crossed / OFF.crossed) : seen;
          trouble = now >= 1 ? trouble + (still ? 1 : 0.5) : state.off >= (rides ? RIDES.trouble : 0.05) ? trouble + 0.1 : 0;
          if (!trouble) [patience, tries] = [1, 0];
          if (trouble < patience) return;
          trouble = 0;
          patience *= 2;
          tries++;
          // Where it lay well fabric may cross in this pose: several layers around a bent elbow run through each other there. So whoever stands still gets the
          // same clothes put on anew in this pose, and what is worn goes there only if they lie better. Going back is for what is still far off after that.
          // For somebody who moves it is the other way round, but not with a jacket over other clothes: three layers cross there in every pose but the first
          if (about.garments.length > 2 || (still ? tries !== 2 || seen < 1 : tries > 1 && (state.through || (seen < 1 && state.crossed)))) {
            state.tangled = true;
            if (tries > 1) patience = Math.max(16, patience);
          } else state.lost = true;
        })
        .catch(() => {}); // the clothes were destroyed meanwhile
    }
    rest -= dt;
    return (counted = rest <= 0);
  }
  function fits(now) {
    tighter = now;
    const rest = restOf(p, own, tighter, share, belts);
    device.queue.writeBuffer(S, 4 * at.rest, rest);
    device.queue.writeBuffer(S, 4 * at.taut, tautOf(p, rest));
    if (nedo && !nedo.gone) nedo.cut(rest);
    folds?.fits(now);
  }
  // it was put on or put right: what was counted before says nothing any more. The patience stays, until it is seen to sit well
  function afresh() {
    counted = false;
    rest = OFTEN;
    trouble = 0;
  }
  // how high and how upright the hips are, 1 as in the pose of the fitting
  function stands(bones) {
    const o = 12 * about.hips + 4;
    return [hipsOf(bones)[1] / hipsOf(p.fitting)[1], [0, 1, 2].reduce((s, k) => s + bones[o + k] * p.fitting[o + k], 0)];
  }
  const slipped = () => state.astray / (OFF.astray * (rides ? RIDES.astray : 1));
  async function told() {
    const [far, drawn, both] = new Int32Array((await read(A, checkedAt, slipsAt - checkedAt)).buffer),
      crossed = both & 0xffff;
    state.astray = far / n;
    state.drawn = (drawn & 0xffff) / m;
    there = (drawn >> 16) / m;
    state.crossed = crossed;
    state.through = both >> 16;
    state.off = Math.max(slipped(), state.drawn / OFF.drawn, crossed / OFF.crossed, state.through);
  }

  // The way of the hips without what leads towards a box closer than 0.35 m. Where a thread has to wait it goes with the hips, see `partly`, and would go into
  // the seat with somebody who sits down
  function aside(move, middle, [x, y, z], things) {
    const out = [0, 1, 2].map((r) => dot4(move, 4 * r, middle, 0) - middle[r]),
      go = [...move];
    for (const [far, a, b, c, s, wide, high, deep, k] of things) {
      if (far > 0.35) continue;
      const [u, v, w] = [
        [(x - a) * k - (z - c) * s, wide],
        [y - b, high],
        [(x - a) * s + (z - c) * k, deep],
      ].map(([q, half]) => q - Math.min(Math.max(q, -half), half));
      const n = [u * k + w * s, v, w * k - u * s].map((q) => q / Math.max(far, 1e-9)),
        into = Math.min(n[0] * out[0] + n[1] * out[1] + n[2] * out[2], 0);
      for (let q = 0; q < 3; q++) {
        out[q] -= into * n[q];
        go[4 * q + 3] -= into * n[q];
      }
    }
    return go;
  }

  // hips: where they are now, metres; needed when the bones come as a buffer
  function step(encoder, { bones, offset, hips }, dt) {
    lately = { bones, offset };
    if (tighter !== wanted) {
      const part = glides > dt ? dt / glides : 1,
        now = wanted.map((v, i) => Math.max(part < 1 ? tighter[i] + part * (v - tighter[i]) : v, tighter[i] - LOOSENS * dt));
      glides = Math.max(0, glides - dt);
      fits(now.every((v, i) => v === wanted[i]) ? wanted : now);
    }
    if (buckled !== belts) {
      const now = buckled.map((v, i) => belts[i] + Math.min(Math.max(v - belts[i], -BUCKLES * dt), BUCKLES * dt));
      belts = now.every((v, i) => v === buckled[i]) ? buckled : now;
      fits(tighter);
    }
    const onCard = !(bones instanceof Float32Array);
    if (!onCard) device.queue.writeBuffer(M, 0, bones, 0, 12 * joints); // bones that somebody has added at the end move no clothes
    if (offset instanceof Float32Array) device.queue.writeBuffer(O, 0, offset);
    if (keeps && !homeward) {
      encoder.copyBufferToBuffer(kept, 0, X, 16 * 13 * n, 16 * n);
      keeps = false;
    }
    bind(onCard ? bones : M, offset && !(offset instanceof Float32Array) ? offset : O);
    const now = hips || (onCard ? before || [0, 0, 0] : hipsOf(bones));
    if (onCard) were = hipsWere = null; // what is on the card is not read back
    let start = first,
      jump = null;
    // further than somebody falls in the time of this picture, 4 metres a second
    if (before && Math.hypot(...now.map((v, k) => v - before[k])) > Math.max(about.moves.jump, 4 * dt)) {
      // put somewhere else: the clothes go along in one piece, if the pose is still about the same
      jump = hipsWere ? carried(hipsWere, hipBone(bones)) : only(now.map((v, k) => v - before[k]));
      if (hipsWere) were = were.map((_, i) => dot4(jump, 4 * (i % 3), were, i - (i % 3)));
      if (hipsWere && travels(bones, only([0, 0, 0]), false) > 0.25) start = state.lost = state.tangled = true;
      before = null;
    }
    const middle = before || now,
      hipsGo = start || !before ? only([0, 0, 0]) : hipsWere ? carried(hipsWere, hipBone(bones)) : only(now.map((v, k) => v - before[k]));
    before = now;
    if (!onCard) hipsWere = hipBone(bones);
    // fast movements need more steps, and in each step everything that is near is looked for twice
    const sway = sways(offset),
      far = onCard ? 0 : travels(bones, hipsGo) + sway,
      looks = Math.ceil(far / work.stride);
    const steps = Math.min(STEPS, Math.max(1, Math.round(dt * work.hz), Math.min(looks, Math.round(dt * work.finest))));
    const rounds = work.rounds || (onCard || looks > Math.round(dt * work.hz) ? 2 : 1);
    // in how many pieces fabric goes its way: none longer than half as far as it looks around itself
    const piece = far / steps,
      legs = piece < 1.5 * about.moves.own ? 1 : Math.min(LEGS, Math.max(2, Math.ceil(piece / (0.8 * seek))));
    buttons(dt);
    const sat = zips.map((z) => z.at);
    for (const z of zips) z.at += Math.min(Math.max(z.to - z.at, -about.moves.zip_close * dt), about.moves.zip_open * dt);
    for (const h of sliders) if (zips[h.of].at !== sat[h.of]) slide(h);
    const things = around(now),
      together = aside(hipsGo, middle, now, things),
      presses = start || picture % work.slow === 0;
    since += dt;
    for (let s = 0; s <= steps; s++) {
      const o = (SLOT / 4) * s,
        h = dt / steps;
      f32.fill(0, o, o + SLOT / 4);
      f32.set([h, dt, s / steps, (s + 1) / steps, ...wind], o);
      u32[o + 7] = start ? 1 : 0;
      if (drop) f32.set([...(drop.at || [0, 0, 0]), drop.at ? drop.reach : 0, drop.much], o + 8);
      f32[o + 13] = Math.exp(-about.solver.damping * h);
      u32[o + 14] = picture;
      balls.slice(0, 4).forEach((q, k) => f32.set([...q.at, q.radius], o + 16 + 4 * k));
      if (held) f32.set([...held.to, PULLS], o + 180);
      zips.slice(0, 16).forEach((z, k) => {
        f32[o + 32 + k] = z.at;
        f32[o + 48 + k] = z.at > z.to ? 1 : 0;
      });
      if (jump) f32.set(jump, o + 64);
      u32[o + 15] = things.length;
      things.forEach(([, ...q], k) => f32.set(q, o + 76 + 8 * k));
      u32[o + 140] = work.slow;
      f32[o + 141] = since;
      f32[o + 142] = legs;
      f32[o + 143] = goesBack;
      f32[o + 172] = fallen ? 3 : 1e9; // so far drawn out, jammed fabric may slip: only under somebody who lies there
      f32[o + 173] = upright ? 1 : 0;
      f32[o + 174] = firmly > 0 ? 1 : 0;
      f32.set(
        now.map((v, k) => (v - middle[k]) / dt),
        o + 176,
      );
      f32.set(pieceOf(together, middle, Math.min(s, steps - 1), steps), o + 144);
    }
    // the hands on their way
    const hands = onCard ? null : rodEnds(bones);
    if (start || jump || !hands) handsWere = null;
    for (let s = 0; hands && s <= steps; s++)
      hands.slice(0, 2).forEach((ends, h) =>
        ends.forEach((at, e) => {
          const was = handsWere?.[h][e] || at,
            u = Math.min(1, (s + 1) / steps);
          f32.set([...at.map((v, q) => was[q] + (v - was[q]) * u), rods[h].thick], (SLOT / 4) * s + 156 + 8 * h + 4 * e);
        }),
      );
    handsWere = hands;
    device.queue.writeBuffer(frames, 0, numbers, 0, SLOT * (steps + 1));

    // NeDO goes on with what lies on somebody who moves. Everything else is done here: putting on, going back, a leap, furniture, a hand, an open zip
    if (nedo?.gone) nedo = null;
    if (nedo?.broken) {
      nedo.end();
      nedo = null;
      state.lost = true;
    }
    const can = nedo && !start && !jump && !onCard && !homeward && !goesBack && !things.length && !balls.length && !held && nedo.shut(shut) && (!offset || offset instanceof Float32Array);
    settled = can ? settled + dt : 0;
    const rode = rides;
    rides = settled > waits && nedo.knows;
    if (rides) nedo.step({ bones, offset }, dt, wind, !rode);
    const counts = look(dt, far, onCard ? null : bones);
    if (counts) encoder.clearBuffer(A, checkedAt, slipsAt - checkedAt);
    if (start) encoder.clearBuffer(A, slipsAt, 4 * n);
    const pass = encoder.beginComputePass({ label: 'clothes' });
    let slot = 0;
    const run = (name, things, per = 64, turn = 0) => {
      if (!things) return;
      pass.setPipeline(pipes[name]);
      pass.setBindGroup(0, group, [slot * SLOT, turn * 256]);
      pass.dispatchWorkgroups(Math.ceil(things / per));
    };
    run('skinMove', b);
    run('skinLook', b);
    run('limbFeel', p.limb.length, 16);
    if (jump) run('jumpSkin', b);
    if (jump && !start) run('jumpFabric', n);
    run('place', n);
    if (rides) nedo.fetch(pass);
    run('skinPlace', b);
    if (start && !first) run('carry', n);
    if (drop) wet = true;
    if (wet) {
      run('soak', n);
      run('dry', n);
    }
    const find = () => {
      run('scout', p.scouts.length);
      run('seek', n, 16);
    };
    if (start) find();
    const see = (all = false) => {
      run('clear', Math.max(2 * BOXES + 2, n), 256);
      run('sort', Math.max(m, e), 64, all ? turns.length + 2 : 0);
      run('find', n + e, 16, all ? turns.length + 2 : 0);
    };
    if (rides) {
      slot = steps - 1;
      find();
      run('lie', n);
      slot = steps;
    }
    for (; slot < steps; slot++) {
      run('still', 4 * AIR ** 3, 256);
      run('begin', n);
      run('drift', n);
      for (let left = legs; left > 0; left--) {
        run('leg', n, 64, turns.length + 2 + left);
        if (legs > 1) see(true);
        for (let k = 0; k < work.agrees; k++) {
          run('agreeAll', n + e);
          run('agree', n);
        }
        const looks = Math.min(LOOKS, (legs > 1 ? 3 * work.waits : work.waits) + 1);
        for (let k = 0; k < looks; k++) run('sure', n + e, 64, turns.length + 3 + LEGS + 2 * k + (k === looks - 1 ? 1 : 0));
        run('go', n);
      }
      find();
      for (let r = 0; r < rounds; r++) {
        run('lie', n);
        see();
        run('hold', n);
        run('guess', r ? 0 : n);
        for (let k = 0; k < Math.max(4, Math.ceil(work.sweeps / rounds)); k++) {
          run('touchAll', n + e);
          turns.forEach((q, i) => run('settle', q[1], 16, i));
        }
      }
      run('finish', n);
    }
    if (!rides) run('slacken', Math.max(n, m));
    if (counts) run('check', n + m + e);
    if (presses) {
      run('pressClear', 5 * u + 1);
      run('pressLoad', n, 16);
      run('pressOne', u);
      run('pressTwo', u, 16);
      run('pressThree', u, 16);
      since = 0;
    }
    run('drawPlace', fabric);
    run('drawLook', fabric, 64, turns.length);
    run('drawTrims', trims);
    run('drawLook', trims, 64, turns.length + 1);
    run('drawDents', b);
    if (folds) folds.step(pass, work.folds);
    // the count is a picture or two old, and a fall may have begun since then: that is no place to go back to
    if (remembers && !homeward && (!known || calm > 0.3)) {
      run('remember', n);
      known = upright ? 2 : 1;
    }
    remembers = false;
    pass.end();
    if (nedo) nedo.feel(encoder);
    homeward = Math.max(0, homeward - dt);
    goesBack = 0;
    first = false;
    drop = null;
    picture++;
    state.steps += steps;
    state.rounds += steps * rounds;
  }

  // back to how they were cut, in the fitting pose
  // there: a rigid movement, three rows, for clothes that begin somewhere else in the room
  function reset(there = null) {
    const x = new Float32Array(4 * 14 * n);
    for (let i = 0; i < n; i++) x.set(there ? [0, 1, 2].map((r) => dot4(there, 4 * r, p.x, 3 * i)) : p.x.subarray(3 * i, 3 * i + 3), 4 * i);
    device.queue.writeBuffer(X, 0, x);
    device.queue.writeBuffer(K, 0, new Float32Array(4 * (7 * b + p.limb.length)));
    first = true;
    known = 0;
    state.lost = state.tangled = false;
    before = were = hipsWere = handsWere = null;
    zips.forEach((z, i) => {
      if (!rows[i]) return void (z.at = z.to = about.zips[i].open);
      rows[i].undone = rows[i].at.map((t) => t < about.zips[i].open - 1e-6);
      rows[i].now = [...rows[i].undone];
      button(i);
      z.at = z.to;
    });
    sliders.forEach(slide);
    if (buckled.some(Boolean)) ((belts = buckled = belts.map(() => 0)), fits(tighter));
  }

  // the bones on the way from one pose to another, 0 to 1: every bone turns, and hangs on the one above it
  function between(from, to, t) {
    const out = new Float32Array(12 * joints),
      J = p.joints;
    for (let j = 0; j < joints; j++) {
      const A = [0, 1, 2].map((r) => [0, 1, 2].map((c) => from[12 * j + 4 * r + c])),
        B = [0, 1, 2].map((r) => [0, 1, 2].map((c) => to[12 * j + 4 * r + c]));
      const R = A.map((_, r) => [0, 1, 2].map((c) => A[0][r] * B[0][c] + A[1][r] * B[1][c] + A[2][r] * B[2][c]));
      const cosine = Math.min(1, Math.max(-1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2)),
        angle = Math.acos(cosine);
      let w = [R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]];
      if (Math.hypot(...w) < 1e-6) w = angle > 1 ? [0, 1, 2].map((k) => Math.sqrt(Math.max(0, (R[k][k] + 1) / 2))) : [0, 1, 0];
      const l = Math.hypot(...w),
        [x, y, z] = w.map((q) => q / l),
        s = Math.sin(angle * t),
        c = Math.cos(angle * t),
        k = 1 - c;
      const Q = [
        [c + x * x * k, x * y * k - z * s, x * z * k + y * s],
        [y * x * k + z * s, c + y * y * k, y * z * k - x * s],
        [z * x * k - y * s, z * y * k + x * s, c + z * z * k],
      ];
      const T = A.map((row) => [0, 1, 2].map((q) => row[0] * Q[0][q] + row[1] * Q[1][q] + row[2] * Q[2][q]));
      const at = [J[3 * j], J[3 * j + 1], J[3 * j + 2]],
        place = (m_, i) =>
          [0, 1, 2].map((r) => m_[12 * i + 4 * r] * at[0] + m_[12 * i + 4 * r + 1] * at[1] + m_[12 * i + 4 * r + 2] * at[2] + m_[12 * i + 4 * r + 3]);
      const above = p.parent[j] - 1,
        a = place(from, j),
        d = place(to, j);
      const o = above >= 0 ? place(out, above) : a.map((v, q) => v * (1 - t) + d[q] * t);
      T.forEach((row, r) => out.set([...row, o[r] - row[0] * at[0] - row[1] * at[1] - row[2] * at[2]], 12 * j + 4 * r));
    }
    return out;
  }

  // from the pose of the fitting to the same one where somebody is now, the hips turned as theirs are: also for somebody who lies on the floor, so that only
  // the limbs have a way to go. The more they lie, the higher above floor and furniture it begins
  function towards(onto) {
    const [f, o] = [p.fitting, onto].map((m) => m.subarray(12 * about.hips, 12 * about.hips + 12)),
      R = (r, c) => o[4 * r] * f[4 * c] + o[4 * r + 1] * f[4 * c + 1] + o[4 * r + 2] * f[4 * c + 2], // how the hips are turned against the fitting
      from = hipsOf(p.fitting),
      to = hipsOf(onto);
    to[1] += Math.min(1, 1.2 * (1 - R(1, 1)));
    return [0, 1, 2].flatMap((r) => [R(r, 0), R(r, 1), R(r, 2), to[r] - R(r, 0) * from[0] - R(r, 1) * from[1] - R(r, 2) * from[2]]);
  }

  // from the fitting pose into this one, simulated: 0.8 s of movement, one step after the other, so that the page goes on drawing meanwhile.
  // Instead of bones a function can be given that tells { bones, offset } anew for every step, for somebody who moves on; if it says null, this ends
  async function putOn(bones, offset, seconds = 0.8) {
    let from = null,
      lies = null;
    const many = Math.round(seconds * 30),
      now = typeof bones === 'function' ? bones : () => ({ bones, offset });
    for (let k = 0; k <= many; k++) {
      const pose = now();
      if (!pose) return false;
      const onto = pose.bones instanceof Float32Array ? pose.bones : await read(pose.bones, 0, 48 * joints),
        by = pose.offset;
      if (!from) {
        const there = towards(onto);
        from = Float32Array.from(p.fitting, (_, i) => {
          const o = 4 * ((i >> 2) % 3), // of the row
            c = i - (i % 12) + (i % 4); // the column, in the first row of this bone
          return [0, 1, 2].reduce((sum, k) => sum + there[o + k] * p.fitting[c + 4 * k], i % 4 === 3 ? there[o + 3] : 0);
        });
        reset(there);
        counted = false;
        rest = Infinity; // on the way nothing is counted, only at the end how well it sits
      }
      let t = k / many;
      t = t * t * (3 - 2 * t);
      if (k === many) rest = 0;
      const encoder = device.createCommandEncoder();
      lies = { bones: between(from, onto, t), offset: by instanceof Float32Array ? by.map((v) => v * t) : k === many ? by : null };
      step(encoder, lies, 1 / 30);
      device.queue.submit([encoder.finish()]);
      await device.queue.onSubmittedWorkDone();
    }
    await told();
    afresh();
    if (state.through) state.lost = true; // an arm came out through the side
    remembers = state.off < 0.05 && !state.lost;
    if (remembers) {
      const encoder = device.createCommandEncoder();
      step(encoder, lies, 1 / 60); // here and now, for the next picture may be somewhere else
      device.queue.submit([encoder.finish()]);
    }
    return true;
  }

  async function read(source, from, bytes) {
    const q = device.createBuffer({ size: bytes, usage: use.COPY_DST | use.MAP_READ }),
      encoder = device.createCommandEncoder();
    encoder.copyBufferToBuffer(source, from, q, 0, bytes);
    device.queue.submit([encoder.finish()]);
    await q.mapAsync(GPUMapMode.READ);
    const out = new Float32Array(q.getMappedRange().slice(0));
    q.destroy();
    return out;
  }

  // where the simulated fabric is too coarse for them. folds: how often in one picture it looks where they go, 0: without them
  const folds = work.folds
    ? await createFolds(device, {
        p,
        faces: p.shown,
        home: p.cut,
        parts: about.parts,
        fabric,
        points,
        drawn: { buffer: D, offset: 0, size: 24 * points },
        wet: { buffer: D, offset: wetAt, size: 8 * points },
      })
    : null;
  const seen = folds || {
    drawn: { buffer: D, offset: 0, size: 24 * points },
    wet: { buffer: D, offset: wetAt, size: 4 * points },
    faces: p.shown,
    parts: about.parts,
    home: p.cut,
  };
  reset();
  return {
    folds,
    step,
    putOn,
    reset,
    state,
    work,
    drawn: seen.drawn,
    dents: { buffer: D, offset: dentsAt, size: 12 * skinPoints },
    // one number each: how wet every point of the fabric is, 0 to 1, and how hard the clothes press on every point of the character, N/m2
    wet: seen.wet,
    pressure: { buffer: D, offset: pressureAt, size: 4 * skinPoints },
    // the skin itself without its dents, to draw a plain figure from: place and direction, 16 bytes each, and how deep each point is pressed in
    skin: { buffer: K, place: 0, looks: 16 * b, dent: 16 * 4 * b, faces: p.skin_faces, points: b },
    faces: seen.faces,
    parts: seen.parts,
    sewn: { garments: (about.sewn || about).garments, parts: (about.sewn || about).parts.map((q, i) => [q[0], q[1], ...seen.parts[i].slice(2, 4), ...q.slice(4)]) }, // what they are made of by their recipe, whatever fabric was chosen since
    home: seen.home,
    // the number of the garment that reaches lowest: what stays covered under it can have its colour, and then does not show when a waistband slides
    get lowest() {
      const lows = (about.sewn || about).garments.map((_, i) => {
        let low = Infinity;
        for (let k = 3 * seen.parts[i][2]; k < 3 * seen.parts[i][3]; k++) low = Math.min(low, seen.home[3 * seen.faces[k] + 1]);
        return low;
      });
      return lows.indexOf(Math.min(...lows));
    },
    // the sliders of zips: numbers of their points, from and to
    sliders: (about.handles || []).filter((h) => h.kind === 'zip').map((h) => [0, h.many].map((k) => seen.home.length / 3 - points + fabric + h.first + k)),
    round: seen.round || seen.home, // the same, as round as it is drawn
    hidden: new Uint8Array(skinPoints), // nothing: what lay under fabric when it was cut does not stay there. `dents` keeps skin below what lies on it
    zips: about.zips,
    colours: turns.length,
    // zip or row of buttons number i: 0 closed, 1 all the way
    open(i, howFar) {
      const far = Math.min(1, Math.max(0, howFar));
      if (!rows[i]) return void (zips[i].to = far);
      rows[i].undone = rows[i].at.map((t) => t < far - 1e-6 || far === 1);
    },
    // one button of row i: undone or done up
    undo(i, k, undone = true) {
      rows[i].undone[k] = undone;
    },
    // how far zip i is open, or the share of its buttons that are undone; which ones
    opened: (i) => (rows[i] ? rows[i].undone.filter(Boolean).length / rows[i].undone.length : zips[i].to),
    undone: (i) => (rows[i] ? [...rows[i].undone] : null),
    belts: about.belts || [],
    // belt i so many percent tighter than it was sewn, or looser below 0
    buckle(i, percent) {
      buckled = buckled.map((v, k) => (k === i ? Math.min(0.2, Math.max(-0.2, percent / 100)) : v));
    },
    buckled: (i) => 100 * buckled[i],
    // how all of it is fastened, to be handed to other clothes that were made from the same outfit
    get fastened() {
      return { zips: zips.map((z, i) => (rows[i] ? [...rows[i].undone] : z.to)), belts: [...buckled] };
    },
    set fastened(as) {
      as.zips.forEach((v, i) => (rows[i] ? (rows[i].undone = [...v]) : (zips[i].to = v)));
      buckled = [...as.belts];
    },
    // What a finger can take hold of, where it is now: [{ kind: 'zip', 'button' or 'belt', of: the number for `open`, `undo` or `buckle`, k: which button,
    // place, looks: which way it faces, path: for a zip the places along it and how far along each is, 0 to 1 }]
    async handles() {
      if (!handles.length) return [];
      const d = await read(D, 0, 24 * points),
        at = (i, q = 0) => [d[6 * i + q], d[6 * i + q + 1], d[6 * i + q + 2]];
      return handles.map((h) => {
        const mean = [0, 0, 0, 0, 0, 0];
        for (let i = 0; i < h.many; i++) for (let q = 0; q < 6; q++) mean[q] += d[6 * (fabric + h.first + i) + q] / h.many;
        const a = p.trim_a[h.first], // the fabric below says which way it faces, as a solid part faces all ways
          out = { kind: h.kind, of: h.of, place: mean.slice(0, 3), looks: at(h.path ? p.slide_path[h.path[0]] : a, 3) };
        if (h.kind === 'button') out.k = rows[h.of].at.reduce((best, t, i, all) => (Math.abs(t - h.at) < Math.abs(all[best] - h.at) ? i : best), 0);
        if (h.path) {
          const all = [...p.slide_path.subarray(...h.path)],
            long = p.slide_far[h.path[1] - 1];
          out.path = all.map((i, k) => ({ place: at(i), far: p.slide_far[h.path[0] + k] / long }));
          out.looks = at(all[Math.min(all.length - 1, Math.round(zips[h.of].at * (all.length - 1)))], 3);
        }
        return out;
      });
    },
    // percent, for all or for each garment; above 0 tighter than the recipe says. It gets there in a third of a second, or at once if they are not worn yet:
    // nothing is jerked while somebody draws a slider
    tighten(percent, seconds = GLIDES) {
      wanted = about.garments.map((g, i) => Math.min(0.3, Math.max(-0.15, g.snug + (Array.isArray(percent) ? percent[i] : percent) / 100)));
      glides = first ? 0 : seconds;
      if (!glides) fits(wanted);
      known = Math.min(known, 1); // where they lie well is another place then: it is looked at again
    },
    // water, 0 to 1: everywhere, or around a place in the room
    soak(much = 1, place = null, reach = 0.08) {
      drop = { much, at: place, reach };
    },
    // metres a second
    blow(way) {
      wind = [...way];
    },
    // up to four balls that push the fabric, for a hand or a pointer: [{ at: [x, y, z], radius }]
    touch(list) {
      balls = list;
    },
    // A finger takes hold of the fabric where a line of sight meets it first, and pulls. from: the eye; way: where it looks, length 1; both in the room.
    // -> the place it holds, or null if there is no fabric. Then `pulls` says where the finger is, for every picture if you like, and `lets` lets go
    async grab(from, way, reach = 0.035) {
      const x = await read(X, 0, 16 * n);
      let at = -1;
      let best = Infinity;
      for (let i = 0; i < n; i++) {
        const d = [0, 1, 2].map((q) => x[4 * i + q] - from[q]);
        const deep = dot(d, way);
        const beside = Math.sqrt(Math.max(dot(d, d) - deep * deep, 0));
        if (deep > 0 && beside < Math.max(0.012, about.size) && deep + 2 * beside < best) [best, at] = [deep + 2 * beside, i];
      }
      if (at < 0) return null;
      // along the fabric, not through it: what lies behind stays where it is
      const far = new Map([[at, 0]]);
      for (const list = [at]; list.length; ) {
        const i = list.shift();
        for (const j of beside_(i)) {
          const long = far.get(i) + Math.hypot(...[0, 1, 2].map((q) => x[4 * i + q] - x[4 * j + q]));
          if (long < 2 * reach && long < (far.get(j) ?? Infinity) - 1e-9) (far.set(j, long), list.push(j));
        }
      }
      const much = new Float32Array(4 * n);
      let all = 0;
      for (const [i, long] of far) all += much[4 * i] = Math.exp(-2 * (long / reach) ** 2);
      for (const [i] of far) much.set([much[4 * i] / all, ...[0, 1, 2].map((q) => x[4 * i + q] - x[4 * at + q])], 4 * i);
      device.queue.writeBuffer(S, 4 * where.grab, much);
      const place = [0, 1, 2].map((q) => x[4 * at + q]);
      held = { from: place, to: place };
      return place;
    },
    pulls(to) {
      if (!held) return;
      const way = to.map((v, q) => v - held.from[q]);
      const much = Math.min(1, FARTHEST / (Math.hypot(...way) || 1)); // nobody can tear it
      held.to = held.from.map((v, q) => v + much * way[q]);
    },
    lets() {
      held = null;
    },
    // share: for every point of the character, 0 to 1, how much of the pressure of clothes the body itself gives way to, as `flesh.felt` of NeuralBody says.
    // There the dents are smaller, or it would give way twice. null: nowhere
    gives(share) {
      device.queue.writeBuffer(S, 4 * where.given, Float32Array.from(p.pick.subarray(0, p.soft.length), (i) => (share ? share[i] : 0)));
    },
    get held() {
      return held;
    },
    // what stands in the room, for clothes to lie on: rows of x, y, z of the middle, width, height, depth, turn, as NeuralHome gives them. Metres.
    // Those next to the character count
    furnish(rows) {
      boxes = rows;
    },
    // whatever has happened to the clothes: in so many seconds every point goes back to where it lay on the body when they sat well, along with whoever
    // wears them. On the way it runs through other fabric
    back(seconds = 0.35) {
      if (rides && state.lost) waits = Math.min(4 * waits, SETTLES[1]);
      homeward = goesBack = seconds;
    },
    get homeward() {
      return homeward;
    },
    // `back` leads to where `other` lies now, made from the same `prepared`; but only this once if they have sat well on somebody who stood
    aimAt(other) {
      const encoder = device.createCommandEncoder();
      if (known === 2 && !keeps) {
        encoder.copyBufferToBuffer(X, 16 * 13 * n, kept, 0, 16 * n);
        keeps = true;
      }
      encoder.copyBufferToBuffer(other.inside.X, 16 * 13 * n, X, 16 * 13 * n, 16 * n);
      device.queue.submit([encoder.finish()]);
      if (!keeps) known = upright ? 2 : 1;
    },
    // they lie at once as `other` does, and stay as wet as they are
    lieLike(other) {
      const from = other.inside,
        encoder = device.createCommandEncoder();
      encoder.copyBufferToBuffer(from.X, 0, X, 0, 16 * 8 * n);
      encoder.copyBufferToBuffer(from.X, 16 * 9 * n, X, 16 * 9 * n, 16 * 4 * n);
      encoder.copyBufferToBuffer(from.K, 0, K, 0, K.size);
      encoder.copyBufferToBuffer(from.C, 0, C, 0, C.size);
      device.queue.submit([encoder.finish()]);
      [before, were, hipsWere] = from.pose();
      first = state.lost = false;
      afresh();
      for (const k of ['astray', 'drawn', 'crossed', 'through', 'off']) state[k] = other.state[k];
    },
    // From now on NeDO moves the fabric whenever it can, see nedo.js: a second or two later, as its programs have to be loaded and made. Other clothes that ride
    // go on by themselves again. within: milliseconds that it may take for one picture. -> false if this device needs longer, or if it was called off meanwhile
    async ride({ within = Infinity } = {}) {
      if (nedo && !nedo.gone) return true;
      const mine = ++calls,
        { ride } = await import('./nedo.js'),
        K_AT = { NOW: 3 * b };
      if (destroyed || mine !== calls) return false;
      const got = await ride(device, p, { at: { ...at, ...K_AT }, S, X, K, rest: restOf(p, own, tighter, share), shut, limbs: bonesOfLimbs(p, about.hands || [], about.hips), hands: rods });
      const fast = within === Infinity || !lately || (await got.cost(lately, within)) <= within;
      if (destroyed || mine !== calls || !fast) got.end();
      else nedo = got;
      return nedo === got;
    },
    walk() {
      calls++;
      nedo?.end();
      nedo = null;
    },
    // whether NeDO has moved the fabric in the last picture
    get rides() {
      return rides;
    },
    get stands() {
      return upright && tall >= alone;
    },
    get rests() {
      return calm >= RESTS;
    },
    inside: { X, K, C, D, sewn: p, pose: () => [before, were, hipsWere] },
    get other() {
      return nedo;
    },
    share, // of what a slider asks for, for every triangle
    // for looking at the numbers: where the simulated points are, four numbers each
    fabric: () => read(X, 0, 16 * n),
    // where each of them would be if it had stayed at its place on the body, and how far from the skin that is
    belongs: () => read(X, 16 * 10 * n, 16 * n),
    speeds: () => read(X, 16 * 3 * n, 16 * n),
    wetness: () => read(X, 16 * 8 * n, 16 * n),
    skinNow: () => read(K, 16 * 3 * b, 16 * b),
    dented: () => read(K, 16 * 4 * b, 16 * b),
    shown: () => read(D, 0, 24 * points),
    destroy() {
      destroyed = true;
      nedo?.end();
      folds?.destroy();
      made.forEach((q) => q.destroy());
    },
  };
}
