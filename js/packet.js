// Reads prepared clothes: what `prepare` writes, and the small files of `outfits`, from which everything is left out that can be worked out here.
// The long sums are done in pieces of a few milliseconds, so that a page goes on drawing meanwhile.

const KINDS = { f32: Float32Array, u32: Uint32Array, u16: Uint16Array, u8: Uint8Array };
const SEEN = 56, // points of the skin that feel each other, as in prepare.py
  SAME_SIDE = 0.2;

// runs a generator, and lets the page have its turn whenever a few milliseconds are over
export async function slowly(work, longest = 5) {
  let end = performance.now() + longest;
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
    if (performance.now() < end) continue;
    await new Promise((go) => setTimeout(go));
    end = performance.now() + longest;
  }
}

function opened(bytes, mark) {
  if (ArrayBuffer.isView(bytes)) bytes = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  if (new TextDecoder().decode(new Uint8Array(bytes, 0, Math.min(8, bytes.byteLength))) !== mark) throw new Error('these are no prepared clothes');
  const long = new DataView(bytes).getUint32(8, true);
  return [bytes, 12 + long, JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 12, long)))];
}

// bytes: an ArrayBuffer, or the Uint8Array that `pack` of prepare.py gives when Python runs in the page
export function readPrepared(bytes) {
  const [all, start, { about, arrays }] = opened(bytes, 'NCLOTH01');
  const out = { about };
  for (const [name, { kind, shape, at }] of Object.entries(arrays)) {
    out[name] = new KINDS[kind](
      all,
      start + at,
      shape.reduce((a, b) => a * b, 1),
    );
  }
  return out;
}

// one array of a small file, see `squeeze` in wardrobe.py: the bytes lie apart, first all lowest ones, column after column
function* loose(all, { shape, kind, how, low, step, unit }) {
  const n = shape[0],
    wide = shape.slice(1).reduce((a, b) => a * b, 1),
    many = n * wide,
    bytes = kind === 'step' ? 2 : +kind.slice(1) / 8;
  const q = new { 1: Uint8Array, 2: Uint16Array, 4: Uint32Array }[bytes](many);
  for (let s = 0; s < bytes; s++)
    for (let c = 0; c < wide; c++) {
      const from = (s * wide + c) * n;
      for (let i = 0; i < n; i++) q[i * wide + c] |= all[from + i] << (8 * s);
      if (c % 4 === 3 || n > 10000) yield;
    }
  if (how) {
    for (let k = 0; k < many; k++) q[k] = (q[k] >>> 1) ^ -(q[k] & 1);
    const across = how.includes('across');
    if (how.includes('down')) for (let i = 1; i < n; i++) for (let c = 0; c < (across ? 1 : wide); c++) q[i * wide + c] += q[(i - 1) * wide + c];
    if (across) for (let i = 0; i < n; i++) for (let c = 1; c < wide; c++) q[i * wide + c] += q[i * wide];
  }
  yield;
  if (kind === 'f32') return new Float32Array(q.buffer);
  if (kind !== 'step') return q;
  const out = new Float32Array(many);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let c = 0; c < wide; c++) sum += out[i * wide + c] = low[c] + step[c] * q[i * wide + c];
    // shares add up to one; rows without any stay 0
    if (unit && sum > 0) for (let c = 0; c < wide; c++) out[i * wide + c] /= sum;
  }
  return out;
}

// one file of `outfits`, packed as it lies there -> { about, name: array, ... }
export async function readSmall(bytes) {
  const mark = new Uint8Array(bytes, 0, 2);
  // some servers unpack such a file on the way
  if (mark[0] === 0x1f && mark[1] === 0x8b)
    bytes = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const [all, start, { about, arrays }] = opened(bytes, 'NCLOTH02');
  return slowly(
    (function* () {
      const out = { about };
      for (const [name, entry] of Object.entries(arrays)) {
        yield;
        out[name] = yield* loose(new Uint8Array(all, start + entry.at), entry);
      }
      return out;
    })(),
  );
}

// ---- what is left out ----

// directions and share of the area of every point of a mesh
export function* looksOf(x, faces) {
  const n = new Float32Array(x.length),
    area = new Float32Array(x.length / 3);
  for (let k = 0; k < faces.length; k += 3) {
    const a = 3 * faces[k],
      b = 3 * faces[k + 1],
      c = 3 * faces[k + 2];
    const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2]; // prettier-ignore
    const p = uy * vz - uz * vy,
      q = uz * vx - ux * vz,
      r = ux * vy - uy * vx,
      part = Math.sqrt(p * p + q * q + r * r) / 6;
    for (const i of [a, b, c]) {
      n[i] += p;
      n[i + 1] += q;
      n[i + 2] += r;
      area[i / 3] += part;
    }
    if (k % 12000 === 0) yield;
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    for (let q = 0; q < 3; q++) n[i + q] /= l;
  }
  return [n, area];
}

