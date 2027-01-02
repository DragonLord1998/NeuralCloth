// The small folds. What is simulated has a point every 3 cm, so no fold can be narrower than about 7 cm. Here a much finer fabric is laid over it that forms
// only what the other cannot: where the simulated fabric is shorter than it was cut, the fine one goes up and down instead. After "Wrinkle Meshes" by Müller
// and Chentanez, 2010, with one number for every point: how high it stands above the smooth fabric. So it cannot get tangled, and costs little.
//
//   const folds = await createFolds(device, { ...what clothes.js has });
//   folds.step(pass)      // after the clothes, in a compute pass
//   folds.drawn, .wet, .faces, .parts, .home      // as those of the clothes, only finer
import { slowly } from './packet.js';

const FINE = 0.0044, // metres between two points of it
  MOST = 4, // pieces of an edge of the drawn fabric, at most
  RING = 8, // neighbours of a point
  NONE = 0xffffffff;
// Two layers, one on the other: `wide` folds on the fabric as it is drawn, a point every 17 mm, then `small` ones. Of each fabric [wide, small]:
// far: how many points away a point looks for its thread, which makes folds that wide; gives: how much a thread is pushed together before it goes up or down;
// most: metres that a fold can stand up; bends: how quickly folds are smoothed, 0 to 0.4
const like = (far, gives, most, bends, small) => [{ far, gives, most, bends }, { far: small[0], gives: small[1], most: small[2], bends: small[3] }];
const FOLDS = {
  silk: like(2, -0.02, 0.03, 0.2, [3, 0.02, 0.004, 0.38]),
  satin: like(2, -0.1, 0.038, 0.1, [4, 0.03, 0.004, 0.36]),
  cotton: like(2, -0.08, 0.036, 0.1, [4, 0.025, 0.004, 0.32]),
  linen: like(2, -0.01, 0.025, 0.1, [3, 0.02, 0.005, 0.28]),
  nylon: like(2, -0.005, 0.02, 0.1, [3, 0.015, 0.004, 0.28]),
  jersey: like(2, 0.005, 0.022, 0.2, [4, 0.05, 0.003, 0.38]),
  rib: like(2, 0.0, 0.015, 0.18, [4, 0.08, 0.003, 0.38]),
  velvet: like(2, 0.005, 0.022, 0.24, [4, 0.05, 0.003, 0.38]),
  flannel: like(2, 0.003, 0.022, 0.2, [4, 0.04, 0.004, 0.36]),
  wool: like(2, 0.005, 0.022, 0.24, [4, 0.05, 0.003, 0.38]),
  fleece: like(2, 0.015, 0.02, 0.28, [4, 0.08, 0.003, 0.4]),
  knit: like(2, 0.015, 0.02, 0.26, [4, 0.08, 0.003, 0.4]),
  denim: like(2, 0.01, 0.03, 0.14, [4, 0.03, 0.004, 0.34]),
  canvas: like(2, 0.01, 0.02, 0.16, [4, 0.05, 0.003, 0.36]),
  leather: like(2, 0.015, 0.018, 0.2, [4, 0.05, 0.003, 0.36]),
  felt: like(2, 0.04, 0.015, 0.3, [4, 0.1, 0.002, 0.4]),
  neoprene: like(2, 0.04, 0.012, 0.3, [4, 0.1, 0.002, 0.4]),
};
const PLAIN = FOLDS.jersey;

// every edge once: the smaller point first -> its number
class Edges {
  constructor(n) {
    Object.assign(this, { n, at: new Map(), many: 0 });
  }
  of(a, b) {
    const k = a < b ? a * this.n + b : b * this.n + a;
    let i = this.at.get(k);
    if (i === undefined) this.at.set(k, (i = this.many++));
    return i;
  }
  has(a, b) {
    return this.at.get(a < b ? a * this.n + b : b * this.n + a);
  }
}

// how long the edges of the drawn fabric are as it is cut: the simulated edge each one runs along says how much of its length on the body that is
function cutLong(p, faces, home) {
  const n = p.x.length / 3,
    ratio = new Map(),
    key = (a, b) => (a < b ? a * n + b : b * n + a),
    note = (a, b, long) => {
      const now = Math.hypot(...[0, 1, 2].map((q) => p.x[3 * a + q] - p.x[3 * b + q])),
        had = ratio.get(key(a, b)) || [0, 0];
      ratio.set(key(a, b), [had[0] + long / now, had[1] + 1]);
    };
  for (let k = 0; k < p.faces.length; k += 3) {
    const [a, b, c] = p.faces.subarray(k, k + 3),
      u = p.first.subarray(k, k + 3),
      v = p.second.subarray(k, k + 3);
    note(a, b, Math.hypot(...u));
    note(a, c, Math.hypot(...v));
    note(b, c, Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]));
  }
  // between which two simulated points a drawn one lies, or on which one
  const from = (i) => {
    if (!p.finer_start) return [i, i];
    let a = -1,
      b = -1;
    for (let k = p.finer_start[i]; k < p.finer_start[i + 1]; k++) {
      if (a < 0 || p.finer_share[k] > p.finer_share[a]) [a, b] = [k, a];
      else if (b < 0 || p.finer_share[k] > p.finer_share[b]) b = k;
    }
    return p.finer_share[a] > p.finer_share[b] * 1.3 || b < 0 ? [p.finer_from[a], p.finer_from[a]] : [p.finer_from[a], p.finer_from[b]];
  };
  return (i, j) => {
    const [a, b] = from(i),
      [c, d] = from(j),
      ends = [...new Set([a, b])].filter((q) => a === b || c === d || (q !== c && q !== d)),
      others = [...new Set([c, d])].filter((q) => a === b || c === d || (q !== a && q !== b)),
      long = Math.hypot(...[0, 1, 2].map((q) => home[3 * i + q] - home[3 * j + q]));
    for (const s of ends)
      for (const t of others) {
        const r = s !== t && ratio.get(key(s, t));
        if (r) return (long * r[0]) / r[1];
      }
    return long;
  };
}

