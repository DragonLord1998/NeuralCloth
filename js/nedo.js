// A second solver for the clothes: NeDO, a small network that says how all points of the fabric go best, with DAT, which lets nothing run through anything.
//   the method    https://github.com/zhojyu/nedo
//   on a page     nedo-web-sim 0.7.0, https://github.com/scottstts/NeDO-Web-Sim, Apache 2.0; unchanged in ../vendor/nedo-web-sim
//
// What makes a garment stays what it is: the cut, how firm every triangle and every fold is, how much every point weighs, how it rubs. All of that is written
// into the buffers of nedo-web-sim, point by point, instead of the one fabric for the whole cloth that it offers. How deep the skin gives way is worked out by
// clothes.js as always, and the skin that NeDO feels is that one. It goes on being clothes.js that puts clothes on, brings them back after a leap, opens zips
// and lays them on furniture; see `rides` there for when which of them moves the fabric.
const HZ = 120, // steps a second,
  ASKS = 5, // and how often the network is asked in each
  MOST = 8, // steps in one picture
  GAP = 0.003, // metres between skin and fabric
  IN = 0.005, // so far under the skin lies the one that NeDO feels, and it keeps fabric away from that by as much more: where fabric is put on, its points lie on the skin,
  // but its triangles are flat and cut through whatever bulges between them. DAT only works from a start in which nothing runs through anything
  RINGS = 3, // rows of skin past what fabric touches as it was sewn
  ROOM = 0.04, // an arm that is moved into the chest stays so far away from it here: clothes.js lets it through there as well, and DAT would hold fast what lies between
  NEAR = 0.05, // if it is as near to it as this; at twice the distance it goes where it likes
  FLESH = 3000, // N/m: how firmly a point of the skin goes back to its place where flesh is soft,
  BONE = 6, // and so many times as firmly over a bone
  SKIN = 800, // N/m, how firm the skin is along itself
  RUBS = 3, // the skin itself: as much as the fabric does, so this is only a limit
  HOLDS = 1.5; // belts, elastic and drawstrings do not slip

const worlds = new WeakMap(); // one for every device: its programs take a while to make

export function openNedo(device) {
  if (!worlds.has(device)) {
    const world = make(device);
    world.catch(() => worlds.delete(device));
    worlds.set(device, world);
  }
  return worlds.get(device);
}
async function make(device) {
  const { createWorld } = await import('../vendor/nedo-web-sim/dist/index.js');
  return createWorld({
    device,
    precision: 'auto',
    fixedDt: 1 / HZ,
    solverIterations: ASKS,
    kinematicInterpolation: true,
    preloadPipelines: ['cloth', 'selfContact', 'animatedBody'],
    contact: { refreshMode: 'dat-exact', queryRadius: 0.009 + IN, clothContactRadius: 0.0015, bodyContactRadius: GAP, bodyContactStiffness: 1000 },
  });
}

// points that are one: sewn together, or the two sides of a closed zip -> for every point the number of the one it belongs to, and for each of those its first point
function joinedOf(p, shut) {
  const n = p.x.length / 3,
    link = Uint32Array.from({ length: n }, (_, i) => i),
    find = (i) => {
      while (link[i] !== i) i = link[i] = link[link[i]];
      return i;
    };
  p.same.forEach((a, b) => (link[find(a)] = find(b)));
  for (let k = 0; k < p.pair.length / 2; k++) if (shut(k)) link[find(p.pair[2 * k])] = find(p.pair[2 * k + 1]);
  const number = new Map(),
    first = [],
    one = Uint32Array.from({ length: n }, (_, i) => {
      const r = find(i);
      if (!number.has(r)) (number.set(r, first.length), first.push(i));
      return number.get(r);
    });
  return { one, first: Uint32Array.from(first) };
}

// the skin that fabric can touch: its triangles, which points of the character they are, and the rim. Under a skirt that is the whole leg down to the hem,
// however far the skirt is from it while it is put on
function skinOf(p, limbs) {
  const near = new Uint8Array(p.skin.length / 3),
    number = new Map(),
    faces = [],
    ends = new Map();
  for (const i of p.under) near[i] = 1;
  let hem = Infinity;
  for (let k = 1; k < p.x.length; k += 3) hem = Math.min(hem, p.x[k]);
  const legs = new Set(limbs.flat().filter((j) => p.joints[3 * j + 1] < p.joints[3 * p.about.hips + 1] + 0.05 && Math.abs(p.joints[3 * j]) < 0.25));
  p.main.forEach((j, i) => legs.has(j) && p.skin[3 * i + 1] > hem - 0.1 && (near[i] = 1));
  // and a little further, or fabric would slip in past the rim at a hem or an armhole
  for (let k = 0; k < RINGS; k++) {
    const was = near.slice();
    for (let q = 0; q < p.skin_faces.length; q += 3) {
      const c = p.skin_faces.subarray(q, q + 3);
      if (was[c[0]] || was[c[1]] || was[c[2]]) near[c[0]] = near[c[1]] = near[c[2]] = 1;
    }
  }
  const take = (i) => (number.has(i) || number.set(i, number.size), number.get(i));
  for (let k = 0; k < p.skin_faces.length; k += 3) {
    const c = p.skin_faces.subarray(k, k + 3);
    if (!near[c[0]] || !near[c[1]] || !near[c[2]]) continue;
    const q = [...c].map(take);
    faces.push(...q);
    q.forEach((a, i) => {
      const b = q[(i + 1) % 3],
        name = Math.min(a, b) * 0x100000 + Math.max(a, b);
      ends.set(name, (ends.get(name) || 0) + 1);
    });
  }
  const rim = new Set();
  for (const [name, many] of ends) if (many === 1) rim.add(Math.floor(name / 0x100000)).add(name % 0x100000);
  return { points: Uint32Array.from(number.keys()), faces: Uint32Array.from(faces), rim: Uint32Array.from(rim) };
}

