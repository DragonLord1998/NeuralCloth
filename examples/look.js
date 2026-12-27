// How browser.js draws the figure, the fabric and the ground
export const LOOK = /* wgsl */ `
struct Eye { view: mat4x4f, place: vec3f, time: f32 }
@group(0) @binding(0) var<uniform> eye: Eye;
struct Seen { @builtin(position) at: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) colour: vec3f, @location(3) wet: f32 }
fn seen(p: vec3f, n: vec3f, colour: vec3f, wet: f32) -> Seen { return Seen(eye.view * vec4f(p, 1), p, n, colour, wet); }
@vertex fn figure(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) dent: f32) -> Seen { return seen(p - n * dent, n, vec3f(0.10, 0.13, 0.18), 0); }
@vertex fn fabric(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) wet: f32, @location(3) colour: vec4f) -> Seen { return seen(p, n, colour.rgb, wet); }
@vertex fn ground(@builtin(vertex_index) i: u32) -> Seen {
  let q = array(vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1), vec2f(1, 1))[i] * 6; return seen(vec3f(q.x, 0, -q.y), vec3f(0, 1, 0), vec3f(-1), 0);
}
@fragment fn shade(s: Seen, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  if (s.colour.r < 0) { return vec4f(0, 0, 0, 0.10 * exp(-dot(s.p.xz, s.p.xz) * 3)); }
  let n = normalize(s.n) * select(-1.0, 1.0, front); let v = normalize(eye.place - s.p); let l = normalize(vec3f(0.5, 0.9, 0.6));
  let c = s.colour * (1 - 0.45 * s.wet) * select(0.6, 1.0, front);
  let light = 0.35 + 0.25 * n.y + 0.75 * max(dot(n, l), 0); let shine = pow(max(dot(n, normalize(l + v)), 0), 60) * 0.5 * s.wet;
  return vec4f(pow(c * light + shine, vec3f(1 / 2.2)), 1);
}`;