// Which points of the drawn fabric lie under or over another garment -> how much of its folds each may stand up and go down: 1 or 0, so that nothing below
// comes through
function* room(home, fabric, garment) {
  const close = nearest(home, Uint32Array.from({ length: fabric }, (_, i) => i), 0.05),
    up = new Float32Array(fabric).fill(1),
    down = new Float32Array(fabric).fill(1);
  for (let i = 0; i < fabric; i++) {
    const place = [...home.subarray(3 * i, 3 * i + 3)];
    if (close(place, (j) => garment[j] > garment[i]) !== undefined) up[i] = 0;
    if (close(place, (j) => garment[j] < garment[i]) !== undefined) down[i] = 0;
    if (i % 100 === 0) yield;
  }
  return { up, down };
}

// -> from a place to the nearest of these points within reach, if there is one
function nearest(at, list, reach) {
  const boxes = new Map(),
    key = (x, y, z) => (x + 2048) * 2 ** 24 + (y + 2048) * 4096 + z + 2048;
  for (const i of list) {
    const k = key(...[0, 1, 2].map((q) => Math.floor(at[3 * i + q] / reach)));
    if (boxes.has(k)) boxes.get(k).push(i);
    else boxes.set(k, [i]);
  }
  return (place, fits = () => true) => {
    const [x, y, z] = place.map((v) => Math.floor(v / reach));
    let best = reach,
      got;
    for (let q = 0; q < 27; q++)
      for (const j of boxes.get(key(x + (q % 3) - 1, y + (((q / 3) | 0) % 3) - 1, z + ((q / 9) | 0) - 1)) || []) {
        const far = Math.hypot(...place.map((v, c) => v - at[3 * j + c]));
        if (far < best && fits(j)) [best, got] = [far, j];
      }
    return got;
  };
}