// the skin, so many metres further in
function under(p, deep) {
  const { skin: x, skin_faces: f } = p,
    normal = new Float32Array(x.length),
    at = new Float32Array(x.length);
  let room = 0; // of the body: its sign says which way the triangles face
  for (let k = 0; k < f.length; k += 3) {
    const [a, b, c] = [3 * f[k], 3 * f[k + 1], 3 * f[k + 2]],
      u = [0, 1, 2].map((q) => x[b + q] - x[a + q]),
      v = [0, 1, 2].map((q) => x[c + q] - x[a + q]),
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (let q = 0; q < 3; q++) {
      room += n[q] * x[a + q];
      for (const i of [a, b, c]) normal[i + q] += n[q];
    }
  }
  for (let i = 0; i < x.length; i += 3) {
    const long = Math.sign(room) * Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1;
    for (let q = 0; q < 3; q++) at[i + q] = x[i + q] - deep * (normal[i + q] /= long);
  }
  return { at, normal };
}

// which limb every bone is part of: 0 none, that is the trunk, and 1 to 4 for arms and legs
function limbOf(p, limbs) {
  const of = new Uint8Array(p.parent.length),
    tops = limbs.filter(([, end], k) => limbs[k + 1]?.[0] === end).map(([top]) => top);
  for (let j = 0; j < of.length; j++) for (let k = j; k >= 0; k = p.parent[k] - 1) if (tops.includes(k)) of[j] = 1 + tops.indexOf(k);
  return of;
}

// how much each of them counts for a place, by how near the skin of each is: 1 for the nearest
function belongs(x, skin, limb) {
  const out = new Float32Array((5 * x.length) / 3);
  for (let j = 0; j < x.length / 3; j++) {
    const least = new Float32Array(5).fill(1);
    for (let u = 0; u < limb.length; u++) {
      const d = (skin[3 * u] - x[3 * j]) ** 2 + (skin[3 * u + 1] - x[3 * j + 1]) ** 2 + (skin[3 * u + 2] - x[3 * j + 2]) ** 2;
      if (d < least[limb[u]]) least[limb[u]] = d;
    }
    const near = Math.min(...least) + 1e-4;
    for (let g = 0; g < 5; g++) out[5 * j + g] = Math.max((near / (least[g] + 1e-4)) ** 2, 1e-5);
  }
  return out;
}

// What of a limb no fabric could touch where it was put on, as an arm from the end of its sleeve: rounded rods, a little thinner than the limb, so that a skirt does not
// hang in the hand
function rodsOf(p, limbs, hands, skin) {
  const inside = new Set(skin.points),
    J = p.joints,
    at = (j) => [J[3 * j], J[3 * j + 1], J[3 * j + 2]],
    out = [];
  const add = (bone, from, to, thick) => {
    const d = to.map((v, q) => v - from[q]),
      long = d[0] ** 2 + d[1] ** 2 + d[2] ** 2,
      bare = [];
    p.main.forEach((j, i) => {
      if (j !== bone || inside.has(i)) return;
      const r = [0, 1, 2].map((q) => p.skin[3 * i + q] - from[q]),
        t = Math.min(1, Math.max(0, (r[0] * d[0] + r[1] * d[1] + r[2] * d[2]) / long));
      bare.push([t, Math.hypot(...r.map((v, q) => v - t * d[q]))]);
    });
    if (bare.length < 20) return;
    const along = bare.map((b) => b[0]).sort((a, b) => a - b),
      [t0, t1] = [along[Math.floor(0.03 * along.length)], along[Math.floor(0.97 * (along.length - 1))]];
    if ((t1 - t0) * Math.sqrt(long) < 0.03) return;
    if (!thick) thick = 0.75 * bare.map((b) => b[1]).sort((a, b) => a - b)[bare.length >> 1];
    if (thick > 0.01) out.push({ bone, from: from.map((v, q) => v + t0 * d[q]), to: from.map((v, q) => v + t1 * d[q]), thick });
  };
  const upper = hands.map(({ bone }) => p.parent[p.parent[bone] - 1] - 1); // these may lie in the chest
  for (const [bone, end] of limbs) if (!upper.includes(bone)) add(bone, at(bone), at(end), 0);
  for (const { bone, from, to, thick } of hands) add(bone, from, to, 0.6 * thick);
  return out;
}

