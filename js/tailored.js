// The fine clothes that the simulated ones carry: cut from flat pieces, sewn, with pockets, hems, buttons and photographed fabric. For NeuralShaders' createTailored.
//
//   const tailored = await openTailored(wardrobe.shape);      // of the character that is dressed: they were cut for one shape only
//   if (tailored.has('dress')) createTailored(device, options, { base, ...(await tailored.of('dress')) });
//
// tailored/tailored.json lists which fine garment goes on which simulated one; tailored/README.md says what is in the files.
const HERE = new URL('../tailored/', import.meta.url).href,
  KINDS = { uint16: Uint16Array, int16: Int16Array, int8: Int8Array, uint8: Uint8Array, float32: Float32Array, uint32: Uint32Array, int32: Int32Array };
const fetched = async (url) => {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url} cannot be loaded (${answer.status})`);
  return answer;
};
const unzipped = async (answer) => new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const picture = async (url) => createImageBitmap(await (await fetched(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
const bit = (bits, i) => (bits[i >> 3] >> (7 - (i % 8))) & 1;

// a file: four bytes for the length of the list, the list, then the numbers it speaks of: [where they begin, how many, which kind]
function opened(raw) {
  const n = new DataView(raw).getUint32(0, true),
    list = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))),
    from = 4 + n + ((4 - (n % 4)) % 4),
    get = ([o, many, kind]) => new KINDS[kind](raw, from + o, many),
    { lo, hi } = list;
  const places = (r) => Float32Array.from(get(r), (v, i) => lo[i % 3] + (v / 65535) * (hi[i % 3] - lo[i % 3])),
    directions = (r) => {
      const q = get(r),
        out = new Float32Array((q.length / 4) * 3);
      for (let i = 0; i < out.length; i++) out[i] = q[4 * Math.floor(i / 3) + (i % 3)] / 127;
      return out;
    };
  return {
    style: list.style,
    size: list.size,
    pieces: list.parts.map((p) => {
      const [x, y, w, h] = p.uvbox;
      return {
        mat: p.mat,
        atlas: p.atlas,
        points: places(p.pos),
        normals: directions(p.nor),
        uv: Float32Array.from(get(p.uv), (v, i) => (i % 2 ? y + (v / 65535) * h : x + (v / 65535) * w)),
        faces: get(p.idx),
      };
    }),
    small: list.inst.map((s) => ({
      kind: s.kind,
      colour: s.col,
      radius: s.r / 1000,
      points: places(s.p),
      ways: Float32Array.from(get(s.d), (v) => (v / 32767) * 0.008),
      normals: directions(s.m),
    })),
  };
}

const SLIDES = 0.05; // metres that a waistband may slide down before one sees where the top in it ends
// what one garment hides of another, and how a top goes into a waistband
async function layered(garments, rows, url) {
  if (garments.length < 2) return;
  const bits = new Uint8Array(await unzipped(await fetched(url)));
  let at = 0;
  const all = garments.map((g) => [...g.pieces, ...g.small]);
  for (const things of all)
    for (const t of things) {
      const mine = bits.subarray(at, (at += (t.points.length / 3 + 7) >> 3));
      const x = t.points.slice(); // as it was cut
      t.always = (i) => !(Math.abs(x[3 * i]) < 0.1 && x[3 * i + 2] > 0) || Boolean(t.tucked?.(i, 0)); // hidden also when something is open
      t.hidden = (i) => (t.tucked ? t.tucked(i, bit(mine, i)) : bit(mine, i));
    }
  all.forEach((things, k) => {
    const { tuck } = rows[k];
    if (!tuck) return;
    // what it is tucked into lies over it there, whatever the simulated top does
    const high = (list) => Math.max(...list.map((t) => t.points.reduce((most, v, i) => (i % 3 === 1 && v > most ? v : most), -9))),
      waist = all.filter((_, j) => !rows[j].tuck).sort((a, b) => Math.abs(high(a) - tuck) - Math.abs(high(b) - tuck))[0];
    // but not over a coat that is worn over both; its sleeves do not count
    const coat = all.some((list, j) => list !== waist && !rows[j].tuck && list.some((t) => t.points.some((v, i) => i % 3 === 1 && v < tuck - 0.04 && Math.abs(t.points[i - 1]) < 0.2)));
    // a jacket over a top: the top stays under it, and shows only where the jacket can open
    if (garments.length > 2 && !rows[garments.length - 1].loose) for (const t of all[garments.length - 1]) t.over = () => 0.3;
    if (!coat) for (const t of waist || []) t.over = (i) => Math.min(1, Math.max(0, (t.points[3 * i + 1] - tuck) / 0.03 + 4));
    for (const t of things) {
      const n = t.points.length,
        by = new Int8Array(bits.buffer, at, n),
        was = Float32Array.from({ length: n / 3 }, (_, i) => t.points[3 * i + 1]),
        aside = Float32Array.from({ length: n / 3 }, (_, i) => Math.abs(t.points[3 * i]));
      at += n;
      const inside = (i) => aside[i] < 0.26 && was[i] < tuck;
      t.inside = (i) => (inside(i) ? Math.min(1, (tuck - was[i]) / 0.03) : 0);
      t.tucked = (i, covered) => (inside(i) ? (was[i] < tuck - SLIDES ? 1 : 0) : covered);
      for (let i = 0; i < n; i++) t.points[i] += by[i] * 0.00025;
    }
  });
}

export async function openTailored(shape, from = HERE) {
  const { fabrics, outfits, sums, ...made } = await (await fetch(new URL('tailored.json', from), { cache: 'no-cache' })).json(),
    url = (file) => new URL(`${file}?${sums[file] || ''}`, from);
  return {
    has: (id) => shape === made.shape && Object.hasOwn(outfits, id),
    // which fine garment goes on which part of the simulated outfit, and how
    rows: (id) => outfits[id],
    async of(id) {
      const rows = outfits[id],
        garments = await Promise.all(
          rows.map(async ({ g, part, loose, pleated }) => {
            const [raw, relief] = await Promise.all([fetched(url(`g/${g}.bin`)).then(unzipped), picture(url(`g/${g}.webp`))]);
            return { name: g, part, loose: Boolean(loose), pleated: Boolean(pleated), relief, ...opened(raw) };
          }),
        );
      await layered(garments, rows, url(`g/_${id}.mask`));
      return {
        garments,
        swatch: async (name) => {
          const [colour, normal, orm] = await Promise.all(['c', 'n', 'o'].map((k) => picture(url(`fabrics/${name}_${k}.webp`))));
          return { ...fabrics[name], colour, normal, orm };
        },
      };
    },
  };
}
