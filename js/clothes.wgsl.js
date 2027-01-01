// The steps of the simulation. Every step works on all points at once; only `settle` goes colour by colour, so that no two points that pull
// on each other move at the same time. The energies are those of the solver in Python: stretch, fold, inertia, weight, contact, friction.
//
// S: what never changes. X: the fabric, sections of n. K: the skin, sections of b. A: numbers that many write at once, as whole numbers.
// C: lists. M: the bones. O: how far the soft body has moved each point of the character. D: what is drawn, and the dents in the skin.

export const clothesCode = (at, count, about) => {
  const name = (k) => k.toUpperCase();
  const list = (o, end = 'u') =>
    Object.entries(o)
      .map(([k, v]) => `const ${name(k)} = ${end ? v + end : Number.isInteger(v) ? v + '.0' : v};`)
      .join('\n');
  return /* wgsl */ `
${list(at)}
${list(count)}
${list({ ...about.moves, ...about.solver, ...about.water }, '')}
${list(Object.fromEntries(Object.entries(about.press).map(([k, v]) => ['p_' + k, v])), '')}
const POS = 0u; const OLD = N; const AIM = 2u * N; const VEL = 3u * N; const HELD = 4u * N; const ON = 5u * N; const WAY = 6u * N; const SLIDE = 7u * N; const SOAK = 8u * N; const PLACE_WAS = 9u * N; const PLACE = 10u * N; const AXIS = 11u * N; const HOME = 12u * N; const SAT = 13u * N;
const RAW = 0u; const OUT = B; const WAS = 2u * B; const NOW = 3u * B; const DENT = 4u * B; const FEEL_A = 5u * B; const FEEL_B = 6u * B; const LIMB_AT = 7u * B; const SCOUT_AT = LIMB_AT + L; const BALL = SCOUT_AT + SCOUTS_;
const PUSH = 0u; const NEXT_TO = 9u * N; const LOAD = 10u * N; const LIES = LOAD + 5u * U; const HEAD = LIES + 1u; const LONG = HEAD + 2u * BOXES; const SAFE = LONG + 2u; const AIR_AT = SAFE + 1u; const PART_OF = AIR_AT + 4u * AIR_WIDE * AIR_WIDE * AIR_WIDE; const COVERED = PART_OF + N; const CHECKED = COVERED + B; const WAITED = CHECKED + 3u; const TO_GO = WAITED + 1u; const SLIPS = TO_GO + 1u;
const NEAR_AT = 0u; const MANY_VT = N; const VT = 2u * N; const MANY_EE = VT + VT_MOST * N; const EE = MANY_EE + E;
const GAP = 2e-5; const CLOSE = 0.001; const HARD = 2.0; const HOLDS = 6400.0; const ASIDE = 0.01; const ALONG = 0.06; const WRONG = 0.012; const LONG_ONE = 0.045; const ASTRAY = 0.04; const WIDE = 0.03; const TUCKED = 0.007; const TAUTENS = 30.0; const NARROWS = 0.6; const SLIM = 0.8; const CATCHES = 12.0; const FORCE = 1e5; const STIFF = 64.0; const FAR = 1e6; const TINY = 1e9;
struct Frame {
  dt: f32, whole: f32, from_: f32, to: f32,
  wind: vec3f, first: u32,
  drop: vec3f, reach: f32,
  drops: f32, damp: f32, turn: u32, things: u32,
  balls: array<vec4f, 4>,
  zips: array<vec4f, 4>,
  closing: array<vec4f, 4>,
  jump: array<vec4f, 3>,
  boxes: array<vec4f, 16>,  // middle and sine of the turn, half the size and cosine
  slow: u32, since: f32, legs: f32, back: f32,  // in how many pictures what changes slowly is worked out; seconds since the skin was pressed; in how many pieces fabric goes its way in this step; in so many seconds all of it goes back to where it lay, see \`back\` in clothes.js
  hips: array<vec4f, 3>,  // how they go in this step, turning too: three rows, less the place itself
  hands: array<vec4f, 4>,  // each a rounded rod: its ends, and how thick it is
  slack: vec4f,  // while somebody lies on the floor: fabric that is jammed and drawn out more than this may slip, see \`letSlip\`; 1e9: none may. Then: 1 while they stand or walk, see \`room\`
  goes: vec4f,  // how fast the hips go, metres a second, without their turning
  grab: vec4f,  // where a finger pulls the fabric that it holds, and how hard, newtons a metre; 0: nobody pulls
}
struct Turn { start: u32, many: u32, more: vec2u }
@group(0) @binding(0) var<uniform> f: Frame;
@group(0) @binding(1) var<uniform> t: Turn;
@group(0) @binding(2) var<storage, read> S: array<u32>;
@group(0) @binding(3) var<storage, read_write> X: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> K: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> A: array<atomic<i32>>;
@group(0) @binding(6) var<storage, read_write> C: array<u32>;
@group(0) @binding(7) var<storage, read> M: array<vec4f>;
@group(0) @binding(8) var<storage, read> O: array<f32>;
@group(0) @binding(9) var<storage, read_write> D: array<f32>;

fn num(i: u32) -> f32 { return bitcast<f32>(S[i]); }
fn three(i: u32) -> vec3f { return vec3f(num(i), num(i + 1), num(i + 2)); }
fn ids(i: u32) -> vec3u { return vec3u(S[i], S[i + 1], S[i + 2]); }
// tanh, which some graphics drivers work out as sinh / cosh: both are endless from 89 on, and the quotient is no number
fn eased(x: f32) -> f32 { return tanh(clamp(x, -20.0, 20.0)); }
fn unit(a: vec3f) -> vec3f { return a / max(length(a), 1e-12); }
fn bone(j: u32, p: vec3f) -> vec3f { let q = vec4f(p, 1); return vec3f(dot(M[3 * j], q), dot(M[3 * j + 1], q), dot(M[3 * j + 2], q)); }
fn mass(i: u32) -> f32 { return num(MASS + i) * (1 + num(DRINKS + i) * X[SOAK + i].x); }
// how far a place is from box number k of the room, below 0 inside of it, and the way out
fn out(k: u32, p: vec3f) -> vec4f {
  let m = f.boxes[2 * k]; let h = f.boxes[2 * k + 1]; let d = p - m.xyz;
  let q = vec3f(d.x * h.w - d.z * m.w, d.y, d.x * m.w + d.z * h.w); let r = abs(q) - h.xyz; let o = max(r, vec3f(0)); var far = length(o);
  var n = o / max(far, 1e-9);
  if (far < 1e-6) { far = max(r.x, max(r.y, r.z)); n = select(vec3f(0), vec3f(1), r == vec3f(far)); }
  n *= sign(q); return vec4f(n.x * h.w + n.z * m.w, n.y, n.z * h.w - n.x * m.w, far);
}
// the middle of the limb at this point of the skin
fn middle(i: u32) -> vec3f { return bone(S[MAIN + i], three(CORE + 3 * i)); }
// How deep a place is in box number k, and the way out. A limb comes out where its middle is: an arm that lies half in a table goes up as a whole, not
// one half up and the other down. And where the middle itself is inside, somebody has fallen through the thing: then it does not count
fn outOf(k: u32, p: vec3f, reach: f32, limb: u32) -> vec4f {
  let q = out(k, p); if (q.w >= reach) { return vec4f(0); }
  let m = middle(limb); let c = out(k, m); if (c.w <= 0) { return vec4f(0); }
  var n = q.xyz; var deep = reach - q.w;
  if (q.w < -0.03 || dot(n, c.xyz) < -0.2) { n = c.xyz; deep = reach + dot(m - n * c.w - p, n); }
  return vec4f(n, max(deep, 0) * min(c.w / 0.02, 1));
}
// how much of the zip has been opened, and which point of it is free
fn isOpen(p: u32) -> bool {
  let z = S[PAIR_ZIP + p]; let a = f.zips[z / 4][z % 4];
  let order = select(num(PAIR_OPEN + p), num(PAIR_SHUT + p), f.closing[z / 4][z % 4] > 0.5);
  return a >= 1 || order < a - 1e-6;
}

// ---- the skin ----
@compute @workgroup_size(64) fn skinMove(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= B) { return; }
  let k = 3 * S[PICK + i];
  let p = three(SKIN + 3 * i) + vec3f(O[k], O[k + 1], O[k + 2]);
  var q = vec3f(0);
  for (var b = 0u; b < 4; b++) { let w = num(WEIGHTS + 4 * i + b); if (w > 0) { q += w * bone(S[BONES + 4 * i + b], p); } }
  K[RAW + i] = vec4f(q, K[RAW + i].w);
}
@compute @workgroup_size(64) fn skinLook(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= B) { return; }
  var n = vec3f(0);
  for (var k = S[SKIN_ROW + i]; k < S[SKIN_ROW + i + 1]; k++) {
    let c = ids(SKIN_FACES + 3 * S[SKIN_OF + k]); let a = K[RAW + c.x].xyz;
    n += cross(K[RAW + c.y].xyz - a, K[RAW + c.z].xyz - a);
  }
  K[OUT + i] = vec4f(unit(n), 0);
}
// how close a limb comes to the rest of the body, told at a few places. Every picture looks at a part of the rest; after the last part the
// closest of all counts
@compute @workgroup_size(16) fn limbFeel(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= L) { return; }
  let group = 4 * S[LIMB_SET + i]; let p = K[RAW + S[LIMB + i]].xyz; let close = num(SETS + group);
  let parts = select(1 + f.slow, 1u, f.first == 1); let part = f.turn % parts; let had = K[LIMB_AT + i];
  var best = select(had.y, close * close, part == 0);
  for (var k = S[SETS + group + 2] + part; k < S[SETS + group + 3]; k += parts) { let d = K[RAW + S[OTHER + k]].xyz - p; best = min(best, dot(d, d)); }
  let told = clamp((close - sqrt(best)) / (close - num(SETS + group + 1)), 0, 1);
  K[LIMB_AT + i] = vec4f(select(had.x, told, part == parts - 1), best, 0, 0);
}
// the skin as the fabric feels it: without what is pressed in, limbs thinner where they come close to the rest, and above the floor
@compute @workgroup_size(64) fn skinPlace(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= B) { return; }
  var want = 0.0;
  for (var k = 0u; k < 3; k++) { want += num(LIMB_SHARE + 3 * i + k) * K[LIMB_AT + S[LIMB_NEAR + 3 * i + k]].x; }
  let had = K[RAW + i].w;
  let much = select(had + clamp(want * num(FREE_SKIN + i) - had, -3 * f.whole, 9 * f.whole), want * num(FREE_SKIN + i), f.first == 1);
  K[RAW + i].w = much;
  let dent = K[DENT + i];
  var p = K[RAW + i].xyz - K[OUT + i].xyz * (dent.x + dent.y * dent.z);
  p = mix(p, middle(i), 0.85 * much);
  p.y = max(p.y, 0.010);
  // somebody who sits sinks into the seat a little: fabric lies between the two, so the skin that it feels ends above the seat
  for (var k = 0u; k < f.things; k++) { let o = outOf(k, p, 0.010, i); p += o.xyz * o.w; }
  K[WAS + i] = select(K[NOW + i], vec4f(p, 0), f.first == 1);
  K[NOW + i] = vec4f(p, 0);
}

// ---- where the fabric belongs ----
// Every point knows where on the body it was put on. It may slide along the limb by a hand's breadth, and to the side as far as the garment is wide
// there; from there on it is held back. So a sleeve stays on an arm that moves faster than fabric can follow, and trousers stay on in a fall
fn stuck(i: u32) -> vec3f {
  var p = vec3f(0); for (var k = 0u; k < 6; k++) { p += num(STILL_SHARES + 6 * i + k) * bone(S[STILL_BONES + 6 * i + k], three(STILL + 3 * i)); } return p;
}
// the same without mixing along the fabric: this place goes with the skin it was nearest to, so it is never inside a limb
fn athome(i: u32) -> vec3f {
  var p = vec3f(0); for (var k = 0u; k < 6; k++) { p += num(HOME_SHARES + 6 * i + k) * bone(S[HOME_BONES + 6 * i + k], three(HOME_STILL + 3 * i)); } return p;
}
// Where a point lay when the clothes sat well, carried along by the bones: folds and all, so nothing crosses there. Before that is known, as it was sewn
struct Carried { a: vec3f, b: vec3f, c: vec3f, at: vec3f }  // three columns and the place of the origin
fn carried(i: u32) -> Carried {
  var x = vec4f(0); var y = vec4f(0); var z = vec4f(0);
  for (var k = 0u; k < 6; k++) { let w = num(STILL_SHARES + 6 * i + k); let j = 3 * S[STILL_BONES + 6 * i + k]; x += w * M[j]; y += w * M[j + 1]; z += w * M[j + 2]; }
  return Carried(vec3f(x.x, y.x, z.x), vec3f(x.y, y.y, z.y), vec3f(x.z, y.z, z.z), vec3f(x.w, y.w, z.w));
}
fn sat(i: u32) -> vec3f { let q = X[SAT + i]; if (q.w == 0) { return stuck(i); } let m = carried(i); return m.a * q.x + m.b * q.y + m.c * q.z + m.at; }
@compute @workgroup_size(64) fn remember(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  let m = carried(i); let p = at_(i) - m.at; let u = cross(m.b, m.c); let much = dot(m.a, u); if (abs(much) < 0.2) { return; }
  X[SAT + i] = vec4f(dot(p, u), dot(p, cross(m.c, m.a)), dot(p, cross(m.a, m.b)), much) / much;
}
// A sleeve may slide and turn a little, but it stays around its arm. A point of it that is on the other side of the arm than it was put on has gone through:
// 1 on its own side, 0 a quarter around, below that on the wrong side
fn side(i: u32, p: vec3f) -> f32 {
  var c = vec3f(0); for (var k = 0u; k < 6; k++) { c += num(HOME_SHARES + 6 * i + k) * bone(S[HOME_BONES + 6 * i + k], three(INSIDE + 3 * i)); }
  let a = X[AXIS + i].xyz; var h = X[HOME + i].xyz - c; h -= a * dot(h, a); if (length(h) < 0.015) { return 1; }
  var d = p - c; d -= a * dot(d, a); return dot(d, h) / max(length(d) * length(h), 1e-9);
}
@compute @workgroup_size(64) fn place(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  let p = stuck(i); let was = X[PLACE + i]; let j = S[STILL_BONES + 6 * i]; let a = vec4f(three(LONG_WAY + 3 * i), 0);
  X[PLACE_WAS + i] = vec4f(select(was.xyz, p, f.first == 1), 0); X[PLACE + i] = vec4f(p, was.w);
  X[HOME + i] = vec4f(athome(i), X[HOME + i].w); if (f.back > 0) { atomicStore(&A[SLIPS + i], i32(1000 * f.back)); }
  X[AXIS + i] = vec4f(unit(vec3f(dot(M[3 * j], a), dot(M[3 * j + 1], a), dot(M[3 * j + 2], a))), 0);
}
// how far beyond that it is, to the side of the limb and along it
struct Astray { side: vec3f, along: vec3f }
// 1 for what lies close to somebody who whirls round, 0 for a skirt that hangs free, and for everybody else
fn whirled(i: u32) -> f32 { return f.slack.z * (1 - smoothstep(0.03, 0.10, X[PLACE + i].w)); }
fn astray(i: u32, p: vec3f, u: f32) -> Astray {
  if (X[SLIDE + i].w == 1) { return Astray(p - X[HOME + i].xyz, vec3f(0)); }
  let d = p - mix(X[PLACE_WAS + i].xyz, X[PLACE + i].xyz, u); let wide = X[PLACE + i].w; let a = X[AXIS + i].xyz; let l = dot(d, a); let r = d - a * l; let far = length(r);
  let over = far - mix(ASIDE + 2 * wide, 0.004, whirled(i)); let more = abs(l) - mix(ALONG + 2 * wide, 0.006, whirled(i));
  return Astray(r / max(far, 1e-9) * max(over, 0), a * sign(l) * max(more, 0));
}
fn hold_(s: ptr<function, Sum>, i: u32, p: vec3f) {
  let q = astray(i, p, f.to); let k = HOLDS * (1 + 60 * whirled(i)) * mass(i);
  if (any(q.side != vec3f(0))) { (*s).g += k * q.side; add(s, unit(q.side), k); }
  if (any(q.along != vec3f(0))) { (*s).g += k * q.along; add(s, unit(q.along), k); }
}

// ---- where the fabric lies ----
fn skinAt(i: u32, a: f32) -> vec3f { return mix(K[WAS + i].xyz, K[NOW + i].xyz, a); }
struct Spot { at: vec3f, share: vec3f }
fn closest(p: vec3f, a: vec3f, b: vec3f, c: vec3f) -> Spot {
  let ab = b - a; let ac = c - a; let ap = p - a;
  let d1 = dot(ab, ap); let d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) { return Spot(a, vec3f(1, 0, 0)); }
  let bp = p - b; let d3 = dot(ab, bp); let d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) { return Spot(b, vec3f(0, 1, 0)); }
  let vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { let v = d1 / max(d1 - d3, 1e-20); return Spot(a + v * ab, vec3f(1 - v, v, 0)); }
  let cp = p - c; let d5 = dot(ab, cp); let d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) { return Spot(c, vec3f(0, 0, 1)); }
  let vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { let w = d2 / max(d2 - d6, 1e-20); return Spot(a + w * ac, vec3f(1 - w, 0, w)); }
  let va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { let w = (d4 - d3) / max((d4 - d3) + (d5 - d6), 1e-20); return Spot(b + w * (c - b), vec3f(0, 1 - w, w)); }
  let s = 1 / max(va + vb + vc, 1e-20); let v = vb * s; let w = vc * s;
  return Spot(a + ab * v + ac * w, vec3f(1 - v - w, v, w));
}
// The skin is closed and its triangles all turn the same way: so the corner after this one, in every triangle around it, is each neighbour once.
// Where a skin is not closed (a handful of points of Alex) one neighbour may be missed; it is then reached over the others
fn after(i: u32, c: vec3u) -> u32 { return select(select(c.x, c.z, c.y == i), c.y, c.x == i); }
// from one point of the skin to its neighbours, as long as they are nearer
fn slide(from_: u32, p: vec3f, hops: i32, arm: bool) -> u32 {
  var near = from_; var d = skinAt(near, f.to) - p; var best = dot(d, d);
  for (var hop = 0; hop < hops; hop++) {
    var next = near;
    for (var k = S[SKIN_ROW + near]; k < S[SKIN_ROW + near + 1]; k++) {
      let c = after(near, ids(SKIN_FACES + 3 * S[SKIN_OF + k])); d = skinAt(c, f.to) - p;
      if (dot(d, d) < best && (arm || S[OF_HAND + c] == 0)) { best = dot(d, d); next = c; }
    }
    if (next == near) { break; }
    near = next;
  }
  return near;
}
@compute @workgroup_size(64) fn scout(@builtin(global_invocation_id) g: vec3u) { if (g.x < SCOUTS_) { K[SCOUT_AT + g.x] = vec4f(skinAt(S[SCOUTS + g.x], f.to), 0); } }
// Another part of the body may have come nearer than the one a point lies on: a few points all over the skin tell. A point that is already
// pressed into the skin stays where it is, or it would come out on the other side
@compute @workgroup_size(16) fn seek(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  let p = X[POS + i].xyz; var best = 1e9; var k = 0u; let arm = S[OF_ARM + i] == 1;
  if (f.first == 0 && (i + f.turn) % f.slow != 0) { C[NEAR_AT + i] = slide(C[NEAR_AT + i], p, 4, arm); return; }
  for (var j = 0u; j < SCOUTS_; j++) { let d = K[SCOUT_AT + j].xyz - p; let q = dot(d, d); if (q < best && (arm || S[OF_HAND + S[SCOUTS + j]] == 0)) { best = q; k = j; } }
  let other = slide(S[SCOUTS + k], p, 12, arm);
  if (f.first == 1) { C[NEAR_AT + i] = other; X[PLACE + i].w = distance(p, skinAt(other, f.to)); X[HOME + i].w = f32(other); return; }
  let near = slide(C[NEAR_AT + i], p, 4, arm); let d = p - skinAt(near, f.to); let r = p - skinAt(other, f.to);
  let inside = dot(d, K[OUT + near].xyz) < 0 && dot(d, d) < 0.0016;
  C[NEAR_AT + i] = select(near, other, dot(r, r) < dot(d, d) && !inside);
}
// whether a thread from this point runs through the body: then the skin would hold both its ends apart for ever
fn pierced(i: u32, p: vec3f, near: u32) -> bool {
  for (var k = S[FACE_ROW + i]; k < S[FACE_ROW + i + 1]; k++) {
    let q = S[FACE_OF + k]; let other = at_(S[FACES + 3 * (q / 4) + (q % 4 + 1) % 3]); let d = other - p;
    if (dot(d, d) < LONG_ONE * LONG_ONE) { continue; }
    let m = p + 0.5 * d; let v = slide(near, m, 8, S[OF_ARM + i] == 1); let deep = dot(skinAt(v, f.to) - m, K[OUT + v].xyz);
    if (deep > WRONG && distance(m, skinAt(v, f.to)) < 2 * deep) { return true; }
  }
  return false;
}
@compute @workgroup_size(64) fn lie(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  let p = X[POS + i].xyz; let near = slide(C[NEAR_AT + i], p, 4, S[OF_ARM + i] == 1);
  C[NEAR_AT + i] = near;
  var best = 1e9; var on = vec3f(0); var way = K[OUT + near].xyz; var slide = vec3f(0); var inside = false;
  for (var k = S[SKIN_ROW + near]; k < S[SKIN_ROW + near + 1]; k++) {
    let c = ids(SKIN_FACES + 3 * S[SKIN_OF + k]);
    let a = skinAt(c.x, f.to); let b = skinAt(c.y, f.to); let e = skinAt(c.z, f.to);
    let s = closest(p, a, b, e); let d = p - s.at; let far = dot(d, d);
    if (far < best) {
      best = far; on = s.at;
      let looks = K[OUT + c.x].xyz * s.share.x + K[OUT + c.y].xyz * s.share.y + K[OUT + c.z].xyz * s.share.z;
      way = select(unit(cross(b - a, e - a)), unit(d) * sign(dot(d, looks)), far > 1e-8); inside = dot(d, looks) < 0;
      slide = ((K[NOW + c.x].xyz - K[WAS + c.x].xyz) * s.share.x + (K[NOW + c.y].xyz - K[WAS + c.y].xyz) * s.share.y + (K[NOW + c.z].xyz - K[WAS + c.z].xyz) * s.share.z) * (f.to - f.from_);
    }
  }
  // deep in the body the nearest way out may be the wrong one: an arm has gone past it. Then it goes to its own side, see \`hold_\`
  let wrong = (inside && best > WRONG * WRONG) || side(i, p) < 0 || pierced(i, p, near);
  X[ON + i] = vec4f(on, select(0.0, 1.0, best < 0.0025 && !wrong));
  X[WAY + i] = vec4f(way, X[WAY + i].w);
  X[SLIDE + i] = vec4f(slide, select(0.0, 1.0, wrong));
}

// ---- the beginning and the end of a step ----
@compute @workgroup_size(64) fn begin(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  let p = X[POS + i].xyz; var v = X[VEL + i].xyz;
  let tight = X[WAY + i].w;  // belts, elastic and snug fabric hold on to the skin
  v = mix(v, X[SLIDE + i].xyz / f.dt, tight * (1 - exp(-CLING * f.dt)));
  // Whoever whirls round takes along what lies on them, or trousers would wind themselves round the legs; a skirt that hangs free flies out
  v = mix(v, limbWay(i) / f.dt, whirled(i));
  let z = S[ZIP_OF + i];  // an open zip falls apart, a closed point that gapes is pressed open
  if (z > 0) {
    let q = (z - 1) / 2; let side = (z - 1) % 2; let other = S[PAIR + 2 * q + 1 - side];
    var mid = vec3f(0); var many = 0.0;
    for (var k = S[EDGE_ROW + i]; k < S[EDGE_ROW + i + 1]; k++) { let j = S[EDGE_TO + k]; if (S[ZIP_OF + j] == 0) { mid += X[POS + j].xyz; many += 1; } }
    if (many > 0 && isOpen(q)) {
      let zip = S[PAIR_ZIP + q]; let order = num(PAIR_OPEN + q);
      let want = min(max(f.zips[zip / 4][zip % 4] - order, 0) * num(ZIP_LONG + zip) * 0.55, 0.07);
      let speed = max(want - length(p - X[POS + other].xyz), 0) / (2 * APART); let d = unit(mid / many - p);
      if (speed > 0) { v += d * clamp(speed - dot(v, d), 0, PART * f.dt); }
    }
  }
  if (dot(f.wind, f.wind) > 0) {
    var push = vec3f(0);
    for (var k = S[FACE_ROW + i]; k < S[FACE_ROW + i + 1]; k++) {
      let c = ids(FACES + 3 * (S[FACE_OF + k] / 4)); let a = X[POS + c.x].xyz;
      let n = cross(X[POS + c.y].xyz - a, X[POS + c.z].xyz - a) * 0.5;
      let w = f.wind - (X[VEL + c.x].xyz + X[VEL + c.y].xyz + X[VEL + c.z].xyz) / 3;
      push += AIR / 2 * n * (dot(w, n) / max(length(n), 1e-9)) * length(w);
    }
    v += clamp(push * f.dt / 3 / mass(i), vec3f(-1), vec3f(1));
  }
  X[OLD + i] = vec4f(p, 0);
  X[AIM + i] = vec4f(p + v * f.dt * f.damp - vec3f(0, GRAVITY * f.dt * f.dt, 0), 0);
  // what lies on the skin goes where the skin goes, the rest where it was going
  let near = C[NEAR_AT + i]; let skin = K[WAS + near].xyz; let along = (K[NOW + near].xyz - skin) * (f.to - f.from_);
  var u = select(v * f.dt, along, distance(skin, p) < 0.06);
  X[HELD + i] = vec4f(u, 0); u -= limbWay(i);
  if (i % f.slow != 0) { return; }  // the field is so wide that some of the points are enough to tell it
  let c = corner(p);
  for (var k = 0u; k < 27; k++) {
    let a = AIR_AT + 4 * air(c, k); let w = share(p, c, k);
    for (var q = 0u; q < 3; q++) { atomicAdd(&A[a + q], i32(w * u[q] * FAR)); }
    atomicAdd(&A[a + 3], i32(w * 1e4));
  }
}
// Fabric that lies in folds may hardly move against itself, see \`hold\`, and would lose a fast arm. So first every point goes along with its place on
// the body, so that a sleeve has the way of its arm and not that of the chest beside it; what is wide or around both legs goes with the hips
fn hipsWay(p: vec3f) -> vec3f { let q = vec4f(p, 1); return vec3f(dot(f.hips[0], q), dot(f.hips[1], q), dot(f.hips[2], q)); }
fn limbWay(i: u32) -> vec3f { return mix((X[PLACE + i].xyz - X[PLACE_WAS + i].xyz) * (f.to - f.from_), hipsWay(at_(i)), max(num(WITH_HIPS + i), smoothstep(0.05, 0.12, X[PLACE + i].w))); }
// What is left of its own way it shares with the air:
// a field on a wide grid, each knot the mean of what is around it. It changes so slowly from place to place that nothing can cross in it
fn corner(p: vec3f) -> vec3i { return vec3i(floor(p / AIR_CELL - 0.5)); }
fn air(c: vec3i, k: u32) -> u32 { let q = vec3u(c + vec3i(vec3u(k % 3, k / 3 % 3, k / 9))) % AIR_WIDE; return q.x + AIR_WIDE * (q.y + AIR_WIDE * q.z); }
fn share(p: vec3f, c: vec3i, k: u32) -> f32 {  // smooth, without kinks at the borders of the cells
  let r = p / AIR_CELL - vec3f(c); let w = array(0.5 * (1.5 - r) * (1.5 - r), 0.75 - (r - 1) * (r - 1), 0.5 * (r - 0.5) * (r - 0.5));
  return w[k % 3].x * w[k / 3 % 3].y * w[k / 9].z;
}
@compute @workgroup_size(256) fn still(@builtin(global_invocation_id) g: vec3u) { if (g.x < 4 * AIR_WIDE * AIR_WIDE * AIR_WIDE) { atomicStore(&A[AIR_AT + g.x], 0); } }
@compute @workgroup_size(64) fn drift(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  let p = X[POS + i].xyz; let c = corner(p); var u = limbWay(i);
  for (var k = 0u; k < 27; k++) {
    let a = AIR_AT + 4 * air(c, k); let w = share(p, c, k); let many = f32(atomicLoad(&A[a + 3])) / 1e4;
    if (many > 1e-3) { u += w * vec3f(vec3i(atomicLoad(&A[a]), atomicLoad(&A[a + 1]), atomicLoad(&A[a + 2]))) / FAR / many; }
  }
  // who is too far from its place on the body catches up on the way. Not a skirt: its place is on one leg, and in a squat that would pull it between the two
  let late = astray(i, p, f.from_); u -= (late.side + late.along) * (1 - exp(-CATCHES * f.dt)) * (1 - num(WITH_HIPS + i));
  let left = onItsWay(i); if (left > 1e-4) { let part = min(1, f.dt / left); let goes = X[PLACE + i].xyz - X[PLACE_WAS + i].xyz; u = goes * (f.to - f.from_) + (sat(i) - goes * (1 - f.from_) - p) * part; X[SLIDE + i] = vec4f(p + u, 0); return; }
  // the air does not blow into a chair: the closer, the less, so evenly that still nothing can cross in it
  for (var k = 0u; k < f.things; k++) { let q = out(k, p); if (q.w > AIR_CELL) { continue; }
    let c = out(k, middle(C[NEAR_AT + i])); if (c.w > 0 && dot(q.xyz, c.xyz) > -0.2) { u -= q.xyz * min(dot(u, q.xyz), 0) * clamp(1 - q.w / AIR_CELL, 0, 1) * min(c.w / 0.02, 1); } }
  X[SLIDE + i] = vec4f(p + u, 0);
}
// The next piece of the way there. Everything looks for what is near from where it is halfway: two that meet on the way are closest around there. So
// no piece may be longer than fabric looks around itself, and what a sleeve could run into has been seen before. Who had to wait catches up
@compute @workgroup_size(64) fn leg(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i == 0) { atomicStore(&A[SAFE], PARTS); atomicStore(&A[WAITED], 0); atomicStore(&A[TO_GO], i32(t.start)); }
  if (i >= N) { return; } atomicStore(&A[PART_OF + i], PARTS);
  X[HELD + i] = vec4f(hipsPiece(i) + wish(i, f32(t.start)), 0);
}
fn hipsPiece(i: u32) -> vec3f { return hipsWay(at_(i)) / f.legs; }
// how far a point wants to go beyond the hips in this piece; left: pieces to go
const PIECE = 0.85 * SEEK;
fn wish(i: u32, left: f32) -> vec3f { let u = (X[SLIDE + i].xyz - at_(i)) / left - hipsPiece(i); if (onItsWay(i) > 1e-4) { return u; } return u * min(1, select(1.5 * OWN, PIECE, f.legs > 1) / max(length(u), 1e-9)); }
// From halfway on nobody goes further than this, also who waits or has agreed on another way: so two that have not seen each other cannot meet either.
// The less room, the fewer pairs. But a skirt between the legs and a seat has to wait again and again, and could not catch up with so little
const ROOM = 0.004;
fn room(wish_: f32) -> f32 { return 0.5 * SEEK * (1 - f.slack.y) + min(0.5 * wish_ + ROOM, 0.5 * SEEK) * f.slack.y; }
// where folds lie squeezed together, even small differences in their ways are too much: they agree on what would run them into each other
fn along(i: u32, u: vec3f) { let o = PUSH + 9 * i; for (var a = 0u; a < 3; a++) { atomicAdd(&A[o + a], i32(u[a] * TINY)); } atomicAdd(&A[o + 3], 1); }
fn way(i: u32) -> vec3f { return X[HELD + i].xyz; }
// far: how far apart they are before; left: what is left of that, on the same side, when both have gone
fn tooFar(far: f32, left: f32) -> f32 { return max(0.6 * far + 0.8 * GAP - left, 0); }
fn gone(i: u32) -> vec3f { return at_(i) + way(i); }
fn agreePoints(i: u32) {
  for (var s = 0u; s < C[MANY_VT + i]; s++) {
    let v = ids(FACES + 3 * C[VT + VT_MOST * i + s]); let p = at_(i); let c = closest(p, at_(v.x), at_(v.y), at_(v.z)); var w = c.share;
    let far = distance(p, c.at); if (far < 1e-9) { continue; } let n = (p - c.at) / far;
    var left = far + dot(way(i) - way(v.x) * w.x - way(v.y) * w.y - way(v.z) * w.z, n);
    // what turns on its way comes closest at another spot than before: that one counts
    let e = closest(gone(i), gone(v.x), gone(v.y), gone(v.z));
    if (min(e.share.x, min(e.share.y, e.share.z)) > 1e-4) { w = e.share; left = dot(gone(i) - e.at, n); }
    let u = n * tooFar(far, left); if (dot(u, u) == 0) { continue; }
    let k = 1 / (1 + dot(w, w)); along(i, u * k); for (var a = 0u; a < 3; a++) { if (w[a] > 0) { along(v[a], -u * k * w[a]); } }
  }
}
fn agreeEdges(i: u32) {
  let a = S[EDGES + 2 * i]; let b = S[EDGES + 2 * i + 1];
  for (var s = 0u; s < C[MANY_EE + i]; s++) {
    let j = C[EE + EE_MOST * i + s]; let v = vec4u(a, b, S[EDGES + 2 * j], S[EDGES + 2 * j + 1]);
    let r = between(at_(v.x), at_(v.y), at_(v.z), at_(v.w)); var w = vec4f(1 - r.s, r.s, r.t - 1, -r.t);
    let far = length(r.apart); if (far < 1e-9) { continue; } let n = r.apart / far;
    var left = far + dot(way(v.x) * w.x + way(v.y) * w.y + way(v.z) * w.z + way(v.w) * w.w, n);
    let e = between(gone(v.x), gone(v.y), gone(v.z), gone(v.w));
    if (min(min(e.s, 1 - e.s), min(e.t, 1 - e.t)) > 1e-4) { w = vec4f(1 - e.s, e.s, e.t - 1, -e.t); left = dot(e.apart, n); }
    let u = n * tooFar(far, left); if (dot(u, u) == 0) { continue; }
    let k = 1 / dot(w, w); for (var q = 0u; q < 4; q++) { if (w[q] != 0) { along(v[q], u * k * w[q]); } }
  }
}
@compute @workgroup_size(64) fn agreeAll(@builtin(global_invocation_id) g: vec3u) { if (g.x < N) { agreePoints(g.x); } else if (g.x < N + E) { agreeEdges(g.x - N); } }
@compute @workgroup_size(64) fn agree(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; } let o = PUSH + 9 * i; let many = atomicExchange(&A[o + 3], 0);
  if (many > 0) { X[HELD + i] += vec4f(vec3f(vec3i(atomicExchange(&A[o], 0), atomicExchange(&A[o + 1], 0), atomicExchange(&A[o + 2], 0))) / TINY / sqrt(f32(many)), 0); }
}
// They may not have agreed in time. So every pair looks where it would end, and if that is too close or on the other side, its points go only a part
// of their own way, the largest that is safe for this pair. Then their other neighbours look again. The rest is the way of the hips. If there still
// is a pair that is not safe, all of the fabric goes with the hips: in that nothing can cross
const PARTS = 8;
fn part(i: u32) -> i32 { return atomicLoad(&A[PART_OF + i]); }
fn partly(i: u32, k: i32) -> vec3f {
  if (onItsWay(i) > 1e-4) { return at_(i) + way(i); }
  let hips = hipsPiece(i); let own = way(i) - hips; let far = dot(own, own); var most = 1.5 * OWN / max(sqrt(far), 1e-9);
  if (f.legs > 1) { let w = wish(i, f32(atomicLoad(&A[TO_GO]))); let r = room(length(w)); let b = 0.5 * dot(own, w); most = (b + sqrt(max(b * b - far * (0.25 * dot(w, w) - r * r), 0))) / max(far, 1e-12); }
  return at_(i) + hips + own * min(1, most) * f32(min(k, part(i))) / f32(PARTS);
}
fn wait(i: u32, k: i32) { if (atomicMin(&A[PART_OF + i], k) > k) { atomicStore(&A[WAITED], i32(t.many)); } }
// Four points go straight on. When do they lie in one plane? There a point is just running through a triangle, or an edge through an edge
fn full(a: vec3f, b: vec3f, c: vec3f, d: vec3f) -> f32 { return dot(cross(b - a, c - a), d - a); }
fn flatAt(a: vec3f, b: vec3f, c: vec3f, d: vec3f, a1: vec3f, b1: vec3f, c1: vec3f, d1: vec3f) -> f32 {
  let v0 = full(a, b, c, d); if (v0 * full(a1, b1, c1, d1) > 0) { return -1; }
  var from_ = 0.0; var to = 1.0;
  for (var k = 0; k < 8; k++) {
    let u = 0.5 * (from_ + to); if (full(mix(a, a1, u), mix(b, b1, u), mix(c, c1, u), mix(d, d1, u)) * v0 > 0) { from_ = u; } else { to = u; }
  }
  return 0.5 * (from_ + to);
}
const THROUGH = 5e-4; const LEFT = 0.2;  // so close is through; and so much of what was between them has to be left
fn surePoints(i: u32) {
  let p = at_(i);
  for (var s = 0u; s < C[MANY_VT + i]; s++) {
    let v = ids(FACES + 3 * C[VT + VT_MOST * i + s]); let a = at_(v.x); let b = at_(v.y); let c = at_(v.z); let far = distance(p, closest(p, a, b, c).at); var k = PARTS;
    for (; k > 0; k--) {
      let p1 = partly(i, k); let a1 = partly(v.x, k); let b1 = partly(v.y, k); let c1 = partly(v.z, k);
      if (distance(p1, closest(p1, a1, b1, c1).at) < LEFT * far) { continue; }
      let u = flatAt(a, b, c, p, a1, b1, c1, p1); if (u < 0) { break; }
      let q = mix(p, p1, u); if (distance(q, closest(q, mix(a, a1, u), mix(b, b1, u), mix(c, c1, u)).at) > THROUGH) { break; }
    }
    if (k == PARTS) { continue; } if (t.start == 1) { atomicMin(&A[SAFE], 0); }
    wait(i, k); wait(v.x, k); wait(v.y, k); wait(v.z, k);
  }
}
fn sureEdges(i: u32) {
  let a = S[EDGES + 2 * i]; let b = S[EDGES + 2 * i + 1]; let pa = at_(a); let pb = at_(b);
  for (var s = 0u; s < C[MANY_EE + i]; s++) {
    let j = C[EE + EE_MOST * i + s]; let c = S[EDGES + 2 * j]; let d = S[EDGES + 2 * j + 1]; let pc = at_(c); let pd = at_(d); let far = length(between(pa, pb, pc, pd).apart); var k = PARTS;
    for (; k > 0; k--) {
      let a1 = partly(a, k); let b1 = partly(b, k); let c1 = partly(c, k); let d1 = partly(d, k);
      if (length(between(a1, b1, c1, d1).apart) < LEFT * far) { continue; }
      let u = flatAt(pa, pb, pc, pd, a1, b1, c1, d1); if (u < 0) { break; }
      if (length(between(mix(pa, a1, u), mix(pb, b1, u), mix(pc, c1, u), mix(pd, d1, u)).apart) > THROUGH) { break; }
    }
    if (k == PARTS) { continue; } if (t.start == 1) { atomicMin(&A[SAFE], 0); }
    wait(a, k); wait(b, k); wait(c, k); wait(d, k);
  }
}
// t.many: the how manieth time they look. When nobody had to wait the last time, all is well
@compute @workgroup_size(64) fn sure(@builtin(global_invocation_id) g: vec3u) {
  if (t.many > 1 && atomicLoad(&A[WAITED]) + 1 < i32(t.many)) { return; }
  if (g.x < N) { surePoints(g.x); } else if (g.x < N + E) { sureEdges(g.x - N); }
}
@compute @workgroup_size(64) fn go(@builtin(global_invocation_id) g: vec3u) { let i = g.x; if (i < N) { X[POS + i] = vec4f(partly(i, atomicLoad(&A[SAFE])), 0); } }
@compute @workgroup_size(64) fn guess(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  // as much of its weight as made it faster in the last step: what hangs or lies stays there, what falls falls
  X[POS + i] = vec4f(within(i, X[AIM + i].xyz + vec3f(0, (1 - X[VEL + i].w) * GRAVITY * f.dt * f.dt, 0)), 0);
}
@compute @workgroup_size(64) fn finish(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  var p = X[POS + i].xyz; var v = (p - X[OLD + i].xyz) / f.dt;
  // the way home is no swing: whoever was on it goes on as fast as the hips do, or the hem flies on when it arrives
  if (onItsWay(i) > 1e-4) { v = f.goes.xyz; }
  let fast = length(v); if (fast > FASTEST) { v *= FASTEST / fast; }
  if (p.y < 0) { p = within(i, vec3f(p.x, 0, p.z)); v.y = max(v.y, 0); }
  let falls = clamp((X[VEL + i].y - v.y) / (GRAVITY * f.dt), 0, 1);
  X[POS + i] = vec4f(p, 0); X[VEL + i] = vec4f(v, falls);
}

${`const RODS = ${about.limbs.length}; const ARMS_ = ${2 * (about.hands || []).length}; const ROD_ENDS = array<vec4f, ${Math.max(2, 2 * about.limbs.length)}>(${(about.limbs.length ? about.limbs.flat() : [[], []]).map((q) => `vec4f(${q})`)});`}
// Is it still worn as it was put on? Counts the points that are further from their place on the body than fabric can hang, and the triangles that are drawn
// out to more than twice their size, and how often an edge or a bone runs through a triangle, see \`look\` in clothes.js
fn pierces(p: vec3f, way: vec3f, a: vec3f, b: vec3f, c: vec3f) -> bool { return where_(p, way, a, b, c) >= 0; }
// how much of the way it has gone there, or -1
fn where_(p: vec3f, way: vec3f, a: vec3f, b: vec3f, c: vec3f) -> f32 {
  let u = b - a; let v = c - a; let n = cross(way, v); let det = dot(u, n); if (abs(det) < 1e-15) { return -1; }
  let r = p - a; let s = dot(r, n) / det; let m = cross(r, u); let t_ = dot(way, m) / det; let on = dot(v, m) / det;
  return select(-1, on, s >= 0 && t_ >= 0 && s + t_ <= 1 && on >= 0 && on <= 1);
}
// Some movements push an upper arm deep into the chest itself. What lies there is across its bone, and sits well all the same. Whether this place on the bone, or
// one a step before or after it, is under the skin of the trunk, or on it: the bone of an arm that sticks in a shirt is at least 4 cm away, as thick as an arm is
fn inTrunk(p: vec3f, step: vec3f) -> bool {
  for (var side_ = -1; side_ <= 1; side_++) {
    let q = p + f32(side_) * step; var near = 0u; var best = 1e9;
    for (var j = 0u; j < SCOUTS_; j++) { let i = S[SCOUTS + j]; let d = distance(skinAt(i, f.to), q); if (d < best && S[SKIN_ARM + i] == 0) { best = d; near = i; } }
    for (var hop = 0; hop < 12; hop++) {
      let from_ = near;
      for (var k = S[SKIN_ROW + from_]; k < S[SKIN_ROW + from_ + 1]; k++) {
        let c = after(from_, ids(SKIN_FACES + 3 * S[SKIN_OF + k])); let d = distance(skinAt(c, f.to), q); if (d < best && S[SKIN_ARM + c] == 0) { best = d; near = c; }
      }
      if (near == from_) { break; }
    }
    if (best < 0.012 || (best < 0.03 && dot(skinAt(near, f.to) - q, K[OUT + near].xyz) > 0)) { return true; }  // further away the side says nothing
  }
  return false;
}
// Fabric that is squeezed in an armpit or under somebody who lies on it cannot slide any more: where folds touch, nobody may go further than to the next one.
// Its threads would be drawn out until the arm has gone. And what has run through other fabric would hang on to it. Both slip for some milliseconds: they run
// through other fabric on their way to where they lay when the clothes sat well, where nothing crosses. When they have arrived all is as ever
const SLIPS_FOR = 400; const JAMMED = 0.001;
fn onItsWay(i: u32) -> f32 { return f32(atomicLoad(&A[SLIPS + i])) / 1000 - f.whole * f.from_; }  // seconds, from the beginning of this step on
fn slips(i: u32) -> bool { return onItsWay(i) > select(f.dt, 0, t.start == 1) + 1e-4; }  // t.start: 1 on the way, 0 when it has gone its way in this step
// not a skirt: its place is on one leg or the other, and in a squat it would go between the two and into the seat
fn skirt(i: u32) -> bool { return num(WITH_HIPS + i) > 0.5; }
fn letSlip(i: u32) { if (f.slack.x < 100 && atomicLoad(&A[SLIPS + i]) <= 0 && !skirt(i)) { atomicStore(&A[SLIPS + i], SLIPS_FOR); } }
fn drawn(k: u32, a: vec3f, b: vec3f, c: vec3f) -> f32 {
  let D_ = three(REST + 4 * k); let f0 = (b - a) * D_.x; let f1 = (b - a) * D_.y + (c - a) * D_.z; return sqrt(max(dot(f0, f0), dot(f1, f1)));
}
// how far a triangle is drawn out, 1 is as it was cut. Only what would be less so where it sat well counts: with both arms thrown up a sleeve has no such place
fn drawnOut(k: u32) -> f32 {
  let c = ids(FACES + 3 * k); let long = drawn(k, at_(c.x), at_(c.y), at_(c.z)); if (long < 1.5) { return long; }
  return select(1, long, !(long < 1.3 * drawn(k, sat(c.x), sat(c.y), sat(c.z))));
}
@compute @workgroup_size(64) fn slacken(@builtin(global_invocation_id) g: vec3u) {
  let k = g.x; if (k < N) { atomicSub(&A[SLIPS + k], min(atomicLoad(&A[SLIPS + k]), i32(1000 * f.whole))); }
  if (k >= F || drawnOut(k) < f.slack.x) { return; }
  let c = ids(FACES + 3 * k); let far = min(atomicLoad(&A[NEXT_TO + c.x]), min(atomicLoad(&A[NEXT_TO + c.y]), atomicLoad(&A[NEXT_TO + c.z])));
  if (f32(far) / FAR < JAMMED) { letSlip(c.x); letSlip(c.y); letSlip(c.z); }
}
fn crossings(i: u32) -> i32 {
  let v = vec2u(S[EDGES + 2 * i], S[EDGES + 2 * i + 1]); let p = at_(v.x); let way = at_(v.y) - p; let mid = p + way / 2; let a = S[SAME + v.x]; let b = S[SAME + v.y];
  let home = cell(mid, FACE_CELL); let reach = length(way) / 2 + 0.01; var many = 0;
  for (var n = 0; n < 28; n++) {
    let c = home + vec3i(n % 3, n / 3 % 3, n / 9) - 1; var k = atomicLoad(&A[select(HEAD + box(c), LONG, n == 27)]); var steps = 0;
    while (k >= 0 && steps < 400) {
      steps++; let q = u32(k); let ball = K[BALL + q]; k = nextOf(ball);
      if (beyond(ball.xyz, mid, fract(ball.w) + reach) || (n < 27 && any(cell(ball.xyz, FACE_CELL) != c))) { continue; }
      let w = ids(FACES + 3 * q); let e = vec3u(S[SAME + w.x], S[SAME + w.y], S[SAME + w.z]); if (any(e == vec3u(a)) || any(e == vec3u(b))) { continue; }
      if (pierces(p, way, at_(w.x), at_(w.y), at_(w.z))) { many++; letSlip(v.x); letSlip(v.y); letSlip(w.x); letSlip(w.y); letSlip(w.z); }
    }
  }
  return many;
}
@compute @workgroup_size(64) fn check(@builtin(global_invocation_id) g: vec3u) {
  if (g.x < N) { let q = astray(g.x, at_(g.x), f.to); if (length(q.side) + length(q.along) > ASTRAY) { atomicAdd(&A[CHECKED], 1); }
    return; }
  let k = g.x - N; if (k >= F) { if (k < F + E) { atomicAdd(&A[CHECKED + 2], crossings(k - F)); } return; }
  let long = drawnOut(k); if (!(long < 2)) { atomicAdd(&A[CHECKED + 1], select(10, 1, long < 4)); }  // a few that stand out like spikes are seen as well
  let c = ids(FACES + 3 * k); if (drawn(k, sat(c.x), sat(c.y), sat(c.z)) > 2) { atomicAdd(&A[CHECKED + 1], 65536); }
  // fabric lies on the skin, so none can lie across a bone: if it does, an arm sticks through the side of a shirt
  // Forearm and shin end before the wrist and the ankle: a cuff that slips over a bent wrist lies across it and is worn well
  var ends = ROD_ENDS;  // not every browser looks things up in a constant
  for (var l = 0; l < RODS; l++) {
    let a = ends[2 * l]; let b = ends[2 * l + 1]; let p = bone(u32(a.w), mix(a.xyz, b.xyz, 0.15));
    let way = bone(u32(b.w), mix(a.xyz, b.xyz, select(1.0, 0.85, l % 2 == 1))) - p; let on = where_(p, way, at_(c.x), at_(c.y), at_(c.z)); if (on < 0) { continue; }
    if (l >= ARMS_ || !inTrunk(p + on * way, 0.04 * unit(way))) { atomicAdd(&A[CHECKED + 2], 65536); }
  }
}

// ---- fabric on fabric ----
fn cell(p: vec3f, size: f32) -> vec3i { return vec3i(floor(p / size)); }
fn box(c: vec3i) -> u32 { return ((u32(c.x) * 73856093u) ^ (u32(c.y) * 19349663u) ^ (u32(c.z) * 83492791u)) % BOXES; }
fn at_(i: u32) -> vec3f { return X[POS + i].xyz; }
@compute @workgroup_size(256) fn clear(@builtin(global_invocation_id) g: vec3u) {
  if (g.x < 2 * BOXES + 2) { atomicStore(&A[HEAD + g.x], -1); }
  if (g.x < N) { atomicStore(&A[NEXT_TO + g.x], i32(SEEK * FAR)); }
}
// on the way: where a point is halfway, see \`leg\`
fn halfway(i: u32) -> vec3f { return at_(i) + select(vec3f(0), 0.5 * way(i), t.start == 1); }
// what is larger than usual, or drawn out, is in a list of its own: so the boxes can be small, and still nothing is missed
@compute @workgroup_size(64) fn sort(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x;
  if (i < F) {
    let c = ids(FACES + 3 * i); let a = halfway(c.x); let b = halfway(c.y); let d = halfway(c.z); let mid = (a + b + d) / 3;
    let size = sqrt(max(dot(a - mid, a - mid), max(dot(b - mid, b - mid), dot(d - mid, d - mid))));
    let list = select(HEAD + box(cell(mid, FACE_CELL)), LONG, size + SEEK > FACE_CELL);
    K[BALL + i] = linked(mid, size, atomicExchange(&A[list], i32(i)));
  }
  if (i < E) {
    let a = halfway(S[EDGES + 2 * i]); let b = halfway(S[EDGES + 2 * i + 1]); let mid = (a + b) / 2; let size = distance(a, b);
    let list = select(HEAD + BOXES + box(cell(mid, EDGE_CELL)), LONG + 1, size + SEEK > EDGE_CELL);
    K[BALL + F + i] = linked(mid, size / 2, atomicExchange(&A[list], i32(i)));
  }
}
// The balls around triangles and edges are lists, one for each box. The next one of the list is kept in the same number as the size, before the point:
// so the card has to fetch only once for each. The size is rounded up by what such a number can lose
fn linked(mid: vec3f, size: f32, next: i32) -> vec4f { return vec4f(mid, f32(next + 1) + min(size + LOST, 0.9)); }
fn nextOf(ball: vec4f) -> i32 { return i32(ball.w) - 1; }
fn beyond(a: vec3f, b: vec3f, far: f32) -> bool { let d = a - b; return dot(d, d) >= far * far; }
fn closer(i: u32, far: f32) { atomicMin(&A[NEXT_TO + i], i32(far * FAR)); }
// Pairs up to here are written down: those that may touch, and on the way all that could meet
fn roomOf(i: u32) -> f32 { return select(1.5 * OWN, room(length(way(i) - hipsPiece(i))), t.start == 1); }
fn findPoints(i: u32) {
  let p = halfway(i); let me = S[SAME + i]; let home = cell(p, FACE_CELL); var many = 0u; var nearest = SEEK; let on_way = t.start == 1; let goes = roomOf(i);
  var held: array<f32, VT_MOST>; if (slips(i)) { C[MANY_VT + i] = 0; return; }
  for (var b = 0; b < 28; b++) {
    let c = home + vec3i(b % 3, b / 3 % 3, b / 9) - 1; var k = atomicLoad(&A[select(HEAD + box(c), LONG, b == 27)]); var steps = 0;
    while (k >= 0 && steps < 400) {
      steps++; let q = u32(k); let ball = K[BALL + q]; k = nextOf(ball);
      if (beyond(ball.xyz, p, fract(ball.w) + SEEK) || (b < 27 && any(cell(ball.xyz, FACE_CELL) != c))) { continue; }  // too far, or another place with the same number
      let v = ids(FACES + 3 * q); let u = halfway(v.x); let w = halfway(v.y); let o = halfway(v.z);
      if (S[SAME + v.x] == me || S[SAME + v.y] == me || S[SAME + v.z] == me || slips(v.x) || slips(v.y) || slips(v.z)) { continue; }
      if (any(max(min(u, min(w, o)) - p, p - max(u, max(w, o))) > vec3f(SEEK))) { continue; }
      let far = distance(p, closest(p, u, w, o).at); if (far >= SEEK) { continue; }
      if (!on_way) { nearest = min(nearest, far); closer(v.x, far); closer(v.y, far); closer(v.z, far); }
      if (far > goes + max(roomOf(v.x), max(roomOf(v.y), roomOf(v.z)))) { continue; }
      var slot = many;
      if (many == VT_MOST) { slot = 0u; for (var s = 1u; s < VT_MOST; s++) { if (held[s] > held[slot]) { slot = s; } } if (held[slot] <= far) { continue; } } else { many++; }
      held[slot] = far; C[VT + VT_MOST * i + slot] = q;
    }
  }
  if (!on_way) { closer(i, nearest); } C[MANY_VT + i] = many;
}
struct Pair { s: f32, t: f32, apart: vec3f }
fn between(a: vec3f, b: vec3f, c: vec3f, d: vec3f) -> Pair {
  let u = b - a; let v = d - c; let w = a - c;
  let A_ = dot(u, u); let B_ = dot(u, v); let C_ = dot(v, v); let D_ = dot(u, w); let E_ = dot(v, w); let den = A_ * C_ - B_ * B_;
  var s = 0.5; if (den > 1e-7 * A_ * C_) { s = clamp((B_ * E_ - C_ * D_) / den, 0, 1); }
  var t_ = (B_ * s + E_) / max(C_, 1e-20);
  if (t_ < 0) { t_ = 0; s = clamp(-D_ / max(A_, 1e-20), 0, 1); } else if (t_ > 1) { t_ = 1; s = clamp((B_ - D_) / max(A_, 1e-20), 0, 1); }
  return Pair(s, t_, a + u * s - c - v * t_);
}
fn findEdges(i: u32) {
  let v = vec2u(S[EDGES + 2 * i], S[EDGES + 2 * i + 1]); let p = halfway(v.x); let q = halfway(v.y); let home = cell((p + q) / 2, EDGE_CELL); let on_way = t.start == 1; let goes = max(roomOf(v.x), roomOf(v.y));
  let lo = min(p, q) - SEEK; let hi = max(p, q) + SEEK; let a = S[SAME + v.x]; let b = S[SAME + v.y]; var many = 0u; var nearest = SEEK;
  var held: array<f32, EE_MOST>; if (slips(v.x) || slips(v.y)) { C[MANY_EE + i] = 0; return; }
  let way = q - p; let far_ = dot(way, way); let long = sqrt(far_) + SEEK > EDGE_CELL;
  // its own box and half of those around it: the others look for this one. Then the long ones, which look only for each other
  for (var n = select(13, 27, long); n < 28; n++) {
    let c = home + vec3i(n % 3, n / 3 % 3, n / 9) - 1; var k = atomicLoad(&A[select(HEAD + BOXES + box(c), LONG + 1, n == 27)]); var steps = 0;
    while (k >= 0 && steps < 600) {
      steps++; let j = u32(k); let ball = K[BALL + F + j]; k = nextOf(ball); if ((n == 13 || long) && j <= i) { continue; }
      let on = p + way * clamp(dot(ball.xyz - p, way) / max(far_, 1e-20), 0, 1);
      if (beyond(ball.xyz, on, fract(ball.w) + SEEK) || (n < 27 && any(cell(ball.xyz, EDGE_CELL) != c))) { continue; }
      let w = vec2u(S[EDGES + 2 * j], S[EDGES + 2 * j + 1]); let r = halfway(w.x); let o = halfway(w.y);
      if (any(min(r, o) > hi) || any(max(r, o) < lo)) { continue; }
      let e = S[SAME + w.x]; let h = S[SAME + w.y]; if (a == e || a == h || b == e || b == h || slips(w.x) || slips(w.y)) { continue; }
      let far = length(between(p, q, r, o).apart); if (far >= SEEK) { continue; }
      if (!on_way) { nearest = min(nearest, far); closer(w.x, far); closer(w.y, far); }
      if (far > goes + max(roomOf(w.x), roomOf(w.y))) { continue; }
      var slot = many;
      if (many == EE_MOST) { slot = 0u; for (var s = 1u; s < EE_MOST; s++) { if (held[s] > held[slot]) { slot = s; } } if (held[slot] <= far) { continue; } } else { many++; }
      held[slot] = far; C[EE + EE_MOST * i + slot] = j;
    }
  }
  if (!on_way) { closer(v.x, nearest); closer(v.y, nearest); } C[MANY_EE + i] = many;
}
@compute @workgroup_size(16) fn find(@builtin(global_invocation_id) g: vec3u) { if (g.x < N) { findPoints(g.x); } else if (g.x < N + E) { findEdges(g.x - N); } }
// from here no point may go further than this until everything is looked for again. As every point stays within less than half of its
// distance to the others, nothing can run through anything. A smallest gap stays, wide enough for the precision of the numbers
@compute @workgroup_size(64) fn hold(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  let far = f32(atomicLoad(&A[NEXT_TO + i])) / FAR;
  X[HELD + i] = vec4f(X[POS + i].xyz, max(0.42 * (far - GAP), 0.1 * far));
}
fn within(i: u32, p: vec3f) -> vec3f {
  let h = X[HELD + i]; let d = p - h.xyz; let far = length(d);
  return select(h.xyz + d * (h.w / max(far, 1e-12)), p, far <= h.w);
}
fn push(i: u32, force: vec3f, n: vec3f, k: f32, slip: f32) {
  let o = PUSH + 9 * i;
  for (var a = 0u; a < 3; a++) { atomicAdd(&A[o + a], i32(clamp(force[a], -1000, 1000) * FORCE)); }
  let d = vec3f(slip) + (k - slip) * n * n;
  for (var a = 0u; a < 3; a++) { atomicAdd(&A[o + 3 + a], i32(d[a] * STIFF)); }
  atomicAdd(&A[o + 6], i32((k - slip) * n.x * n.y * STIFF)); atomicAdd(&A[o + 7], i32((k - slip) * n.x * n.z * STIFF)); atomicAdd(&A[o + 8], i32((k - slip) * n.y * n.z * STIFF));
}
// load: how hard two places push each other off; slip: how much friction holds, newtons and newtons a metre
struct Touch { force: vec3f, n: vec3f, k: f32, slip: f32 }
fn touch(apart: vec3f, moved: vec3f, radius: f32, firm: f32, rub: f32) -> Touch {
  let far = length(apart); if (far >= radius || far < 1e-9) { return Touch(vec3f(0), vec3f(0), 0, 0); }
  var q = press(apart / far, radius - far, moved, radius, firm, rub);
  if (far < CLOSE) {  // folds in the bend of a knee are squeezed harder than that can hold
    let d = max(far, 5e-5); q.force += HARD * (CLOSE / d - 1) * q.n; q.k += HARD * CLOSE / (d * d);
  }
  return q;
}
fn press(n: vec3f, deep: f32, moved: vec3f, radius: f32, firm: f32, rub: f32) -> Touch {
  let load = firm * deep / radius * deep; let along = moved - n * dot(moved, n); let slid = length(along); let start = SLIP * f.dt; let r = min(slid / start, 1.0);
  let slip = rub * load * select(1 / max(slid, 1e-9), (2 - r) / start, slid < start);
  return Touch(load * n - slip * along, n, 2 * firm * deep / radius, slip);
}
fn moved(i: u32) -> vec3f { return X[POS + i].xyz - X[OLD + i].xyz; }
// each of the four corners may move at the same time, so each counts as if it had to do its part of the way twice
fn touchPoints(i: u32) {
  for (var s = 0u; s < C[MANY_VT + i]; s++) {
    let v = ids(FACES + 3 * C[VT + VT_MOST * i + s]); let p = at_(i); let c = closest(p, at_(v.x), at_(v.y), at_(v.z)); let w = c.share;
    let q = touch(p - c.at, moved(i) - moved(v.x) * w.x - moved(v.y) * w.y - moved(v.z) * w.z, OWN, OWN_FIRM, (num(ON_CLOTH + i) + num(ON_CLOTH + v.x)) / 2);
    if (q.k == 0) { continue; }
    push(i, q.force, q.n, 2 * q.k, 2 * q.slip);
    for (var a = 0u; a < 3; a++) { if (w[a] > 0) { push(v[a], -q.force * w[a], q.n, 2 * q.k * w[a], 2 * q.slip * w[a]); } }
  }
}
fn touchEdges(i: u32) {
  let a = S[EDGES + 2 * i]; let b = S[EDGES + 2 * i + 1];
  for (var s = 0u; s < C[MANY_EE + i]; s++) {
    let j = C[EE + EE_MOST * i + s]; let c = S[EDGES + 2 * j]; let d = S[EDGES + 2 * j + 1];
    let r = between(at_(a), at_(b), at_(c), at_(d)); let w = vec4f(1 - r.s, r.s, 1 - r.t, r.t); let v = vec4u(a, b, c, d);
    // at the end of an edge the corner itself is counted among the points
    if (min(min(w.x, w.y), min(w.z, w.w)) < 1e-4) { continue; }
    let q = touch(r.apart, moved(a) * w.x + moved(b) * w.y - moved(c) * w.z - moved(d) * w.w, OWN, OWN_FIRM, (num(ON_CLOTH + a) + num(ON_CLOTH + c)) / 2);
    if (q.k == 0) { continue; }
    for (var k = 0u; k < 4; k++) { push(v[k], q.force * w[k] * select(1.0, -1.0, k > 1), q.n, 2 * q.k * w[k], 2 * q.slip * w[k]); }
  }
}
@compute @workgroup_size(64) fn touchAll(@builtin(global_invocation_id) g: vec3u) { if (g.x < N) { touchPoints(g.x); } else if (g.x < N + E) { touchEdges(g.x - N); } }

// ---- one point after another looks for its best place ----
struct Sum { g: vec3f, d: vec3f, o: vec3f }  // slope; stiffness: xx yy zz, xy xz yz
fn add(s: ptr<function, Sum>, a: vec3f, k: f32) { (*s).d += k * a * a; (*s).o += k * vec3f(a.x * a.y, a.x * a.z, a.y * a.z); }
fn stretch(s: ptr<function, Sum>, k: u32) {
  let q = S[FACE_OF + k]; let face = q / 4; let corner = q % 4; let c = ids(FACES + 3 * face); let a = at_(c.x);
  let D_ = three(REST + 4 * face); let area = num(REST + 4 * face + 3);
  let u = at_(c.y) - a; let v = at_(c.z) - a; let f0 = u * D_.x; let f1 = u * D_.y + v * D_.z;
  let n = cross(f0, f1); let r = max(length(n), 1e-6); let m = n / r;
  let mu = num(STRETCH + face); let bulk = num(AREA + face) ;
  let p = bulk * (r - 1) - mu;
  // how much this corner moves the two directions of the fabric
  var w = vec2f(D_.x, D_.y); if (corner == 2) { w = vec2f(0, D_.z); } if (corner == 0) { w = vec2f(-D_.x, -D_.y - D_.z); }
  let j = w.x * cross(f1, m) + w.y * cross(m, f0);
  (*s).g += area * (mu * (f0 * w.x + f1 * w.y) + p * j);
  let own = area * mu * dot(w, w); (*s).d += vec3f(own);
  add(s, j, area * bulk);
  // drawn out, it also resists being bent out of its plane
  let out = f1 * w.x - f0 * w.y;
  if (p > 0) { add(s, m, area * p * dot(out, out) / r); }
  // drawn out so far that its threads are taut, and only by getting narrower does it get any longer: see tautOf in clothes.js
  let half_ = (dot(f0, f0) + dot(f1, f1)) / 2; let diff = (dot(f0, f0) - dot(f1, f1)) / 2 + 1e-9; let both = dot(f0, f1); let apart = sqrt(diff * diff + both * both);
  let long_ = sqrt(half_ + apart); let wide_ = sqrt(max(half_ - apart, 0)); let over = long_ + NARROWS * max(wide_, SLIM) - num(TAUT + face);
  if (over > 0) {
    let turn = 0.5 * atan2(both, diff); let e = vec2f(cos(turn), sin(turn)); let o = vec2f(-e.y, e.x);  // the pull and across it, in the fabric
    let d = dot(w, e) * (f0 * e.x + f1 * e.y) / long_ + select(0.0, NARROWS, wide_ > SLIM) * dot(w, o) * (f0 * o.x + f1 * o.y) / max(wide_, SLIM);
    let k = TAUTENS * mu; (*s).g += area * k * over * d; add(s, d, area * k); (*s).d += vec3f(area * k * over * dot(w, w));
  }
}
fn fold(s: ptr<function, Sum>, k: u32) {
  let q = S[HINGE_OF + k]; let h = q / 4; let corner = q % 4; let o = HINGE + 4 * h; let weight = num(FOLD + h);
  let x0 = at_(S[o]); let x1 = at_(S[o + 1]); let x2 = at_(S[o + 2]); let x3 = at_(S[o + 3]);
  let e = x3 - x2; let el = length(e); let n1 = cross(x2 - x0, x3 - x0); let n2 = cross(x3 - x1, x2 - x1); let l1 = length(n1); let l2 = length(n2);
  if (l1 < 1e-7 || l2 < 1e-7 || el < 1e-6) { return; }
  let a = n1 / l1; let b = n2 / l2; let angle = atan2(dot(e / el, cross(a, b)), dot(a, b));
  // the slope of the angle for each corner
  let g0 = -el / l1 * a; let g1 = -el / l2 * b; let ee = el * el;
  let s0 = dot(x3 - x0, e) / ee; let s1 = dot(x3 - x1, e) / ee;
  var d = g0; if (corner == 1) { d = g1; } if (corner == 2) { d = -s0 * g0 - s1 * g1; } if (corner == 3) { d = -(1 - s0) * g0 - (1 - s1) * g1; }
  (*s).g += weight * angle * d; add(s, d, weight);
}
fn feel(s: ptr<function, Sum>, q: Touch) { (*s).g -= q.force; (*s).d += vec3f(q.slip); add(s, q.n, q.k - q.slip); }
@compute @workgroup_size(16) fn settle(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= t.many) { return; }
  let i = S[ORDER + t.start + g.x]; let p = at_(i); let m = mass(i) / (f.dt * f.dt);
  var s = Sum(m * (p - X[AIM + i].xyz), vec3f(m), vec3f(0));
  for (var k = S[FACE_ROW + i]; k < S[FACE_ROW + i + 1]; k++) { stretch(&s, k); }
  for (var k = S[HINGE_ROW + i]; k < S[HINGE_ROW + i + 1]; k++) { fold(&s, k); }
  let z = S[ZIP_OF + i];
  if (z > 0) { let q = (z - 1) / 2; if (!isOpen(q)) { let d = p - at_(S[PAIR + 2 * q + 1 - (z - 1) % 2]); s.g += ZIP_K * d; s.d += vec3f(ZIP_K); } }
  let on = X[ON + i]; let go = p - X[OLD + i].xyz;
  if (on.w > 0) { let n = X[WAY + i].xyz; let deep = RADIUS - dot(p - on.xyz, n); if (deep > 0) { feel(&s, press(n, deep, go - X[SLIDE + i].xyz, RADIUS, FIRM, num(ON_SKIN + i))); } }
  let low = RADIUS - (p.y + GROUND); if (low > 0) { feel(&s, press(vec3f(0, 1, 0), low, go, RADIUS, FIRM, num(ON_SKIN + i))); }
  for (var k = 0; k < 4; k++) { let b = f.balls[k]; if (b.w > 0) { let d = p - b.xyz; let deep = RADIUS - (length(d) - b.w); if (deep > 0) { feel(&s, press(unit(d), deep, vec3f(0), RADIUS, FIRM, 0)); } } }
  if (f.grab.w > 0) { let w = num(GRAB + 4 * i) * f.grab.w; if (w > 0) { s.g += w * (p - f.grab.xyz - three(GRAB + 4 * i + 1)); s.d += vec3f(w); } }
  hold_(&s, i, p);
  // a hand pushes a skirt towards the body, never away from it: it does not get caught in it
  if (S[OF_ARM + i] == 0) { for (var k = 0; k < 4; k += 2) {
    let a = f.hands[k]; let b = f.hands[k + 1].xyz - a.xyz; if (a.w == 0) { continue; }
    let d = p - a.xyz - b * clamp(dot(p - a.xyz, b) / max(dot(b, b), 1e-9), 0, 1); let n = unit(d); let deep = RADIUS + a.w - length(d);
    if (deep > 0 && dot(n, X[WAY + i].xyz) < 0.2) { feel(&s, press(n, min(deep, 2 * RADIUS), vec3f(0), RADIUS, 0.3 * FIRM, 0)); }
  } }
  for (var k = 0u; k < f.things; k++) { let q = outOf(k, p, RADIUS - GROUND, C[NEAR_AT + i]); if (q.w > 0) { feel(&s, press(q.xyz, min(q.w, 4 * RADIUS), go, RADIUS, FIRM, num(ON_SKIN + i))); } }
  let o = PUSH + 9 * i;
  s.g -= vec3f(vec3i(atomicExchange(&A[o], 0), atomicExchange(&A[o + 1], 0), atomicExchange(&A[o + 2], 0))) / FORCE;
  s.d += vec3f(vec3i(atomicExchange(&A[o + 3], 0), atomicExchange(&A[o + 4], 0), atomicExchange(&A[o + 5], 0))) / STIFF;
  s.o += vec3f(vec3i(atomicExchange(&A[o + 6], 0), atomicExchange(&A[o + 7], 0), atomicExchange(&A[o + 8], 0))) / STIFF;
  // the best step for this point alone
  let a = s.d.x; let b = s.d.y; let c = s.d.z; let d = s.o.x; let e = s.o.y; let h = s.o.z;
  let inv = vec3f(b * c - h * h, e * h - d * c, d * h - e * b); let det = a * inv.x + d * inv.y + e * inv.z;
  if (!(abs(det) > 1e-20)) { return; }
  let r = s.g / det;
  let step = vec3f(dot(inv, r), dot(vec3f(inv.y, a * c - e * e, d * e - a * h), r), dot(vec3f(inv.z, d * e - a * h, a * b - d * d), r));
  let q = within(i, p - step);
  if (all(q == q)) { X[POS + i] = vec4f(q, 0); }
}

// ---- tight cloth presses into the skin ----
fn pull(i: u32) -> vec3f {
  var g = vec3f(0);
  for (var k = S[FACE_ROW + i]; k < S[FACE_ROW + i + 1]; k++) {
    let q = S[FACE_OF + k]; let face = q / 4; let corner = q % 4; let c = ids(FACES + 3 * face); let a = at_(c.x);
    let D_ = three(REST + 4 * face); let u = at_(c.y) - a; let v = at_(c.z) - a; let f0 = u * D_.x; let f1 = u * D_.y + v * D_.z;
    let n = cross(f0, f1); let r = max(length(n), 1e-6); let mu = num(STRETCH + face);
    let grip = (three(GRIP + 3 * c.x) + three(GRIP + 3 * c.y) + three(GRIP + 3 * c.z)) / 3;
    let longest = sqrt(max(dot(f0, f0) + dot(f1, f1) - 1, 1.0));
    let size = num(REST + 4 * face + 3) * (grip.x + grip.y / mu / (1 + P_EASING * (longest - 1)));
    let p = ((num(AREA + face)) * (r - 1) - mu) / r;
    var w = vec2f(D_.x, D_.y); if (corner == 2) { w = vec2f(0, D_.z); } if (corner == 0) { w = vec2f(-D_.x, -D_.y - D_.z); }
    g += size * ((mu * f0 + p * cross(f1, n)) * w.x + (mu * f1 + p * cross(n, f0)) * w.y);
  }
  return -g;
}
fn bared(i: u32) -> vec3f { return K[RAW + i].xyz - K[OUT + i].xyz * K[DENT + i].x; }
@compute @workgroup_size(64) fn pressClear(@builtin(global_invocation_id) g: vec3u) { if (g.x < 5 * U + 1) { atomicStore(&A[LOAD + g.x], 0); } }
@compute @workgroup_size(16) fn pressLoad(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  let near = C[NEAR_AT + i]; let u = S[UNDER_AT + near]; X[WAY + i].w = 0;
  if (u == 0) { return; }
  let x = at_(i); let r = x - K[RAW + near].xyz; let n = K[OUT + near].xyz; let h = dot(r, n); let dent = K[DENT + near];
  if (!(h < P_NEAR && h > -0.02 - dent.x && dot(r, r) < 0.0009)) { return; }
  X[WAY + i].w = dent.y;
  let load = max(-dot(pull(i), n), 0); let above = h + dent.x + dent.y * dent.z;
  let up = select(0.0, max(above - OVER, 0), above < RADIUS);
  var all_ = 1e-12; var w: array<f32, 19>;
  for (var k = 0u; k < 19; k++) {
    let q = S[FEELS + FELT * (u - 1) + k]; w[k] = 0; if (num(FELT_NARROW + 19 * (u - 1) + k) <= 0) { continue; }
    let d = x - K[RAW + q].xyz; w[k] = exp(-dot(d, d) / (2 * PUSHES * PUSHES)) * num(SKIN_AREA + q); all_ += w[k];
  }
  for (var k = 0u; k < 19; k++) {
    let v = S[UNDER_AT + S[FEELS + FELT * (u - 1) + k]]; let s = w[k] / all_; if (v == 0 || s <= 0) { continue; }
    let o = LOAD + 5 * (v - 1);
    atomicAdd(&A[o], i32(s * load * 1e6)); atomicAdd(&A[o + 1], i32(s * num(GRIP + 3 * i + 2) * 1e8)); atomicAdd(&A[o + 2], i32(s * up * 1e8));
    atomicAdd(&A[o + 3], i32(s * select(0.0, 1.0, up > 0) * 1e6)); atomicAdd(&A[o + 4], i32(s * 1e6));
  }
  var mine = 0.0; for (var k = S[FACE_ROW + i]; k < S[FACE_ROW + i + 1]; k++) { mine += num(REST + 4 * (S[FACE_OF + k] / 4) + 3) / 3; }
  atomicAdd(&A[LIES], i32(mine * 1e6));
}
fn restLoad() -> f32 { return P_REST + P_WEIGHT * WEIGHS / max(f32(atomicLoad(&A[LIES])) / 1e6, 0.01); }
@compute @workgroup_size(64) fn pressOne(@builtin(global_invocation_id) g: vec3u) {
  let u = g.x; if (u >= U) { return; } let i = S[UNDER + u]; let o = LOAD + 5 * u;
  let p = f32(atomicLoad(&A[o])) / 1e6 / num(SKIN_AREA + i); let all_ = f32(atomicLoad(&A[o + 4])) / 1e6;
  let ridge = f32(atomicLoad(&A[o + 1])) / 1e8 / max(all_, 0.05); let up = f32(atomicLoad(&A[o + 2])) / 1e8 / max(f32(atomicLoad(&A[o + 3])) / 1e6, 0.05);
  let w = P_GIVE * num(SOFT + i) * max(p - restLoad(), 0); K[FEEL_A + i] = vec4f(w, w * w + P_FREE * P_FREE, p, ridge); K[FEEL_B + i] = vec4f(0, 0, up, 0);
}
fn loose(i: u32) -> f32 { return clamp(num(SOFT + i) / 0.4, 0.1, 1); }
@compute @workgroup_size(16) fn pressTwo(@builtin(global_invocation_id) g: vec3u) {
  let u = g.x; if (u >= U) { return; } let i = S[UNDER + u]; let me = K[FEEL_A + i]; var room = 0.0; var w = 0.0;
  for (var k = 0u; k < FELT; k++) { let q = S[FEELS + FELT * u + k]; let b = K[FEEL_A + q].x; room += me.y / (me.y + P_LESS * b * b) * loose(q) * num(FELT_BROAD + FELT * u + k); }
  for (var k = 0u; k < 19; k++) { let q = S[FEELS + FELT * u + k]; let most = 0.002 + 0.012 * num(SOFT + q); w += most * eased(K[FEEL_A + q].x / most) * num(FELT_NARROW + 19 * u + k); }
  w *= P_BROAD + (1 - P_BROAD) * min(room / P_ROOM, 1.0);
  K[FEEL_B + i].x = w; K[FEEL_B + i].y = P_BESIDE * w / max(room, 0.2);
}
// Where the body itself gives way to clothes as a whole, see presses in wardrobe.js, it is not pressed in point by point as well: that would leave lumps between
// the points of the fabric
@compute @workgroup_size(16) fn pressThree(@builtin(global_invocation_id) g: vec3u) {
  let u = g.x; if (u >= U) { return; } let i = S[UNDER + u]; let me = K[FEEL_A + i]; let b = K[FEEL_B + i]; var out = 0.0;
  for (var k = 0u; k < FELT; k++) { out += K[FEEL_B + S[FEELS + FELT * u + k]].y * num(FELT_BROAD + FELT * u + k); }
  let q = me.x / P_FREE; out *= loose(i) / (1 + q * q);
  let tight = clamp((me.z - restLoad()) / P_HUG, 0, 1); let mine = 1 - 0.75 * num(GIVEN + i) * smoothstep(0.45, 0.75, num(SOFT + i));
  let goal = mine * b.x - mine * P_SWELL * eased(out / P_SWELL) + me.w * tight * loose(i);
  let k = 1 - exp(-f.since / P_LAG); let d = K[DENT + i];
  K[DENT + i] = vec4f(d.x + (goal - d.x) * k, d.y + (tight - d.y) * k, d.z + (b.z - d.z) * k, d.w);
}

// ---- water ----
@compute @workgroup_size(64) fn soak(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  var w = X[SOAK + i].x;
  if (f.drops > 0) { w = max(w, f.drops * select(1.0, clamp(1.5 - distance(at_(i), f.drop) / f.reach, 0, 1), f.reach > 0)); }
  X[SOAK + i] = vec4f(w, w, 0, 0);
}
@compute @workgroup_size(64) fn dry(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  let have = num(MASS + i) * num(DRINKS + i); let p = at_(i); var w = X[SOAK + i].y; let mine = w; var got = 0.0;
  for (var k = S[EDGE_ROW + i]; k < S[EDGE_ROW + i + 1]; k++) {
    let j = S[EDGE_TO + k]; let other = X[SOAK + j].y; let d = p - at_(j); let falls = clamp(d.y / max(length(d), 1e-6), -1, 1);
    got -= (CREEP * (mine - other) + DOWN * select(other, mine, falls > 0) * falls) * min(have, num(MASS + j) * num(DRINKS + j)) * f.whole / 3;
  }
  w = max(w + got / have, 0); if (w > DRIPS) { w -= (w - DRIPS) * min(1.0, 0.4 * f.whole); }
  w -= clamp(w / DAMP, 0.1, 1) * f.whole / num(DRY_LONG + i);
  X[SOAK + i].x = select(clamp(w, 0, 1), 0.0, w < 1e-3);
}

// ---- put somewhere else ----
fn jumped(p: vec3f, w: f32) -> vec4f { let q = vec4f(p, w); return vec4f(dot(f.jump[0], q), dot(f.jump[1], q), dot(f.jump[2], q), 0); }
// the clothes, and the skin of the last picture, go along with the hips in one piece
@compute @workgroup_size(64) fn jumpFabric(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; } X[POS + i] = jumped(X[POS + i].xyz, 1); X[VEL + i] = jumped(X[VEL + i].xyz, 0); X[PLACE + i] = vec4f(jumped(X[PLACE + i].xyz, 1).xyz, X[PLACE + i].w);
}
@compute @workgroup_size(64) fn jumpSkin(@builtin(global_invocation_id) g: vec3u) { let i = g.x; if (i < B) { K[NOW + i] = jumped(K[NOW + i].xyz, 1); } }
// into quite another pose: as if it stuck to the skin
@compute @workgroup_size(64) fn carry(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  var p = sat(i); p.y = max(p.y, 0); X[POS + i] = vec4f(p, 0); X[OLD + i] = X[POS + i]; X[VEL + i] = vec4f(0); X[WAY + i] = vec4f(0);
}

// ---- what is drawn: place and direction of every point, 24 bytes each ----
fn shown(i: u32) -> vec3f { return vec3f(D[6 * i], D[6 * i + 1], D[6 * i + 2]); }
fn looks(i: u32) -> vec3f { return vec3f(D[6 * i + 3], D[6 * i + 4], D[6 * i + 5]); }
// An arm that is thrown up can be faster than its sleeve, and for a moment runs through it. What is on the wrong side of the arm is on its way back, and is
// drawn already where that way ends: so the sleeve is never seen beside the arm
fn worn(j: u32) -> vec3f { let p = at_(j); return mix(X[HOME + j].xyz, p, smoothstep(0.0, 0.5, side(j, p))); }
// Tight fabric pulls the two sides of a closed zip or button front a few millimetres apart, and one would look in between. In a real garment a strip of fabric
// lies under it, so closed points are drawn at one place, in the middle
fn joined(j: u32) -> vec3f {
  let z = S[ZIP_OF + j]; if (z == 0) { return worn(j); }
  let q = (z - 1) / 2; if (isOpen(q)) { return worn(j); }
  return 0.5 * (worn(j) + worn(S[PAIR + 2 * q + 1 - (z - 1) % 2]));
}
const LIFTS = 0.004;
fn show(i: u32, p: vec3f) { D[6 * i] = p.x; D[6 * i + 1] = p.y; D[6 * i + 2] = p.z; }
@compute @workgroup_size(64) fn drawPlace(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= SHOWN_FABRIC) { return; } var p = vec3f(0); var home = vec3f(0); var most = 0.0; var own = i; var wet = 0.0;
  for (var k = S[FINER_START + i]; k < S[FINER_START + i + 1]; k++) { let w = num(FINER_SHARE + k); let j = S[FINER_FROM + k]; p += w * joined(j); home += w * X[HOME + j].xyz; wet += w * X[SOAK + j].x; if (w > most) { most = w; own = j; } }
  var near = C[NEAR_AT + own]; let first = u32(X[HOME + own].w); let above = num(ABOVE + i); var best = 1e9; var on = vec3f(0); var way = vec3f(0); var under = vec3u(0);
  if (distance(bared(first), p) < distance(bared(near), p)) { near = first; } var look = near;
  for (var hop = 0; hop < 16; hop++) {
    var d = bared(look) - p; var b = dot(d, d); let from_ = look;
    for (var k = S[SKIN_ROW + from_]; k < S[SKIN_ROW + from_ + 1]; k++) { let c = after(from_, ids(SKIN_FACES + 3 * S[SKIN_OF + k])); d = bared(c) - p; if (dot(d, d) < b) { b = dot(d, d); look = c; } }
    if (look == from_) { break; }
  }
  for (var k = S[SKIN_ROW + look]; k < S[SKIN_ROW + look + 1]; k++) {
    let c = ids(SKIN_FACES + 3 * S[SKIN_OF + k]); let a = bared(c.x); let b = bared(c.y); let e = bared(c.z); let s = closest(p, a, b, e); let far = distance(p, s.at);
    if (far < best) { best = far; on = s.at; under = c; way = unit(K[OUT + c.x].xyz * s.share.x + K[OUT + c.y].xyz * s.share.y + K[OUT + c.z].xyz * s.share.z); }
  }
  // lifted out of the skin. What has gone deep into a limb is drawn at its place on it, where it will be in a moment: else the arm would show through
  let d = p - on; let side = sign(dot(d, way));
  // It is lifted softly, little by little before it touches: an edge between what is lifted and what is not would show as a bump in tight fabric
  let high = best * side; let over = high - above; let lifted = above + 0.5 * (over + sqrt(over * over + LIFTS * LIFTS));
  if (best < 0.03 && (high < above || side > 0)) { p = mix(on + select(way, unit(d) * side, best > 1e-4) * lifted, select(home, p, side > 0), smoothstep(0.012, 0.025, best)); }
  else if (high < above && best < 0.08) { p = home; }
  show(i, p); D[WETS + i] = wet; D[GAPS + i] = select(0.05, max(best * side, above), best < 0.05);
  if (best < WIDE) { for (var k = 0; k < 3; k++) { atomicStore(&A[COVERED + under[k]], i32(i) + 1); } }
}
@compute @workgroup_size(64) fn drawLook(@builtin(global_invocation_id) g: vec3u) {
  let i = t.start + g.x; if (g.x >= t.many) { return; } var n = vec3f(0);
  for (var k = S[SHOWN_ROW + i]; k < S[SHOWN_ROW + i + 1]; k++) { let c = ids(SHOWN + 3 * S[SHOWN_OF + k]); let a = shown(c.x); n += cross(shown(c.y) - a, shown(c.z) - a); }
  n = unit(n); D[6 * i + 3] = n.x; D[6 * i + 4] = n.y; D[6 * i + 5] = n.z;
}
@compute @workgroup_size(64) fn drawTrims(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= TRIMS) { return; } let a = S[TRIM_A + i]; let b = S[TRIM_B + i]; var w = num(TRIM_W + i); let o = three(TRIM_OFF + 3 * i);
  let firm = w > 1.5; if (firm) { w -= 2; }
  let along = unit(shown(b) - shown(a)); var n = mix(looks(a), looks(b), w); n = unit(n - along * dot(n, along));
  if (firm) {  // leather stands upright round the waist, whichever way the fabric turns under the bust or over the hips
    let up = unit(vec3f(M[3 * HIPS].y, M[3 * HIPS + 1].y, M[3 * HIPS + 2].y)); var level = unit(cross(along, up)); if (dot(level, n) < 0) { level = -level; }
    let rise = unit(cross(level, along)); n = unit(level + rise * clamp(dot(n, rise) / max(dot(n, level), 0.1), -TILT, TILT));
  }
  show(SHOWN_FABRIC + i, mix(shown(a), shown(b), w) + along * o.x + cross(n, along) * o.y + n * o.z);
}
// How far the clothes press every point of the character in, in the numbers of its file. Skin with fabric close to it is drawn a little deeper: between two
// points of the fabric it would look through. Skin can be much finer than fabric, so not every point of it is told by a point of the fabric. Those between
// ask their neighbours, picture after picture, until all know which one is near
@compute @workgroup_size(64) fn drawDents(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= B) { return; } let p = bared(i); var best = 1.0; var who = 0;
  for (var k = S[SKIN_ROW + i]; k < S[SKIN_ROW + i + 1]; k++) {
    let c = ids(SKIN_FACES + 3 * S[SKIN_OF + k]);
    for (var j = 0; j < 3; j++) { let q = atomicLoad(&A[COVERED + c[j]]); if (q > 0 && q != who) { let far = distance(shown(u32(q - 1)), p); if (far < best) { best = far; who = q; } } }
  }
  for (var hop = 0; hop < 3 && who > 0 && best < 3 * WIDE; hop++) {  // and the fabric slides: is one beside it nearer by now?
    let q = u32(who - 1); let from_ = who;
    for (var k = S[SHOWN_ROW + q]; k < S[SHOWN_ROW + q + 1]; k++) { let c = ids(SHOWN + 3 * S[SHOWN_OF + k]); for (var j = 0; j < 3; j++) { let far = distance(shown(c[j]), p); if (far < best) { best = far; who = i32(c[j]) + 1; } } }
    if (who == from_) { break; }
  }
  atomicStore(&A[COVERED + i], who);
  // quickly in when fabric comes down on it, slowly out again
  let goal = TUCKED * (1 - smoothstep(0.6 * WIDE, WIDE, best)); let had = K[DENT + i].w; let deep = mix(had, goal, select(0.15, 0.7, goal > had)); K[DENT + i].w = deep;
  // skin that swells up beside what presses it would come through the fabric, so there it does not
  let press = K[DENT + i].x; let d = -three(SKIN_LOOK + 3 * i) * (mix(press, max(press, 0), deep / TUCKED) + deep);
  for (var k = S[OWN_ROW + i]; k < S[OWN_ROW + i + 1]; k++) {
    let j = S[OWN_OF + k]; let o = DENTS + 3 * j; D[o] = d.x; D[o + 1] = d.y; D[o + 2] = d.z; D[PRESSURE + j] = K[FEEL_A + i].z;
  }
}
`;
};