// a turn as [x, y, z, w], out of three rows of four
function turnOf(m, o) {
  const [a, b, c, d, e, f, g, h, i] = [m[o], m[o + 1], m[o + 2], m[o + 4], m[o + 5], m[o + 6], m[o + 8], m[o + 9], m[o + 10]],
    q = [
      [1 + a - e - i, b + d, c + g, h - f],
      [b + d, 1 + e - a - i, f + h, c - g],
      [c + g, f + h, 1 + i - a - e, d - b],
      [h - f, c - g, d - b, 1 + a + e + i],
    ];
  const best = q.reduce((s, r, k) => (r[k] > q[s][s] ? k : s), 0),
    long = Math.hypot(...q[best]);
  return q[best].map((v) => v / long);
}

const WIDE = 1.5e-4, // (12 mm)²: so far around a place on the skin it says how that goes along; further away from it the skin around counts as far as twice the distance,
  AGREE = 2.5e-7; // (0.5 mm)²: and with so much disagreement in one step it does only by half; away from the skin with a tenth of the distance
const code = ({ at, N, JOINED, AIR, U }) => `
struct Now { wind: vec3f, take: u32 }
@group(0) @binding(0) var<uniform> f: Now;
@group(0) @binding(1) var<storage, read> S: array<u32>;
@group(0) @binding(2) var<storage, read_write> X: array<vec4f>;
@group(0) @binding(3) var<storage, read> L: array<u32>;  // which point each point is; where the points of each begin; those points
@group(0) @binding(4) var<storage, read_write> P: array<vec4f>;  // place and weight
@group(0) @binding(5) var<storage, read_write> V: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> V_WAS: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> E: array<vec4f>;  // forces from outside
@group(0) @binding(8) var<storage, read_write> K: array<vec4f>;
@group(0) @binding(9) var<storage, read_write> W: array<vec4f>;
const N = ${N}u; const POS = 0u; const OLD = N; const VEL = 3u * N; const SOAK = 8u * N;
fn num(i: u32) -> f32 { return bitcast<f32>(S[i]); }
// before its steps: what every point weighs, wet as it is, and how the wind pushes it; and once, when it takes over, where everything is
@compute @workgroup_size(64) fn bring(@builtin(global_invocation_id) g: vec3u) {
  let j = g.x; if (j >= ${JOINED}u) { return; }
  var mass = 0.0; var push = vec3f(0); var at = vec3f(0); var v = vec3f(0); let first = L[N + j]; let last = L[N + j + 1];
  for (var k = first; k < last; k++) {
    let i = L[N + ${JOINED + 1}u + k]; at += X[POS + i].xyz; v += X[VEL + i].xyz;
    mass += num(${at.mass}u + i) * (1 + num(${at.drinks}u + i) * X[SOAK + i].x);
    if (dot(f.wind, f.wind) == 0) { continue; }
    for (var q = S[${at.face_row}u + i]; q < S[${at.face_row}u + i + 1]; q++) {
      let o = ${at.faces}u + 3 * (S[${at.face_of}u + q] / 4); let a = X[POS + S[o]].xyz;
      let n = cross(X[POS + S[o + 1]].xyz - a, X[POS + S[o + 2]].xyz - a) * 0.5;
      let w = f.wind - (X[VEL + S[o]].xyz + X[VEL + S[o + 1]].xyz + X[VEL + S[o + 2]].xyz) / 3;
      push += ${AIR} / 2 * n * (dot(w, n) / max(length(n), 1e-9)) * length(w) / 3;
    }
  }
  let many = f32(last - first);
  if (f.take == 1) { P[j] = vec4f(at / many, mass); V[j] = vec4f(v / many, 0); V_WAS[j] = V[j]; } else { P[j].w = mass; }
  E[j] = vec4f(clamp(push, vec3f(-60 * mass), vec3f(60 * mass)), 0);
}
// before each of them: skin and fabric go along with the body, so that only what they do against it is left to work out. DAT lets nothing go further in a step than
// to about half of the gap in front of it, and that is not enough for a leg that swings. A place in the room goes along as the skin around it does on the whole:
// smooth everywhere, so that nothing is pushed through anything here. Where the skin around it goes different ways, as in an armpit or between a hand and the hip,
// it goes along less, and the rest is a step like any other
struct Along { dt: f32, begins: u32, first: u32, some: u32 }
@group(0) @binding(14) var<storage, read> B: array<f32>;  // how much each limb counts for every point of the fabric, and then for every point of the skin
@group(0) @binding(10) var<uniform> h: Along;
@group(0) @binding(11) var<storage, read> G: array<vec4f>;  // where the skin should be before this step, how far it goes in it, and as many points of it as are enough
@group(0) @binding(12) var<storage, read_write> D: array<vec4f>;  // how far every point of the fabric was carried
@group(0) @binding(13) var<storage, read_write> T_WAS: array<vec4f>;  // from where the skin sets out
// the way and the turn that fit the skin around p best -> how far that takes p, and how much of it: less where the skin does not agree
// Whatever was put on over a leg goes along with that one, though the other passes close by
fn field(p: vec3f, by: u32) -> vec4f {
  var all = 1e-20; var c = vec3f(0); var t = vec3f(0); var square = 0.0; var least = 1.0; var b = vec3f(0); var xx = vec3f(0); var xy = vec3f(0);
  for (var k = 0u; k < h.some; k++) { let s = bitcast<u32>(G[k].w); let e = G[s & 0xffffffu].xyz - p; least = min(least, dot(e, e) / B[by + (s >> 24u)]); }
  if (least > 0.0144) { return vec4f(0); }
  for (var k = 0u; k < h.some; k++) {
    let s = bitcast<u32>(G[k].w); let u = s & 0xffffffu; let e = G[u].xyz - p; let far = dot(e, e) / B[by + (s >> 24u)]; if (far > 0.0225 + least) { continue; }
    let near = (least + ${WIDE}) / (far + least + ${WIDE}); let w = near * near * near * near; let way = G[${U}u + u].xyz;
    all += w; c += w * e; t += w * way; square += w * dot(way, way); b += w * cross(e, way); xx += w * e * e; xy += w * e.xyz * e.yzx;
  }
  c /= all; t /= all; b = b / all - cross(c, t); xx = xx / all - c * c; xy = xy / all - c * c.yzx;
  let more = 1e-3 * (xx.x + xx.y + xx.z) + 1e-9;
  let i = vec3f(xx.y + xx.z + more, -xy.x, -xy.z); let j = vec3f(-xy.x, xx.x + xx.z + more, -xy.y); let k = vec3f(-xy.z, -xy.y, xx.x + xx.y + more);
  let turn = (b.x * cross(j, k) + b.y * cross(k, i) + b.z * cross(i, j)) / dot(i, cross(j, k));
  let apart = max(square / all - dot(t, t) - dot(turn, b), 0);
  return vec4f(t - cross(turn, c), (1 - smoothstep(0.03, 0.12, sqrt(least))) / (1 + apart / (${AGREE} + 0.01 * least)));
}
// where it takes over, a sleeve lies in the chest together with the arm. Here the arm stays outside, so the sleeve goes there as well
@group(0) @binding(15) var<storage, read> Q: array<vec4f>;  // places on the chest, and which way leads out of it there
@compute @workgroup_size(64) fn makeRoom(@builtin(global_invocation_id) g: vec3u) {
  let j = g.x; if (j >= ${JOINED}u) { return; } let much = B[5 * (${JOINED}u + ${U}u) + j]; if (much <= 0) { return; }
  var all = 0.0; var far = 0.0; var least = 1.0; var way = vec3f(0);
  for (var k = 0u; k < arrayLength(&Q); k += 2u) {
    let e = P[j].xyz - Q[k].xyz; let d = dot(e, e); let n = Q[k + 1u].xyz; let near = 1e-3 / (d + 1e-4); let w = near * near * near * near;
    all += w; far += w * dot(e, n); way += w * n; least = min(least, d);
  }
  let lacks = (much - far / all) * clamp(2 - sqrt(least) / ${NEAR}, 0, 1);
  if (lacks > 0) { P[j] += vec4f(lacks * normalize(way), 0); }
}
@compute @workgroup_size(64) fn skinAlong(@builtin(global_invocation_id) g: vec3u) {
  let u = g.x; if (u >= ${U}u) { return; } let at = G[u].xyz; let way = G[${U}u + u].xyz; let much = field(at, 5 * (${JOINED}u + u)).w;
  P[h.begins + u] += vec4f(much * way, 0); T_WAS[h.begins + u] = vec4f(at + much * way, 0);
}
@compute @workgroup_size(64) fn along(@builtin(global_invocation_id) g: vec3u) {
  let j = g.x; if (j >= ${JOINED}u) { return; }
  let q = field(P[j].xyz, 5 * j); let d = q.xyz * q.w; let v = (select(D[j].xyz, vec3f(0), h.first == 1) - d) / h.dt;
  D[j] = vec4f(d, 0); P[j] += vec4f(d, 0); V[j] += vec4f(v, 0); V_WAS[j] += vec4f(v, 0);
}
// after them: where the fabric is now
@compute @workgroup_size(64) fn fetch(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; } let j = L[i];
  X[OLD + i] = X[POS + i]; X[POS + i] = vec4f(P[j].xyz, 0); X[VEL + i] = vec4f(V[j].xyz + D[j].xyz / h.dt, 0);
}
// and how far the skin gives way, for the next picture: pressed in by the clothes, or an arm that lies on the chest and leaves no room for the fabric between them
@compute @workgroup_size(64) fn feel(@builtin(global_invocation_id) g: vec3u) {
  let u = g.x; if (u >= ${U}u) { return; } let i = L[u]; W[u] = vec4f(K[i].xyz - K[${at.NOW}u + i].xyz, 0);
}`;