function* tables(clothes, cuts, layer) {
  const { p, faces: all, home, parts, fabric, points } = clothes,
    many = all.findIndex((v) => v >= fabric),
    faces = many < 0 ? all : all.subarray(0, many - (many % 3)),
    f = faces.length / 3,
    edges = new Edges(fabric),
    long = cutLong(p, faces, home),
    c = cuts,
    inner = ((c - 1) * (c - 2)) / 2;
  for (let k = 0; k < 3 * f; k += 3) for (let q = 0; q < 3; q++) edges.of(faces[k + q], faces[k + ((q + 1) % 3)]);
  yield;
  const n = fabric + (c - 1) * edges.many + inner * f,
    corner = new Uint32Array(4 * n), // three points of the drawn fabric, and how much of the second and the third, in pieces of an edge
    made = new Uint32Array(3 * c * c * f),
    ring = new Uint32Array(RING * n).fill(NONE),
    rests = new Map(),
    part = new Uint8Array(n);
  const garment = new Uint8Array(fabric), // which one a point belongs to, and which part: two garments of the same fabric can be one part
    kind = new Uint8Array(fabric);
  parts.forEach(([, , a, b], g) => {
    for (let k = 3 * a; k < 3 * b && k < 3 * f; k++) kind[faces[k]] = g;
  });
  for (let i = 0; i < fabric; i++) garment[i] = p.layer[p.finer_start ? p.finer_from[p.finer_start[i]] : i];
  const { up, down } = yield* room(home, fabric, garment);
  const straight = new Float32Array(edges.many);
  // where a row of points of the grid of a triangle lies: i pieces towards the second corner, j towards the third
  const seat = (k, i, j) => {
    const t = faces.subarray(3 * k, 3 * k + 3),
      h = c - i - j;
    if (h === c) return t[0];
    if (i === c) return t[1];
    if (j === c) return t[2];
    const along = (a, b, much) => fabric + (c - 1) * edges.has(a, b) + (a < b ? much : c - much) - 1;
    if (j === 0) return along(t[0], t[1], i);
    if (i === 0) return along(t[0], t[2], j);
    if (h === 0) return along(t[1], t[2], j);
    return fabric + (c - 1) * edges.many + inner * k + ((j - 1) * (2 * c - j - 2)) / 2 + i - 1;
  };
  const nexts = Array.from({ length: n }, () => null); // of every point: from which neighbour to which one around it
  const turn = (a, b, d) => (nexts[a] ||= new Map()).set(b, d);
  const lengths = new Map(),
    pieceLong = (a, b, l) => lengths.set(a < b ? a * n + b : b * n + a, l);
  let o = 0;
  for (let k = 0; k < f; k++) {
    const t = faces.subarray(3 * k, 3 * k + 3),
      side = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => {
        const e = edges.has(t[a], t[b]);
        return (straight[e] ||= long(t[a], t[b])) / c;
      });
    for (let j = 0; j <= c; j++)
      for (let i = 0; i + j <= c; i++) {
        const q = seat(k, i, j);
        corner.set([t[0], t[1], t[2], i | (j << 4)], 4 * q);
        part[q] = kind[t[0]];
      }
    const add = (x, y, z) => {
      made.set([x, y, z], o);
      o += 3;
      turn(x, y, z);
      turn(y, z, x);
      turn(z, x, y);
    };
    for (let j = 0; j < c; j++)
      for (let i = 0; i + j < c; i++) {
        const x = seat(k, i, j),
          y = seat(k, i + 1, j),
          z = seat(k, i, j + 1);
        add(x, y, z);
        pieceLong(x, y, side[0]);
        pieceLong(x, z, side[1]);
        pieceLong(y, z, side[2]);
        if (i + j + 1 < c) add(y, seat(k, i + 1, j + 1), z);
      }
    if (k % 100 === 0) yield;
  }
  // the neighbours of every point one after the other around it; at a hem they begin at one end
  const closed = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const next = nexts[i];
    if (!next) continue;
    const ends = new Set(next.values());
    let at = [...next.keys()].find((q) => !ends.has(q));
    closed[i] = at === undefined ? 1 : 0;
    at ??= next.keys().next().value;
    const begin = at;
    for (let s = 0; s < RING && at !== undefined; s++) {
      ring[RING * i + s] = at;
      at = next.get(at);
      if (at === begin) break;
    }
    if (i % 2000 === 0) yield;
  }
  const size = (i) => {
    let s = 0;
    while (s < RING && ring[RING * i + s] !== NONE) s++;
    return s;
  };
  const sizes = Uint8Array.from({ length: n }, (_, i) => size(i));
  yield;
  // the points a few steps further on along the threads, and how long the thread to them is
  const reach = new Uint32Array(6 * n).fill(NONE),
    reachLong = new Float32Array(6 * n),
    ways = parts.map(([name, , a]) => ({ ...(FOLDS[name] || PLAIN)[layer], garment: a < f ? garment[faces[3 * a]] : 0 }));
  for (let i = 0; i < n; i++) {
    const far = layer ? Math.max(1, Math.round((ways[part[i]].far * cuts) / MOST)) : ways[part[i]].far;
    for (let s = 0; s < Math.min(6, sizes[i]); s++) {
      let was = i,
        at = ring[RING * i + s],
        sum = lengths.get(was < at ? was * n + at : at * n + was);
      for (let q = 1; q < far; q++) {
        if (!closed[at] || sizes[at] !== 6) break;
        const back = ring.subarray(RING * at, RING * at + 6).indexOf(was),
          on = ring[RING * at + ((back + 3) % 6)];
        sum += lengths.get(at < on ? at * n + on : on * n + at);
        [was, at] = [at, on];
      }
      reach[6 * i + s] = at;
      reachLong[6 * i + s] = sum;
    }
    if (i % 1000 === 0) yield;
  }
  // how far each may stand up and go down: as the corners around it
  const rooms = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) {
    const [a, b, d, w] = corner.subarray(4 * i, 4 * i + 4),
      v = (w & 15) / c,
      z = (w >> 4) / c,
      mix = (q) => (1 - v - z) * q[a] + v * q[b] + z * q[d];
    rooms.set([mix(up), mix(down)], 2 * i);
    corner[4 * i + 3] = w | (part[i] << 8) | (sizes[i] << 16) | (closed[i] << 24);
  }
  const at = new Float32Array(3 * (n + points - fabric));
  for (let i = 0; i < n; i++) {
    const [a, b, d, w] = corner.subarray(4 * i, 4 * i + 4),
      v = (w & 15) / c,
      z = ((w >> 4) & 15) / c;
    for (let q = 0; q < 3; q++) at[3 * i + q] = (1 - v - z) * home[3 * a + q] + v * home[3 * b + q] + z * home[3 * d + q];
  }
  at.set(home.subarray(3 * fabric), 3 * n);
  yield;
  // where the edge of one piece meets another, as at a zip or a row of buttons: such points go up and down together
  const twin = new Uint32Array(n).fill(NONE),
    borders = Uint32Array.from({ length: n }, (_, i) => i).filter((i) => !closed[i]),
    close = nearest(at, borders, 0.0025);
  for (const i of borders) twin[i] = close([...at.subarray(3 * i, 3 * i + 3)], (j) => j !== i && !ring.subarray(RING * i, RING * i + RING).includes(j)) ?? NONE;
  for (const i of borders) if (twin[i] !== NONE && twin[twin[i]] !== i) twin[i] = NONE;
  // what is sewn on goes along with the fabric under it, a button as one piece
  const under = new Uint32Array(points - fabric),
    fabricNear = nearest(home, Uint32Array.from({ length: fabric }, (_, i) => i), 0.03),
    piece = Uint32Array.from(under, (_, i) => i),
    top = (i) => {
      while (piece[i] !== i) i = piece[i] = piece[piece[i]];
      return i;
    };
  for (let k = 3 * f; k < all.length; k += 3) for (const q of [1, 2]) piece[top(all[k + q] - fabric)] = top(all[k] - fabric);
  const pieces = new Map();
  for (let i = 0; i < under.length; i++) pieces.set(top(i), [...(pieces.get(top(i)) || []), i]);
  for (const list of pieces.values()) {
    const place = (i) => [0, 1, 2].map((q) => home[3 * (fabric + i) + q]),
      mid = list.reduce((m, i) => place(i).map((v, q) => m[q] + v / list.length), [0, 0, 0]),
      small = list.every((i) => Math.hypot(...place(i).map((v, q) => v - mid[q])) < 0.02),
      whole = small ? (fabricNear(mid) ?? 0) : 0;
    for (const i of list) under[i] = small ? whole : (fabricNear(place(i)) ?? 0);
    yield;
  }
  // how the fabric is bent as it was cut, over the same distance as `press` looks: metres from a point to the middle of those around it, along its direction
  const bentAsCut = new Float32Array(n);
  for (let i = 0; i < n && !layer; i++) {
    const p = at.subarray(3 * i, 3 * i + 3),
      from = (j) => [0, 1, 2].map((q) => at[3 * j + q] - p[q]),
      others = [...reach.subarray(6 * i, 6 * i + 6)].filter((j) => j !== NONE),
      mid = [0, 0, 0],
      out = [0, 0, 0];
    for (const j of others) from(j).forEach((v, q) => (mid[q] += v / others.length));
    for (let s = 0; s < sizes[i] - (closed[i] ? 0 : 1); s++) {
      const a = from(ring[RING * i + s]),
        b = from(ring[RING * i + ((s + 1) % sizes[i])]);
      for (let q = 0; q < 3; q++) out[q] += a[(q + 1) % 3] * b[(q + 2) % 3] - a[(q + 2) % 3] * b[(q + 1) % 3];
    }
    bentAsCut[i] = mid.reduce((sum, v, q) => sum + v * out[q], 0) / (Math.hypot(...out) || 1);
    if (i % 2000 === 0) yield;
  }
  const trims = all.subarray(3 * f).map((v) => v - fabric + n),
    out = new Uint32Array(made.length + trims.length);
  out.set(made);
  out.set(trims, made.length);
  const shift = c * c * f - f;
  return {
    n,
    corner,
    ring,
    reach,
    reachLong,
    rooms,
    twin,
    under,
    bentAsCut,
    ways,
    faces: out,
    home: at,
    parts: parts.map(([name, colour, a, b, ...rest]) => [name, colour, a < f ? a * c * c : a + shift, b <= f ? b * c * c : b + shift, ...rest]),
  };
}

