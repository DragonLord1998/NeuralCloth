// The page asks the small server on this computer to simulate, and plays the pictures that are ready. It draws with WebGL 2 and nothing else.

const $ = (id) => document.getElementById(id);
const FINE = 1e-4; // metres: places come as whole numbers of this

// ---- numbers ----
const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => a.map((v) => v / Math.hypot(...a));

function times(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}

function look(eye, at) {
  const z = unit(sub(eye, at));
  const x = unit(cross(Math.abs(z[1]) > 0.999 ? [0, 0, 1] : [0, 1, 0], z));
  const y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}

function lens(angle, wide, near, far) {
  const f = 1 / Math.tan(angle / 2);
  return new Float32Array([f / wide, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
}

// ---- drawing ----
const canvas = $('view');
const gl = canvas.getContext('webgl2', { antialias: true });
if (!gl) say('This browser cannot draw with WebGL 2.', true);

const SHARED = `#version 300 es
precision highp float; precision highp sampler2DShadow;`;
const VERTEX = `${SHARED}
layout(location = 0) in vec3 place; layout(location = 1) in vec3 normal;
uniform mat4 view, light; uniform vec3 sun; out vec3 p, n; out vec4 s;
// the shadow is looked up a little above the surface, more so where light only grazes it: there it would draw stripes on itself
void main() { p = place; n = normal; s = light * vec4(place + normal * (0.004 + 0.012 * (1.0 - abs(dot(normal, sun)))), 1.0); gl_Position = view * vec4(place, 1.0); }`;
const FRAGMENT = `${SHARED}
in vec3 p, n; in vec4 s; out vec4 o;
uniform vec3 colour, eye, sun, paper; uniform float rough, fuzz, ground; uniform sampler2DShadow dark;
float lit() {
  vec3 q = s.xyz / s.w * 0.5 + 0.5;
  float sum = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) sum += texture(dark, vec3(q.xy + vec2(i, j) / 1500.0, q.z - 0.0008));
  return sum / 9.0;
}
void main() {
  vec3 v = normalize(eye - p), m = normalize(gl_FrontFacing ? n : -n);
  float open = lit();
  if (ground > 0.5) { // the floor only shows where it is dark, and fades out
    float near = exp(-dot(p.xz, p.xz) * 0.35);
    o = vec4(paper * (1.0 - 0.45 * near * (1.0 - open)), 1.0);
    return;
  }
  vec3 h = normalize(v + sun);
  float a = max(dot(m, sun), 0.0) * open, up = 0.5 + 0.5 * m.y, k = 2.0 / (rough * rough) + 2.0;
  float shine = (1.0 - rough) * pow(max(dot(m, h), 0.0), k) * open * 0.7;
  float edge = pow(1.0 - max(dot(m, v), 0.0), 3.0);
  vec3 c = colour * (vec3(1.0, 0.96, 0.9) * a * 1.15 + mix(vec3(0.24, 0.22, 0.21), vec3(0.42, 0.46, 0.52), up)) + shine;
  c += mix(colour, vec3(1.0), 0.35) * edge * (0.06 + 0.3 * fuzz) * (0.4 + 0.6 * up);
  o = vec4(pow(c / (1.0 + 0.15 * c), vec3(1.0 / 2.2)), 1.0);
}`;
const NOTHING = `${SHARED}
void main() {}`;

function program(vertex, fragment) {
  const q = gl.createProgram();
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(q, s);
  }
  gl.linkProgram(q);
  const at = {};
  for (let i = gl.getProgramParameter(q, gl.ACTIVE_UNIFORMS); i--;) {
    const name = gl.getActiveUniform(q, i).name;
    at[name] = gl.getUniformLocation(q, name);
  }
  return { q, at };
}

const main = program(VERTEX, FRAGMENT);
const shade = program(VERTEX, NOTHING);
const DARK = 1500;
const dark = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, dark);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, DARK, DARK, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
for (const [k, v] of [
  [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
  [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
  [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
  [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
])
  gl.texParameteri(gl.TEXTURE_2D, k, v);
const room = gl.createFramebuffer();
gl.bindFramebuffer(gl.FRAMEBUFFER, room);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dark, 0);
gl.bindFramebuffer(gl.FRAMEBUFFER, null);

function mesh() {
  const m = { all: gl.createVertexArray(), places: gl.createBuffer(), normals: gl.createBuffer(), faces: gl.createBuffer() };
  gl.bindVertexArray(m.all);
  for (const [i, b] of [m.places, m.normals].entries()) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.faces);
  gl.bindVertexArray(null);
  return m;
}

function put(m, x, n, faces) {
  gl.bindVertexArray(m.all);
  gl.bindBuffer(gl.ARRAY_BUFFER, m.places);
  gl.bufferData(gl.ARRAY_BUFFER, x, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, m.normals);
  gl.bufferData(gl.ARRAY_BUFFER, n, gl.DYNAMIC_DRAW);
  if (faces) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
}

const figure = mesh();
const floor = mesh();
put(
  floor,
  new Float32Array([-9, 0, -9, 9, 0, -9, 9, 0, 9, -9, 0, 9]),
  new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
  new Uint32Array([0, 2, 1, 0, 3, 2]),
);

/** the direction in which the surface looks at every point */
function normals(x, f, n) {
  n.fill(0);
  for (let i = 0; i < f.length; i += 3) {
    const a = f[i] * 3;
    const b = f[i + 1] * 3;
    const c = f[i + 2] * 3;
    const ux = x[b] - x[a];
    const uy = x[b + 1] - x[a + 1];
    const uz = x[b + 2] - x[a + 2];
    const vx = x[c] - x[a];
    const vy = x[c + 1] - x[a + 1];
    const vz = x[c + 2] - x[a + 2];
    const X = uy * vz - uz * vy;
    const Y = uz * vx - ux * vz;
    const Z = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      n[k] += X;
      n[k + 1] += Y;
      n[k + 2] += Z;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l;
    n[i + 1] /= l;
    n[i + 2] /= l;
  }
}

const rgb = (s) => [1, 3, 5].map((i) => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2);
const eye = { round: 0.45, up: 0.12, far: innerWidth > 640 ? 4.2 : 6.5, at: [0, 0.88, 0] };
let film = null; // { fps, parts, faces, body, points, shots: [Int16Array, ...], x, n }
let shown = -1;
let clock = 0;

function draw() {
  const scale = Math.min(devicePixelRatio, 2);
  const [w, h] = [canvas.clientWidth * scale, canvas.clientHeight * scale].map(Math.round);
  if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
  const wide = innerWidth > 640; // the panel lies at the side, on a phone below
  const at = eye.at;
  const from = [
    at[0] + eye.far * Math.sin(eye.round) * Math.cos(eye.up),
    at[1] + eye.far * Math.sin(eye.up),
    at[2] + eye.far * Math.cos(eye.round) * Math.cos(eye.up),
  ];
  const glass = lens(0.52, w / h, 0.1, 40);
  if (wide) glass[8] = -0.32 * Math.min(1, h / w);
  else glass[9] = -0.45;
  const view = times(glass, look(from, at));
  const sun = unit([0.55, 0.95, 0.7]);
  const far = 4;
  const sunView = times(
    new Float32Array([0.55, 0, 0, 0, 0, 0.55, 0, 0, 0, 0, -0.25, 0, 0, 0, -1, 1]),
    look([at[0] + sun[0] * far, 0.8 + sun[1] * far, at[2] + sun[2] * far], [at[0], 0.8, at[2]]),
  );
  gl.enable(gl.DEPTH_TEST);

  gl.bindFramebuffer(gl.FRAMEBUFFER, room);
  gl.viewport(0, 0, DARK, DARK);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(shade.q);
  gl.uniformMatrix4fv(shade.at.view, false, sunView);
  gl.uniformMatrix4fv(shade.at.light, false, sunView);
  if (film?.shots.length) {
    gl.bindVertexArray(figure.all);
    gl.drawElements(gl.TRIANGLES, film.faces.length, gl.UNSIGNED_INT, 0);
  }

  const paper = getComputedStyle(document.body)
    .backgroundColor.match(/[\d.]+/g)
    .slice(0, 3)
    .map((v) => v / 255);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, w, h);
  gl.clearColor(...paper, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const u = main.at;
  gl.useProgram(main.q);
  gl.bindTexture(gl.TEXTURE_2D, dark);
  gl.uniform1i(u.dark, 0);
  gl.uniformMatrix4fv(u.view, false, view);
  gl.uniformMatrix4fv(u.light, false, sunView);
  gl.uniform3fv(u.eye, from);
  gl.uniform3fv(u.sun, sun);
  gl.uniform3fv(u.paper, paper);
  gl.uniform1f(u.ground, 1);
  gl.bindVertexArray(floor.all);
  gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_INT, 0);
  gl.uniform1f(u.ground, 0);
  if (!film?.shots.length) return;
  gl.bindVertexArray(figure.all);
  for (const q of film.parts) {
    gl.uniform3fv(u.colour, rgb(q.colour));
    gl.uniform1f(u.rough, q.rough);
    gl.uniform1f(u.fuzz, q.fuzz);
    gl.drawElements(gl.TRIANGLES, 3 * (q.last - q.first), gl.UNSIGNED_INT, 12 * q.first);
  }
}

function play(now) {
  if (film?.shots.length) {
    const k = Math.floor(((now - clock) / 1000) * film.fps) % film.shots.length;
    if (k !== shown) {
      shown = k;
      const s = film.shots[k];
      for (let i = 0; i < s.length; i++) film.x[i] = s[i] * FINE;
      normals(film.x, film.faces, film.n);
      put(figure, film.x, film.n);
    }
  }
  draw();
  requestAnimationFrame(play);
}

// ---- talking to the server ----
function say(text, trouble = false) {
  $('says').textContent = text;
  $('says').classList.toggle('trouble', trouble);
}

const get = async (path) => (await fetch(path)).json();
let job = 0;

async function watch(mine) {
  while (mine === job) {
    const s = await get('state');
    if (s.trouble) {
      say(s.trouble, true);
      break;
    }
    if (s.ready && !film) {
      const f = await get('scene');
      film = { ...f, faces: new Uint32Array(f.faces), shots: [], x: new Float32Array(f.points * 3), n: new Float32Array(f.points * 3) };
      put(figure, film.x, film.n, film.faces);
      clock = performance.now();
    }
    while (film && film.shots.length < s.ready && mine === job) {
      const all = new Int16Array(await (await fetch(`pictures?from=${film.shots.length}`)).arrayBuffer());
      const size = film.points * 3;
      for (let i = 0; i < all.length; i += size) film.shots.push(all.subarray(i, i + size));
    }
    const done = s.doing === 'ready';
    $('part').hidden = done;
    if (s.part) $('part').value = s.part;
    else $('part').removeAttribute('value');
    const c = s.check;
    say(
      done
        ? `Ready. Fabric through fabric: ${c.crossings}, most drawn out thread: ${c.longest.toFixed(2)} times.`
        : `${s.doing}, ${Math.round(100 * s.part)} %`,
    );
    if (done) break;
    await new Promise((f) => setTimeout(f, 400));
  }
  if (mine === job) {
    $('part').hidden = true;
    $('make').querySelector('button').textContent = 'Dress again';
  }
}

let worn = []; // what is ticked first is put on first and lies under the rest
$('make').onsubmit = async (e) => {
  e.preventDefault();
  if (!worn.length) return say('Choose at least one garment.', true);
  const wish = { garments: worn, motion: $('motion').value, tighter: +$('tighter').value, open: $('open').value / 100 };
  film = null;
  shown = -1;
  say('cutting and sewing');
  const s = await (await fetch('make', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(wish) })).json();
  job = s.job;
  $('part').hidden = false;
  watch(job);
};
$('tighter').oninput = (e) => ($('tighterSays').textContent = +e.target.value ? `${e.target.value} %` : 'as cut');
$('open').oninput = (e) => ($('openSays').textContent = +e.target.value ? `${e.target.value} % open` : 'as sewn');

