// The same outfit out of other fabrics. The cut stays; what a fabric weighs, how it stretches, folds, rubs and drinks changes, as `feel` of prepare.py has it.
//
//   madeOf(prepared, { Skirt: 'silk' }, fabrics)   // names of garments -> names of fabrics.json; gives a new one, the old one stays as it is
export function madeOf(prepared, wishes, fabrics) {
  const { garments, parts } = prepared.about,
    now = garments.map((g) => fabrics[g.fabric]),
    next = garments.map((g) => fabrics[wishes?.[g.name]] || fabrics[g.fabric]);
  if (next.every((f, g) => f === now[g])) return prepared;
  const { layer, faces, hinge } = prepared,
    times = (k) => next.map((f, g) => f[k] / now[g][k]),
    scaled = (list, by, of) => list && list.map((v, i) => v * by[of(i)]),
    point = (i) => layer[i],
    set = (k) => prepared[k] && prepared[k].map((_, i) => next[layer[i]][k]);
  const name = (g) => (fabrics[wishes?.[g.name]] ? wishes[g.name] : g.fabric);
  return {
    ...prepared,
    stretch: scaled(prepared.stretch, times('stretch'), (k) => layer[faces[3 * k]]),
    area: scaled(prepared.area, times('area'), (k) => layer[faces[3 * k]]),
    fold: scaled(prepared.fold, times('fold'), (k) => layer[hinge[4 * k]]),
    mass: scaled(prepared.mass, times('weighs'), point),
    on_skin: set('on_skin'),
    on_cloth: set('on_cloth'),
    drinks: set('drinks'),
    dry_long: scaled(
      prepared.dry_long,
      next.map((f, g) => (f.weighs * f.drinks) / (now[g].weighs * now[g].drinks)),
      point,
    ),
    about: {
      ...prepared.about,
      sewn: { garments, parts },
      garments: garments.map((g) => ({ ...g, fabric: name(g) })),
      parts: parts.map((p, i) => (i < garments.length ? [name(garments[i]), ...p.slice(1)] : p)), // each garment first, then what is sewn on
    },
  };
}