const code = (n, fabric, trims, cuts, garments, layer) => /* wgsl */ `
struct Fabric { long: f32, most: f32, bends: f32, gives: f32 }
struct Now { fabrics: array<Fabric, ${garments}> }
@group(0) @binding(0) var<uniform> now: Now;
@group(0) @binding(1) var<storage, read> T: array<u32>;             // tables
@group(0) @binding(2) var<storage, read> from_: array<f32>;         // what clothes.js would draw
@group(0) @binding(3) var<storage, read> wetness: array<f32>;       // how wet each point of it is, then how far it is from the skin
@group(0) @binding(4) var<storage, read_write> B: array<vec4f>;     // the smooth fabric: place and how far down there is room, direction
@group(0) @binding(5) var<storage, read_write> H: array<f32>;       // how high it stands, twice; and how that bends
@group(0) @binding(6) var<storage, read_write> D: array<f32>;       // what is drawn
@group(0) @binding(7) var<storage, read_write> G_: array<f32>;      // as wetness, for its own points
const N = ${n}u; const RING_AT = 4u * N; const REACH = ${4 + RING}u * N; const LONG = ${10 + RING}u * N; const ROOM = ${16 + RING}u * N; const TWIN = ${18 + RING}u * N; const UNDER = ${19 + RING}u * N; const CUT = UNDER + ${trims}u; const NONE = ${NONE}u;
const FABRIC = ${fabric}u; const TRIMS = ${trims}u; const CUTS = ${cuts}.0; const GAPS = ${fabric + trims}u; const PRESSED = ${2 * fabric + trims}u; const MINE = ${2 * n + trims}u; const CALM = MINE + 6u * N;
const CREASE = 0.0003;  // metres: threads always give way a little at the same places
fn unit(v: vec3f) -> vec3f { return v / max(length(v), 1e-9); }
fn at_(i: u32) -> vec3f { return vec3f(from_[6 * i], from_[6 * i + 1], from_[6 * i + 2]); }
fn looks(i: u32) -> vec3f { return vec3f(from_[6 * i + 3], from_[6 * i + 4], from_[6 * i + 5]); }
// 1 where there is room for folds, 0 on the skin: what lies close has none, however much fabric there is, unless it is creased, see press
fn free(i: u32) -> f32 { return smoothstep(0.018, 0.05, B[2 * i].w); }
// 1 in a crease of tight fabric: there the fabric bends sharper
fn creased(i: u32) -> f32 { let o = MINE + 6 * i; return smoothstep(0.03, 0.12, G_[o] + G_[o + 1] + G_[o + 2]) * (1 - free(i)); }
fn crease(i: u32) -> f32 { return CREASE * (fract(sin(f32(i % 65521u) * 12.9898) * 43758.547) - 0.5); }
fn hold(a: vec3f, b: vec3f, n: vec3f) -> vec3f { return (2 * a + b - dot(b - a, n) * n) / 3; }
// round, not in facets: as "Curved PN Triangles" by Vlachos and others, 2001
@compute @workgroup_size(64) fn lay(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  let a = T[4 * i]; let b = T[4 * i + 1]; let c = T[4 * i + 2]; let w = T[4 * i + 3];
  let v = f32(w & 15) / CUTS; let z = f32((w >> 4) & 15) / CUTS; let u = 1 - v - z;
  let A = at_(a); let E = at_(b); let F = at_(c); let na = looks(a); let nb = looks(b); let nc = looks(c);
  let ab = hold(A, E, na); let ba = hold(E, A, nb); let bc = hold(E, F, nb); let cb = hold(F, E, nc); let ca = hold(F, A, nc); let ac = hold(A, F, na);
  let mid = (ab + ba + bc + cb + ca + ac) / 4 - (A + E + F) / 6;
  let p = A * u * u * u + E * v * v * v + F * z * z * z + 3 * (ab * u * u * v + ba * u * v * v + bc * v * v * z + cb * v * z * z + ca * z * z * u + ac * z * u * u) + 6 * mid * u * v * z;
  let gap = u * wetness[GAPS + a] + v * wetness[GAPS + b] + z * wetness[GAPS + c];
  G_[N + TRIMS + i] = gap; B[2 * i] = vec4f(p, max(gap - 0.0025, 0)); B[2 * i + 1] = vec4f(unit(na * u + nb * v + nc * z), 0);
  ${layer ? 'for (var q = 0u; q < 6; q++) { G_[MINE + 6 * i + q] = u * wetness[PRESSED + 6 * a + q] + v * wetness[PRESSED + 6 * b + q] + z * wetness[PRESSED + 6 * c + q]; }' : ''}
  G_[i] = u * wetness[a] + v * wetness[b] + z * wetness[c];
}
// Which way the simulated fabric is pushed together, and how much: a tensor E, so that a thread of length d along it has d E d less room (squared) than it is
// long. As a mean over what lies around, or folds would show the triangles that are simulated and not the pull of the fabric.
// Tight fabric stays smooth, but not in the hollow of a knee or at a raised thigh. There the simulated fabric is bent other than it was cut, by 4 to 9 mm over
// 3 cm, and that tells best where a fine simulation has folds, better than how much it is pushed together
@compute @workgroup_size(64) fn press(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; } let long_ = now.fabrics[(T[4 * i + 3] >> 8) & 255].long; let p = B[2 * i].xyz; let n = B[2 * i + 1].xyz;
  var on = vec3f(0); var off = vec3f(0); var mid = vec3f(0); var many = 0.0;
  for (var s = 0u; s < 6; s++) {
    let j = T[REACH + 6 * i + s]; if (j == NONE) { break; } let long = bitcast<f32>(T[LONG + 6 * i + s]) * long_; let d = B[2 * j].xyz - p; let l = max(dot(d, d), 1e-9);
    let e = clamp(long * long / l - 1, -0.3, 0.5) / l; on += e * d * d; off += e * vec3f(d.x * d.y, d.y * d.z, d.z * d.x); mid += d; many += 1;
  }
  many = max(many, 1); on /= many; off /= many; let all = on.x + on.y + on.z;
  on = 4 * on - all * (1 - n * n); off = 4 * off + all * vec3f(n.x * n.y, n.y * n.z, n.z * n.x);
  let much = mix(3 * smoothstep(0.004, 0.009, abs(dot(mid / many, n) - bitcast<f32>(T[CUT + i]))), 1, free(i)); on *= much; off *= much;
  let o = MINE + 6 * i; G_[o] = on.x; G_[o + 1] = on.y; G_[o + 2] = on.z; G_[o + 3] = off.x; G_[o + 4] = off.y; G_[o + 5] = off.z;
}
fn around(i: u32, was: u32, to: u32) {
  let many = (T[4 * i + 3] >> 16) & 255;
  for (var q = 0u; q < 6; q++) {
    var sum = 0.0; for (var s = 0u; s < many; s++) { sum += G_[was + 6 * T[RING_AT + ${RING} * i + s] + q]; } G_[to + 6 * i + q] = 0.3 * G_[was + 6 * i + q] + 0.7 * sum / max(f32(many), 1);
  }
}
@compute @workgroup_size(64) fn calm(@builtin(global_invocation_id) g: vec3u) { if (g.x < N) { around(g.x, MINE, CALM); } }
@compute @workgroup_size(64) fn calmer(@builtin(global_invocation_id) g: vec3u) { if (g.x < N) { around(g.x, CALM, MINE); } }
// A thread that has less room than it is long goes up and down. Folds run the way the fabric is pulled, or pushed together least: along that it stays as high as
// it is, so they get long; where nothing pulls they hang down. What is pushed together from all sides alike gives way, else it would look like crumpled paper.
// Fabric that is cut with some to spare (gives below 0) has it only across the folds, or it would be covered in dents
const HANGS = 0.03;
@compute @workgroup_size(64) fn rise(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; }
  let w = T[4 * i + 3]; let like = now.fabrics[(w >> 8) & 255]; let p = B[2 * i].xyz; let h = H[i]; let o = MINE + 6 * i;
  let on = vec3f(G_[o], G_[o + 1], G_[o + 2]); let off = vec3f(G_[o + 3], G_[o + 4], G_[o + 5]);
  var e: array<f32, 6>; var l: array<f32, 6>; var f: array<f32, 6>; var most = -1.0; var least = 1.0; var low = 1.0; var many = 0u;
  for (var s = 0u; s < 6; s++) {
    let j = T[REACH + 6 * i + s]; if (j == NONE) { break; } let d = p - B[2 * j].xyz; l[s] = max(dot(d, d), 1e-9);
    e[s] = (dot(d * d, on) + 2 * (d.x * d.y * off.x + d.y * d.z * off.y + d.z * d.x * off.z)) / l[s]; f[s] = e[s] - HANGS * d.y * d.y / l[s];
    most = max(most, f[s]); least = min(least, f[s]); low = min(low, e[s]); many++;
  }
  var sum = 0.0; var along = 0.0; var weighs = 1e-6; let spare = 2 * max(like.gives, 0) + max(low, 0);
  let room = free(i); let steep = mix(0.05, 0.25, room);  // in a crease not too steep, or it looks like crumpled paper
  let apart = max(most - least, 0.01);
  for (var s = 0u; s < many; s++) {
    let j = T[REACH + 6 * i + s]; let step = h - H[j]; let side = (f[s] - least) / apart; let more = clamp(e[s] - spare + 2 * max(-like.gives, 0) * room * room * side * side * side * side, 0, steep) * l[s];
    sum += tanh(clamp((step + crease(i) - crease(j)) / 2e-4, -20.0, 20.0)) * sqrt(more) - step;
    var pull = clamp((most - f[s]) / apart, 0, 1); pull *= pull; pull *= pull; along -= pull * step; weighs += pull;
  }
  H[N + i] = h + 0.5 * mix(sum / max(f32(many), 1), along / weighs, 0.8);
}
fn bent(i: u32, o: u32) -> f32 {
  let many = (T[4 * i + 3] >> 16) & 255; var sum = 0.0; for (var s = 0u; s < many; s++) { sum += H[o + T[RING_AT + ${RING} * i + s]]; }
  return sum / max(f32(many), 1) - H[o + i];
}
// the same for the simulated fabric below the folds: what bends is the fabric, folds and all. So its small bumps, a few millimetres between its points, go
fn curve(i: u32) -> f32 {
  let many = (T[4 * i + 3] >> 16) & 255; var sum = vec3f(0); for (var s = 0u; s < many; s++) { sum += B[2 * T[RING_AT + ${RING} * i + s]].xyz; }
  return dot(sum / max(f32(many), 1) - B[2 * i].xyz, B[2 * i + 1].xyz);
}
@compute @workgroup_size(64) fn bend(@builtin(global_invocation_id) g: vec3u) { let i = g.x; if (i < N) { H[2 * N + i] = bent(i, N) + curve(i); } }
fn stiff(i: u32, bends: f32) -> f32 { return H[N + i] - bends * (1 - ${layer ? 0.3 : 0.7} * creased(i)) * bent(i, 2 * N); }
@compute @workgroup_size(64) fn even(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; } let like = now.fabrics[(T[4 * i + 3] >> 8) & 255];
  let up = bitcast<f32>(T[ROOM + 2 * i]) * like.most; let down = bitcast<f32>(T[ROOM + 2 * i + 1]) * like.most;
  var h = stiff(i, like.bends); let j = T[TWIN + i]; if (j != NONE) { h = 0.5 * (h + stiff(j, like.bends)); }
  H[i] = clamp(${layer ? '0.99' : '0.97'} * h, -min(down, B[2 * i].w), up);  // folds, not dents: in the mean it stays where the simulated fabric is
}
fn shown(i: u32) -> vec3f { return vec3f(D[6 * i], D[6 * i + 1], D[6 * i + 2]); }
@compute @workgroup_size(64) fn place(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; } G_[N + TRIMS + i] += H[i]; var p = B[2 * i].xyz; var n = B[2 * i + 1].xyz; var h = H[i];
  // the two sides of a seam or of a closed button front go the same way too, or the front would gape; what is open goes its own way
  let j = T[TWIN + i];
  if (j != NONE) { let q = B[2 * j].xyz; let one = 0.5 * (1 - smoothstep(0.003, 0.008, distance(p, q))); p = mix(p, q, one); n = unit(mix(n, B[2 * j + 1].xyz, one)); h = mix(h, H[j], one); }
  p += n * h; D[6 * i] = p.x; D[6 * i + 1] = p.y; D[6 * i + 2] = p.z;
}
@compute @workgroup_size(64) fn look(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= N) { return; } let w = T[4 * i + 3]; let many = (w >> 16) & 255; let p = shown(i); var n = B[2 * i + 1].xyz * 1e-9;
  let last = select(many - 1, many, (w >> 24) == 1);
  for (var s = 0u; s < last; s++) { n += cross(shown(T[RING_AT + ${RING} * i + s]) - p, shown(T[RING_AT + ${RING} * i + (s + 1) % many]) - p); }
  n = unit(n); D[6 * i + 3] = n.x; D[6 * i + 4] = n.y; D[6 * i + 5] = n.z;
}
@compute @workgroup_size(64) fn sewn(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= TRIMS) { return; } let j = T[UNDER + i]; let o = B[2 * j + 1].xyz * H[j]; for (var q = 0u; q < 6; q++) { D[6 * (N + i) + q] = from_[6 * (FABRIC + i) + q]; }
  D[6 * (N + i)] += o.x; D[6 * (N + i) + 1] += o.y; D[6 * (N + i) + 2] += o.z; G_[N + i] = wetness[FABRIC + i];
}`;

