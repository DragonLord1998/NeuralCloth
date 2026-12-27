// Clothes in a page, without any server but one that hands out files:
//   python -m neuralcloth prepare garments/trousers.json garments/tshirt.json --character alex.glb --motion examples/sway.motion.json --out dressed.cloth
//   python -m http.server
// and open http://localhost:8000/examples/browser.html?clothes=../dressed.cloth
// The figure is plain, only its shape comes along in the packet. NeuralShaders draws characters and fabrics properly.
import { createClothes, readPrepared } from '../js/clothes.js';
import { LOOK } from './look.js';

const $ = (q) => document.querySelector(q),
  says = (text) => ($('#says').textContent = text),
  canvas = $('canvas');

const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

function matrix(from, to, wide) {
  const sub = (a, b) => a.map((v, i) => v - b[i]),
    unit = (a) => a.map((v) => v / Math.hypot(...a)),
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const z = unit(sub(from, to)),
    x = unit(cross([0, 1, 0], z)),
    y = cross(z, x),
    f = 1 / Math.tan(0.35),
    [near, far] = [0.05, 50];
  const row = [
    [...x, -dot(x, from)].map((v) => (v * f) / wide),
    [...y, -dot(y, from)].map((v) => v * f),
    [...z, -dot(z, from)].map((v) => (v * far) / (near - far)),
    [...z, -dot(z, from)].map((v) => -v),
  ];
  row[2][3] += (near * far) / (near - far);
  return Float32Array.from({ length: 16 }, (_, i) => row[i % 4][i >> 2]);
}