// the skin in the pose of the fitting, and the bone that moves each of its points most
function* fitted({ skin, bones, weights, fitting }) {
  const start = new Float32Array(skin.length),
    main = new Uint16Array(skin.length / 3);
  for (let i = 0; i < main.length; i++) {
    if (i % 2000 === 1999) yield;
    let most = -1;
    for (let k = 0; k < 4; k++) {
      const w = weights[4 * i + k],
        m = 12 * bones[4 * i + k];
      if (w > most) ((most = w), (main[i] = bones[4 * i + k]));
      for (let r = 0; r < 3; r++) {
        const o = m + 4 * r;
        start[3 * i + r] += w * (fitting[o] * skin[3 * i] + fitting[o + 1] * skin[3 * i + 1] + fitting[o + 2] * skin[3 * i + 2] + fitting[o + 3]);
      }
    }
  }
  return { skin_start: start, main };
}

// places in boxes of this size -> a function that calls with the number of every place in the boxes around one
function* boxes(x, size) {
  const n = x.length / 3,
    low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < x.length; k++) {
    const q = k % 3;
    if (x[k] < low[q]) low[q] = x[k];
    if (x[k] > high[q]) high[q] = x[k];
  }
  const many = low.map((v, q) => 3 + Math.floor((high[q] - v) / size));
  yield;
  const of = new Uint32Array(n);
  for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) of[i] = of[i] * many[q] + 1 + Math.floor((x[3 * i + q] - low[q]) / size);
  yield;
  const start = new Uint32Array(many[0] * many[1] * many[2] + 1);
  for (const k of of) start[k + 1]++;
  for (let k = 1; k < start.length; k++) start[k] += start[k - 1];
  const next = start.slice(),
    list = new Uint32Array(n);
  of.forEach((k, i) => (list[next[k]++] = i));
  return (i, tell) => {
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const k = of[i] + (a * many[1] + b) * many[2];
        for (let j = start[k - 1]; j < start[k + 2]; j++) tell(list[j]); // the third box lies beside in the list
      }
  };
}

// `pressed` of prepare.py: which points of the skin feel each other, the nearest first
function* feeling(under, x, normal, reach) {
  const many = Math.min(SEEN, x.length / 3),
    feels = new Uint32Array(under.length * many),
    off = new Uint8Array(under.length * many);
  const around = yield* boxes(x, reach),
    far = new Float64Array(many);
  yield;
  for (let u = 0; u < under.length; u++) {
    const i = under[u],
      row = u * many;
    let found = 0;
    around(i, (j) => {
      const d = (x[3 * i] - x[3 * j]) ** 2 + (x[3 * i + 1] - x[3 * j + 1]) ** 2 + (x[3 * i + 2] - x[3 * j + 2]) ** 2;
      if (d >= reach * reach || (found === many && d >= far[many - 1])) return;
      let k = found < many ? found++ : many - 1;
      for (; k > 0 && far[k - 1] > d; k--) ((far[k] = far[k - 1]), (feels[row + k] = feels[row + k - 1]));
      far[k] = d;
      feels[row + k] = j;
    });
    for (let k = 0; k < many; k++) {
      const j = feels[row + k];
      const same = normal[3 * i] * normal[3 * j] + normal[3 * i + 1] * normal[3 * j + 1] + normal[3 * i + 2] * normal[3 * j + 2];
      if (k < found && same > SAME_SIDE) continue;
      off[row + k] = 1;
      feels[row + k] = i;
    }
    if (u % 32 === 31) yield;
  }
  return { feels, feels_off: off };
}

// a character and an outfit made for it -> prepared clothes, as `prepare` gives them. What belongs to the character is kept for the next outfit
export function whole(body, outfit) {
  if (body.about.skin !== outfit.about.skin) throw new Error('this outfit was not made for this body');
  return slowly(
    (function* () {
      if (!body.skin_start) Object.assign(body, yield* fitted(body));
      yield;
      body.looks ||= yield* looksOf(body.skin_start, body.skin_faces);
      yield;
      const shown = Uint32Array.from(outfit.shown); // pages draw with 32 bits
      return { ...body, ...outfit, shown, ...(yield* feeling(outfit.under, body.skin_start, body.looks[0], 2 * outfit.about.press.broader)) };
    })(),
  );
}
