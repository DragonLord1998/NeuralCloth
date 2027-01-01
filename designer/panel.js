// The panel: clothes, fabric, fit and movement. It shows the design and says what somebody wants; main.js does it.
const make = (tag, set = {}, ...inside) => {
  const e = Object.assign(document.createElement(tag), set);
  e.append(...inside.filter(Boolean));
  return e;
};
export const el = make;

const TABS = [
  ['clothes', 'Clothes'],
  ['fabric', 'Fabric'],
  ['fit', 'Fit'],
  ['move', 'Move'],
];
const COLOURS = ['#f5f3ee', '#e6d5b8', '#d8a657', '#c9553d', '#8c1d3a', '#5c1029', '#e4a5b0', '#7f9fc4', '#2f4a6b', '#1f6f78', '#24473f', '#6b7a55', '#6b4a35', '#8a8f98', '#343a44', '#16171c'];
const NAMES = ['Ivory', 'Sand', 'Ochre', 'Brick', 'Carmine', 'Bordeaux', 'Rose', 'Sky', 'Indigo', 'Petrol', 'Fir', 'Olive', 'Chestnut', 'Grey', 'Graphite', 'Black'];
const PATTERNS = [
  ['', 'Plain'],
  ['stripes', 'Stripes'],
  ['flowers', 'Flowers'],
  ['leaves', 'Leaves'],
];
const big = (word) => word[0].toUpperCase() + word.slice(1);

export class Panel {
  // on: { wear(id), change(key, part of a look), tight(n), wind(n), wet(n), does(name), done() } ; wear: see wear.js; now(): { pose, wind, wet, tight }
  constructor(deck, { wear, on, now, poses, moves }) {
    Object.assign(this, { deck, wear, on, now, poses, moves, tab: 'clothes', piece: '', kind: 'material' });
    this.page = deck.querySelector('#page');
    this.tabs = deck.querySelector('#tabs');
    this.grip = deck.querySelector('#grip');
    for (const [id, name] of TABS) this.tabs.append(make('button', { textContent: name, role: 'tab', id: `tab-${id}`, onclick: () => this.open(id) }));
    this.page.setAttribute('role', 'tabpanel');
    this.grip.onclick = () => this.fold();
    this.show();
  }

  fold(small = !this.deck.classList.contains('small')) {
    this.deck.classList.toggle('small', small);
    this.grip.ariaExpanded = String(!small);
    this.on.resized();
  }

  open(tab) {
    if (tab === this.tab && innerWidth < 700) return this.fold();
    this.tab = tab;
    this.fold(false);
    this.show();
    this.page.scrollTop = 0;
  }

  show() {
    for (const b of this.tabs.children) {
      const on = b.id === `tab-${this.tab}`;
      b.ariaSelected = String(on);
      b.tabIndex = on ? 0 : -1;
    }
    this.page.setAttribute('aria-labelledby', `tab-${this.tab}`);
    const rail = this.page.querySelector('.rail'),
      was = rail && [rail.dataset.of, rail.scrollLeft];
    this.page.dataset.tab = this.tab;
    this.page.replaceChildren(...this[this.tab]().filter(Boolean));
    const next = this.page.querySelector('.rail');
    if (was && next?.dataset.of === was[0]) next.scrollLeft = was[1];
    else next?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    this.on.resized();
  }

  rail(of, ...inside) {
    const r = make('div', { className: `rail ${of}` }, ...inside);
    r.dataset.of = of;
    return r;
  }

  clothes() {
    const { wear, on } = this,
      worn = this.now().wear,
      tile = (id, name, picture) => {
        const b = make('button', { className: 'tile', onclick: () => on.wear(id) }, make('img', { ...(picture && { src: picture }), alt: '', width: 132, height: 188, decoding: 'async' }), make('span', { textContent: name }));
        b.ariaPressed = String(id === worn);
        return b;
      };
    return [this.rail('outfits', ...wear.outfits.map((o) => tile(o.id, o.name, o.picture)), tile('', 'Suit only', wear.wardrobe.picture))];
  }

  chips(of, entries, chosen, choose) {
    return this.rail(
      of,
      ...entries.map(([id, name]) => {
        const b = make('button', { className: 'chip', textContent: name, onclick: () => choose(id) });
        b.ariaPressed = String(id === chosen);
        return b;
      }),
    );
  }