function roundly(corner, n, cuts, home, faces, flat) {
  const out = Float32Array.from(flat),
    normals = new Float32Array(home.length),
    at = (q, i) => [q[3 * i], q[3 * i + 1], q[3 * i + 2]],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let k = 0; k < faces.length; k += 3) {
    const [a, b, c] = [0, 1, 2].map((q) => at(home, faces[k + q])),
      u = b.map((v, q) => v - a[q]),
      w = c.map((v, q) => v - a[q]);
    for (let q = 0; q < 3; q++) for (let j = 0; j < 3; j++) normals[3 * faces[k + j] + q] += u[(q + 1) % 3] * w[(q + 2) % 3] - u[(q + 2) % 3] * w[(q + 1) % 3];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const l = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    for (let q = 0; q < 3; q++) normals[i + q] /= l;
  }
  const hold = (a, b, m) => {
    const up = dot(b, m) - dot(a, m);
    return a.map((v, q) => (2 * v + b[q] - up * m[q]) / 3);
  };
  for (let i = 0; i < n; i++) {
    const [a, b, c, w] = corner.subarray(4 * i, 4 * i + 4),
      v = (w & 15) / cuts,
      z = ((w >> 4) & 15) / cuts,
      u = 1 - v - z,
      [A, E, F] = [a, b, c].map((q) => at(home, q)),
      [na, nb, nc] = [a, b, c].map((q) => at(normals, q)),
      [ab, ba, bc, cb, ca, ac] = [hold(A, E, na), hold(E, A, nb), hold(E, F, nb), hold(F, E, nc), hold(F, A, nc), hold(A, F, na)];
    for (let q = 0; q < 3; q++) {
      const mid = (ab[q] + ba[q] + bc[q] + cb[q] + ca[q] + ac[q]) / 4 - (A[q] + E[q] + F[q]) / 6;
      out[3 * i + q] =
        A[q] * u ** 3 + E[q] * v ** 3 + F[q] * z ** 3 + 3 * (ab[q] * u * u * v + ba[q] * u * v * v + bc[q] * v * v * z + cb[q] * v * z * z + ca[q] * z * z * u + ac[q] * z * u * u) + 6 * mid * u * v * z;
    }
  }
  return out;
}

