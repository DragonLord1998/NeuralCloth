// The fitting room: a quiet wall, a tailor's podium with a tape round its edge, the light, and the eye of whoever looks on.
import { createScreen } from '../../NeuralShaders/src/index.js';

const SAMPLES = 4,
  DEPTH = 'depth24plus',
  TAN = Math.tan(0.27), // of half the angle that the free part of the picture is high
  SUN = { side: 0.6, height: 0.72, colour: [1.72, 1.64, 1.52], around: [0.32, 0.325, 0.34] },
  SHADOW = 1536;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => v.map((a) => a / Math.hypot(...v));
const near = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const code = /* wgsl */ `
struct Room { eye: vec4f, right: vec4f, up: vec4f, ahead: vec4f, light: mat4x4f }   // w: middle of the free part (right, up), and how much of the picture one step is
@group(0) @binding(0) var<uniform> room: Room;
@group(0) @binding(1) var shade: texture_depth_2d;
@group(0) @binding(2) var compare: sampler_comparison;
const ROUND = 0.66; const HIGH = 0.11;
struct Out { @builtin(position) clip: vec4f, @location(0) at: vec2f }
@vertex fn whole(@builtin(vertex_index) i: u32) -> Out { let p = vec2f(f32(i & 1u), f32(i >> 1u)) * 4 - 1; return Out(vec4f(p, 1, 1), p); }
fn lit(at: vec3f) -> f32 {
  let p = room.light * vec4f(at, 1); let uv = p.xy * vec2f(0.5, -0.5) + 0.5; var sum = 0.0;
  for (var y = -2; y <= 2; y++) { for (var x = -2; x <= 2; x++) { sum += textureSampleCompareLevel(shade, compare, uv + vec2f(f32(x), f32(y)) * 0.0016, p.z - 0.0012); } }
  let inside = step(max(abs(p.x), abs(p.y)), 0.98);
  return mix(1.0, sum / 25, inside);
}
@fragment fn seen(i: Out) -> @location(0) vec4f {
  let way = normalize(room.ahead.xyz + room.right.xyz * i.at.x + room.up.xyz * i.at.y);
  let wall = mix(vec3f(0.545, 0.592, 0.615), vec3f(0.728, 0.764, 0.780), smoothstep(-0.9, 1.0, i.at.y));
  let down = min(way.y, -0.0005);
  let top = room.eye.xyz + way * (-room.eye.y / down); let low = room.eye.xyz + way * (-(room.eye.y + HIGH) / down);
  let rTop = length(top.xz); let rLow = length(low.xz);
  let wTop = max(fwidth(rTop), 1e-5); let wLow = max(fwidth(rLow), 1e-5);
  // the floor runs out into the wall
  let far = smoothstep(1.0, 4.2, rLow); let beside = exp(-max(rLow - ROUND, 0.0) / 0.10);
  let own = length(low.xz + vec2f(0.07, 0.103));   // the shadow of the podium itself
  let sunny = lit(low) * smoothstep(ROUND - 0.06, ROUND + 0.06, own);
  var colour = mix(vec3f(0.655, 0.690, 0.705) * mix(0.70, 1.0, sunny) * (1 - 0.30 * beside), wall, far);
  // its side: where the way meets the round wall
  let a = dot(way.xz, way.xz); let b = dot(room.eye.xz, way.xz); let c = dot(room.eye.xz, room.eye.xz) - ROUND * ROUND;
  let side = room.eye.xyz + way * ((-b - sqrt(max(b * b - a * c, 0.0))) / max(a, 1e-6));
  let turn = atan2(side.x, side.z) * ROUND * 100; let up = (side.y + HIGH) / HIGH; let fine = max(fwidth(turn), 1e-4); let step_ = max(fwidth(up), 1e-4);
  let facing = 0.5 + 0.5 * dot(normalize(vec3f(side.x, 0.0, side.z)), vec3f(0.50, 0.0, 0.86));
  var edge = vec3f(0.60, 0.635, 0.655) * mix(0.62, 1.0, facing);
  let tape = smoothstep(0.36 - step_, 0.36 + step_, up) * (1 - smoothstep(0.84 - step_, 0.84 + step_, up));
  let five = abs(fract(turn / 5 + 0.5) - 0.5) * 5; let one = abs(fract(turn + 0.5) - 0.5);
  let long_ = (1 - smoothstep(0.10, 0.10 + fine, five)) * step(0.52, up); let short_ = (1 - smoothstep(0.05, 0.05 + fine, one)) * step(0.68, up) * (1 - smoothstep(0.15, 0.4, fine));
  edge = mix(edge, mix(vec3f(0.962, 0.862, 0.480) * mix(0.72, 1.0, facing), vec3f(0.08, 0.13, 0.18), max(long_, short_ * 0.7) * 0.85), tape);
  colour = mix(colour, edge, 1 - smoothstep(ROUND - wLow, ROUND + wLow, rLow));
  let plate = vec3f(0.858, 0.878, 0.885) * mix(0.66, 1.0, lit(vec3f(top.x, 0.0, top.z))) * (1 - 0.10 * smoothstep(ROUND - 0.02, ROUND, rTop));
  colour = mix(colour, plate, 1 - smoothstep(ROUND - wTop, ROUND + wTop, rTop));
  if (way.y > -0.001) { colour = wall; }
  let grain = (fract(sin(dot(i.clip.xy, vec2f(12.9898, 78.233))) * 43758.5453) - 0.5) / 255;
  return vec4f(colour + grain, 1);
}`;