  fabric() {
    const { wear, on } = this,
      pieces = wear.pieces();
    if (!pieces.length) return [make('p', { className: 'hint', textContent: 'Alex wears only the suit. Choose something under Clothes, then its fabric here.' })];
    const piece = pieces.find((p) => p.key === this.piece) || pieces[0],
      of = wear.of(piece),
      set = (part) => on.change(piece.key, part),
      kinds = [['material', 'Material'], ['colour', 'Colour'], ['pattern', 'Pattern']].filter(([k]) => piece.garment || k === 'colour'),
      kind = kinds.some(([k]) => k === this.kind) ? this.kind : 'colour';
    const head = make('div', { className: 'heads' });
    head.append(this.chips('pieces', pieces.map((p) => [p.key, p.name]), piece.key, (key) => ((this.piece = key), this.show())));
    if (kinds.length > 1) {
      const seg = make('div', { className: 'segment', role: 'group', ariaLabel: `What to change on the ${piece.name.toLowerCase()}` });
      for (const [k, name] of kinds) {
        const b = make('button', { textContent: name, onclick: () => ((this.kind = k), this.show()) });
        b.ariaPressed = String(k === kind);
        seg.append(b);
      }
      head.append(seg);
    }
    if (kind === 'material') {
      const names = Object.keys(wear.fabrics);
      return [
        head,
        this.rail(
          'materials',
          ...names.map((name, i) => {
            const swatch = make('i');
            swatch.style.setProperty('--at', i);
            swatch.style.backgroundColor = of.colour;
            const b = make('button', { className: 'swatch', title: wear.fabrics[name].about, onclick: () => set({ fabric: name }) }, swatch, make('span', { textContent: big(name) }));
            b.ariaPressed = String(name === of.fabric);
            return b;
          }),
        ),
        make('p', { className: 'hint', textContent: `${big(of.fabric)}: ${wear.fabrics[of.fabric]?.about || ''}. It falls and stretches like it, too.` }),
      ];
    }
    if (kind === 'colour') return [head, this.colours(of.colour, (colour) => set({ colour }), 'colours')];
    return [
      head,
      this.chips('patterns', PATTERNS, of.pattern, (pattern) => set({ pattern, colour2: of.colour2, size: of.size })),
      of.pattern && this.colours(of.colour2, (colour2) => set({ colour2 }), 'second'),
      of.pattern && this.slider({ name: 'Size of the pattern', min: 1, max: 24, step: 0.5, value: of.size, unit: ' cm', to: (size) => set({ size }) }),
    ];
  }

  colours(chosen, choose, of) {
    const own = !COLOURS.includes(chosen),
      pick = make('input', { type: 'color', value: chosen, ariaLabel: 'Any colour' });
    pick.oninput = () => choose(pick.value);
    pick.onchange = () => this.on.done();
    const any = make('label', { className: `dot any${own ? ' own' : ''}`, title: 'Any colour' }, pick);
    if (own) any.style.setProperty('--dot', chosen);
    return this.rail(
      of,
      ...COLOURS.map((c, i) => {
        const b = make('button', { className: 'dot', title: NAMES[i], ariaLabel: NAMES[i], onclick: () => (choose(c), this.on.done()) });
        b.style.setProperty('--dot', c);
        b.ariaPressed = String(c === chosen);
        return b;
      }),
      any,
    );
  }

  slider({ name, min, max, step, value, unit = '', to, ends, say }) {
    const id = name.toLowerCase().replace(/\W+/g, '-'),
      out = make('output', { htmlFor: id }),
      input = make('input', { type: 'range', id, min, max, step, value }),
      tell = () => {
        const v = +input.value,
          zero = Math.max(min, Math.min(max, 0));
        out.value = say ? say(v) : `${v}${unit}`;
        input.style.setProperty('--a', (Math.min(v, zero) - min) / (max - min));
        input.style.setProperty('--b', (Math.max(v, zero) - min) / (max - min));
      };
    input.oninput = () => (tell(), to(+input.value));
    input.onchange = () => this.on.done();
    tell();
    return make('div', { className: 'slide' }, make('label', { htmlFor: id, textContent: name }), out, input, ends && make('small', {}, make('span', { textContent: ends[0] }), make('span', { textContent: ends[1] })));
  }

  fit() {
    const { wear, on } = this,
      { tight, wet } = this.now(),
      outfit = wear.outfit;
    if (!outfit) return [make('p', { className: 'hint', textContent: 'Alex wears only the suit. Choose something under Clothes, then its fit here.' })];
    return [
      this.slider({
        name: 'Tightness', min: outfit.loosest, max: outfit.tightest, step: 1, value: tight, ends: ['Looser', 'Tighter'], to: on.tight,
        say: (v) => (v === 0 ? 'As sewn' : `${Math.abs(v)} % ${v > 0 ? 'tighter' : 'looser'}`),
      }),
      this.slider({ name: 'Wetness', min: 0, max: 100, step: 5, value: Math.round(wet * 100), ends: ['Dry', 'Soaked'], to: (v) => on.wet(v / 100), say: (v) => (v ? `${v} %` : 'Dry') }),
    ];
  }

  move() {
    const { on } = this,
      { pose, wind } = this.now(),
      chips = this.chips('poses', [...this.poses, ...this.moves].map((n) => [n, n]), pose, (name) => on.does(name));
    return [chips, this.slider({ name: 'Wind', min: 0, max: 8, step: 0.5, value: wind, ends: ['Calm', 'Strong'], to: on.wind, say: (v) => (v ? `${v} m/s` : 'Calm') })];
  }
}