const riding = new WeakMap(); // what every world holds now: one outfit at a time

// p: the clothes, see packet.js. at: where its tables begin in S, and NOW in K; S, X, K: buffers of clothes.js; rest: the rest shape, 4 numbers for
// every triangle; shut(k): is pair k of a zip closed; limbs, hands: what clothes.js knows of them
export async function ride(device, p, { at, S, X, K, rest, shut, limbs, hands }) {
  const world = await openNedo(device);
  riding.get(world)?.end();
  const { damping, air } = { ...p.about.solver, ...p.about.moves },
    n = p.x.length / 3,
    many = p.faces.length / 3,
    { one, first } = joinedOf(p, shut),
    joined = first.length,
    skin = skinOf(p, limbs),
    points = skin.points.length,
    rods = rodsOf(p, limbs, hands, skin),
    { at: deeper, normal } = under(p, IN),
    limb = limbOf(p, limbs),
    limbs_ = Uint8Array.from(skin.points, (i) => limb[p.main[i]]);

  // ---- where the skin is ----
  const armful = new Set(hands.map(({ bone }) => limb[bone]).filter((g) => g)),
    shoulders = limbs.map(([top]) => top).filter((j) => armful.has(limb[j]) && !limb[p.parent[j] - 1]),
    by = (i, j) => Math.hypot(...[0, 1, 2].map((q) => p.skin[3 * i + q] - p.joints[3 * j + q])),
    apart = (a, b) => Math.hypot(p.skin[3 * a] - p.skin[3 * b], p.skin[3 * a + 1] - p.skin[3 * b + 1], p.skin[3 * a + 2] - p.skin[3 * b + 2]),
    chest = []; // places on it, 15 mm apart
  skin.points.forEach((i, u) => {
    if (limbs_[u] || !shoulders.some((j) => by(i, j) < 0.25) || chest.some((c) => apart(i, c.i) < 0.015)) return;
    chest.push({ i, u, bone: p.main[i], n: normal.subarray(3 * i, 3 * i + 3) });
  });
  // how far place k of `a` is outside of the chest, by the places there that are near; which way leads out; and how far the nearest is. x: the skin
  function outside(a, k, x, bones) {
    const way = [0, 0, 0];
    let all = 0,
      far = 0,
      least = Infinity;
    for (const c of chest) {
      const e = [a[3 * k] - x[3 * c.u], a[3 * k + 1] - x[3 * c.u + 1], a[3 * k + 2] - x[3 * c.u + 2]],
        d = e[0] ** 2 + e[1] ** 2 + e[2] ** 2,
        w = 1 / (d + 1e-4) ** 4,
        m = 12 * c.bone;
      all += w;
      least = Math.min(least, d);
      for (let r = 0; r < 3; r++) {
        const n = bones[m + 4 * r] * c.n[0] + bones[m + 4 * r + 1] * c.n[1] + bones[m + 4 * r + 2] * c.n[2];
        far += w * e[r] * n;
        way[r] += w * n;
      }
    }
    const long = Math.hypot(...way) || 1;
    return { far: far / all, way: way.map((v) => v / long), least: Math.sqrt(least) };
  }
  let arms = []; // points of the arms, and how far each has to stay away from the chest: no further than it was when the clothes were put on
  const dents = new Float32Array(4 * points); // metres in the room, a picture or two old: the skin gives way slowly
  function skinIn(bones, offset) {
    const out = new Float32Array(3 * points);
    for (let u = 0; u < points; u++) {
      const i = skin.points[u],
        o = 3 * p.pick[i],
        x = deeper[3 * i] + (offset ? offset[o] : 0),
        y = deeper[3 * i + 1] + (offset ? offset[o + 1] : 0),
        z = deeper[3 * i + 2] + (offset ? offset[o + 2] : 0);
      for (let k = 4 * i; k < 4 * i + 4; k++) {
        const w = p.weights[k],
          m = 12 * p.bones[k];
        if (w) for (let r = 0; r < 3; r++) out[3 * u + r] += w * (bones[m + 4 * r] * x + bones[m + 4 * r + 1] * y + bones[m + 4 * r + 2] * z + bones[m + 4 * r + 3]);
      }
      for (let r = 0; r < 3; r++) out[3 * u + r] -= dents[4 * u + r];
      out[3 * u + 1] = Math.max(out[3 * u + 1], 0.01); // somebody who lies on the floor has fabric between
    }
    for (const { u, much } of arms) {
      const { far, way, least } = outside(out, u, out, bones),
        lacks = (much - far) * Math.min(1, Math.max(0, 2 - least / NEAR));
      if (lacks > 0) for (let q = 0; q < 3; q++) out[3 * u + q] += lacks * way[q];
    }
    return out;
  }

  const fitting = skinIn(p.fitting, null);
  if (chest.length) limbs_.forEach((g, u) => armful.has(g) && arms.push({ u, much: Math.min(ROOM, 0.8 * outside(fitting, u, fitting, p.fitting).far) }));
  arms = arms.filter(({ much }) => much > 0);

  // ---- bodies ----
  const x = new Float32Array(3 * joined),
    faces = p.faces.map((i) => one[i]);
  first.forEach((i, j) => x.set(p.x.subarray(3 * i, 3 * i + 3), 3 * j));
  const cloth = world.addCloth({ positions: x, triangles: faces, material: { density: 0.2, triKe: 10, triKa: 20, edgeKe: 1e-4, friction: 0.5, strainDamping: 0.001 }, renderExport: false, label: 'clothes' });
  const firm = Float32Array.from(skin.points, (i) => 1 + (BONE - 1) * (1 - Math.min(1, p.soft[i] / 0.8)));
  for (const u of skin.rim) firm[u] = 10 * BONE; // the rim has nothing to hold on to
  const flesh = world.addAnimatedBody({
    positions: fitting,
    triangles: skin.faces,
    targetStiffness: FLESH,
    vertexStiffnessScale: firm,
    membraneStiffness: SKIN,
    friction: RUBS,
    contactRadius: GAP + IN,
    renderExport: false,
    label: 'skin',
  });
  const things = [world.addCollider({ type: 'plane', normal: [0, 1, 0], offset: 0, friction: 0.5 }), ...rods.map((r) => world.addCollider({ type: 'capsule', a: r.from, b: r.to, radius: r.thick, friction: 0.1 }))];

  // ---- what the fabric is made of ----
  const own = { dm: new Float32Array(4 * many), mat: new Float32Array(4 * many), props: new Float32Array(4 * joined) };
  function cut(rest) {
    for (let k = 0; k < many; k++) {
      const mu = p.stretch[k],
        bulk = p.area[k] + p.stretch[k];
      own.dm.set([rest[4 * k], rest[4 * k + 1], 0, rest[4 * k + 2]], 4 * k);
      own.mat.set([rest[4 * k + 3], mu, bulk, (bulk * (1e-10 - 1) - mu) / 2e-10], 4 * k);
    }
  }
  cut(rest);
  first.forEach((i, j) => own.props.set([damping, p.grip[3 * i + 1] > 0 ? Math.max(HOLDS, p.on_skin[i]) : p.on_skin[i], p.on_cloth[i], 0], 4 * j));
  const folds = new Map();
  for (let k = 0; k < p.hinge.length / 4; k++) {
    const [a, b] = [one[p.hinge[4 * k + 2]], one[p.hinge[4 * k + 3]]];
    folds.set(Math.min(a, b) * 0x100000 + Math.max(a, b), p.fold[k]);
  }
  let written = null; // the buffers of the world are made anew when it needs more room
  function buffers() {
    world._ensureTopologyBuilt();
    const res = world.gpu.res;
    if (res === written) return res;
    const { hinges, numHinges } = world.bodies[0].clothTopo,
      fold = new Float32Array(4 * numHinges);
    for (let k = 0; k < numHinges; k++) {
      const [a, b] = [hinges[4 * k + 2], hinges[4 * k + 3]];
      fold[4 * k] = folds.get(Math.min(a, b) * 0x100000 + Math.max(a, b)) || 0; // none across a zip
    }
    for (const [to, what] of [[res.clothDmInv, own.dm], [res.clothMat, own.mat], [res.vertProps, own.props], [res.hingeMat, fold]]) device.queue.writeBuffer(to, 0, what); // prettier-ignore
    written = res;
    groups = null;
    return res;
  }

  // ---- programs of our own ----
  const use = GPUBufferUsage,
    buffer = (size, usage) => device.createBuffer({ size, usage: usage | use.COPY_DST, label: 'clothes: nedo' }),
    U = buffer(16, use.UNIFORM),
    members = [...one.keys()].sort((a, b) => one[a] - one[b]),
    starts = new Uint32Array(joined + 1);
  for (const j of one) starts[j + 1]++;
  for (let j = 0; j < joined; j++) starts[j + 1] += starts[j];
  const L = buffer(4 * (2 * n + joined + 1), use.STORAGE),
    M = buffer(4 * points, use.STORAGE),
    pressed = buffer(16 * points, use.STORAGE | use.COPY_SRC),
    told = buffer(16 * points, use.MAP_READ);
  device.queue.writeBuffer(L, 0, Uint32Array.from([...one, ...starts, ...members]));
  device.queue.writeBuffer(M, 0, skin.points);
  const G = buffer(32 * points, use.STORAGE),
    D = buffer(16 * joined, use.STORAGE),
    H = buffer(16, use.UNIFORM),
    B = buffer(24 * joined + 20 * points, use.STORAGE),
    Q = buffer(32 * Math.max(1, chest.length), use.STORAGE);
  const by_ = belongs(x, fitting, limbs_);
  device.queue.writeBuffer(B, 0, by_);
  device.queue.writeBuffer(B, 20 * joined, belongs(fitting, fitting, limbs_));
  // a sleeve has its place between the two
  const between = Float32Array.from({ length: joined }, (_, j) => (chest.length ? Math.max(...[...armful].map((g) => by_[5 * j + g])) * Math.min(ROOM, 0.8 * outside(x, j, fitting, p.fitting).far) - 1.25 * (GAP + IN) : 0));
  device.queue.writeBuffer(B, 20 * (joined + points), between);
  const module = device.createShaderModule({ code: code({ at, N: n, JOINED: joined, AIR: air, U: points }), label: 'clothes: nedo' });
  const [bring, fetch, feel, along, skinAlong, makeRoom] = await Promise.all(['bring', 'fetch', 'feel', 'along', 'skinAlong', 'makeRoom'].map((entryPoint) => device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint } })));
  let groups = null;
  const group = (pipe, list) => device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: Object.entries(list).map(([binding, b]) => ({ binding: +binding, resource: { buffer: b } })) });
  function bound() {
    const { posMass: P, velCurr: V, velPrev: V_, extForce: E } = buffers();
    return (groups ||= {
      bring: group(bring, { 0: U, 1: S, 2: X, 3: L, 4: P, 5: V, 6: V_, 7: E }),
      fetch: group(fetch, { 2: X, 3: L, 4: P, 5: V, 10: H, 12: D }),
      along: group(along, { 4: P, 5: V, 6: V_, 10: H, 11: G, 12: D, 14: B }),
      skinAlong: group(skinAlong, { 4: P, 10: H, 11: G, 13: written.animPrevTarget, 14: B }),
      makeRoom: group(makeRoom, { 4: P, 14: B, 15: Q }),
      feel: group(feel, { 3: M, 8: K, 9: pressed }),
    });
  }
  const run = (pass, pipe, g, things) => {
    pass.setPipeline(pipe);
    pass.setBindGroup(0, g);
    pass.dispatchWorkgroups(Math.ceil(things / 64));
  };

  // points of the skin about 15 mm apart
  const some = [];
  for (let u = 0; u < points; u++) {
    const at = 3 * skin.points[u];
    if (some.every((o) => Math.hypot(p.skin[at] - p.skin[o.at], p.skin[at + 1] - p.skin[o.at + 1], p.skin[at + 2] - p.skin[o.at + 2]) > 0.015)) some.push({ u, at });
  }
  let left = 0, // seconds that are shorter than a step
    reached = null, // where the body was in the last step
    known = false, // how far the skin is pressed in
    reading = 0, // 0: nothing on its way, 1: copied in this picture, 2: being read
    gone = false,
    broken = false;
  // what was copied in the picture before is on the card by now
  function read() {
    if (reading !== 1) return;
    reading = 2;
    told
      .mapAsync(GPUMapMode.READ)
      .then(() => (dents.set(new Float32Array(told.getMappedRange())), told.unmap(), (reading = 0), (known = true)))
      .catch(() => {}); // it has ended meanwhile
  }
  const off = world.on('nanDetected', () => (broken = true));
  const it = {
    // milliseconds that this device needs for the steps of one picture at 60 a second, by the quickest of a few tries; once `slow` is reached it stops trying
    async cost(pose, slow) {
      let least = Infinity;
      for (let k = 0; k < 5 && !gone; k++) {
        const before = performance.now();
        it.step(pose, 1 / 60, [0, 0, 0], true);
        await device.queue.onSubmittedWorkDone();
        const took = performance.now() - before;
        least = Math.min(least, took);
        if (k && took > 3 * slow) break; // the first one also makes the last programs
      }
      return least;
    },
    // all of this is given to the card at once, before whatever the page is just putting together
    step({ bones, offset }, dt, wind, take) {
      read();
      if (take) left = 0;
      left += dt;
      const steps = Math.min(MOST, Math.floor(left * HZ + 0.05));
      left = Math.min(Math.max(left - steps / HZ, -0.05 / HZ), 1 / HZ);
      const now = skinIn(bones, offset);
      if (take) reached = { now, bones: bones.slice() };
      const { bring: g, makeRoom: room } = bound(),
        res = written;
      device.queue.writeBuffer(U, 0, new Float32Array([...wind, 0]));
      device.queue.writeBuffer(U, 12, Uint32Array.of(take ? 1 : 0));
      if (take) {
        const places = new Float32Array(8 * chest.length);
        chest.forEach(({ u, bone: b, n }, k) => {
          places.set(now.subarray(3 * u, 3 * u + 3), 8 * k);
          places.set([0, 4, 8].map((r) => bones[12 * b + r] * n[0] + bones[12 * b + r + 1] * n[1] + bones[12 * b + r + 2] * n[2]), 8 * k + 4);
        });
        device.queue.writeBuffer(Q, 0, places);
        // places and targets at once: before its first step the world would leave out targets that are set in the usual way
        const begins = 16 * world.bodies[1].vertOffset, // bodies begin at round numbers
          at = new Float32Array(4 * points),
          to = new Float32Array(4 * points);
        for (let u = 0; u < points; u++) for (const a of [at, to]) a.set([now[3 * u], now[3 * u + 1], now[3 * u + 2], a === at ? -FLESH * firm[u] : 0], 4 * u);
        device.queue.writeBuffer(res.posMass, begins, at);
        for (const b of [res.animPrevTarget, res.animNextTarget]) device.queue.writeBuffer(b, begins, to);
        for (const b of [res.velCurr, res.velPrev]) device.queue.writeBuffer(b, begins, new Float32Array(4 * points));
      }
      const encoder = device.createCommandEncoder({ label: 'clothes: nedo' }),
        pass = encoder.beginComputePass();
      run(pass, bring, g, joined);
      if (take) run(pass, makeRoom, room, joined);
      pass.end();
      device.queue.submit([encoder.finish()]);
      for (let k = 1; k <= steps; k++) {
        // this step goes a part of the way that is left to where the body is now
        const part = 1 / (steps + 1 - k),
          to = reached.now.map((v, q) => v + part * (now[q] - v)),
          pose = reached.bones.map((v, q) => v + part * (bones[q] - v)),
          way = new Float32Array(8 * points),
          number = new Uint32Array(way.buffer);
        for (let u = 0; u < points; u++) for (let q = 0; q < 3; q++) {
          way[4 * u + q] = reached.now[3 * u + q];
          way[4 * (points + u) + q] = to[3 * u + q] - reached.now[3 * u + q];
        } // prettier-ignore
        some.forEach(({ u }, k) => (number[4 * k + 3] = u | (limbs_[u] << 24)));
        device.queue.writeBuffer(G, 0, way);
        device.queue.writeBuffer(H, 0, Float32Array.of(1 / HZ));
        device.queue.writeBuffer(H, 4, Uint32Array.of(world.bodies[1].vertOffset, take && k === 1 ? 1 : 0, some.length));
        flesh.setTargetPositions(to); // from where it sets out is written by skinAlong
        rods.forEach(({ bone, from, to: end }, r) => {
          const mid = from.map((v, q) => (v + end[q]) / 2),
            m = pose.subarray(12 * bone, 12 * bone + 12);
          things[r + 1].setTransform([0, 1, 2].map((q) => m[4 * q] * mid[0] + m[4 * q + 1] * mid[1] + m[4 * q + 2] * mid[2] + m[4 * q + 3]), turnOf(m, 0), { teleport: take && k === 1 }); // prettier-ignore
        });
        const goes = device.createCommandEncoder({ label: 'clothes: nedo, along' }),
          with_ = goes.beginComputePass(),
          { along: a, skinAlong: b } = bound();
        run(with_, along, a, joined);
        run(with_, skinAlong, b, points);
        with_.end();
        device.queue.submit([goes.finish()]);
        world.step(1);
        reached = { now: to, bones: pose };
      }
      return steps;
    },
    // into the pass of the page: the fabric as it lies now
    fetch(pass) {
      run(pass, fetch, bound().fetch, n);
    },
    // and at its end what the skin feels, in every picture before it takes over too: fabric that lies in a dent would lie in the skin otherwise
    feel(encoder) {
      read();
      if (reading) return;
      const pass = encoder.beginComputePass();
      run(pass, feel, bound().feel, points);
      pass.end();
      encoder.copyBufferToBuffer(pressed, 0, told, 0, 16 * points);
      reading = 1;
    },
    // another rest shape: tighter or looser
    cut(rest) {
      cut(rest);
      const res = buffers();
      device.queue.writeBuffer(res.clothDmInv, 0, own.dm);
      device.queue.writeBuffer(res.clothMat, 0, own.mat);
    },
    shut: (now) => p.pair_zip.every((_, k) => now(k) === was[k]),
    get knows() {
      return known;
    },
    get gone() {
      return gone;
    },
    get broken() {
      return broken;
    },
    about: { points: joined, skin: points, rods: rods.map((r) => r.bone), hz: HZ },
    world,
    end() {
      if (gone) return;
      gone = true;
      if (typeof off === 'function') off();
      riding.delete(world);
      world.removeBody(cloth);
      world.removeBody(flesh);
      things.forEach((c) => world.removeCollider(c));
      [U, L, M, G, D, H, B, Q, pressed, told].forEach((b) => b.destroy());
    },
  };
  const was = Array.from(p.pair_zip, (_, k) => shut(k));
  riding.set(world, it);
  return it;
}