let held = null;
canvas.onpointerdown = (e) => {
  held = [e.clientX, e.clientY];
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (!held) return;
  eye.round -= (e.clientX - held[0]) * 0.008;
  eye.up = Math.min(1.4, Math.max(-0.05, eye.up + (e.clientY - held[1]) * 0.006));
  held = [e.clientX, e.clientY];
};
canvas.onpointerup = () => (held = null);
canvas.addEventListener('wheel', (e) => (eye.far = Math.min(9, Math.max(0.8, eye.far * Math.exp(e.deltaY * 0.001)))), { passive: true });

const menu = await get('menu');
if (menu.garments.length === 1) worn = [menu.garments[0].id];
function count() {
  for (const l of document.querySelectorAll('#garments label')) {
    const at = worn.indexOf(l.firstChild.value);
    l.querySelector('b').textContent = worn.length > 1 && at >= 0 ? at + 1 : '';
  }
}
for (const g of menu.garments) {
  const l = document.createElement('label');
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', value: g.id, checked: menu.garments.length === 1 });
  box.onchange = () => {
    worn = worn.filter((id) => id !== g.id);
    if (box.checked) worn.push(g.id);
    count();
  };
  const patch = document.createElement('i');
  patch.style.background = g.colour;
  l.append(box, patch, g.name, document.createElement('b'), Object.assign(document.createElement('small'), { textContent: g.fabric }));
  $('garments').append(l);
}
for (const m of menu.motions) $('motion').append(new Option(m, m));
if (!menu.motions.length) $('motion').append(new Option('standing', ''));
requestAnimationFrame(play);
if (new URLSearchParams(location.search).has('go')) $('make').requestSubmit();