export class Room {
  static async create(canvas) {
    const card = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
    if (!card) return null;
    const device = await card.requestDevice({ requiredFeatures: card.features.has('shader-f16') ? ['shader-f16'] : [] }), // makes NeDO quicker
      format = navigator.gpu.getPreferredCanvasFormat(),
      context = canvas.getContext('webgpu');
    device.addEventListener('uncapturederror', (e) => console.error(e.error.message));
    context.configure({ device, format, alphaMode: 'opaque', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC });
    const it = Object.assign(new Room(), {
      canvas,
      device,
      context,
      options: { format, depth: DEPTH, samples: SAMPLES },
      screen: createScreen(device, canvas, { format, depth: DEPTH, samples: SAMPLES }),
      eye: { yaw: 0.42, pitch: 0.07, far: 1, at: [0, 0, 0] }, // far: 1 shows all of the figure; at: how far the middle was moved
      goal: null, // where the eye glides to
      free: { left: 0, top: 0, right: 0, bottom: 0 }, // pixels that are covered at each edge
      time: 0,
    });
    await it.build();
    return it;
  }

  async build() {
    const { device, options } = this,
      module = device.createShaderModule({ code, label: 'fitting room' });
    this.uniform = device.createBuffer({ size: 128, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.shade = device.createTexture({
      size: [SHADOW, SHADOW],
      format: 'depth32float',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });
    this.pipe = await device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'whole' },
      fragment: { module, entryPoint: 'seen', targets: [{ format: options.format }] },
      multisample: { count: SAMPLES },
      depthStencil: { format: DEPTH, depthWriteEnabled: false, depthCompare: 'always' },
    });
    this.group = device.createBindGroup({
      layout: this.pipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: this.uniform } },
        { binding: 1, resource: this.shade.createView() },
        { binding: 2, resource: device.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' }) },
      ],
    });
    const to = [Math.sin(SUN.side) * Math.cos(SUN.height), Math.sin(SUN.height), Math.cos(SUN.side) * Math.cos(SUN.height)],
      right = unit(cross([0, 1, 0], to)),
      up = cross(to, right),
      middle = [0, 0.75, 0],
      size = 1.5,
      deep = 6;
    this.sun = to;
    const m = [0, 1, 2].flatMap((a) => [right[a] / size, up[a] / size, -to[a] / deep, 0]);
    m.push(-dot(right, middle) / size, -dot(up, middle) / size, 0.5 + dot(to, middle) / deep, 1);
    this.light = new Float32Array(m);
  }

  // Where one looks from. All of the figure, and the podium, lie in the part of the picture that no panel covers
  seen(tall) {
    const { canvas, free, eye } = this,
      W = Math.max(1, canvas.clientWidth),
      H = Math.max(1, canvas.clientHeight),
      w = Math.max(80, W - free.left - free.right),
      h = Math.max(80, H - free.top - free.bottom),
      need = (tall + 0.24) / 2, // half of what has to be seen
      t = (TAN * H) / h,
      wide = W / H,
      whole = Math.max(need / TAN, 0.86 / (TAN * (w / h))),
      away = [Math.sin(eye.yaw) * Math.cos(eye.pitch), Math.sin(eye.pitch), Math.cos(eye.yaw) * Math.cos(eye.pitch)],
      right = [Math.cos(eye.yaw), 0, -Math.sin(eye.yaw)],
      up = cross(away, right),
      at = [eye.at[0], tall / 2 - 0.02 + eye.at[1], eye.at[2]],
      far = whole * eye.far,
      from = at.map((v, i) => v + away[i] * far),
      cx = (free.left + w / 2) / (W / 2) - 1,
      cy = 1 - (free.top + h / 2) / (H / 2),
      close = Math.max(0.03, far * 0.05),
      end = far * 20;
    const rows = [
      right.map((v, i) => v / t / wide - cx * away[i]),
      up.map((v, i) => v / t - cy * away[i]),
      away.map((v) => (v * end) / (close - end)),
      away.map((v) => -v),
    ];
    const move = rows.map((r) => -dot(r, from));
    move[2] += (close * end) / (close - end);
    return {
      matrix: new Float32Array([0, 1, 2].flatMap((a) => rows.map((r) => r[a])).concat(move)),
      eye: from,
      ahead: away.map((v) => -v),
      right,
      up,
      t,
      wide,
      cx,
      cy,
      far,
      pixel: (2 * t * far) / H, // metres that one pixel of the page is wide at the figure
    };
  }

  // from the eye through a pixel of the page: { from, way }, the way 1 long
  ray(x, y) {
    const { canvas, last: v } = this,
      a = ((2 * x) / canvas.clientWidth - 1 - v.cx) * v.t * v.wide,
      b = (1 - (2 * y) / canvas.clientHeight - v.cy) * v.t;
    return { from: v.eye, way: unit(v.ahead.map((q, i) => q + a * v.right[i] + b * v.up[i])) };
  }

  turn(dx, dy) {
    this.goal = null;
    this.eye.yaw -= dx * 0.0075;
    this.eye.pitch = near(this.eye.pitch + dy * 0.006, -0.04, 1.2);
  }

  // by: above 1 comes closer
  closer(by) {
    this.goal = null;
    this.eye.far = near(this.eye.far / by, 0.16, 1.5);
  }

  slide(dx, dy) {
    this.goal = null;
    const { right, up, pixel } = this.last;
    const to = this.eye.at.map((v, i) => v - right[i] * dx * pixel + up[i] * dy * pixel);
    this.eye.at = [near(to[0], -0.6, 0.6), near(to[1], -0.9, 0.9), near(to[2], -0.6, 0.6)];
  }

  glide(goal) {
    this.goal = goal;
  }

  // things: what is drawn, of NeuralShaders; places: head, hands and feet, to see whether anything moves
  draw(dt, things, { tall, places }) {
    const { device, screen, eye, goal } = this;
    this.time += dt;
    if (goal) {
      const k = 1 - Math.exp(-dt * 7);
      const round = Math.PI * 2;
      if (goal.yaw !== undefined) eye.yaw += ((((goal.yaw - eye.yaw + Math.PI) % round) + round) % round) * k - Math.PI * k;
      for (const q of ['pitch', 'far']) if (goal[q] !== undefined) eye[q] += (goal[q] - eye[q]) * k;
      eye.at = eye.at.map((v, i) => v + ((goal.at || [0, 0, 0])[i] - v) * k);
      if (Math.abs((goal.far ?? eye.far) - eye.far) < 1e-3 && Math.hypot(...eye.at.map((v, i) => v - (goal.at || [0, 0, 0])[i])) < 1e-3) this.goal = null;
    }
    const v = (this.last = this.seen(tall)),
      { width, height } = screen.begin(dt, { eye: v.eye, ahead: v.ahead, places }),
      frame = {
        time: this.time,
        dt,
        view: v.matrix,
        eye: v.eye,
        width,
        height,
        light: { to: this.sun, colour: SUN.colour, around: SUN.around },
        casters: things.map((q) => q.cast),
      };
    // along the middle of the picture, one step to the right and one up
    const middle = v.ahead.map((a, i) => a - v.right[i] * v.cx * v.t * v.wide - v.up[i] * v.cy * v.t);
    device.queue.writeBuffer(
      this.uniform,
      0,
      new Float32Array([...v.eye, 0, ...v.right.map((q) => q * v.t * v.wide), 0, ...v.up.map((q) => q * v.t), 0, ...middle, 0, ...this.light]),
    );
    const e = device.createCommandEncoder();
    for (const q of things) q.prepare(e, { ...frame, casters: things.filter((o) => o !== q).map((o) => o.cast) });
    const dark = e.beginRenderPass({
      colorAttachments: [],
      depthStencilAttachment: { view: this.shade.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 1 },
    });
    const matrix = this.light.slice();
    matrix.matrix = matrix;
    for (const q of things) q.cast(dark, matrix);
    dark.end();
    const pass = e.beginRenderPass(screen.pass(this.context.getCurrentTexture(), [0.7, 0.75, 0.77, 1]));
    pass.setPipeline(this.pipe);
    pass.setBindGroup(0, this.group);
    pass.draw(3);
    for (const q of things) q.draw(pass, frame);
    pass.end();
    device.queue.submit([e.finish()]);
    screen.done(dt);
  }
}
