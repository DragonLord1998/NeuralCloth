// What Alex wears: the wardrobe moves it, NeuralShaders draws it, and a look says which fabric, colour and print every piece has.
import { createFabric } from '../../NeuralShaders/src/index.js';
import { openWardrobe } from '../js/wardrobe.js';

const FEELS = 0.12; // seconds between two looks at how hard the clothes press on the flesh
const TRIMS = { horn: 'Buttons', metal: 'Metal', leather: 'Belt', satin: 'Ribbon', cotton: 'Trim' };

// The pieces one can choose: every garment, and what is sewn on, the same things together.
// -> [{ key, name, garment, parts: [numbers], as: { fabric, colour, pattern, colour2, size } by the recipe }]
function piecesOf({ garments, parts }) {
  const out = [];
  parts.forEach(([fabric, colour, , , print], i) => {
    const as = { fabric, colour, pattern: print?.pattern || '', colour2: print?.colour2 || '#ffffff', size: print?.size || 6 },
      garment = i < garments.length,
      name = garment ? garments[i].name : TRIMS[fabric] || 'Trim',
      same = !garment && out.find((p) => !p.garment && p.name === name);
    if (same) same.parts.push(i);
    else out.push({ key: name, name, garment, parts: [i], as });
  });
  return out;
}

// the parts as NeuralShaders wants them, in this look
function partsIn(sewn, look) {
  const parts = sewn.parts.map((p) => [...p]);
  for (const piece of piecesOf(sewn)) {
    const { fabric, colour, pattern, colour2, size } = { ...piece.as, ...look[piece.key] };
    for (const i of piece.parts) {
      if (piece.garment) parts[i] = [fabric, colour, parts[i][2], parts[i][3], pattern ? { pattern, colour2, size } : null, parts[i][5]];
      else if (look[piece.key]?.colour) parts[i][1] = colour;
    }
  }
  return parts;
}
const kindsOf = (parts) => parts.map((p) => `${p[0]} ${p[4]?.pattern || ''}`).join();


export class Wear {
  static async open(room, figure) {
    const it = Object.assign(new Wear(), { room, figure, fabric: null, busy: 0, bare: 0, turn: 0, id: '', look: {}, tight: 0, wet: 0, wind: 0 });
    it.wardrobe = await openWardrobe(room.device, { character: 'alex', glb: figure.file, places: figure.mesh.places });
    it.fabrics = await it.wardrobe.fabrics();
    return it;
  }

  get outfits() {
    return this.wardrobe.outfits;
  }

  get outfit() {
    return this.outfits.find((o) => o.id === this.id);
  }

  get now() {
    return { bones: this.figure.bones, offset: this.figure.by || null };
  }

  pieces() {
    return this.sewn ? piecesOf(this.sewn) : [];
  }

  // what a piece is made of now
  of(piece) {
    return { ...piece.as, ...this.look[piece.key] };
  }

  async make(clothes, look) {
    const { home, faces, drawn, wet, sewn } = clothes,
      parts = partsIn(sewn, look),
      made = await createFabric(this.room.device, this.room.options, { points: home, faces, parts, drawn, wet });
    made.kinds = kindsOf(parts);
    return made;
  }

  // id of an outfit, or '' for the suit alone; look: { piece: { fabric, colour, pattern, colour2, size } }. What is worn stays on until the new one lies on the
  // body. -> whether it has been put on; not if something else was asked for meanwhile
  async wear(id, look = {}, tight = 0) {
    const { wardrobe, figure } = this,
      mine = ++this.turn,
      as = wardrobe.clothes?.fastened;
    let made = null;
    if (id) figure.drawing.prepareBare?.();
    this.busy++;
    try {
      if (!id) wardrobe.off();
      else {
        const fabrics = Object.fromEntries(Object.entries(look).filter(([, l]) => l.fabric).map(([k, l]) => [k, l.fabric]));
        const draw = async (clothes) => (made = await this.make(clothes, look));
        if (!(await wardrobe.wear(id, this.now, draw, { fabrics }))) return (made?.destroy(), false);
      }
    } catch (e) {
      made?.destroy();
      throw e;
    } finally {
      this.busy--;
    }
    if (mine !== this.turn) return (made?.destroy(), false);
    const old = this.fabric;
    if (id && id === this.id && as) wardrobe.clothes.fastened = as; // in another fabric it stays as open as it was
    Object.assign(this, { id, look, fabric: made, tight: 0, sewn: wardrobe.clothes?.sewn || null });
    figure.drawing.dents(wardrobe.dents);
    figure.room = ((this.outfits.find((o) => o.id === id)?.arms || 0) * Math.PI) / 180;
    if (id) {
      this.tighten(tight);
      if (this.wet) wardrobe.clothes.soak(this.wet);
    }
    old?.destroy();
    return true;
  }

  // Another colour or print, at once. A print comes or goes: then what draws the clothes is made anew
  async redraw(look) {
    const { clothes } = this.wardrobe,
      fabric = this.fabric;
    this.look = look;
    if (!clothes || !fabric) return;
    const parts = partsIn(clothes.sewn, look);
    if (fabric.kinds === kindsOf(parts)) {
      parts.forEach(([, colour, , , print], i) => fabric.look(i, { colour, ...(print && { colour2: print.colour2, size: print.size }) }));
      return;
    }
    const mine = (this.drawing = (this.drawing || 0) + 1),
      made = await this.make(clothes, look);
    if (mine !== this.drawing || this.wardrobe.clothes !== clothes) return made.destroy();
    this.fabric = made;
    fabric.destroy();
  }

  tighten(percent) {
    this.tight = percent;
    this.wardrobe.tighten(percent);
  }

  blow(wind) {
    this.wind = wind;
  }

  soak(wet) {
    this.wet = wet;
    this.wardrobe.clothes?.soak(wet);
  }

  // before every picture
  step(dt, time) {
    const { device } = this.room,
      { wardrobe, figure } = this,
      e = device.createCommandEncoder();
    // a wind that comes and goes
    if (wardrobe.clothes) {
      const w = this.wind * (0.75 + 0.35 * Math.sin(time * 1.7) + 0.2 * Math.sin(time * 4.1));
      wardrobe.clothes.blow([-0.8 * w, 0.05 * w, -0.45 * w]);
    }
    wardrobe.step(e, this.now, dt);
    device.queue.submit([e.finish()]);
    const hips = figure.where('hips');
    this.fabric?.around([hips[0], hips[1] * 0.95, hips[2]], 1.1);
    // The suit gives way only while clothes are worn that sit well; whatever happens to them, it is there again at once
    const { worn, clothes, mending } = wardrobe,
      bare = +!!(this.fabric && worn && (mending || !clothes.state.lost));
    this.presses(dt, bare);
    if (bare !== this.bare) figure.drawing.look({ bare: (this.bare = bare) });
  }

  // tight clothes press the flesh flat, loose ones let it hang
  presses(dt, worn) {
    const { wardrobe, figure } = this;
    if (!figure.flesh?.wears) return;
    wardrobe.gives(figure.flesh.felt);
    if (!worn) return void (this.pressed && (figure.flesh.wears(null), (this.pressed = false)));
    this.since = (this.since ?? 0) + dt;
    if (this.since < FEELS) return;
    this.since = 0;
    wardrobe.presses().then((much) => much && this.bare && (figure.flesh.wears(much), (this.pressed = true)), () => {}); // no answer: the graphics card has stopped, and the page says so
  }

  get things() {
    return [this.figure.drawing, this.fabric].filter(Boolean);
  }
}