async function start() {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) return says('This page needs WebGPU. Try a newer Chrome, Edge, Safari or Firefox.');
  const answer = await fetch(new URLSearchParams(location.search).get('clothes') || '../dressed.cloth');
  if (!answer.ok) return says('No prepared clothes found. How to make them is written at the top of examples/browser.js.');
  const packet = readPrepared(await answer.arrayBuffer());
  if (!packet.moving) return says('These clothes were prepared without --motion.');
  const device = await adapter.requestDevice();
  device.addEventListener('uncapturederror', (e) => says(e.error.message));
  const clothes = await createClothes(device, packet),
    format = navigator.gpu.getPreferredCanvasFormat(),
    context = canvas.getContext('webgpu');
  context.configure({ device, format, alphaMode: 'premultiplied' });

  const U = GPUBufferUsage,
    filled = (data, usage) => {
      const b = device.createBuffer({ size: Math.ceil(data.byteLength / 4) * 4, usage, mappedAtCreation: true });
      new data.constructor(b.getMappedRange()).set(data);
      b.unmap();
      return b;
    };
  const colours = new Float32Array((clothes.drawn.size / 24) * 4);
  for (const [, colour, a, o] of clothes.parts) for (let k = 3 * a; k < 3 * o; k++) colours.set(linear(colour), 4 * clothes.faces[k]);
  // what lies under fabric is left out: with fabric as coarse as this, skin would show between its points
  const under = new Uint8Array(clothes.skin.points + 1);
  clothes.hidden.forEach((yes, i) => yes && (under[packet.own[i]] = 1));
  const even = new Uint32Array(clothes.skin.faces).filter((_, i, all) => [0, 1, 2].some((k) => !under[all[i - (i % 3) + k]])),
    buffers = { cloth: filled(clothes.faces, U.INDEX), skin: filled(even, U.INDEX), colour: filled(colours, U.VERTEX) },
    eye = device.createBuffer({ size: 80, usage: U.UNIFORM | U.COPY_DST });
  const module = device.createShaderModule({ code: LOOK }),
    slot = (shaderLocation, format, arrayStride, offset = 0) => ({ arrayStride, attributes: [{ shaderLocation, format, offset }] });
  const pipe = (entryPoint, buffers, more = {}) =>
    device.createRenderPipeline({
      layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
      vertex: { module, entryPoint, buffers },
      fragment: {
        module,
        entryPoint: 'shade',
        targets: [
          {
            format,
            blend: {
              color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
              alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
            },
          },
        ],
      },
      multisample: { count: 4 },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
      ...more,
    });
  const layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {} }] }),
    group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: eye } }] });
  const figure = pipe('figure', [slot(0, 'float32x3', 16), slot(1, 'float32x3', 16), slot(2, 'float32', 16)]),
    fabric = pipe('fabric', [
      { arrayStride: 24, attributes: [0, 1].map((i) => ({ shaderLocation: i, format: 'float32x3', offset: 12 * i })) },
      slot(2, 'float32', 4),
      slot(3, 'float32x4', 16),
    ]),
    ground = pipe('ground', [], { primitive: { topology: 'triangle-strip' } });

  // the movement: between two of its pictures the matrices are mixed, which is near enough
  const one = 12 * packet.parent.length,
    pictures = packet.moving.length / one,
    bones = new Float32Array(one);
  const pose = (seconds) => {
    const t = (seconds * 30) % (pictures - 1),
      k = Math.floor(t),
      r = t - k;
    for (let i = 0; i < one; i++) bones[i] = packet.moving[k * one + i] * (1 - r) + packet.moving[(k + 1) * one + i] * r;
    return bones;
  };
  says('Putting the clothes on');
  await clothes.putOn(pose(0), null);

  let angle = 0.5,
    lift = 0.12,
    far = 3.4,
    seconds = 0,
    last = performance.now(),
    mean = 0,
    texts = 0,
    targets = [];
  canvas.addEventListener('pointerdown', (e) => canvas.setPointerCapture(e.pointerId));
  canvas.addEventListener('pointermove', (e) => {
    if (!e.buttons) return;
    angle -= e.movementX * 0.008;
    lift = Math.min(1.3, Math.max(-0.1, lift + e.movementY * 0.006));
  });
  canvas.addEventListener('wheel', (e) => ((far = Math.min(8, Math.max(0.8, far * Math.exp(e.deltaY * 0.001)))), e.preventDefault()), {
    passive: false,
  });
  if (clothes.zips.length) {
    $('#zip').hidden = false;
    $('#zip input').value = clothes.zips[0].open;
    $('#zip input').oninput = (e) => clothes.open(0, +e.target.value);
  }
  $('#tight input').onchange = (e) => clothes.tighten(+e.target.value);
  $('#wind input').oninput = (e) => clothes.blow([0.6 * e.target.value, 0, -0.8 * e.target.value]);
  $('#water').onclick = () => clothes.soak(1);
  $('#again').onclick = async () => {
    seconds = 0;
    busy = true;
    await clothes.putOn(pose(0), null);
    busy = false;
  };
  let busy = false;

  const picture = async () => {
    const now = performance.now(),
      dt = Math.min(0.05, Math.max(0.004, (now - last) / 1000));
    last = now;
    if (busy) return requestAnimationFrame(picture);
    seconds += dt;
    const size = [canvas.clientWidth, canvas.clientHeight].map((v) => Math.max(1, Math.round(v * Math.min(2, devicePixelRatio))));
    if (canvas.width !== size[0] || canvas.height !== size[1] || !targets.length) {
      [canvas.width, canvas.height] = size;
      targets.forEach((t) => t.destroy());
      targets = [format, 'depth24plus'].map((format) =>
        device.createTexture({ size, format, sampleCount: 4, usage: GPUTextureUsage.RENDER_ATTACHMENT }),
      );
    }
    const at = pose(seconds),
      middle = [0, 1, 2].map((r) =>
        packet.joints
          .subarray(3 * packet.about.hips, 3 * packet.about.hips + 3)
          .reduce((s, v, k) => s + v * at[12 * packet.about.hips + 4 * r + k], at[12 * packet.about.hips + 4 * r + 3]),
      );
    middle[1] = Math.max(0.35, 0.9 * middle[1]);
    const from = [Math.sin(angle) * Math.cos(lift), Math.sin(lift), Math.cos(angle) * Math.cos(lift)].map(
      (v, i) => middle[i] + v * far * Math.max(1, (0.75 * size[1]) / size[0]),
    );
    device.queue.writeBuffer(eye, 0, Float32Array.from([...matrix(from, middle, size[0] / size[1]), ...from, seconds]));
    const encoder = device.createCommandEncoder();
    clothes.step(encoder, { bones: at }, dt);
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: targets[0].createView(),
          resolveTarget: context.getCurrentTexture().createView(),
          loadOp: 'clear',
          storeOp: 'discard',
          clearValue: [0, 0, 0, 0],
        },
      ],
      depthStencilAttachment: { view: targets[1].createView(), depthLoadOp: 'clear', depthStoreOp: 'discard', depthClearValue: 1 },
    });
    pass.setBindGroup(0, group);
    const { skin, drawn, wet } = clothes;
    pass.setPipeline(figure);
    [skin.place, skin.looks, skin.dent].forEach((offset, i) => pass.setVertexBuffer(i, skin.buffer, offset, 16 * skin.points));
    pass.setIndexBuffer(buffers.skin, 'uint32');
    pass.drawIndexed(even.length);
    pass.setPipeline(fabric);
    pass.setVertexBuffer(0, drawn.buffer, drawn.offset, drawn.size);
    pass.setVertexBuffer(1, wet.buffer, wet.offset, wet.size);
    pass.setVertexBuffer(2, buffers.colour);
    pass.setIndexBuffer(buffers.cloth, 'uint32');
    pass.drawIndexed(clothes.faces.length);
    pass.setPipeline(ground);
    pass.draw(4);
    pass.end();
    device.queue.submit([encoder.finish()]);
    const t = performance.now();
    await device.queue.onSubmittedWorkDone(); // one picture at a time, or a slow card piles them up
    mean += (performance.now() - t - mean) * 0.05;
    if (texts++ % 30 === 0)
      says(`${packet.about.garments.map((g) => g.name).join(', ')}: ${packet.x.length / 3} points, ${mean.toFixed(0)} ms a picture`);
    window.pictures = texts;
    requestAnimationFrame(picture);
  };
  requestAnimationFrame(picture);
}
start().catch((e) => says(e.message));