// clothes: { p: as prepared, faces, home, parts, fabric: how many points of it are fabric, points: with what is sewn on, drawn, wet: { buffer, offset, size };
// after `wet` follows how far each point is from the skin }
async function createLayer(device, clothes, layer) {
  const { faces, home, fabric, points, drawn, wet } = clothes,
    trims = points - fabric;
  let long = 0,
    many = 0;
  for (let k = 0; k < faces.length && faces[k] < fabric; k += 3, many++) long += Math.hypot(...[0, 1, 2].map((q) => home[3 * faces[k] + q] - home[3 * faces[k + 1] + q]));
  const cuts = !layer ? 1 : Math.min(MOST, Math.max(1, Math.round(long / many / FINE))),
    t = await slowly(tables(clothes, cuts, layer)),
    { n } = t,
    use = GPUBufferUsage,
    made = [];
  const buffer = (bytes, usage, label) => {
    const q = device.createBuffer({ size: Math.max(16, bytes), usage, label });
    made.push(q);
    return q;
  };
  const T = buffer(4 * ((20 + RING) * n + trims), use.STORAGE | use.COPY_DST, 'folds: tables');
  [t.corner, t.ring, t.reach, t.reachLong, t.rooms, t.twin, t.under, t.bentAsCut].reduce((o, a) => (device.queue.writeBuffer(T, o, a), o + a.byteLength), 0);
  const B = buffer(32 * n, use.STORAGE, 'folds: smooth'),
    H = buffer(12 * n, use.STORAGE | use.COPY_SRC, 'folds: how high'),
    D = buffer(24 * (n + trims), use.STORAGE | use.VERTEX | use.COPY_SRC, 'folds: drawn'),
    W = buffer(4 * ((layer ? 8 : 14) * n + trims), use.STORAGE | use.VERTEX | use.COPY_SRC, 'folds: wet'),
    numbers = buffer(16 * t.ways.length, use.UNIFORM | use.COPY_DST, 'folds: numbers');
  const module = device.createShaderModule({ code: code(n, fabric, trims, cuts, t.ways.length, layer), label: 'folds' }),
    wrong = (await module.getCompilationInfo()).messages.find((q) => q.type === 'error');
  if (wrong) throw new Error(`folds, line ${wrong.lineNum}: ${wrong.message}`);
  const layout = device.createBindGroupLayout({
    entries: ['uniform', ...Array(3).fill('read-only-storage'), ...Array(4).fill('storage')].map((type, binding) => ({ binding, visibility: GPUShaderStage.COMPUTE, buffer: { type } })),
  });
  const pipes = {};
  await Promise.all(
    `lay ${layer ? '' : 'press calm calmer '}rise bend even place look sewn`.split(' ').map(async (k) => {
      pipes[k] = await device.createComputePipelineAsync({ layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }), compute: { module, entryPoint: k }, label: `folds: ${k}` });
    }),
  );
  const group = device.createBindGroup({
    layout,
    entries: [numbers, T, drawn, wet, B, H, D, W].map((b, binding) => ({ binding, resource: b.buffer ? b : { buffer: b } })),
  });
  const it = {
    points: n,
    ways: t.ways,
    // tighter: for every garment, how much shorter its threads are than they were cut; 0.1 is ten percent
    fits(tighter) {
      device.queue.writeBuffer(
        numbers,
        0,
        Float32Array.from(t.ways.flatMap((w) => [1 - (tighter[w.garment] ?? 0), w.most, w.bends, w.gives])),
      );
    },
    step(pass, rounds) {
      const run = (k, of = n) => (pass.setPipeline(pipes[k]), pass.dispatchWorkgroups(Math.ceil(of / 64)));
      pass.setBindGroup(0, group);
      run('lay');
      if (!layer) (run('press'), run('calm'), run('calmer'), run('calm'), run('calmer'));
      for (let q = 0; q < rounds; q++) (run('rise'), run('bend'), run('even'));
      run('place');
      run('look');
      if (trims) run('sewn', trims);
    },
    drawn: { buffer: D, offset: 0, size: 24 * (n + trims) },
    wet: { buffer: W, offset: 0, size: 4 * (n + trims) },
    both: { buffer: W, offset: 0, size: 4 * (8 * n + trims) }, // with how far it is from the skin, and how it is pushed together
    faces: t.faces,
    parts: t.parts,
    home: t.home,
    // the same round, as `lay` draws it while nothing moves: for what holds on to the drawn fabric, see NeuralShaders' tailored.js
    get round() {
      return roundly(t.corner, n, cuts, home, faces.subarray(0, 3 * many), t.home);
    },
    destroy: () => made.forEach((b) => b.destroy()),
  };
  it.fits([]);
  return it;
}

export async function createFolds(device, clothes) {
  const wide = await createLayer(device, clothes, 0),
    small = await createLayer(device, { ...clothes, drawn: wide.drawn, wet: wide.both }, 1);
  return {
    ...small,
    ways: [wide.ways, small.ways], // what each part folds like, see FOLDS; after a change call `fits`
    // rounds: how often a point looks where it has to go, for one picture
    step(pass, rounds) {
      wide.step(pass, 2 * rounds);
      small.step(pass, rounds);
    },
    fits(tighter) {
      wide.fits(tighter);
      small.fits(tighter);
    },
    destroy() {
      wide.destroy();
      small.destroy();
    },
  };
}
