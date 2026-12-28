import { C as e, E as t, S as n, T as r, _ as i, a, b as o, c as s, d as c, f as l, h as u, i as d, l as f, m as p, n as m, o as h, p as g, s as _, t as v, u as y, v as b, w as x, x as S, y as C } from "./chunks/weights-DTLJQGv8.js";
import { loadDefaultWeights as w, loadRigidWeights as T } from "./weights/index.js";
import { _ as E, a as D, c as O, d as k, i as A, l as j, n as M, o as N, r as P, s as F, t as I, u as L, v as R, y as z } from "./chunks/rigidRef-DSuyYhep.js";
import { _ as B, a as V, c as H, d as U, f as ee, g as W, h as te, i as ne, l as re, m as ie, n as G, o as K, p as q, r as J, s as ae, t as oe, u as se, v as ce } from "./chunks/deviceUtils-XSl5Prns.js";
// src/core/rigidMass.ts
function le(e) {
	if (!e) return [
		0,
		0,
		0,
		1
	];
	let t = Math.hypot(e[0], e[1], e[2], e[3]);
	return t > 1e-12 ? [
		e[0] / t,
		e[1] / t,
		e[2] / t,
		e[3] / t
	] : [
		0,
		0,
		0,
		1
	];
}
function ue(e) {
	if (e.type === "sphere") {
		let t = e.radius, n = 4 / 3 * Math.PI * t * t * t, r = .4 * t * t;
		return {
			vol: n,
			diagOverMass: [
				r,
				r,
				r
			]
		};
	}
	if (e.type === "box") {
		let [t, n, r] = e.halfExtents, i = 2 * t, a = 2 * n, o = 2 * r;
		return {
			vol: i * a * o,
			diagOverMass: [
				(a * a + o * o) / 12,
				(i * i + o * o) / 12,
				(i * i + a * a) / 12
			]
		};
	}
	let t = e.radius, n = 2 * e.halfHeight, r = Math.PI * t * t * n, i = 4 / 3 * Math.PI * t * t * t, a = r + i, o = r / a, s = i / a, c = o * .5 * t * t + s * .4 * t * t, l = (3 * t * t + n * n) / 12, u = e.halfHeight, d = .4 * t * t + u * u + .75 * u * t, f = o * l + s * d;
	return {
		vol: a,
		diagOverMass: [
			f,
			c,
			f
		]
	};
}
function de(e) {
	if (e.kinematic || e.mass !== void 0 && e.mass === 0) return {
		mass: 0,
		invMass: 0,
		com: e.com ? [
			e.com[0],
			e.com[1],
			e.com[2]
		] : [
			0,
			0,
			0
		],
		inertia: [
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0
		],
		invInertia: [
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0
		]
	};
	let t = 0, n = e.shapes.map((e, n) => {
		let r = ue(e);
		if (!(r.vol > 0) || !Number.isFinite(r.vol)) throw new o(`Rigid shape[${n}] volume must be positive and finite.`);
		return t += r.vol, {
			sh: e,
			vol: r.vol,
			diagOverMass: r.diagOverMass,
			pos: e.localPosition ? [
				e.localPosition[0],
				e.localPosition[1],
				e.localPosition[2]
			] : [
				0,
				0,
				0
			],
			rot: le(e.localRotation)
		};
	}), r = n.length !== 0;
	if (!Number.isFinite(t)) throw new o("Rigid compound shape volume must be finite.");
	let i = e.mass ?? (r ? t * e.density : 1), a = 1 / i;
	if (r && (!(i > 0) || !Number.isFinite(i) || !Number.isFinite(a))) throw new o("Rigid shape mass and inverse mass must be positive and finite.");
	let s;
	if (e.com) s = [
		e.com[0],
		e.com[1],
		e.com[2]
	];
	else if (r) {
		let e = 0, r = 0, i = 0;
		for (let a of n) {
			let n = a.vol / t;
			e += a.pos[0] * n, r += a.pos[1] * n, i += a.pos[2] * n;
		}
		s = [
			e,
			r,
			i
		];
	} else s = [
		0,
		0,
		0
	];
	let c;
	if (e.inertia) c = e.inertia.length === 3 ? [
		e.inertia[0],
		0,
		0,
		0,
		e.inertia[1],
		0,
		0,
		0,
		e.inertia[2]
	] : [
		e.inertia[0],
		e.inertia[1],
		e.inertia[2],
		e.inertia[3],
		e.inertia[4],
		e.inertia[5],
		e.inertia[6],
		e.inertia[7],
		e.inertia[8]
	];
	else if (r) {
		c = [
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0
		];
		for (let e of n) {
			let n = i * (e.vol / t), r = N(e.rot), a = e.diagOverMass, o = [
				n * a[0],
				0,
				0,
				0,
				n * a[1],
				0,
				0,
				0,
				n * a[2]
			], l = P(P(r, o), A(r)), u = e.pos[0] - s[0], d = e.pos[1] - s[1], f = e.pos[2] - s[2], p = u * u + d * d + f * f;
			c[0] += l[0] + n * (p - u * u), c[1] += l[1] + n * (-u * d), c[2] += l[2] + n * (-u * f), c[3] += l[3] + n * (-d * u), c[4] += l[4] + n * (p - d * d), c[5] += l[5] + n * (-d * f), c[6] += l[6] + n * (-f * u), c[7] += l[7] + n * (-f * d), c[8] += l[8] + n * (p - f * f);
		}
	} else {
		let e = .4 * i * .01;
		c = [
			e,
			0,
			0,
			0,
			e,
			0,
			0,
			0,
			e
		];
	}
	return {
		mass: i,
		invMass: a,
		com: s,
		inertia: c,
		invInertia: M(c)
	};
}
// src/core/mesh/normals.ts
function fe(e, t, n) {
	n.fill(0);
	for (let r = 0; r < t.length; r += 3) {
		let i = 3 * t[r], a = 3 * t[r + 1], o = 3 * t[r + 2], s = e[a] - e[i], c = e[a + 1] - e[i + 1], l = e[a + 2] - e[i + 2], u = e[o] - e[i], d = e[o + 1] - e[i + 1], f = e[o + 2] - e[i + 2], p = c * f - l * d, m = l * u - s * f, h = s * d - c * u;
		n[i] += p, n[i + 1] += m, n[i + 2] += h, n[a] += p, n[a + 1] += m, n[a + 2] += h, n[o] += p, n[o + 1] += m, n[o + 2] += h;
	}
	for (let e = 0; e < n.length; e += 3) {
		let t = Math.hypot(n[e], n[e + 1], n[e + 2]);
		t <= 1e-12 ? (n[e] = 0, n[e + 1] = 1, n[e + 2] = 0) : (n[e] /= t, n[e + 1] /= t, n[e + 2] /= t);
	}
}
// src/core/mesh/filters.ts
function pe(e, t, n, r = 2, i, a = 0, o = 1e-5, s, c, l) {
	let u = e.length / 3, d = t.length / 2, f = !!(s && s.length > 0), p = Array.from({ length: n }, () => /* @__PURE__ */ new Set()), m = Array.from({ length: d }, () => /* @__PURE__ */ new Set());
	if ((r >= 2 || f) && (u > 0 || d > 0)) {
		let i = new Int32Array(n);
		for (let e = 0; e < n; e++) i[e] = e;
		let a = (e) => {
			let t = e;
			for (; i[t] !== t;) t = i[t];
			for (; i[e] !== t;) {
				let n = i[e];
				i[e] = t, e = n;
			}
			return t;
		}, o = (e, t) => {
			let n = a(e), r = a(t);
			n !== r && (i[r] = n);
		}, c = /* @__PURE__ */ new Map();
		if (s && s.length > 0) {
			for (let e = 0; e < s.length; e++) {
				let t = s[e];
				t.r <= 0 ? o(t.i, t.j) : t.r >= 1 && o(t.i, t.k);
			}
			for (let e = 0; e < s.length; e++) {
				let t = s[e];
				if (t.r > 0 && t.r < 1) {
					let e = a(t.j), r = a(t.k), i = e < r ? e : r, o = e < r ? r : e, s = i * n + o, l = c.get(s);
					l || (l = [], c.set(s, l));
					let u = a(t.i);
					l.includes(u) || l.push(u);
				}
			}
		}
		let l = new Int32Array(n);
		for (let e = 0; e < n; e++) l[e] = a(e);
		let f = Array.from({ length: n }, () => /* @__PURE__ */ new Set()), h = Array.from({ length: n }, () => []), g = Array.from({ length: n }, () => []), _ = Array(d);
		for (let e = 0; e < d; e++) {
			let i = l[t[e * 2]], a = l[t[e * 2 + 1]], o = i < a ? i : a, s = i < a ? a : i, u = c.get(o * n + s), d = i === a ? [i] : [i, a];
			if (u) for (let e = 0; e < u.length; e++) d.includes(u[e]) || d.push(u[e]);
			_[e] = d;
			for (let t = 0; t < d.length; t++) {
				let n = d[t];
				if (g[n].push(e), r >= 2) for (let e = 0; e < d.length; e++) t !== e && f[n].add(d[e]);
			}
		}
		for (let t = 0; t < u; t++) {
			let r = l[e[t * 3]], i = l[e[t * 3 + 1]], a = l[e[t * 3 + 2]], o = [r];
			if (o.includes(i) || o.push(i), o.includes(a) || o.push(a), c.size > 0) {
				let e = [
					[r, i],
					[i, a],
					[a, r]
				];
				for (let t = 0; t < 3; t++) {
					let [r, i] = e[t], a = r < i ? r : i, s = r < i ? i : r, l = c.get(a * n + s);
					if (l) for (let e = 0; e < l.length; e++) o.includes(l[e]) || o.push(l[e]);
				}
			}
			for (let e = 0; e < o.length; e++) h[o[e]].push(t);
		}
		let v = Math.max(0, r - 1), y = /* @__PURE__ */ new Map(), b = new Int32Array(n).fill(-1), x = new Int32Array(n), S = new Int32Array(n), C = (e) => {
			let t = y.get(e);
			if (t) return t;
			if (v === 0) return t = [e], y.set(e, t), t;
			let n = 0, r = 0;
			for (b[e] = e, x[r++] = e, S[e] = 0; n < r;) {
				let t = x[n++], i = S[t];
				if (i < v) for (let n of f[t]) b[n] !== e && (b[n] = e, S[n] = i + 1, x[r++] = n);
			}
			return t = Array.from(x.subarray(0, r)), y.set(e, t), t;
		};
		for (let t = 0; t < n; t++) {
			let n = C(l[t]), r = p[t];
			for (let i = 0; i < n.length; i++) {
				let a = h[n[i]];
				for (let n = 0; n < a.length; n++) {
					let i = a[n];
					e[i * 3] !== t && e[i * 3 + 1] !== t && e[i * 3 + 2] !== t && r.add(i);
				}
			}
		}
		for (let e = 0; e < d; e++) {
			let n = t[e * 2], r = t[e * 2 + 1], i = m[e], a = _[e];
			for (let o = 0; o < a.length; o++) {
				let s = C(a[o]);
				for (let a = 0; a < s.length; a++) {
					let o = g[s[a]];
					for (let a = 0; a < o.length; a++) {
						let s = o[a];
						if (s === e) continue;
						let c = t[s * 2], l = t[s * 2 + 1];
						n !== c && n !== l && r !== c && r !== l && i.add(s);
					}
				}
			}
		}
	}
	let h = a;
	if (c && c.length >= n) for (let e = 0; e < n; e++) c[e] > h && (h = c[e]);
	if (i && h > 0 && (u > 0 || d > 0)) {
		let r = h, s = r + 1e-6, f = c && c.length >= n ? c : null, g = l && l.length >= n ? l : null, _ = (e, t, n) => (e * 73856093 ^ t * 19349663 ^ n * 83492791) >>> 0;
		if (u > 0) {
			let t = 0, o = new Float32Array(u * 3), c = new Float32Array(u * 3);
			for (let n = 0; n < u; n++) {
				let r = e[n * 3] * 3, a = e[n * 3 + 1] * 3, s = e[n * 3 + 2] * 3, l = Math.min(i[r], i[a], i[s]), u = Math.min(i[r + 1], i[a + 1], i[s + 1]), d = Math.min(i[r + 2], i[a + 2], i[s + 2]), f = Math.max(i[r], i[a], i[s]), p = Math.max(i[r + 1], i[a + 1], i[s + 1]), m = Math.max(i[r + 2], i[a + 2], i[s + 2]);
				o[n * 3] = l, o[n * 3 + 1] = u, o[n * 3 + 2] = d, c[n * 3] = f, c[n * 3 + 1] = p, c[n * 3 + 2] = m;
				let h = Math.max(f - l, p - u, m - d);
				h > t && (t = h);
			}
			let l = 1 / ((r + .5 * t) * 1.001 + 1e-6), d = /* @__PURE__ */ new Map();
			for (let e = 0; e < u; e++) {
				let t = _(Math.floor(.5 * (o[e * 3] + c[e * 3]) * l), Math.floor(.5 * (o[e * 3 + 1] + c[e * 3 + 1]) * l), Math.floor(.5 * (o[e * 3 + 2] + c[e * 3 + 2]) * l)), n = d.get(t);
				n || (n = [], d.set(t, n)), n.push(e);
			}
			for (let t = 0; t < n; t++) {
				let n = i[t * 3], r = i[t * 3 + 1], u = i[t * 3 + 2], m = Math.floor(n * l), h = Math.floor(r * l), v = Math.floor(u * l), y = n - s, b = r - s, x = u - s, S = n + s, C = r + s, w = u + s, T = p[t];
				for (let s = -1; s <= 1; s++) for (let l = -1; l <= 1; l++) for (let p = -1; p <= 1; p++) {
					let E = d.get(_(m + p, h + l, v + s));
					if (E) for (let s = 0; s < E.length; s++) {
						let l = E[s];
						if (T.has(l) || c[l * 3] < y || o[l * 3] > S || c[l * 3 + 1] < b || o[l * 3 + 1] > C || c[l * 3 + 2] < x || o[l * 3 + 2] > w) continue;
						let d = e[l * 3], p = e[l * 3 + 1], m = e[l * 3 + 2];
						if (t === d || t === p || t === m) continue;
						let h = !g || g[t] === g[d], _ = f && h ? Math.max(a, f[t], f[d], f[p], f[m]) : a;
						_ <= 0 || L(i[d * 3], i[d * 3 + 1], i[d * 3 + 2], i[p * 3], i[p * 3 + 1], i[p * 3 + 2], i[m * 3], i[m * 3 + 1], i[m * 3 + 2], n, r, u).d2 < _ * _ && T.add(l);
					}
				}
			}
		}
		if (d > 0) {
			let e = 0, n = new Float32Array(d * 3), c = new Float32Array(d * 3);
			for (let r = 0; r < d; r++) {
				let a = t[r * 2] * 3, o = t[r * 2 + 1] * 3, s = Math.min(i[a], i[o]), l = Math.min(i[a + 1], i[o + 1]), u = Math.min(i[a + 2], i[o + 2]), d = Math.max(i[a], i[o]), f = Math.max(i[a + 1], i[o + 1]), p = Math.max(i[a + 2], i[o + 2]);
				n[r * 3] = s, n[r * 3 + 1] = l, n[r * 3 + 2] = u, c[r * 3] = d, c[r * 3 + 1] = f, c[r * 3 + 2] = p;
				let m = Math.max(d - s, f - l, p - u);
				m > e && (e = m);
			}
			let l = 1 / ((r + e) * 1.001 + 1e-6), u = /* @__PURE__ */ new Map();
			for (let e = 0; e < d; e++) {
				let t = _(Math.floor(.5 * (n[e * 3] + c[e * 3]) * l), Math.floor(.5 * (n[e * 3 + 1] + c[e * 3 + 1]) * l), Math.floor(.5 * (n[e * 3 + 2] + c[e * 3 + 2]) * l)), r = u.get(t);
				r || (r = [], u.set(t, r)), r.push(e);
			}
			for (let e = 0; e < d; e++) {
				let r = t[e * 2], d = t[e * 2 + 1], p = Math.floor(.5 * (n[e * 3] + c[e * 3]) * l), h = Math.floor(.5 * (n[e * 3 + 1] + c[e * 3 + 1]) * l), v = Math.floor(.5 * (n[e * 3 + 2] + c[e * 3 + 2]) * l), y = n[e * 3] - s, b = n[e * 3 + 1] - s, x = n[e * 3 + 2] - s, S = c[e * 3] + s, C = c[e * 3 + 1] + s, w = c[e * 3 + 2] + s;
				for (let s = -1; s <= 1; s++) for (let l = -1; l <= 1; l++) for (let T = -1; T <= 1; T++) {
					let E = u.get(_(p + T, h + l, v + s));
					if (E) for (let s = 0; s < E.length; s++) {
						let l = E[s];
						if (l <= e || m[e].has(l) || c[l * 3] < y || n[l * 3] > S || c[l * 3 + 1] < b || n[l * 3 + 1] > C || c[l * 3 + 2] < x || n[l * 3 + 2] > w) continue;
						let u = t[l * 2], p = t[l * 2 + 1];
						if (r === u || r === p || d === u || d === p) continue;
						let h = !g || g[r] === g[u], _ = f && h ? Math.max(a, f[r], f[d], f[u], f[p]) : a;
						_ <= 0 || j(i[r * 3], i[r * 3 + 1], i[r * 3 + 2], i[d * 3], i[d * 3 + 1], i[d * 3 + 2], i[u * 3], i[u * 3 + 1], i[u * 3 + 2], i[p * 3], i[p * 3 + 1], i[p * 3 + 2], o).d2 < _ * _ && (m[e].add(l), m[l].add(e));
					}
				}
			}
		}
	}
	let g = (e) => {
		let t = new Uint32Array(e.length + 1), n = 0;
		for (let r = 0; r < e.length; r++) n += e[r].size, t[r + 1] = n;
		let r = new Uint32Array(n), i = 0;
		for (let t = 0; t < e.length; t++) {
			let n = Array.from(e[t]);
			n.sort((e, t) => e - t);
			for (let e = 0; e < n.length; e++) r[i++] = n[e];
		}
		return {
			rowPtr: t,
			colIndices: r
		};
	};
	return {
		vtExcluded: g(p),
		eeExcluded: g(m)
	};
}
// src/core/gpu/bvhBuilder.ts
var me = 4;
function he(e, t) {
	if (e.length === 0 || e.length % 3 != 0) throw new o(`TriMesh positions length (${e.length}) must be a positive multiple of 3.`);
	if (t.length === 0 || t.length % 3 != 0) throw new o(`TriMesh indices length (${t.length}) must be a positive multiple of 3.`);
	let n = e.length / 3, r = t.length / 3, i = new Float32Array(n * 3), a = new Float32Array(r * 3), s = new Float32Array(r * 3), c = new Float32Array(r * 3);
	for (let l = 0; l < r; l++) {
		let r = t[l * 3], u = t[l * 3 + 1], d = t[l * 3 + 2];
		if (r >= n || u >= n || d >= n) throw new o(`TriMesh triangle ${l} references a vertex outside [0, ${n}): [${r}, ${u}, ${d}].`);
		let f = e[r * 3], p = e[r * 3 + 1], m = e[r * 3 + 2], h = e[u * 3], g = e[u * 3 + 1], _ = e[u * 3 + 2], v = e[d * 3], y = e[d * 3 + 1], b = e[d * 3 + 2];
		s[l * 3] = Math.min(f, h, v), s[l * 3 + 1] = Math.min(p, g, y), s[l * 3 + 2] = Math.min(m, _, b), c[l * 3] = Math.max(f, h, v), c[l * 3 + 1] = Math.max(p, g, y), c[l * 3 + 2] = Math.max(m, _, b), a[l * 3] = (f + h + v) / 3, a[l * 3 + 1] = (p + g + y) / 3, a[l * 3 + 2] = (m + _ + b) / 3;
		let x = h - f, S = g - p, C = _ - m, w = v - f, T = y - p, E = b - m, D = v - h, O = y - g, k = b - _, A = S * E - C * T, j = C * w - x * E, M = x * T - S * w, N = Math.hypot(A, j, M);
		if (N > 1e-12) {
			let e = A / N, t = j / N, n = M / N, a = Math.hypot(x, S, C) || 1, o = Math.hypot(w, T, E) || 1, s = Math.hypot(D, O, k) || 1, c = Math.acos(Math.max(-1, Math.min(1, (x * w + S * T + C * E) / (a * o)))), l = Math.acos(Math.max(-1, Math.min(1, (-x * D - S * O - C * k) / (a * s)))), f = Math.max(0, Math.PI - c - l);
			i[r * 3] += e * c, i[r * 3 + 1] += t * c, i[r * 3 + 2] += n * c, i[u * 3] += e * l, i[u * 3 + 1] += t * l, i[u * 3 + 2] += n * l, i[d * 3] += e * f, i[d * 3 + 1] += t * f, i[d * 3 + 2] += n * f;
		}
	}
	let l = new Float32Array(n * 8);
	for (let t = 0; t < n; t++) {
		let n = e[t * 3], r = e[t * 3 + 1], a = e[t * 3 + 2];
		if (!Number.isFinite(n) || !Number.isFinite(r) || !Number.isFinite(a)) throw new o(`TriMesh vertex ${t} must have finite coordinates (got [${n}, ${r}, ${a}]).`);
		l[t * 8] = n, l[t * 8 + 1] = r, l[t * 8 + 2] = a, l[t * 8 + 3] = 0;
		let s = i[t * 3], c = i[t * 3 + 1], u = i[t * 3 + 2], d = Math.hypot(s, c, u);
		d > 1e-12 ? (l[t * 8 + 4] = s / d, l[t * 8 + 5] = c / d, l[t * 8 + 6] = u / d) : l[t * 8 + 5] = 1, l[t * 8 + 7] = 0;
	}
	let u = new Uint32Array(r);
	for (let e = 0; e < r; e++) u[e] = e;
	let d = Math.max(1, r * 2), f = new ArrayBuffer(d * 32), p = new Float32Array(f), m = new Uint32Array(f), h = 0;
	function g(e, t) {
		let n = h++, r = 1e400, i = 1e400, o = 1e400, l = -1e400, d = -1e400, f = -1e400, _ = 1e400, v = 1e400, y = 1e400, b = -1e400, x = -1e400, S = -1e400;
		for (let n = e; n < t; n++) {
			let e = u[n];
			s[e * 3] < r && (r = s[e * 3]), s[e * 3 + 1] < i && (i = s[e * 3 + 1]), s[e * 3 + 2] < o && (o = s[e * 3 + 2]), c[e * 3] > l && (l = c[e * 3]), c[e * 3 + 1] > d && (d = c[e * 3 + 1]), c[e * 3 + 2] > f && (f = c[e * 3 + 2]);
			let t = a[e * 3], p = a[e * 3 + 1], m = a[e * 3 + 2];
			t < _ && (_ = t), t > b && (b = t), p < v && (v = p), p > x && (x = p), m < y && (y = m), m > S && (S = m);
		}
		p[n * 8] = r, p[n * 8 + 1] = i, p[n * 8 + 2] = o, p[n * 8 + 4] = l, p[n * 8 + 5] = d, p[n * 8 + 6] = f;
		let C = t - e;
		if (C <= me) return m[n * 8 + 3] = e, m[n * 8 + 7] = (0x80000000 | C) >>> 0, n;
		let w = b - _, T = x - v, E = S - y, D = 0;
		T > w && T >= E ? D = 1 : E > w && E > T && (D = 2);
		let O = D === 0 ? .5 * (_ + b) : D === 1 ? .5 * (v + x) : .5 * (y + S), k = e, A = t - 1;
		for (; k <= A;) if (a[u[k] * 3 + D] < O) k++;
		else {
			let e = u[k];
			u[k] = u[A], u[A] = e, A--;
		}
		let j = k;
		(j <= e || j >= t) && (j = e + t >>> 1);
		let M = g(e, j), N = g(j, t);
		return m[n * 8 + 3] = M, m[n * 8 + 7] = N, n;
	}
	r > 0 && g(0, r);
	let _ = new Uint32Array(r * 4);
	for (let e = 0; e < r; e++) {
		let n = u[e];
		_[e * 4] = t[n * 3], _[e * 4 + 1] = t[n * 3 + 1], _[e * 4 + 2] = t[n * 3 + 2], _[e * 4 + 3] = 0;
	}
	return {
		nodes: new Float32Array(f, 0, h * 8),
		nodeCount: h,
		orderedTris: _,
		vertPosNorm: l,
		triCount: r,
		vertCount: n
	};
}
// src/core/gpu/shaders/predict.wgsl?raw
var ge = "// Implicit Euler prediction (inertial / adaptive / gravity) & step finalization.\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct PredictParams {\n  dt: f32,\n  invDt: f32,\n  gravityX: f32,\n  gravityY: f32,\n  gravityZ: f32,\n  gravityMag: f32,\n  initMode: u32,    // 0 = inertial, 1 = adaptive, 2 = gravity\n  numVerts: u32,\n  datEnabled: u32,  // 1 = write targetPos into proposed & keep candPin at posMass for DAT predict projection\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: PredictParams;\n@group(0) @binding(1) var<storage, read_write> posMass: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read_write> velCurr: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read_write> velPrev: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read_write> inertial: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read_write> candPin: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read> pinTargets: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read> vertProps: array<vec4<f32>>; // x=damping, y=friction, z=clothFriction, w=unused\n@group(0) @binding(8) var<storage, read_write> proposed: array<vec4<f32>>;\n\n@compute @workgroup_size(64)\nfn predict_step(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n\n  let flags = bitcast<u32>(candPin[i].w);\n  if ((flags & 0x8000u) != 0u) { return; }\n  let isPinned = (flags & 1u) != 0u;\n  if (isPinned) {\n    let pt = pinTargets[i].xyz;\n    inertial[i] = vec4<f32>(pt, 0.0);\n    if (params.datEnabled != 0u) {\n      candPin[i] = vec4<f32>(posMass[i].xyz, bitcast<f32>(flags));\n      proposed[i] = vec4<f32>(pt, 0.0);\n    } else {\n      candPin[i] = vec4<f32>(pt, bitcast<f32>(flags));\n      proposed[i] = vec4<f32>(pt, 0.0);\n    }\n    return;\n  }\n  // Free animated deformable body vertices (posMass.w < 0.0) are predicted by animBodyPredict.wgsl\n  if (posMass[i].w < 0.0) { return; }\n\n  let dampRate = vertProps[i].x;\n  var damp = 1.0;\n  if (dampRate > 0.0) {\n    damp = exp(-dampRate * params.dt);\n  }\n  let v = velCurr[i].xyz;\n  let inert = posMass[i].xyz + (params.dt * damp) * v;\n  inertial[i] = vec4<f32>(inert, 0.0);\n\n  let g = vec3<f32>(params.gravityX, params.gravityY, params.gravityZ);\n  var targetPos = inert;\n  if (params.initMode == 2u && params.gravityMag > 0.0) {\n    targetPos = inert + g * (params.dt * params.dt);\n  } else if (params.initMode == 1u && params.gravityMag > 0.0) {\n    let gHat = g / params.gravityMag;\n    let dv = v - velPrev[i].xyz;\n    let aProj = dot(dv, gHat) * params.invDt;\n    let scale = clamp(aProj / params.gravityMag, 0.0, 1.0);\n    targetPos = inert + (scale * params.dt * params.dt) * g;\n  }\n\n  if (params.datEnabled != 0u) {\n    candPin[i] = vec4<f32>(posMass[i].xyz, bitcast<f32>(flags));\n    proposed[i] = vec4<f32>(targetPos, 0.0);\n  } else {\n    candPin[i] = vec4<f32>(targetPos, bitcast<f32>(flags));\n    proposed[i] = vec4<f32>(targetPos, 0.0);\n  }\n}\n\n@compute @workgroup_size(64)\nfn finalize_step(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n  let flags = bitcast<u32>(candPin[i].w);\n  if ((flags & 0x8000u) != 0u) { return; }\n\n  let oldPos = posMass[i].xyz;\n  let newPos = candPin[i].xyz;\n  let oldVel = velCurr[i].xyz;\n  velPrev[i] = vec4<f32>(oldVel, 0.0);\n  velCurr[i] = vec4<f32>((newPos - oldPos) * params.invDt, 0.0);\n  posMass[i] = vec4<f32>(newPos, posMass[i].w);\n}\n", Y = "// Deterministic element-centric cloth stretching gradient pass\n// with optional rotation-invariant 2D Rayleigh strain-rate damping.\n// Writes per-corner gradients (zero atomics!) for subsequent static CSR vertex gather.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nstruct ClothStretchParams {\n  numFaces: u32,\n  invDt: f32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: ClothStretchParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> faces: array<vec4<u32>>;     // w = bodyIdx\n@group(0) @binding(4) var<storage, read> faceDmInv: array<vec4<f32>>; // dm00, dm01, dm10, dm11\n@group(0) @binding(5) var<storage, read> faceMat: array<vec4<f32>>;   // area, mu, bulk, slope\n@group(0) @binding(6) var<storage, read> bodyParams: array<vec4<f32>>;// x = strainDamping (s)\n@group(0) @binding(7) var<storage, read_write> faceCornerGrad: array<vec4<f32>>;\n\n@compute @workgroup_size(64)\nfn cloth_stretch_elements(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let f = gid.x;\n  if (f >= params.numFaces) { return; }\n\n  let tri = faces[f];\n  let ci = candPin[tri.x];\n  if ((bitcast<u32>(ci.w) & 0x8000u) != 0u) { return; }\n  let xi = ci.xyz;\n  let xj = candPin[tri.y].xyz;\n  let xk = candPin[tri.z].xyz;\n  let a = xj - xi;\n  let b = xk - xi;\n\n  let dm = faceDmInv[f];\n  let mat = faceMat[f];\n  let area = mat.x;\n  let mu = mat.y;\n  let bulk = mat.z;\n  let slope = mat.w;\n\n  let f0 = a * dm.x + b * dm.z;\n  let f1 = a * dm.y + b * dm.w;\n  let cr = cross(f0, f1);\n  let det = dot(cr, cr);\n  let ratio = sqrt(max(det, 1e-20));\n\n  var deriv = (bulk * (ratio - 1.0) - mu) / (2.0 * ratio);\n  if (det < 1e-20) {\n    deriv = slope;\n  }\n\n  var p0 = area * (mu * f0 + 2.0 * deriv * cross(f1, cr));\n  var p1 = area * (mu * f1 + 2.0 * deriv * cross(cr, f0));\n\n  // Optional 2D rotation-invariant Rayleigh strain-rate damping\n  let beta = bodyParams[tri.w].x;\n  if (beta > 0.0) {\n    let pxi = posMass[tri.x].xyz;\n    let pa = posMass[tri.y].xyz - pxi;\n    let pb = posMass[tri.z].xyz - pxi;\n    let fp0 = pa * dm.x + pb * dm.z;\n    let fp1 = pa * dm.y + pb * dm.w;\n\n    var d00 = 0.5 * (dot(f0, f0) - dot(fp0, fp0));\n    var d11 = 0.5 * (dot(f1, f1) - dot(fp1, fp1));\n    var d01 = 0.5 * (dot(f0, f1) - dot(fp0, fp1));\n    // Bit-exact for normal strains (<= ~280% stretch); saturate extreme snags to prevent O(||F||^3 / dt) FP32 overflow\n    let dNorm = sqrt(d00 * d00 + d11 * d11 + 2.0 * d01 * d01);\n    if (dNorm > 6.0) {\n      let sc = 6.0 / dNorm;\n      d00 = d00 * sc;\n      d11 = d11 * sc;\n      d01 = d01 * sc;\n    }\n    let fNorm = sqrt(dot(f0, f0) + dot(f1, f1));\n    let fViscScale = select(1.0, 4.0 / fNorm, fNorm > 4.0);\n    let tr = d00 + d11;\n    let rate = area * beta * params.invDt * fViscScale;\n    let s00 = rate * (2.0 * mu * d00 + bulk * tr);\n    let s11 = rate * (2.0 * mu * d11 + bulk * tr);\n    let s01 = rate * (2.0 * mu * d01);\n\n    p0 = p0 + f0 * s00 + f1 * s01;\n    p1 = p1 + f0 * s01 + f1 * s11;\n  }\n\n  let g1 = p0 * dm.x + p1 * dm.y;\n  let g2 = p0 * dm.z + p1 * dm.w;\n  let g0 = -g1 - g2;\n\n  let base = f * 3u;\n  faceCornerGrad[base] = vec4<f32>(g0, 0.0);\n  faceCornerGrad[base + 1u] = vec4<f32>(g1, 0.0);\n  faceCornerGrad[base + 2u] = vec4<f32>(g2, 0.0);\n}\n", X = "// Deterministic element-centric cloth dihedral bending gradient pass.\n// Storage buffers: 4 (<= 8 WebGPU baseline limit).\n\nstruct ClothBendParams {\n  numHinges: u32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: ClothBendParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> hinges: array<vec4<u32>>;\n@group(0) @binding(3) var<storage, read> hingeMat: array<vec4<f32>>; // weight, restAngle, 0, 0\n@group(0) @binding(4) var<storage, read_write> hingeCornerGrad: array<vec4<f32>>;\n\nfn normal_deriv(n: vec3<f32>, lenVal: f32, g: vec3<f32>) -> vec3<f32> {\n  return (g - n * dot(n, g)) / lenVal;\n}\n\n@compute @workgroup_size(64)\nfn cloth_bend_elements(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let h = gid.x;\n  if (h >= params.numHinges) { return; }\n\n  let ids = hinges[h];\n  let c0 = candPin[ids.x];\n  if ((bitcast<u32>(c0.w) & 0x8000u) != 0u) { return; }\n  let x0 = c0.xyz;\n  let x1 = candPin[ids.y].xyz;\n  let x2 = candPin[ids.z].xyz;\n  let x3 = candPin[ids.w].xyz;\n\n  let a = x2 - x0;\n  let b = x3 - x0;\n  let c = x3 - x1;\n  let d = x2 - x1;\n  let first = cross(a, b);\n  let second = cross(c, d);\n  let edge = x3 - x2;\n  let al = length(first);\n  let bl = length(second);\n  let el = length(edge);\n\n  var gi = vec3<f32>(0.0);\n  var gj = vec3<f32>(0.0);\n  var gk = vec3<f32>(0.0);\n  var gl = vec3<f32>(0.0);\n\n  if (al >= 1e-6 && bl >= 1e-6 && el >= 1e-6) {\n    let n1 = first / al;\n    let n2 = second / bl;\n    let tangent = edge / el;\n    let cr = cross(n1, n2);\n    let cosA = dot(n1, n2);\n    let sinA = dot(tangent, cr);\n    let mat = hingeMat[h];\n    let weight = mat.x;\n    let restAngle = mat.y;\n    var angle = atan2(sinA, cosA) - restAngle;\n    if (restAngle != 0.0) {\n      angle = angle - 6.283185307179586 * round(angle * 0.15915494309189535);\n    }\n    let scale = (weight * angle) / max(cosA * cosA + sinA * sinA, 1e-20);\n    let dc = -sinA * scale;\n    let ds = cosA * scale;\n\n    let g1 = normal_deriv(n1, al, dc * n2 + ds * cross(n2, tangent));\n    let g2 = normal_deriv(n2, bl, dc * n1 + ds * cross(tangent, n1));\n    let ge = normal_deriv(tangent, el, ds * cr);\n\n    let ga = cross(b, g1);\n    let gb = cross(g1, a);\n    let gc = cross(d, g2);\n    let gd = cross(g2, c);\n\n    gi = -ga - gb;\n    gj = -gc - gd;\n    gk = ga + gd - ge;\n    gl = gb + gc + ge;\n  }\n\n  let base = h * 4u;\n  hingeCornerGrad[base] = vec4<f32>(gi, 0.0);\n  hingeCornerGrad[base + 1u] = vec4<f32>(gj, 0.0);\n  hingeCornerGrad[base + 2u] = vec4<f32>(gk, 0.0);\n  hingeCornerGrad[base + 3u] = vec4<f32>(gl, 0.0);\n}\n", _e = "// Deterministic element-centric Stable Neo-Hookean tetrahedral elasticity pass\n// with optional rotation-invariant Rayleigh strain-rate damping and C^1 Jacobian inversion barrier.\n// Matches Smith et al. (2018) and upstream `zhojyu/nedo/nedo/energy/tet.py`.\n// Storage buffers: 6 (<= 8 WebGPU baseline limit).\n\nstruct TetParams {\n  numTets: u32,\n  invDt: f32,\n  inversionGuard: u32, // 1 = enable C^1 soft Jacobian barrier below barrierJ\n  barrierJ: f32,       // Jacobian threshold where soft barrier begins (e.g. 0.15)\n}\n\n@group(0) @binding(0) var<uniform> tetParams: TetParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> tets: array<vec4<u32>>;\n// Packed per tet: 3 vec4s:\n//   [3*t + 0] = (d00, d01, d02, effVolume)\n//   [3*t + 1] = (d10, d11, d12, mu)\n//   [3*t + 2] = (d20, d21, d22, lam)\n@group(0) @binding(4) var<storage, read> tetData: array<vec4<f32>>;\n// Per-body extra material params: x = strainDamping (Rayleigh beta in s)\n@group(0) @binding(5) var<storage, read> bodyParams: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read_write> tetCornerGrad: array<vec4<f32>>;\n\n@compute @workgroup_size(64)\nfn tet_snh_elements(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let t = gid.x;\n  if (t >= tetParams.numTets) { return; }\n\n  let ids = tets[t];\n  let c0v = candPin[ids.x];\n  let flags0 = bitcast<u32>(c0v.w);\n  if ((flags0 & 0x8000u) != 0u) { return; }\n  let x0 = c0v.xyz;\n  let e0 = candPin[ids.y].xyz - x0;\n  let e1 = candPin[ids.z].xyz - x0;\n  let e2 = candPin[ids.w].xyz - x0;\n\n  let r0 = tetData[t * 3u];\n  let r1 = tetData[t * 3u + 1u];\n  let r2 = tetData[t * 3u + 2u];\n  let vol = r0.w;\n  let mu = r1.w;\n  let lam = r2.w;\n\n  // F = [e0, e1, e2] * Dm_inv -> columns f0, f1, f2\n  let f0 = e0 * r0.x + e1 * r1.x + e2 * r2.x;\n  let f1 = e0 * r0.y + e1 * r1.y + e2 * r2.y;\n  let f2 = e0 * r0.z + e1 * r1.z + e2 * r2.z;\n\n  // Cofactor columns\n  let c0 = cross(f1, f2);\n  let c1 = cross(f2, f0);\n  let c2 = cross(f0, f1);\n\n  let J = dot(f0, c0);\n  var pressure = lam * (J - 1.0 - mu / lam);\n\n  // Optional C^1 soft orientation barrier below barrierJ (identically 0 during normal deformation)\n  if (tetParams.inversionGuard != 0u && J < tetParams.barrierJ) {\n    let kBar = 4.0 * max(lam, mu);\n    pressure = pressure + kBar * (J - tetParams.barrierJ);\n  }\n\n  var p0 = mu * f0 + pressure * c0;\n  var p1 = mu * f1 + pressure * c1;\n  var p2 = mu * f2 + pressure * c2;\n\n  // Optional rotation-invariant Rayleigh strain-rate damping:\n  //   dE = 0.5 * (F^T F - F_prev^T F_prev)  (exact 0 under rigid translation or rotation!)\n  //   P_visc = (beta / dt) * F * (2 * mu * dE + lam * tr(dE) * I)\n  let bodyIdx = (flags0 >> 16u) & 0x0fffu;\n  let beta = bodyParams[bodyIdx].x;\n  if (beta > 0.0) {\n    let px0 = posMass[ids.x].xyz;\n    let pe0 = posMass[ids.y].xyz - px0;\n    let pe1 = posMass[ids.z].xyz - px0;\n    let pe2 = posMass[ids.w].xyz - px0;\n\n    let fp0 = pe0 * r0.x + pe1 * r1.x + pe2 * r2.x;\n    let fp1 = pe0 * r0.y + pe1 * r1.y + pe2 * r2.y;\n    let fp2 = pe0 * r0.z + pe1 * r1.z + pe2 * r2.z;\n\n    var d00 = 0.5 * (dot(f0, f0) - dot(fp0, fp0));\n    var d11 = 0.5 * (dot(f1, f1) - dot(fp1, fp1));\n    var d22 = 0.5 * (dot(f2, f2) - dot(fp2, fp2));\n    var d01 = 0.5 * (dot(f0, f1) - dot(fp0, fp1));\n    var d02 = 0.5 * (dot(f0, f2) - dot(fp0, fp2));\n    var d12 = 0.5 * (dot(f1, f2) - dot(fp1, fp2));\n\n    let dNorm = sqrt(d00 * d00 + d11 * d11 + d22 * d22 + 2.0 * (d01 * d01 + d02 * d02 + d12 * d12));\n    if (dNorm > 6.0) {\n      let sc = 6.0 / dNorm;\n      d00 = d00 * sc; d11 = d11 * sc; d22 = d22 * sc;\n      d01 = d01 * sc; d02 = d02 * sc; d12 = d12 * sc;\n    }\n    let fNorm = sqrt(dot(f0, f0) + dot(f1, f1) + dot(f2, f2));\n    let fScale = select(1.0, 5.0 / fNorm, fNorm > 5.0);\n    let tr = d00 + d11 + d22;\n    let rate = beta * tetParams.invDt * fScale;\n    let twoMu = 2.0 * mu;\n    let s00 = rate * (twoMu * d00 + lam * tr);\n    let s11 = rate * (twoMu * d11 + lam * tr);\n    let s22 = rate * (twoMu * d22 + lam * tr);\n    let s01 = rate * (twoMu * d01);\n    let s02 = rate * (twoMu * d02);\n    let s12 = rate * (twoMu * d12);\n\n    p0 = p0 + f0 * s00 + f1 * s01 + f2 * s02;\n    p1 = p1 + f0 * s01 + f1 * s11 + f2 * s12;\n    p2 = p2 + f0 * s02 + f1 * s12 + f2 * s22;\n  }\n\n  // H = vol * P * Dm_inv^T\n  let gj = vol * (p0 * r0.x + p1 * r0.y + p2 * r0.z);\n  let gk = vol * (p0 * r1.x + p1 * r1.y + p2 * r1.z);\n  let gl = vol * (p0 * r2.x + p1 * r2.y + p2 * r2.z);\n  let gi = -gj - gk - gl;\n\n  let base = t * 4u;\n  tetCornerGrad[base] = vec4<f32>(gi, 0.0);\n  tetCornerGrad[base + 1u] = vec4<f32>(gj, 0.0);\n  tetCornerGrad[base + 2u] = vec4<f32>(gk, 0.0);\n  tetCornerGrad[base + 3u] = vec4<f32>(gl, 0.0);\n}\n", ve = "// Vertex-centric base potential gradient (inertia + gravity + external forces + analytic SDF colliders)\n// Uses GPU per-body culled analytic collider lists (uniform per 64-vert aligned workgroup) & collision masks.\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct VertexGradParams {\n  invDt2: f32,\n  gravityX: f32,\n  gravityY: f32,\n  gravityZ: f32,\n  bodyContactRadius: f32,\n  bodyContactStiffness: f32,\n  frictionSmooth: f32, // frictionEps * dt\n  numVerts: u32,\n  numColliders: u32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\n// 96-byte aligned analytic collider record (6 vec4s)\nstruct AnalyticCollider {\n  // type: 0=plane, 1=sphere, 2=capsule, 3=box, 4=cylinder; enabled: 0/1\n  info: vec4<f32>,      // x=type(f32), y=enabled(0/1), z=friction, w=radius\n  p0: vec4<f32>,        // plane normal / sphere center / capsule a / box center / cylinder center\n  p1: vec4<f32>,        // [offset,0,0] / unused / capsule b / box halfExtents / [halfHeight,0,0]\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,      // current rotation quaternion (x,y,z,w)\n  prevQuat: vec4<f32>,  // previous rotation quaternion (x,y,z,w)\n}\n\n@group(0) @binding(0) var<uniform> vParams: VertexGradParams;\n@group(0) @binding(1) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> inertial: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> extForce: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> vertProps: array<vec4<f32>>; // y=friction\n@group(0) @binding(6) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(7) var<storage, read_write> gradBuf: array<vec4<f32>>;\n@group(0) @binding(8) var<storage, read> bodyCull: array<u32>; // stride 128/body: [0]=count(0xffffffff=all), [1]=bodyFilter, [2..127]=colIdx\n\nconst CULL_STRIDE: u32 = 128u;\nconst CULL_OVERFLOW: u32 = 0xffffffffu;\n\nfn filters_match(fA: u32, fB: u32) -> bool {\n  return (((fA & 0xffffu) & (fB >> 16u)) != 0u) && (((fB & 0xffffu) & (fA >> 16u)) != 0u);\n}\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(-q.xyz, q.w);\n}\n\nfn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nstruct SdfSample {\n  gap: f32,\n  normal: vec3<f32>,\n  disp: vec3<f32>,\n}\n\nfn eval_collider_sdf(c: AnalyticCollider, p: vec3<f32>) -> SdfSample {\n  let ctype = u32(c.info.x + 0.5);\n  if (ctype == 0u) {\n    // Plane: normal = p0.xyz, offset = p1.x\n    let n = c.p0.xyz;\n    let gap = dot(p, n) - c.p1.x;\n    let dOff = c.p1.x - c.prevP1.x;\n    return SdfSample(gap, n, n * dOff);\n  }\n  if (ctype == 1u) {\n    // Sphere: center = p0.xyz, radius = meta.w\n    let d = p - c.p0.xyz;\n    let lenD = length(d);\n    let n = select(vec3<f32>(0.0, 1.0, 0.0), d / lenD, lenD > 1e-7);\n    let r = c.info.w;\n    let surfLocal = quat_rotate(quat_conj(c.quat), n * r);\n    let prevSurfWorld = c.prevP0.xyz + quat_rotate(c.prevQuat, surfLocal);\n    let curSurfWorld = c.p0.xyz + n * r;\n    return SdfSample(lenD - r, n, curSurfWorld - prevSurfWorld);\n  }\n  if (ctype == 2u) {\n    // Capsule: segment a=p0.xyz, b=p1.xyz, radius=info.w (supports both translation and rigid rotation)\n    let ab = c.p1.xyz - c.p0.xyz;\n    let abSq = dot(ab, ab);\n    var t = 0.0;\n    if (abSq > 1e-12) {\n      t = clamp(dot(p - c.p0.xyz, ab) / abSq, 0.0, 1.0);\n    }\n    let curC = c.p0.xyz + t * ab;\n    let prevC = c.prevP0.xyz + t * (c.prevP1.xyz - c.prevP0.xyz);\n    let d = p - curC;\n    let lenD = length(d);\n    let n = select(vec3<f32>(0.0, 1.0, 0.0), d / lenD, lenD > 1e-7);\n    let r = c.info.w;\n    let radLocal = quat_rotate(quat_conj(c.quat), n * r);\n    let prevSurf = prevC + quat_rotate(c.prevQuat, radLocal);\n    let curSurf = curC + n * r;\n    return SdfSample(lenD - r, n, curSurf - prevSurf);\n  }\n  if (ctype == 4u) {\n    // Finite oriented cylinder: center = p0.xyz, radius = info.w, halfHeight = p1.x, local axis Y\n    let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n    let r = c.info.w;\n    let hh = c.p1.x;\n    let rLen = length(localP.xz);\n    let radDist = rLen - r;\n    let yDist = abs(localP.y) - hh;\n    let rDir = select(vec2<f32>(1.0, 0.0), localP.xz / rLen, rLen > 1e-7);\n    let sy = select(1.0, -1.0, localP.y < 0.0);\n    var gap = 0.0;\n    var localN = vec3<f32>(0.0, 1.0, 0.0);\n    var closestLocal = vec3<f32>(0.0);\n    if (radDist > 0.0 || yDist > 0.0) {\n      let outR = max(radDist, 0.0);\n      let outY = max(yDist, 0.0);\n      gap = length(vec2<f32>(outR, outY));\n      let rawN = vec3<f32>(rDir.x * outR, sy * outY, rDir.y * outR);\n      localN = select(vec3<f32>(0.0, sy, 0.0), rawN / gap, gap > 1e-7);\n      let clR = min(rLen, r);\n      closestLocal = vec3<f32>(rDir.x * clR, clamp(localP.y, -hh, hh), rDir.y * clR);\n    } else if (radDist >= yDist) {\n      gap = radDist;\n      localN = vec3<f32>(rDir.x, 0.0, rDir.y);\n      closestLocal = vec3<f32>(rDir.x * r, localP.y, rDir.y * r);\n    } else {\n      gap = yDist;\n      localN = vec3<f32>(0.0, sy, 0.0);\n      closestLocal = vec3<f32>(localP.x, sy * hh, localP.z);\n    }\n    let worldN = quat_rotate(c.quat, localN);\n    let curW = c.p0.xyz + quat_rotate(c.quat, closestLocal);\n    let prevW = c.prevP0.xyz + quat_rotate(c.prevQuat, closestLocal);\n    return SdfSample(gap, worldN, curW - prevW);\n  }\n  // Oriented Box: center = p0.xyz, halfExtents = p1.xyz\n  let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n  let h = c.p1.xyz;\n  let q = abs(localP) - h;\n  var gap = 0.0;\n  var localN = vec3<f32>(0.0, 1.0, 0.0);\n  var closestLocal = clamp(localP, -h, h);\n\n  if (q.x > 0.0 || q.y > 0.0 || q.z > 0.0) {\n    let outside = max(q, vec3<f32>(0.0));\n    gap = length(outside);\n    let s = select(vec3<f32>(1.0), vec3<f32>(-1.0), localP < vec3<f32>(0.0));\n    localN = select(vec3<f32>(0.0, 1.0, 0.0), (outside * s) / gap, gap > 1e-7);\n  } else {\n    if (q.x >= q.y && q.x >= q.z) {\n      gap = q.x;\n      let sx = select(1.0, -1.0, localP.x < 0.0);\n      localN = vec3<f32>(sx, 0.0, 0.0);\n      closestLocal.x = sx * h.x;\n    } else if (q.y >= q.z) {\n      gap = q.y;\n      let sy = select(1.0, -1.0, localP.y < 0.0);\n      localN = vec3<f32>(0.0, sy, 0.0);\n      closestLocal.y = sy * h.y;\n    } else {\n      gap = q.z;\n      let sz = select(1.0, -1.0, localP.z < 0.0);\n      localN = vec3<f32>(0.0, 0.0, sz);\n      closestLocal.z = sz * h.z;\n    }\n  }\n\n  let worldN = quat_rotate(c.quat, localN);\n  let curW = c.p0.xyz + quat_rotate(c.quat, closestLocal);\n  let prevW = c.prevP0.xyz + quat_rotate(c.prevQuat, closestLocal);\n  return SdfSample(gap, worldN, curW - prevW);\n}\n\nfn eval_contact_load(pen: f32, r: f32, k: f32) -> f32 {\n  let pen0 = 2.0 * r;\n  if (pen <= pen0) {\n    return k * (pen / r) * pen;\n  }\n  let cap = 2.0 * r;\n  let u = min((pen - pen0) / cap, 20.0);\n  return 4.0 * k * r + 4.0 * k * cap * tanh(u);\n}\n\nfn friction_grad(rel: vec3<f32>, n: vec3<f32>, muLoad: f32, eps: f32) -> vec3<f32> {\n  let tangent = rel - dot(rel, n) * n;\n  let dist = length(tangent);\n  if (dist <= 0.0 || muLoad <= 0.0) {\n    return vec3<f32>(0.0);\n  }\n  var deriv = muLoad;\n  if (dist < eps) {\n    let ratio = dist / eps;\n    deriv = muLoad * ratio * (2.0 - ratio);\n  }\n  let g = (deriv / dist) * tangent;\n  return g - dot(g, n) * n;\n}\n\n@compute @workgroup_size(64)\nfn vertex_base_grad(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= vParams.numVerts) { return; }\n\n  let cVec = candPin[i];\n  let flags = bitcast<u32>(cVec.w);\n  if ((flags & 0x8000u) != 0u) { return; }\n  let pm = posMass[i];\n  let m = pm.w;\n  let x = cVec.xyz;\n  let inert = inertial[i].xyz;\n  if (m < 0.0) {\n    // Deformable animated character body: minimal target spring gradient g = k_target * (x - target)\n    // (no gravity, no inertia, no analytic collider penalty; interacts via joint VT/EE contact + DAT).\n    let kTarget = -m;\n    gradBuf[i] = vec4<f32>(kTarget * (x - inert) - extForce[i].xyz, 0.0);\n    return;\n  }\n  let gVec = vec3<f32>(vParams.gravityX, vParams.gravityY, vParams.gravityZ);\n\n  var total = (m * vParams.invDt2) * (x - inert) - m * gVec - extForce[i].xyz;\n\n  if (vParams.bodyContactStiffness > 0.0 && vParams.numColliders > 0u) {\n    let bIdx = (flags >> 16u) & 0x0fffu;\n    let cullBase = bIdx * CULL_STRIDE;\n    let cullCount = bodyCull[cullBase];\n    if (cullCount != 0u) {\n      let vp = vertProps[i];\n      let r = select(vParams.bodyContactRadius, vp.w, vp.w > 0.0);\n      let k = vParams.bodyContactStiffness;\n      let vFric = vp.y;\n      let prevX = pm.xyz;\n\n      let isOverflow = cullCount == CULL_OVERFLOW;\n      let bFilter = select(0xffffffffu, bodyCull[cullBase + 1u], isOverflow);\n      let loopCount = select(cullCount, vParams.numColliders, isOverflow);\n      for (var kIdx = 0u; kIdx < loopCount; kIdx = kIdx + 1u) {\n        let cIdx = select(bodyCull[cullBase + 2u + kIdx], kIdx, isOverflow);\n        let cInfo = colliders[cIdx].info;\n        let cP0 = colliders[cIdx].p0;\n        if (isOverflow && (cInfo.y < 0.5 || !filters_match(bFilter, bitcast<u32>(cP0.w)))) { continue; }\n        let cP1 = colliders[cIdx].p1;\n        let ctype = u32(cInfo.x + 0.5);\n        // Conservative per-vertex bounding reject skips full 112B collider load, sqrt, and quat_rotate for distant colliders\n        if (ctype == 2u) {\n          let thr = cInfo.w + r;\n          let lo = min(cP0.xyz, cP1.xyz) - vec3<f32>(thr);\n          let hi = max(cP0.xyz, cP1.xyz) + vec3<f32>(thr);\n          if (x.x < lo.x || x.y < lo.y || x.z < lo.z || x.x > hi.x || x.y > hi.y || x.z > hi.z) { continue; }\n        } else if (ctype == 1u) {\n          let d = x - cP0.xyz;\n          let thr = cInfo.w + r;\n          if (dot(d, d) >= thr * thr) { continue; }\n        } else if (ctype == 0u) {\n          if (dot(x, cP0.xyz) - cP1.x >= r) { continue; }\n        } else if (ctype == 3u) {\n          let d = x - cP0.xyz;\n          let thr = length(cP1.xyz) + r;\n          if (dot(d, d) >= thr * thr) { continue; }\n        } else {\n          let d = x - cP0.xyz;\n          let thr = sqrt(cInfo.w * cInfo.w + cP1.x * cP1.x) + r;\n          if (dot(d, d) >= thr * thr) { continue; }\n        }\n        let col = colliders[cIdx];\n        let sdf = eval_collider_sdf(col, x);\n        let pen = max(r - sdf.gap, 0.0);\n        if (pen > 0.0) {\n          let load = eval_contact_load(pen, r, k);\n          total = total - load * sdf.normal;\n          let muF = min(vFric, cInfo.z);\n          if (muF > 0.0) {\n            let rel = (x - prevX) - sdf.disp;\n            total = total + friction_grad(rel, sdf.normal, muF * load, vParams.frictionSmooth);\n          }\n        }\n      }\n    }\n  }\n\n  gradBuf[i] = vec4<f32>(total, 0.0);\n}\n", ye = "// Deterministic static CSR corner-gradient gather passes.\n// Provides both single-table gather (tet or face-only) and fused dual-table gather\n// (cloth stretching + cloth bending in one pass, halving gradBuf traffic and dispatches).\n// Storage buffers: 5 (single) / 8 (pair) <= 8 WebGPU baseline limit.\n\nstruct GatherParams {\n  numVerts: u32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: GatherParams;\n@group(0) @binding(1) var<storage, read> rowPtrA: array<u32>;\n@group(0) @binding(2) var<storage, read> colIdxA: array<u32>;\n@group(0) @binding(3) var<storage, read> cornerGradA: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> rowPtrB: array<u32>;\n@group(0) @binding(5) var<storage, read> colIdxB: array<u32>;\n@group(0) @binding(6) var<storage, read> cornerGradB: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read_write> outGrad: array<vec4<f32>>;\n@group(0) @binding(8) var<storage, read> candPin: array<vec4<f32>>;\n\n@compute @workgroup_size(64)\nfn gather_corner_grad(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let v = gid.x;\n  if (v >= params.numVerts) { return; }\n  if ((bitcast<u32>(candPin[v].w) & 0x8000u) != 0u) { return; }\n\n  let start = rowPtrA[v];\n  let end = rowPtrA[v + 1u];\n  if (start == end) { return; }\n\n  var sum = vec3<f32>(0.0);\n  for (var k = start; k < end; k = k + 1u) {\n    sum = sum + cornerGradA[colIdxA[k]].xyz;\n  }\n  outGrad[v] = vec4<f32>(outGrad[v].xyz + sum, 0.0);\n}\n\n@compute @workgroup_size(64)\nfn gather_corner_grad_pair(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let v = gid.x;\n  if (v >= params.numVerts) { return; }\n  if ((bitcast<u32>(candPin[v].w) & 0x8000u) != 0u) { return; }\n\n  let sA = rowPtrA[v];\n  let eA = rowPtrA[v + 1u];\n  let sB = rowPtrB[v];\n  let eB = rowPtrB[v + 1u];\n  if (sA == eA && sB == eB) { return; }\n\n  var sum = vec3<f32>(0.0);\n  for (var k = sA; k < eA; k = k + 1u) {\n    sum = sum + cornerGradA[colIdxA[k]].xyz;\n  }\n  for (var k = sB; k < eB; k = k + 1u) {\n    sum = sum + cornerGradB[colIdxB[k]].xyz;\n  }\n  outGrad[v] = vec4<f32>(outGrad[v].xyz + sum, 0.0);\n}\n", be = "// Point / barycentric / patch spring (grab/attachment with optional force cap & damping)\n// and garment edge stitch gradient passes.\n// Uses lock-free CAS atomicAddF32 on gradBuf viewed as array<atomic<u32>> (4 u32/vertex).\n// Storage buffers: 5 (<= 8 WebGPU baseline limit).\n\nstruct ConstraintParams {\n  numSprings: u32,\n  numStitches: u32,\n  invDt: f32,\n  _pad1: u32,\n}\n\n// 80-byte spring record supporting 1-to-4 weighted vertices (single, triangle, tet, or patch grab)\nstruct SpringRecord {\n  targetAndK: vec4<f32>,   // xyz = target, w = stiffness (N/m)\n  verts: vec4<u32>,        // up to 4 global vertex IDs\n  weights: vec4<f32>,      // normalized weights summing to 1 (unused slots = 0)\n  extra: vec4<f32>,        // x = maxForce (N, 0 = uncapped), y = damping (N*s/m), z = enabled (>0.5), w = 0\n  targetDelta: vec4<f32>,  // xyz = tgtCurr - tgtPrev (for relative-velocity damping on moving surface attachments), w = 0\n}\n\n// 32-byte stitch record\nstruct StitchRecord {\n  ids: vec4<u32>,        // x = i, y = j, z = k, w = enabled (0/1)\n  params: vec4<f32>,     // x = ratio, y = stiffness\n}\n\n@group(0) @binding(0) var<uniform> cParams: ConstraintParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> springs: array<SpringRecord>;\n@group(0) @binding(4) var<storage, read> stitches: array<StitchRecord>;\n@group(0) @binding(5) var<storage, read_write> gradU32: array<atomic<u32>>;\n\nfn atomic_add_f32(slot: u32, delta: f32) {\n  if (delta == 0.0) { return; }\n  var oldBits = atomicLoad(&gradU32[slot]);\n  loop {\n    let nextBits = bitcast<u32>(bitcast<f32>(oldBits) + delta);\n    let res = atomicCompareExchangeWeak(&gradU32[slot], oldBits, nextBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn atomic_add_vec3(vid: u32, g: vec3<f32>) {\n  let base = vid * 4u;\n  atomic_add_f32(base, g.x);\n  atomic_add_f32(base + 1u, g.y);\n  atomic_add_f32(base + 2u, g.z);\n}\n\n@compute @workgroup_size(64)\nfn eval_constraints(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let idx = gid.x;\n\n  if (idx < cParams.numSprings) {\n    let sp = springs[idx];\n    if (sp.extra.z > 0.5 && (sp.targetAndK.w > 0.0 || sp.extra.y > 0.0) && (bitcast<u32>(candPin[sp.verts.x].w) & 0x8000u) == 0u) {\n      let w = sp.weights;\n      var p = vec3<f32>(0.0);\n      var pPrev = vec3<f32>(0.0);\n      if (w.x > 0.0) {\n        p = p + w.x * candPin[sp.verts.x].xyz;\n        pPrev = pPrev + w.x * posMass[sp.verts.x].xyz;\n      }\n      if (w.y > 0.0) {\n        p = p + w.y * candPin[sp.verts.y].xyz;\n        pPrev = pPrev + w.y * posMass[sp.verts.y].xyz;\n      }\n      if (w.z > 0.0) {\n        p = p + w.z * candPin[sp.verts.z].xyz;\n        pPrev = pPrev + w.z * posMass[sp.verts.z].xyz;\n      }\n      if (w.w > 0.0) {\n        p = p + w.w * candPin[sp.verts.w].xyz;\n        pPrev = pPrev + w.w * posMass[sp.verts.w].xyz;\n      }\n\n      let gap = p - sp.targetAndK.xyz;\n      var f = sp.targetAndK.w * gap;\n\n      // Optional velocity damping opposing relative anchor slip: +damping * ((p - pPrev) - targetDelta) / dt\n      let damp = sp.extra.y;\n      if (damp > 0.0) {\n        f = f + (damp * cParams.invDt) * ((p - pPrev) - sp.targetDelta.xyz);\n      }\n\n      // Optional smooth force magnitude cap (Newtons)\n      let maxF = sp.extra.x;\n      if (maxF > 0.0) {\n        let fLen = length(f);\n        if (fLen > maxF) {\n          f = f * (maxF / fLen);\n        }\n      }\n\n      if (w.x > 0.0) { atomic_add_vec3(sp.verts.x, w.x * f); }\n      if (w.y > 0.0) { atomic_add_vec3(sp.verts.y, w.y * f); }\n      if (w.z > 0.0) { atomic_add_vec3(sp.verts.z, w.z * f); }\n      if (w.w > 0.0) { atomic_add_vec3(sp.verts.w, w.w * f); }\n    }\n  }\n\n  if (idx < cParams.numStitches) {\n    let st = stitches[idx];\n    if (st.ids.w != 0u && st.params.y > 0.0) {\n      let i = st.ids.x;\n      let j = st.ids.y;\n      let k = st.ids.z;\n      let fi = bitcast<u32>(candPin[i].w);\n      let fj = bitcast<u32>(candPin[j].w);\n      if (((fi | fj) & 0x20000000u) == 0u && ((fi & fj) & 0x8000u) == 0u) {\n        let r = st.params.x;\n        let stiff = st.params.y;\n        let xi = candPin[i].xyz;\n        let xj = candPin[j].xyz;\n        let xk = candPin[k].xyz;\n        let gap = (xi - xj) - r * (xk - xj);\n        let f = stiff * gap;\n        atomic_add_vec3(i, f);\n        atomic_add_vec3(j, -(1.0 - r) * f);\n        atomic_add_vec3(k, -r * f);\n      }\n    }\n  }\n}\n", xe = "// Vertex-Triangle (VT) self & inter-body contact barrier + smoothed Coulomb friction gradients.\n// Matches `zhojyu/nedo/nedo/energy/kernels.py::cloth_vt_gradient`.\n// Dispatched via dispatchWorkgroupsIndirect from active VT pair count.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nstruct ContactEvalParams {\n  radius: f32,\n  stiffness: f32,\n  frictionSmooth: f32,\n  edgeEps: f32,\n  vtCap: u32,\n  eeCap: u32,\n  bodyRadius: f32,\n  bodyStiffness: f32,\n}\n\n@group(0) @binding(0) var<uniform> params: ContactEvalParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> vertProps: array<vec4<f32>>; // z = clothFriction\n@group(0) @binding(4) var<storage, read> surfFaces: array<vec4<u32>>;\n@group(0) @binding(5) var<storage, read> vtPairs: array<vec2<u32>>;   // (vertId, surfFaceId)\n@group(0) @binding(6) var<storage, read> counters: array<u32>;        // [0]=vtCount, [1]=eeCount\n@group(0) @binding(7) var<storage, read_write> gradU32: array<atomic<u32>>;\n\nfn atomic_add_f32(slot: u32, delta: f32) {\n  if (delta == 0.0) { return; }\n  var oldBits = atomicLoad(&gradU32[slot]);\n  loop {\n    let nextBits = bitcast<u32>(bitcast<f32>(oldBits) + delta);\n    let res = atomicCompareExchangeWeak(&gradU32[slot], oldBits, nextBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn atomic_add_vec3(vid: u32, g: vec3<f32>) {\n  let base = vid * 4u;\n  atomic_add_f32(base, g.x);\n  atomic_add_f32(base + 1u, g.y);\n  atomic_add_f32(base + 2u, g.z);\n}\n\nstruct TriClosest {\n  point: vec3<f32>,\n  bary: vec3<f32>,\n}\n\nfn triangle_closest_point(a: vec3<f32>, b: vec3<f32>, c: vec3<f32>, p: vec3<f32>) -> TriClosest {\n  let ab = b - a;\n  let ac = c - a;\n  let n = cross(ab, ac);\n  let areaSq = dot(n, n);\n  if (areaSq > 0.0) {\n    let v = dot(cross(p - a, ac), n) / areaSq;\n    let w = dot(cross(ab, p - a), n) / areaSq;\n    let u = 1.0 - v - w;\n    if (u >= 0.0 && v >= 0.0 && w >= 0.0) {\n      return TriClosest(a + v * ab + w * ac, vec3<f32>(u, v, w));\n    }\n  }\n  var bestPt = a;\n  var bestBary = vec3<f32>(1.0, 0.0, 0.0);\n  var bestDistSq = dot(p - a, p - a);\n\n  // Edge AB\n  {\n    let l2 = dot(ab, ab);\n    if (l2 > 0.0) {\n      let t = clamp(dot(p - a, ab) / l2, 0.0, 1.0);\n      let pt = a + t * ab;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestDistSq) { bestDistSq = d2; bestPt = pt; bestBary = vec3<f32>(1.0 - t, t, 0.0); }\n    }\n  }\n  // Edge BC\n  {\n    let bc = c - b;\n    let l2 = dot(bc, bc);\n    if (l2 > 0.0) {\n      let t = clamp(dot(p - b, bc) / l2, 0.0, 1.0);\n      let pt = b + t * bc;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestDistSq) { bestDistSq = d2; bestPt = pt; bestBary = vec3<f32>(0.0, 1.0 - t, t); }\n    }\n  }\n  // Edge CA\n  {\n    let ca = a - c;\n    let l2 = dot(ca, ca);\n    if (l2 > 0.0) {\n      let t = clamp(dot(p - c, ca) / l2, 0.0, 1.0);\n      let pt = c + t * ca;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestDistSq) { bestDistSq = d2; bestPt = pt; bestBary = vec3<f32>(t, 0.0, 1.0 - t); }\n    }\n  }\n  return TriClosest(bestPt, bestBary);\n}\n\nfn friction_grad(rel: vec3<f32>, n: vec3<f32>, muLoad: f32, eps: f32) -> vec3<f32> {\n  let tangent = rel - dot(rel, n) * n;\n  let dist = length(tangent);\n  if (dist <= 0.0 || muLoad <= 0.0) { return vec3<f32>(0.0); }\n  var deriv = muLoad;\n  if (dist < eps) {\n    let ratio = dist / eps;\n    deriv = muLoad * ratio * (2.0 - ratio);\n  }\n  let g = (deriv / dist) * tangent;\n  return g - dot(g, n) * n;\n}\n\n@compute @workgroup_size(64)\nfn cloth_vt_gradient(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let count = min(counters[70], params.vtCap);\n  let pairIdx = gid.x;\n  if (pairIdx >= count || (params.stiffness <= 0.0 && params.bodyStiffness <= 0.0)) { return; }\n\n  let pair = vtPairs[pairIdx];\n  let vId = pair.x;\n  let fId = pair.y;\n  let tri = surfFaces[fId];\n  let t0 = tri.x;\n  let t1 = tri.y;\n  let t2 = tri.z;\n\n  let p = candPin[vId].xyz;\n  let a = candPin[t0].xyz;\n  let b = candPin[t1].xyz;\n  let c = candPin[t2].xyz;\n\n  let isCross = (posMass[vId].w < 0.0) || (posMass[t0].w < 0.0);\n  let k = select(params.stiffness, params.bodyStiffness, isCross);\n  if (k <= 0.0) { return; }\n  var r = select(params.radius, params.bodyRadius, isCross);\n  let rCustom = max(vertProps[vId].w, vertProps[t0].w);\n  if (isCross && rCustom > 0.0) { r = max(r, rCustom); }\n\n  // Quick AABB reject\n  let lo = min(a, min(b, c));\n  let hi = max(a, max(b, c));\n  let gapV = max(max(lo - p, p - hi), vec3<f32>(0.0));\n  if (dot(gapV, gapV) >= r * r) { return; }\n\n  let cl = triangle_closest_point(a, b, c, p);\n  let sep = p - cl.point;\n  let dist = length(sep);\n  if (dist <= 1e-9 || dist >= r) { return; }\n\n  let normal = sep / dist;\n  let pen = r - dist;\n  let load = k * (pen / r) * pen;\n\n  let w = vec4<f32>(1.0, -cl.bary.x, -cl.bary.y, -cl.bary.z);\n  let rel = w.x * (p - posMass[vId].xyz)\n          + w.y * (a - posMass[t0].xyz)\n          + w.z * (b - posMass[t1].xyz)\n          + w.w * (c - posMass[t2].xyz);\n\n  let muF = select(min(vertProps[vId].z, vertProps[t0].z), min(vertProps[vId].y, vertProps[t0].y), isCross);\n  let slipG = friction_grad(rel, normal, muF * load, params.frictionSmooth);\n  let force = -load * normal + slipG;\n\n  atomic_add_vec3(vId, w.x * force);\n  atomic_add_vec3(t0, w.y * force);\n  atomic_add_vec3(t1, w.z * force);\n  atomic_add_vec3(t2, w.w * force);\n}\n", Se = "// Edge-Edge (EE) self & inter-body contact barrier + smoothed Coulomb friction gradients.\n// Matches `zhojyu/nedo/nedo/energy/kernels.py::cloth_ee_gradient`.\n// Dispatched via dispatchWorkgroupsIndirect from active EE pair count.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nstruct ContactEvalParams {\n  radius: f32,\n  stiffness: f32,\n  frictionSmooth: f32,\n  edgeEps: f32,\n  vtCap: u32,\n  eeCap: u32,\n  bodyRadius: f32,\n  bodyStiffness: f32,\n}\n\n@group(0) @binding(0) var<uniform> params: ContactEvalParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> vertProps: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> surfEdges: array<vec2<u32>>;\n@group(0) @binding(5) var<storage, read> eePairs: array<vec2<u32>>;\n@group(0) @binding(6) var<storage, read> counters: array<u32>;\n@group(0) @binding(7) var<storage, read_write> gradU32: array<atomic<u32>>;\n\nfn atomic_add_f32(slot: u32, delta: f32) {\n  if (delta == 0.0) { return; }\n  var oldBits = atomicLoad(&gradU32[slot]);\n  loop {\n    let nextBits = bitcast<u32>(bitcast<f32>(oldBits) + delta);\n    let res = atomicCompareExchangeWeak(&gradU32[slot], oldBits, nextBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn atomic_add_vec3(vid: u32, g: vec3<f32>) {\n  let base = vid * 4u;\n  atomic_add_f32(base, g.x);\n  atomic_add_f32(base + 1u, g.y);\n  atomic_add_f32(base + 2u, g.z);\n}\n\nfn diff_prod(a: f32, b: f32, c: f32, d: f32) -> f32 {\n  let cd = c * d;\n  return fma(a, b, -cd) + fma(-c, d, cd);\n}\n\nfn closest_edge_edge(p: vec3<f32>, q: vec3<f32>, c: vec3<f32>, d: vec3<f32>, eps: f32) -> vec2<f32> {\n  let u = q - p;\n  let v = d - c;\n  let r = p - c;\n  let a = dot(u, u);\n  let e = dot(v, v);\n  let f = dot(v, r);\n  let cDot = dot(u, r);\n  let b = dot(u, v);\n\n  var s = 0.0;\n  var t = 0.0;\n  if (a <= eps && e <= eps) {\n    return vec2<f32>(0.0, 0.0);\n  }\n  if (a <= eps) {\n    t = clamp(f / e, 0.0, 1.0);\n    return vec2<f32>(0.0, t);\n  }\n  if (e <= eps) {\n    s = clamp(-cDot / a, 0.0, 1.0);\n    return vec2<f32>(s, 0.0);\n  }\n\n  let denom = diff_prod(a, e, b, b);\n  if (denom > 0.0) {\n    s = clamp(diff_prod(b, f, cDot, e) / denom, 0.0, 1.0);\n  } else {\n    s = 0.0;\n  }\n  t = (b * s + f) / e;\n  if (t < 0.0) {\n    t = 0.0;\n    s = clamp(-cDot / a, 0.0, 1.0);\n  } else if (t > 1.0) {\n    t = 1.0;\n    s = clamp((b - cDot) / a, 0.0, 1.0);\n  }\n  return vec2<f32>(s, t);\n}\n\nfn friction_grad(rel: vec3<f32>, n: vec3<f32>, muLoad: f32, eps: f32) -> vec3<f32> {\n  let tangent = rel - dot(rel, n) * n;\n  let dist = length(tangent);\n  if (dist <= 0.0 || muLoad <= 0.0) { return vec3<f32>(0.0); }\n  var deriv = muLoad;\n  if (dist < eps) {\n    let ratio = dist / eps;\n    deriv = muLoad * ratio * (2.0 - ratio);\n  }\n  let g = (deriv / dist) * tangent;\n  return g - dot(g, n) * n;\n}\n\n@compute @workgroup_size(64)\nfn cloth_ee_gradient(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let count = min(counters[71], params.eeCap);\n  let pairIdx = gid.x;\n  if (pairIdx >= count || (params.stiffness <= 0.0 && params.bodyStiffness <= 0.0)) { return; }\n\n  let pair = eePairs[pairIdx];\n  let ea = surfEdges[pair.x];\n  let eb = surfEdges[pair.y];\n  let a0 = ea.x;\n  let a1 = ea.y;\n  let b0 = eb.x;\n  let b1 = eb.y;\n\n  let pa0 = candPin[a0].xyz;\n  let pa1 = candPin[a1].xyz;\n  let pb0 = candPin[b0].xyz;\n  let pb1 = candPin[b1].xyz;\n\n  let isCross = (posMass[a0].w < 0.0) || (posMass[b0].w < 0.0);\n  let k = select(params.stiffness, params.bodyStiffness, isCross);\n  if (k <= 0.0) { return; }\n  var r = select(params.radius, params.bodyRadius, isCross);\n  let rCustom = max(vertProps[a0].w, vertProps[b0].w);\n  if (isCross && rCustom > 0.0) { r = max(r, rCustom); }\n\n  // Quick AABB reject\n  let lo0 = min(pa0, pa1);\n  let hi0 = max(pa0, pa1);\n  let lo1 = min(pb0, pb1);\n  let hi1 = max(pb0, pb1);\n  let gapV = max(max(lo0 - hi1, lo1 - hi0), vec3<f32>(0.0));\n  if (dot(gapV, gapV) >= r * r) { return; }\n\n  let st = closest_edge_edge(pa0, pa1, pb0, pb1, params.edgeEps);\n  let sep = (pa0 + st.x * (pa1 - pa0)) - (pb0 + st.y * (pb1 - pb0));\n  let dist = length(sep);\n  if (dist <= 1e-9 || dist >= r) { return; }\n\n  let normal = sep / dist;\n  let pen = r - dist;\n  let load = k * (pen / r) * pen;\n\n  let w = vec4<f32>(1.0 - st.x, st.x, st.y - 1.0, -st.y);\n  let rel = w.x * (pa0 - posMass[a0].xyz)\n          + w.y * (pa1 - posMass[a1].xyz)\n          + w.z * (pb0 - posMass[b0].xyz)\n          + w.w * (pb1 - posMass[b1].xyz);\n\n  let muF = select(min(vertProps[a0].z, vertProps[b0].z), min(vertProps[a0].y, vertProps[b0].y), isCross);\n  let slipG = friction_grad(rel, normal, muF * load, params.frictionSmooth);\n  let force = -load * normal + slipG;\n\n  atomic_add_vec3(a0, w.x * force);\n  atomic_add_vec3(a1, w.y * force);\n  atomic_add_vec3(b0, w.z * force);\n  atomic_add_vec3(b1, w.w * force);\n}\n", Ce = "// GPU Flat-BVH Triangle Mesh Collider closest-point signed-distance contact & friction pass.\n// Transforms query vertices into collider local space so rigid/kinematic meshes require ZERO BVH refit.\n// Uses angle-weighted barycentric pseudo-normals for exact inside/outside sign classification.\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct TriMeshParams {\n  pos: vec4<f32>,          // xyz = world position, w = friction\n  prevPos: vec4<f32>,      // xyz = prev world position, w = maxQueryDist\n  quat: vec4<f32>,         // current rotation quaternion\n  prevQuat: vec4<f32>,     // previous rotation quaternion\n  contactRadius: f32,\n  contactStiffness: f32,\n  frictionSmooth: f32,\n  numVerts: u32,\n  collisionFilter: u32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\nstruct BvhNode {\n  minAndLeft: vec4<f32>,   // xyz = aabbMin, w = bitcast<f32>(leftChild or firstTri)\n  maxAndRight: vec4<f32>,  // xyz = aabbMax, w = bitcast<f32>(rightChild or 0x80000000|count)\n}\n\nstruct TriVert {\n  pos: vec4<f32>,\n  norm: vec4<f32>,\n}\n\n@group(0) @binding(0) var<uniform> params: TriMeshParams;\n@group(0) @binding(1) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> vertProps: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> bvhNodes: array<BvhNode>;\n@group(0) @binding(5) var<storage, read> meshVerts: array<TriVert>;\n@group(0) @binding(6) var<storage, read> meshTris: array<vec4<u32>>;\n@group(0) @binding(7) var<storage, read_write> gradBuf: array<vec4<f32>>;\n@group(0) @binding(8) var<storage, read> bodyCull: array<u32>;\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> { return vec4<f32>(-q.xyz, q.w); }\n\nfn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn aabb_dist_sq(p: vec3<f32>, bmin: vec3<f32>, bmax: vec3<f32>) -> f32 {\n  let g = max(max(bmin - p, p - bmax), vec3<f32>(0.0));\n  return dot(g, g);\n}\n\nstruct TriClosest {\n  point: vec3<f32>,\n  bary: vec3<f32>,\n}\n\nfn triangle_closest_point(a: vec3<f32>, b: vec3<f32>, c: vec3<f32>, p: vec3<f32>) -> TriClosest {\n  let ab = b - a;\n  let ac = c - a;\n  let n = cross(ab, ac);\n  let areaSq = dot(n, n);\n  if (areaSq > 0.0) {\n    let v = dot(cross(p - a, ac), n) / areaSq;\n    let w = dot(cross(ab, p - a), n) / areaSq;\n    let u = 1.0 - v - w;\n    if (u >= 0.0 && v >= 0.0 && w >= 0.0) {\n      return TriClosest(a + v * ab + w * ac, vec3<f32>(u, v, w));\n    }\n  }\n  var bestPt = a;\n  var bestBary = vec3<f32>(1.0, 0.0, 0.0);\n  var bestDistSq = dot(p - a, p - a);\n  {\n    let l2 = dot(ab, ab);\n    if (l2 > 0.0) {\n      let t = clamp(dot(p - a, ab) / l2, 0.0, 1.0);\n      let pt = a + t * ab;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestDistSq) { bestDistSq = d2; bestPt = pt; bestBary = vec3<f32>(1.0 - t, t, 0.0); }\n    }\n  }\n  {\n    let bc = c - b;\n    let l2 = dot(bc, bc);\n    if (l2 > 0.0) {\n      let t = clamp(dot(p - b, bc) / l2, 0.0, 1.0);\n      let pt = b + t * bc;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestDistSq) { bestDistSq = d2; bestPt = pt; bestBary = vec3<f32>(0.0, 1.0 - t, t); }\n    }\n  }\n  {\n    let ca = a - c;\n    let l2 = dot(ca, ca);\n    if (l2 > 0.0) {\n      let t = clamp(dot(p - c, ca) / l2, 0.0, 1.0);\n      let pt = c + t * ca;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestDistSq) { bestDistSq = d2; bestPt = pt; bestBary = vec3<f32>(t, 0.0, 1.0 - t); }\n    }\n  }\n  return TriClosest(bestPt, bestBary);\n}\n\nfn eval_contact_load(pen: f32, r: f32, k: f32) -> f32 {\n  let pen0 = 2.0 * r;\n  if (pen <= pen0) {\n    return k * (pen / r) * pen;\n  }\n  let cap = 2.0 * r;\n  let u = min((pen - pen0) / cap, 20.0);\n  return 4.0 * k * r + 4.0 * k * cap * tanh(u);\n}\n\nfn friction_grad(rel: vec3<f32>, n: vec3<f32>, muLoad: f32, eps: f32) -> vec3<f32> {\n  let tangent = rel - dot(rel, n) * n;\n  let dist = length(tangent);\n  if (dist <= 0.0 || muLoad <= 0.0) { return vec3<f32>(0.0); }\n  var deriv = muLoad;\n  if (dist < eps) {\n    let ratio = dist / eps;\n    deriv = muLoad * ratio * (2.0 - ratio);\n  }\n  let g = (deriv / dist) * tangent;\n  return g - dot(g, n) * n;\n}\n\n@compute @workgroup_size(64)\nfn trimesh_bvh_contact(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts || params.contactStiffness <= 0.0) { return; }\n\n  let cVec = candPin[i];\n  let flags = bitcast<u32>(cVec.w);\n  if ((flags & 0x8000u) != 0u || posMass[i].w < 0.0) { return; }\n  let bIdx = (flags >> 16u) & 0x0fffu;\n  let bFilter = bodyCull[bIdx * 128u + 1u];\n  let cFilter = params.collisionFilter;\n  if ((((bFilter & 0xffffu) & (cFilter >> 16u)) == 0u) || (((cFilter & 0xffffu) & (bFilter >> 16u)) == 0u)) {\n    return;\n  }\n  let xWorld = cVec.xyz;\n  let qInv = quat_conj(params.quat);\n  let pLocal = quat_rotate(qInv, xWorld - params.pos.xyz);\n\n  let maxD = params.prevPos.w;\n  var bestDistSq = maxD * maxD;\n\n  // Quick root AABB cull\n  let root = bvhNodes[0];\n  if (aabb_dist_sq(pLocal, root.minAndLeft.xyz, root.maxAndRight.xyz) >= bestDistSq) {\n    return;\n  }\n\n  var stack: array<u32, 64>;\n  var sp = 1u;\n  stack[0] = 0u;\n\n  var found = false;\n  var bestLocalPt = vec3<f32>(0.0);\n  var bestPseudoN = vec3<f32>(0.0, 1.0, 0.0);\n\n  while (sp > 0u) {\n    sp = sp - 1u;\n    let nodeIdx = stack[sp];\n    let node = bvhNodes[nodeIdx];\n    if (aabb_dist_sq(pLocal, node.minAndLeft.xyz, node.maxAndRight.xyz) >= bestDistSq) {\n      continue;\n    }\n\n    let leftOrFirst = bitcast<u32>(node.minAndLeft.w);\n    let rightOrCount = bitcast<u32>(node.maxAndRight.w);\n    if ((rightOrCount & 0x80000000u) != 0u) {\n      // Leaf node\n      let count = rightOrCount & 0x7fffffffu;\n      for (var t = 0u; t < count; t = t + 1u) {\n        let tri = meshTris[leftOrFirst + t];\n        let va = meshVerts[tri.x];\n        let vb = meshVerts[tri.y];\n        let vc = meshVerts[tri.z];\n        let cl = triangle_closest_point(va.pos.xyz, vb.pos.xyz, vc.pos.xyz, pLocal);\n        let diff = pLocal - cl.point;\n        let d2 = dot(diff, diff);\n        if (d2 < bestDistSq) {\n          bestDistSq = d2;\n          bestLocalPt = cl.point;\n          let interpN = cl.bary.x * va.norm.xyz + cl.bary.y * vb.norm.xyz + cl.bary.z * vc.norm.xyz;\n          let fnCross = cross(vb.pos.xyz - va.pos.xyz, vc.pos.xyz - va.pos.xyz);\n          let useN = select(fnCross, interpN, dot(interpN, interpN) > 1e-12);\n          let useLen = length(useN);\n          bestPseudoN = select(vec3<f32>(0.0, 1.0, 0.0), useN / useLen, useLen > 1e-12);\n          found = true;\n        }\n      }\n    } else {\n      // Internal node: push farther child first so closer child is visited first\n      let cL = bvhNodes[leftOrFirst];\n      let cR = bvhNodes[rightOrCount];\n      let dL = aabb_dist_sq(pLocal, cL.minAndLeft.xyz, cL.maxAndRight.xyz);\n      let dR = aabb_dist_sq(pLocal, cR.minAndLeft.xyz, cR.maxAndRight.xyz);\n      if (dL < dR) {\n        if (dR < bestDistSq && sp < 64u) { stack[sp] = rightOrCount; sp = sp + 1u; }\n        if (dL < bestDistSq && sp < 64u) { stack[sp] = leftOrFirst; sp = sp + 1u; }\n      } else {\n        if (dL < bestDistSq && sp < 64u) { stack[sp] = leftOrFirst; sp = sp + 1u; }\n        if (dR < bestDistSq && sp < 64u) { stack[sp] = rightOrCount; sp = sp + 1u; }\n      }\n    }\n  }\n\n  if (!found) { return; }\n\n  let relLocal = pLocal - bestLocalPt;\n  let dist = sqrt(bestDistSq);\n  let signVal = select(-1.0, 1.0, dot(relLocal, bestPseudoN) >= 0.0);\n  let gap = signVal * dist;\n\n  let vp = vertProps[i];\n  let r = select(params.contactRadius, vp.w, vp.w > 0.0);\n  let pen = max(r - gap, 0.0);\n  if (pen <= 0.0) { return; }\n\n  let localN = select(bestPseudoN, signVal * (relLocal / dist), dist > 1e-7);\n  let worldN = quat_rotate(params.quat, localN);\n  let load = eval_contact_load(pen, r, params.contactStiffness);\n\n  var totalG = -load * worldN;\n  let muF = min(vp.y, params.pos.w);\n  if (muF > 0.0) {\n    let curSurfW = params.pos.xyz + quat_rotate(params.quat, bestLocalPt);\n    let prevSurfW = params.prevPos.xyz + quat_rotate(params.prevQuat, bestLocalPt);\n    let relW = (xWorld - posMass[i].xyz) - (curSurfW - prevSurfW);\n    totalG = totalG + friction_grad(relW, worldN, muF * load, params.frictionSmooth);\n  }\n\n  gradBuf[i] = vec4<f32>(gradBuf[i].xyz + totalG, 0.0);\n}\n", we = "// Stage 1 of NeDO GNN: Pin masking + overflow-safe per-group free-vertex RMS reduction.\n// Workgroup-reduced @workgroup_size(128) for BOTH peak/counts and sumSq (128x fewer global atomics!).\n// Storage buffers: 6 (<= 8 WebGPU baseline limit).\n//\n// groupStats layout (4 u32s per solver group g):\n//   [g*4 + 0] = bitcast<u32>(peak)   (atomicMax on non-negative f32)\n//   [g*4 + 1] = bitcast<u32>(sumSq)  (CAS atomicAddF32)\n//   [g*4 + 2] = freeCount            (atomicAdd)\n//   [g*4 + 3] = vertCount            (atomicAdd)\n//\n// groupRanges layout (1 vec4<u32> per solver group g):\n//   .x = startVert (64-vert aligned)\n//   .y = spanVerts (64-vert aligned)\n\nstruct NnReduceParams {\n  numVerts: u32,\n  numGroups: u32,\n  _pad0: u32,\n  _pad1: u32,\n}\n\nconst F32_TINY: f32 = 1.17549435e-38;\n\n@group(0) @binding(0) var<uniform> params: NnReduceParams;\n@group(0) @binding(1) var<storage, read> gradBuf: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read_write> rawGrad: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read_write> groupStats: array<atomic<u32>>;\n@group(0) @binding(5) var<storage, read_write> groupState: array<vec4<f32>>; // xyz = logScale, w = rms\n@group(0) @binding(6) var<storage, read> groupRanges: array<vec4<u32>>;\n\nvar<workgroup> smemF32: array<f32, 128>;\nvar<workgroup> smemFree: array<u32, 128>;\nvar<workgroup> smemVert: array<u32, 128>;\nvar<workgroup> smemGrp: array<u32, 128>;\n\nfn atomic_add_f32(idx: u32, delta: f32) {\n  if (delta == 0.0) { return; }\n  var oldBits = atomicLoad(&groupStats[idx]);\n  loop {\n    let nextBits = bitcast<u32>(bitcast<f32>(oldBits) + delta);\n    let res = atomicCompareExchangeWeak(&groupStats[idx], oldBits, nextBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\n@compute @workgroup_size(128)\nfn nn_reduce_peak(\n  @builtin(global_invocation_id) gid: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let i = gid.x;\n  let lane = lid.x;\n\n  var g = 0xffffffffu;\n  var pk = 0.0;\n  var isFree = 0u;\n  var isValid = 0u;\n  if (i < params.numVerts) {\n    let flags = bitcast<u32>(candPin[i].w);\n    if ((flags & 0x8000u) == 0u) {\n      isValid = 1u;\n      let isPinned = (flags & 1u) != 0u;\n      g = (flags >> 1u) & 0x3fffu;\n      if (isPinned) {\n        rawGrad[i] = vec4<f32>(0.0);\n      } else {\n        let gr = gradBuf[i].xyz;\n        let grFinite = (gr.x == gr.x) && (gr.y == gr.y) && (gr.z == gr.z)\n                    && (abs(gr.x) < 1e30) && (abs(gr.y) < 1e30) && (abs(gr.z) < 1e30);\n        if (grFinite) {\n          rawGrad[i] = vec4<f32>(gr, 0.0);\n          isFree = 1u;\n          pk = max(abs(gr.x), max(abs(gr.y), abs(gr.z)));\n        } else {\n          rawGrad[i] = vec4<f32>(0.0);\n        }\n      }\n    }\n  }\n\n  smemGrp[lane] = g;\n  workgroupBarrier();\n\n  let g0 = smemGrp[0];\n  let inG0 = (g0 != 0xffffffffu) && (g == g0);\n  smemF32[lane] = select(0.0, pk, inG0);\n  smemFree[lane] = select(0u, isFree, inG0);\n  smemVert[lane] = select(0u, isValid, inG0);\n  workgroupBarrier();\n\n  if (lane < 64u) {\n    smemF32[lane] = max(smemF32[lane], smemF32[lane + 64u]);\n    smemFree[lane] = smemFree[lane] + smemFree[lane + 64u];\n    smemVert[lane] = smemVert[lane] + smemVert[lane + 64u];\n  }\n  workgroupBarrier();\n  if (lane < 32u) {\n    smemF32[lane] = max(smemF32[lane], smemF32[lane + 32u]);\n    smemFree[lane] = smemFree[lane] + smemFree[lane + 32u];\n    smemVert[lane] = smemVert[lane] + smemVert[lane + 32u];\n  }\n  workgroupBarrier();\n  if (lane < 16u) {\n    smemF32[lane] = max(smemF32[lane], smemF32[lane + 16u]);\n    smemFree[lane] = smemFree[lane] + smemFree[lane + 16u];\n    smemVert[lane] = smemVert[lane] + smemVert[lane + 16u];\n  }\n  workgroupBarrier();\n  if (lane < 8u) {\n    smemF32[lane] = max(smemF32[lane], smemF32[lane + 8u]);\n    smemFree[lane] = smemFree[lane] + smemFree[lane + 8u];\n    smemVert[lane] = smemVert[lane] + smemVert[lane + 8u];\n  }\n  workgroupBarrier();\n  if (lane < 4u) {\n    smemF32[lane] = max(smemF32[lane], smemF32[lane + 4u]);\n    smemFree[lane] = smemFree[lane] + smemFree[lane + 4u];\n    smemVert[lane] = smemVert[lane] + smemVert[lane + 4u];\n  }\n  workgroupBarrier();\n  if (lane < 2u) {\n    smemF32[lane] = max(smemF32[lane], smemF32[lane + 2u]);\n    smemFree[lane] = smemFree[lane] + smemFree[lane + 2u];\n    smemVert[lane] = smemVert[lane] + smemVert[lane + 2u];\n  }\n  workgroupBarrier();\n\n  if (lane == 0u && g0 != 0xffffffffu) {\n    let maxPk = max(smemF32[0], smemF32[1]);\n    let totFree = smemFree[0] + smemFree[1];\n    let totVert = smemVert[0] + smemVert[1];\n    if (maxPk > 0.0) { atomicMax(&groupStats[g0 * 4u], bitcast<u32>(maxPk)); }\n    if (totFree > 0u) { atomicAdd(&groupStats[g0 * 4u + 2u], totFree); }\n    if (totVert > 0u) { atomicAdd(&groupStats[g0 * 4u + 3u], totVert); }\n  }\n  if (!inG0 && g != 0xffffffffu) {\n    atomicAdd(&groupStats[g * 4u + 3u], 1u);\n    if (isFree != 0u) {\n      atomicAdd(&groupStats[g * 4u + 2u], 1u);\n      if (pk > 0.0) { atomicMax(&groupStats[g * 4u], bitcast<u32>(pk)); }\n    }\n  }\n}\n\n@compute @workgroup_size(128)\nfn nn_reduce_sq(\n  @builtin(global_invocation_id) gid: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let i = gid.x;\n  let lane = lid.x;\n\n  var sq = 0.0;\n  var g = 0xffffffffu;\n  if (i < params.numVerts) {\n    let flags = bitcast<u32>(candPin[i].w);\n    if ((flags & 0x8000u) == 0u) {\n      let isPinned = (flags & 1u) != 0u;\n      g = (flags >> 1u) & 0x3fffu;\n      if (!isPinned) {\n        let pk = bitcast<f32>(atomicLoad(&groupStats[g * 4u]));\n        let denom = select(1.0, pk, pk > 0.0);\n        let s = rawGrad[i].xyz / denom;\n        sq = dot(s, s);\n      }\n    }\n  }\n  smemGrp[lane] = g;\n  workgroupBarrier();\n\n  let g0 = smemGrp[0];\n  let inG0 = (g0 != 0xffffffffu) && (g == g0);\n  smemF32[lane] = select(0.0, sq, inG0);\n  workgroupBarrier();\n\n  if (lane < 64u) { smemF32[lane] = smemF32[lane] + smemF32[lane + 64u]; }\n  workgroupBarrier();\n  if (lane < 32u) { smemF32[lane] = smemF32[lane] + smemF32[lane + 32u]; }\n  workgroupBarrier();\n  if (lane < 16u) { smemF32[lane] = smemF32[lane] + smemF32[lane + 16u]; }\n  workgroupBarrier();\n  if (lane < 8u) { smemF32[lane] = smemF32[lane] + smemF32[lane + 8u]; }\n  workgroupBarrier();\n  if (lane < 4u) { smemF32[lane] = smemF32[lane] + smemF32[lane + 4u]; }\n  workgroupBarrier();\n  if (lane < 2u) { smemF32[lane] = smemF32[lane] + smemF32[lane + 2u]; }\n  workgroupBarrier();\n\n  if (lane == 0u && g0 != 0xffffffffu) {\n    let tot = smemF32[0] + smemF32[1];\n    if (tot > 0.0) {\n      atomic_add_f32(g0 * 4u + 1u, tot);\n    }\n  }\n  if (!inG0 && g != 0xffffffffu && sq > 0.0) {\n    atomic_add_f32(g * 4u + 1u, sq);\n  }\n}\n\n@compute @workgroup_size(64)\nfn nn_reduce_finalize(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let g = gid.x;\n  if (g >= params.numGroups) { return; }\n\n  let vertCount = atomicLoad(&groupStats[g * 4u + 3u]);\n  if (vertCount == 0u) { return; }\n\n  let pk = bitcast<f32>(atomicLoad(&groupStats[g * 4u]));\n  let sumSq = bitcast<f32>(atomicLoad(&groupStats[g * 4u + 1u]));\n  let freeCount = atomicLoad(&groupStats[g * 4u + 2u]);\n  let count = max(f32(freeCount * 3u), 1.0);\n  let meanSq = max(sumSq / count, F32_TINY);\n  let rms = max(pk * sqrt(meanSq), F32_TINY);\n\n  let prev = groupState[g];\n  groupState[g] = vec4<f32>(prev.xyz, rms);\n}\n\n// Generalized per-group fused reduction (1 workgroup per solver group, arbitrary numGroups):\n// replaces nn_reduce_peak + nn_reduce_sq + nn_reduce_finalize (3 dispatches -> 1 dispatch)\n// with deterministic 256-lane tree reductions and zero atomics.\nvar<workgroup> smPerGrpF32: array<f32, 256>;\nvar<workgroup> smPerGrpFree: array<u32, 256>;\nvar<workgroup> smPerGrpVert: array<u32, 256>;\nvar<workgroup> smRngStart: u32;\nvar<workgroup> smRngSpan: u32;\nvar<workgroup> smPerGrpPeak: f32;\nvar<workgroup> smPerGrpTotFree: u32;\nvar<workgroup> smPerGrpTotVert: u32;\n\n@compute @workgroup_size(256)\nfn nn_reduce_per_group(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let g = wgId.x;\n  if (g >= params.numGroups) { return; }\n  let lane = lid.x;\n\n  if (lane == 0u) {\n    let rng = groupRanges[g];\n    smRngStart = rng.x;\n    smRngSpan = rng.y;\n  }\n  let startVert = workgroupUniformLoad(&smRngStart);\n  let spanVerts = workgroupUniformLoad(&smRngSpan);\n\n  // Pass 1: copy/mask rawGrad and accumulate per-lane peak, freeCount, vertCount\n  var myPk = 0.0;\n  var myFree = 0u;\n  var myVert = 0u;\n  for (var k = lane; k < spanVerts; k = k + 256u) {\n    let i = startVert + k;\n    let flags = bitcast<u32>(candPin[i].w);\n    if ((flags & 0x8000u) != 0u) { continue; }\n    myVert = myVert + 1u;\n    if ((flags & 1u) != 0u) {\n      rawGrad[i] = vec4<f32>(0.0);\n    } else {\n      let gr = gradBuf[i].xyz;\n      let grFinite = (gr.x == gr.x) && (gr.y == gr.y) && (gr.z == gr.z)\n                  && (abs(gr.x) < 1e30) && (abs(gr.y) < 1e30) && (abs(gr.z) < 1e30);\n      if (grFinite) {\n        rawGrad[i] = vec4<f32>(gr, 0.0);\n        myFree = myFree + 1u;\n        myPk = max(myPk, max(abs(gr.x), max(abs(gr.y), abs(gr.z))));\n      } else {\n        rawGrad[i] = vec4<f32>(0.0);\n      }\n    }\n  }\n\n  smPerGrpF32[lane] = myPk;\n  smPerGrpFree[lane] = myFree;\n  smPerGrpVert[lane] = myVert;\n  workgroupBarrier();\n\n  if (lane < 128u) {\n    smPerGrpF32[lane] = max(smPerGrpF32[lane], smPerGrpF32[lane + 128u]);\n    smPerGrpFree[lane] = smPerGrpFree[lane] + smPerGrpFree[lane + 128u];\n    smPerGrpVert[lane] = smPerGrpVert[lane] + smPerGrpVert[lane + 128u];\n  }\n  workgroupBarrier();\n  if (lane < 64u) {\n    smPerGrpF32[lane] = max(smPerGrpF32[lane], smPerGrpF32[lane + 64u]);\n    smPerGrpFree[lane] = smPerGrpFree[lane] + smPerGrpFree[lane + 64u];\n    smPerGrpVert[lane] = smPerGrpVert[lane] + smPerGrpVert[lane + 64u];\n  }\n  workgroupBarrier();\n  if (lane < 32u) {\n    smPerGrpF32[lane] = max(smPerGrpF32[lane], smPerGrpF32[lane + 32u]);\n    smPerGrpFree[lane] = smPerGrpFree[lane] + smPerGrpFree[lane + 32u];\n    smPerGrpVert[lane] = smPerGrpVert[lane] + smPerGrpVert[lane + 32u];\n  }\n  workgroupBarrier();\n  if (lane < 16u) {\n    smPerGrpF32[lane] = max(smPerGrpF32[lane], smPerGrpF32[lane + 16u]);\n    smPerGrpFree[lane] = smPerGrpFree[lane] + smPerGrpFree[lane + 16u];\n    smPerGrpVert[lane] = smPerGrpVert[lane] + smPerGrpVert[lane + 16u];\n  }\n  workgroupBarrier();\n  if (lane < 8u) {\n    smPerGrpF32[lane] = max(smPerGrpF32[lane], smPerGrpF32[lane + 8u]);\n    smPerGrpFree[lane] = smPerGrpFree[lane] + smPerGrpFree[lane + 8u];\n    smPerGrpVert[lane] = smPerGrpVert[lane] + smPerGrpVert[lane + 8u];\n  }\n  workgroupBarrier();\n  if (lane < 4u) {\n    smPerGrpF32[lane] = max(smPerGrpF32[lane], smPerGrpF32[lane + 4u]);\n    smPerGrpFree[lane] = smPerGrpFree[lane] + smPerGrpFree[lane + 4u];\n    smPerGrpVert[lane] = smPerGrpVert[lane] + smPerGrpVert[lane + 4u];\n  }\n  workgroupBarrier();\n  if (lane < 2u) {\n    smPerGrpF32[lane] = max(smPerGrpF32[lane], smPerGrpF32[lane + 2u]);\n    smPerGrpFree[lane] = smPerGrpFree[lane] + smPerGrpFree[lane + 2u];\n    smPerGrpVert[lane] = smPerGrpVert[lane] + smPerGrpVert[lane + 2u];\n  }\n  workgroupBarrier();\n\n  if (lane == 0u) {\n    let totVert = smPerGrpVert[0] + smPerGrpVert[1];\n    smPerGrpPeak = max(smPerGrpF32[0], smPerGrpF32[1]);\n    smPerGrpTotFree = smPerGrpFree[0] + smPerGrpFree[1];\n    smPerGrpTotVert = totVert;\n    atomicStore(&groupStats[g * 4u + 3u], totVert);\n  }\n  let totVertU = workgroupUniformLoad(&smPerGrpTotVert);\n  if (totVertU == 0u) { return; }\n\n  // Pass 2: overflow-safe peak-scaled sum of squares\n  let pk = smPerGrpPeak;\n  let denom = select(1.0, pk, pk > 0.0);\n  var mySq = 0.0;\n  for (var k = lane; k < spanVerts; k = k + 256u) {\n    let i = startVert + k;\n    let flags = bitcast<u32>(candPin[i].w);\n    if ((flags & 0x8001u) != 0u) { continue; }\n    let s = rawGrad[i].xyz / denom;\n    mySq = mySq + dot(s, s);\n  }\n\n  smPerGrpF32[lane] = mySq;\n  workgroupBarrier();\n  if (lane < 128u) { smPerGrpF32[lane] = smPerGrpF32[lane] + smPerGrpF32[lane + 128u]; }\n  workgroupBarrier();\n  if (lane < 64u) { smPerGrpF32[lane] = smPerGrpF32[lane] + smPerGrpF32[lane + 64u]; }\n  workgroupBarrier();\n  if (lane < 32u) { smPerGrpF32[lane] = smPerGrpF32[lane] + smPerGrpF32[lane + 32u]; }\n  workgroupBarrier();\n  if (lane < 16u) { smPerGrpF32[lane] = smPerGrpF32[lane] + smPerGrpF32[lane + 16u]; }\n  workgroupBarrier();\n  if (lane < 8u) { smPerGrpF32[lane] = smPerGrpF32[lane] + smPerGrpF32[lane + 8u]; }\n  workgroupBarrier();\n  if (lane < 4u) { smPerGrpF32[lane] = smPerGrpF32[lane] + smPerGrpF32[lane + 4u]; }\n  workgroupBarrier();\n  if (lane < 2u) { smPerGrpF32[lane] = smPerGrpF32[lane] + smPerGrpF32[lane + 2u]; }\n  workgroupBarrier();\n\n  if (lane == 0u) {\n    let sumSq = smPerGrpF32[0] + smPerGrpF32[1];\n    let count = max(f32(smPerGrpTotFree * 3u), 1.0);\n    let meanSq = max(sumSq / count, F32_TINY);\n    let rms = max(pk * sqrt(meanSq), F32_TINY);\n    let prev = groupState[g];\n    groupState[g] = vec4<f32>(prev.xyz, rms);\n  }\n}\n", Te = "// Stage 2 of NeDO GNN (2D register-tiled 4x8 GEMM, 32 vertices/workgroup, FP32):\n// 9D soft-clipped features -> input_encoder(9->96->96, SiLU) -> norm1 -> vec4-packed h0 & v.\n// @workgroup_size(12, 8) = 96 threads: tx=0..11 owns 2 vec4s (8 channels), ty=0..7 owns 4 vertices.\n// Shared memory: sFeat[32*9] (1.15 KB) + sA[32*4] (2 KB) + sW[16*25] padded (6.4 KB) = 9.55 KB <= 16 KB.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nstruct NnStageParams {\n  numVerts: u32,\n  numGroups: u32,\n  wgStride: u32,\n  poolBuckets: u32,\n}\n\nconst F32_TINY: f32 = 1.17549435e-38;\nconst LN_EPS: f32 = 1e-5;\n\n// Offsets in vec4<f32> units (element offset / 4):\nconst WV_ENC0_W: u32 = 0u;      // 0 / 4      (9 * 24)\nconst WV_ENC0_B: u32 = 216u;    // 864 / 4    (24)\nconst WV_ENC2_W: u32 = 240u;    // 960 / 4    (96 * 24)\nconst WV_ENC2_B: u32 = 2544u;   // 10176 / 4  (24)\nconst WV_NORM1_W: u32 = 2568u;  // 10272 / 4  (24)\nconst WV_NORM1_B: u32 = 2592u;  // 10368 / 4  (24)\n\n@group(0) @binding(0) var<uniform> params: NnStageParams;\n@group(0) @binding(1) var<storage, read> rawGrad: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> histGrad: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> histUpd: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> groupState: array<vec4<f32>>; // xyz=logScale, w=rms\n@group(0) @binding(6) var<storage, read> weights: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read_write> h0AndV: array<vec4<f32>>;\n\nvar<workgroup> sFeat: array<f32, 288>;    // 32 verts x 9 features (1152 B)\nvar<workgroup> sA: array<vec4<f32>, 128>; // 32 verts x 4 vec4s (BK=16, 2048 B)\nvar<workgroup> sW: array<vec4<f32>, 400>; // 16 K-rows x 25 vec4s padded (6400 B), reused for LN\nvar<workgroup> smSkip: u32;\n\nfn soft_clip(x: f32) -> f32 {\n  return 10.0 * tanh(clamp(x * 0.1, -20.0, 20.0));\n}\n\nfn silu4(x: vec4<f32>) -> vec4<f32> {\n  return x / (vec4<f32>(1.0) + exp(-clamp(x, vec4<f32>(-40.0), vec4<f32>(40.0))));\n}\n\nfn reduce_mean_12_x4(tx: u32, ty: u32, v: vec4<f32>) -> vec4<f32> {\n  let r = ty * 12u;\n  sW[r + tx] = v;\n  workgroupBarrier();\n  let sum = sW[r + 0u] + sW[r + 1u] + sW[r + 2u] + sW[r + 3u]\n          + sW[r + 4u] + sW[r + 5u] + sW[r + 6u] + sW[r + 7u]\n          + sW[r + 8u] + sW[r + 9u] + sW[r + 10u] + sW[r + 11u];\n  workgroupBarrier();\n  return sum * (1.0 / 96.0);\n}\n\n@compute @workgroup_size(12, 8)\nfn nn_encode(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let baseVid = (wgId.y * params.wgStride + wgId.x) * 32u;\n  if (baseVid >= params.numVerts) { return; }\n  let tx = lid.x; // 0..11 (2 vec4s = 8 channels)\n  let ty = lid.y; // 0..7  (4 verts)\n  let tid = ty * 12u + tx;\n  // Bodies are 64-vertex aligned, so bit 15 (isInactive) at baseVid is uniform across this 32-vert tile\n  if (tid == 0u) {\n    smSkip = bitcast<u32>(candPin[baseVid].w) & 0x8000u;\n  }\n  if (workgroupUniformLoad(&smSkip) != 0u) { return; }\n  let vBase = ty * 4u;\n  let vid0 = baseVid + vBase;\n  let c0 = tx * 2u;\n\n  // 1. Load 9D soft-clipped features for 32 vertices (first 32 threads load 1 vertex each!)\n  if (tid < 32u) {\n    let vid = baseVid + tid;\n    let fOff = tid * 9u;\n    var activeVert = false;\n    var flags = 0u;\n    if (vid < params.numVerts) {\n      flags = bitcast<u32>(candPin[vid].w);\n      activeVert = (flags & 0x8000u) == 0u;\n    }\n    if (activeVert) {\n      let isPinned = (flags & 1u) != 0u;\n      let g = (flags >> 1u) & 0x3fffu;\n      let gs = groupState[g];\n      let invRms = 1.0 / gs.w;\n      let rg = rawGrad[vid].xyz;\n      let hg = select(histGrad[vid].xyz, vec3<f32>(0.0), isPinned);\n      let hu = select(histUpd[vid].xyz, vec3<f32>(0.0), isPinned);\n      let s0 = max(exp(gs.x), F32_TINY);\n      let s1 = max(exp(gs.y), F32_TINY);\n      let s2 = max(exp(gs.z), F32_TINY);\n      sFeat[fOff + 0u] = soft_clip(rg.x * invRms);\n      sFeat[fOff + 1u] = soft_clip(rg.y * invRms);\n      sFeat[fOff + 2u] = soft_clip(rg.z * invRms);\n      sFeat[fOff + 3u] = soft_clip(hg.x * invRms);\n      sFeat[fOff + 4u] = soft_clip(hg.y * invRms);\n      sFeat[fOff + 5u] = soft_clip(hg.z * invRms);\n      sFeat[fOff + 6u] = soft_clip(hu.x / s0);\n      sFeat[fOff + 7u] = soft_clip(hu.y / s1);\n      sFeat[fOff + 8u] = soft_clip(hu.z / s2);\n    } else {\n      for (var k = 0u; k < 9u; k = k + 1u) { sFeat[fOff + k] = 0.0; }\n    }\n  }\n  // Cooperatively load W_ENC0_W (9 * 24 = 216 vec4s) into sW with 96 threads!\n  {\n    let r0 = tid / 24u; let col0 = tid % 24u;\n    sW[r0 * 25u + col0] = weights[WV_ENC0_W + tid];\n    let i1 = tid + 96u;\n    sW[(i1 / 24u) * 25u + (i1 % 24u)] = weights[WV_ENC0_W + i1];\n    if (tid < 24u) {\n      sW[8u * 25u + tid] = weights[WV_ENC0_W + 192u + tid];\n    }\n  }\n  workgroupBarrier();\n\n  // 2. input_encoder.0: Linear(9 -> 96) + SiLU\n  let b0A = weights[WV_ENC0_B + c0];\n  let b0B = weights[WV_ENC0_B + c0 + 1u];\n  var eA0 = b0A; var eB0 = b0B;\n  var eA1 = b0A; var eB1 = b0B;\n  var eA2 = b0A; var eB2 = b0B;\n  var eA3 = b0A; var eB3 = b0B;\n  let f0 = (vBase + 0u) * 9u;\n  let f1 = (vBase + 1u) * 9u;\n  let f2 = (vBase + 2u) * 9u;\n  let f3 = (vBase + 3u) * 9u;\n  for (var k = 0u; k < 9u; k = k + 1u) {\n    let wA = sW[k * 25u + c0];\n    let wB = sW[k * 25u + c0 + 1u];\n    let x0 = vec4<f32>(sFeat[f0 + k]);\n    let x1 = vec4<f32>(sFeat[f1 + k]);\n    let x2 = vec4<f32>(sFeat[f2 + k]);\n    let x3 = vec4<f32>(sFeat[f3 + k]);\n    eA0 = fma(x0, wA, eA0); eB0 = fma(x0, wB, eB0);\n    eA1 = fma(x1, wA, eA1); eB1 = fma(x1, wB, eB1);\n    eA2 = fma(x2, wA, eA2); eB2 = fma(x2, wB, eB2);\n    eA3 = fma(x3, wA, eA3); eB3 = fma(x3, wB, eB3);\n  }\n  eA0 = silu4(eA0); eB0 = silu4(eB0);\n  eA1 = silu4(eA1); eB1 = silu4(eB1);\n  eA2 = silu4(eA2); eB2 = silu4(eB2);\n  eA3 = silu4(eA3); eB3 = silu4(eB3);\n  workgroupBarrier();\n\n  // 3. input_encoder.2: Linear(96 -> 96) -> h0 (2D-tiled 4x8 GEMM, BK=16)\n  let b2A = weights[WV_ENC2_B + c0];\n  let b2B = weights[WV_ENC2_B + c0 + 1u];\n  var hA0 = b2A; var hB0 = b2B;\n  var hA1 = b2A; var hB1 = b2B;\n  var hA2 = b2A; var hB2 = b2B;\n  var hA3 = b2A; var hB3 = b2B;\n\n  let row0 = tid / 24u; let col0 = tid % 24u;\n  let dst0 = row0 * 25u + col0;\n  let dst1 = (row0 + 4u) * 25u + col0;\n  let dst2 = (row0 + 8u) * 25u + col0;\n  let dst3 = (row0 + 12u) * 25u + col0;\n\n  for (var kb = 0u; kb < 6u; kb = kb + 1u) {\n    if (tx >= kb * 2u && tx < kb * 2u + 2u) {\n      let col = (tx - kb * 2u) * 2u;\n      sA[(vBase + 0u) * 4u + col] = eA0; sA[(vBase + 0u) * 4u + col + 1u] = eB0;\n      sA[(vBase + 1u) * 4u + col] = eA1; sA[(vBase + 1u) * 4u + col + 1u] = eB1;\n      sA[(vBase + 2u) * 4u + col] = eA2; sA[(vBase + 2u) * 4u + col + 1u] = eB2;\n      sA[(vBase + 3u) * 4u + col] = eA3; sA[(vBase + 3u) * 4u + col + 1u] = eB3;\n    }\n    let wOff = WV_ENC2_W + kb * 384u + tid;\n    sW[dst0] = weights[wOff + 0u];\n    sW[dst1] = weights[wOff + 96u];\n    sW[dst2] = weights[wOff + 192u];\n    sW[dst3] = weights[wOff + 288u];\n    workgroupBarrier();\n\n    for (var col = 0u; col < 4u; col = col + 1u) {\n      let x0 = sA[(vBase + 0u) * 4u + col];\n      let x1 = sA[(vBase + 1u) * 4u + col];\n      let x2 = sA[(vBase + 2u) * 4u + col];\n      let x3 = sA[(vBase + 3u) * 4u + col];\n      let kr = col * 4u;\n      {\n        let wA = sW[(kr + 0u) * 25u + c0]; let wB = sW[(kr + 0u) * 25u + c0 + 1u];\n        hA0 = fma(vec4<f32>(x0.x), wA, hA0); hB0 = fma(vec4<f32>(x0.x), wB, hB0);\n        hA1 = fma(vec4<f32>(x1.x), wA, hA1); hB1 = fma(vec4<f32>(x1.x), wB, hB1);\n        hA2 = fma(vec4<f32>(x2.x), wA, hA2); hB2 = fma(vec4<f32>(x2.x), wB, hB2);\n        hA3 = fma(vec4<f32>(x3.x), wA, hA3); hB3 = fma(vec4<f32>(x3.x), wB, hB3);\n      }\n      {\n        let wA = sW[(kr + 1u) * 25u + c0]; let wB = sW[(kr + 1u) * 25u + c0 + 1u];\n        hA0 = fma(vec4<f32>(x0.y), wA, hA0); hB0 = fma(vec4<f32>(x0.y), wB, hB0);\n        hA1 = fma(vec4<f32>(x1.y), wA, hA1); hB1 = fma(vec4<f32>(x1.y), wB, hB1);\n        hA2 = fma(vec4<f32>(x2.y), wA, hA2); hB2 = fma(vec4<f32>(x2.y), wB, hB2);\n        hA3 = fma(vec4<f32>(x3.y), wA, hA3); hB3 = fma(vec4<f32>(x3.y), wB, hB3);\n      }\n      {\n        let wA = sW[(kr + 2u) * 25u + c0]; let wB = sW[(kr + 2u) * 25u + c0 + 1u];\n        hA0 = fma(vec4<f32>(x0.z), wA, hA0); hB0 = fma(vec4<f32>(x0.z), wB, hB0);\n        hA1 = fma(vec4<f32>(x1.z), wA, hA1); hB1 = fma(vec4<f32>(x1.z), wB, hB1);\n        hA2 = fma(vec4<f32>(x2.z), wA, hA2); hB2 = fma(vec4<f32>(x2.z), wB, hB2);\n        hA3 = fma(vec4<f32>(x3.z), wA, hA3); hB3 = fma(vec4<f32>(x3.z), wB, hB3);\n      }\n      {\n        let wA = sW[(kr + 3u) * 25u + c0]; let wB = sW[(kr + 3u) * 25u + c0 + 1u];\n        hA0 = fma(vec4<f32>(x0.w), wA, hA0); hB0 = fma(vec4<f32>(x0.w), wB, hB0);\n        hA1 = fma(vec4<f32>(x1.w), wA, hA1); hB1 = fma(vec4<f32>(x1.w), wB, hB1);\n        hA2 = fma(vec4<f32>(x2.w), wA, hA2); hB2 = fma(vec4<f32>(x2.w), wB, hB2);\n        hA3 = fma(vec4<f32>(x3.w), wA, hA3); hB3 = fma(vec4<f32>(x3.w), wB, hB3);\n      }\n    }\n    workgroupBarrier();\n  }\n\n  // 4. blocks.0.norm1: LayerNorm(h0) -> v\n  let ones = vec4<f32>(1.0);\n  let mean = reduce_mean_12_x4(tx, ty, vec4<f32>(\n    dot(hA0 + hB0, ones), dot(hA1 + hB1, ones), dot(hA2 + hB2, ones), dot(hA3 + hB3, ones),\n  ));\n  let dA0 = hA0 - mean.x; let dB0 = hB0 - mean.x;\n  let dA1 = hA1 - mean.y; let dB1 = hB1 - mean.y;\n  let dA2 = hA2 - mean.z; let dB2 = hB2 - mean.z;\n  let dA3 = hA3 - mean.w; let dB3 = hB3 - mean.w;\n  let variance = reduce_mean_12_x4(tx, ty, vec4<f32>(\n    dot(dA0, dA0) + dot(dB0, dB0), dot(dA1, dA1) + dot(dB1, dB1),\n    dot(dA2, dA2) + dot(dB2, dB2), dot(dA3, dA3) + dot(dB3, dB3),\n  ));\n  let inv = inverseSqrt(variance + vec4<f32>(LN_EPS));\n  let nwA = weights[WV_NORM1_W + c0]; let nbA = weights[WV_NORM1_B + c0];\n  let nwB = weights[WV_NORM1_W + c0 + 1u]; let nbB = weights[WV_NORM1_B + c0 + 1u];\n\n  let vBufBase = params.numVerts * 24u;\n  if (vid0 + 0u < params.numVerts) {\n    let o = (vid0 + 0u) * 24u + c0;\n    h0AndV[o] = hA0; h0AndV[o + 1u] = hB0;\n    h0AndV[vBufBase + o] = dA0 * inv.x * nwA + nbA;\n    h0AndV[vBufBase + o + 1u] = dB0 * inv.x * nwB + nbB;\n  }\n  if (vid0 + 1u < params.numVerts) {\n    let o = (vid0 + 1u) * 24u + c0;\n    h0AndV[o] = hA1; h0AndV[o + 1u] = hB1;\n    h0AndV[vBufBase + o] = dA1 * inv.y * nwA + nbA;\n    h0AndV[vBufBase + o + 1u] = dB1 * inv.y * nwB + nbB;\n  }\n  if (vid0 + 2u < params.numVerts) {\n    let o = (vid0 + 2u) * 24u + c0;\n    h0AndV[o] = hA2; h0AndV[o + 1u] = hB2;\n    h0AndV[vBufBase + o] = dA2 * inv.z * nwA + nbA;\n    h0AndV[vBufBase + o + 1u] = dB2 * inv.z * nwB + nbB;\n  }\n  if (vid0 + 3u < params.numVerts) {\n    let o = (vid0 + 3u) * 24u + c0;\n    h0AndV[o] = hA3; h0AndV[o + 1u] = hB3;\n    h0AndV[vBufBase + o] = dA3 * inv.w * nwA + nbA;\n    h0AndV[vBufBase + o + 1u] = dB3 * inv.w * nwB + nbB;\n  }\n}\n", Ee = "// FP16-accelerated 2D register-tiled 2x12 double-buffered Stage 2 (nn_encode) when `shader-f16` is supported.\n// @workgroup_size(8, 16) = 128 threads, 32 vertices/workgroup (2x workgroup occupancy, half live registers).\n// Input feature extraction, SiLU, and LayerNorm stats stay strictly in FP32; hidden linear\n// weights and activations use f16 for 2x bandwidth + 2x ALU throughput.\n// Shared memory: sFeat[32*9] (1.15 KB) + sA[2*96] f16 (1.5 KB) + sW[2*300] f16 (4.8 KB)\n//              + sRed[128] vec2<f32> (1.0 KB) = 8.5 KB <= 16 KB baseline!\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nenable f16;\n\nstruct NnStageParams {\n  numVerts: u32,\n  numGroups: u32,\n  wgStride: u32,\n  poolBuckets: u32,\n}\n\nconst F32_TINY: f32 = 1.17549435e-38;\nconst LN_EPS: f32 = 1e-5;\n\nconst WV_ENC0_W: u32 = 0u;\nconst WV_ENC0_B: u32 = 216u;\nconst WV_ENC2_W: u32 = 240u;\nconst WV_ENC2_B: u32 = 2544u;\nconst WV_NORM1_W: u32 = 2568u;\nconst WV_NORM1_B: u32 = 2592u;\n\n@group(0) @binding(0) var<uniform> params: NnStageParams;\n@group(0) @binding(1) var<storage, read> rawGrad: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> histGrad: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> histUpd: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> groupState: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read> weights: array<vec4<f16>>;\n@group(0) @binding(7) var<storage, read_write> h0AndV: array<vec4<f16>>;\n\nvar<workgroup> sFeat: array<f32, 288>;      // 32 verts x 9 features (1152 B)\nvar<workgroup> sA: array<vec4<f16>, 192>;   // double-buffered 2 x (32 verts x 3 vec4<f16>) (1536 B)\nvar<workgroup> sW: array<vec4<f16>, 600>;   // double-buffered 2 x (12 K-rows x 25 vec4<f16>) (4800 B)\nvar<workgroup> sRed: array<vec2<f32>, 128>; // 16 ty x 8 tx (1024 B)\nvar<workgroup> smSkip: u32;\n\nfn soft_clip(x: f32) -> f32 {\n  return 10.0 * tanh(clamp(x * 0.1, -20.0, 20.0));\n}\n\nfn silu4(x: vec4<f32>) -> vec4<f32> {\n  return x / (vec4<f32>(1.0) + exp(-clamp(x, vec4<f32>(-40.0), vec4<f32>(40.0))));\n}\n\nfn reduce_mean_8_x2(tx: u32, ty: u32, v: vec2<f32>) -> vec2<f32> {\n  let r = ty * 8u;\n  sRed[r + tx] = v;\n  workgroupBarrier();\n  let sum = sRed[r] + sRed[r + 1u] + sRed[r + 2u] + sRed[r + 3u]\n          + sRed[r + 4u] + sRed[r + 5u] + sRed[r + 6u] + sRed[r + 7u];\n  workgroupBarrier();\n  return sum * (1.0 / 96.0);\n}\n\n@compute @workgroup_size(8, 16)\nfn nn_encode(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let baseVid = (wgId.y * params.wgStride + wgId.x) * 32u;\n  if (baseVid >= params.numVerts) { return; }\n  let tx = lid.x; // 0..7  (3 vec4s = 12 channels)\n  let ty = lid.y; // 0..15 (2 verts)\n  let tid = ty * 8u + tx;\n  // Bodies are 64-vertex aligned (divisible by 32), so bit 15 (isInactive) at baseVid is uniform across this tile\n  if (tid == 0u) {\n    smSkip = bitcast<u32>(candPin[baseVid].w) & 0x8000u;\n  }\n  if (workgroupUniformLoad(&smSkip) != 0u) { return; }\n  let vBase = ty * 2u;\n  let vid0 = baseVid + vBase;\n  let c0 = tx * 3u;\n\n  // 1. Load 9D soft-clipped features for 32 vertices\n  if (tid < 32u) {\n    let vid = baseVid + tid;\n    let fOff = tid * 9u;\n    var activeVert = false;\n    var flags = 0u;\n    if (vid < params.numVerts) {\n      flags = bitcast<u32>(candPin[vid].w);\n      activeVert = (flags & 0x8000u) == 0u;\n    }\n    if (activeVert) {\n      let isPinned = (flags & 1u) != 0u;\n      let g = (flags >> 1u) & 0x3fffu;\n      let gs = groupState[g];\n      let invRms = 1.0 / gs.w;\n      let rg = rawGrad[vid].xyz;\n      let hg = select(histGrad[vid].xyz, vec3<f32>(0.0), isPinned);\n      let hu = select(histUpd[vid].xyz, vec3<f32>(0.0), isPinned);\n      let s0 = max(exp(gs.x), F32_TINY);\n      let s1 = max(exp(gs.y), F32_TINY);\n      let s2 = max(exp(gs.z), F32_TINY);\n      sFeat[fOff + 0u] = soft_clip(rg.x * invRms);\n      sFeat[fOff + 1u] = soft_clip(rg.y * invRms);\n      sFeat[fOff + 2u] = soft_clip(rg.z * invRms);\n      sFeat[fOff + 3u] = soft_clip(hg.x * invRms);\n      sFeat[fOff + 4u] = soft_clip(hg.y * invRms);\n      sFeat[fOff + 5u] = soft_clip(hg.z * invRms);\n      sFeat[fOff + 6u] = soft_clip(hu.x / s0);\n      sFeat[fOff + 7u] = soft_clip(hu.y / s1);\n      sFeat[fOff + 8u] = soft_clip(hu.z / s2);\n    } else {\n      for (var k = 0u; k < 9u; k = k + 1u) { sFeat[fOff + k] = 0.0; }\n    }\n  }\n  // Cooperatively load W_ENC0_W (9 * 24 = 216 vec4<f16>) into sW slot 0\n  {\n    sW[(tid / 24u) * 25u + (tid % 24u)] = weights[WV_ENC0_W + tid];\n    if (tid < 88u) {\n      let i1 = tid + 128u;\n      sW[(i1 / 24u) * 25u + (i1 % 24u)] = weights[WV_ENC0_W + i1];\n    }\n  }\n  workgroupBarrier();\n\n  // 2. input_encoder.0: Linear(9 -> 96) in FP32 + SiLU -> f16\n  let b0A = vec4<f32>(weights[WV_ENC0_B + c0]);\n  let b0B = vec4<f32>(weights[WV_ENC0_B + c0 + 1u]);\n  let b0C = vec4<f32>(weights[WV_ENC0_B + c0 + 2u]);\n  var tA0 = b0A; var tB0 = b0B; var tC0 = b0C;\n  var tA1 = b0A; var tB1 = b0B; var tC1 = b0C;\n  let f0 = (vBase + 0u) * 9u;\n  let f1 = (vBase + 1u) * 9u;\n  for (var k = 0u; k < 9u; k = k + 1u) {\n    let wA = vec4<f32>(sW[k * 25u + c0]);\n    let wB = vec4<f32>(sW[k * 25u + c0 + 1u]);\n    let wC = vec4<f32>(sW[k * 25u + c0 + 2u]);\n    let x0 = vec4<f32>(sFeat[f0 + k]);\n    let x1 = vec4<f32>(sFeat[f1 + k]);\n    tA0 = fma(x0, wA, tA0); tB0 = fma(x0, wB, tB0); tC0 = fma(x0, wC, tC0);\n    tA1 = fma(x1, wA, tA1); tB1 = fma(x1, wB, tB1); tC1 = fma(x1, wC, tC1);\n  }\n  let eA0 = vec4<f16>(silu4(tA0)); let eB0 = vec4<f16>(silu4(tB0)); let eC0 = vec4<f16>(silu4(tC0));\n  let eA1 = vec4<f16>(silu4(tA1)); let eB1 = vec4<f16>(silu4(tB1)); let eC1 = vec4<f16>(silu4(tC1));\n  workgroupBarrier();\n\n  // 3. input_encoder.2: Linear(96 -> 96) -> h0 (2D-tiled 2x12 double-buffered f16 GEMM, BK=12)\n  let b2A = weights[WV_ENC2_B + c0];\n  let b2B = weights[WV_ENC2_B + c0 + 1u];\n  let b2C = weights[WV_ENC2_B + c0 + 2u];\n  var mA0 = b2A; var mB0 = b2B; var mC0 = b2C;\n  var mA1 = b2A; var mB1 = b2B; var mC1 = b2C;\n\n  let dst0 = (tid / 24u) * 25u + (tid % 24u);\n  let i1 = tid + 128u;\n  let dst1 = (i1 / 24u) * 25u + (i1 % 24u);\n  let i2 = tid + 256u;\n  let dst2 = (i2 / 24u) * 25u + (i2 % 24u);\n\n  for (var kb = 0u; kb < 8u; kb = kb + 1u) {\n    let buf = kb & 1u;\n    let aOff = buf * 96u;\n    let wSlot = buf * 300u;\n    if (tx == kb) {\n      sA[aOff + (vBase + 0u) * 3u + 0u] = eA0; sA[aOff + (vBase + 0u) * 3u + 1u] = eB0; sA[aOff + (vBase + 0u) * 3u + 2u] = eC0;\n      sA[aOff + (vBase + 1u) * 3u + 0u] = eA1; sA[aOff + (vBase + 1u) * 3u + 1u] = eB1; sA[aOff + (vBase + 1u) * 3u + 2u] = eC1;\n    }\n    let wOff = WV_ENC2_W + kb * 288u;\n    sW[wSlot + dst0] = weights[wOff + tid];\n    sW[wSlot + dst1] = weights[wOff + i1];\n    if (tid < 32u) { sW[wSlot + dst2] = weights[wOff + i2]; }\n    workgroupBarrier();\n\n    for (var col = 0u; col < 3u; col = col + 1u) {\n      let x0 = sA[aOff + (vBase + 0u) * 3u + col];\n      let x1 = sA[aOff + (vBase + 1u) * 3u + col];\n      let kr = col * 4u;\n      {\n        let wA = sW[wSlot + (kr + 0u) * 25u + c0]; let wB = sW[wSlot + (kr + 0u) * 25u + c0 + 1u]; let wC = sW[wSlot + (kr + 0u) * 25u + c0 + 2u];\n        mA0 = fma(vec4<f16>(x0.x), wA, mA0); mB0 = fma(vec4<f16>(x0.x), wB, mB0); mC0 = fma(vec4<f16>(x0.x), wC, mC0);\n        mA1 = fma(vec4<f16>(x1.x), wA, mA1); mB1 = fma(vec4<f16>(x1.x), wB, mB1); mC1 = fma(vec4<f16>(x1.x), wC, mC1);\n      }\n      {\n        let wA = sW[wSlot + (kr + 1u) * 25u + c0]; let wB = sW[wSlot + (kr + 1u) * 25u + c0 + 1u]; let wC = sW[wSlot + (kr + 1u) * 25u + c0 + 2u];\n        mA0 = fma(vec4<f16>(x0.y), wA, mA0); mB0 = fma(vec4<f16>(x0.y), wB, mB0); mC0 = fma(vec4<f16>(x0.y), wC, mC0);\n        mA1 = fma(vec4<f16>(x1.y), wA, mA1); mB1 = fma(vec4<f16>(x1.y), wB, mB1); mC1 = fma(vec4<f16>(x1.y), wC, mC1);\n      }\n      {\n        let wA = sW[wSlot + (kr + 2u) * 25u + c0]; let wB = sW[wSlot + (kr + 2u) * 25u + c0 + 1u]; let wC = sW[wSlot + (kr + 2u) * 25u + c0 + 2u];\n        mA0 = fma(vec4<f16>(x0.z), wA, mA0); mB0 = fma(vec4<f16>(x0.z), wB, mB0); mC0 = fma(vec4<f16>(x0.z), wC, mC0);\n        mA1 = fma(vec4<f16>(x1.z), wA, mA1); mB1 = fma(vec4<f16>(x1.z), wB, mB1); mC1 = fma(vec4<f16>(x1.z), wC, mC1);\n      }\n      {\n        let wA = sW[wSlot + (kr + 3u) * 25u + c0]; let wB = sW[wSlot + (kr + 3u) * 25u + c0 + 1u]; let wC = sW[wSlot + (kr + 3u) * 25u + c0 + 2u];\n        mA0 = fma(vec4<f16>(x0.w), wA, mA0); mB0 = fma(vec4<f16>(x0.w), wB, mB0); mC0 = fma(vec4<f16>(x0.w), wC, mC0);\n        mA1 = fma(vec4<f16>(x1.w), wA, mA1); mB1 = fma(vec4<f16>(x1.w), wB, mB1); mC1 = fma(vec4<f16>(x1.w), wC, mC1);\n      }\n    }\n  }\n  workgroupBarrier();\n\n  // 4. blocks.0.norm1: LayerNorm(h0) strictly in FP32 -> store h0 & v as vec4<f16>\n  let hA0 = vec4<f32>(mA0); let hB0 = vec4<f32>(mB0); let hC0 = vec4<f32>(mC0);\n  let hA1 = vec4<f32>(mA1); let hB1 = vec4<f32>(mB1); let hC1 = vec4<f32>(mC1);\n\n  let ones = vec4<f32>(1.0);\n  let mean = reduce_mean_8_x2(tx, ty, vec2<f32>(\n    dot(hA0 + hB0 + hC0, ones),\n    dot(hA1 + hB1 + hC1, ones),\n  ));\n  let dA0 = hA0 - mean.x; let dB0 = hB0 - mean.x; let dC0 = hC0 - mean.x;\n  let dA1 = hA1 - mean.y; let dB1 = hB1 - mean.y; let dC1 = hC1 - mean.y;\n  let variance = reduce_mean_8_x2(tx, ty, vec2<f32>(\n    dot(dA0, dA0) + dot(dB0, dB0) + dot(dC0, dC0),\n    dot(dA1, dA1) + dot(dB1, dB1) + dot(dC1, dC1),\n  ));\n  let inv = inverseSqrt(variance + vec2<f32>(LN_EPS));\n  let nwA = vec4<f32>(weights[WV_NORM1_W + c0]); let nbA = vec4<f32>(weights[WV_NORM1_B + c0]);\n  let nwB = vec4<f32>(weights[WV_NORM1_W + c0 + 1u]); let nbB = vec4<f32>(weights[WV_NORM1_B + c0 + 1u]);\n  let nwC = vec4<f32>(weights[WV_NORM1_W + c0 + 2u]); let nbC = vec4<f32>(weights[WV_NORM1_B + c0 + 2u]);\n\n  let vBufBase = params.numVerts * 24u;\n  if (vid0 + 0u < params.numVerts) {\n    let o = (vid0 + 0u) * 24u + c0;\n    h0AndV[o] = mA0; h0AndV[o + 1u] = mB0; h0AndV[o + 2u] = mC0;\n    h0AndV[vBufBase + o] = vec4<f16>(dA0 * inv.x * nwA + nbA);\n    h0AndV[vBufBase + o + 1u] = vec4<f16>(dB0 * inv.x * nwB + nbB);\n    h0AndV[vBufBase + o + 2u] = vec4<f16>(dC0 * inv.x * nwC + nbC);\n  }\n  if (vid0 + 1u < params.numVerts) {\n    let o = (vid0 + 1u) * 24u + c0;\n    h0AndV[o] = mA1; h0AndV[o + 1u] = mB1; h0AndV[o + 2u] = mC1;\n    h0AndV[vBufBase + o] = vec4<f16>(dA1 * inv.y * nwA + nbA);\n    h0AndV[vBufBase + o + 1u] = vec4<f16>(dB1 * inv.y * nwB + nbB);\n    h0AndV[vBufBase + o + 2u] = vec4<f16>(dC1 * inv.y * nwC + nbC);\n  }\n}\n", De = "// Stage 3 of NeDO GNN (2D register-tiled 4x8 GEMM, 32 vertices/workgroup, FP32):\n// Neighbor mean + MeanGraphBlock(96->384->96 GELU) + output_norm + direction_head(96->96->3, tanh)\n// + coalesced striped group pool (1 atomic per 32 vertices).\n// @workgroup_size(12, 8) = 96 threads: tx=0..11 owns 2 vec4s (8 channels), ty=0..7 owns 4 vertices.\n// Shared memory: sA[32*4] (2 KB) + sW[16*25] padded (6.4 KB) = 8.4 KB <= 16 KB baseline!\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nstruct NnStageParams {\n  numVerts: u32,\n  numGroups: u32,\n  wgStride: u32,\n  poolBuckets: u32,\n}\n\nconst LN_EPS: f32 = 1e-5;\nconst INV_SQRT2: f32 = 0.7071067811865475;\n\n// Offsets in vec4<f32> units (element offset / 4):\nconst WV_PROJ_W: u32 = 2616u;    // 10464 / 4\nconst WV_PROJ_B: u32 = 4920u;    // 19680 / 4\nconst WV_NORM2_W: u32 = 4944u;   // 19776 / 4\nconst WV_NORM2_B: u32 = 4968u;   // 19872 / 4\nconst WV_MLP0_W: u32 = 4992u;    // 19968 / 4 (4 contiguous [96, 96] slices!)\nconst WV_MLP0_B: u32 = 14208u;   // 56832 / 4\nconst WV_MLP2_W: u32 = 14304u;   // 57216 / 4 (4 contiguous [96, 96] slices!)\nconst WV_MLP2_B: u32 = 23520u;   // 94080 / 4\nconst WV_OUTNORM_W: u32 = 23544u;// 94176 / 4\nconst WV_OUTNORM_B: u32 = 23568u;// 94272 / 4\nconst WV_DIR0_W: u32 = 23592u;   // 94368 / 4\nconst WV_DIR0_B: u32 = 25896u;   // 103584 / 4\nconst WV_DIR2_W: u32 = 25920u;   // 103680 / 4 ([96, 4] padded)\nconst WV_DIR2_B: u32 = 26016u;   // 104064 / 4 ([4] padded)\n\n@group(0) @binding(0) var<uniform> params: NnStageParams;\n@group(0) @binding(1) var<storage, read> h0AndV: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> graphRowPtr: array<u32>;\n@group(0) @binding(3) var<storage, read> graphColIdx: array<u32>;\n@group(0) @binding(4) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> weights: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read_write> direction: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read_write> poolBuckets: array<atomic<u32>>;\n\nvar<workgroup> sA: array<vec4<f32>, 128>; // 32 verts x 4 vec4s (BK=16, 2048 B)\nvar<workgroup> sW: array<vec4<f32>, 400>; // 16 K-rows x 25 vec4s padded (6400 B), reused for LN/pool/dir2\nvar<workgroup> smSkip: u32;\n\nfn silu4(x: vec4<f32>) -> vec4<f32> {\n  return x / (vec4<f32>(1.0) + exp(-clamp(x, vec4<f32>(-40.0), vec4<f32>(40.0))));\n}\n\nfn erf_approx4(x: vec4<f32>) -> vec4<f32> {\n  let signVal = select(vec4<f32>(1.0), vec4<f32>(-1.0), x < vec4<f32>(0.0));\n  let ax = abs(x);\n  let t = vec4<f32>(1.0) / (vec4<f32>(1.0) + 0.3275911 * ax);\n  let poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;\n  return signVal * (vec4<f32>(1.0) - poly * exp(-ax * ax));\n}\n\nfn gelu_exact4(x: vec4<f32>) -> vec4<f32> {\n  return 0.5 * x * (vec4<f32>(1.0) + erf_approx4(x * INV_SQRT2));\n}\n\nfn atomic_add_pool(idx: u32, delta: f32) {\n  if (delta == 0.0) { return; }\n  var oldBits = atomicLoad(&poolBuckets[idx]);\n  loop {\n    let nextBits = bitcast<u32>(bitcast<f32>(oldBits) + delta);\n    let res = atomicCompareExchangeWeak(&poolBuckets[idx], oldBits, nextBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nstruct M4x8 {\n  a0: vec4<f32>, b0: vec4<f32>,\n  a1: vec4<f32>, b1: vec4<f32>,\n  a2: vec4<f32>, b2: vec4<f32>,\n  a3: vec4<f32>, b3: vec4<f32>,\n}\n\nfn agg_nbr8(vid: u32, c0: u32, vBase: u32) -> array<vec4<f32>, 2> {\n  if (vid >= params.numVerts) { return array<vec4<f32>, 2>(vec4<f32>(0.0), vec4<f32>(0.0)); }\n  let rStart = graphRowPtr[vid];\n  let rEnd = graphRowPtr[vid + 1u];\n  let invDeg = 1.0 / f32(max(rEnd - rStart, 1u));\n  var s0 = vec4<f32>(0.0);\n  var s1 = vec4<f32>(0.0);\n  for (var e = rStart; e < rEnd; e = e + 1u) {\n    let off = vBase + graphColIdx[e] * 24u + c0;\n    s0 = s0 + h0AndV[off];\n    s1 = s1 + h0AndV[off + 1u];\n  }\n  return array<vec4<f32>, 2>(s0 * invDeg, s1 * invDeg);\n}\n\nfn reduce_mean_12_x4(tx: u32, ty: u32, v: vec4<f32>) -> vec4<f32> {\n  let r = ty * 12u;\n  sW[r + tx] = v;\n  workgroupBarrier();\n  let sum = sW[r + 0u] + sW[r + 1u] + sW[r + 2u] + sW[r + 3u]\n          + sW[r + 4u] + sW[r + 5u] + sW[r + 6u] + sW[r + 7u]\n          + sW[r + 8u] + sW[r + 9u] + sW[r + 10u] + sW[r + 11u];\n  workgroupBarrier();\n  return sum * (1.0 / 96.0);\n}\n\nfn gemm_96x96(tx: u32, ty: u32, tid: u32, wVecBase: u32, inp: M4x8, init: M4x8) -> M4x8 {\n  var a0 = init.a0; var b0 = init.b0;\n  var a1 = init.a1; var b1 = init.b1;\n  var a2 = init.a2; var b2 = init.b2;\n  var a3 = init.a3; var b3 = init.b3;\n  let vBase = ty * 4u;\n  let c0 = tx * 2u;\n  let row0 = tid / 24u;\n  let col0 = tid % 24u;\n  let dst0 = row0 * 25u + col0;\n  let dst1 = (row0 + 4u) * 25u + col0;\n  let dst2 = (row0 + 8u) * 25u + col0;\n  let dst3 = (row0 + 12u) * 25u + col0;\n\n  for (var kb = 0u; kb < 6u; kb = kb + 1u) {\n    if (tx >= kb * 2u && tx < kb * 2u + 2u) {\n      let col = (tx - kb * 2u) * 2u;\n      sA[(vBase + 0u) * 4u + col] = inp.a0; sA[(vBase + 0u) * 4u + col + 1u] = inp.b0;\n      sA[(vBase + 1u) * 4u + col] = inp.a1; sA[(vBase + 1u) * 4u + col + 1u] = inp.b1;\n      sA[(vBase + 2u) * 4u + col] = inp.a2; sA[(vBase + 2u) * 4u + col + 1u] = inp.b2;\n      sA[(vBase + 3u) * 4u + col] = inp.a3; sA[(vBase + 3u) * 4u + col + 1u] = inp.b3;\n    }\n    let wOff = wVecBase + kb * 384u + tid;\n    sW[dst0] = weights[wOff + 0u];\n    sW[dst1] = weights[wOff + 96u];\n    sW[dst2] = weights[wOff + 192u];\n    sW[dst3] = weights[wOff + 288u];\n    workgroupBarrier();\n\n    for (var col = 0u; col < 4u; col = col + 1u) {\n      let x0 = sA[(vBase + 0u) * 4u + col];\n      let x1 = sA[(vBase + 1u) * 4u + col];\n      let x2 = sA[(vBase + 2u) * 4u + col];\n      let x3 = sA[(vBase + 3u) * 4u + col];\n      let kr = col * 4u;\n      {\n        let wA = sW[(kr + 0u) * 25u + c0]; let wB = sW[(kr + 0u) * 25u + c0 + 1u];\n        a0 = fma(vec4<f32>(x0.x), wA, a0); b0 = fma(vec4<f32>(x0.x), wB, b0);\n        a1 = fma(vec4<f32>(x1.x), wA, a1); b1 = fma(vec4<f32>(x1.x), wB, b1);\n        a2 = fma(vec4<f32>(x2.x), wA, a2); b2 = fma(vec4<f32>(x2.x), wB, b2);\n        a3 = fma(vec4<f32>(x3.x), wA, a3); b3 = fma(vec4<f32>(x3.x), wB, b3);\n      }\n      {\n        let wA = sW[(kr + 1u) * 25u + c0]; let wB = sW[(kr + 1u) * 25u + c0 + 1u];\n        a0 = fma(vec4<f32>(x0.y), wA, a0); b0 = fma(vec4<f32>(x0.y), wB, b0);\n        a1 = fma(vec4<f32>(x1.y), wA, a1); b1 = fma(vec4<f32>(x1.y), wB, b1);\n        a2 = fma(vec4<f32>(x2.y), wA, a2); b2 = fma(vec4<f32>(x2.y), wB, b2);\n        a3 = fma(vec4<f32>(x3.y), wA, a3); b3 = fma(vec4<f32>(x3.y), wB, b3);\n      }\n      {\n        let wA = sW[(kr + 2u) * 25u + c0]; let wB = sW[(kr + 2u) * 25u + c0 + 1u];\n        a0 = fma(vec4<f32>(x0.z), wA, a0); b0 = fma(vec4<f32>(x0.z), wB, b0);\n        a1 = fma(vec4<f32>(x1.z), wA, a1); b1 = fma(vec4<f32>(x1.z), wB, b1);\n        a2 = fma(vec4<f32>(x2.z), wA, a2); b2 = fma(vec4<f32>(x2.z), wB, b2);\n        a3 = fma(vec4<f32>(x3.z), wA, a3); b3 = fma(vec4<f32>(x3.z), wB, b3);\n      }\n      {\n        let wA = sW[(kr + 3u) * 25u + c0]; let wB = sW[(kr + 3u) * 25u + c0 + 1u];\n        a0 = fma(vec4<f32>(x0.w), wA, a0); b0 = fma(vec4<f32>(x0.w), wB, b0);\n        a1 = fma(vec4<f32>(x1.w), wA, a1); b1 = fma(vec4<f32>(x1.w), wB, b1);\n        a2 = fma(vec4<f32>(x2.w), wA, a2); b2 = fma(vec4<f32>(x2.w), wB, b2);\n        a3 = fma(vec4<f32>(x3.w), wA, a3); b3 = fma(vec4<f32>(x3.w), wB, b3);\n      }\n    }\n    workgroupBarrier();\n  }\n  return M4x8(a0, b0, a1, b1, a2, b2, a3, b3);\n}\n\n@compute @workgroup_size(12, 8)\nfn nn_update(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let baseVid = (wgId.y * params.wgStride + wgId.x) * 32u;\n  if (baseVid >= params.numVerts) { return; }\n  let tx = lid.x; // 0..11\n  let ty = lid.y; // 0..7\n  let tid = ty * 12u + tx;\n  // Bodies are 64-vertex aligned, so bit 15 (isInactive) at baseVid is uniform across this 32-vert tile\n  if (tid == 0u) {\n    smSkip = bitcast<u32>(candPin[baseVid].w) & 0x8000u;\n  }\n  if (workgroupUniformLoad(&smSkip) != 0u) { return; }\n  let vid0 = baseVid + ty * 4u;\n  let c0 = tx * 2u;\n  let vBase = params.numVerts * 24u;\n\n  // 1. Neighbor mean aggregation for 32 vertices\n  let nb0 = agg_nbr8(vid0 + 0u, c0, vBase);\n  let nb1 = agg_nbr8(vid0 + 1u, c0, vBase);\n  let nb2 = agg_nbr8(vid0 + 2u, c0, vBase);\n  let nb3 = agg_nbr8(vid0 + 3u, c0, vBase);\n  let nbr = M4x8(nb0[0], nb0[1], nb1[0], nb1[1], nb2[0], nb2[1], nb3[0], nb3[1]);\n\n  // 2. r = h0 + projection(mean)\n  let bpA = weights[WV_PROJ_B + c0];\n  let bpB = weights[WV_PROJ_B + c0 + 1u];\n  var rA0 = bpA; var rB0 = bpB; if (vid0 + 0u < params.numVerts) { let o = (vid0 + 0u) * 24u + c0; rA0 = rA0 + h0AndV[o]; rB0 = rB0 + h0AndV[o + 1u]; }\n  var rA1 = bpA; var rB1 = bpB; if (vid0 + 1u < params.numVerts) { let o = (vid0 + 1u) * 24u + c0; rA1 = rA1 + h0AndV[o]; rB1 = rB1 + h0AndV[o + 1u]; }\n  var rA2 = bpA; var rB2 = bpB; if (vid0 + 2u < params.numVerts) { let o = (vid0 + 2u) * 24u + c0; rA2 = rA2 + h0AndV[o]; rB2 = rB2 + h0AndV[o + 1u]; }\n  var rA3 = bpA; var rB3 = bpB; if (vid0 + 3u < params.numVerts) { let o = (vid0 + 3u) * 24u + c0; rA3 = rA3 + h0AndV[o]; rB3 = rB3 + h0AndV[o + 1u]; }\n  let r = gemm_96x96(tx, ty, tid, WV_PROJ_W, nbr, M4x8(rA0, rB0, rA1, rB1, rA2, rB2, rA3, rB3));\n\n  // 3. norm2(r) -> n2\n  let ones = vec4<f32>(1.0);\n  let meanR = reduce_mean_12_x4(tx, ty, vec4<f32>(\n    dot(r.a0 + r.b0, ones), dot(r.a1 + r.b1, ones), dot(r.a2 + r.b2, ones), dot(r.a3 + r.b3, ones),\n  ));\n  let da0 = r.a0 - meanR.x; let db0 = r.b0 - meanR.x;\n  let da1 = r.a1 - meanR.y; let db1 = r.b1 - meanR.y;\n  let da2 = r.a2 - meanR.z; let db2 = r.b2 - meanR.z;\n  let da3 = r.a3 - meanR.w; let db3 = r.b3 - meanR.w;\n  let varR = reduce_mean_12_x4(tx, ty, vec4<f32>(\n    dot(da0, da0) + dot(db0, db0), dot(da1, da1) + dot(db1, db1),\n    dot(da2, da2) + dot(db2, db2), dot(da3, da3) + dot(db3, db3),\n  ));\n  let iR = inverseSqrt(varR + vec4<f32>(LN_EPS));\n  let nwA = weights[WV_NORM2_W + c0]; let nbA = weights[WV_NORM2_B + c0];\n  let nwB = weights[WV_NORM2_W + c0 + 1u]; let nbB = weights[WV_NORM2_B + c0 + 1u];\n  let n2 = M4x8(\n    da0 * iR.x * nwA + nbA, db0 * iR.x * nwB + nbB,\n    da1 * iR.y * nwA + nbA, db1 * iR.y * nwB + nbB,\n    da2 * iR.z * nwA + nbA, db2 * iR.z * nwB + nbB,\n    da3 * iR.w * nwA + nbA, db3 * iR.w * nwB + nbB,\n  );\n\n  // 4. MLP: Linear(96->384, GELU) -> Linear(384->96) + r, in 4 slices of 96\n  let bmA = weights[WV_MLP2_B + c0];\n  let bmB = weights[WV_MLP2_B + c0 + 1u];\n  var x = M4x8(\n    r.a0 + bmA, r.b0 + bmB, r.a1 + bmA, r.b1 + bmB,\n    r.a2 + bmA, r.b2 + bmB, r.a3 + bmA, r.b3 + bmB,\n  );\n  for (var slice = 0u; slice < 4u; slice = slice + 1u) {\n    let b0A = weights[WV_MLP0_B + slice * 24u + c0];\n    let b0B = weights[WV_MLP0_B + slice * 24u + c0 + 1u];\n    let h = gemm_96x96(\n      tx, ty, tid, WV_MLP0_W + slice * 96u * 24u, n2,\n      M4x8(b0A, b0B, b0A, b0B, b0A, b0B, b0A, b0B),\n    );\n    let hAct = M4x8(\n      gelu_exact4(h.a0), gelu_exact4(h.b0), gelu_exact4(h.a1), gelu_exact4(h.b1),\n      gelu_exact4(h.a2), gelu_exact4(h.b2), gelu_exact4(h.a3), gelu_exact4(h.b3),\n    );\n    x = gemm_96x96(tx, ty, tid, WV_MLP2_W + slice * 96u * 24u, hAct, x);\n  }\n\n  // 5. output_norm(x) -> z\n  let meanX = reduce_mean_12_x4(tx, ty, vec4<f32>(\n    dot(x.a0 + x.b0, ones), dot(x.a1 + x.b1, ones), dot(x.a2 + x.b2, ones), dot(x.a3 + x.b3, ones),\n  ));\n  let xa0 = x.a0 - meanX.x; let xb0 = x.b0 - meanX.x;\n  let xa1 = x.a1 - meanX.y; let xb1 = x.b1 - meanX.y;\n  let xa2 = x.a2 - meanX.z; let xb2 = x.b2 - meanX.z;\n  let xa3 = x.a3 - meanX.w; let xb3 = x.b3 - meanX.w;\n  let varX = reduce_mean_12_x4(tx, ty, vec4<f32>(\n    dot(xa0, xa0) + dot(xb0, xb0), dot(xa1, xa1) + dot(xb1, xb1),\n    dot(xa2, xa2) + dot(xb2, xb2), dot(xa3, xa3) + dot(xb3, xb3),\n  ));\n  let iX = inverseSqrt(varX + vec4<f32>(LN_EPS));\n  let owA = weights[WV_OUTNORM_W + c0]; let obA = weights[WV_OUTNORM_B + c0];\n  let owB = weights[WV_OUTNORM_W + c0 + 1u]; let obB = weights[WV_OUTNORM_B + c0 + 1u];\n  let z = M4x8(\n    xa0 * iX.x * owA + obA, xb0 * iX.x * owB + obB,\n    xa1 * iX.y * owA + obA, xb1 * iX.y * owB + obB,\n    xa2 * iX.z * owA + obA, xb2 * iX.z * owB + obB,\n    xa3 * iX.w * owA + obA, xb3 * iX.w * owB + obB,\n  );\n\n  // 6. Coalesced striped group pool (64-vert body alignment guarantees single group per tile — zero cross-group CAS!)\n  let g0 = (bitcast<u32>(candPin[baseVid].w) >> 1u) & 0x3fffu;\n  let bucket = (baseVid >> 5u) % params.poolBuckets;\n  var sumA = vec4<f32>(0.0);\n  var sumB = vec4<f32>(0.0);\n  if (vid0 + 0u < params.numVerts && (bitcast<u32>(candPin[vid0 + 0u].w) & 0x8000u) == 0u) {\n    sumA = sumA + z.a0; sumB = sumB + z.b0;\n  }\n  if (vid0 + 1u < params.numVerts && (bitcast<u32>(candPin[vid0 + 1u].w) & 0x8000u) == 0u) {\n    sumA = sumA + z.a1; sumB = sumB + z.b1;\n  }\n  if (vid0 + 2u < params.numVerts && (bitcast<u32>(candPin[vid0 + 2u].w) & 0x8000u) == 0u) {\n    sumA = sumA + z.a2; sumB = sumB + z.b2;\n  }\n  if (vid0 + 3u < params.numVerts && (bitcast<u32>(candPin[vid0 + 3u].w) & 0x8000u) == 0u) {\n    sumA = sumA + z.a3; sumB = sumB + z.b3;\n  }\n  sW[ty * 24u + c0] = sumA;\n  sW[ty * 24u + c0 + 1u] = sumB;\n  workgroupBarrier();\n  if (ty < 4u) {\n    sW[ty * 24u + c0] = sW[ty * 24u + c0] + sW[(ty + 4u) * 24u + c0];\n    sW[ty * 24u + c0 + 1u] = sW[ty * 24u + c0 + 1u] + sW[(ty + 4u) * 24u + c0 + 1u];\n  }\n  workgroupBarrier();\n  if (ty < 2u) {\n    sW[ty * 24u + c0] = sW[ty * 24u + c0] + sW[(ty + 2u) * 24u + c0];\n    sW[ty * 24u + c0 + 1u] = sW[ty * 24u + c0 + 1u] + sW[(ty + 2u) * 24u + c0 + 1u];\n  }\n  workgroupBarrier();\n  if (ty == 0u) {\n    let tA = sW[c0] + sW[24u + c0];\n    let tB = sW[c0 + 1u] + sW[24u + c0 + 1u];\n    let bIdx = (g0 * params.poolBuckets + bucket) * 96u + c0 * 4u;\n    atomic_add_pool(bIdx + 0u, tA.x); atomic_add_pool(bIdx + 1u, tA.y);\n    atomic_add_pool(bIdx + 2u, tA.z); atomic_add_pool(bIdx + 3u, tA.w);\n    atomic_add_pool(bIdx + 4u, tB.x); atomic_add_pool(bIdx + 5u, tB.y);\n    atomic_add_pool(bIdx + 6u, tB.z); atomic_add_pool(bIdx + 7u, tB.w);\n  }\n  workgroupBarrier();\n\n  // 7. direction_head: Linear(96->96, SiLU) -> Linear(96->3, tanh)\n  let bdA = weights[WV_DIR0_B + c0];\n  let bdB = weights[WV_DIR0_B + c0 + 1u];\n  let d0Raw = gemm_96x96(\n    tx, ty, tid, WV_DIR0_W, z,\n    M4x8(bdA, bdB, bdA, bdB, bdA, bdB, bdA, bdB),\n  );\n\n  let wd0 = weights[WV_DIR2_W + c0 * 4u + 0u].xyz;\n  let wd1 = weights[WV_DIR2_W + c0 * 4u + 1u].xyz;\n  let wd2 = weights[WV_DIR2_W + c0 * 4u + 2u].xyz;\n  let wd3 = weights[WV_DIR2_W + c0 * 4u + 3u].xyz;\n  let wd4 = weights[WV_DIR2_W + c0 * 4u + 4u].xyz;\n  let wd5 = weights[WV_DIR2_W + c0 * 4u + 5u].xyz;\n  let wd6 = weights[WV_DIR2_W + c0 * 4u + 6u].xyz;\n  let wd7 = weights[WV_DIR2_W + c0 * 4u + 7u].xyz;\n  {\n    let a = silu4(d0Raw.a0); let b = silu4(d0Raw.b0);\n    sW[(ty * 4u + 0u) * 12u + tx] = vec4<f32>(a.x * wd0 + a.y * wd1 + a.z * wd2 + a.w * wd3 + b.x * wd4 + b.y * wd5 + b.z * wd6 + b.w * wd7, 0.0);\n  }\n  {\n    let a = silu4(d0Raw.a1); let b = silu4(d0Raw.b1);\n    sW[(ty * 4u + 1u) * 12u + tx] = vec4<f32>(a.x * wd0 + a.y * wd1 + a.z * wd2 + a.w * wd3 + b.x * wd4 + b.y * wd5 + b.z * wd6 + b.w * wd7, 0.0);\n  }\n  {\n    let a = silu4(d0Raw.a2); let b = silu4(d0Raw.b2);\n    sW[(ty * 4u + 2u) * 12u + tx] = vec4<f32>(a.x * wd0 + a.y * wd1 + a.z * wd2 + a.w * wd3 + b.x * wd4 + b.y * wd5 + b.z * wd6 + b.w * wd7, 0.0);\n  }\n  {\n    let a = silu4(d0Raw.a3); let b = silu4(d0Raw.b3);\n    sW[(ty * 4u + 3u) * 12u + tx] = vec4<f32>(a.x * wd0 + a.y * wd1 + a.z * wd2 + a.w * wd3 + b.x * wd4 + b.y * wd5 + b.z * wd6 + b.w * wd7, 0.0);\n  }\n  workgroupBarrier();\n\n  if (tid < 32u) {\n    let vid = baseVid + tid;\n    if (vid < params.numVerts) {\n      let rOff = tid * 12u;\n      var s3 = weights[WV_DIR2_B].xyz;\n      for (var j = 0u; j < 12u; j = j + 1u) {\n        s3 = s3 + sW[rOff + j].xyz;\n      }\n      direction[vid] = vec4<f32>(tanh(clamp(s3, vec3<f32>(-20.0), vec3<f32>(20.0))), 0.0);\n    }\n  }\n}\n", Oe = "// FP16-accelerated 2D register-tiled 2x12 double-buffered Stage 3 (nn_update) when `shader-f16` is supported.\n// @workgroup_size(8, 16) = 128 threads, 32 vertices/workgroup:\n//   - Cuts live registers/thread in half (~136+ -> ~68) to eliminate register spilling & double SIMD occupancy\n//   - Doubles workgroup parallelism across GPU cores (exact divisor of 64-vert body alignment)\n//   - Double-buffers sA & sW across K-blocks to cut GEMM workgroupBarrier() count from 16 -> 9 (-350 barriers/substep)\n// Weights and hidden linear activations use f16 (2x bandwidth + 2x ALU throughput);\n// LayerNorm stats, residual accumulation, GELU, SiLU, group pooling, and direction head output stay strictly FP32.\n// Shared memory: sA[2*96] f16 (1.5 KB) + sW[2*300] f16 (4.8 KB) + sRed[384] f32 (6.1 KB) = 12.5 KB <= 16 KB!\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nenable f16;\n\nstruct NnStageParams {\n  numVerts: u32,\n  numGroups: u32,\n  wgStride: u32,\n  poolBuckets: u32,\n}\n\nconst LN_EPS: f32 = 1e-5;\nconst INV_SQRT2: f32 = 0.7071067811865475;\n\nconst WV_PROJ_W: u32 = 2616u;\nconst WV_PROJ_B: u32 = 4920u;\nconst WV_NORM2_W: u32 = 4944u;\nconst WV_NORM2_B: u32 = 4968u;\nconst WV_MLP0_W: u32 = 4992u;\nconst WV_MLP0_B: u32 = 14208u;\nconst WV_MLP2_W: u32 = 14304u;\nconst WV_MLP2_B: u32 = 23520u;\nconst WV_OUTNORM_W: u32 = 23544u;\nconst WV_OUTNORM_B: u32 = 23568u;\nconst WV_DIR0_W: u32 = 23592u;\nconst WV_DIR0_B: u32 = 25896u;\nconst WV_DIR2_W: u32 = 25920u;\nconst WV_DIR2_B: u32 = 26016u;\n\n@group(0) @binding(0) var<uniform> params: NnStageParams;\n@group(0) @binding(1) var<storage, read> h0AndV: array<vec4<f16>>;\n@group(0) @binding(2) var<storage, read> graphRowPtr: array<u32>;\n@group(0) @binding(3) var<storage, read> graphColIdx: array<u32>;\n@group(0) @binding(4) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> weights: array<vec4<f16>>;\n@group(0) @binding(6) var<storage, read_write> direction: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read_write> poolBuckets: array<atomic<u32>>;\n\nvar<workgroup> sA: array<vec4<f16>, 192>;   // double-buffered 2 x (32 verts x 3 vec4<f16>) (1536 B)\nvar<workgroup> sW: array<vec4<f16>, 600>;   // double-buffered 2 x (12 K-rows x 25 vec4<f16>) (4800 B)\nvar<workgroup> sRed: array<vec4<f32>, 384>; // FP32 scratch for LN, pool, and single-pass dir2 (6144 B)\nvar<workgroup> smSkip: u32;\n\nfn silu4(x: vec4<f32>) -> vec4<f32> {\n  return x / (vec4<f32>(1.0) + exp(-clamp(x, vec4<f32>(-40.0), vec4<f32>(40.0))));\n}\n\nfn erf_approx4(x: vec4<f32>) -> vec4<f32> {\n  let signVal = select(vec4<f32>(1.0), vec4<f32>(-1.0), x < vec4<f32>(0.0));\n  let ax = abs(x);\n  let t = vec4<f32>(1.0) / (vec4<f32>(1.0) + 0.3275911 * ax);\n  let poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;\n  return signVal * (vec4<f32>(1.0) - poly * exp(-ax * ax));\n}\n\nfn gelu_exact4(x: vec4<f32>) -> vec4<f32> {\n  return 0.5 * x * (vec4<f32>(1.0) + erf_approx4(x * INV_SQRT2));\n}\n\nfn atomic_add_pool(idx: u32, delta: f32) {\n  if (delta == 0.0) { return; }\n  var oldBits = atomicLoad(&poolBuckets[idx]);\n  loop {\n    let nextBits = bitcast<u32>(bitcast<f32>(oldBits) + delta);\n    let res = atomicCompareExchangeWeak(&poolBuckets[idx], oldBits, nextBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nstruct M2x12H {\n  a0: vec4<f16>, b0: vec4<f16>, c0: vec4<f16>,\n  a1: vec4<f16>, b1: vec4<f16>, c1: vec4<f16>,\n}\n\nfn agg_nbr12(vid: u32, col0: u32, vBase: u32) -> array<vec4<f16>, 3> {\n  if (vid >= params.numVerts) {\n    return array<vec4<f16>, 3>(vec4<f16>(0.0h), vec4<f16>(0.0h), vec4<f16>(0.0h));\n  }\n  let rStart = graphRowPtr[vid];\n  let rEnd = graphRowPtr[vid + 1u];\n  let invDeg = 1.0 / f32(max(rEnd - rStart, 1u));\n  var s0 = vec4<f32>(0.0);\n  var s1 = vec4<f32>(0.0);\n  var s2 = vec4<f32>(0.0);\n  for (var e = rStart; e < rEnd; e = e + 1u) {\n    let off = vBase + graphColIdx[e] * 24u + col0;\n    s0 = s0 + vec4<f32>(h0AndV[off]);\n    s1 = s1 + vec4<f32>(h0AndV[off + 1u]);\n    s2 = s2 + vec4<f32>(h0AndV[off + 2u]);\n  }\n  return array<vec4<f16>, 3>(vec4<f16>(s0 * invDeg), vec4<f16>(s1 * invDeg), vec4<f16>(s2 * invDeg));\n}\n\nfn reduce_mean_8_x2(tx: u32, ty: u32, v: vec2<f32>) -> vec2<f32> {\n  let r = ty * 8u;\n  sRed[r + tx] = vec4<f32>(v, 0.0, 0.0);\n  workgroupBarrier();\n  let sum = sRed[r].xy + sRed[r + 1u].xy + sRed[r + 2u].xy + sRed[r + 3u].xy\n          + sRed[r + 4u].xy + sRed[r + 5u].xy + sRed[r + 6u].xy + sRed[r + 7u].xy;\n  workgroupBarrier();\n  return sum * (1.0 / 96.0);\n}\n\nfn gemm_96x96(\n  tx: u32, ty: u32, tid: u32, wVecBase: u32, inp: M2x12H,\n  bA: vec4<f16>, bB: vec4<f16>, bC: vec4<f16>,\n) -> M2x12H {\n  var a0 = bA; var b0 = bB; var c0v = bC;\n  var a1 = bA; var b1 = bB; var c1v = bC;\n  let vBase = ty * 2u;\n  let col0 = tx * 3u;\n  let dst0 = (tid / 24u) * 25u + (tid % 24u);\n  let i1 = tid + 128u;\n  let dst1 = (i1 / 24u) * 25u + (i1 % 24u);\n  let i2 = tid + 256u;\n  let dst2 = (i2 / 24u) * 25u + (i2 % 24u);\n\n  for (var kb = 0u; kb < 8u; kb = kb + 1u) {\n    let buf = kb & 1u;\n    let aOff = buf * 96u;\n    let wSlot = buf * 300u;\n    if (tx == kb) {\n      sA[aOff + (vBase + 0u) * 3u + 0u] = inp.a0; sA[aOff + (vBase + 0u) * 3u + 1u] = inp.b0; sA[aOff + (vBase + 0u) * 3u + 2u] = inp.c0;\n      sA[aOff + (vBase + 1u) * 3u + 0u] = inp.a1; sA[aOff + (vBase + 1u) * 3u + 1u] = inp.b1; sA[aOff + (vBase + 1u) * 3u + 2u] = inp.c1;\n    }\n    let wOff = wVecBase + kb * 288u;\n    sW[wSlot + dst0] = weights[wOff + tid];\n    sW[wSlot + dst1] = weights[wOff + i1];\n    if (tid < 32u) { sW[wSlot + dst2] = weights[wOff + i2]; }\n    workgroupBarrier();\n\n    for (var col = 0u; col < 3u; col = col + 1u) {\n      let x0 = sA[aOff + (vBase + 0u) * 3u + col];\n      let x1 = sA[aOff + (vBase + 1u) * 3u + col];\n      let kr = col * 4u;\n      {\n        let wA = sW[wSlot + (kr + 0u) * 25u + col0]; let wB = sW[wSlot + (kr + 0u) * 25u + col0 + 1u]; let wC = sW[wSlot + (kr + 0u) * 25u + col0 + 2u];\n        a0 = fma(vec4<f16>(x0.x), wA, a0); b0 = fma(vec4<f16>(x0.x), wB, b0); c0v = fma(vec4<f16>(x0.x), wC, c0v);\n        a1 = fma(vec4<f16>(x1.x), wA, a1); b1 = fma(vec4<f16>(x1.x), wB, b1); c1v = fma(vec4<f16>(x1.x), wC, c1v);\n      }\n      {\n        let wA = sW[wSlot + (kr + 1u) * 25u + col0]; let wB = sW[wSlot + (kr + 1u) * 25u + col0 + 1u]; let wC = sW[wSlot + (kr + 1u) * 25u + col0 + 2u];\n        a0 = fma(vec4<f16>(x0.y), wA, a0); b0 = fma(vec4<f16>(x0.y), wB, b0); c0v = fma(vec4<f16>(x0.y), wC, c0v);\n        a1 = fma(vec4<f16>(x1.y), wA, a1); b1 = fma(vec4<f16>(x1.y), wB, b1); c1v = fma(vec4<f16>(x1.y), wC, c1v);\n      }\n      {\n        let wA = sW[wSlot + (kr + 2u) * 25u + col0]; let wB = sW[wSlot + (kr + 2u) * 25u + col0 + 1u]; let wC = sW[wSlot + (kr + 2u) * 25u + col0 + 2u];\n        a0 = fma(vec4<f16>(x0.z), wA, a0); b0 = fma(vec4<f16>(x0.z), wB, b0); c0v = fma(vec4<f16>(x0.z), wC, c0v);\n        a1 = fma(vec4<f16>(x1.z), wA, a1); b1 = fma(vec4<f16>(x1.z), wB, b1); c1v = fma(vec4<f16>(x1.z), wC, c1v);\n      }\n      {\n        let wA = sW[wSlot + (kr + 3u) * 25u + col0]; let wB = sW[wSlot + (kr + 3u) * 25u + col0 + 1u]; let wC = sW[wSlot + (kr + 3u) * 25u + col0 + 2u];\n        a0 = fma(vec4<f16>(x0.w), wA, a0); b0 = fma(vec4<f16>(x0.w), wB, b0); c0v = fma(vec4<f16>(x0.w), wC, c0v);\n        a1 = fma(vec4<f16>(x1.w), wA, a1); b1 = fma(vec4<f16>(x1.w), wB, b1); c1v = fma(vec4<f16>(x1.w), wC, c1v);\n      }\n    }\n  }\n  workgroupBarrier();\n  return M2x12H(a0, b0, c0v, a1, b1, c1v);\n}\n\n@compute @workgroup_size(8, 16)\nfn nn_update(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let baseVid = (wgId.y * params.wgStride + wgId.x) * 32u;\n  if (baseVid >= params.numVerts) { return; }\n  let tx = lid.x; // 0..7\n  let ty = lid.y; // 0..15\n  let tid = ty * 8u + tx;\n  // Bodies are 64-vertex aligned (divisible by 32), so bit 15 (isInactive) at baseVid is uniform across this tile\n  if (tid == 0u) {\n    smSkip = bitcast<u32>(candPin[baseVid].w) & 0x8000u;\n  }\n  if (workgroupUniformLoad(&smSkip) != 0u) { return; }\n  let vid0 = baseVid + ty * 2u;\n  let c0 = tx * 3u;\n  let vBase = params.numVerts * 24u;\n\n  // 1. Neighbor mean aggregation for 32 vertices\n  let nb0 = agg_nbr12(vid0 + 0u, c0, vBase);\n  let nb1 = agg_nbr12(vid0 + 1u, c0, vBase);\n  let nbr = M2x12H(nb0[0], nb0[1], nb0[2], nb1[0], nb1[1], nb1[2]);\n\n  // 2. r = h0 + projection(mean) (residual addition strictly in FP32)\n  let pOut = gemm_96x96(\n    tx, ty, tid, WV_PROJ_W, nbr,\n    weights[WV_PROJ_B + c0], weights[WV_PROJ_B + c0 + 1u], weights[WV_PROJ_B + c0 + 2u],\n  );\n  var rA0 = vec4<f32>(pOut.a0); var rB0 = vec4<f32>(pOut.b0); var rC0 = vec4<f32>(pOut.c0);\n  var rA1 = vec4<f32>(pOut.a1); var rB1 = vec4<f32>(pOut.b1); var rC1 = vec4<f32>(pOut.c1);\n  if (vid0 + 0u < params.numVerts) { let o = (vid0 + 0u) * 24u + c0; rA0 = rA0 + vec4<f32>(h0AndV[o]); rB0 = rB0 + vec4<f32>(h0AndV[o + 1u]); rC0 = rC0 + vec4<f32>(h0AndV[o + 2u]); }\n  if (vid0 + 1u < params.numVerts) { let o = (vid0 + 1u) * 24u + c0; rA1 = rA1 + vec4<f32>(h0AndV[o]); rB1 = rB1 + vec4<f32>(h0AndV[o + 1u]); rC1 = rC1 + vec4<f32>(h0AndV[o + 2u]); }\n\n  // 3. norm2(r) strictly in FP32 -> n2 (f16)\n  let ones = vec4<f32>(1.0);\n  let meanR = reduce_mean_8_x2(tx, ty, vec2<f32>(\n    dot(rA0 + rB0 + rC0, ones),\n    dot(rA1 + rB1 + rC1, ones),\n  ));\n  let da0 = rA0 - meanR.x; let db0 = rB0 - meanR.x; let dc0 = rC0 - meanR.x;\n  let da1 = rA1 - meanR.y; let db1 = rB1 - meanR.y; let dc1 = rC1 - meanR.y;\n  let varR = reduce_mean_8_x2(tx, ty, vec2<f32>(\n    dot(da0, da0) + dot(db0, db0) + dot(dc0, dc0),\n    dot(da1, da1) + dot(db1, db1) + dot(dc1, dc1),\n  ));\n  let iR = inverseSqrt(varR + vec2<f32>(LN_EPS));\n  let nwA = vec4<f32>(weights[WV_NORM2_W + c0]); let nbA = vec4<f32>(weights[WV_NORM2_B + c0]);\n  let nwB = vec4<f32>(weights[WV_NORM2_W + c0 + 1u]); let nbB = vec4<f32>(weights[WV_NORM2_B + c0 + 1u]);\n  let nwC = vec4<f32>(weights[WV_NORM2_W + c0 + 2u]); let nbC = vec4<f32>(weights[WV_NORM2_B + c0 + 2u]);\n  let n2 = M2x12H(\n    vec4<f16>(da0 * iR.x * nwA + nbA), vec4<f16>(db0 * iR.x * nwB + nbB), vec4<f16>(dc0 * iR.x * nwC + nbC),\n    vec4<f16>(da1 * iR.y * nwA + nbA), vec4<f16>(db1 * iR.y * nwB + nbB), vec4<f16>(dc1 * iR.y * nwC + nbC),\n  );\n\n  // 4. MLP: Linear(96->384, GELU) -> Linear(384->96) + r (FP32 residual accumulation!)\n  let bmA = vec4<f32>(weights[WV_MLP2_B + c0]);\n  let bmB = vec4<f32>(weights[WV_MLP2_B + c0 + 1u]);\n  let bmC = vec4<f32>(weights[WV_MLP2_B + c0 + 2u]);\n  rA0 = rA0 + bmA; rB0 = rB0 + bmB; rC0 = rC0 + bmC;\n  rA1 = rA1 + bmA; rB1 = rB1 + bmB; rC1 = rC1 + bmC;\n  let zeroH = vec4<f16>(0.0h);\n  for (var slice = 0u; slice < 4u; slice = slice + 1u) {\n    let h = gemm_96x96(\n      tx, ty, tid, WV_MLP0_W + slice * 96u * 24u, n2,\n      weights[WV_MLP0_B + slice * 24u + c0],\n      weights[WV_MLP0_B + slice * 24u + c0 + 1u],\n      weights[WV_MLP0_B + slice * 24u + c0 + 2u],\n    );\n    let hAct = M2x12H(\n      vec4<f16>(gelu_exact4(vec4<f32>(h.a0))), vec4<f16>(gelu_exact4(vec4<f32>(h.b0))), vec4<f16>(gelu_exact4(vec4<f32>(h.c0))),\n      vec4<f16>(gelu_exact4(vec4<f32>(h.a1))), vec4<f16>(gelu_exact4(vec4<f32>(h.b1))), vec4<f16>(gelu_exact4(vec4<f32>(h.c1))),\n    );\n    let m = gemm_96x96(tx, ty, tid, WV_MLP2_W + slice * 96u * 24u, hAct, zeroH, zeroH, zeroH);\n    rA0 = rA0 + vec4<f32>(m.a0); rB0 = rB0 + vec4<f32>(m.b0); rC0 = rC0 + vec4<f32>(m.c0);\n    rA1 = rA1 + vec4<f32>(m.a1); rB1 = rB1 + vec4<f32>(m.b1); rC1 = rC1 + vec4<f32>(m.c1);\n  }\n\n  // 5. output_norm(x) strictly in FP32 -> z\n  let meanX = reduce_mean_8_x2(tx, ty, vec2<f32>(\n    dot(rA0 + rB0 + rC0, ones),\n    dot(rA1 + rB1 + rC1, ones),\n  ));\n  let xa0 = rA0 - meanX.x; let xb0 = rB0 - meanX.x; let xc0 = rC0 - meanX.x;\n  let xa1 = rA1 - meanX.y; let xb1 = rB1 - meanX.y; let xc1 = rC1 - meanX.y;\n  let varX = reduce_mean_8_x2(tx, ty, vec2<f32>(\n    dot(xa0, xa0) + dot(xb0, xb0) + dot(xc0, xc0),\n    dot(xa1, xa1) + dot(xb1, xb1) + dot(xc1, xc1),\n  ));\n  let iX = inverseSqrt(varX + vec2<f32>(LN_EPS));\n  let owA = vec4<f32>(weights[WV_OUTNORM_W + c0]); let obA = vec4<f32>(weights[WV_OUTNORM_B + c0]);\n  let owB = vec4<f32>(weights[WV_OUTNORM_W + c0 + 1u]); let obB = vec4<f32>(weights[WV_OUTNORM_B + c0 + 1u]);\n  let owC = vec4<f32>(weights[WV_OUTNORM_W + c0 + 2u]); let obC = vec4<f32>(weights[WV_OUTNORM_B + c0 + 2u]);\n  let zA0 = xa0 * iX.x * owA + obA; let zB0 = xb0 * iX.x * owB + obB; let zC0 = xc0 * iX.x * owC + obC;\n  let zA1 = xa1 * iX.y * owA + obA; let zB1 = xb1 * iX.y * owB + obB; let zC1 = xc1 * iX.y * owC + obC;\n\n  // 6. Coalesced striped group pool (64-vert body alignment guarantees single group per 32-vert tile)\n  let g0 = (bitcast<u32>(candPin[baseVid].w) >> 1u) & 0x3fffu;\n  let bucket = (baseVid >> 5u) % params.poolBuckets;\n  var sumA = vec4<f32>(0.0);\n  var sumB = vec4<f32>(0.0);\n  var sumC = vec4<f32>(0.0);\n  if (vid0 + 0u < params.numVerts && (bitcast<u32>(candPin[vid0 + 0u].w) & 0x8000u) == 0u) {\n    sumA = sumA + zA0; sumB = sumB + zB0; sumC = sumC + zC0;\n  }\n  if (vid0 + 1u < params.numVerts && (bitcast<u32>(candPin[vid0 + 1u].w) & 0x8000u) == 0u) {\n    sumA = sumA + zA1; sumB = sumB + zB1; sumC = sumC + zC1;\n  }\n  sRed[ty * 24u + c0] = sumA;\n  sRed[ty * 24u + c0 + 1u] = sumB;\n  sRed[ty * 24u + c0 + 2u] = sumC;\n  workgroupBarrier();\n  if (ty < 8u) {\n    sRed[ty * 24u + c0] = sRed[ty * 24u + c0] + sRed[(ty + 8u) * 24u + c0];\n    sRed[ty * 24u + c0 + 1u] = sRed[ty * 24u + c0 + 1u] + sRed[(ty + 8u) * 24u + c0 + 1u];\n    sRed[ty * 24u + c0 + 2u] = sRed[ty * 24u + c0 + 2u] + sRed[(ty + 8u) * 24u + c0 + 2u];\n  }\n  workgroupBarrier();\n  if (ty < 4u) {\n    sRed[ty * 24u + c0] = sRed[ty * 24u + c0] + sRed[(ty + 4u) * 24u + c0];\n    sRed[ty * 24u + c0 + 1u] = sRed[ty * 24u + c0 + 1u] + sRed[(ty + 4u) * 24u + c0 + 1u];\n    sRed[ty * 24u + c0 + 2u] = sRed[ty * 24u + c0 + 2u] + sRed[(ty + 4u) * 24u + c0 + 2u];\n  }\n  workgroupBarrier();\n  if (ty < 2u) {\n    sRed[ty * 24u + c0] = sRed[ty * 24u + c0] + sRed[(ty + 2u) * 24u + c0];\n    sRed[ty * 24u + c0 + 1u] = sRed[ty * 24u + c0 + 1u] + sRed[(ty + 2u) * 24u + c0 + 1u];\n    sRed[ty * 24u + c0 + 2u] = sRed[ty * 24u + c0 + 2u] + sRed[(ty + 2u) * 24u + c0 + 2u];\n  }\n  workgroupBarrier();\n  if (ty == 0u) {\n    let tA = sRed[c0] + sRed[24u + c0];\n    let tB = sRed[c0 + 1u] + sRed[24u + c0 + 1u];\n    let tC = sRed[c0 + 2u] + sRed[24u + c0 + 2u];\n    let bIdx = (g0 * params.poolBuckets + bucket) * 96u + c0 * 4u;\n    atomic_add_pool(bIdx + 0u, tA.x); atomic_add_pool(bIdx + 1u, tA.y);\n    atomic_add_pool(bIdx + 2u, tA.z); atomic_add_pool(bIdx + 3u, tA.w);\n    atomic_add_pool(bIdx + 4u, tB.x); atomic_add_pool(bIdx + 5u, tB.y);\n    atomic_add_pool(bIdx + 6u, tB.z); atomic_add_pool(bIdx + 7u, tB.w);\n    atomic_add_pool(bIdx + 8u, tC.x); atomic_add_pool(bIdx + 9u, tC.y);\n    atomic_add_pool(bIdx + 10u, tC.z); atomic_add_pool(bIdx + 11u, tC.w);\n  }\n  workgroupBarrier();\n\n  // 7. direction_head: Linear(96->96, SiLU) -> Linear(96->3, tanh) (single-pass reduction for all 32 verts!)\n  let zMat = M2x12H(\n    vec4<f16>(zA0), vec4<f16>(zB0), vec4<f16>(zC0),\n    vec4<f16>(zA1), vec4<f16>(zB1), vec4<f16>(zC1),\n  );\n  let d0Raw = gemm_96x96(\n    tx, ty, tid, WV_DIR0_W, zMat,\n    weights[WV_DIR0_B + c0], weights[WV_DIR0_B + c0 + 1u], weights[WV_DIR0_B + c0 + 2u],\n  );\n\n  let wd0 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 0u]).xyz;\n  let wd1 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 1u]).xyz;\n  let wd2 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 2u]).xyz;\n  let wd3 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 3u]).xyz;\n  let wd4 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 4u]).xyz;\n  let wd5 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 5u]).xyz;\n  let wd6 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 6u]).xyz;\n  let wd7 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 7u]).xyz;\n  let wd8 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 8u]).xyz;\n  let wd9 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 9u]).xyz;\n  let wd10 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 10u]).xyz;\n  let wd11 = vec4<f32>(weights[WV_DIR2_W + c0 * 4u + 11u]).xyz;\n  let pA0 = silu4(vec4<f32>(d0Raw.a0)); let pB0 = silu4(vec4<f32>(d0Raw.b0)); let pC0 = silu4(vec4<f32>(d0Raw.c0));\n  let pA1 = silu4(vec4<f32>(d0Raw.a1)); let pB1 = silu4(vec4<f32>(d0Raw.b1)); let pC1 = silu4(vec4<f32>(d0Raw.c1));\n  let d3_0 = pA0.x * wd0 + pA0.y * wd1 + pA0.z * wd2 + pA0.w * wd3 + pB0.x * wd4 + pB0.y * wd5 + pB0.z * wd6 + pB0.w * wd7 + pC0.x * wd8 + pC0.y * wd9 + pC0.z * wd10 + pC0.w * wd11;\n  let d3_1 = pA1.x * wd0 + pA1.y * wd1 + pA1.z * wd2 + pA1.w * wd3 + pB1.x * wd4 + pB1.y * wd5 + pB1.z * wd6 + pB1.w * wd7 + pC1.x * wd8 + pC1.y * wd9 + pC1.z * wd10 + pC1.w * wd11;\n  let bDir2 = vec4<f32>(weights[WV_DIR2_B]).xyz;\n  sRed[(ty * 2u + 0u) * 8u + tx] = vec4<f32>(d3_0, 0.0);\n  sRed[(ty * 2u + 1u) * 8u + tx] = vec4<f32>(d3_1, 0.0);\n  workgroupBarrier();\n  if (tid < 32u) {\n    let vid = baseVid + tid;\n    if (vid < params.numVerts) {\n      let rOff = tid * 8u;\n      let s3 = bDir2 + sRed[rOff].xyz + sRed[rOff + 1u].xyz + sRed[rOff + 2u].xyz + sRed[rOff + 3u].xyz\n             + sRed[rOff + 4u].xyz + sRed[rOff + 5u].xyz + sRed[rOff + 6u].xyz + sRed[rOff + 7u].xyz;\n      direction[vid] = vec4<f32>(tanh(clamp(s3, vec3<f32>(-20.0), vec3<f32>(20.0))), 0.0);\n    }\n  }\n}\n", ke = "// Stage 4 of NeDO GNN: Finalize per-group mean pool -> scale_head(96->96->3) -> update log_scale,\n// and clear poolBuckets & groupStats in-place so the solver runs in a single compute pass with zero blit clears!\n// 1 workgroup of 96 threads = 1 solver group g.\n// Storage buffers: 4 (<= 8 WebGPU baseline limit).\n\nstruct NnStageParams {\n  numVerts: u32,\n  numGroups: u32,\n  wgStride: u32,\n  poolBuckets: u32,\n  maxLogScale: f32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\nconst MIN_LOG_SCALE: f32 = -20.0;\nconst MAX_LOG_SCALE: f32 = 2.0;\nconst W_SCALE0_W: u32 = 104068u;\nconst W_SCALE0_B: u32 = 113284u;\nconst W_SCALE2_W: u32 = 113380u;\nconst W_SCALE2_B: u32 = 113668u;\n\n@group(0) @binding(0) var<uniform> params: NnStageParams;\n@group(0) @binding(1) var<storage, read_write> poolBuckets: array<u32>;\n@group(0) @binding(2) var<storage, read_write> groupStats: array<u32>;\n@group(0) @binding(3) var<storage, read> weights: array<f32>;\n@group(0) @binding(4) var<storage, read_write> groupState: array<vec4<f32>>;\n\nvar<workgroup> smem: array<f32, 96>;\nvar<workgroup> smemOut: array<f32, 4>;\nvar<workgroup> smVertCount: u32;\n\nfn silu(x: f32) -> f32 {\n  return x / (1.0 + exp(-clamp(x, -40.0, 40.0)));\n}\n\n@compute @workgroup_size(96)\nfn nn_scale_head(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let g = wgId.x;\n  if (g >= params.numGroups) { return; }\n  let c = lid.x;\n\n  if (c == 0u) {\n    smVertCount = groupStats[g * 4u + 3u];\n  }\n  let vertCountU = workgroupUniformLoad(&smVertCount);\n  // Clear groupStats[g * 4 .. g * 4 + 3] in-place after reading vertCount\n  if (c < 4u) {\n    groupStats[g * 4u + c] = 0u;\n  }\n  if (vertCountU == 0u) { return; }\n\n  // Sum across all striped pool buckets for group g, clearing each slot in-place for the next iteration\n  var sum = 0.0;\n  let baseBucket = g * params.poolBuckets;\n  for (var b = 0u; b < params.poolBuckets; b = b + 1u) {\n    let idx = (baseBucket + b) * 96u + c;\n    sum = sum + bitcast<f32>(poolBuckets[idx]);\n    poolBuckets[idx] = 0u;\n  }\n  let vertCount = max(f32(vertCountU), 1.0);\n  smem[c] = sum / vertCount;\n  workgroupBarrier();\n\n  // scale_head.0: Linear(96 -> 96, SiLU)\n  var s0 = weights[W_SCALE0_B + c];\n  for (var k = 0u; k < 96u; k = k + 1u) {\n    s0 = fma(smem[k], weights[W_SCALE0_W + k * 96u + c], s0);\n  }\n  let h = silu(s0);\n  workgroupBarrier();\n  smem[c] = h;\n  workgroupBarrier();\n\n  // scale_head.2: Linear(96 -> 3) -> controller = 2 * tanh(z / 2) - 1\n  if (c < 3u) {\n    var z = weights[W_SCALE2_B + c];\n    for (var k = 0u; k < 96u; k = k + 1u) {\n      z = fma(smem[k], weights[W_SCALE2_W + k * 3u + c], z);\n    }\n    let zFinite = (z == z) && (abs(z) < 1e30);\n    let ctrl = select(0.0, 2.0 * tanh(clamp(z * 0.5, -20.0, 20.0)) - 1.0, zFinite);\n    let prev = groupState[g];\n    let prevVal = prev[c];\n    let prevFinite = (prevVal == prevVal) && (abs(prevVal) < 1e30);\n    let prevSafe = select(-9.0, prevVal, prevFinite);\n    let upperLogScale = clamp(params.maxLogScale, MIN_LOG_SCALE, MAX_LOG_SCALE);\n    smemOut[c] = clamp(prevSafe + ctrl, MIN_LOG_SCALE, upperLogScale);\n  }\n  workgroupBarrier();\n\n  if (c == 0u) {\n    let prev = groupState[g];\n    groupState[g] = vec4<f32>(smemOut[0], smemOut[1], smemOut[2], prev.w);\n  }\n}\n", Ae = "// Fused nn_propose + non-DAT iteration commit pass.\n// Eliminates the intermediate `proposed` buffer round-trip and 1 compute dispatch per iteration.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nstruct ProposeParams {\n  numVerts: u32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: ProposeParams;\n@group(0) @binding(1) var<storage, read_write> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> direction: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> groupState: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> pinTargets: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> rawGrad: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read_write> histGrad: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read_write> histUpd: array<vec4<f32>>;\n\n@compute @workgroup_size(64)\nfn nn_propose_commit_nodat(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n\n  let cur = candPin[i];\n  let flags = bitcast<u32>(cur.w);\n  if ((flags & 0x8000u) != 0u) { return; }\n  let isPinned = (flags & 1u) != 0u;\n\n  var nextPos: vec3<f32>;\n  if (isPinned) {\n    nextPos = pinTargets[i].xyz;\n  } else {\n    let g = (flags >> 1u) & 0x3fffu;\n    let stepScale = exp(groupState[g].xyz);\n    nextPos = cur.xyz + stepScale * direction[i].xyz;\n  }\n\n  candPin[i] = vec4<f32>(nextPos, cur.w);\n  histGrad[i] = vec4<f32>(rawGrad[i].xyz, 0.0);\n  histUpd[i] = vec4<f32>(nextPos - cur.xyz, 0.0);\n}\n", je = "// SPDX-FileCopyrightText: Copyright (c) 2025-2026 The Newton Developers\n// SPDX-License-Identifier: Apache-2.0\n// Fused nn_propose + dat_init pass for solver iterations.\n// Eliminates the `proposed` buffer round-trip and 1 compute dispatch per iteration.\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct DatInitParams {\n  numVerts: u32,\n  numColliders: u32,\n  gamma: f32,\n  bodyContactRadius: f32,\n  isPredict: u32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\nstruct AnalyticCollider {\n  // type: 0=plane, 1=sphere, 2=capsule, 3=box, 4=cylinder; enabled: 0/1\n  info: vec4<f32>,\n  p0: vec4<f32>,\n  p1: vec4<f32>,\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,\n  prevQuat: vec4<f32>,\n}\n\n@group(0) @binding(0) var<uniform> params: DatInitParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> direction: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> groupState: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> pinTargets: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(6) var<storage, read_write> dispBuf: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read_write> fractionsU32: array<atomic<u32>>;\n@group(0) @binding(8) var<storage, read> bodyCull: array<u32>;\n\nconst CULL_STRIDE: u32 = 128u;\nconst CULL_OVERFLOW: u32 = 0xffffffffu;\n\nfn filters_match(fA: u32, fB: u32) -> bool {\n  return (((fA & 0xffffu) & (fB >> 16u)) != 0u) && (((fB & 0xffffu) & (fA >> 16u)) != 0u);\n}\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> { return vec4<f32>(-q.xyz, q.w); }\n\nfn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn eval_sdf_gap_normal(c: AnalyticCollider, p: vec3<f32>) -> vec4<f32> {\n  let ctype = u32(c.info.x + 0.5);\n  if (ctype == 0u) {\n    let n = c.p0.xyz;\n    return vec4<f32>(n, dot(p, n) - c.p1.x);\n  }\n  if (ctype == 1u) {\n    let d = p - c.p0.xyz;\n    let l = length(d);\n    let n = select(vec3<f32>(0.0, 1.0, 0.0), d / l, l > 1e-7);\n    return vec4<f32>(n, l - c.info.w);\n  }\n  if (ctype == 2u) {\n    let ab = c.p1.xyz - c.p0.xyz;\n    let abSq = dot(ab, ab);\n    let t = select(0.0, clamp(dot(p - c.p0.xyz, ab) / abSq, 0.0, 1.0), abSq > 1e-12);\n    let d = p - (c.p0.xyz + t * ab);\n    let l = length(d);\n    let n = select(vec3<f32>(0.0, 1.0, 0.0), d / l, l > 1e-7);\n    return vec4<f32>(n, l - c.info.w);\n  }\n  if (ctype == 4u) {\n    // Finite oriented cylinder (local axis Y, radius = info.w, halfHeight = p1.x)\n    let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n    let r = c.info.w;\n    let hh = c.p1.x;\n    let rLen = length(localP.xz);\n    let radDist = rLen - r;\n    let yDist = abs(localP.y) - hh;\n    let rDir = select(vec2<f32>(1.0, 0.0), localP.xz / rLen, rLen > 1e-7);\n    let sy = select(1.0, -1.0, localP.y < 0.0);\n    var gap = 0.0;\n    var localN = vec3<f32>(0.0, 1.0, 0.0);\n    if (radDist > 0.0 || yDist > 0.0) {\n      let outR = max(radDist, 0.0);\n      let outY = max(yDist, 0.0);\n      gap = length(vec2<f32>(outR, outY));\n      let rawN = vec3<f32>(rDir.x * outR, sy * outY, rDir.y * outR);\n      localN = select(vec3<f32>(0.0, sy, 0.0), rawN / gap, gap > 1e-7);\n    } else if (radDist >= yDist) {\n      gap = radDist;\n      localN = vec3<f32>(rDir.x, 0.0, rDir.y);\n    } else {\n      gap = yDist;\n      localN = vec3<f32>(0.0, sy, 0.0);\n    }\n    return vec4<f32>(quat_rotate(c.quat, localN), gap);\n  }\n  // Box (ctype == 3u)\n  let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n  let h = c.p1.xyz;\n  let q = abs(localP) - h;\n  var gap = 0.0;\n  var localN = vec3<f32>(0.0, 1.0, 0.0);\n  if (q.x > 0.0 || q.y > 0.0 || q.z > 0.0) {\n    let outside = max(q, vec3<f32>(0.0));\n    gap = length(outside);\n    let s = select(vec3<f32>(1.0), vec3<f32>(-1.0), localP < vec3<f32>(0.0));\n    localN = select(vec3<f32>(0.0, 1.0, 0.0), (outside * s) / gap, gap > 1e-7);\n  } else if (q.x >= q.y && q.x >= q.z) {\n    gap = q.x;\n    localN = vec3<f32>(select(1.0, -1.0, localP.x < 0.0), 0.0, 0.0);\n  } else if (q.y >= q.z) {\n    gap = q.y;\n    localN = vec3<f32>(0.0, select(1.0, -1.0, localP.y < 0.0), 0.0);\n  } else {\n    gap = q.z;\n    localN = vec3<f32>(0.0, 0.0, select(1.0, -1.0, localP.z < 0.0));\n  }\n  return vec4<f32>(quat_rotate(c.quat, localN), gap);\n}\n\n@compute @workgroup_size(64)\nfn nn_propose_dat_init(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n\n  let curVec = candPin[i];\n  let flags = bitcast<u32>(curVec.w);\n  if ((flags & 0x8000u) != 0u) {\n    dispBuf[i] = vec4<f32>(0.0);\n    atomicStore(&fractionsU32[i], bitcast<u32>(1.0));\n    return;\n  }\n  let cur = curVec.xyz;\n  let isPinned = (flags & 1u) != 0u;\n\n  var d: vec3<f32>;\n  if (isPinned) {\n    d = pinTargets[i].xyz - cur;\n  } else {\n    let g = (flags >> 1u) & 0x3fffu;\n    let stepScale = exp(groupState[g].xyz);\n    d = stepScale * direction[i].xyz;\n  }\n\n  // Analytic collider anti-tunneling sliding DAT projection (normal-only clamp preserves tangential rolling)\n  if (!isPinned && dot(d, d) > 0.0 && params.numColliders > 0u) {\n    let bIdx = (flags >> 16u) & 0x0fffu;\n    let cullBase = bIdx * CULL_STRIDE;\n    let cullCount = bodyCull[cullBase];\n    let minGap = 1e-5;\n    let isOverflow = cullCount == CULL_OVERFLOW;\n    let bFilter = select(0xffffffffu, bodyCull[cullBase + 1u], isOverflow);\n    let loopCount = select(cullCount, params.numColliders, isOverflow);\n    // Normal-only projection strictly shrinks |d|, so dMax is a sound upper bound across the entire loop\n    let dMax = length(d) + minGap + 1e-5;\n    var hasPlane = false;\n    // Phase 0: non-plane colliders first (defers planes so no collider pushes vertices through a floor/wall plane)\n    for (var kIdx = 0u; kIdx < loopCount; kIdx = kIdx + 1u) {\n      let cIdx = select(bodyCull[cullBase + 2u + kIdx], kIdx, isOverflow);\n      let cInfo = colliders[cIdx].info;\n      let cP0 = colliders[cIdx].p0;\n      if (isOverflow && (cInfo.y < 0.5 || !filters_match(bFilter, bitcast<u32>(cP0.w)))) { continue; }\n      let ctype = u32(cInfo.x + 0.5);\n      if (ctype == 0u) {\n        hasPlane = true;\n        continue;\n      }\n      let cP1 = colliders[cIdx].p1;\n      if (ctype == 2u) {\n        let thr = cInfo.w + dMax;\n        let lo = min(cP0.xyz, cP1.xyz) - vec3<f32>(thr);\n        let hi = max(cP0.xyz, cP1.xyz) + vec3<f32>(thr);\n        if (cur.x < lo.x || cur.y < lo.y || cur.z < lo.z || cur.x > hi.x || cur.y > hi.y || cur.z > hi.z) { continue; }\n      } else if (ctype == 1u) {\n        let dv = cur - cP0.xyz;\n        let thr = cInfo.w + dMax;\n        if (dot(dv, dv) >= thr * thr) { continue; }\n      } else if (ctype == 3u) {\n        let dv = cur - cP0.xyz;\n        let thr = length(cP1.xyz) + dMax;\n        if (dot(dv, dv) >= thr * thr) { continue; }\n      } else {\n        let dv = cur - cP0.xyz;\n        let thr = sqrt(cInfo.w * cInfo.w + cP1.x * cP1.x) + dMax;\n        if (dot(dv, dv) >= thr * thr) { continue; }\n      }\n      let col = colliders[cIdx];\n      let gn = eval_sdf_gap_normal(col, cur);\n      let s0 = gn.w - minGap;\n      let dn = dot(gn.xyz, d);\n      if (s0 + dn < 0.0 && dn < 0.0) {\n        let allow = max(max(s0, 0.0) * params.gamma, 1e-4);\n        if (dn < -allow) {\n          d = d + ((-allow) - dn) * gn.xyz;\n        }\n      }\n    }\n    // Phase 1: plane boundaries (floors/walls) enforced last\n    if (hasPlane) {\n      for (var kIdx = 0u; kIdx < loopCount; kIdx = kIdx + 1u) {\n        let cIdx = select(bodyCull[cullBase + 2u + kIdx], kIdx, isOverflow);\n        let cInfo = colliders[cIdx].info;\n        if (u32(cInfo.x + 0.5) != 0u) { continue; }\n        let cP0 = colliders[cIdx].p0;\n        if (isOverflow && (cInfo.y < 0.5 || !filters_match(bFilter, bitcast<u32>(cP0.w)))) { continue; }\n        let n = cP0.xyz;\n        let s0 = dot(cur, n) - colliders[cIdx].p1.x - minGap;\n        let dn = dot(n, d);\n        if (s0 + dn < 0.0 && dn < 0.0) {\n          let allow = max(max(s0, 0.0) * params.gamma, 1e-4);\n          if (dn < -allow) {\n            d = d + ((-allow) - dn) * n;\n          }\n        }\n      }\n    }\n  }\n\n  dispBuf[i] = vec4<f32>(d, 0.0);\n  atomicStore(&fractionsU32[i], bitcast<u32>(1.0));\n}\n", Me = "// Adaptive & fused Face+Edge exclusive prefix sum for spatial hash histograms.\n// Supports TWO tiers via unified [face | edge] buffers (wgId.y = 0 for faces, 1 for edges):\n//   - Small tier (2,048 cells): `scan_single_2048` finishes BOTH face & edge scans in ONE dispatch!\n//   - Large tier (32,768 cells): 3-level Blelloch scan finishes BOTH face & edge scans in 3 dispatches (vs 6).\n// Always writes finalized offsets into `counts` in-place so `counts` acts immediately as scatter cursors.\n// Storage buffers: 3 (<= 8 WebGPU baseline limit).\n\nstruct ScanParams {\n  hashCells: u32,      // 2048 or 32768\n  offsetsStride: u32,  // hashCells + 2 (leaves room for [total, cellSize])\n  blocksPerGrid: u32,  // hashCells / 256 (8 or 128)\n  _pad: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: ScanParams;\n@group(0) @binding(1) var<storage, read_write> counts: array<u32>;    // length 2 * hashCells\n@group(0) @binding(2) var<storage, read_write> offsets: array<u32>;   // length 2 * (hashCells + 2)\n@group(0) @binding(3) var<storage, read_write> blockSums: array<u32>; // length 2 * 128\n\nvar<workgroup> temp: array<u32, 256>;\n\n// ── Small Tier: 1-Pass 2048-Element Scan (wgId.x = 0 faces, 1 edges) ────────\n@compute @workgroup_size(256)\nfn scan_single_2048(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let grid = wgId.x; // 0 = faces, 1 = edges\n  let tid = lid.x;\n  let cBase = grid * params.hashCells + tid * 8u;\n  let oBase = grid * params.offsetsStride + tid * 8u;\n\n  var v0 = counts[cBase + 0u];\n  var v1 = counts[cBase + 1u];\n  var v2 = counts[cBase + 2u];\n  var v3 = counts[cBase + 3u];\n  var v4 = counts[cBase + 4u];\n  var v5 = counts[cBase + 5u];\n  var v6 = counts[cBase + 6u];\n  var v7 = counts[cBase + 7u];\n\n  // Local exclusive prefix sum of 8 elements\n  let s0 = 0u;\n  let s1 = v0;\n  let s2 = s1 + v1;\n  let s3 = s2 + v2;\n  let s4 = s3 + v3;\n  let s5 = s4 + v4;\n  let s6 = s5 + v5;\n  let s7 = s6 + v6;\n  let localSum = s7 + v7;\n\n  temp[tid] = localSum;\n  workgroupBarrier();\n\n  // Blelloch up-sweep over 256 thread sums\n  var offset = 1u;\n  for (var d = 128u; d > 0u; d = d >> 1u) {\n    if (tid < d) {\n      let ai = offset * (2u * tid + 1u) - 1u;\n      let bi = offset * (2u * tid + 2u) - 1u;\n      temp[bi] = temp[bi] + temp[ai];\n    }\n    offset = offset << 1u;\n    workgroupBarrier();\n  }\n\n  if (tid == 0u) {\n    offsets[grid * params.offsetsStride + params.hashCells] = temp[255u];\n    temp[255u] = 0u;\n  }\n  workgroupBarrier();\n\n  // Blelloch down-sweep\n  for (var d = 1u; d < 256u; d = d << 1u) {\n    offset = offset >> 1u;\n    if (tid < d) {\n      let ai = offset * (2u * tid + 1u) - 1u;\n      let bi = offset * (2u * tid + 2u) - 1u;\n      let t = temp[ai];\n      temp[ai] = temp[bi];\n      temp[bi] = temp[bi] + t;\n    }\n    workgroupBarrier();\n  }\n\n  let prefix = temp[tid];\n  let r0 = prefix + s0;\n  let r1 = prefix + s1;\n  let r2 = prefix + s2;\n  let r3 = prefix + s3;\n  let r4 = prefix + s4;\n  let r5 = prefix + s5;\n  let r6 = prefix + s6;\n  let r7 = prefix + s7;\n\n  offsets[oBase + 0u] = r0; counts[cBase + 0u] = r0;\n  offsets[oBase + 1u] = r1; counts[cBase + 1u] = r1;\n  offsets[oBase + 2u] = r2; counts[cBase + 2u] = r2;\n  offsets[oBase + 3u] = r3; counts[cBase + 3u] = r3;\n  offsets[oBase + 4u] = r4; counts[cBase + 4u] = r4;\n  offsets[oBase + 5u] = r5; counts[cBase + 5u] = r5;\n  offsets[oBase + 6u] = r6; counts[cBase + 6u] = r6;\n  offsets[oBase + 7u] = r7; counts[cBase + 7u] = r7;\n}\n\n// ── Large Tier: Fused 3-Level Blelloch Scan (wgId.y = 0 faces, 1 edges) ─────\n@compute @workgroup_size(128)\nfn scan_blocks(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let grid = wgId.y;\n  let tid = lid.x;\n  let cBase = grid * params.hashCells + wgId.x * 256u;\n  let oBase = grid * params.offsetsStride + wgId.x * 256u;\n  temp[2u * tid] = counts[cBase + 2u * tid];\n  temp[2u * tid + 1u] = counts[cBase + 2u * tid + 1u];\n\n  var offset = 1u;\n  for (var d = 128u; d > 0u; d = d >> 1u) {\n    workgroupBarrier();\n    if (tid < d) {\n      let ai = offset * (2u * tid + 1u) - 1u;\n      let bi = offset * (2u * tid + 2u) - 1u;\n      temp[bi] = temp[bi] + temp[ai];\n    }\n    offset = offset << 1u;\n  }\n\n  if (tid == 0u) {\n    blockSums[grid * 128u + wgId.x] = temp[255u];\n    temp[255u] = 0u;\n  }\n\n  for (var d = 1u; d < 256u; d = d << 1u) {\n    offset = offset >> 1u;\n    workgroupBarrier();\n    if (tid < d) {\n      let ai = offset * (2u * tid + 1u) - 1u;\n      let bi = offset * (2u * tid + 2u) - 1u;\n      let t = temp[ai];\n      temp[ai] = temp[bi];\n      temp[bi] = temp[bi] + t;\n    }\n  }\n  workgroupBarrier();\n\n  offsets[oBase + 2u * tid] = temp[2u * tid];\n  offsets[oBase + 2u * tid + 1u] = temp[2u * tid + 1u];\n}\n\nvar<workgroup> tempB: array<u32, 128>;\n\n@compute @workgroup_size(64)\nfn scan_block_sums(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let grid = wgId.y;\n  let tid = lid.x;\n  let bBase = grid * 128u;\n  tempB[2u * tid] = blockSums[bBase + 2u * tid];\n  tempB[2u * tid + 1u] = blockSums[bBase + 2u * tid + 1u];\n\n  var offset = 1u;\n  for (var d = 64u; d > 0u; d = d >> 1u) {\n    workgroupBarrier();\n    if (tid < d) {\n      let ai = offset * (2u * tid + 1u) - 1u;\n      let bi = offset * (2u * tid + 2u) - 1u;\n      tempB[bi] = tempB[bi] + tempB[ai];\n    }\n    offset = offset << 1u;\n  }\n\n  if (tid == 0u) {\n    offsets[grid * params.offsetsStride + params.hashCells] = tempB[127u];\n    tempB[127u] = 0u;\n  }\n\n  for (var d = 1u; d < 128u; d = d << 1u) {\n    offset = offset >> 1u;\n    workgroupBarrier();\n    if (tid < d) {\n      let ai = offset * (2u * tid + 1u) - 1u;\n      let bi = offset * (2u * tid + 2u) - 1u;\n      let t = tempB[ai];\n      tempB[ai] = tempB[bi];\n      tempB[bi] = tempB[bi] + t;\n    }\n  }\n  workgroupBarrier();\n\n  blockSums[bBase + 2u * tid] = tempB[2u * tid];\n  blockSums[bBase + 2u * tid + 1u] = tempB[2u * tid + 1u];\n}\n\n@compute @workgroup_size(128)\nfn scan_add_offsets(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let grid = wgId.y;\n  let tid = lid.x;\n  let cBase = grid * params.hashCells + wgId.x * 256u;\n  let oBase = grid * params.offsetsStride + wgId.x * 256u;\n  let add = blockSums[grid * 128u + wgId.x];\n  let v0 = offsets[oBase + 2u * tid] + add;\n  let v1 = offsets[oBase + 2u * tid + 1u] + add;\n  offsets[oBase + 2u * tid] = v0;\n  offsets[oBase + 2u * tid + 1u] = v1;\n  counts[cBase + 2u * tid] = v0;\n  counts[cBase + 2u * tid + 1u] = v1;\n}\n", Ne = "// Adaptive 2-Tier AABB-rasterized multi-cell spatial hash builder:\n//   - Small tier (HASH_CELLS = 2,048):  Fine 16x16x6 (0..1,535) + Coarse 8x8x4 (1,536..1,791) + ovBucket (2,047)\n//   - Large tier (HASH_CELLS = 32,768): Fine 32x32x29 (0..29,695) + Coarse 16x16x8 (29,696..31,743) + ovBucket (32,767)\n// Uses a 64-bin half-octave IEEE-754 exponent histogram (scale-invariant from 15 um to 24 km) to select:\n//   - fineCell (~65th percentile extent) for dense/fine regions\n//   - coarseCell (~99th percentile extent, enabled when coarseCell > 1.35 * fineCell) for larger primitives\n//   - ovBucket (mathematically bounded <= 32) for extreme mega-outliers (e.g., 4 m floor triangles).\n// Every regular primitive in either tier spans at most 2x2x2 = 8 cells, eliminating both +/- 0.5*maxExt bloat\n// and mixed-scale bucket poisoning on non-uniform meshes.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nstruct HashBuildParams {\n  numPrims: u32,\n  primKind: u32,    // 0 = triangles (vec4<u32> faces), 1 = edges (vec2<u32> edges)\n  queryRadius: f32,\n  hashCells: u32,   // 2048 or 32768\n  maskXY: u32,      // 15 or 31\n  shiftY: u32,      // 4 or 5\n  shiftZ: u32,      // 8 or 10\n  modZ: i32,        // 6 or 29\n}\n\nconst META_HIST_OFFSET: u32 = 4u;\nconst HIST_BINS: u32 = 64u;\nconst HIST_BIAS: i32 = 220;\n\n@group(0) @binding(0) var<uniform> params: HashBuildParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> primsU32: array<u32>; // 4 u32/face OR 2 u32/edge\n@group(0) @binding(3) var<storage, read_write> centers: array<vec4<f32>>; // [2*p]=vec4(lo, ext), [2*p+1]=vec4(hi, bitcast(bFilter))\n@group(0) @binding(4) var<storage, read_write> countsOrCursors: array<atomic<u32>>; // length 2 * hashCells\n@group(0) @binding(5) var<storage, read_write> metaU32: array<atomic<u32>>;         // [0]=active, [1]=fineCell, [2]=maxExt, [3]=coarseCell, [4..67]=hist\n@group(0) @binding(6) var<storage, read_write> orderOut: array<vec4<f32>>;          // [2*s]=vec4(lo, bitcast(p)), [2*s+1]=vec4(hi, bitcast(bFilter))\n@group(0) @binding(7) var<storage, read_write> offsetsOut: array<u32>;              // length 2 * (hashCells + 3) + 2 * numBodies\n\nvar<workgroup> smHist: array<atomic<u32>, 64>;\nvar<workgroup> smActive: atomic<u32>;\nvar<workgroup> smMaxExt: atomic<u32>;\nvar<workgroup> smFineCell: f32;\nvar<workgroup> smCoarseCell: f32;\n\nfn is_finite_f32(x: f32) -> bool {\n  return (x == x) && (abs(x) < 1e30);\n}\n\nfn is_finite_vec3(v: vec3<f32>) -> bool {\n  return is_finite_f32(v.x) && is_finite_f32(v.y) && is_finite_f32(v.z);\n}\n\nfn mod_pos(v: i32, m: i32) -> u32 {\n  let r = v % m;\n  return u32(select(r, r + m, r < 0));\n}\n\nfn is_2x2x2(cLo: vec3<i32>, cHi: vec3<i32>) -> bool {\n  let d = cHi - cLo;\n  return d.x >= 0 && d.y >= 0 && d.z >= 0 && d.x <= 1 && d.y <= 1 && d.z <= 1;\n}\n\n@compute @workgroup_size(64)\nfn hash_centers_extent(\n  @builtin(global_invocation_id) gid: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let p = gid.x;\n  let lane = lid.x;\n\n  atomicStore(&smHist[lane], 0u);\n  if (lane == 0u) {\n    atomicStore(&smActive, 0u);\n    atomicStore(&smMaxExt, 0u);\n  }\n  workgroupBarrier();\n\n  if (p < params.numPrims) {\n    let bodyMetaBase = (params.hashCells + 3u) * 2u;\n    var lo = vec3<f32>(0.0);\n    var hi = vec3<f32>(0.0);\n    var skip = false;\n    var bFilter = 0xffffffffu;\n    if (params.primKind == 0u) {\n      let va = candPin[primsU32[p * 4u]];\n      let flags = bitcast<u32>(va.w);\n      let bIdx = (flags >> 16u) & 0x0fffu;\n      let needsHash = offsetsOut[bodyMetaBase + bIdx * 2u + 1u];\n      skip = ((flags & 0x20000000u) != 0u) || (needsHash == 0u);\n      if (!skip) {\n        bFilter = offsetsOut[bodyMetaBase + bIdx * 2u + 0u];\n        let a = va.xyz;\n        let b = candPin[primsU32[p * 4u + 1u]].xyz;\n        let c = candPin[primsU32[p * 4u + 2u]].xyz;\n        if (!is_finite_vec3(a) || !is_finite_vec3(b) || !is_finite_vec3(c)) {\n          skip = true;\n        } else {\n          lo = min(a, min(b, c));\n          hi = max(a, max(b, c));\n        }\n      }\n    } else {\n      let va = candPin[primsU32[p * 2u]];\n      let flags = bitcast<u32>(va.w);\n      let bIdx = (flags >> 16u) & 0x0fffu;\n      let needsHash = offsetsOut[bodyMetaBase + bIdx * 2u + 1u];\n      skip = ((flags & 0x20000000u) != 0u) || (needsHash == 0u);\n      if (!skip) {\n        bFilter = offsetsOut[bodyMetaBase + bIdx * 2u + 0u];\n        let a = va.xyz;\n        let b = candPin[primsU32[p * 2u + 1u]].xyz;\n        if (!is_finite_vec3(a) || !is_finite_vec3(b)) {\n          skip = true;\n        } else {\n          lo = min(a, b);\n          hi = max(a, b);\n        }\n      }\n    }\n\n    if (skip) {\n      centers[p * 2u] = vec4<f32>(0.0, 0.0, 0.0, -1.0);\n      centers[p * 2u + 1u] = vec4<f32>(0.0);\n    } else {\n      let ext = max(hi.x - lo.x, max(hi.y - lo.y, hi.z - lo.z));\n      centers[p * 2u] = vec4<f32>(lo, ext);\n      centers[p * 2u + 1u] = vec4<f32>(hi, bitcast<f32>(bFilter));\n      let rawBin = i32(bitcast<u32>(max(ext, 1e-6)) >> 22u) - HIST_BIAS;\n      let bin = u32(clamp(rawBin, 0, i32(HIST_BINS - 1u)));\n      atomicAdd(&smHist[bin], 1u);\n      atomicAdd(&smActive, 1u);\n      if (ext > 0.0) {\n        atomicMax(&smMaxExt, bitcast<u32>(ext));\n      }\n    }\n  }\n\n  workgroupBarrier();\n  let h = atomicLoad(&smHist[lane]);\n  if (h > 0u) {\n    atomicAdd(&metaU32[META_HIST_OFFSET + lane], h);\n  }\n  if (lane == 0u) {\n    let act = atomicLoad(&smActive);\n    if (act > 0u) {\n      atomicAdd(&metaU32[0u], act);\n    }\n    let mExt = atomicLoad(&smMaxExt);\n    if (mExt > 0u) {\n      atomicMax(&metaU32[2u], mExt);\n    }\n  }\n}\n\n@compute @workgroup_size(64)\nfn hash_keys_histogram(\n  @builtin(global_invocation_id) gid: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let p = gid.x;\n  let lane = lid.x;\n\n  // Cooperatively load the 64-bin histogram into shared memory in 1 coalesced transaction\n  atomicStore(&smHist[lane], atomicLoad(&metaU32[META_HIST_OFFSET + lane]));\n  workgroupBarrier();\n  if (lane == 0u) {\n    let total = atomicLoad(&metaU32[0u]);\n    let maxExt = bitcast<f32>(atomicLoad(&metaU32[2u]));\n    let maxOv = min(32u, max(4u, total >> 6u));\n    // Target ~60% of primitives in Tier 0 (Fine) and ~40% in Tier 1 (Coarse) when mixed-scale\n    let fineTail = max(maxOv, (total * 40u) / 100u);\n    var above = 0u;\n    var coarseBin = 0u;\n    var fineBin = 0u;\n    var foundCoarse = false;\n    for (var b = i32(HIST_BINS) - 1; b >= 0; b = b - 1) {\n      above = above + atomicLoad(&smHist[u32(b)]);\n      if (!foundCoarse && above > maxOv) {\n        coarseBin = u32(b);\n        foundCoarse = true;\n      }\n      if (above > fineTail) {\n        fineBin = u32(b);\n        break;\n      }\n    }\n    let minCell = params.queryRadius * 2.0;\n    let coarseUpper = bitcast<f32>((coarseBin + u32(HIST_BIAS) + 1u) << 22u);\n    let fineUpper = bitcast<f32>((fineBin + u32(HIST_BIAS) + 1u) << 22u);\n    let pCoarse = select(0.0, min(coarseUpper, maxExt), total > 0u && maxExt > 0.0);\n    let pFine = select(0.0, min(fineUpper, maxExt), total > 0u && maxExt > 0.0);\n    let coarseCand = max(pCoarse, minCell) * 1.001 + 1e-6;\n    let fineCand = max(pFine, minCell) * 1.001 + 1e-6;\n\n    // Activate 2-tier mode only when mesh has meaningful scale spread (> 1.35x);\n    // uniform meshes stay single-tier (coarseCell = 0.0) with zero Tier-1 query cost.\n    var fineVal = coarseCand;\n    var coarseVal = 0.0;\n    if (coarseCand > fineCand * 1.35) {\n      fineVal = fineCand;\n      coarseVal = coarseCand;\n    }\n    smFineCell = fineVal;\n    smCoarseCell = coarseVal;\n    if (p == 0u) {\n      let fineBits = bitcast<u32>(fineVal);\n      let coarseBits = bitcast<u32>(coarseVal);\n      let offsetsBase = params.primKind * (params.hashCells + 3u);\n      atomicStore(&metaU32[1u], fineBits);\n      atomicStore(&metaU32[3u], coarseBits);\n      offsetsOut[offsetsBase + params.hashCells + 1u] = fineBits;\n      offsetsOut[offsetsBase + params.hashCells + 2u] = coarseBits;\n    }\n  }\n  let fineCell = workgroupUniformLoad(&smFineCell);\n  let coarseCell = workgroupUniformLoad(&smCoarseCell);\n  if (p >= params.numPrims) { return; }\n\n  let loExt = centers[p * 2u];\n  if (!(loExt.w >= 0.0) || !is_finite_f32(loExt.w)) { return; }\n  let hi = centers[p * 2u + 1u].xyz;\n  let invFine = 1.0 / fineCell;\n  let cLoF = vec3<i32>(floor(loExt.xyz * invFine));\n  let cHiF = vec3<i32>(floor(hi * invFine));\n  let countsBase = params.primKind * params.hashCells;\n\n  if (is_2x2x2(cLoF, cHiF)) {\n    let modZu = u32(params.modZ);\n    var kz = mod_pos(cLoF.z, params.modZ);\n    let nZ = u32(cHiF.z - cLoF.z + 1);\n    for (var dz = 0u; dz < nZ; dz = dz + 1u) {\n      let kzOff = kz << params.shiftZ;\n      for (var gy = cLoF.y; gy <= cHiF.y; gy = gy + 1) {\n        let rowBase = kzOff | ((u32(gy) & params.maskXY) << params.shiftY);\n        for (var gx = cLoF.x; gx <= cHiF.x; gx = gx + 1) {\n          let key = rowBase | (u32(gx) & params.maskXY);\n          atomicAdd(&countsOrCursors[countsBase + key], 1u);\n        }\n      }\n      kz = select(kz + 1u, 0u, kz + 1u == modZu);\n    }\n  } else if (coarseCell > 0.0) {\n    let invCoarse = 1.0 / coarseCell;\n    let cLoC = vec3<i32>(floor(loExt.xyz * invCoarse));\n    let cHiC = vec3<i32>(floor(hi * invCoarse));\n    if (is_2x2x2(cLoC, cHiC)) {\n      let isLarge = params.hashCells > 4096u;\n      let coarseBase = select(1536u, 29696u, isLarge);\n      let cMaskXY = select(7u, 15u, isLarge);\n      let cShiftY = select(3u, 4u, isLarge);\n      let cShiftZ = select(6u, 8u, isLarge);\n      let cMaskZ = select(3u, 7u, isLarge);\n      for (var gz = cLoC.z; gz <= cHiC.z; gz = gz + 1) {\n        let kzOff = (u32(gz) & cMaskZ) << cShiftZ;\n        for (var gy = cLoC.y; gy <= cHiC.y; gy = gy + 1) {\n          let rowBase = coarseBase + (kzOff | ((u32(gy) & cMaskXY) << cShiftY));\n          for (var gx = cLoC.x; gx <= cHiC.x; gx = gx + 1) {\n            let key = rowBase + (u32(gx) & cMaskXY);\n            atomicAdd(&countsOrCursors[countsBase + key], 1u);\n          }\n        }\n      }\n    } else {\n      atomicAdd(&countsOrCursors[countsBase + params.hashCells - 1u], 1u);\n    }\n  } else {\n    atomicAdd(&countsOrCursors[countsBase + params.hashCells - 1u], 1u);\n  }\n}\n\n@compute @workgroup_size(64)\nfn hash_scatter(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let p = gid.x;\n  if (p >= params.numPrims) { return; }\n\n  let loExt = centers[p * 2u];\n  if (!(loExt.w >= 0.0) || !is_finite_f32(loExt.w)) { return; }\n  let fineCell = bitcast<f32>(atomicLoad(&metaU32[1u]));\n  if (!(fineCell > 0.0)) { return; }\n  let coarseCell = bitcast<f32>(atomicLoad(&metaU32[3u]));\n  let invFine = 1.0 / fineCell;\n  let lo = loExt.xyz;\n  let hiAndFilter = centers[p * 2u + 1u];\n  let hi = hiAndFilter.xyz;\n  let cLoF = vec3<i32>(floor(lo * invFine));\n  let cHiF = vec3<i32>(floor(hi * invFine));\n  let countsBase = params.primKind * params.hashCells;\n  let entry0 = vec4<f32>(lo, bitcast<f32>(p));\n\n  if (is_2x2x2(cLoF, cHiF)) {\n    let modZu = u32(params.modZ);\n    var kz = mod_pos(cLoF.z, params.modZ);\n    let nZ = u32(cHiF.z - cLoF.z + 1);\n    for (var dz = 0u; dz < nZ; dz = dz + 1u) {\n      let kzOff = kz << params.shiftZ;\n      for (var gy = cLoF.y; gy <= cHiF.y; gy = gy + 1) {\n        let rowBase = kzOff | ((u32(gy) & params.maskXY) << params.shiftY);\n        for (var gx = cLoF.x; gx <= cHiF.x; gx = gx + 1) {\n          let key = rowBase | (u32(gx) & params.maskXY);\n          let slot = atomicAdd(&countsOrCursors[countsBase + key], 1u);\n          orderOut[slot * 2u] = entry0;\n          orderOut[slot * 2u + 1u] = hiAndFilter;\n        }\n      }\n      kz = select(kz + 1u, 0u, kz + 1u == modZu);\n    }\n  } else if (coarseCell > 0.0) {\n    let invCoarse = 1.0 / coarseCell;\n    let cLoC = vec3<i32>(floor(lo * invCoarse));\n    let cHiC = vec3<i32>(floor(hi * invCoarse));\n    if (is_2x2x2(cLoC, cHiC)) {\n      let isLarge = params.hashCells > 4096u;\n      let coarseBase = select(1536u, 29696u, isLarge);\n      let cMaskXY = select(7u, 15u, isLarge);\n      let cShiftY = select(3u, 4u, isLarge);\n      let cShiftZ = select(6u, 8u, isLarge);\n      let cMaskZ = select(3u, 7u, isLarge);\n      for (var gz = cLoC.z; gz <= cHiC.z; gz = gz + 1) {\n        let kzOff = (u32(gz) & cMaskZ) << cShiftZ;\n        for (var gy = cLoC.y; gy <= cHiC.y; gy = gy + 1) {\n          let rowBase = coarseBase + (kzOff | ((u32(gy) & cMaskXY) << cShiftY));\n          for (var gx = cLoC.x; gx <= cHiC.x; gx = gx + 1) {\n            let key = rowBase + (u32(gx) & cMaskXY);\n            let slot = atomicAdd(&countsOrCursors[countsBase + key], 1u);\n            orderOut[slot * 2u] = entry0;\n            orderOut[slot * 2u + 1u] = hiAndFilter;\n          }\n        }\n      }\n    } else {\n      let slot = atomicAdd(&countsOrCursors[countsBase + params.hashCells - 1u], 1u);\n      orderOut[slot * 2u] = entry0;\n      orderOut[slot * 2u + 1u] = hiAndFilter;\n    }\n  } else {\n    let slot = atomicAdd(&countsOrCursors[countsBase + params.hashCells - 1u], 1u);\n    orderOut[slot * 2u] = entry0;\n    orderOut[slot * 2u + 1u] = hiAndFilter;\n  }\n}\n", Pe = "// Adaptive 2-Tier AABB-rasterized multi-cell + oversized-bucket Vertex-Triangle (VT) broadphase & narrowphase query.\n// Supports per-body `selfContact` opt-out (bit 30 of candPin.w) while keeping inter-body contact active.\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct QueryVtParams {\n  numVerts: u32,\n  numFaces: u32,\n  queryRadius: f32,\n  vtCap: u32,\n  hashCells: u32,\n  maskXY: u32,\n  shiftY: u32,\n  shiftZ: u32,\n  modZ: i32,\n  offsetsBase: u32,\n  _pad0: u32,\n  _pad1: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: QueryVtParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> surfFaces: array<vec4<u32>>; // w = bodyIdx\n@group(0) @binding(3) var<storage, read> hashOffsets: array<u32>;\n@group(0) @binding(4) var<storage, read> hashOrder: array<vec4<f32>>; // [2*s]=vec4(lo, bitcast(f)), [2*s+1]=vec4(hi, bitcast(bFilter))\n@group(0) @binding(5) var<storage, read> filterRowPtr: array<u32>;\n@group(0) @binding(6) var<storage, read> filterColIdx: array<u32>;\n@group(0) @binding(7) var<storage, read_write> vtPairs: array<vec2<u32>>;\n@group(0) @binding(8) var<storage, read_write> counters: array<atomic<u32>>; // [0]=vtCount, [2]=vtOverflow\n\nfn is_finite_vec3(v: vec3<f32>) -> bool {\n  return (v.x == v.x) && (v.y == v.y) && (v.z == v.z) &&\n         (abs(v.x) < 1e30) && (abs(v.y) < 1e30) && (abs(v.z) < 1e30);\n}\n\nfn mod_pos(v: i32, m: i32) -> u32 {\n  let r = v % m;\n  return u32(select(r, r + m, r < 0));\n}\n\nfn point_segment_sq(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>) -> f32 {\n  let d = b - a;\n  let denom = dot(d, d);\n  var t = 0.0;\n  if (denom > 0.0) {\n    t = clamp(dot(p - a, d) / denom, 0.0, 1.0);\n  }\n  let diff = p - (a + t * d);\n  return dot(diff, diff);\n}\n\nfn point_triangle_dist_sq(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>, c: vec3<f32>, rSq: f32) -> f32 {\n  let ab = b - a;\n  let ac = c - a;\n  let n = cross(ab, ac);\n  let areaSq = dot(n, n);\n  if (areaSq > 0.0) {\n    let pa = p - a;\n    let pn = dot(pa, n);\n    // 6-FLOP infinite-plane slab early-out: if perpendicular plane distance >= r, triangle distance >= r\n    let planeDistSqScaled = pn * pn;\n    if (planeDistSqScaled >= rSq * areaSq * 1.0001) {\n      return rSq;\n    }\n    let v = dot(cross(pa, ac), n) / areaSq;\n    let w = dot(cross(ab, pa), n) / areaSq;\n    if (v >= 0.0 && w >= 0.0 && (1.0 - v - w) >= 0.0) {\n      return planeDistSqScaled / areaSq;\n    }\n  }\n  let d0 = point_segment_sq(p, a, b);\n  let d1 = point_segment_sq(p, b, c);\n  let d2 = point_segment_sq(p, c, a);\n  return min(d0, min(d1, d2));\n}\n\nfn is_filtered_range(loIn: u32, hiIn: u32, f: u32) -> bool {\n  var lo = loIn;\n  var hi = hiIn;\n  while (lo < hi) {\n    let mid = (lo + hi) >> 1u;\n    let val = filterColIdx[mid];\n    if (val == f) { return true; }\n    if (val < f) { lo = mid + 1u; } else { hi = mid; }\n  }\n  return false;\n}\n\nvar<workgroup> smBuckets: array<atomic<u32>, 16>;\n\n// Squared BUCKET_FRACS matching [0.00, 0.10, 0.15, 0.20, 0.25, 0.30, 0.36, 0.42, 0.48, 0.54, 0.60, 0.66, 0.72, 0.78, 0.85, 0.92]\nvar<private> BUCKET_FRACS: array<f32, 16> = array<f32, 16>(\n  0.00, 0.10, 0.15, 0.20, 0.25, 0.30, 0.36, 0.42,\n  0.48, 0.54, 0.60, 0.66, 0.72, 0.78, 0.85, 0.92,\n);\n\nfn dist_bucket(d2: f32, queryRadius: f32) -> u32 {\n  let rScale = queryRadius * 1.002;\n  var b = 0u;\n  let t8 = BUCKET_FRACS[b + 8u] * rScale + 2e-5;\n  if (d2 >= t8 * t8) { b = b + 8u; }\n  let t4 = BUCKET_FRACS[b + 4u] * rScale + 2e-5;\n  if (d2 >= t4 * t4) { b = b + 4u; }\n  let t2 = BUCKET_FRACS[b + 2u] * rScale + 2e-5;\n  if (d2 >= t2 * t2) { b = b + 2u; }\n  let t1 = BUCKET_FRACS[b + 1u] * rScale + 2e-5;\n  if (d2 >= t1 * t1) { b = b + 1u; }\n  return b;\n}\n\nfn filters_match(fA: u32, fB: u32) -> bool {\n  return (((fA & 0xffffu) & (fB >> 16u)) != 0u) && (((fB & 0xffffu) & (fA >> 16u)) != 0u);\n}\n\nfn test_vt_face(\n  v: u32,\n  p: vec3<f32>,\n  f: u32,\n  rSq: f32,\n  allowSelf: bool,\n  vBody: u32,\n  vInactive: bool,\n  vFilter: u32,\n  fFilter: u32,\n  filtLo: u32,\n  filtHi: u32,\n) {\n  // Early filter rejection skips random surfFaces + candPin loads for excluded cloth neighbors\n  if (filtLo < filtHi && is_filtered_range(filtLo, filtHi, f)) { return; }\n  let tri = surfFaces[f];\n  if (tri.w == vBody) {\n    if (!allowSelf) { return; }\n  } else {\n    if (!filters_match(vFilter, fFilter)) { return; }\n  }\n  if (v == tri.x || v == tri.y || v == tri.z) { return; }\n\n  let va = candPin[tri.x];\n  let fFlags = bitcast<u32>(va.w);\n  if ((fFlags & 0x20000000u) != 0u) { return; }\n  if (vInactive && (fFlags & 0x8000u) != 0u) { return; }\n  let a = va.xyz;\n  let b = candPin[tri.y].xyz;\n  let c = candPin[tri.z].xyz;\n  let d2 = point_triangle_dist_sq(p, a, b, c, rSq);\n  if (!(d2 < rSq)) { return; }\n\n  let slot = atomicAdd(&counters[0], 1u);\n  if (slot < params.vtCap) {\n    let bucket = dist_bucket(d2, params.queryRadius);\n    vtPairs[slot] = vec2<u32>(v, (f & 0x0fffffffu) | (bucket << 28u));\n    atomicAdd(&smBuckets[bucket], 1u);\n  } else {\n    atomicAdd(&counters[2], 1u);\n  }\n}\n\nfn run_query_vt(v: u32) {\n  if (v >= params.numVerts || params.numFaces == 0u) { return; }\n\n  let flags = bitcast<u32>(candPin[v].w);\n  // Bit 31 marks surface vertices; bit 29 marks disabled/padding vertices\n  if ((flags & 0x80000000u) == 0u || (flags & 0x20000000u) != 0u) { return; }\n  let allowSelf = (flags & 0x40000000u) != 0u;\n  let vInactive = (flags & 0x8000u) != 0u;\n  let vBody = (flags >> 16u) & 0x0fffu;\n\n  let bodyMetaBase = (params.hashCells + 3u) * 2u;\n  if (hashOffsets[bodyMetaBase + vBody * 2u + 1u] == 0u) { return; }\n  let vFilter = hashOffsets[bodyMetaBase + vBody * 2u + 0u];\n\n  let p = candPin[v].xyz;\n  if (!is_finite_vec3(p)) { return; }\n  let oBase = params.offsetsBase;\n  let fineCell = bitcast<f32>(hashOffsets[oBase + params.hashCells + 1u]);\n  if (!(fineCell > 0.0)) { return; }\n  let coarseCell = bitcast<f32>(hashOffsets[oBase + params.hashCells + 2u]);\n\n  let filtLo = filterRowPtr[v];\n  let filtHi = filterRowPtr[v + 1u];\n\n  let r = params.queryRadius;\n  let rSq = r * r;\n  let rAabb = r + 1e-6;\n  let lo0Exp = p - vec3<f32>(rAabb);\n  let hi0Exp = p + vec3<f32>(rAabb);\n\n  // Tier 0 (Fine Grid): fineCell >= 2*r guarantees <= 2x2x2 = 8 cells.\n  let invFine = 1.0 / fineCell;\n  let qLo = vec3<i32>(floor(lo0Exp * invFine));\n  let qHi = vec3<i32>(floor(hi0Exp * invFine));\n  let modZu = u32(params.modZ);\n  var kz = mod_pos(qLo.z, params.modZ);\n  let nZ = u32(max(0, qHi.z - qLo.z + 1));\n  for (var dz = 0u; dz < nZ; dz = dz + 1u) {\n    let gz = qLo.z + i32(dz);\n    let kzOff = kz << params.shiftZ;\n    for (var gy = qLo.y; gy <= qHi.y; gy = gy + 1) {\n      let rowBase = kzOff | ((u32(gy) & params.maskXY) << params.shiftY);\n      for (var gx = qLo.x; gx <= qHi.x; gx = gx + 1) {\n        let key = rowBase | (u32(gx) & params.maskXY);\n        let start = hashOffsets[oBase + key];\n        let end = hashOffsets[oBase + key + 1u];\n        for (var row = start; row < end; row = row + 1u) {\n          let w0 = hashOrder[row * 2u];\n          if (w0.x > hi0Exp.x || w0.y > hi0Exp.y || w0.z > hi0Exp.z) { continue; }\n          let w1 = hashOrder[row * 2u + 1u];\n          if (w1.x < lo0Exp.x || w1.y < lo0Exp.y || w1.z < lo0Exp.z) { continue; }\n          let fLo = vec3<i32>(floor(w0.xyz * invFine));\n          if (gx != max(qLo.x, fLo.x) || gy != max(qLo.y, fLo.y) || gz != max(qLo.z, fLo.z)) { continue; }\n          test_vt_face(v, p, bitcast<u32>(w0.w), rSq, allowSelf, vBody, vInactive, vFilter, bitcast<u32>(w1.w), filtLo, filtHi);\n        }\n      }\n    }\n    kz = select(kz + 1u, 0u, kz + 1u == modZu);\n  }\n\n  // Tier 1 (Coarse Grid, enabled only on mixed-scale scenes): typically 1-2 coarse cells per vertex.\n  if (coarseCell > 0.0) {\n    let invCoarse = 1.0 / coarseCell;\n    let qLoC = vec3<i32>(floor(lo0Exp * invCoarse));\n    let qHiC = vec3<i32>(floor(hi0Exp * invCoarse));\n    let isLarge = params.hashCells > 4096u;\n    let coarseBase = select(1536u, 29696u, isLarge);\n    let cMaskXY = select(7u, 15u, isLarge);\n    let cShiftY = select(3u, 4u, isLarge);\n    let cShiftZ = select(6u, 8u, isLarge);\n    let cMaskZ = select(3u, 7u, isLarge);\n    for (var gz = qLoC.z; gz <= qHiC.z; gz = gz + 1) {\n      let kzOff = (u32(gz) & cMaskZ) << cShiftZ;\n      for (var gy = qLoC.y; gy <= qHiC.y; gy = gy + 1) {\n        let rowBase = coarseBase + (kzOff | ((u32(gy) & cMaskXY) << cShiftY));\n        for (var gx = qLoC.x; gx <= qHiC.x; gx = gx + 1) {\n          let key = rowBase + (u32(gx) & cMaskXY);\n          let start = hashOffsets[oBase + key];\n          let end = hashOffsets[oBase + key + 1u];\n          for (var row = start; row < end; row = row + 1u) {\n            let w0 = hashOrder[row * 2u];\n            if (w0.x > hi0Exp.x || w0.y > hi0Exp.y || w0.z > hi0Exp.z) { continue; }\n            let w1 = hashOrder[row * 2u + 1u];\n            if (w1.x < lo0Exp.x || w1.y < lo0Exp.y || w1.z < lo0Exp.z) { continue; }\n            let fLo = vec3<i32>(floor(w0.xyz * invCoarse));\n            if (gx != max(qLoC.x, fLo.x) || gy != max(qLoC.y, fLo.y) || gz != max(qLoC.z, fLo.z)) { continue; }\n            test_vt_face(v, p, bitcast<u32>(w0.w), rSq, allowSelf, vBody, vInactive, vFilter, bitcast<u32>(w1.w), filtLo, filtHi);\n          }\n        }\n      }\n    }\n  }\n\n  // Tier 2 (Oversized bucket, mathematically bounded <= 32 entries)\n  let ovBucket = params.hashCells - 1u;\n  let ovStart = hashOffsets[oBase + ovBucket];\n  let ovEnd = hashOffsets[oBase + ovBucket + 1u];\n  for (var row = ovStart; row < ovEnd; row = row + 1u) {\n    let w0 = hashOrder[row * 2u];\n    if (w0.x > hi0Exp.x || w0.y > hi0Exp.y || w0.z > hi0Exp.z) { continue; }\n    let w1 = hashOrder[row * 2u + 1u];\n    if (w1.x < lo0Exp.x || w1.y < lo0Exp.y || w1.z < lo0Exp.z) { continue; }\n    test_vt_face(v, p, bitcast<u32>(w0.w), rSq, allowSelf, vBody, vInactive, vFilter, bitcast<u32>(w1.w), filtLo, filtHi);\n  }\n}\n\n@compute @workgroup_size(64)\nfn query_vt(\n  @builtin(global_invocation_id) gid: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let lane = lid.x;\n  if (lane < 16u) {\n    atomicStore(&smBuckets[lane], 0u);\n  }\n  workgroupBarrier();\n\n  run_query_vt(gid.x);\n\n  workgroupBarrier();\n  if (lane < 16u) {\n    let c = atomicLoad(&smBuckets[lane]);\n    if (c > 0u) {\n      atomicAdd(&counters[4u + lane], c);\n    }\n  }\n}\n", Fe = "// Adaptive 2-Tier AABB-rasterized multi-cell + oversized-bucket Edge-Edge (EE) broadphase & narrowphase query.\n// Supports per-body `selfContact` opt-out (bit 30 of candPin.w) while keeping inter-body contact active.\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nfn is_2x2x2(cLo: vec3<i32>, cHi: vec3<i32>) -> bool {\n  let d = cHi - cLo;\n  return d.x >= 0 && d.y >= 0 && d.z >= 0 && d.x <= 1 && d.y <= 1 && d.z <= 1;\n}\n\nvar<workgroup> smBuckets: array<atomic<u32>, 16>;\n\nvar<private> BUCKET_FRACS: array<f32, 16> = array<f32, 16>(\n  0.00, 0.10, 0.15, 0.20, 0.25, 0.30, 0.36, 0.42,\n  0.48, 0.54, 0.60, 0.66, 0.72, 0.78, 0.85, 0.92,\n);\n\nfn dist_bucket(d2: f32, queryRadius: f32) -> u32 {\n  let rScale = queryRadius * 1.002;\n  var b = 0u;\n  let t8 = BUCKET_FRACS[b + 8u] * rScale + 2e-5;\n  if (d2 >= t8 * t8) { b = b + 8u; }\n  let t4 = BUCKET_FRACS[b + 4u] * rScale + 2e-5;\n  if (d2 >= t4 * t4) { b = b + 4u; }\n  let t2 = BUCKET_FRACS[b + 2u] * rScale + 2e-5;\n  if (d2 >= t2 * t2) { b = b + 2u; }\n  let t1 = BUCKET_FRACS[b + 1u] * rScale + 2e-5;\n  if (d2 >= t1 * t1) { b = b + 1u; }\n  return b;\n}\n\nfn filters_match(fA: u32, fB: u32) -> bool {\n  return (((fA & 0xffffu) & (fB >> 16u)) != 0u) && (((fB & 0xffffu) & (fA >> 16u)) != 0u);\n}\n\nstruct QueryEeParams {\n  numEdges: u32,\n  queryRadius: f32,\n  edgeEps: f32,\n  eeCap: u32,\n  hashCells: u32,\n  maskXY: u32,\n  shiftY: u32,\n  shiftZ: u32,\n  modZ: i32,\n  offsetsBase: u32,\n  _pad0: u32,\n  _pad1: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: QueryEeParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> surfEdges: array<vec2<u32>>;\n@group(0) @binding(3) var<storage, read> hashOffsets: array<u32>;\n@group(0) @binding(4) var<storage, read> hashOrder: array<vec4<f32>>; // [2*s]=vec4(lo, bitcast(e)), [2*s+1]=vec4(hi, bitcast(bFilter))\n@group(0) @binding(5) var<storage, read> filterRowPtr: array<u32>;\n@group(0) @binding(6) var<storage, read> filterColIdx: array<u32>;\n@group(0) @binding(7) var<storage, read_write> eePairs: array<vec2<u32>>;\n@group(0) @binding(8) var<storage, read_write> counters: array<atomic<u32>>; // [1]=eeCount, [3]=eeOverflow\n\nfn is_finite_vec3(v: vec3<f32>) -> bool {\n  return (v.x == v.x) && (v.y == v.y) && (v.z == v.z) &&\n         (abs(v.x) < 1e30) && (abs(v.y) < 1e30) && (abs(v.z) < 1e30);\n}\n\nfn mod_pos(v: i32, m: i32) -> u32 {\n  let r = v % m;\n  return u32(select(r, r + m, r < 0));\n}\n\nfn diff_prod(a: f32, b: f32, c: f32, d: f32) -> f32 {\n  let cd = c * d;\n  return fma(a, b, -cd) + fma(-c, d, cd);\n}\n\nfn segment_dist_sq(p: vec3<f32>, q: vec3<f32>, c: vec3<f32>, d: vec3<f32>, eps: f32, rSq: f32) -> f32 {\n  let u = q - p;\n  let v = d - c;\n  let r = p - c;\n  let a = dot(u, u);\n  let e = dot(v, v);\n  // Skew infinite-line separation early-out: skips diff_prod & branch cascade for separated crossing edges\n  let cr = cross(u, v);\n  let cr2 = dot(cr, cr);\n  if (cr2 > 1e-8 * a * e && cr2 > 1e-12) {\n    let rn = dot(r, cr);\n    if (rn * rn >= rSq * cr2 * 1.0001) {\n      return rSq;\n    }\n  }\n  let f = dot(v, r);\n  let cDot = dot(u, r);\n  let b = dot(u, v);\n\n  var s = 0.0;\n  var t = 0.0;\n  if (a <= eps && e <= eps) {\n    return dot(r, r);\n  } else if (a <= eps) {\n    t = clamp(f / e, 0.0, 1.0);\n  } else if (e <= eps) {\n    s = clamp(-cDot / a, 0.0, 1.0);\n  } else {\n    let denom = diff_prod(a, e, b, b);\n    if (denom > 0.0) {\n      s = clamp(diff_prod(b, f, cDot, e) / denom, 0.0, 1.0);\n    }\n    t = (b * s + f) / e;\n    if (t < 0.0) {\n      t = 0.0;\n      s = clamp(-cDot / a, 0.0, 1.0);\n    } else if (t > 1.0) {\n      t = 1.0;\n      s = clamp((b - cDot) / a, 0.0, 1.0);\n    }\n  }\n  let sep = t * v - s * u - r;\n  return dot(sep, sep);\n}\n\nfn is_filtered_range(loIn: u32, hiIn: u32, e1: u32) -> bool {\n  var lo = loIn;\n  var hi = hiIn;\n  while (lo < hi) {\n    let mid = (lo + hi) >> 1u;\n    let val = filterColIdx[mid];\n    if (val == e1) { return true; }\n    if (val < e1) { lo = mid + 1u; } else { hi = mid; }\n  }\n  return false;\n}\n\nfn test_ee_pair(\n  e0: u32,\n  ea: vec2<u32>,\n  p: vec3<f32>,\n  q: vec3<f32>,\n  e1: u32,\n  rSq: f32,\n  allowSelf: bool,\n  e0Body: u32,\n  e0Inactive: bool,\n  e0Filter: u32,\n  e1Filter: u32,\n  filtLo: u32,\n  filtHi: u32,\n) {\n  // Early filter rejection skips random surfEdges + candPin loads for excluded cloth neighbors\n  if (filtLo < filtHi && is_filtered_range(filtLo, filtHi, e1)) { return; }\n  let eb = surfEdges[e1];\n  if (ea.x == eb.x || ea.x == eb.y || ea.y == eb.x || ea.y == eb.y) { return; }\n  let vu = candPin[eb.x];\n  let flags1 = bitcast<u32>(vu.w);\n  if ((flags1 & 0x20000000u) != 0u) { return; }\n  if (e0Inactive && (flags1 & 0x8000u) != 0u) { return; }\n  let e1Body = (flags1 >> 16u) & 0x0fffu;\n  if (e1Body == e0Body) {\n    if (!allowSelf) { return; }\n  } else {\n    if (!filters_match(e0Filter, e1Filter)) { return; }\n  }\n\n  let u = vu.xyz;\n  let v = candPin[eb.y].xyz;\n  let d2 = segment_dist_sq(p, q, u, v, params.edgeEps, rSq);\n  if (!(d2 < rSq)) { return; }\n\n  let slot = atomicAdd(&counters[1], 1u);\n  if (slot < params.eeCap) {\n    let bucket = dist_bucket(d2, params.queryRadius);\n    let eLo = min(e0, e1);\n    let eHi = max(e0, e1);\n    eePairs[slot] = vec2<u32>(eLo, (eHi & 0x0fffffffu) | (bucket << 28u));\n    atomicAdd(&smBuckets[bucket], 1u);\n  } else {\n    atomicAdd(&counters[3], 1u);\n  }\n}\n\nfn run_query_ee(e0: u32) {\n  if (e0 >= params.numEdges) { return; }\n\n  let oBase = params.offsetsBase;\n  let fineCell = bitcast<f32>(hashOffsets[oBase + params.hashCells + 1u]);\n  if (!(fineCell > 0.0)) { return; }\n  let coarseCell = bitcast<f32>(hashOffsets[oBase + params.hashCells + 2u]);\n\n  let ea = surfEdges[e0];\n  let pVec = candPin[ea.x];\n  let flags0 = bitcast<u32>(pVec.w);\n  if ((flags0 & 0x20000000u) != 0u) { return; }\n  let e0Body = (flags0 >> 16u) & 0x0fffu;\n  let bodyMetaBase = (params.hashCells + 3u) * 2u;\n  if (hashOffsets[bodyMetaBase + e0Body * 2u + 1u] == 0u) { return; }\n  let e0Filter = hashOffsets[bodyMetaBase + e0Body * 2u + 0u];\n\n  let p = pVec.xyz;\n  let q = candPin[ea.y].xyz;\n  if (!is_finite_vec3(p) || !is_finite_vec3(q)) { return; }\n  let allowSelf = (flags0 & 0x40000000u) != 0u;\n  let e0Inactive = (flags0 & 0x8000u) != 0u;\n\n  let lo0 = min(p, q);\n  let hi0 = max(p, q);\n  let filtLo = filterRowPtr[e0];\n  let filtHi = filterRowPtr[e0 + 1u];\n\n  let r = params.queryRadius;\n  let rSq = r * r;\n  let rAabb = r + 1e-6;\n  let lo0Exp = lo0 - vec3<f32>(rAabb);\n  let hi0Exp = hi0 + vec3<f32>(rAabb);\n\n  let invFine = 1.0 / fineCell;\n  let cLoF = vec3<i32>(floor(lo0 * invFine));\n  let cHiF = vec3<i32>(floor(hi0 * invFine));\n\n  // Classify e0 identically to spatialHashBuild: 0 = Fine, 1 = Coarse, 2 = Oversized\n  var tier = 2u;\n  if (is_2x2x2(cLoF, cHiF)) {\n    tier = 0u;\n  } else if (coarseCell > 0.0) {\n    let invCoarse = 1.0 / coarseCell;\n    let cLoC = vec3<i32>(floor(lo0 * invCoarse));\n    let cHiC = vec3<i32>(floor(hi0 * invCoarse));\n    if (is_2x2x2(cLoC, cHiC)) {\n      tier = 1u;\n    }\n  }\n\n  let ovBucket = params.hashCells - 1u;\n  let ovStart = hashOffsets[oBase + ovBucket];\n  let ovEnd = hashOffsets[oBase + ovBucket + 1u];\n\n  // Tier 0 queries Tier 0 (e1 > e0)\n  if (tier == 0u) {\n    let qLo = vec3<i32>(floor(lo0Exp * invFine));\n    let qHi = vec3<i32>(floor(hi0Exp * invFine));\n    let modZu = u32(params.modZ);\n    var kz = mod_pos(qLo.z, params.modZ);\n    let nZ = u32(max(0, qHi.z - qLo.z + 1));\n    for (var dz = 0u; dz < nZ; dz = dz + 1u) {\n      let gz = qLo.z + i32(dz);\n      let kzOff = kz << params.shiftZ;\n      for (var gy = qLo.y; gy <= qHi.y; gy = gy + 1) {\n        let rowBase = kzOff | ((u32(gy) & params.maskXY) << params.shiftY);\n        for (var gx = qLo.x; gx <= qHi.x; gx = gx + 1) {\n          let key = rowBase | (u32(gx) & params.maskXY);\n          let start = hashOffsets[oBase + key];\n          let end = hashOffsets[oBase + key + 1u];\n          for (var row = start; row < end; row = row + 1u) {\n            let w0 = hashOrder[row * 2u];\n            let e1 = bitcast<u32>(w0.w);\n            if (e1 <= e0 || w0.x > hi0Exp.x || w0.y > hi0Exp.y || w0.z > hi0Exp.z) { continue; }\n            let w1 = hashOrder[row * 2u + 1u];\n            if (w1.x < lo0Exp.x || w1.y < lo0Exp.y || w1.z < lo0Exp.z) { continue; }\n            let fLo = vec3<i32>(floor(w0.xyz * invFine));\n            if (gx != max(qLo.x, fLo.x) || gy != max(qLo.y, fLo.y) || gz != max(qLo.z, fLo.z)) { continue; }\n            test_ee_pair(e0, ea, p, q, e1, rSq, allowSelf, e0Body, e0Inactive, e0Filter, bitcast<u32>(w1.w), filtLo, filtHi);\n          }\n        }\n      }\n      kz = select(kz + 1u, 0u, kz + 1u == modZu);\n    }\n  }\n\n  // Tier 0 queries ALL Tier 1 edges (asymmetric cross-tier); Tier 1 queries Tier 1 (e1 > e0)\n  if (tier <= 1u && coarseCell > 0.0) {\n    let invCoarse = 1.0 / coarseCell;\n    let qLoC = vec3<i32>(floor(lo0Exp * invCoarse));\n    let qHiC = vec3<i32>(floor(hi0Exp * invCoarse));\n    let isLarge = params.hashCells > 4096u;\n    let coarseBase = select(1536u, 29696u, isLarge);\n    let cMaskXY = select(7u, 15u, isLarge);\n    let cShiftY = select(3u, 4u, isLarge);\n    let cShiftZ = select(6u, 8u, isLarge);\n    let cMaskZ = select(3u, 7u, isLarge);\n    let sameTier = (tier == 1u);\n    for (var gz = qLoC.z; gz <= qHiC.z; gz = gz + 1) {\n      let kzOff = (u32(gz) & cMaskZ) << cShiftZ;\n      for (var gy = qLoC.y; gy <= qHiC.y; gy = gy + 1) {\n        let rowBase = coarseBase + (kzOff | ((u32(gy) & cMaskXY) << cShiftY));\n        for (var gx = qLoC.x; gx <= qHiC.x; gx = gx + 1) {\n          let key = rowBase + (u32(gx) & cMaskXY);\n          let start = hashOffsets[oBase + key];\n          let end = hashOffsets[oBase + key + 1u];\n          for (var row = start; row < end; row = row + 1u) {\n            let w0 = hashOrder[row * 2u];\n            let e1 = bitcast<u32>(w0.w);\n            if ((sameTier && e1 <= e0) || w0.x > hi0Exp.x || w0.y > hi0Exp.y || w0.z > hi0Exp.z) { continue; }\n            let w1 = hashOrder[row * 2u + 1u];\n            if (w1.x < lo0Exp.x || w1.y < lo0Exp.y || w1.z < lo0Exp.z) { continue; }\n            let fLo = vec3<i32>(floor(w0.xyz * invCoarse));\n            if (gx != max(qLoC.x, fLo.x) || gy != max(qLoC.y, fLo.y) || gz != max(qLoC.z, fLo.z)) { continue; }\n            test_ee_pair(e0, ea, p, q, e1, rSq, allowSelf, e0Body, e0Inactive, e0Filter, bitcast<u32>(w1.w), filtLo, filtHi);\n          }\n        }\n      }\n    }\n  }\n\n  // Tier 0 & Tier 1 query ALL Tier 2 (ovBucket); Tier 2 queries Tier 2 (e1 > e0)\n  let sameOv = (tier == 2u);\n  for (var row = ovStart; row < ovEnd; row = row + 1u) {\n    let w0 = hashOrder[row * 2u];\n    let e1 = bitcast<u32>(w0.w);\n    if ((sameOv && e1 <= e0) || w0.x > hi0Exp.x || w0.y > hi0Exp.y || w0.z > hi0Exp.z) { continue; }\n    let w1 = hashOrder[row * 2u + 1u];\n    if (w1.x < lo0Exp.x || w1.y < lo0Exp.y || w1.z < lo0Exp.z) { continue; }\n    test_ee_pair(e0, ea, p, q, e1, rSq, allowSelf, e0Body, e0Inactive, e0Filter, bitcast<u32>(w1.w), filtLo, filtHi);\n  }\n}\n\n@compute @workgroup_size(64)\nfn query_ee(\n  @builtin(global_invocation_id) gid: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let lane = lid.x;\n  if (lane < 16u) {\n    atomicStore(&smBuckets[lane], 0u);\n  }\n  workgroupBarrier();\n\n  run_query_ee(gid.x);\n\n  workgroupBarrier();\n  if (lane < 16u) {\n    let c = atomicLoad(&smBuckets[lane]);\n    if (c > 0u) {\n      atomicAdd(&counters[20u + lane], c);\n    }\n  }\n}\n", Ie = "// 16-bucket distance-sorted pair scatter compaction (VT + EE) with workgroup-local 16-bin histogram.\n// Reduces global atomic contention by up to 64x (at most 1 global atomic per active bucket per workgroup).\n// Adapted from zhojyu/nedo/nedo/collision/counting.py onto our adaptive 2-tier WGSL spatial hash.\n// Dispatched indirectly via refreshVtPairWg / refreshEePairWg ONLY when a spatial-hash refresh ran.\n// Storage buffers: 5 (<= 8 WebGPU baseline limit).\n\nstruct BucketCompactParams {\n  vtCap: u32,\n  eeCap: u32,\n  _pad0: u32,\n  _pad1: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: BucketCompactParams;\n@group(0) @binding(1) var<storage, read> vtPairsRaw: array<vec2<u32>>;\n@group(0) @binding(2) var<storage, read> eePairsRaw: array<vec2<u32>>;\n@group(0) @binding(3) var<storage, read_write> vtPairs: array<vec2<u32>>;\n@group(0) @binding(4) var<storage, read_write> eePairs: array<vec2<u32>>;\n@group(0) @binding(5) var<storage, read_write> counters: array<atomic<u32>>; // [0]=vtCount, [1]=eeCount, [4..19]=vtCursors, [20..35]=eeCursors\n\nvar<workgroup> smCounts: array<atomic<u32>, 16>;\nvar<workgroup> smBases: array<u32, 16>;\n\n@compute @workgroup_size(64)\nfn bucket_scatter_vt(\n  @builtin(global_invocation_id) gid: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let lane = lid.x;\n  if (lane < 16u) {\n    atomicStore(&smCounts[lane], 0u);\n  }\n  workgroupBarrier();\n\n  let idx = gid.x;\n  let total = min(atomicLoad(&counters[0u]), params.vtCap);\n  let valid = idx < total;\n  var raw = vec2<u32>(0u, 0u);\n  var bucket = 0u;\n  var localOff = 0u;\n  if (valid) {\n    raw = vtPairsRaw[idx];\n    bucket = raw.y >> 28u;\n    localOff = atomicAdd(&smCounts[bucket], 1u);\n  }\n  workgroupBarrier();\n\n  if (lane < 16u) {\n    let c = atomicLoad(&smCounts[lane]);\n    if (c > 0u) {\n      smBases[lane] = atomicAdd(&counters[4u + lane], c);\n    }\n  }\n  workgroupBarrier();\n\n  if (valid) {\n    let dst = smBases[bucket] + localOff;\n    if (dst < params.vtCap) {\n      vtPairs[dst] = vec2<u32>(raw.x, raw.y & 0x0fffffffu);\n    }\n  }\n}\n\n@compute @workgroup_size(64)\nfn bucket_scatter_ee(\n  @builtin(global_invocation_id) gid: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let lane = lid.x;\n  if (lane < 16u) {\n    atomicStore(&smCounts[lane], 0u);\n  }\n  workgroupBarrier();\n\n  let idx = gid.x;\n  let total = min(atomicLoad(&counters[1u]), params.eeCap);\n  let valid = idx < total;\n  var raw = vec2<u32>(0u, 0u);\n  var bucket = 0u;\n  var localOff = 0u;\n  if (valid) {\n    raw = eePairsRaw[idx];\n    bucket = raw.y >> 28u;\n    localOff = atomicAdd(&smCounts[bucket], 1u);\n  }\n  workgroupBarrier();\n\n  if (lane < 16u) {\n    let c = atomicLoad(&smCounts[lane]);\n    if (c > 0u) {\n      smBases[lane] = atomicAdd(&counters[20u + lane], c);\n    }\n  }\n  workgroupBarrier();\n\n  if (valid) {\n    let dst = smBases[bucket] + localOff;\n    if (dst < params.eeCap) {\n      eePairs[dst] = vec2<u32>(raw.x, raw.y & 0x0fffffffu);\n    }\n  }\n}\n", Le = "// Per-iteration vertex displacement & fallback drift reduction for 16-bucket distance-cutoff dispatch.\n// Adapted from zhojyu/nedo/nedo/collision/dat.py and nedo/energy/kernels.py.\n// - `reduce_drift_disp_dat`: fast 1-float / 1-atomic `maxDispSq` reduction only (reuses exact\n//   (dBound, sc) already tracked by `datCommit` -> `counters[86..87]`!).\n// - `reduce_drift_contact`: used ONLY in `dat: false, selfContact: true` mode (when `datCommit` does not run).\n// Storage buffers: 4 (<= 8 WebGPU baseline limit).\n\nstruct DriftCutoffParams {\n  numVerts: u32,\n  queryRadius: f32,\n  contactRadius: f32,\n  vtCap: u32,\n  eeCap: u32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: DriftCutoffParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> refPos: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> dispBuf: array<vec4<f32>>;\n// counters layout (96 u32s):\n//   [68]=maxDriftSq, [69]=maxDispSq, [78]=maxCoordAbs (>=1.0), [79]=hasSamples,\n//   [80..82]=minDrift.xyz (ord_u32), [83..85]=maxDrift.xyz (ord_u32)\n@group(0) @binding(4) var<storage, read_write> counters: array<atomic<u32>>;\n\nvar<workgroup> smMaxDriftSq: array<f32, 64>;\nvar<workgroup> smMaxDispSq: array<f32, 64>;\nvar<workgroup> smMaxCoord: array<f32, 64>;\nvar<workgroup> smMinD: array<vec3<f32>, 64>;\nvar<workgroup> smMaxD: array<vec3<f32>, 64>;\nvar<workgroup> smHas: array<u32, 64>;\n\nfn is_finite_f32(x: f32) -> bool {\n  return (x == x) && (abs(x) < 1e30);\n}\n\nfn f32_to_ord_u32(f: f32) -> u32 {\n  let b = bitcast<u32>(f);\n  let mask = select(0x80000000u, 0xffffffffu, (b & 0x80000000u) != 0u);\n  return b ^ mask;\n}\n\n@compute @workgroup_size(64)\nfn reduce_drift_contact(\n  @builtin(global_invocation_id) gid: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let i = gid.x;\n  let lane = lid.x;\n  var d2 = 0.0;\n  var sc = 1.0;\n  var lo = vec3<f32>(1e30);\n  var hi = vec3<f32>(-1e30);\n  var has = 0u;\n  if (i < params.numVerts) {\n    let cur = candPin[i];\n    let flags = bitcast<u32>(cur.w);\n    if ((flags & 0x80000000u) != 0u && (flags & 0x20000000u) == 0u) {\n      has = 1u;\n      let diff = cur.xyz - refPos[i].xyz;\n      let val = dot(diff, diff);\n      let ok = is_finite_f32(val) && is_finite_f32(cur.x) && is_finite_f32(cur.y) && is_finite_f32(cur.z);\n      if (ok) {\n        d2 = val;\n        lo = diff;\n        hi = diff;\n        let a = abs(cur.xyz);\n        sc = max(1.0, max(a.x, max(a.y, a.z)));\n      } else {\n        d2 = 1e20;\n        lo = vec3<f32>(-1e10);\n        hi = vec3<f32>(1e10);\n        sc = 1e10;\n      }\n    }\n  }\n  smMaxDriftSq[lane] = d2;\n  smMaxCoord[lane] = sc;\n  smMinD[lane] = lo;\n  smMaxD[lane] = hi;\n  smHas[lane] = has;\n  workgroupBarrier();\n  for (var s = 32u; s > 0u; s = s >> 1u) {\n    if (lane < s) {\n      smMaxDriftSq[lane] = max(smMaxDriftSq[lane], smMaxDriftSq[lane + s]);\n      smMaxCoord[lane] = max(smMaxCoord[lane], smMaxCoord[lane + s]);\n      smMinD[lane] = min(smMinD[lane], smMinD[lane + s]);\n      smMaxD[lane] = max(smMaxD[lane], smMaxD[lane + s]);\n      smHas[lane] = smHas[lane] | smHas[lane + s];\n    }\n    workgroupBarrier();\n  }\n  if (lane == 0u && smHas[0] != 0u) {\n    atomicStore(&counters[79u], 1u);\n    if (smMaxDriftSq[0] > 0.0) {\n      atomicMax(&counters[68u], bitcast<u32>(smMaxDriftSq[0]));\n    }\n    atomicMax(&counters[78u], bitcast<u32>(smMaxCoord[0]));\n    atomicMin(&counters[80u], f32_to_ord_u32(smMinD[0].x));\n    atomicMin(&counters[81u], f32_to_ord_u32(smMinD[0].y));\n    atomicMin(&counters[82u], f32_to_ord_u32(smMinD[0].z));\n    atomicMax(&counters[83u], f32_to_ord_u32(smMaxD[0].x));\n    atomicMax(&counters[84u], f32_to_ord_u32(smMaxD[0].y));\n    atomicMax(&counters[85u], f32_to_ord_u32(smMaxD[0].z));\n  }\n}\n\n// Fast 2-scalar / 2-atomic max displacement + coordinate scale reduction for DAT bucket cutoff.\n// Reuses exact (dBound, sc) already computed by datCommit -> counters[86..87] (zero refPos reads!).\n@compute @workgroup_size(64)\nfn reduce_drift_disp_dat(\n  @builtin(global_invocation_id) gid: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let i = gid.x;\n  let lane = lid.x;\n  var disp2 = 0.0;\n  var sc = 1.0;\n  if (i < params.numVerts) {\n    let cur = candPin[i];\n    let flags = bitcast<u32>(cur.w);\n    if ((flags & 0x80000000u) != 0u && (flags & 0x20000000u) == 0u) {\n      let d = dispBuf[i].xyz;\n      let vDisp = dot(d, d);\n      if (is_finite_f32(vDisp) && is_finite_f32(cur.x) && is_finite_f32(cur.y) && is_finite_f32(cur.z)) {\n        disp2 = vDisp;\n        let a = max(abs(cur.xyz), abs(cur.xyz + d));\n        sc = max(1.0, max(a.x, max(a.y, a.z)));\n      } else {\n        disp2 = 1e20;\n        sc = 1e10;\n      }\n    }\n  }\n  smMaxDispSq[lane] = disp2;\n  smMaxCoord[lane] = sc;\n  workgroupBarrier();\n  for (var s = 32u; s > 0u; s = s >> 1u) {\n    if (lane < s) {\n      smMaxDispSq[lane] = max(smMaxDispSq[lane], smMaxDispSq[lane + s]);\n      smMaxCoord[lane] = max(smMaxCoord[lane], smMaxCoord[lane + s]);\n    }\n    workgroupBarrier();\n  }\n  if (lane == 0u) {\n    if (smMaxDispSq[0] > 0.0) {\n      atomicMax(&counters[69u], bitcast<u32>(smMaxDispSq[0]));\n    }\n    if (smMaxCoord[0] > 1.0) {\n      atomicMax(&counters[78u], bitcast<u32>(smMaxCoord[0]));\n    }\n  }\n}\n", Re = "// 1-thread distance-bucket cutoff finalizer writing active pair counts and indirect workgroup args\n// using exact min(2 * D_max, W_rel) relative-drift bound + world-scale separation slack.\n// Reuses cached (dBound, sc) from datCommit -> refreshFlag[3..11] / counters[86..87] to avoid\n// redundant per-iteration vertex drift passes. Dispatched indirectly via ctrlIndirectArgs (0 WGs when 0 pairs!).\n// Storage buffers: 3 (<= 8 WebGPU baseline limit).\n\nstruct DriftCutoffParams {\n  numVerts: u32,\n  queryRadius: f32,\n  contactRadius: f32,\n  vtCap: u32,\n  eeCap: u32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\nvar<private> BUCKET_FRACS: array<f32, 16> = array<f32, 16>(\n  0.00, 0.10, 0.15, 0.20, 0.25, 0.30, 0.36, 0.42,\n  0.48, 0.54, 0.60, 0.66, 0.72, 0.78, 0.85, 0.92,\n);\n\n@group(0) @binding(0) var<uniform> params: DriftCutoffParams;\n@group(0) @binding(1) var<storage, read_write> counters: array<atomic<u32>>;\n@group(0) @binding(2) var<storage, read_write> indirectArgs: array<u32>;\n@group(0) @binding(3) var<storage, read_write> refreshFlag: array<atomic<u32>>;\n\nfn is_finite_f32(x: f32) -> bool {\n  return (x == x) && (abs(x) < 1e30);\n}\n\nfn ord_u32_to_f32(o: u32) -> f32 {\n  let mask = select(0xffffffffu, 0x80000000u, (o & 0x80000000u) != 0u);\n  return bitcast<f32>(o ^ mask);\n}\n\nfn reset_counter_drift_slots() {\n  atomicStore(&counters[68u], 0u);\n  atomicStore(&counters[69u], 0u);\n  atomicStore(&counters[78u], 0x3f800000u); // 1.0\n  atomicStore(&counters[79u], 0u);\n  atomicStore(&counters[80u], 0xffffffffu);\n  atomicStore(&counters[81u], 0xffffffffu);\n  atomicStore(&counters[82u], 0xffffffffu);\n  atomicStore(&counters[83u], 0u);\n  atomicStore(&counters[84u], 0u);\n  atomicStore(&counters[85u], 0u);\n}\n\nfn reset_refresh_drift_slots() {\n  atomicStore(&refreshFlag[3u], 0u);\n  atomicStore(&refreshFlag[4u], 0xffffffffu);\n  atomicStore(&refreshFlag[5u], 0xffffffffu);\n  atomicStore(&refreshFlag[6u], 0xffffffffu);\n  atomicStore(&refreshFlag[7u], 0u);\n  atomicStore(&refreshFlag[8u], 0u);\n  atomicStore(&refreshFlag[9u], 0u);\n  atomicStore(&refreshFlag[10u], 0x3f800000u); // 1.0\n  atomicStore(&refreshFlag[11u], 0u);\n}\n\nfn consume_refresh_drift_or_cached() -> vec2<f32> {\n  // Prefer fresh per-iteration drift written by datCommit (refreshFlag[3..11]);\n  // otherwise use fallback reduce_drift_contact (counters[79]) or cached (dBound, sc) in counters[86..87].\n  if (atomicLoad(&refreshFlag[11u]) != 0u) {\n    let dMax = sqrt(max(bitcast<f32>(atomicLoad(&refreshFlag[3u])), 0.0));\n    var dBound = 2.0 * dMax;\n    let sc = max(1.0, bitcast<f32>(atomicLoad(&refreshFlag[10u])));\n    let lx = atomicLoad(&refreshFlag[4u]);\n    let ly = atomicLoad(&refreshFlag[5u]);\n    let lz = atomicLoad(&refreshFlag[6u]);\n    let hx = atomicLoad(&refreshFlag[7u]);\n    let hy = atomicLoad(&refreshFlag[8u]);\n    let hz = atomicLoad(&refreshFlag[9u]);\n    if (hx >= lx && hy >= ly && hz >= lz) {\n      let wx = ord_u32_to_f32(hx) - ord_u32_to_f32(lx);\n      let wy = ord_u32_to_f32(hy) - ord_u32_to_f32(ly);\n      let wz = ord_u32_to_f32(hz) - ord_u32_to_f32(lz);\n      let wRel = sqrt(max(0.0, wx * wx + wy * wy + wz * wz));\n      if (is_finite_f32(wRel) && wRel < dBound) {\n        dBound = wRel;\n      }\n    }\n    reset_refresh_drift_slots();\n    atomicStore(&counters[86u], bitcast<u32>(dBound));\n    atomicStore(&counters[87u], bitcast<u32>(sc));\n    return vec2<f32>(dBound, sc);\n  }\n  if (atomicLoad(&counters[79u]) != 0u) {\n    let dMax = sqrt(max(bitcast<f32>(atomicLoad(&counters[68u])), 0.0));\n    var dBound = 2.0 * dMax;\n    let sc = max(1.0, bitcast<f32>(atomicLoad(&counters[78u])));\n    let lx = atomicLoad(&counters[80u]);\n    let ly = atomicLoad(&counters[81u]);\n    let lz = atomicLoad(&counters[82u]);\n    let hx = atomicLoad(&counters[83u]);\n    let hy = atomicLoad(&counters[84u]);\n    let hz = atomicLoad(&counters[85u]);\n    if (hx >= lx && hy >= ly && hz >= lz) {\n      let wx = ord_u32_to_f32(hx) - ord_u32_to_f32(lx);\n      let wy = ord_u32_to_f32(hy) - ord_u32_to_f32(ly);\n      let wz = ord_u32_to_f32(hz) - ord_u32_to_f32(lz);\n      let wRel = sqrt(max(0.0, wx * wx + wy * wy + wz * wz));\n      if (is_finite_f32(wRel) && wRel < dBound) {\n        dBound = wRel;\n      }\n    }\n    atomicStore(&counters[86u], bitcast<u32>(dBound));\n    atomicStore(&counters[87u], bitcast<u32>(sc));\n    return vec2<f32>(dBound, sc);\n  }\n  let dBound = bitcast<f32>(atomicLoad(&counters[86u]));\n  let sc = max(1.0, bitcast<f32>(atomicLoad(&counters[87u])));\n  return vec2<f32>(dBound, sc);\n}\n\nfn bucket_cutoff_idx(cutoff: f32, queryRadius: f32) -> u32 {\n  if (!(queryRadius > 0.0) || !is_finite_f32(cutoff)) {\n    return 15u;\n  }\n  var k = 0u;\n  if (BUCKET_FRACS[k + 8u] * queryRadius <= cutoff) { k = k + 8u; }\n  if (BUCKET_FRACS[k + 4u] * queryRadius <= cutoff) { k = k + 4u; }\n  if (BUCKET_FRACS[k + 2u] * queryRadius <= cutoff) { k = k + 2u; }\n  if (BUCKET_FRACS[k + 1u] * queryRadius <= cutoff) { k = k + 1u; }\n  return k;\n}\n\n@compute @workgroup_size(1)\nfn finalize_contact_cutoff() {\n  let vtTotal = min(atomicLoad(&counters[0u]), params.vtCap);\n  let eeTotal = min(atomicLoad(&counters[1u]), params.eeCap);\n  if (vtTotal == 0u && eeTotal == 0u) {\n    reset_counter_drift_slots();\n    reset_refresh_drift_slots();\n    atomicStore(&counters[70u], 0u);\n    atomicStore(&counters[71u], 0u);\n    atomicStore(&counters[74u], 0u);\n    atomicStore(&counters[75u], 0u);\n    indirectArgs[33u] = 0u; indirectArgs[34u] = 1u; indirectArgs[35u] = 1u;\n    indirectArgs[36u] = 0u; indirectArgs[37u] = 1u; indirectArgs[38u] = 1u;\n    return;\n  }\n\n  let ds = consume_refresh_drift_or_cached();\n  let dBound = ds.x;\n  let sc = ds.y;\n  reset_counter_drift_slots();\n  let eps = max(1e-6, 4.0 * 1.1920929e-7 * sc);\n  let cutoff = (params.contactRadius + dBound) * 1.002 + max(1e-4, 68.0 * eps + 1e-5 * sc);\n  let k = bucket_cutoff_idx(cutoff, params.queryRadius);\n  let vtActive = min(atomicLoad(&counters[36u + k]), vtTotal);\n  let eeActive = min(atomicLoad(&counters[52u + k]), eeTotal);\n\n  atomicStore(&counters[70u], vtActive);\n  atomicStore(&counters[71u], eeActive);\n  atomicStore(&counters[74u], k);\n  atomicStore(&counters[75u], k);\n\n  indirectArgs[33u] = select(0u, (vtActive + 63u) / 64u, vtActive > 0u);\n  indirectArgs[34u] = 1u;\n  indirectArgs[35u] = 1u;\n  indirectArgs[36u] = select(0u, (eeActive + 63u) / 64u, eeActive > 0u);\n  indirectArgs[37u] = 1u;\n  indirectArgs[38u] = 1u;\n}\n\n@compute @workgroup_size(1)\nfn finalize_dat_cutoff() {\n  let vtTotal = min(atomicLoad(&counters[0u]), params.vtCap);\n  let eeTotal = min(atomicLoad(&counters[1u]), params.eeCap);\n  if (vtTotal == 0u && eeTotal == 0u) {\n    atomicStore(&counters[69u], 0u);\n    atomicStore(&counters[72u], 0u);\n    atomicStore(&counters[73u], 0u);\n    atomicStore(&counters[76u], 0u);\n    atomicStore(&counters[77u], 0u);\n    for (var s = 39u; s < 51u; s = s + 3u) {\n      indirectArgs[s] = 0u;\n      indirectArgs[s + 1u] = 1u;\n      indirectArgs[s + 2u] = 1u;\n    }\n    return;\n  }\n\n  let s2Bits = atomicLoad(&counters[69u]);\n  let dispSc = max(1.0, bitcast<f32>(atomicLoad(&counters[78u])));\n  atomicStore(&counters[69u], 0u);\n  atomicStore(&counters[78u], 0x3f800000u);\n  let ds = consume_refresh_drift_or_cached();\n  let dBound = ds.x;\n  let sMax = sqrt(max(bitcast<f32>(s2Bits), 0.0));\n  let scEff = max(ds.y, dispSc);\n\n  var vtActive = 0u;\n  var eeActive = 0u;\n  var k = 0u;\n  // Exact zero-motion skip: if maxDispSq == 0 across all active surface vertices, DAT fractions stay 1.0 identically!\n  if (s2Bits != 0u) {\n    let eps = max(1e-6, 4.0 * 1.1920929e-7 * scEff);\n    let cutoff = (dBound + 2.0 * sMax) * 1.002 + max(2e-4, 68.0 * eps + 1e-5 * scEff);\n    k = bucket_cutoff_idx(cutoff, params.queryRadius);\n    vtActive = min(atomicLoad(&counters[36u + k]), vtTotal);\n    eeActive = min(atomicLoad(&counters[52u + k]), eeTotal);\n  }\n\n  atomicStore(&counters[72u], vtActive);\n  atomicStore(&counters[73u], eeActive);\n  atomicStore(&counters[76u], k);\n  atomicStore(&counters[77u], k);\n\n  let vtWg = select(0u, (vtActive + 63u) / 64u, vtActive > 0u);\n  let eeWg = select(0u, (eeActive + 63u) / 64u, eeActive > 0u);\n  indirectArgs[39u] = vtWg; indirectArgs[40u] = 1u; indirectArgs[41u] = 1u;\n  indirectArgs[42u] = eeWg; indirectArgs[43u] = 1u; indirectArgs[44u] = 1u;\n\n  let didRefresh = indirectArgs[12u] != 0u;\n  indirectArgs[45u] = select(0u, vtWg, didRefresh); indirectArgs[46u] = 1u; indirectArgs[47u] = 1u;\n  indirectArgs[48u] = select(0u, eeWg, didRefresh); indirectArgs[49u] = 1u; indirectArgs[50u] = 1u;\n}\n", ze = "// SPDX-FileCopyrightText: Copyright (c) 2025-2026 The Newton Developers\n// SPDX-License-Identifier: Apache-2.0\n// Adapted from Newton / zhojyu/nedo DAT projection & analytic collider truncation.\n// Storage buffers: 6 (<= 8 WebGPU baseline limit).\n\nstruct DatInitParams {\n  numVerts: u32,\n  numColliders: u32,\n  gamma: f32,\n  bodyContactRadius: f32,\n  isPredict: u32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\nstruct AnalyticCollider {\n  info: vec4<f32>,\n  p0: vec4<f32>,\n  p1: vec4<f32>,\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,\n  prevQuat: vec4<f32>,\n}\n\n@group(0) @binding(0) var<uniform> params: DatInitParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read_write> proposed: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(4) var<storage, read_write> dispBuf: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read_write> fractionsU32: array<atomic<u32>>;\n@group(0) @binding(6) var<storage, read> bodyCull: array<u32>;\n\nconst CULL_STRIDE: u32 = 128u;\nconst CULL_OVERFLOW: u32 = 0xffffffffu;\n\nfn filters_match(fA: u32, fB: u32) -> bool {\n  return (((fA & 0xffffu) & (fB >> 16u)) != 0u) && (((fB & 0xffffu) & (fA >> 16u)) != 0u);\n}\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> { return vec4<f32>(-q.xyz, q.w); }\n\nfn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn rotate_shortest_arc(u: vec3<f32>, v: vec3<f32>, vec: vec3<f32>) -> vec3<f32> {\n  let d = dot(u, v);\n  if (d > 0.999999) { return vec; }\n  if (d < -0.999999) {\n    let refAxis = select(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), abs(u.x) > 0.9);\n    let a = normalize(cross(u, refAxis));\n    return 2.0 * dot(a, vec) * a - vec;\n  }\n  let q = normalize(vec4<f32>(cross(u, v), 1.0 + d));\n  return quat_rotate(q, vec);\n}\n\nfn collider_moved(c: AnalyticCollider) -> bool {\n  return any(c.p0.xyz != c.prevP0.xyz) || any(c.p1.xyz != c.prevP1.xyz) || any(c.quat != c.prevQuat);\n}\n\nstruct SweptSupport {\n  hit: bool,\n  gapPrev: f32,\n  normal: vec3<f32>,\n  surfPt: vec3<f32>,\n}\n\nfn eval_cyl_local_gap(p: vec3<f32>, r: f32, hh: f32) -> f32 {\n  let rd = length(p.xz) - r;\n  let yd = abs(p.y) - hh;\n  if (rd > 0.0 || yd > 0.0) {\n    return length(vec2<f32>(max(rd, 0.0), max(yd, 0.0)));\n  }\n  return max(rd, yd);\n}\n\nfn eval_box_local_gap(p: vec3<f32>, h: vec3<f32>) -> f32 {\n  let q = abs(p) - h;\n  if (q.x > 0.0 || q.y > 0.0 || q.z > 0.0) {\n    return length(max(q, vec3<f32>(0.0)));\n  }\n  return max(q.x, max(q.y, q.z));\n}\n\nfn eval_swept_support(c: AnalyticCollider, p: vec3<f32>, d: vec3<f32>, minGap: f32) -> SweptSupport {\n  let ctype = u32(c.info.x + 0.5);\n  let endPt = p + d;\n  if (ctype == 0u) {\n    let gapPrev = dot(p, c.prevP0.xyz) - c.prevP1.x;\n    let n = c.p0.xyz;\n    let gapNext = dot(endPt, n) - c.p1.x;\n    return SweptSupport(gapPrev > minGap && gapNext < minGap, gapPrev, n, n * c.p1.x);\n  }\n  if (ctype == 1u) {\n    let rVec = p - c.prevP0.xyz;\n    let lenR = length(rVec);\n    let r = c.info.w;\n    let gapPrev = lenR - r;\n    if (gapPrev <= -0.5 * r) { return SweptSupport(false, gapPrev, vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0)); }\n    let dRel = d - (c.p0.xyz - c.prevP0.xyz);\n    let dRelSq = dot(dRel, dRel);\n    let tau = select(0.0, clamp(-dot(rVec, dRel) / dRelSq, 0.0, 1.0), dRelSq > 1e-12);\n    let q = rVec + tau * dRel;\n    let thr = r + minGap;\n    let ne = endPt - c.p0.xyz;\n    let n = select(vec3<f32>(0.0, 1.0, 0.0), rVec / lenR, lenR > 1e-7);\n    let surfPt = c.p0.xyz + n * r;\n    var hit = false;\n    if (gapPrev > minGap) {\n      let insideNext = dot(ne, ne) < thr * thr;\n      let tunneled = (dot(q, q) < thr * thr) && (dot(n, ne) < 0.0);\n      hit = insideNext || tunneled;\n    } else {\n      // Shallowly inside (-0.5*r < gapPrev <= minGap): only push if collider advances deeper\n      // along the outward normal so retreating/tangential overlapping capsules never interfere.\n      let sNext = dot(n, endPt - surfPt) - minGap;\n      hit = sNext < gapPrev - 1e-4;\n    }\n    if (!hit) { return SweptSupport(false, gapPrev, vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0)); }\n    return SweptSupport(true, gapPrev, n, surfPt);\n  }\n  if (ctype == 2u) {\n    let pAb = c.prevP1.xyz - c.prevP0.xyz;\n    let pAbSq = dot(pAb, pAb);\n    let t = select(0.0, clamp(dot(p - c.prevP0.xyz, pAb) / pAbSq, 0.0, 1.0), pAbSq > 1e-12);\n    let prevC = c.prevP0.xyz + t * pAb;\n    let rVec = p - prevC;\n    let lenR = length(rVec);\n    let r = c.info.w;\n    let gapPrev = lenR - r;\n    if (gapPrev <= -0.5 * r) { return SweptSupport(false, gapPrev, vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0)); }\n    let curAb = c.p1.xyz - c.p0.xyz;\n    let curC = c.p0.xyz + t * curAb;\n    let dRel = d - (curC - prevC);\n    let dRelSq = dot(dRel, dRel);\n    let tau = select(0.0, clamp(-dot(rVec, dRel) / dRelSq, 0.0, 1.0), dRelSq > 1e-12);\n    let q = rVec + tau * dRel;\n    let thr = r + minGap;\n    let curAbSq = dot(curAb, curAb);\n    let tNext = select(0.0, clamp(dot(endPt - c.p0.xyz, curAb) / curAbSq, 0.0, 1.0), curAbSq > 1e-12);\n    let curCNext = c.p0.xyz + tNext * curAb;\n    let ne = endPt - curCNext;\n    var n = select(vec3<f32>(0.0, 1.0, 0.0), rVec / lenR, lenR > 1e-7);\n    if (pAbSq > 1e-12 && curAbSq > 1e-12) {\n      n = rotate_shortest_arc(pAb / sqrt(pAbSq), curAb / sqrt(curAbSq), n);\n    }\n    var useC = curC;\n    if (curAbSq > 1e-12 && tNext > 1e-4 && tNext < 0.9999) {\n      let curAxis = curAb / sqrt(curAbSq);\n      let nPerp = n - dot(n, curAxis) * curAxis;\n      let nPerpLen = length(nPerp);\n      if (nPerpLen > 1e-3) {\n        n = nPerp / nPerpLen;\n        useC = curCNext;\n      }\n    }\n    let surfPt = useC + n * r;\n    var hit = false;\n    if (gapPrev > minGap) {\n      let insideNext = dot(ne, ne) < thr * thr;\n      let tunneled = (dot(q, q) < thr * thr) && (dot(n, endPt - useC) < 0.0);\n      hit = insideNext || tunneled;\n    } else {\n      let sNext = dot(n, endPt - surfPt) - minGap;\n      hit = sNext < gapPrev - 1e-4;\n    }\n    if (!hit) { return SweptSupport(false, gapPrev, vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0)); }\n    return SweptSupport(true, gapPrev, n, surfPt);\n  }\n  if (ctype == 4u) {\n    let l0 = quat_rotate(quat_conj(c.prevQuat), p - c.prevP0.xyz);\n    let r = c.info.w;\n    let hh = c.prevP1.x;\n    let rLen = length(l0.xz);\n    let radDist = rLen - r;\n    let yDist = abs(l0.y) - hh;\n    if (!(radDist > 0.0 || yDist > 0.0)) {\n      return SweptSupport(false, max(radDist, yDist), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0));\n    }\n    let outR = max(radDist, 0.0);\n    let outY = max(yDist, 0.0);\n    let gapPrev = length(vec2<f32>(outR, outY));\n    if (gapPrev <= minGap) { return SweptSupport(false, gapPrev, vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0)); }\n    let rDir = select(vec2<f32>(1.0, 0.0), l0.xz / rLen, rLen > 1e-7);\n    let sy = select(1.0, -1.0, l0.y < 0.0);\n    let rawN = vec3<f32>(rDir.x * outR, sy * outY, rDir.y * outR);\n    let localN = select(vec3<f32>(0.0, sy, 0.0), rawN / gapPrev, gapPrev > 1e-7);\n    let l1 = quat_rotate(quat_conj(c.quat), endPt - c.p0.xyz);\n    let insideNext = eval_cyl_local_gap(l1, r, hh) < minGap;\n    let midHit = (eval_cyl_local_gap(mix(l0, l1, 0.25), r, hh) < minGap)\n              || (eval_cyl_local_gap(mix(l0, l1, 0.5), r, hh) < minGap)\n              || (eval_cyl_local_gap(mix(l0, l1, 0.75), r, hh) < minGap);\n    if (!(insideNext || (midHit && dot(localN, l1) < 0.0))) {\n      return SweptSupport(false, gapPrev, vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0));\n    }\n    let clR = min(rLen, r);\n    let closestLocal = vec3<f32>(rDir.x * clR, clamp(l0.y, -hh, hh), rDir.y * clR);\n    return SweptSupport(true, gapPrev, quat_rotate(c.quat, localN), c.p0.xyz + quat_rotate(c.quat, closestLocal));\n  }\n  // Box\n  let l0 = quat_rotate(quat_conj(c.prevQuat), p - c.prevP0.xyz);\n  let h = c.prevP1.xyz;\n  let qv = abs(l0) - h;\n  if (!(qv.x > 0.0 || qv.y > 0.0 || qv.z > 0.0)) {\n    return SweptSupport(false, max(qv.x, max(qv.y, qv.z)), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0));\n  }\n  let outside = max(qv, vec3<f32>(0.0));\n  let gapPrev = length(outside);\n  if (gapPrev <= minGap) { return SweptSupport(false, gapPrev, vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0)); }\n  let s = select(vec3<f32>(1.0), vec3<f32>(-1.0), l0 < vec3<f32>(0.0));\n  let localN = select(vec3<f32>(0.0, 1.0, 0.0), (outside * s) / gapPrev, gapPrev > 1e-7);\n  let l1 = quat_rotate(quat_conj(c.quat), endPt - c.p0.xyz);\n  let insideNext = eval_box_local_gap(l1, h) < minGap;\n  let midHit = (eval_box_local_gap(mix(l0, l1, 0.25), h) < minGap)\n            || (eval_box_local_gap(mix(l0, l1, 0.5), h) < minGap)\n            || (eval_box_local_gap(mix(l0, l1, 0.75), h) < minGap);\n  if (!(insideNext || (midHit && dot(localN, l1) < 0.0))) {\n    return SweptSupport(false, gapPrev, vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0));\n  }\n  let closestLocal = clamp(l0, -h, h);\n  return SweptSupport(true, gapPrev, quat_rotate(c.quat, localN), c.p0.xyz + quat_rotate(c.quat, closestLocal));\n}\n\nfn eval_sdf_gap_normal(c: AnalyticCollider, p: vec3<f32>) -> vec4<f32> {\n  let ctype = u32(c.info.x + 0.5);\n  if (ctype == 0u) {\n    let n = c.p0.xyz;\n    return vec4<f32>(n, dot(p, n) - c.p1.x);\n  }\n  if (ctype == 1u) {\n    let d = p - c.p0.xyz;\n    let l = length(d);\n    let n = select(vec3<f32>(0.0, 1.0, 0.0), d / l, l > 1e-7);\n    return vec4<f32>(n, l - c.info.w);\n  }\n  if (ctype == 2u) {\n    let ab = c.p1.xyz - c.p0.xyz;\n    let abSq = dot(ab, ab);\n    let t = select(0.0, clamp(dot(p - c.p0.xyz, ab) / abSq, 0.0, 1.0), abSq > 1e-12);\n    let d = p - (c.p0.xyz + t * ab);\n    let l = length(d);\n    let n = select(vec3<f32>(0.0, 1.0, 0.0), d / l, l > 1e-7);\n    return vec4<f32>(n, l - c.info.w);\n  }\n  if (ctype == 4u) {\n    // Finite oriented cylinder (local axis Y, radius = info.w, halfHeight = p1.x)\n    let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n    let r = c.info.w;\n    let hh = c.p1.x;\n    let rLen = length(localP.xz);\n    let radDist = rLen - r;\n    let yDist = abs(localP.y) - hh;\n    let rDir = select(vec2<f32>(1.0, 0.0), localP.xz / rLen, rLen > 1e-7);\n    let sy = select(1.0, -1.0, localP.y < 0.0);\n    var gap = 0.0;\n    var localN = vec3<f32>(0.0, 1.0, 0.0);\n    if (radDist > 0.0 || yDist > 0.0) {\n      let outR = max(radDist, 0.0);\n      let outY = max(yDist, 0.0);\n      gap = length(vec2<f32>(outR, outY));\n      let rawN = vec3<f32>(rDir.x * outR, sy * outY, rDir.y * outR);\n      localN = select(vec3<f32>(0.0, sy, 0.0), rawN / gap, gap > 1e-7);\n    } else if (radDist >= yDist) {\n      gap = radDist;\n      localN = vec3<f32>(rDir.x, 0.0, rDir.y);\n    } else {\n      gap = yDist;\n      localN = vec3<f32>(0.0, sy, 0.0);\n    }\n    return vec4<f32>(quat_rotate(c.quat, localN), gap);\n  }\n  // Box\n  let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n  let h = c.p1.xyz;\n  let q = abs(localP) - h;\n  var gap = 0.0;\n  var localN = vec3<f32>(0.0, 1.0, 0.0);\n  if (q.x > 0.0 || q.y > 0.0 || q.z > 0.0) {\n    let outside = max(q, vec3<f32>(0.0));\n    gap = length(outside);\n    let s = select(vec3<f32>(1.0), vec3<f32>(-1.0), localP < vec3<f32>(0.0));\n    localN = select(vec3<f32>(0.0, 1.0, 0.0), (outside * s) / gap, gap > 1e-7);\n  } else if (q.x >= q.y && q.x >= q.z) {\n    gap = q.x;\n    localN = vec3<f32>(select(1.0, -1.0, localP.x < 0.0), 0.0, 0.0);\n  } else if (q.y >= q.z) {\n    gap = q.y;\n    localN = vec3<f32>(0.0, select(1.0, -1.0, localP.y < 0.0), 0.0);\n  } else {\n    gap = q.z;\n    localN = vec3<f32>(0.0, 0.0, select(1.0, -1.0, localP.z < 0.0));\n  }\n  return vec4<f32>(quat_rotate(c.quat, localN), gap);\n}\n\n@compute @workgroup_size(64)\nfn dat_init(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n\n  let curVec = candPin[i];\n  let flags = bitcast<u32>(curVec.w);\n  if ((flags & 0x8000u) != 0u) {\n    dispBuf[i] = vec4<f32>(0.0);\n    atomicStore(&fractionsU32[i], bitcast<u32>(1.0));\n    return;\n  }\n  let cur = curVec.xyz;\n  let isPinned = (flags & 1u) != 0u;\n  let propVec = proposed[i];\n  var d = propVec.xyz - cur;\n  var kinDriven = (!isPinned) && (propVec.w > 0.5);\n\n  // Analytic collider anti-tunneling sliding DAT projection (per-body culled & mask-filtered).\n  // Predict pass (isPredict != 0): swept supporting half-space projection from T_prev -> T_next\n  // with pinch-safe weighted averaging, followed by static T_next sliding clamp.\n  if (!isPinned && params.numColliders > 0u) {\n    let bIdx = (flags >> 16u) & 0x0fffu;\n    let cullBase = bIdx * CULL_STRIDE;\n    let cullCount = bodyCull[cullBase];\n    if (cullCount != 0u) {\n      let minGap = 1e-5;\n      let isOverflow = cullCount == CULL_OVERFLOW;\n      let bFilter = select(0xffffffffu, bodyCull[cullBase + 1u], isOverflow);\n      let loopCount = select(cullCount, params.numColliders, isOverflow);\n\n      var swPush = vec3<f32>(0.0);\n      var swPushLen = 0.0;\n      var swColMove = vec3<f32>(0.0);\n      var hadSwept = false;\n      if (params.isPredict != 0u) {\n        let endPt = cur + d;\n        let vLo = min(cur, endPt);\n        let vHi = max(cur, endPt);\n        var swSum = vec3<f32>(0.0);\n        var swMoveSum = vec3<f32>(0.0);\n        var swW = 0.0;\n        var swHits = 0u;\n        var hN0 = vec3<f32>(0.0); var hP0 = 0.0;\n        var hN1 = vec3<f32>(0.0); var hP1 = 0.0;\n        var hN2 = vec3<f32>(0.0); var hP2 = 0.0;\n        var hN3 = vec3<f32>(0.0); var hP3 = 0.0;\n        for (var kIdx = 0u; kIdx < loopCount; kIdx = kIdx + 1u) {\n          let cIdx = select(bodyCull[cullBase + 2u + kIdx], kIdx, isOverflow);\n          let col = colliders[cIdx];\n          if (isOverflow && (col.info.y < 0.5 || !filters_match(bFilter, bitcast<u32>(col.p0.w)))) { continue; }\n          if (!collider_moved(col)) { continue; }\n          let ctype = u32(col.info.x + 0.5);\n          if (ctype == 2u) {\n            let thr = col.info.w + minGap + 1e-4;\n            let cLo = min(min(col.prevP0.xyz, col.prevP1.xyz), min(col.p0.xyz, col.p1.xyz)) - vec3<f32>(thr);\n            let cHi = max(max(col.prevP0.xyz, col.prevP1.xyz), max(col.p0.xyz, col.p1.xyz)) + vec3<f32>(thr);\n            if (vHi.x < cLo.x || vHi.y < cLo.y || vHi.z < cLo.z || vLo.x > cHi.x || vLo.y > cHi.y || vLo.z > cHi.z) { continue; }\n          } else if (ctype == 1u) {\n            let thr = col.info.w + minGap + 1e-4;\n            let cLo = min(col.prevP0.xyz, col.p0.xyz) - vec3<f32>(thr);\n            let cHi = max(col.prevP0.xyz, col.p0.xyz) + vec3<f32>(thr);\n            if (vHi.x < cLo.x || vHi.y < cLo.y || vHi.z < cLo.z || vLo.x > cHi.x || vLo.y > cHi.y || vLo.z > cHi.z) { continue; }\n          }\n          let sw = eval_swept_support(col, cur, d, minGap);\n          if (sw.hit) {\n            let sCur = eval_sdf_gap_normal(col, cur).w;\n            let sPrev = sw.gapPrev - minGap;\n            let targetS = select(minGap, max(minGap, sPrev * (1.0 - params.gamma)), sCur > minGap);\n            let sNext = dot(sw.normal, endPt - sw.surfPt) - minGap;\n            if (sNext < targetS) {\n              let push = targetS - sNext;\n              swSum = swSum + (push * push) * sw.normal;\n              let cMove = select(\n                col.p0.xyz - col.prevP0.xyz,\n                0.5 * ((col.p0.xyz + col.p1.xyz) - (col.prevP0.xyz + col.prevP1.xyz)),\n                ctype == 2u,\n              );\n              swMoveSum = swMoveSum + push * cMove;\n              swW = swW + push;\n              if (swHits == 0u) { hN0 = sw.normal; hP0 = push; }\n              else if (swHits == 1u) { hN1 = sw.normal; hP1 = push; }\n              else if (swHits == 2u) { hN2 = sw.normal; hP2 = push; }\n              else if (swHits == 3u) { hN3 = sw.normal; hP3 = push; }\n              swHits = swHits + 1u;\n            }\n          }\n        }\n        if (swW > 0.0) {\n          var effW = swW;\n          if (swHits >= 2u) {\n            // Exact orthogonal-corner (e.g. shin + foot ankle) support: divide by projected weight\n            // sum(push_k * max(dot(n_k, u), 0)^2) clamped >= 0.35 * swW so parallel hits stay 1x,\n            // 90-deg L-corners reach 100% clearance along both normals, and opposing pinches cancel.\n            let swLen = length(swSum);\n            if (swLen > 1e-8) {\n              let u = swSum / swLen;\n              var projW = 0.0;\n              if (swHits <= 4u) {\n                let c0 = max(dot(hN0, u), 0.0); projW = projW + hP0 * c0 * c0;\n                let c1 = max(dot(hN1, u), 0.0); projW = projW + hP1 * c1 * c1;\n                if (swHits >= 3u) { let c2 = max(dot(hN2, u), 0.0); projW = projW + hP2 * c2 * c2; }\n                if (swHits >= 4u) { let c3 = max(dot(hN3, u), 0.0); projW = projW + hP3 * c3 * c3; }\n              } else {\n                for (var kIdx = 0u; kIdx < loopCount; kIdx = kIdx + 1u) {\n                  let cIdx = select(bodyCull[cullBase + 2u + kIdx], kIdx, isOverflow);\n                  let col = colliders[cIdx];\n                  if (isOverflow && (col.info.y < 0.5 || !filters_match(bFilter, bitcast<u32>(col.p0.w)))) { continue; }\n                  if (!collider_moved(col)) { continue; }\n                  let sw = eval_swept_support(col, cur, d, minGap);\n                  if (sw.hit) {\n                    let sCur = eval_sdf_gap_normal(col, cur).w;\n                    let sPrev = sw.gapPrev - minGap;\n                    let targetS = select(minGap, max(minGap, sPrev * (1.0 - params.gamma)), sCur > minGap);\n                    let sNext = dot(sw.normal, endPt - sw.surfPt) - minGap;\n                    if (sNext < targetS) {\n                      let push = targetS - sNext;\n                      let c = max(dot(sw.normal, u), 0.0);\n                      projW = projW + push * c * c;\n                    }\n                  }\n                }\n              }\n              effW = max(projW, 0.35 * swW);\n            }\n          }\n          swPush = swSum / effW;\n          swPushLen = length(swPush);\n          swColMove = swMoveSum / swW;\n          hadSwept = true;\n          d = d + swPush;\n        }\n      }\n\n      if (dot(d, d) > 0.0) {\n        let dMax = length(d) + minGap + 1e-5;\n        var hasPlane = false;\n        // Phase 0: non-plane colliders first (defers planes to Phase 1 so no capsule/sphere/box/cylinder\n        // can push a vertex through an earlier-indexed floor or wall plane).\n        for (var kIdx = 0u; kIdx < loopCount; kIdx = kIdx + 1u) {\n          let cIdx = select(bodyCull[cullBase + 2u + kIdx], kIdx, isOverflow);\n          let cInfo = colliders[cIdx].info;\n          let cP0 = colliders[cIdx].p0;\n          if (isOverflow && (cInfo.y < 0.5 || !filters_match(bFilter, bitcast<u32>(cP0.w)))) { continue; }\n          let ctype = u32(cInfo.x + 0.5);\n          if (ctype == 0u) {\n            hasPlane = true;\n            continue;\n          }\n          let cP1 = colliders[cIdx].p1;\n          if (ctype == 2u) {\n            let thr = cInfo.w + dMax;\n            let lo = min(cP0.xyz, cP1.xyz) - vec3<f32>(thr);\n            let hi = max(cP0.xyz, cP1.xyz) + vec3<f32>(thr);\n            if (cur.x < lo.x || cur.y < lo.y || cur.z < lo.z || cur.x > hi.x || cur.y > hi.y || cur.z > hi.z) { continue; }\n          } else if (ctype == 1u) {\n            let dv = cur - cP0.xyz;\n            let thr = cInfo.w + dMax;\n            if (dot(dv, dv) >= thr * thr) { continue; }\n          } else if (ctype == 3u) {\n            let dv = cur - cP0.xyz;\n            let thr = length(cP1.xyz) + dMax;\n            if (dot(dv, dv) >= thr * thr) { continue; }\n          } else {\n            let dv = cur - cP0.xyz;\n            let thr = sqrt(cInfo.w * cInfo.w + cP1.x * cP1.x) + dMax;\n            if (dot(dv, dv) >= thr * thr) { continue; }\n          }\n          let col = colliders[cIdx];\n          let gn = eval_sdf_gap_normal(col, cur);\n          let s0 = gn.w - minGap;\n          let dn = dot(gn.xyz, d);\n          if (params.isPredict != 0u) {\n            let isStaticCol = !collider_moved(col);\n            let effGap = select(s0, select(gn.w, s0, s0 > 0.0), isStaticCol);\n            if ((effGap > 0.0 && effGap + dn < 0.0) || (isStaticCol && effGap <= 0.0 && dn < 0.0)) {\n              let allowedDn = select(0.0, -effGap * params.gamma, effGap > 0.0);\n              let blocked = allowedDn - dn;\n              d = d + blocked * gn.xyz;\n              if (swPushLen > 1e-7 && isStaticCol) {\n                let swDot = dot(swPush, gn.xyz);\n                if (swDot < -0.25 * swPushLen) {\n                  let swTan = swPush - swDot * gn.xyz;\n                  let tLen = length(swTan);\n                  if (tLen > 0.08 * swPushLen) {\n                    let addT = min(blocked, swPushLen - tLen);\n                    if (addT > 0.0) {\n                      d = d + (addT / tLen) * swTan;\n                    }\n                  } else {\n                    let mvTan = swColMove - dot(swColMove, gn.xyz) * gn.xyz;\n                    let mvLen = length(mvTan);\n                    if (mvLen > 1e-6) {\n                      let addT = min(blocked, mvLen);\n                      d = d + (addT / mvLen) * mvTan;\n                    }\n                  }\n                }\n              }\n            }\n          } else if (s0 + dn < 0.0 && dn < 0.0) {\n            let allow = max(max(s0, 0.0) * params.gamma, 1e-4);\n            if (dn < -allow) {\n              d = d + ((-allow) - dn) * gn.xyz;\n            }\n          }\n        }\n        // Phase 1: plane boundaries (floors/walls) enforced last\n        if (hasPlane) {\n          for (var kIdx = 0u; kIdx < loopCount; kIdx = kIdx + 1u) {\n            let cIdx = select(bodyCull[cullBase + 2u + kIdx], kIdx, isOverflow);\n            let cInfo = colliders[cIdx].info;\n            if (u32(cInfo.x + 0.5) != 0u) { continue; }\n            let cP0 = colliders[cIdx].p0;\n            if (isOverflow && (cInfo.y < 0.5 || !filters_match(bFilter, bitcast<u32>(cP0.w)))) { continue; }\n            let col = colliders[cIdx];\n            let n = cP0.xyz;\n            let gap = dot(cur, n) - col.p1.x;\n            let s0 = gap - minGap;\n            let dn = dot(n, d);\n            if (params.isPredict != 0u) {\n              let isStaticCol = !collider_moved(col);\n              let effGap = select(s0, select(gap, s0, s0 > 0.0), isStaticCol);\n              if ((effGap > 0.0 && effGap + dn < 0.0) || (isStaticCol && effGap <= 0.0 && dn < 0.0)) {\n                let allowedDn = select(0.0, -effGap * params.gamma, effGap > 0.0);\n                let blocked = allowedDn - dn;\n                d = d + blocked * n;\n                if (swPushLen > 1e-7 && isStaticCol) {\n                  let swDot = dot(swPush, n);\n                  if (swDot < -0.25 * swPushLen) {\n                    let swTan = swPush - swDot * n;\n                    let tLen = length(swTan);\n                    if (tLen > 0.08 * swPushLen) {\n                      let addT = min(blocked, swPushLen - tLen);\n                      if (addT > 0.0) {\n                        d = d + (addT / tLen) * swTan;\n                      }\n                    } else {\n                      let mvTan = swColMove - dot(swColMove, n) * n;\n                      let mvLen = length(mvTan);\n                      if (mvLen > 1e-6) {\n                        let addT = min(blocked, mvLen);\n                        d = d + (addT / mvLen) * mvTan;\n                      }\n                    }\n                  }\n                }\n              }\n            } else if (s0 + dn < 0.0 && dn < 0.0) {\n              let allow = max(max(s0, 0.0) * params.gamma, 1e-4);\n              if (dn < -allow) {\n                d = d + ((-allow) - dn) * n;\n              }\n            }\n          }\n        }\n      }\n\n      if (hadSwept) {\n        kinDriven = true;\n        // Persist post-clamp target + kinematic-driver tag (.w = 1.0) so subsequent predict DAT sweeps\n        // (sw = 1, 2) never pull underground and continue carrying adjacent folded cloth layers cleanly.\n        proposed[i] = vec4<f32>(cur + d, 1.0);\n      }\n    }\n  }\n\n  dispBuf[i] = vec4<f32>(d, select(0.0, 1.0, kinDriven));\n  atomicStore(&fractionsU32[i], bitcast<u32>(1.0));\n}\n", Be = "// Exact cubic Bézier tetrahedral inversion-guard pass for DAT.\n// Ensures det(F(x + t * d)) >= minJacobian across the entire displacement interval t in [0, 1]\n// using Bernstein convex-hull fast reject (99.9% early-out) + critical-point monotone bisection.\n// Writes safe truncation fractions directly into `fractionsU32` via monotonic u32 atomicMin.\n// Storage buffers: 5 (<= 8 WebGPU baseline limit).\n\nstruct DatTetParams {\n  numTets: u32,\n  gamma: f32,\n  minJacobian: f32,\n  _pad: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: DatTetParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> dispBuf: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> tets: array<vec4<u32>>;\n@group(0) @binding(4) var<storage, read> tetData: array<vec4<f32>>; // rows of Dm_inv in [3*t + 0..2].xyz\n@group(0) @binding(5) var<storage, read_write> fractionsU32: array<atomic<u32>>;\n\nfn det3(a: vec3<f32>, b: vec3<f32>, c: vec3<f32>) -> f32 {\n  return dot(a, cross(b, c));\n}\n\nfn eval_cubic(c0: f32, c1: f32, c2: f32, c3: f32, t: f32) -> f32 {\n  return ((c3 * t + c2) * t + c1) * t + c0;\n}\n\n@compute @workgroup_size(64)\nfn dat_tet_truncate(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let t = gid.x;\n  if (t >= params.numTets) { return; }\n\n  let ids = tets[t];\n  let c0 = candPin[ids.x];\n  if ((bitcast<u32>(c0.w) & 0x8000u) != 0u) { return; }\n  let x0 = c0.xyz;\n  let a0 = candPin[ids.y].xyz - x0;\n  let b0 = candPin[ids.z].xyz - x0;\n  let c0v = candPin[ids.w].xyz - x0;\n\n  let d0 = dispBuf[ids.x].xyz;\n  let da = dispBuf[ids.y].xyz - d0;\n  let db = dispBuf[ids.z].xyz - d0;\n  let dc = dispBuf[ids.w].xyz - d0;\n\n  // Quick zero-relative-displacement check\n  if (dot(da, da) + dot(db, db) + dot(dc, dc) < 1e-24) { return; }\n\n  // Exact geometric invRestDet6 = det(Dm_inv) (invariant to tetStiffnessScale!)\n  let r0 = tetData[t * 3u].xyz;\n  let r1 = tetData[t * 3u + 1u].xyz;\n  let r2 = tetData[t * 3u + 2u].xyz;\n  let invRestDet6 = det3(r0, r1, r2);\n  if (!(invRestDet6 > 0.0)) { return; }\n\n  // Exact cubic polynomial J(s) = k0 + k1*s + k2*s^2 + k3*s^3 for s in [0, 1]\n  let k0 = det3(a0, b0, c0v) * invRestDet6;\n  let k1 = (det3(da, b0, c0v) + det3(a0, db, c0v) + det3(a0, b0, dc)) * invRestDet6;\n  let k2 = (det3(da, db, c0v) + det3(da, b0, dc) + det3(a0, db, dc)) * invRestDet6;\n  let k3 = det3(da, db, dc) * invRestDet6;\n\n  let jMin = params.minJacobian;\n  let jFloor = max(0.005, jMin * 0.1);\n\n  // Two-threshold hysteresis:\n  // - Already inverted / severely collapsed (k0 <= jFloor): return immediately so Stable Neo-Hookean\n  //   + C^1 soft Jacobian barrier can pop vertices freely back toward J = +1 with zero deadlock.\n  // - Compressed in (jFloor, jMin]: allow small tangential/recovery dips freely while still blocking\n  //   any step that would crush the tet past jFloor into inversion.\n  // - Healthy (k0 > jMin): guard against crossing below jMin.\n  if (k0 <= jFloor) {\n    return;\n  }\n  let targetJ = select(jFloor, jMin, k0 > jMin + 1e-4);\n\n  // Cubic Bernstein / Bézier control points on [0, 1]\n  let bz0 = k0;\n  let bz1 = k0 + k1 * (1.0 / 3.0);\n  let bz2 = k0 + k1 * (2.0 / 3.0) + k2 * (1.0 / 3.0);\n  let bz3 = k0 + k1 + k2 + k3;\n\n  // Convex hull guarantee: if all 4 Bézier control points >= targetJ, J(s) >= targetJ for all s in [0, 1]\n  if (min(min(bz0, bz1), min(bz2, bz3)) >= targetJ) {\n    return;\n  }\n\n  // Find critical points of J'(s) = k1 + 2*k2*s + 3*k3*s^2 = 0 in (0, 1)\n  var pts: array<f32, 4>;\n  pts[0] = 0.0;\n  var nPts = 1u;\n\n  let qa = 3.0 * k3;\n  let qb = 2.0 * k2;\n  let qc = k1;\n  var rA = -1.0;\n  var rB = -1.0;\n  if (abs(qa) > 1e-12) {\n    let disc = qb * qb - 4.0 * qa * qc;\n    if (disc >= 0.0) {\n      let sq = sqrt(disc);\n      let inv2a = 0.5 / qa;\n      let t1 = (-qb - sq) * inv2a;\n      let t2 = (-qb + sq) * inv2a;\n      rA = min(t1, t2);\n      rB = max(t1, t2);\n    }\n  } else if (abs(qb) > 1e-12) {\n    rA = -qc / qb;\n  }\n  if (rA > 1e-6 && rA < 1.0 - 1e-6) {\n    pts[nPts] = rA;\n    nPts = nPts + 1u;\n  }\n  if (rB > 1e-6 && rB < 1.0 - 1e-6 && rB > rA + 1e-6) {\n    pts[nPts] = rB;\n    nPts = nPts + 1u;\n  }\n  pts[nPts] = 1.0;\n  nPts = nPts + 1u;\n\n  var tSafe = 1.0;\n\n  // Valid starting state (k0 > targetJ): find the earliest crossing J(s) == targetJ across monotone intervals.\n  for (var m = 0u; m + 1u < nPts; m = m + 1u) {\n    let u0 = pts[m];\n    let u1 = pts[m + 1u];\n    let v1 = eval_cubic(k0, k1, k2, k3, u1);\n    if (v1 < targetJ) {\n      var lo = u0;\n      var hi = u1;\n      for (var it = 0u; it < 12u; it = it + 1u) {\n        let mid = 0.5 * (lo + hi);\n        if (eval_cubic(k0, k1, k2, k3, mid) >= targetJ) {\n          lo = mid;\n        } else {\n          hi = mid;\n        }\n      }\n      tSafe = clamp(lo * params.gamma, 0.0, 1.0);\n      break;\n    }\n  }\n\n  if (tSafe < 1.0) {\n    let bits = bitcast<u32>(tSafe);\n    atomicMin(&fractionsU32[ids.x], bits);\n    atomicMin(&fractionsU32[ids.y], bits);\n    atomicMin(&fractionsU32[ids.z], bits);\n    atomicMin(&fractionsU32[ids.w], bits);\n  }\n}\n", Ve = "// SPDX-FileCopyrightText: Copyright (c) 2025-2026 The Newton Developers\n// SPDX-License-Identifier: Apache-2.0\n// Ported from `zhojyu/nedo/nedo/collision/{dat,separators}.py` (VT separating-plane DAT).\n// Uses monotonic IEEE-754 non-negative float bitcast for 1-instruction lock-free atomicMin!\n// Storage buffers: 6 (<= 8 WebGPU baseline limit).\n\nstruct DatPairParams {\n  gamma: f32,\n  vtCap: u32,\n  eeCap: u32,\n  _pad: u32,\n}\n\nconst SMALL_LEN_EPS: f32 = 1e-9;\nconst SEPARATION_EPS: f32 = 1e-6;\nconst FP32_EPS: f32 = 1.1920929e-7;\nconst ULP_FACTOR: f32 = 4.0;\nconst MARGIN_SCALE: f32 = 1.0638298; // 1.0 / 0.94\n\n@group(0) @binding(0) var<uniform> params: DatPairParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> dispBuf: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> surfFaces: array<vec4<u32>>;\n@group(0) @binding(4) var<storage, read> vtPairs: array<vec2<u32>>;\n@group(0) @binding(5) var<storage, read> counters: array<u32>;\n@group(0) @binding(6) var<storage, read_write> fractionsU32: array<atomic<u32>>;\n\nfn separation_eps(scale: f32) -> f32 {\n  return max(SEPARATION_EPS, ULP_FACTOR * FP32_EPS * scale);\n}\n\nfn vec3_max_abs(v: vec3<f32>) -> f32 {\n  let a = abs(v);\n  return max(a.x, max(a.y, a.z));\n}\n\nfn triangle_closest(a: vec3<f32>, b: vec3<f32>, c: vec3<f32>, p: vec3<f32>) -> vec3<f32> {\n  let ab = b - a;\n  let ac = c - a;\n  let n = cross(ab, ac);\n  let areaSq = dot(n, n);\n  if (areaSq > 0.0) {\n    let v = dot(cross(p - a, ac), n) / areaSq;\n    let w = dot(cross(ab, p - a), n) / areaSq;\n    if (v >= 0.0 && w >= 0.0 && (1.0 - v - w) >= 0.0) {\n      return a + v * ab + w * ac;\n    }\n  }\n  var best = a;\n  var bestD2 = dot(p - a, p - a);\n  {\n    let l2 = dot(ab, ab);\n    if (l2 > 0.0) {\n      let pt = a + clamp(dot(p - a, ab) / l2, 0.0, 1.0) * ab;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; best = pt; }\n    }\n  }\n  {\n    let bc = c - b;\n    let l2 = dot(bc, bc);\n    if (l2 > 0.0) {\n      let pt = b + clamp(dot(p - b, bc) / l2, 0.0, 1.0) * bc;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; best = pt; }\n    }\n  }\n  {\n    let ca = a - c;\n    let l2 = dot(ca, ca);\n    if (l2 > 0.0) {\n      let pt = c + clamp(dot(p - c, ca) / l2, 0.0, 1.0) * ca;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; best = pt; }\n    }\n  }\n  return best;\n}\n\nstruct SepResult {\n  valid: bool,\n  n: vec3<f32>,\n  support: vec3<f32>,\n  gap: f32,\n}\n\nfn certify_vt(rawN: vec3<f32>, v: vec3<f32>, a: vec3<f32>, b: vec3<f32>, c: vec3<f32>) -> SepResult {\n  let lenN = length(rawN);\n  if (lenN <= SMALL_LEN_EPS) { return SepResult(false, vec3<f32>(0.0), a, 0.0); }\n  let n = rawN / lenN;\n  let pv = dot(n, v - a);\n  var negMax = 0.0;\n  var negSup = a;\n  let pb = dot(n, b - a);\n  if (pb > negMax) { negMax = pb; negSup = b; }\n  let pc = dot(n, c - a);\n  if (pc > negMax) { negMax = pc; negSup = c; }\n  let gap = pv - negMax;\n  return SepResult(gap > 0.0, n, negSup, gap);\n}\n\nfn certify_vt_unoriented(axis: vec3<f32>, v: vec3<f32>, a: vec3<f32>, b: vec3<f32>, c: vec3<f32>) -> SepResult {\n  let r1 = certify_vt(axis, v, a, b, c);\n  if (r1.valid) { return r1; }\n  return certify_vt(-axis, v, a, b, c);\n}\n\nfn feature_cross(u: vec3<f32>, v: vec3<f32>) -> vec3<f32> {\n  let u2 = dot(u, u);\n  let v2 = dot(v, v);\n  if (u2 <= SMALL_LEN_EPS * SMALL_LEN_EPS || v2 <= SMALL_LEN_EPS * SMALL_LEN_EPS) {\n    return vec3<f32>(0.0);\n  }\n  let cr = cross(u, v);\n  let c2 = dot(cr, cr);\n  if (c2 <= 1e-8 * u2 * v2) { return vec3<f32>(0.0); }\n  return cr / sqrt(c2);\n}\n\nfn plane_truncation_t(v: vec3<f32>, dv: vec3<f32>, n: vec3<f32>, d: vec3<f32>, gamma: f32, minDist: f32) -> f32 {\n  let s0 = dot(n, v - d) - minDist;\n  let s1 = s0 + dot(n, dv);\n  if (s0 < 0.0) {\n    if (s1 >= s0) { return 1.0; }\n    return 0.0;\n  }\n  if (s1 >= 0.0) { return 1.0; }\n  return clamp((s0 / (s0 - s1)) * gamma, 0.0, 1.0);\n}\n\nfn clip_vertex(vid: u32, pos: vec3<f32>, delta: vec3<f32>, n: vec3<f32>, plane: vec3<f32>, gamma: f32, eps: f32) {\n  let t = plane_truncation_t(pos, delta, n, plane, gamma, eps);\n  if (t < 1.0) {\n    atomicMin(&fractionsU32[vid], bitcast<u32>(t));\n  }\n}\n\n@compute @workgroup_size(64)\nfn dat_vt_truncate(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let count = min(counters[72], params.vtCap);\n  let pairIdx = gid.x;\n  if (pairIdx >= count) { return; }\n\n  let pair = vtPairs[pairIdx];\n  let v = pair.x;\n  let f = pair.y;\n  let tri = surfFaces[f];\n  let t0 = tri.x;\n  let t1 = tri.y;\n  let t2 = tri.z;\n\n  let dv = dispBuf[v].xyz;\n  let dt0 = dispBuf[t0].xyz;\n  let dt1 = dispBuf[t1].xyz;\n  let dt2 = dispBuf[t2].xyz;\n  if (dot(dv, dv) == 0.0 && dot(dt0, dt0) == 0.0 && dot(dt1, dt1) == 0.0 && dot(dt2, dt2) == 0.0) {\n    return;\n  }\n\n  let pv = candPin[v].xyz;\n  let p0 = candPin[t0].xyz;\n  let p1 = candPin[t1].xyz;\n  let p2 = candPin[t2].xyz;\n\n  // Conservative expanded AABB cull matching upstream dat.py::_expand_box\n  let scaleV = max(1.0, vec3_max_abs(pv));\n  let padV = (length(dv) + 24.0 * separation_eps(scaleV)) * MARGIN_SCALE + 1e-5 * scaleV;\n\n  let tLo = min(p0, min(p1, p2));\n  let tHi = max(p0, max(p1, p2));\n  let scaleT = max(1.0, max(vec3_max_abs(tLo), vec3_max_abs(tHi)));\n  let extT = max(tHi.x - tLo.x, max(tHi.y - tLo.y, tHi.z - tLo.z));\n  let motT = sqrt(max(dot(dt0, dt0), max(dot(dt1, dt1), dot(dt2, dt2))));\n  let padT = (motT + 24.0 * separation_eps(scaleT) + 0.01 * extT) * MARGIN_SCALE + 1e-5 * scaleT;\n\n  let sumPad = padV + padT;\n  if (pv.x + sumPad < tLo.x || tHi.x + sumPad < pv.x ||\n      pv.y + sumPad < tLo.y || tHi.y + sumPad < pv.y ||\n      pv.z + sumPad < tLo.z || tHi.z + sumPad < pv.z) {\n    return;\n  }\n\n  let pairScale = max(1.0, max(max(vec3_max_abs(pv), vec3_max_abs(p0)), max(vec3_max_abs(p1), vec3_max_abs(p2))));\n  let eps = separation_eps(pairScale);\n\n  let closest = triangle_closest(p0, p1, p2, pv);\n  var best = certify_vt_unoriented(pv - closest, pv, p0, p1, p2);\n  if (!best.valid) {\n    best.gap = 0.0;\n  }\n  if (!best.valid || best.gap < 2.0 * eps) {\n    let faceN = feature_cross(p1 - p0, p2 - p0);\n    for (var k = 0u; k < 4u; k = k + 1u) {\n      var axis = faceN;\n      if (k == 1u) { axis = cross(faceN, p1 - p0); }\n      else if (k == 2u) { axis = cross(faceN, p2 - p0); }\n      else if (k == 3u) { axis = cross(faceN, p2 - p1); }\n      let cand = certify_vt_unoriented(axis, pv, p0, p1, p2);\n      if (cand.valid && cand.gap > best.gap) {\n        best = cand;\n      }\n    }\n  }\n\n  if (!best.valid || best.gap <= 0.0) { return; }\n\n  let vApp = max(-dot(best.n, dv), 0.0);\n  let tApp = max(0.0, max(dot(best.n, dt0), max(dot(best.n, dt1), dot(best.n, dt2))));\n  var ratio = 0.5;\n  if (best.gap >= 2.0 * eps) {\n    let total = vApp + tApp;\n    if (total > 0.0) { ratio = tApp / total; }\n    let loR = max(0.05, eps / best.gap);\n    ratio = clamp(ratio, loR, 1.0 - loR);\n  }\n  let plane = best.support + (ratio * best.gap) * best.n;\n\n  clip_vertex(v, pv, dv, best.n, plane, params.gamma, eps);\n  clip_vertex(t0, p0, dt0, -best.n, plane, params.gamma, eps);\n  clip_vertex(t1, p1, dt1, -best.n, plane, params.gamma, eps);\n  clip_vertex(t2, p2, dt2, -best.n, plane, params.gamma, eps);\n}\n", He = "// SPDX-FileCopyrightText: Copyright (c) 2025-2026 The Newton Developers\n// SPDX-License-Identifier: Apache-2.0\n// Ported from `zhojyu/nedo/nedo/collision/{dat,separators}.py` (EE separating-plane DAT).\n// Storage buffers: 6 (<= 8 WebGPU baseline limit).\n\nstruct DatPairParams {\n  gamma: f32,\n  vtCap: u32,\n  eeCap: u32,\n  _pad: u32,\n}\n\nconst SMALL_LEN_EPS: f32 = 1e-9;\nconst SEPARATION_EPS: f32 = 1e-6;\nconst FP32_EPS: f32 = 1.1920929e-7;\nconst ULP_FACTOR: f32 = 4.0;\nconst MARGIN_SCALE: f32 = 1.0638298;\n\n@group(0) @binding(0) var<uniform> params: DatPairParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> dispBuf: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> surfEdges: array<vec2<u32>>;\n@group(0) @binding(4) var<storage, read> eePairs: array<vec2<u32>>;\n@group(0) @binding(5) var<storage, read> counters: array<u32>;\n@group(0) @binding(6) var<storage, read_write> fractionsU32: array<atomic<u32>>;\n\nfn separation_eps(scale: f32) -> f32 {\n  return max(SEPARATION_EPS, ULP_FACTOR * FP32_EPS * scale);\n}\n\nfn vec3_max_abs(v: vec3<f32>) -> f32 {\n  let a = abs(v);\n  return max(a.x, max(a.y, a.z));\n}\n\nfn diff_prod(a: f32, b: f32, c: f32, d: f32) -> f32 {\n  let cd = c * d;\n  return fma(a, b, -cd) + fma(-c, d, cd);\n}\n\nfn closest_edge_edge(p: vec3<f32>, q: vec3<f32>, c: vec3<f32>, d: vec3<f32>, eps: f32) -> vec2<f32> {\n  let u = q - p;\n  let v = d - c;\n  let r = p - c;\n  let a = dot(u, u);\n  let e = dot(v, v);\n  let f = dot(v, r);\n  let cDot = dot(u, r);\n  let b = dot(u, v);\n  var s = 0.0;\n  var t = 0.0;\n  if (a <= eps && e <= eps) { return vec2<f32>(0.0, 0.0); }\n  if (a <= eps) { return vec2<f32>(0.0, clamp(f / e, 0.0, 1.0)); }\n  if (e <= eps) { return vec2<f32>(clamp(-cDot / a, 0.0, 1.0), 0.0); }\n  let denom = diff_prod(a, e, b, b);\n  if (denom > 0.0) { s = clamp(diff_prod(b, f, cDot, e) / denom, 0.0, 1.0); }\n  t = (b * s + f) / e;\n  if (t < 0.0) { t = 0.0; s = clamp(-cDot / a, 0.0, 1.0); }\n  else if (t > 1.0) { t = 1.0; s = clamp((b - cDot) / a, 0.0, 1.0); }\n  return vec2<f32>(s, t);\n}\n\nfn closest_on_segment(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>) -> vec3<f32> {\n  let d = b - a;\n  let d2 = dot(d, d);\n  if (d2 <= SMALL_LEN_EPS * SMALL_LEN_EPS) { return a; }\n  if (dot(p - a, p - a) <= dot(p - b, p - b)) {\n    return a + clamp(dot(p - a, d) / d2, 0.0, 1.0) * d;\n  }\n  return b - clamp(dot(p - b, -d) / d2, 0.0, 1.0) * d;\n}\n\nfn feature_cross(u: vec3<f32>, v: vec3<f32>) -> vec3<f32> {\n  let u2 = dot(u, u);\n  let v2 = dot(v, v);\n  if (u2 <= SMALL_LEN_EPS * SMALL_LEN_EPS || v2 <= SMALL_LEN_EPS * SMALL_LEN_EPS) {\n    return vec3<f32>(0.0);\n  }\n  let cr = cross(u, v);\n  let c2 = dot(cr, cr);\n  if (c2 <= 1e-8 * u2 * v2) { return vec3<f32>(0.0); }\n  return cr / sqrt(c2);\n}\n\nstruct SepResult {\n  valid: bool,\n  n: vec3<f32>,\n  support: vec3<f32>,\n  gap: f32,\n}\n\nfn certify_ee(rawN: vec3<f32>, a0: vec3<f32>, a1: vec3<f32>, b0: vec3<f32>, b1: vec3<f32>) -> SepResult {\n  let lenN = length(rawN);\n  if (lenN <= SMALL_LEN_EPS) { return SepResult(false, vec3<f32>(0.0), b0, 0.0); }\n  let n = rawN / lenN;\n  let posMin = min(dot(n, a0 - b0), dot(n, a1 - b0));\n  var negMax = 0.0;\n  var negSup = b0;\n  let pb1 = dot(n, b1 - b0);\n  if (pb1 > negMax) { negMax = pb1; negSup = b1; }\n  let gap = posMin - negMax;\n  return SepResult(gap > 0.0, n, negSup, gap);\n}\n\nfn certify_ee_unoriented(axis: vec3<f32>, a0: vec3<f32>, a1: vec3<f32>, b0: vec3<f32>, b1: vec3<f32>) -> SepResult {\n  let r1 = certify_ee(axis, a0, a1, b0, b1);\n  if (r1.valid) { return r1; }\n  return certify_ee(-axis, a0, a1, b0, b1);\n}\n\nfn plane_truncation_t(v: vec3<f32>, dv: vec3<f32>, n: vec3<f32>, d: vec3<f32>, gamma: f32, minDist: f32) -> f32 {\n  let s0 = dot(n, v - d) - minDist;\n  let s1 = s0 + dot(n, dv);\n  if (s0 < 0.0) {\n    if (s1 >= s0) { return 1.0; }\n    return 0.0;\n  }\n  if (s1 >= 0.0) { return 1.0; }\n  return clamp((s0 / (s0 - s1)) * gamma, 0.0, 1.0);\n}\n\nfn clip_vertex(vid: u32, pos: vec3<f32>, delta: vec3<f32>, n: vec3<f32>, plane: vec3<f32>, gamma: f32, eps: f32) {\n  let t = plane_truncation_t(pos, delta, n, plane, gamma, eps);\n  if (t < 1.0) {\n    atomicMin(&fractionsU32[vid], bitcast<u32>(t));\n  }\n}\n\n@compute @workgroup_size(64)\nfn dat_ee_truncate(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let count = min(counters[73], params.eeCap);\n  let pairIdx = gid.x;\n  if (pairIdx >= count) { return; }\n\n  let pair = eePairs[pairIdx];\n  let ea = surfEdges[pair.x];\n  let eb = surfEdges[pair.y];\n  let a0 = ea.x;\n  let a1 = ea.y;\n  let b0 = eb.x;\n  let b1 = eb.y;\n\n  let da0 = dispBuf[a0].xyz;\n  let da1 = dispBuf[a1].xyz;\n  let db0 = dispBuf[b0].xyz;\n  let db1 = dispBuf[b1].xyz;\n  if (dot(da0, da0) == 0.0 && dot(da1, da1) == 0.0 && dot(db0, db0) == 0.0 && dot(db1, db1) == 0.0) {\n    return;\n  }\n\n  let pa0 = candPin[a0].xyz;\n  let pa1 = candPin[a1].xyz;\n  let pb0 = candPin[b0].xyz;\n  let pb1 = candPin[b1].xyz;\n\n  // Expanded AABB cull\n  let lo0 = min(pa0, pa1);\n  let hi0 = max(pa0, pa1);\n  let sc0 = max(1.0, max(vec3_max_abs(lo0), vec3_max_abs(hi0)));\n  let ex0 = max(hi0.x - lo0.x, max(hi0.y - lo0.y, hi0.z - lo0.z));\n  let pad0 = (sqrt(max(dot(da0, da0), dot(da1, da1))) + 24.0 * separation_eps(sc0) + 0.01 * ex0) * MARGIN_SCALE + 1e-5 * sc0;\n\n  let lo1 = min(pb0, pb1);\n  let hi1 = max(pb0, pb1);\n  let sc1 = max(1.0, max(vec3_max_abs(lo1), vec3_max_abs(hi1)));\n  let ex1 = max(hi1.x - lo1.x, max(hi1.y - lo1.y, hi1.z - lo1.z));\n  let pad1 = (sqrt(max(dot(db0, db0), dot(db1, db1))) + 24.0 * separation_eps(sc1) + 0.01 * ex1) * MARGIN_SCALE + 1e-5 * sc1;\n\n  let sumPad = pad0 + pad1;\n  if (hi0.x + sumPad < lo1.x || hi1.x + sumPad < lo0.x ||\n      hi0.y + sumPad < lo1.y || hi1.y + sumPad < lo0.y ||\n      hi0.z + sumPad < lo1.z || hi1.z + sumPad < lo0.z) {\n    return;\n  }\n\n  let pairScale = max(1.0, max(max(vec3_max_abs(pa0), vec3_max_abs(pa1)), max(vec3_max_abs(pb0), vec3_max_abs(pb1))));\n  let eps = separation_eps(pairScale);\n\n  let da = pa1 - pa0;\n  let db = pb1 - pb0;\n  let st = closest_edge_edge(pa0, pa1, pb0, pb1, SMALL_LEN_EPS * SMALL_LEN_EPS);\n  let axis0 = (pa0 + st.x * da) - (pb0 + st.y * db);\n  var best = certify_ee_unoriented(axis0, pa0, pa1, pb0, pb1);\n  if (!best.valid) { best.gap = 0.0; }\n\n  if (!best.valid || best.gap < 2.0 * eps) {\n    let da2 = dot(da, da);\n    let db2 = dot(db, db);\n    let crossAxis = feature_cross(db, da);\n    for (var k = 1u; k < 8u; k = k + 1u) {\n      var axis = crossAxis;\n      if (k == 2u) { axis = pa0 - closest_on_segment(pa0, pb0, pb1); }\n      else if (k == 3u) { axis = pa1 - closest_on_segment(pa1, pb0, pb1); }\n      else if (k == 4u) { axis = closest_on_segment(pb0, pa0, pa1) - pb0; }\n      else if (k == 5u) { axis = closest_on_segment(pb1, pa0, pa1) - pb1; }\n      else if (k == 6u) {\n        axis = select(vec3<f32>(0.0), axis0 - (dot(axis0, da) / da2) * da, da2 > SMALL_LEN_EPS * SMALL_LEN_EPS);\n      } else if (k == 7u) {\n        axis = select(vec3<f32>(0.0), axis0 - (dot(axis0, db) / db2) * db, db2 > SMALL_LEN_EPS * SMALL_LEN_EPS);\n      }\n      let cand = certify_ee_unoriented(axis, pa0, pa1, pb0, pb1);\n      if (cand.valid && cand.gap > best.gap) { best = cand; }\n    }\n  }\n\n  if (!best.valid || best.gap <= 0.0) { return; }\n\n  let aApp = max(0.0, max(-dot(best.n, da0), -dot(best.n, da1)));\n  let bApp = max(0.0, max(dot(best.n, db0), dot(best.n, db1)));\n  var ratio = 0.5;\n  if (best.gap >= 2.0 * eps) {\n    let total = aApp + bApp;\n    if (total > 0.0) { ratio = bApp / total; }\n    let loR = max(0.05, eps / best.gap);\n    ratio = clamp(ratio, loR, 1.0 - loR);\n  }\n  let plane = best.support + (ratio * best.gap) * best.n;\n\n  clip_vertex(a0, pa0, da0, best.n, plane, params.gamma, eps);\n  clip_vertex(a1, pa1, da1, best.n, plane, params.gamma, eps);\n  clip_vertex(b0, pb0, db0, -best.n, plane, params.gamma, eps);\n  clip_vertex(b1, pb1, db1, -best.n, plane, params.gamma, eps);\n}\n", Ue = "// SPDX-FileCopyrightText: Copyright (c) 2025-2026 The Newton Developers\n// SPDX-License-Identifier: Apache-2.0\n// Swept moving-pinned-vertex vs free-cloth DAT pass (mirrors datRef.ts moving-pin sweep).\n// Moving pinned vertices are kinematic Dirichlet BCs (frac = 1.0) and cannot truncate behind\n// a static separating plane; this pass carries adjacent free cloth ahead of their swept path\n// using order-independent monotonic IEEE-754 atomicMax (posMax - negMax) so animated collars,\n// cuffs, and pinned panels never pierce free cloth layers.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nstruct DatPinSweepParams {\n  gamma: f32,\n  vtCap: u32,\n  eeCap: u32,\n  numVerts: u32,\n  pinMaxStep: f32,\n  freeMaxStep: f32,\n  _pad0: u32,\n  _pad1: u32,\n}\n\nconst SMALL_LEN_EPS: f32 = 1e-9;\nconst SEPARATION_EPS: f32 = 1e-6;\nconst FP32_EPS: f32 = 1.1920929e-7;\nconst ULP_FACTOR: f32 = 4.0;\nconst AABB_SLACK: f32 = 5e-4;\n\n@group(0) @binding(0) var<uniform> params: DatPinSweepParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read_write> dispBuf: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> primsU32: array<u32>; // surfFaces (4 u32/face) or surfEdges (2 u32/edge)\n@group(0) @binding(4) var<storage, read> pairs: array<vec2<u32>>;\n@group(0) @binding(5) var<storage, read> counters: array<u32>;\n@group(0) @binding(6) var<storage, read_write> pinDatCorr: array<atomic<u32>>; // 6 u32/vert: [posX,posY,posZ,negX,negY,negZ]\n@group(0) @binding(7) var<storage, read_write> proposed: array<vec4<f32>>;\n\nfn separation_eps(scale: f32) -> f32 {\n  return max(SEPARATION_EPS, ULP_FACTOR * FP32_EPS * scale);\n}\n\nfn vec3_max_abs(v: vec3<f32>) -> f32 {\n  let a = abs(v);\n  return max(a.x, max(a.y, a.z));\n}\n\nfn cap_disp(d: vec3<f32>, maxLen: f32) -> vec3<f32> {\n  if (maxLen > 0.0) {\n    let l2 = dot(d, d);\n    if (l2 > maxLen * maxLen) {\n      return d * (maxLen / sqrt(l2));\n    }\n  }\n  return d;\n}\n\nfn accum_push(vid: u32, n: vec3<f32>, need: f32) {\n  if (!(need > 0.0)) { return; }\n  let p = n * need;\n  let base = vid * 6u;\n  if (p.x > 0.0) { atomicMax(&pinDatCorr[base + 0u], bitcast<u32>(p.x)); }\n  else if (p.x < 0.0) { atomicMax(&pinDatCorr[base + 3u], bitcast<u32>(-p.x)); }\n  if (p.y > 0.0) { atomicMax(&pinDatCorr[base + 1u], bitcast<u32>(p.y)); }\n  else if (p.y < 0.0) { atomicMax(&pinDatCorr[base + 4u], bitcast<u32>(-p.y)); }\n  if (p.z > 0.0) { atomicMax(&pinDatCorr[base + 2u], bitcast<u32>(p.z)); }\n  else if (p.z < 0.0) { atomicMax(&pinDatCorr[base + 5u], bitcast<u32>(-p.z)); }\n}\n\nfn feature_cross(u: vec3<f32>, v: vec3<f32>) -> vec3<f32> {\n  let u2 = dot(u, u);\n  let v2 = dot(v, v);\n  if (u2 <= SMALL_LEN_EPS * SMALL_LEN_EPS || v2 <= SMALL_LEN_EPS * SMALL_LEN_EPS) {\n    return vec3<f32>(0.0);\n  }\n  let cr = cross(u, v);\n  let c2 = dot(cr, cr);\n  if (c2 <= 1e-8 * u2 * v2) { return vec3<f32>(0.0); }\n  return cr / sqrt(c2);\n}\n\nfn triangle_closest(a: vec3<f32>, b: vec3<f32>, c: vec3<f32>, p: vec3<f32>) -> vec3<f32> {\n  let ab = b - a;\n  let ac = c - a;\n  let n = cross(ab, ac);\n  let areaSq = dot(n, n);\n  if (areaSq > 0.0) {\n    let v = dot(cross(p - a, ac), n) / areaSq;\n    let w = dot(cross(ab, p - a), n) / areaSq;\n    if (v >= 0.0 && w >= 0.0 && (1.0 - v - w) >= 0.0) {\n      return a + v * ab + w * ac;\n    }\n  }\n  var best = a;\n  var bestD2 = dot(p - a, p - a);\n  {\n    let l2 = dot(ab, ab);\n    if (l2 > 0.0) {\n      let pt = a + clamp(dot(p - a, ab) / l2, 0.0, 1.0) * ab;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; best = pt; }\n    }\n  }\n  {\n    let bc = c - b;\n    let l2 = dot(bc, bc);\n    if (l2 > 0.0) {\n      let pt = b + clamp(dot(p - b, bc) / l2, 0.0, 1.0) * bc;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; best = pt; }\n    }\n  }\n  {\n    let ca = a - c;\n    let l2 = dot(ca, ca);\n    if (l2 > 0.0) {\n      let pt = c + clamp(dot(p - c, ca) / l2, 0.0, 1.0) * ca;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; best = pt; }\n    }\n  }\n  return best;\n}\n\nfn diff_prod(a: f32, b: f32, c: f32, d: f32) -> f32 {\n  let cd = c * d;\n  return fma(a, b, -cd) + fma(-c, d, cd);\n}\n\nfn closest_edge_edge(p: vec3<f32>, q: vec3<f32>, c: vec3<f32>, d: vec3<f32>, eps: f32) -> vec2<f32> {\n  let u = q - p;\n  let v = d - c;\n  let r = p - c;\n  let a = dot(u, u);\n  let e = dot(v, v);\n  let f = dot(v, r);\n  let cDot = dot(u, r);\n  let b = dot(u, v);\n  var s = 0.0;\n  var t = 0.0;\n  if (a <= eps && e <= eps) { return vec2<f32>(0.0, 0.0); }\n  if (a <= eps) { return vec2<f32>(0.0, clamp(f / e, 0.0, 1.0)); }\n  if (e <= eps) { return vec2<f32>(clamp(-cDot / a, 0.0, 1.0), 0.0); }\n  let denom = diff_prod(a, e, b, b);\n  if (denom > 0.0) { s = clamp(diff_prod(b, f, cDot, e) / denom, 0.0, 1.0); }\n  t = (b * s + f) / e;\n  if (t < 0.0) { t = 0.0; s = clamp(-cDot / a, 0.0, 1.0); }\n  else if (t > 1.0) { t = 1.0; s = clamp((b - cDot) / a, 0.0, 1.0); }\n  return vec2<f32>(s, t);\n}\n\nfn closest_on_segment(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>) -> vec3<f32> {\n  let d = b - a;\n  let d2 = dot(d, d);\n  if (d2 <= SMALL_LEN_EPS * SMALL_LEN_EPS) { return a; }\n  if (dot(p - a, p - a) <= dot(p - b, p - b)) {\n    return a + clamp(dot(p - a, d) / d2, 0.0, 1.0) * d;\n  }\n  return b - clamp(dot(p - b, -d) / d2, 0.0, 1.0) * d;\n}\n\nstruct SepResult {\n  valid: bool,\n  n: vec3<f32>,\n  gap: f32,\n}\n\nfn certify_vt(rawN: vec3<f32>, v: vec3<f32>, a: vec3<f32>, b: vec3<f32>, c: vec3<f32>) -> SepResult {\n  let lenN = length(rawN);\n  if (lenN <= SMALL_LEN_EPS) { return SepResult(false, vec3<f32>(0.0), 0.0); }\n  let n = rawN / lenN;\n  let pv = dot(n, v - a);\n  let negMax = max(0.0, max(dot(n, b - a), dot(n, c - a)));\n  let gap = pv - negMax;\n  return SepResult(gap > 0.0, n, gap);\n}\n\nfn certify_vt_unoriented(axis: vec3<f32>, v: vec3<f32>, a: vec3<f32>, b: vec3<f32>, c: vec3<f32>) -> SepResult {\n  let r1 = certify_vt(axis, v, a, b, c);\n  if (r1.valid) { return r1; }\n  return certify_vt(-axis, v, a, b, c);\n}\n\nfn certify_ee(rawN: vec3<f32>, a0: vec3<f32>, a1: vec3<f32>, b0: vec3<f32>, b1: vec3<f32>) -> SepResult {\n  let lenN = length(rawN);\n  if (lenN <= SMALL_LEN_EPS) { return SepResult(false, vec3<f32>(0.0), 0.0); }\n  let n = rawN / lenN;\n  let posMin = min(dot(n, a0 - b0), dot(n, a1 - b0));\n  let negMax = max(0.0, dot(n, b1 - b0));\n  let gap = posMin - negMax;\n  return SepResult(gap > 0.0, n, gap);\n}\n\nfn certify_ee_unoriented(axis: vec3<f32>, a0: vec3<f32>, a1: vec3<f32>, b0: vec3<f32>, b1: vec3<f32>) -> SepResult {\n  let r1 = certify_ee(axis, a0, a1, b0, b1);\n  if (r1.valid) { return r1; }\n  return certify_ee(-axis, a0, a1, b0, b1);\n}\n\n@compute @workgroup_size(64)\nfn dat_pin_sweep_vt(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let count = min(counters[0], params.vtCap);\n  let pairIdx = gid.x;\n  if (pairIdx >= count) { return; }\n\n  let pair = pairs[pairIdx];\n  let v = pair.x;\n  let f = pair.y;\n  let t0 = primsU32[f * 4u];\n  let t1 = primsU32[f * 4u + 1u];\n  let t2 = primsU32[f * 4u + 2u];\n\n  let cv = candPin[v];\n  let c0 = candPin[t0];\n  let c1 = candPin[t1];\n  let c2 = candPin[t2];\n  let vPin = (bitcast<u32>(cv.w) & 1u) != 0u;\n  let p0Pin = (bitcast<u32>(c0.w) & 1u) != 0u;\n  let p1Pin = (bitcast<u32>(c1.w) & 1u) != 0u;\n  let p2Pin = (bitcast<u32>(c2.w) & 1u) != 0u;\n\n  let dv4 = dispBuf[v];\n  let dt04 = dispBuf[t0];\n  let dt14 = dispBuf[t1];\n  let dt24 = dispBuf[t2];\n  let vDrv = vPin || (dv4.w > 0.5);\n  let p0Drv = p0Pin || (dt04.w > 0.5);\n  let p1Drv = p1Pin || (dt14.w > 0.5);\n  let p2Drv = p2Pin || (dt24.w > 0.5);\n  if (vDrv && p0Drv && p1Drv && p2Drv) { return; }\n\n  let dv = dv4.xyz;\n  let dt0 = dt04.xyz;\n  let dt1 = dt14.xyz;\n  let dt2 = dt24.xyz;\n  let anyDrvOnV = vDrv && dot(dv, dv) > 0.0;\n  let anyDrvOnT = (p0Drv && dot(dt0, dt0) > 0.0) || (p1Drv && dot(dt1, dt1) > 0.0) || (p2Drv && dot(dt2, dt2) > 0.0);\n  if (!anyDrvOnV && !anyDrvOnT) { return; }\n\n  let pv = cv.xyz;\n  let p0 = c0.xyz;\n  let p1 = c1.xyz;\n  let p2 = c2.xyz;\n\n  let ev = cap_disp(dv, select(params.freeMaxStep, params.pinMaxStep, vPin));\n  let et0 = cap_disp(dt0, select(params.freeMaxStep, params.pinMaxStep, p0Pin));\n  let et1 = cap_disp(dt1, select(params.freeMaxStep, params.pinMaxStep, p1Pin));\n  let et2 = cap_disp(dt2, select(params.freeMaxStep, params.pinMaxStep, p2Pin));\n\n  let vLo = min(pv, pv + ev);\n  let vHi = max(pv, pv + ev);\n  let tLo = min(min(p0, min(p1, p2)), min(p0 + et0, min(p1 + et1, p2 + et2)));\n  let tHi = max(max(p0, max(p1, p2)), max(p0 + et0, max(p1 + et1, p2 + et2)));\n  if (vHi.x + AABB_SLACK < tLo.x || tHi.x + AABB_SLACK < vLo.x ||\n      vHi.y + AABB_SLACK < tLo.y || tHi.y + AABB_SLACK < vLo.y ||\n      vHi.z + AABB_SLACK < tLo.z || tHi.z + AABB_SLACK < vLo.z) {\n    return;\n  }\n\n  let pairScale = max(1.0, max(max(vec3_max_abs(pv), vec3_max_abs(p0)), max(vec3_max_abs(p1), vec3_max_abs(p2))));\n  let eps = separation_eps(pairScale);\n\n  let closest = triangle_closest(p0, p1, p2, pv);\n  var best = certify_vt_unoriented(pv - closest, pv, p0, p1, p2);\n  if (!best.valid) { best.gap = 0.0; }\n  if (!best.valid || best.gap < 2.0 * eps) {\n    let faceN = feature_cross(p1 - p0, p2 - p0);\n    for (var k = 0u; k < 4u; k = k + 1u) {\n      var axis = faceN;\n      if (k == 1u) { axis = cross(faceN, p1 - p0); }\n      else if (k == 2u) { axis = cross(faceN, p2 - p0); }\n      else if (k == 3u) { axis = cross(faceN, p2 - p1); }\n      let cand = certify_vt_unoriented(axis, pv, p0, p1, p2);\n      if (cand.valid && cand.gap > best.gap) { best = cand; }\n    }\n  }\n  if (!best.valid || best.gap <= 0.0) { return; }\n\n  let margin = max(2.0 * eps, min(best.gap * (1.0 - params.gamma), 2e-4));\n  let n = best.n;\n\n  if (anyDrvOnV && (!p0Drv || !p1Drv || !p2Drv)) {\n    if (dot(n, ev) < 0.0) {\n      let vNextProj = dot(n, pv + ev);\n      if (!p0Drv) { accum_push(t0, -n, dot(n, p0 + et0) - (vNextProj - margin)); }\n      if (!p1Drv) { accum_push(t1, -n, dot(n, p1 + et1) - (vNextProj - margin)); }\n      if (!p2Drv) { accum_push(t2, -n, dot(n, p2 + et2) - (vNextProj - margin)); }\n    }\n  }\n  if (!vDrv && anyDrvOnT) {\n    var drvMaxProj = -1e30;\n    var approaching = false;\n    if (p0Drv) {\n      if (dot(n, et0) > 0.0) { approaching = true; }\n      drvMaxProj = max(drvMaxProj, dot(n, p0 + et0));\n    }\n    if (p1Drv) {\n      if (dot(n, et1) > 0.0) { approaching = true; }\n      drvMaxProj = max(drvMaxProj, dot(n, p1 + et1));\n    }\n    if (p2Drv) {\n      if (dot(n, et2) > 0.0) { approaching = true; }\n      drvMaxProj = max(drvMaxProj, dot(n, p2 + et2));\n    }\n    if (approaching) {\n      accum_push(v, n, (drvMaxProj + margin) - dot(n, pv + ev));\n    }\n  }\n}\n\n@compute @workgroup_size(64)\nfn dat_pin_sweep_ee(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let count = min(counters[1], params.eeCap);\n  let pairIdx = gid.x;\n  if (pairIdx >= count) { return; }\n\n  let pair = pairs[pairIdx];\n  let a0 = primsU32[pair.x * 2u];\n  let a1 = primsU32[pair.x * 2u + 1u];\n  let b0 = primsU32[pair.y * 2u];\n  let b1 = primsU32[pair.y * 2u + 1u];\n\n  let ca0 = candPin[a0];\n  let ca1 = candPin[a1];\n  let cb0 = candPin[b0];\n  let cb1 = candPin[b1];\n  let a0Pin = (bitcast<u32>(ca0.w) & 1u) != 0u;\n  let a1Pin = (bitcast<u32>(ca1.w) & 1u) != 0u;\n  let b0Pin = (bitcast<u32>(cb0.w) & 1u) != 0u;\n  let b1Pin = (bitcast<u32>(cb1.w) & 1u) != 0u;\n\n  let da04 = dispBuf[a0];\n  let da14 = dispBuf[a1];\n  let db04 = dispBuf[b0];\n  let db14 = dispBuf[b1];\n  let a0Drv = a0Pin || (da04.w > 0.5);\n  let a1Drv = a1Pin || (da14.w > 0.5);\n  let b0Drv = b0Pin || (db04.w > 0.5);\n  let b1Drv = b1Pin || (db14.w > 0.5);\n  if (a0Drv && a1Drv && b0Drv && b1Drv) { return; }\n\n  let da0 = da04.xyz;\n  let da1 = da14.xyz;\n  let db0 = db04.xyz;\n  let db1 = db14.xyz;\n  let anyDrvOnA = (a0Drv && dot(da0, da0) > 0.0) || (a1Drv && dot(da1, da1) > 0.0);\n  let anyDrvOnB = (b0Drv && dot(db0, db0) > 0.0) || (b1Drv && dot(db1, db1) > 0.0);\n  if (!anyDrvOnA && !anyDrvOnB) { return; }\n\n  let pa0 = ca0.xyz;\n  let pa1 = ca1.xyz;\n  let pb0 = cb0.xyz;\n  let pb1 = cb1.xyz;\n\n  let ea0 = cap_disp(da0, select(params.freeMaxStep, params.pinMaxStep, a0Pin));\n  let ea1 = cap_disp(da1, select(params.freeMaxStep, params.pinMaxStep, a1Pin));\n  let eb0 = cap_disp(db0, select(params.freeMaxStep, params.pinMaxStep, b0Pin));\n  let eb1 = cap_disp(db1, select(params.freeMaxStep, params.pinMaxStep, b1Pin));\n\n  let aLo = min(min(pa0, pa1), min(pa0 + ea0, pa1 + ea1));\n  let aHi = max(max(pa0, pa1), max(pa0 + ea0, pa1 + ea1));\n  let bLo = min(min(pb0, pb1), min(pb0 + eb0, pb1 + eb1));\n  let bHi = max(max(pb0, pb1), max(pb0 + eb0, pb1 + eb1));\n  if (aHi.x + AABB_SLACK < bLo.x || bHi.x + AABB_SLACK < aLo.x ||\n      aHi.y + AABB_SLACK < bLo.y || bHi.y + AABB_SLACK < aLo.y ||\n      aHi.z + AABB_SLACK < bLo.z || bHi.z + AABB_SLACK < aLo.z) {\n    return;\n  }\n\n  let pairScale = max(1.0, max(max(vec3_max_abs(pa0), vec3_max_abs(pa1)), max(vec3_max_abs(pb0), vec3_max_abs(pb1))));\n  let eps = separation_eps(pairScale);\n\n  let da = pa1 - pa0;\n  let db = pb1 - pb0;\n  let st = closest_edge_edge(pa0, pa1, pb0, pb1, SMALL_LEN_EPS * SMALL_LEN_EPS);\n  let axis0 = (pa0 + st.x * da) - (pb0 + st.y * db);\n  var best = certify_ee_unoriented(axis0, pa0, pa1, pb0, pb1);\n  if (!best.valid) { best.gap = 0.0; }\n  if (!best.valid || best.gap < 2.0 * eps) {\n    let da2 = dot(da, da);\n    let db2 = dot(db, db);\n    let crossAxis = feature_cross(db, da);\n    for (var k = 1u; k < 8u; k = k + 1u) {\n      var axis = crossAxis;\n      if (k == 2u) { axis = pa0 - closest_on_segment(pa0, pb0, pb1); }\n      else if (k == 3u) { axis = pa1 - closest_on_segment(pa1, pb0, pb1); }\n      else if (k == 4u) { axis = closest_on_segment(pb0, pa0, pa1) - pb0; }\n      else if (k == 5u) { axis = closest_on_segment(pb1, pa0, pa1) - pb1; }\n      else if (k == 6u) {\n        axis = select(vec3<f32>(0.0), axis0 - (dot(axis0, da) / da2) * da, da2 > SMALL_LEN_EPS * SMALL_LEN_EPS);\n      } else if (k == 7u) {\n        axis = select(vec3<f32>(0.0), axis0 - (dot(axis0, db) / db2) * db, db2 > SMALL_LEN_EPS * SMALL_LEN_EPS);\n      }\n      let cand = certify_ee_unoriented(axis, pa0, pa1, pb0, pb1);\n      if (cand.valid && cand.gap > best.gap) { best = cand; }\n    }\n  }\n  if (!best.valid || best.gap <= 0.0) { return; }\n\n  let margin = max(2.0 * eps, min(best.gap * (1.0 - params.gamma), 2e-4));\n  let n = best.n;\n\n  if (anyDrvOnA && (!b0Drv || !b1Drv)) {\n    var aMinProj = 1e30;\n    var approaching = false;\n    if (a0Drv) {\n      if (dot(n, ea0) < 0.0) { approaching = true; }\n      aMinProj = min(aMinProj, dot(n, pa0 + ea0));\n    }\n    if (a1Drv) {\n      if (dot(n, ea1) < 0.0) { approaching = true; }\n      aMinProj = min(aMinProj, dot(n, pa1 + ea1));\n    }\n    if (approaching) {\n      if (!b0Drv) { accum_push(b0, -n, dot(n, pb0 + eb0) - (aMinProj - margin)); }\n      if (!b1Drv) { accum_push(b1, -n, dot(n, pb1 + eb1) - (aMinProj - margin)); }\n    }\n  }\n  if (anyDrvOnB && (!a0Drv || !a1Drv)) {\n    var bMaxProj = -1e30;\n    var approaching = false;\n    if (b0Drv) {\n      if (dot(n, eb0) > 0.0) { approaching = true; }\n      bMaxProj = max(bMaxProj, dot(n, pb0 + eb0));\n    }\n    if (b1Drv) {\n      if (dot(n, eb1) > 0.0) { approaching = true; }\n      bMaxProj = max(bMaxProj, dot(n, pb1 + eb1));\n    }\n    if (approaching) {\n      if (!a0Drv) { accum_push(a0, n, (bMaxProj + margin) - dot(n, pa0 + ea0)); }\n      if (!a1Drv) { accum_push(a1, n, (bMaxProj + margin) - dot(n, pa1 + ea1)); }\n    }\n  }\n}\n\n@compute @workgroup_size(64)\nfn dat_pin_sweep_apply(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n\n  let base = i * 6u;\n  let px = bitcast<f32>(atomicExchange(&pinDatCorr[base + 0u], 0u));\n  let py = bitcast<f32>(atomicExchange(&pinDatCorr[base + 1u], 0u));\n  let pz = bitcast<f32>(atomicExchange(&pinDatCorr[base + 2u], 0u));\n  let nx = bitcast<f32>(atomicExchange(&pinDatCorr[base + 3u], 0u));\n  let ny = bitcast<f32>(atomicExchange(&pinDatCorr[base + 4u], 0u));\n  let nz = bitcast<f32>(atomicExchange(&pinDatCorr[base + 5u], 0u));\n\n  let push = vec3<f32>(px - nx, py - ny, pz - nz);\n  if (push.x == 0.0 && push.y == 0.0 && push.z == 0.0) { return; }\n\n  let cur = candPin[i];\n  let flags = bitcast<u32>(cur.w);\n  let curDisp = dispBuf[i];\n  if ((flags & 0x8001u) != 0u || curDisp.w > 0.5) { return; }\n\n  let nextDisp = curDisp.xyz + push;\n  dispBuf[i] = vec4<f32>(nextDisp, 0.0);\n  proposed[i] = vec4<f32>(cur.xyz + nextDisp, 0.0);\n}\n", We = "// SPDX-FileCopyrightText: Copyright (c) 2025-2026 The Newton Developers\n// SPDX-License-Identifier: Apache-2.0\n// Applies DAT truncation fractions + snapshot displacement-sphere budget, commits candPin\n// and optimizer history (post-DAT accepted displacement), flags GPU-resident refresh, and\n// (in `dat_apply_commit`) reduces exact per-iteration drift stats (D_max, W_rel bounding box,\n// maxCoordAbs) across ALL enabled surface vertices into refreshFlag[3..11] whenever pairs exist.\n// `dat_apply_commit_fast` omits threadgroup memory and barriers entirely when self-contact is off.\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct DatCommitParams {\n  numVerts: u32,\n  budgetRadius: f32,    // 0.5 * gamma * queryRadius\n  refreshRadius: f32,   // budgetRadius * (1 - 1e-6)\n  writeHistory: u32,    // 1 = solver iter (write history), 0 = predict final sweep, 2 = predict retry sweep (clamp pinned to 0.75 * budgetRadius)\n}\n\n@group(0) @binding(0) var<uniform> params: DatCommitParams;\n@group(0) @binding(1) var<storage, read> refPos: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read_write> candPin: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> dispBuf: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> fractionsU32: array<u32>;\n@group(0) @binding(5) var<storage, read> rawGrad: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read_write> histGrad: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read_write> histUpd: array<vec4<f32>>;\n// refreshFlag (16 u32s):\n//   [0]=needsRefresh, [1]=anyNeedsHash, [2]=cullOverflow,\n//   [3]=maxDriftSq, [4..6]=minDrift.xyz (ord_u32), [7..9]=maxDrift.xyz (ord_u32),\n//   [10]=maxCoordAbs (>=1.0), [11]=hasNewDriftStats, [12]=trackDrift (1 iff anyPairs > 0)\n@group(0) @binding(8) var<storage, read_write> refreshFlag: array<atomic<u32>>;\n\nvar<workgroup> smTrack: u32;\nvar<workgroup> smDriftSq: array<f32, 64>;\nvar<workgroup> smMaxCoord: array<f32, 64>;\nvar<workgroup> smMinD: array<vec3<f32>, 64>;\nvar<workgroup> smMaxD: array<vec3<f32>, 64>;\nvar<workgroup> smHas: array<u32, 64>;\n\nfn is_finite_f32(x: f32) -> bool {\n  return (x == x) && (abs(x) < 1e30);\n}\n\nfn f32_to_ord_u32(f: f32) -> u32 {\n  let b = bitcast<u32>(f);\n  let mask = select(0x80000000u, 0xffffffffu, (b & 0x80000000u) != 0u);\n  return b ^ mask;\n}\n\nfn apply_commit_vertex(i: u32) -> vec4<f32> {\n  let cur = candPin[i];\n  let flags = bitcast<u32>(cur.w);\n  let isActive = (flags & 0x8000u) == 0u;\n  var finalPos = cur.xyz;\n\n  if (isActive) {\n    let isPinned = (flags & 1u) != 0u;\n    let point = cur.xyz;\n    let refP = refPos[i].xyz;\n    // Pinned vertices are kinematic Dirichlet boundary conditions: never let cloth/rigid DAT\n    // truncation detach a pinned collar/cuff/anchor from its pinTarget.\n    let frac = select(bitcast<f32>(fractionsU32[i]), 1.0, isPinned);\n    let direction = dispBuf[i].xyz * frac;\n\n    let offset = point - refP;\n    let hashActive = atomicLoad(&refreshFlag[1]) != 0u;\n    let radius = select(0.0, params.budgetRadius, hashActive);\n    let clampPinBudget = (params.writeHistory == 2u);\n    let effRadius = select(radius, radius * 0.75, isPinned);\n    let a = dot(direction, direction);\n    let b = 2.0 * dot(offset, direction);\n    let c = dot(offset, offset) - effRadius * effRadius;\n\n    var budget = 1.0;\n    if ((!isPinned || clampPinBudget) && effRadius > 0.0 && length(offset + direction) > effRadius && a > 0.0) {\n      let disc = sqrt(max(b * b - 4.0 * a * c, 0.0));\n      var root = 0.0;\n      if (b >= 0.0) {\n        root = (-2.0 * c) / max(b + disc, 1e-30);\n      } else {\n        root = (-b + disc) / max(2.0 * a, 1e-30);\n      }\n      budget = clamp(root, 0.0, 1.0);\n    }\n\n    finalPos = point + direction * budget;\n    candPin[i] = vec4<f32>(finalPos, cur.w);\n\n    if (params.writeHistory == 1u) {\n      histGrad[i] = vec4<f32>(rawGrad[i].xyz, 0.0);\n      histUpd[i] = vec4<f32>(finalPos - point, 0.0);\n    }\n\n    if (radius > 0.0) {\n      let dRef = finalPos - refP;\n      let dRefSq = dot(dRef, dRef);\n      if (budget < 1.0 || sqrt(max(dRefSq, 0.0)) >= params.refreshRadius) {\n        atomicMax(&refreshFlag[0], 1u);\n      }\n    }\n  }\n  return vec4<f32>(finalPos, cur.w);\n}\n\n// Fast register-only commit (zero workgroup memory, zero barriers) used when self-contact is inactive.\n@compute @workgroup_size(64)\nfn dat_apply_commit_fast(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n  _ = apply_commit_vertex(i);\n}\n\n// Self-contact commit with uniform zero-pair skip for exact per-iteration W_rel drift tracking.\n@compute @workgroup_size(64)\nfn dat_apply_commit(\n  @builtin(global_invocation_id) gid: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let i = gid.x;\n  let lane = lid.x;\n  if (lane == 0u) {\n    smTrack = atomicLoad(&refreshFlag[12u]);\n  }\n\n  var finalVec = vec4<f32>(0.0);\n  if (i < params.numVerts) {\n    finalVec = apply_commit_vertex(i);\n  }\n\n  // Uniform early return: when there are zero active VT/EE pairs, skip all drift barriers & global atomics!\n  if (workgroupUniformLoad(&smTrack) == 0u) {\n    return;\n  }\n\n  var driftSq = 0.0;\n  var sc = 1.0;\n  var lo = vec3<f32>(1e30);\n  var hi = vec3<f32>(-1e30);\n  var has = 0u;\n\n  if (i < params.numVerts) {\n    let flags = bitcast<u32>(finalVec.w);\n    let isSurfEnabled = (flags & 0x80000000u) != 0u && (flags & 0x20000000u) == 0u;\n    // Include ALL enabled surface vertices (including sleeping ones!) in W_rel so relative drift\n    // between a moving body and a stationary sleeping body is never underestimated.\n    if (isSurfEnabled) {\n      has = 1u;\n      let finalPos = finalVec.xyz;\n      let dRef = finalPos - refPos[i].xyz;\n      let dRefSq = dot(dRef, dRef);\n      let ok = is_finite_f32(dRefSq) && is_finite_f32(finalPos.x) && is_finite_f32(finalPos.y) && is_finite_f32(finalPos.z);\n      if (ok) {\n        driftSq = dRefSq;\n        lo = dRef;\n        hi = dRef;\n        let a = abs(finalPos);\n        sc = max(1.0, max(a.x, max(a.y, a.z)));\n      } else {\n        driftSq = 1e20;\n        lo = vec3<f32>(-1e10);\n        hi = vec3<f32>(1e10);\n        sc = 1e10;\n      }\n    }\n  }\n\n  smDriftSq[lane] = driftSq;\n  smMaxCoord[lane] = sc;\n  smMinD[lane] = lo;\n  smMaxD[lane] = hi;\n  smHas[lane] = has;\n  workgroupBarrier();\n  for (var s = 32u; s > 0u; s = s >> 1u) {\n    if (lane < s) {\n      smDriftSq[lane] = max(smDriftSq[lane], smDriftSq[lane + s]);\n      smMaxCoord[lane] = max(smMaxCoord[lane], smMaxCoord[lane + s]);\n      smMinD[lane] = min(smMinD[lane], smMinD[lane + s]);\n      smMaxD[lane] = max(smMaxD[lane], smMaxD[lane + s]);\n      smHas[lane] = smHas[lane] | smHas[lane + s];\n    }\n    workgroupBarrier();\n  }\n  if (lane == 0u && smHas[0] != 0u) {\n    atomicStore(&refreshFlag[11u], 1u);\n    if (smDriftSq[0] > 0.0) {\n      atomicMax(&refreshFlag[3u], bitcast<u32>(smDriftSq[0]));\n    }\n    atomicMin(&refreshFlag[4u], f32_to_ord_u32(smMinD[0].x));\n    atomicMin(&refreshFlag[5u], f32_to_ord_u32(smMinD[0].y));\n    atomicMin(&refreshFlag[6u], f32_to_ord_u32(smMinD[0].z));\n    atomicMax(&refreshFlag[7u], f32_to_ord_u32(smMaxD[0].x));\n    atomicMax(&refreshFlag[8u], f32_to_ord_u32(smMaxD[0].y));\n    atomicMax(&refreshFlag[9u], f32_to_ord_u32(smMaxD[0].z));\n    atomicMax(&refreshFlag[10u], bitcast<u32>(smMaxCoord[0]));\n  }\n}\n", Ge = "// GPU-resident indirect dispatch control for zero-stall conditional spatial-hash refresh,\n// 16-bucket distance partitioning with exact W_rel relative-drift cutoffs, and pair-count-driven\n// contact, DAT & drift-reduction passes (supports adaptive 2048 / 32768 hash tiers).\n// Uses separate `finalizeGateArgs` and `ctrlIndirectArgs` DAG buffers so 1-thread control passes\n// skip completely (0 workgroups) whenever no refresh/drift update or no active pairs exist.\n// Storage buffers: <= 7 per entry point (<= 8 WebGPU baseline limit).\n\nstruct IndirectParams {\n  numVerts: u32,\n  numFaces: u32,\n  numEdges: u32,\n  vtCap: u32,\n  eeCap: u32,\n  forceRefresh: u32,\n  hashCells: u32,     // 2048 (small tier) or 32768 (large tier)\n  smallScan: u32,     // 1 = 1-pass 2048 scan, 0 = fused 3-level 32768 scan\n  numTets: u32,\n  queryRadius: f32,\n  contactRadius: f32,\n  _p2: u32,\n}\n\nvar<private> BUCKET_FRACS: array<f32, 16> = array<f32, 16>(\n  0.00, 0.10, 0.15, 0.20, 0.25, 0.30, 0.36, 0.42,\n  0.48, 0.54, 0.60, 0.66, 0.72, 0.78, 0.85, 0.92,\n);\n\nfn is_finite_f32(x: f32) -> bool {\n  return (x == x) && (abs(x) < 1e30);\n}\n\nfn ord_u32_to_f32(o: u32) -> f32 {\n  let mask = select(0xffffffffu, 0x80000000u, (o & 0x80000000u) != 0u);\n  return bitcast<f32>(o ^ mask);\n}\n\nfn bucket_cutoff_idx(cutoff: f32, queryRadius: f32) -> u32 {\n  if (!(queryRadius > 0.0) || !is_finite_f32(cutoff)) {\n    return 15u;\n  }\n  var k = 0u;\n  if (BUCKET_FRACS[k + 8u] * queryRadius <= cutoff) { k = k + 8u; }\n  if (BUCKET_FRACS[k + 4u] * queryRadius <= cutoff) { k = k + 4u; }\n  if (BUCKET_FRACS[k + 2u] * queryRadius <= cutoff) { k = k + 2u; }\n  if (BUCKET_FRACS[k + 1u] * queryRadius <= cutoff) { k = k + 1u; }\n  return k;\n}\n\n// indirectArgs layout (54 u32s used / 64 allocated):\n//   [0..2]   = vtPairWg           (ceil(min(vtCount, vtCap) / 64), 1, 1)\n//   [3..5]   = eePairWg           (ceil(min(eeCount, eeCap) / 64), 1, 1)\n//   [6..8]   = refreshFaceWg      (ceil(numFaces / 64) if refresh else 0)\n//   [9..11]  = refreshEdgeWg      (ceil(numEdges / 64) if refresh else 0)\n//   [12..14] = refreshVertWg      (ceil(numVerts / 64) if refresh else 0)\n//   [15..17] = refreshScanWg      (small: (2,1,1), large: (128,2,1) if refresh else (0,1,1))\n//   [18..20] = refreshScan1Wg     ((1,2,1) if refresh else (0,1,1))\n//   [21..23] = refreshClearWg     ((2*hashCells/128, 1, 1) if refresh else (0,1,1))\n//   [24..26] = refreshVtPairWg    (vtPairWg if refresh just ran else 0 -> gates scatter & pinSweep retries)\n//   [27..29] = refreshEePairWg    (eePairWg if refresh just ran else 0 -> gates scatter & pinSweep retries)\n//   [30..32] = refreshTetWg       (ceil(numTets / 64) if refresh else 0 -> gates inactive tet DAT retries)\n//   [33..35] = activeContactVtWg  (distance-bucket-pruned VT workgroups for energyContactVt)\n//   [36..38] = activeContactEeWg  (distance-bucket-pruned EE workgroups for energyContactEe)\n//   [39..41] = activeDatVtWg      (distance-bucket-pruned VT workgroups for datTruncateVt)\n//   [42..44] = activeDatEeWg      (distance-bucket-pruned EE workgroups for datTruncateEe)\n//   [45..47] = condActiveDatVtWg  (refresh-gated pruned VT workgroups for conditional datTruncateVt)\n//   [48..50] = condActiveDatEeWg  (refresh-gated pruned EE workgroups for conditional datTruncateEe)\n//   [51..53] = activeDriftVertWg  (ceil(numVerts / 64) iff vtCount + eeCount > 0 else 0 -> gates driftCutoff!)\n\n@group(0) @binding(0) var<uniform> params: IndirectParams;\n@group(0) @binding(1) var<storage, read_write> refreshFlag: array<u32>;      // length 16 u32s\n@group(0) @binding(2) var<storage, read_write> counters: array<u32>;         // length 96 u32s ([86]=savedDBound, [87]=savedSc)\n@group(0) @binding(3) var<storage, read_write> indirectArgs: array<u32>;     // length 64 u32s\n@group(0) @binding(4) var<storage, read_write> faceHashMeta: array<u32>;\n@group(0) @binding(5) var<storage, read_write> edgeHashMeta: array<u32>;\n@group(0) @binding(6) var<storage, read_write> finalizeGateArgs: array<u32>; // 4 u32s: gates finalize_pair_indirect (never bound by it!)\n@group(0) @binding(7) var<storage, read_write> ctrlIndirectArgs: array<u32>; // 4 u32s: gates pDriftFinalizeDat/Contact (never bound by them!)\n\nfn reset_refresh_drift() {\n  refreshFlag[3u] = 0u;\n  refreshFlag[4u] = 0xffffffffu;\n  refreshFlag[5u] = 0xffffffffu;\n  refreshFlag[6u] = 0xffffffffu;\n  refreshFlag[7u] = 0u;\n  refreshFlag[8u] = 0u;\n  refreshFlag[9u] = 0u;\n  refreshFlag[10u] = 0x3f800000u; // 1.0\n  refreshFlag[11u] = 0u;\n}\n\nfn reset_counter_drift() {\n  counters[68u] = 0u;\n  counters[69u] = 0u;\n  counters[78u] = 0x3f800000u; // 1.0\n  counters[79u] = 0u;\n  counters[80u] = 0xffffffffu;\n  counters[81u] = 0xffffffffu;\n  counters[82u] = 0xffffffffu;\n  counters[83u] = 0u;\n  counters[84u] = 0u;\n  counters[85u] = 0u;\n  counters[86u] = 0u;          // saved dBound = 0.0\n  counters[87u] = 0x3f800000u; // saved sc = 1.0\n}\n\n@compute @workgroup_size(1)\nfn prepare_refresh_indirect() {\n  let anyHash = refreshFlag[1u] != 0u;\n  let doRefresh = anyHash && ((params.forceRefresh != 0u) || (refreshFlag[0u] != 0u));\n  refreshFlag[0u] = 0u;\n  if (!anyHash) {\n    reset_refresh_drift();\n    refreshFlag[12u] = 0u;\n    counters[0u] = 0u;\n    counters[1u] = 0u;\n    for (var b = 4u; b < 78u; b = b + 1u) {\n      counters[b] = 0u;\n    }\n    reset_counter_drift();\n    for (var s = 0u; s < 54u; s = s + 3u) {\n      indirectArgs[s] = 0u;\n      indirectArgs[s + 1u] = 1u;\n      indirectArgs[s + 2u] = 1u;\n    }\n    finalizeGateArgs[0u] = 0u; finalizeGateArgs[1u] = 1u; finalizeGateArgs[2u] = 1u;\n    ctrlIndirectArgs[0u] = 0u; ctrlIndirectArgs[1u] = 1u; ctrlIndirectArgs[2u] = 1u;\n    return;\n  }\n  if (doRefresh) {\n    let faceWg = select(0u, (params.numFaces + 63u) / 64u, params.numFaces > 0u);\n    let edgeWg = select(0u, (params.numEdges + 63u) / 64u, params.numEdges > 0u);\n    let vertWg = (params.numVerts + 63u) / 64u;\n    let tetWg = select(0u, (params.numTets + 63u) / 64u, params.numTets > 0u);\n    let clearWg = (params.hashCells * 2u + 127u) / 128u;\n\n    indirectArgs[6u] = faceWg; indirectArgs[7u] = 1u; indirectArgs[8u] = 1u;\n    indirectArgs[9u] = edgeWg; indirectArgs[10u] = 1u; indirectArgs[11u] = 1u;\n    indirectArgs[12u] = vertWg; indirectArgs[13u] = 1u; indirectArgs[14u] = 1u;\n    if (params.smallScan != 0u) {\n      indirectArgs[15u] = 2u; indirectArgs[16u] = 1u; indirectArgs[17u] = 1u;\n      indirectArgs[18u] = 0u; indirectArgs[19u] = 1u; indirectArgs[20u] = 1u;\n    } else {\n      indirectArgs[15u] = 128u; indirectArgs[16u] = 2u; indirectArgs[17u] = 1u;\n      indirectArgs[18u] = 1u; indirectArgs[19u] = 2u; indirectArgs[20u] = 1u;\n    }\n    indirectArgs[21u] = clearWg; indirectArgs[22u] = 1u; indirectArgs[23u] = 1u;\n    indirectArgs[30u] = tetWg; indirectArgs[31u] = 1u; indirectArgs[32u] = 1u;\n    finalizeGateArgs[0u] = 1u; finalizeGateArgs[1u] = 1u; finalizeGateArgs[2u] = 1u;\n\n    reset_refresh_drift();\n    counters[0u] = 0u;\n    counters[1u] = 0u;\n    for (var b = 4u; b < 36u; b = b + 1u) {\n      counters[b] = 0u;\n    }\n    reset_counter_drift();\n    for (var m = 0u; m < 68u; m = m + 1u) {\n      faceHashMeta[m] = 0u;\n      edgeHashMeta[m] = 0u;\n    }\n  } else {\n    indirectArgs[6u] = 0u;\n    indirectArgs[9u] = 0u;\n    indirectArgs[12u] = 0u;\n    indirectArgs[15u] = 0u;\n    indirectArgs[18u] = 0u;\n    indirectArgs[21u] = 0u;\n    indirectArgs[24u] = 0u;\n    indirectArgs[27u] = 0u;\n    indirectArgs[30u] = 0u;\n    // Also clear conditional DAT retry slots directly so skipping finalize_pair_indirect stays exact!\n    indirectArgs[45u] = 0u;\n    indirectArgs[48u] = 0u;\n\n    let anyPairs = (counters[0u] > 0u) || (counters[1u] > 0u);\n    let needFinalize = anyPairs && (refreshFlag[11u] != 0u);\n    finalizeGateArgs[0u] = select(0u, 1u, needFinalize);\n  }\n}\n\n@compute @workgroup_size(1)\nfn finalize_pair_indirect() {\n  let vtN = min(counters[0u], params.vtCap);\n  let eeN = min(counters[1u], params.eeCap);\n  let vtWg = select(0u, (vtN + 63u) / 64u, vtN > 0u);\n  let eeWg = select(0u, (eeN + 63u) / 64u, eeN > 0u);\n  let anyPairs = (vtN > 0u) || (eeN > 0u);\n  let vertWg = (params.numVerts + 63u) / 64u;\n\n  indirectArgs[0u] = vtWg;\n  indirectArgs[1u] = 1u;\n  indirectArgs[2u] = 1u;\n  indirectArgs[3u] = eeWg;\n  indirectArgs[4u] = 1u;\n  indirectArgs[5u] = 1u;\n  indirectArgs[51u] = select(0u, vertWg, anyPairs);\n  indirectArgs[52u] = 1u;\n  indirectArgs[53u] = 1u;\n  ctrlIndirectArgs[0u] = select(0u, 1u, anyPairs);\n  ctrlIndirectArgs[1u] = 1u;\n  ctrlIndirectArgs[2u] = 1u;\n  refreshFlag[12u] = select(0u, 1u, anyPairs);\n\n  let didRefresh = indirectArgs[12u] != 0u;\n  if (didRefresh) {\n    // Exclusive prefix sum over 16 VT buckets -> write cursors to [4..19] and inclusive ends to [36..51]\n    var vtAcc = 0u;\n    for (var b = 0u; b < 16u; b = b + 1u) {\n      let c = counters[4u + b];\n      counters[4u + b] = vtAcc;\n      vtAcc = vtAcc + c;\n      counters[36u + b] = vtAcc;\n    }\n    // Exclusive prefix sum over 16 EE buckets -> write cursors to [20..35] and inclusive ends to [52..67]\n    var eeAcc = 0u;\n    for (var b = 0u; b < 16u; b = b + 1u) {\n      let c = counters[20u + b];\n      counters[20u + b] = eeAcc;\n      eeAcc = eeAcc + c;\n      counters[52u + b] = eeAcc;\n    }\n    reset_counter_drift();\n    counters[72u] = vtN;\n    counters[73u] = eeN;\n    indirectArgs[39u] = vtWg; indirectArgs[40u] = 1u; indirectArgs[41u] = 1u;\n    indirectArgs[42u] = eeWg; indirectArgs[43u] = 1u; indirectArgs[44u] = 1u;\n  }\n\n  // Update distance-bucket contact cutoff directly from datCommit's tracked per-iteration\n  // (D_max, W_rel, sc) in refreshFlag[3..11] and cache (dBound, sc) in counters[86..87]\n  // so subsequent pDriftReduceDat only needs maxDispSq (1 float, 1 atomic)!\n  if (!anyPairs) {\n    counters[70u] = 0u;\n    counters[71u] = 0u;\n    counters[74u] = 0u;\n    counters[75u] = 0u;\n    counters[86u] = 0u;\n    counters[87u] = 0x3f800000u;\n    indirectArgs[33u] = 0u; indirectArgs[34u] = 1u; indirectArgs[35u] = 1u;\n    indirectArgs[36u] = 0u; indirectArgs[37u] = 1u; indirectArgs[38u] = 1u;\n    reset_refresh_drift();\n  } else if (didRefresh || refreshFlag[11u] != 0u) {\n    var dBound = 0.0;\n    var sc = 1.0;\n    if (!didRefresh) {\n      let dMax = sqrt(max(bitcast<f32>(refreshFlag[3u]), 0.0));\n      dBound = 2.0 * dMax;\n      sc = max(1.0, bitcast<f32>(refreshFlag[10u]));\n      let lx = refreshFlag[4u];\n      let ly = refreshFlag[5u];\n      let lz = refreshFlag[6u];\n      let hx = refreshFlag[7u];\n      let hy = refreshFlag[8u];\n      let hz = refreshFlag[9u];\n      if (hx >= lx && hy >= ly && hz >= lz) {\n        let wx = ord_u32_to_f32(hx) - ord_u32_to_f32(lx);\n        let wy = ord_u32_to_f32(hy) - ord_u32_to_f32(ly);\n        let wz = ord_u32_to_f32(hz) - ord_u32_to_f32(lz);\n        let wRel = sqrt(max(0.0, wx * wx + wy * wy + wz * wz));\n        if (is_finite_f32(wRel) && wRel < dBound) {\n          dBound = wRel;\n        }\n      }\n    }\n    counters[86u] = bitcast<u32>(dBound);\n    counters[87u] = bitcast<u32>(sc);\n    reset_refresh_drift();\n    let eps = max(1e-6, 4.0 * 1.1920929e-7 * sc);\n    let cutoff = (params.contactRadius + dBound) * 1.002 + max(1e-4, 68.0 * eps + 1e-5 * sc);\n    let kc = bucket_cutoff_idx(cutoff, params.queryRadius);\n    let vtActive = min(counters[36u + kc], vtN);\n    let eeActive = min(counters[52u + kc], eeN);\n    counters[70u] = vtActive;\n    counters[71u] = eeActive;\n    counters[74u] = kc;\n    counters[75u] = kc;\n    indirectArgs[33u] = select(0u, (vtActive + 63u) / 64u, vtActive > 0u);\n    indirectArgs[34u] = 1u;\n    indirectArgs[35u] = 1u;\n    indirectArgs[36u] = select(0u, (eeActive + 63u) / 64u, eeActive > 0u);\n    indirectArgs[37u] = 1u;\n    indirectArgs[38u] = 1u;\n  }\n\n  indirectArgs[24u] = select(0u, vtWg, didRefresh);\n  indirectArgs[25u] = 1u;\n  indirectArgs[26u] = 1u;\n  indirectArgs[27u] = select(0u, eeWg, didRefresh);\n  indirectArgs[28u] = 1u;\n  indirectArgs[29u] = 1u;\n  indirectArgs[45u] = select(0u, vtWg, didRefresh); indirectArgs[46u] = 1u; indirectArgs[47u] = 1u;\n  indirectArgs[48u] = select(0u, eeWg, didRefresh); indirectArgs[49u] = 1u; indirectArgs[50u] = 1u;\n}\n", Ke = "// Conditional GPU buffer utilities (unified histogram clear, copy candPin->refPos)\n// all driven by dispatchWorkgroupsIndirect so they become 0-cost no-ops when refreshFlag == 0!\n// Storage buffers: 3 (<= 8 WebGPU baseline limit).\n\nstruct UtilParams {\n  count: u32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: UtilParams;\n@group(0) @binding(1) var<storage, read_write> dstU32: array<u32>;\n@group(0) @binding(2) var<storage, read> srcVec4: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read_write> dstVec4: array<vec4<f32>>;\n\n@compute @workgroup_size(128)\nfn cond_zero_u32(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i < params.count) {\n    dstU32[i] = 0u;\n  }\n}\n\n@compute @workgroup_size(64)\nfn cond_copy_vec4(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i < params.count) {\n    dstVec4[i] = srcVec4[i];\n  }\n}\n", qe = "// GPU Render Export, Smooth Vertex Normal Computation, and Diagnostics Scan.\n// Exports packed float32x3 positions and unit normals compatible with bare WebGPU\n// and Three.js WebGPURenderer (GPU-to-GPU copy into geometry.attributes.position/normal).\n// Render-aware skipping: bodies with FLAG_SKIP_EXPORT (bit 28, e.g. barycentric-embedded-only),\n// FLAG_DISABLED (bit 29), or FLAG_INACTIVE (bit 15, sleeping) skip redundant position packing\n// and atomic smooth face-normal accumulation while preserving NaN, maxSpeed, and tet inversion\n// diagnostics.\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct ExportParams {\n  numVerts: u32,\n  numSurfFaces: u32,\n  numTets: u32,\n  forceExportAll: u32,\n}\n\nconst SKIP_EXPORT_MASK: u32 = 0x30008000u; // bit 29 (disabled) | bit 28 (skipExport) | bit 15 (inactive/sleeping)\nconst FLAG_DISABLED: u32 = 0x20000000u;\nconst FLAG_INACTIVE: u32 = 0x00008000u;\n\n@group(0) @binding(0) var<uniform> params: ExportParams;\n@group(0) @binding(1) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> velCurr: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> surfFaces: array<vec4<u32>>;\n@group(0) @binding(4) var<storage, read> tets: array<vec4<u32>>;\n@group(0) @binding(5) var<storage, read_write> packedPos: array<f32>;     // 3 * numVerts\n@group(0) @binding(6) var<storage, read_write> packedNormU32: array<atomic<u32>>; // 3 * numVerts (atomic for face accum, then normalized)\n@group(0) @binding(7) var<storage, read_write> diagU32: array<atomic<u32>>; // [0]=invertedTets, [1]=maxSpeedU32, [2]=nanFlag\n@group(0) @binding(8) var<storage, read> candPin: array<vec4<f32>>;\n\nfn atomic_add_norm_f32(slot: u32, delta: f32) {\n  if (delta == 0.0) { return; }\n  var oldBits = atomicLoad(&packedNormU32[slot]);\n  loop {\n    let nextBits = bitcast<u32>(bitcast<f32>(oldBits) + delta);\n    let res = atomicCompareExchangeWeak(&packedNormU32[slot], oldBits, nextBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\n@compute @workgroup_size(64)\nfn export_pack_pos_and_zero_norm(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n\n  let flags = bitcast<u32>(candPin[i].w);\n  let isDisabled = (flags & FLAG_DISABLED) != 0u;\n  if (isDisabled && params.forceExportAll == 0u) { return; }\n\n  let p = posMass[i].xyz;\n  let bad = (p.x != p.x) || (p.y != p.y) || (p.z != p.z) || (abs(p.x) > 1e12) || (abs(p.y) > 1e12) || (abs(p.z) > 1e12);\n  if (bad) {\n    atomicMax(&diagU32[2u], 1u);\n  }\n  if ((flags & FLAG_INACTIVE) == 0u) {\n    let v = velCurr[i].xyz;\n    let speed = length(v);\n    if (speed == speed && speed > 0.0) {\n      atomicMax(&diagU32[1u], bitcast<u32>(speed));\n    }\n  }\n\n  if (params.forceExportAll == 0u && (flags & SKIP_EXPORT_MASK) != 0u) {\n    return;\n  }\n\n  let base = i * 3u;\n  packedPos[base] = p.x;\n  packedPos[base + 1u] = p.y;\n  packedPos[base + 2u] = p.z;\n\n  atomicStore(&packedNormU32[base], 0u);\n  atomicStore(&packedNormU32[base + 1u], 0u);\n  atomicStore(&packedNormU32[base + 2u], 0u);\n}\n\n@compute @workgroup_size(64)\nfn export_accum_face_normals(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let f = gid.x;\n  if (f < params.numSurfFaces) {\n    let tri = surfFaces[f];\n    let fFlags = bitcast<u32>(candPin[tri.x].w);\n    if (params.forceExportAll != 0u || (fFlags & SKIP_EXPORT_MASK) == 0u) {\n      let a = posMass[tri.x].xyz;\n      let b = posMass[tri.y].xyz;\n      let c = posMass[tri.z].xyz;\n      let fnArea = cross(b - a, c - a);\n      atomic_add_norm_f32(tri.x * 3u, fnArea.x);\n      atomic_add_norm_f32(tri.x * 3u + 1u, fnArea.y);\n      atomic_add_norm_f32(tri.x * 3u + 2u, fnArea.z);\n      atomic_add_norm_f32(tri.y * 3u, fnArea.x);\n      atomic_add_norm_f32(tri.y * 3u + 1u, fnArea.y);\n      atomic_add_norm_f32(tri.y * 3u + 2u, fnArea.z);\n      atomic_add_norm_f32(tri.z * 3u, fnArea.x);\n      atomic_add_norm_f32(tri.z * 3u + 1u, fnArea.y);\n      atomic_add_norm_f32(tri.z * 3u + 2u, fnArea.z);\n    }\n  }\n\n  if (f < params.numTets) {\n    let ids = tets[f];\n    let tFlags = bitcast<u32>(candPin[ids.x].w);\n    if ((tFlags & FLAG_DISABLED) == 0u) {\n      let x0 = posMass[ids.x].xyz;\n      let e0 = posMass[ids.y].xyz - x0;\n      let e1 = posMass[ids.z].xyz - x0;\n      let e2 = posMass[ids.w].xyz - x0;\n      let vol6 = dot(e0, cross(e1, e2));\n      if (vol6 <= 0.0) {\n        atomicAdd(&diagU32[0u], 1u);\n      }\n    }\n  }\n}\n\n@compute @workgroup_size(64)\nfn export_normalize_normals(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n\n  let flags = bitcast<u32>(candPin[i].w);\n  if (params.forceExportAll == 0u && (flags & SKIP_EXPORT_MASK) != 0u) {\n    return;\n  }\n\n  let base = i * 3u;\n  let n = vec3<f32>(\n    bitcast<f32>(atomicLoad(&packedNormU32[base])),\n    bitcast<f32>(atomicLoad(&packedNormU32[base + 1u])),\n    bitcast<f32>(atomicLoad(&packedNormU32[base + 2u])),\n  );\n  let lenN = length(n);\n  let unit = select(vec3<f32>(0.0, 1.0, 0.0), n / lenN, lenN > 1e-12);\n  atomicStore(&packedNormU32[base], bitcast<u32>(unit.x));\n  atomicStore(&packedNormU32[base + 1u], bitcast<u32>(unit.y));\n  atomicStore(&packedNormU32[base + 2u], bitcast<u32>(unit.z));\n}\n", Je = "// GPU visual mesh skinning / remapping shader:\n// - mode 0 (remap): copies sim positions & normals through renderToSim index map (UV-seam splits)\n// - mode 1 (barycentric): evaluates sum_{c=0..3} w_c * x_{tet[c]} (normals computed separately by skinNormals.wgsl)\n// - mode 2 (barycentric + cofactor normals): evaluates positions AND transforms rest normals by\n//           cofactor(F) = [f1 x f2, f2 x f0, f0 x f1] in ONE single O(V) pass with ZERO atomics!\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct SkinParams {\n  numRenderVerts: u32,\n  mode: u32,        // 0 = index remap, 1 = barycentric pos only, 2 = barycentric pos + cof(F) normals\n  vertOffset: u32,  // global vertex offset of body inside world posMass\n  tetOffset: u32,   // global tet offset of body inside world tets\n}\n\n@group(0) @binding(0) var<uniform> params: SkinParams;\n@group(0) @binding(1) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> normInF32: array<f32>;     // mode 0: simNormF32; mode 2: visual restNormF32\n@group(0) @binding(3) var<storage, read> tets: array<vec4<u32>>;\n@group(0) @binding(4) var<storage, read> tetData: array<vec4<f32>>; // Dm_inv rows at [3*t + 0..2].xyz\n@group(0) @binding(5) var<storage, read> mapIds: array<u32>;        // renderToSim OR tetIds\n@group(0) @binding(6) var<storage, read> baryWeights: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read_write> outPos: array<f32>;  // 3 * numRenderVerts\n@group(0) @binding(8) var<storage, read_write> outNorm: array<f32>; // 3 * numRenderVerts\n\n@compute @workgroup_size(64)\nfn skin_visual_mesh(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let rv = gid.x;\n  if (rv >= params.numRenderVerts) { return; }\n\n  let dst = rv * 3u;\n  if (params.mode == 0u) {\n    let sv = params.vertOffset + mapIds[rv];\n    let p = posMass[sv].xyz;\n    outPos[dst] = p.x;\n    outPos[dst + 1u] = p.y;\n    outPos[dst + 2u] = p.z;\n    let srcN = sv * 3u;\n    outNorm[dst] = normInF32[srcN];\n    outNorm[dst + 1u] = normInF32[srcN + 1u];\n    outNorm[dst + 2u] = normInF32[srcN + 2u];\n    return;\n  }\n\n  let tid = params.tetOffset + mapIds[rv];\n  let ids = tets[tid];\n  let w = baryWeights[rv];\n  let p0 = posMass[ids.x].xyz;\n  let p1 = posMass[ids.y].xyz;\n  let p2 = posMass[ids.z].xyz;\n  let p3 = posMass[ids.w].xyz;\n  let p = w.x * p0 + w.y * p1 + w.z * p2 + w.w * p3;\n  outPos[dst] = p.x;\n  outPos[dst + 1u] = p.y;\n  outPos[dst + 2u] = p.z;\n\n  if (params.mode == 2u) {\n    let e0 = p1 - p0;\n    let e1 = p2 - p0;\n    let e2 = p3 - p0;\n    let r0 = tetData[tid * 3u];\n    let r1 = tetData[tid * 3u + 1u];\n    let r2 = tetData[tid * 3u + 2u];\n    let f0 = e0 * r0.x + e1 * r1.x + e2 * r2.x;\n    let f1 = e0 * r0.y + e1 * r1.y + e2 * r2.y;\n    let f2 = e0 * r0.z + e1 * r1.z + e2 * r2.z;\n    let c0 = cross(f1, f2);\n    let c1 = cross(f2, f0);\n    let c2 = cross(f0, f1);\n    let rn = vec3<f32>(normInF32[dst], normInF32[dst + 1u], normInF32[dst + 2u]);\n    let dn = c0 * rn.x + c1 * rn.y + c2 * rn.z;\n    let lenN = length(dn);\n    let unitN = select(rn, dn / lenN, lenN > 1e-12);\n    outNorm[dst] = unitN.x;\n    outNorm[dst + 1u] = unitN.y;\n    outNorm[dst + 2u] = unitN.z;\n  }\n}\n", Ye = "// GPU area-weighted smooth vertex normal recomputation for deformed barycentric-skinned visual meshes.\n// Supports both indexed and non-indexed Three.js BufferGeometries.\n// Storage buffers: 3 (<= 8 WebGPU baseline limit).\n\nstruct SkinNormParams {\n  numVerts: u32,\n  numTris: u32,\n  isIndexed: u32,\n  _pad: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: SkinNormParams;\n@group(0) @binding(1) var<storage, read> visPos: array<f32>;                // 3 * numVerts\n@group(0) @binding(2) var<storage, read> visIndices: array<u32>;            // 3 * numTris (when isIndexed != 0)\n@group(0) @binding(3) var<storage, read_write> outNormU32: array<atomic<u32>>; // 3 * numVerts\n\nfn atomic_add_f32(slot: u32, delta: f32) {\n  if (delta == 0.0) { return; }\n  var oldBits = atomicLoad(&outNormU32[slot]);\n  loop {\n    let nextBits = bitcast<u32>(bitcast<f32>(oldBits) + delta);\n    let res = atomicCompareExchangeWeak(&outNormU32[slot], oldBits, nextBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\n@compute @workgroup_size(64)\nfn skin_norm_zero(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n  let base = i * 3u;\n  atomicStore(&outNormU32[base], 0u);\n  atomicStore(&outNormU32[base + 1u], 0u);\n  atomicStore(&outNormU32[base + 2u], 0u);\n}\n\n@compute @workgroup_size(64)\nfn skin_norm_accum(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let f = gid.x;\n  if (f >= params.numTris) { return; }\n  let base = f * 3u;\n  var i0 = base;\n  var i1 = base + 1u;\n  var i2 = base + 2u;\n  if (params.isIndexed != 0u) {\n    i0 = visIndices[base];\n    i1 = visIndices[base + 1u];\n    i2 = visIndices[base + 2u];\n  }\n  let a = vec3<f32>(visPos[i0 * 3u], visPos[i0 * 3u + 1u], visPos[i0 * 3u + 2u]);\n  let b = vec3<f32>(visPos[i1 * 3u], visPos[i1 * 3u + 1u], visPos[i1 * 3u + 2u]);\n  let c = vec3<f32>(visPos[i2 * 3u], visPos[i2 * 3u + 1u], visPos[i2 * 3u + 2u]);\n  let fnArea = cross(b - a, c - a);\n\n  atomic_add_f32(i0 * 3u, fnArea.x);\n  atomic_add_f32(i0 * 3u + 1u, fnArea.y);\n  atomic_add_f32(i0 * 3u + 2u, fnArea.z);\n  atomic_add_f32(i1 * 3u, fnArea.x);\n  atomic_add_f32(i1 * 3u + 1u, fnArea.y);\n  atomic_add_f32(i1 * 3u + 2u, fnArea.z);\n  atomic_add_f32(i2 * 3u, fnArea.x);\n  atomic_add_f32(i2 * 3u + 1u, fnArea.y);\n  atomic_add_f32(i2 * 3u + 2u, fnArea.z);\n}\n\n@compute @workgroup_size(64)\nfn skin_norm_normalize(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n  let base = i * 3u;\n  let n = vec3<f32>(\n    bitcast<f32>(atomicLoad(&outNormU32[base])),\n    bitcast<f32>(atomicLoad(&outNormU32[base + 1u])),\n    bitcast<f32>(atomicLoad(&outNormU32[base + 2u])),\n  );\n  let lenN = length(n);\n  let unit = select(vec3<f32>(0.0, 1.0, 0.0), n / lenN, lenN > 1e-12);\n  atomicStore(&outNormU32[base], bitcast<u32>(unit.x));\n  atomicStore(&outNormU32[base + 1u], bitcast<u32>(unit.y));\n  atomicStore(&outNormU32[base + 2u], bitcast<u32>(unit.z));\n}\n", Xe = "// Batched GPU vertex state patches & whole-body impulse application.\n// Allows live-state edits (impulses, targetless pin captures, explicit pins, unpins,\n// density mass updates, and solverGroup flag updates) directly on GPU buffers in O(edited)\n// without stale CPU mirrors or per-vertex queue.writeBuffer loops.\n// Storage buffers: 5 (<= 8 WebGPU baseline limit).\n\nstruct PatchParams {\n  count: u32,       // apply_vertex_patches: numOps; apply_range_*: vertCount\n  start: u32,       // apply_range_*: global vertOffset\n  arg2: u32,        // apply_range_impulse: skipPinned; apply_range_flags: clearMask\n  arg3: u32,        // apply_range_flags: setMask\n  dv: vec4<f32>,    // apply_range_impulse: velocity delta (xyz)\n}\n\nstruct VertexPatchOp {\n  op: u32,          // 0=SET_PIN_EXPLICIT, 1=SET_PIN_CAPTURE, 2=UNPIN, 3=ADD_IMPULSE_VERT, 4=SET_MASS, 5=SET_FLAGS\n  vertIndex: u32,\n  flagsVal: u32,\n  _pad: u32,\n  val: vec4<f32>,   // xyz = target or dv; w = mass\n}\n\n@group(0) @binding(0) var<uniform> params: PatchParams;\n@group(0) @binding(1) var<storage, read> ops: array<VertexPatchOp>;\n@group(0) @binding(2) var<storage, read_write> posMass: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read_write> velCurr: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read_write> candPin: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read_write> pinTargets: array<vec4<f32>>;\n\n@compute @workgroup_size(64)\nfn apply_vertex_patches(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let idx = gid.x;\n  if (idx >= params.count) { return; }\n\n  let p = ops[idx];\n  let v = p.vertIndex;\n\n  if (p.op == 0u) {\n    // SET_PIN_EXPLICIT\n    pinTargets[v] = vec4<f32>(p.val.xyz, 0.0);\n    let flags = bitcast<u32>(candPin[v].w) | 1u;\n    candPin[v].w = bitcast<f32>(flags);\n  } else if (p.op == 1u) {\n    // SET_PIN_CAPTURE: capture live GPU position as pin target\n    pinTargets[v] = vec4<f32>(posMass[v].xyz, 0.0);\n    let flags = bitcast<u32>(candPin[v].w) | 1u;\n    candPin[v].w = bitcast<f32>(flags);\n  } else if (p.op == 2u) {\n    // UNPIN\n    let flags = bitcast<u32>(candPin[v].w) & (~1u);\n    candPin[v].w = bitcast<f32>(flags);\n  } else if (p.op == 3u) {\n    // ADD_IMPULSE_VERT\n    let cur = velCurr[v].xyz;\n    velCurr[v] = vec4<f32>(cur + p.val.xyz, 0.0);\n  } else if (p.op == 4u) {\n    // SET_MASS: update mass while keeping live xyz untouched\n    posMass[v].w = p.val.w;\n  } else if (p.op == 5u) {\n    // SET_FLAGS: update solverGroup/surf/pin flags while keeping live xyz untouched\n    candPin[v].w = bitcast<f32>(p.flagsVal);\n  }\n}\n\n@compute @workgroup_size(64)\nfn apply_range_impulse(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.count) { return; }\n\n  let v = params.start + i;\n  if (params.arg2 != 0u) {\n    let flags = bitcast<u32>(candPin[v].w);\n    if ((flags & 1u) != 0u) { return; }\n  }\n  let cur = velCurr[v].xyz;\n  velCurr[v] = vec4<f32>(cur + params.dv.xyz, 0.0);\n}\n\n@compute @workgroup_size(64)\nfn apply_range_flags(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.count) { return; }\n\n  let v = params.start + i;\n  let flags = (bitcast<u32>(candPin[v].w) & (~params.arg2)) | params.arg3;\n  candPin[v].w = bitcast<f32>(flags);\n}\n\n@compute @workgroup_size(64)\nfn apply_range_mass_scale(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.count) { return; }\n\n  let v = params.start + i;\n  let m = posMass[v].w * params.dv.x;\n  // Clamp animated-body negative target-stiffness sentinel so it stays strictly < 0\n  if (params.arg2 != 0u) {\n    posMass[v].w = min(m, -1e-20);\n  } else {\n    posMass[v].w = m;\n  }\n}\n", Ze = "// GPU per-body AABB reduction (1 workgroup of 128 threads per body).\n// Computes tight world AABB covering posMass (plus posMass + velCurr * dt, driven pinTargets,\n// and animated body targets for active bodies) and packs live body state flags + collisionFilter\n// into bodyAabbs[b*2+0..1].w.\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct BroadphaseParams {\n  numBodies: u32,\n  numVerts: u32,\n  numColliders: u32,\n  bodyMetaBase: u32,\n  dt: f32,\n  aabbPad: f32,\n  sleepingEnabled: u32,\n  _pad0: u32,\n}\n\nconst META_DISABLED: u32 = 1u;\nconst META_INACTIVE: u32 = 2u;\nconst META_ALLOW_SELF: u32 = 4u;\nconst META_ANIMATED: u32 = 8u;\n\n@group(0) @binding(0) var<uniform> params: BroadphaseParams;\n@group(0) @binding(1) var<storage, read> bodyRanges: array<vec4<u32>>; // x=vOff, y=vCnt, z=id, w=collisionFilter\n@group(0) @binding(2) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> velCurr: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read_write> bodyAabbs: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read_write> refreshFlag: array<u32>; // [1]=anyNeedsHash reset each substep\n@group(0) @binding(7) var<storage, read> pinTargets: array<vec4<f32>>;\n@group(0) @binding(8) var<storage, read> animNextTarget: array<vec4<f32>>;\n\nvar<workgroup> smMin: array<vec3<f32>, 128>;\nvar<workgroup> smMax: array<vec3<f32>, 128>;\n\n@compute @workgroup_size(128)\nfn reduce_body_aabbs(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let b = wgId.x;\n  if (b >= params.numBodies) { return; }\n  let lane = lid.x;\n  let range = bodyRanges[b];\n  let vOff = range.x;\n  let vCnt = range.y;\n\n  var lo = vec3<f32>(1e30);\n  var hi = vec3<f32>(-1e30);\n\n  if (vCnt > 0u) {\n    let flags0 = bitcast<u32>(candPin[vOff].w);\n    let isDisabled = (flags0 & 0x20000000u) != 0u;\n    let isInactive = (flags0 & 0x8000u) != 0u;\n    if (!isDisabled) {\n      let dt = params.dt;\n      for (var i = lane; i < vCnt; i = i + 128u) {\n        let gv = vOff + i;\n        let pm = posMass[gv];\n        let p = pm.xyz;\n        if (p.x == p.x && p.y == p.y && p.z == p.z && abs(p.x) < 1e30 && abs(p.y) < 1e30 && abs(p.z) < 1e30) {\n          lo = min(lo, p);\n          hi = max(hi, p);\n          if (!isInactive) {\n            let vFlags = bitcast<u32>(candPin[gv].w);\n            var pNext = p + velCurr[gv].xyz * dt;\n            if ((vFlags & 1u) != 0u) {\n              pNext = pinTargets[gv].xyz;\n            } else if (pm.w < 0.0) {\n              pNext = animNextTarget[gv].xyz;\n            }\n            if (pNext.x == pNext.x && pNext.y == pNext.y && pNext.z == pNext.z &&\n                abs(pNext.x) < 1e30 && abs(pNext.y) < 1e30 && abs(pNext.z) < 1e30) {\n              lo = min(lo, pNext);\n              hi = max(hi, pNext);\n            }\n          }\n        }\n      }\n    }\n  }\n\n  smMin[lane] = lo;\n  smMax[lane] = hi;\n  workgroupBarrier();\n\n  for (var s = 64u; s > 0u; s = s >> 1u) {\n    if (lane < s) {\n      smMin[lane] = min(smMin[lane], smMin[lane + s]);\n      smMax[lane] = max(smMax[lane], smMax[lane + s]);\n    }\n    workgroupBarrier();\n  }\n\n  if (lane == 0u) {\n    var bMeta = 0u;\n    if (vCnt > 0u) {\n      let f0 = bitcast<u32>(candPin[vOff].w);\n      if ((f0 & 0x20000000u) != 0u) { bMeta = bMeta | META_DISABLED; }\n      if ((f0 & 0x8000u) != 0u) { bMeta = bMeta | META_INACTIVE; }\n      if ((f0 & 0x40000000u) != 0u) { bMeta = bMeta | META_ALLOW_SELF; }\n      if (posMass[vOff].w < 0.0) { bMeta = bMeta | META_ANIMATED; }\n      let grp = (f0 >> 1u) & 0x3fffu;\n      bMeta = bMeta | (grp << 4u);\n    } else {\n      bMeta = META_DISABLED | META_INACTIVE;\n    }\n    let valid = (vCnt > 0u) && ((bMeta & META_DISABLED) == 0u);\n    let outLo = select(vec3<f32>(0.0), smMin[0], valid);\n    let outHi = select(vec3<f32>(0.0), smMax[0], valid);\n    bodyAabbs[b * 2u + 0u] = vec4<f32>(outLo, bitcast<f32>(bMeta));\n    bodyAabbs[b * 2u + 1u] = vec4<f32>(outHi, bitcast<f32>(range.w));\n    if (b == 0u) {\n      refreshFlag[1u] = 0u;\n    }\n  }\n}\n", Qe = "// GPU per-body swept analytic collider culling, inter-body mask-aware AABB broadphase\n// (spatial-hash participation & sleep auto-wake), and hash-refresh transition flagging.\n// Storage buffers: 6 (<= 8 WebGPU baseline limit).\n\nstruct BroadphaseParams {\n  numBodies: u32,\n  numVerts: u32,\n  numColliders: u32,\n  bodyMetaBase: u32,  // offset in hashOffsets where per-body [filter, needsHash] tail starts\n  dt: f32,\n  aabbPad: f32,\n  sleepingEnabled: u32,\n  _pad0: u32,\n}\n\nstruct AnalyticCollider {\n  // info: x=type (0=plane,1=sphere,2=capsule,3=box,4=cylinder), y=enabled, z=friction, w=radius\n  // p0.w: bitcast<f32>(collisionFilter) where low16=group, high16=mask\n  info: vec4<f32>,\n  p0: vec4<f32>,\n  p1: vec4<f32>,\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,\n  prevQuat: vec4<f32>,\n}\n\nconst CULL_STRIDE: u32 = 128u;\nconst CULL_MAX_COLS: u32 = 126u;\nconst CULL_OVERFLOW: u32 = 0xffffffffu;\n\nconst META_DISABLED: u32 = 1u;\nconst META_INACTIVE: u32 = 2u;\nconst META_ALLOW_SELF: u32 = 4u;\nconst META_ANIMATED: u32 = 8u;\n\n@group(0) @binding(0) var<uniform> params: BroadphaseParams;\n@group(0) @binding(1) var<storage, read> bodyAabbs: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(3) var<storage, read_write> bodyCull: array<u32>;\n@group(0) @binding(4) var<storage, read_write> hashOffsets: array<u32>;\n@group(0) @binding(5) var<storage, read_write> refreshFlag: array<atomic<u32>>;\n@group(0) @binding(6) var<storage, read_write> wakeSticky: array<u32>;\n\nfn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn filters_match(fA: u32, fB: u32) -> bool {\n  let gA = fA & 0xffffu;\n  let mA = fA >> 16u;\n  let gB = fB & 0xffffu;\n  let mB = fB >> 16u;\n  return ((gA & mB) != 0u) && ((gB & mA) != 0u);\n}\n\nfn collider_swept_aabb_overlaps(col: AnalyticCollider, bLo: vec3<f32>, bHi: vec3<f32>) -> bool {\n  let ctype = u32(col.info.x + 0.5);\n  if (ctype == 0u) {\n    return true;\n  }\n  var cLo = vec3<f32>(0.0);\n  var cHi = vec3<f32>(0.0);\n  if (ctype == 1u) {\n    let r = vec3<f32>(col.info.w);\n    cLo = min(col.p0.xyz, col.prevP0.xyz) - r;\n    cHi = max(col.p0.xyz, col.prevP0.xyz) + r;\n  } else if (ctype == 2u) {\n    let r = vec3<f32>(col.info.w);\n    cLo = min(min(col.p0.xyz, col.p1.xyz), min(col.prevP0.xyz, col.prevP1.xyz)) - r;\n    cHi = max(max(col.p0.xyz, col.p1.xyz), max(col.prevP0.xyz, col.prevP1.xyz)) + r;\n  } else if (ctype == 4u) {\n    let r = col.info.w;\n    let hh = col.p1.x;\n    let aCur = quat_rotate(col.quat, vec3<f32>(0.0, 1.0, 0.0));\n    let hCur = abs(aCur) * hh + r * sqrt(max(vec3<f32>(1.0) - aCur * aCur, vec3<f32>(0.0)));\n    let aPrev = quat_rotate(col.prevQuat, vec3<f32>(0.0, 1.0, 0.0));\n    let hPrev = abs(aPrev) * hh + r * sqrt(max(vec3<f32>(1.0) - aPrev * aPrev, vec3<f32>(0.0)));\n    cLo = min(col.p0.xyz - hCur, col.prevP0.xyz - hPrev);\n    cHi = max(col.p0.xyz + hCur, col.prevP0.xyz + hPrev);\n  } else {\n    let h = col.p1.xyz;\n    let exC = abs(quat_rotate(col.quat, vec3<f32>(h.x, 0.0, 0.0)));\n    let eyC = abs(quat_rotate(col.quat, vec3<f32>(0.0, h.y, 0.0)));\n    let ezC = abs(quat_rotate(col.quat, vec3<f32>(0.0, 0.0, h.z)));\n    let hCur = exC + eyC + ezC;\n    let exP = abs(quat_rotate(col.prevQuat, vec3<f32>(h.x, 0.0, 0.0)));\n    let eyP = abs(quat_rotate(col.prevQuat, vec3<f32>(0.0, h.y, 0.0)));\n    let ezP = abs(quat_rotate(col.prevQuat, vec3<f32>(0.0, 0.0, h.z)));\n    let hPrev = exP + eyP + ezP;\n    cLo = min(col.p0.xyz - hCur, col.prevP0.xyz - hPrev);\n    cHi = max(col.p0.xyz + hCur, col.prevP0.xyz + hPrev);\n  }\n  return cHi.x >= bLo.x && cLo.x <= bHi.x &&\n         cHi.y >= bLo.y && cLo.y <= bHi.y &&\n         cHi.z >= bLo.z && cLo.z <= bHi.z;\n}\n\n@compute @workgroup_size(64)\nfn cull_body_broadphase(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= params.numBodies) { return; }\n\n  let a0 = bodyAabbs[b * 2u + 0u];\n  let a1 = bodyAabbs[b * 2u + 1u];\n  let bMeta = bitcast<u32>(a0.w);\n  let bFilter = bitcast<u32>(a1.w);\n  let cullBase = b * CULL_STRIDE;\n  let metaIdx = params.bodyMetaBase + b * 2u;\n\n  bodyCull[cullBase + 1u] = bFilter;\n  hashOffsets[metaIdx + 0u] = bFilter;\n\n  if ((bMeta & META_DISABLED) != 0u) {\n    bodyCull[cullBase + 0u] = 0u;\n    hashOffsets[metaIdx + 1u] = 0u;\n    return;\n  }\n\n  let pad = vec3<f32>(params.aabbPad);\n  let bLo = a0.xyz - pad;\n  let bHi = a1.xyz + pad;\n  let isInactive = (bMeta & META_INACTIVE) != 0u;\n\n  // 1. Inter-body AABB overlap check (mask-aware) for spatial-hash skipping & sleep auto-wake\n  var overlapsOther = false;\n  var overlapsInactive = false;\n  var shouldWake = isInactive && params.sleepingEnabled != 0u && wakeSticky[b] != 0u;\n  let nB = params.numBodies;\n  for (var o = 0u; o < nB; o = o + 1u) {\n    if (o == b) { continue; }\n    let o0 = bodyAabbs[o * 2u + 0u];\n    let oMeta = bitcast<u32>(o0.w);\n    if ((oMeta & META_DISABLED) != 0u) { continue; }\n    let o1 = bodyAabbs[o * 2u + 1u];\n    let oFilter = bitcast<u32>(o1.w);\n    if (!filters_match(bFilter, oFilter)) { continue; }\n\n    if (o1.x >= bLo.x && o0.x <= bHi.x &&\n        o1.y >= bLo.y && o0.y <= bHi.y &&\n        o1.z >= bLo.z && o0.z <= bHi.z) {\n      overlapsOther = true;\n      if ((oMeta & META_INACTIVE) == 0u) {\n        if (isInactive && params.sleepingEnabled != 0u) {\n          shouldWake = true;\n        }\n      } else {\n        overlapsInactive = true;\n      }\n    }\n  }\n\n  // Also check if a moving kinematic analytic collider swept into a sleeping body\n  let isAnimated = (bMeta & META_ANIMATED) != 0u;\n  let nCol = params.numColliders;\n  if (isInactive && !isAnimated && !shouldWake && params.sleepingEnabled != 0u) {\n    for (var cIdx = 0u; cIdx < nCol; cIdx = cIdx + 1u) {\n      let col = colliders[cIdx];\n      if (col.info.y < 0.5) { continue; }\n      let cFilter = bitcast<u32>(col.p0.w);\n      if (!filters_match(bFilter, cFilter)) { continue; }\n      let moved = any(col.p0.xyz != col.prevP0.xyz) || any(col.p1.xyz != col.prevP1.xyz) || any(col.quat != col.prevQuat);\n      if (!moved) { continue; }\n      let ctype = u32(col.info.x + 0.5);\n      if (ctype == 0u) {\n        let n = col.p0.xyz;\n        let nearPt = select(bHi, bLo, n >= vec3<f32>(0.0));\n        if (dot(nearPt, n) <= max(col.p1.x, col.prevP1.x)) {\n          shouldWake = true;\n          break;\n        }\n      } else if (collider_swept_aabb_overlaps(col, bLo, bHi)) {\n        shouldWake = true;\n        break;\n      }\n    }\n  }\n\n  // Multi-tier sleeping stack safety (A active -> B sleeping -> C sleeping):\n  // If `b` stays asleep this substep but overlaps an inactive neighbor `o` that is waking up right now\n  // (because `o` overlaps an active body `a`), keep `b` in the spatial hash on this substep so `o`\n  // never misses VT/EE contact or DAT against `b` while undisturbed sleeping piles stay excluded.\n  var neighborWaking = false;\n  if (isInactive && !shouldWake && overlapsInactive && params.sleepingEnabled != 0u) {\n    for (var o = 0u; o < nB; o = o + 1u) {\n      if (o == b) { continue; }\n      let o0 = bodyAabbs[o * 2u + 0u];\n      let oMeta = bitcast<u32>(o0.w);\n      if ((oMeta & META_DISABLED) != 0u || (oMeta & META_INACTIVE) == 0u) { continue; }\n      let o1 = bodyAabbs[o * 2u + 1u];\n      let oFilter = bitcast<u32>(o1.w);\n      if (!filters_match(bFilter, oFilter)) { continue; }\n      if (!(o1.x >= bLo.x && o0.x <= bHi.x && o1.y >= bLo.y && o0.y <= bHi.y && o1.z >= bLo.z && o0.z <= bHi.z)) {\n        continue;\n      }\n      let oLo = o0.xyz - pad;\n      let oHi = o1.xyz + pad;\n      for (var a = 0u; a < nB; a = a + 1u) {\n        if (a == o || a == b) { continue; }\n        let a0v = bodyAabbs[a * 2u + 0u];\n        let aMeta = bitcast<u32>(a0v.w);\n        if ((aMeta & (META_DISABLED | META_INACTIVE)) != 0u) { continue; }\n        let a1v = bodyAabbs[a * 2u + 1u];\n        if (!filters_match(oFilter, bitcast<u32>(a1v.w))) { continue; }\n        if (a1v.x >= oLo.x && a0v.x <= oHi.x && a1v.y >= oLo.y && a0v.y <= oHi.y && a1v.z >= oLo.z && a0v.z <= oHi.z) {\n          neighborWaking = true;\n          break;\n        }\n      }\n      if (neighborWaking) { break; }\n    }\n  }\n\n  let allowSelf = (bMeta & META_ALLOW_SELF) != 0u;\n  let activeNow = (!isInactive) || shouldWake;\n  let needsHash = (activeNow && (allowSelf || overlapsOther)) || neighborWaking;\n  let newNeedsU32 = select(0u, 1u, needsHash);\n  let prevNeedsU32 = hashOffsets[metaIdx + 1u];\n  hashOffsets[metaIdx + 1u] = newNeedsU32;\n  if (needsHash) {\n    atomicMax(&refreshFlag[1u], 1u);\n  }\n\n  if (shouldWake) {\n    wakeSticky[b] = 1u;\n    atomicMax(&refreshFlag[0u], 1u);\n  } else if (newNeedsU32 != 0u && prevNeedsU32 == 0u) {\n    atomicMax(&refreshFlag[0u], 1u);\n  }\n\n  // 2. Analytic collider AABB + mask culling (skip work for still-sleeping or animated character bodies)\n  if (!activeNow || isAnimated) {\n    bodyCull[cullBase + 0u] = 0u;\n    return;\n  }\n\n  var count = 0u;\n  for (var cIdx = 0u; cIdx < nCol; cIdx = cIdx + 1u) {\n    let col = colliders[cIdx];\n    if (col.info.y < 0.5) { continue; }\n    let cFilter = bitcast<u32>(col.p0.w);\n    if (!filters_match(bFilter, cFilter)) { continue; }\n    if (!collider_swept_aabb_overlaps(col, bLo, bHi)) { continue; }\n    if (count < CULL_MAX_COLS) {\n      bodyCull[cullBase + 2u + count] = cIdx;\n      count = count + 1u;\n    } else {\n      count = CULL_OVERFLOW;\n      atomicAdd(&refreshFlag[2u], 1u);\n      break;\n    }\n  }\n  bodyCull[cullBase + 0u] = count;\n}\n", $e = "// Clears FLAG_INACTIVE (0x8000u) on vertices belonging to any body auto-woken\n// by cull_body_broadphase (or by wake_overlapping_body when a supporting body is\n// disabled or reset) so sleepers react immediately without floating in mid-air.\n// Storage buffers: <= 2 (<= 8 WebGPU baseline limit).\n\nstruct BroadphaseParams {\n  numBodies: u32,\n  numVerts: u32,\n  numColliders: u32,\n  bodyMetaBase: u32,\n  dt: f32,\n  aabbPad: f32,\n  sleepingEnabled: u32,\n  targetBodyIdx: u32, // used by wake_overlapping_body\n}\n\nconst META_DISABLED: u32 = 1u;\nconst META_INACTIVE: u32 = 2u;\n\n@group(0) @binding(0) var<uniform> params: BroadphaseParams;\n@group(0) @binding(1) var<storage, read> wakeSticky: array<u32>;\n@group(0) @binding(2) var<storage, read_write> candPin: array<vec4<f32>>;\n\n@compute @workgroup_size(64)\nfn apply_broadphase_wake(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n  let cur = candPin[i];\n  let flags = bitcast<u32>(cur.w);\n  // Skip padding/disabled vertices or already-active vertices\n  if ((flags & 0x20000000u) != 0u || (flags & 0x8000u) == 0u) { return; }\n  let bIdx = (flags >> 16u) & 0x0fffu;\n  if (wakeSticky[bIdx] != 0u) {\n    let newFlags = flags & (~0x8000u);\n    candPin[i] = vec4<f32>(cur.xyz, bitcast<f32>(newFlags));\n  }\n}\n", et = "// Marks any sleeping body whose AABB overlaps a target body's previous AABB\n// (when that supporting body is disabled or reset/teleported) so stacked sleepers\n// never remain frozen in mid-air while distant sleepers stay asleep.\n// Storage buffers: 2 (<= 8 WebGPU baseline limit).\n\nstruct BroadphaseParams {\n  numBodies: u32,\n  numVerts: u32,\n  numColliders: u32,\n  bodyMetaBase: u32,\n  dt: f32,\n  aabbPad: f32,\n  sleepingEnabled: u32,\n  targetBodyIdx: u32,\n}\n\nconst META_DISABLED: u32 = 1u;\nconst META_INACTIVE: u32 = 2u;\n\n@group(0) @binding(0) var<uniform> params: BroadphaseParams;\n@group(0) @binding(1) var<storage, read> bodyAabbs: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read_write> wakeSticky: array<u32>;\n\nfn filters_match(fA: u32, fB: u32) -> bool {\n  return (((fA & 0xffffu) & (fB >> 16u)) != 0u) && (((fB & 0xffffu) & (fA >> 16u)) != 0u);\n}\n\n@compute @workgroup_size(64)\nfn wake_overlapping_body(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  let t = params.targetBodyIdx;\n  if (b >= params.numBodies || t >= params.numBodies || b == t) { return; }\n\n  let t0 = bodyAabbs[t * 2u + 0u];\n  let t1 = bodyAabbs[t * 2u + 1u];\n  let tMeta = bitcast<u32>(t0.w);\n  if ((tMeta & META_DISABLED) != 0u) { return; }\n\n  let b0 = bodyAabbs[b * 2u + 0u];\n  let bMeta = bitcast<u32>(b0.w);\n  // Skip disabled bodies; mark any overlapping enabled body (including newly-slept ones)\n  if ((bMeta & META_DISABLED) != 0u) { return; }\n\n  let b1 = bodyAabbs[b * 2u + 1u];\n  let tFilter = bitcast<u32>(t1.w);\n  let bFilter = bitcast<u32>(b1.w);\n  if (!filters_match(bFilter, tFilter)) { return; }\n\n  let pad = vec3<f32>(max(params.aabbPad, 0.03));\n  let tLo = t0.xyz - pad;\n  let tHi = t1.xyz + pad;\n  if (b1.x >= tLo.x && b0.x <= tHi.x &&\n      b1.y >= tLo.y && b0.y <= tHi.y &&\n      b1.z >= tLo.z && b0.z <= tHi.z) {\n    wakeSticky[b] = 1u;\n  }\n}\n", tt = "// Per-substep broadphase pair builder for surface-triangle analytic collider contact & DAT.\n// Runs ONCE per substep after `predict_step` to emit only overlapping `(faceIdx, colliderIdx)`\n// pairs into `surfColPairs`, eliminating repeated O(F * C) collider scans across all\n// `energyAnalyticSurface` and `datAnalyticSurface` passes inside the substep.\n// If `surfColPairs` reaches capacity, sets `overflowMode = 1u` so downstream passes fall back\n// losslessly to per-face `bodyCull` scanning (zero dropped contacts).\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nstruct SurfCullParams {\n  numSurfFaces: u32,\n  numColliders: u32,\n  pairCapacity: u32,\n  bodyContactRadius: f32,\n}\n\nstruct AnalyticCollider {\n  info: vec4<f32>,\n  p0: vec4<f32>,\n  p1: vec4<f32>,\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,\n  prevQuat: vec4<f32>,\n}\n\n@group(0) @binding(0) var<uniform> params: SurfCullParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> proposed: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> surfFaces: array<vec4<u32>>;\n@group(0) @binding(4) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(5) var<storage, read> bodyCull: array<u32>;\n// Header layout (u32 indices):\n//   [0] = atomic pairCount, [1] = atomic overflowCount,\n//   [2] = finalized activeCount (pairs or faces), [3] = overflowMode (0 = pairs, 1 = face fallback),\n//   [8 + 2*k] = faceIdx, [8 + 2*k + 1] = colliderIdx.\n@group(0) @binding(6) var<storage, read_write> surfColPairs: array<atomic<u32>>;\n// Indirect dispatch args (6 u32s = 24 B):\n//   [0..2] = unconditional (wgX, 1, 1)\n//   [3..5] = refresh-gated (wgX or 0, 1, 1)\n@group(0) @binding(7) var<storage, read_write> surfColIndirect: array<u32>;\n// Bound to `indirectArgs`: entry [12] is `refreshVertWg` (> 0 iff the previous DAT commit\n// triggered a conditional spatial-hash refresh in `prepare_refresh_indirect`).\n@group(0) @binding(8) var<storage, read> indirectArgs: array<u32>;\n\nconst CULL_STRIDE: u32 = 128u;\nconst CULL_OVERFLOW: u32 = 0xffffffffu;\nconst PAIR_HEADER_U32: u32 = 8u;\n\nfn filters_match(fA: u32, fB: u32) -> bool {\n  return (((fA & 0xffffu) & (fB >> 16u)) != 0u) && (((fB & 0xffffu) & (fA >> 16u)) != 0u);\n}\n\nfn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn collider_swept_aabb_overlaps(col: AnalyticCollider, ctype: u32, triLo: vec3<f32>, triHi: vec3<f32>) -> bool {\n  var cLo = vec3<f32>(0.0);\n  var cHi = vec3<f32>(0.0);\n  if (ctype == 1u) {\n    let rad = vec3<f32>(col.info.w);\n    cLo = min(col.p0.xyz, col.prevP0.xyz) - rad;\n    cHi = max(col.p0.xyz, col.prevP0.xyz) + rad;\n  } else if (ctype == 2u) {\n    let rad = vec3<f32>(col.info.w);\n    cLo = min(min(col.p0.xyz, col.p1.xyz), min(col.prevP0.xyz, col.prevP1.xyz)) - rad;\n    cHi = max(max(col.p0.xyz, col.p1.xyz), max(col.prevP0.xyz, col.prevP1.xyz)) + rad;\n  } else if (ctype == 4u) {\n    let rad = col.info.w;\n    let hh = col.p1.x;\n    let aCur = quat_rotate(col.quat, vec3<f32>(0.0, 1.0, 0.0));\n    let hCur = abs(aCur) * hh + rad * sqrt(max(vec3<f32>(1.0) - aCur * aCur, vec3<f32>(0.0)));\n    let aPrev = quat_rotate(col.prevQuat, vec3<f32>(0.0, 1.0, 0.0));\n    let hPrev = abs(aPrev) * hh + rad * sqrt(max(vec3<f32>(1.0) - aPrev * aPrev, vec3<f32>(0.0)));\n    cLo = min(col.p0.xyz - hCur, col.prevP0.xyz - hPrev);\n    cHi = max(col.p0.xyz + hCur, col.prevP0.xyz + hPrev);\n  } else {\n    let h = col.p1.xyz;\n    let hCur = abs(quat_rotate(col.quat, vec3<f32>(h.x, 0.0, 0.0)))\n             + abs(quat_rotate(col.quat, vec3<f32>(0.0, h.y, 0.0)))\n             + abs(quat_rotate(col.quat, vec3<f32>(0.0, 0.0, h.z)));\n    let hPrev = abs(quat_rotate(col.prevQuat, vec3<f32>(h.x, 0.0, 0.0)))\n              + abs(quat_rotate(col.prevQuat, vec3<f32>(0.0, h.y, 0.0)))\n              + abs(quat_rotate(col.prevQuat, vec3<f32>(0.0, 0.0, h.z)));\n    cLo = min(col.p0.xyz - hCur, col.prevP0.xyz - hPrev);\n    cHi = max(col.p0.xyz + hCur, col.prevP0.xyz + hPrev);\n  }\n  return cHi.x >= triLo.x && cLo.x <= triHi.x &&\n         cHi.y >= triLo.y && cLo.y <= triHi.y &&\n         cHi.z >= triLo.z && cLo.z <= triHi.z;\n}\n\n@compute @workgroup_size(1)\nfn analytic_surface_cull_reset() {\n  atomicStore(&surfColPairs[0u], 0u);\n  atomicStore(&surfColPairs[1u], 0u);\n  atomicStore(&surfColPairs[2u], 0u);\n  atomicStore(&surfColPairs[3u], 0u);\n}\n\n@compute @workgroup_size(64)\nfn analytic_surface_cull(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let f = gid.x;\n  if (f >= params.numSurfFaces || params.numColliders == 0u) { return; }\n\n  let tri = surfFaces[f];\n  let t0 = tri.x;\n  let t1 = tri.y;\n  let t2 = tri.z;\n\n  let c0 = candPin[t0];\n  let flags0 = bitcast<u32>(c0.w);\n  // Skip disabled (0x8000) or sleeping/inactive (0x20000000) bodies\n  if ((flags0 & 0x20008000u) != 0u) { return; }\n\n  let bIdx = (flags0 >> 16u) & 0x0fffu;\n  let cullBase = bIdx * CULL_STRIDE;\n  let cullCount = bodyCull[cullBase];\n  if (cullCount == 0u) { return; }\n\n  let p0 = c0.xyz;\n  let p1 = candPin[t1].xyz;\n  let p2 = candPin[t2].xyz;\n  let e0 = proposed[t0].xyz;\n  let e1 = proposed[t1].xyz;\n  let e2 = proposed[t2].xyz;\n\n  let maxDisp = max(length(e0 - p0), max(length(e1 - p1), length(e2 - p2)));\n  if (!(maxDisp < 1e6)) { return; }\n  // Conservative slack covering predict + all solver iterations inside this substep\n  let pad = max(params.bodyContactRadius * 2.5, 0.03) + maxDisp * 1.5;\n  let triLo = min(min(p0, min(p1, p2)), min(e0, min(e1, e2))) - vec3<f32>(pad);\n  let triHi = max(max(p0, max(p1, p2)), max(e0, max(e1, e2))) + vec3<f32>(pad);\n  let triCenter = (p0 + p1 + p2) * (1.0 / 3.0);\n  let triRad = max(length(p0 - triCenter), max(length(p1 - triCenter), length(p2 - triCenter)));\n\n  let isOverflow = cullCount == CULL_OVERFLOW;\n  let bFilter = select(0xffffffffu, bodyCull[cullBase + 1u], isOverflow);\n  let loopCount = select(cullCount, params.numColliders, isOverflow);\n\n  for (var kIdx = 0u; kIdx < loopCount; kIdx = kIdx + 1u) {\n    let cIdx = select(bodyCull[cullBase + 2u + kIdx], kIdx, isOverflow);\n    let col = colliders[cIdx];\n    if (isOverflow && (col.info.y < 0.5 || !filters_match(bFilter, bitcast<u32>(col.p0.w)))) { continue; }\n    let ctype = u32(col.info.x + 0.5);\n    if (ctype == 0u) { continue; }\n    if (!collider_swept_aabb_overlaps(col, ctype, triLo, triHi)) { continue; }\n\n    // Additional conservative bounding-sphere check for capsules & spheres\n    if (ctype == 2u) {\n      let colMove = max(length(col.p0.xyz - col.prevP0.xyz), length(col.p1.xyz - col.prevP1.xyz));\n      let cAb = col.p1.xyz - col.p0.xyz;\n      let cAbSq = dot(cAb, cAb);\n      let cT = select(0.0, clamp(dot(triCenter - col.p0.xyz, cAb) / cAbSq, 0.0, 1.0), cAbSq > 1e-12);\n      let cDiff = triCenter - (col.p0.xyz + cT * cAb);\n      let cMaxR = triRad + col.info.w + pad + maxDisp + colMove;\n      if (dot(cDiff, cDiff) >= cMaxR * cMaxR) { continue; }\n    } else if (ctype == 1u) {\n      let colMove = length(col.p0.xyz - col.prevP0.xyz);\n      let sDiff = triCenter - col.p0.xyz;\n      let sMaxR = triRad + col.info.w + pad + maxDisp + colMove;\n      if (dot(sDiff, sDiff) >= sMaxR * sMaxR) { continue; }\n    }\n\n    let slot = atomicAdd(&surfColPairs[0u], 1u);\n    if (slot < params.pairCapacity) {\n      let dst = PAIR_HEADER_U32 + slot * 2u;\n      atomicStore(&surfColPairs[dst], f);\n      atomicStore(&surfColPairs[dst + 1u], cIdx);\n    } else {\n      atomicAdd(&surfColPairs[1u], 1u);\n    }\n  }\n}\n\n@compute @workgroup_size(1)\nfn analytic_surface_cull_finalize() {\n  let cnt = atomicLoad(&surfColPairs[0u]);\n  let ov = atomicLoad(&surfColPairs[1u]);\n  if (ov == 0u) {\n    atomicStore(&surfColPairs[2u], cnt);\n    atomicStore(&surfColPairs[3u], 0u);\n    surfColIndirect[0u] = (cnt + 63u) / 64u;\n  } else {\n    atomicStore(&surfColPairs[2u], params.numSurfFaces);\n    atomicStore(&surfColPairs[3u], 1u);\n    surfColIndirect[0u] = (params.numSurfFaces + 63u) / 64u;\n  }\n  surfColIndirect[1u] = 1u;\n  surfColIndirect[2u] = 1u;\n  surfColIndirect[3u] = 0u;\n  surfColIndirect[4u] = 1u;\n  surfColIndirect[5u] = 1u;\n}\n\n@compute @workgroup_size(1)\nfn analytic_surface_cull_gate() {\n  let doRun = indirectArgs[12u] != 0u;\n  surfColIndirect[3u] = select(0u, surfColIndirect[0u], doRun);\n  surfColIndirect[4u] = 1u;\n  surfColIndirect[5u] = 1u;\n}\n", nt = "// Surface-triangle analytic SDF contact gradient & Coulomb friction for non-plane colliders.\n// Prevents thin capsules, rods, pegs, boxes, cylinders, and small spheres from skewering\n// through the interior of coarse cloth or tetrahedral surface triangles.\n// Skips infinite planes (ctype == 0) because convexity guarantees the minimum is at a vertex.\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct VertexGradParams {\n  invDt2: f32,\n  gravityX: f32,\n  gravityY: f32,\n  gravityZ: f32,\n  bodyContactRadius: f32,\n  bodyContactStiffness: f32,\n  frictionSmooth: f32,\n  numVerts: u32,\n  numColliders: u32,\n  numSurfFaces: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\nstruct AnalyticCollider {\n  info: vec4<f32>,\n  p0: vec4<f32>,\n  p1: vec4<f32>,\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,\n  prevQuat: vec4<f32>,\n}\n\n@group(0) @binding(0) var<uniform> vParams: VertexGradParams;\n@group(0) @binding(1) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> surfFaces: array<vec4<u32>>;\n@group(0) @binding(4) var<storage, read> vertProps: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(6) var<storage, read> bodyCull: array<u32>;\n@group(0) @binding(7) var<storage, read> surfColPairs: array<u32>;\n@group(0) @binding(8) var<storage, read_write> gradU32: array<atomic<u32>>;\n\nconst CULL_STRIDE: u32 = 128u;\nconst CULL_OVERFLOW: u32 = 0xffffffffu;\nconst PAIR_HEADER_U32: u32 = 8u;\n\nfn eval_contact_load(pen: f32, r: f32, k: f32) -> f32 {\n  let pen0 = 2.0 * r;\n  if (pen <= pen0) {\n    return k * (pen / r) * pen;\n  }\n  let cap = 2.0 * r;\n  let u = min((pen - pen0) / cap, 20.0);\n  return 4.0 * k * r + 4.0 * k * cap * tanh(u);\n}\n\nfn collider_aabb_overlaps_tri(col: AnalyticCollider, ctype: u32, triLo: vec3<f32>, triHi: vec3<f32>) -> bool {\n  var cLo = vec3<f32>(0.0);\n  var cHi = vec3<f32>(0.0);\n  if (ctype == 1u) {\n    let rad = vec3<f32>(col.info.w);\n    cLo = col.p0.xyz - rad;\n    cHi = col.p0.xyz + rad;\n  } else if (ctype == 2u) {\n    let rad = vec3<f32>(col.info.w);\n    cLo = min(col.p0.xyz, col.p1.xyz) - rad;\n    cHi = max(col.p0.xyz, col.p1.xyz) + rad;\n  } else if (ctype == 4u) {\n    let rad = col.info.w;\n    let hh = col.p1.x;\n    let ax = quat_rotate(col.quat, vec3<f32>(0.0, 1.0, 0.0));\n    let ext = abs(ax) * hh + rad * sqrt(max(vec3<f32>(1.0) - ax * ax, vec3<f32>(0.0)));\n    cLo = col.p0.xyz - ext;\n    cHi = col.p0.xyz + ext;\n  } else {\n    let h = col.p1.xyz;\n    let ext = abs(quat_rotate(col.quat, vec3<f32>(h.x, 0.0, 0.0)))\n            + abs(quat_rotate(col.quat, vec3<f32>(0.0, h.y, 0.0)))\n            + abs(quat_rotate(col.quat, vec3<f32>(0.0, 0.0, h.z)));\n    cLo = col.p0.xyz - ext;\n    cHi = col.p0.xyz + ext;\n  }\n  return cHi.x >= triLo.x && cLo.x <= triHi.x &&\n         cHi.y >= triLo.y && cLo.y <= triHi.y &&\n         cHi.z >= triLo.z && cLo.z <= triHi.z;\n}\n\nfn filters_match(fA: u32, fB: u32) -> bool {\n  return (((fA & 0xffffu) & (fB >> 16u)) != 0u) && (((fB & 0xffffu) & (fA >> 16u)) != 0u);\n}\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> { return vec4<f32>(-q.xyz, q.w); }\n\nfn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn atomic_add_f32(slot: u32, delta: f32) {\n  if (delta == 0.0) { return; }\n  var oldBits = atomicLoad(&gradU32[slot]);\n  loop {\n    let nextBits = bitcast<u32>(bitcast<f32>(oldBits) + delta);\n    let res = atomicCompareExchangeWeak(&gradU32[slot], oldBits, nextBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn atomic_add_vec3(vid: u32, g: vec3<f32>) {\n  let base = vid * 4u;\n  atomic_add_f32(base, g.x);\n  atomic_add_f32(base + 1u, g.y);\n  atomic_add_f32(base + 2u, g.z);\n}\n\nstruct TriClosest {\n  point: vec3<f32>,\n  bary: vec3<f32>,\n}\n\nfn triangle_closest_point(a: vec3<f32>, b: vec3<f32>, c: vec3<f32>, p: vec3<f32>) -> TriClosest {\n  let ab = b - a;\n  let ac = c - a;\n  let n = cross(ab, ac);\n  let areaSq = dot(n, n);\n  if (areaSq > 1e-14) {\n    let v = dot(cross(p - a, ac), n) / areaSq;\n    let w = dot(cross(ab, p - a), n) / areaSq;\n    let u = 1.0 - v - w;\n    if (u >= 0.0 && v >= 0.0 && w >= 0.0) {\n      return TriClosest(a + v * ab + w * ac, vec3<f32>(u, v, w));\n    }\n  }\n  var bestPt = a;\n  var bestBary = vec3<f32>(1.0, 0.0, 0.0);\n  var bestD2 = dot(p - a, p - a);\n  {\n    let l2 = dot(ab, ab);\n    if (l2 > 1e-14) {\n      let t = clamp(dot(p - a, ab) / l2, 0.0, 1.0);\n      let pt = a + t * ab;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; bestPt = pt; bestBary = vec3<f32>(1.0 - t, t, 0.0); }\n    }\n  }\n  {\n    let bc = c - b;\n    let l2 = dot(bc, bc);\n    if (l2 > 1e-14) {\n      let t = clamp(dot(p - b, bc) / l2, 0.0, 1.0);\n      let pt = b + t * bc;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; bestPt = pt; bestBary = vec3<f32>(0.0, 1.0 - t, t); }\n    }\n  }\n  {\n    let ca = a - c;\n    let l2 = dot(ca, ca);\n    if (l2 > 1e-14) {\n      let t = clamp(dot(p - c, ca) / l2, 0.0, 1.0);\n      let pt = c + t * ca;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; bestPt = pt; bestBary = vec3<f32>(t, 0.0, 1.0 - t); }\n    }\n  }\n  return TriClosest(bestPt, bestBary);\n}\n\nfn seg_seg_params(p1: vec3<f32>, q1: vec3<f32>, p2: vec3<f32>, q2: vec3<f32>) -> vec2<f32> {\n  let d1 = q1 - p1;\n  let d2 = q2 - p2;\n  let r = p1 - p2;\n  let a = dot(d1, d1);\n  let e = dot(d2, d2);\n  let f = dot(d2, r);\n  var s = 0.0;\n  var t = 0.0;\n  if (a <= 1e-12 && e <= 1e-12) {\n    return vec2<f32>(0.0, 0.0);\n  }\n  if (a <= 1e-12) {\n    t = clamp(f / e, 0.0, 1.0);\n  } else {\n    let c = dot(d1, r);\n    if (e <= 1e-12) {\n      s = clamp(-c / a, 0.0, 1.0);\n    } else {\n      let b = dot(d1, d2);\n      let n = cross(d1, d2);\n      let denom = dot(n, n);\n      if (denom > 1e-8 * a * e) {\n        s = clamp(dot(n, cross(d2, r)) / denom, 0.0, 1.0);\n        t = (b * s + f) / e;\n        if (t < 0.0) {\n          t = 0.0;\n          s = clamp(-c / a, 0.0, 1.0);\n        } else if (t > 1.0) {\n          t = 1.0;\n          s = clamp((b - c) / a, 0.0, 1.0);\n        }\n      } else {\n        // Parallel / nearly-parallel segments: pick midpoint of overlapping interval for symmetric, deterministic contact\n        let sLo = clamp(-c / a, 0.0, 1.0);\n        let sHi = clamp((b - c) / a, 0.0, 1.0);\n        s = 0.5 * (sLo + sHi);\n        t = clamp((b * s + f) / e, 0.0, 1.0);\n      }\n    }\n  }\n  return vec2<f32>(s, t);\n}\n\nstruct TriSegResult {\n  bary: vec3<f32>,\n  triPt: vec3<f32>,\n  segPt: vec3<f32>,\n  segT: f32,\n  distSq: f32,\n}\n\nfn closest_tri_segment(\n  a: vec3<f32>,\n  b: vec3<f32>,\n  c: vec3<f32>,\n  s0: vec3<f32>,\n  s1: vec3<f32>,\n  maxDistSq: f32,\n) -> TriSegResult {\n  // Check direct interior intersection first (segment piercing triangle plane)\n  let ab = b - a;\n  let ac = c - a;\n  let n = cross(ab, ac);\n  let areaSq = dot(n, n);\n  let sd = s1 - s0;\n  if (areaSq > 1e-14) {\n    let denom = dot(n, sd);\n    if (abs(denom) > 1e-10) {\n      let tHit = dot(n, a - s0) / denom;\n      if (tHit >= 0.0 && tHit <= 1.0) {\n        let hit = s0 + tHit * sd;\n        let v = dot(cross(hit - a, ac), n) / areaSq;\n        let w = dot(cross(ab, hit - a), n) / areaSq;\n        let u = 1.0 - v - w;\n        if (u >= 0.0 && v >= 0.0 && w >= 0.0) {\n          return TriSegResult(vec3<f32>(u, v, w), hit, hit, tHit, 0.0);\n        }\n      }\n    }\n  }\n\n  // Evaluate all 5 convex-boundary candidates in registers (zero stack-spilled arrays) and\n  // blend near-ties smoothly so parallel bars across a triangle have a symmetric, C^1 contact.\n  let c0 = triangle_closest_point(a, b, c, s0);\n  let d0 = dot(c0.point - s0, c0.point - s0);\n\n  let c1 = triangle_closest_point(a, b, c, s1);\n  let d1 = dot(c1.point - s1, c1.point - s1);\n\n  let st2 = seg_seg_params(a, b, s0, s1);\n  let diff2 = (a + st2.x * ab) - (s0 + st2.y * sd);\n  let d2 = dot(diff2, diff2);\n\n  let st3 = seg_seg_params(b, c, s0, s1);\n  let diff3 = (b + st3.x * (c - b)) - (s0 + st3.y * sd);\n  let d3 = dot(diff3, diff3);\n\n  let st4 = seg_seg_params(c, a, s0, s1);\n  let diff4 = (c + st4.x * (a - c)) - (s0 + st4.y * sd);\n  let d4 = dot(diff4, diff4);\n\n  let minD2 = min(d0, min(d1, min(d2, min(d3, d4))));\n  if (minD2 >= maxDistSq) {\n    return TriSegResult(vec3<f32>(1.0, 0.0, 0.0), a, s0, 0.0, minD2);\n  }\n\n  let band = 1e-4 * max(minD2, 1e-4);\n  let invBand = 1.0 / band;\n  let w0 = max(0.0, 1.0 - (d0 - minD2) * invBand);\n  let w1 = max(0.0, 1.0 - (d1 - minD2) * invBand);\n  let w2 = max(0.0, 1.0 - (d2 - minD2) * invBand);\n  let w3 = max(0.0, 1.0 - (d3 - minD2) * invBand);\n  let w4 = max(0.0, 1.0 - (d4 - minD2) * invBand);\n\n  let invW = 1.0 / max(w0 + w1 + w2 + w3 + w4, 1e-12);\n  let outBary = (\n    w0 * c0.bary\n    + w1 * c1.bary\n    + w2 * vec3<f32>(1.0 - st2.x, st2.x, 0.0)\n    + w3 * vec3<f32>(0.0, 1.0 - st3.x, st3.x)\n    + w4 * vec3<f32>(st4.x, 0.0, 1.0 - st4.x)\n  ) * invW;\n  let outT = (w1 + w2 * st2.y + w3 * st3.y + w4 * st4.y) * invW;\n  let outTp = outBary.x * a + outBary.y * b + outBary.z * c;\n  let outSp = s0 + outT * sd;\n  return TriSegResult(outBary, outTp, outSp, outT, dot(outTp - outSp, outTp - outSp));\n}\n\nstruct SdfSample {\n  gap: f32,\n  normal: vec3<f32>,\n  disp: vec3<f32>,\n}\n\nfn eval_box_or_cyl_sdf(c: AnalyticCollider, p: vec3<f32>, ctype: u32) -> SdfSample {\n  if (ctype == 4u) {\n    let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n    let r = c.info.w;\n    let hh = c.p1.x;\n    let rLen = length(localP.xz);\n    let radDist = rLen - r;\n    let yDist = abs(localP.y) - hh;\n    let rDir = select(vec2<f32>(1.0, 0.0), localP.xz / rLen, rLen > 1e-7);\n    let sy = select(1.0, -1.0, localP.y < 0.0);\n    var gap = 0.0;\n    var localN = vec3<f32>(0.0, 1.0, 0.0);\n    var closestLocal = vec3<f32>(0.0);\n    if (radDist > 0.0 || yDist > 0.0) {\n      let outR = max(radDist, 0.0);\n      let outY = max(yDist, 0.0);\n      gap = length(vec2<f32>(outR, outY));\n      let rawN = vec3<f32>(rDir.x * outR, sy * outY, rDir.y * outR);\n      localN = select(vec3<f32>(0.0, sy, 0.0), rawN / gap, gap > 1e-7);\n      let clR = min(rLen, r);\n      closestLocal = vec3<f32>(rDir.x * clR, clamp(localP.y, -hh, hh), rDir.y * clR);\n    } else if (radDist >= yDist) {\n      gap = radDist;\n      localN = vec3<f32>(rDir.x, 0.0, rDir.y);\n      closestLocal = vec3<f32>(rDir.x * r, localP.y, rDir.y * r);\n    } else {\n      gap = yDist;\n      localN = vec3<f32>(0.0, sy, 0.0);\n      closestLocal = vec3<f32>(localP.x, sy * hh, localP.z);\n    }\n    let worldN = quat_rotate(c.quat, localN);\n    let curW = c.p0.xyz + quat_rotate(c.quat, closestLocal);\n    let prevW = c.prevP0.xyz + quat_rotate(c.prevQuat, closestLocal);\n    return SdfSample(gap, worldN, curW - prevW);\n  }\n  // Box (ctype == 3u)\n  let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n  let h = c.p1.xyz;\n  let q = abs(localP) - h;\n  var gap = 0.0;\n  var localN = vec3<f32>(0.0, 1.0, 0.0);\n  var closestLocal = clamp(localP, -h, h);\n  if (q.x > 0.0 || q.y > 0.0 || q.z > 0.0) {\n    let outside = max(q, vec3<f32>(0.0));\n    gap = length(outside);\n    let s = select(vec3<f32>(1.0), vec3<f32>(-1.0), localP < vec3<f32>(0.0));\n    localN = select(vec3<f32>(0.0, 1.0, 0.0), (outside * s) / gap, gap > 1e-7);\n  } else if (q.x >= q.y && q.x >= q.z) {\n    gap = q.x;\n    let sx = select(1.0, -1.0, localP.x < 0.0);\n    localN = vec3<f32>(sx, 0.0, 0.0);\n    closestLocal.x = sx * h.x;\n  } else if (q.y >= q.z) {\n    gap = q.y;\n    let sy = select(1.0, -1.0, localP.y < 0.0);\n    localN = vec3<f32>(0.0, sy, 0.0);\n    closestLocal.y = sy * h.y;\n  } else {\n    gap = q.z;\n    let sz = select(1.0, -1.0, localP.z < 0.0);\n    localN = vec3<f32>(0.0, 0.0, sz);\n    closestLocal.z = sz * h.z;\n  }\n  let worldN = quat_rotate(c.quat, localN);\n  let curW = c.p0.xyz + quat_rotate(c.quat, closestLocal);\n  let prevW = c.prevP0.xyz + quat_rotate(c.prevQuat, closestLocal);\n  return SdfSample(gap, worldN, curW - prevW);\n}\n\nfn friction_grad(rel: vec3<f32>, n: vec3<f32>, muLoad: f32, eps: f32) -> vec3<f32> {\n  let tangent = rel - dot(rel, n) * n;\n  let dist = length(tangent);\n  if (dist <= 0.0 || muLoad <= 0.0) { return vec3<f32>(0.0); }\n  var deriv = muLoad;\n  if (dist < eps) {\n    let ratio = dist / eps;\n    deriv = muLoad * ratio * (2.0 - ratio);\n  }\n  let g = (deriv / dist) * tangent;\n  return g - dot(g, n) * n;\n}\n\n@compute @workgroup_size(64)\nfn analytic_surface_grad(@builtin(global_invocation_id) gid: vec3<u32>) {\n  if (vParams.bodyContactStiffness <= 0.0 || vParams.numColliders == 0u) {\n    return;\n  }\n\n  let activeCount = surfColPairs[2u];\n  let pairFallback = surfColPairs[3u] != 0u;\n  if (gid.x >= activeCount) { return; }\n\n  var f = gid.x;\n  var singleColIdx = 0u;\n  if (!pairFallback) {\n    let base = PAIR_HEADER_U32 + gid.x * 2u;\n    f = surfColPairs[base];\n    singleColIdx = surfColPairs[base + 1u];\n  }\n  if (f >= vParams.numSurfFaces) { return; }\n\n  let tri = surfFaces[f];\n  let t0 = tri.x;\n  let t1 = tri.y;\n  let t2 = tri.z;\n\n  let c0 = candPin[t0];\n  let flags0 = bitcast<u32>(c0.w);\n  if ((flags0 & 0x20008000u) != 0u || posMass[t0].w < 0.0) { return; }\n\n  var isOverflow = false;\n  var bFilter = 0xffffffffu;\n  var cullBase = 0u;\n  var loopCount = 1u;\n  if (pairFallback) {\n    let bIdx = (flags0 >> 16u) & 0x0fffu;\n    cullBase = bIdx * CULL_STRIDE;\n    let cullCount = bodyCull[cullBase];\n    if (cullCount == 0u) { return; }\n    isOverflow = cullCount == CULL_OVERFLOW;\n    bFilter = select(0xffffffffu, bodyCull[cullBase + 1u], isOverflow);\n    loopCount = select(cullCount, vParams.numColliders, isOverflow);\n  }\n\n  let p0 = c0.xyz;\n  let p1 = candPin[t1].xyz;\n  let p2 = candPin[t2].xyz;\n  let prev0 = posMass[t0].xyz;\n  let prev1 = posMass[t1].xyz;\n  let prev2 = posMass[t2].xyz;\n\n  let vp = vertProps[t0];\n  let r = select(vParams.bodyContactRadius, vp.w, vp.w > 0.0);\n  let k = vParams.bodyContactStiffness;\n  let vFric = vp.y;\n\n  // Outward unit face normal fallback when a capsule axis intersects the face plane directly\n  let rawFaceN = cross(p1 - p0, p2 - p0);\n  let faceNLen = length(rawFaceN);\n  let invFaceN = select(vec3<f32>(0.0, 1.0, 0.0), -rawFaceN / faceNLen, faceNLen > 1e-8);\n\n  let triLo = min(p0, min(p1, p2)) - vec3<f32>(r + 1e-5);\n  let triHi = max(p0, max(p1, p2)) + vec3<f32>(r + 1e-5);\n  let triCenter = (p0 + p1 + p2) * (1.0 / 3.0);\n  let triRad = max(length(p0 - triCenter), max(length(p1 - triCenter), length(p2 - triCenter)));\n\n  var g0 = vec3<f32>(0.0);\n  var g1 = vec3<f32>(0.0);\n  var g2 = vec3<f32>(0.0);\n\n  for (var kIdx = 0u; kIdx < loopCount; kIdx = kIdx + 1u) {\n    let cIdx = select(singleColIdx, select(bodyCull[cullBase + 2u + kIdx], kIdx, isOverflow), pairFallback);\n    let col = colliders[cIdx];\n    if (pairFallback && isOverflow && (col.info.y < 0.5 || !filters_match(bFilter, bitcast<u32>(col.p0.w)))) { continue; }\n\n    let ctype = u32(col.info.x + 0.5);\n    // Infinite planes always attain minimum SDF at a triangle vertex; skip completely.\n    if (ctype == 0u) { continue; }\n    // Conservative 6-compare per-triangle AABB early-out before closest-feature math\n    if (!collider_aabb_overlaps_tri(col, ctype, triLo, triHi)) { continue; }\n\n    var hit = false;\n    var weight = 1.0;\n    var bary = vec3<f32>(1.0 / 3.0);\n    var gap = 1e9;\n    var normal = vec3<f32>(0.0, 1.0, 0.0);\n    var disp = vec3<f32>(0.0);\n\n    if (ctype == 2u) {\n      // 1. Conservative triangle-bounding-sphere vs capsule-segment early-out\n      let cAb = col.p1.xyz - col.p0.xyz;\n      let cAbSq = dot(cAb, cAb);\n      let cT = select(0.0, clamp(dot(triCenter - col.p0.xyz, cAb) / cAbSq, 0.0, 1.0), cAbSq > 1e-12);\n      let cDiff = triCenter - (col.p0.xyz + cT * cAb);\n      let maxHitR = col.info.w + r;\n      let cMaxR = triRad + maxHitR + 1e-5;\n      if (dot(cDiff, cDiff) >= cMaxR * cMaxR) { continue; }\n      // 2. Conservative 6-FLOP triangle-plane slab early-out\n      if (faceNLen > 1e-8) {\n        let sd0 = dot(col.p0.xyz - p0, invFaceN);\n        let sd1 = dot(col.p1.xyz - p0, invFaceN);\n        let slabR = maxHitR + 1e-5;\n        if ((sd0 > slabR && sd1 > slabR) || (sd0 < -slabR && sd1 < -slabR)) { continue; }\n      }\n      // 3. Exact triangle-to-capsule-segment closest point\n      let res = closest_tri_segment(p0, p1, p2, col.p0.xyz, col.p1.xyz, maxHitR * maxHitR);\n      if (res.distSq >= maxHitR * maxHitR) { continue; }\n      let d = sqrt(max(res.distSq, 0.0));\n      gap = d - col.info.w;\n      if (gap < r) {\n        // C^1 collar fade near vertices (already handled by energyVertex) while giving 100% strength\n        // across edges (maxBary <= 0.90) and face interiors where thin rods could pierce a face\n        let maxBary = max(res.bary.x, max(res.bary.y, res.bary.z));\n        if (maxBary < 0.99) {\n          let u = clamp((0.99 - maxBary) / 0.09, 0.0, 1.0);\n          weight = u * u * (3.0 - 2.0 * u);\n          hit = weight > 0.0;\n          bary = res.bary;\n          if (d > 1e-6) {\n            normal = (res.triPt - res.segPt) / d;\n          } else {\n            let mv = 0.5 * ((col.p0.xyz + col.p1.xyz) - (col.prevP0.xyz + col.prevP1.xyz));\n            let mLen = length(mv);\n            normal = select(invFaceN, mv / mLen, mLen > 1e-7);\n          }\n          let rad = col.info.w;\n          let radLocal = quat_rotate(quat_conj(col.quat), normal * rad);\n          let prevC = col.prevP0.xyz + res.segT * (col.prevP1.xyz - col.prevP0.xyz);\n          let prevSurf = prevC + quat_rotate(col.prevQuat, radLocal);\n          let curSurf = res.segPt + normal * rad;\n          disp = curSurf - prevSurf;\n        }\n      }\n    } else if (ctype == 1u) {\n      // Conservative bounding-sphere & plane-slab early-out for spheres\n      let sDiff = triCenter - col.p0.xyz;\n      let maxHitR = col.info.w + r;\n      let sMaxR = triRad + maxHitR + 1e-5;\n      if (dot(sDiff, sDiff) >= sMaxR * sMaxR) { continue; }\n      if (faceNLen > 1e-8 && abs(dot(col.p0.xyz - p0, invFaceN)) > maxHitR + 1e-5) { continue; }\n      // Exact triangle-to-sphere closest point\n      let cl = triangle_closest_point(p0, p1, p2, col.p0.xyz);\n      let sep = cl.point - col.p0.xyz;\n      let d = length(sep);\n      gap = d - col.info.w;\n      if (gap < r) {\n        let maxBary = max(cl.bary.x, max(cl.bary.y, cl.bary.z));\n        if (maxBary < 0.99) {\n          let u = clamp((0.99 - maxBary) / 0.09, 0.0, 1.0);\n          weight = u * u * (3.0 - 2.0 * u);\n          hit = weight > 0.0;\n          bary = cl.bary;\n          normal = select(invFaceN, sep / d, d > 1e-6);\n          let rad = col.info.w;\n          let surfLocal = quat_rotate(quat_conj(col.quat), normal * rad);\n          let prevSurf = col.prevP0.xyz + quat_rotate(col.prevQuat, surfLocal);\n          let curSurf = col.p0.xyz + normal * rad;\n          disp = curSurf - prevSurf;\n        }\n      }\n    } else {\n      // Box or Cylinder: only engage when a sharp box edge/corner or cylinder rim pokes strictly\n      // deeper into the triangle interior than all 3 vertices (avoids 6x double-counting flat faces!)\n      let gV0 = eval_box_or_cyl_sdf(col, p0, ctype).gap;\n      let gV1 = eval_box_or_cyl_sdf(col, p1, ctype).gap;\n      let gV2 = eval_box_or_cyl_sdf(col, p2, ctype).gap;\n      let minVertGap = min(gV0, min(gV1, gV2));\n      let pts = array<vec3<f32>, 4>(\n        0.5 * (p0 + p1),\n        0.5 * (p1 + p2),\n        0.5 * (p2 + p0),\n        (p0 + p1 + p2) * (1.0 / 3.0),\n      );\n      let barys = array<vec3<f32>, 4>(\n        vec3<f32>(0.5, 0.5, 0.0),\n        vec3<f32>(0.0, 0.5, 0.5),\n        vec3<f32>(0.5, 0.0, 0.5),\n        vec3<f32>(1.0 / 3.0, 1.0 / 3.0, 1.0 / 3.0),\n      );\n      for (var s = 0u; s < 4u; s = s + 1u) {\n        let smp = eval_box_or_cyl_sdf(col, pts[s], ctype);\n        if (smp.gap < gap) {\n          gap = smp.gap;\n          normal = smp.normal;\n          disp = smp.disp;\n          bary = barys[s];\n        }\n      }\n      if (gap < r && gap < minVertGap - 5e-5) {\n        let u = clamp(((minVertGap - gap) - 5e-5) / 2e-4, 0.0, 1.0);\n        weight = u * u * (3.0 - 2.0 * u);\n        hit = weight > 0.0;\n      }\n    }\n\n    if (hit) {\n      let pen = r - gap;\n      // 0.5x stiffness accounts for shared interior edges between adjacent triangles\n      let load = eval_contact_load(pen, r, 0.5 * k * weight);\n      var force = -load * normal;\n      let muF = min(vFric, col.info.z);\n      if (muF > 0.0) {\n        let curPt = bary.x * p0 + bary.y * p1 + bary.z * p2;\n        let prevPt = bary.x * prev0 + bary.y * prev1 + bary.z * prev2;\n        let rel = (curPt - prevPt) - disp;\n        force = force + friction_grad(rel, normal, muF * load, vParams.frictionSmooth);\n      }\n      g0 = g0 + bary.x * force;\n      g1 = g1 + bary.y * force;\n      g2 = g2 + bary.z * force;\n    }\n  }\n\n  if (dot(g0, g0) > 0.0) { atomic_add_vec3(t0, g0); }\n  if (dot(g1, g1) > 0.0) { atomic_add_vec3(t1, g1); }\n  if (dot(g2, g2) > 0.0) { atomic_add_vec3(t2, g2); }\n}\n", rt = "// SPDX-FileCopyrightText: Copyright (c) 2025-2026 The Newton Developers\n// SPDX-License-Identifier: Apache-2.0\n// Surface-triangle analytic collider anti-tunneling sliding DAT projection for non-plane colliders.\n// Projects ONLY the inward normal displacement of triangle vertices into each convex collider's\n// exterior supporting half-space (preserving 100% of tangential rolling/sliding motion and avoiding\n// Zeno's-paradox tangential sticking while preventing thin rods/pegs from skewering coarse triangles).\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct DatInitParams {\n  numVerts: u32,\n  numColliders: u32,\n  gamma: f32,\n  bodyContactRadius: f32,\n  isPredict: u32,\n  _pad0: u32,\n  _pad1: u32,\n  _pad2: u32,\n}\n\nstruct AnalyticCollider {\n  info: vec4<f32>,\n  p0: vec4<f32>,\n  p1: vec4<f32>,\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,\n  prevQuat: vec4<f32>,\n}\n\n@group(0) @binding(0) var<uniform> params: DatInitParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read_write> dispBuf: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> surfFaces: array<vec4<u32>>;\n@group(0) @binding(4) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(5) var<storage, read> bodyCull: array<u32>;\n@group(0) @binding(6) var<storage, read> surfColPairs: array<u32>;\n@group(0) @binding(7) var<storage, read_write> surfCorrU32: array<atomic<u32>>;\n@group(0) @binding(8) var<storage, read_write> proposed: array<vec4<f32>>;\n\nconst CULL_STRIDE: u32 = 128u;\nconst CULL_OVERFLOW: u32 = 0xffffffffu;\nconst PAIR_HEADER_U32: u32 = 8u;\n\nfn atomic_add_f32(slot: u32, delta: f32) {\n  if (delta == 0.0) { return; }\n  var oldBits = atomicLoad(&surfCorrU32[slot]);\n  loop {\n    let nextBits = bitcast<u32>(bitcast<f32>(oldBits) + delta);\n    let res = atomicCompareExchangeWeak(&surfCorrU32[slot], oldBits, nextBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn accum_vert_corr(vid: u32, w: f32, corr: vec3<f32>) {\n  let base = vid * 4u;\n  atomic_add_f32(base + 0u, w * corr.x);\n  atomic_add_f32(base + 1u, w * corr.y);\n  atomic_add_f32(base + 2u, w * corr.z);\n  atomic_add_f32(base + 3u, w);\n}\n\nfn filters_match(fA: u32, fB: u32) -> bool {\n  return (((fA & 0xffffu) & (fB >> 16u)) != 0u) && (((fB & 0xffffu) & (fA >> 16u)) != 0u);\n}\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> { return vec4<f32>(-q.xyz, q.w); }\n\nfn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn rotate_shortest_arc(u: vec3<f32>, v: vec3<f32>, vec: vec3<f32>) -> vec3<f32> {\n  let d = dot(u, v);\n  if (d > 0.999999) { return vec; }\n  if (d < -0.999999) {\n    let refAxis = select(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), abs(u.x) > 0.9);\n    let a = normalize(cross(u, refAxis));\n    return 2.0 * dot(a, vec) * a - vec;\n  }\n  let q = normalize(vec4<f32>(cross(u, v), 1.0 + d));\n  return quat_rotate(q, vec);\n}\n\nfn collider_moved(c: AnalyticCollider) -> bool {\n  return any(c.p0.xyz != c.prevP0.xyz) || any(c.p1.xyz != c.prevP1.xyz) || any(c.quat != c.prevQuat);\n}\n\nfn collider_aabb_overlaps(col: AnalyticCollider, ctype: u32, swept: bool, triLo: vec3<f32>, triHi: vec3<f32>) -> bool {\n  var cLo = vec3<f32>(0.0);\n  var cHi = vec3<f32>(0.0);\n  if (ctype == 1u) {\n    let rad = vec3<f32>(col.info.w);\n    if (swept) {\n      cLo = min(col.p0.xyz, col.prevP0.xyz) - rad;\n      cHi = max(col.p0.xyz, col.prevP0.xyz) + rad;\n    } else {\n      cLo = col.p0.xyz - rad;\n      cHi = col.p0.xyz + rad;\n    }\n  } else if (ctype == 2u) {\n    let rad = vec3<f32>(col.info.w);\n    if (swept) {\n      cLo = min(min(col.p0.xyz, col.p1.xyz), min(col.prevP0.xyz, col.prevP1.xyz)) - rad;\n      cHi = max(max(col.p0.xyz, col.p1.xyz), max(col.prevP0.xyz, col.prevP1.xyz)) + rad;\n    } else {\n      cLo = min(col.p0.xyz, col.p1.xyz) - rad;\n      cHi = max(col.p0.xyz, col.p1.xyz) + rad;\n    }\n  } else if (ctype == 4u) {\n    let rad = col.info.w;\n    let hh = col.p1.x;\n    let aCur = quat_rotate(col.quat, vec3<f32>(0.0, 1.0, 0.0));\n    let hCur = abs(aCur) * hh + rad * sqrt(max(vec3<f32>(1.0) - aCur * aCur, vec3<f32>(0.0)));\n    if (swept) {\n      let aPrev = quat_rotate(col.prevQuat, vec3<f32>(0.0, 1.0, 0.0));\n      let hPrev = abs(aPrev) * hh + rad * sqrt(max(vec3<f32>(1.0) - aPrev * aPrev, vec3<f32>(0.0)));\n      cLo = min(col.p0.xyz - hCur, col.prevP0.xyz - hPrev);\n      cHi = max(col.p0.xyz + hCur, col.prevP0.xyz + hPrev);\n    } else {\n      cLo = col.p0.xyz - hCur;\n      cHi = col.p0.xyz + hCur;\n    }\n  } else {\n    let h = col.p1.xyz;\n    let hCur = abs(quat_rotate(col.quat, vec3<f32>(h.x, 0.0, 0.0)))\n             + abs(quat_rotate(col.quat, vec3<f32>(0.0, h.y, 0.0)))\n             + abs(quat_rotate(col.quat, vec3<f32>(0.0, 0.0, h.z)));\n    if (swept) {\n      let hPrev = abs(quat_rotate(col.prevQuat, vec3<f32>(h.x, 0.0, 0.0)))\n                + abs(quat_rotate(col.prevQuat, vec3<f32>(0.0, h.y, 0.0)))\n                + abs(quat_rotate(col.prevQuat, vec3<f32>(0.0, 0.0, h.z)));\n      cLo = min(col.p0.xyz - hCur, col.prevP0.xyz - hPrev);\n      cHi = max(col.p0.xyz + hCur, col.prevP0.xyz + hPrev);\n    } else {\n      cLo = col.p0.xyz - hCur;\n      cHi = col.p0.xyz + hCur;\n    }\n  }\n  return cHi.x >= triLo.x && cLo.x <= triHi.x &&\n         cHi.y >= triLo.y && cLo.y <= triHi.y &&\n         cHi.z >= triLo.z && cLo.z <= triHi.z;\n}\n\nstruct TriClosest {\n  point: vec3<f32>,\n  bary: vec3<f32>,\n}\n\nfn triangle_closest_point(a: vec3<f32>, b: vec3<f32>, c: vec3<f32>, p: vec3<f32>) -> TriClosest {\n  let ab = b - a;\n  let ac = c - a;\n  let n = cross(ab, ac);\n  let areaSq = dot(n, n);\n  if (areaSq > 1e-14) {\n    let v = dot(cross(p - a, ac), n) / areaSq;\n    let w = dot(cross(ab, p - a), n) / areaSq;\n    let u = 1.0 - v - w;\n    if (u >= 0.0 && v >= 0.0 && w >= 0.0) {\n      return TriClosest(a + v * ab + w * ac, vec3<f32>(u, v, w));\n    }\n  }\n  var bestPt = a;\n  var bestBary = vec3<f32>(1.0, 0.0, 0.0);\n  var bestD2 = dot(p - a, p - a);\n  {\n    let l2 = dot(ab, ab);\n    if (l2 > 1e-14) {\n      let t = clamp(dot(p - a, ab) / l2, 0.0, 1.0);\n      let pt = a + t * ab;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; bestPt = pt; bestBary = vec3<f32>(1.0 - t, t, 0.0); }\n    }\n  }\n  {\n    let bc = c - b;\n    let l2 = dot(bc, bc);\n    if (l2 > 1e-14) {\n      let t = clamp(dot(p - b, bc) / l2, 0.0, 1.0);\n      let pt = b + t * bc;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; bestPt = pt; bestBary = vec3<f32>(0.0, 1.0 - t, t); }\n    }\n  }\n  {\n    let ca = a - c;\n    let l2 = dot(ca, ca);\n    if (l2 > 1e-14) {\n      let t = clamp(dot(p - c, ca) / l2, 0.0, 1.0);\n      let pt = c + t * ca;\n      let d2 = dot(p - pt, p - pt);\n      if (d2 < bestD2) { bestD2 = d2; bestPt = pt; bestBary = vec3<f32>(t, 0.0, 1.0 - t); }\n    }\n  }\n  return TriClosest(bestPt, bestBary);\n}\n\nfn seg_seg_params(p1: vec3<f32>, q1: vec3<f32>, p2: vec3<f32>, q2: vec3<f32>) -> vec2<f32> {\n  let d1 = q1 - p1;\n  let d2 = q2 - p2;\n  let r = p1 - p2;\n  let a = dot(d1, d1);\n  let e = dot(d2, d2);\n  let f = dot(d2, r);\n  var s = 0.0;\n  var t = 0.0;\n  if (a <= 1e-12 && e <= 1e-12) { return vec2<f32>(0.0, 0.0); }\n  if (a <= 1e-12) {\n    t = clamp(f / e, 0.0, 1.0);\n  } else {\n    let c = dot(d1, r);\n    if (e <= 1e-12) {\n      s = clamp(-c / a, 0.0, 1.0);\n    } else {\n      let b = dot(d1, d2);\n      let n = cross(d1, d2);\n      let denom = dot(n, n);\n      if (denom > 1e-8 * a * e) {\n        s = clamp(dot(n, cross(d2, r)) / denom, 0.0, 1.0);\n        t = (b * s + f) / e;\n        if (t < 0.0) {\n          t = 0.0;\n          s = clamp(-c / a, 0.0, 1.0);\n        } else if (t > 1.0) {\n          t = 1.0;\n          s = clamp((b - c) / a, 0.0, 1.0);\n        }\n      } else {\n        let sLo = clamp(-c / a, 0.0, 1.0);\n        let sHi = clamp((b - c) / a, 0.0, 1.0);\n        s = 0.5 * (sLo + sHi);\n        t = clamp((b * s + f) / e, 0.0, 1.0);\n      }\n    }\n  }\n  return vec2<f32>(s, t);\n}\n\nstruct TriSegResult {\n  bary: vec3<f32>,\n  triPt: vec3<f32>,\n  segPt: vec3<f32>,\n  segT: f32,\n  distSq: f32,\n}\n\nfn closest_tri_segment(\n  a: vec3<f32>,\n  b: vec3<f32>,\n  c: vec3<f32>,\n  s0: vec3<f32>,\n  s1: vec3<f32>,\n  maxDistSq: f32,\n) -> TriSegResult {\n  let ab = b - a;\n  let ac = c - a;\n  let n = cross(ab, ac);\n  let areaSq = dot(n, n);\n  let sd = s1 - s0;\n  if (areaSq > 1e-14) {\n    let denom = dot(n, sd);\n    if (abs(denom) > 1e-10) {\n      let tHit = dot(n, a - s0) / denom;\n      if (tHit >= 0.0 && tHit <= 1.0) {\n        let hit = s0 + tHit * sd;\n        let v = dot(cross(hit - a, ac), n) / areaSq;\n        let w = dot(cross(ab, hit - a), n) / areaSq;\n        let u = 1.0 - v - w;\n        if (u >= 0.0 && v >= 0.0 && w >= 0.0) {\n          return TriSegResult(vec3<f32>(u, v, w), hit, hit, tHit, 0.0);\n        }\n      }\n    }\n  }\n\n  let c0 = triangle_closest_point(a, b, c, s0);\n  let d0 = dot(c0.point - s0, c0.point - s0);\n\n  let c1 = triangle_closest_point(a, b, c, s1);\n  let d1 = dot(c1.point - s1, c1.point - s1);\n\n  let st2 = seg_seg_params(a, b, s0, s1);\n  let diff2 = (a + st2.x * ab) - (s0 + st2.y * sd);\n  let d2 = dot(diff2, diff2);\n\n  let st3 = seg_seg_params(b, c, s0, s1);\n  let diff3 = (b + st3.x * (c - b)) - (s0 + st3.y * sd);\n  let d3 = dot(diff3, diff3);\n\n  let st4 = seg_seg_params(c, a, s0, s1);\n  let diff4 = (c + st4.x * (a - c)) - (s0 + st4.y * sd);\n  let d4 = dot(diff4, diff4);\n\n  let minD2 = min(d0, min(d1, min(d2, min(d3, d4))));\n  if (minD2 >= maxDistSq) {\n    return TriSegResult(vec3<f32>(1.0, 0.0, 0.0), a, s0, 0.0, minD2);\n  }\n\n  let band = 1e-4 * max(minD2, 1e-4);\n  let invBand = 1.0 / band;\n  let w0 = max(0.0, 1.0 - (d0 - minD2) * invBand);\n  let w1 = max(0.0, 1.0 - (d1 - minD2) * invBand);\n  let w2 = max(0.0, 1.0 - (d2 - minD2) * invBand);\n  let w3 = max(0.0, 1.0 - (d3 - minD2) * invBand);\n  let w4 = max(0.0, 1.0 - (d4 - minD2) * invBand);\n\n  let invW = 1.0 / max(w0 + w1 + w2 + w3 + w4, 1e-12);\n  let outBary = (\n    w0 * c0.bary\n    + w1 * c1.bary\n    + w2 * vec3<f32>(1.0 - st2.x, st2.x, 0.0)\n    + w3 * vec3<f32>(0.0, 1.0 - st3.x, st3.x)\n    + w4 * vec3<f32>(st4.x, 0.0, 1.0 - st4.x)\n  ) * invW;\n  let outT = (w1 + w2 * st2.y + w3 * st3.y + w4 * st4.y) * invW;\n  let outTp = outBary.x * a + outBary.y * b + outBary.z * c;\n  let outSp = s0 + outT * sd;\n  return TriSegResult(outBary, outTp, outSp, outT, dot(outTp - outSp, outTp - outSp));\n}\n\nfn eval_box_or_cyl_gap_normal(c: AnalyticCollider, p: vec3<f32>, ctype: u32) -> vec4<f32> {\n  if (ctype == 4u) {\n    let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n    let r = c.info.w;\n    let hh = c.p1.x;\n    let rLen = length(localP.xz);\n    let radDist = rLen - r;\n    let yDist = abs(localP.y) - hh;\n    let rDir = select(vec2<f32>(1.0, 0.0), localP.xz / rLen, rLen > 1e-7);\n    let sy = select(1.0, -1.0, localP.y < 0.0);\n    var gap = 0.0;\n    var localN = vec3<f32>(0.0, 1.0, 0.0);\n    if (radDist > 0.0 || yDist > 0.0) {\n      let outR = max(radDist, 0.0);\n      let outY = max(yDist, 0.0);\n      gap = length(vec2<f32>(outR, outY));\n      let rawN = vec3<f32>(rDir.x * outR, sy * outY, rDir.y * outR);\n      localN = select(vec3<f32>(0.0, sy, 0.0), rawN / gap, gap > 1e-7);\n    } else if (radDist >= yDist) {\n      gap = radDist;\n      localN = vec3<f32>(rDir.x, 0.0, rDir.y);\n    } else {\n      gap = yDist;\n      localN = vec3<f32>(0.0, sy, 0.0);\n    }\n    return vec4<f32>(quat_rotate(c.quat, localN), gap);\n  }\n  let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n  let h = c.p1.xyz;\n  let q = abs(localP) - h;\n  var gap = 0.0;\n  var localN = vec3<f32>(0.0, 1.0, 0.0);\n  if (q.x > 0.0 || q.y > 0.0 || q.z > 0.0) {\n    let outside = max(q, vec3<f32>(0.0));\n    gap = length(outside);\n    let s = select(vec3<f32>(1.0), vec3<f32>(-1.0), localP < vec3<f32>(0.0));\n    localN = select(vec3<f32>(0.0, 1.0, 0.0), (outside * s) / gap, gap > 1e-7);\n  } else if (q.x >= q.y && q.x >= q.z) {\n    gap = q.x;\n    localN = vec3<f32>(select(1.0, -1.0, localP.x < 0.0), 0.0, 0.0);\n  } else if (q.y >= q.z) {\n    gap = q.y;\n    localN = vec3<f32>(0.0, select(1.0, -1.0, localP.y < 0.0), 0.0);\n  } else {\n    gap = q.z;\n    localN = vec3<f32>(0.0, 0.0, select(1.0, -1.0, localP.z < 0.0));\n  }\n  return vec4<f32>(quat_rotate(c.quat, localN), gap);\n}\n\n@compute @workgroup_size(64)\nfn dat_analytic_surface(@builtin(global_invocation_id) gid: vec3<u32>) {\n  if (params.numColliders == 0u) { return; }\n\n  let activeCount = surfColPairs[2u];\n  let pairFallback = surfColPairs[3u] != 0u;\n  if (gid.x >= activeCount) { return; }\n\n  var f = gid.x;\n  var singleColIdx = 0u;\n  if (!pairFallback) {\n    let base = PAIR_HEADER_U32 + gid.x * 2u;\n    f = surfColPairs[base];\n    singleColIdx = surfColPairs[base + 1u];\n  }\n  let numFaces = arrayLength(&surfFaces);\n  if (f >= numFaces) { return; }\n\n  let tri = surfFaces[f];\n  let t0 = tri.x;\n  let t1 = tri.y;\n  let t2 = tri.z;\n\n  let c0 = candPin[t0];\n  let flags0 = bitcast<u32>(c0.w);\n  if ((flags0 & 0x20008000u) != 0u) { return; }\n\n  var isOverflow = false;\n  var bFilter = 0xffffffffu;\n  var cullBase = 0u;\n  var loopCount = 1u;\n  if (pairFallback) {\n    let bIdx = (flags0 >> 16u) & 0x0fffu;\n    cullBase = bIdx * CULL_STRIDE;\n    let cullCount = bodyCull[cullBase];\n    if (cullCount == 0u) { return; }\n    isOverflow = cullCount == CULL_OVERFLOW;\n    bFilter = select(0xffffffffu, bodyCull[cullBase + 1u], isOverflow);\n    loopCount = select(cullCount, params.numColliders, isOverflow);\n  }\n\n  let d0 = dispBuf[t0].xyz;\n  let d1 = dispBuf[t1].xyz;\n  let d2 = dispBuf[t2].xyz;\n  let isPredict = params.isPredict != 0u;\n  let hasDisp = (dot(d0, d0) + dot(d1, d1) + dot(d2, d2)) > 0.0;\n  if (!isPredict && !hasDisp) { return; }\n\n  let p0 = c0.xyz;\n  let p1 = candPin[t1].xyz;\n  let p2 = candPin[t2].xyz;\n  let end0 = p0 + d0;\n  let end1 = p1 + d1;\n  let end2 = p2 + d2;\n\n  let minGap = 1e-5;\n\n  let free0 = (flags0 & 1u) == 0u;\n  let free1 = (bitcast<u32>(candPin[t1].w) & 1u) == 0u;\n  let free2 = (bitcast<u32>(candPin[t2].w) & 1u) == 0u;\n  if (!free0 && !free1 && !free2) { return; }\n\n  let triLo = min(min(p0, min(p1, p2)), min(end0, min(end1, end2))) - vec3<f32>(1e-3);\n  let triHi = max(max(p0, max(p1, p2)), max(end0, max(end1, end2))) + vec3<f32>(1e-3);\n  let triCenter = (p0 + p1 + p2) * (1.0 / 3.0);\n  let triRad = max(length(p0 - triCenter), max(length(p1 - triCenter), length(p2 - triCenter)));\n  let maxDisp = max(length(d0), max(length(d1), length(d2)));\n\n  let rawFaceN = cross(p1 - p0, p2 - p0);\n  let faceNLen = length(rawFaceN);\n  let invFaceN = select(vec3<f32>(0.0, 1.0, 0.0), -rawFaceN / faceNLen, faceNLen > 1e-8);\n\n  for (var kIdx = 0u; kIdx < loopCount; kIdx = kIdx + 1u) {\n    let cIdx = select(singleColIdx, select(bodyCull[cullBase + 2u + kIdx], kIdx, isOverflow), pairFallback);\n    let col = colliders[cIdx];\n    if (pairFallback && isOverflow && (col.info.y < 0.5 || !filters_match(bFilter, bitcast<u32>(col.p0.w)))) { continue; }\n    let ctype = u32(col.info.x + 0.5);\n    if (ctype == 0u) { continue; }\n    let moved = collider_moved(col);\n    if (!hasDisp && !(isPredict && moved)) { continue; }\n    if (!collider_aabb_overlaps(col, ctype, isPredict && moved, triLo, triHi)) { continue; }\n\n    if (isPredict && moved && (ctype == 2u || ctype == 1u)) {\n      var gapPrev = 1e9;\n      var pN = vec3<f32>(0.0, 1.0, 0.0);\n      var sBary = vec3<f32>(1.0 / 3.0);\n      var sPt = vec3<f32>(0.0);\n      var sweptHit = false;\n      if (ctype == 2u) {\n        // Conservative swept bounding-sphere & 4-endpoint plane-slab early-out before closest_tri_segment\n        let colMove = max(length(col.p0.xyz - col.prevP0.xyz), length(col.p1.xyz - col.prevP1.xyz));\n        let pAbEarly = col.prevP1.xyz - col.prevP0.xyz;\n        let pAbEarlySq = dot(pAbEarly, pAbEarly);\n        let pTEarly = select(0.0, clamp(dot(triCenter - col.prevP0.xyz, pAbEarly) / pAbEarlySq, 0.0, 1.0), pAbEarlySq > 1e-12);\n        let pDiff = triCenter - (col.prevP0.xyz + pTEarly * pAbEarly);\n        let pMaxR = triRad + col.info.w + maxDisp + colMove + minGap + 1e-4;\n        if (dot(pDiff, pDiff) >= pMaxR * pMaxR) { continue; }\n        if (faceNLen > 1e-8) {\n          let sR = col.info.w + maxDisp + minGap + 1e-4;\n          let sp0 = dot(col.prevP0.xyz - p0, invFaceN);\n          let sp1 = dot(col.prevP1.xyz - p0, invFaceN);\n          let sc0 = dot(col.p0.xyz - p0, invFaceN);\n          let sc1 = dot(col.p1.xyz - p0, invFaceN);\n          if ((sp0 > sR && sp1 > sR && sc0 > sR && sc1 > sR) ||\n              (sp0 < -sR && sp1 < -sR && sc0 < -sR && sc1 < -sR)) { continue; }\n        }\n        let maxPrevR = col.info.w + maxDisp + colMove + minGap + 1e-4;\n        let res = closest_tri_segment(p0, p1, p2, col.prevP0.xyz, col.prevP1.xyz, maxPrevR * maxPrevR);\n        if (res.distSq >= maxPrevR * maxPrevR) { continue; }\n        let d = sqrt(max(res.distSq, 0.0));\n        gapPrev = d - col.info.w;\n        sBary = res.bary;\n        if (gapPrev > -0.5 * col.info.w) {\n          let ePt = sBary.x * end0 + sBary.y * end1 + sBary.z * end2;\n          let curAb = col.p1.xyz - col.p0.xyz;\n          let curC = col.p0.xyz + res.segT * curAb;\n          let rVec = res.triPt - res.segPt;\n          let dRel = (ePt - res.triPt) - (curC - res.segPt);\n          let dRelSq = dot(dRel, dRel);\n          let tau = select(0.0, clamp(-dot(rVec, dRel) / dRelSq, 0.0, 1.0), dRelSq > 1e-12);\n          let q = rVec + tau * dRel;\n          let thr = col.info.w + minGap;\n          let curAbSq = dot(curAb, curAb);\n          let tNext = select(0.0, clamp(dot(ePt - col.p0.xyz, curAb) / curAbSq, 0.0, 1.0), curAbSq > 1e-12);\n          let curCNext = col.p0.xyz + tNext * curAb;\n          let ne = ePt - curCNext;\n          if (d > 1e-6) { pN = rVec / d; }\n          let pAb = col.prevP1.xyz - col.prevP0.xyz;\n          let pAbSq = dot(pAb, pAb);\n          if (pAbSq > 1e-12 && curAbSq > 1e-12) {\n            pN = rotate_shortest_arc(pAb / sqrt(pAbSq), curAb / sqrt(curAbSq), pN);\n          }\n          var useC = curC;\n          if (curAbSq > 1e-12 && tNext > 1e-4 && tNext < 0.9999) {\n            let curAxis = curAb / sqrt(curAbSq);\n            let nPerp = pN - dot(pN, curAxis) * curAxis;\n            let nPerpLen = length(nPerp);\n            if (nPerpLen > 1e-3) {\n              pN = nPerp / nPerpLen;\n              useC = curCNext;\n            }\n          }\n          sPt = useC + pN * col.info.w;\n          if (gapPrev > minGap) {\n            let insideNext = dot(ne, ne) < thr * thr;\n            let tunneled = (dot(q, q) < thr * thr) && (dot(pN, ePt - useC) < 0.0);\n            sweptHit = insideNext || tunneled;\n          } else {\n            let sNext = dot(pN, ePt - sPt) - minGap;\n            sweptHit = sNext < gapPrev - 1e-4;\n          }\n        }\n      } else {\n        let cl = triangle_closest_point(p0, p1, p2, col.prevP0.xyz);\n        let rVec = cl.point - col.prevP0.xyz;\n        let d = length(rVec);\n        gapPrev = d - col.info.w;\n        sBary = cl.bary;\n        if (gapPrev > -0.5 * col.info.w) {\n          let ePt = sBary.x * end0 + sBary.y * end1 + sBary.z * end2;\n          let dRel = (ePt - cl.point) - (col.p0.xyz - col.prevP0.xyz);\n          let dRelSq = dot(dRel, dRel);\n          let tau = select(0.0, clamp(-dot(rVec, dRel) / dRelSq, 0.0, 1.0), dRelSq > 1e-12);\n          let q = rVec + tau * dRel;\n          let thr = col.info.w + minGap;\n          let ne = ePt - col.p0.xyz;\n          if (d > 1e-6) { pN = rVec / d; }\n          sPt = col.p0.xyz + pN * col.info.w;\n          if (gapPrev > minGap) {\n            let insideNext = dot(ne, ne) < thr * thr;\n            let tunneled = (dot(q, q) < thr * thr) && (dot(pN, ne) < 0.0);\n            sweptHit = insideNext || tunneled;\n          } else {\n            let sNext = dot(pN, ePt - sPt) - minGap;\n            sweptHit = sNext < gapPrev - 1e-4;\n          }\n        }\n      }\n      if (sweptHit) {\n        let ePt = sBary.x * end0 + sBary.y * end1 + sBary.z * end2;\n        let curPt = sBary.x * p0 + sBary.y * p1 + sBary.z * p2;\n        var sCur = 0.0;\n        if (ctype == 2u) {\n          let cAb = col.p1.xyz - col.p0.xyz;\n          let cAbSq = dot(cAb, cAb);\n          let tc = select(0.0, clamp(dot(curPt - col.p0.xyz, cAb) / cAbSq, 0.0, 1.0), cAbSq > 1e-12);\n          sCur = length(curPt - (col.p0.xyz + tc * cAb)) - col.info.w;\n        } else {\n          sCur = length(curPt - col.p0.xyz) - col.info.w;\n        }\n        let sPrev = gapPrev - minGap;\n        let targetS = select(minGap, max(minGap, sPrev * (1.0 - params.gamma)), sCur > minGap);\n        let sNext = dot(pN, ePt - sPt) - minGap;\n        if (sNext < targetS) {\n          let deltaDn = targetS - sNext;\n          // Proportional distribution so tilted triangles clear 100% of deltaDn at ePt without\n          // pushing vertices that are already outside the supporting half-space.\n          // Smooth collar fade for near-zero barycentric weights (bary < 0.02) so FP32/FP64 epsilon\n          // weights on far vertices never receive 100% of deltaDn after weighted averaging, while\n          // keeping 100% exact clearance across edges, faces, and tilted triangles.\n          let m0 = clamp(sBary.x * 50.0, 0.0, 1.0);\n          let m1 = clamp(sBary.y * 50.0, 0.0, 1.0);\n          let m2 = clamp(sBary.z * 50.0, 0.0, 1.0);\n          let r0 = select(0.0, m0 * max(0.0, targetS - (dot(pN, end0 - sPt) - minGap)), free0 && sBary.x > 0.0);\n          let r1 = select(0.0, m1 * max(0.0, targetS - (dot(pN, end1 - sPt) - minGap)), free1 && sBary.y > 0.0);\n          let r2 = select(0.0, m2 * max(0.0, targetS - (dot(pN, end2 - sPt) - minGap)), free2 && sBary.z > 0.0);\n          let rBary = sBary.x * r0 + sBary.y * r1 + sBary.z * r2;\n          if (rBary > 1e-9) {\n            let sc = min(deltaDn / rBary, 1.0);\n            if (r0 > 0.0) { let dv = r0 * sc; if (dv > 1e-9) { accum_vert_corr(t0, sBary.x * dv, dv * pN); } }\n            if (r1 > 0.0) { let dv = r1 * sc; if (dv > 1e-9) { accum_vert_corr(t1, sBary.y * dv, dv * pN); } }\n            if (r2 > 0.0) { let dv = r2 * sc; if (dv > 1e-9) { accum_vert_corr(t2, sBary.z * dv, dv * pN); } }\n          }\n        }\n        continue;\n      }\n    }\n\n    var gap = 1e9;\n    var normal = invFaceN;\n    var bary = vec3<f32>(1.0 / 3.0);\n\n    if (ctype == 2u) {\n      let cAb = col.p1.xyz - col.p0.xyz;\n      let cAbSq = dot(cAb, cAb);\n      let cT = select(0.0, clamp(dot(triCenter - col.p0.xyz, cAb) / cAbSq, 0.0, 1.0), cAbSq > 1e-12);\n      let cDiff = triCenter - (col.p0.xyz + cT * cAb);\n      let maxHitR = col.info.w + maxDisp + minGap + 1e-4;\n      let cMaxR = triRad + maxHitR;\n      if (dot(cDiff, cDiff) >= cMaxR * cMaxR) { continue; }\n      if (faceNLen > 1e-8) {\n        let sd0 = dot(col.p0.xyz - p0, invFaceN);\n        let sd1 = dot(col.p1.xyz - p0, invFaceN);\n        if ((sd0 > maxHitR && sd1 > maxHitR) || (sd0 < -maxHitR && sd1 < -maxHitR)) { continue; }\n      }\n      let res = closest_tri_segment(p0, p1, p2, col.p0.xyz, col.p1.xyz, maxHitR * maxHitR);\n      if (res.distSq >= maxHitR * maxHitR) { continue; }\n      let d = sqrt(max(res.distSq, 0.0));\n      gap = d - col.info.w;\n      bary = res.bary;\n      if (d > 1e-6) {\n        normal = (res.triPt - res.segPt) / d;\n      } else if (moved) {\n        let mv = 0.5 * ((col.p0.xyz + col.p1.xyz) - (col.prevP0.xyz + col.prevP1.xyz));\n        let mLen = length(mv);\n        if (mLen > 1e-7) { normal = mv / mLen; }\n      }\n    } else if (ctype == 1u) {\n      let sDiff = triCenter - col.p0.xyz;\n      let maxHitR = col.info.w + maxDisp + minGap + 1e-4;\n      let sMaxR = triRad + maxHitR;\n      if (dot(sDiff, sDiff) >= sMaxR * sMaxR) { continue; }\n      if (faceNLen > 1e-8 && abs(dot(col.p0.xyz - p0, invFaceN)) > maxHitR) { continue; }\n      let cl = triangle_closest_point(p0, p1, p2, col.p0.xyz);\n      let sep = cl.point - col.p0.xyz;\n      let d = length(sep);\n      gap = d - col.info.w;\n      bary = cl.bary;\n      if (d > 1e-6) {\n        normal = sep / d;\n      } else if (moved) {\n        let mv = col.p0.xyz - col.prevP0.xyz;\n        let mLen = length(mv);\n        if (mLen > 1e-7) { normal = mv / mLen; }\n      }\n    } else {\n      let pts = array<vec3<f32>, 4>(\n        0.5 * (p0 + p1),\n        0.5 * (p1 + p2),\n        0.5 * (p2 + p0),\n        (p0 + p1 + p2) * (1.0 / 3.0),\n      );\n      let barys = array<vec3<f32>, 4>(\n        vec3<f32>(0.5, 0.5, 0.0),\n        vec3<f32>(0.0, 0.5, 0.5),\n        vec3<f32>(0.5, 0.0, 0.5),\n        vec3<f32>(1.0 / 3.0, 1.0 / 3.0, 1.0 / 3.0),\n      );\n      for (var s = 0u; s < 4u; s = s + 1u) {\n        let gn = eval_box_or_cyl_gap_normal(col, pts[s], ctype);\n        if (gn.w < gap) {\n          gap = gn.w;\n          normal = gn.xyz;\n          bary = barys[s];\n        }\n      }\n    }\n\n    if (isPredict && moved && (ctype == 2u || ctype == 1u) && gap < minGap) {\n      // Secondary swept-CCD fallback at the post-move closest point `bary`: catches diagonal/tangential\n      // sweeps across coarse triangles where the old closest point `sBary_prev` missed the shifted\n      // collider at T_next while the new closest point `bary` penetrated it.\n      let curPt = bary.x * p0 + bary.y * p1 + bary.z * p2;\n      let endPt = bary.x * end0 + bary.y * end1 + bary.z * end2;\n      var prevC = col.prevP0.xyz;\n      var curC = col.p0.xyz;\n      var tC = 0.0;\n      if (ctype == 2u) {\n        let pAb = col.prevP1.xyz - col.prevP0.xyz;\n        let pAbSq = dot(pAb, pAb);\n        let tP = select(0.0, clamp(dot(curPt - col.prevP0.xyz, pAb) / pAbSq, 0.0, 1.0), pAbSq > 1e-12);\n        prevC = col.prevP0.xyz + tP * pAb;\n        let cAb = col.p1.xyz - col.p0.xyz;\n        let cAbSq = dot(cAb, cAb);\n        tC = select(0.0, clamp(dot(endPt - col.p0.xyz, cAb) / cAbSq, 0.0, 1.0), cAbSq > 1e-12);\n        curC = col.p0.xyz + tC * cAb;\n      }\n      let rVec = curPt - prevC;\n      let dPrev = length(rVec);\n      let gapPrev2 = dPrev - col.info.w;\n      if (gapPrev2 > -0.5 * col.info.w) {\n        let dRel = (endPt - curPt) - (curC - prevC);\n        var pN = normal;\n        if (gapPrev2 > minGap) {\n          let thr = col.info.w + minGap;\n          let qa = dot(dRel, dRel);\n          let qb = dot(rVec, dRel);\n          let qc = dot(rVec, rVec) - thr * thr;\n          var tauHit = 0.0;\n          if (qa > 1e-12 && qc > 0.0) {\n            let disc = max(qb * qb - qa * qc, 0.0);\n            tauHit = clamp((-qb - sqrt(disc)) / qa, 0.0, 1.0);\n          }\n          let hitVec = rVec + tauHit * dRel;\n          let hLen = length(hitVec);\n          if (hLen > 1e-6) { pN = hitVec / hLen; }\n        } else if (dPrev > 1e-6) {\n          pN = rVec / dPrev;\n        }\n        if (ctype == 2u) {\n          let cAb = col.p1.xyz - col.p0.xyz;\n          let cAbSq = dot(cAb, cAb);\n          if (cAbSq > 1e-12 && tC > 1e-4 && tC < 0.9999) {\n            let curAxis = cAb / sqrt(cAbSq);\n            let nPerp = pN - dot(pN, curAxis) * curAxis;\n            let nPerpLen = length(nPerp);\n            if (nPerpLen > 1e-3) { pN = nPerp / nPerpLen; }\n          }\n        }\n        let sPt = curC + pN * col.info.w;\n        let sNext = dot(pN, endPt - sPt) - minGap;\n        let targetS = minGap;\n        let hitCond = select((sNext < gapPrev2 - 1e-4), (sNext < targetS), (gapPrev2 > minGap));\n        if (hitCond && sNext < targetS) {\n          let deltaDn = targetS - sNext;\n          let m0 = clamp(bary.x * 50.0, 0.0, 1.0);\n          let m1 = clamp(bary.y * 50.0, 0.0, 1.0);\n          let m2 = clamp(bary.z * 50.0, 0.0, 1.0);\n          let r0 = select(0.0, m0 * max(0.0, targetS - (dot(pN, end0 - sPt) - minGap)), free0 && bary.x > 0.0);\n          let r1 = select(0.0, m1 * max(0.0, targetS - (dot(pN, end1 - sPt) - minGap)), free1 && bary.y > 0.0);\n          let r2 = select(0.0, m2 * max(0.0, targetS - (dot(pN, end2 - sPt) - minGap)), free2 && bary.z > 0.0);\n          let rBary = bary.x * r0 + bary.y * r1 + bary.z * r2;\n          if (rBary > 1e-9) {\n            let sc = min(deltaDn / rBary, 1.0);\n            if (r0 > 0.0) { let dv = r0 * sc; if (dv > 1e-9) { accum_vert_corr(t0, bary.x * dv, dv * pN); } }\n            if (r1 > 0.0) { let dv = r1 * sc; if (dv > 1e-9) { accum_vert_corr(t1, bary.y * dv, dv * pN); } }\n            if (r2 > 0.0) { let dv = r2 * sc; if (dv > 1e-9) { accum_vert_corr(t2, bary.z * dv, dv * pN); } }\n          }\n        }\n        continue;\n      }\n    }\n\n    let s0 = gap - minGap;\n    let dp = bary.x * d0 + bary.y * d1 + bary.z * d2;\n    let dn = dot(normal, dp);\n    var deltaDn = 0.0;\n    var allowedDn = 0.0;\n    if (isPredict) {\n      if (s0 > 0.0 && s0 + dn < 0.0) {\n        allowedDn = -s0 * params.gamma;\n        deltaDn = allowedDn - dn;\n      }\n    } else if (s0 + dn < 0.0 && dn < 0.0) {\n      let allow = max(max(s0, 0.0) * params.gamma, 1e-4);\n      if (dn < -allow) {\n        allowedDn = -allow;\n        deltaDn = allowedDn - dn;\n      }\n    }\n    if (deltaDn > 0.0) {\n      let m0 = clamp(bary.x * 50.0, 0.0, 1.0);\n      let m1 = clamp(bary.y * 50.0, 0.0, 1.0);\n      let m2 = clamp(bary.z * 50.0, 0.0, 1.0);\n      let r0 = select(0.0, m0 * max(0.0, allowedDn - dot(normal, d0)), free0 && bary.x > 0.0);\n      let r1 = select(0.0, m1 * max(0.0, allowedDn - dot(normal, d1)), free1 && bary.y > 0.0);\n      let r2 = select(0.0, m2 * max(0.0, allowedDn - dot(normal, d2)), free2 && bary.z > 0.0);\n      let rBary = bary.x * r0 + bary.y * r1 + bary.z * r2;\n      if (rBary > 1e-9) {\n        let sc = min(deltaDn / rBary, 1.0);\n        if (r0 > 0.0) { let dv = r0 * sc; if (dv > 1e-9) { accum_vert_corr(t0, bary.x * dv, dv * normal); } }\n        if (r1 > 0.0) { let dv = r1 * sc; if (dv > 1e-9) { accum_vert_corr(t1, bary.y * dv, dv * normal); } }\n        if (r2 > 0.0) { let dv = r2 * sc; if (dv > 1e-9) { accum_vert_corr(t2, bary.z * dv, dv * normal); } }\n      }\n    }\n  }\n}\n\n@compute @workgroup_size(64)\nfn dat_analytic_surface_apply(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n  let base = i * 4u;\n  let wBits = atomicLoad(&surfCorrU32[base + 3u]);\n  if (wBits == 0u) { return; }\n  let wSum = bitcast<f32>(wBits);\n  if (wSum > 0.0) {\n    let cx = bitcast<f32>(atomicLoad(&surfCorrU32[base + 0u]));\n    let cy = bitcast<f32>(atomicLoad(&surfCorrU32[base + 1u]));\n    let cz = bitcast<f32>(atomicLoad(&surfCorrU32[base + 2u]));\n    let corr = vec3<f32>(cx, cy, cz) / wSum;\n    let cpLen = length(corr);\n    var nextD = dispBuf[i].xyz + corr;\n    let curVec = candPin[i];\n    let cur = curVec.xyz;\n    let flags = bitcast<u32>(curVec.w);\n    // Re-enforce static plane colliders so downward triangle-surface pushes never drive vertices underground\n    if (params.numColliders > 0u) {\n      let bIdx = (flags >> 16u) & 0x0fffu;\n      let cullBase = bIdx * CULL_STRIDE;\n      let cullCount = bodyCull[cullBase];\n      if (cullCount != 0u) {\n        let minGap = 1e-5;\n        let isOverflow = cullCount == CULL_OVERFLOW;\n        let bFilter = select(0xffffffffu, bodyCull[cullBase + 1u], isOverflow);\n        let loopCount = select(cullCount, params.numColliders, isOverflow);\n        for (var kIdx = 0u; kIdx < loopCount; kIdx = kIdx + 1u) {\n          let cIdx = select(bodyCull[cullBase + 2u + kIdx], kIdx, isOverflow);\n          let cInfo = colliders[cIdx].info;\n          if (u32(cInfo.x + 0.5) != 0u) { continue; }\n          let cP0 = colliders[cIdx].p0;\n          if (isOverflow && (cInfo.y < 0.5 || !filters_match(bFilter, bitcast<u32>(cP0.w)))) { continue; }\n          let col = colliders[cIdx];\n          if (collider_moved(col)) { continue; }\n          let n = cP0.xyz;\n          let gap = dot(cur, n) - col.p1.x;\n          let s0 = gap - minGap;\n          let effGap = select(gap, s0, s0 > 0.0);\n          let dn = dot(n, nextD);\n          if ((effGap > 0.0 && effGap + dn < 0.0) || (effGap <= 0.0 && dn < 0.0)) {\n            let allowedDn = select(0.0, -effGap * params.gamma, effGap > 0.0);\n            let blocked = allowedDn - dn;\n            nextD = nextD + blocked * n;\n            if (params.isPredict != 0u && cpLen > 1e-7) {\n              let cpDot = dot(corr, n);\n              if (cpDot < -0.25 * cpLen) {\n                let cpTan = corr - cpDot * n;\n                let tLen = length(cpTan);\n                if (tLen > 0.08 * cpLen) {\n                  let addT = min(blocked, cpLen - tLen);\n                  if (addT > 0.0) {\n                    nextD = nextD + (addT / tLen) * cpTan;\n                  }\n                }\n              }\n            }\n          }\n        }\n      }\n    }\n    let kinTag = select(dispBuf[i].w, 1.0, params.isPredict != 0u);\n    dispBuf[i] = vec4<f32>(nextD, kinTag);\n    if (params.isPredict != 0u) {\n      proposed[i] = vec4<f32>(cur + nextD, 1.0);\n    }\n  }\n  atomicStore(&surfCorrU32[base + 0u], 0u);\n  atomicStore(&surfCorrU32[base + 1u], 0u);\n  atomicStore(&surfCorrU32[base + 2u], 0u);\n  atomicStore(&surfCorrU32[base + 3u], 0u);\n}\n", it = "// Compact per-body GPU telemetry reduction (80 bytes / body, zero global atomics).\n// 1 workgroup of 128 threads = 1 deformable body.\n// Computes: center of mass, total mass, mass-weighted mean velocity, kinetic energy,\n// max vertex speed, world-space AABB, active collider contact vertex count, grounded mass,\n// and total analytic collider contact normal load.\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n\nstruct TelemetryParams {\n  numBodies: u32,\n  numColliders: u32,\n  bodyContactRadius: f32,\n  bodyContactStiffness: f32,\n}\n\nstruct AnalyticCollider {\n  info: vec4<f32>,\n  p0: vec4<f32>,\n  p1: vec4<f32>,\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,\n  prevQuat: vec4<f32>,\n}\n\n// Output layout per body b (5 vec4<f32> = 80 bytes):\n//   [5*b + 0] = vec4(com.x, com.y, com.z, totalMass)\n//   [5*b + 1] = vec4(meanVel.x, meanVel.y, meanVel.z, kineticEnergy)\n//   [5*b + 2] = vec4(aabbMin.x, aabbMin.y, aabbMin.z, maxSpeed)\n//   [5*b + 3] = vec4(aabbMax.x, aabbMax.y, aabbMax.z, totalContactLoad)\n//   [5*b + 4] = vec4(f32(contactVertexCount), groundedMassFraction, f32(wakeSticky), 0.0)\n\n@group(0) @binding(0) var<uniform> params: TelemetryParams;\n@group(0) @binding(1) var<storage, read> bodyRanges: array<vec4<u32>>; // x=vertOffset, y=vertCount, z=id, w=collisionFilter\n@group(0) @binding(2) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> velCurr: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> vertProps: array<vec4<f32>>;  // w=per-body contactRadius\n@group(0) @binding(5) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(6) var<storage, read_write> outTelemetry: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read_write> wakeSticky: array<u32>;\n@group(0) @binding(8) var<storage, read> candPin: array<vec4<f32>>;\n\nvar<workgroup> smComM: array<vec4<f32>, 128>;\nvar<workgroup> smVelKe: array<vec4<f32>, 128>;\nvar<workgroup> smMinSpd: array<vec4<f32>, 128>;\nvar<workgroup> smMaxLoad: array<vec4<f32>, 128>;\nvar<workgroup> smContact: array<vec2<f32>, 128>; // x=contactCount, y=groundedMass\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> { return vec4<f32>(-q.xyz, q.w); }\n\nfn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn eval_sdf_gap(c: AnalyticCollider, p: vec3<f32>) -> f32 {\n  let ctype = u32(c.info.x + 0.5);\n  if (ctype == 0u) {\n    return dot(p, c.p0.xyz) - c.p1.x;\n  }\n  if (ctype == 1u) {\n    return length(p - c.p0.xyz) - c.info.w;\n  }\n  if (ctype == 2u) {\n    let ab = c.p1.xyz - c.p0.xyz;\n    let abSq = dot(ab, ab);\n    let t = select(0.0, clamp(dot(p - c.p0.xyz, ab) / abSq, 0.0, 1.0), abSq > 1e-12);\n    return length(p - (c.p0.xyz + t * ab)) - c.info.w;\n  }\n  if (ctype == 4u) {\n    let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n    let radDist = length(localP.xz) - c.info.w;\n    let yDist = abs(localP.y) - c.p1.x;\n    if (radDist > 0.0 || yDist > 0.0) {\n      return length(vec2<f32>(max(radDist, 0.0), max(yDist, 0.0)));\n    }\n    return max(radDist, yDist);\n  }\n  let localP = quat_rotate(quat_conj(c.quat), p - c.p0.xyz);\n  let q = abs(localP) - c.p1.xyz;\n  if (q.x > 0.0 || q.y > 0.0 || q.z > 0.0) {\n    return length(max(q, vec3<f32>(0.0)));\n  }\n  return max(q.x, max(q.y, q.z));\n}\n\n@compute @workgroup_size(128)\nfn reduce_body_telemetry(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let b = wgId.x;\n  if (b >= params.numBodies) { return; }\n  let lane = lid.x;\n  let range = bodyRanges[b];\n  let vOff = range.x;\n  let vCnt = range.y;\n\n  var com = vec3<f32>(0.0);\n  var massSum = 0.0;\n  var mom = vec3<f32>(0.0);\n  var ke = 0.0;\n  var lo = vec3<f32>(1e30);\n  var hi = vec3<f32>(-1e30);\n  var maxSpd = 0.0;\n  var loadSum = 0.0;\n  var contactCnt = 0.0;\n  var groundedM = 0.0;\n\n  let isDisabled = (vCnt == 0u) || ((bitcast<u32>(candPin[vOff].w) & 0x20000000u) != 0u);\n\n  for (var i = lane; i < vCnt; i = i + 128u) {\n    let gv = vOff + i;\n    let pm = posMass[gv];\n    let p = pm.xyz;\n    let isAnim = pm.w < 0.0;\n    let m = select(pm.w, 1.0, isAnim);\n\n    com = com + m * p;\n    massSum = massSum + m;\n    lo = min(lo, p);\n    hi = max(hi, p);\n\n    if (!isDisabled) {\n      let v = velCurr[gv].xyz;\n      let spd2 = dot(v, v);\n      let spd = sqrt(spd2);\n      mom = mom + m * v;\n      ke = ke + select(0.5 * m * spd2, 0.0, isAnim);\n      maxSpd = max(maxSpd, spd);\n\n      if (!isAnim && params.numColliders > 0u && params.bodyContactStiffness > 0.0) {\n        let bFilter = range.w;\n        let bGroup = bFilter & 0xffffu;\n        let bMask = bFilter >> 16u;\n        let r = select(params.bodyContactRadius, vertProps[gv].w, vertProps[gv].w > 0.0);\n        var vInContact = false;\n        for (var cIdx = 0u; cIdx < params.numColliders; cIdx = cIdx + 1u) {\n          let col = colliders[cIdx];\n          if (col.info.y < 0.5) { continue; }\n          let cFilter = bitcast<u32>(col.p0.w);\n          if (((bGroup & (cFilter >> 16u)) == 0u) || (((cFilter & 0xffffu) & bMask) == 0u)) { continue; }\n          let gap = eval_sdf_gap(col, p);\n          let pen = max(r - gap, 0.0);\n          if (pen > 0.0) {\n            vInContact = true;\n            let k = params.bodyContactStiffness;\n            if (pen <= 2.0 * r) {\n              loadSum = loadSum + k * (pen / r) * pen;\n            } else {\n              let x = (pen - 2.0 * r) / (2.0 * r);\n              loadSum = loadSum + k * r * (4.0 + 8.0 * tanh(clamp(x, 0.0, 20.0)));\n            }\n          }\n        }\n        if (vInContact) {\n          contactCnt = contactCnt + 1.0;\n          groundedM = groundedM + m;\n        }\n      }\n    }\n  }\n\n  smComM[lane] = vec4<f32>(com, massSum);\n  smVelKe[lane] = vec4<f32>(mom, ke);\n  smMinSpd[lane] = vec4<f32>(lo, maxSpd);\n  smMaxLoad[lane] = vec4<f32>(hi, loadSum);\n  smContact[lane] = vec2<f32>(contactCnt, groundedM);\n  workgroupBarrier();\n\n  for (var s = 64u; s > 0u; s = s >> 1u) {\n    if (lane < s) {\n      smComM[lane] = smComM[lane] + smComM[lane + s];\n      smVelKe[lane] = smVelKe[lane] + smVelKe[lane + s];\n      let aMin = smMinSpd[lane];\n      let bMin = smMinSpd[lane + s];\n      smMinSpd[lane] = vec4<f32>(min(aMin.xyz, bMin.xyz), max(aMin.w, bMin.w));\n      let aMax = smMaxLoad[lane];\n      let bMax = smMaxLoad[lane + s];\n      smMaxLoad[lane] = vec4<f32>(max(aMax.xyz, bMax.xyz), aMax.w + bMax.w);\n      smContact[lane] = smContact[lane] + smContact[lane + s];\n    }\n    workgroupBarrier();\n  }\n\n  if (lane == 0u) {\n    let cm = smComM[0];\n    let vk = smVelKe[0];\n    let ms = smMinSpd[0];\n    let ml = smMaxLoad[0];\n    let ct = smContact[0];\n    let invM = select(0.0, 1.0 / cm.w, cm.w > 1e-12);\n    let isAnimBody = (vCnt > 0u) && (posMass[vOff].w < 0.0);\n    let base = b * 5u;\n    outTelemetry[base + 0u] = vec4<f32>(cm.xyz * invM, select(cm.w, 0.0, isAnimBody));\n    outTelemetry[base + 1u] = vec4<f32>(vk.xyz * invM, vk.w);\n    outTelemetry[base + 2u] = vec4<f32>(select(vec3<f32>(0.0), ms.xyz, vCnt > 0u), ms.w);\n    outTelemetry[base + 3u] = vec4<f32>(select(vec3<f32>(0.0), ml.xyz, vCnt > 0u), ml.w);\n    let woke = wakeSticky[b];\n    if (params.bodyContactStiffness < 0.0) {\n      wakeSticky[b] = 0u;\n    }\n    outTelemetry[base + 4u] = vec4<f32>(ct.x, ct.y * invM, f32(woke), 0.0);\n  }\n}\n", at = "// Deformable Animated Character Body prediction pass.\n// Ported from zhojyu/nedo/nedo/solver/deformable_body.py::_body_anim_delta.\n// For animated-body vertices (identified by posMass[i].w < 0.0), interpolates target pose\n// from animPrevTarget -> animNextTarget, advances prediction by the animation delta\n// (preserving cloth-induced indentation across substeps), and stores the substep target in inertial[i].\n// Storage buffers: 6 (<= 8 WebGPU baseline limit).\n\nstruct AnimPredictParams {\n  numVerts: u32,\n  datEnabled: u32,\n  interpAlpha: f32,\n  _pad: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: AnimPredictParams;\n@group(0) @binding(1) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read_write> candPin: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read_write> inertial: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read_write> proposed: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read_write> animPrevTarget: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read> animNextTarget: array<vec4<f32>>;\n\n@compute @workgroup_size(64)\nfn anim_body_predict(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts) { return; }\n\n  let pm = posMass[i];\n  if (pm.w >= 0.0) { return; }\n\n  let curFlags = candPin[i].w;\n  let flags = bitcast<u32>(curFlags);\n  if ((flags & 0x8000u) != 0u) { return; }\n\n  let prevT = animPrevTarget[i].xyz;\n  let nextT = animNextTarget[i].xyz;\n  let tSub = mix(prevT, nextT, params.interpAlpha);\n  animPrevTarget[i] = vec4<f32>(tSub, 0.0);\n  // Pins override the predicted pose, not the animation timeline.\n  if ((flags & 1u) != 0u) { return; }\n  let delta = tSub - prevT;\n  let predPos = pm.xyz + delta;\n\n  inertial[i] = vec4<f32>(tSub, 0.0);\n  proposed[i] = vec4<f32>(predPos, 0.0);\n  if (params.datEnabled != 0u) {\n    candPin[i] = vec4<f32>(pm.xyz, curFlags);\n  } else {\n    candPin[i] = vec4<f32>(predPos, curFlags);\n  }\n}\n", ot = "// Dynamic rest-shape recomputation for deformable animated character bodies ('membrane' mode).\n// Ported from zhojyu/nedo/nedo/solver/deformable_body.py::_body_rest_shape.\n// Runs once per substep after anim_body_predict so existing deterministic energyCloth.wgsl\n// evaluates exact 2D membrane regularization against the live animated target surface (zero atomics).\n// Storage buffers: 5 (<= 8 WebGPU baseline limit).\n\nstruct AnimRestParams {\n  numClothFaces: u32,\n  _p0: u32,\n  _p1: u32,\n  _p2: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: AnimRestParams;\n@group(0) @binding(1) var<storage, read> inertial: array<vec4<f32>>;     // holds tSub for animated bodies\n@group(0) @binding(2) var<storage, read> faces: array<vec4<u32>>;        // w = bodyIdx\n@group(0) @binding(3) var<storage, read> bodyParams: array<vec4<f32>>;   // y = bodyKind (1=animated), z = kMem, w = regMode (0=none,1=membrane,2=laplacian)\n@group(0) @binding(4) var<storage, read_write> faceDmInv: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read_write> faceMat: array<vec4<f32>>;\n\n@compute @workgroup_size(64)\nfn anim_body_rest_shape(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let f = gid.x;\n  if (f >= params.numClothFaces) { return; }\n\n  let tri = faces[f];\n  let bp = bodyParams[tri.w];\n  if (bp.y < 0.5) { return; }\n\n  let kMem = bp.z;\n  let isMembrane = (bp.w > 0.5) && (bp.w < 1.5) && (kMem > 0.0);\n  if (!isMembrane) {\n    faceMat[f] = vec4<f32>(0.0);\n    return;\n  }\n\n  let a = inertial[tri.x].xyz;\n  let b = inertial[tri.y].xyz;\n  let c = inertial[tri.z].xyz;\n  let e1 = b - a;\n  let e2 = c - a;\n  let l1 = max(length(e1), 1e-8);\n  let u1 = e1 / l1;\n  let n = cross(e1, e2);\n  let area2 = max(length(n), 1e-12);\n  let u2 = cross(n / area2, u1);\n  let x2 = dot(e2, u1);\n  let y2 = max(dot(e2, u2), 1e-8);\n\n  faceDmInv[f] = vec4<f32>(1.0 / l1, -x2 / (l1 * y2), 0.0, 1.0 / y2);\n  let bulk = 3.0 * kMem;\n  let slope = (bulk * (1e-10 - 1.0) - kMem) / 2e-10;\n  faceMat[f] = vec4<f32>(0.5 * area2, kMem, bulk, slope);\n}\n", st = "// Optional Laplacian edge-difference regularization for deformable animated character bodies.\n// Ported from zhojyu/nedo/nedo/solver/deformable_body.py::_body_laplacian_gradient.\n// Only dispatched when at least one animated body uses regularization: 'laplacian'.\n// Storage buffers: 5 (<= 8 WebGPU baseline limit).\n\nstruct AnimLapParams {\n  numSurfEdges: u32,\n  _p0: u32,\n  _p1: u32,\n  _p2: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: AnimLapParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> inertial: array<vec4<f32>>;     // holds tSub\n@group(0) @binding(3) var<storage, read> surfEdges: array<vec2<u32>>;\n@group(0) @binding(4) var<storage, read> bodyParams: array<vec4<f32>>;   // y=1(anim), z=kLap, w=2(laplacian)\n@group(0) @binding(5) var<storage, read_write> gradU32: array<atomic<u32>>;\n\nfn atomic_add_f32(slot: u32, delta: f32) {\n  if (delta == 0.0) { return; }\n  var oldBits = atomicLoad(&gradU32[slot]);\n  loop {\n    let nextBits = bitcast<u32>(bitcast<f32>(oldBits) + delta);\n    let res = atomicCompareExchangeWeak(&gradU32[slot], oldBits, nextBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn atomic_add_vec3(vid: u32, g: vec3<f32>) {\n  let base = vid * 4u;\n  atomic_add_f32(base, g.x);\n  atomic_add_f32(base + 1u, g.y);\n  atomic_add_f32(base + 2u, g.z);\n}\n\n@compute @workgroup_size(64)\nfn anim_body_laplacian(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let e = gid.x;\n  if (e >= params.numSurfEdges) { return; }\n\n  let edge = surfEdges[e];\n  let cu = candPin[edge.x];\n  let flags = bitcast<u32>(cu.w);\n  if ((flags & 0x8000u) != 0u) { return; }\n  let bIdx = (flags >> 16u) & 0x0fffu;\n  let bp = bodyParams[bIdx];\n  if (bp.y < 0.5 || bp.w < 1.5 || bp.z <= 0.0) { return; }\n\n  let cv = candPin[edge.y].xyz;\n  let tu = inertial[edge.x].xyz;\n  let tv = inertial[edge.y].xyz;\n  let d = bp.z * ((cu.xyz - tu) - (cv - tv));\n  atomic_add_vec3(edge.x, d);\n  atomic_add_vec3(edge.y, -d);\n}\n", ct = "// Live surface-triangle barycentric + local-frame attachment targets for garments on deforming bodies.\n// Ported from zhojyu/nedo/nedo/solver/deformable_body.py::_attachment_targets_surf.\n// Writes live world-space targets and substep target deltas directly into springsBuf right before\n// energyConstraints.wgsl so damping opposes relative slip rather than world-space character motion.\n// Storage buffers: 4 (<= 8 WebGPU baseline limit).\n\nstruct SurfAttachParams {\n  numAttachments: u32,\n  _p0: u32,\n  _p1: u32,\n  _p2: u32,\n}\n\n// 48 bytes per attachment record (3 vec4s)\nstruct SurfAttachRecord {\n  ids: vec4<u32>,     // x = v0, y = v1, z = v2, w = springSlot\n  bary: vec4<f32>,    // x = w0, y = w1, z = w2, w = enabled (> 0.5)\n  offset: vec4<f32>,  // x = tangentOff, y = bitangentOff, z = normalOff, w = pad\n}\n\n// Mirrors energyConstraints.wgsl SpringRecord (80 bytes)\nstruct SpringRecord {\n  targetAndK: vec4<f32>,\n  verts: vec4<u32>,\n  weights: vec4<f32>,\n  extra: vec4<f32>,\n  targetDelta: vec4<f32>,\n}\n\n@group(0) @binding(0) var<uniform> params: SurfAttachParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> attachments: array<SurfAttachRecord>;\n@group(0) @binding(3) var<storage, read_write> springs: array<SpringRecord>;\n@group(0) @binding(4) var<storage, read> posMass: array<vec4<f32>>;\n\nfn eval_tri_target(p0: vec3<f32>, p1: vec3<f32>, p2: vec3<f32>, bary: vec3<f32>, off: vec3<f32>) -> vec3<f32> {\n  let e1 = p1 - p0;\n  let first = e1 / max(length(e1), 1e-12);\n  let nRaw = cross(first, p2 - p0);\n  let normal = nRaw / max(length(nRaw), 1e-12);\n  let second = cross(normal, first);\n  return bary.x * p0 + bary.y * p1 + bary.z * p2 +\n    off.x * first + off.y * second + off.z * normal;\n}\n\n@compute @workgroup_size(64)\nfn eval_surface_attachments(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let idx = gid.x;\n  if (idx >= params.numAttachments) { return; }\n\n  let rec = attachments[idx];\n  if (rec.bary.w < 0.5) { return; }\n\n  let v0 = rec.ids.x;\n  let v1 = rec.ids.y;\n  let v2 = rec.ids.z;\n  let bary = rec.bary.xyz;\n  let off = rec.offset.xyz;\n\n  let tgtCurr = eval_tri_target(candPin[v0].xyz, candPin[v1].xyz, candPin[v2].xyz, bary, off);\n  let tgtPrev = eval_tri_target(posMass[v0].xyz, posMass[v1].xyz, posMass[v2].xyz, bary, off);\n\n  let slot = rec.ids.w;\n  let oldK = springs[slot].targetAndK.w;\n  springs[slot].targetAndK = vec4<f32>(tgtCurr, oldK);\n  springs[slot].targetDelta = vec4<f32>(tgtCurr - tgtPrev, 0.0);\n}\n", lt = "// Rigid-body substep prediction (gyroscopic semi-implicit Euler inertial target + adaptive/inertial/gravity start)\n// and revolute joint angle_prev tracking.\n// Storage buffers: <= 6 per entry point (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidPredictParams {\n  dt: f32,\n  gravityX: f32,\n  gravityY: f32,\n  gravityZ: f32,\n  numBodies: u32,\n  numJoints: u32,\n  initMode: u32, // 0=inertial (velocity-only), 1=adaptive, 2=gravity (full)\n  _pad: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: RigidPredictParams;\n@group(0) @binding(1) var<storage, read_write> bodyPose: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read_write> bodyPosePrev: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read_write> bodyInertiaPose: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> bodyVel: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> bodyExtWrench: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read> bodyMassProps: array<vec4<f32>>;\n\nfn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(\n    a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,\n    a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,\n    a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,\n    a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,\n  );\n}\n\nfn quat_norm(q: vec4<f32>) -> vec4<f32> {\n  let l = length(q);\n  if (l <= 1e-12) { return vec4<f32>(0.0, 0.0, 0.0, 1.0); }\n  return q / l;\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn quat_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v - q.w * t + cross(q.xyz, t);\n}\n\nfn mat3_mul_vec(r0: vec3<f32>, r1: vec3<f32>, r2: vec3<f32>, v: vec3<f32>) -> vec3<f32> {\n  return vec3<f32>(dot(r0, v), dot(r1, v), dot(r2, v));\n}\n\nstruct RigidTransform {\n  pos: vec3<f32>,\n  rot: vec4<f32>,\n}\n\nfn integrate_body(\n  pos: vec3<f32>,\n  rot: vec4<f32>,\n  linVel: vec3<f32>,\n  angVel: vec3<f32>,\n  extF: vec3<f32>,\n  extT: vec3<f32>,\n  com: vec3<f32>,\n  i0: vec3<f32>, i1: vec3<f32>, i2: vec3<f32>,\n  invMass: f32,\n  invI0: vec3<f32>, invI1: vec3<f32>, invI2: vec3<f32>,\n  grav: vec3<f32>,\n  angDamping: f32,\n  dt: f32,\n) -> RigidTransform {\n  let xCom = pos + quat_rot(rot, com);\n  let gScale = select(0.0, 1.0, invMass != 0.0);\n  let v1 = linVel + (extF * invMass + grav * gScale) * dt;\n  let x1 = xCom + v1 * dt;\n\n  let wb = quat_rot_inv(rot, angVel);\n  let Iwb = mat3_mul_vec(i0, i1, i2, wb);\n  let tb = quat_rot_inv(rot, extT) - cross(wb, Iwb);\n  let invITb = mat3_mul_vec(invI0, invI1, invI2, tb);\n  let w1Raw = quat_rot(rot, wb + invITb * dt);\n  let damp = select(1.0, exp(-angDamping * dt), angDamping > 0.0);\n  let w1 = w1Raw * damp;\n  let wq = quat_mul(vec4<f32>(w1, 0.0), rot);\n  let r1 = quat_norm(rot + wq * (0.5 * dt));\n  let posNew = x1 - quat_rot(r1, com);\n  return RigidTransform(posNew, r1);\n}\n\n@compute @workgroup_size(64)\nfn rigid_predict(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= params.numBodies) { return; }\n\n  let pos = bodyPose[b * 2u].xyz;\n  let rot = bodyPose[b * 2u + 1u];\n\n  let mBase = b * 7u;\n  let com = bodyMassProps[mBase].xyz;\n  let i0 = bodyMassProps[mBase + 1u].xyz;\n  let invMass = bodyMassProps[mBase + 1u].w;\n  let i1 = bodyMassProps[mBase + 2u].xyz;\n  let flags = bitcast<u32>(bodyMassProps[mBase + 2u].w);\n  let i2 = bodyMassProps[mBase + 3u].xyz;\n  let invI0 = bodyMassProps[mBase + 4u].xyz;\n  let invI1 = bodyMassProps[mBase + 5u].xyz;\n  let invI2 = bodyMassProps[mBase + 6u].xyz;\n\n  if ((flags & 1u) != 0u || invMass == 0.0) {\n    // Preserve kinematic bodyPosePrev from prior substep so coupling and finalize observe\n    // caller-driven setTransform() motion; rigid_finalize advances bodyPosePrev after the substep.\n    bodyInertiaPose[b * 2u] = vec4<f32>(pos, 0.0);\n    bodyInertiaPose[b * 2u + 1u] = rot;\n    return;\n  }\n\n  bodyPosePrev[b * 2u] = vec4<f32>(pos, 0.0);\n  bodyPosePrev[b * 2u + 1u] = rot;\n\n  let v0 = bodyVel[b * 2u];\n  let v1 = bodyVel[b * 2u + 1u];\n  let linVel = v0.xyz;\n  let adaptScale = v0.w;\n  let angVel = v1.xyz;\n  let angDamp = v1.w;\n  let extF = bodyExtWrench[b * 2u].xyz;\n  let extT = bodyExtWrench[b * 2u + 1u].xyz;\n  let grav = vec3<f32>(params.gravityX, params.gravityY, params.gravityZ);\n\n  let inertiaTgt = integrate_body(pos, rot, linVel, angVel, extF, extT, com, i0, i1, i2, invMass, invI0, invI1, invI2, grav, angDamp, params.dt);\n  bodyInertiaPose[b * 2u] = vec4<f32>(inertiaTgt.pos, 0.0);\n  bodyInertiaPose[b * 2u + 1u] = inertiaTgt.rot;\n\n  var guess = inertiaTgt;\n  if (params.initMode == 1u) {\n    guess = integrate_body(pos, rot, linVel, angVel, extF, extT, com, i0, i1, i2, invMass, invI0, invI1, invI2, grav * adaptScale, angDamp, params.dt);\n  } else if (params.initMode == 0u) {\n    guess = integrate_body(pos, rot, linVel, angVel, vec3<f32>(0.0), vec3<f32>(0.0), com, i0, i1, i2, invMass, invI0, invI1, invI2, vec3<f32>(0.0), angDamp, params.dt);\n  }\n  bodyPose[b * 2u] = vec4<f32>(guess.pos, 0.0);\n  bodyPose[b * 2u + 1u] = guess.rot;\n}\n", ut = "// Rigid-body revolute joint angle_prev snapshot at substep start.\n// Separate module so bind group layouts stay clean (4 storage buffers <= 8).\n\nstruct JointAngleParams {\n  numJoints: u32,\n  _p0: u32,\n  _p1: u32,\n  _p2: u32,\n}\n\n@group(0) @binding(0) var<uniform> jParams: JointAngleParams;\n@group(0) @binding(1) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> bodyPoseRest: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> jointMeta: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read_write> jointControl: array<vec4<f32>>;\n\nconst TWO_PI: f32 = 6.283185307179586;\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(-q.xyz, q.w);\n}\n\nfn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(\n    a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,\n    a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,\n    a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,\n    a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,\n  );\n}\n\nfn quat_to_rot_vec(qIn: vec4<f32>) -> vec3<f32> {\n  let q = select(qIn, -qIn, qIn.w < 0.0);\n  let vLen = length(q.xyz);\n  if (vLen > 1e-12) {\n    let angle = 2.0 * atan2(vLen, q.w);\n    return (q.xyz / vLen) * angle;\n  }\n  return vec3<f32>(0.0);\n}\n\n@compute @workgroup_size(64)\nfn rigid_update_joint_angles(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let j = gid.x;\n  if (j >= jParams.numJoints) { return; }\n  let m0 = jointMeta[j * 8u];\n  let jType = bitcast<u32>(m0.x);\n  let enabled = bitcast<u32>(m0.y);\n  if (jType != 2u || enabled == 0u) { return; }\n\n  let pIdx = bitcast<i32>(m0.z);\n  let cIdx = bitcast<i32>(m0.w);\n  let restAngle = jointMeta[j * 8u + 1u].w;\n  let parentRot = jointMeta[j * 8u + 2u];\n  let childRot = jointMeta[j * 8u + 4u];\n  let axis = jointMeta[j * 8u + 5u].xyz;\n\n  var pQ = vec4<f32>(0.0, 0.0, 0.0, 1.0);\n  var pQRest = vec4<f32>(0.0, 0.0, 0.0, 1.0);\n  if (pIdx >= 0) {\n    let pu = u32(pIdx);\n    pQ = bodyPose[pu * 2u + 1u];\n    pQRest = bodyPoseRest[pu * 2u + 1u];\n  }\n  let cu = u32(cIdx);\n  let cQ = bodyPose[cu * 2u + 1u];\n  let cQRest = bodyPoseRest[cu * 2u + 1u];\n\n  let qWp = quat_mul(pQ, parentRot);\n  let qWc = quat_mul(cQ, childRot);\n  let qWpRest = quat_mul(pQRest, parentRot);\n  let qWcRest = quat_mul(cQRest, childRot);\n\n  let qRel = quat_mul(quat_conj(qWp), qWc);\n  let qRelRest = quat_mul(quat_conj(qWpRest), qWcRest);\n  let qAlign = quat_mul(qRel, quat_conj(qRelRest));\n  let kappa = quat_to_rot_vec(qAlign);\n\n  let ctrl = jointControl[j];\n  let rawAngle = dot(kappa, axis) + restAngle;\n  let unwrapped = rawAngle + TWO_PI * round((ctrl.z - rawAngle) / TWO_PI);\n  jointControl[j] = vec4<f32>(ctrl.x, ctrl.y, unwrapped, ctrl.w);\n}\n", dt = "// Rigid-body inertial force/torque evaluation + shape world-pose sync + rigid-vs-plane contact forces.\n// Storage buffers: <= 5 per entry point (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidForceParams {\n  dt: f32,\n  invDt: f32,\n  invDt2: f32,\n  frictionSmooth: f32,\n  numBodies: u32,\n  numShapes: u32,\n  numColliders: u32,\n  _pad: u32,\n}\n\n@group(0) @binding(0) var<uniform> fParams: RigidForceParams;\n@group(0) @binding(1) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> bodyInertiaPose: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read_write> bodyForceTorque: array<vec4<f32>>;\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(-q.xyz, q.w);\n}\n\nfn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(\n    a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,\n    a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,\n    a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,\n    a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,\n  );\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn relative_rotation(a: vec4<f32>, bIn: vec4<f32>) -> vec4<f32> {\n  let d = dot(a, bIn);\n  let b = select(bIn, -bIn, d < 0.0);\n  let diff = b - a;\n  let ax = -a.x;\n  let ay = -a.y;\n  let az = -a.z;\n  let aw = a.w;\n  return vec4<f32>(\n    aw * diff.x + ax * diff.w + ay * diff.z - az * diff.y,\n    aw * diff.y - ax * diff.z + ay * diff.w + az * diff.x,\n    aw * diff.z + ax * diff.y - ay * diff.x + az * diff.w,\n    dot(a, b),\n  );\n}\n\nfn quat_to_rot_vec(qIn: vec4<f32>) -> vec3<f32> {\n  let q = select(qIn, -qIn, qIn.w < 0.0);\n  let vLen = length(q.xyz);\n  if (vLen > 1e-12) {\n    let angle = 2.0 * atan2(vLen, q.w);\n    return (q.xyz / vLen) * angle;\n  }\n  return vec3<f32>(0.0);\n}\n\n@compute @workgroup_size(64)\nfn rigid_inertia_force(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= fParams.numBodies) { return; }\n\n  let mBase = b * 7u;\n  let com = bodyMassProps[mBase].xyz;\n  let mass = bodyMassProps[mBase].w;\n  let i0 = bodyMassProps[mBase + 1u].xyz;\n  let invMass = bodyMassProps[mBase + 1u].w;\n  let i1 = bodyMassProps[mBase + 2u].xyz;\n  let flags = bitcast<u32>(bodyMassProps[mBase + 2u].w);\n  let i2 = bodyMassProps[mBase + 3u].xyz;\n\n  if ((flags & 1u) != 0u || invMass == 0.0) {\n    bodyForceTorque[b * 2u] = vec4<f32>(0.0);\n    bodyForceTorque[b * 2u + 1u] = vec4<f32>(0.0);\n    return;\n  }\n\n  let pos = bodyPose[b * 2u].xyz;\n  let rot = bodyPose[b * 2u + 1u];\n  let posStar = bodyInertiaPose[b * 2u].xyz;\n  let rotStar = bodyInertiaPose[b * 2u + 1u];\n\n  let comW = pos + quat_rot(rot, com);\n  let comStar = posStar + quat_rot(rotStar, com);\n  let f = (comStar - comW) * (mass * fParams.invDt2);\n\n  // Differentiate 0.5 / dt^2 * ||log(R^T R_star)||_I^2 via inverse-transpose of SO(3) left Jacobian.\n  let theta = quat_to_rot_vec(relative_rotation(rot, rotStar));\n  let angle = length(theta);\n  var coeff = 1.0 / 12.0 + (angle * angle) / 720.0;\n  if (angle > 0.1) {\n    let half = 0.5 * angle;\n    coeff = (1.0 - half * cos(half) / sin(half)) / (angle * angle);\n  }\n  let iTheta = vec3<f32>(dot(i0, theta), dot(i1, theta), dot(i2, theta));\n  let turn = cross(theta, iTheta);\n  let tauBody = (iTheta + 0.5 * turn + coeff * cross(theta, turn)) * fParams.invDt2;\n  let tau = quat_rot(rot, tauBody);\n\n  bodyForceTorque[b * 2u] = vec4<f32>(f, 0.0);\n  bodyForceTorque[b * 2u + 1u] = vec4<f32>(tau, 0.0);\n}\n", ft = "// Plain-penalty joint force & torque evaluator for FIXED, BALL, REVOLUTE, PRISMATIC, DISTANCE joints.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct JointForceParams {\n  dt: f32,\n  invDt: f32,\n  numJoints: u32,\n  _pad: u32,\n}\n\n@group(0) @binding(0) var<uniform> jParams: JointForceParams;\n@group(0) @binding(1) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> bodyPosePrev: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> bodyPoseRest: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> jointMeta: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read> jointControl: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read_write> bodyForceTorqueAtomic: array<atomic<u32>>;\n\nconst TWO_PI: f32 = 6.283185307179586;\n\nfn atomicAddF32(idx: u32, val: f32) {\n  if (val == 0.0) { return; }\n  var oldBits = atomicLoad(&bodyForceTorqueAtomic[idx]);\n  loop {\n    let newBits = bitcast<u32>(bitcast<f32>(oldBits) + val);\n    let res = atomicCompareExchangeWeak(&bodyForceTorqueAtomic[idx], oldBits, newBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn addBodyWrench(bodyIdx: i32, f: vec3<f32>, tau: vec3<f32>) {\n  if (bodyIdx < 0) { return; }\n  let base = u32(bodyIdx) * 8u;\n  atomicAddF32(base + 0u, f.x);\n  atomicAddF32(base + 1u, f.y);\n  atomicAddF32(base + 2u, f.z);\n  atomicAddF32(base + 4u, tau.x);\n  atomicAddF32(base + 5u, tau.y);\n  atomicAddF32(base + 6u, tau.z);\n}\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(-q.xyz, q.w);\n}\n\nfn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(\n    a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,\n    a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,\n    a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,\n    a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,\n  );\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn quat_to_rot_vec(qIn: vec4<f32>) -> vec3<f32> {\n  let q = select(qIn, -qIn, qIn.w < 0.0);\n  let vLen = length(q.xyz);\n  if (vLen > 1e-12) {\n    let angle = 2.0 * atan2(vLen, q.w);\n    return (q.xyz / vLen) * angle;\n  }\n  return vec3<f32>(0.0);\n}\n\nfn quat_velocity(q: vec4<f32>, qPrev: vec4<f32>, invDt: f32) -> vec3<f32> {\n  return quat_to_rot_vec(quat_mul(q, quat_conj(qPrev))) * invDt;\n}\n\n// Column-major mat3x3<f32> in WGSL: m[col][row], so m * v = m[0]*v.x + m[1]*v.y + m[2]*v.z\nfn quat_to_mat3(q: vec4<f32>) -> mat3x3<f32> {\n  let x = q.x; let y = q.y; let z = q.z; let w = q.w;\n  let xx = x * x; let yy = y * y; let zz = z * z;\n  let xy = x * y; let xz = x * z; let yz = y * z;\n  let wx = w * x; let wy = w * y; let wz = w * z;\n  return mat3x3<f32>(\n    vec3<f32>(1.0 - 2.0 * (yy + zz), 2.0 * (xy + wz), 2.0 * (xz - wy)),\n    vec3<f32>(2.0 * (xy - wz), 1.0 - 2.0 * (xx + zz), 2.0 * (yz + wx)),\n    vec3<f32>(2.0 * (xz + wy), 2.0 * (yz - wx), 1.0 - 2.0 * (xx + yy)),\n  );\n}\n\nfn skew_mat3(v: vec3<f32>) -> mat3x3<f32> {\n  // Row 0: (0, -vz, vy), Row 1: (vz, 0, -vx), Row 2: (-vy, vx, 0)\n  return mat3x3<f32>(\n    vec3<f32>(0.0, v.z, -v.y),\n    vec3<f32>(-v.z, 0.0, v.x),\n    vec3<f32>(v.y, -v.x, 0.0),\n  );\n}\n\nfn right_jac_inv(kappa: vec3<f32>) -> mat3x3<f32> {\n  let theta = length(kappa);\n  let K = skew_mat3(kappa);\n  let K2 = K * K;\n  var b = 1.0 / 12.0;\n  if (theta >= 1e-4) {\n    let halfTheta = 0.5 * theta;\n    b = 1.0 / (theta * theta) - cos(halfTheta) / (2.0 * theta * sin(halfTheta));\n  }\n  let I = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));\n  return I + 0.5 * K + b * K2;\n}\n\nfn distance_beyond_range(len: f32, lower: f32, upper: f32) -> f32 {\n  var nearest = len;\n  if (upper >= 0.0) { nearest = min(nearest, upper); }\n  return len - max(nearest, lower);\n}\n\nfn eval_scalar_drive_limit(\n  q: f32,\n  rate: f32,\n  targetQ: f32,\n  targetQd: f32,\n  driveKe: f32,\n  driveKd: f32,\n  limitLower: f32,\n  limitUpper: f32,\n  limitKe: f32,\n  limitKd: f32,\n) -> f32 {\n  var f = 0.0;\n  if (driveKe > 0.0 || driveKd > 0.0) {\n    f = f + driveKe * (q - targetQ) + driveKd * (rate - targetQd);\n  }\n  if (limitKe > 0.0) {\n    if (limitLower > -1e20 && q < limitLower) {\n      let limF = limitKe * (q - limitLower) + limitKd * rate;\n      if (limF < 0.0) { f = f + limF; }\n    } else if (limitUpper < 1e20 && q > limitUpper) {\n      let limF = limitKe * (q - limitUpper) + limitKd * rate;\n      if (limF > 0.0) { f = f + limF; }\n    }\n  }\n  return f;\n}\n\n@compute @workgroup_size(64)\nfn rigid_joint_forces(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let j = gid.x;\n  if (j >= jParams.numJoints) { return; }\n\n  let m0 = jointMeta[j * 8u];\n  let jType = bitcast<u32>(m0.x);\n  let enabled = bitcast<u32>(m0.y);\n  if (enabled == 0u) { return; }\n  let pIdx = bitcast<i32>(m0.z);\n  let cIdx = bitcast<i32>(m0.w);\n\n  let m1 = jointMeta[j * 8u + 1u];\n  let pAnchor = m1.xyz;\n  let restAngle = m1.w;\n  let pJointRot = jointMeta[j * 8u + 2u];\n  let m3 = jointMeta[j * 8u + 3u];\n  let cAnchor = m3.xyz;\n  let linearKe = m3.w;\n  let cJointRot = jointMeta[j * 8u + 4u];\n  let m5 = jointMeta[j * 8u + 5u];\n  let axis = m5.xyz;\n  let angularKe = m5.w;\n  let m6 = jointMeta[j * 8u + 6u];\n  let linearKd = m6.x;\n  let angularKd = m6.y;\n  let limitLower = m6.z;\n  let limitUpper = m6.w;\n  let m7 = jointMeta[j * 8u + 7u];\n  let limitKe = m7.x;\n  let limitKd = m7.y;\n  let driveKe = m7.z;\n  let driveKd = m7.w;\n  let ctrl = jointControl[j];\n\n  var pPos = vec3<f32>(0.0);\n  var pRot = vec4<f32>(0.0, 0.0, 0.0, 1.0);\n  var pPosPrev = vec3<f32>(0.0);\n  var pRotPrev = vec4<f32>(0.0, 0.0, 0.0, 1.0);\n  var pCom = vec3<f32>(0.0);\n  if (pIdx >= 0) {\n    let pu = u32(pIdx);\n    pPos = bodyPose[pu * 2u].xyz;\n    pRot = bodyPose[pu * 2u + 1u];\n    pPosPrev = bodyPosePrev[pu * 2u].xyz;\n    pRotPrev = bodyPosePrev[pu * 2u + 1u];\n    pCom = bodyMassProps[pu * 7u].xyz;\n  }\n\n  let cu = u32(cIdx);\n  let cPos = bodyPose[cu * 2u].xyz;\n  let cRot = bodyPose[cu * 2u + 1u];\n  let cPosPrev = bodyPosePrev[cu * 2u].xyz;\n  let cRotPrev = bodyPosePrev[cu * 2u + 1u];\n  let cCom = bodyMassProps[cu * 7u].xyz;\n\n  let xWp = pPos + quat_rot(pRot, pAnchor);\n  let qWp = quat_mul(pRot, pJointRot);\n  let xWc = cPos + quat_rot(cRot, cAnchor);\n  let qWc = quat_mul(cRot, cJointRot);\n\n  let xWpPrev = pPosPrev + quat_rot(pRotPrev, pAnchor);\n  let qWpPrev = quat_mul(pRotPrev, pJointRot);\n  let xWcPrev = cPosPrev + quat_rot(cRotPrev, cAnchor);\n  let qWcPrev = quat_mul(cRotPrev, cJointRot);\n\n  let comWp = select(vec3<f32>(0.0), pPos + quat_rot(pRot, pCom), pIdx >= 0);\n  let comWc = cPos + quat_rot(cRot, cCom);\n  let rP = xWp - comWp;\n  let rC = xWc - comWc;\n\n  // DISTANCE joint (type == 4)\n  if (jType == 4u) {\n    let offset = xWc - xWp;\n    let len = sqrt(dot(offset, offset) + 1e-24);\n    let beyond = distance_beyond_range(len, limitLower, limitUpper);\n    if (beyond == 0.0) { return; }\n    var load = linearKe * beyond;\n    if (linearKd > 0.0) {\n      let offPrev = xWcPrev - xWpPrev;\n      let lenPrev = sqrt(dot(offPrev, offPrev) + 1e-24);\n      load = load + (linearKd * jParams.invDt) * (beyond - distance_beyond_range(lenPrev, limitLower, limitUpper));\n    }\n    let fP = offset * (load / len);\n    addBodyWrench(pIdx, fP, cross(rP, fP));\n    addBodyWrench(cIdx, -fP, cross(rC, -fP));\n    return;\n  }\n\n  let C = xWc - xWp;\n  let dCdt = (C - (xWcPrev - xWpPrev)) * jParams.invDt;\n\n  var fAttach = vec3<f32>(0.0);\n  if (jType == 3u) {\n    // PRISMATIC: project perpendicular to world axis\n    let axisW = quat_rot(qWp, axis);\n    let dAlong = dot(C, axisW);\n    let cPerp = C - axisW * dAlong;\n    if (linearKe > 0.0 || linearKd > 0.0) {\n      fAttach = cPerp * linearKe;\n      if (linearKd > 0.0) {\n        let dPerp = dCdt - axisW * dot(dCdt, axisW);\n        fAttach = fAttach + dPerp * linearKd;\n      }\n    }\n    let ddDt = dot(dCdt, axisW);\n    let fScalar = eval_scalar_drive_limit(dAlong, ddDt, ctrl.x, ctrl.y, driveKe, driveKd, limitLower, limitUpper, limitKe, limitKd);\n    fAttach = fAttach + axisW * fScalar;\n  } else {\n    // FIXED, BALL, REVOLUTE: isotropic 3D anchor constraint\n    if (linearKe > 0.0 || linearKd > 0.0) {\n      fAttach = C * linearKe + dCdt * linearKd;\n    }\n  }\n\n  var tauP = cross(rP, fAttach);\n  var tauC = cross(rC, -fAttach);\n\n  // Angular constraints (FIXED=0, REVOLUTE=2, PRISMATIC=3)\n  if (jType != 1u) {\n    var pRotRest = vec4<f32>(0.0, 0.0, 0.0, 1.0);\n    if (pIdx >= 0) {\n      pRotRest = bodyPoseRest[u32(pIdx) * 2u + 1u];\n    }\n    let cRotRest = bodyPoseRest[cu * 2u + 1u];\n    let qWpRest = quat_mul(pRotRest, pJointRot);\n    let qWcRest = quat_mul(cRotRest, cJointRot);\n\n    let qRel = quat_mul(quat_conj(qWp), qWc);\n    let qRelRest = quat_mul(quat_conj(qWpRest), qWcRest);\n    var qAlign = quat_mul(qRel, quat_conj(qRelRest));\n    if (qAlign.w < 0.0) { qAlign = -qAlign; }\n    let kappa = quat_to_rot_vec(qAlign);\n\n    let jrInv = right_jac_inv(kappa);\n    let jWorld = quat_to_mat3(qWp) * (quat_to_mat3(qAlign) * transpose(jrInv));\n    let omegaP = quat_velocity(qWp, qWpPrev, jParams.invDt);\n    let omegaC = quat_velocity(qWc, qWcPrev, jParams.invDt);\n    let dKappaDt = transpose(jWorld) * (omegaC - omegaP);\n\n    var tauAngP = vec3<f32>(0.0);\n    if (jType == 2u) {\n      // REVOLUTE: constrain perpendicular to local axis + optional drive/limits\n      let ka = dot(kappa, axis);\n      let kPerp = kappa - axis * ka;\n      var fLocal = kPerp * angularKe;\n      if (angularKd > 0.0) {\n        let dkPerp = dKappaDt - axis * dot(dKappaDt, axis);\n        fLocal = fLocal + dkPerp * angularKd;\n      }\n      tauAngP = jWorld * fLocal;\n\n      let hasDrive = (driveKe > 0.0 || driveKd > 0.0);\n      let hasLimits = (limitKe > 0.0 && (limitLower > -1e20 || limitUpper < 1e20));\n      if (hasDrive || hasLimits) {\n        let rawAngle = ka + restAngle;\n        let thetaAbs = rawAngle + TWO_PI * round((ctrl.z - rawAngle) / TWO_PI);\n        let dThetaDt = dot(dKappaDt, axis);\n        let fScalar = eval_scalar_drive_limit(thetaAbs, dThetaDt, ctrl.x, ctrl.y, driveKe, driveKd, limitLower, limitUpper, limitKe, limitKd);\n        tauAngP = tauAngP + (jWorld * axis) * fScalar;\n      }\n    } else {\n      // FIXED or PRISMATIC: lock all 3 angular DOFs\n      var fLocal = kappa * angularKe;\n      if (angularKd > 0.0) {\n        fLocal = fLocal + dKappaDt * angularKd;\n      }\n      tauAngP = jWorld * fLocal;\n    }\n\n    tauP = tauP + tauAngP;\n    tauC = tauC - tauAngP;\n  }\n\n  addBodyWrench(pIdx, fAttach, tauP);\n  addBodyWrench(cIdx, -fAttach, tauC);\n}\n", pt = "// Sync dynamic rigid primitive shapes to world-space poses for plane contacts,\n// two-way deformable coupling, and future rigid-rigid narrowphase.\n// Storage buffers: 5 (<= 8 WebGPU baseline limit).\n\nstruct SyncShapeParams {\n  numShapes: u32,\n  _p0: u32,\n  _p1: u32,\n  _p2: u32,\n}\n\n@group(0) @binding(0) var<uniform> sParams: SyncShapeParams;\n@group(0) @binding(1) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> bodyPosePrev: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> rigidShapes: array<vec4<f32>>; // 4 vec4s/shape\n// Output: 6 vec4s/shape:\n//   [0] curPos.xyz, bitcast(bodyIdx)\n//   [1] curRot.xyzw\n//   [2] prevPos.xyz, bitcast(shapeType | (kinematic << 8))\n//   [3] prevRot.xyzw\n//   [4] comW.xyz, friction\n//   [5] extents.xyz, margin (and ke/kd copied in [6] -> let's use 7 vec4s/shape so plane contacts need only 1 buffer!)\n@group(0) @binding(5) var<storage, read_write> shapeWorld: array<vec4<f32>>;\n\nfn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(\n    a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,\n    a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,\n    a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,\n    a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,\n  );\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\n@compute @workgroup_size(64)\nfn rigid_sync_shapes(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let s = gid.x;\n  if (s >= sParams.numShapes) { return; }\n\n  let inBase = s * 4u;\n  let m0 = rigidShapes[inBase + 0u];\n  let m1 = rigidShapes[inBase + 1u];\n  let m2 = rigidShapes[inBase + 2u];\n  let m3 = rigidShapes[inBase + 3u];\n\n  let bodyIdx = bitcast<u32>(m0.x);\n  let shapeType = bitcast<u32>(m0.y);\n  let friction = m0.z;\n  let margin = m0.w;\n  let localPos = m1.xyz;\n  let ke = m1.w;\n  let localRot = m2;\n  let extents = m3.xyz;\n  let kd = m3.w;\n\n  let bPos = bodyPose[bodyIdx * 2u].xyz;\n  let bRot = bodyPose[bodyIdx * 2u + 1u];\n  let bPosPrev = bodyPosePrev[bodyIdx * 2u].xyz;\n  let bRotPrev = bodyPosePrev[bodyIdx * 2u + 1u];\n  let comLocal = bodyMassProps[bodyIdx * 7u].xyz;\n  let bodyFlags = bitcast<u32>(bodyMassProps[bodyIdx * 7u + 2u].w);\n  let colFilter = bodyMassProps[bodyIdx * 7u + 3u].w;\n  let isKin = bodyFlags & 1u;\n\n  let curPos = bPos + quat_rot(bRot, localPos);\n  let curRot = quat_mul(bRot, localRot);\n  let prevPos = bPosPrev + quat_rot(bRotPrev, localPos);\n  let prevRot = quat_mul(bRotPrev, localRot);\n  let comW = bPos + quat_rot(bRot, comLocal);\n\n  let outBase = s * 7u;\n  shapeWorld[outBase + 0u] = vec4<f32>(curPos, bitcast<f32>(bodyIdx));\n  shapeWorld[outBase + 1u] = curRot;\n  shapeWorld[outBase + 2u] = vec4<f32>(prevPos, bitcast<f32>(shapeType | (isKin << 8u)));\n  shapeWorld[outBase + 3u] = prevRot;\n  shapeWorld[outBase + 4u] = vec4<f32>(comW, friction);\n  shapeWorld[outBase + 5u] = vec4<f32>(extents, margin);\n  shapeWorld[outBase + 6u] = vec4<f32>(ke, kd, colFilter, 0.0);\n}\n", mt = "// Dynamic rigid primitive shapes vs static/kinematic plane colliders.\n// Quadratic penalty (N = ke * pen) + approach damping + isotropic Coulomb friction.\n// Storage buffers: 3 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidPlaneParams {\n  invDt: f32,\n  frictionSmooth: f32,\n  numShapes: u32,\n  numColliders: u32,\n}\n\nstruct AnalyticCollider {\n  info: vec4<f32>,\n  p0: vec4<f32>,\n  p1: vec4<f32>,\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,\n  prevQuat: vec4<f32>,\n}\n\n@group(0) @binding(0) var<uniform> pParams: RigidPlaneParams;\n@group(0) @binding(1) var<storage, read> shapeWorld: array<vec4<f32>>; // 7 vec4s/shape\n@group(0) @binding(2) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(3) var<storage, read_write> bodyForceTorqueAtomic: array<atomic<u32>>;\n\nfn atomicAddF32(idx: u32, val: f32) {\n  if (val == 0.0) { return; }\n  var oldBits = atomicLoad(&bodyForceTorqueAtomic[idx]);\n  loop {\n    let newBits = bitcast<u32>(bitcast<f32>(oldBits) + val);\n    let res = atomicCompareExchangeWeak(&bodyForceTorqueAtomic[idx], oldBits, newBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn friction_force(mu: f32, load: f32, n: vec3<f32>, rel: vec3<f32>, eps: f32) -> vec3<f32> {\n  let t = rel - dot(rel, n) * n;\n  let dist = length(t);\n  if (dist <= 0.0 || mu <= 0.0 || load <= 0.0) { return vec3<f32>(0.0); }\n  var mag = mu * load;\n  if (dist < eps && eps > 0.0) {\n    let r = dist / eps;\n    mag = mag * r * (2.0 - r);\n  }\n  return t * (-mag / dist);\n}\n\nstruct WrenchAcc {\n  f: vec3<f32>,\n  tau: vec3<f32>,\n}\n\nfn eval_pt_plane(\n  localPt: vec3<f32>,\n  radius: f32,\n  curPos: vec3<f32>, curRot: vec4<f32>,\n  prevPos: vec3<f32>, prevRot: vec4<f32>,\n  comW: vec3<f32>,\n  n: vec3<f32>, offset: f32, planeDisp: vec3<f32>,\n  ke: f32, kd: f32, mu: f32, margin: f32,\n  invDt: f32, eps: f32,\n) -> WrenchAcc {\n  let ptW = curPos + quat_rot(curRot, localPt);\n  let sep = dot(ptW, n) - offset - radius - margin;\n  let pen = -sep;\n  if (pen <= 0.0) { return WrenchAcc(vec3<f32>(0.0), vec3<f32>(0.0)); }\n  let load = ke * pen;\n  let ptWPrev = prevPos + quat_rot(prevRot, localPt);\n  let surfOff = n * (-radius);\n  let xSurf = ptW + surfOff;\n  let xSurfPrev = ptWPrev + surfOff;\n  let rel = (xSurf - xSurfPrev) - planeDisp;\n  let approach = dot(rel, n) * invDt;\n  var fNormMag = load;\n  if (kd > 0.0 && approach < 0.0) {\n    fNormMag = fNormMag - kd * approach;\n  }\n  let fN = n * fNormMag;\n  let fT = friction_force(mu, load, n, rel, eps);\n  let fTot = fN + fT;\n  let tau = cross(ptW - comW, fN) + cross(xSurf - comW, fT);\n  return WrenchAcc(fTot, tau);\n}\n\n@compute @workgroup_size(64)\nfn rigid_plane_contacts(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let s = gid.x;\n  if (s >= pParams.numShapes || pParams.numColliders == 0u) { return; }\n\n  let base = s * 7u;\n  let w0 = shapeWorld[base + 0u];\n  let curPos = w0.xyz;\n  let bodyIdx = bitcast<u32>(w0.w);\n  let curRot = shapeWorld[base + 1u];\n  let w2 = shapeWorld[base + 2u];\n  let prevPos = w2.xyz;\n  let packed = bitcast<u32>(w2.w);\n  let shapeType = packed & 0xffu;\n  let isKin = (packed >> 8u) & 1u;\n  if (isKin != 0u) { return; }\n\n  let prevRot = shapeWorld[base + 3u];\n  let w4 = shapeWorld[base + 4u];\n  let comW = w4.xyz;\n  let shFric = w4.w;\n  let w5 = shapeWorld[base + 5u];\n  let extents = w5.xyz;\n  let margin = w5.w;\n  let w6 = shapeWorld[base + 6u];\n  let ke = w6.x;\n  let kd = w6.y;\n  let shFilt = bitcast<u32>(w6.z);\n  let shGrp = shFilt & 0xffffu;\n  let shMsk = (shFilt >> 16u) & 0xffffu;\n\n  var sumF = vec3<f32>(0.0);\n  var sumT = vec3<f32>(0.0);\n\n  for (var cIdx = 0u; cIdx < pParams.numColliders; cIdx = cIdx + 1u) {\n    let col = colliders[cIdx];\n    if (col.info.y < 0.5) { continue; }\n    let ctype = u32(col.info.x + 0.5);\n    if (ctype != 0u) { continue; } // planes only\n    let colFilt = bitcast<u32>(col.p0.w);\n    let colGrp = colFilt & 0xffffu;\n    let colMsk = (colFilt >> 16u) & 0xffffu;\n    if ((colGrp & shMsk) == 0u || (shGrp & colMsk) == 0u) { continue; }\n\n    let n = col.p0.xyz;\n    let offset = col.p1.x;\n    let planeDisp = n * (col.p1.x - col.prevP1.x);\n    let mu = 0.5 * (shFric + col.info.z);\n\n    if (shapeType == 0u) {\n      // Sphere\n      let r = eval_pt_plane(vec3<f32>(0.0), extents.x, curPos, curRot, prevPos, prevRot, comW, n, offset, planeDisp, ke, kd, mu, margin, pParams.invDt, pParams.frictionSmooth);\n      sumF = sumF + r.f; sumT = sumT + r.tau;\n    } else if (shapeType == 2u) {\n      // Capsule along local Y\n      let r0 = eval_pt_plane(vec3<f32>(0.0, -extents.y, 0.0), extents.x, curPos, curRot, prevPos, prevRot, comW, n, offset, planeDisp, ke, kd, mu, margin, pParams.invDt, pParams.frictionSmooth);\n      let r1 = eval_pt_plane(vec3<f32>(0.0, extents.y, 0.0), extents.x, curPos, curRot, prevPos, prevRot, comW, n, offset, planeDisp, ke, kd, mu, margin, pParams.invDt, pParams.frictionSmooth);\n      sumF = sumF + r0.f + r1.f; sumT = sumT + r0.tau + r1.tau;\n    } else {\n      // Box: 8 corners\n      let hx = extents.x; let hy = extents.y; let hz = extents.z;\n      for (var bit = 0u; bit < 8u; bit = bit + 1u) {\n        let sx = select(-1.0, 1.0, (bit & 1u) != 0u);\n        let sy = select(-1.0, 1.0, (bit & 2u) != 0u);\n        let sz = select(-1.0, 1.0, (bit & 4u) != 0u);\n        let r = eval_pt_plane(vec3<f32>(sx * hx, sy * hy, sz * hz), 0.0, curPos, curRot, prevPos, prevRot, comW, n, offset, planeDisp, ke, kd, mu, margin, pParams.invDt, pParams.frictionSmooth);\n        sumF = sumF + r.f; sumT = sumT + r.tau;\n      }\n    }\n  }\n\n  let outBase = bodyIdx * 8u;\n  atomicAddF32(outBase + 0u, sumF.x);\n  atomicAddF32(outBase + 1u, sumF.y);\n  atomicAddF32(outBase + 2u, sumF.z);\n  atomicAddF32(outBase + 4u, sumT.x);\n  atomicAddF32(outBase + 5u, sumT.y);\n  atomicAddF32(outBase + 6u, sumT.z);\n}\n", ht = "// Rigid-rigid & rigid-analytic broadphase pair generation + indirect dispatch setup.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidBroadphaseParams {\n  numShapes: u32,\n  numColliders: u32,\n  pairCap: u32,\n  contactCap: u32,\n  queryGap: f32,\n  _p0: f32,\n  _p1: f32,\n  _p2: f32,\n}\n\nstruct AnalyticCollider {\n  info: vec4<f32>,\n  p0: vec4<f32>,\n  p1: vec4<f32>,\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,\n  prevQuat: vec4<f32>,\n}\n\nstruct Aabb {\n  bMin: vec3<f32>,\n  bMax: vec3<f32>,\n}\n\n@group(0) @binding(0) var<uniform> bp: RigidBroadphaseParams;\n@group(0) @binding(1) var<storage, read> shapeWorld: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(3) var<storage, read> excludedRowPtr: array<u32>;\n@group(0) @binding(4) var<storage, read> excludedColIdx: array<u32>;\n@group(0) @binding(5) var<storage, read_write> candidatePairs: array<vec2<u32>>;\n// rigidContactMeta[0] = numPairs (per substep)\n// rigidContactMeta[1] = numContacts (per substep)\n// rigidContactMeta[2] = pairOverflow (sticky until cleared by CPU)\n// rigidContactMeta[3] = contactOverflow (sticky until cleared by CPU)\n@group(0) @binding(6) var<storage, read_write> rigidContactMeta: array<atomic<u32>>;\n// rigidIndirectArgs[0..2] = narrowphase dispatch (x, y, z)\n// rigidIndirectArgs[4..6] = contactsEval dispatch (x, y, z)\n@group(0) @binding(7) var<storage, read_write> rigidIndirectArgs: array<u32>;\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn shape_aabb(shapeType: u32, pos: vec3<f32>, rot: vec4<f32>, ext: vec3<f32>, pad: f32) -> Aabb {\n  if (shapeType == 0u) {\n    let r = vec3<f32>(ext.x + pad);\n    return Aabb(pos - r, pos + r);\n  }\n  if (shapeType == 2u) {\n    let ax = quat_rot(rot, vec3<f32>(0.0, 1.0, 0.0));\n    let half = abs(ax) * ext.y + vec3<f32>(ext.x + pad);\n    return Aabb(pos - half, pos + half);\n  }\n  let ax = quat_rot(rot, vec3<f32>(1.0, 0.0, 0.0));\n  let ay = quat_rot(rot, vec3<f32>(0.0, 1.0, 0.0));\n  let az = quat_rot(rot, vec3<f32>(0.0, 0.0, 1.0));\n  let half = abs(ax) * ext.x + abs(ay) * ext.y + abs(az) * ext.z + vec3<f32>(pad);\n  return Aabb(pos - half, pos + half);\n}\n\nfn aabb_overlap(a: Aabb, b: Aabb) -> bool {\n  return all(a.bMin <= b.bMax) && all(a.bMax >= b.bMin);\n}\n\nfn is_body_pair_excluded(b0: u32, b1: u32) -> bool {\n  let start = excludedRowPtr[b0];\n  let end = excludedRowPtr[b0 + 1u];\n  for (var k = start; k < end; k = k + 1u) {\n    if (excludedColIdx[k] == b1) { return true; }\n  }\n  return false;\n}\n\n@compute @workgroup_size(1)\nfn rigid_broadphase_clear() {\n  atomicStore(&rigidContactMeta[0], 0u);\n  atomicStore(&rigidContactMeta[1], 0u);\n  rigidIndirectArgs[0] = 0u;\n  rigidIndirectArgs[1] = 1u;\n  rigidIndirectArgs[2] = 1u;\n  rigidIndirectArgs[3] = 0u;\n  rigidIndirectArgs[4] = 0u;\n  rigidIndirectArgs[5] = 1u;\n  rigidIndirectArgs[6] = 1u;\n  rigidIndirectArgs[7] = 0u;\n}\n\n@compute @workgroup_size(8, 8)\nfn rigid_broadphase_shapes(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let s0 = gid.x;\n  let s1 = gid.y;\n  if (s0 >= s1 || s1 >= bp.numShapes) { return; }\n\n  let base0 = s0 * 7u;\n  let base1 = s1 * 7u;\n  let w00 = shapeWorld[base0 + 0u];\n  let w10 = shapeWorld[base1 + 0u];\n  let b0 = bitcast<u32>(w00.w);\n  let b1 = bitcast<u32>(w10.w);\n  if (b0 == b1) { return; }\n\n  let packed0 = bitcast<u32>(shapeWorld[base0 + 2u].w);\n  let packed1 = bitcast<u32>(shapeWorld[base1 + 2u].w);\n  let kin0 = (packed0 >> 8u) & 1u;\n  let kin1 = (packed1 >> 8u) & 1u;\n  if (kin0 != 0u && kin1 != 0u) { return; }\n\n  let filt0 = bitcast<u32>(shapeWorld[base0 + 6u].z);\n  let filt1 = bitcast<u32>(shapeWorld[base1 + 6u].z);\n  let grp0 = filt0 & 0xffffu;\n  let msk0 = (filt0 >> 16u) & 0xffffu;\n  let grp1 = filt1 & 0xffffu;\n  let msk1 = (filt1 >> 16u) & 0xffffu;\n  if ((grp0 & msk1) == 0u || (grp1 & msk0) == 0u) { return; }\n\n  if (is_body_pair_excluded(b0, b1)) { return; }\n\n  let halfGap = 0.5 * bp.queryGap;\n  let t0 = packed0 & 0xffu;\n  let t1 = packed1 & 0xffu;\n  let rot0 = shapeWorld[base0 + 1u];\n  let rot1 = shapeWorld[base1 + 1u];\n  let extM0 = shapeWorld[base0 + 5u];\n  let extM1 = shapeWorld[base1 + 5u];\n\n  let ab0 = shape_aabb(t0, w00.xyz, rot0, extM0.xyz, extM0.w + halfGap);\n  let ab1 = shape_aabb(t1, w10.xyz, rot1, extM1.xyz, extM1.w + halfGap);\n  if (!aabb_overlap(ab0, ab1)) { return; }\n\n  let slot = atomicAdd(&rigidContactMeta[0], 1u);\n  if (slot < bp.pairCap) {\n    candidatePairs[slot] = vec2<u32>(s0, s1);\n  } else {\n    atomicAdd(&rigidContactMeta[2], 1u);\n  }\n}\n\n@compute @workgroup_size(64)\nfn rigid_broadphase_colliders(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let total = bp.numColliders * bp.numShapes;\n  let idx = gid.x;\n  if (idx >= total || bp.numShapes == 0u || bp.numColliders == 0u) { return; }\n\n  let cIdx = idx / bp.numShapes;\n  let s = idx - cIdx * bp.numShapes;\n\n  let col = colliders[cIdx];\n  let cType = u32(col.info.x + 0.5);\n  let enabled = col.info.y > 0.5;\n  if (!enabled || cType == 0u) { return; } // skip disabled and planes (handled by rigidPlaneContacts)\n\n  let base = s * 7u;\n  let packed = bitcast<u32>(shapeWorld[base + 2u].w);\n  let isKin = (packed >> 8u) & 1u;\n  if (isKin != 0u) { return; }\n\n  let colFilt = bitcast<u32>(col.p0.w);\n  let shFilt = bitcast<u32>(shapeWorld[base + 6u].z);\n  let colGrp = colFilt & 0xffffu;\n  let colMsk = (colFilt >> 16u) & 0xffffu;\n  let shGrp = shFilt & 0xffffu;\n  let shMsk = (shFilt >> 16u) & 0xffffu;\n  if ((colGrp & shMsk) == 0u || (shGrp & colMsk) == 0u) { return; }\n\n  let halfGap = 0.5 * bp.queryGap;\n  var colAb: Aabb;\n  if (cType == 1u) {\n    // Sphere\n    let r = vec3<f32>(col.info.w + halfGap);\n    colAb = Aabb(col.p0.xyz - r, col.p0.xyz + r);\n  } else if (cType == 2u) {\n    // Capsule\n    let r = vec3<f32>(col.info.w + halfGap);\n    colAb = Aabb(min(col.p0.xyz, col.p1.xyz) - r, max(col.p0.xyz, col.p1.xyz) + r);\n  } else if (cType == 3u) {\n    // Box\n    colAb = shape_aabb(1u, col.p0.xyz, col.quat, col.p1.xyz, halfGap);\n  } else {\n    // Cylinder (type == 4) bounded by box [radius, halfHeight, radius]\n    let cylExt = vec3<f32>(col.info.w, col.p1.x, col.info.w);\n    colAb = shape_aabb(1u, col.p0.xyz, col.quat, cylExt, halfGap);\n  }\n\n  let shType = packed & 0xffu;\n  let shPos = shapeWorld[base + 0u].xyz;\n  let shRot = shapeWorld[base + 1u];\n  let extM = shapeWorld[base + 5u];\n  let shAb = shape_aabb(shType, shPos, shRot, extM.xyz, extM.w + halfGap);\n  if (!aabb_overlap(colAb, shAb)) { return; }\n\n  let slot = atomicAdd(&rigidContactMeta[0], 1u);\n  if (slot < bp.pairCap) {\n    candidatePairs[slot] = vec2<u32>(0x80000000u | cIdx, s);\n  } else {\n    atomicAdd(&rigidContactMeta[2], 1u);\n  }\n}\n\n@compute @workgroup_size(1)\nfn rigid_broadphase_finalize() {\n  let nPairs = min(atomicLoad(&rigidContactMeta[0]), bp.pairCap);\n  rigidIndirectArgs[0] = (nPairs + 63u) / 64u;\n  rigidIndirectArgs[1] = 1u;\n  rigidIndirectArgs[2] = 1u;\n}\n", gt = "// Exact WGSL narrowphase for all 6 rigid primitive pairs ({sphere, box, capsule})\n// plus rigid-vs-analytic ({sphere, capsule, box, cylinder}) colliders.\n// Mirrors `src/core/cpu/rigidContacts.ts` 1:1.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidNarrowphaseParams {\n  pairCap: u32,\n  contactCap: u32,\n  queryGap: f32,\n  _p0: f32,\n}\n\nstruct AnalyticCollider {\n  info: vec4<f32>,\n  p0: vec4<f32>,\n  p1: vec4<f32>,\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,\n  prevQuat: vec4<f32>,\n}\n\nstruct RawContact {\n  p0W: vec3<f32>,\n  p1W: vec3<f32>,\n  normal: vec3<f32>,\n}\n\nstruct RawList {\n  count: u32,\n  items: array<RawContact, 4>,\n}\n\n@group(0) @binding(0) var<uniform> np: RigidNarrowphaseParams;\n@group(0) @binding(1) var<storage, read> shapeWorld: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(4) var<storage, read> candidatePairs: array<vec2<u32>>;\n// Output: 6 vec4<f32> per contact (96 bytes)\n@group(0) @binding(5) var<storage, read_write> rigidContacts: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read_write> rigidContactMeta: array<atomic<u32>>;\n@group(0) @binding(7) var<storage, read_write> rigidIndirectArgs: array<u32>;\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn quat_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v - q.w * t + cross(q.xyz, t);\n}\n\nfn transform_pt(pos: vec3<f32>, rot: vec4<f32>, p: vec3<f32>) -> vec3<f32> {\n  return pos + quat_rot(rot, p);\n}\n\nfn inv_transform_pt(pos: vec3<f32>, rot: vec4<f32>, pW: vec3<f32>) -> vec3<f32> {\n  return quat_rot_inv(rot, pW - pos);\n}\n\nfn normalize_or(v: vec3<f32>, fallback: vec3<f32>) -> vec3<f32> {\n  let l = length(v);\n  if (l > 1e-7) { return v / l; }\n  return fallback;\n}\n\nfn any_perp(u: vec3<f32>) -> vec3<f32> {\n  let refV = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(u.x) < 0.8);\n  return normalize_or(cross(u, refV), vec3<f32>(0.0, 1.0, 0.0));\n}\n\nfn quat_from_to_unit_y(dir: vec3<f32>) -> vec4<f32> {\n  let d = dir.y;\n  if (d > 1.0 - 1e-6) { return vec4<f32>(0.0, 0.0, 0.0, 1.0); }\n  if (d < -1.0 + 1e-6) { return vec4<f32>(1.0, 0.0, 0.0, 0.0); }\n  let q = vec4<f32>(dir.z, 0.0, -dir.x, 1.0 + d);\n  return q / length(q);\n}\n\nfn vec3_get(v: vec3<f32>, idx: u32) -> f32 {\n  if (idx == 0u) { return v.x; }\n  if (idx == 1u) { return v.y; }\n  return v.z;\n}\n\nfn vec3_set(v: vec3<f32>, idx: u32, val: f32) -> vec3<f32> {\n  var r = v;\n  if (idx == 0u) { r.x = val; }\n  else if (idx == 1u) { r.y = val; }\n  else { r.z = val; }\n  return r;\n}\n\nfn push_raw(list: ptr<function, RawList>, p0W: vec3<f32>, p1W: vec3<f32>, n: vec3<f32>) {\n  let idx = (*list).count;\n  if (idx < 4u) {\n    (*list).items[idx] = RawContact(p0W, p1W, n);\n    (*list).count = idx + 1u;\n  }\n}\n\nstruct SegSegResult {\n  c1: vec3<f32>,\n  c2: vec3<f32>,\n}\n\nfn closest_pts_segments(p1: vec3<f32>, q1: vec3<f32>, p2: vec3<f32>, q2: vec3<f32>) -> SegSegResult {\n  let d1 = q1 - p1;\n  let d2 = q2 - p2;\n  let r = p1 - p2;\n  let a = dot(d1, d1);\n  let e = dot(d2, d2);\n  let f = dot(d2, r);\n  let eps = 1e-12;\n\n  var s = 0.0;\n  var t = 0.0;\n  if (a <= eps && e <= eps) {\n    return SegSegResult(p1, p2);\n  }\n  if (a <= eps) {\n    s = 0.0;\n    t = clamp(f / e, 0.0, 1.0);\n  } else {\n    let c = dot(d1, r);\n    if (e <= eps) {\n      t = 0.0;\n      s = clamp(-c / a, 0.0, 1.0);\n    } else {\n      let b = dot(d1, d2);\n      let denom = a * e - b * b;\n      if (denom > 1e-12) {\n        s = clamp((b * f - c * e) / denom, 0.0, 1.0);\n      } else {\n        s = 0.0;\n      }\n      t = (b * s + f) / e;\n      if (t < 0.0) {\n        t = 0.0;\n        s = clamp(-c / a, 0.0, 1.0);\n      } else if (t > 1.0) {\n        t = 1.0;\n        s = clamp((b - c) / a, 0.0, 1.0);\n      }\n    }\n  }\n  return SegSegResult(p1 + d1 * s, p2 + d2 * t);\n}\n\nstruct SegAabbResult {\n  t: f32,\n  segPt: vec3<f32>,\n  boxPt: vec3<f32>,\n  distSq: f32,\n}\n\nfn closest_pt_seg_aabb(a: vec3<f32>, b: vec3<f32>, h: vec3<f32>) -> SegAabbResult {\n  let d = b - a;\n  var breaks: array<f32, 8>;\n  var nBreaks = 2u;\n  breaks[0] = 0.0;\n  breaks[1] = 1.0;\n\n  for (var k = 0u; k < 3u; k = k + 1u) {\n    let dk = vec3_get(d, k);\n    if (abs(dk) > 1e-12) {\n      let ak = vec3_get(a, k);\n      let hk = vec3_get(h, k);\n      let tLo = (-hk - ak) / dk;\n      if (tLo > 0.0 && tLo < 1.0) {\n        breaks[nBreaks] = tLo;\n        nBreaks = nBreaks + 1u;\n      }\n      let tHi = (hk - ak) / dk;\n      if (tHi > 0.0 && tHi < 1.0) {\n        breaks[nBreaks] = tHi;\n        nBreaks = nBreaks + 1u;\n      }\n    }\n  }\n  // Insertion sort (nBreaks <= 8)\n  for (var i = 1u; i < nBreaks; i = i + 1u) {\n    let key = breaks[i];\n    var j = i;\n    while (j > 0u && breaks[j - 1u] > key) {\n      breaks[j] = breaks[j - 1u];\n      j = j - 1u;\n    }\n    breaks[j] = key;\n  }\n\n  var bestT = 0.0;\n  var bestD2 = 1e30;\n\n  // Test endpoints\n  for (var e = 0u; e < 2u; e = e + 1u) {\n    let tc = f32(e);\n    let p = a + d * tc;\n    let c = clamp(p, -h, h);\n    let diff = p - c;\n    let d2 = dot(diff, diff);\n    if (d2 < bestD2) {\n      bestD2 = d2;\n      bestT = tc;\n    }\n  }\n\n  // Test exact quadratic minimum on each interval\n  for (var i = 0u; i + 1u < nBreaks; i = i + 1u) {\n    let t0 = breaks[i];\n    let t1 = breaks[i + 1u];\n    if (t1 - t0 <= 1e-12) { continue; }\n    let tMid = 0.5 * (t0 + t1);\n    var alpha = 0.0;\n    var beta = 0.0;\n    for (var k = 0u; k < 3u; k = k + 1u) {\n      let ak = vec3_get(a, k);\n      let dk = vec3_get(d, k);\n      let hk = vec3_get(h, k);\n      let pm = ak + dk * tMid;\n      if (pm < -hk) {\n        alpha = alpha + dk * dk;\n        beta = beta + dk * (ak + hk);\n      } else if (pm > hk) {\n        alpha = alpha + dk * dk;\n        beta = beta + dk * (ak - hk);\n      }\n    }\n    let tc = select(tMid, clamp(-beta / alpha, t0, t1), alpha > 1e-14);\n    let p = a + d * tc;\n    let c = clamp(p, -h, h);\n    let diff = p - c;\n    let d2 = dot(diff, diff);\n    if (d2 < bestD2) {\n      bestD2 = d2;\n      bestT = tc;\n    }\n  }\n\n  let segPt = a + d * bestT;\n  let boxPt = clamp(segPt, -h, h);\n  return SegAabbResult(bestT, segPt, boxPt, bestD2);\n}\n\nstruct Clip2DResult {\n  ok: bool,\n  t0: f32,\n  t1: f32,\n}\n\nfn clip_seg_2d(u0: f32, v0: f32, du: f32, dv: f32, hu: f32, hv: f32) -> Clip2DResult {\n  var t0 = 0.0;\n  var t1 = 1.0;\n  var ps = array<f32, 4>(-du, du, -dv, dv);\n  var qs = array<f32, 4>(u0 + hu, hu - u0, v0 + hv, hv - v0);\n  for (var i = 0u; i < 4u; i = i + 1u) {\n    let p = ps[i];\n    let q = qs[i];\n    if (abs(p) < 1e-12) {\n      if (q < 0.0) { return Clip2DResult(false, 0.0, 0.0); }\n    } else {\n      let r = q / p;\n      if (p < 0.0) {\n        if (r > t1) { return Clip2DResult(false, 0.0, 0.0); }\n        if (r > t0) { t0 = r; }\n      } else {\n        if (r < t0) { return Clip2DResult(false, 0.0, 0.0); }\n        if (r < t1) { t1 = r; }\n      }\n    }\n  }\n  return Clip2DResult(t0 <= t1, t0, t1);\n}\n\nfn narrow_sphere_sphere(\n  pos0: vec3<f32>, r0: f32,\n  pos1: vec3<f32>, r1: f32,\n  pad: f32,\n  out: ptr<function, RawList>,\n) {\n  let diff = pos1 - pos0;\n  let dist = length(diff);\n  if (dist > r0 + r1 + pad) { return; }\n  let n = normalize_or(diff, vec3<f32>(0.0, 1.0, 0.0));\n  push_raw(out, pos0, pos1, n);\n}\n\nfn narrow_sphere_capsule(\n  posSph: vec3<f32>, rSph: f32,\n  posCap: vec3<f32>, rotCap: vec4<f32>, rCap: f32, hhCap: f32,\n  pad: f32,\n  flip: bool,\n  out: ptr<function, RawList>,\n) {\n  let axis = quat_rot(rotCap, vec3<f32>(0.0, 1.0, 0.0));\n  let proj = clamp(dot(posSph - posCap, axis), -hhCap, hhCap);\n  let pCap = posCap + axis * proj;\n  let diff = pCap - posSph;\n  let dist = length(diff);\n  if (dist > rSph + rCap + pad) { return; }\n  let nSphToCap = normalize_or(diff, any_perp(axis));\n  if (flip) {\n    push_raw(out, pCap, posSph, -nSphToCap);\n  } else {\n    push_raw(out, posSph, pCap, nSphToCap);\n  }\n}\n\nfn narrow_sphere_box(\n  posSph: vec3<f32>, rSph: f32,\n  posBox: vec3<f32>, rotBox: vec4<f32>, hBox: vec3<f32>,\n  pad: f32,\n  flip: bool,\n  out: ptr<function, RawList>,\n) {\n  let local = inv_transform_pt(posBox, rotBox, posSph);\n  let clamped = clamp(local, -hBox, hBox);\n  let diff = local - clamped;\n  let distSq = dot(diff, diff);\n  var pBoxL: vec3<f32>;\n  var nBoxToSphL: vec3<f32>;\n\n  if (distSq > 1e-14) {\n    let dist = sqrt(distSq);\n    if (dist > rSph + pad) { return; }\n    pBoxL = clamped;\n    nBoxToSphL = diff / dist;\n  } else {\n    var bestAxis = 0u;\n    var bestPen = hBox.x - abs(local.x);\n    let penY = hBox.y - abs(local.y);\n    if (penY < bestPen) { bestPen = penY; bestAxis = 1u; }\n    let penZ = hBox.z - abs(local.z);\n    if (penZ < bestPen) { bestPen = penZ; bestAxis = 2u; }\n    let signVal = select(-1.0, 1.0, vec3_get(local, bestAxis) >= 0.0);\n    pBoxL = vec3_set(local, bestAxis, signVal * vec3_get(hBox, bestAxis));\n    nBoxToSphL = vec3_set(vec3<f32>(0.0), bestAxis, signVal);\n  }\n\n  let pBoxW = transform_pt(posBox, rotBox, pBoxL);\n  let nBoxToSph = quat_rot(rotBox, nBoxToSphL);\n  if (flip) {\n    push_raw(out, pBoxW, posSph, nBoxToSph);\n  } else {\n    push_raw(out, posSph, pBoxW, -nBoxToSph);\n  }\n}\n\nfn narrow_capsule_capsule(\n  pos0: vec3<f32>, rot0: vec4<f32>, r0: f32, hh0: f32,\n  pos1: vec3<f32>, rot1: vec4<f32>, r1: f32, hh1: f32,\n  pad: f32,\n  out: ptr<function, RawList>,\n) {\n  let ax0 = quat_rot(rot0, vec3<f32>(0.0, 1.0, 0.0));\n  let ax1 = quat_rot(rot1, vec3<f32>(0.0, 1.0, 0.0));\n  let a0 = pos0 - ax0 * hh0;\n  let b0 = pos0 + ax0 * hh0;\n  let a1 = pos1 - ax1 * hh1;\n  let b1 = pos1 + ax1 * hh1;\n\n  let cp = closest_pts_segments(a0, b0, a1, b1);\n  let diff = cp.c2 - cp.c1;\n  let dist = length(diff);\n  let maxDist = r0 + r1 + pad;\n  if (dist > maxDist) { return; }\n\n  var n: vec3<f32>;\n  if (dist > 1e-7) {\n    n = diff / dist;\n  } else {\n    let cr = cross(ax0, ax1);\n    if (length(cr) > 1e-6) {\n      n = normalize_or(cr, vec3<f32>(0.0, 1.0, 0.0));\n    } else {\n      n = any_perp(ax0);\n    }\n  }\n\n  let d0Len = 2.0 * hh0;\n  let d1Len = 2.0 * hh1;\n  if (d0Len > 1e-5 && d1Len > 1e-5 && abs(dot(ax0, ax1)) > 0.995) {\n    let sA1 = dot(a1 - a0, ax0);\n    let sB1 = dot(b1 - a0, ax0);\n    let lo = max(0.0, min(sA1, sB1));\n    let hi = min(d0Len, max(sA1, sB1));\n    if (hi - lo > 1e-4 * (r0 + r1)) {\n      var emitted = 0u;\n      var samples = array<f32, 2>(lo, hi);\n      for (var i = 0u; i < 2u; i = i + 1u) {\n        let q0 = a0 + ax0 * samples[i];\n        let t1 = clamp(dot(q0 - a1, ax1), 0.0, d1Len);\n        let q1 = a1 + ax1 * t1;\n        if (dot(n, q1 - q0) <= maxDist) {\n          push_raw(out, q0, q1, n);\n          emitted = emitted + 1u;\n        }\n      }\n      if (emitted > 0u) { return; }\n    }\n  }\n\n  push_raw(out, cp.c1, cp.c2, n);\n}\n\nfn narrow_capsule_box(\n  posCap: vec3<f32>, rotCap: vec4<f32>, rCap: f32, hhCap: f32,\n  posBox: vec3<f32>, rotBox: vec4<f32>, hBox: vec3<f32>,\n  pad: f32,\n  flip: bool,\n  out: ptr<function, RawList>,\n) {\n  let axW = quat_rot(rotCap, vec3<f32>(0.0, 1.0, 0.0));\n  let aW = posCap - axW * hhCap;\n  let bW = posCap + axW * hhCap;\n  let aL = inv_transform_pt(posBox, rotBox, aW);\n  let bL = inv_transform_pt(posBox, rotBox, bW);\n  let dL = bL - aL;\n  let maxDist = rCap + pad;\n\n  let cp = closest_pt_seg_aabb(aL, bL, hBox);\n  var pCapL = cp.segPt;\n  var pBoxL = cp.boxPt;\n  var nBoxToCapL: vec3<f32>;\n\n  if (cp.distSq > 1e-14) {\n    let dist = sqrt(cp.distSq);\n    if (dist > maxDist) { return; }\n    nBoxToCapL = (pCapL - pBoxL) / dist;\n  } else {\n    var tEnter = 0.0;\n    var tExit = 1.0;\n    for (var k = 0u; k < 3u; k = k + 1u) {\n      let dk = vec3_get(dL, k);\n      let ak = vec3_get(aL, k);\n      let hk = vec3_get(hBox, k);\n      if (abs(dk) < 1e-12) {\n        if (ak < -hk || ak > hk) {\n          tEnter = 1.0;\n          tExit = 0.0;\n          break;\n        }\n      } else {\n        var ta = (-hk - ak) / dk;\n        var tb = (hk - ak) / dk;\n        if (ta > tb) {\n          let tmp = ta;\n          ta = tb;\n          tb = tmp;\n        }\n        if (ta > tEnter) { tEnter = ta; }\n        if (tb < tExit) { tExit = tb; }\n      }\n    }\n    let tMid = select(cp.t, 0.5 * (tEnter + tExit), tEnter <= tExit);\n    pCapL = aL + dL * tMid;\n    var bestAxis = 0u;\n    var bestPen = hBox.x - abs(pCapL.x);\n    let penY = hBox.y - abs(pCapL.y);\n    if (penY < bestPen) { bestPen = penY; bestAxis = 1u; }\n    let penZ = hBox.z - abs(pCapL.z);\n    if (penZ < bestPen) { bestPen = penZ; bestAxis = 2u; }\n    let signVal = select(-1.0, 1.0, vec3_get(pCapL, bestAxis) >= 0.0);\n    pBoxL = clamp(pCapL, -hBox, hBox);\n    pBoxL = vec3_set(pBoxL, bestAxis, signVal * vec3_get(hBox, bestAxis));\n    nBoxToCapL = vec3_set(vec3<f32>(0.0), bestAxis, signVal);\n  }\n\n  let segLen = length(dL);\n  if (segLen > 1e-5) {\n    var fAxis = 3u;\n    if (abs(nBoxToCapL.x) > 0.995) { fAxis = 0u; }\n    else if (abs(nBoxToCapL.y) > 0.995) { fAxis = 1u; }\n    else if (abs(nBoxToCapL.z) > 0.995) { fAxis = 2u; }\n\n    if (fAxis < 3u && abs(dot(dL, nBoxToCapL)) / segLen < 0.1) {\n      let uAxis = (fAxis + 1u) % 3u;\n      let vAxis = (fAxis + 2u) % 3u;\n      let signVal = select(-1.0, 1.0, vec3_get(nBoxToCapL, fAxis) >= 0.0);\n      let clipped = clip_seg_2d(\n        vec3_get(aL, uAxis), vec3_get(aL, vAxis),\n        vec3_get(dL, uAxis), vec3_get(dL, vAxis),\n        vec3_get(hBox, uAxis), vec3_get(hBox, vAxis),\n      );\n      if (clipped.ok && clipped.t1 - clipped.t0 > 1e-4) {\n        var ts = array<f32, 2>(clipped.t0, clipped.t1);\n        var emitted = 0u;\n        let faceN = vec3_set(vec3<f32>(0.0), fAxis, signVal);\n        let nOutW = quat_rot(rotBox, faceN);\n        for (var i = 0u; i < 2u; i = i + 1u) {\n          let cPt = aL + dL * ts[i];\n          var bPt = clamp(cPt, -hBox, hBox);\n          bPt = vec3_set(bPt, fAxis, signVal * vec3_get(hBox, fAxis));\n          let sep = signVal * (vec3_get(cPt, fAxis) - vec3_get(bPt, fAxis));\n          if (sep <= maxDist) {\n            let capW = transform_pt(posBox, rotBox, cPt);\n            let boxW = transform_pt(posBox, rotBox, bPt);\n            if (flip) {\n              push_raw(out, boxW, capW, nOutW);\n            } else {\n              push_raw(out, capW, boxW, -nOutW);\n            }\n            emitted = emitted + 1u;\n          }\n        }\n        if (emitted > 0u) { return; }\n      }\n    }\n  }\n\n  let capW = transform_pt(posBox, rotBox, pCapL);\n  let boxW = transform_pt(posBox, rotBox, pBoxL);\n  let nOutW = quat_rot(rotBox, nBoxToCapL);\n  if (flip) {\n    push_raw(out, boxW, capW, nOutW);\n  } else {\n    push_raw(out, capW, boxW, -nOutW);\n  }\n}\n\nstruct Poly8 {\n  count: u32,\n  v: array<vec3<f32>, 8>,\n}\n\nfn clip_poly_plane(inPoly: Poly8, axisIdx: u32, signSide: f32, limit: f32) -> Poly8 {\n  var outPoly: Poly8;\n  outPoly.count = 0u;\n  let n = inPoly.count;\n  if (n == 0u) { return outPoly; }\n  for (var i = 0u; i < n; i = i + 1u) {\n    let a = inPoly.v[i];\n    let b = inPoly.v[(i + 1u) % n];\n    let da = signSide * vec3_get(a, axisIdx) - limit;\n    let db = signSide * vec3_get(b, axisIdx) - limit;\n    if (da <= 0.0) {\n      if (outPoly.count < 8u) {\n        outPoly.v[outPoly.count] = a;\n        outPoly.count = outPoly.count + 1u;\n      }\n      if (db > 0.0 && outPoly.count < 8u) {\n        let frac = da / (da - db);\n        outPoly.v[outPoly.count] = a + (b - a) * frac;\n        outPoly.count = outPoly.count + 1u;\n      }\n    } else if (db <= 0.0 && outPoly.count < 8u) {\n      let frac = da / (da - db);\n      outPoly.v[outPoly.count] = a + (b - a) * frac;\n      outPoly.count = outPoly.count + 1u;\n    }\n  }\n  return outPoly;\n}\n\nfn narrow_box_box(\n  pos0: vec3<f32>, rot0: vec4<f32>, h0: vec3<f32>,\n  pos1: vec3<f32>, rot1: vec4<f32>, h1: vec3<f32>,\n  pad: f32,\n  out: ptr<function, RawList>,\n) {\n  var A = array<vec3<f32>, 3>(\n    quat_rot(rot0, vec3<f32>(1.0, 0.0, 0.0)),\n    quat_rot(rot0, vec3<f32>(0.0, 1.0, 0.0)),\n    quat_rot(rot0, vec3<f32>(0.0, 0.0, 1.0)),\n  );\n  var B = array<vec3<f32>, 3>(\n    quat_rot(rot1, vec3<f32>(1.0, 0.0, 0.0)),\n    quat_rot(rot1, vec3<f32>(0.0, 1.0, 0.0)),\n    quat_rot(rot1, vec3<f32>(0.0, 0.0, 1.0)),\n  );\n  let T = pos1 - pos0;\n  var tA = array<f32, 3>(dot(T, A[0]), dot(T, A[1]), dot(T, A[2]));\n  var tB = array<f32, 3>(dot(T, B[0]), dot(T, B[1]), dot(T, B[2]));\n\n  var absC: array<f32, 9>;\n  for (var i = 0u; i < 3u; i = i + 1u) {\n    for (var j = 0u; j < 3u; j = j + 1u) {\n      absC[i * 3u + j] = abs(dot(A[i], B[j])) + 1e-6;\n    }\n  }\n\n  var bestFace0Sep = -1e30;\n  var bestFace0Idx = 0u;\n  for (var i = 0u; i < 3u; i = i + 1u) {\n    let rA = vec3_get(h0, i);\n    let rB = h1.x * absC[i * 3u + 0u] + h1.y * absC[i * 3u + 1u] + h1.z * absC[i * 3u + 2u];\n    let sep = abs(tA[i]) - (rA + rB);\n    if (sep > pad) { return; }\n    if (sep > bestFace0Sep) {\n      bestFace0Sep = sep;\n      bestFace0Idx = i;\n    }\n  }\n\n  var bestFace1Sep = -1e30;\n  var bestFace1Idx = 0u;\n  for (var j = 0u; j < 3u; j = j + 1u) {\n    let rA = h0.x * absC[0u * 3u + j] + h0.y * absC[1u * 3u + j] + h0.z * absC[2u * 3u + j];\n    let rB = vec3_get(h1, j);\n    let sep = abs(tB[j]) - (rA + rB);\n    if (sep > pad) { return; }\n    if (sep > bestFace1Sep) {\n      bestFace1Sep = sep;\n      bestFace1Idx = j;\n    }\n  }\n\n  var bestFaceSep = bestFace0Sep;\n  var bestFaceCode = bestFace0Idx;\n  if (bestFace1Sep > bestFace0Sep + 1e-5) {\n    bestFaceSep = bestFace1Sep;\n    bestFaceCode = 3u + bestFace1Idx;\n  }\n\n  var bestEdgeSep = -1e30;\n  var bestEdgeI = 3u;\n  var bestEdgeJ = 3u;\n  var bestEdgeAxis = vec3<f32>(0.0, 1.0, 0.0);\n\n  for (var i = 0u; i < 3u; i = i + 1u) {\n    for (var j = 0u; j < 3u; j = j + 1u) {\n      let cr = cross(A[i], B[j]);\n      let lenSq = dot(cr, cr);\n      if (lenSq < 1e-6) { continue; }\n      var L = cr * inverseSqrt(lenSq);\n      if (dot(L, T) < 0.0) { L = -L; }\n      let rA = h0.x * abs(dot(L, A[0])) + h0.y * abs(dot(L, A[1])) + h0.z * abs(dot(L, A[2]));\n      let rB = h1.x * abs(dot(L, B[0])) + h1.y * abs(dot(L, B[1])) + h1.z * abs(dot(L, B[2]));\n      let sep = dot(T, L) - (rA + rB);\n      if (sep > pad) { return; }\n      if (sep > bestEdgeSep) {\n        bestEdgeSep = sep;\n        bestEdgeI = i;\n        bestEdgeJ = j;\n        bestEdgeAxis = L;\n      }\n    }\n  }\n\n  let edgeThreshold = select(bestFaceSep + 1e-3, 0.95 * bestFaceSep + 1e-3, bestFaceSep < 0.0);\n  if (bestEdgeI < 3u && bestEdgeSep > edgeThreshold) {\n    let L = bestEdgeAxis;\n    var c0 = pos0;\n    for (var k = 0u; k < 3u; k = k + 1u) {\n      if (k == bestEdgeI) { continue; }\n      let s = select(-vec3_get(h0, k), vec3_get(h0, k), dot(A[k], L) >= 0.0);\n      c0 = c0 + A[k] * s;\n    }\n    let e0a = c0 - A[bestEdgeI] * vec3_get(h0, bestEdgeI);\n    let e0b = c0 + A[bestEdgeI] * vec3_get(h0, bestEdgeI);\n\n    var c1 = pos1;\n    for (var k = 0u; k < 3u; k = k + 1u) {\n      if (k == bestEdgeJ) { continue; }\n      let s = select(vec3_get(h1, k), -vec3_get(h1, k), dot(B[k], L) >= 0.0);\n      c1 = c1 + B[k] * s;\n    }\n    let e1a = c1 - B[bestEdgeJ] * vec3_get(h1, bestEdgeJ);\n    let e1b = c1 + B[bestEdgeJ] * vec3_get(h1, bestEdgeJ);\n\n    let cp = closest_pts_segments(e0a, e0b, e1a, e1b);\n    push_raw(out, cp.c1, cp.c2, L);\n    return;\n  }\n\n  // Face-face contact\n  let refIs0 = bestFaceCode < 3u;\n  let refAxis = select(bestFaceCode - 3u, bestFaceCode, refIs0);\n  let refPos = select(pos1, pos0, refIs0);\n  let refRot = select(rot1, rot0, refIs0);\n  let refH = select(h1, h0, refIs0);\n  var refAxes = A;\n  var incAxes = B;\n  if (!refIs0) {\n    refAxes = B;\n    incAxes = A;\n  }\n  let incPos = select(pos0, pos1, refIs0);\n  let incH = select(h0, h1, refIs0);\n\n  let refSign = select(-1.0, 1.0, dot(refAxes[refAxis], incPos - refPos) >= 0.0);\n  let nRefW = refAxes[refAxis] * refSign;\n  let normal0To1 = select(-nRefW, nRefW, refIs0);\n\n  var incAxis = 0u;\n  var minDot = 1e30;\n  var incSign = 1.0;\n  for (var k = 0u; k < 3u; k = k + 1u) {\n    let d = dot(incAxes[k], nRefW);\n    if (d < minDot) { minDot = d; incAxis = k; incSign = 1.0; }\n    if (-d < minDot) { minDot = -d; incAxis = k; incSign = -1.0; }\n  }\n\n  let iu = (incAxis + 1u) % 3u;\n  let iv = (incAxis + 2u) % 3u;\n  let incCenter = incPos + incAxes[incAxis] * (incSign * vec3_get(incH, incAxis));\n  let incU = incAxes[iu] * vec3_get(incH, iu);\n  let incV = incAxes[iv] * vec3_get(incH, iv);\n\n  var poly: Poly8;\n  poly.count = 4u;\n  poly.v[0] = inv_transform_pt(refPos, refRot, incCenter - incU - incV);\n  poly.v[1] = inv_transform_pt(refPos, refRot, incCenter + incU - incV);\n  poly.v[2] = inv_transform_pt(refPos, refRot, incCenter + incU + incV);\n  poly.v[3] = inv_transform_pt(refPos, refRot, incCenter - incU + incV);\n\n  let ru = (refAxis + 1u) % 3u;\n  let rv = (refAxis + 2u) % 3u;\n  poly = clip_poly_plane(poly, ru, 1.0, vec3_get(refH, ru));\n  poly = clip_poly_plane(poly, ru, -1.0, vec3_get(refH, ru));\n  poly = clip_poly_plane(poly, rv, 1.0, vec3_get(refH, rv));\n  poly = clip_poly_plane(poly, rv, -1.0, vec3_get(refH, rv));\n\n  var keptQ: array<vec3<f32>, 8>;\n  var keptSep: array<f32, 8>;\n  var nKept = 0u;\n  let refHLim = vec3_get(refH, refAxis);\n  for (var i = 0u; i < poly.count; i = i + 1u) {\n    let q = poly.v[i];\n    let sep = refSign * vec3_get(q, refAxis) - refHLim;\n    if (sep <= pad) {\n      keptQ[nKept] = q;\n      keptSep[nKept] = sep;\n      nKept = nKept + 1u;\n    }\n  }\n  if (nKept == 0u) { return; }\n\n  var selIdx: array<u32, 4>;\n  var nSel = 0u;\n  if (nKept <= 4u) {\n    nSel = nKept;\n    for (var i = 0u; i < nKept; i = i + 1u) { selIdx[i] = i; }\n  } else {\n    var idx0 = 0u;\n    for (var i = 1u; i < nKept; i = i + 1u) {\n      if (keptSep[i] < keptSep[idx0]) { idx0 = i; }\n    }\n    var idx1 = idx0;\n    var maxD2 = -1.0;\n    let p0u = vec3_get(keptQ[idx0], ru);\n    let p0v = vec3_get(keptQ[idx0], rv);\n    for (var i = 0u; i < nKept; i = i + 1u) {\n      let du = vec3_get(keptQ[i], ru) - p0u;\n      let dv = vec3_get(keptQ[i], rv) - p0v;\n      let d2 = du * du + dv * dv;\n      if (d2 > maxD2) { maxD2 = d2; idx1 = i; }\n    }\n    var idx2 = idx0;\n    var maxA2 = -1.0;\n    var s2 = 1.0;\n    let p1u = vec3_get(keptQ[idx1], ru);\n    let p1v = vec3_get(keptQ[idx1], rv);\n    let e01u = p1u - p0u;\n    let e01v = p1v - p0v;\n    for (var i = 0u; i < nKept; i = i + 1u) {\n      let c = e01u * (vec3_get(keptQ[i], rv) - p0v) - e01v * (vec3_get(keptQ[i], ru) - p0u);\n      let ac = abs(c);\n      if (ac > maxA2) {\n        maxA2 = ac;\n        idx2 = i;\n        s2 = select(-1.0, 1.0, c >= 0.0);\n      }\n    }\n    var idx3 = idx0;\n    var maxA3 = -1.0;\n    let p2u = vec3_get(keptQ[idx2], ru);\n    let p2v = vec3_get(keptQ[idx2], rv);\n    for (var i = 0u; i < nKept; i = i + 1u) {\n      if (i == idx0 || i == idx1 || i == idx2) { continue; }\n      let pu = vec3_get(keptQ[i], ru);\n      let pv = vec3_get(keptQ[i], rv);\n      let c01 = -s2 * ((p1u - p0u) * (pv - p0v) - (p1v - p0v) * (pu - p0u));\n      let c12 = -s2 * ((p2u - p1u) * (pv - p1v) - (p2v - p1v) * (pu - p1u));\n      let c20 = -s2 * ((p0u - p2u) * (pv - p2v) - (p0v - p2v) * (pu - p2u));\n      let best = max(c01, max(c12, c20));\n      if (best > maxA3) { maxA3 = best; idx3 = i; }\n    }\n    var cands = array<u32, 4>(idx0, idx1, idx2, idx3);\n    for (var k = 0u; k < 4u; k = k + 1u) {\n      let ci = cands[k];\n      var dup = false;\n      for (var j = 0u; j < nSel; j = j + 1u) {\n        if (selIdx[j] == ci) { dup = true; }\n      }\n      if (!dup) {\n        selIdx[nSel] = ci;\n        nSel = nSel + 1u;\n      }\n    }\n  }\n\n  for (var k = 0u; k < nSel; k = k + 1u) {\n    let qIncL = keptQ[selIdx[k]];\n    let qRefL = vec3_set(qIncL, refAxis, refSign * refHLim);\n    let pIncW = transform_pt(refPos, refRot, qIncL);\n    let pRefW = transform_pt(refPos, refRot, qRefL);\n    if (refIs0) {\n      push_raw(out, pRefW, pIncW, normal0To1);\n    } else {\n      push_raw(out, pIncW, pRefW, normal0To1);\n    }\n  }\n}\n\nfn narrow_primitive_pair(\n  t0: u32, pos0: vec3<f32>, rot0: vec4<f32>, ext0: vec3<f32>,\n  t1: u32, pos1: vec3<f32>, rot1: vec4<f32>, ext1: vec3<f32>,\n  pad: f32,\n  out: ptr<function, RawList>,\n) {\n  if (t0 == 0u) {\n    if (t1 == 0u) {\n      narrow_sphere_sphere(pos0, ext0.x, pos1, ext1.x, pad, out);\n    } else if (t1 == 2u) {\n      narrow_sphere_capsule(pos0, ext0.x, pos1, rot1, ext1.x, ext1.y, pad, false, out);\n    } else {\n      narrow_sphere_box(pos0, ext0.x, pos1, rot1, ext1, pad, false, out);\n    }\n  } else if (t0 == 2u) {\n    if (t1 == 0u) {\n      narrow_sphere_capsule(pos1, ext1.x, pos0, rot0, ext0.x, ext0.y, pad, true, out);\n    } else if (t1 == 2u) {\n      narrow_capsule_capsule(pos0, rot0, ext0.x, ext0.y, pos1, rot1, ext1.x, ext1.y, pad, out);\n    } else {\n      narrow_capsule_box(pos0, rot0, ext0.x, ext0.y, pos1, rot1, ext1, pad, false, out);\n    }\n  } else {\n    if (t1 == 0u) {\n      narrow_sphere_box(pos1, ext1.x, pos0, rot0, ext0, pad, true, out);\n    } else if (t1 == 2u) {\n      narrow_capsule_box(pos1, rot1, ext1.x, ext1.y, pos0, rot0, ext0, pad, true, out);\n    } else {\n      narrow_box_box(pos0, rot0, ext0, pos1, rot1, ext1, pad, out);\n    }\n  }\n}\n\nstruct CylSdf {\n  gap: f32,\n  normalL: vec3<f32>,\n  closestL: vec3<f32>,\n}\n\nfn eval_cyl_local_sdf(ptL: vec3<f32>, r: f32, hh: f32) -> CylSdf {\n  let rLen = length(vec2<f32>(ptL.x, ptL.z));\n  let radDist = rLen - r;\n  let yDist = abs(ptL.y) - hh;\n  let rx = select(1.0, ptL.x / rLen, rLen > 1e-7);\n  let rz = select(0.0, ptL.z / rLen, rLen > 1e-7);\n  let sy = select(1.0, -1.0, ptL.y < 0.0);\n\n  if (radDist > 0.0 || yDist > 0.0) {\n    let outR = max(radDist, 0.0);\n    let outY = max(yDist, 0.0);\n    let gap = length(vec2<f32>(outR, outY));\n    let inv = select(0.0, 1.0 / gap, gap > 1e-7);\n    let clR = min(rLen, r);\n    return CylSdf(\n      gap,\n      vec3<f32>(rx * outR * inv, sy * outY * inv, rz * outR * inv),\n      vec3<f32>(rx * clR, clamp(ptL.y, -hh, hh), rz * clR),\n    );\n  }\n  if (radDist >= yDist) {\n    return CylSdf(radDist, vec3<f32>(rx, 0.0, rz), vec3<f32>(rx * r, ptL.y, rz * r));\n  }\n  return CylSdf(yDist, vec3<f32>(0.0, sy, 0.0), vec3<f32>(ptL.x, sy * hh, ptL.z));\n}\n\nstruct CylCand {\n  gap: f32,\n  p0W: vec3<f32>,\n  p1W: vec3<f32>,\n  nW: vec3<f32>,\n}\n\nfn narrow_cylinder_shape(\n  colPos: vec3<f32>, colRot: vec4<f32>, cylR: f32, cylHH: f32,\n  shType: u32, shPos: vec3<f32>, shRot: vec4<f32>, shExt: vec3<f32>,\n  pad: f32,\n  out: ptr<function, RawList>,\n) {\n  if (shType == 0u) {\n    let ptL = inv_transform_pt(colPos, colRot, shPos);\n    let sdf = eval_cyl_local_sdf(ptL, cylR, cylHH);\n    if (sdf.gap > shExt.x + pad) { return; }\n    push_raw(out, transform_pt(colPos, colRot, sdf.closestL), shPos, quat_rot(colRot, sdf.normalL));\n    return;\n  }\n\n  if (shType == 2u) {\n    let axW = quat_rot(shRot, vec3<f32>(0.0, 1.0, 0.0));\n    let aL = inv_transform_pt(colPos, colRot, shPos - axW * shExt.y);\n    let bL = inv_transform_pt(colPos, colRot, shPos + axW * shExt.y);\n    let maxDist = shExt.x + pad;\n    let cpAxis = closest_pts_segments(vec3<f32>(0.0, -cylHH, 0.0), vec3<f32>(0.0, cylHH, 0.0), aL, bL);\n    var pts = array<vec3<f32>, 3>(aL, bL, cpAxis.c2);\n    var res: array<CylCand, 3>;\n    var nRes = 0u;\n    for (var i = 0u; i < 3u; i = i + 1u) {\n      let sdf = eval_cyl_local_sdf(pts[i], cylR, cylHH);\n      if (sdf.gap <= maxDist) {\n        res[nRes] = CylCand(\n          sdf.gap,\n          transform_pt(colPos, colRot, sdf.closestL),\n          transform_pt(colPos, colRot, pts[i]),\n          quat_rot(colRot, sdf.normalL),\n        );\n        nRes = nRes + 1u;\n      }\n    }\n    if (nRes == 0u) { return; }\n    // Find deepest\n    var best0 = 0u;\n    for (var i = 1u; i < nRes; i = i + 1u) {\n      if (res[i].gap < res[best0].gap) { best0 = i; }\n    }\n    push_raw(out, res[best0].p0W, res[best0].p1W, res[best0].nW);\n    var best1 = 3u;\n    var best1Gap = 1e30;\n    for (var i = 0u; i < nRes; i = i + 1u) {\n      if (i != best0 && length(res[i].p1W - res[best0].p1W) > 1e-3 && res[i].gap < best1Gap) {\n        best1Gap = res[i].gap;\n        best1 = i;\n      }\n    }\n    if (best1 < 3u) {\n      push_raw(out, res[best1].p0W, res[best1].p1W, res[best1].nW);\n    }\n    return;\n  }\n\n  // Cylinder 0 vs Box 1\n  var cands: array<CylCand, 22>;\n  var nCands = 0u;\n\n  for (var corner = 0u; corner < 8u; corner = corner + 1u) {\n    let sx = select(-1.0, 1.0, (corner & 1u) != 0u);\n    let sy = select(-1.0, 1.0, (corner & 2u) != 0u);\n    let sz = select(-1.0, 1.0, (corner & 4u) != 0u);\n    let p1W = transform_pt(shPos, shRot, vec3<f32>(sx * shExt.x, sy * shExt.y, sz * shExt.z));\n    let ptL = inv_transform_pt(colPos, colRot, p1W);\n    let sdf = eval_cyl_local_sdf(ptL, cylR, cylHH);\n    if (sdf.gap <= pad && nCands < 22u) {\n      cands[nCands] = CylCand(sdf.gap, transform_pt(colPos, colRot, sdf.closestL), p1W, quat_rot(colRot, sdf.normalL));\n      nCands = nCands + 1u;\n    }\n  }\n\n  var samples = array<vec3<f32>, 14>(\n    vec3<f32>(0.0, cylHH, 0.0),\n    vec3<f32>(0.0, -cylHH, 0.0),\n    vec3<f32>(cylR, cylHH, 0.0),\n    vec3<f32>(-cylR, cylHH, 0.0),\n    vec3<f32>(0.0, cylHH, cylR),\n    vec3<f32>(0.0, cylHH, -cylR),\n    vec3<f32>(cylR, -cylHH, 0.0),\n    vec3<f32>(-cylR, -cylHH, 0.0),\n    vec3<f32>(0.0, -cylHH, cylR),\n    vec3<f32>(0.0, -cylHH, -cylR),\n    vec3<f32>(cylR, 0.0, 0.0),\n    vec3<f32>(-cylR, 0.0, 0.0),\n    vec3<f32>(0.0, 0.0, cylR),\n    vec3<f32>(0.0, 0.0, -cylR),\n  );\n  for (var i = 0u; i < 14u; i = i + 1u) {\n    let pCylW = transform_pt(colPos, colRot, samples[i]);\n    let pInBox = inv_transform_pt(shPos, shRot, pCylW);\n    let cl = clamp(pInBox, -shExt, shExt);\n    let diff = pInBox - cl;\n    let d2 = dot(diff, diff);\n    if (d2 > 1e-14) {\n      let dist = sqrt(d2);\n      if (dist <= pad && nCands < 22u) {\n        cands[nCands] = CylCand(dist, pCylW, transform_pt(shPos, shRot, cl), quat_rot(shRot, -diff / dist));\n        nCands = nCands + 1u;\n      }\n    } else if (nCands < 22u) {\n      var bestAxis = 0u;\n      var bestPen = shExt.x - abs(pInBox.x);\n      let py = shExt.y - abs(pInBox.y);\n      if (py < bestPen) { bestPen = py; bestAxis = 1u; }\n      let pz = shExt.z - abs(pInBox.z);\n      if (pz < bestPen) { bestPen = pz; bestAxis = 2u; }\n      let signVal = select(-1.0, 1.0, vec3_get(pInBox, bestAxis) >= 0.0);\n      let facePt = vec3_set(pInBox, bestAxis, signVal * vec3_get(shExt, bestAxis));\n      let nOutL = vec3_set(vec3<f32>(0.0), bestAxis, -signVal);\n      cands[nCands] = CylCand(-bestPen, pCylW, transform_pt(shPos, shRot, facePt), quat_rot(shRot, nOutL));\n      nCands = nCands + 1u;\n    }\n  }\n\n  // Pick up to 4 deepest distinct contacts\n  var used = array<u32, 4>(99u, 99u, 99u, 99u);\n  var nUsed = 0u;\n  for (var k = 0u; k < 4u; k = k + 1u) {\n    var bestIdx = 99u;\n    var bestGap = 1e30;\n    for (var i = 0u; i < nCands; i = i + 1u) {\n      if (cands[i].gap >= bestGap) { continue; }\n      var dup = false;\n      for (var j = 0u; j < nUsed; j = j + 1u) {\n        if (used[j] == i || length(cands[i].p1W - cands[used[j]].p1W) < 1e-3) {\n          dup = true;\n        }\n      }\n      if (!dup) {\n        bestGap = cands[i].gap;\n        bestIdx = i;\n      }\n    }\n    if (bestIdx >= nCands) { break; }\n    used[nUsed] = bestIdx;\n    nUsed = nUsed + 1u;\n    push_raw(out, cands[bestIdx].p0W, cands[bestIdx].p1W, cands[bestIdx].nW);\n  }\n}\n\nfn emit_contact(\n  b0: i32,\n  b1: u32,\n  colIdx: u32,\n  p0: vec3<f32>,\n  p1: vec3<f32>,\n  off0: vec3<f32>,\n  off1: vec3<f32>,\n  m0: f32,\n  m1: f32,\n  n: vec3<f32>,\n  mu: f32,\n  ke: f32,\n  kd: f32,\n) {\n  let slot = atomicAdd(&rigidContactMeta[1], 1u);\n  if (slot < np.contactCap) {\n    let base = slot * 6u;\n    rigidContacts[base + 0u] = vec4<f32>(p0, bitcast<f32>(b0));\n    rigidContacts[base + 1u] = vec4<f32>(p1, bitcast<f32>(b1));\n    rigidContacts[base + 2u] = vec4<f32>(off0, m0);\n    rigidContacts[base + 3u] = vec4<f32>(off1, m1);\n    rigidContacts[base + 4u] = vec4<f32>(n, mu);\n    rigidContacts[base + 5u] = vec4<f32>(ke, kd, bitcast<f32>(colIdx), 0.0);\n  } else {\n    atomicAdd(&rigidContactMeta[3], 1u);\n  }\n}\n\n@compute @workgroup_size(64)\nfn rigid_narrowphase(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let pairIdx = gid.x;\n  let nPairs = min(atomicLoad(&rigidContactMeta[0]), np.pairCap);\n  if (pairIdx >= nPairs) { return; }\n\n  let pair = candidatePairs[pairIdx];\n  let isCol = (pair.x & 0x80000000u) != 0u;\n  let s1 = pair.y;\n  let base1 = s1 * 7u;\n  let w10 = shapeWorld[base1 + 0u];\n  let pos1 = w10.xyz;\n  let b1 = bitcast<u32>(w10.w);\n  let rot1 = shapeWorld[base1 + 1u];\n  let t1 = bitcast<u32>(shapeWorld[base1 + 2u].w) & 0xffu;\n  let fric1 = shapeWorld[base1 + 4u].w;\n  let extM1 = shapeWorld[base1 + 5u];\n  let keKd1 = shapeWorld[base1 + 6u];\n\n  let b1Pos = bodyPose[b1 * 2u].xyz;\n  let b1Rot = bodyPose[b1 * 2u + 1u];\n  let r1 = select(extM1.x, 0.0, t1 == 1u);\n  let margin1 = r1 + extM1.w;\n\n  var raw: RawList;\n  raw.count = 0u;\n\n  if (!isCol) {\n    let s0 = pair.x;\n    let base0 = s0 * 7u;\n    let w00 = shapeWorld[base0 + 0u];\n    let pos0 = w00.xyz;\n    let b0 = bitcast<u32>(w00.w);\n    let rot0 = shapeWorld[base0 + 1u];\n    let t0 = bitcast<u32>(shapeWorld[base0 + 2u].w) & 0xffu;\n    let fric0 = shapeWorld[base0 + 4u].w;\n    let extM0 = shapeWorld[base0 + 5u];\n    let keKd0 = shapeWorld[base0 + 6u];\n\n    let pad = extM0.w + extM1.w + np.queryGap;\n    narrow_primitive_pair(t0, pos0, rot0, extM0.xyz, t1, pos1, rot1, extM1.xyz, pad, &raw);\n    if (raw.count == 0u) { return; }\n\n    let b0Pos = bodyPose[b0 * 2u].xyz;\n    let b0Rot = bodyPose[b0 * 2u + 1u];\n    let r0 = select(extM0.x, 0.0, t0 == 1u);\n    let margin0 = r0 + extM0.w;\n    let ke = 0.5 * (keKd0.x + keKd1.x);\n    let kd = 0.5 * (keKd0.y + keKd1.y);\n    let mu = sqrt(max(0.0, fric0) * max(0.0, fric1));\n\n    for (var k = 0u; k < raw.count; k = k + 1u) {\n      let rc = raw.items[k];\n      let p0 = inv_transform_pt(b0Pos, b0Rot, rc.p0W);\n      let p1 = inv_transform_pt(b1Pos, b1Rot, rc.p1W);\n      let off0 = select(vec3<f32>(0.0), quat_rot_inv(b0Rot, rc.normal * r0), r0 > 0.0);\n      let off1 = select(vec3<f32>(0.0), quat_rot_inv(b1Rot, rc.normal * (-r1)), r1 > 0.0);\n      emit_contact(i32(b0), b1, 0u, p0, p1, off0, off1, margin0, margin1, rc.normal, mu, ke, kd);\n    }\n    return;\n  }\n\n  // Non-plane analytic collider (0) vs rigid shape (1)\n  let cIdx = pair.x & 0x7fffffffu;\n  let col = colliders[cIdx];\n  let cType = u32(col.info.x + 0.5);\n  let pad = extM1.w + np.queryGap;\n  var colSurfR = 0.0;\n\n  if (cType == 1u) {\n    // Sphere\n    colSurfR = col.info.w;\n    narrow_primitive_pair(0u, col.p0.xyz, col.quat, vec3<f32>(col.info.w, 0.0, 0.0), t1, pos1, rot1, extM1.xyz, pad, &raw);\n  } else if (cType == 2u) {\n    // Capsule\n    colSurfR = col.info.w;\n    let ab = col.p1.xyz - col.p0.xyz;\n    let abLen = length(ab);\n    let mid = 0.5 * (col.p0.xyz + col.p1.xyz);\n    let capRot = select(vec4<f32>(0.0, 0.0, 0.0, 1.0), quat_from_to_unit_y(ab / abLen), abLen > 1e-7);\n    narrow_primitive_pair(2u, mid, capRot, vec3<f32>(col.info.w, 0.5 * abLen, 0.0), t1, pos1, rot1, extM1.xyz, pad, &raw);\n  } else if (cType == 3u) {\n    // Box\n    narrow_primitive_pair(1u, col.p0.xyz, col.quat, col.p1.xyz, t1, pos1, rot1, extM1.xyz, pad, &raw);\n  } else {\n    // Cylinder (4)\n    narrow_cylinder_shape(col.p0.xyz, col.quat, col.info.w, col.p1.x, t1, pos1, rot1, extM1.xyz, pad, &raw);\n  }\n  if (raw.count == 0u) { return; }\n\n  let isCap = cType == 2u;\n  let capAb = col.p1.xyz - col.p0.xyz;\n  let capAbLenSq = dot(capAb, capAb);\n  let mu = sqrt(max(0.0, col.info.z) * max(0.0, fric1));\n  let b0Code = select(-1i, -2i, isCap);\n\n  for (var k = 0u; k < raw.count; k = k + 1u) {\n    let rc = raw.items[k];\n    var p0Local: vec3<f32>;\n    if (isCap) {\n      let tParam = select(0.0, clamp(dot(rc.p0W - col.p0.xyz, capAb) / capAbLenSq, 0.0, 1.0), capAbLenSq > 1e-12);\n      p0Local = vec3<f32>(tParam, 0.0, 0.0);\n    } else {\n      p0Local = inv_transform_pt(col.p0.xyz, col.quat, rc.p0W);\n    }\n    let off0 = select(vec3<f32>(0.0), quat_rot_inv(col.quat, rc.normal * colSurfR), colSurfR > 0.0);\n    let p1 = inv_transform_pt(b1Pos, b1Rot, rc.p1W);\n    let off1 = select(vec3<f32>(0.0), quat_rot_inv(b1Rot, rc.normal * (-r1)), r1 > 0.0);\n    emit_contact(b0Code, b1, cIdx, p0Local, p1, off0, off1, colSurfR, margin1, rc.normal, mu, keKd1.x, keKd1.y);\n  }\n}\n\n@compute @workgroup_size(1)\nfn rigid_narrowphase_finalize() {\n  let nContacts = min(atomicLoad(&rigidContactMeta[1]), np.contactCap);\n  rigidIndirectArgs[4] = (nContacts + 63u) / 64u;\n  rigidIndirectArgs[5] = 1u;\n  rigidIndirectArgs[6] = 1u;\n}\n", _t = "// Exact Newton `body_body_contact` quadratic penalty + approach damping + isotropic\n// Coulomb friction evaluation for rigid-rigid & rigid-analytic contacts.\n// Dispatched indirectly every NeDORigid iteration over active contacts.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream contact math)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidContactEvalParams {\n  invDt: f32,\n  frictionSmooth: f32,\n  contactCap: u32,\n  _p0: u32,\n}\n\nstruct AnalyticCollider {\n  info: vec4<f32>,\n  p0: vec4<f32>,\n  p1: vec4<f32>,\n  prevP0: vec4<f32>,\n  prevP1: vec4<f32>,\n  quat: vec4<f32>,\n  prevQuat: vec4<f32>,\n}\n\n@group(0) @binding(0) var<uniform> ce: RigidContactEvalParams;\n@group(0) @binding(1) var<storage, read> rigidContacts: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> rigidContactMeta: array<u32>;\n@group(0) @binding(3) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> bodyPosePrev: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read> colliders: array<AnalyticCollider>;\n@group(0) @binding(7) var<storage, read_write> bodyForceTorqueAtomic: array<atomic<u32>>;\n\nfn atomicAddF32(idx: u32, val: f32) {\n  if (val == 0.0) { return; }\n  var oldBits = atomicLoad(&bodyForceTorqueAtomic[idx]);\n  loop {\n    let newBits = bitcast<u32>(bitcast<f32>(oldBits) + val);\n    let res = atomicCompareExchangeWeak(&bodyForceTorqueAtomic[idx], oldBits, newBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn friction_force(mu: f32, load: f32, n: vec3<f32>, slip: vec3<f32>, eps: f32) -> vec3<f32> {\n  let t = slip - dot(slip, n) * n;\n  let dist = length(t);\n  if (dist <= 0.0 || mu <= 0.0 || load <= 0.0) { return vec3<f32>(0.0); }\n  var mag = mu * load;\n  if (dist < eps && eps > 0.0) {\n    let r = dist / eps;\n    mag = mag * r * (2.0 - r);\n  }\n  return t * (-mag / dist);\n}\n\n@compute @workgroup_size(64)\nfn rigid_contacts_eval(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let cIdx = gid.x;\n  let nContacts = min(rigidContactMeta[1], ce.contactCap);\n  if (cIdx >= nContacts) { return; }\n\n  let base = cIdx * 6u;\n  let c0 = rigidContacts[base + 0u];\n  let c1 = rigidContacts[base + 1u];\n  let c2 = rigidContacts[base + 2u];\n  let c3 = rigidContacts[base + 3u];\n  let c4 = rigidContacts[base + 4u];\n  let c5 = rigidContacts[base + 5u];\n\n  let p0Local = c0.xyz;\n  let b0 = bitcast<i32>(c0.w);\n  let p1Local = c1.xyz;\n  let b1 = bitcast<u32>(c1.w);\n  let off0 = c2.xyz;\n  let m0 = c2.w;\n  let off1 = c3.xyz;\n  let m1 = c3.w;\n  let n = c4.xyz;\n  let mu = c4.w;\n  let ke = c5.x;\n  let kd = c5.y;\n  let colIdx = bitcast<u32>(c5.z);\n\n  var xsA: vec3<f32>;\n  var xsAPrev: vec3<f32>;\n  var xcA: vec3<f32>;\n  var xcAPrev: vec3<f32>;\n  var comA = vec3<f32>(0.0);\n  var applyA = false;\n\n  if (b0 >= 0) {\n    let b0u = u32(b0);\n    let bp0 = bodyPose[b0u * 2u].xyz;\n    let bq0 = bodyPose[b0u * 2u + 1u];\n    let bp0Prev = bodyPosePrev[b0u * 2u].xyz;\n    let bq0Prev = bodyPosePrev[b0u * 2u + 1u];\n    xsA = bp0 + quat_rot(bq0, p0Local);\n    xsAPrev = bp0Prev + quat_rot(bq0Prev, p0Local);\n    let pc0 = p0Local + off0;\n    xcA = bp0 + quat_rot(bq0, pc0);\n    xcAPrev = bp0Prev + quat_rot(bq0Prev, pc0);\n    comA = bp0 + quat_rot(bq0, bodyMassProps[b0u * 7u].xyz);\n    let flags0 = bitcast<u32>(bodyMassProps[b0u * 7u + 2u].w);\n    applyA = (flags0 & 1u) == 0u;\n  } else {\n    let col = colliders[colIdx];\n    if (col.info.y <= 0.5) { return; }\n    if (b0 == -2) {\n      let t = p0Local.x;\n      xsA = mix(col.p0.xyz, col.p1.xyz, t);\n      xsAPrev = mix(col.prevP0.xyz, col.prevP1.xyz, t);\n      xcA = xsA + quat_rot(col.quat, off0);\n      xcAPrev = xsAPrev + quat_rot(col.prevQuat, off0);\n    } else {\n      xsA = col.p0.xyz + quat_rot(col.quat, p0Local);\n      xsAPrev = col.prevP0.xyz + quat_rot(col.prevQuat, p0Local);\n      let pc0 = p0Local + off0;\n      xcA = col.p0.xyz + quat_rot(col.quat, pc0);\n      xcAPrev = col.prevP0.xyz + quat_rot(col.prevQuat, pc0);\n    }\n  }\n\n  let bp1 = bodyPose[b1 * 2u].xyz;\n  let bq1 = bodyPose[b1 * 2u + 1u];\n  let bp1Prev = bodyPosePrev[b1 * 2u].xyz;\n  let bq1Prev = bodyPosePrev[b1 * 2u + 1u];\n  let xsB = bp1 + quat_rot(bq1, p1Local);\n  let xsBPrev = bp1Prev + quat_rot(bq1Prev, p1Local);\n  let pc1 = p1Local + off1;\n  let xcB = bp1 + quat_rot(bq1, pc1);\n  let xcBPrev = bp1Prev + quat_rot(bq1Prev, pc1);\n  let comB = bp1 + quat_rot(bq1, bodyMassProps[b1 * 7u].xyz);\n  let flags1 = bitcast<u32>(bodyMassProps[b1 * 7u + 2u].w);\n  let applyB = (flags1 & 1u) == 0u;\n\n  let pen = (m0 + m1) - dot(n, xsB - xsA);\n  if (pen <= 0.0) { return; }\n\n  let load = ke * pen;\n  let approach = dot(n, (xsB - xsBPrev) - (xsA - xsAPrev)) * ce.invDt;\n  var fNormMag = load;\n  if (kd > 0.0 && approach < 0.0) {\n    fNormMag = fNormMag - kd * approach;\n  }\n  let fN = n * fNormMag;\n  let slip = (xcB - xcBPrev) - (xcA - xcAPrev);\n  let fT = friction_force(mu, load, n, slip, ce.frictionSmooth);\n  let fTot = fN + fT;\n\n  if (applyA) {\n    let b0u = u32(b0);\n    let tauA = cross(xsA - comA, -fN) + cross(xcA - comA, -fT);\n    let fOff = b0u * 8u;\n    atomicAddF32(fOff + 0u, -fTot.x);\n    atomicAddF32(fOff + 1u, -fTot.y);\n    atomicAddF32(fOff + 2u, -fTot.z);\n    atomicAddF32(fOff + 4u, tauA.x);\n    atomicAddF32(fOff + 5u, tauA.y);\n    atomicAddF32(fOff + 6u, tauA.z);\n  }\n  if (applyB) {\n    let tauB = cross(xsB - comB, fN) + cross(xcB - comB, fT);\n    let fOff = b1 * 8u;\n    atomicAddF32(fOff + 0u, fTot.x);\n    atomicAddF32(fOff + 1u, fTot.y);\n    atomicAddF32(fOff + 2u, fTot.z);\n    atomicAddF32(fOff + 4u, tauB.x);\n    atomicAddF32(fOff + 5u, tauB.y);\n    atomicAddF32(fOff + 6u, tauB.z);\n  }\n}\n", vt = "// Two-way deformable vertex <-> dynamic rigid primitive shape contact & friction.\n// Adds contact gradient (-force) to deformable gradBufAtomic AND equal-and-opposite\n// reaction force & torque to bodyForceTorqueAtomic.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidCouplingParams {\n  bodyContactRadius: f32,\n  bodyContactStiffness: f32,\n  frictionSmooth: f32,\n  numVerts: u32,\n  numShapes: u32,\n  _p0: u32,\n  _p1: u32,\n  _p2: u32,\n}\n\n@group(0) @binding(0) var<uniform> cParams: RigidCouplingParams;\n@group(0) @binding(1) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> vertProps: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> shapeWorld: array<vec4<f32>>; // 7 vec4s/shape\n@group(0) @binding(5) var<storage, read_write> gradBufAtomic: array<atomic<u32>>;\n@group(0) @binding(6) var<storage, read_write> bodyForceTorqueAtomic: array<atomic<u32>>;\n@group(0) @binding(7) var<storage, read> bodyRanges: array<vec4<u32>>; // x=vOff, y=vCnt, z=id, w=collisionFilter\n\nfn atomicAddGrad(idx: u32, val: f32) {\n  if (val == 0.0) { return; }\n  var oldBits = atomicLoad(&gradBufAtomic[idx]);\n  loop {\n    let newBits = bitcast<u32>(bitcast<f32>(oldBits) + val);\n    let res = atomicCompareExchangeWeak(&gradBufAtomic[idx], oldBits, newBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn atomicAddBody(idx: u32, val: f32) {\n  if (val == 0.0) { return; }\n  var oldBits = atomicLoad(&bodyForceTorqueAtomic[idx]);\n  loop {\n    let newBits = bitcast<u32>(bitcast<f32>(oldBits) + val);\n    let res = atomicCompareExchangeWeak(&bodyForceTorqueAtomic[idx], oldBits, newBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(-q.xyz, q.w);\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nstruct SdfSample {\n  gap: f32,\n  normal: vec3<f32>,\n  disp: vec3<f32>,\n}\n\nfn eval_shape_sdf(\n  shapeType: u32,\n  curPos: vec3<f32>, curRot: vec4<f32>,\n  prevPos: vec3<f32>, prevRot: vec4<f32>,\n  extents: vec3<f32>,\n  p: vec3<f32>,\n) -> SdfSample {\n  if (shapeType == 0u) {\n    // Sphere\n    let d = p - curPos;\n    let lenD = length(d);\n    let n = select(vec3<f32>(0.0, 1.0, 0.0), d / lenD, lenD > 1e-7);\n    let r = extents.x;\n    let surfLocal = quat_rot(quat_conj(curRot), n * r);\n    let prevSurf = prevPos + quat_rot(prevRot, surfLocal);\n    let curSurf = curPos + n * r;\n    return SdfSample(lenD - r, n, curSurf - prevSurf);\n  }\n  if (shapeType == 2u) {\n    // Capsule along local Y\n    let hh = extents.y;\n    let r = extents.x;\n    let aCur = curPos + quat_rot(curRot, vec3<f32>(0.0, -hh, 0.0));\n    let bCur = curPos + quat_rot(curRot, vec3<f32>(0.0, hh, 0.0));\n    let aPrev = prevPos + quat_rot(prevRot, vec3<f32>(0.0, -hh, 0.0));\n    let bPrev = prevPos + quat_rot(prevRot, vec3<f32>(0.0, hh, 0.0));\n    let ab = bCur - aCur;\n    let abSq = dot(ab, ab);\n    var t = 0.0;\n    if (abSq > 1e-12) { t = clamp(dot(p - aCur, ab) / abSq, 0.0, 1.0); }\n    let curC = aCur + ab * t;\n    let prevC = aPrev + (bPrev - aPrev) * t;\n    let d = p - curC;\n    let lenD = length(d);\n    let n = select(vec3<f32>(0.0, 1.0, 0.0), d / lenD, lenD > 1e-7);\n    let radLocal = quat_rot(quat_conj(curRot), n * r);\n    let prevSurf = prevC + quat_rot(prevRot, radLocal);\n    let curSurf = curC + n * r;\n    return SdfSample(lenD - r, n, curSurf - prevSurf);\n  }\n  // Box\n  let localP = quat_rot(quat_conj(curRot), p - curPos);\n  let h = extents;\n  let q = abs(localP) - h;\n  var gap = 0.0;\n  var localN = vec3<f32>(0.0, 1.0, 0.0);\n  var closestLocal = clamp(localP, -h, h);\n  if (q.x > 0.0 || q.y > 0.0 || q.z > 0.0) {\n    let outside = max(q, vec3<f32>(0.0));\n    gap = length(outside);\n    let s = select(vec3<f32>(1.0), vec3<f32>(-1.0), localP < vec3<f32>(0.0));\n    localN = select(vec3<f32>(0.0, 1.0, 0.0), (outside * s) / gap, gap > 1e-7);\n  } else if (q.x >= q.y && q.x >= q.z) {\n    gap = q.x;\n    let sx = select(1.0, -1.0, localP.x < 0.0);\n    localN = vec3<f32>(sx, 0.0, 0.0);\n    closestLocal.x = sx * h.x;\n  } else if (q.y >= q.z) {\n    gap = q.y;\n    let sy = select(1.0, -1.0, localP.y < 0.0);\n    localN = vec3<f32>(0.0, sy, 0.0);\n    closestLocal.y = sy * h.y;\n  } else {\n    gap = q.z;\n    let sz = select(1.0, -1.0, localP.z < 0.0);\n    localN = vec3<f32>(0.0, 0.0, sz);\n    closestLocal.z = sz * h.z;\n  }\n  let worldN = quat_rot(curRot, localN);\n  let curW = curPos + quat_rot(curRot, closestLocal);\n  let prevW = prevPos + quat_rot(prevRot, closestLocal);\n  return SdfSample(gap, worldN, curW - prevW);\n}\n\nfn friction_force(mu: f32, load: f32, n: vec3<f32>, rel: vec3<f32>, eps: f32) -> vec3<f32> {\n  let t = rel - dot(rel, n) * n;\n  let dist = length(t);\n  if (dist <= 0.0 || mu <= 0.0 || load <= 0.0) { return vec3<f32>(0.0); }\n  var mag = mu * load;\n  if (dist < eps && eps > 0.0) {\n    let r = dist / eps;\n    mag = mag * r * (2.0 - r);\n  }\n  return t * (-mag / dist);\n}\n\n@compute @workgroup_size(64)\nfn rigid_deformable_contacts(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= cParams.numVerts || cParams.numShapes == 0u || cParams.bodyContactStiffness <= 0.0) { return; }\n\n  let cVec = candPin[i];\n  let flags = bitcast<u32>(cVec.w);\n  if ((flags & 0x20000000u) != 0u) { return; }\n  let bIdx = (flags >> 16u) & 0x0fffu;\n  let vFilt = bodyRanges[bIdx].w;\n  let vGrp = vFilt & 0xffffu;\n  let vMsk = (vFilt >> 16u) & 0xffffu;\n  let x = cVec.xyz;\n  let prevX = posMass[i].xyz;\n  let vp = vertProps[i];\n  let r = select(cParams.bodyContactRadius, vp.w, vp.w > 0.0);\n  let k = cParams.bodyContactStiffness;\n  let vFric = vp.y;\n\n  var gradAcc = vec3<f32>(0.0);\n  for (var s = 0u; s < cParams.numShapes; s = s + 1u) {\n    let base = s * 7u;\n    let sFilt = bitcast<u32>(shapeWorld[base + 6u].z);\n    let sGrp = sFilt & 0xffffu;\n    let sMsk = (sFilt >> 16u) & 0xffffu;\n    if ((vGrp & sMsk) == 0u || (sGrp & vMsk) == 0u) { continue; }\n    let w0 = shapeWorld[base + 0u];\n    let curPos = w0.xyz;\n    let bodyIdx = bitcast<u32>(w0.w);\n    let curRot = shapeWorld[base + 1u];\n    let w2 = shapeWorld[base + 2u];\n    let prevPos = w2.xyz;\n    let packed = bitcast<u32>(w2.w);\n    let shapeType = packed & 0xffu;\n    let isKin = (packed >> 8u) & 1u;\n    let prevRot = shapeWorld[base + 3u];\n    let w4 = shapeWorld[base + 4u];\n    let comW = w4.xyz;\n    let shFric = w4.w;\n    let extents = shapeWorld[base + 5u].xyz;\n\n    let sdf = eval_shape_sdf(shapeType, curPos, curRot, prevPos, prevRot, extents, x);\n    let pen = r - sdf.gap;\n    if (pen <= 0.0) { continue; }\n\n    let load = k * (pen / r) * pen;\n    var fPart = sdf.normal * load;\n    let mu = min(vFric, shFric);\n    if (mu > 0.0) {\n      let rel = (x - prevX) - sdf.disp;\n      fPart = fPart + friction_force(mu, load, sdf.normal, rel, cParams.frictionSmooth);\n    }\n    gradAcc = gradAcc - fPart;\n\n    if (isKin == 0u) {\n      let surfPt = x - sdf.normal * sdf.gap;\n      let rf = -fPart;\n      let rTau = cross(surfPt - comW, rf);\n      let bOff = bodyIdx * 8u;\n      atomicAddBody(bOff + 0u, rf.x);\n      atomicAddBody(bOff + 1u, rf.y);\n      atomicAddBody(bOff + 2u, rf.z);\n      atomicAddBody(bOff + 4u, rTau.x);\n      atomicAddBody(bOff + 5u, rTau.y);\n      atomicAddBody(bOff + 6u, rTau.z);\n    }\n  }\n\n  if (gradAcc.x != 0.0 || gradAcc.y != 0.0 || gradAcc.z != 0.0) {\n    let gOff = i * 4u;\n    atomicAddGrad(gOff + 0u, gradAcc.x);\n    atomicAddGrad(gOff + 1u, gradAcc.y);\n    atomicAddGrad(gOff + 2u, gradAcc.z);\n  }\n}\n", yt = "// Two-way particle <-> rigid body spring-damper attachments.\n// Storage buffers: 8 (exact WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct AttachmentParams {\n  invDt: f32,\n  numAttachments: u32,\n  _p0: u32,\n  _p1: u32,\n}\n\n@group(0) @binding(0) var<uniform> aParams: AttachmentParams;\n@group(0) @binding(1) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> bodyPosePrev: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read> attachments: array<vec4<f32>>; // 2 vec4s/attachment\n@group(0) @binding(7) var<storage, read_write> gradBufAtomic: array<atomic<u32>>;\n@group(0) @binding(8) var<storage, read_write> bodyForceTorqueAtomic: array<atomic<u32>>;\n\nfn atomicAddGrad(idx: u32, val: f32) {\n  if (val == 0.0) { return; }\n  var oldBits = atomicLoad(&gradBufAtomic[idx]);\n  loop {\n    let newBits = bitcast<u32>(bitcast<f32>(oldBits) + val);\n    let res = atomicCompareExchangeWeak(&gradBufAtomic[idx], oldBits, newBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn atomicAddBody(idx: u32, val: f32) {\n  if (val == 0.0) { return; }\n  var oldBits = atomicLoad(&bodyForceTorqueAtomic[idx]);\n  loop {\n    let newBits = bitcast<u32>(bitcast<f32>(oldBits) + val);\n    let res = atomicCompareExchangeWeak(&bodyForceTorqueAtomic[idx], oldBits, newBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\n@compute @workgroup_size(64)\nfn rigid_attachment_forces(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let idx = gid.x;\n  if (idx >= aParams.numAttachments) { return; }\n\n  let a0 = attachments[idx * 2u];\n  let a1 = attachments[idx * 2u + 1u];\n  let bIdx = bitcast<u32>(a0.x);\n  let vIdx = bitcast<u32>(a0.y);\n  let enabled = bitcast<u32>(a0.z);\n  let k = a0.w;\n  if (enabled == 0u || !(k > 0.0)) { return; }\n  let localPt = a1.xyz;\n  let kd = a1.w;\n\n  let bPos = bodyPose[bIdx * 2u].xyz;\n  let bRot = bodyPose[bIdx * 2u + 1u];\n  let bPosPrev = bodyPosePrev[bIdx * 2u].xyz;\n  let bRotPrev = bodyPosePrev[bIdx * 2u + 1u];\n  let comLocal = bodyMassProps[bIdx * 7u].xyz;\n  let bodyFlags = bitcast<u32>(bodyMassProps[bIdx * 7u + 2u].w);\n\n  let cVec = candPin[vIdx];\n  if ((bitcast<u32>(cVec.w) & 0x20000000u) != 0u) { return; }\n  let anchor = bPos + quat_rot(bRot, localPt);\n  let anchorPrev = bPosPrev + quat_rot(bRotPrev, localPt);\n  let C = cVec.xyz - anchor;\n  let CPrev = posMass[vIdx].xyz - anchorPrev;\n  let fPart = -k * C - kd * (C - CPrev) * aParams.invDt;\n\n  // Particle gradient = -fPart\n  let gOff = vIdx * 4u;\n  atomicAddGrad(gOff + 0u, -fPart.x);\n  atomicAddGrad(gOff + 1u, -fPart.y);\n  atomicAddGrad(gOff + 2u, -fPart.z);\n\n  if ((bodyFlags & 1u) == 0u) {\n    let comW = bPos + quat_rot(bRot, comLocal);\n    let rf = -fPart;\n    let tau = cross(anchor - comW, rf);\n    let bOff = bIdx * 8u;\n    atomicAddBody(bOff + 0u, rf.x);\n    atomicAddBody(bOff + 1u, rf.y);\n    atomicAddBody(bOff + 2u, rf.z);\n    atomicAddBody(bOff + 4u, tau.x);\n    atomicAddBody(bOff + 5u, tau.y);\n    atomicAddBody(bOff + 6u, tau.z);\n  }\n}\n", bt = "// Take a one-time body-local anchor snapshot in GPU queue order when an\n// attachment is added. No synchronous readback or per-step work.\nstruct CaptureParams {\n  indices: vec4<u32>, // vertex, rigid body, live-field mask, pad\n  particle: vec4<f32>,\n  bodyPos: vec4<f32>,\n  bodyRot: vec4<f32>,\n};\n\n@group(0) @binding(0) var<uniform> params: CaptureParams;\n@group(0) @binding(1) var<storage, read> posMass: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read_write> anchor: vec4<f32>;\n\n@compute @workgroup_size(1)\nfn capture_rigid_attachment() {\n  let mask = params.indices.z;\n  let body = params.indices.y * 2u;\n  var particle = params.particle.xyz;\n  var pos = params.bodyPos.xyz;\n  var rotation = params.bodyRot;\n  if ((mask & 1u) != 0u) { particle = posMass[params.indices.x].xyz; }\n  if ((mask & 2u) != 0u) { pos = bodyPose[body].xyz; }\n  if ((mask & 4u) != 0u) { rotation = bodyPose[body + 1u]; }\n\n  let delta = particle - pos;\n  let conjugate = -rotation.xyz;\n  let t = 2.0 * cross(conjugate, delta);\n  anchor = vec4<f32>(delta + rotation.w * t + cross(conjugate, t), 0.0);\n}\n", xt = "// Anti-tunneling DAT truncation of deformable vertices against dynamic rigid primitive shapes.\n// Storage buffers: 5 (<= 8 WebGPU baseline limit).\n\nstruct RigidDatParams {\n  numVerts: u32,\n  numShapes: u32,\n  gamma: f32,\n  _pad: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: RigidDatParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> dispBuf: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> shapeWorld: array<vec4<f32>>; // 7 vec4s/shape\n@group(0) @binding(4) var<storage, read_write> fractionsU32: array<atomic<u32>>;\n@group(0) @binding(5) var<storage, read> bodyRanges: array<vec4<u32>>; // x=vOff, y=vCnt, z=id, w=collisionFilter\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> { return vec4<f32>(-q.xyz, q.w); }\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn eval_shape_gn(shapeType: u32, curPos: vec3<f32>, curRot: vec4<f32>, extents: vec3<f32>, p: vec3<f32>) -> vec4<f32> {\n  if (shapeType == 0u) {\n    let d = p - curPos;\n    let l = length(d);\n    let n = select(vec3<f32>(0.0, 1.0, 0.0), d / l, l > 1e-7);\n    return vec4<f32>(n, l - extents.x);\n  }\n  if (shapeType == 2u) {\n    let hh = extents.y;\n    let a = curPos + quat_rot(curRot, vec3<f32>(0.0, -hh, 0.0));\n    let b = curPos + quat_rot(curRot, vec3<f32>(0.0, hh, 0.0));\n    let ab = b - a;\n    let abSq = dot(ab, ab);\n    let t = select(0.0, clamp(dot(p - a, ab) / abSq, 0.0, 1.0), abSq > 1e-12);\n    let d = p - (a + ab * t);\n    let l = length(d);\n    let n = select(vec3<f32>(0.0, 1.0, 0.0), d / l, l > 1e-7);\n    return vec4<f32>(n, l - extents.x);\n  }\n  let localP = quat_rot(quat_conj(curRot), p - curPos);\n  let h = extents;\n  let q = abs(localP) - h;\n  var gap = 0.0;\n  var localN = vec3<f32>(0.0, 1.0, 0.0);\n  if (q.x > 0.0 || q.y > 0.0 || q.z > 0.0) {\n    let outside = max(q, vec3<f32>(0.0));\n    gap = length(outside);\n    let s = select(vec3<f32>(1.0), vec3<f32>(-1.0), localP < vec3<f32>(0.0));\n    localN = select(vec3<f32>(0.0, 1.0, 0.0), (outside * s) / gap, gap > 1e-7);\n  } else if (q.x >= q.y && q.x >= q.z) {\n    gap = q.x;\n    localN = vec3<f32>(select(1.0, -1.0, localP.x < 0.0), 0.0, 0.0);\n  } else if (q.y >= q.z) {\n    gap = q.y;\n    localN = vec3<f32>(0.0, select(1.0, -1.0, localP.y < 0.0), 0.0);\n  } else {\n    gap = q.z;\n    localN = vec3<f32>(0.0, 0.0, select(1.0, -1.0, localP.z < 0.0));\n  }\n  return vec4<f32>(quat_rot(curRot, localN), gap);\n}\n\n@compute @workgroup_size(64)\nfn rigid_dat_truncate(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= params.numVerts || params.numShapes == 0u) { return; }\n\n  let flags = bitcast<u32>(candPin[i].w);\n  if ((flags & 0x20008001u) != 0u) { return; }\n  let d = dispBuf[i].xyz;\n  if (dot(d, d) <= 0.0) { return; }\n\n  let bIdx = (flags >> 16u) & 0x0fffu;\n  let vFilt = bodyRanges[bIdx].w;\n  let vGrp = vFilt & 0xffffu;\n  let vMsk = (vFilt >> 16u) & 0xffffu;\n\n  let cur = candPin[i].xyz;\n  var tMin = 1.0;\n  let minGap = 1e-5;\n  for (var s = 0u; s < params.numShapes; s = s + 1u) {\n    let base = s * 7u;\n    let sFilt = bitcast<u32>(shapeWorld[base + 6u].z);\n    let sGrp = sFilt & 0xffffu;\n    let sMsk = (sFilt >> 16u) & 0xffffu;\n    if ((vGrp & sMsk) == 0u || (sGrp & vMsk) == 0u) { continue; }\n    let curPos = shapeWorld[base + 0u].xyz;\n    let curRot = shapeWorld[base + 1u];\n    let packed = bitcast<u32>(shapeWorld[base + 2u].w);\n    let shapeType = packed & 0xffu;\n    let extents = shapeWorld[base + 5u].xyz;\n    let gn = eval_shape_gn(shapeType, curPos, curRot, extents, cur);\n    let s0 = gn.w - minGap;\n    let dn = dot(gn.xyz, d);\n    if (s0 > 0.0 && s0 + dn < 0.0) {\n      let t = clamp((s0 / (-dn)) * params.gamma, 0.0, 1.0);\n      tMin = min(tMin, t);\n    }\n  }\n  if (tMin < 1.0) {\n    atomicMin(&fractionsU32[i], bitcast<u32>(tMin));\n  }\n}\n", St = "// Post-solve rigid-shape -> sleeping-deformable wake pass (runs once per substep on\n// converged bodyPose vs bodyPosePrev, strictly when sleeping.enabled is true).\n// Storage buffers: 5 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidWakeParams {\n  numVerts: u32,\n  numShapes: u32,\n  numAttachments: u32,\n  _pad: u32,\n  bodyContactRadius: f32,\n  wakeDistSq: f32,\n  _p0: f32,\n  _p1: f32,\n}\n\n@group(0) @binding(0) var<uniform> wParams: RigidWakeParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> vertProps: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> shapeWorld: array<vec4<f32>>; // 7 vec4s/shape\n@group(0) @binding(4) var<storage, read> bodyRanges: array<vec4<u32>>; // .w = collisionFilter\n@group(0) @binding(5) var<storage, read_write> wakeSticky: array<atomic<u32>>;\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(-q.xyz, q.w);\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn eval_shape_gap(shapeType: u32, pos: vec3<f32>, rot: vec4<f32>, extents: vec3<f32>, p: vec3<f32>) -> f32 {\n  if (shapeType == 0u) {\n    return length(p - pos) - extents.x;\n  }\n  if (shapeType == 2u) {\n    let hh = extents.y;\n    let a = pos + quat_rot(rot, vec3<f32>(0.0, -hh, 0.0));\n    let b = pos + quat_rot(rot, vec3<f32>(0.0, hh, 0.0));\n    let ab = b - a;\n    let abSq = dot(ab, ab);\n    let t = select(0.0, clamp(dot(p - a, ab) / abSq, 0.0, 1.0), abSq > 1e-12);\n    return length(p - (a + ab * t)) - extents.x;\n  }\n  let localP = quat_rot(quat_conj(rot), p - pos);\n  let q = abs(localP) - extents;\n  if (q.x > 0.0 || q.y > 0.0 || q.z > 0.0) {\n    return length(max(q, vec3<f32>(0.0)));\n  }\n  return max(q.x, max(q.y, q.z));\n}\n\n@compute @workgroup_size(64)\nfn rigid_wake_shapes(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let i = gid.x;\n  if (i >= wParams.numVerts || wParams.numShapes == 0u) { return; }\n\n  let cVec = candPin[i];\n  let flags = bitcast<u32>(cVec.w);\n  // Only test sleeping (FLAG_INACTIVE) non-disabled vertices\n  if ((flags & 0x20000000u) != 0u || (flags & 0x8000u) == 0u) { return; }\n\n  let bIdx = (flags >> 16u) & 0x0fffu;\n  let vFilt = bodyRanges[bIdx].w;\n  let vGrp = vFilt & 0xffffu;\n  let vMsk = (vFilt >> 16u) & 0xffffu;\n  let x = cVec.xyz;\n  let vp = vertProps[i];\n  let r = select(wParams.bodyContactRadius, vp.w, vp.w > 0.0);\n\n  for (var s = 0u; s < wParams.numShapes; s = s + 1u) {\n    let base = s * 7u;\n    let sFilt = bitcast<u32>(shapeWorld[base + 6u].z);\n    let sGrp = sFilt & 0xffffu;\n    let sMsk = (sFilt >> 16u) & 0xffffu;\n    if ((vGrp & sMsk) == 0u || (sGrp & vMsk) == 0u) { continue; }\n\n    let curPos = shapeWorld[base + 0u].xyz;\n    let curRot = shapeWorld[base + 1u];\n    let w2 = shapeWorld[base + 2u];\n    let prevPos = w2.xyz;\n    let prevRot = shapeWorld[base + 3u];\n\n    let shapeType = bitcast<u32>(w2.w) & 0xffu;\n    let extents = shapeWorld[base + 5u].xyz;\n    // Only consider shapes within contact radius at current (incoming) or previous (support loss) pose\n    if (eval_shape_gap(shapeType, curPos, curRot, extents, x) >= r &&\n        eval_shape_gap(shapeType, prevPos, prevRot, extents, x) >= r) {\n      continue;\n    }\n\n    // Wake iff the rigid shape actually moved faster than speedThreshold at its center or at x\n    let dPos = curPos - prevPos;\n    var shapeMoved = dot(dPos, dPos) > wParams.wakeDistSq;\n    if (!shapeMoved) {\n      let localPrev = quat_rot(quat_conj(prevRot), x - prevPos);\n      let dCarry = (curPos + quat_rot(curRot, localPrev)) - x;\n      shapeMoved = dot(dCarry, dCarry) > wParams.wakeDistSq;\n    }\n    if (shapeMoved) {\n      atomicStore(&wakeSticky[bIdx], 1u);\n      return;\n    }\n  }\n}\n", Ct = "// Post-solve rigid-attachment -> sleeping-deformable wake pass (runs once per substep on\n// converged bodyPose vs bodyPosePrev, strictly when sleeping.enabled is true).\n// Storage buffers: 5 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidWakeParams {\n  numVerts: u32,\n  numShapes: u32,\n  numAttachments: u32,\n  _pad: u32,\n  bodyContactRadius: f32,\n  wakeDistSq: f32,\n  _p0: f32,\n  _p1: f32,\n}\n\n@group(0) @binding(0) var<uniform> wParams: RigidWakeParams;\n@group(0) @binding(1) var<storage, read> candPin: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> bodyPosePrev: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> attachments: array<vec4<f32>>; // 2 vec4s/attachment\n@group(0) @binding(5) var<storage, read_write> wakeSticky: array<atomic<u32>>;\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\n@compute @workgroup_size(64)\nfn rigid_wake_attachments(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let idx = gid.x;\n  if (idx >= wParams.numAttachments) { return; }\n\n  let a0 = attachments[idx * 2u];\n  let a1 = attachments[idx * 2u + 1u];\n  let rbIdx = bitcast<u32>(a0.x);\n  let vIdx = bitcast<u32>(a0.y);\n  let enabled = bitcast<u32>(a0.z);\n  let k = a0.w;\n  if (enabled == 0u || !(k > 0.0)) { return; }\n\n  let flags = bitcast<u32>(candPin[vIdx].w);\n  // Skip disabled vertices; fire for both sleeping (to wake immediately) and awake\n  // (to reset quietTime while the attached rigid anchor is actively moving).\n  if ((flags & 0x20000000u) != 0u) { return; }\n\n  let localPt = a1.xyz;\n  let bPos = bodyPose[rbIdx * 2u].xyz;\n  let bRot = bodyPose[rbIdx * 2u + 1u];\n  let bPosPrev = bodyPosePrev[rbIdx * 2u].xyz;\n  let bRotPrev = bodyPosePrev[rbIdx * 2u + 1u];\n\n  let anchor = bPos + quat_rot(bRot, localPt);\n  let anchorPrev = bPosPrev + quat_rot(bRotPrev, localPt);\n  let d = anchor - anchorPrev;\n  if (dot(d, d) > wParams.wakeDistSq) {\n    let defBodyIdx = (flags >> 16u) & 0x0fffu;\n    atomicStore(&wakeSticky[defBodyIdx], 1u);\n  }\n}\n", wt = "// Step-start history option & scale carry clamping for NeDORigid.\n// Storage buffers: 2 (<= 8 WebGPU baseline limit).\n\nstruct RigidStepStartParams {\n  numBodies: u32,\n  numGroups: u32,\n  clearVectors: u32, // 1 for 'clear' | 'keep_scale'\n  resetScale: u32,   // 1 for 'clear' | 'reset_scale'\n  carryRadius: f32,  // log(scaleCarryRatio)\n  _p0: u32,\n  _p1: u32,\n  _p2: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: RigidStepStartParams;\n@group(0) @binding(1) var<storage, read_write> rigidHistData: array<f32>;     // B * 36\n@group(0) @binding(2) var<storage, read_write> rigidGroupState: array<vec4<f32>>; // G * 2\n\n@compute @workgroup_size(64)\nfn rigid_step_start_history(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let idx = gid.x;\n  if (params.clearVectors != 0u && idx < params.numBodies) {\n    let base = idx * 36u;\n    for (var c = 0u; c < 36u; c = c + 1u) {\n      rigidHistData[base + c] = 0.0;\n    }\n  }\n  if (idx < params.numGroups) {\n    var gs = rigidGroupState[idx * 2u]; // x=logLin, y=logAng, z=initLin, w=initAng\n    if (params.resetScale != 0u) {\n      gs.x = gs.z;\n      gs.y = gs.w;\n    }\n    if (params.carryRadius > 0.0) {\n      gs.x = clamp(gs.x, gs.z - params.carryRadius, gs.z + params.carryRadius);\n      gs.y = clamp(gs.y, gs.w - params.carryRadius, gs.w + params.carryRadius);\n    }\n    rigidGroupState[idx * 2u] = gs;\n  }\n}\n", Tt = "// Stage 1 of NeDORigid pre-network:\n// 1. Parallel-transport 36-float history into current body orientation\n// 2. Transform (-force, -torque) into body frame (zero on kinematic)\n// 3. Atomic-max per-object translation & rotation gradient peaks\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidPreParams {\n  numBodies: u32,\n  numObjects: u32,\n  _p0: u32,\n  _p1: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: RigidPreParams;\n@group(0) @binding(1) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> bodyForceTorque: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read_write> rigidHistRot: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read_write> rigidHistData: array<f32>; // B * 36\n@group(0) @binding(6) var<storage, read_write> rigidGradBody: array<f32>; // B * 6\n@group(0) @binding(7) var<storage, read_write> rigidObjStats: array<atomic<u32>>; // O * 4: peak0, peak1, sq0, sq1\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn quat_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v - q.w * t + cross(q.xyz, t);\n}\n\nfn relative_rotation(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {\n  let near = select(b, -b, dot(a, b) < 0.0);\n  let ax = -a.x; let ay = -a.y; let az = -a.z; let aw = a.w;\n  let d = near - a;\n  return vec4<f32>(\n    aw * d.x + ax * d.w + ay * d.z - az * d.y,\n    aw * d.y - ax * d.z + ay * d.w + az * d.x,\n    aw * d.z + ax * d.y - ay * d.x + az * d.w,\n    dot(a, near),\n  );\n}\n\n@compute @workgroup_size(64)\nfn rigid_transport_and_grad(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= params.numBodies) { return; }\n\n  let qCur = bodyPose[b * 2u + 1u];\n  let qOld = rigidHistRot[b];\n  let rel = relative_rotation(qCur, qOld);\n\n  // Rotate all 12 vec3 slices in rigidHistData[b*36 .. b*36+36)\n  let hBase = b * 36u;\n  for (var col = 0u; col < 36u; col = col + 3u) {\n    let v = vec3<f32>(rigidHistData[hBase + col], rigidHistData[hBase + col + 1u], rigidHistData[hBase + col + 2u]);\n    let rv = quat_rot(rel, v);\n    rigidHistData[hBase + col] = rv.x;\n    rigidHistData[hBase + col + 1u] = rv.y;\n    rigidHistData[hBase + col + 2u] = rv.z;\n  }\n  rigidHistRot[b] = qCur;\n\n  let flags = bitcast<u32>(bodyMassProps[b * 7u + 2u].w);\n  let isKin = (flags & 1u) != 0u;\n  let objId = (flags >> 1u) & 0x7fffu;\n\n  var gt = vec3<f32>(0.0);\n  var gr = vec3<f32>(0.0);\n  if (!isKin) {\n    let f = bodyForceTorque[b * 2u].xyz;\n    let tau = bodyForceTorque[b * 2u + 1u].xyz;\n    gt = -quat_rot_inv(qCur, f);\n    gr = -quat_rot_inv(qCur, tau);\n  }\n\n  let gBase = b * 6u;\n  rigidGradBody[gBase + 0u] = gt.x;\n  rigidGradBody[gBase + 1u] = gt.y;\n  rigidGradBody[gBase + 2u] = gt.z;\n  rigidGradBody[gBase + 3u] = gr.x;\n  rigidGradBody[gBase + 4u] = gr.y;\n  rigidGradBody[gBase + 5u] = gr.z;\n\n  // Non-negative f32 preserves order under u32 atomicMax\n  let p0 = max(max(abs(gt.x), abs(gt.y)), abs(gt.z));\n  let p1 = max(max(abs(gr.x), abs(gr.y)), abs(gr.z));\n  atomicMax(&rigidObjStats[objId * 4u + 0u], bitcast<u32>(p0));\n  atomicMax(&rigidObjStats[objId * 4u + 1u], bitcast<u32>(p1));\n}\n", Et = "// Stage 2 of NeDORigid pre-network: accumulate peak-scaled squares per object.\n// Storage buffers: 3 (<= 8 WebGPU baseline limit).\n\nstruct RigidPreParams {\n  numBodies: u32,\n  numObjects: u32,\n  _p0: u32,\n  _p1: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: RigidPreParams;\n@group(0) @binding(1) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> rigidGradBody: array<f32>;\n@group(0) @binding(3) var<storage, read_write> rigidObjStats: array<atomic<u32>>; // O * 4\n\nfn atomicAddF32(idx: u32, val: f32) {\n  if (val == 0.0) { return; }\n  var oldBits = atomicLoad(&rigidObjStats[idx]);\n  loop {\n    let newBits = bitcast<u32>(bitcast<f32>(oldBits) + val);\n    let res = atomicCompareExchangeWeak(&rigidObjStats[idx], oldBits, newBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\n@compute @workgroup_size(64)\nfn rigid_accum_sq(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= params.numBodies) { return; }\n\n  let flags = bitcast<u32>(bodyMassProps[b * 7u + 2u].w);\n  if ((flags & 1u) != 0u) { return; }\n  let objId = (flags >> 1u) & 0x7fffu;\n\n  let peak0 = bitcast<f32>(atomicLoad(&rigidObjStats[objId * 4u + 0u]));\n  let peak1 = bitcast<f32>(atomicLoad(&rigidObjStats[objId * 4u + 1u]));\n  let div0 = select(1.0, peak0, peak0 > 0.0);\n  let div1 = select(1.0, peak1, peak1 > 0.0);\n\n  let gBase = b * 6u;\n  let gt = vec3<f32>(rigidGradBody[gBase], rigidGradBody[gBase + 1u], rigidGradBody[gBase + 2u]) / div0;\n  let gr = vec3<f32>(rigidGradBody[gBase + 3u], rigidGradBody[gBase + 4u], rigidGradBody[gBase + 5u]) / div1;\n\n  atomicAddF32(objId * 4u + 2u, dot(gt, gt));\n  atomicAddF32(objId * 4u + 3u, dot(gr, gr));\n}\n", Dt = "// Stage 3 of NeDORigid pre-network: pack 42D soft-clipped body features.\n// Storage buffers: 6 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidPreParams {\n  numBodies: u32,\n  numObjects: u32,\n  _p0: u32,\n  _p1: u32,\n}\n\nconst F32_TINY: f32 = 1.17549435e-38;\n\n@group(0) @binding(0) var<uniform> params: RigidPreParams;\n@group(0) @binding(1) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> rigidGradBody: array<f32>;  // B * 6\n@group(0) @binding(3) var<storage, read> rigidHistData: array<f32>;  // B * 36\n@group(0) @binding(4) var<storage, read> rigidObjStats: array<f32>;  // O * 4\n@group(0) @binding(5) var<storage, read> rigidObjMeta: array<f32>;   // O (freeCount)\n@group(0) @binding(6) var<storage, read_write> rigidFeatures: array<f32>; // B * 42\n\nfn soft_clip(x: f32) -> f32 {\n  return 10.0 * tanh(clamp(x * 0.1, -20.0, 20.0));\n}\n\nfn at_least(v: f32, lo: f32) -> f32 {\n  if (v < lo) { return lo; }\n  return v;\n}\n\n@compute @workgroup_size(64)\nfn rigid_build_features(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= params.numBodies) { return; }\n\n  let fBase = b * 42u;\n  let flags = bitcast<u32>(bodyMassProps[b * 7u + 2u].w);\n  if ((flags & 1u) != 0u) {\n    for (var c = 0u; c < 42u; c = c + 1u) {\n      rigidFeatures[fBase + c] = 0.0;\n    }\n    return;\n  }\n\n  let objId = (flags >> 1u) & 0x7fffu;\n  let freeCnt = max(rigidObjMeta[objId], 1.0);\n  let denom = 3.0 * freeCnt;\n  let peak0 = rigidObjStats[objId * 4u + 0u];\n  let peak1 = rigidObjStats[objId * 4u + 1u];\n  let sq0 = rigidObjStats[objId * 4u + 2u];\n  let sq1 = rigidObjStats[objId * 4u + 3u];\n  let rmsT = at_least(peak0 * sqrt(sq0 / denom), F32_TINY);\n  let rmsR = at_least(peak1 * sqrt(sq1 / denom), F32_TINY);\n\n  let gBase = b * 6u;\n  let hBase = b * 36u; // [0..5]=lastGrad, [6..11]=lastUpd, [12..23]=older0(grad6,dir6), [24..35]=older1(grad6,dir6)\n  for (var c = 0u; c < 6u; c = c + 1u) {\n    let rms = select(rmsR, rmsT, c < 3u);\n    rigidFeatures[fBase + c] = soft_clip(rigidGradBody[gBase + c] / rms);\n    rigidFeatures[fBase + 6u + c] = soft_clip(rigidHistData[hBase + c] / rms);\n    rigidFeatures[fBase + 12u + c] = soft_clip(rigidHistData[hBase + 6u + c]);\n    rigidFeatures[fBase + 18u + c] = soft_clip(rigidHistData[hBase + 12u + c] / rms);\n    rigidFeatures[fBase + 24u + c] = soft_clip(rigidHistData[hBase + 18u + c]);\n    rigidFeatures[fBase + 30u + c] = soft_clip(rigidHistData[hBase + 24u + c] / rms);\n    rigidFeatures[fBase + 36u + c] = soft_clip(rigidHistData[hBase + 30u + c]);\n  }\n}\n", Ot = "// Fused single-workgroup NeDORigid pre-network (for numBodies <= 64 && numObjects <= 64):\n// combines rigid_transport_and_grad + rigid_accum_sq + rigid_build_features into 1 dispatch\n// with workgroup-shared peak/sumSq reductions (zero global rigidObjStats atomics).\n// Storage buffers: 8 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidPreParams {\n  numBodies: u32,\n  numObjects: u32,\n  _p0: u32,\n  _p1: u32,\n}\n\nconst F32_TINY: f32 = 1.17549435e-38;\n\n@group(0) @binding(0) var<uniform> params: RigidPreParams;\n@group(0) @binding(1) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> bodyForceTorque: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read_write> rigidHistRot: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read_write> rigidHistData: array<f32>; // B * 36\n@group(0) @binding(6) var<storage, read_write> rigidGradBody: array<f32>; // B * 6\n@group(0) @binding(7) var<storage, read> rigidObjMeta: array<f32>;        // O (freeCount)\n@group(0) @binding(8) var<storage, read_write> rigidFeatures: array<f32>; // B * 42\n\nvar<workgroup> smPeak0: array<atomic<u32>, 64>;\nvar<workgroup> smPeak1: array<atomic<u32>, 64>;\nvar<workgroup> smBodySq0: array<f32, 64>;\nvar<workgroup> smBodySq1: array<f32, 64>;\nvar<workgroup> smBodyObj: array<u32, 64>;\nvar<workgroup> smObjSq0: array<f32, 64>;\nvar<workgroup> smObjSq1: array<f32, 64>;\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn quat_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v - q.w * t + cross(q.xyz, t);\n}\n\nfn relative_rotation(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {\n  let near = select(b, -b, dot(a, b) < 0.0);\n  let ax = -a.x; let ay = -a.y; let az = -a.z; let aw = a.w;\n  let d = near - a;\n  return vec4<f32>(\n    aw * d.x + ax * d.w + ay * d.z - az * d.y,\n    aw * d.y - ax * d.z + ay * d.w + az * d.x,\n    aw * d.z + ax * d.y - ay * d.x + az * d.w,\n    dot(a, near),\n  );\n}\n\nfn soft_clip(x: f32) -> f32 {\n  return 10.0 * tanh(clamp(x * 0.1, -20.0, 20.0));\n}\n\nfn at_least(v: f32, lo: f32) -> f32 {\n  if (v < lo) { return lo; }\n  return v;\n}\n\n@compute @workgroup_size(64)\nfn rigid_pre_single_wg(@builtin(local_invocation_id) lid: vec3<u32>) {\n  let b = lid.x;\n  atomicStore(&smPeak0[b], 0u);\n  atomicStore(&smPeak1[b], 0u);\n  smBodySq0[b] = 0.0;\n  smBodySq1[b] = 0.0;\n  smBodyObj[b] = 0xffffffffu;\n  workgroupBarrier();\n\n  let isValid = b < params.numBodies;\n  var isKin = true;\n  var objId = 0u;\n  var gt = vec3<f32>(0.0);\n  var gr = vec3<f32>(0.0);\n\n  // Stage 1: parallel-transport history + body-frame gradient + per-object peak\n  if (isValid) {\n    let qCur = bodyPose[b * 2u + 1u];\n    let qOld = rigidHistRot[b];\n    let rel = relative_rotation(qCur, qOld);\n\n    let hBase = b * 36u;\n    for (var col = 0u; col < 36u; col = col + 3u) {\n      let v = vec3<f32>(rigidHistData[hBase + col], rigidHistData[hBase + col + 1u], rigidHistData[hBase + col + 2u]);\n      let rv = quat_rot(rel, v);\n      rigidHistData[hBase + col] = rv.x;\n      rigidHistData[hBase + col + 1u] = rv.y;\n      rigidHistData[hBase + col + 2u] = rv.z;\n    }\n    rigidHistRot[b] = qCur;\n\n    let flags = bitcast<u32>(bodyMassProps[b * 7u + 2u].w);\n    isKin = (flags & 1u) != 0u;\n    objId = (flags >> 1u) & 0x7fffu;\n\n    if (!isKin) {\n      let f = bodyForceTorque[b * 2u].xyz;\n      let tau = bodyForceTorque[b * 2u + 1u].xyz;\n      gt = -quat_rot_inv(qCur, f);\n      gr = -quat_rot_inv(qCur, tau);\n      smBodyObj[b] = objId;\n    }\n\n    let gBase = b * 6u;\n    rigidGradBody[gBase + 0u] = gt.x;\n    rigidGradBody[gBase + 1u] = gt.y;\n    rigidGradBody[gBase + 2u] = gt.z;\n    rigidGradBody[gBase + 3u] = gr.x;\n    rigidGradBody[gBase + 4u] = gr.y;\n    rigidGradBody[gBase + 5u] = gr.z;\n\n    let p0 = max(max(abs(gt.x), abs(gt.y)), abs(gt.z));\n    let p1 = max(max(abs(gr.x), abs(gr.y)), abs(gr.z));\n    atomicMax(&smPeak0[objId], bitcast<u32>(p0));\n    atomicMax(&smPeak1[objId], bitcast<u32>(p1));\n  }\n  workgroupBarrier();\n\n  // Stage 2: deterministic per-object peak-scaled sum of squares (zero atomics!)\n  if (isValid && !isKin) {\n    let peak0 = bitcast<f32>(atomicLoad(&smPeak0[objId]));\n    let peak1 = bitcast<f32>(atomicLoad(&smPeak1[objId]));\n    let div0 = select(1.0, peak0, peak0 > 0.0);\n    let div1 = select(1.0, peak1, peak1 > 0.0);\n    let st = gt / div0;\n    let sr = gr / div1;\n    smBodySq0[b] = dot(st, st);\n    smBodySq1[b] = dot(sr, sr);\n  }\n  workgroupBarrier();\n\n  if (b < params.numObjects) {\n    var s0 = 0.0;\n    var s1 = 0.0;\n    for (var j = 0u; j < params.numBodies; j = j + 1u) {\n      if (smBodyObj[j] == b) {\n        s0 = s0 + smBodySq0[j];\n        s1 = s1 + smBodySq1[j];\n      }\n    }\n    smObjSq0[b] = s0;\n    smObjSq1[b] = s1;\n  }\n  workgroupBarrier();\n\n  // Stage 3: pack 42D soft-clipped body features\n  if (!isValid) { return; }\n  let fBase = b * 42u;\n  if (isKin) {\n    for (var c = 0u; c < 42u; c = c + 1u) {\n      rigidFeatures[fBase + c] = 0.0;\n    }\n    return;\n  }\n\n  let freeCnt = max(rigidObjMeta[objId], 1.0);\n  let denom = 3.0 * freeCnt;\n  let peak0 = bitcast<f32>(atomicLoad(&smPeak0[objId]));\n  let peak1 = bitcast<f32>(atomicLoad(&smPeak1[objId]));\n  let sq0 = smObjSq0[objId];\n  let sq1 = smObjSq1[objId];\n  let rmsT = at_least(peak0 * sqrt(sq0 / denom), F32_TINY);\n  let rmsR = at_least(peak1 * sqrt(sq1 / denom), F32_TINY);\n\n  let hBase = b * 36u;\n  var gArr = array<f32, 6>(gt.x, gt.y, gt.z, gr.x, gr.y, gr.z);\n  for (var c = 0u; c < 6u; c = c + 1u) {\n    let rms = select(rmsR, rmsT, c < 3u);\n    rigidFeatures[fBase + c] = soft_clip(gArr[c] / rms);\n    rigidFeatures[fBase + 6u + c] = soft_clip(rigidHistData[hBase + c] / rms);\n    rigidFeatures[fBase + 12u + c] = soft_clip(rigidHistData[hBase + 6u + c]);\n    rigidFeatures[fBase + 18u + c] = soft_clip(rigidHistData[hBase + 12u + c] / rms);\n    rigidFeatures[fBase + 24u + c] = soft_clip(rigidHistData[hBase + 18u + c]);\n    rigidFeatures[fBase + 30u + c] = soft_clip(rigidHistData[hBase + 24u + c] / rms);\n    rigidFeatures[fBase + 36u + c] = soft_clip(rigidHistData[hBase + 30u + c]);\n  }\n}\n", kt = "// NeDORigid Stage 1 GNN: input_encoder(42 -> 192 -> 192, SiLU) + LayerNorm1 -> rigidH0V.\n// @workgroup_size(192): 1 body per workgroup (6 exact 32-wide SIMDgroups), 1 channel per thread.\n// Weights are transposed [in, out] for 100% unit-stride coalesced loads across all 192 threads.\n// Shared memory: sFeat[42] + sVec[192] + sRed[192] = 1,704 bytes.\n// Storage buffers: 3 (<= 8 WebGPU baseline limit).\n\nstruct RigidNnParams {\n  numBodies: u32,\n  numGroups: u32,\n  scaleResponse: u32, // 0=original, 1=log_reciprocal\n  _pad: u32,\n}\n\nconst W_ENC0_W: u32 = 0u;\nconst W_ENC0_B: u32 = 8064u;\nconst W_ENC2_W: u32 = 8256u;\nconst W_ENC2_B: u32 = 45120u;\nconst W_NORM1_W: u32 = 45312u;\nconst W_NORM1_B: u32 = 45504u;\nconst LN_EPS: f32 = 1e-5;\n\n@group(0) @binding(0) var<uniform> params: RigidNnParams;\n@group(0) @binding(1) var<storage, read> rigidFeatures: array<f32>;\n@group(0) @binding(2) var<storage, read> rigidWeights: array<f32>;\n@group(0) @binding(3) var<storage, read_write> rigidH0V: array<f32>; // B * 384 (192 h0 + 192 v)\n\nvar<workgroup> sFeat: array<f32, 42>;\nvar<workgroup> sVec: array<f32, 192>;\nvar<workgroup> sRed: array<f32, 192>;\n\nfn silu(x: f32) -> f32 {\n  return x / (1.0 + exp(-clamp(x, -40.0, 40.0)));\n}\n\n@compute @workgroup_size(192)\nfn rigid_nn_encode(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let b = wgId.x;\n  if (b >= params.numBodies) { return; }\n  let t = lid.x; // 0..191\n\n  if (t < 42u) {\n    sFeat[t] = rigidFeatures[b * 42u + t];\n  }\n  workgroupBarrier();\n\n  // Linear(42 -> 192) + SiLU (transposed [42, 192], 100% coalesced)\n  var a0 = rigidWeights[W_ENC0_B + t];\n  var a1 = 0.0;\n  var a2 = 0.0;\n  var a3 = 0.0;\n  for (var k = 0u; k < 40u; k = k + 4u) {\n    let base = W_ENC0_W + k * 192u + t;\n    a0 = fma(rigidWeights[base + 0u], sFeat[k + 0u], a0);\n    a1 = fma(rigidWeights[base + 192u], sFeat[k + 1u], a1);\n    a2 = fma(rigidWeights[base + 384u], sFeat[k + 2u], a2);\n    a3 = fma(rigidWeights[base + 576u], sFeat[k + 3u], a3);\n  }\n  let base40 = W_ENC0_W + 40u * 192u + t;\n  a0 = fma(rigidWeights[base40 + 0u], sFeat[40u], a0);\n  a1 = fma(rigidWeights[base40 + 192u], sFeat[41u], a1);\n  sVec[t] = silu((a0 + a1) + (a2 + a3));\n  workgroupBarrier();\n\n  // Linear(192 -> 192) -> h0 (transposed [192, 192], 100% coalesced)\n  var h0 = rigidWeights[W_ENC2_B + t];\n  var h1 = 0.0;\n  var h2 = 0.0;\n  var h3 = 0.0;\n  for (var k = 0u; k < 192u; k = k + 4u) {\n    let base = W_ENC2_W + k * 192u + t;\n    h0 = fma(rigidWeights[base + 0u], sVec[k + 0u], h0);\n    h1 = fma(rigidWeights[base + 192u], sVec[k + 1u], h1);\n    h2 = fma(rigidWeights[base + 384u], sVec[k + 2u], h2);\n    h3 = fma(rigidWeights[base + 576u], sVec[k + 3u], h3);\n  }\n  let h = (h0 + h1) + (h2 + h3);\n\n  let outBase = b * 384u;\n  rigidH0V[outBase + t] = h;\n\n  // LayerNorm1(h0) -> v (parallel 192-thread tree reduction in FP32)\n  sRed[t] = h;\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 128u]; }\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 64u]; }\n  workgroupBarrier();\n  if (t < 32u) { sRed[t] = sRed[t] + sRed[t + 32u]; }\n  workgroupBarrier();\n  if (t < 16u) { sRed[t] = sRed[t] + sRed[t + 16u]; }\n  workgroupBarrier();\n  if (t < 8u) { sRed[t] = sRed[t] + sRed[t + 8u]; }\n  workgroupBarrier();\n  let mean = (sRed[0] + sRed[1] + sRed[2] + sRed[3] + sRed[4] + sRed[5] + sRed[6] + sRed[7]) * (1.0 / 192.0);\n  workgroupBarrier();\n\n  let d = h - mean;\n  sRed[t] = d * d;\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 128u]; }\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 64u]; }\n  workgroupBarrier();\n  if (t < 32u) { sRed[t] = sRed[t] + sRed[t + 32u]; }\n  workgroupBarrier();\n  if (t < 16u) { sRed[t] = sRed[t] + sRed[t + 16u]; }\n  workgroupBarrier();\n  if (t < 8u) { sRed[t] = sRed[t] + sRed[t + 8u]; }\n  workgroupBarrier();\n  let varVal = (sRed[0] + sRed[1] + sRed[2] + sRed[3] + sRed[4] + sRed[5] + sRed[6] + sRed[7]) * (1.0 / 192.0);\n  let invStd = inverseSqrt(varVal + LN_EPS);\n\n  rigidH0V[outBase + 192u + t] = d * invStd * rigidWeights[W_NORM1_W + t] + rigidWeights[W_NORM1_B + t];\n}\n", At = "// FP16-accelerated NeDORigid Stage 1 GNN: input_encoder(42 -> 192 -> 192, SiLU) + LayerNorm1 -> rigidH0V.\n// @workgroup_size(192): 1 body per workgroup (6 exact 32-wide SIMDgroups), 1 channel per thread.\n// Uses K-blocked vec4<f16> weights & native vec4<f16> FMAs (4x fewer load instructions + 2x FP16 ALU).\n// Input features, SiLU, LayerNorm stats, and rigidH0V output stay strictly FP32.\n// Shared memory: sFeat4[11] (88 B) + sVec4[48] (384 B) + sRed[192] (768 B) = 1,240 bytes.\n// Storage buffers: 3 (<= 8 WebGPU baseline limit).\n\nenable f16;\n\nstruct RigidNnParams {\n  numBodies: u32,\n  numGroups: u32,\n  scaleResponse: u32,\n  _pad: u32,\n}\n\nconst WV_ENC0_W: u32 = 0u;\nconst WV_ENC0_B: u32 = 2112u;\nconst WV_ENC2_W: u32 = 2160u;\nconst WV_ENC2_B: u32 = 11376u;\nconst WV_NORM1_W: u32 = 11424u;\nconst WV_NORM1_B: u32 = 11472u;\nconst LN_EPS: f32 = 1e-5;\n\n@group(0) @binding(0) var<uniform> params: RigidNnParams;\n@group(0) @binding(1) var<storage, read> rigidFeatures: array<f32>;\n@group(0) @binding(2) var<storage, read> rigidWeights: array<vec4<f16>>;\n@group(0) @binding(3) var<storage, read_write> rigidH0V: array<f32>; // B * 384 (192 h0 + 192 v)\n\nvar<workgroup> sFeat4: array<vec4<f16>, 11>;\nvar<workgroup> sVec4: array<vec4<f16>, 48>;\nvar<workgroup> sRed: array<f32, 192>;\n\nfn silu(x: f32) -> f32 {\n  return x / (1.0 + exp(-clamp(x, -40.0, 40.0)));\n}\n\nfn hsum4(v: vec4<f16>) -> f32 {\n  let vf = vec4<f32>(v);\n  return (vf.x + vf.y) + (vf.z + vf.w);\n}\n\n@compute @workgroup_size(192)\nfn rigid_nn_encode(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let b = wgId.x;\n  if (b >= params.numBodies) { return; }\n  let t = lid.x; // 0..191\n\n  if (t < 42u) {\n    sRed[t] = rigidFeatures[b * 42u + t];\n  } else if (t < 44u) {\n    sRed[t] = 0.0;\n  }\n  workgroupBarrier();\n  if (t < 11u) {\n    let i4 = t * 4u;\n    sFeat4[t] = vec4<f16>(f16(sRed[i4]), f16(sRed[i4 + 1u]), f16(sRed[i4 + 2u]), f16(sRed[i4 + 3u]));\n  }\n  workgroupBarrier();\n\n  // Linear(42 -> 192) + SiLU (11 vec4<f16> K-blocks)\n  var a0 = vec4<f16>(0.0h);\n  var a1 = vec4<f16>(0.0h);\n  for (var kb = 0u; kb < 10u; kb = kb + 2u) {\n    let base = WV_ENC0_W + kb * 192u + t;\n    a0 = fma(rigidWeights[base], sFeat4[kb], a0);\n    a1 = fma(rigidWeights[base + 192u], sFeat4[kb + 1u], a1);\n  }\n  a0 = fma(rigidWeights[WV_ENC0_W + 10u * 192u + t], sFeat4[10u], a0);\n  let enc0Bias = f32(rigidWeights[WV_ENC0_B + (t >> 2u)][t & 3u]);\n  let s0 = silu(enc0Bias + hsum4(a0 + a1));\n  sRed[t] = s0;\n  workgroupBarrier();\n  if (t < 48u) {\n    let i4 = t * 4u;\n    sVec4[t] = vec4<f16>(f16(sRed[i4]), f16(sRed[i4 + 1u]), f16(sRed[i4 + 2u]), f16(sRed[i4 + 3u]));\n  }\n  workgroupBarrier();\n\n  // Linear(192 -> 192) -> h0 (48 vec4<f16> K-blocks)\n  var h0 = vec4<f16>(0.0h);\n  var h1 = vec4<f16>(0.0h);\n  for (var kb = 0u; kb < 48u; kb = kb + 2u) {\n    let base = WV_ENC2_W + kb * 192u + t;\n    h0 = fma(rigidWeights[base], sVec4[kb], h0);\n    h1 = fma(rigidWeights[base + 192u], sVec4[kb + 1u], h1);\n  }\n  let enc2Bias = f32(rigidWeights[WV_ENC2_B + (t >> 2u)][t & 3u]);\n  let h = enc2Bias + hsum4(h0 + h1);\n\n  let outBase = b * 384u;\n  rigidH0V[outBase + t] = h;\n\n  // LayerNorm1(h0) -> v (strictly FP32)\n  sRed[t] = h;\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 128u]; }\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 64u]; }\n  workgroupBarrier();\n  if (t < 32u) { sRed[t] = sRed[t] + sRed[t + 32u]; }\n  workgroupBarrier();\n  if (t < 16u) { sRed[t] = sRed[t] + sRed[t + 16u]; }\n  workgroupBarrier();\n  if (t < 8u) { sRed[t] = sRed[t] + sRed[t + 8u]; }\n  workgroupBarrier();\n  let mean = (sRed[0] + sRed[1] + sRed[2] + sRed[3] + sRed[4] + sRed[5] + sRed[6] + sRed[7]) * (1.0 / 192.0);\n  workgroupBarrier();\n\n  let d = h - mean;\n  sRed[t] = d * d;\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 128u]; }\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 64u]; }\n  workgroupBarrier();\n  if (t < 32u) { sRed[t] = sRed[t] + sRed[t + 32u]; }\n  workgroupBarrier();\n  if (t < 16u) { sRed[t] = sRed[t] + sRed[t + 16u]; }\n  workgroupBarrier();\n  if (t < 8u) { sRed[t] = sRed[t] + sRed[t + 8u]; }\n  workgroupBarrier();\n  let varVal = (sRed[0] + sRed[1] + sRed[2] + sRed[3] + sRed[4] + sRed[5] + sRed[6] + sRed[7]) * (1.0 / 192.0);\n  let invStd = inverseSqrt(varVal + LN_EPS);\n\n  let nw = f32(rigidWeights[WV_NORM1_W + (t >> 2u)][t & 3u]);\n  let nb = f32(rigidWeights[WV_NORM1_B + (t >> 2u)][t & 3u]);\n  rigidH0V[outBase + 192u + t] = d * invStd * nw + nb;\n}\n", jt = "// NeDORigid Stage 2 GNN: CSR joint neighbor mean -> proj(192->192) -> norm2\n// -> MLP(192->768->192, exact erf-GELU) -> output_norm -> direction_head(192->192->6, tanh)\n// + group mean pool scatter into rigidPoolAtomic[G * 192].\n// @workgroup_size(192): 1 body per workgroup (6 exact 32-wide SIMDgroups), 1 channel per thread.\n// Hidden linears use transposed [in, out] weights; dir2 uses row-major [6, 192] with parallel reduction.\n// Shared memory: sVec[192] + sMlp[768] + sRed[192] = 4,608 bytes.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nstruct RigidNnParams {\n  numBodies: u32,\n  numGroups: u32,\n  scaleResponse: u32,\n  _pad: u32,\n}\n\nconst W_PROJ_W: u32 = 45696u;\nconst W_PROJ_B: u32 = 82560u;\nconst W_NORM2_W: u32 = 82752u;\nconst W_NORM2_B: u32 = 82944u;\nconst W_MLP0_W: u32 = 83136u;\nconst W_MLP0_B: u32 = 230592u;\nconst W_MLP2_W: u32 = 231360u;\nconst W_MLP2_B: u32 = 378816u;\nconst W_OUTNORM_W: u32 = 379008u;\nconst W_OUTNORM_B: u32 = 379200u;\nconst W_DIR0_W: u32 = 379392u;\nconst W_DIR0_B: u32 = 416256u;\nconst W_DIR2_W: u32 = 416448u;\nconst W_DIR2_B: u32 = 417600u;\nconst LN_EPS: f32 = 1e-5;\nconst INV_SQRT2: f32 = 0.7071067811865475;\n\n@group(0) @binding(0) var<uniform> params: RigidNnParams;\n@group(0) @binding(1) var<storage, read> rigidH0V: array<f32>; // B * 384 (192 h0 + 192 v)\n@group(0) @binding(2) var<storage, read> graphRowPtr: array<u32>;\n@group(0) @binding(3) var<storage, read> graphColIdx: array<u32>;\n@group(0) @binding(4) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> rigidWeights: array<f32>;\n@group(0) @binding(6) var<storage, read_write> rigidDirProp: array<f32>; // B * 12\n@group(0) @binding(7) var<storage, read_write> rigidPoolAtomic: array<atomic<u32>>; // G * 192\n\nvar<workgroup> sVec: array<f32, 192>;\nvar<workgroup> sMlp: array<f32, 768>;\nvar<workgroup> sRed: array<f32, 192>;\n\nfn atomicAddPool(idx: u32, val: f32) {\n  if (val == 0.0) { return; }\n  var oldBits = atomicLoad(&rigidPoolAtomic[idx]);\n  loop {\n    let newBits = bitcast<u32>(bitcast<f32>(oldBits) + val);\n    let res = atomicCompareExchangeWeak(&rigidPoolAtomic[idx], oldBits, newBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn silu(x: f32) -> f32 {\n  return x / (1.0 + exp(-clamp(x, -40.0, 40.0)));\n}\n\nfn erf_approx(x: f32) -> f32 {\n  let ax = abs(x);\n  let t = 1.0 / (1.0 + 0.3275911 * ax);\n  let poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;\n  let y = 1.0 - poly * exp(-ax * ax);\n  return select(y, -y, x < 0.0);\n}\n\nfn gelu_exact(x: f32) -> f32 {\n  return 0.5 * x * (1.0 + erf_approx(x * INV_SQRT2));\n}\n\nfn layernorm192(t: u32, val: f32, wOff: u32, bOff: u32) -> f32 {\n  sRed[t] = val;\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 128u]; }\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 64u]; }\n  workgroupBarrier();\n  if (t < 32u) { sRed[t] = sRed[t] + sRed[t + 32u]; }\n  workgroupBarrier();\n  if (t < 16u) { sRed[t] = sRed[t] + sRed[t + 16u]; }\n  workgroupBarrier();\n  if (t < 8u) { sRed[t] = sRed[t] + sRed[t + 8u]; }\n  workgroupBarrier();\n  let mean = (sRed[0] + sRed[1] + sRed[2] + sRed[3] + sRed[4] + sRed[5] + sRed[6] + sRed[7]) * (1.0 / 192.0);\n  workgroupBarrier();\n\n  let d = val - mean;\n  sRed[t] = d * d;\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 128u]; }\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 64u]; }\n  workgroupBarrier();\n  if (t < 32u) { sRed[t] = sRed[t] + sRed[t + 32u]; }\n  workgroupBarrier();\n  if (t < 16u) { sRed[t] = sRed[t] + sRed[t + 16u]; }\n  workgroupBarrier();\n  if (t < 8u) { sRed[t] = sRed[t] + sRed[t + 8u]; }\n  workgroupBarrier();\n  let varVal = (sRed[0] + sRed[1] + sRed[2] + sRed[3] + sRed[4] + sRed[5] + sRed[6] + sRed[7]) * (1.0 / 192.0);\n  let invStd = inverseSqrt(varVal + LN_EPS);\n  return d * invStd * rigidWeights[wOff + t] + rigidWeights[bOff + t];\n}\n\n@compute @workgroup_size(192)\nfn rigid_nn_update(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let b = wgId.x;\n  if (b >= params.numBodies) { return; }\n  let t = lid.x; // 0..191\n\n  // 1. CSR joint neighbor mean of v\n  let rowStart = graphRowPtr[b];\n  let rowEnd = graphRowPtr[b + 1u];\n  let invDeg = 1.0 / f32(max(rowEnd - rowStart, 1u));\n  var m = 0.0;\n  for (var e = rowStart; e < rowEnd; e = e + 1u) {\n    let nb = graphColIdx[e];\n    m = m + rigidH0V[nb * 384u + 192u + t];\n  }\n  sVec[t] = m * invDeg;\n  workgroupBarrier();\n\n  // 2. r = h0 + proj(m) (transposed [192, 192])\n  var r0 = rigidH0V[b * 384u + t] + rigidWeights[W_PROJ_B + t];\n  var r1 = 0.0;\n  var r2 = 0.0;\n  var r3 = 0.0;\n  for (var k = 0u; k < 192u; k = k + 4u) {\n    let base = W_PROJ_W + k * 192u + t;\n    r0 = fma(rigidWeights[base + 0u], sVec[k + 0u], r0);\n    r1 = fma(rigidWeights[base + 192u], sVec[k + 1u], r1);\n    r2 = fma(rigidWeights[base + 384u], sVec[k + 2u], r2);\n    r3 = fma(rigidWeights[base + 576u], sVec[k + 3u], r3);\n  }\n  var r = (r0 + r1) + (r2 + r3);\n\n  // 3. norm2(r) -> sVec\n  let n2 = layernorm192(t, r, W_NORM2_W, W_NORM2_B);\n  sVec[t] = n2;\n  workgroupBarrier();\n\n  // 4. mlp0(192 -> 768) + GELU -> sMlp (transposed [192, 768], 4 output blocks per thread)\n  var m0 = rigidWeights[W_MLP0_B + t];\n  var m1 = rigidWeights[W_MLP0_B + 192u + t];\n  var m2 = rigidWeights[W_MLP0_B + 384u + t];\n  var m3 = rigidWeights[W_MLP0_B + 576u + t];\n  for (var k = 0u; k < 192u; k = k + 2u) {\n    let x0 = sVec[k];\n    let x1 = sVec[k + 1u];\n    let b0 = W_MLP0_W + k * 768u + t;\n    let b1 = b0 + 768u;\n    m0 = fma(rigidWeights[b0 + 0u], x0, m0);\n    m1 = fma(rigidWeights[b0 + 192u], x0, m1);\n    m2 = fma(rigidWeights[b0 + 384u], x0, m2);\n    m3 = fma(rigidWeights[b0 + 576u], x0, m3);\n    m0 = fma(rigidWeights[b1 + 0u], x1, m0);\n    m1 = fma(rigidWeights[b1 + 192u], x1, m1);\n    m2 = fma(rigidWeights[b1 + 384u], x1, m2);\n    m3 = fma(rigidWeights[b1 + 576u], x1, m3);\n  }\n  sMlp[t] = gelu_exact(m0);\n  sMlp[192u + t] = gelu_exact(m1);\n  sMlp[384u + t] = gelu_exact(m2);\n  sMlp[576u + t] = gelu_exact(m3);\n  workgroupBarrier();\n\n  // 5. x = r + mlp2(768 -> 192) (transposed [768, 192])\n  var p0 = rigidWeights[W_MLP2_B + t];\n  var p1 = 0.0;\n  var p2 = 0.0;\n  var p3 = 0.0;\n  for (var k = 0u; k < 768u; k = k + 4u) {\n    let base = W_MLP2_W + k * 192u + t;\n    p0 = fma(rigidWeights[base + 0u], sMlp[k + 0u], p0);\n    p1 = fma(rigidWeights[base + 192u], sMlp[k + 1u], p1);\n    p2 = fma(rigidWeights[base + 384u], sMlp[k + 2u], p2);\n    p3 = fma(rigidWeights[base + 576u], sMlp[k + 3u], p3);\n  }\n  r = r + (p0 + p1) + (p2 + p3);\n\n  // 6. z = output_norm(x)\n  let z = layernorm192(t, r, W_OUTNORM_W, W_OUTNORM_B);\n  sVec[t] = z;\n\n  // Scatter z into group pool sum\n  let flags = bitcast<u32>(bodyMassProps[b * 7u + 2u].w);\n  let g = (flags >> 16u) & 0x7fffu;\n  atomicAddPool(g * 192u + t, z);\n  workgroupBarrier();\n\n  // 7. direction_head.0 (192 -> 192, SiLU) -> register hid (transposed [192, 192])\n  var d0 = rigidWeights[W_DIR0_B + t];\n  var d1 = 0.0;\n  var d2 = 0.0;\n  var d3 = 0.0;\n  for (var k = 0u; k < 192u; k = k + 4u) {\n    let base = W_DIR0_W + k * 192u + t;\n    d0 = fma(rigidWeights[base + 0u], sVec[k + 0u], d0);\n    d1 = fma(rigidWeights[base + 192u], sVec[k + 1u], d1);\n    d2 = fma(rigidWeights[base + 384u], sVec[k + 2u], d2);\n    d3 = fma(rigidWeights[base + 576u], sVec[k + 3u], d3);\n  }\n  let hid = silu((d0 + d1) + (d2 + d3));\n  workgroupBarrier();\n\n  // 8. direction_head.2 (192 -> 6, tanh): cooperative 192-thread tree reduction (row-major [6, 192])\n  sMlp[t]        = rigidWeights[W_DIR2_W + 0u * 192u + t] * hid;\n  sMlp[192u + t] = rigidWeights[W_DIR2_W + 1u * 192u + t] * hid;\n  sMlp[384u + t] = rigidWeights[W_DIR2_W + 2u * 192u + t] * hid;\n  sMlp[576u + t] = rigidWeights[W_DIR2_W + 3u * 192u + t] * hid;\n  sVec[t]        = rigidWeights[W_DIR2_W + 4u * 192u + t] * hid;\n  sRed[t]        = rigidWeights[W_DIR2_W + 5u * 192u + t] * hid;\n  workgroupBarrier();\n\n  if (t < 64u) {\n    sMlp[t]        = sMlp[t]        + sMlp[t + 128u];\n    sMlp[192u + t] = sMlp[192u + t] + sMlp[192u + t + 128u];\n    sMlp[384u + t] = sMlp[384u + t] + sMlp[384u + t + 128u];\n    sMlp[576u + t] = sMlp[576u + t] + sMlp[576u + t + 128u];\n    sVec[t]        = sVec[t]        + sVec[t + 128u];\n    sRed[t]        = sRed[t]        + sRed[t + 128u];\n  }\n  workgroupBarrier();\n  if (t < 64u) {\n    sMlp[t]        = sMlp[t]        + sMlp[t + 64u];\n    sMlp[192u + t] = sMlp[192u + t] + sMlp[192u + t + 64u];\n    sMlp[384u + t] = sMlp[384u + t] + sMlp[384u + t + 64u];\n    sMlp[576u + t] = sMlp[576u + t] + sMlp[576u + t + 64u];\n    sVec[t]        = sVec[t]        + sVec[t + 64u];\n    sRed[t]        = sRed[t]        + sRed[t + 64u];\n  }\n  workgroupBarrier();\n  if (t < 32u) {\n    sMlp[t]        = sMlp[t]        + sMlp[t + 32u];\n    sMlp[192u + t] = sMlp[192u + t] + sMlp[192u + t + 32u];\n    sMlp[384u + t] = sMlp[384u + t] + sMlp[384u + t + 32u];\n    sMlp[576u + t] = sMlp[576u + t] + sMlp[576u + t + 32u];\n    sVec[t]        = sVec[t]        + sVec[t + 32u];\n    sRed[t]        = sRed[t]        + sRed[t + 32u];\n  }\n  workgroupBarrier();\n  if (t < 16u) {\n    sMlp[t]        = sMlp[t]        + sMlp[t + 16u];\n    sMlp[192u + t] = sMlp[192u + t] + sMlp[192u + t + 16u];\n    sMlp[384u + t] = sMlp[384u + t] + sMlp[384u + t + 16u];\n    sMlp[576u + t] = sMlp[576u + t] + sMlp[576u + t + 16u];\n    sVec[t]        = sVec[t]        + sVec[t + 16u];\n    sRed[t]        = sRed[t]        + sRed[t + 16u];\n  }\n  workgroupBarrier();\n  if (t < 8u) {\n    sMlp[t]        = sMlp[t]        + sMlp[t + 8u];\n    sMlp[192u + t] = sMlp[192u + t] + sMlp[192u + t + 8u];\n    sMlp[384u + t] = sMlp[384u + t] + sMlp[384u + t + 8u];\n    sMlp[576u + t] = sMlp[576u + t] + sMlp[576u + t + 8u];\n    sVec[t]        = sVec[t]        + sVec[t + 8u];\n    sRed[t]        = sRed[t]        + sRed[t + 8u];\n  }\n  workgroupBarrier();\n\n  if (t < 6u) {\n    var acc = rigidWeights[W_DIR2_B + t];\n    if (t < 4u) {\n      let base = t * 192u;\n      acc = acc + sMlp[base + 0u] + sMlp[base + 1u] + sMlp[base + 2u] + sMlp[base + 3u]\n                + sMlp[base + 4u] + sMlp[base + 5u] + sMlp[base + 6u] + sMlp[base + 7u];\n    } else if (t == 4u) {\n      acc = acc + sVec[0] + sVec[1] + sVec[2] + sVec[3] + sVec[4] + sVec[5] + sVec[6] + sVec[7];\n    } else {\n      acc = acc + sRed[0] + sRed[1] + sRed[2] + sRed[3] + sRed[4] + sRed[5] + sRed[6] + sRed[7];\n    }\n    rigidDirProp[b * 12u + t] = tanh(clamp(acc, -20.0, 20.0));\n  }\n}\n", Mt = "// FP16-accelerated NeDORigid Stage 2 GNN: CSR joint neighbor mean -> proj(192->192) -> norm2\n// -> MLP(192->768->192, exact erf-GELU) -> output_norm -> direction_head(192->192->6, tanh)\n// + group mean pool scatter into rigidPoolAtomic[G * 192].\n// @workgroup_size(192): 1 body per workgroup (6 exact 32-wide SIMDgroups), 1 channel per thread.\n// Hidden linears use K-blocked vec4<f16> weights & native vec4<f16> FMAs (4x fewer loads + 2x ALU);\n// LayerNorm stats, residual adds, GELU, SiLU, pool scatter, and direction head stay strictly FP32.\n// Shared memory: sVec4[48] (384 B) + sMlp4[192] (1,536 B) + sRed[192] (768 B)\n//              + sDirA[192] (3,072 B) + sDirB[192] (1,536 B) = 7,296 bytes.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n\nenable f16;\n\nstruct RigidNnParams {\n  numBodies: u32,\n  numGroups: u32,\n  scaleResponse: u32,\n  _pad: u32,\n}\n\nconst WV_PROJ_W: u32 = 11520u;\nconst WV_PROJ_B: u32 = 20736u;\nconst WV_NORM2_W: u32 = 20784u;\nconst WV_NORM2_B: u32 = 20832u;\nconst WV_MLP0_W: u32 = 20880u;\nconst WV_MLP0_B: u32 = 57744u;\nconst WV_MLP2_W: u32 = 57936u;\nconst WV_MLP2_B: u32 = 94800u;\nconst WV_OUTNORM_W: u32 = 94848u;\nconst WV_OUTNORM_B: u32 = 94896u;\nconst WV_DIR0_W: u32 = 94944u;\nconst WV_DIR0_B: u32 = 104160u;\nconst WV_DIR2_W0: u32 = 104208u;\nconst WV_DIR2_W1: u32 = 104400u;\nconst WV_DIR2_B: u32 = 104592u;\nconst LN_EPS: f32 = 1e-5;\nconst INV_SQRT2: f32 = 0.7071067811865475;\n\n@group(0) @binding(0) var<uniform> params: RigidNnParams;\n@group(0) @binding(1) var<storage, read> rigidH0V: array<f32>; // B * 384 (192 h0 + 192 v)\n@group(0) @binding(2) var<storage, read> graphRowPtr: array<u32>;\n@group(0) @binding(3) var<storage, read> graphColIdx: array<u32>;\n@group(0) @binding(4) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> rigidWeights: array<vec4<f16>>;\n@group(0) @binding(6) var<storage, read_write> rigidDirProp: array<f32>; // B * 12\n@group(0) @binding(7) var<storage, read_write> rigidPoolAtomic: array<atomic<u32>>; // G * 192\n\nvar<workgroup> sVec4: array<vec4<f16>, 48>;\nvar<workgroup> sMlp4: array<vec4<f16>, 192>;\nvar<workgroup> sRed: array<f32, 192>;\nvar<workgroup> sDirA: array<vec4<f32>, 192>;\nvar<workgroup> sDirB: array<vec2<f32>, 192>;\n\nfn atomicAddPool(idx: u32, val: f32) {\n  if (val == 0.0) { return; }\n  var oldBits = atomicLoad(&rigidPoolAtomic[idx]);\n  loop {\n    let newBits = bitcast<u32>(bitcast<f32>(oldBits) + val);\n    let res = atomicCompareExchangeWeak(&rigidPoolAtomic[idx], oldBits, newBits);\n    if (res.exchanged) { break; }\n    oldBits = res.old_value;\n  }\n}\n\nfn silu(x: f32) -> f32 {\n  return x / (1.0 + exp(-clamp(x, -40.0, 40.0)));\n}\n\nfn erf_approx(x: f32) -> f32 {\n  let ax = abs(x);\n  let t = 1.0 / (1.0 + 0.3275911 * ax);\n  let poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;\n  let y = 1.0 - poly * exp(-ax * ax);\n  return select(y, -y, x < 0.0);\n}\n\nfn gelu_exact(x: f32) -> f32 {\n  return 0.5 * x * (1.0 + erf_approx(x * INV_SQRT2));\n}\n\nfn hsum4(v: vec4<f16>) -> f32 {\n  let vf = vec4<f32>(v);\n  return (vf.x + vf.y) + (vf.z + vf.w);\n}\n\nfn layernorm192(t: u32, val: f32, wvOff: u32, bvOff: u32) -> f32 {\n  sRed[t] = val;\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 128u]; }\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 64u]; }\n  workgroupBarrier();\n  if (t < 32u) { sRed[t] = sRed[t] + sRed[t + 32u]; }\n  workgroupBarrier();\n  if (t < 16u) { sRed[t] = sRed[t] + sRed[t + 16u]; }\n  workgroupBarrier();\n  if (t < 8u) { sRed[t] = sRed[t] + sRed[t + 8u]; }\n  workgroupBarrier();\n  let mean = (sRed[0] + sRed[1] + sRed[2] + sRed[3] + sRed[4] + sRed[5] + sRed[6] + sRed[7]) * (1.0 / 192.0);\n  workgroupBarrier();\n\n  let d = val - mean;\n  sRed[t] = d * d;\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 128u]; }\n  workgroupBarrier();\n  if (t < 64u) { sRed[t] = sRed[t] + sRed[t + 64u]; }\n  workgroupBarrier();\n  if (t < 32u) { sRed[t] = sRed[t] + sRed[t + 32u]; }\n  workgroupBarrier();\n  if (t < 16u) { sRed[t] = sRed[t] + sRed[t + 16u]; }\n  workgroupBarrier();\n  if (t < 8u) { sRed[t] = sRed[t] + sRed[t + 8u]; }\n  workgroupBarrier();\n  let varVal = (sRed[0] + sRed[1] + sRed[2] + sRed[3] + sRed[4] + sRed[5] + sRed[6] + sRed[7]) * (1.0 / 192.0);\n  let invStd = inverseSqrt(varVal + LN_EPS);\n  let w = f32(rigidWeights[wvOff + (t >> 2u)][t & 3u]);\n  let b = f32(rigidWeights[bvOff + (t >> 2u)][t & 3u]);\n  return d * invStd * w + b;\n}\n\n@compute @workgroup_size(192)\nfn rigid_nn_update(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let b = wgId.x;\n  if (b >= params.numBodies) { return; }\n  let t = lid.x; // 0..191\n\n  // 1. CSR joint neighbor mean of v -> sVec4[0..47]\n  let rowStart = graphRowPtr[b];\n  let rowEnd = graphRowPtr[b + 1u];\n  let invDeg = 1.0 / f32(max(rowEnd - rowStart, 1u));\n  var m = 0.0;\n  for (var e = rowStart; e < rowEnd; e = e + 1u) {\n    let nb = graphColIdx[e];\n    m = m + rigidH0V[nb * 384u + 192u + t];\n  }\n  sRed[t] = m * invDeg;\n  workgroupBarrier();\n  if (t < 48u) {\n    let i4 = t * 4u;\n    sVec4[t] = vec4<f16>(f16(sRed[i4]), f16(sRed[i4 + 1u]), f16(sRed[i4 + 2u]), f16(sRed[i4 + 3u]));\n  }\n  workgroupBarrier();\n\n  // 2. r = h0 + proj(m) (48 vec4<f16> K-blocks)\n  var r0 = vec4<f16>(0.0h);\n  var r1 = vec4<f16>(0.0h);\n  for (var kb = 0u; kb < 48u; kb = kb + 2u) {\n    let base = WV_PROJ_W + kb * 192u + t;\n    r0 = fma(rigidWeights[base], sVec4[kb], r0);\n    r1 = fma(rigidWeights[base + 192u], sVec4[kb + 1u], r1);\n  }\n  let projBias = f32(rigidWeights[WV_PROJ_B + (t >> 2u)][t & 3u]);\n  var r = rigidH0V[b * 384u + t] + projBias + hsum4(r0 + r1);\n\n  // 3. norm2(r) -> sVec4[0..47]\n  let n2 = layernorm192(t, r, WV_NORM2_W, WV_NORM2_B);\n  workgroupBarrier();\n  sRed[t] = n2;\n  workgroupBarrier();\n  if (t < 48u) {\n    let i4 = t * 4u;\n    sVec4[t] = vec4<f16>(f16(sRed[i4]), f16(sRed[i4 + 1u]), f16(sRed[i4 + 2u]), f16(sRed[i4 + 3u]));\n  }\n  workgroupBarrier();\n\n  // 4. mlp0(192 -> 768) + GELU -> sMlp4[t] (thread t computes 4 consecutive outputs 4*t + 0..3!)\n  var m0 = vec4<f16>(0.0h);\n  var m1 = vec4<f16>(0.0h);\n  var m2 = vec4<f16>(0.0h);\n  var m3 = vec4<f16>(0.0h);\n  for (var kb = 0u; kb < 48u; kb = kb + 1u) {\n    let x4 = sVec4[kb];\n    let base = WV_MLP0_W + kb * 768u + t;\n    m0 = fma(rigidWeights[base + 0u], x4, m0);\n    m1 = fma(rigidWeights[base + 192u], x4, m1);\n    m2 = fma(rigidWeights[base + 384u], x4, m2);\n    m3 = fma(rigidWeights[base + 576u], x4, m3);\n  }\n  let mb = vec4<f32>(rigidWeights[WV_MLP0_B + t]);\n  sMlp4[t] = vec4<f16>(\n    f16(gelu_exact(mb.x + hsum4(m0))),\n    f16(gelu_exact(mb.y + hsum4(m1))),\n    f16(gelu_exact(mb.z + hsum4(m2))),\n    f16(gelu_exact(mb.w + hsum4(m3))),\n  );\n  workgroupBarrier();\n\n  // 5. x = r + mlp2(768 -> 192) (192 vec4<f16> K-blocks, 2x unrolled)\n  var p0 = vec4<f16>(0.0h);\n  var p1 = vec4<f16>(0.0h);\n  for (var kb = 0u; kb < 192u; kb = kb + 2u) {\n    let base = WV_MLP2_W + kb * 192u + t;\n    p0 = fma(rigidWeights[base], sMlp4[kb], p0);\n    p1 = fma(rigidWeights[base + 192u], sMlp4[kb + 1u], p1);\n  }\n  let mlp2Bias = f32(rigidWeights[WV_MLP2_B + (t >> 2u)][t & 3u]);\n  r = r + mlp2Bias + hsum4(p0 + p1);\n\n  // 6. z = output_norm(x) (strictly FP32)\n  let z = layernorm192(t, r, WV_OUTNORM_W, WV_OUTNORM_B);\n  workgroupBarrier();\n  sRed[t] = z;\n\n  // Scatter z into group pool sum (strictly FP32)\n  let flags = bitcast<u32>(bodyMassProps[b * 7u + 2u].w);\n  let g = (flags >> 16u) & 0x7fffu;\n  atomicAddPool(g * 192u + t, z);\n  workgroupBarrier();\n  if (t < 48u) {\n    let i4 = t * 4u;\n    sVec4[t] = vec4<f16>(f16(sRed[i4]), f16(sRed[i4 + 1u]), f16(sRed[i4 + 2u]), f16(sRed[i4 + 3u]));\n  }\n  workgroupBarrier();\n\n  // 7. direction_head.0 (192 -> 192, SiLU) -> FP32 hid\n  var d0 = vec4<f16>(0.0h);\n  var d1 = vec4<f16>(0.0h);\n  for (var kb = 0u; kb < 48u; kb = kb + 2u) {\n    let base = WV_DIR0_W + kb * 192u + t;\n    d0 = fma(rigidWeights[base], sVec4[kb], d0);\n    d1 = fma(rigidWeights[base + 192u], sVec4[kb + 1u], d1);\n  }\n  let dir0Bias = f32(rigidWeights[WV_DIR0_B + (t >> 2u)][t & 3u]);\n  let hid = silu(dir0Bias + hsum4(d0 + d1));\n\n  // 8. direction_head.2 (192 -> 6, tanh): vectorized cooperative 192-thread tree reduction in FP32\n  sDirA[t] = vec4<f32>(rigidWeights[WV_DIR2_W0 + t]) * hid;\n  sDirB[t] = vec2<f32>(rigidWeights[WV_DIR2_W1 + t].xy) * hid;\n  workgroupBarrier();\n\n  if (t < 64u) {\n    sDirA[t] = sDirA[t] + sDirA[t + 128u];\n    sDirB[t] = sDirB[t] + sDirB[t + 128u];\n  }\n  workgroupBarrier();\n  if (t < 64u) {\n    sDirA[t] = sDirA[t] + sDirA[t + 64u];\n    sDirB[t] = sDirB[t] + sDirB[t + 64u];\n  }\n  workgroupBarrier();\n  if (t < 32u) {\n    sDirA[t] = sDirA[t] + sDirA[t + 32u];\n    sDirB[t] = sDirB[t] + sDirB[t + 32u];\n  }\n  workgroupBarrier();\n  if (t < 16u) {\n    sDirA[t] = sDirA[t] + sDirA[t + 16u];\n    sDirB[t] = sDirB[t] + sDirB[t + 16u];\n  }\n  workgroupBarrier();\n  if (t < 8u) {\n    sDirA[t] = sDirA[t] + sDirA[t + 8u];\n    sDirB[t] = sDirB[t] + sDirB[t + 8u];\n  }\n  workgroupBarrier();\n\n  if (t == 0u) {\n    let sumA = vec4<f32>(rigidWeights[WV_DIR2_B])\n      + sDirA[0] + sDirA[1] + sDirA[2] + sDirA[3] + sDirA[4] + sDirA[5] + sDirA[6] + sDirA[7];\n    let sumB = vec2<f32>(rigidWeights[WV_DIR2_B + 1u].xy)\n      + sDirB[0] + sDirB[1] + sDirB[2] + sDirB[3] + sDirB[4] + sDirB[5] + sDirB[6] + sDirB[7];\n    let outA = tanh(clamp(sumA, vec4<f32>(-20.0), vec4<f32>(20.0)));\n    let outB = tanh(clamp(sumB, vec2<f32>(-20.0), vec2<f32>(20.0)));\n    let baseOut = b * 12u;\n    rigidDirProp[baseOut + 0u] = outA.x;\n    rigidDirProp[baseOut + 1u] = outA.y;\n    rigidDirProp[baseOut + 2u] = outA.z;\n    rigidDirProp[baseOut + 3u] = outA.w;\n    rigidDirProp[baseOut + 4u] = outB.x;\n    rigidDirProp[baseOut + 5u] = outB.y;\n  }\n}\n", Nt = "// NeDORigid Stage 3 GNN: scale_head(192 -> 192 -> 2) per group + log_reciprocal/original response.\n// @workgroup_size(192): 1 group per workgroup (6 exact 32-wide SIMDgroups), 1 channel per thread.\n// scale0 uses transposed [192, 192] weights; scale2 uses row-major [2, 192] with cooperative tree reduction.\n// Zeroes rigidPool in-place after loading to eliminate a separate clear pass.\n// Shared memory: sPool[192] + sHid[192] = 1,536 bytes.\n// Storage buffers: 3 (<= 8 WebGPU baseline limit).\n\nstruct RigidNnParams {\n  numBodies: u32,\n  numGroups: u32,\n  scaleResponse: u32, // 0=original, 1=log_reciprocal\n  _pad: u32,\n}\n\nconst W_SCALE0_W: u32 = 417606u;\nconst W_SCALE0_B: u32 = 454470u;\nconst W_SCALE2_W: u32 = 454662u;\nconst W_SCALE2_B: u32 = 455046u;\n\n@group(0) @binding(0) var<uniform> params: RigidNnParams;\n@group(0) @binding(1) var<storage, read_write> rigidPool: array<f32>; // G * 192 (zeroed in-place after load)\n@group(0) @binding(2) var<storage, read> rigidWeights: array<f32>;\n@group(0) @binding(3) var<storage, read_write> rigidGroupState: array<vec4<f32>>; // G * 2\n\nvar<workgroup> sPool: array<f32, 192>;\nvar<workgroup> sHid: array<f32, 192>;\n\nfn silu(x: f32) -> f32 {\n  return x / (1.0 + exp(-clamp(x, -40.0, 40.0)));\n}\n\nfn is_finite_f32(x: f32) -> bool {\n  return (bitcast<u32>(x) & 0x7f800000u) != 0x7f800000u;\n}\n\nfn scale_delta(acc: f32, resp: u32) -> f32 {\n  if (resp == 1u) {\n    let mag = log(1.0 + log(1.0 + abs(acc)));\n    return select(-mag, mag, acc >= 0.0);\n  }\n  return 2.0 * tanh(clamp(acc * 0.5, -20.0, 20.0)) - 1.0;\n}\n\n@compute @workgroup_size(192)\nfn rigid_nn_scale(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let g = wgId.x;\n  if (g >= params.numGroups) { return; }\n  let t = lid.x; // 0..191\n\n  let gs0 = rigidGroupState[g * 2u];\n  let gs1 = rigidGroupState[g * 2u + 1u];\n  let invSize = gs1.z;\n  let pIdx = g * 192u + t;\n  sPool[t] = rigidPool[pIdx] * invSize;\n  rigidPool[pIdx] = 0.0;\n  workgroupBarrier();\n\n  // scale_head.0 (192 -> 192, SiLU) (transposed [192, 192])\n  var a0 = rigidWeights[W_SCALE0_B + t];\n  var a1 = 0.0;\n  var a2 = 0.0;\n  var a3 = 0.0;\n  for (var k = 0u; k < 192u; k = k + 4u) {\n    let base = W_SCALE0_W + k * 192u + t;\n    a0 = fma(rigidWeights[base + 0u], sPool[k + 0u], a0);\n    a1 = fma(rigidWeights[base + 192u], sPool[k + 1u], a1);\n    a2 = fma(rigidWeights[base + 384u], sPool[k + 2u], a2);\n    a3 = fma(rigidWeights[base + 576u], sPool[k + 3u], a3);\n  }\n  let hid = silu((a0 + a1) + (a2 + a3));\n  workgroupBarrier();\n\n  // scale_head.2 (192 -> 2): cooperative 192-thread tree reduction (row-major [2, 192])\n  sPool[t] = rigidWeights[W_SCALE2_W + t] * hid;\n  sHid[t]  = rigidWeights[W_SCALE2_W + 192u + t] * hid;\n  workgroupBarrier();\n\n  if (t < 64u) {\n    sPool[t] = sPool[t] + sPool[t + 128u];\n    sHid[t]  = sHid[t]  + sHid[t + 128u];\n  }\n  workgroupBarrier();\n  if (t < 64u) {\n    sPool[t] = sPool[t] + sPool[t + 64u];\n    sHid[t]  = sHid[t]  + sHid[t + 64u];\n  }\n  workgroupBarrier();\n  if (t < 32u) {\n    sPool[t] = sPool[t] + sPool[t + 32u];\n    sHid[t]  = sHid[t]  + sHid[t + 32u];\n  }\n  workgroupBarrier();\n  if (t < 16u) {\n    sPool[t] = sPool[t] + sPool[t + 16u];\n    sHid[t]  = sHid[t]  + sHid[t + 16u];\n  }\n  workgroupBarrier();\n  if (t < 8u) {\n    sPool[t] = sPool[t] + sPool[t + 8u];\n    sHid[t]  = sHid[t]  + sHid[t + 8u];\n  }\n  workgroupBarrier();\n\n  if (t == 0u) {\n    let acc0 = rigidWeights[W_SCALE2_B + 0u]\n      + sPool[0] + sPool[1] + sPool[2] + sPool[3] + sPool[4] + sPool[5] + sPool[6] + sPool[7];\n    let acc1 = rigidWeights[W_SCALE2_B + 1u]\n      + sHid[0] + sHid[1] + sHid[2] + sHid[3] + sHid[4] + sHid[5] + sHid[6] + sHid[7];\n    let newLin = gs0.x + scale_delta(acc0, params.scaleResponse);\n    let newAng = gs0.y + scale_delta(acc1, params.scaleResponse);\n    let bad = select(0u, 1u, !(is_finite_f32(newLin) && is_finite_f32(newAng)));\n    rigidGroupState[g * 2u + 1u] = vec4<f32>(newLin, newAng, invSize, bitcast<f32>(bad));\n  }\n}\n", Pt = "// FP16-accelerated NeDORigid Stage 3 GNN: scale_head(192 -> 192 -> 2) per group + log_reciprocal/original response.\n// @workgroup_size(192): 1 group per workgroup (6 exact 32-wide SIMDgroups), 1 channel per thread.\n// scale0 uses K-blocked vec4<f16> weights & native vec4<f16> FMAs; scale2 reduction & log_scale stay strictly FP32.\n// Zeroes rigidPool in-place after loading to eliminate a separate clear pass.\n// Shared memory: sPool4[48] (384 B) + sRed[192] (768 B) + sRed2[192] (1,536 B) = 2,688 bytes.\n// Storage buffers: 3 (<= 8 WebGPU baseline limit).\n\nenable f16;\n\nstruct RigidNnParams {\n  numBodies: u32,\n  numGroups: u32,\n  scaleResponse: u32, // 0=original, 1=log_reciprocal\n  _pad: u32,\n}\n\nconst WV_SCALE0_W: u32 = 104594u;\nconst WV_SCALE0_B: u32 = 113810u;\nconst WV_SCALE2_W: u32 = 113858u;\nconst WV_SCALE2_B: u32 = 114050u;\n\n@group(0) @binding(0) var<uniform> params: RigidNnParams;\n@group(0) @binding(1) var<storage, read_write> rigidPool: array<f32>; // G * 192 (zeroed in-place after load)\n@group(0) @binding(2) var<storage, read> rigidWeights: array<vec4<f16>>;\n@group(0) @binding(3) var<storage, read_write> rigidGroupState: array<vec4<f32>>; // G * 2\n\nvar<workgroup> sPool4: array<vec4<f16>, 48>;\nvar<workgroup> sRed: array<f32, 192>;\nvar<workgroup> sRed2: array<vec2<f32>, 192>;\n\nfn silu(x: f32) -> f32 {\n  return x / (1.0 + exp(-clamp(x, -40.0, 40.0)));\n}\n\nfn hsum4(v: vec4<f16>) -> f32 {\n  let vf = vec4<f32>(v);\n  return (vf.x + vf.y) + (vf.z + vf.w);\n}\n\nfn is_finite_f32(x: f32) -> bool {\n  return (bitcast<u32>(x) & 0x7f800000u) != 0x7f800000u;\n}\n\nfn scale_delta(acc: f32, resp: u32) -> f32 {\n  if (resp == 1u) {\n    let mag = log(1.0 + log(1.0 + abs(acc)));\n    return select(-mag, mag, acc >= 0.0);\n  }\n  return 2.0 * tanh(clamp(acc * 0.5, -20.0, 20.0)) - 1.0;\n}\n\n@compute @workgroup_size(192)\nfn rigid_nn_scale(\n  @builtin(workgroup_id) wgId: vec3<u32>,\n  @builtin(local_invocation_id) lid: vec3<u32>,\n) {\n  let g = wgId.x;\n  if (g >= params.numGroups) { return; }\n  let t = lid.x; // 0..191\n\n  let gs0 = rigidGroupState[g * 2u];\n  let gs1 = rigidGroupState[g * 2u + 1u];\n  let invSize = gs1.z;\n  let pIdx = g * 192u + t;\n  sRed[t] = rigidPool[pIdx] * invSize;\n  rigidPool[pIdx] = 0.0;\n  workgroupBarrier();\n  if (t < 48u) {\n    let i4 = t * 4u;\n    sPool4[t] = vec4<f16>(f16(sRed[i4]), f16(sRed[i4 + 1u]), f16(sRed[i4 + 2u]), f16(sRed[i4 + 3u]));\n  }\n  workgroupBarrier();\n\n  // scale_head.0 (192 -> 192, SiLU) (48 vec4<f16> K-blocks)\n  var a0 = vec4<f16>(0.0h);\n  var a1 = vec4<f16>(0.0h);\n  for (var kb = 0u; kb < 48u; kb = kb + 2u) {\n    let base = WV_SCALE0_W + kb * 192u + t;\n    a0 = fma(rigidWeights[base], sPool4[kb], a0);\n    a1 = fma(rigidWeights[base + 192u], sPool4[kb + 1u], a1);\n  }\n  let s0Bias = f32(rigidWeights[WV_SCALE0_B + (t >> 2u)][t & 3u]);\n  let hid = silu(s0Bias + hsum4(a0 + a1));\n\n  // scale_head.2 (192 -> 2): cooperative 192-thread tree reduction in FP32\n  sRed2[t] = vec2<f32>(rigidWeights[WV_SCALE2_W + t].xy) * hid;\n  workgroupBarrier();\n\n  if (t < 64u) { sRed2[t] = sRed2[t] + sRed2[t + 128u]; }\n  workgroupBarrier();\n  if (t < 64u) { sRed2[t] = sRed2[t] + sRed2[t + 64u]; }\n  workgroupBarrier();\n  if (t < 32u) { sRed2[t] = sRed2[t] + sRed2[t + 32u]; }\n  workgroupBarrier();\n  if (t < 16u) { sRed2[t] = sRed2[t] + sRed2[t + 16u]; }\n  workgroupBarrier();\n  if (t < 8u) { sRed2[t] = sRed2[t] + sRed2[t + 8u]; }\n  workgroupBarrier();\n\n  if (t == 0u) {\n    let acc = vec2<f32>(rigidWeights[WV_SCALE2_B].xy)\n      + sRed2[0] + sRed2[1] + sRed2[2] + sRed2[3] + sRed2[4] + sRed2[5] + sRed2[6] + sRed2[7];\n    let newLin = gs0.x + scale_delta(acc.x, params.scaleResponse);\n    let newAng = gs0.y + scale_delta(acc.y, params.scaleResponse);\n    let bad = select(0u, 1u, !(is_finite_f32(newLin) && is_finite_f32(newAng)));\n    rigidGroupState[g * 2u + 1u] = vec4<f32>(newLin, newAng, invSize, bitcast<f32>(bad));\n  }\n}\n", Ft = "// NeDORigid Stage 4a: compute world-frame proposed step, filter non-finite/kinematic rows,\n// apply pose update to bodyPose, and flag groups with non-finite values.\n// Entry points:\n// - rigid_apply_and_check: 6 storage buffers (standard path)\n// - rigid_apply_check_snapshot: 8 storage buffers (fused before+apply+proposed snapshot for mimic joints)\n// Storage buffers: <= 8 WebGPU baseline limit.\n\nstruct RigidApplyParams {\n  numBodies: u32,\n  numGroups: u32,\n  _p0: u32,\n  _p1: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: RigidApplyParams;\n@group(0) @binding(1) var<storage, read> rigidHistRot: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> rigidGradBody: array<f32>;\n@group(0) @binding(4) var<storage, read_write> rigidDirProp: array<f32>; // B * 12\n@group(0) @binding(5) var<storage, read_write> bodyPose: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read_write> rigidGroupState: array<vec4<f32>>; // G * 2\n@group(0) @binding(7) var<storage, read_write> bodyPoseBefore: array<vec4<f32>>;\n@group(0) @binding(8) var<storage, read_write> bodyPoseProposed: array<vec4<f32>>;\n\nfn is_finite_f32(x: f32) -> bool {\n  return (bitcast<u32>(x) & 0x7f800000u) != 0x7f800000u;\n}\n\nfn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(\n    a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,\n    a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,\n    a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,\n    a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,\n  );\n}\n\nfn quat_norm(q: vec4<f32>) -> vec4<f32> {\n  let l = length(q);\n  if (l <= 1e-12) { return vec4<f32>(0.0, 0.0, 0.0, 1.0); }\n  return q / l;\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn apply_body_step(b: u32) {\n  let flags = bitcast<u32>(bodyMassProps[b * 7u + 2u].w);\n  let isKin = (flags & 1u) != 0u;\n  let g = (flags >> 16u) & 0x7fffu;\n  let gs1 = rigidGroupState[g * 2u + 1u];\n  let sLin = exp(gs1.x);\n  let sAng = exp(gs1.y);\n\n  let dpBase = b * 12u;\n  var dirT = vec3<f32>(0.0);\n  var dirR = vec3<f32>(0.0);\n  if (!isKin) {\n    dirT = vec3<f32>(rigidDirProp[dpBase + 0u], rigidDirProp[dpBase + 1u], rigidDirProp[dpBase + 2u]);\n    dirR = vec3<f32>(rigidDirProp[dpBase + 3u], rigidDirProp[dpBase + 4u], rigidDirProp[dpBase + 5u]);\n  }\n  rigidDirProp[dpBase + 0u] = dirT.x;\n  rigidDirProp[dpBase + 1u] = dirT.y;\n  rigidDirProp[dpBase + 2u] = dirT.z;\n  rigidDirProp[dpBase + 3u] = dirR.x;\n  rigidDirProp[dpBase + 4u] = dirR.y;\n  rigidDirProp[dpBase + 5u] = dirR.z;\n\n  let qHist = rigidHistRot[b];\n  let dxW = quat_rot(qHist, dirT * sLin);\n  let dwW = quat_rot(qHist, dirR * sAng);\n  rigidDirProp[dpBase + 6u] = dxW.x;\n  rigidDirProp[dpBase + 7u] = dxW.y;\n  rigidDirProp[dpBase + 8u] = dxW.z;\n  rigidDirProp[dpBase + 9u] = dwW.x;\n  rigidDirProp[dpBase + 10u] = dwW.y;\n  rigidDirProp[dpBase + 11u] = dwW.z;\n\n  // Finite check across log scales, gradient, direction, and proposed world step\n  var allFinite = is_finite_f32(gs1.x) && is_finite_f32(gs1.y) &&\n                  is_finite_f32(dxW.x) && is_finite_f32(dxW.y) && is_finite_f32(dxW.z) &&\n                  is_finite_f32(dwW.x) && is_finite_f32(dwW.y) && is_finite_f32(dwW.z) &&\n                  is_finite_f32(dirT.x) && is_finite_f32(dirT.y) && is_finite_f32(dirT.z) &&\n                  is_finite_f32(dirR.x) && is_finite_f32(dirR.y) && is_finite_f32(dirR.z);\n  let gBase = b * 6u;\n  for (var c = 0u; c < 6u; c = c + 1u) {\n    if (!is_finite_f32(rigidGradBody[gBase + c])) { allFinite = false; }\n  }\n  if (!allFinite) {\n    rigidGroupState[g * 2u + 1u].w = bitcast<f32>(1u);\n    return;\n  }\n  if (isKin) { return; }\n\n  // Apply body pose update around COM\n  let pos = bodyPose[b * 2u].xyz;\n  let rot = bodyPose[b * 2u + 1u];\n  let com = bodyMassProps[b * 7u].xyz;\n  let comW = pos + quat_rot(rot, com);\n\n  let angle = length(dwW);\n  var dq = vec4<f32>(0.0, 0.0, 0.0, 1.0);\n  if (angle > 1e-7) {\n    let halfA = 0.5 * angle;\n    dq = vec4<f32>((dwW / angle) * sin(halfA), cos(halfA));\n  } else {\n    dq = quat_norm(vec4<f32>(0.5 * dwW, 1.0));\n  }\n  let rotNew = quat_norm(quat_mul(dq, rot));\n  let comNew = comW + dxW;\n  let posNew = comNew - quat_rot(rotNew, com);\n  bodyPose[b * 2u] = vec4<f32>(posNew, 0.0);\n  bodyPose[b * 2u + 1u] = rotNew;\n}\n\n@compute @workgroup_size(64)\nfn rigid_apply_and_check(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= params.numBodies) { return; }\n  apply_body_step(b);\n}\n\n@compute @workgroup_size(64)\nfn rigid_apply_check_snapshot(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= params.numBodies) { return; }\n  bodyPoseBefore[b * 2u] = bodyPose[b * 2u];\n  bodyPoseBefore[b * 2u + 1u] = bodyPose[b * 2u + 1u];\n  apply_body_step(b);\n  bodyPoseProposed[b * 2u] = bodyPose[b * 2u];\n  bodyPoseProposed[b * 2u + 1u] = bodyPose[b * 2u + 1u];\n}\n", It = "// NeDORigid Stage 4b: shift 3-step history window, commit log scales (resetting any flagged group),\n// and zero per-object RMS stats in-place for the next iteration.\n// Storage buffers: 6 (<= 8 WebGPU baseline limit).\n\nstruct RigidCommitParams {\n  numBodies: u32,\n  numGroups: u32,\n  numObjects: u32,\n  _p1: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: RigidCommitParams;\n@group(0) @binding(1) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> rigidGradBody: array<f32>;\n@group(0) @binding(3) var<storage, read> rigidDirProp: array<f32>;\n@group(0) @binding(4) var<storage, read_write> rigidGroupState: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read_write> rigidHistData: array<f32>; // B * 36\n@group(0) @binding(6) var<storage, read_write> rigidObjStats: array<u32>; // O * 4\n\n@compute @workgroup_size(64)\nfn rigid_commit_history(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let idx = gid.x;\n  if (idx < params.numBodies) {\n    let flags = bitcast<u32>(bodyMassProps[idx * 7u + 2u].w);\n    let g = (flags >> 16u) & 0x7fffu;\n    let bad = bitcast<u32>(rigidGroupState[g * 2u + 1u].w);\n    let hBase = idx * 36u;\n    if (bad != 0u) {\n      for (var c = 0u; c < 36u; c = c + 1u) {\n        rigidHistData[hBase + c] = 0.0;\n      }\n    } else {\n      // Shift older: [12..23] -> [24..35], [0..11] -> [12..23]\n      for (var c = 0u; c < 12u; c = c + 1u) {\n        rigidHistData[hBase + 24u + c] = rigidHistData[hBase + 12u + c];\n      }\n      for (var c = 0u; c < 12u; c = c + 1u) {\n        rigidHistData[hBase + 12u + c] = rigidHistData[hBase + c];\n      }\n      let gBase = idx * 6u;\n      let dBase = idx * 12u;\n      for (var c = 0u; c < 6u; c = c + 1u) {\n        rigidHistData[hBase + c] = rigidGradBody[gBase + c];\n        rigidHistData[hBase + 6u + c] = rigidDirProp[dBase + c];\n      }\n    }\n  }\n  if (idx < params.numGroups) {\n    var gs0 = rigidGroupState[idx * 2u];\n    let gs1 = rigidGroupState[idx * 2u + 1u];\n    let bad = bitcast<u32>(gs1.w);\n    if (bad != 0u) {\n      gs0.x = gs0.z;\n      gs0.y = gs0.w;\n    } else {\n      gs0.x = gs1.x;\n      gs0.y = gs1.y;\n    }\n    rigidGroupState[idx * 2u] = gs0;\n  }\n  if (idx < params.numObjects) {\n    let o4 = idx * 4u;\n    rigidObjStats[o4 + 0u] = 0u;\n    rigidObjStats[o4 + 1u] = 0u;\n    rigidObjStats[o4 + 2u] = 0u;\n    rigidObjStats[o4 + 3u] = 0u;\n  }\n}\n", Lt = "// Fused single-workgroup NeDORigid Stage 4 (for numBodies <= 64 && numGroups <= 64):\n// combines rigid_apply_and_check + rigid_commit_history into 1 dispatch using workgroup bad-group flags.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidApplyParams {\n  numBodies: u32,\n  numGroups: u32,\n  _p0: u32,\n  _p1: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: RigidApplyParams;\n@group(0) @binding(1) var<storage, read> rigidHistRot: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> rigidGradBody: array<f32>;\n@group(0) @binding(4) var<storage, read_write> rigidDirProp: array<f32>; // B * 12\n@group(0) @binding(5) var<storage, read_write> bodyPose: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read_write> rigidGroupState: array<vec4<f32>>; // G * 2\n@group(0) @binding(7) var<storage, read_write> rigidHistData: array<f32>; // B * 36\n\nvar<workgroup> smBad: array<atomic<u32>, 64>;\n\nfn is_finite_f32(x: f32) -> bool {\n  return (bitcast<u32>(x) & 0x7f800000u) != 0x7f800000u;\n}\n\nfn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(\n    a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,\n    a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,\n    a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,\n    a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,\n  );\n}\n\nfn quat_norm(q: vec4<f32>) -> vec4<f32> {\n  let l = length(q);\n  if (l <= 1e-12) { return vec4<f32>(0.0, 0.0, 0.0, 1.0); }\n  return q / l;\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\n@compute @workgroup_size(64)\nfn rigid_apply_commit_single_wg(@builtin(local_invocation_id) lid: vec3<u32>) {\n  let idx = lid.x;\n  atomicStore(&smBad[idx], 0u);\n  workgroupBarrier();\n\n  var bodyGroup = 0u;\n  if (idx < params.numBodies) {\n    let flags = bitcast<u32>(bodyMassProps[idx * 7u + 2u].w);\n    let isKin = (flags & 1u) != 0u;\n    bodyGroup = (flags >> 16u) & 0x7fffu;\n    let gs1 = rigidGroupState[bodyGroup * 2u + 1u];\n    let sLin = exp(gs1.x);\n    let sAng = exp(gs1.y);\n\n    let dpBase = idx * 12u;\n    var dirT = vec3<f32>(0.0);\n    var dirR = vec3<f32>(0.0);\n    if (!isKin) {\n      dirT = vec3<f32>(rigidDirProp[dpBase + 0u], rigidDirProp[dpBase + 1u], rigidDirProp[dpBase + 2u]);\n      dirR = vec3<f32>(rigidDirProp[dpBase + 3u], rigidDirProp[dpBase + 4u], rigidDirProp[dpBase + 5u]);\n    }\n    rigidDirProp[dpBase + 0u] = dirT.x;\n    rigidDirProp[dpBase + 1u] = dirT.y;\n    rigidDirProp[dpBase + 2u] = dirT.z;\n    rigidDirProp[dpBase + 3u] = dirR.x;\n    rigidDirProp[dpBase + 4u] = dirR.y;\n    rigidDirProp[dpBase + 5u] = dirR.z;\n\n    let qHist = rigidHistRot[idx];\n    let dxW = quat_rot(qHist, dirT * sLin);\n    let dwW = quat_rot(qHist, dirR * sAng);\n    rigidDirProp[dpBase + 6u] = dxW.x;\n    rigidDirProp[dpBase + 7u] = dxW.y;\n    rigidDirProp[dpBase + 8u] = dxW.z;\n    rigidDirProp[dpBase + 9u] = dwW.x;\n    rigidDirProp[dpBase + 10u] = dwW.y;\n    rigidDirProp[dpBase + 11u] = dwW.z;\n\n    var allFinite = is_finite_f32(gs1.x) && is_finite_f32(gs1.y) &&\n                    is_finite_f32(dxW.x) && is_finite_f32(dxW.y) && is_finite_f32(dxW.z) &&\n                    is_finite_f32(dwW.x) && is_finite_f32(dwW.y) && is_finite_f32(dwW.z) &&\n                    is_finite_f32(dirT.x) && is_finite_f32(dirT.y) && is_finite_f32(dirT.z) &&\n                    is_finite_f32(dirR.x) && is_finite_f32(dirR.y) && is_finite_f32(dirR.z);\n    let gBase = idx * 6u;\n    for (var c = 0u; c < 6u; c = c + 1u) {\n      if (!is_finite_f32(rigidGradBody[gBase + c])) { allFinite = false; }\n    }\n    if (!allFinite) {\n      atomicStore(&smBad[bodyGroup], 1u);\n    } else if (!isKin) {\n      let pos = bodyPose[idx * 2u].xyz;\n      let rot = bodyPose[idx * 2u + 1u];\n      let com = bodyMassProps[idx * 7u].xyz;\n      let comW = pos + quat_rot(rot, com);\n\n      let angle = length(dwW);\n      var dq = vec4<f32>(0.0, 0.0, 0.0, 1.0);\n      if (angle > 1e-7) {\n        let halfA = 0.5 * angle;\n        dq = vec4<f32>((dwW / angle) * sin(halfA), cos(halfA));\n      } else {\n        dq = quat_norm(vec4<f32>(0.5 * dwW, 1.0));\n      }\n      let rotNew = quat_norm(quat_mul(dq, rot));\n      let comNew = comW + dxW;\n      let posNew = comNew - quat_rot(rotNew, com);\n      bodyPose[idx * 2u] = vec4<f32>(posNew, 0.0);\n      bodyPose[idx * 2u + 1u] = rotNew;\n    }\n  }\n  workgroupBarrier();\n\n  if (idx < params.numBodies) {\n    let bad = atomicLoad(&smBad[bodyGroup]);\n    let hBase = idx * 36u;\n    if (bad != 0u) {\n      for (var c = 0u; c < 36u; c = c + 1u) {\n        rigidHistData[hBase + c] = 0.0;\n      }\n    } else {\n      for (var c = 0u; c < 12u; c = c + 1u) {\n        rigidHistData[hBase + 24u + c] = rigidHistData[hBase + 12u + c];\n      }\n      for (var c = 0u; c < 12u; c = c + 1u) {\n        rigidHistData[hBase + 12u + c] = rigidHistData[hBase + c];\n      }\n      let gBase = idx * 6u;\n      let dBase = idx * 12u;\n      for (var c = 0u; c < 6u; c = c + 1u) {\n        rigidHistData[hBase + c] = rigidGradBody[gBase + c];\n        rigidHistData[hBase + 6u + c] = rigidDirProp[dBase + c];\n      }\n    }\n  }\n  if (idx < params.numGroups) {\n    var gs0 = rigidGroupState[idx * 2u];\n    let gs1 = rigidGroupState[idx * 2u + 1u];\n    let bad = atomicLoad(&smBad[idx]);\n    if (bad != 0u) {\n      gs0.x = gs0.z;\n      gs0.y = gs0.w;\n    } else {\n      gs0.x = gs1.x;\n      gs0.y = gs1.y;\n    }\n    rigidGroupState[idx * 2u] = gs0;\n  }\n}\n", Rt = "// Post-update Gauss-Seidel mimic joint projection for REVOLUTE and PRISMATIC joints.\n// Enforces q_follower = multiplier * q_leader + offset using exact mass/inertia-weighted projection,\n// skipping any mimic coupled to a non-finite/rejected optimizer group.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct MimicParams {\n  numMimics: u32,\n  _p0: u32,\n  _p1: u32,\n  _p2: u32,\n}\n\n@group(0) @binding(0) var<uniform> mParams: MimicParams;\n@group(0) @binding(1) var<storage, read> mimicMeta: array<vec4<f32>>; // M * 1: (u32 fIdx, u32 lIdx, mult, off)\n@group(0) @binding(2) var<storage, read> jointMeta: array<vec4<f32>>; // J * 8\n@group(0) @binding(3) var<storage, read> jointControl: array<vec4<f32>>; // J * 1 (z = anglePrev)\n@group(0) @binding(4) var<storage, read> bodyPoseRest: array<vec4<f32>>; // B * 2\n@group(0) @binding(5) var<storage, read> bodyMassProps: array<vec4<f32>>; // B * 7\n@group(0) @binding(6) var<storage, read_write> bodyPose: array<vec4<f32>>; // B * 2\n@group(0) @binding(7) var<storage, read> rigidGroupState: array<vec4<f32>>; // G * 2\n\nconst TWO_PI: f32 = 6.283185307179586;\n\nfn is_finite_f32(x: f32) -> bool {\n  return (bitcast<u32>(x) & 0x7f800000u) != 0x7f800000u;\n}\n\nfn is_bad_group(idx: i32) -> bool {\n  if (idx < 0) { return false; }\n  let flags = bitcast<u32>(bodyMassProps[u32(idx) * 7u + 2u].w);\n  let g = (flags >> 16u) & 0x7fffu;\n  return bitcast<u32>(rigidGroupState[g * 2u + 1u].w) != 0u;\n}\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(-q.xyz, q.w);\n}\n\nfn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(\n    a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,\n    a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,\n    a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,\n    a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,\n  );\n}\n\nfn quat_norm(q: vec4<f32>) -> vec4<f32> {\n  let l = length(q);\n  if (l <= 1e-12) { return vec4<f32>(0.0, 0.0, 0.0, 1.0); }\n  return q / l;\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn quat_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v - q.w * t + cross(q.xyz, t);\n}\n\nfn quat_to_rot_vec(qIn: vec4<f32>) -> vec3<f32> {\n  let q = select(qIn, -qIn, qIn.w < 0.0);\n  let vLen = length(q.xyz);\n  if (vLen > 1e-12) {\n    let angle = 2.0 * atan2(vLen, q.w);\n    return (q.xyz / vLen) * angle;\n  }\n  return vec3<f32>(0.0);\n}\n\nfn get_body_pos(idx: i32) -> vec3<f32> {\n  if (idx < 0) { return vec3<f32>(0.0); }\n  return bodyPose[u32(idx) * 2u].xyz;\n}\n\nfn get_body_rot(idx: i32) -> vec4<f32> {\n  if (idx < 0) { return vec4<f32>(0.0, 0.0, 0.0, 1.0); }\n  return bodyPose[u32(idx) * 2u + 1u];\n}\n\nfn get_body_rot_rest(idx: i32) -> vec4<f32> {\n  if (idx < 0) { return vec4<f32>(0.0, 0.0, 0.0, 1.0); }\n  return bodyPoseRest[u32(idx) * 2u + 1u];\n}\n\nfn is_dynamic(idx: i32) -> bool {\n  if (idx < 0) { return false; }\n  let mBase = u32(idx) * 7u;\n  let invMass = bodyMassProps[mBase + 1u].w;\n  let flags = bitcast<u32>(bodyMassProps[mBase + 2u].w);\n  return ((flags & 1u) == 0u) && (invMass > 0.0);\n}\n\nfn compute_revolute_angle(j: u32) -> vec4<f32> {\n  // Returns (angle, axisW.x, axisW.y, axisW.z)\n  let m0 = jointMeta[j * 8u];\n  let pIdx = bitcast<i32>(m0.z);\n  let cIdx = bitcast<i32>(m0.w);\n  let restAngle = jointMeta[j * 8u + 1u].w;\n  let pJointRot = jointMeta[j * 8u + 2u];\n  let cJointRot = jointMeta[j * 8u + 4u];\n  let axis = jointMeta[j * 8u + 5u].xyz;\n  let anglePrev = jointControl[j].z;\n\n  let qWp = quat_mul(get_body_rot(pIdx), pJointRot);\n  let qWc = quat_mul(get_body_rot(cIdx), cJointRot);\n  let qWpRest = quat_mul(get_body_rot_rest(pIdx), pJointRot);\n  let qWcRest = quat_mul(get_body_rot_rest(cIdx), cJointRot);\n\n  let qRel = quat_mul(quat_conj(qWp), qWc);\n  let qRelRest = quat_mul(quat_conj(qWpRest), qWcRest);\n  var qAlign = quat_mul(qRel, quat_conj(qRelRest));\n  if (qAlign.w < 0.0) { qAlign = -qAlign; }\n  let kappa = quat_to_rot_vec(qAlign);\n  let raw = dot(kappa, axis) + restAngle;\n  let unwrapped = raw + TWO_PI * round((anglePrev - raw) / TWO_PI);\n  let axisW = quat_rot(qWp, axis);\n  return vec4<f32>(unwrapped, axisW.x, axisW.y, axisW.z);\n}\n\nfn compute_prismatic_coord(j: u32) -> vec4<f32> {\n  // Returns (coord, axisW.x, axisW.y, axisW.z)\n  let m0 = jointMeta[j * 8u];\n  let pIdx = bitcast<i32>(m0.z);\n  let cIdx = bitcast<i32>(m0.w);\n  let pAnchor = jointMeta[j * 8u + 1u].xyz;\n  let pJointRot = jointMeta[j * 8u + 2u];\n  let cAnchor = jointMeta[j * 8u + 3u].xyz;\n  let axis = jointMeta[j * 8u + 5u].xyz;\n\n  let pPos = get_body_pos(pIdx);\n  let pRot = get_body_rot(pIdx);\n  let cPos = get_body_pos(cIdx);\n  let cRot = get_body_rot(cIdx);\n  let xWp = pPos + quat_rot(pRot, pAnchor);\n  let qWp = quat_mul(pRot, pJointRot);\n  let xWc = cPos + quat_rot(cRot, cAnchor);\n  let axisW = quat_rot(qWp, axis);\n  let qVal = dot(xWc - xWp, axisW);\n  return vec4<f32>(qVal, axisW.x, axisW.y, axisW.z);\n}\n\n@compute @workgroup_size(1)\nfn rigid_project_mimics() {\n  for (var m = 0u; m < mParams.numMimics; m = m + 1u) {\n    let mm = mimicMeta[m];\n    let fIdx = bitcast<u32>(mm.x);\n    let lIdx = bitcast<u32>(mm.y);\n    let mult = mm.z;\n    let off = mm.w;\n\n    let fm0 = jointMeta[fIdx * 8u];\n    let lm0 = jointMeta[lIdx * 8u];\n    let fType = bitcast<u32>(fm0.x);\n    let lType = bitcast<u32>(lm0.x);\n    if (fType != lType) { continue; }\n    let fParent = bitcast<i32>(fm0.z);\n    let fChild = bitcast<i32>(fm0.w);\n    let lParent = bitcast<i32>(lm0.z);\n    let lChild = bitcast<i32>(lm0.w);\n    if (is_bad_group(fParent) || is_bad_group(fChild) || is_bad_group(lParent) || is_bad_group(lChild)) {\n      continue;\n    }\n\n    // Accumulate up to 4 unique dynamic body Jacobians\n    var bIds = array<i32, 4>(-1, -1, -1, -1);\n    var jVec = array<vec3<f32>, 4>(vec3<f32>(0.0), vec3<f32>(0.0), vec3<f32>(0.0), vec3<f32>(0.0));\n    var nUniq = 0u;\n\n    var C = 0.0;\n    var aF = vec3<f32>(0.0);\n    var aL = vec3<f32>(0.0);\n    if (fType == 3u) {\n      // PRISMATIC\n      let rF = compute_prismatic_coord(fIdx);\n      let rL = compute_prismatic_coord(lIdx);\n      C = rF.x - (mult * rL.x + off);\n      aF = rF.yzw;\n      aL = rL.yzw;\n    } else if (fType == 2u) {\n      // REVOLUTE\n      let rF = compute_revolute_angle(fIdx);\n      let rL = compute_revolute_angle(lIdx);\n      C = rF.x - (mult * rL.x + off);\n      aF = rF.yzw;\n      aL = rL.yzw;\n    } else {\n      continue;\n    }\n\n    if (!is_finite_f32(C) || abs(C) <= 1e-12) { continue; }\n\n    let candBodies = array<i32, 4>(fChild, fParent, lChild, lParent);\n    let candVecs = array<vec3<f32>, 4>(aF, -aF, -mult * aL, mult * aL);\n    for (var s = 0u; s < 4u; s = s + 1u) {\n      let bi = candBodies[s];\n      if (!is_dynamic(bi)) { continue; }\n      var found = false;\n      for (var k = 0u; k < nUniq; k = k + 1u) {\n        if (bIds[k] == bi) {\n          jVec[k] = jVec[k] + candVecs[s];\n          found = true;\n          break;\n        }\n      }\n      if (!found && nUniq < 4u) {\n        bIds[nUniq] = bi;\n        jVec[nUniq] = candVecs[s];\n        nUniq = nUniq + 1u;\n      }\n    }\n\n    if (nUniq == 0u) { continue; }\n\n    if (fType == 3u) {\n      // Linear mass-weighted projection (pure translation, zero phantom rotation)\n      var W = 0.0;\n      for (var k = 0u; k < nUniq; k = k + 1u) {\n        let invM = bodyMassProps[u32(bIds[k]) * 7u + 1u].w;\n        W = W + invM * dot(jVec[k], jVec[k]);\n      }\n      if (W <= 1e-12) { continue; }\n      let lam = -C / W;\n      for (var k = 0u; k < nUniq; k = k + 1u) {\n        let bu = u32(bIds[k]);\n        let invM = bodyMassProps[bu * 7u + 1u].w;\n        let dx = jVec[k] * (lam * invM);\n        let p = bodyPose[bu * 2u];\n        bodyPose[bu * 2u] = vec4<f32>(p.xyz + dx, p.w);\n      }\n    } else {\n      // Angular inertia-weighted projection around COM\n      var uWorld = array<vec3<f32>, 4>(vec3<f32>(0.0), vec3<f32>(0.0), vec3<f32>(0.0), vec3<f32>(0.0));\n      var W = 0.0;\n      for (var k = 0u; k < nUniq; k = k + 1u) {\n        let bu = u32(bIds[k]);\n        let rot = bodyPose[bu * 2u + 1u];\n        let mBase = bu * 7u;\n        let invI0 = bodyMassProps[mBase + 4u].xyz;\n        let invI1 = bodyMassProps[mBase + 5u].xyz;\n        let invI2 = bodyMassProps[mBase + 6u].xyz;\n        let jb = quat_rot_inv(rot, jVec[k]);\n        let ub = vec3<f32>(dot(invI0, jb), dot(invI1, jb), dot(invI2, jb));\n        let uw = quat_rot(rot, ub);\n        uWorld[k] = uw;\n        W = W + dot(jVec[k], uw);\n      }\n      if (W <= 1e-12) { continue; }\n      let lam = -C / W;\n      for (var k = 0u; k < nUniq; k = k + 1u) {\n        let bu = u32(bIds[k]);\n        let dw = uWorld[k] * lam;\n        let p4 = bodyPose[bu * 2u];\n        let pos = p4.xyz;\n        let rot = bodyPose[bu * 2u + 1u];\n        let com = bodyMassProps[bu * 7u].xyz;\n        let comW = pos + quat_rot(rot, com);\n        let angle = length(dw);\n        var dq = vec4<f32>(0.0, 0.0, 0.0, 1.0);\n        if (angle > 1e-7) {\n          let halfA = 0.5 * angle;\n          dq = vec4<f32>((dw / angle) * sin(halfA), cos(halfA));\n        } else {\n          dq = quat_norm(vec4<f32>(0.5 * dw, 1.0));\n        }\n        let rotNew = quat_norm(quat_mul(dq, rot));\n        let posNew = comW - quat_rot(rotNew, com);\n        bodyPose[bu * 2u] = vec4<f32>(posNew, p4.w);\n        bodyPose[bu * 2u + 1u] = rotNew;\n      }\n    }\n  }\n}\n", zt = "// Post-projection pose snapshot and applied-motion measurement for NeDORigid history commit.\n// Measures exact (dx, w) using relative_rotation so pure translations record exact zero rotation,\n// and preserves bit-exact proposed direction on bodies untouched by projection.\n// Storage buffers: 7 (<= 8 WebGPU baseline limit).\n// SPDX-FileCopyrightText: Copyright (c) 2026 The Newton Developers (upstream algorithms)\n// SPDX-License-Identifier: Apache-2.0\n\nstruct RigidMeasureParams {\n  numBodies: u32,\n  numGroups: u32,\n  numObjects: u32,\n  _p1: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: RigidMeasureParams;\n@group(0) @binding(1) var<storage, read_write> bodyPoseBefore: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read_write> bodyPoseProposed: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read> rigidHistRot: array<vec4<f32>>;\n@group(0) @binding(6) var<storage, read_write> rigidGroupState: array<vec4<f32>>;\n@group(0) @binding(7) var<storage, read_write> rigidDirProp: array<f32>;\n\nfn is_finite_f32(x: f32) -> bool {\n  return (bitcast<u32>(x) & 0x7f800000u) != 0x7f800000u;\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn quat_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v - q.w * t + cross(q.xyz, t);\n}\n\nfn relative_rotation(a: vec4<f32>, bIn: vec4<f32>) -> vec4<f32> {\n  let d = dot(a, bIn);\n  let b = select(bIn, -bIn, d < 0.0);\n  let diff = b - a;\n  let ax = -a.x;\n  let ay = -a.y;\n  let az = -a.z;\n  let aw = a.w;\n  return vec4<f32>(\n    aw * diff.x + ax * diff.w + ay * diff.z - az * diff.y,\n    aw * diff.y - ax * diff.z + ay * diff.w + az * diff.x,\n    aw * diff.z + ax * diff.y - ay * diff.x + az * diff.w,\n    dot(a, b),\n  );\n}\n\nfn quat_to_rot_vec(qIn: vec4<f32>) -> vec3<f32> {\n  let q = select(qIn, -qIn, qIn.w < 0.0);\n  let vLen = length(q.xyz);\n  if (vLen > 1e-12) {\n    let angle = 2.0 * atan2(vLen, q.w);\n    return (q.xyz / vLen) * angle;\n  }\n  return vec3<f32>(0.0);\n}\n\n@compute @workgroup_size(64)\nfn rigid_snapshot_before(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= params.numBodies) { return; }\n  bodyPoseBefore[b * 2u] = bodyPose[b * 2u];\n  bodyPoseBefore[b * 2u + 1u] = bodyPose[b * 2u + 1u];\n}\n\n@compute @workgroup_size(64)\nfn rigid_snapshot_proposed(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= params.numBodies) { return; }\n  bodyPoseProposed[b * 2u] = bodyPose[b * 2u];\n  bodyPoseProposed[b * 2u + 1u] = bodyPose[b * 2u + 1u];\n}\n\n@compute @workgroup_size(64)\nfn rigid_measure_applied(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= params.numBodies) { return; }\n\n  let flags = bitcast<u32>(bodyMassProps[b * 7u + 2u].w);\n  if ((flags & 1u) != 0u) { return; }\n  let g = (flags >> 16u) & 0x7fffu;\n  let gs1 = rigidGroupState[g * 2u + 1u];\n  if (bitcast<u32>(gs1.w) != 0u) { return; }\n\n  let pProp = bodyPoseProposed[b * 2u];\n  let rProp = bodyPoseProposed[b * 2u + 1u];\n  let pNow = bodyPose[b * 2u];\n  let rNow = bodyPose[b * 2u + 1u];\n\n  // Fast path: untouched body preserves bit-exact proposed direction\n  if (all(pProp == pNow) && all(rProp == rNow)) {\n    return;\n  }\n\n  let pBef = bodyPoseBefore[b * 2u].xyz;\n  let rBef = bodyPoseBefore[b * 2u + 1u];\n  let com = bodyMassProps[b * 7u].xyz;\n  let com0 = pBef + quat_rot(rBef, com);\n  let com1 = pNow.xyz + quat_rot(rNow, com);\n  let dxW = com1 - com0;\n  // Pure translations keep exact zero rotation via relative_rotation\n  let dwW = quat_rot(rBef, quat_to_rot_vec(relative_rotation(rBef, rNow)));\n\n  let sLin = exp(gs1.x);\n  let sAng = exp(gs1.y);\n  let qHist = rigidHistRot[b];\n  let invLin = select(0.0, 1.0 / sLin, sLin > 1e-30);\n  let invAng = select(0.0, 1.0 / sAng, sAng > 1e-30);\n  let dirT = quat_rot_inv(qHist, dxW) * invLin;\n  let dirR = quat_rot_inv(qHist, dwW) * invAng;\n\n  let dpBase = b * 12u;\n  rigidDirProp[dpBase + 0u] = dirT.x;\n  rigidDirProp[dpBase + 1u] = dirT.y;\n  rigidDirProp[dpBase + 2u] = dirT.z;\n  rigidDirProp[dpBase + 3u] = dirR.x;\n  rigidDirProp[dpBase + 4u] = dirR.y;\n  rigidDirProp[dpBase + 5u] = dirR.z;\n  rigidDirProp[dpBase + 6u] = dxW.x;\n  rigidDirProp[dpBase + 7u] = dxW.y;\n  rigidDirProp[dpBase + 8u] = dxW.z;\n  rigidDirProp[dpBase + 9u] = dwW.x;\n  rigidDirProp[dpBase + 10u] = dwW.y;\n  rigidDirProp[dpBase + 11u] = dwW.z;\n\n  let ok = is_finite_f32(dirT.x) && is_finite_f32(dirT.y) && is_finite_f32(dirT.z) &&\n           is_finite_f32(dirR.x) && is_finite_f32(dirR.y) && is_finite_f32(dirR.z) &&\n           is_finite_f32(dxW.x) && is_finite_f32(dxW.y) && is_finite_f32(dxW.z) &&\n           is_finite_f32(dwW.x) && is_finite_f32(dwW.y) && is_finite_f32(dwW.z);\n  if (!ok) {\n    rigidGroupState[g * 2u + 1u].w = bitcast<f32>(1u);\n  }\n}\n", Bt = "// Rigid-body substep finalization: update adaptive gravity scale, velocities (v, omega),\n// advance bodyPosePrev, and pack bodyReadbackBuf for zero-stall staging ring copy.\n// Storage buffers: 5 (<= 8 WebGPU baseline limit).\n\nstruct RigidFinalParams {\n  invDt: f32,\n  gravityX: f32,\n  gravityY: f32,\n  gravityZ: f32,\n  numBodies: u32,\n  _p0: u32,\n  _p1: u32,\n  _p2: u32,\n}\n\n@group(0) @binding(0) var<uniform> params: RigidFinalParams;\n@group(0) @binding(1) var<storage, read> bodyPose: array<vec4<f32>>;\n@group(0) @binding(2) var<storage, read_write> bodyPosePrev: array<vec4<f32>>;\n@group(0) @binding(3) var<storage, read> bodyMassProps: array<vec4<f32>>;\n@group(0) @binding(4) var<storage, read_write> bodyVel: array<vec4<f32>>;\n@group(0) @binding(5) var<storage, read_write> bodyReadback: array<vec4<f32>>; // B * 4: pos, quat, linVel, angVel\n\nfn quat_conj(q: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(-q.xyz, q.w);\n}\n\nfn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {\n  return vec4<f32>(\n    a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,\n    a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,\n    a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,\n    a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,\n  );\n}\n\nfn quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {\n  let t = 2.0 * cross(q.xyz, v);\n  return v + q.w * t + cross(q.xyz, t);\n}\n\nfn quat_to_rot_vec(qIn: vec4<f32>) -> vec3<f32> {\n  let q = select(qIn, -qIn, qIn.w < 0.0);\n  let vLen = length(q.xyz);\n  if (vLen > 1e-12) {\n    let angle = 2.0 * atan2(vLen, q.w);\n    return (q.xyz / vLen) * angle;\n  }\n  return vec3<f32>(0.0);\n}\n\n@compute @workgroup_size(64)\nfn rigid_finalize(@builtin(global_invocation_id) gid: vec3<u32>) {\n  let b = gid.x;\n  if (b >= params.numBodies) { return; }\n\n  let pos = bodyPose[b * 2u].xyz;\n  let rot = bodyPose[b * 2u + 1u];\n  let posPrev = bodyPosePrev[b * 2u].xyz;\n  let rotPrev = bodyPosePrev[b * 2u + 1u];\n  let com = bodyMassProps[b * 7u].xyz;\n  let flags = bitcast<u32>(bodyMassProps[b * 7u + 2u].w);\n  let isKin = (flags & 1u) != 0u;\n\n  let comCur = pos + quat_rot(rot, com);\n  let comPrev = posPrev + quat_rot(rotPrev, com);\n  let vNew = (comCur - comPrev) * params.invDt;\n  let omegaNew = quat_to_rot_vec(quat_mul(rot, quat_conj(rotPrev))) * params.invDt;\n\n  let oldVel0 = bodyVel[b * 2u];\n  let oldVel1 = bodyVel[b * 2u + 1u];\n  var adaptScale = oldVel0.w;\n  let grav = vec3<f32>(params.gravityX, params.gravityY, params.gravityZ);\n  let gg = dot(grav, grav);\n  if (isKin) {\n    adaptScale = 0.0;\n  } else if (gg > 0.0) {\n    let acc = (vNew - oldVel0.xyz) * params.invDt;\n    adaptScale = clamp(dot(acc, grav) / gg, 0.0, 1.0);\n  }\n\n  bodyVel[b * 2u] = vec4<f32>(vNew, adaptScale);\n  bodyVel[b * 2u + 1u] = vec4<f32>(omegaNew, oldVel1.w);\n  bodyPosePrev[b * 2u] = vec4<f32>(pos, 0.0);\n  bodyPosePrev[b * 2u + 1u] = rot;\n\n  bodyReadback[b * 4u + 0u] = vec4<f32>(pos, 0.0);\n  bodyReadback[b * 4u + 1u] = rot;\n  bodyReadback[b * 4u + 2u] = vec4<f32>(vNew, adaptScale);\n  bodyReadback[b * 4u + 3u] = vec4<f32>(omegaNew, 0.0);\n}\n", Vt = /* @__PURE__ */ new WeakMap();
function Ht(e) {
	let t = Vt.get(e);
	return t || (t = { modules: /* @__PURE__ */ new Map() }, Vt.set(e, t)), t;
}
function Ut(e, t, n, r) {
	let i = t.modules.get(n);
	return i || (i = e.createShaderModule({
		label: n,
		code: r
	}), t.modules.set(n, i)), i;
}
function Wt(e, t, n) {
	let r = e.createBindGroupLayout({
		label: t,
		entries: n.map(({ binding: e, type: t }) => ({
			binding: e,
			visibility: GPUShaderStage.COMPUTE,
			buffer: { type: t }
		}))
	});
	return {
		bgl: r,
		pl: e.createPipelineLayout({
			label: `${t}:pl`,
			bindGroupLayouts: [r]
		})
	};
}
function Z(e, t, n) {
	let r = e.createBindGroupLayout({
		label: t,
		entries: n.map((e, t) => ({
			binding: t,
			visibility: GPUShaderStage.COMPUTE,
			buffer: { type: e }
		}))
	});
	return {
		bgl: r,
		pl: e.createPipelineLayout({
			label: `${t}:pl`,
			bindGroupLayouts: [r]
		})
	};
}
function Q(e, t, n, r, i, a = "auto") {
	let o = Ut(e, t, n, r);
	return e.createComputePipelineAsync({
		label: `${n}:${i}`,
		layout: a,
		compute: {
			module: o,
			entryPoint: i
		}
	});
}
function $(e, t, n, r, i, a = "auto") {
	let o = Ut(e, t, n, r);
	return e.createComputePipeline({
		label: `${n}:${i}`,
		layout: a,
		compute: {
			module: o,
			entryPoint: i
		}
	});
}
async function Gt(e, t) {
	let n = Ht(e), r = t === "f16" ? n.coreF16 : n.coreFp32;
	if (r) return r;
	let i = t === "f16" ? n.coreF16Promise : n.coreFp32Promise;
	if (i) return i;
	let a = (async () => {
		let r = Z(e, "bgl-predict", [
			"uniform",
			"storage",
			"storage",
			"storage",
			"storage",
			"storage",
			"read-only-storage",
			"read-only-storage",
			"storage"
		]), i = Z(e, "bgl-gather", [
			"uniform",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"storage",
			"read-only-storage"
		]), a = Z(e, "bgl-nnReduce", [
			"uniform",
			"read-only-storage",
			"read-only-storage",
			"storage",
			"storage",
			"storage",
			"read-only-storage"
		]), o = Z(e, "bgl-datCommit", [
			"uniform",
			"read-only-storage",
			"storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"storage",
			"storage",
			"storage"
		]), s = Z(e, "bgl-export", [
			"uniform",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"storage",
			"storage",
			"storage",
			"read-only-storage"
		]), c = Z(e, "bgl-vertexPatch", [
			"uniform",
			"read-only-storage",
			"storage",
			"storage",
			"storage",
			"storage"
		]), l = t === "f16" ? "nnEncodeF16" : "nnEncode", u = t === "f16" ? Ee : Te, d = t === "f16" ? "nnUpdateF16" : "nnUpdate", f = t === "f16" ? Oe : De, [p, m, h, g, _, v, y, b, x, S, C, w, T, E, D, O, k, A, j, M, N, P, F, I, L, R, z, B, V] = await Promise.all([
			Q(e, n, "predict", ge, "predict_step", r.pl),
			Q(e, n, "predict", ge, "finalize_step", r.pl),
			Q(e, n, "energyVertex", ve, "vertex_base_grad"),
			Q(e, n, "gatherGrad", ye, "gather_corner_grad", i.pl),
			Q(e, n, "gatherGrad", ye, "gather_corner_grad_pair", i.pl),
			Q(e, n, "energyConstraints", be, "eval_constraints"),
			Q(e, n, "nnReduce", we, "nn_reduce_peak", a.pl),
			Q(e, n, "nnReduce", we, "nn_reduce_sq", a.pl),
			Q(e, n, "nnReduce", we, "nn_reduce_finalize", a.pl),
			Q(e, n, "nnReduce", we, "nn_reduce_per_group", a.pl),
			Q(e, n, l, u, "nn_encode"),
			Q(e, n, d, f, "nn_update"),
			Q(e, n, "nnFinish", ke, "nn_scale_head"),
			Q(e, n, "nnProposeCommitNoDat", Ae, "nn_propose_commit_nodat"),
			Q(e, n, "nnProposeDatInit", je, "nn_propose_dat_init"),
			Q(e, n, "datInit", ze, "dat_init"),
			Q(e, n, "datCommit", We, "dat_apply_commit", o.pl),
			Q(e, n, "datCommit", We, "dat_apply_commit_fast", o.pl),
			Q(e, n, "renderExport", qe, "export_pack_pos_and_zero_norm", s.pl),
			Q(e, n, "renderExport", qe, "export_accum_face_normals", s.pl),
			Q(e, n, "renderExport", qe, "export_normalize_normals", s.pl),
			Q(e, n, "vertexPatch", Xe, "apply_vertex_patches", c.pl),
			Q(e, n, "vertexPatch", Xe, "apply_range_impulse", c.pl),
			Q(e, n, "vertexPatch", Xe, "apply_range_flags", c.pl),
			Q(e, n, "vertexPatch", Xe, "apply_range_mass_scale", c.pl),
			Q(e, n, "bodyAabbReduce", Ze, "reduce_body_aabbs"),
			Q(e, n, "bodyBroadphaseCull", Qe, "cull_body_broadphase"),
			Q(e, n, "bodyBroadphaseWake", $e, "apply_broadphase_wake"),
			Q(e, n, "bodyWakeNeighbors", et, "wake_overlapping_body")
		]), H = {
			bglPredict: r.bgl,
			bglGather: i.bgl,
			bglNnReduce: a.bgl,
			bglDatCommit: o.bgl,
			bglExport: s.bgl,
			bglVertexPatch: c.bgl,
			pPredict: p,
			pFinalize: m,
			pVertexBase: h,
			pGatherGrad: g,
			pGatherGradPair: _,
			pConstraints: v,
			pNnReducePeak: y,
			pNnReduceSq: b,
			pNnReduceFinalize: x,
			pNnReducePerGroup: S,
			pNnEncode: C,
			pNnUpdate: w,
			pNnScaleHead: T,
			pNnProposeCommitNoDat: E,
			pNnProposeDatInit: D,
			pDatInit: O,
			pDatCommit: k,
			pDatCommitFast: A,
			pExportPack: j,
			pExportNormals: M,
			pExportNormalize: N,
			pApplyVertexPatches: P,
			pApplyRangeImpulse: F,
			pApplyRangeFlags: I,
			pApplyRangeMassScale: L,
			pReduceBodyAabbs: R,
			pCullBodyBroadphase: z,
			pApplyBroadphaseWake: B,
			pWakeNeighbors: V
		};
		return t === "f16" ? n.coreF16 = H : n.coreFp32 = H, H;
	})();
	return t === "f16" ? n.coreF16Promise = a : n.coreFp32Promise = a, a;
}
function Kt(e) {
	let t = Ht(e);
	if (t.analyticSurface) return t.analyticSurface;
	let n = Z(e, "bgl-analyticSurfaceCull", [
		"uniform",
		"read-only-storage",
		"read-only-storage",
		"read-only-storage",
		"read-only-storage",
		"read-only-storage",
		"storage",
		"storage",
		"read-only-storage"
	]), r = Z(e, "bgl-datAnalyticSurface", [
		"uniform",
		"read-only-storage",
		"storage",
		"read-only-storage",
		"read-only-storage",
		"read-only-storage",
		"read-only-storage",
		"storage",
		"storage"
	]), i = {
		bglAnalyticSurfaceCull: n.bgl,
		bglDatAnalyticSurface: r.bgl,
		pAnalyticSurfaceCullReset: $(e, t, "analyticSurfaceCull", tt, "analytic_surface_cull_reset", n.pl),
		pAnalyticSurfaceCull: $(e, t, "analyticSurfaceCull", tt, "analytic_surface_cull", n.pl),
		pAnalyticSurfaceCullFinalize: $(e, t, "analyticSurfaceCull", tt, "analytic_surface_cull_finalize", n.pl),
		pAnalyticSurfaceCullGate: $(e, t, "analyticSurfaceCull", tt, "analytic_surface_cull_gate", n.pl),
		pAnalyticSurfaceGrad: $(e, t, "energyAnalyticSurface", nt, "analytic_surface_grad"),
		pDatAnalyticSurface: $(e, t, "datAnalyticSurface", rt, "dat_analytic_surface", r.pl),
		pDatAnalyticSurfaceApply: $(e, t, "datAnalyticSurface", rt, "dat_analytic_surface_apply", r.pl)
	};
	return t.analyticSurface = i, i;
}
async function qt(e) {
	let t = Ht(e);
	return t.analyticSurface ? t.analyticSurface : (t.analyticSurfacePromise ||= (async () => {
		let n = Z(e, "bgl-analyticSurfaceCull", [
			"uniform",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"storage",
			"storage",
			"read-only-storage"
		]), r = Z(e, "bgl-datAnalyticSurface", [
			"uniform",
			"read-only-storage",
			"storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"storage",
			"storage"
		]), [i, a, o, s, c, l, u] = await Promise.all([
			Q(e, t, "analyticSurfaceCull", tt, "analytic_surface_cull_reset", n.pl),
			Q(e, t, "analyticSurfaceCull", tt, "analytic_surface_cull", n.pl),
			Q(e, t, "analyticSurfaceCull", tt, "analytic_surface_cull_finalize", n.pl),
			Q(e, t, "analyticSurfaceCull", tt, "analytic_surface_cull_gate", n.pl),
			Q(e, t, "energyAnalyticSurface", nt, "analytic_surface_grad"),
			Q(e, t, "datAnalyticSurface", rt, "dat_analytic_surface", r.pl),
			Q(e, t, "datAnalyticSurface", rt, "dat_analytic_surface_apply", r.pl)
		]), d = {
			bglAnalyticSurfaceCull: n.bgl,
			bglDatAnalyticSurface: r.bgl,
			pAnalyticSurfaceCullReset: i,
			pAnalyticSurfaceCull: a,
			pAnalyticSurfaceCullFinalize: o,
			pAnalyticSurfaceCullGate: s,
			pAnalyticSurfaceGrad: c,
			pDatAnalyticSurface: l,
			pDatAnalyticSurfaceApply: u
		};
		return t.analyticSurface = d, d;
	})(), t.analyticSurfacePromise);
}
function Jt(e) {
	let t = Ht(e);
	if (t.cloth) return t.cloth;
	let n = {
		pClothStretch: $(e, t, "energyCloth", Y, "cloth_stretch_elements"),
		pClothBend: $(e, t, "energyClothBend", X, "cloth_bend_elements")
	};
	return t.cloth = n, n;
}
async function Yt(e) {
	let t = Ht(e);
	return t.cloth ? t.cloth : (t.clothPromise ||= (async () => {
		let [n, r] = await Promise.all([Q(e, t, "energyCloth", Y, "cloth_stretch_elements"), Q(e, t, "energyClothBend", X, "cloth_bend_elements")]);
		return t.cloth = {
			pClothStretch: n,
			pClothBend: r
		}, t.cloth;
	})(), t.clothPromise);
}
function Xt(e) {
	let t = Ht(e);
	if (t.tet) return t.tet;
	let n = {
		pTetSnh: $(e, t, "energyTet", _e, "tet_snh_elements"),
		pDatTet: $(e, t, "datTruncateTet", Be, "dat_tet_truncate")
	};
	return t.tet = n, n;
}
async function Zt(e) {
	let t = Ht(e);
	return t.tet ? t.tet : (t.tetPromise ||= (async () => {
		let [n, r] = await Promise.all([Q(e, t, "energyTet", _e, "tet_snh_elements"), Q(e, t, "datTruncateTet", Be, "dat_tet_truncate")]);
		return t.tet = {
			pTetSnh: n,
			pDatTet: r
		}, t.tet;
	})(), t.tetPromise);
}
function Qt(e) {
	let t = Ht(e);
	if (t.selfContact) return t.selfContact;
	let n = Z(e, "bgl-prefixSum", [
		"uniform",
		"storage",
		"storage",
		"storage"
	]), r = Z(e, "bgl-hashBuild", [
		"uniform",
		"read-only-storage",
		"read-only-storage",
		"storage",
		"storage",
		"storage",
		"storage",
		"storage"
	]), i = Z(e, "bgl-indirectRefresh", [
		"uniform",
		"storage",
		"storage",
		"storage",
		"storage",
		"storage",
		"storage",
		"storage"
	]), a = Wt(e, "bgl-indirectFinalize", [
		{
			binding: 0,
			type: "uniform"
		},
		{
			binding: 1,
			type: "storage"
		},
		{
			binding: 2,
			type: "storage"
		},
		{
			binding: 3,
			type: "storage"
		},
		{
			binding: 7,
			type: "storage"
		}
	]), o = Z(e, "bgl-condUtils", [
		"uniform",
		"storage",
		"read-only-storage",
		"storage"
	]), s = Z(e, "bgl-datPinSweep", [
		"uniform",
		"read-only-storage",
		"storage",
		"read-only-storage",
		"read-only-storage",
		"read-only-storage",
		"storage",
		"storage"
	]), c = Z(e, "bgl-bucketCompact", [
		"uniform",
		"read-only-storage",
		"read-only-storage",
		"storage",
		"storage",
		"storage"
	]), l = Z(e, "bgl-driftReduce", [
		"uniform",
		"read-only-storage",
		"read-only-storage",
		"read-only-storage",
		"storage"
	]), u = Z(e, "bgl-driftFinalize", [
		"uniform",
		"storage",
		"storage",
		"storage"
	]), d = {
		bglPrefixSum: n.bgl,
		bglHashBuild: r.bgl,
		bglIndirectRefresh: i.bgl,
		bglIndirectFinalize: a.bgl,
		bglCondUtils: o.bgl,
		bglDatPinSweep: s.bgl,
		bglBucketCompact: c.bgl,
		bglDriftReduce: l.bgl,
		bglDriftFinalize: u.bgl,
		pScanSingle2048: $(e, t, "prefixSum", Me, "scan_single_2048", n.pl),
		pScanBlocks: $(e, t, "prefixSum", Me, "scan_blocks", n.pl),
		pScanBlockSums: $(e, t, "prefixSum", Me, "scan_block_sums", n.pl),
		pScanAddOffsets: $(e, t, "prefixSum", Me, "scan_add_offsets", n.pl),
		pHashCenters: $(e, t, "spatialHashBuild", Ne, "hash_centers_extent", r.pl),
		pHashKeys: $(e, t, "spatialHashBuild", Ne, "hash_keys_histogram", r.pl),
		pHashScatter: $(e, t, "spatialHashBuild", Ne, "hash_scatter", r.pl),
		pQueryVt: $(e, t, "spatialHashQueryVt", Pe, "query_vt"),
		pQueryEe: $(e, t, "spatialHashQueryEe", Fe, "query_ee"),
		pContactVt: $(e, t, "energyContactVt", xe, "cloth_vt_gradient"),
		pContactEe: $(e, t, "energyContactEe", Se, "cloth_ee_gradient"),
		pDatVt: $(e, t, "datTruncateVt", Ve, "dat_vt_truncate"),
		pDatEe: $(e, t, "datTruncateEe", He, "dat_ee_truncate"),
		pDatPinSweepVt: $(e, t, "datPinSweep", Ue, "dat_pin_sweep_vt", s.pl),
		pDatPinSweepEe: $(e, t, "datPinSweep", Ue, "dat_pin_sweep_ee", s.pl),
		pDatPinSweepApply: $(e, t, "datPinSweep", Ue, "dat_pin_sweep_apply", s.pl),
		pIndirectRefresh: $(e, t, "indirectCtrl", Ge, "prepare_refresh_indirect", i.pl),
		pIndirectFinalizePairs: $(e, t, "indirectCtrl", Ge, "finalize_pair_indirect", a.pl),
		pCondZeroU32: $(e, t, "condUtils", Ke, "cond_zero_u32", o.pl),
		pCondCopyVec4: $(e, t, "condUtils", Ke, "cond_copy_vec4", o.pl),
		pBucketScatterVt: $(e, t, "hashBucketCompact", Ie, "bucket_scatter_vt", c.pl),
		pBucketScatterEe: $(e, t, "hashBucketCompact", Ie, "bucket_scatter_ee", c.pl),
		pDriftReduceContact: $(e, t, "driftCutoff", Le, "reduce_drift_contact", l.pl),
		pDriftFinalizeContact: $(e, t, "driftCutoffFinalize", Re, "finalize_contact_cutoff", u.pl),
		pDriftReduceDat: $(e, t, "driftCutoff", Le, "reduce_drift_disp_dat", l.pl),
		pDriftFinalizeDat: $(e, t, "driftCutoffFinalize", Re, "finalize_dat_cutoff", u.pl)
	};
	return t.selfContact = d, d;
}
async function $t(e) {
	let t = Ht(e);
	return t.selfContact ? t.selfContact : (t.selfContactPromise ||= (async () => {
		let n = Z(e, "bgl-prefixSum", [
			"uniform",
			"storage",
			"storage",
			"storage"
		]), r = Z(e, "bgl-hashBuild", [
			"uniform",
			"read-only-storage",
			"read-only-storage",
			"storage",
			"storage",
			"storage",
			"storage",
			"storage"
		]), i = Z(e, "bgl-indirectRefresh", [
			"uniform",
			"storage",
			"storage",
			"storage",
			"storage",
			"storage",
			"storage",
			"storage"
		]), a = Wt(e, "bgl-indirectFinalize", [
			{
				binding: 0,
				type: "uniform"
			},
			{
				binding: 1,
				type: "storage"
			},
			{
				binding: 2,
				type: "storage"
			},
			{
				binding: 3,
				type: "storage"
			},
			{
				binding: 7,
				type: "storage"
			}
		]), o = Z(e, "bgl-condUtils", [
			"uniform",
			"storage",
			"read-only-storage",
			"storage"
		]), s = Z(e, "bgl-datPinSweep", [
			"uniform",
			"read-only-storage",
			"storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"storage",
			"storage"
		]), c = Z(e, "bgl-bucketCompact", [
			"uniform",
			"read-only-storage",
			"read-only-storage",
			"storage",
			"storage",
			"storage"
		]), l = Z(e, "bgl-driftReduce", [
			"uniform",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"storage"
		]), u = Z(e, "bgl-driftFinalize", [
			"uniform",
			"storage",
			"storage",
			"storage"
		]), [d, f, p, m, h, g, _, v, y, b, x, S, C, w, T, E, D, O, k, A, j, M, N, P, F, I] = await Promise.all([
			Q(e, t, "prefixSum", Me, "scan_single_2048", n.pl),
			Q(e, t, "prefixSum", Me, "scan_blocks", n.pl),
			Q(e, t, "prefixSum", Me, "scan_block_sums", n.pl),
			Q(e, t, "prefixSum", Me, "scan_add_offsets", n.pl),
			Q(e, t, "spatialHashBuild", Ne, "hash_centers_extent", r.pl),
			Q(e, t, "spatialHashBuild", Ne, "hash_keys_histogram", r.pl),
			Q(e, t, "spatialHashBuild", Ne, "hash_scatter", r.pl),
			Q(e, t, "spatialHashQueryVt", Pe, "query_vt"),
			Q(e, t, "spatialHashQueryEe", Fe, "query_ee"),
			Q(e, t, "energyContactVt", xe, "cloth_vt_gradient"),
			Q(e, t, "energyContactEe", Se, "cloth_ee_gradient"),
			Q(e, t, "datTruncateVt", Ve, "dat_vt_truncate"),
			Q(e, t, "datTruncateEe", He, "dat_ee_truncate"),
			Q(e, t, "datPinSweep", Ue, "dat_pin_sweep_vt", s.pl),
			Q(e, t, "datPinSweep", Ue, "dat_pin_sweep_ee", s.pl),
			Q(e, t, "datPinSweep", Ue, "dat_pin_sweep_apply", s.pl),
			Q(e, t, "indirectCtrl", Ge, "prepare_refresh_indirect", i.pl),
			Q(e, t, "indirectCtrl", Ge, "finalize_pair_indirect", a.pl),
			Q(e, t, "condUtils", Ke, "cond_zero_u32", o.pl),
			Q(e, t, "condUtils", Ke, "cond_copy_vec4", o.pl),
			Q(e, t, "hashBucketCompact", Ie, "bucket_scatter_vt", c.pl),
			Q(e, t, "hashBucketCompact", Ie, "bucket_scatter_ee", c.pl),
			Q(e, t, "driftCutoff", Le, "reduce_drift_contact", l.pl),
			Q(e, t, "driftCutoffFinalize", Re, "finalize_contact_cutoff", u.pl),
			Q(e, t, "driftCutoff", Le, "reduce_drift_disp_dat", l.pl),
			Q(e, t, "driftCutoffFinalize", Re, "finalize_dat_cutoff", u.pl)
		]);
		return t.selfContact = {
			bglPrefixSum: n.bgl,
			bglHashBuild: r.bgl,
			bglIndirectRefresh: i.bgl,
			bglIndirectFinalize: a.bgl,
			bglCondUtils: o.bgl,
			bglDatPinSweep: s.bgl,
			bglBucketCompact: c.bgl,
			bglDriftReduce: l.bgl,
			bglDriftFinalize: u.bgl,
			pScanSingle2048: d,
			pScanBlocks: f,
			pScanBlockSums: p,
			pScanAddOffsets: m,
			pHashCenters: h,
			pHashKeys: g,
			pHashScatter: _,
			pQueryVt: v,
			pQueryEe: y,
			pContactVt: b,
			pContactEe: x,
			pDatVt: S,
			pDatEe: C,
			pDatPinSweepVt: w,
			pDatPinSweepEe: T,
			pDatPinSweepApply: E,
			pIndirectRefresh: D,
			pIndirectFinalizePairs: O,
			pCondZeroU32: k,
			pCondCopyVec4: A,
			pBucketScatterVt: j,
			pBucketScatterEe: M,
			pDriftReduceContact: N,
			pDriftFinalizeContact: P,
			pDriftReduceDat: F,
			pDriftFinalizeDat: I
		}, t.selfContact;
	})(), t.selfContactPromise);
}
function en(e) {
	let t = Ht(e);
	if (t.trimesh) return t.trimesh;
	let n = { pBvhTriMesh: $(e, t, "bvhTrimesh", Ce, "trimesh_bvh_contact") };
	return t.trimesh = n, n;
}
async function tn(e) {
	let t = Ht(e);
	return t.trimesh ? t.trimesh : (t.trimeshPromise ||= (async () => {
		let n = await Q(e, t, "bvhTrimesh", Ce, "trimesh_bvh_contact");
		return t.trimesh = { pBvhTriMesh: n }, t.trimesh;
	})(), t.trimeshPromise);
}
function nn(e) {
	let t = Ht(e);
	if (t.skinning) return t.skinning;
	let n = Z(e, "bgl-skinNormals", [
		"uniform",
		"read-only-storage",
		"read-only-storage",
		"storage"
	]), r = {
		bglSkinNormals: n.bgl,
		pSkinVisual: $(e, t, "renderSkin", Je, "skin_visual_mesh"),
		pSkinNormZero: $(e, t, "skinNormals", Ye, "skin_norm_zero", n.pl),
		pSkinNormAccum: $(e, t, "skinNormals", Ye, "skin_norm_accum", n.pl),
		pSkinNormNormalize: $(e, t, "skinNormals", Ye, "skin_norm_normalize", n.pl)
	};
	return t.skinning = r, r;
}
async function rn(e) {
	let t = Ht(e);
	return t.skinning ? t.skinning : (t.skinningPromise ||= (async () => {
		let n = Z(e, "bgl-skinNormals", [
			"uniform",
			"read-only-storage",
			"read-only-storage",
			"storage"
		]), [r, i, a, o] = await Promise.all([
			Q(e, t, "renderSkin", Je, "skin_visual_mesh"),
			Q(e, t, "skinNormals", Ye, "skin_norm_zero", n.pl),
			Q(e, t, "skinNormals", Ye, "skin_norm_accum", n.pl),
			Q(e, t, "skinNormals", Ye, "skin_norm_normalize", n.pl)
		]);
		return t.skinning = {
			bglSkinNormals: n.bgl,
			pSkinVisual: r,
			pSkinNormZero: i,
			pSkinNormAccum: a,
			pSkinNormNormalize: o
		}, t.skinning;
	})(), t.skinningPromise);
}
function an(e) {
	let t = Ht(e);
	if (t.telemetry) return t.telemetry;
	let n = { pBodyTelemetry: $(e, t, "bodyTelemetry", it, "reduce_body_telemetry") };
	return t.telemetry = n, n;
}
async function on(e) {
	let t = Ht(e);
	return t.telemetry ? t.telemetry : (t.telemetryPromise ||= (async () => {
		let n = await Q(e, t, "bodyTelemetry", it, "reduce_body_telemetry");
		return t.telemetry = { pBodyTelemetry: n }, t.telemetry;
	})(), t.telemetryPromise);
}
function sn(e) {
	let t = Ht(e);
	if (t.animatedBody) return t.animatedBody;
	let n = {
		pAnimBodyPredict: $(e, t, "animBodyPredict", at, "anim_body_predict"),
		pAnimBodyRestShape: $(e, t, "animBodyRestShape", ot, "anim_body_rest_shape"),
		pAnimBodyLaplacian: $(e, t, "animBodyLaplacian", st, "anim_body_laplacian"),
		pSurfaceAttachments: $(e, t, "surfaceAttachments", ct, "eval_surface_attachments")
	};
	return t.animatedBody = n, n;
}
async function cn(e) {
	let t = Ht(e);
	return t.animatedBody ? t.animatedBody : (t.animatedBodyPromise ||= (async () => {
		let [n, r, i, a] = await Promise.all([
			Q(e, t, "animBodyPredict", at, "anim_body_predict"),
			Q(e, t, "animBodyRestShape", ot, "anim_body_rest_shape"),
			Q(e, t, "animBodyLaplacian", st, "anim_body_laplacian"),
			Q(e, t, "surfaceAttachments", ct, "eval_surface_attachments")
		]);
		return t.animatedBody = {
			pAnimBodyPredict: n,
			pAnimBodyRestShape: r,
			pAnimBodyLaplacian: i,
			pSurfaceAttachments: a
		}, t.animatedBody;
	})(), t.animatedBodyPromise);
}
function ln(e, t = "fp32") {
	let n = Ht(e), r = t === "f16" ? n.rigidF16 : n.rigidFp32;
	if (r) return r;
	let i = Z(e, "bgl-rigidBroadphase", [
		"uniform",
		"read-only-storage",
		"read-only-storage",
		"read-only-storage",
		"read-only-storage",
		"storage",
		"storage",
		"storage"
	]), a = Z(e, "bgl-rigidMimicMeasure", [
		"uniform",
		"storage",
		"storage",
		"read-only-storage",
		"read-only-storage",
		"read-only-storage",
		"storage",
		"storage"
	]), o = t === "f16" ? "rigidNnEncodeF16" : "rigidNnEncode", s = t === "f16" ? At : kt, c = t === "f16" ? "rigidNnUpdateF16" : "rigidNnUpdate", l = t === "f16" ? Mt : jt, u = t === "f16" ? "rigidNnScaleF16" : "rigidNnScale", d = t === "f16" ? Pt : Nt, f = {
		bglBroadphase: i.bgl,
		bglMimicMeasure: a.bgl,
		pPredict: $(e, n, "rigidPredict", lt, "rigid_predict"),
		pJointAngles: $(e, n, "rigidJointAngles", ut, "rigid_update_joint_angles"),
		pInertiaForce: $(e, n, "rigidForces", dt, "rigid_inertia_force"),
		pJointForces: $(e, n, "rigidJoints", ft, "rigid_joint_forces"),
		pSyncShapes: $(e, n, "rigidSyncShapes", pt, "rigid_sync_shapes"),
		pPlaneContacts: $(e, n, "rigidPlaneContacts", mt, "rigid_plane_contacts"),
		pBroadphaseClear: $(e, n, "rigidBroadphase", ht, "rigid_broadphase_clear", i.pl),
		pBroadphaseShapes: $(e, n, "rigidBroadphase", ht, "rigid_broadphase_shapes", i.pl),
		pBroadphaseColliders: $(e, n, "rigidBroadphase", ht, "rigid_broadphase_colliders", i.pl),
		pBroadphaseFinalize: $(e, n, "rigidBroadphase", ht, "rigid_broadphase_finalize", i.pl),
		pNarrowphase: $(e, n, "rigidNarrowphase", gt, "rigid_narrowphase"),
		pNarrowphaseFinalize: $(e, n, "rigidNarrowphase", gt, "rigid_narrowphase_finalize"),
		pContactsEval: $(e, n, "rigidContactsEval", _t, "rigid_contacts_eval"),
		pDeformableCoupling: $(e, n, "rigidCoupling", vt, "rigid_deformable_contacts"),
		pAttachments: $(e, n, "rigidAttachments", yt, "rigid_attachment_forces"),
		pCaptureAttachment: $(e, n, "captureRigidAttachment", bt, "capture_rigid_attachment"),
		pDatTruncate: $(e, n, "rigidDatTruncate", xt, "rigid_dat_truncate"),
		pWakeShapes: $(e, n, "rigidWakeShapes", St, "rigid_wake_shapes"),
		pWakeAttachments: $(e, n, "rigidWakeAttachments", Ct, "rigid_wake_attachments"),
		pStepStart: $(e, n, "rigidNnStepStart", wt, "rigid_step_start_history"),
		pTransportGrad: $(e, n, "rigidNnTransportGrad", Tt, "rigid_transport_and_grad"),
		pAccumSq: $(e, n, "rigidNnAccumSq", Et, "rigid_accum_sq"),
		pBuildFeatures: $(e, n, "rigidNnFeatures", Dt, "rigid_build_features"),
		pPreSingleWg: $(e, n, "rigidNnPreSingleWg", Ot, "rigid_pre_single_wg"),
		pNnEncode: $(e, n, o, s, "rigid_nn_encode"),
		pNnUpdate: $(e, n, c, l, "rigid_nn_update"),
		pNnScale: $(e, n, u, d, "rigid_nn_scale"),
		pApplyCheck: $(e, n, "rigidApply", Ft, "rigid_apply_and_check"),
		pApplyCheckSnapshot: $(e, n, "rigidApply", Ft, "rigid_apply_check_snapshot"),
		pCommitHistory: $(e, n, "rigidCommit", It, "rigid_commit_history"),
		pApplyCommitSingleWg: $(e, n, "rigidApplyCommitSingleWg", Lt, "rigid_apply_commit_single_wg"),
		pProjectMimics: $(e, n, "rigidMimicProject", Rt, "rigid_project_mimics"),
		pMimicMeasureApplied: $(e, n, "rigidMimicMeasure", zt, "rigid_measure_applied", a.pl),
		pFinalize: $(e, n, "rigidFinalize", Bt, "rigid_finalize")
	};
	return t === "f16" ? n.rigidF16 = f : n.rigidFp32 = f, f;
}
async function un(e, t = "fp32") {
	let n = Ht(e), r = t === "f16" ? n.rigidF16 : n.rigidFp32;
	if (r) return r;
	let i = t === "f16" ? n.rigidF16Promise : n.rigidFp32Promise;
	if (i) return i;
	let a = (async () => {
		let r = Z(e, "bgl-rigidBroadphase", [
			"uniform",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"storage",
			"storage",
			"storage"
		]), i = Z(e, "bgl-rigidMimicMeasure", [
			"uniform",
			"storage",
			"storage",
			"read-only-storage",
			"read-only-storage",
			"read-only-storage",
			"storage",
			"storage"
		]), a = t === "f16" ? "rigidNnEncodeF16" : "rigidNnEncode", o = t === "f16" ? At : kt, s = t === "f16" ? "rigidNnUpdateF16" : "rigidNnUpdate", c = t === "f16" ? Mt : jt, l = t === "f16" ? "rigidNnScaleF16" : "rigidNnScale", u = t === "f16" ? Pt : Nt, [d, f, p, m, h, g, _, v, y, b, x, S, C, w, T, E, D, O, k, A, j, M, N, P, F, I, L, R, z, B, V, H, U, ee] = await Promise.all([
			Q(e, n, "rigidPredict", lt, "rigid_predict"),
			Q(e, n, "rigidJointAngles", ut, "rigid_update_joint_angles"),
			Q(e, n, "rigidForces", dt, "rigid_inertia_force"),
			Q(e, n, "rigidJoints", ft, "rigid_joint_forces"),
			Q(e, n, "rigidSyncShapes", pt, "rigid_sync_shapes"),
			Q(e, n, "rigidPlaneContacts", mt, "rigid_plane_contacts"),
			Q(e, n, "rigidBroadphase", ht, "rigid_broadphase_clear", r.pl),
			Q(e, n, "rigidBroadphase", ht, "rigid_broadphase_shapes", r.pl),
			Q(e, n, "rigidBroadphase", ht, "rigid_broadphase_colliders", r.pl),
			Q(e, n, "rigidBroadphase", ht, "rigid_broadphase_finalize", r.pl),
			Q(e, n, "rigidNarrowphase", gt, "rigid_narrowphase"),
			Q(e, n, "rigidNarrowphase", gt, "rigid_narrowphase_finalize"),
			Q(e, n, "rigidContactsEval", _t, "rigid_contacts_eval"),
			Q(e, n, "rigidCoupling", vt, "rigid_deformable_contacts"),
			Q(e, n, "rigidAttachments", yt, "rigid_attachment_forces"),
			Q(e, n, "captureRigidAttachment", bt, "capture_rigid_attachment"),
			Q(e, n, "rigidDatTruncate", xt, "rigid_dat_truncate"),
			Q(e, n, "rigidWakeShapes", St, "rigid_wake_shapes"),
			Q(e, n, "rigidWakeAttachments", Ct, "rigid_wake_attachments"),
			Q(e, n, "rigidNnStepStart", wt, "rigid_step_start_history"),
			Q(e, n, "rigidNnTransportGrad", Tt, "rigid_transport_and_grad"),
			Q(e, n, "rigidNnAccumSq", Et, "rigid_accum_sq"),
			Q(e, n, "rigidNnFeatures", Dt, "rigid_build_features"),
			Q(e, n, "rigidNnPreSingleWg", Ot, "rigid_pre_single_wg"),
			Q(e, n, a, o, "rigid_nn_encode"),
			Q(e, n, s, c, "rigid_nn_update"),
			Q(e, n, l, u, "rigid_nn_scale"),
			Q(e, n, "rigidApply", Ft, "rigid_apply_and_check"),
			Q(e, n, "rigidApply", Ft, "rigid_apply_check_snapshot"),
			Q(e, n, "rigidCommit", It, "rigid_commit_history"),
			Q(e, n, "rigidApplyCommitSingleWg", Lt, "rigid_apply_commit_single_wg"),
			Q(e, n, "rigidMimicProject", Rt, "rigid_project_mimics"),
			Q(e, n, "rigidMimicMeasure", zt, "rigid_measure_applied", i.pl),
			Q(e, n, "rigidFinalize", Bt, "rigid_finalize")
		]), W = {
			bglBroadphase: r.bgl,
			bglMimicMeasure: i.bgl,
			pPredict: d,
			pJointAngles: f,
			pInertiaForce: p,
			pJointForces: m,
			pSyncShapes: h,
			pPlaneContacts: g,
			pBroadphaseClear: _,
			pBroadphaseShapes: v,
			pBroadphaseColliders: y,
			pBroadphaseFinalize: b,
			pNarrowphase: x,
			pNarrowphaseFinalize: S,
			pContactsEval: C,
			pDeformableCoupling: w,
			pAttachments: T,
			pCaptureAttachment: E,
			pDatTruncate: D,
			pWakeShapes: O,
			pWakeAttachments: k,
			pStepStart: A,
			pTransportGrad: j,
			pAccumSq: M,
			pBuildFeatures: N,
			pPreSingleWg: P,
			pNnEncode: F,
			pNnUpdate: I,
			pNnScale: L,
			pApplyCheck: R,
			pApplyCheckSnapshot: z,
			pCommitHistory: B,
			pApplyCommitSingleWg: V,
			pProjectMimics: H,
			pMimicMeasureApplied: U,
			pFinalize: ee
		};
		return t === "f16" ? n.rigidF16 = W : n.rigidFp32 = W, W;
	})();
	return t === "f16" ? n.rigidF16Promise = a : n.rigidFp32Promise = a, a;
}
async function dn(e, t, n = "fp32") {
	let r = [];
	for (let i of t) i === "cloth" ? r.push(Yt(e)) : i === "tet" ? r.push(Zt(e)) : i === "selfContact" ? r.push($t(e)) : i === "trimesh" ? r.push(tn(e)) : i === "skinning" ? r.push(rn(e)) : i === "telemetry" ? r.push(on(e)) : i === "analyticSurface" ? r.push(qt(e)) : i === "animatedBody" ? r.push(cn(e)) : i === "rigid" && r.push(un(e, n));
	await Promise.all(r);
}
// src/core/gpu/RigidGpuPipeline.ts
var fn = [
	0,
	4,
	8,
	11,
	12,
	16
], pn = 3, mn = class {
	device;
	weights;
	pipes;
	weightsBuf;
	uPredict;
	uJointAngles;
	uForces;
	uJoints;
	uSyncShapes;
	uPlaneContacts;
	uBroadphase;
	uNarrowphase;
	uContactsEval;
	uCoupling;
	uAttachments;
	uDatTruncate;
	uWake;
	uStepStart;
	uPre;
	uNn;
	uApply;
	uMimics;
	uFinalize;
	dummyColliderBuf;
	overflowStagingBuf;
	overflowPollInFlight = !1;
	retiredBuffers = [];
	uniformsDirty = !0;
	lastDt = NaN;
	lastGx = NaN;
	lastGy = NaN;
	lastGz = NaN;
	lastInitMode = -1;
	lastFricEps = NaN;
	lastBodyCR = NaN;
	lastBodyCS = NaN;
	lastDatGamma = NaN;
	lastSleepSpeedThresh = NaN;
	lastNumColliders = -1;
	lastNumVerts = -1;
	lastPairCap = -1;
	lastContactCap = -1;
	f32Tmp8 = /* @__PURE__ */ new Float32Array(8);
	u32Tmp8 = new Uint32Array(this.f32Tmp8.buffer);
	f32Tmp4 = /* @__PURE__ */ new Float32Array(4);
	u32Tmp4 = new Uint32Array(this.f32Tmp4.buffer);
	f32Zero36 = /* @__PURE__ */ new Float32Array(36);
	u32Zero2 = /* @__PURE__ */ new Uint32Array(2);
	topo = null;
	disposed = !1;
	capturedAnchors = /* @__PURE__ */ new Set();
	constructor(e, t, n = "fp32") {
		this.device = e, this.weights = t, this.pipes = ln(e, n), this.weightsBuf = n === "f16" ? J(e, "nedo-rigid-weights-f16", V(t.fp32)) : J(e, "nedo-rigid-weights-fp32", ne(t.fp32));
		let r = (t, n) => e.createBuffer({
			label: n,
			size: oe(t),
			usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
		});
		this.uPredict = r(32, "u-rigid-predict"), this.uJointAngles = r(16, "u-rigid-joint-angles"), this.uForces = r(32, "u-rigid-forces"), this.uJoints = r(16, "u-rigid-joints"), this.uSyncShapes = r(16, "u-rigid-sync-shapes"), this.uPlaneContacts = r(16, "u-rigid-plane-contacts"), this.uBroadphase = r(32, "u-rigid-broadphase"), this.uNarrowphase = r(16, "u-rigid-narrowphase"), this.uContactsEval = r(16, "u-rigid-contacts-eval"), this.uCoupling = r(32, "u-rigid-coupling"), this.uAttachments = r(16, "u-rigid-attachments"), this.uDatTruncate = r(16, "u-rigid-dat-truncate"), this.uWake = r(32, "u-rigid-wake"), this.uStepStart = r(32, "u-rigid-step-start"), this.uPre = r(16, "u-rigid-pre"), this.uNn = r(16, "u-rigid-nn"), this.uApply = r(16, "u-rigid-apply"), this.uMimics = r(16, "u-rigid-mimics"), this.uFinalize = r(32, "u-rigid-finalize"), this.dummyColliderBuf = G(e, "rigid-dummy-collider", 112), this.overflowStagingBuf = e.createBuffer({
			label: "rigid-overflow-staging",
			size: 16,
			usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
		});
	}
	get rigidContactEnabled() {
		return this.topo?.rigidContactEnabled ?? !1;
	}
	get contactCapacity() {
		return this.topo?.contactCap ?? 0;
	}
	get pairCapacity() {
		return this.topo?.pairCap ?? 0;
	}
	get bodyCount() {
		return this.topo?.numBodies ?? 0;
	}
	get shapeCount() {
		return this.topo?.numShapes ?? 0;
	}
	get attachmentCount() {
		return this.topo?.numAttachments ?? 0;
	}
	get latestReadbackSeq() {
		return this.topo?.latestSeq ?? 0;
	}
	get latestReadbackStepCount() {
		return this.topo?.latestStepCount ?? 0;
	}
	get latestReadbackSimTime() {
		return this.topo?.latestSimTime ?? 0;
	}
	getLatestBodyStates() {
		return this.topo?.latestStates ?? null;
	}
	retireBuffer(e) {
		if (this.retiredBuffers.push(e), this.retiredBuffers.length >= 8) {
			let e = this.retiredBuffers;
			this.retiredBuffers = [], this.device.queue.onSubmittedWorkDone().then(() => {
				for (let t of e) t.destroy();
			});
		}
	}
	captureAttachmentLocalPoint(e, t, n, r, i, a, o) {
		if (this.disposed || r === 0) return null;
		let s = this.topo?.bodyPose, c = e ?? s;
		if (!c) return null;
		let l = this.device, u = l.createBuffer({
			label: "nedo-capture-attachment-params",
			size: 64,
			usage: GPUBufferUsage.UNIFORM,
			mappedAtCreation: !0
		}), d = u.getMappedRange();
		new Uint32Array(d).set([
			t,
			n,
			r
		]);
		let f = new Float32Array(d);
		f.set(i, 4), f.set(a, 8), f.set(o, 12), u.unmap();
		let p = G(l, "nedo-captured-attachment-anchor", 16), m = this.pipes.pCaptureAttachment, h = l.createBindGroup({
			layout: m.getBindGroupLayout(0),
			entries: [
				{
					binding: 0,
					resource: { buffer: u }
				},
				{
					binding: 1,
					resource: { buffer: e ?? c }
				},
				{
					binding: 2,
					resource: { buffer: s ?? c }
				},
				{
					binding: 3,
					resource: { buffer: p }
				}
			]
		}), g = l.createCommandEncoder({ label: "nedo-capture-attachment-anchor" }), _ = g.beginComputePass();
		return _.setPipeline(m), _.setBindGroup(0, h), _.dispatchWorkgroups(1), _.end(), l.queue.submit([g.finish()]), this.capturedAnchors.add(p), l.queue.onSubmittedWorkDone().then(() => u.destroy(), () => u.destroy()), p;
	}
	releaseAttachmentLocalPoint(e) {
		this.capturedAnchors.delete(e) && this.device.queue.onSubmittedWorkDone().then(() => e.destroy(), () => e.destroy());
	}
	uploadTopology(e, t = 0, n = 0, r, i) {
		let a = this.topo;
		if (this.topo = null, this.uniformsDirty = !0, e.numBodies <= 0) {
			a && this.destroyTopologyResource(a, !0);
			return;
		}
		let o = this.device, s = e.numBodies, c = Math.max(e.numObjects, 1), l = Math.max(e.numGroups, 1), u = e.numJoints, d = e.numMimics ?? 0, f = e.numShapes, p = e.numAttachments, m = J(o, "rigid-bodyPose", e.bodyPose), h = J(o, "rigid-bodyPosePrev", e.bodyPose), g = J(o, "rigid-bodyPoseRest", e.bodyPoseRest), _ = J(o, "rigid-bodyInertiaPose", e.bodyPose), v = J(o, "rigid-bodyVel", e.bodyVel), y = J(o, "rigid-bodyExtWrench", e.bodyExtWrench), b = J(o, "rigid-bodyMassProps", e.bodyMassProps), x = G(o, "rigid-bodyForceTorque", s * 32), S = new Float32Array(s * 16);
		for (let t = 0; t < s; t++) S[t * 16 + 0] = e.bodyPose[t * 8 + 0], S[t * 16 + 1] = e.bodyPose[t * 8 + 1], S[t * 16 + 2] = e.bodyPose[t * 8 + 2], S[t * 16 + 4] = e.bodyPose[t * 8 + 4], S[t * 16 + 5] = e.bodyPose[t * 8 + 5], S[t * 16 + 6] = e.bodyPose[t * 8 + 6], S[t * 16 + 7] = e.bodyPose[t * 8 + 7], S[t * 16 + 8] = e.bodyVel[t * 8 + 0], S[t * 16 + 9] = e.bodyVel[t * 8 + 1], S[t * 16 + 10] = e.bodyVel[t * 8 + 2], S[t * 16 + 11] = e.bodyVel[t * 8 + 3], S[t * 16 + 12] = e.bodyVel[t * 8 + 4], S[t * 16 + 13] = e.bodyVel[t * 8 + 5], S[t * 16 + 14] = e.bodyVel[t * 8 + 6];
		let C = J(o, "rigid-bodyReadback", S), w = u > 0 ? J(o, "rigid-jointMeta", e.jointMeta) : G(o, "rigid-jointMeta-empty", 128), T = u > 0 ? J(o, "rigid-jointControl", e.jointControl) : G(o, "rigid-jointControl-empty", 16), E = d > 0 && e.mimics && e.mimics.length >= d * 4 ? J(o, "rigid-mimicMeta", e.mimics.subarray(0, d * 4)) : null, D = d > 0 ? G(o, "rigid-bodyPoseBefore", s * 32) : null, O = d > 0 ? G(o, "rigid-bodyPoseProposed", s * 32) : null, k = f > 0 ? J(o, "rigid-shapes", e.rigidShapes) : G(o, "rigid-shapes-empty", 64), A = G(o, "rigid-shapeWorld", Math.max(f, 1) * 7 * 16), j = p > 0 ? J(o, "rigid-attachments", e.attachments) : G(o, "rigid-attachments-empty", 32), M = new Float32Array(s * 4);
		for (let e = 0; e < s; e++) M[e * 4 + 3] = 1;
		let N = J(o, "rigid-histRot", M), P = G(o, "rigid-histData", s * 36 * 4), F = G(o, "rigid-gradBody", s * 6 * 4), I = G(o, "rigid-features", s * 42 * 4), L = G(o, "rigid-h0V", s * 96 * 16), R = G(o, "rigid-dirProp", s * 12 * 4), z = J(o, "rigid-objMeta", e.objFreeCount.length > 0 ? e.objFreeCount : new Float32Array([1])), B = G(o, "rigid-objStats", c * 16), V = Math.log(this.weights.initialScale), H = Math.log(this.weights.initialRotationalScale > 0 ? this.weights.initialRotationalScale : this.weights.initialScale), U = new Float32Array(l * 8);
		for (let t = 0; t < l; t++) U[t * 8 + 0] = V, U[t * 8 + 1] = H, U[t * 8 + 2] = V, U[t * 8 + 3] = H, U[t * 8 + 4] = V, U[t * 8 + 5] = H, U[t * 8 + 6] = e.groupInvSize[t] ?? 1, U[t * 8 + 7] = 0;
		let W = J(o, "rigid-groupState", U), te = G(o, "rigid-poolAtomic", l * 192 * 4), ne = ee(e.jointEdges, s), re = J(o, "rigid-graphRowPtr", ne.rowPtr), ie = J(o, "rigid-graphColIdx", ne.colIndices), K = ee(e.excludedBodyEdges ?? /* @__PURE__ */ new Uint32Array(), s), q = J(o, "rigid-exclRowPtr", K.rowPtr), ae = J(o, "rigid-exclColIdx", K.colIndices.length > 0 ? K.colIndices : /* @__PURE__ */ new Uint32Array(1)), se = e.rigidContactEnabled ?? !0, ce = e.contactDetectionMargin ?? .01, le = Math.max(1, e.contactCapacity ?? 4096), ue = Math.max(256, le), de = G(o, "rigid-candidatePairs", ue * 8), fe = G(o, "rigid-contacts", le * 96), pe = o.createBuffer({
			label: "rigid-contactMeta",
			size: 16,
			usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
		}), me = o.createBuffer({
			label: "rigid-indirectArgs",
			size: 32,
			usage: GPUBufferUsage.STORAGE | GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_DST
		});
		this.u32Tmp4[0] = u, this.u32Tmp4[1] = 0, this.u32Tmp4[2] = 0, this.u32Tmp4[3] = 0, o.queue.writeBuffer(this.uJointAngles, 0, this.u32Tmp4), this.u32Tmp4[0] = f, o.queue.writeBuffer(this.uSyncShapes, 0, this.u32Tmp4), this.u32Tmp4[0] = s, this.u32Tmp4[1] = c, o.queue.writeBuffer(this.uPre, 0, this.u32Tmp4), this.u32Tmp4[0] = s, this.u32Tmp4[1] = l, this.u32Tmp4[2] = +(this.weights.scaleResponse === "log_reciprocal"), this.u32Tmp4[3] = 0, o.queue.writeBuffer(this.uNn, 0, this.u32Tmp4), this.u32Tmp4[0] = s, this.u32Tmp4[1] = l, this.u32Tmp4[2] = c, this.u32Tmp4[3] = 0, o.queue.writeBuffer(this.uApply, 0, this.u32Tmp4), this.u32Tmp4[0] = d, this.u32Tmp4[1] = 0, this.u32Tmp4[2] = 0, this.u32Tmp4[3] = 0, o.queue.writeBuffer(this.uMimics, 0, this.u32Tmp4), this.u32Tmp8[0] = s, this.u32Tmp8[1] = l, this.u32Tmp8[2] = +(e.historyAtStepStart === "clear" || e.historyAtStepStart === "keep_scale"), this.u32Tmp8[3] = +(e.historyAtStepStart === "clear" || e.historyAtStepStart === "reset_scale"), this.f32Tmp8[4] = this.weights.scaleCarryRatio >= 1 ? Math.log(this.weights.scaleCarryRatio) : 0, this.u32Tmp8[5] = 0, this.u32Tmp8[6] = 0, this.u32Tmp8[7] = 0, o.queue.writeBuffer(this.uStepStart, 0, this.u32Tmp8);
		let he = oe(s * 64), ge = [];
		for (let e = 0; e < pn; e++) ge.push(o.createBuffer({
			label: `rigid-readback-ring-${e}`,
			size: he,
			usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
		}));
		let Y = (e, t) => o.createBindGroup({
			layout: e.getBindGroupLayout(0),
			entries: t.map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		}), X = this.pipes;
		if (this.topo = {
			numBodies: s,
			numObjects: c,
			numGroups: l,
			numJoints: u,
			numMimics: d,
			numShapes: f,
			numAttachments: p,
			historyAtStepStart: e.historyAtStepStart,
			rigidContactEnabled: se,
			hadRigidPairSources: !1,
			contactDetectionMargin: ce,
			pairCap: ue,
			contactCap: le,
			bodyPose: m,
			bodyPosePrev: h,
			bodyPoseRest: g,
			bodyInertiaPose: _,
			bodyVel: v,
			bodyExtWrench: y,
			bodyMassProps: b,
			bodyForceTorque: x,
			bodyReadback: C,
			jointMeta: w,
			jointControl: T,
			mimicMeta: E,
			bodyPoseBefore: D,
			bodyPoseProposed: O,
			rigidShapes: k,
			shapeWorld: A,
			attachments: j,
			histRot: N,
			histData: P,
			gradBody: F,
			features: I,
			h0V: L,
			dirProp: R,
			objMeta: z,
			objStats: B,
			groupState: W,
			poolAtomic: te,
			graphRowPtr: re,
			graphColIdx: ie,
			excludedRowPtr: q,
			excludedColIdx: ae,
			candidatePairs: de,
			rigidContacts: fe,
			rigidContactMeta: pe,
			rigidIndirectArgs: me,
			ringBufs: ge,
			ringState: new Uint8Array(pn),
			ringStepCount: new Float64Array(pn),
			ringSimTime: new Float64Array(pn),
			ringCopySlot: -1,
			latestStates: S,
			cacheOrder: 0,
			lastWriteOrder: 0,
			lastAppliedReadOrder: 0,
			fieldWriteOrder: new Float64Array(s * 5),
			latestSeq: 0,
			latestStepCount: t,
			latestSimTime: n,
			bgPredict: Y(X.pPredict, [
				this.uPredict,
				m,
				h,
				_,
				v,
				y,
				b
			]),
			bgJointAngles: Y(X.pJointAngles, [
				this.uJointAngles,
				m,
				g,
				w,
				T
			]),
			bgInertiaForce: Y(X.pInertiaForce, [
				this.uForces,
				m,
				_,
				b,
				x
			]),
			bgJointForces: Y(X.pJointForces, [
				this.uJoints,
				m,
				h,
				g,
				b,
				w,
				T,
				x
			]),
			bgSyncShapes: Y(X.pSyncShapes, [
				this.uSyncShapes,
				m,
				h,
				b,
				k,
				A
			]),
			bgStepStart: Y(X.pStepStart, [
				this.uStepStart,
				P,
				W
			]),
			bgTransportGrad: Y(X.pTransportGrad, [
				this.uPre,
				m,
				b,
				x,
				N,
				P,
				F,
				B
			]),
			bgAccumSq: Y(X.pAccumSq, [
				this.uPre,
				b,
				F,
				B
			]),
			bgBuildFeatures: Y(X.pBuildFeatures, [
				this.uPre,
				b,
				F,
				P,
				B,
				z,
				I
			]),
			bgPreSingleWg: Y(X.pPreSingleWg, [
				this.uPre,
				m,
				b,
				x,
				N,
				P,
				F,
				z,
				I
			]),
			bgNnEncode: Y(X.pNnEncode, [
				this.uNn,
				I,
				this.weightsBuf,
				L
			]),
			bgNnUpdate: Y(X.pNnUpdate, [
				this.uNn,
				L,
				re,
				ie,
				b,
				this.weightsBuf,
				R,
				te
			]),
			bgNnScale: Y(X.pNnScale, [
				this.uNn,
				te,
				this.weightsBuf,
				W
			]),
			bgApplyCheck: Y(X.pApplyCheck, [
				this.uApply,
				N,
				b,
				F,
				R,
				m,
				W
			]),
			bgApplyCheckSnapshot: d > 0 && D && O ? Y(X.pApplyCheckSnapshot, [
				this.uApply,
				N,
				b,
				F,
				R,
				m,
				W,
				D,
				O
			]) : null,
			bgCommitHistory: Y(X.pCommitHistory, [
				this.uApply,
				b,
				F,
				R,
				W,
				P,
				B
			]),
			bgApplyCommitSingleWg: Y(X.pApplyCommitSingleWg, [
				this.uApply,
				N,
				b,
				F,
				R,
				m,
				W,
				P
			]),
			bgProjectMimics: d > 0 && E ? Y(X.pProjectMimics, [
				this.uMimics,
				E,
				w,
				T,
				g,
				b,
				m,
				W
			]) : null,
			bgMimicMeasure: d > 0 && D && O ? o.createBindGroup({
				layout: X.bglMimicMeasure,
				entries: [
					{
						binding: 0,
						resource: { buffer: this.uApply }
					},
					{
						binding: 1,
						resource: { buffer: D }
					},
					{
						binding: 2,
						resource: { buffer: O }
					},
					{
						binding: 3,
						resource: { buffer: m }
					},
					{
						binding: 4,
						resource: { buffer: b }
					},
					{
						binding: 5,
						resource: { buffer: N }
					},
					{
						binding: 6,
						resource: { buffer: W }
					},
					{
						binding: 7,
						resource: { buffer: R }
					}
				]
			}) : null,
			bgFinalize: Y(X.pFinalize, [
				this.uFinalize,
				m,
				h,
				b,
				v,
				C
			]),
			bgPlaneContacts: null,
			bgPlaneCollidersRef: null,
			bgBroadphase: null,
			bgNarrowphase: null,
			bgNarrowphaseFinalize: null,
			bgContactsEval: null,
			bgRigidContactCollidersRef: null,
			bgCoupling: null,
			bgCouplingGradRef: null,
			bgCouplingBodyRangesRef: null,
			bgAttachments: null,
			bgAttachmentsGradRef: null,
			bgDatTruncate: null,
			bgDatRef: null,
			bgDatBodyRangesRef: null,
			bgWakeShapes: null,
			bgWakeShapesCandRef: null,
			bgWakeShapesBodyRangesRef: null,
			bgWakeShapesStickyRef: null,
			bgWakeAttachments: null,
			bgWakeAttachmentsCandRef: null,
			bgWakeAttachmentsStickyRef: null
		}, e.capturedAnchors?.length || a && (r && r.length > 0 || i && i.length > 0)) {
			let t = o.createCommandEncoder({ label: "nedo-rigid-migrate" }), n = !1;
			if (a && r) for (let e = 0; e < r.length; e++) {
				let i = r[e];
				if (i.oldIndex < 0 || i.oldIndex >= a.numBodies || i.newIndex < 0 || i.newIndex >= s) continue;
				let o = a.latestStates.length >= (i.oldIndex + 1) * 16, c = i.oldIndex * 16, l = i.newIndex * 16;
				if (i.migratePos) {
					if (t.copyBufferToBuffer(a.bodyPose, i.oldIndex * 32, m, i.newIndex * 32, 16), t.copyBufferToBuffer(a.bodyPosePrev, i.oldIndex * 32, h, i.newIndex * 32, 16), t.copyBufferToBuffer(a.bodyInertiaPose, i.oldIndex * 32, _, i.newIndex * 32, 16), t.copyBufferToBuffer(a.bodyReadback, i.oldIndex * 64, C, i.newIndex * 64, 16), o) for (let e = 0; e < 4; e++) S[l + e] = a.latestStates[c + e];
					n = !0;
				}
				if (i.migrateRot) {
					if (t.copyBufferToBuffer(a.bodyPose, i.oldIndex * 32 + 16, m, i.newIndex * 32 + 16, 16), t.copyBufferToBuffer(a.bodyPosePrev, i.oldIndex * 32 + 16, h, i.newIndex * 32 + 16, 16), t.copyBufferToBuffer(a.bodyInertiaPose, i.oldIndex * 32 + 16, _, i.newIndex * 32 + 16, 16), t.copyBufferToBuffer(a.bodyReadback, i.oldIndex * 64 + 16, C, i.newIndex * 64 + 16, 16), o) for (let e = 4; e < 8; e++) S[l + e] = a.latestStates[c + e];
					n = !0;
				}
				if (i.migrateLinVel) {
					if (t.copyBufferToBuffer(a.bodyVel, i.oldIndex * 32, v, i.newIndex * 32, 12), t.copyBufferToBuffer(a.bodyReadback, i.oldIndex * 64 + 32, C, i.newIndex * 64 + 32, 12), o) for (let e = 8; e < 11; e++) S[l + e] = a.latestStates[c + e];
					n = !0;
				}
				if (i.migrateAngVel) {
					if (t.copyBufferToBuffer(a.bodyVel, i.oldIndex * 32 + 12, v, i.newIndex * 32 + 12, 20), t.copyBufferToBuffer(a.bodyReadback, i.oldIndex * 64 + 44, C, i.newIndex * 64 + 44, 20), o) for (let e = 11; e < 16; e++) S[l + e] = a.latestStates[c + e];
					n = !0;
				} else i.migrateHistory && (t.copyBufferToBuffer(a.bodyVel, i.oldIndex * 32 + 12, v, i.newIndex * 32 + 12, 4), t.copyBufferToBuffer(a.bodyReadback, i.oldIndex * 64 + 44, C, i.newIndex * 64 + 44, 4), o && (S[l + 11] = a.latestStates[c + 11]), n = !0);
				i.migrateHistory && (t.copyBufferToBuffer(a.histRot, i.oldIndex * 16, N, i.newIndex * 16, 16), t.copyBufferToBuffer(a.histData, i.oldIndex * 144, P, i.newIndex * 144, 144), n = !0);
			}
			if (a && i && u > 0 && a.numJoints > 0) for (let e = 0; e < i.length; e++) {
				let r = i[e];
				r.oldIndex < 0 || r.oldIndex >= a.numJoints || r.newIndex < 0 || r.newIndex >= u || (t.copyBufferToBuffer(a.jointControl, r.oldIndex * 16 + 8, T, r.newIndex * 16 + 8, 4), n = !0);
			}
			if (e.capturedAnchors) for (let { index: r, localPoint: i } of e.capturedAnchors) t.copyBufferToBuffer(i, 0, j, r * 32 + 16, 12), n = !0;
			n && o.queue.submit([t.finish()]);
		}
		a && this.destroyTopologyResource(a, !0);
	}
	resetJointAnglePrev(e, t) {
		let n = this.topo;
		!n || e < 0 || e >= n.numJoints || (this.f32Tmp4[0] = t, this.device.queue.writeBuffer(n.jointControl, e * 16 + 8, this.f32Tmp4, 0, 1));
	}
	writeJointTargets(e, t, n) {
		!this.topo || e < 0 || e >= this.topo.numJoints || (this.f32Tmp4[0] = t, this.f32Tmp4[1] = n, this.device.queue.writeBuffer(this.topo.jointControl, e * 16, this.f32Tmp4, 0, 2));
	}
	encodeUploadExtWrenches(e, t, n) {
		this.topo && n.byteLength !== 0 && t(e, this.topo.bodyExtWrench, 0, n, n.byteLength);
	}
	writeBodyPose(e, t, n, r = !1) {
		let i = this.topo;
		if (!i || e < 0 || e >= i.numBodies) return;
		let a = e * 16, o = e * 5, s = ++i.cacheOrder;
		i.lastWriteOrder = s, i.fieldWriteOrder[o] = s, n === null ? (this.f32Tmp4[0] = t[0], this.f32Tmp4[1] = t[1], this.f32Tmp4[2] = t[2], this.f32Tmp4[3] = 0, this.device.queue.writeBuffer(i.bodyPose, e * 32, this.f32Tmp4), r && this.device.queue.writeBuffer(i.bodyPosePrev, e * 32, this.f32Tmp4), this.device.queue.writeBuffer(i.bodyReadback, e * 64, this.f32Tmp4), i.latestStates[a + 0] = t[0], i.latestStates[a + 1] = t[1], i.latestStates[a + 2] = t[2]) : (i.fieldWriteOrder[o + 1] = s, this.f32Tmp8[0] = t[0], this.f32Tmp8[1] = t[1], this.f32Tmp8[2] = t[2], this.f32Tmp8[3] = 0, this.f32Tmp8[4] = n[0], this.f32Tmp8[5] = n[1], this.f32Tmp8[6] = n[2], this.f32Tmp8[7] = n[3], this.device.queue.writeBuffer(i.bodyPose, e * 32, this.f32Tmp8), r && this.device.queue.writeBuffer(i.bodyPosePrev, e * 32, this.f32Tmp8), this.device.queue.writeBuffer(i.bodyReadback, e * 64, this.f32Tmp8), i.latestStates[a + 0] = t[0], i.latestStates[a + 1] = t[1], i.latestStates[a + 2] = t[2], i.latestStates[a + 4] = n[0], i.latestStates[a + 5] = n[1], i.latestStates[a + 6] = n[2], i.latestStates[a + 7] = n[3]);
	}
	writeBodyVelocity(e, t, n, r, i) {
		let a = this.topo;
		if (!a || e < 0 || e >= a.numBodies) return;
		let o = e * 16, s = e * 5, c = ++a.cacheOrder;
		a.lastWriteOrder = c, a.fieldWriteOrder[s + 2] = c, n !== null && (a.fieldWriteOrder[s + 4] = c), n !== null && r !== void 0 && i !== void 0 ? (a.fieldWriteOrder[s + 3] = c, this.f32Tmp8[0] = t[0], this.f32Tmp8[1] = t[1], this.f32Tmp8[2] = t[2], this.f32Tmp8[3] = r, this.f32Tmp8[4] = n[0], this.f32Tmp8[5] = n[1], this.f32Tmp8[6] = n[2], this.f32Tmp8[7] = i, this.device.queue.writeBuffer(a.bodyVel, e * 32, this.f32Tmp8), this.device.queue.writeBuffer(a.bodyReadback, e * 64 + 32, this.f32Tmp8), a.latestStates[o + 8] = t[0], a.latestStates[o + 9] = t[1], a.latestStates[o + 10] = t[2], a.latestStates[o + 11] = r, a.latestStates[o + 12] = n[0], a.latestStates[o + 13] = n[1], a.latestStates[o + 14] = n[2], a.latestStates[o + 15] = i) : (this.f32Tmp4[0] = t[0], this.f32Tmp4[1] = t[1], this.f32Tmp4[2] = t[2], this.device.queue.writeBuffer(a.bodyVel, e * 32, this.f32Tmp4, 0, 3), this.device.queue.writeBuffer(a.bodyReadback, e * 64 + 32, this.f32Tmp4, 0, 3), a.latestStates[o + 8] = t[0], a.latestStates[o + 9] = t[1], a.latestStates[o + 10] = t[2], n !== null && (this.f32Tmp4[0] = n[0], this.f32Tmp4[1] = n[1], this.f32Tmp4[2] = n[2], this.device.queue.writeBuffer(a.bodyVel, e * 32 + 16, this.f32Tmp4, 0, 3), this.device.queue.writeBuffer(a.bodyReadback, e * 64 + 48, this.f32Tmp4, 0, 3), a.latestStates[o + 12] = n[0], a.latestStates[o + 13] = n[1], a.latestStates[o + 14] = n[2]));
	}
	resetBody(e, t, n, r, i, a, o) {
		let s = this.topo;
		if (!s || e < 0 || e >= s.numBodies) return;
		this.writeBodyPose(e, t, n, !0), this.writeBodyVelocity(e, r, i, a, o);
		let c = s.latestStates.subarray(e * 16, e * 16 + 16);
		this.device.queue.writeBuffer(s.bodyReadback, e * 64, c), this.f32Tmp8.fill(0), this.device.queue.writeBuffer(s.bodyExtWrench, e * 32, this.f32Tmp8), this.device.queue.writeBuffer(s.histData, e * 36 * 4, this.f32Zero36), this.f32Tmp4[0] = n[0], this.f32Tmp4[1] = n[1], this.f32Tmp4[2] = n[2], this.f32Tmp4[3] = n[3], this.device.queue.writeBuffer(s.histRot, e * 16, this.f32Tmp4);
	}
	encodeStepUniforms(e, t, n, r, i, a) {
		let o = this.topo;
		if (!o) return;
		let s = o.rigidContactEnabled && o.numShapes > 0 && (o.numShapes >= 2 || i > 0);
		o.hadRigidPairSources && !s && e.clearBuffer(o.rigidContactMeta, 0, 8), o.hadRigidPairSources = s;
		let c = n.gravity[0], l = n.gravity[1], u = n.gravity[2];
		if (!this.uniformsDirty && this.lastDt === n.dt && this.lastGx === c && this.lastGy === l && this.lastGz === u && this.lastInitMode === n.initMode && this.lastFricEps === n.frictionEps && this.lastBodyCR === n.bodyContactRadius && this.lastBodyCS === n.bodyContactStiffness && this.lastDatGamma === n.datGamma && this.lastSleepSpeedThresh === n.sleepSpeedThreshold && this.lastNumColliders === r && this.lastNumVerts === a && this.lastPairCap === o.pairCap && this.lastContactCap === o.contactCap) return;
		this.uniformsDirty = !1, this.lastDt = n.dt, this.lastGx = c, this.lastGy = l, this.lastGz = u, this.lastInitMode = n.initMode, this.lastFricEps = n.frictionEps, this.lastBodyCR = n.bodyContactRadius, this.lastBodyCS = n.bodyContactStiffness, this.lastDatGamma = n.datGamma, this.lastSleepSpeedThresh = n.sleepSpeedThreshold, this.lastNumColliders = r, this.lastNumVerts = a, this.lastPairCap = o.pairCap, this.lastContactCap = o.contactCap;
		let d = 1 / n.dt, f = d * d;
		this.f32Tmp8[0] = n.dt, this.f32Tmp8[1] = c, this.f32Tmp8[2] = l, this.f32Tmp8[3] = u, this.u32Tmp8[4] = o.numBodies, this.u32Tmp8[5] = o.numJoints, this.u32Tmp8[6] = n.initMode, this.u32Tmp8[7] = 0, t(e, this.uPredict, 0, this.f32Tmp8, 32), this.f32Tmp8[0] = n.dt, this.f32Tmp8[1] = d, this.f32Tmp8[2] = f, this.f32Tmp8[3] = n.frictionEps * n.dt, this.u32Tmp8[4] = o.numBodies, this.u32Tmp8[5] = o.numShapes, this.u32Tmp8[6] = r, this.u32Tmp8[7] = 0, t(e, this.uForces, 0, this.f32Tmp8, 32), this.f32Tmp4[0] = n.dt, this.f32Tmp4[1] = d, this.u32Tmp4[2] = o.numJoints, this.u32Tmp4[3] = 0, t(e, this.uJoints, 0, this.f32Tmp4, 16), this.f32Tmp4[0] = d, this.f32Tmp4[1] = n.frictionEps * n.dt, this.u32Tmp4[2] = o.numShapes, this.u32Tmp4[3] = r, t(e, this.uPlaneContacts, 0, this.f32Tmp4, 16), this.u32Tmp8[0] = o.numShapes, this.u32Tmp8[1] = r, this.u32Tmp8[2] = o.pairCap, this.u32Tmp8[3] = o.contactCap, this.f32Tmp8[4] = o.contactDetectionMargin, this.f32Tmp8[5] = 0, this.f32Tmp8[6] = 0, this.f32Tmp8[7] = 0, t(e, this.uBroadphase, 0, this.f32Tmp8, 32), this.u32Tmp4[0] = o.pairCap, this.u32Tmp4[1] = o.contactCap, this.f32Tmp4[2] = o.contactDetectionMargin, this.u32Tmp4[3] = 0, t(e, this.uNarrowphase, 0, this.f32Tmp4, 16), this.f32Tmp4[0] = d, this.f32Tmp4[1] = n.frictionEps * n.dt, this.u32Tmp4[2] = o.contactCap, this.u32Tmp4[3] = 0, t(e, this.uContactsEval, 0, this.f32Tmp4, 16), this.f32Tmp8[0] = n.bodyContactRadius, this.f32Tmp8[1] = n.bodyContactStiffness, this.f32Tmp8[2] = n.frictionEps * n.dt, this.u32Tmp8[3] = a, this.u32Tmp8[4] = o.numShapes, this.u32Tmp8[5] = 0, this.u32Tmp8[6] = 0, this.u32Tmp8[7] = 0, t(e, this.uCoupling, 0, this.f32Tmp8, 32), this.f32Tmp4[0] = d, this.u32Tmp4[1] = o.numAttachments, this.u32Tmp4[2] = 0, this.u32Tmp4[3] = 0, t(e, this.uAttachments, 0, this.f32Tmp4, 16), this.u32Tmp4[0] = a, this.u32Tmp4[1] = o.numShapes, this.f32Tmp4[2] = n.datGamma, this.u32Tmp4[3] = 0, t(e, this.uDatTruncate, 0, this.f32Tmp4, 16);
		let p = n.sleepSpeedThreshold * n.dt;
		this.u32Tmp8[0] = a, this.u32Tmp8[1] = o.numShapes, this.u32Tmp8[2] = o.numAttachments, this.u32Tmp8[3] = 0, this.f32Tmp8[4] = n.bodyContactRadius, this.f32Tmp8[5] = Math.max(1e-10, p * p), this.f32Tmp8[6] = 0, this.f32Tmp8[7] = 0, t(e, this.uWake, 0, this.f32Tmp8, 32), this.f32Tmp8[0] = d, this.f32Tmp8[1] = c, this.f32Tmp8[2] = l, this.f32Tmp8[3] = u, this.u32Tmp8[4] = o.numBodies, this.u32Tmp8[5] = 0, this.u32Tmp8[6] = 0, this.u32Tmp8[7] = 0, t(e, this.uFinalize, 0, this.f32Tmp8, 32);
	}
	encodePredictInPass(e) {
		let t = this.topo;
		t && t.numBodies !== 0 && (t.numJoints > 0 && (e.setPipeline(this.pipes.pJointAngles), e.setBindGroup(0, t.bgJointAngles), e.dispatchWorkgroups(Math.ceil(t.numJoints / 64))), e.setPipeline(this.pipes.pPredict), e.setBindGroup(0, t.bgPredict), e.dispatchWorkgroups(Math.ceil(t.numBodies / 64)), t.numShapes > 0 && (e.setPipeline(this.pipes.pSyncShapes), e.setBindGroup(0, t.bgSyncShapes), e.dispatchWorkgroups(Math.ceil(t.numShapes / 64))));
	}
	ensureRigidContactBindGroups(e, t) {
		let n = t ?? this.dummyColliderBuf;
		e.bgRigidContactCollidersRef === n && e.bgBroadphase && e.bgNarrowphase && e.bgNarrowphaseFinalize && e.bgContactsEval || (e.bgRigidContactCollidersRef = n, e.bgBroadphase = this.device.createBindGroup({
			layout: this.pipes.bglBroadphase,
			entries: [
				{
					binding: 0,
					resource: { buffer: this.uBroadphase }
				},
				{
					binding: 1,
					resource: { buffer: e.shapeWorld }
				},
				{
					binding: 2,
					resource: { buffer: n }
				},
				{
					binding: 3,
					resource: { buffer: e.excludedRowPtr }
				},
				{
					binding: 4,
					resource: { buffer: e.excludedColIdx }
				},
				{
					binding: 5,
					resource: { buffer: e.candidatePairs }
				},
				{
					binding: 6,
					resource: { buffer: e.rigidContactMeta }
				},
				{
					binding: 7,
					resource: { buffer: e.rigidIndirectArgs }
				}
			]
		}), e.bgNarrowphase = this.device.createBindGroup({
			layout: this.pipes.pNarrowphase.getBindGroupLayout(0),
			entries: [
				{
					binding: 0,
					resource: { buffer: this.uNarrowphase }
				},
				{
					binding: 1,
					resource: { buffer: e.shapeWorld }
				},
				{
					binding: 2,
					resource: { buffer: e.bodyPose }
				},
				{
					binding: 3,
					resource: { buffer: n }
				},
				{
					binding: 4,
					resource: { buffer: e.candidatePairs }
				},
				{
					binding: 5,
					resource: { buffer: e.rigidContacts }
				},
				{
					binding: 6,
					resource: { buffer: e.rigidContactMeta }
				}
			]
		}), e.bgNarrowphaseFinalize = this.device.createBindGroup({
			layout: this.pipes.pNarrowphaseFinalize.getBindGroupLayout(0),
			entries: [
				{
					binding: 0,
					resource: { buffer: this.uNarrowphase }
				},
				{
					binding: 6,
					resource: { buffer: e.rigidContactMeta }
				},
				{
					binding: 7,
					resource: { buffer: e.rigidIndirectArgs }
				}
			]
		}), e.bgContactsEval = this.device.createBindGroup({
			layout: this.pipes.pContactsEval.getBindGroupLayout(0),
			entries: [
				{
					binding: 0,
					resource: { buffer: this.uContactsEval }
				},
				{
					binding: 1,
					resource: { buffer: e.rigidContacts }
				},
				{
					binding: 2,
					resource: { buffer: e.rigidContactMeta }
				},
				{
					binding: 3,
					resource: { buffer: e.bodyPose }
				},
				{
					binding: 4,
					resource: { buffer: e.bodyPosePrev }
				},
				{
					binding: 5,
					resource: { buffer: e.bodyMassProps }
				},
				{
					binding: 6,
					resource: { buffer: n }
				},
				{
					binding: 7,
					resource: { buffer: e.bodyForceTorque }
				}
			]
		}));
	}
	encodeDetectContactsInPass(e, t, n, r) {
		let i = this.topo;
		if (i && i.rigidContactEnabled && i.numShapes !== 0 && !(i.numShapes < 2 && r === 0)) {
			if (this.ensureRigidContactBindGroups(i, t), e.setPipeline(this.pipes.pBroadphaseClear), e.setBindGroup(0, i.bgBroadphase), e.dispatchWorkgroups(1), i.numShapes >= 2) {
				let t = Math.ceil(i.numShapes / 8);
				e.setPipeline(this.pipes.pBroadphaseShapes), e.setBindGroup(0, i.bgBroadphase), e.dispatchWorkgroups(t, t, 1);
			}
			r > 0 && n > 0 && t && (e.setPipeline(this.pipes.pBroadphaseColliders), e.setBindGroup(0, i.bgBroadphase), e.dispatchWorkgroups(Math.ceil(n * i.numShapes / 64))), e.setPipeline(this.pipes.pBroadphaseFinalize), e.setBindGroup(0, i.bgBroadphase), e.dispatchWorkgroups(1), e.setPipeline(this.pipes.pNarrowphase), e.setBindGroup(0, i.bgNarrowphase), e.dispatchWorkgroupsIndirect(i.rigidIndirectArgs, 0), e.setPipeline(this.pipes.pNarrowphaseFinalize), e.setBindGroup(0, i.bgNarrowphaseFinalize), e.dispatchWorkgroups(1);
		}
	}
	encodeBaseForcesInPass(e, t, n, r, i = !1) {
		let a = this.topo;
		a && a.numBodies !== 0 && (a.numShapes > 0 && n > 0 && t && a.bgPlaneCollidersRef !== t && (a.bgPlaneCollidersRef = t, a.bgPlaneContacts = this.device.createBindGroup({
			layout: this.pipes.pPlaneContacts.getBindGroupLayout(0),
			entries: [
				{
					binding: 0,
					resource: { buffer: this.uPlaneContacts }
				},
				{
					binding: 1,
					resource: { buffer: a.shapeWorld }
				},
				{
					binding: 2,
					resource: { buffer: t }
				},
				{
					binding: 3,
					resource: { buffer: a.bodyForceTorque }
				}
			]
		})), e.setPipeline(this.pipes.pInertiaForce), e.setBindGroup(0, a.bgInertiaForce), e.dispatchWorkgroups(Math.ceil(a.numBodies / 64)), a.numShapes > 0 && !i && (e.setPipeline(this.pipes.pSyncShapes), e.setBindGroup(0, a.bgSyncShapes), e.dispatchWorkgroups(Math.ceil(a.numShapes / 64))), a.numJoints > 0 && (e.setPipeline(this.pipes.pJointForces), e.setBindGroup(0, a.bgJointForces), e.dispatchWorkgroups(Math.ceil(a.numJoints / 64))), a.numShapes > 0 && n > 0 && a.bgPlaneContacts && (e.setPipeline(this.pipes.pPlaneContacts), e.setBindGroup(0, a.bgPlaneContacts), e.dispatchWorkgroups(Math.ceil(a.numShapes / 64))), a.rigidContactEnabled && a.numShapes > 0 && (a.numShapes >= 2 || r > 0) && (this.ensureRigidContactBindGroups(a, t), e.setPipeline(this.pipes.pContactsEval), e.setBindGroup(0, a.bgContactsEval), e.dispatchWorkgroupsIndirect(a.rigidIndirectArgs, 16)));
	}
	encodeSyncShapesInPass(e) {
		let t = this.topo;
		t && t.numShapes !== 0 && (e.setPipeline(this.pipes.pSyncShapes), e.setBindGroup(0, t.bgSyncShapes), e.dispatchWorkgroups(Math.ceil(t.numShapes / 64)));
	}
	encodeDeformableCouplingInPass(e, t, n, r, i, a, o) {
		let s = this.topo;
		!s || o === 0 || s.numShapes === 0 && s.numAttachments === 0 || (s.numShapes > 0 && (s.bgCouplingGradRef !== i || s.bgCouplingBodyRangesRef !== a) && (s.bgCouplingGradRef = i, s.bgCouplingBodyRangesRef = a, s.bgCoupling = this.device.createBindGroup({
			layout: this.pipes.pDeformableCoupling.getBindGroupLayout(0),
			entries: [
				{
					binding: 0,
					resource: { buffer: this.uCoupling }
				},
				{
					binding: 1,
					resource: { buffer: t }
				},
				{
					binding: 2,
					resource: { buffer: n }
				},
				{
					binding: 3,
					resource: { buffer: r }
				},
				{
					binding: 4,
					resource: { buffer: s.shapeWorld }
				},
				{
					binding: 5,
					resource: { buffer: i }
				},
				{
					binding: 6,
					resource: { buffer: s.bodyForceTorque }
				},
				{
					binding: 7,
					resource: { buffer: a }
				}
			]
		})), s.numAttachments > 0 && s.bgAttachmentsGradRef !== i && (s.bgAttachmentsGradRef = i, s.bgAttachments = this.device.createBindGroup({
			layout: this.pipes.pAttachments.getBindGroupLayout(0),
			entries: [
				{
					binding: 0,
					resource: { buffer: this.uAttachments }
				},
				{
					binding: 1,
					resource: { buffer: t }
				},
				{
					binding: 2,
					resource: { buffer: n }
				},
				{
					binding: 3,
					resource: { buffer: s.bodyPose }
				},
				{
					binding: 4,
					resource: { buffer: s.bodyPosePrev }
				},
				{
					binding: 5,
					resource: { buffer: s.bodyMassProps }
				},
				{
					binding: 6,
					resource: { buffer: s.attachments }
				},
				{
					binding: 7,
					resource: { buffer: i }
				},
				{
					binding: 8,
					resource: { buffer: s.bodyForceTorque }
				}
			]
		})), s.numShapes > 0 && s.bgCoupling && (e.setPipeline(this.pipes.pDeformableCoupling), e.setBindGroup(0, s.bgCoupling), e.dispatchWorkgroups(Math.ceil(o / 64))), s.numAttachments > 0 && s.bgAttachments && (e.setPipeline(this.pipes.pAttachments), e.setBindGroup(0, s.bgAttachments), e.dispatchWorkgroups(Math.ceil(s.numAttachments / 64))));
	}
	encodeDatTruncateInPass(e, t, n, r, i, a, o = null, s = 0) {
		let c = this.topo;
		c && c.numShapes !== 0 && a !== 0 && ((c.bgDatRef !== r || c.bgDatBodyRangesRef !== i) && (c.bgDatRef = r, c.bgDatBodyRangesRef = i, c.bgDatTruncate = this.device.createBindGroup({
			layout: this.pipes.pDatTruncate.getBindGroupLayout(0),
			entries: [
				{
					binding: 0,
					resource: { buffer: this.uDatTruncate }
				},
				{
					binding: 1,
					resource: { buffer: t }
				},
				{
					binding: 2,
					resource: { buffer: n }
				},
				{
					binding: 3,
					resource: { buffer: c.shapeWorld }
				},
				{
					binding: 4,
					resource: { buffer: r }
				},
				{
					binding: 5,
					resource: { buffer: i }
				}
			]
		})), e.setPipeline(this.pipes.pDatTruncate), e.setBindGroup(0, c.bgDatTruncate), o ? e.dispatchWorkgroupsIndirect(o, s) : e.dispatchWorkgroups(Math.ceil(a / 64)));
	}
	encodeOptimizerIterationInPass(e, t) {
		let n = this.topo;
		if (!n || n.numBodies === 0) return;
		let r = Math.ceil(n.numBodies / 64), i = Math.ceil(Math.max(n.numBodies, n.numGroups) / 64);
		t && (e.setPipeline(this.pipes.pStepStart), e.setBindGroup(0, n.bgStepStart), e.dispatchWorkgroups(i));
		let a = n.numBodies <= 64 && n.numObjects <= 64 && n.numGroups <= 64;
		a ? (e.setPipeline(this.pipes.pPreSingleWg), e.setBindGroup(0, n.bgPreSingleWg), e.dispatchWorkgroups(1)) : (e.setPipeline(this.pipes.pTransportGrad), e.setBindGroup(0, n.bgTransportGrad), e.dispatchWorkgroups(r), e.setPipeline(this.pipes.pAccumSq), e.setBindGroup(0, n.bgAccumSq), e.dispatchWorkgroups(r), e.setPipeline(this.pipes.pBuildFeatures), e.setBindGroup(0, n.bgBuildFeatures), e.dispatchWorkgroups(r)), e.setPipeline(this.pipes.pNnEncode), e.setBindGroup(0, n.bgNnEncode), e.dispatchWorkgroups(n.numBodies), e.setPipeline(this.pipes.pNnUpdate), e.setBindGroup(0, n.bgNnUpdate), e.dispatchWorkgroups(n.numBodies), e.setPipeline(this.pipes.pNnScale), e.setBindGroup(0, n.bgNnScale), e.dispatchWorkgroups(n.numGroups), n.numMimics > 0 && n.bgApplyCheckSnapshot && n.bgProjectMimics && n.bgMimicMeasure ? (e.setPipeline(this.pipes.pApplyCheckSnapshot), e.setBindGroup(0, n.bgApplyCheckSnapshot), e.dispatchWorkgroups(r), e.setPipeline(this.pipes.pProjectMimics), e.setBindGroup(0, n.bgProjectMimics), e.dispatchWorkgroups(1), e.setPipeline(this.pipes.pMimicMeasureApplied), e.setBindGroup(0, n.bgMimicMeasure), e.dispatchWorkgroups(r), e.setPipeline(this.pipes.pCommitHistory), e.setBindGroup(0, n.bgCommitHistory), e.dispatchWorkgroups(i)) : a ? (e.setPipeline(this.pipes.pApplyCommitSingleWg), e.setBindGroup(0, n.bgApplyCommitSingleWg), e.dispatchWorkgroups(1)) : (e.setPipeline(this.pipes.pApplyCheck), e.setBindGroup(0, n.bgApplyCheck), e.dispatchWorkgroups(r), e.setPipeline(this.pipes.pCommitHistory), e.setBindGroup(0, n.bgCommitHistory), e.dispatchWorkgroups(i));
	}
	encodeWakeDeformablesInPass(e, t, n, r, i, a) {
		let o = this.topo;
		!o || a === 0 || o.numShapes === 0 && o.numAttachments === 0 || (o.numShapes > 0 && (this.encodeSyncShapesInPass(e), (o.bgWakeShapesCandRef !== t || o.bgWakeShapesBodyRangesRef !== r || o.bgWakeShapesStickyRef !== i) && (o.bgWakeShapesCandRef = t, o.bgWakeShapesBodyRangesRef = r, o.bgWakeShapesStickyRef = i, o.bgWakeShapes = this.device.createBindGroup({
			layout: this.pipes.pWakeShapes.getBindGroupLayout(0),
			entries: [
				{
					binding: 0,
					resource: { buffer: this.uWake }
				},
				{
					binding: 1,
					resource: { buffer: t }
				},
				{
					binding: 2,
					resource: { buffer: n }
				},
				{
					binding: 3,
					resource: { buffer: o.shapeWorld }
				},
				{
					binding: 4,
					resource: { buffer: r }
				},
				{
					binding: 5,
					resource: { buffer: i }
				}
			]
		})), e.setPipeline(this.pipes.pWakeShapes), e.setBindGroup(0, o.bgWakeShapes), e.dispatchWorkgroups(Math.ceil(a / 64))), o.numAttachments > 0 && ((o.bgWakeAttachmentsCandRef !== t || o.bgWakeAttachmentsStickyRef !== i) && (o.bgWakeAttachmentsCandRef = t, o.bgWakeAttachmentsStickyRef = i, o.bgWakeAttachments = this.device.createBindGroup({
			layout: this.pipes.pWakeAttachments.getBindGroupLayout(0),
			entries: [
				{
					binding: 0,
					resource: { buffer: this.uWake }
				},
				{
					binding: 1,
					resource: { buffer: t }
				},
				{
					binding: 2,
					resource: { buffer: o.bodyPose }
				},
				{
					binding: 3,
					resource: { buffer: o.bodyPosePrev }
				},
				{
					binding: 4,
					resource: { buffer: o.attachments }
				},
				{
					binding: 5,
					resource: { buffer: i }
				}
			]
		})), e.setPipeline(this.pipes.pWakeAttachments), e.setBindGroup(0, o.bgWakeAttachments), e.dispatchWorkgroups(Math.ceil(o.numAttachments / 64))));
	}
	encodeFinalizeInPass(e) {
		let t = this.topo;
		t && t.numBodies !== 0 && (e.setPipeline(this.pipes.pFinalize), e.setBindGroup(0, t.bgFinalize), e.dispatchWorkgroups(Math.ceil(t.numBodies / 64)));
	}
	encodeRingReadbackCopy(e, t = 0, n = 0) {
		let r = this.topo;
		if (r && r.numBodies !== 0) {
			if (r.ringCopySlot >= 0) {
				let i = r.ringCopySlot;
				e.copyBufferToBuffer(r.bodyReadback, 0, r.ringBufs[i], 0, r.numBodies * 64), r.ringStepCount[i] = t, r.ringSimTime[i] = n;
			} else {
				for (let e = 0; e < pn; e++) if (r.ringState[e] === 2) return;
				for (let i = 0; i < pn; i++) if (r.ringState[i] === 0) {
					e.copyBufferToBuffer(r.bodyReadback, 0, r.ringBufs[i], 0, r.numBodies * 64), r.ringStepCount[i] = t, r.ringSimTime[i] = n, r.ringState[i] = 1, r.ringCopySlot = i;
					return;
				}
			}
		}
	}
	publishBodySnapshot(e, t, n, r, i) {
		if (!(this.disposed || e !== this.topo || n <= e.lastAppliedReadOrder)) {
			if (n >= e.lastWriteOrder) e.latestStates.set(t);
			else {
				let r = fn;
				for (let i = 0; i < e.numBodies; i++) {
					let a = i * 16;
					for (let o = 0; o < 5; o++) if (!(e.fieldWriteOrder[i * 5 + o] > n)) for (let n = r[o]; n < r[o + 1]; n++) e.latestStates[a + n] = t[a + n];
				}
			}
			e.lastAppliedReadOrder = n, r !== void 0 && (e.latestStepCount = r), i !== void 0 && (e.latestSimTime = i), e.latestSeq += 1;
		}
	}
	scheduleRingMap() {
		let e = this.topo;
		if (!e || e.ringCopySlot < 0) return;
		let t = e.ringCopySlot;
		e.ringCopySlot = -1, e.ringState[t] = 2;
		let n = e.ringBufs[t], r = e, i = e.ringStepCount[t], a = e.ringSimTime[t], o = ++e.cacheOrder;
		n.mapAsync(GPUMapMode.READ).then(() => {
			if (this.disposed || this.topo !== r) {
				try {
					n.unmap();
				} catch {}
				return;
			}
			let e = new Float32Array(n.getMappedRange(), 0, r.numBodies * 16);
			this.publishBodySnapshot(r, e, o, i, a), n.unmap(), r.ringState[t] = 0;
		}).catch(() => {
			this.topo === r && (r.ringState[t] = 0);
		});
	}
	async readBodyStatesNow(e, t) {
		let n = this.topo;
		if (!n || n.numBodies === 0) return /* @__PURE__ */ new Float32Array();
		let r = oe(n.numBodies * 64), i = this.device.createBuffer({
			label: "rigid-read-now",
			size: r,
			usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
		}), a = ++n.cacheOrder, o = this.device.createCommandEncoder({ label: "rigid-read-now-enc" });
		o.copyBufferToBuffer(n.bodyReadback, 0, i, 0, n.numBodies * 64), this.device.queue.submit([o.finish()]), await i.mapAsync(GPUMapMode.READ);
		let s = new Float32Array(n.numBodies * 16);
		return s.set(new Float32Array(i.getMappedRange(), 0, n.numBodies * 16)), i.unmap(), i.destroy(), this.publishBodySnapshot(n, s, a, e, t), s;
	}
	getMaxRigidContactCapacity() {
		let e = this.device.limits.maxStorageBufferBindingSize ?? 0x8000000;
		return Math.max(1024, Math.floor(e / 96));
	}
	clearOverflowCounters() {
		let e = this.topo;
		e && this.device.queue.writeBuffer(e.rigidContactMeta, 8, this.u32Zero2);
	}
	growContactBuffers(e, t) {
		let n = this.topo;
		if (!n) return {
			pairCapacity: 0,
			contactCapacity: 0
		};
		let r = this.getMaxRigidContactCapacity(), i = Math.max(1024, Math.floor((this.device.limits.maxStorageBufferBindingSize ?? 0x8000000) / 8)), a = Math.max(n.pairCap, Math.min(i, Math.floor(e))), o = Math.max(n.contactCap, Math.min(r, Math.floor(t)));
		return a > n.pairCap && (this.retireBuffer(n.candidatePairs), n.candidatePairs = G(this.device, "rigid-candidatePairs", a * 8), n.pairCap = a, n.bgRigidContactCollidersRef = null, this.uniformsDirty = !0), o > n.contactCap && (this.retireBuffer(n.rigidContacts), n.rigidContacts = G(this.device, "rigid-contacts", o * 96), n.contactCap = o, n.bgRigidContactCollidersRef = null, this.uniformsDirty = !0), {
			pairCapacity: n.pairCap,
			contactCapacity: n.contactCap
		};
	}
	async readContactDiagnostics() {
		let e = this.topo;
		if (!e || !e.rigidContactEnabled || e.numShapes === 0) return {
			activeContacts: 0,
			pairOverflow: 0,
			contactOverflow: 0,
			pairCapacity: e?.pairCap ?? 0,
			contactCapacity: e?.contactCap ?? 0
		};
		let t = this.device.createBuffer({
			label: "rigid-contact-diag-read",
			size: 16,
			usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
		}), n = this.device.createCommandEncoder({ label: "rigid-contact-diag-enc" });
		n.copyBufferToBuffer(e.rigidContactMeta, 0, t, 0, 16), this.device.queue.submit([n.finish()]), await t.mapAsync(GPUMapMode.READ);
		let r = new Uint32Array(t.getMappedRange(), 0, 4), i = Math.min(r[1], e.contactCap), a = r[2], o = r[3];
		return t.unmap(), t.destroy(), {
			activeContacts: i,
			pairOverflow: a,
			contactOverflow: o,
			pairCapacity: e.pairCap,
			contactCapacity: e.contactCap
		};
	}
	encodeOverflowCopyIfIdle(e) {
		let t = this.topo;
		return this.disposed || !t || !t.rigidContactEnabled || t.numShapes === 0 || this.overflowPollInFlight ? null : (this.overflowPollInFlight = !0, e.copyBufferToBuffer(t.rigidContactMeta, 0, this.overflowStagingBuf, 0, 16), t);
	}
	finishOverflowPollAsync(e, t) {
		this.overflowStagingBuf.mapAsync(GPUMapMode.READ).then(() => {
			if (this.disposed) {
				try {
					this.overflowStagingBuf.unmap();
				} catch {}
				this.overflowPollInFlight = !1;
				return;
			}
			let n = new Uint32Array(this.overflowStagingBuf.getMappedRange(), 0, 4), r = n[2], i = n[3];
			this.overflowStagingBuf.unmap(), this.overflowPollInFlight = !1, this.topo === e && (r > 0 || i > 0) && t(r, i, e.pairCap, e.contactCap);
		}).catch(() => {
			this.overflowPollInFlight = !1;
		});
	}
	pollOverflowAsync(e) {
		let t = this.device.createCommandEncoder({ label: "rigid-overflow-poll" }), n = this.encodeOverflowCopyIfIdle(t);
		n && (this.device.queue.submit([t.finish()]), this.finishOverflowPollAsync(n, e));
	}
	destroyTopology(e = !1) {
		let t = this.topo;
		t && (this.topo = null, this.destroyTopologyResource(t, e));
	}
	destroyTopologyResource(e, t) {
		for (let n of [
			e.bodyPose,
			e.bodyPosePrev,
			e.bodyPoseRest,
			e.bodyInertiaPose,
			e.bodyVel,
			e.bodyExtWrench,
			e.bodyMassProps,
			e.bodyForceTorque,
			e.bodyReadback,
			e.jointMeta,
			e.jointControl,
			...e.mimicMeta ? [e.mimicMeta] : [],
			...e.bodyPoseBefore ? [e.bodyPoseBefore] : [],
			...e.bodyPoseProposed ? [e.bodyPoseProposed] : [],
			e.rigidShapes,
			e.shapeWorld,
			e.attachments,
			e.histRot,
			e.histData,
			e.gradBody,
			e.features,
			e.h0V,
			e.dirProp,
			e.objMeta,
			e.objStats,
			e.groupState,
			e.poolAtomic,
			e.graphRowPtr,
			e.graphColIdx,
			e.excludedRowPtr,
			e.excludedColIdx,
			e.candidatePairs,
			e.rigidContacts,
			e.rigidContactMeta,
			e.rigidIndirectArgs,
			...e.ringBufs
		]) t ? this.retireBuffer(n) : n.destroy();
	}
	dispose() {
		if (!this.disposed) {
			this.disposed = !0, this.destroyTopology(!1);
			for (let e of this.capturedAnchors) e.destroy();
			this.capturedAnchors.clear();
			for (let e of this.retiredBuffers) e.destroy();
			this.retiredBuffers = [];
			for (let e of [
				this.weightsBuf,
				this.uPredict,
				this.uJointAngles,
				this.uForces,
				this.uJoints,
				this.uSyncShapes,
				this.uPlaneContacts,
				this.uBroadphase,
				this.uNarrowphase,
				this.uContactsEval,
				this.uCoupling,
				this.uAttachments,
				this.uDatTruncate,
				this.uWake,
				this.uStepStart,
				this.uPre,
				this.uNn,
				this.uApply,
				this.uMimics,
				this.uFinalize,
				this.dummyColliderBuf,
				this.overflowStagingBuf
			]) e.destroy();
		}
	}
}, hn = 32, gn = 2048, _n = 32768, vn = 65535, yn = 28, bn = 80, xn = 32, Sn = 48, Cn = 32, wn = 524288, Tn = 4194304, En = /* @__PURE__ */ new Uint32Array(2), Dn = class e {
	device;
	precision;
	initialScale;
	core;
	_clothPipelines = null;
	_tetPipelines = null;
	_selfContactPipelines = null;
	_triMeshPipelines = null;
	_analyticSurfacePipelines = null;
	_skinningPipelines = null;
	_telemetryPipelines = null;
	_animatedBodyPipelines = null;
	weightsBuf;
	weightsFp32Buf;
	res = null;
	hasInitialSnapshot = !1;
	hasValidBodyAabbs = !1;
	topologyEpoch = 0;
	triMeshes = [];
	rigid = null;
	standaloneColliders = null;
	standaloneCollidersCap = 0;
	uploadArena;
	uploadArenaSize = wn;
	uploadArenaOffset = 0;
	lastUploadEncoder = null;
	stepUniformsSynced = !1;
	lastStepUniformKey = /* @__PURE__ */ new Float64Array(29);
	retiredBuffers = [];
	encodeRetiredCurr = [];
	encodeRetiredPrev = [];
	lastEncodeRetiredEncoder = null;
	overflowStagingBuf;
	overflowPollInFlight = !1;
	observedMaxSpeed = 0;
	readbackStagingBuf = null;
	readbackStagingSize = 0;
	readbackStagingBusy = !1;
	diagStagingBuf = null;
	diagStagingSize = 0;
	diagStagingBusy = !1;
	telemetryStagingBuf = null;
	telemetryStagingSize = 0;
	telemetryStagingBusy = !1;
	sleepPollBuf = null;
	sleepPollSize = 0;
	sleepPollInFlight = !1;
	sleepSpeedsScratch = /* @__PURE__ */ new Float32Array();
	sleepWokeScratch = /* @__PURE__ */ new Uint8Array();
	bodyAabbsStagingBuf = null;
	bodyAabbsStagingSize = 0;
	bodyAabbsPollInFlight = !1;
	bodyAabbsOutScratch = /* @__PURE__ */ new Float32Array();
	bodyAabbsValidScratch = /* @__PURE__ */ new Uint8Array();
	bodyAabbsMetaScratch = {
		numBodies: 0,
		bodyIds: [],
		topologyEpoch: 0
	};
	disposed = !1;
	_u32Scratch = /* @__PURE__ */ new Uint32Array(24);
	_f32Scratch = new Float32Array(this._u32Scratch.buffer);
	_tmUniformScratch = /* @__PURE__ */ new ArrayBuffer(96);
	_tmUniformF32 = new Float32Array(this._tmUniformScratch);
	_tmUniformU32 = new Uint32Array(this._tmUniformScratch);
	_rigidStepUniforms = {
		dt: 1 / 300,
		gravity: [
			0,
			-9.81,
			0
		],
		initMode: 0,
		frictionEps: .01,
		bodyContactRadius: .002,
		bodyContactStiffness: 1e3,
		datGamma: .85,
		sleepSpeedThreshold: .01
	};
	constructor(e, t, n, r) {
		this.device = e, this.precision = n, this.initialScale = t.initialScale, this.core = r, this.uploadArena = e.createBuffer({
			label: "nedo-upload-arena",
			size: this.uploadArenaSize,
			usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
		}), this.overflowStagingBuf = e.createBuffer({
			label: "nedo-overflow-monitor",
			size: 32,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		});
		let i = K(t.fp32);
		if (this.weightsFp32Buf = J(e, "nedo-weights-fp32", i), n === "f16") {
			let n = ae(t.fp32);
			this.weightsBuf = J(e, "nedo-weights-f16", n);
		} else this.weightsBuf = this.weightsFp32Buf;
	}
	static async create(t, n, r, i) {
		let a = i === "all" ? [
			"cloth",
			"tet",
			"selfContact",
			"trimesh",
			"skinning",
			"telemetry",
			"analyticSurface",
			"animatedBody",
			"rigid"
		] : i ?? [], [o] = await Promise.all([Gt(t, r), a.length > 0 ? dn(t, a, r) : Promise.resolve()]);
		return new e(t, n, r, o);
	}
	async warmPipelines(e) {
		let t = !e || e === "all" ? [
			"cloth",
			"tet",
			"selfContact",
			"trimesh",
			"skinning",
			"telemetry",
			"analyticSurface",
			"animatedBody",
			"rigid"
		] : e;
		await dn(this.device, t, this.precision);
	}
	getClothP() {
		return this._clothPipelines ||= Jt(this.device), this._clothPipelines;
	}
	getTetP() {
		return this._tetPipelines ||= Xt(this.device), this._tetPipelines;
	}
	getSelfP() {
		return this._selfContactPipelines ||= Qt(this.device), this._selfContactPipelines;
	}
	getTriMeshP() {
		return this._triMeshPipelines ||= en(this.device), this._triMeshPipelines;
	}
	getSkinP() {
		return this._skinningPipelines ||= nn(this.device), this._skinningPipelines;
	}
	getTelemetryP() {
		return this._telemetryPipelines ||= an(this.device), this._telemetryPipelines;
	}
	getAnimBodyP() {
		return this._animatedBodyPipelines ||= sn(this.device), this._animatedBodyPipelines;
	}
	getMaxPairCapacity() {
		let e = Math.floor(this.device.limits.maxStorageBufferBindingSize / 8);
		return Math.max(1, Math.min(Tn, e));
	}
	retireBuffer(e) {
		if (this.retiredBuffers.push(e), this.retiredBuffers.length >= 8) {
			let e = this.retiredBuffers;
			this.retiredBuffers = [], this.device.queue.onSubmittedWorkDone().then(() => {
				for (let t of e) t.destroy();
			});
		}
	}
	retireEncodeBuffer(e, t) {
		t && t !== this.lastEncodeRetiredEncoder && this.advanceEncodeRetirementGeneration(t), this.encodeRetiredCurr.push(e);
	}
	advanceEncodeRetirementGeneration(e) {
		if (e !== this.lastEncodeRetiredEncoder) {
			if (this.encodeRetiredPrev.length > 0) {
				let e = this.encodeRetiredPrev;
				this.encodeRetiredPrev = [], this.device.queue.onSubmittedWorkDone().then(() => {
					for (let t of e) t.destroy();
				});
			}
			this.encodeRetiredCurr.length > 0 && (this.encodeRetiredPrev = this.encodeRetiredCurr, this.encodeRetiredCurr = []), this.lastEncodeRetiredEncoder = e;
		}
	}
	stageCopy(e, t, n, r, i = r.byteLength) {
		if (i <= 0) return;
		let a = i + 15 & -16;
		if (e !== this.lastUploadEncoder && (this.lastUploadEncoder = e, this.advanceEncodeRetirementGeneration(e), (this.uploadArenaOffset >= this.uploadArenaSize >>> 1 || this.uploadArenaOffset + a > this.uploadArenaSize) && (this.uploadArenaOffset = 0)), this.uploadArenaOffset + a > this.uploadArenaSize) {
			let t = this.uploadArenaSize * 2;
			for (; t < a * 2;) t *= 2;
			this.retireEncodeBuffer(this.uploadArena, e), this.uploadArenaSize = t, this.uploadArena = this.device.createBuffer({
				label: "nedo-upload-arena",
				size: this.uploadArenaSize,
				usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
			}), this.uploadArenaOffset = 0;
		}
		let o = this.uploadArenaOffset;
		this.uploadArenaOffset += a, this.device.queue.writeBuffer(this.uploadArena, o, r.buffer, r.byteOffset, i), e.copyBufferToBuffer(this.uploadArena, o, t, n, i);
	}
	get hasTopology() {
		return this.res !== null;
	}
	get packedPosBuffer() {
		return this.res?.packedPos ?? null;
	}
	get packedNormBuffer() {
		return this.res?.packedNormU32 ?? null;
	}
	get posMassBuffer() {
		return this.res?.posMass ?? null;
	}
	get tetsBuffer() {
		return this.res?.tets ?? null;
	}
	get velCurrBuffer() {
		return this.res?.velCurr ?? null;
	}
	get tetDataBuffer() {
		return this.res?.tetData ?? null;
	}
	get skinPipeline() {
		return this.getSkinP().pSkinVisual;
	}
	get skinNormalsBindGroupLayout() {
		return this.getSkinP().bglSkinNormals;
	}
	get skinNormalPipelines() {
		let e = this.getSkinP();
		return {
			zero: e.pSkinNormZero,
			accum: e.pSkinNormAccum,
			normalize: e.pSkinNormNormalize
		};
	}
	getPositionBufferSlice(e, t) {
		if (!this.res) throw Error("World topology not initialized yet.");
		return {
			buffer: this.res.packedPos,
			byteOffset: e * 12,
			byteLength: t * 12,
			stride: 12,
			vertexCount: t
		};
	}
	getNormalBufferSlice(e, t) {
		if (!this.res) throw Error("World topology not initialized yet.");
		return {
			buffer: this.res.packedNormU32,
			byteOffset: e * 12,
			byteLength: t * 12,
			stride: 12,
			vertexCount: t
		};
	}
	rebuildTopology(e, t = 65536, n = 131072, r, i) {
		this.stepUniformsSynced = !1, this.hasValidBodyAabbs = !1, this.topologyEpoch = this.topologyEpoch + 1 >>> 0;
		let a = this.res, o = this.getMaxPairCapacity();
		t = Math.max(1, Math.min(t, o)), n = Math.max(1, Math.min(n, o));
		let s = this.device, c = [], l = (e) => (c.push(e), e), u = (e, t) => l(s.createBuffer({
			label: e,
			size: oe(t),
			usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
		})), d = (e, t, n = 0) => l(G(s, e, t, n)), f = (e, t, n = 0) => l(J(s, e, t, n)), p = Math.max(1, e.numVerts), m = Math.max(1, e.numGroups), h = f("posMass", e.posMass), g = f("velCurr", e.velCurr), _ = f("velPrev", e.velPrev), v = d("inertial", p * 16), y = f("candPin", e.candPin), b = f("pinTargets", e.pinTargets), x = f("extForce", e.extForce), S = f("vertProps", e.vertProps), C = f("bodyParams", e.bodyParams.length ? e.bodyParams : /* @__PURE__ */ new Float32Array(4)), w = Math.max(0, Math.floor(e.bodyRanges.length / 4)), T = [];
		for (let t = 0; t < w; t++) T.push(e.bodyRanges[t * 4 + 2]);
		let E = f("bodyRanges", e.bodyRanges.length ? e.bodyRanges : /* @__PURE__ */ new Uint32Array(4)), D = d("bodyAabbs", Math.max(1, w) * 32), O = d("bodyCull", Math.max(1, w) * 128 * 4), k = d("wakeSticky", Math.max(1, w) * 4), A = u("uBroadphase", 32), j = d("telemetryOut", Math.max(1, w) * 80), M = u("uTelemetry", 16), N = d("gradBuf", p * 16), P = d("rawGrad", p * 16), F = d("histGrad", p * 16), I = d("histUpd", p * 16), L = d("h0AndV", this.precision === "f16" ? p * 96 * 2 * 2 : p * 96 * 2 * 4), R = d("direction", p * 16), z = d("proposed", p * 16), B = d("groupStats", m * 16), V = new Float32Array(m * 4), H = Math.log(this.initialScale);
		for (let e = 0; e < m; e++) V[e * 4] = H, V[e * 4 + 1] = H, V[e * 4 + 2] = H, V[e * 4 + 3] = 1;
		let U = f("groupState", V), W = f("groupRanges", e.groupRanges.length ? e.groupRanges : /* @__PURE__ */ new Uint32Array(4)), te = d("poolBuckets", m * hn * 96 * 4), ne = ee(e.graphEdges, e.numVerts), re = f("graphRowPtr", ne.rowPtr), K = f("graphColIdx", ne.colIndices.length ? ne.colIndices : /* @__PURE__ */ new Uint32Array(1)), q = f("clothFaces", e.clothFaces.length ? e.clothFaces : /* @__PURE__ */ new Uint32Array(4)), ae = f("clothDmInv", e.clothDmInv.length ? e.clothDmInv : /* @__PURE__ */ new Float32Array(4)), se = f("clothMat", e.clothMat.length ? e.clothMat : /* @__PURE__ */ new Float32Array(4)), ce = d("faceCornerGrad", Math.max(1, e.numClothFaces * 3) * 16), le = new Uint32Array(e.numClothFaces * 3);
		for (let t = 0; t < e.numClothFaces; t++) le[t * 3] = e.clothFaces[t * 4], le[t * 3 + 1] = e.clothFaces[t * 4 + 1], le[t * 3 + 2] = e.clothFaces[t * 4 + 2];
		let ue = ie(le, 3, e.numVerts), de = f("v2fRowPtr", ue.rowPtr), fe = f("v2fColIdx", ue.colIndices.length ? ue.colIndices : /* @__PURE__ */ new Uint32Array(1)), me = f("hinges", e.hinges.length ? e.hinges : /* @__PURE__ */ new Uint32Array(4)), he = f("hingeMat", e.hingeMat.length ? e.hingeMat : /* @__PURE__ */ new Float32Array(4)), ge = d("hingeCornerGrad", Math.max(1, e.numHinges * 4) * 16), Y = ie(e.hinges, 4, e.numVerts), X = f("v2hRowPtr", Y.rowPtr), _e = f("v2hColIdx", Y.colIndices.length ? Y.colIndices : /* @__PURE__ */ new Uint32Array(1)), ve = f("tets", e.tets.length ? e.tets : /* @__PURE__ */ new Uint32Array(4)), ye = f("tetData", e.tetData.length ? e.tetData : /* @__PURE__ */ new Float32Array(12)), be = d("tetCornerGrad", Math.max(1, e.numTets * 4) * 16), xe = ie(e.tets, 4, e.numVerts), Se = f("v2tRowPtr", xe.rowPtr), Ce = f("v2tColIdx", xe.colIndices.length ? xe.colIndices : /* @__PURE__ */ new Uint32Array(1)), we = f("surfFaces", e.surfFaces.length ? e.surfFaces : /* @__PURE__ */ new Uint32Array(4)), Te = f("surfEdges", e.surfEdges.length ? e.surfEdges : /* @__PURE__ */ new Uint32Array(2)), Ee, De, Oe, ke, Ae = e.restExclusionRadius ?? 0, je = !!(e.vertexRestExclusionRadius && e.vertexRestExclusionRadius.length > 0), Me = !!(e.stitches && e.stitches.length > 0);
		if (e.filterRings <= 1 && Ae <= 0 && !je && !Me) Ee = f("vtFilterRowPtr", new Uint32Array(e.numVerts + 1)), De = f("vtFilterColIdx", /* @__PURE__ */ new Uint32Array(1)), Oe = f("eeFilterRowPtr", new Uint32Array(e.numSurfEdges + 1)), ke = f("eeFilterColIdx", /* @__PURE__ */ new Uint32Array(1));
		else {
			let t = new Uint32Array(e.numSurfFaces * 3);
			for (let n = 0; n < e.numSurfFaces; n++) t[n * 3] = e.surfFaces[n * 4], t[n * 3 + 1] = e.surfFaces[n * 4 + 1], t[n * 3 + 2] = e.surfFaces[n * 4 + 2];
			let n = pe(t, e.surfEdges, e.numVerts, e.filterRings, e.restPositions, Ae, e.edgeEps ?? 1e-5, e.stitches, e.vertexRestExclusionRadius, e.vertBodyIds);
			Ee = f("vtFilterRowPtr", n.vtExcluded.rowPtr), De = f("vtFilterColIdx", n.vtExcluded.colIndices.length ? n.vtExcluded.colIndices : /* @__PURE__ */ new Uint32Array(1)), Oe = f("eeFilterRowPtr", n.eeExcluded.rowPtr), ke = f("eeFilterColIdx", n.eeExcluded.colIndices.length ? n.eeExcluded.colIndices : /* @__PURE__ */ new Uint32Array(1));
		}
		let Ne = Math.max(1, e.numSurfFaces), Pe = Math.max(1, e.numSurfEdges), Fe = Math.max(e.numSurfFaces, e.numSurfEdges) <= 2048, Ie = Fe ? gn : _n, Le = Fe ? 15 : 31, Re = Fe ? 4 : 5, ze = Fe ? 8 : 10, Be = Fe ? 6 : 29, Ve = d("faceCenters", Ne * 32), He = d("faceOrder", Ne * 8 * 32), Ue = d("faceHashMeta", 272), We = d("edgeCenters", Pe * 32), Ge = d("edgeOrder", Pe * 8 * 32), Ke = d("edgeHashMeta", 272), qe = d("hashCounts", Ie * 2 * 4), Je = d("hashOffsets", ((Ie + 3) * 2 + Math.max(1, w) * 2) * 4), Ye = d("hashBlockSums", 1024), Xe = d("vtPairsRaw", t * 8), Ze = d("eePairsRaw", n * 8), Qe = d("vtPairs", t * 8), $e = d("eePairs", n * 8), et = /* @__PURE__ */ new Uint32Array(96);
		et[78] = 0x3f800000, et[80] = 0xffffffff, et[81] = 0xffffffff, et[82] = 0xffffffff, et[87] = 0x3f800000;
		let tt = f("counters", et), nt = d("indirectArgs", 256, GPUBufferUsage.INDIRECT), rt = new Uint32Array([
			0,
			1,
			1,
			0
		]), it = f("finalizeGateArgs", rt, GPUBufferUsage.INDIRECT), at = f("ctrlIndirectArgs", rt, GPUBufferUsage.INDIRECT), ot = d("dispBuf", p * 16), st = d("fractionsU32", p * 4), ct = f("refPos", e.posMass), lt = /* @__PURE__ */ new Uint32Array(16);
		lt[4] = 0xffffffff, lt[5] = 0xffffffff, lt[6] = 0xffffffff, lt[10] = 0x3f800000;
		let ut = f("refreshFlag", lt), dt = d("analyticColliders", 1792), ft = d("springsBuf", 5120), pt = d("stitchesBuf", 2048), mt = !!e.hasAnimatedBodies, ht = mt ? f("animPrevTarget", e.animPrevTarget ?? e.posMass) : null, gt = mt ? f("animNextTarget", e.animNextTarget ?? e.posMass) : null, _t = u("uAnimPredict", 16), vt = u("uAnimRest", 16), yt = u("uAnimLap", 16), bt = u("uSurfAtt", 16), xt = u("uVertexPatch", 32), St = d("vertexPatchOps", 256 * Cn), Ct = d("packedPos", p * 12, GPUBufferUsage.VERTEX), wt = d("packedNormU32", p * 12, GPUBufferUsage.VERTEX), Tt = d("diagU32", 16), Et = u("uPredict", 48), Dt = u("uClothStretch", 16), Ot = u("uClothBend", 16), kt = u("uTet", 16), At = u("uVertexBase", 48), jt = u("uGather", 16), Mt = u("uConstraints", 16), Nt = u("uContactEval", 32), Pt = u("uNnReduce", 16), Ft = u("uNnStage", 32), It = u("uPropose", 16), Lt = u("uScan", 16), Rt = u("uHashFace", 32), zt = u("uHashEdge", 32), Bt = u("uQueryVt", 48), Vt = u("uQueryEe", 48), Ht = u("uDatInitPredict", 32), Ut = u("uDatInitIter", 32), Wt = u("uDatPair", 16), Z = u("uDatPinSweepRetry", 32), Q = u("uDatPinSweepFinal", 32), $ = u("uDatTet", 16), Gt = u("uDatCommitIter", 16), Kt = u("uDatCommitInit", 16), qt = u("uDatCommitRetry", 16), Jt = u("uIndirectForce", 48), Yt = u("uIndirectCond", 48), Xt = u("uUtilHashCells", 16), Zt = u("uUtilVerts", 16), Qt = u("uExport", 16), $t = u("uExportForce", 16), en = u("uSurfCull", 16), tn = u("uBucketCompact", 16), nn = u("uDriftCutoff", 32), rn = Math.max(32768, e.numSurfFaces * 8), an = (e, t) => {
			let n = new Uint32Array(t);
			s.queue.writeBuffer(e, 0, n);
		};
		an(Dt, [
			e.numClothFaces,
			0,
			0,
			0
		]), an(Ot, [
			e.numHinges,
			0,
			0,
			0
		]), an(kt, [
			e.numTets,
			0,
			0,
			0
		]), an(jt, [
			e.numVerts,
			0,
			0,
			0
		]), an(Pt, [
			e.numVerts,
			e.numGroups,
			0,
			0
		]);
		let on = Math.ceil(e.numVerts / 32), sn = Math.min(on, vn);
		{
			let t = /* @__PURE__ */ new ArrayBuffer(32), n = new Uint32Array(t), r = new Float32Array(t);
			n[0] = e.numVerts, n[1] = e.numGroups, n[2] = sn, n[3] = hn, r[4] = 2, s.queue.writeBuffer(Ft, 0, t);
		}
		an(It, [
			e.numVerts,
			0,
			0,
			0
		]), an(Lt, [
			Ie,
			Ie + 3,
			Ie / 256,
			0
		]), an(Xt, [
			Ie * 2,
			0,
			0,
			0
		]), an(Zt, [
			e.numVerts,
			0,
			0,
			0
		]), an(Qt, [
			e.numVerts,
			e.numSurfFaces,
			e.numTets,
			0
		]), an($t, [
			e.numVerts,
			e.numSurfFaces,
			e.numTets,
			1
		]), an(vt, [
			e.numClothFaces,
			0,
			0,
			0
		]), an(yt, [
			e.numSurfEdges,
			0,
			0,
			0
		]), an(bt, [
			0,
			0,
			0,
			0
		]);
		let cn = (e, t) => s.createBindGroup({
			layout: e.getBindGroupLayout(0),
			entries: t.map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		}), ln = (e, t) => s.createBindGroup({
			layout: e,
			entries: t.map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		}), un = this.core, dn = ln(un.bglPredict, [
			Et,
			h,
			g,
			_,
			v,
			y,
			b,
			S,
			z
		]), fn = null, pn = null;
		if (e.numClothFaces > 0 || e.numHinges > 0) {
			let e = this.getClothP();
			fn = cn(e.pClothStretch, [
				Dt,
				y,
				h,
				q,
				ae,
				se,
				C,
				ce
			]), pn = cn(e.pClothBend, [
				Ot,
				y,
				me,
				he,
				ge
			]);
		}
		let mn = null, yn = null;
		if (e.numTets > 0) {
			let e = this.getTetP();
			mn = cn(e.pTetSnh, [
				kt,
				y,
				h,
				ve,
				ye,
				C,
				be
			]), yn = cn(e.pDatTet, [
				$,
				y,
				ot,
				ve,
				ye,
				st
			]);
		}
		let bn = cn(un.pVertexBase, [
			At,
			h,
			y,
			v,
			x,
			S,
			dt,
			N,
			O
		]), xn = ln(un.bglGather, [
			jt,
			de,
			fe,
			ce,
			de,
			fe,
			ce,
			N,
			y
		]), Sn = ln(un.bglGather, [
			jt,
			X,
			_e,
			ge,
			X,
			_e,
			ge,
			N,
			y
		]), wn = ln(un.bglGather, [
			jt,
			de,
			fe,
			ce,
			X,
			_e,
			ge,
			N,
			y
		]), Tn = ln(un.bglGather, [
			jt,
			Se,
			Ce,
			be,
			Se,
			Ce,
			be,
			N,
			y
		]), En = cn(un.pConstraints, [
			Mt,
			y,
			h,
			ft,
			pt,
			N
		]), Dn = ln(un.bglNnReduce, [
			Pt,
			N,
			y,
			P,
			B,
			U,
			W
		]), On = cn(un.pNnEncode, [
			Ft,
			P,
			F,
			I,
			y,
			U,
			this.weightsBuf,
			L
		]), kn = cn(un.pNnUpdate, [
			Ft,
			L,
			re,
			K,
			y,
			this.weightsBuf,
			R,
			te
		]), An = cn(un.pNnScaleHead, [
			Ft,
			te,
			B,
			this.weightsFp32Buf,
			U
		]), jn = cn(un.pNnProposeCommitNoDat, [
			It,
			y,
			R,
			U,
			b,
			P,
			F,
			I
		]), Mn = cn(un.pNnProposeDatInit, [
			Ut,
			y,
			R,
			U,
			b,
			dt,
			ot,
			st,
			O
		]), Nn = cn(un.pDatInit, [
			Ht,
			y,
			z,
			dt,
			ot,
			st,
			O
		]), Pn = cn(un.pDatInit, [
			Ut,
			y,
			z,
			dt,
			ot,
			st,
			O
		]), Fn = ln(un.bglDatCommit, [
			Gt,
			ct,
			y,
			ot,
			st,
			P,
			F,
			I,
			ut
		]), In = ln(un.bglDatCommit, [
			Kt,
			ct,
			y,
			ot,
			st,
			P,
			F,
			I,
			ut
		]), Ln = ln(un.bglDatCommit, [
			qt,
			ct,
			y,
			ot,
			st,
			P,
			F,
			I,
			ut
		]), Rn = ln(un.bglExport, [
			Qt,
			h,
			g,
			we,
			ve,
			Ct,
			wt,
			Tt,
			y
		]), zn = ln(un.bglExport, [
			$t,
			h,
			g,
			we,
			ve,
			Ct,
			wt,
			Tt,
			y
		]), Bn = ln(un.bglVertexPatch, [
			xt,
			St,
			h,
			g,
			y,
			b
		]), Vn = cn(un.pReduceBodyAabbs, [
			A,
			E,
			h,
			g,
			y,
			D,
			ut,
			b,
			gt ?? h
		]), Hn = cn(un.pCullBodyBroadphase, [
			A,
			D,
			dt,
			O,
			Je,
			ut,
			k
		]), Un = cn(un.pApplyBroadphaseWake, [
			A,
			k,
			y
		]), Wn = cn(un.pWakeNeighbors, [
			A,
			D,
			k
		]);
		this.res = {
			numVerts: e.numVerts,
			numGroups: e.numGroups,
			numClothFaces: e.numClothFaces,
			numHinges: e.numHinges,
			numTets: e.numTets,
			numSurfFaces: e.numSurfFaces,
			numSurfEdges: e.numSurfEdges,
			numBodies: w,
			bodyIds: T,
			maxGroupSpan: e.maxGroupSpan,
			nnWgStride: sn,
			vtCap: t,
			eeCap: n,
			posMass: h,
			velCurr: g,
			velPrev: _,
			inertial: v,
			candPin: y,
			pinTargets: b,
			extForce: x,
			vertProps: S,
			bodyParams: C,
			bodyRanges: E,
			bodyAabbs: D,
			bodyCull: O,
			wakeSticky: k,
			uBroadphase: A,
			telemetryOut: j,
			uTelemetry: M,
			bgTelemetry: null,
			gradBuf: N,
			rawGrad: P,
			histGrad: F,
			histUpd: I,
			h0AndV: L,
			direction: R,
			proposed: z,
			groupStats: B,
			groupState: U,
			groupRanges: W,
			poolBuckets: te,
			graphRowPtr: re,
			graphColIdx: K,
			clothFaces: q,
			clothDmInv: ae,
			clothMat: se,
			faceCornerGrad: ce,
			v2fRowPtr: de,
			v2fColIdx: fe,
			hinges: me,
			hingeMat: he,
			hingeCornerGrad: ge,
			v2hRowPtr: X,
			v2hColIdx: _e,
			tets: ve,
			tetData: ye,
			tetCornerGrad: be,
			v2tRowPtr: Se,
			v2tColIdx: Ce,
			surfFaces: we,
			surfEdges: Te,
			vtFilterRowPtr: Ee,
			vtFilterColIdx: De,
			eeFilterRowPtr: Oe,
			eeFilterColIdx: ke,
			hashCells: Ie,
			hashMaskXY: Le,
			hashShiftY: Re,
			hashShiftZ: ze,
			hashModZ: Be,
			smallScan: Fe,
			faceCenters: Ve,
			faceOrder: He,
			faceHashMeta: Ue,
			edgeCenters: We,
			edgeOrder: Ge,
			edgeHashMeta: Ke,
			hashCounts: qe,
			hashOffsets: Je,
			hashBlockSums: Ye,
			vtPairsRaw: Xe,
			eePairsRaw: Ze,
			vtPairs: Qe,
			eePairs: $e,
			counters: tt,
			indirectArgs: nt,
			finalizeGateArgs: it,
			ctrlIndirectArgs: at,
			dispBuf: ot,
			fractionsU32: st,
			refPos: ct,
			refreshFlag: ut,
			surfDatCorr: null,
			pinDatCorr: null,
			surfColPairs: null,
			surfColIndirect: null,
			surfColCap: rn,
			analyticColliders: dt,
			analyticCapacity: 16,
			springsBuf: ft,
			springsCapacity: 64,
			stitchesBuf: pt,
			stitchesCapacity: 64,
			hasAnimatedBodies: mt,
			animPrevTarget: ht,
			animNextTarget: gt,
			surfAttBuf: null,
			surfAttCapacity: 0,
			uAnimPredict: _t,
			uAnimRest: vt,
			uAnimLap: yt,
			uSurfAtt: bt,
			bgAnimPredict: null,
			bgAnimRest: null,
			bgAnimLap: null,
			bgSurfAtt: null,
			uVertexPatch: xt,
			vertexPatchOps: St,
			vertexPatchCapacity: 256,
			packedPos: Ct,
			packedNormU32: wt,
			diagU32: Tt,
			uPredict: Et,
			uClothStretch: Dt,
			uClothBend: Ot,
			uTet: kt,
			uVertexBase: At,
			uGather: jt,
			uConstraints: Mt,
			uContactEval: Nt,
			uNnReduce: Pt,
			uNnStage: Ft,
			uPropose: It,
			uScan: Lt,
			uHashFace: Rt,
			uHashEdge: zt,
			uQueryVt: Bt,
			uQueryEe: Vt,
			uDatInitPredict: Ht,
			uDatInitIter: Ut,
			uDatPair: Wt,
			uDatPinSweepRetry: Z,
			uDatPinSweepFinal: Q,
			uDatTet: $,
			uDatCommitIter: Gt,
			uDatCommitInit: Kt,
			uDatCommitRetry: qt,
			uIndirectForce: Jt,
			uIndirectCond: Yt,
			uUtilHashCells: Xt,
			uUtilVerts: Zt,
			uExport: Qt,
			uExportForce: $t,
			uSurfCull: en,
			uBucketCompact: tn,
			uDriftCutoff: nn,
			bgPredict: dn,
			bgClothStretch: fn,
			bgClothBend: pn,
			bgTet: mn,
			bgVertexBase: bn,
			bgGatherFace: xn,
			bgGatherHinge: Sn,
			bgGatherClothPair: wn,
			bgGatherTet: Tn,
			bgConstraints: En,
			bgContactVt: null,
			bgContactEe: null,
			bgNnReduce: Dn,
			bgNnEncode: On,
			bgNnUpdate: kn,
			bgNnFinish: An,
			bgNnProposeCommitNoDat: jn,
			bgNnProposeDatInit: Mn,
			bgHashFace: null,
			bgHashEdge: null,
			bgScan: null,
			bgQueryVt: null,
			bgQueryEe: null,
			bgDatInitPredict: Nn,
			bgDatInitIter: Pn,
			bgDatTet: yn,
			bgDatVt: null,
			bgDatEe: null,
			bgDatPinSweepVtRetry: null,
			bgDatPinSweepEeRetry: null,
			bgDatPinSweepVtFinal: null,
			bgDatPinSweepEeFinal: null,
			bgDatCommitIter: Fn,
			bgDatCommitInit: In,
			bgDatCommitRetry: Ln,
			bgIndirectForce: null,
			bgIndirectCond: null,
			bgIndirectFinalize: null,
			bgUtilZeroHash: null,
			bgUtilCopyRefPos: null,
			bgBucketCompact: null,
			bgDriftReduce: null,
			bgDriftFinalize: null,
			bgExport: Rn,
			bgExportForce: zn,
			bgVertexPatch: Bn,
			bgReduceBodyAabbs: Vn,
			bgCullBodyBroadphase: Hn,
			bgApplyBroadphaseWake: Un,
			bgWakeNeighbors: Wn,
			bgAnalyticSurfaceCull: null,
			bgAnalyticSurfaceGrad: null,
			bgDatAnalyticSurfacePredict: null,
			bgDatAnalyticSurfaceIter: null,
			selfContactBound: !1,
			allBuffers: c
		}, this.hasInitialSnapshot = !1, this.rebuildTriMeshBindGroups();
		let Gn = s.createCommandEncoder({ label: "nedo-topology-init" });
		if (a) {
			let e = 0;
			if (r) for (let t of r) {
				let n = t.vertexCount * 16;
				if (n <= 0) continue;
				let r = t.oldVertOffset * 16, i = t.newVertOffset * 16;
				Gn.copyBufferToBuffer(a.posMass, r, h, i, n), Gn.copyBufferToBuffer(a.velCurr, r, g, i, n), Gn.copyBufferToBuffer(a.velPrev, r, _, i, n), Gn.copyBufferToBuffer(a.candPin, r, y, i, n), Gn.copyBufferToBuffer(a.pinTargets, r, b, i, n), Gn.copyBufferToBuffer(a.histGrad, r, F, i, n), Gn.copyBufferToBuffer(a.histUpd, r, I, i, n), Gn.copyBufferToBuffer(a.refPos, r, ct, i, n), ht && gt && a.animPrevTarget && a.animNextTarget && (Gn.copyBufferToBuffer(a.animPrevTarget, r, ht, i, n), Gn.copyBufferToBuffer(a.animNextTarget, r, gt, i, n)), t.updatedFlags && (e += t.vertexCount);
			}
			if (i) for (let e of i) Gn.copyBufferToBuffer(a.groupState, e.oldGroup * 16, U, e.newGroup * 16, 16);
			if (e > 0 && r) {
				let t = new Uint32Array(e * 8), n = 0;
				for (let e of r) if (e.updatedFlags) for (let r = 0; r < e.vertexCount; r++) {
					let i = n * 8;
					t[i] = 5, t[i + 1] = e.newVertOffset + r, t[i + 2] = e.updatedFlags[r], t[i + 3] = 0, n++;
				}
				this.encodeVertexPatches(Gn, t, e);
			}
		}
		if (this.encodeRenderExport(Gn, !0), s.queue.submit([Gn.finish()]), a) for (let e of a.allBuffers) this.retireBuffer(e);
	}
	addTriMeshCollider(e, t, n, r, i, a, o = 0xffffffff) {
		let s = this.device, c = J(s, `trimesh-${e}-bvh`, t.nodes), l = J(s, `trimesh-${e}-verts`, t.vertPosNorm), u = J(s, `trimesh-${e}-tris`, t.orderedTris), d = s.createBuffer({
			label: `trimesh-${e}-uniform`,
			size: 96,
			usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
		}), f = {
			id: e,
			enabled: !0,
			friction: n,
			maxQueryDist: r,
			collisionFilter: o >>> 0,
			pos: [...i],
			prevPos: [...i],
			quat: [...a],
			prevQuat: [...a],
			nodesBuf: c,
			vertsBuf: l,
			trisBuf: u,
			uniformBuf: d,
			bindGroup: null
		};
		return this.triMeshes.push(f), this.rebuildTriMeshBindGroups(), f;
	}
	updateTriMeshBvh(e, t) {
		let n = this.device, r = e.nodesBuf, i = e.vertsBuf, a = e.trisBuf;
		e.nodesBuf = J(n, `trimesh-${e.id}-bvh`, t.nodes), e.vertsBuf = J(n, `trimesh-${e.id}-verts`, t.vertPosNorm), e.trisBuf = J(n, `trimesh-${e.id}-tris`, t.orderedTris), this.rebuildTriMeshBindGroups(), this.retireBuffer(r), this.retireBuffer(i), this.retireBuffer(a);
	}
	removeTriMeshCollider(e) {
		let t = this.triMeshes.findIndex((t) => t.id === e);
		if (t >= 0) {
			let e = this.triMeshes[t];
			this.triMeshes.splice(t, 1), this.retireBuffer(e.nodesBuf), this.retireBuffer(e.vertsBuf), this.retireBuffer(e.trisBuf), this.retireBuffer(e.uniformBuf);
		}
	}
	ensureSelfContactBound(e) {
		let t = this.getSelfP();
		if (e.selfContactBound) return t;
		let n = this.device, r = (e, t) => n.createBindGroup({
			layout: e.getBindGroupLayout(0),
			entries: t.map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		}), i = (e, t) => n.createBindGroup({
			layout: e,
			entries: t.map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		});
		return e.bgContactVt = r(t.pContactVt, [
			e.uContactEval,
			e.candPin,
			e.posMass,
			e.vertProps,
			e.surfFaces,
			e.vtPairs,
			e.counters,
			e.gradBuf
		]), e.bgContactEe = r(t.pContactEe, [
			e.uContactEval,
			e.candPin,
			e.posMass,
			e.vertProps,
			e.surfEdges,
			e.eePairs,
			e.counters,
			e.gradBuf
		]), e.bgHashFace = i(t.bglHashBuild, [
			e.uHashFace,
			e.candPin,
			e.surfFaces,
			e.faceCenters,
			e.hashCounts,
			e.faceHashMeta,
			e.faceOrder,
			e.hashOffsets
		]), e.bgHashEdge = i(t.bglHashBuild, [
			e.uHashEdge,
			e.candPin,
			e.surfEdges,
			e.edgeCenters,
			e.hashCounts,
			e.edgeHashMeta,
			e.edgeOrder,
			e.hashOffsets
		]), e.bgScan = i(t.bglPrefixSum, [
			e.uScan,
			e.hashCounts,
			e.hashOffsets,
			e.hashBlockSums
		]), e.bgQueryVt = r(t.pQueryVt, [
			e.uQueryVt,
			e.candPin,
			e.surfFaces,
			e.hashOffsets,
			e.faceOrder,
			e.vtFilterRowPtr,
			e.vtFilterColIdx,
			e.vtPairsRaw,
			e.counters
		]), e.bgQueryEe = r(t.pQueryEe, [
			e.uQueryEe,
			e.candPin,
			e.surfEdges,
			e.hashOffsets,
			e.edgeOrder,
			e.eeFilterRowPtr,
			e.eeFilterColIdx,
			e.eePairsRaw,
			e.counters
		]), e.bgBucketCompact = i(t.bglBucketCompact, [
			e.uBucketCompact,
			e.vtPairsRaw,
			e.eePairsRaw,
			e.vtPairs,
			e.eePairs,
			e.counters
		]), e.bgDriftReduce = i(t.bglDriftReduce, [
			e.uDriftCutoff,
			e.candPin,
			e.refPos,
			e.dispBuf,
			e.counters
		]), e.bgDriftFinalize = i(t.bglDriftFinalize, [
			e.uDriftCutoff,
			e.counters,
			e.indirectArgs,
			e.refreshFlag
		]), e.pinDatCorr || (e.pinDatCorr = G(n, "pinDatCorr", Math.max(1, e.numVerts) * 6 * 4), e.allBuffers.push(e.pinDatCorr)), e.bgDatVt = r(t.pDatVt, [
			e.uDatPair,
			e.candPin,
			e.dispBuf,
			e.surfFaces,
			e.vtPairs,
			e.counters,
			e.fractionsU32
		]), e.bgDatEe = r(t.pDatEe, [
			e.uDatPair,
			e.candPin,
			e.dispBuf,
			e.surfEdges,
			e.eePairs,
			e.counters,
			e.fractionsU32
		]), e.bgDatPinSweepVtRetry = i(t.bglDatPinSweep, [
			e.uDatPinSweepRetry,
			e.candPin,
			e.dispBuf,
			e.surfFaces,
			e.vtPairs,
			e.counters,
			e.pinDatCorr,
			e.proposed
		]), e.bgDatPinSweepEeRetry = i(t.bglDatPinSweep, [
			e.uDatPinSweepRetry,
			e.candPin,
			e.dispBuf,
			e.surfEdges,
			e.eePairs,
			e.counters,
			e.pinDatCorr,
			e.proposed
		]), e.bgDatPinSweepVtFinal = i(t.bglDatPinSweep, [
			e.uDatPinSweepFinal,
			e.candPin,
			e.dispBuf,
			e.surfFaces,
			e.vtPairs,
			e.counters,
			e.pinDatCorr,
			e.proposed
		]), e.bgDatPinSweepEeFinal = i(t.bglDatPinSweep, [
			e.uDatPinSweepFinal,
			e.candPin,
			e.dispBuf,
			e.surfEdges,
			e.eePairs,
			e.counters,
			e.pinDatCorr,
			e.proposed
		]), e.bgIndirectForce = i(t.bglIndirectRefresh, [
			e.uIndirectForce,
			e.refreshFlag,
			e.counters,
			e.indirectArgs,
			e.faceHashMeta,
			e.edgeHashMeta,
			e.finalizeGateArgs,
			e.ctrlIndirectArgs
		]), e.bgIndirectCond = i(t.bglIndirectRefresh, [
			e.uIndirectCond,
			e.refreshFlag,
			e.counters,
			e.indirectArgs,
			e.faceHashMeta,
			e.edgeHashMeta,
			e.finalizeGateArgs,
			e.ctrlIndirectArgs
		]), e.bgIndirectFinalize = n.createBindGroup({
			layout: t.bglIndirectFinalize,
			entries: [
				{
					binding: 0,
					resource: { buffer: e.uIndirectCond }
				},
				{
					binding: 1,
					resource: { buffer: e.refreshFlag }
				},
				{
					binding: 2,
					resource: { buffer: e.counters }
				},
				{
					binding: 3,
					resource: { buffer: e.indirectArgs }
				},
				{
					binding: 7,
					resource: { buffer: e.ctrlIndirectArgs }
				}
			]
		}), e.bgUtilZeroHash = i(t.bglCondUtils, [
			e.uUtilHashCells,
			e.hashCounts,
			e.candPin,
			e.refPos
		]), e.bgUtilCopyRefPos = i(t.bglCondUtils, [
			e.uUtilVerts,
			e.hashCounts,
			e.candPin,
			e.refPos
		]), e.selfContactBound = !0, t;
	}
	rebuildTriMeshBindGroups() {
		if (!this.res || this.triMeshes.length === 0) return;
		let e = this.res, t = this.getTriMeshP();
		for (let n of this.triMeshes) n.bindGroup = this.device.createBindGroup({
			layout: t.pBvhTriMesh.getBindGroupLayout(0),
			entries: [
				{
					binding: 0,
					resource: { buffer: n.uniformBuf }
				},
				{
					binding: 1,
					resource: { buffer: e.posMass }
				},
				{
					binding: 2,
					resource: { buffer: e.candPin }
				},
				{
					binding: 3,
					resource: { buffer: e.vertProps }
				},
				{
					binding: 4,
					resource: { buffer: n.nodesBuf }
				},
				{
					binding: 5,
					resource: { buffer: n.vertsBuf }
				},
				{
					binding: 6,
					resource: { buffer: n.trisBuf }
				},
				{
					binding: 7,
					resource: { buffer: e.gradBuf }
				},
				{
					binding: 8,
					resource: { buffer: e.bodyCull }
				}
			]
		});
	}
	ensureVertexPatchCapacity(e, t) {
		let n = this.res;
		if (t <= n.vertexPatchCapacity) return;
		let r = n.vertexPatchCapacity * 2;
		for (; r < t;) r *= 2;
		let i = G(this.device, "vertexPatchOps", r * Cn), a = n.vertexPatchOps, o = n.allBuffers.indexOf(a);
		o >= 0 ? n.allBuffers[o] = i : n.allBuffers.push(i), this.retireEncodeBuffer(a, e), n.vertexPatchOps = i, n.vertexPatchCapacity = r, n.bgVertexPatch = this.device.createBindGroup({
			layout: this.core.bglVertexPatch,
			entries: [
				n.uVertexPatch,
				n.vertexPatchOps,
				n.posMass,
				n.velCurr,
				n.candPin,
				n.pinTargets
			].map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		});
	}
	encodeVertexPatches(e, t, n) {
		if (!this.res || n <= 0) return;
		let r = this.res;
		this.ensureVertexPatchCapacity(e, n), this.stageCopy(e, r.vertexPatchOps, 0, t, n * Cn);
		let i = this._u32Scratch, a = this._f32Scratch;
		i[0] = n, i[1] = 0, i[2] = 0, i[3] = 0, a[4] = 0, a[5] = 0, a[6] = 0, a[7] = 0, this.stageCopy(e, r.uVertexPatch, 0, i, 32);
		let o = e.beginComputePass({ label: "nedo-vertex-patch" });
		o.setPipeline(this.core.pApplyVertexPatches), o.setBindGroup(0, r.bgVertexPatch), o.dispatchWorkgroups(Math.ceil(n / 64)), o.end();
	}
	encodeRangeImpulse(e, t, n, r, i, a, o) {
		if (!this.res || n <= 0) return;
		let s = this.res, c = this._u32Scratch, l = this._f32Scratch;
		c[0] = n, c[1] = t, c[2] = +!!r, c[3] = 0, l[4] = i, l[5] = a, l[6] = o, l[7] = 0, this.stageCopy(e, s.uVertexPatch, 0, c, 32);
		let u = e.beginComputePass({ label: "nedo-range-impulse" });
		u.setPipeline(this.core.pApplyRangeImpulse), u.setBindGroup(0, s.bgVertexPatch), u.dispatchWorkgroups(Math.ceil(n / 64)), u.end();
	}
	encodeRangeFlags(e, t, n, r, i) {
		if (!this.res || n <= 0) return;
		let a = this.res, o = this._u32Scratch, s = this._f32Scratch;
		o[0] = n, o[1] = t, o[2] = r >>> 0, o[3] = i >>> 0, s[4] = 0, s[5] = 0, s[6] = 0, s[7] = 0, this.stageCopy(e, a.uVertexPatch, 0, o, 32);
		let c = e.beginComputePass({ label: "nedo-range-flags" });
		c.setPipeline(this.core.pApplyRangeFlags), c.setBindGroup(0, a.bgVertexPatch), c.dispatchWorkgroups(Math.ceil(n / 64)), c.end();
	}
	encodeRangeMassScale(e, t, n, r, i) {
		if (!this.res || n <= 0) return;
		let a = this.res, o = this._u32Scratch, s = this._f32Scratch;
		o[0] = n, o[1] = t, o[2] = +!!i, o[3] = 0, s[4] = r, s[5] = 0, s[6] = 0, s[7] = 0, this.stageCopy(e, a.uVertexPatch, 0, o, 32);
		let c = e.beginComputePass({ label: "nedo-range-mass-scale" });
		c.setPipeline(this.core.pApplyRangeMassScale), c.setBindGroup(0, a.bgVertexPatch), c.dispatchWorkgroups(Math.ceil(n / 64)), c.end();
	}
	invalidateContactSnapshot() {
		this.hasInitialSnapshot = !1;
	}
	encodeUploadExtForceRange(e, t, n, r) {
		!this.res || r <= 0 || this.stageCopy(e, this.res.extForce, t * 16, n, r * 16);
	}
	encodeUploadMaterialBuffers(e, t, n, r, i, a) {
		this.res && (t && t.byteLength && this.stageCopy(e, this.res.vertProps, 0, t, t.byteLength), n && n.byteLength && this.stageCopy(e, this.res.clothMat, 0, n, n.byteLength), r && r.byteLength && this.stageCopy(e, this.res.hingeMat, 0, r, r.byteLength), i && i.byteLength && this.stageCopy(e, this.res.tetData, 0, i, i.byteLength), a && a.byteLength && this.stageCopy(e, this.res.bodyParams, 0, a, a.byteLength));
	}
	encodeWakeNeighborsOfBody(e, t, n = .05) {
		let r = this.res;
		if (!r || r.numBodies < 2 || t < 0 || t >= r.numBodies) return;
		let i = this._u32Scratch, a = this._f32Scratch;
		i[0] = r.numBodies, i[1] = r.numVerts, i[2] = 0, i[3] = (r.hashCells + 3) * 2, a[4] = 0, a[5] = n, i[6] = 1, i[7] = t >>> 0, this.stageCopy(e, r.uBroadphase, 0, i, 32), this.stepUniformsSynced = !1;
		let o = e.beginComputePass({ label: "nedo-wake-neighbors" });
		o.setPipeline(this.core.pWakeNeighbors), o.setBindGroup(0, r.bgWakeNeighbors), o.dispatchWorkgroups(Math.ceil(r.numBodies / 64)), o.setPipeline(this.core.pApplyBroadphaseWake), o.setBindGroup(0, r.bgApplyBroadphaseWake), o.dispatchWorkgroups(Math.ceil(r.numVerts / 64)), o.end();
	}
	resetBodyState(e, t, n, r, i, a, o, s = -1, c = !1, l = .05, u) {
		if (!this.res) return;
		let d = this.res, f = this.device.queue, p = e * 16, m = new Float32Array(t * 4);
		f.writeBuffer(d.posMass, p, r.buffer, r.byteOffset, r.byteLength), f.writeBuffer(d.velCurr, p, i.buffer, i.byteOffset, i.byteLength), f.writeBuffer(d.velPrev, p, i.buffer, i.byteOffset, i.byteLength), f.writeBuffer(d.candPin, p, a.buffer, a.byteOffset, a.byteLength), f.writeBuffer(d.pinTargets, p, o.buffer, o.byteOffset, o.byteLength), f.writeBuffer(d.extForce, p, m), f.writeBuffer(d.histGrad, p, m), f.writeBuffer(d.histUpd, p, m), u && d.animPrevTarget && d.animNextTarget && (f.writeBuffer(d.animPrevTarget, p, u.buffer, u.byteOffset, u.byteLength), f.writeBuffer(d.animNextTarget, p, u.buffer, u.byteOffset, u.byteLength));
		let h = Math.log(this.initialScale), g = new Float32Array([
			h,
			h,
			h,
			1
		]);
		f.writeBuffer(d.groupState, n * 16, g), this.hasInitialSnapshot = !1;
		let _ = this.device.createCommandEncoder({ label: "nedo-reset-export" });
		c && s >= 0 && this.encodeWakeNeighborsOfBody(_, s, l), this.encodeRenderExport(_, !0), f.submit([_.finish()]);
	}
	initRigidPipeline(e) {
		return this.rigid ||= new mn(this.device, e, this.precision), this.rigid;
	}
	getRigidPipeline() {
		return this.rigid;
	}
	uploadRigidTopology(e, t = 0, n = 0, r, i) {
		if (!this.rigid) throw Error("Rigid GPU pipeline not initialized before uploading rigid topology.");
		this.rigid.uploadTopology(e, t, n, r, i);
	}
	encodeUploadRigidExtWrenches(e, t) {
		this.rigid?.encodeUploadExtWrenches(e, this.boundStageCopy, t);
	}
	boundStageCopy = (e, t, n, r, i) => {
		this.stageCopy(e, t, n, r, i);
	};
	schedulePostSubmitTasks() {
		if (this.rigid?.scheduleRingMap(), this.encodeRetiredCurr.length > 0 || this.encodeRetiredPrev.length > 0 || this.retiredBuffers.length > 0) {
			let e = [];
			for (let t = 0; t < this.encodeRetiredPrev.length; t++) e.push(this.encodeRetiredPrev[t]);
			for (let t = 0; t < this.encodeRetiredCurr.length; t++) e.push(this.encodeRetiredCurr[t]);
			for (let t = 0; t < this.retiredBuffers.length; t++) e.push(this.retiredBuffers[t]);
			this.encodeRetiredPrev = [], this.encodeRetiredCurr = [], this.retiredBuffers = [], this.lastEncodeRetiredEncoder = null, this.device.queue.onSubmittedWorkDone().then(() => {
				for (let t of e) t.destroy();
			});
		}
	}
	encodeUploadAnalyticColliders(e, t, n) {
		if (n !== 0) {
			if (this.res) {
				let r = this.res;
				if (n > r.analyticCapacity) {
					let t = Math.max(n, r.analyticCapacity * 2), i = G(this.device, "analyticColliders", t * yn * 4), a = r.analyticColliders, o = r.allBuffers.indexOf(a);
					o >= 0 ? r.allBuffers[o] = i : r.allBuffers.push(i), this.retireEncodeBuffer(a, e), r.analyticColliders = i, r.analyticCapacity = t, r.bgVertexBase = this.device.createBindGroup({
						layout: this.core.pVertexBase.getBindGroupLayout(0),
						entries: [
							r.uVertexBase,
							r.posMass,
							r.candPin,
							r.inertial,
							r.extForce,
							r.vertProps,
							r.analyticColliders,
							r.gradBuf,
							r.bodyCull
						].map((e, t) => ({
							binding: t,
							resource: { buffer: e }
						}))
					}), r.bgDatInitPredict = this.device.createBindGroup({
						layout: this.core.pDatInit.getBindGroupLayout(0),
						entries: [
							r.uDatInitPredict,
							r.candPin,
							r.proposed,
							r.analyticColliders,
							r.dispBuf,
							r.fractionsU32,
							r.bodyCull
						].map((e, t) => ({
							binding: t,
							resource: { buffer: e }
						}))
					}), r.bgDatInitIter = this.device.createBindGroup({
						layout: this.core.pDatInit.getBindGroupLayout(0),
						entries: [
							r.uDatInitIter,
							r.candPin,
							r.proposed,
							r.analyticColliders,
							r.dispBuf,
							r.fractionsU32,
							r.bodyCull
						].map((e, t) => ({
							binding: t,
							resource: { buffer: e }
						}))
					}), r.bgNnProposeDatInit = this.device.createBindGroup({
						layout: this.core.pNnProposeDatInit.getBindGroupLayout(0),
						entries: [
							r.uDatInitIter,
							r.candPin,
							r.direction,
							r.groupState,
							r.pinTargets,
							r.analyticColliders,
							r.dispBuf,
							r.fractionsU32,
							r.bodyCull
						].map((e, t) => ({
							binding: t,
							resource: { buffer: e }
						}))
					}), r.bgCullBodyBroadphase = this.device.createBindGroup({
						layout: this.core.pCullBodyBroadphase.getBindGroupLayout(0),
						entries: [
							r.uBroadphase,
							r.bodyAabbs,
							r.analyticColliders,
							r.bodyCull,
							r.hashOffsets,
							r.refreshFlag,
							r.wakeSticky
						].map((e, t) => ({
							binding: t,
							resource: { buffer: e }
						}))
					}), r.bgAnalyticSurfaceCull = null, r.bgAnalyticSurfaceGrad = null, r.bgDatAnalyticSurfacePredict = null, r.bgDatAnalyticSurfaceIter = null, r.bgTelemetry = null;
				}
				this.stageCopy(e, r.analyticColliders, 0, t, n * yn * 4);
			} else if (this.rigid) {
				if (!this.standaloneColliders || n > this.standaloneCollidersCap) {
					let t = Math.max(n, Math.max(8, this.standaloneCollidersCap * 2)), r = G(this.device, "rigidAnalyticColliders", t * yn * 4);
					this.standaloneColliders && this.retireEncodeBuffer(this.standaloneColliders, e), this.standaloneColliders = r, this.standaloneCollidersCap = t;
				}
				this.stageCopy(e, this.standaloneColliders, 0, t, n * yn * 4);
			}
		}
	}
	encodeUploadConstraints(e, t, n, r, i) {
		if (!this.res) return;
		let a = this.res, o = !1;
		if (n > a.springsCapacity) {
			let t = Math.max(n, a.springsCapacity * 2), r = G(this.device, "springsBuf", t * bn), i = a.springsBuf, s = a.allBuffers.indexOf(i);
			s >= 0 && (a.allBuffers[s] = r), this.retireEncodeBuffer(i, e), a.springsBuf = r, a.springsCapacity = t, o = !0;
		}
		if (i > a.stitchesCapacity) {
			let t = Math.max(i, a.stitchesCapacity * 2), n = G(this.device, "stitchesBuf", t * xn), r = a.stitchesBuf, s = a.allBuffers.indexOf(r);
			s >= 0 && (a.allBuffers[s] = n), this.retireEncodeBuffer(r, e), a.stitchesBuf = n, a.stitchesCapacity = t, o = !0;
		}
		o && (a.bgConstraints = this.device.createBindGroup({
			layout: this.core.pConstraints.getBindGroupLayout(0),
			entries: [
				a.uConstraints,
				a.candPin,
				a.posMass,
				a.springsBuf,
				a.stitchesBuf,
				a.gradBuf
			].map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		}), a.bgSurfAtt = null), n > 0 && this.stageCopy(e, a.springsBuf, 0, t, n * bn), i > 0 && this.stageCopy(e, a.stitchesBuf, 0, r, i * xn);
	}
	encodeUploadAnimatedTargets(e, t, n, r, i) {
		let a = this.res;
		if (!a || !a.animNextTarget || !a.animPrevTarget || r <= 0) return;
		let o = t * 16, s = r * 16;
		this.stageCopy(e, a.animNextTarget, o, n, s), i && this.stageCopy(e, a.animPrevTarget, o, n, s);
	}
	encodeUploadSurfaceAttachments(e, t, n) {
		let r = this.res;
		if (!(!r || n <= 0)) {
			if (!r.surfAttBuf || n > r.surfAttCapacity) {
				let t = Math.max(n, Math.max(64, r.surfAttCapacity * 2)), i = G(this.device, "surfAttBuf", t * Sn);
				if (r.surfAttBuf) {
					let t = r.allBuffers.indexOf(r.surfAttBuf);
					t >= 0 && (r.allBuffers[t] = i), this.retireEncodeBuffer(r.surfAttBuf, e);
				} else r.allBuffers.push(i);
				r.surfAttBuf = i, r.surfAttCapacity = t, r.bgSurfAtt = null;
			}
			this.stageCopy(e, r.surfAttBuf, 0, t, n * Sn);
		}
	}
	clearOverflowCounters() {
		this.res && this.device.queue.writeBuffer(this.res.counters, 8, En);
	}
	encodeOverflowCopyIfIdle(e) {
		if (this.disposed || this.overflowPollInFlight || !this.res) return null;
		let t = this.res;
		return this.overflowPollInFlight = !0, e.copyBufferToBuffer(t.counters, 0, this.overflowStagingBuf, 0, 16), e.copyBufferToBuffer(t.diagU32, 4, this.overflowStagingBuf, 16, 8), e.copyBufferToBuffer(t.refreshFlag, 8, this.overflowStagingBuf, 24, 4), {
			vtCap: t.vtCap,
			eeCap: t.eeCap
		};
	}
	finishOverflowPollAsync(e, t) {
		this.overflowStagingBuf.mapAsync(GPUMapMode.READ, 0, 28).then(() => {
			if (this.disposed) {
				this.overflowStagingBuf.unmap(), this.overflowPollInFlight = !1;
				return;
			}
			let n = this.overflowStagingBuf.getMappedRange(0, 28), r = new Uint32Array(n), i = new Float32Array(n), a = r[2], o = r[3], s = i[4], c = r[5] !== 0, l = r[6];
			this.overflowStagingBuf.unmap(), this.overflowPollInFlight = !1, Number.isFinite(s) && s >= 0 && (this.observedMaxSpeed = s), (a > 0 || o > 0 || c) && t(a, o, e.vtCap, e.eeCap, c, l);
		}).catch(() => {
			this.overflowPollInFlight = !1;
		});
	}
	pollOverflowAsync(e) {
		let t = this.device.createCommandEncoder({ label: "nedo-overflow-poll" }), n = this.encodeOverflowCopyIfIdle(t);
		n && (this.device.queue.submit([t.finish()]), this.finishOverflowPollAsync(n, e));
	}
	growPairBuffers(e, t) {
		let n = this.getMaxPairCapacity(), r = Math.max(1, Math.min(e, n)), i = Math.max(1, Math.min(t, n));
		if (!this.res) return {
			vtCapacity: r,
			eeCapacity: i
		};
		let a = this.res, o = !1;
		if (r > a.vtCap) {
			let e = G(this.device, "vtPairs", r * 8), t = G(this.device, "vtPairsRaw", r * 8), n = a.vtPairs, i = a.vtPairsRaw, s = a.allBuffers.indexOf(n);
			s >= 0 && (a.allBuffers[s] = e);
			let c = a.allBuffers.indexOf(i);
			c >= 0 && (a.allBuffers[c] = t), this.retireBuffer(n), this.retireBuffer(i), a.vtPairs = e, a.vtPairsRaw = t, a.vtCap = r, o = !0;
		}
		if (i > a.eeCap) {
			let e = G(this.device, "eePairs", i * 8), t = G(this.device, "eePairsRaw", i * 8), n = a.eePairs, r = a.eePairsRaw, s = a.allBuffers.indexOf(n);
			s >= 0 && (a.allBuffers[s] = e);
			let c = a.allBuffers.indexOf(r);
			c >= 0 && (a.allBuffers[c] = t), this.retireBuffer(n), this.retireBuffer(r), a.eePairs = e, a.eePairsRaw = t, a.eeCap = i, o = !0;
		}
		if (o) {
			if (a.selfContactBound) {
				let e = this.getSelfP(), t = (e, t) => this.device.createBindGroup({
					layout: e.getBindGroupLayout(0),
					entries: t.map((e, t) => ({
						binding: t,
						resource: { buffer: e }
					}))
				}), n = (e, t) => this.device.createBindGroup({
					layout: e,
					entries: t.map((e, t) => ({
						binding: t,
						resource: { buffer: e }
					}))
				});
				a.bgQueryVt = t(e.pQueryVt, [
					a.uQueryVt,
					a.candPin,
					a.surfFaces,
					a.hashOffsets,
					a.faceOrder,
					a.vtFilterRowPtr,
					a.vtFilterColIdx,
					a.vtPairsRaw,
					a.counters
				]), a.bgQueryEe = t(e.pQueryEe, [
					a.uQueryEe,
					a.candPin,
					a.surfEdges,
					a.hashOffsets,
					a.edgeOrder,
					a.eeFilterRowPtr,
					a.eeFilterColIdx,
					a.eePairsRaw,
					a.counters
				]), a.bgBucketCompact = n(e.bglBucketCompact, [
					a.uBucketCompact,
					a.vtPairsRaw,
					a.eePairsRaw,
					a.vtPairs,
					a.eePairs,
					a.counters
				]), a.bgContactVt = t(e.pContactVt, [
					a.uContactEval,
					a.candPin,
					a.posMass,
					a.vertProps,
					a.surfFaces,
					a.vtPairs,
					a.counters,
					a.gradBuf
				]), a.bgContactEe = t(e.pContactEe, [
					a.uContactEval,
					a.candPin,
					a.posMass,
					a.vertProps,
					a.surfEdges,
					a.eePairs,
					a.counters,
					a.gradBuf
				]), a.bgDatVt = t(e.pDatVt, [
					a.uDatPair,
					a.candPin,
					a.dispBuf,
					a.surfFaces,
					a.vtPairs,
					a.counters,
					a.fractionsU32
				]), a.bgDatEe = t(e.pDatEe, [
					a.uDatPair,
					a.candPin,
					a.dispBuf,
					a.surfEdges,
					a.eePairs,
					a.counters,
					a.fractionsU32
				]), a.pinDatCorr && (a.bgDatPinSweepVtRetry = n(e.bglDatPinSweep, [
					a.uDatPinSweepRetry,
					a.candPin,
					a.dispBuf,
					a.surfFaces,
					a.vtPairs,
					a.counters,
					a.pinDatCorr,
					a.proposed
				]), a.bgDatPinSweepEeRetry = n(e.bglDatPinSweep, [
					a.uDatPinSweepRetry,
					a.candPin,
					a.dispBuf,
					a.surfEdges,
					a.eePairs,
					a.counters,
					a.pinDatCorr,
					a.proposed
				]), a.bgDatPinSweepVtFinal = n(e.bglDatPinSweep, [
					a.uDatPinSweepFinal,
					a.candPin,
					a.dispBuf,
					a.surfFaces,
					a.vtPairs,
					a.counters,
					a.pinDatCorr,
					a.proposed
				]), a.bgDatPinSweepEeFinal = n(e.bglDatPinSweep, [
					a.uDatPinSweepFinal,
					a.candPin,
					a.dispBuf,
					a.surfEdges,
					a.eePairs,
					a.counters,
					a.pinDatCorr,
					a.proposed
				]));
			}
			this.hasInitialSnapshot = !1, this.stepUniformsSynced = !1;
		}
		return {
			vtCapacity: a.vtCap,
			eeCapacity: a.eeCap
		};
	}
	updateContactFilters(e, t, n) {
		if (!this.res) return;
		let r = this.res, i = this.device, a = (e, t, a) => {
			let o = J(i, t, a), s = r.allBuffers.indexOf(e);
			return s >= 0 && (r.allBuffers[s] = o), n ? this.retireEncodeBuffer(e, n) : this.retireBuffer(e), o;
		};
		if (r.vtFilterRowPtr = a(r.vtFilterRowPtr, "vtFilterRowPtr", e.rowPtr), r.vtFilterColIdx = a(r.vtFilterColIdx, "vtFilterColIdx", e.colIndices.length ? e.colIndices : /* @__PURE__ */ new Uint32Array(1)), r.eeFilterRowPtr = a(r.eeFilterRowPtr, "eeFilterRowPtr", t.rowPtr), r.eeFilterColIdx = a(r.eeFilterColIdx, "eeFilterColIdx", t.colIndices.length ? t.colIndices : /* @__PURE__ */ new Uint32Array(1)), r.selfContactBound) {
			let e = this.getSelfP(), t = (e, t) => i.createBindGroup({
				layout: e.getBindGroupLayout(0),
				entries: t.map((e, t) => ({
					binding: t,
					resource: { buffer: e }
				}))
			});
			r.bgQueryVt = t(e.pQueryVt, [
				r.uQueryVt,
				r.candPin,
				r.surfFaces,
				r.hashOffsets,
				r.faceOrder,
				r.vtFilterRowPtr,
				r.vtFilterColIdx,
				r.vtPairsRaw,
				r.counters
			]), r.bgQueryEe = t(e.pQueryEe, [
				r.uQueryEe,
				r.candPin,
				r.surfEdges,
				r.hashOffsets,
				r.edgeOrder,
				r.eeFilterRowPtr,
				r.eeFilterColIdx,
				r.eePairsRaw,
				r.counters
			]);
		}
		this.hasInitialSnapshot = !1;
	}
	encodeStepUniforms(e, t) {
		let n = this.res, r = this._f32Scratch, i = this._u32Scratch, [a, o, s] = t.gravity, c = this.lastStepUniformKey;
		if (this.stepUniformsSynced && c[0] === t.dt && c[1] === a && c[2] === o && c[3] === s && c[4] === t.initMode && c[5] === +!!t.dat && c[6] === t.datGamma && c[7] === +!!t.tetInversionGuard && c[8] === t.tetMinJacobian && c[9] === +!!t.selfContact && c[10] === +(t.refreshMode === "dat-exact") && c[11] === t.queryRadius && c[12] === t.clothContactRadius && c[13] === t.clothContactStiffness && c[14] === t.bodyContactRadius && c[15] === t.bodyContactStiffness && c[16] === t.frictionEps && c[17] === t.edgeEps && c[18] === t.numAnalyticColliders && c[19] === t.numSprings && c[20] === t.numStitches && c[21] === n.vtCap && c[22] === n.eeCap && c[23] === t.aabbPad && c[24] === +!!t.sleepingEnabled && c[25] === t.numSurfaceAttachments && c[27] === t.maxBodyContactRadius && c[28] === +!!t.hasAnimatedLaplacian) n.hasAnimatedBodies && c[26] !== t.animInterpAlpha && (c[26] = t.animInterpAlpha, i[0] = n.numVerts, i[1] = +!!t.dat, r[2] = t.animInterpAlpha, i[3] = 0, this.stageCopy(e, n.uAnimPredict, 0, i, 16));
		else {
			c[0] = t.dt, c[1] = a, c[2] = o, c[3] = s, c[4] = t.initMode, c[5] = +!!t.dat, c[6] = t.datGamma, c[7] = +!!t.tetInversionGuard, c[8] = t.tetMinJacobian, c[9] = +!!t.selfContact, c[10] = +(t.refreshMode === "dat-exact"), c[11] = t.queryRadius, c[12] = t.clothContactRadius, c[13] = t.clothContactStiffness, c[14] = t.bodyContactRadius, c[15] = t.bodyContactStiffness, c[16] = t.frictionEps, c[17] = t.edgeEps, c[18] = t.numAnalyticColliders, c[19] = t.numSprings, c[20] = t.numStitches, c[21] = n.vtCap, c[22] = n.eeCap, c[23] = t.aabbPad, c[24] = +!!t.sleepingEnabled, c[25] = t.numSurfaceAttachments, c[26] = t.animInterpAlpha, c[27] = t.maxBodyContactRadius, c[28] = +!!t.hasAnimatedLaplacian, this.stepUniformsSynced = !0;
			let l = Math.hypot(a, o, s);
			if (r[0] = t.dt, r[1] = 1 / t.dt, r[2] = a, r[3] = o, r[4] = s, r[5] = l, i[6] = t.initMode, i[7] = n.numVerts, i[8] = +!!t.dat, i[9] = 0, i[10] = 0, i[11] = 0, this.stageCopy(e, n.uPredict, 0, i, 48), n.numClothFaces > 0 && (i[0] = n.numClothFaces, r[1] = 1 / t.dt, i[2] = 0, i[3] = 0, this.stageCopy(e, n.uClothStretch, 0, i, 16)), n.numTets > 0) {
				let a = Math.max(t.tetMinJacobian * 2.5, .15);
				i[0] = n.numTets, r[1] = 1 / t.dt, i[2] = +!!t.tetInversionGuard, r[3] = a, this.stageCopy(e, n.uTet, 0, i, 16), i[0] = n.numTets, r[1] = t.datGamma, r[2] = t.tetMinJacobian, i[3] = 0, this.stageCopy(e, n.uDatTet, 0, i, 16);
			}
			r[0] = 1 / (t.dt * t.dt), r[1] = a, r[2] = o, r[3] = s, r[4] = t.bodyContactRadius, r[5] = t.bodyContactStiffness, r[6] = t.frictionEps * t.dt, i[7] = n.numVerts, i[8] = t.numAnalyticColliders, i[9] = n.numSurfFaces, i[10] = 0, i[11] = 0, this.stageCopy(e, n.uVertexBase, 0, i, 48), i[0] = n.numSurfFaces, i[1] = t.numAnalyticColliders, i[2] = n.surfColCap, r[3] = Math.max(t.bodyContactRadius, t.aabbPad - .05), this.stageCopy(e, n.uSurfCull, 0, i, 16), i[0] = t.numSprings, i[1] = t.numStitches, r[2] = 1 / t.dt, i[3] = 0, this.stageCopy(e, n.uConstraints, 0, i, 16), r[0] = t.clothContactRadius, r[1] = t.selfContact ? t.clothContactStiffness : 0, r[2] = t.frictionEps * t.dt, r[3] = t.edgeEps, i[4] = n.vtCap, i[5] = n.eeCap, r[6] = t.bodyContactRadius, r[7] = t.selfContact ? t.bodyContactStiffness : 0, this.stageCopy(e, n.uContactEval, 0, i, 32), n.hasAnimatedBodies && (i[0] = n.numVerts, i[1] = +!!t.dat, r[2] = t.animInterpAlpha, i[3] = 0, this.stageCopy(e, n.uAnimPredict, 0, i, 16)), t.numSurfaceAttachments > 0 && (i[0] = t.numSurfaceAttachments, i[1] = 0, i[2] = 0, i[3] = 0, this.stageCopy(e, n.uSurfAtt, 0, i, 16)), i[0] = n.numSurfFaces, i[1] = 0, r[2] = t.queryRadius, i[3] = n.hashCells, i[4] = n.hashMaskXY, i[5] = n.hashShiftY, i[6] = n.hashShiftZ, i[7] = n.hashModZ, this.stageCopy(e, n.uHashFace, 0, i, 32), i[0] = n.numSurfEdges, i[1] = 1, r[2] = t.queryRadius, i[3] = n.hashCells, this.stageCopy(e, n.uHashEdge, 0, i, 32), i[0] = n.numVerts, i[1] = n.numSurfFaces, r[2] = t.queryRadius, i[3] = n.vtCap, i[4] = n.hashCells, i[5] = n.hashMaskXY, i[6] = n.hashShiftY, i[7] = n.hashShiftZ, i[8] = n.hashModZ, i[9] = 0, i[10] = 0, i[11] = 0, this.stageCopy(e, n.uQueryVt, 0, i, 48), i[0] = n.numSurfEdges, r[1] = t.queryRadius, r[2] = t.edgeEps, i[3] = n.eeCap, i[4] = n.hashCells, i[5] = n.hashMaskXY, i[6] = n.hashShiftY, i[7] = n.hashShiftZ, i[8] = n.hashModZ, i[9] = n.hashCells + 3, i[10] = 0, i[11] = 0, this.stageCopy(e, n.uQueryEe, 0, i, 48), i[0] = n.numVerts, i[1] = t.numAnalyticColliders, r[2] = t.datGamma, r[3] = t.bodyContactRadius, i[4] = 1, i[5] = 0, i[6] = 0, i[7] = 0, this.stageCopy(e, n.uDatInitPredict, 0, i, 32), i[4] = 0, this.stageCopy(e, n.uDatInitIter, 0, i, 32), r[0] = t.datGamma, i[1] = n.vtCap, i[2] = n.eeCap, i[3] = 0, this.stageCopy(e, n.uDatPair, 0, i, 16), i[0] = n.vtCap, i[1] = n.eeCap, i[2] = 0, i[3] = 0, this.stageCopy(e, n.uBucketCompact, 0, i, 16), i[0] = n.numVerts, r[1] = t.queryRadius, r[2] = n.hasAnimatedBodies ? Math.max(t.clothContactRadius, t.bodyContactRadius, t.maxBodyContactRadius) : t.clothContactRadius, i[3] = n.vtCap, i[4] = n.eeCap, i[5] = 0, i[6] = 0, i[7] = 0, this.stageCopy(e, n.uDriftCutoff, 0, i, 32);
			let u = t.selfContact && (n.numSurfFaces > 0 || n.numSurfEdges > 0) && t.refreshMode === "dat-exact" ? .5 * t.datGamma * t.queryRadius : 0, d = u * (1 - 1e-6), f = u > 0 ? Math.max(-20, Math.min(2, Math.log(2.5 * u))) : 2;
			i[0] = n.numVerts, i[1] = n.numGroups, i[2] = n.nnWgStride, i[3] = hn, r[4] = f, i[5] = 0, i[6] = 0, i[7] = 0, this.stageCopy(e, n.uNnStage, 0, i, 32), i[0] = n.numVerts, r[1] = u, r[2] = d, i[3] = 1, this.stageCopy(e, n.uDatCommitIter, 0, i, 16), i[3] = 0, this.stageCopy(e, n.uDatCommitInit, 0, i, 16), i[3] = 2, this.stageCopy(e, n.uDatCommitRetry, 0, i, 16), r[0] = t.datGamma, i[1] = n.vtCap, i[2] = n.eeCap, i[3] = n.numVerts, r[4] = u * .75, r[5] = u, i[6] = 0, i[7] = 0, this.stageCopy(e, n.uDatPinSweepRetry, 0, i, 32), r[4] = 0, this.stageCopy(e, n.uDatPinSweepFinal, 0, i, 32);
			let p = n.hasAnimatedBodies ? Math.max(t.clothContactRadius, t.bodyContactRadius, t.maxBodyContactRadius) : t.clothContactRadius;
			i[0] = n.numVerts, i[1] = n.numSurfFaces, i[2] = n.numSurfEdges, i[3] = n.vtCap, i[4] = n.eeCap, i[5] = 1, i[6] = n.hashCells, i[7] = +!!n.smallScan, i[8] = n.numTets, r[9] = t.queryRadius, r[10] = p, i[11] = 0, this.stageCopy(e, n.uIndirectForce, 0, i, 48), i[5] = 0, this.stageCopy(e, n.uIndirectCond, 0, i, 48), i[0] = n.numBodies, i[1] = n.numVerts, i[2] = t.numAnalyticColliders, i[3] = (n.hashCells + 3) * 2, r[4] = t.dt, r[5] = t.aabbPad, i[6] = +!!t.sleepingEnabled, i[7] = 0, this.stageCopy(e, n.uBroadphase, 0, i, 32);
		}
		let l = this._tmUniformF32, u = this._tmUniformU32;
		for (let r = 0; r < this.triMeshes.length; r++) {
			let i = this.triMeshes[r];
			i.enabled && (l[0] = i.pos[0], l[1] = i.pos[1], l[2] = i.pos[2], l[3] = i.friction, l[4] = i.prevPos[0], l[5] = i.prevPos[1], l[6] = i.prevPos[2], l[7] = Math.max(i.maxQueryDist, t.maxBodyContactRadius + 1e-4), l[8] = i.quat[0], l[9] = i.quat[1], l[10] = i.quat[2], l[11] = i.quat[3], l[12] = i.prevQuat[0], l[13] = i.prevQuat[1], l[14] = i.prevQuat[2], l[15] = i.prevQuat[3], l[16] = t.bodyContactRadius, l[17] = t.bodyContactStiffness, l[18] = t.frictionEps * t.dt, u[19] = n.numVerts, u[20] = i.collisionFilter, u[21] = 0, u[22] = 0, u[23] = 0, this.stageCopy(e, i.uniformBuf, 0, l, 96));
		}
	}
	encodeConditionalDetect(e, t) {
		let n = this.res;
		if (n.numSurfFaces === 0 && n.numSurfEdges === 0) return;
		let r = this.ensureSelfContactBound(n);
		e.setPipeline(r.pIndirectRefresh), e.setBindGroup(0, t ? n.bgIndirectForce : n.bgIndirectCond), e.dispatchWorkgroups(1), e.setPipeline(r.pCondZeroU32), e.setBindGroup(0, n.bgUtilZeroHash), e.dispatchWorkgroupsIndirect(n.indirectArgs, 84), e.setPipeline(r.pHashCenters), e.setBindGroup(0, n.bgHashFace), e.dispatchWorkgroupsIndirect(n.indirectArgs, 24), e.setBindGroup(0, n.bgHashEdge), e.dispatchWorkgroupsIndirect(n.indirectArgs, 36), e.setPipeline(r.pHashKeys), e.setBindGroup(0, n.bgHashFace), e.dispatchWorkgroupsIndirect(n.indirectArgs, 24), e.setBindGroup(0, n.bgHashEdge), e.dispatchWorkgroupsIndirect(n.indirectArgs, 36), e.setBindGroup(0, n.bgScan), n.smallScan ? (e.setPipeline(r.pScanSingle2048), e.dispatchWorkgroupsIndirect(n.indirectArgs, 60)) : (e.setPipeline(r.pScanBlocks), e.dispatchWorkgroupsIndirect(n.indirectArgs, 60), e.setPipeline(r.pScanBlockSums), e.dispatchWorkgroupsIndirect(n.indirectArgs, 72), e.setPipeline(r.pScanAddOffsets), e.dispatchWorkgroupsIndirect(n.indirectArgs, 60)), e.setPipeline(r.pHashScatter), e.setBindGroup(0, n.bgHashFace), e.dispatchWorkgroupsIndirect(n.indirectArgs, 24), e.setBindGroup(0, n.bgHashEdge), e.dispatchWorkgroupsIndirect(n.indirectArgs, 36), e.setPipeline(r.pQueryVt), e.setBindGroup(0, n.bgQueryVt), e.dispatchWorkgroupsIndirect(n.indirectArgs, 48), e.setPipeline(r.pQueryEe), e.setBindGroup(0, n.bgQueryEe), e.dispatchWorkgroupsIndirect(n.indirectArgs, 36), e.setPipeline(r.pCondCopyVec4), e.setBindGroup(0, n.bgUtilCopyRefPos), e.dispatchWorkgroupsIndirect(n.indirectArgs, 48), e.setPipeline(r.pIndirectFinalizePairs), e.setBindGroup(0, n.bgIndirectFinalize), e.dispatchWorkgroupsIndirect(n.finalizeGateArgs, 0), e.setBindGroup(0, n.bgBucketCompact), e.setPipeline(r.pBucketScatterVt), e.dispatchWorkgroupsIndirect(n.indirectArgs, 96), e.setPipeline(r.pBucketScatterEe), e.dispatchWorkgroupsIndirect(n.indirectArgs, 108);
	}
	ensureAnalyticSurfaceBound(e) {
		this._analyticSurfacePipelines ||= Kt(this.device);
		let t = this._analyticSurfacePipelines;
		return e.surfDatCorr || (e.surfDatCorr = G(this.device, "surfDatCorr", e.numVerts * 16), e.allBuffers.push(e.surfDatCorr)), e.surfColPairs || (e.surfColPairs = G(this.device, "surfColPairs", (8 + e.surfColCap * 2) * 4), e.allBuffers.push(e.surfColPairs)), e.surfColIndirect || (e.surfColIndirect = G(this.device, "surfColIndirect", 24, GPUBufferUsage.INDIRECT), e.allBuffers.push(e.surfColIndirect)), e.bgAnalyticSurfaceCull ||= this.device.createBindGroup({
			layout: t.bglAnalyticSurfaceCull,
			entries: [
				e.uSurfCull,
				e.candPin,
				e.proposed,
				e.surfFaces,
				e.analyticColliders,
				e.bodyCull,
				e.surfColPairs,
				e.surfColIndirect,
				e.indirectArgs
			].map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		}), e.bgAnalyticSurfaceGrad ||= this.device.createBindGroup({
			layout: t.pAnalyticSurfaceGrad.getBindGroupLayout(0),
			entries: [
				e.uVertexBase,
				e.posMass,
				e.candPin,
				e.surfFaces,
				e.vertProps,
				e.analyticColliders,
				e.bodyCull,
				e.surfColPairs,
				e.gradBuf
			].map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		}), e.bgDatAnalyticSurfacePredict ||= this.device.createBindGroup({
			layout: t.bglDatAnalyticSurface,
			entries: [
				e.uDatInitPredict,
				e.candPin,
				e.dispBuf,
				e.surfFaces,
				e.analyticColliders,
				e.bodyCull,
				e.surfColPairs,
				e.surfDatCorr,
				e.proposed
			].map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		}), e.bgDatAnalyticSurfaceIter ||= this.device.createBindGroup({
			layout: t.bglDatAnalyticSurface,
			entries: [
				e.uDatInitIter,
				e.candPin,
				e.dispBuf,
				e.surfFaces,
				e.analyticColliders,
				e.bodyCull,
				e.surfColPairs,
				e.surfDatCorr,
				e.proposed
			].map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		}), t;
	}
	ensureAnimatedBodyBound(e) {
		let t = this.getAnimBodyP(), n = (e, t) => this.device.createBindGroup({
			layout: e.getBindGroupLayout(0),
			entries: t.map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		});
		return e.hasAnimatedBodies && e.animPrevTarget && e.animNextTarget && (e.bgAnimPredict ||= n(t.pAnimBodyPredict, [
			e.uAnimPredict,
			e.posMass,
			e.candPin,
			e.inertial,
			e.proposed,
			e.animPrevTarget,
			e.animNextTarget
		]), e.bgAnimRest ||= n(t.pAnimBodyRestShape, [
			e.uAnimRest,
			e.inertial,
			e.clothFaces,
			e.bodyParams,
			e.clothDmInv,
			e.clothMat
		]), e.bgAnimLap ||= n(t.pAnimBodyLaplacian, [
			e.uAnimLap,
			e.candPin,
			e.inertial,
			e.surfEdges,
			e.bodyParams,
			e.gradBuf
		])), e.surfAttBuf && !e.bgSurfAtt && (e.bgSurfAtt = n(t.pSurfaceAttachments, [
			e.uSurfAtt,
			e.candPin,
			e.surfAttBuf,
			e.springsBuf,
			e.posMass
		])), t;
	}
	encodeDatProject(e, t, n, r = !1, i = !1, a = !0, o = !1, s = !1, c = !1, l = "none") {
		let u = this.res, d = this.core, f = Math.ceil(u.numVerts / 64);
		if (i ? (e.setPipeline(d.pNnProposeDatInit), e.setBindGroup(0, u.bgNnProposeDatInit), e.dispatchWorkgroups(f)) : (e.setPipeline(d.pDatInit), e.setBindGroup(0, c ? u.bgDatInitPredict : u.bgDatInitIter), r ? e.dispatchWorkgroupsIndirect(u.indirectArgs, 48) : e.dispatchWorkgroups(f)), s && u.numSurfFaces > 0) {
			let t = this.ensureAnalyticSurfaceBound(u), n = c ? u.bgDatAnalyticSurfacePredict : u.bgDatAnalyticSurfaceIter;
			r && (e.setPipeline(t.pAnalyticSurfaceCullGate), e.setBindGroup(0, u.bgAnalyticSurfaceCull), e.dispatchWorkgroups(1)), e.setPipeline(t.pDatAnalyticSurface), e.setBindGroup(0, n), e.dispatchWorkgroupsIndirect(u.surfColIndirect, r ? 12 : 0), e.setPipeline(t.pDatAnalyticSurfaceApply), e.setBindGroup(0, n), r ? e.dispatchWorkgroupsIndirect(u.indirectArgs, 48) : e.dispatchWorkgroups(f);
		}
		if (this.rigid && this.rigid.shapeCount > 0 && this.rigid.encodeDatTruncateInPass(e, u.candPin, u.dispBuf, u.fractionsU32, u.bodyRanges, u.numVerts, r ? u.indirectArgs : null, 48), o && u.numTets > 0 && u.bgDatTet) {
			let t = this.getTetP();
			e.setPipeline(t.pDatTet), e.setBindGroup(0, u.bgDatTet), r ? e.dispatchWorkgroupsIndirect(u.indirectArgs, 120) : e.dispatchWorkgroups(Math.ceil(u.numTets / 64));
		}
		if (n && (u.numSurfFaces > 0 || u.numSurfEdges > 0)) {
			let t = this.ensureSelfContactBound(u);
			if (l !== "none") {
				let n = l === "retry" ? u.bgDatPinSweepVtRetry : u.bgDatPinSweepVtFinal, i = l === "retry" ? u.bgDatPinSweepEeRetry : u.bgDatPinSweepEeFinal;
				e.setPipeline(t.pDatPinSweepVt), e.setBindGroup(0, n), e.dispatchWorkgroupsIndirect(u.indirectArgs, r ? 96 : 0), e.setPipeline(t.pDatPinSweepEe), e.setBindGroup(0, i), e.dispatchWorkgroupsIndirect(u.indirectArgs, r ? 108 : 12), e.setPipeline(t.pDatPinSweepApply), e.setBindGroup(0, n), r ? e.dispatchWorkgroupsIndirect(u.indirectArgs, 48) : e.dispatchWorkgroups(f);
			}
			r || (e.setBindGroup(0, u.bgDriftReduce), e.setPipeline(t.pDriftReduceDat), e.dispatchWorkgroupsIndirect(u.indirectArgs, 204), e.setBindGroup(0, u.bgDriftFinalize), e.setPipeline(t.pDriftFinalizeDat), e.dispatchWorkgroupsIndirect(u.ctrlIndirectArgs, 0)), e.setPipeline(t.pDatVt), e.setBindGroup(0, u.bgDatVt), e.dispatchWorkgroupsIndirect(u.indirectArgs, r ? 180 : 156), e.setPipeline(t.pDatEe), e.setBindGroup(0, u.bgDatEe), e.dispatchWorkgroupsIndirect(u.indirectArgs, r ? 192 : 168);
		}
		e.setPipeline(n ? d.pDatCommit : d.pDatCommitFast), e.setBindGroup(0, t ? u.bgDatCommitIter : l === "retry" ? u.bgDatCommitRetry : u.bgDatCommitInit), r ? e.dispatchWorkgroupsIndirect(u.indirectArgs, 48) : e.dispatchWorkgroups(f), n && a && this.encodeConditionalDetect(e, !1);
	}
	encodeSubsteps(e, t, n, r = 0, i = 0, a = !0, o = !0, s = !0) {
		let c = this.res, l = this.rigid && this.rigid.bodyCount > 0 ? this.rigid : null;
		if (!c && !l || t <= 0) return;
		this.advanceEncodeRetirementGeneration(e);
		let u = n.rigidIterations ?? n.iterations, d = Math.max(c ? n.iterations : 0, l ? u : 0);
		if (l) {
			let t = this._rigidStepUniforms;
			t.dt = n.dt, t.gravity = n.gravity, t.initMode = n.initMode, t.frictionEps = n.frictionEps, t.bodyContactRadius = n.bodyContactRadius, t.bodyContactStiffness = n.bodyContactStiffness, t.datGamma = n.datGamma, t.sleepSpeedThreshold = n.sleepSpeedThreshold ?? .01, l.encodeStepUniforms(e, this.boundStageCopy, t, n.numAnalyticColliders, n.numNonPlaneColliders, c ? c.numVerts : 0);
		}
		if (!c && l) {
			let a = this.standaloneColliders, o = e.beginComputePass({ label: "nedo-rigid-substeps" });
			for (let e = 0; e < t; e++) {
				l.encodePredictInPass(o), l.encodeDetectContactsInPass(o, a, n.numAnalyticColliders, n.numNonPlaneColliders);
				for (let e = 0; e < u; e++) l.encodeBaseForcesInPass(o, a, n.numPlaneColliders, n.numNonPlaneColliders, e === 0), l.encodeOptimizerIterationInPass(o, e === 0);
				l.encodeFinalizeInPass(o);
			}
			o.end(), s && l.encodeRingReadbackCopy(e, r, i);
			return;
		}
		let f = c, p = this.core;
		this.encodeStepUniforms(e, n);
		let m = Math.ceil(f.numVerts / 64), h = Math.ceil(f.numVerts / 128), g = Math.ceil(f.numClothFaces / 64), _ = Math.ceil(f.numHinges / 64), v = Math.ceil(f.numTets / 64), y = Math.ceil(f.numGroups / 64), b = Math.max(n.numSprings, n.numStitches), x = Math.ceil(b / 64), S = Math.ceil(f.numVerts / 32), C = Math.min(S, vn), w = Math.ceil(S / vn), T = n.selfContact && (f.numSurfFaces > 0 || f.numSurfEdges > 0), E = n.analyticSurfaceContact && f.numSurfFaces > 0 && n.numNonPlaneColliders > 0, D = Math.ceil(f.numSurfFaces / 64), O = n.refreshMode === "dat-exact", k = f.numClothFaces > 0 || f.numHinges > 0 ? this.getClothP() : null, A = f.numTets > 0 ? this.getTetP() : null, j = T ? this.ensureSelfContactBound(f) : null, M = f.hasAnimatedBodies || n.numSurfaceAttachments > 0 ? this.ensureAnimatedBodyBound(f) : null, N = this.triMeshes.length > 0 ? this.getTriMeshP() : null, P = Math.ceil(f.numSurfEdges / 64), F = Math.ceil(n.numSurfaceAttachments / 64);
		a && e.clearBuffer(f.diagU32, 0, 12), o && e.clearBuffer(f.refreshFlag, 8, 4);
		let I = e.beginComputePass({ label: "nedo-substeps" });
		for (let e = 0; e < t; e++) {
			if (l && (l.encodePredictInPass(I), l.encodeDetectContactsInPass(I, f.analyticColliders, n.numAnalyticColliders, n.numNonPlaneColliders)), f.numBodies > 0 && (this.hasValidBodyAabbs = !0, I.setPipeline(p.pReduceBodyAabbs), I.setBindGroup(0, f.bgReduceBodyAabbs), I.dispatchWorkgroups(f.numBodies), I.setPipeline(p.pCullBodyBroadphase), I.setBindGroup(0, f.bgCullBodyBroadphase), I.dispatchWorkgroups(Math.ceil(f.numBodies / 64)), n.sleepingEnabled && (I.setPipeline(p.pApplyBroadphaseWake), I.setBindGroup(0, f.bgApplyBroadphaseWake), I.dispatchWorkgroups(m))), I.setPipeline(p.pPredict), I.setBindGroup(0, f.bgPredict), I.dispatchWorkgroups(m), f.hasAnimatedBodies && M && (I.setPipeline(M.pAnimBodyPredict), I.setBindGroup(0, f.bgAnimPredict), I.dispatchWorkgroups(m), f.numClothFaces > 0 && (n.needAnimRestShapeUpdate ?? !0) && (I.setPipeline(M.pAnimBodyRestShape), I.setBindGroup(0, f.bgAnimRest), I.dispatchWorkgroups(g))), E) {
				let e = this.ensureAnalyticSurfaceBound(f);
				I.setPipeline(e.pAnalyticSurfaceCullReset), I.setBindGroup(0, f.bgAnalyticSurfaceCull), I.dispatchWorkgroups(1), I.setPipeline(e.pAnalyticSurfaceCull), I.setBindGroup(0, f.bgAnalyticSurfaceCull), I.dispatchWorkgroups(D), I.setPipeline(e.pAnalyticSurfaceCullFinalize), I.setBindGroup(0, f.bgAnalyticSurfaceCull), I.dispatchWorkgroups(1);
			}
			if (T && (!this.hasInitialSnapshot || !n.dat ? (this.encodeConditionalDetect(I, !0), this.hasInitialSnapshot = !0) : f.numBodies > 1 && this.encodeConditionalDetect(I, !1)), n.dat) {
				let e = 1;
				if (T && O) {
					let t = .5 * n.datGamma * n.queryRadius, r = Math.max(n.estMaxSpeed ?? 0, this.observedMaxSpeed), i = Math.max(n.maxKinematicDisp ?? 0, r * n.dt);
					e = t > 1e-6 && i > .85 * t ? Math.min(6, Math.max(3, Math.ceil(i / (.75 * t)) + 2)) : 3;
				}
				let t = T && ((n.hasMovedPinsOrColliders ?? !0) || E);
				for (let r = 0; r < e; r++) {
					let i = t ? r < e - 1 ? "retry" : "final" : "none";
					this.encodeDatProject(I, !1, T, r > 0, !1, O, n.tetInversionGuard, E, r === 0, i);
				}
				T && !O && this.encodeConditionalDetect(I, !0);
			}
			for (let e = 0; e < d; e++) {
				let t = e < n.iterations, r = l !== null && e < u;
				if (t) {
					if (I.setPipeline(p.pVertexBase), I.setBindGroup(0, f.bgVertexBase), I.dispatchWorkgroups(m), E && n.bodyContactStiffness > 0) {
						let e = this.ensureAnalyticSurfaceBound(f);
						I.setPipeline(e.pAnalyticSurfaceGrad), I.setBindGroup(0, f.bgAnalyticSurfaceGrad), I.dispatchWorkgroupsIndirect(f.surfColIndirect, 0);
					}
					if (N) for (let e = 0; e < this.triMeshes.length; e++) {
						let t = this.triMeshes[e];
						t.enabled && t.bindGroup && (I.setPipeline(N.pBvhTriMesh), I.setBindGroup(0, t.bindGroup), I.dispatchWorkgroups(m));
					}
					k && f.numClothFaces > 0 && f.numHinges > 0 ? (I.setPipeline(k.pClothStretch), I.setBindGroup(0, f.bgClothStretch), I.dispatchWorkgroups(g), I.setPipeline(k.pClothBend), I.setBindGroup(0, f.bgClothBend), I.dispatchWorkgroups(_), I.setPipeline(p.pGatherGradPair), I.setBindGroup(0, f.bgGatherClothPair), I.dispatchWorkgroups(m)) : k && (f.numClothFaces > 0 && (I.setPipeline(k.pClothStretch), I.setBindGroup(0, f.bgClothStretch), I.dispatchWorkgroups(g), I.setPipeline(p.pGatherGrad), I.setBindGroup(0, f.bgGatherFace), I.dispatchWorkgroups(m)), f.numHinges > 0 && (I.setPipeline(k.pClothBend), I.setBindGroup(0, f.bgClothBend), I.dispatchWorkgroups(_), I.setPipeline(p.pGatherGrad), I.setBindGroup(0, f.bgGatherHinge), I.dispatchWorkgroups(m))), A && f.numTets > 0 && (I.setPipeline(A.pTetSnh), I.setBindGroup(0, f.bgTet), I.dispatchWorkgroups(v), I.setPipeline(p.pGatherGrad), I.setBindGroup(0, f.bgGatherTet), I.dispatchWorkgroups(m)), f.hasAnimatedBodies && n.hasAnimatedLaplacian && M && P > 0 && (I.setPipeline(M.pAnimBodyLaplacian), I.setBindGroup(0, f.bgAnimLap), I.dispatchWorkgroups(P)), n.numSurfaceAttachments > 0 && M && f.bgSurfAtt && (I.setPipeline(M.pSurfaceAttachments), I.setBindGroup(0, f.bgSurfAtt), I.dispatchWorkgroups(F)), b > 0 && (I.setPipeline(p.pConstraints), I.setBindGroup(0, f.bgConstraints), I.dispatchWorkgroups(x)), j && (n.clothContactStiffness > 0 || f.hasAnimatedBodies && n.bodyContactStiffness > 0) && ((!n.dat || !O) && e > 0 && (n.dat || (I.setBindGroup(0, f.bgDriftReduce), I.setPipeline(j.pDriftReduceContact), I.dispatchWorkgroupsIndirect(f.indirectArgs, 204)), I.setBindGroup(0, f.bgDriftFinalize), I.setPipeline(j.pDriftFinalizeContact), I.dispatchWorkgroupsIndirect(f.ctrlIndirectArgs, 0)), I.setPipeline(j.pContactVt), I.setBindGroup(0, f.bgContactVt), I.dispatchWorkgroupsIndirect(f.indirectArgs, 132), I.setPipeline(j.pContactEe), I.setBindGroup(0, f.bgContactEe), I.dispatchWorkgroupsIndirect(f.indirectArgs, 144));
				}
				r ? l.encodeBaseForcesInPass(I, f.analyticColliders, n.numPlaneColliders, n.numNonPlaneColliders, e === 0) : l && t && e === u && l.encodeSyncShapesInPass(I), l && (t || r) && l.encodeDeformableCouplingInPass(I, f.posMass, f.candPin, f.vertProps, f.gradBuf, f.bodyRanges, f.numVerts), t && (f.maxGroupSpan <= 16384 ? (I.setPipeline(p.pNnReducePerGroup), I.setBindGroup(0, f.bgNnReduce), I.dispatchWorkgroups(f.numGroups)) : (I.setPipeline(p.pNnReducePeak), I.setBindGroup(0, f.bgNnReduce), I.dispatchWorkgroups(h), I.setPipeline(p.pNnReduceSq), I.setBindGroup(0, f.bgNnReduce), I.dispatchWorkgroups(h), I.setPipeline(p.pNnReduceFinalize), I.setBindGroup(0, f.bgNnReduce), I.dispatchWorkgroups(y)), I.setPipeline(p.pNnEncode), I.setBindGroup(0, f.bgNnEncode), I.dispatchWorkgroups(C, w), I.setPipeline(p.pNnUpdate), I.setBindGroup(0, f.bgNnUpdate), I.dispatchWorkgroups(C, w), I.setPipeline(p.pNnScaleHead), I.setBindGroup(0, f.bgNnFinish), I.dispatchWorkgroups(f.numGroups), n.dat ? this.encodeDatProject(I, !0, T, !1, !0, O, n.tetInversionGuard, E) : (I.setPipeline(p.pNnProposeCommitNoDat), I.setBindGroup(0, f.bgNnProposeCommitNoDat), I.dispatchWorkgroups(m))), r && l.encodeOptimizerIterationInPass(I, e === 0);
			}
			I.setPipeline(p.pFinalize), I.setBindGroup(0, f.bgPredict), I.dispatchWorkgroups(m), l && (n.sleepingEnabled && f.numVerts > 0 && (l.shapeCount > 0 || l.attachmentCount > 0) && l.encodeWakeDeformablesInPass(I, f.candPin, f.vertProps, f.bodyRanges, f.wakeSticky, f.numVerts), l.encodeFinalizeInPass(I));
		}
		a && this.encodeRenderExportInPass(I, !1), I.end(), l && s && l.encodeRingReadbackCopy(e, r, i);
	}
	encodeRenderExportInPass(e, t = !1) {
		let n = this.res, r = this.core, i = Math.ceil(n.numVerts / 64), a = Math.ceil(Math.max(n.numSurfFaces, n.numTets) / 64), o = t ? n.bgExportForce : n.bgExport;
		e.setPipeline(r.pExportPack), e.setBindGroup(0, o), e.dispatchWorkgroups(i), a > 0 && (e.setPipeline(r.pExportNormals), e.setBindGroup(0, o), e.dispatchWorkgroups(a)), e.setPipeline(r.pExportNormalize), e.setBindGroup(0, o), e.dispatchWorkgroups(i);
	}
	encodeRenderExport(e, t = !0) {
		if (!this.res) return;
		e.clearBuffer(this.res.diagU32, 0, 12);
		let n = e.beginComputePass({ label: "nedo-render-export" });
		this.encodeRenderExportInPass(n, t), n.end();
	}
	encodeBodyAabbsCopyIfIdle(e) {
		if (this.disposed || this.bodyAabbsPollInFlight || !this.hasValidBodyAabbs || !this.res || this.res.numBodies <= 0) return null;
		let t = this.res, n = t.numBodies * 32, r = oe(n);
		return (!this.bodyAabbsStagingBuf || this.bodyAabbsStagingSize < r) && (this.bodyAabbsStagingBuf && this.bodyAabbsStagingBuf.destroy(), this.bodyAabbsStagingSize = Math.max(r, this.bodyAabbsStagingSize * 2), this.bodyAabbsStagingBuf = this.device.createBuffer({
			label: "nedo-body-aabbs-staging",
			size: this.bodyAabbsStagingSize,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		})), this.bodyAabbsPollInFlight = !0, e.copyBufferToBuffer(t.bodyAabbs, 0, this.bodyAabbsStagingBuf, 0, n), this.bodyAabbsMetaScratch.numBodies = t.numBodies, this.bodyAabbsMetaScratch.bodyIds = t.bodyIds, this.bodyAabbsMetaScratch.topologyEpoch = this.topologyEpoch, this.bodyAabbsMetaScratch;
	}
	finishBodyAabbsPollAsync(e, t) {
		let n = this.bodyAabbsStagingBuf;
		if (!n) {
			this.bodyAabbsPollInFlight = !1;
			return;
		}
		let r = e.numBodies, i = e.bodyIds, a = e.topologyEpoch, o = r * 32;
		n.mapAsync(GPUMapMode.READ, 0, o).then(() => {
			if (this.disposed) {
				n.unmap(), n.destroy(), this.bodyAabbsStagingBuf = null, this.bodyAabbsPollInFlight = !1;
				return;
			}
			if (this.topologyEpoch !== a) {
				n.unmap(), this.bodyAabbsPollInFlight = !1;
				return;
			}
			let e = n.getMappedRange(0, o), s = new Float32Array(e), c = new Uint32Array(e);
			this.bodyAabbsOutScratch.length < r * 6 && (this.bodyAabbsOutScratch = new Float32Array(Math.max(r * 6, 384))), this.bodyAabbsValidScratch.length < r && (this.bodyAabbsValidScratch = new Uint8Array(Math.max(r, 64)));
			let l = this.bodyAabbsOutScratch, u = this.bodyAabbsValidScratch;
			for (let e = 0; e < r; e++) {
				let t = e * 8, n = e * 6, r = c[t + 3];
				u[e] = r & 1 ? 0 : 1, l[n] = s[t], l[n + 1] = s[t + 1], l[n + 2] = s[t + 2], l[n + 3] = s[t + 4], l[n + 4] = s[t + 5], l[n + 5] = s[t + 6];
			}
			n.unmap(), this.bodyAabbsPollInFlight = !1, t(i, l, u, r);
		}).catch(() => {
			this.bodyAabbsPollInFlight = !1;
		});
	}
	async readPackedBufferRange(e, t, n, r) {
		if (n <= 0) return r ?? /* @__PURE__ */ new Float32Array();
		let i = this.device, a = oe(n), o, s = !1;
		!this.readbackStagingBusy && !this.disposed ? ((!this.readbackStagingBuf || this.readbackStagingSize < a) && (this.readbackStagingBuf && this.readbackStagingBuf.destroy(), this.readbackStagingSize = Math.max(a, this.readbackStagingSize * 2), this.readbackStagingBuf = i.createBuffer({
			label: "nedo-readback-staging",
			size: this.readbackStagingSize,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		})), o = this.readbackStagingBuf, this.readbackStagingBusy = !0) : (s = !0, o = i.createBuffer({
			label: "nedo-readback-tmp",
			size: a,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		}));
		try {
			let a = i.createCommandEncoder({ label: "nedo-readback" });
			a.copyBufferToBuffer(e, t, o, 0, n), i.queue.submit([a.finish()]), await o.mapAsync(GPUMapMode.READ, 0, n);
			let s = new Float32Array(o.getMappedRange(0, n)), c = r && r.length >= n / 4 ? r : new Float32Array(n / 4);
			return c.set(s), o.unmap(), c;
		} finally {
			s ? o.destroy() : (this.readbackStagingBusy = !1, this.disposed && (o.destroy(), this.readbackStagingBuf = null));
		}
	}
	async readBodyPositions(e, t, n) {
		return this.res ? this.readPackedBufferRange(this.res.packedPos, e * 12, t * 12, n) : n ?? /* @__PURE__ */ new Float32Array();
	}
	async readBodyPositionsFromPosMass(e, t, n) {
		if (!this.res) return n ?? /* @__PURE__ */ new Float32Array();
		let r = await this.readPackedBufferRange(this.res.posMass, e * 16, t * 16), i = n && n.length >= t * 3 ? n : new Float32Array(t * 3);
		for (let e = 0; e < t; e++) i[e * 3] = r[e * 4], i[e * 3 + 1] = r[e * 4 + 1], i[e * 3 + 2] = r[e * 4 + 2];
		return i;
	}
	async readBodyVelocities(e, t, n) {
		if (!this.res) return n ?? /* @__PURE__ */ new Float32Array();
		let r = await this.readPackedBufferRange(this.res.velCurr, e * 16, t * 16), i = n && n.length >= t * 3 ? n : new Float32Array(t * 3);
		for (let e = 0; e < t; e++) i[e * 3] = r[e * 4], i[e * 3 + 1] = r[e * 4 + 1], i[e * 3 + 2] = r[e * 4 + 2];
		return i;
	}
	ensureTelemetryBound(e) {
		let t = this.getTelemetryP();
		return e.bgTelemetry ||= this.device.createBindGroup({
			layout: t.pBodyTelemetry.getBindGroupLayout(0),
			entries: [
				e.uTelemetry,
				e.bodyRanges,
				e.posMass,
				e.velCurr,
				e.vertProps,
				e.analyticColliders,
				e.telemetryOut,
				e.wakeSticky,
				e.candPin
			].map((e, t) => ({
				binding: t,
				resource: { buffer: e }
			}))
		}), t;
	}
	encodeTelemetryPass(e, t, n, r) {
		let i = this.res;
		if (!i || i.numBodies <= 0) return;
		let a = this.ensureTelemetryBound(i), o = this._u32Scratch, s = this._f32Scratch;
		o[0] = i.numBodies, o[1] = t, s[2] = n, s[3] = r, this.stageCopy(e, i.uTelemetry, 0, o, 16);
		let c = e.beginComputePass({ label: "nedo-body-telemetry" });
		c.setPipeline(a.pBodyTelemetry), c.setBindGroup(0, i.bgTelemetry), c.dispatchWorkgroups(i.numBodies), c.end();
	}
	async readBodyTelemetry(e, t, n) {
		if (!this.res || this.res.numBodies <= 0) return [];
		let r = this.res, i = this.device, a = r.numBodies, o = r.bodyIds, s = a * 80, c = oe(s), l, u = !1;
		!this.telemetryStagingBusy && !this.disposed ? ((!this.telemetryStagingBuf || this.telemetryStagingSize < c) && (this.telemetryStagingBuf && this.telemetryStagingBuf.destroy(), this.telemetryStagingSize = Math.max(c, this.telemetryStagingSize * 2), this.telemetryStagingBuf = i.createBuffer({
			label: "nedo-telemetry-staging",
			size: this.telemetryStagingSize,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		})), l = this.telemetryStagingBuf, this.telemetryStagingBusy = !0) : (u = !0, l = i.createBuffer({
			label: "nedo-telemetry-tmp",
			size: c,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		}));
		try {
			let c = i.createCommandEncoder({ label: "nedo-telemetry-read" });
			this.encodeTelemetryPass(c, e, t, n), c.copyBufferToBuffer(r.telemetryOut, 0, l, 0, s), i.queue.submit([c.finish()]), await l.mapAsync(GPUMapMode.READ, 0, s);
			let u = new Float32Array(l.getMappedRange(0, s)), d = [];
			for (let e = 0; e < a; e++) {
				let t = e * 20;
				d.push({
					bodyId: o[e],
					centerOfMass: [
						u[t],
						u[t + 1],
						u[t + 2]
					],
					totalMass: u[t + 3],
					meanVelocity: [
						u[t + 4],
						u[t + 5],
						u[t + 6]
					],
					kineticEnergy: u[t + 7],
					aabbMin: [
						u[t + 8],
						u[t + 9],
						u[t + 10]
					],
					maxSpeed: u[t + 11],
					aabbMax: [
						u[t + 12],
						u[t + 13],
						u[t + 14]
					],
					totalContactLoad: u[t + 15],
					contactVertexCount: Math.round(u[t + 16]),
					groundedMassFraction: u[t + 17]
				});
			}
			return l.unmap(), d;
		} finally {
			u ? l.destroy() : (this.telemetryStagingBusy = !1, this.disposed && (l.destroy(), this.telemetryStagingBuf = null));
		}
	}
	pollBodyMaxSpeedsAsync(e) {
		if (this.disposed || this.sleepPollInFlight || !this.res || this.res.numBodies <= 0) return !1;
		let t = this.res, n = this.device, r = t.numBodies, i = r * 80, a = oe(i);
		(!this.sleepPollBuf || this.sleepPollSize < a) && (this.sleepPollBuf && this.sleepPollBuf.destroy(), this.sleepPollSize = Math.max(a, this.sleepPollSize * 2), this.sleepPollBuf = n.createBuffer({
			label: "nedo-sleep-poll",
			size: this.sleepPollSize,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		}));
		let o = this.sleepPollBuf, s = this.topologyEpoch;
		this.sleepPollInFlight = !0;
		let c = n.createCommandEncoder({ label: "nedo-sleep-poll" });
		return this.encodeTelemetryPass(c, 0, 0, -1), c.copyBufferToBuffer(t.telemetryOut, 0, o, 0, i), n.queue.submit([c.finish()]), o.mapAsync(GPUMapMode.READ, 0, i).then(() => {
			if (this.disposed) {
				o.unmap(), o.destroy(), this.sleepPollBuf = null, this.sleepPollInFlight = !1;
				return;
			}
			if (this.topologyEpoch !== s) {
				o.unmap(), this.sleepPollInFlight = !1;
				return;
			}
			let t = new Float32Array(o.getMappedRange(0, i));
			this.sleepSpeedsScratch.length < r && (this.sleepSpeedsScratch = new Float32Array(Math.max(r, 64)), this.sleepWokeScratch = new Uint8Array(Math.max(r, 64)));
			let n = this.sleepSpeedsScratch.subarray(0, r), a = this.sleepWokeScratch.subarray(0, r);
			for (let e = 0; e < r; e++) n[e] = t[e * 20 + 11], a[e] = +(t[e * 20 + 18] > .5);
			o.unmap(), this.sleepPollInFlight = !1, e(n, a);
		}).catch(() => {
			this.sleepPollInFlight = !1;
		}), !0;
	}
	async readDiagnostics() {
		if (!this.res) return {
			activeVtPairs: 0,
			activeEePairs: 0,
			evaluatedContactVtPairs: 0,
			evaluatedContactEePairs: 0,
			evaluatedDatVtPairs: 0,
			evaluatedDatEePairs: 0,
			vtOverflow: 0,
			eeOverflow: 0,
			vtCapacity: 0,
			eeCapacity: 0,
			colliderCullOverflow: 0,
			invertedTetCount: 0,
			maxSpeed: 0,
			groupGradRms: [],
			groupLogScale: [],
			nanDetected: !1
		};
		let e = this.res, t = this.device, n = e.numGroups * 16, r = 64 + n, i = oe(r), a, o = !1;
		!this.diagStagingBusy && !this.disposed ? ((!this.diagStagingBuf || this.diagStagingSize < i) && (this.diagStagingBuf && this.diagStagingBuf.destroy(), this.diagStagingSize = Math.max(i, this.diagStagingSize * 2), this.diagStagingBuf = t.createBuffer({
			label: "nedo-diag-staging",
			size: this.diagStagingSize,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		})), a = this.diagStagingBuf, this.diagStagingBusy = !0) : (o = !0, a = t.createBuffer({
			label: "nedo-diag-readback",
			size: i,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		}));
		try {
			let i = t.createCommandEncoder({ label: "nedo-diag-copy" });
			i.copyBufferToBuffer(e.counters, 0, a, 0, 16), i.copyBufferToBuffer(e.counters, 280, a, 16, 16), i.copyBufferToBuffer(e.diagU32, 0, a, 32, 16), i.copyBufferToBuffer(e.refreshFlag, 0, a, 48, 16), i.copyBufferToBuffer(e.groupState, 0, a, 64, n), t.queue.submit([i.finish()]), await a.mapAsync(GPUMapMode.READ, 0, r);
			let o = a.getMappedRange(0, r), s = new Uint32Array(o), c = new Float32Array(o), l = Math.min(s[0], e.vtCap), u = Math.min(s[1], e.eeCap), d = s[2], f = s[3], p = Math.min(s[4], l), m = Math.min(s[5], u), h = Math.min(s[6], l), g = Math.min(s[7], u), _ = s[8], v = c[9], y = s[10] !== 0, b = s[14], x = [], S = [];
			for (let t = 0; t < e.numGroups; t++) {
				let e = 16 + t * 4;
				S.push([
					c[e],
					c[e + 1],
					c[e + 2]
				]), x.push(c[e + 3]);
			}
			return a.unmap(), {
				activeVtPairs: l,
				activeEePairs: u,
				evaluatedContactVtPairs: p,
				evaluatedContactEePairs: m,
				evaluatedDatVtPairs: h,
				evaluatedDatEePairs: g,
				vtOverflow: d,
				eeOverflow: f,
				vtCapacity: e.vtCap,
				eeCapacity: e.eeCap,
				colliderCullOverflow: b,
				invertedTetCount: _,
				maxSpeed: v,
				groupGradRms: x,
				groupLogScale: S,
				nanDetected: y
			};
		} finally {
			o ? a.destroy() : (this.diagStagingBusy = !1, this.disposed && (a.destroy(), this.diagStagingBuf = null));
		}
	}
	clearTopology() {
		if (!this.res) return;
		let e = this.res;
		this.res = null, this.hasInitialSnapshot = !1, this.hasValidBodyAabbs = !1, this.topologyEpoch = this.topologyEpoch + 1 >>> 0;
		for (let t of e.allBuffers) this.retiredBuffers.push(t);
		if (this.retiredBuffers.length > 0) {
			let e = this.retiredBuffers;
			this.retiredBuffers = [], this.device.queue.onSubmittedWorkDone().then(() => {
				for (let t of e) t.destroy();
			});
		}
	}
	destroyTopology() {
		if (this.res) {
			for (let e of this.res.allBuffers) e.destroy();
			this.res = null, this.hasInitialSnapshot = !1, this.hasValidBodyAabbs = !1, this.topologyEpoch = this.topologyEpoch + 1 >>> 0;
		}
	}
	dispose() {
		if (!this.disposed) {
			this.disposed = !0, this.destroyTopology(), this.rigid &&= (this.rigid.dispose(), null), this.standaloneColliders &&= (this.standaloneColliders.destroy(), null);
			for (let e of this.encodeRetiredPrev) e.destroy();
			this.encodeRetiredPrev = [];
			for (let e of this.encodeRetiredCurr) e.destroy();
			this.encodeRetiredCurr = [], this.lastEncodeRetiredEncoder = null;
			for (let e of this.retiredBuffers) e.destroy();
			this.retiredBuffers = [], this.uploadArena.destroy(), this.overflowStagingBuf.destroy(), this.readbackStagingBuf && !this.readbackStagingBusy && this.readbackStagingBuf.destroy(), this.readbackStagingBuf = null, this.diagStagingBuf && !this.diagStagingBusy && this.diagStagingBuf.destroy(), this.diagStagingBuf = null, this.telemetryStagingBuf && !this.telemetryStagingBusy && this.telemetryStagingBuf.destroy(), this.telemetryStagingBuf = null, this.sleepPollBuf && !this.sleepPollInFlight && this.sleepPollBuf.destroy(), this.sleepPollBuf = null, this.bodyAabbsStagingBuf && !this.bodyAabbsPollInFlight && this.bodyAabbsStagingBuf.destroy(), this.bodyAabbsStagingBuf = null;
			for (let e of this.triMeshes) e.nodesBuf.destroy(), e.vertsBuf.destroy(), e.trisBuf.destroy(), e.uniformBuf.destroy();
			this.triMeshes = [], this.weightsBuf !== this.weightsFp32Buf && this.weightsBuf.destroy(), this.weightsFp32Buf.destroy();
		}
	}
};
// src/core/World.ts
function On(e) {
	if (!e) return [
		0,
		0,
		0,
		1
	];
	let t = Math.hypot(e[0], e[1], e[2], e[3]);
	return t > 1e-12 ? [
		e[0] / t,
		e[1] / t,
		e[2] / t,
		e[3] / t
	] : [
		0,
		0,
		0,
		1
	];
}
function kn(e, t) {
	let n = Math.hypot(t[0], t[1], t[2], t[3]), r = n > 1e-12 ? t[0] / n : 0, i = n > 1e-12 ? t[1] / n : 0, a = n > 1e-12 ? t[2] / n : 0, o = n > 1e-12 ? t[3] / n : 1;
	return e[0] === r && e[1] === i && e[2] === a && e[3] === o ? !1 : (e[0] = r, e[1] = i, e[2] = a, e[3] = o, !0);
}
var An = 4096;
function jn(e) {
	let t = Math.hypot(e[0], e[1], e[2]);
	if (!(t > 1e-12)) throw new o(`Expected non-zero normal vector, got [${e.join(", ")}].`);
	return [
		e[0] / t,
		e[1] / t,
		e[2] / t
	];
}
function Mn(e, t, n) {
	if (e !== void 0) {
		if (e.length !== n) throw new o(`DeformableBody.reset ${t} length (${e.length}) must equal vertexCount * 3 (${n}).`);
		for (let r = 0; r < n; r++) if (!Number.isFinite(e[r])) throw new o(`DeformableBody.reset ${t}[${r}] must be finite (got ${e[r]}).`);
	}
}
function Nn(e) {
	let t = 0;
	for (let n = 0; n < e.length; n += 3) {
		let r = e[n], i = e[n + 1], a = e[n + 2], o = r * r + i * i + a * a;
		o > t && (t = o);
	}
	return Math.sqrt(t);
}
function Pn(e, t) {
	if (e === void 0) return 65535;
	if (!Number.isInteger(e) || e < 0 || e > 65535) throw new o(`${t} must be an integer in [0, 0xffff], got ${e}.`);
	return e & 65535;
}
function Fn(e, t) {
	return (e & 65535 | (t & 65535) << 16) >>> 0;
}
var In = 0, Ln = 1, Rn = 2, zn = 3, Bn = 4, Vn = 1, Hn = 32768, Un = 268435456, Wn = 536870912;
function Gn(e, t, n, r, i, a = !1, o = !1, s = !1) {
	return ((e ? 0x80000000 : 0) | (t ? 0x40000000 : 0) | (o ? Wn : 0) | (s ? Un : 0) | (n & 4095) << 16 | (a ? Hn : 0) | (r & 16383) << 1 | (i ? Vn : 0)) >>> 0;
}
var Kn = {
	iterations: 10,
	scaleBy: "world",
	historyAtStepStart: "carry",
	contactStiffness: 3e4,
	contactDamping: 0,
	contactMargin: .0025,
	rigidContact: !0,
	contactDetectionMargin: .01,
	contactCapacity: 4096
}, qn = {
	dat: !0,
	datGamma: .85,
	tetInversionGuard: !0,
	tetMinJacobian: .05,
	selfContact: !0,
	refreshMode: "dat-exact",
	queryRadius: .01,
	clothContactRadius: .002,
	clothContactStiffness: 1e3,
	bodyContactRadius: .002,
	bodyContactStiffness: 1e3,
	analyticSurfaceContact: !1,
	frictionEps: .01,
	edgeEps: 1e-5,
	filterRings: 1,
	restExclusionRadius: 0,
	vtPairCapacity: 65536,
	eePairCapacity: 131072
}, Jn = class {
	device;
	backend;
	precision;
	fixedDt;
	ownsDevice;
	weights;
	rigidWeights;
	gpu;
	_simTime = 0;
	_stepCount = 0;
	_accumulator = 0;
	_isDisposed = !1;
	_lastSubstepCount = 0;
	_lastEncodeMs = 0;
	_contactOverflowCount = 0;
	_overflowStepToken = 0;
	_consumedOverflowToken = -1;
	_rigidOverflowStepToken = 0;
	_consumedRigidOverflowToken = -1;
	gravity;
	maxSubsteps;
	overloadPolicy;
	solverIterations;
	initialization;
	kinematicInterpolation;
	_lastNanEmittedStep = -1;
	tmInterpScratch = /* @__PURE__ */ new Map();
	contact;
	rigidCfg;
	sleepingCfg;
	groupQuietTime = [];
	groupSleeping = [];
	groupWakeEpoch = [];
	sleepPollEpochs = /* @__PURE__ */ new Uint32Array(8);
	sleepStepsSincePoll = 0;
	gpuWakePendingSteps = 0;
	nextId = 1;
	bodies = [];
	bodyHandleMap = /* @__PURE__ */ new WeakMap();
	analyticColliders = [];
	colliderHandleIds = /* @__PURE__ */ new WeakMap();
	triMeshColliders = /* @__PURE__ */ new Map();
	springs = [];
	springHandleMap = /* @__PURE__ */ new WeakMap();
	movedSpringCount = 0;
	surfaceAttachments = [];
	stitches = [];
	rigidBodies = [];
	rigidHandleMap = /* @__PURE__ */ new WeakMap();
	joints = [];
	jointHandleMap = /* @__PURE__ */ new WeakMap();
	attachments = [];
	topologyDirty = !1;
	rigidTopologyDirty = !1;
	rigidExtWrenchDirty = !1;
	extForceDirty = !1;
	materialDirty = !1;
	collidersDirty = !1;
	constraintsDirty = !1;
	surfAttDirty = !1;
	animTargetsDirty = !1;
	animRestDirty = !0;
	stepPinsMoved = !1;
	stepPinMaxDisp = 0;
	ballisticSpeedFloor = 0;
	filtersDirty = !1;
	bodyFlagsDirty = !1;
	renderExportStale = !1;
	patchOpsU32 = /* @__PURE__ */ new Uint32Array(2048);
	patchOpsF32 = new Float32Array(this.patchOpsU32.buffer);
	pendingPatchCount = 0;
	pendingPinSlot = /* @__PURE__ */ new Map();
	pendingImpulseSlot = /* @__PURE__ */ new Map();
	pendingMassSlot = /* @__PURE__ */ new Map();
	pendingRangeImpulses = [];
	pendingRangeMassScales = [];
	cpuState = null;
	cpuRigidScene = null;
	rigidExtWrenchScratch = /* @__PURE__ */ new Float32Array();
	lastCpuGradRms = [];
	lastCpuLogScale = [];
	extForceScratch = /* @__PURE__ */ new Float32Array(1024);
	vertPropsScratch = /* @__PURE__ */ new Float32Array();
	clothMatScratch = /* @__PURE__ */ new Float32Array();
	hingeMatScratch = /* @__PURE__ */ new Float32Array();
	tetDataScratch = /* @__PURE__ */ new Float32Array();
	bodyParamsScratch = /* @__PURE__ */ new Float32Array();
	analyticScratch = /* @__PURE__ */ new Float32Array(448);
	analyticScratchU32 = new Uint32Array(this.analyticScratch.buffer);
	springScratch = /* @__PURE__ */ new Float32Array(1280);
	springScratchU32 = new Uint32Array(this.springScratch.buffer);
	stitchScratch = /* @__PURE__ */ new Float32Array(512);
	stitchScratchU32 = new Uint32Array(this.stitchScratch.buffer);
	surfAttScratch = /* @__PURE__ */ new Float32Array(768);
	surfAttScratchU32 = new Uint32Array(this.surfAttScratch.buffer);
	animTargetScratch = /* @__PURE__ */ new Float32Array();
	_stepExportOpts = { exportRender: !0 };
	_stepInterpWindow = {
		stepOffset: 0,
		totalSteps: 1,
		movedCols: !1,
		movedPins: !1,
		movedSprings: !1,
		movedAnim: !1,
		isFirstBatch: !0,
		isLastBatch: !0
	};
	_gpuStepUniforms = {
		dt: 1 / 300,
		gravity: [
			0,
			-9.81,
			0
		],
		initMode: 0,
		iterations: 5,
		dat: !0,
		datGamma: .85,
		tetInversionGuard: !0,
		tetMinJacobian: .05,
		selfContact: !0,
		refreshMode: "dat-exact",
		queryRadius: .01,
		clothContactRadius: .002,
		clothContactStiffness: 1e3,
		bodyContactRadius: .002,
		maxBodyContactRadius: .002,
		bodyContactStiffness: 1e3,
		analyticSurfaceContact: !1,
		frictionEps: .01,
		edgeEps: 1e-5,
		numAnalyticColliders: 0,
		numPlaneColliders: 0,
		numNonPlaneColliders: 0,
		numSprings: 0,
		numStitches: 0,
		numSurfaceAttachments: 0,
		animInterpAlpha: 1,
		hasAnimatedLaplacian: !1,
		needAnimRestShapeUpdate: !1,
		hasAnyPinned: !1,
		aabbPad: .06,
		sleepingEnabled: !1,
		sleepSpeedThreshold: .01,
		rigidIterations: 10
	};
	sleepGroupMaxScratch = /* @__PURE__ */ new Float32Array(8);
	sleepGroupForceScratch = /* @__PURE__ */ new Uint8Array(8);
	sleepGroupEnabledScratch = /* @__PURE__ */ new Uint8Array(8);
	wakeVisitedScratch = /* @__PURE__ */ new Uint8Array(8);
	wakeQueueScratch = /* @__PURE__ */ new Int32Array(8);
	packedSurfFaces3 = /* @__PURE__ */ new Uint32Array();
	packedSurfEdges = /* @__PURE__ */ new Uint32Array();
	packedRestPos = /* @__PURE__ */ new Float32Array();
	packedVertRestExcl = void 0;
	packedVertBodyIds = void 0;
	packedVertCount = 0;
	packedNumGroups = 1;
	packedClothFaceCount = 0;
	packedHingeCount = 0;
	packedTetCount = 0;
	listeners = /* @__PURE__ */ new Map();
	constructor(e, t, n, r, i, a, s, c = null) {
		this.device = e, this.ownsDevice = t, this.backend = n, this.precision = r, this.weights = i, this.rigidWeights = c, this.fixedDt = a.fixedDt ?? 1 / 300, this.maxSubsteps = a.maxSubsteps ?? 6, this.overloadPolicy = a.overloadPolicy ?? "drop", this.solverIterations = a.solverIterations ?? 5, this.initialization = a.initialization ?? "adaptive", this.kinematicInterpolation = a.kinematicInterpolation ?? !1, this.gravity = a.gravity ? [
			a.gravity[0],
			a.gravity[1],
			a.gravity[2]
		] : [
			0,
			-9.81,
			0
		], this.contact = {
			...qn,
			...a.contact ?? {}
		};
		let l = typeof a.rigid == "object" && a.rigid !== null ? a.rigid : {};
		if (this.rigidCfg = {
			iterations: l.iterations ?? Kn.iterations,
			scaleBy: l.scaleBy ?? Kn.scaleBy,
			historyAtStepStart: l.historyAtStepStart ?? Kn.historyAtStepStart,
			contactStiffness: l.contactStiffness ?? Kn.contactStiffness,
			contactDamping: l.contactDamping ?? Kn.contactDamping,
			contactMargin: l.contactMargin ?? Kn.contactMargin,
			rigidContact: l.rigidContact ?? Kn.rigidContact,
			contactDetectionMargin: l.contactDetectionMargin ?? Kn.contactDetectionMargin,
			contactCapacity: l.contactCapacity ?? Kn.contactCapacity
		}, this.rigidCfg.iterations < 1 || this.rigidCfg.iterations > 100) throw new o(`rigid.iterations must be in [1, 100] (got ${this.rigidCfg.iterations}).`);
		if (!Number.isFinite(this.rigidCfg.contactDetectionMargin) || this.rigidCfg.contactDetectionMargin < 0) throw new o(`rigid.contactDetectionMargin must be finite and >= 0 (got ${this.rigidCfg.contactDetectionMargin}).`);
		if (!Number.isInteger(this.rigidCfg.contactCapacity) || this.rigidCfg.contactCapacity < 1) throw new o(`rigid.contactCapacity must be an integer >= 1 (got ${this.rigidCfg.contactCapacity}).`);
		if (this.sleepingCfg = {
			enabled: a.sleeping?.enabled ?? !1,
			speedThreshold: a.sleeping?.speedThreshold ?? .01,
			quietTime: a.sleeping?.quietTime ?? .5
		}, !(this.fixedDt > 0) || !Number.isFinite(this.fixedDt)) throw new o(`fixedDt must be finite and > 0 (got ${this.fixedDt}).`);
		if (this.solverIterations < 1 || this.solverIterations > 100) throw new o(`solverIterations must be in [1, 100] (got ${this.solverIterations}).`);
		if (!Number.isSafeInteger(this.maxSubsteps) || this.maxSubsteps < 1) throw new o(`maxSubsteps must be a positive safe integer (got ${this.maxSubsteps}).`);
		let u = this.contact;
		if (!Number.isFinite(u.bodyContactRadius) || u.bodyContactRadius <= 0) throw new o(`contact.bodyContactRadius must be finite and > 0 (got ${u.bodyContactRadius}).`);
		if (!Number.isFinite(u.clothContactRadius) || u.clothContactRadius <= 0) throw new o(`contact.clothContactRadius must be finite and > 0 (got ${u.clothContactRadius}).`);
		if (!Number.isFinite(u.queryRadius) || u.queryRadius < 0) throw new o(`contact.queryRadius must be finite and >= 0 (got ${u.queryRadius}).`);
		if (!Number.isFinite(u.bodyContactStiffness) || u.bodyContactStiffness < 0) throw new o(`contact.bodyContactStiffness must be finite and >= 0 (got ${u.bodyContactStiffness}).`);
		if (!Number.isFinite(u.clothContactStiffness) || u.clothContactStiffness < 0) throw new o(`contact.clothContactStiffness must be finite and >= 0 (got ${u.clothContactStiffness}).`);
		if (!Number.isFinite(u.frictionEps) || u.frictionEps <= 0) throw new o(`contact.frictionEps must be finite and > 0 (got ${u.frictionEps}).`);
		if (!Number.isFinite(u.edgeEps) || u.edgeEps <= 0) throw new o(`contact.edgeEps must be finite and > 0 (got ${u.edgeEps}).`);
		if (!Number.isFinite(u.datGamma) || u.datGamma <= 0 || u.datGamma > 1) throw new o(`contact.datGamma must be finite and in (0, 1] (got ${u.datGamma}).`);
		if (!Number.isFinite(u.tetMinJacobian) || u.tetMinJacobian <= 0 || u.tetMinJacobian >= 1) throw new o(`contact.tetMinJacobian must be finite and in (0, 1) (got ${u.tetMinJacobian}).`);
		if (!Number.isInteger(u.filterRings) || u.filterRings < 0) throw new o(`contact.filterRings must be an integer >= 0 (got ${u.filterRings}).`);
		if (!Number.isFinite(u.restExclusionRadius) || u.restExclusionRadius < 0) throw new o(`contact.restExclusionRadius must be finite and >= 0 (got ${u.restExclusionRadius}).`);
		if (!Number.isInteger(u.vtPairCapacity) || u.vtPairCapacity < 1) throw new o(`contact.vtPairCapacity must be an integer >= 1 (got ${u.vtPairCapacity}).`);
		if (!Number.isInteger(u.eePairCapacity) || u.eePairCapacity < 1) throw new o(`contact.eePairCapacity must be an integer >= 1 (got ${u.eePairCapacity}).`);
		if (!Number.isFinite(this.sleepingCfg.speedThreshold) || this.sleepingCfg.speedThreshold < 0) throw new o(`sleeping.speedThreshold must be finite and >= 0 (got ${this.sleepingCfg.speedThreshold}).`);
		if (!Number.isFinite(this.sleepingCfg.quietTime) || this.sleepingCfg.quietTime < 0) throw new o(`sleeping.quietTime must be finite and >= 0 (got ${this.sleepingCfg.quietTime}).`);
		this.gpu = s, e && e.lost.then((e) => {
			this._isDisposed || this.emit("deviceLost", {
				reason: e.reason ?? "unknown",
				message: e.message || "WebGPU device lost."
			});
		});
	}
	get simTime() {
		return this._simTime;
	}
	get stepCount() {
		return this._stepCount;
	}
	get isDisposed() {
		return this._isDisposed;
	}
	get _gpuBackend() {
		return this.gpu;
	}
	_getBodyOffsets(e) {
		this.ensureTopologyBuilt();
		let t = this.bodyHandleMap.get(e);
		if (!t || t.disposed) throw new o("Body does not belong to this World or was disposed.");
		return {
			vertOffset: t.vertOffset,
			tetOffset: t.tetOffset,
			vertexCount: t.vertexCount,
			tetCount: t.tetTopo?.numTets ?? 0
		};
	}
	_getBodyTetrahedra(e) {
		let t = this.bodyHandleMap.get(e);
		return !t || t.disposed || !t.tetTopo ? null : t.tetTopo.tets;
	}
	_readBodyPositionsSync(e, t, n) {
		this.ensureTopologyBuilt();
		let r = this.bodyHandleMap.get(e);
		if (!r || r.disposed) throw new o("Body does not belong to this World or was disposed.");
		return this.cpuState ? t.set(this.cpuState.positions.subarray(r.vertOffset * 3, (r.vertOffset + r.vertexCount) * 3)) : t.set(r.positions), n && fe(t, r.clothTopo?.faces ?? r.tetTopo.surfaceFaces, n), t;
	}
	assertNotDisposed() {
		if (this._isDisposed) throw new o("Cannot operate on a disposed World.");
	}
	on(e, t) {
		let n = this.listeners.get(e);
		n || (n = /* @__PURE__ */ new Set(), this.listeners.set(e, n));
		let r = t;
		return n.add(r), () => n.delete(r);
	}
	emit(e, t) {
		let n = this.listeners.get(e);
		if (n) for (let e of n) e(t);
	}
	setGravity(e) {
		this.assertNotDisposed(), this.gravity[0] = e[0], this.gravity[1] = e[1], this.gravity[2] = e[2], this.wakeAll();
	}
	isBodyRenderExportActive(e) {
		return e.readbackStreamRefs > 0 ? !0 : e.explicitRenderExport ? e.renderExport : e.embeddedSkinRefs > 0 && e.directRenderRefs === 0 ? !1 : e.renderExport;
	}
	flushRenderExportImmediate(e) {
		if (!this.gpu || !this.device || !this.gpu.hasTopology || this.topologyDirty) return;
		if (e) {
			this.syncDynamicStateToBackend(e), this.gpu.encodeRenderExport(e, !0), this.renderExportStale = !1;
			return;
		}
		let t = this.device.createCommandEncoder({ label: "nedo-refresh-export" });
		this.syncDynamicStateToBackend(t), this.gpu.encodeRenderExport(t, !0), this.device.queue.submit([t.finish()]), this.gpu.schedulePostSubmitTasks(), this.renderExportStale = !1;
	}
	_ensureTopologyBuilt() {
		this.topologyDirty && this.ensureTopologyBuilt();
	}
	_registerThreeBindingConsumer(e, t, n) {
		let r = this.bodyHandleMap.get(e);
		if (!r || r.disposed) return;
		let i = this.isBodyRenderExportActive(r);
		t === "embedded" ? r.embeddedSkinRefs++ : r.directRenderRefs++;
		let a = this.isBodyRenderExportActive(r);
		a !== i && (r.flagsDirty = !0, this.bodyFlagsDirty = !0, a && r.hasLiveState && this.flushRenderExportImmediate(n));
	}
	_unregisterThreeBindingConsumer(e, t, n) {
		let r = this.bodyHandleMap.get(e);
		if (!r) return;
		let i = this.isBodyRenderExportActive(r);
		t === "embedded" ? r.embeddedSkinRefs = Math.max(0, r.embeddedSkinRefs - 1) : r.directRenderRefs = Math.max(0, r.directRenderRefs - 1), !r.disposed && this.isBodyRenderExportActive(r) !== i && (r.flagsDirty = !0, this.bodyFlagsDirty = !0, this.isBodyRenderExportActive(r) && r.hasLiveState && this.flushRenderExportImmediate(n));
	}
	_registerReadbackStreamConsumer(e, t) {
		let n = this.bodyHandleMap.get(e);
		if (!n || n.disposed) return;
		let r = this.isBodyRenderExportActive(n);
		n.readbackStreamRefs++;
		let i = this.isBodyRenderExportActive(n);
		i !== r && (n.flagsDirty = !0, this.bodyFlagsDirty = !0, i && n.hasLiveState && this.flushRenderExportImmediate(t));
	}
	_unregisterReadbackStreamConsumer(e) {
		let t = this.bodyHandleMap.get(e);
		if (!t) return;
		let n = this.isBodyRenderExportActive(t);
		t.readbackStreamRefs = Math.max(0, t.readbackStreamRefs - 1), !t.disposed && this.isBodyRenderExportActive(t) !== n && (t.flagsDirty = !0, this.bodyFlagsDirty = !0);
	}
	_consumeFrameSubsteps(e) {
		if (this.assertNotDisposed(), this.bodies.length === 0 && this.rigidBodies.length === 0) return this._lastSubstepCount = 0, 0;
		if (!(e > 0) || !Number.isFinite(e)) return 0;
		let t = Math.min(e, .1);
		this._accumulator += t;
		let n = this._accumulator / this.fixedDt, r = Math.round(n), i = 4 * 2 ** -52 * Math.max(1, n), a = Math.abs(n - r) <= i ? r : Math.floor(n);
		return a > this.maxSubsteps ? (a = this.maxSubsteps, this._accumulator = this.overloadPolicy === "drop" ? 0 : Math.max(0, this._accumulator - a * this.fixedDt)) : this._accumulator = Math.max(0, this._accumulator - a * this.fixedDt), a === 0 && (this._lastSubstepCount = 0), a;
	}
	_encodeStepIntoWithMonitoring(e, t, n) {
		if (this.encodeStepInternal(e, t, void 0, n ?? null, !0), !this.gpu || !this.device) return () => {};
		let r = this.gpu.hasTopology ? this.gpu.encodeOverflowCopyIfIdle(e) : null, i = this._overflowStepToken, a = this.rigidCfg.rigidContact && this.rigidBodies.length > 0 ? this.gpu.getRigidPipeline() : null, o = a ? a.encodeOverflowCopyIfIdle(e) : null, s = this._rigidOverflowStepToken;
		return () => {
			if (this.gpu && !this._isDisposed && (this.gpu.schedulePostSubmitTasks(), r && this.gpu.finishOverflowPollAsync(r, (e, t, n, r, a) => {
				a && this.emitNanOnce(), (e > 0 || t > 0) && this.consumeOverflowIncident(i, e, t, n, r, a);
			}), a && o && a.finishOverflowPollAsync(o, (e, t, n, r) => {
				this.consumeRigidOverflowIncident(s, e, t, n, r);
			}), this.sleepingCfg.enabled && this.gpu.hasTopology && (this.gpuWakePendingSteps > 0 && (this.gpuWakePendingSteps = Math.max(0, this.gpuWakePendingSteps - t)), this.sleepStepsSincePoll += t, this.sleepStepsSincePoll >= 10))) {
				let e = this.sleepStepsSincePoll * this.fixedDt, t = this.snapshotSleepPollEpochs();
				this.gpu.pollBodyMaxSpeedsAsync((n, r) => {
					this.updateSleepFromBodySpeeds(n, e, r, t);
				}) && (this.sleepStepsSincePoll = 0);
			}
		};
	}
	_stepAndSyncWebGPU(e, t) {
		if (this.assertNotDisposed(), !this.gpu || !this.device || e <= 0 || this.bodies.length === 0 && this.rigidBodies.length === 0) return () => {};
		if (this.allGroupsSleeping()) {
			let n = this.device.createCommandEncoder({ label: "nedo-step-and-sync-sleep" });
			return this.bodyFlagsDirty && this.gpu.hasTopology && this.syncDynamicStateToBackend(n), t(n), this.device.queue.submit([n.finish()]), this._stepCount += e, this._simTime += e * this.fixedDt, this._lastSubstepCount = 0, this._lastEncodeMs = 0, () => {};
		}
		let n = this.hasMovedColliders(), r = this.hasMovedPins(), i = this.hasMovedSprings(), a = this.hasMovedAnimBodies();
		e > 1 && this.kinematicInterpolation && (n || r || i || a) && (n && this.snapshotColliderInterpEndpoints(), i && this.snapshotSpringInterpEndpoints());
		let o = 0, s = e, c = () => {};
		for (; s > 0;) {
			let l = Math.min(s, 16), u = o === 0, d = s === l, f = this._stepInterpWindow;
			f.stepOffset = o, f.totalSteps = e, f.movedCols = n, f.movedPins = r, f.movedSprings = i, f.movedAnim = a, f.isFirstBatch = u, f.isLastBatch = d;
			let p = this.device.createCommandEncoder({ label: d ? "nedo-step-and-sync" : "nedo-world-step" });
			d ? (c = this._encodeStepIntoWithMonitoring(p, l, f), t(p), this.device.queue.submit([p.finish()])) : (this._stepExportOpts.exportRender = !1, this.encodeStepInternal(p, l, this._stepExportOpts, f, !1), this.device.queue.submit([p.finish()]), this.gpu.schedulePostSubmitTasks()), o += l, s -= l;
		}
		return c;
	}
	syncCpuBodyFlags(e) {
		if (!this.cpuState || !e.hasLiveState) return;
		let t = +!e.enabled, n = !e.enabled || this.sleepingCfg.enabled && this.groupSleeping[e.solverGroup] ? 1 : 0, r = e.vertOffset + e.vertexCount;
		this.cpuState.inactive && this.cpuState.inactive.fill(n, e.vertOffset, r), this.cpuState.disabled && this.cpuState.disabled.fill(t, e.vertOffset, r), e.flagsDirty = !1;
	}
	snapshotSleepPollEpochs() {
		let e = Math.max(this.packedNumGroups, this.groupWakeEpoch.length);
		this.sleepPollEpochs.length < e && (this.sleepPollEpochs = new Uint32Array(Math.max(e, this.sleepPollEpochs.length * 2)));
		for (let t = 0; t < e; t++) this.sleepPollEpochs[t] = this.groupWakeEpoch[t] ?? 0;
		return e;
	}
	wakeAll() {
		let e = !1, t = Math.max(this.packedNumGroups, this.groupSleeping.length);
		for (; this.groupWakeEpoch.length < t;) this.groupWakeEpoch.push(0);
		for (let e = 0; e < t; e++) this.groupWakeEpoch[e] = this.groupWakeEpoch[e] + 1 >>> 0;
		for (let t = 0; t < this.groupSleeping.length; t++) this.groupSleeping[t] && (this.groupSleeping[t] = !1, e = !0), this.groupQuietTime[t] = 0;
		if (this.sleepStepsSincePoll = 0, e) {
			for (let e = 0; e < this.bodies.length; e++) {
				let t = this.bodies[e];
				t.flagsDirty = !0, this.cpuState && t.hasLiveState && this.syncCpuBodyFlags(t);
			}
			this.bodyFlagsDirty = !0;
		}
	}
	wakeGroup(e) {
		if (e < 0) return;
		if (this.stitches.length === 0) {
			for (; this.groupWakeEpoch.length <= e;) this.groupWakeEpoch.push(0);
			if (this.groupWakeEpoch[e] = this.groupWakeEpoch[e] + 1 >>> 0, e < this.groupSleeping.length) {
				let t = this.groupSleeping[e];
				if (this.groupSleeping[e] = !1, this.groupQuietTime[e] = 0, t) {
					for (let t = 0; t < this.bodies.length; t++) {
						let n = this.bodies[t];
						n.solverGroup === e && (n.flagsDirty = !0, this.cpuState && n.hasLiveState && this.syncCpuBodyFlags(n));
					}
					this.bodyFlagsDirty = !0;
				}
			}
			return;
		}
		let t = Math.max(e, this.packedNumGroups - 1, this.groupSleeping.length - 1);
		for (let e = 0; e < this.stitches.length; e++) {
			let n = this.stitches[e];
			n.bodyA.solverGroup > t && (t = n.bodyA.solverGroup), n.bodyB.solverGroup > t && (t = n.bodyB.solverGroup);
		}
		let n = t + 1;
		if (this.wakeVisitedScratch.length < n) {
			let e = Math.max(n, this.wakeVisitedScratch.length * 2);
			this.wakeVisitedScratch = new Uint8Array(e), this.wakeQueueScratch = new Int32Array(e);
		}
		let r = this.wakeVisitedScratch, i = this.wakeQueueScratch;
		r.fill(0, 0, n);
		let a = 0, o = 0;
		for (r[e] = 1, i[o++] = e; a < o;) {
			let e = i[a++];
			for (let t = 0; t < this.stitches.length; t++) {
				let n = this.stitches[t];
				if (!n.enabled || n.stiffness <= 0 || !n.bodyA.enabled || !n.bodyB.enabled) continue;
				let a = n.bodyA.solverGroup, s = n.bodyB.solverGroup;
				a === e && s >= 0 && r[s] === 0 ? (r[s] = 1, i[o++] = s) : s === e && a >= 0 && r[a] === 0 && (r[a] = 1, i[o++] = a);
			}
		}
		for (; this.groupWakeEpoch.length < n;) this.groupWakeEpoch.push(0);
		let s = !1;
		for (let e = 0; e < o; e++) {
			let t = i[e];
			this.groupWakeEpoch[t] = this.groupWakeEpoch[t] + 1 >>> 0, t < this.groupSleeping.length && (this.groupSleeping[t] && (s = !0), this.groupSleeping[t] = !1, this.groupQuietTime[t] = 0);
		}
		if (s) {
			for (let e = 0; e < this.bodies.length; e++) {
				let t = this.bodies[e];
				t.solverGroup >= 0 && t.solverGroup < n && r[t.solverGroup] !== 0 && (t.flagsDirty = !0, this.cpuState && t.hasLiveState && this.syncCpuBodyFlags(t));
			}
			this.bodyFlagsDirty = !0;
		}
	}
	_getBodyStateEpoch(e) {
		for (let t = 0; t < this.bodies.length; t++) if (this.bodies[t].id === e) return this.bodies[t].stateEpoch;
		return 0;
	}
	_isBodyAabbReady(e) {
		for (let t = 0; t < this.bodies.length; t++) {
			let n = this.bodies[t];
			if (n.id === e) return n.enabled && n.aabbGpuEpoch === n.stateEpoch;
		}
		return !1;
	}
	wakeCpuNeighborsOf(e) {
		let t = this.cpuState;
		if (!t || !this.sleepingCfg.enabled || !e.hasLiveState) return;
		let n = t.positions, r = Math.max(this.contact.queryRadius, this.contact.bodyContactRadius) + .05, i = 1e400, a = 1e400, o = 1e400, s = -1e400, c = -1e400, l = -1e400, u = e.vertOffset + e.vertexCount;
		for (let t = e.vertOffset; t < u; t++) {
			let e = n[t * 3], r = n[t * 3 + 1], u = n[t * 3 + 2];
			e < i && (i = e), e > s && (s = e), r < a && (a = r), r > c && (c = r), u < o && (o = u), u > l && (l = u);
		}
		i -= r, a -= r, o -= r, s += r, c += r, l += r;
		for (let t = 0; t < this.bodies.length; t++) {
			let r = this.bodies[t];
			if (r === e || !r.enabled || !r.hasLiveState || !this.groupSleeping[r.solverGroup] || (r.collisionGroup & e.collisionMask) === 0 || (e.collisionGroup & r.collisionMask) === 0) continue;
			let u = 1e400, d = 1e400, f = 1e400, p = -1e400, m = -1e400, h = -1e400, g = r.vertOffset + r.vertexCount;
			for (let e = r.vertOffset; e < g; e++) {
				let t = n[e * 3], r = n[e * 3 + 1], i = n[e * 3 + 2];
				t < u && (u = t), t > p && (p = t), r < d && (d = r), r > m && (m = r), i < f && (f = i), i > h && (h = i);
			}
			p >= i && u <= s && m >= a && d <= c && h >= o && f <= l && this.wakeGroup(r.solverGroup);
		}
	}
	wakeCpuOverlappingBodies() {
		let e = this.cpuState, t = !!(this.cpuRigidScene && this.cpuRigidScene.shapes.length > 0), n = !!(this.cpuRigidScene && this.cpuRigidScene.attachments.length > 0);
		if (!e || !this.sleepingCfg.enabled || this.bodies.length < 2 && !t && !n) return;
		let r = !1;
		for (let e = 0; e < this.bodies.length; e++) {
			let t = this.bodies[e];
			if (t.enabled && this.groupSleeping[t.solverGroup]) {
				r = !0;
				break;
			}
		}
		if (!r) return;
		let i = this.fixedDt, a = this.sleepingCfg.speedThreshold * this.sleepingCfg.speedThreshold, o = Math.max(1e-10, this.sleepingCfg.speedThreshold * i * (this.sleepingCfg.speedThreshold * i));
		if (n && this.cpuRigidScene) {
			let n = this.cpuRigidScene;
			for (let t = 0; t < this.attachments.length; t++) {
				let r = this.attachments[t];
				if (r.disposed || !r.enabled || r.stiffness <= 0 || !r.deformable.enabled || !this.groupSleeping[r.deformable.solverGroup]) continue;
				let i = r.body.index;
				if (i < 0 || i >= n.numBodies) continue;
				let s = n.bodyPos[i * 3], c = n.bodyPos[i * 3 + 1], l = n.bodyPos[i * 3 + 2], u = n.bodyPosPrev[i * 3], d = n.bodyPosPrev[i * 3 + 1], f = n.bodyPosPrev[i * 3 + 2], p = n.bodyRot[i * 4], m = n.bodyRot[i * 4 + 1], h = n.bodyRot[i * 4 + 2], g = n.bodyRot[i * 4 + 3], _ = n.bodyRotPrev[i * 4], v = n.bodyRotPrev[i * 4 + 1], y = n.bodyRotPrev[i * 4 + 2], b = n.bodyRotPrev[i * 4 + 3], x = r.localPoint[0], S = r.localPoint[1], C = r.localPoint[2], w = 2 * (m * C - h * S), T = 2 * (h * x - p * C), E = 2 * (p * S - m * x), D = x + g * w + (m * E - h * T), O = S + g * T + (h * w - p * E), k = C + g * E + (p * T - m * w), A = s + D, j = c + O, M = l + k, N = 2 * (v * C - y * S), P = 2 * (y * x - _ * C), F = 2 * (_ * S - v * x), I = u + x + b * N + (v * F - y * P), L = d + S + b * P + (y * N - _ * F), R = f + C + b * F + (_ * P - v * N), z = A - I, B = j - L, V = M - R, H = z * z + B * B + V * V > o;
				if (!H && !n.bodyKinematic[i]) {
					let e = n.bodyLinVel[i * 3], t = n.bodyLinVel[i * 3 + 1], r = n.bodyLinVel[i * 3 + 2], o = n.bodyAngVel[i * 3], s = n.bodyAngVel[i * 3 + 1], c = n.bodyAngVel[i * 3 + 2], l = e + (s * k - c * O), u = t + (c * D - o * k), d = r + (o * O - s * D);
					H = l * l + u * u + d * d > a;
				}
				H && (this.wakeGroup(r.deformable.solverGroup), e.contactSnapshot = null);
			}
			r = !1;
			for (let e = 0; e < this.bodies.length; e++) {
				let t = this.bodies[e];
				if (t.enabled && this.groupSleeping[t.solverGroup]) {
					r = !0;
					break;
				}
			}
			if (!r || this.bodies.length < 2 && !t) return;
		}
		let s = this.bodies.length, c = new Float32Array(s), l = new Float32Array(s), u = new Float32Array(s), d = new Float32Array(s), f = new Float32Array(s), p = new Float32Array(s), m = Math.max(this.contact.queryRadius, this.contact.bodyContactRadius, .02) + .03;
		for (let t = 0; t < s; t++) {
			let n = this.bodies[t];
			if (!n.enabled || !n.hasLiveState) continue;
			let r = 1e400, a = 1e400, o = 1e400, s = -1e400, h = -1e400, g = -1e400, _ = n.vertOffset, v = !!this.groupSleeping[n.solverGroup];
			for (let t = 0; t < n.vertexCount; t++) {
				let c = (_ + t) * 3, l = e.positions[c], u = e.positions[c + 1], d = e.positions[c + 2];
				if (l < r && (r = l), u < a && (a = u), d < o && (o = d), l > s && (s = l), u > h && (h = u), d > g && (g = d), !v) {
					let f = l + e.velocities[c] * i, p = u + e.velocities[c + 1] * i, m = d + e.velocities[c + 2] * i;
					n.kind === "animated" && e.animNextTarget && !e.pinned[_ + t] && (f = e.animNextTarget[c], p = e.animNextTarget[c + 1], m = e.animNextTarget[c + 2]), f < r && (r = f), p < a && (a = p), m < o && (o = m), f > s && (s = f), p > h && (h = p), m > g && (g = m);
				}
			}
			c[t] = r - m, l[t] = a - m, u[t] = o - m, d[t] = s + m, f[t] = h + m, p[t] = g + m;
		}
		for (let n = 0; n < s; n++) {
			let r = this.bodies[n];
			if (!r.enabled || !r.hasLiveState || !this.groupSleeping[r.solverGroup]) continue;
			let m = !1;
			for (let t = 0; t < s; t++) {
				if (t === n) continue;
				let i = this.bodies[t];
				if (i.enabled && i.hasLiveState && !this.groupSleeping[i.solverGroup] && (r.collisionGroup & i.collisionMask) !== 0 && (i.collisionGroup & r.collisionMask) !== 0 && d[n] >= c[t] && c[n] <= d[t] && f[n] >= l[t] && l[n] <= f[t] && p[n] >= u[t] && u[n] <= p[t]) {
					this.wakeGroup(r.solverGroup), e.contactSnapshot = null, m = !0;
					break;
				}
			}
			if (!m && t && this.cpuRigidScene) {
				let t = this.cpuRigidScene;
				for (let s = 0; s < t.shapes.length; s++) {
					let m = t.shapes[s], h = m.bodyIndex, g = t.bodyCollisionGroup[h] ?? 65535, _ = t.bodyCollisionMask[h] ?? 65535;
					if ((r.collisionGroup & _) === 0 || (g & r.collisionMask) === 0) continue;
					let v = t.bodyPos[h * 3], y = t.bodyPos[h * 3 + 1], b = t.bodyPos[h * 3 + 2], x = t.bodyPosPrev[h * 3], S = t.bodyPosPrev[h * 3 + 1], C = t.bodyPosPrev[h * 3 + 2], w = t.bodyRot[h * 4], T = t.bodyRot[h * 4 + 1], E = t.bodyRot[h * 4 + 2], D = t.bodyRot[h * 4 + 3], O = t.bodyRotPrev[h * 4], k = t.bodyRotPrev[h * 4 + 1], A = t.bodyRotPrev[h * 4 + 2], j = t.bodyRotPrev[h * 4 + 3], M = (v - x) * (v - x) + (y - S) * (y - S) + (b - C) * (b - C), N = Math.abs(w * O + T * k + E * A + D * j), P = t.bodyLinVel[h * 3], F = t.bodyLinVel[h * 3 + 1], I = t.bodyLinVel[h * 3 + 2], L = t.bodyAngVel[h * 3], R = t.bodyAngVel[h * 3 + 1], z = t.bodyAngVel[h * 3 + 2];
					if (!(M > o || N < .999999 || !t.bodyKinematic[h] && (P * P + F * F + I * I > a || L * L + R * R + z * z > 1e-6))) continue;
					let B = m.localPos[0], V = m.localPos[1], H = m.localPos[2], U = 2 * (T * H - E * V), ee = 2 * (E * B - w * H), W = 2 * (w * V - T * B), te = v + B + D * U + (T * W - E * ee), ne = y + V + D * ee + (E * U - w * W), re = b + H + D * W + (w * ee - T * U), ie = 2 * (k * H - A * V), G = 2 * (A * B - O * H), K = 2 * (O * V - k * B), q = x + B + j * ie + (k * K - A * G), J = S + V + j * G + (A * ie - O * K), ae = C + H + j * K + (O * G - k * ie), oe = m.type === 0 ? m.extents[0] : m.type === 2 ? m.extents[0] + m.extents[1] : Math.hypot(m.extents[0], m.extents[1], m.extents[2]), se = te + P * i, ce = ne + F * i, le = re + I * i, ue = Math.min(q, te, se) - oe, de = Math.min(J, ne, ce) - oe, fe = Math.min(ae, re, le) - oe, pe = Math.max(q, te, se) + oe, me = Math.max(J, ne, ce) + oe, he = Math.max(ae, re, le) + oe;
					if (d[n] >= ue && c[n] <= pe && f[n] >= de && l[n] <= me && p[n] >= fe && u[n] <= he) {
						this.wakeGroup(r.solverGroup), e.contactSnapshot = null;
						break;
					}
				}
			}
		}
	}
	allGroupsSleeping() {
		if (!this.sleepingCfg.enabled || this.bodies.length === 0 || this.rigidBodies.length > 0 || this.topologyDirty || this.rigidTopologyDirty || this.gpuWakePendingSteps > 0 || this.extForceDirty || this.materialDirty || this.collidersDirty || this.constraintsDirty || this.surfAttDirty || this.animTargetsDirty || this.filtersDirty || this.pendingPatchCount > 0 || this.pendingRangeImpulses.length > 0 || this.pendingRangeMassScales.length > 0) return !1;
		for (let e = 0; e < this.bodies.length; e++) if (this.bodies[e].wakeNeighborsPending) return !1;
		for (let e = 0; e < this.springs.length; e++) {
			let t = this.springs[e];
			if (t.enabled && t.body.enabled && (!t.surfaceBody || t.surfaceBody.enabled) && (t.stiffness > 0 || t.damping > 0)) return !1;
		}
		if (this.groupSleeping.length === 0) return !1;
		let e = !1;
		for (let t = 0; t < this.bodies.length; t++) {
			let n = this.bodies[t];
			if (n.enabled && (e = !0, n.hasActiveExtForce || !this.groupSleeping[n.solverGroup])) return !1;
		}
		return e;
	}
	updateSleepFromBodySpeeds(e, t, n, r = -1) {
		if (!this.sleepingCfg.enabled || this.bodies.length === 0) return;
		let i = this.packedNumGroups;
		for (; this.groupSleeping.length < i;) this.groupSleeping.push(!1), this.groupQuietTime.push(0);
		for (; this.groupWakeEpoch.length < i;) this.groupWakeEpoch.push(0);
		this.sleepGroupMaxScratch.length < i && (this.sleepGroupMaxScratch = new Float32Array(i), this.sleepGroupForceScratch = new Uint8Array(i), this.sleepGroupEnabledScratch = new Uint8Array(i));
		let a = this.sleepGroupMaxScratch, o = this.sleepGroupForceScratch, s = this.sleepGroupEnabledScratch;
		a.fill(0, 0, i), o.fill(0, 0, i), s.fill(0, 0, i);
		for (let t = 0; t < this.bodies.length; t++) {
			let r = this.bodies[t];
			if (!r.enabled) continue;
			let i = r.solverGroup;
			s[i] = 1, t < e.length && e[t] > a[i] && (a[i] = e[t]), (r.hasActiveExtForce || n && t < n.length && n[t] !== 0) && (o[i] = 1);
		}
		for (let e = 0; e < this.springs.length; e++) {
			let t = this.springs[e];
			t.enabled && t.body.enabled && (!t.surfaceBody || t.surfaceBody.enabled) && (o[t.body.solverGroup] = 1);
		}
		if (!n && this.cpuRigidScene && this.attachments.length > 0) {
			let e = this.cpuRigidScene, t = this.sleepingCfg.speedThreshold * this.sleepingCfg.speedThreshold;
			for (let n = 0; n < this.attachments.length; n++) {
				let r = this.attachments[n];
				if (r.disposed || !r.enabled || r.stiffness <= 0 || !r.deformable.enabled) continue;
				let i = r.body.index;
				if (i < 0 || i >= e.numBodies) continue;
				let a = e.bodyLinVel[i * 3], s = e.bodyLinVel[i * 3 + 1], c = e.bodyLinVel[i * 3 + 2], l = e.bodyAngVel[i * 3], u = e.bodyAngVel[i * 3 + 1], d = e.bodyAngVel[i * 3 + 2], f = e.bodyRot[i * 4], p = e.bodyRot[i * 4 + 1], m = e.bodyRot[i * 4 + 2], h = e.bodyRot[i * 4 + 3], g = r.localPoint[0], _ = r.localPoint[1], v = r.localPoint[2], y = 2 * (p * v - m * _), b = 2 * (m * g - f * v), x = 2 * (f * _ - p * g), S = g + h * y + (p * x - m * b), C = _ + h * b + (m * y - f * x), w = v + h * x + (f * b - p * y), T = a + (u * w - d * C), E = s + (d * S - l * w), D = c + (l * C - u * S);
				T * T + E * E + D * D > t && (o[r.deformable.solverGroup] = 1);
			}
		}
		if (this.stitches.length > 0) for (let e = 0; e < this.stitches.length; e++) {
			let e = !1;
			for (let t = 0; t < this.stitches.length; t++) {
				let n = this.stitches[t];
				if (!n.enabled || n.stiffness <= 0 || !n.bodyA.enabled || !n.bodyB.enabled) continue;
				let r = n.bodyA.solverGroup, i = n.bodyB.solverGroup;
				if (r === i) continue;
				let s = Math.max(a[r], a[i]);
				a[r] < s && (a[r] = s, e = !0), a[i] < s && (a[i] = s, e = !0);
				let c = o[r] | o[i];
				o[r] !== c && (o[r] = c, e = !0), o[i] !== c && (o[i] = c, e = !0);
			}
			if (!e) break;
		}
		for (let e = 0; e < i; e++) {
			if (!s[e] || r >= 0 && (e >= r || this.groupWakeEpoch[e] !== this.sleepPollEpochs[e])) continue;
			let n = this.groupSleeping[e];
			if (o[e] || a[e] > this.sleepingCfg.speedThreshold ? (this.groupQuietTime[e] = 0, this.groupSleeping[e] = !1) : (this.groupQuietTime[e] += t, this.groupQuietTime[e] >= this.sleepingCfg.quietTime && (this.groupSleeping[e] = !0)), this.groupSleeping[e] !== n) {
				for (let t = 0; t < this.bodies.length; t++) {
					let n = this.bodies[t];
					n.solverGroup === e && (n.flagsDirty = !0, this.cpuState && n.hasLiveState && this.syncCpuBodyFlags(n));
				}
				this.bodyFlagsDirty = !0;
			}
		}
	}
	setSolverIterations(e) {
		if (this.assertNotDisposed(), !Number.isInteger(e) || e < 1 || e > 100) throw new o(`solverIterations must be an integer in [1, 100] (got ${e}).`);
		this.solverIterations = e;
	}
	growContactCapacities(e, t) {
		if (this.assertNotDisposed(), !Number.isFinite(e) || e < 1 || !Number.isFinite(t) || t < 1) throw new o(`Contact capacities must be finite positive numbers (got vt=${e}, ee=${t}).`);
		let n = Math.max(this.contact.vtPairCapacity, Math.floor(e)), r = Math.max(this.contact.eePairCapacity, Math.floor(t));
		if (this.gpu) {
			let e = this.gpu.getMaxPairCapacity(), t = Math.min(n, e), i = Math.min(r, e);
			return this.contact.vtPairCapacity = t, this.contact.eePairCapacity = i, this.gpu.hasTopology ? this.gpu.growPairBuffers(t, i) : {
				vtCapacity: t,
				eeCapacity: i
			};
		}
		return this.contact.vtPairCapacity = n, this.contact.eePairCapacity = r, {
			vtCapacity: n,
			eeCapacity: r
		};
	}
	allocPatchSlot() {
		let e = this.pendingPatchCount;
		if ((e + 1) * 8 > this.patchOpsU32.length) {
			let e = new Uint32Array(this.patchOpsU32.length * 2);
			e.set(this.patchOpsU32), this.patchOpsU32 = e, this.patchOpsF32 = new Float32Array(e.buffer);
		}
		return this.pendingPatchCount = e + 1, e;
	}
	queuePinPatch(e, t, n = 0, r = 0, i = 0) {
		let a = this.pendingPinSlot.get(e);
		a === void 0 && (a = this.allocPatchSlot(), this.pendingPinSlot.set(e, a));
		let o = a * 8;
		this.patchOpsU32[o] = t, this.patchOpsU32[o + 1] = e, this.patchOpsU32[o + 2] = 0, this.patchOpsU32[o + 3] = 0, this.patchOpsF32[o + 4] = n, this.patchOpsF32[o + 5] = r, this.patchOpsF32[o + 6] = i, this.patchOpsF32[o + 7] = 0;
	}
	queueImpulsePatch(e, t, n, r) {
		let i = this.pendingImpulseSlot.get(e);
		if (i === void 0) {
			i = this.allocPatchSlot(), this.pendingImpulseSlot.set(e, i);
			let a = i * 8;
			this.patchOpsU32[a] = zn, this.patchOpsU32[a + 1] = e, this.patchOpsU32[a + 2] = 0, this.patchOpsU32[a + 3] = 0, this.patchOpsF32[a + 4] = t, this.patchOpsF32[a + 5] = n, this.patchOpsF32[a + 6] = r, this.patchOpsF32[a + 7] = 0;
		} else {
			let e = i * 8;
			this.patchOpsF32[e + 4] += t, this.patchOpsF32[e + 5] += n, this.patchOpsF32[e + 6] += r;
		}
	}
	queueMassPatch(e, t) {
		let n = this.pendingMassSlot.get(e);
		n === void 0 && (n = this.allocPatchSlot(), this.pendingMassSlot.set(e, n));
		let r = n * 8;
		this.patchOpsU32[r] = Bn, this.patchOpsU32[r + 1] = e, this.patchOpsU32[r + 2] = 0, this.patchOpsU32[r + 3] = 0, this.patchOpsF32[r + 4] = 0, this.patchOpsF32[r + 5] = 0, this.patchOpsF32[r + 6] = 0, this.patchOpsF32[r + 7] = t;
	}
	queueRangeMassScale(e, t, n) {
		if (this.pendingMassSlot.size > 0) {
			let t = e.vertOffset, n = t + e.vertexCount;
			for (let r of this.pendingMassSlot.keys()) if (r >= t && r < n) {
				for (let t = 0; t < e.vertexCount; t++) this.queueMassPatch(e.vertOffset + t, e.masses[t]);
				return;
			}
		}
		for (let n = 0; n < this.pendingRangeMassScales.length; n++) {
			let r = this.pendingRangeMassScales[n];
			if (r.body === e) {
				r.scale *= t;
				return;
			}
		}
		this.pendingRangeMassScales.push({
			body: e,
			scale: t,
			isAnimated: n
		});
	}
	clearPendingPatches() {
		this.pendingPatchCount = 0, this.pendingPinSlot.clear(), this.pendingImpulseSlot.clear(), this.pendingMassSlot.clear(), this.pendingRangeImpulses.length = 0, this.pendingRangeMassScales.length = 0;
	}
	purgePendingPatchesForBody(e) {
		let t = e.vertOffset, n = t + e.vertexCount;
		if (this.pendingPatchCount > 0) {
			let e = 0;
			this.pendingPinSlot.clear(), this.pendingImpulseSlot.clear(), this.pendingMassSlot.clear();
			for (let r = 0; r < this.pendingPatchCount; r++) {
				let i = r * 8, a = this.patchOpsU32[i], o = this.patchOpsU32[i + 1];
				if (!(o >= t && o < n && (a === In || a === Ln || a === Rn || a === zn || a === Bn))) {
					if (e !== r) {
						let t = e * 8;
						for (let e = 0; e < 8; e++) this.patchOpsU32[t + e] = this.patchOpsU32[i + e];
					}
					a === In || a === Ln || a === Rn ? this.pendingPinSlot.set(o, e) : a === zn ? this.pendingImpulseSlot.set(o, e) : a === Bn && this.pendingMassSlot.set(o, e), e++;
				}
			}
			this.pendingPatchCount = e;
		}
		this.pendingRangeImpulses.length > 0 && (this.pendingRangeImpulses = this.pendingRangeImpulses.filter((t) => t.body !== e)), this.pendingRangeMassScales.length > 0 && (this.pendingRangeMassScales = this.pendingRangeMassScales.filter((t) => t.body !== e));
	}
	flushPendingPatchesToEncoder(e) {
		if (this.gpu && this.gpu.hasTopology) {
			this.pendingPatchCount > 0 && this.gpu.encodeVertexPatches(e, this.patchOpsU32, this.pendingPatchCount);
			for (let t = 0; t < this.pendingRangeImpulses.length; t++) {
				let n = this.pendingRangeImpulses[t];
				!n.body.disposed && n.body.hasLiveState && this.gpu.encodeRangeImpulse(e, n.body.vertOffset, n.body.vertexCount, !0, n.dvx, n.dvy, n.dvz);
			}
			for (let t = 0; t < this.pendingRangeMassScales.length; t++) {
				let n = this.pendingRangeMassScales[t];
				!n.body.disposed && n.body.hasLiveState && this.gpu.encodeRangeMassScale(e, n.body.vertOffset, n.body.vertexCount, n.scale, n.isAnimated);
			}
			this.clearPendingPatches();
		}
	}
	flushPendingPatchesImmediate() {
		if (!this.gpu || !this.device || !this.gpu.hasTopology || this.pendingPatchCount === 0 && this.pendingRangeImpulses.length === 0 && this.pendingRangeMassScales.length === 0) return;
		let e = this.device.createCommandEncoder({ label: "nedo-flush-patches" });
		this.flushPendingPatchesToEncoder(e), this.device.queue.submit([e.finish()]);
	}
	addCloth(e) {
		if (this.assertNotDisposed(), this.bodies.length >= An) throw new o(`World supports at most ${An} deformable bodies per instance (12-bit GPU body index).`);
		let t = {
			...C.cotton,
			...e.material ?? {}
		};
		te(t);
		let n = U(e.positions, e.triangles, e.preserveRestCurvature ?? !1), r = n.numVertices, i = new Float32Array(e.positions), a = e.initialPositions ? new Float32Array(e.initialPositions) : new Float32Array(i), s = e.initialVelocities ? new Float32Array(e.initialVelocities) : new Float32Array(r * 3);
		if (a.length !== r * 3 || s.length !== r * 3) throw new o("initialPositions/initialVelocities length must equal vertexCount * 3.");
		let c = new Float32Array(r);
		for (let e = 0; e < r; e++) c[e] = n.vertexArea[e] * t.density;
		let l = new Uint8Array(r), u = 0, d = new Float32Array(a);
		if (e.pinnedVertices) for (let t = 0; t < e.pinnedVertices.length; t++) {
			let n = e.pinnedVertices[t];
			if (!Number.isInteger(n) || n < 0 || n >= r) throw new o(`Pinned vertex index ${n} must be an integer in [0, ${r}).`);
			l[n] === 0 && (l[n] = 1, u++);
		}
		let f = {
			id: this.nextId++,
			kind: "cloth",
			label: e.label,
			solverGroup: 0,
			userSolverGroup: e.solverGroup,
			selfContact: e.selfContact ?? !0,
			restExclusionRadius: 0,
			collisionGroup: Pn(e.collisionGroup, "cloth.collisionGroup"),
			collisionMask: Pn(e.collisionMask, "cloth.collisionMask"),
			vertexCount: r,
			vertOffset: 0,
			tetOffset: 0,
			enabled: e.enabled ?? !0,
			renderExport: e.renderExport ?? !0,
			explicitRenderExport: e.renderExport !== void 0,
			embeddedSkinRefs: 0,
			directRenderRefs: 0,
			readbackStreamRefs: 0,
			flagsDirty: !1,
			wakeNeighborsPending: !1,
			stateEpoch: 0,
			aabbGpuEpoch: -1,
			disposed: !1,
			hasLiveState: !1,
			extForceDirtyMin: 1e400,
			extForceDirtyMax: -1,
			hasActiveExtForce: !1,
			restPositions: i,
			initialPositions: new Float32Array(a),
			positions: a,
			velocities: s,
			masses: c,
			pinned: l,
			pinnedCount: u,
			pinTargets: d,
			prevPinTargets: new Float32Array(d),
			movedPins: new Uint32Array(r),
			pinMovedMark: new Uint8Array(r),
			pinCapturedOnGpu: new Uint8Array(r),
			movedPinCount: 0,
			activeMovedPinCount: 0,
			extForces: new Float32Array(r * 3),
			clothTopo: n,
			clothMat: t
		};
		if (this.bodies.push(f), this.topologyDirty = !0, e.initialVelocities) {
			let e = Nn(s);
			f.enabled ? this.ballisticSpeedFloor = Math.max(this.ballisticSpeedFloor, e) : f.pendingBallisticSpeed = e;
		}
		let p = this.createBodyHandle(f);
		return this.bodyHandleMap.set(p, f), p;
	}
	addSoftBody(e) {
		if (this.assertNotDisposed(), this.bodies.length >= An) throw new o(`World supports at most ${An} deformable bodies per instance (12-bit GPU body index).`);
		let t = {
			...x.rubber,
			...e.material ?? {}
		};
		B(t);
		let n = q(e.positions, e.tetrahedra, e.fixInvertedRestTets ?? !1), r = n.numVertices, i = new Float32Array(e.positions), a = e.initialPositions ? new Float32Array(e.initialPositions) : new Float32Array(i), s = e.initialVelocities ? new Float32Array(e.initialVelocities) : new Float32Array(r * 3);
		if (a.length !== r * 3 || s.length !== r * 3) throw new o("initialPositions/initialVelocities length must equal vertexCount * 3.");
		let c = new Float32Array(r);
		if (e.tetDensity) {
			if (e.tetDensity.length !== n.numTets) throw new o(`tetDensity length (${e.tetDensity.length}) must equal tetCount (${n.numTets}).`);
			for (let t = 0; t < n.numTets; t++) {
				let r = n.tetVolume[t] * e.tetDensity[t] * .25;
				c[n.tets[t * 4]] += r, c[n.tets[t * 4 + 1]] += r, c[n.tets[t * 4 + 2]] += r, c[n.tets[t * 4 + 3]] += r;
			}
		} else for (let e = 0; e < r; e++) c[e] = n.vertexVolume[e] * t.density;
		if (e.tetStiffnessScale && e.tetStiffnessScale.length !== n.numTets) throw new o(`tetStiffnessScale length (${e.tetStiffnessScale.length}) must equal tetCount (${n.numTets}).`);
		let l = e.restExclusionRadius ?? 0;
		if (!Number.isFinite(l) || l < 0) throw new o(`softBody.restExclusionRadius must be finite and >= 0 (got ${l}).`);
		let u = new Uint8Array(r), d = 0, f = new Float32Array(a);
		if (e.pinnedVertices) for (let t = 0; t < e.pinnedVertices.length; t++) {
			let n = e.pinnedVertices[t];
			if (!Number.isInteger(n) || n < 0 || n >= r) throw new o(`Pinned vertex index ${n} must be an integer in [0, ${r}).`);
			u[n] === 0 && (u[n] = 1, d++);
		}
		let p = {
			id: this.nextId++,
			kind: "softbody",
			label: e.label,
			solverGroup: 0,
			userSolverGroup: e.solverGroup,
			selfContact: e.selfContact ?? !0,
			restExclusionRadius: l,
			collisionGroup: Pn(e.collisionGroup, "softBody.collisionGroup"),
			collisionMask: Pn(e.collisionMask, "softBody.collisionMask"),
			vertexCount: r,
			vertOffset: 0,
			tetOffset: 0,
			enabled: e.enabled ?? !0,
			renderExport: e.renderExport ?? !0,
			explicitRenderExport: e.renderExport !== void 0,
			embeddedSkinRefs: 0,
			directRenderRefs: 0,
			readbackStreamRefs: 0,
			flagsDirty: !1,
			wakeNeighborsPending: !1,
			stateEpoch: 0,
			aabbGpuEpoch: -1,
			disposed: !1,
			hasLiveState: !1,
			extForceDirtyMin: 1e400,
			extForceDirtyMax: -1,
			hasActiveExtForce: !1,
			restPositions: i,
			initialPositions: new Float32Array(a),
			positions: a,
			velocities: s,
			masses: c,
			pinned: u,
			pinnedCount: d,
			pinTargets: f,
			prevPinTargets: new Float32Array(f),
			movedPins: new Uint32Array(r),
			pinMovedMark: new Uint8Array(r),
			pinCapturedOnGpu: new Uint8Array(r),
			movedPinCount: 0,
			activeMovedPinCount: 0,
			extForces: new Float32Array(r * 3),
			tetTopo: n,
			tetMat: t,
			tetDensity: e.tetDensity ? new Float32Array(e.tetDensity) : void 0,
			tetStiffnessScale: e.tetStiffnessScale ? new Float32Array(e.tetStiffnessScale) : void 0
		};
		if (this.bodies.push(p), this.topologyDirty = !0, e.initialVelocities) {
			let e = Nn(s);
			p.enabled ? this.ballisticSpeedFloor = Math.max(this.ballisticSpeedFloor, e) : p.pendingBallisticSpeed = e;
		}
		let m = this.createBodyHandle(p);
		return this.bodyHandleMap.set(m, p), m;
	}
	addAnimatedBody(e) {
		if (this.assertNotDisposed(), this.bodies.length >= An) throw new o(`World supports at most ${An} deformable bodies per instance (12-bit GPU body index).`);
		let t = e.targetStiffness ?? 100, n = e.membraneStiffness ?? 800, r = e.regularization ?? "membrane", i = e.friction ?? .5, a = e.contactRadius ?? 0;
		if (!Number.isFinite(t) || t < 0) throw new o(`AnimatedBody targetStiffness must be finite and >= 0 (got ${t}).`);
		if (!Number.isFinite(n) || n < 0) throw new o(`AnimatedBody membraneStiffness must be finite and >= 0 (got ${n}).`);
		if (r !== "membrane" && r !== "laplacian" && r !== "none") throw new o("AnimatedBody regularization must be 'membrane', 'laplacian', or 'none'.");
		if (!Number.isFinite(i) || i < 0) throw new o(`AnimatedBody friction must be finite and >= 0 (got ${i}).`);
		if (!Number.isFinite(a) || a < 0) throw new o(`AnimatedBody contactRadius must be finite and >= 0 (got ${a}).`);
		let s = U(e.positions, e.triangles, !1), c = s.numVertices, l = new Float32Array(e.positions), u = new Float32Array(l), d = new Float32Array(c * 3), f;
		if (e.vertexStiffnessScale) {
			if (e.vertexStiffnessScale.length !== c) throw new o(`AnimatedBody vertexStiffnessScale length (${e.vertexStiffnessScale.length}) must equal vertexCount (${c}).`);
			f = new Float32Array(c);
			for (let t = 0; t < c; t++) {
				let n = e.vertexStiffnessScale[t];
				if (!Number.isFinite(n) || n < 0) throw new o(`AnimatedBody vertexStiffnessScale[${t}] must be finite and >= 0 (got ${n}).`);
				f[t] = n;
			}
		}
		let p = new Float32Array(c);
		for (let e = 0; e < c; e++) {
			let n = t * (f ? f[e] : 1);
			p[e] = -Math.max(n, 1e-20);
		}
		let m = new Uint8Array(c), h = 0, g = new Float32Array(u);
		if (e.pinnedVertices) for (let t = 0; t < e.pinnedVertices.length; t++) {
			let n = e.pinnedVertices[t];
			if (!Number.isInteger(n) || n < 0 || n >= c) throw new o(`Pinned vertex index ${n} must be an integer in [0, ${c}).`);
			m[n] === 0 && (m[n] = 1, h++);
		}
		let _ = {
			id: this.nextId++,
			kind: "animated",
			label: e.label,
			solverGroup: 0,
			userSolverGroup: e.solverGroup,
			selfContact: e.selfContact ?? !1,
			restExclusionRadius: 0,
			collisionGroup: Pn(e.collisionGroup, "animatedBody.collisionGroup"),
			collisionMask: Pn(e.collisionMask, "animatedBody.collisionMask"),
			vertexCount: c,
			vertOffset: 0,
			tetOffset: 0,
			enabled: e.enabled ?? !0,
			renderExport: e.renderExport ?? !0,
			explicitRenderExport: e.renderExport !== void 0,
			embeddedSkinRefs: 0,
			directRenderRefs: 0,
			readbackStreamRefs: 0,
			flagsDirty: !1,
			wakeNeighborsPending: !1,
			stateEpoch: 0,
			aabbGpuEpoch: -1,
			disposed: !1,
			hasLiveState: !1,
			extForceDirtyMin: 1e400,
			extForceDirtyMax: -1,
			hasActiveExtForce: !1,
			restPositions: l,
			initialPositions: new Float32Array(u),
			positions: u,
			velocities: d,
			masses: p,
			pinned: m,
			pinnedCount: h,
			pinTargets: g,
			prevPinTargets: new Float32Array(g),
			movedPins: new Uint32Array(c),
			pinMovedMark: new Uint8Array(c),
			pinCapturedOnGpu: new Uint8Array(c),
			movedPinCount: 0,
			activeMovedPinCount: 0,
			extForces: new Float32Array(c * 3),
			clothTopo: s,
			animTargetStiffness: t,
			animVertexStiffnessScale: f,
			animMembraneStiffness: n,
			animRegularization: r,
			animFriction: i,
			animContactRadius: a,
			animPrevTarget: new Float32Array(u),
			animNextTarget: new Float32Array(u),
			animTargetsDirty: !1,
			animTargetsSnapPrev: !1,
			animHasMotion: !1,
			animMaxDisp: 0
		};
		this.bodies.push(_), this.topologyDirty = !0;
		let v = this.createBodyHandle(_);
		return this.bodyHandleMap.set(v, _), v;
	}
	createBodyHandle(e) {
		let t = this, n = {
			id: e.id,
			kind: e.kind,
			label: e.label,
			vertexCount: e.vertexCount,
			get solverGroup() {
				return e.solverGroup;
			},
			get isDisposed() {
				return e.disposed || t._isDisposed;
			},
			get isEnabled() {
				return e.enabled && !e.disposed && !t._isDisposed;
			},
			setEnabled(n) {
				if (!(e.disposed || t._isDisposed || e.enabled === n)) {
					e.enabled = n, e.stateEpoch = e.stateEpoch + 1 >>> 0, e.aabbGpuEpoch = -1, e.flagsDirty = !0, t.bodyFlagsDirty = !0;
					for (let n = 0; n < t.surfaceAttachments.length; n++) {
						let r = t.surfaceAttachments[n];
						(r.body === e || r.surfaceBody === e) && (t.surfAttDirty = !0, t.constraintsDirty = !0, r.surfaceBody === e && r.enabled && r.body.enabled && t.wakeGroup(r.body.solverGroup));
					}
					if (n) e.kind === "animated" && (t.animRestDirty = !0), e.pendingBallisticSpeed !== void 0 && (t.ballisticSpeedFloor = Math.max(t.ballisticSpeedFloor, e.pendingBallisticSpeed), e.pendingBallisticSpeed = void 0), t.wakeGroup(e.solverGroup);
					else if (t.sleepingCfg.enabled) {
						e.wakeNeighborsPending = !0, t.cpuState && t.wakeCpuNeighborsOf(e);
						for (let n = 0; n < t.stitches.length; n++) {
							let r = t.stitches[n];
							!r.enabled || r.stiffness <= 0 || (r.bodyA === e && r.bodyB.enabled ? t.wakeGroup(r.bodyB.solverGroup) : r.bodyB === e && r.bodyA.enabled && t.wakeGroup(r.bodyA.solverGroup));
						}
					}
					t.gpu?.invalidateContactSnapshot(), t.cpuState && (t.cpuState.contactSnapshot = null, e.hasLiveState && t.syncCpuBodyFlags(e));
				}
			},
			get isSleeping() {
				return t.sleepingCfg.enabled && !!t.groupSleeping[e.solverGroup];
			},
			get renderExportEnabled() {
				return t.isBodyRenderExportActive(e);
			},
			setRenderExportEnabled(n) {
				if (e.disposed || t._isDisposed) return;
				let r = t.isBodyRenderExportActive(e);
				e.renderExport = n, e.explicitRenderExport = !0;
				let i = t.isBodyRenderExportActive(e);
				i !== r && (e.flagsDirty = !0, t.bodyFlagsDirty = !0, i && e.hasLiveState && t.flushRenderExportImmediate());
			},
			wake() {
				e.disposed || t._isDisposed || t.wakeGroup(e.solverGroup);
			},
			pinVertex(n, r, i) {
				if (e.disposed || t._isDisposed) return;
				if (!Number.isInteger(n) || n < 0 || n >= e.vertexCount) throw new o(`pinVertex index ${n} must be an integer in [0, ${e.vertexCount}).`);
				t.wakeGroup(e.solverGroup);
				let a = e.pinned[n] !== 0, s = e.pinCapturedOnGpu[n] !== 0, c = i?.teleport === !0;
				if (a || (e.pinned[n] = 1, e.pinnedCount++), r) {
					let i = e.pinTargets[n * 3], o = e.pinTargets[n * 3 + 1], l = e.pinTargets[n * 3 + 2];
					if (e.kind === "animated" && (!a || s || r[0] !== i || r[1] !== o || r[2] !== l) && (t.animRestDirty = !0), !a || r[0] !== i || r[1] !== o || r[2] !== l) {
						t.stepPinsMoved = !0;
						let e = Math.hypot(r[0] - i, r[1] - o, r[2] - l);
						e > t.stepPinMaxDisp && (t.stepPinMaxDisp = e);
					}
					if (e.pinTargets[n * 3] = r[0], e.pinTargets[n * 3 + 1] = r[1], e.pinTargets[n * 3 + 2] = r[2], e.pinCapturedOnGpu[n] = 0, t.kinematicInterpolation && a && !s && !c) {
						let t = e.pinMovedMark[n];
						t & 1 || (e.movedPins[e.movedPinCount++] = n), t & 2 || e.activeMovedPinCount++, e.pinMovedMark[n] = 3;
					} else if (e.pinMovedMark[n] & 2 && (e.pinMovedMark[n] &= -3, e.activeMovedPinCount = Math.max(0, e.activeMovedPinCount - 1)), e.prevPinTargets[n * 3] = r[0], e.prevPinTargets[n * 3 + 1] = r[1], e.prevPinTargets[n * 3 + 2] = r[2], e.hasLiveState) {
						if (t.gpu) t.queuePinPatch(e.vertOffset + n, In, r[0], r[1], r[2]);
						else if (t.cpuState) {
							let i = e.vertOffset + n;
							t.cpuState.pinned[i] = 1, t.cpuState.pinTargets[i * 3] = r[0], t.cpuState.pinTargets[i * 3 + 1] = r[1], t.cpuState.pinTargets[i * 3 + 2] = r[2];
						}
					}
				} else if (e.hasLiveState) {
					if (e.kind === "animated" && (t.animRestDirty = !0), e.pinMovedMark[n] & 2 && (e.pinMovedMark[n] &= -3, e.activeMovedPinCount = Math.max(0, e.activeMovedPinCount - 1)), t.gpu) e.pinCapturedOnGpu[n] = 1, t.queuePinPatch(e.vertOffset + n, Ln);
					else if (t.cpuState) {
						let r = e.vertOffset + n, i = t.cpuState.positions[r * 3], a = t.cpuState.positions[r * 3 + 1], o = t.cpuState.positions[r * 3 + 2];
						e.pinTargets[n * 3] = i, e.pinTargets[n * 3 + 1] = a, e.pinTargets[n * 3 + 2] = o, e.prevPinTargets[n * 3] = i, e.prevPinTargets[n * 3 + 1] = a, e.prevPinTargets[n * 3 + 2] = o, t.cpuState.pinned[r] = 1, t.cpuState.pinTargets[r * 3] = i, t.cpuState.pinTargets[r * 3 + 1] = a, t.cpuState.pinTargets[r * 3 + 2] = o;
					}
				} else e.pinMovedMark[n] & 2 && (e.pinMovedMark[n] &= -3, e.activeMovedPinCount = Math.max(0, e.activeMovedPinCount - 1)), e.pinCapturedOnGpu[n] = 0, e.pinTargets[n * 3] = e.positions[n * 3], e.pinTargets[n * 3 + 1] = e.positions[n * 3 + 1], e.pinTargets[n * 3 + 2] = e.positions[n * 3 + 2], e.prevPinTargets[n * 3] = e.positions[n * 3], e.prevPinTargets[n * 3 + 1] = e.positions[n * 3 + 1], e.prevPinTargets[n * 3 + 2] = e.positions[n * 3 + 2];
			},
			unpinVertex(n) {
				e.disposed || t._isDisposed || !Number.isInteger(n) || n < 0 || n >= e.vertexCount || (t.wakeGroup(e.solverGroup), e.pinned[n] !== 0 && (e.kind === "animated" && (t.animRestDirty = !0), e.pinned[n] = 0, e.pinnedCount = Math.max(0, e.pinnedCount - 1)), e.pinMovedMark[n] & 2 && (e.pinMovedMark[n] &= -3, e.activeMovedPinCount = Math.max(0, e.activeMovedPinCount - 1)), e.pinCapturedOnGpu[n] = 0, e.hasLiveState && (t.gpu ? t.queuePinPatch(e.vertOffset + n, Rn) : t.cpuState && (t.cpuState.pinned[e.vertOffset + n] = 0)));
			},
			setPinTargets(n, r, i) {
				if (e.disposed || t._isDisposed) return;
				t.wakeGroup(e.solverGroup);
				let a = i?.teleport === !0;
				for (let i = 0; i < n.length; i++) {
					let o = n[i];
					if (o < 0 || o >= e.vertexCount || (o | 0) !== o || i * 3 + 2 >= r.length) continue;
					let s = r[i * 3], c = r[i * 3 + 1], l = r[i * 3 + 2], u = e.pinned[o] !== 0, d = e.pinCapturedOnGpu[o] !== 0;
					u || (e.pinned[o] = 1, e.pinnedCount++), e.pinCapturedOnGpu[o] = 0;
					let f = e.pinTargets[o * 3], p = e.pinTargets[o * 3 + 1], m = e.pinTargets[o * 3 + 2];
					if (e.kind === "animated" && (!u || d || s !== f || c !== p || l !== m) && (t.animRestDirty = !0), !u || s !== f || c !== p || l !== m) {
						t.stepPinsMoved = !0;
						let e = Math.hypot(s - f, c - p, l - m);
						e > t.stepPinMaxDisp && (t.stepPinMaxDisp = e);
					}
					if (e.pinTargets[o * 3] = s, e.pinTargets[o * 3 + 1] = c, e.pinTargets[o * 3 + 2] = l, t.kinematicInterpolation && u && !d && !a) {
						let t = e.pinMovedMark[o];
						t & 1 || (e.movedPins[e.movedPinCount++] = o), t & 2 || e.activeMovedPinCount++, e.pinMovedMark[o] = 3;
					} else if (e.pinMovedMark[o] & 2 && (e.pinMovedMark[o] &= -3, e.activeMovedPinCount = Math.max(0, e.activeMovedPinCount - 1)), e.prevPinTargets[o * 3] = s, e.prevPinTargets[o * 3 + 1] = c, e.prevPinTargets[o * 3 + 2] = l, e.hasLiveState) {
						if (t.gpu) t.queuePinPatch(e.vertOffset + o, In, s, c, l);
						else if (t.cpuState) {
							let n = e.vertOffset + o;
							t.cpuState.pinned[n] = 1, t.cpuState.pinTargets[n * 3] = s, t.cpuState.pinTargets[n * 3 + 1] = c, t.cpuState.pinTargets[n * 3 + 2] = l;
						}
					}
				}
			},
			applyForce(n, r) {
				if (!(e.disposed || t._isDisposed)) {
					if (r !== void 0 && (!Number.isInteger(r) || r < 0 || r >= e.vertexCount)) throw new o(`applyForce vertexIndex ${r} must be an integer in [0, ${e.vertexCount}).`);
					if ((n[0] !== 0 || n[1] !== 0 || n[2] !== 0) && (e.hasActiveExtForce = !0, t.wakeGroup(e.solverGroup)), r !== void 0) e.extForces[r * 3] += n[0], e.extForces[r * 3 + 1] += n[1], e.extForces[r * 3 + 2] += n[2], r < e.extForceDirtyMin && (e.extForceDirtyMin = r), r > e.extForceDirtyMax && (e.extForceDirtyMax = r);
					else {
						if (e.kind === "animated") {
							let t = 1 / Math.max(1, e.vertexCount);
							for (let r = 0; r < e.vertexCount; r++) e.extForces[r * 3] += n[0] * t, e.extForces[r * 3 + 1] += n[1] * t, e.extForces[r * 3 + 2] += n[2] * t;
						} else {
							let t = 0;
							for (let n = 0; n < e.vertexCount; n++) t += e.masses[n];
							let r = t > 0 ? 1 / t : 1 / e.vertexCount;
							for (let t = 0; t < e.vertexCount; t++) {
								let i = e.masses[t] * r;
								e.extForces[t * 3] += n[0] * i, e.extForces[t * 3 + 1] += n[1] * i, e.extForces[t * 3 + 2] += n[2] * i;
							}
						}
						e.extForceDirtyMin = 0, e.extForceDirtyMax = e.vertexCount - 1;
					}
					t.extForceDirty = !0;
				}
			},
			setExternalForces(n) {
				if (e.disposed || t._isDisposed) return;
				let r = e.vertexCount * 3;
				if (n.length < r) throw new o(`setExternalForces expected Float32Array of length >= ${r}, got ${n.length}.`);
				e.extForces.set(n.subarray(0, r));
				let i = !1;
				for (let e = 0; e < r; e++) if (n[e] !== 0) {
					i = !0;
					break;
				}
				e.hasActiveExtForce = i, i && t.wakeGroup(e.solverGroup), e.extForceDirtyMin = 0, e.extForceDirtyMax = e.vertexCount - 1, t.extForceDirty = !0;
			},
			setVertexForces(n, r) {
				if (e.disposed || t._isDisposed) return;
				let i = n.length;
				if (i === 0) return;
				if (r.length < i * 3) throw new o(`setVertexForces expected forces length >= ${i * 3}, got ${r.length}.`);
				for (let t = 0; t < i; t++) {
					let r = n[t];
					if (!Number.isInteger(r) || r < 0 || r >= e.vertexCount) throw new o(`setVertexForces indices[${t}] (${r}) must be an integer in [0, ${e.vertexCount}).`);
				}
				let a = !1;
				for (let t = 0; t < i; t++) {
					let i = n[t], o = r[t * 3], s = r[t * 3 + 1], c = r[t * 3 + 2];
					e.extForces[i * 3] = o, e.extForces[i * 3 + 1] = s, e.extForces[i * 3 + 2] = c, (o !== 0 || s !== 0 || c !== 0) && (a = !0), i < e.extForceDirtyMin && (e.extForceDirtyMin = i), i > e.extForceDirtyMax && (e.extForceDirtyMax = i);
				}
				if (a) e.hasActiveExtForce = !0, t.wakeGroup(e.solverGroup);
				else if (e.hasActiveExtForce) {
					let t = !1;
					for (let n = 0; n < e.extForces.length; n++) if (e.extForces[n] !== 0) {
						t = !0;
						break;
					}
					e.hasActiveExtForce = t;
				}
				t.extForceDirty = !0;
			},
			applyImpulse(n, r) {
				if (!(e.disposed || t._isDisposed)) {
					if (r !== void 0 && (!Number.isInteger(r) || r < 0 || r >= e.vertexCount)) throw new o(`applyImpulse vertexIndex ${r} must be an integer in [0, ${e.vertexCount}).`);
					if (n[0] !== 0 || n[1] !== 0 || n[2] !== 0) {
						if (t.wakeGroup(e.solverGroup), r !== void 0) {
							let i = e.kind === "animated" ? 1 : 1 / Math.max(e.masses[r], 1e-12), a = n[0] * i, o = n[1] * i, s = n[2] * i;
							if (t.ballisticSpeedFloor += Math.hypot(a, o, s), e.hasLiveState) {
								if (t.gpu) t.queueImpulsePatch(e.vertOffset + r, a, o, s);
								else if (t.cpuState) {
									let n = (e.vertOffset + r) * 3;
									t.cpuState.velocities[n] += a, t.cpuState.velocities[n + 1] += o, t.cpuState.velocities[n + 2] += s, e.velocities[r * 3] = t.cpuState.velocities[n], e.velocities[r * 3 + 1] = t.cpuState.velocities[n + 1], e.velocities[r * 3 + 2] = t.cpuState.velocities[n + 2];
								}
							} else e.velocities[r * 3] += a, e.velocities[r * 3 + 1] += o, e.velocities[r * 3 + 2] += s;
						} else {
							let r = 0;
							if (e.kind === "animated") r = e.vertexCount;
							else for (let t = 0; t < e.vertexCount; t++) r += e.masses[t];
							let i = 1 / Math.max(r, 1e-12), a = n[0] * i, o = n[1] * i, s = n[2] * i;
							if (t.ballisticSpeedFloor += Math.hypot(a, o, s), e.hasLiveState) {
								if (t.gpu) t.pendingRangeImpulses.push({
									body: e,
									dvx: a,
									dvy: o,
									dvz: s
								});
								else if (t.cpuState) for (let n = 0; n < e.vertexCount; n++) {
									if (e.pinned[n]) continue;
									let r = (e.vertOffset + n) * 3;
									t.cpuState.velocities[r] += a, t.cpuState.velocities[r + 1] += o, t.cpuState.velocities[r + 2] += s, e.velocities[n * 3] = t.cpuState.velocities[r], e.velocities[n * 3 + 1] = t.cpuState.velocities[r + 1], e.velocities[n * 3 + 2] = t.cpuState.velocities[r + 2];
								}
							} else for (let t = 0; t < e.vertexCount; t++) e.pinned[t] || (e.velocities[t * 3] += a, e.velocities[t * 3 + 1] += o, e.velocities[t * 3 + 2] += s);
						}
					}
				}
			},
			clearForces() {
				e.disposed || t._isDisposed || (e.extForces.fill(0), e.hasActiveExtForce = !1, e.extForceDirtyMin = 0, e.extForceDirtyMax = e.vertexCount - 1, t.extForceDirty = !0);
			},
			grab(r, i, a = 500) {
				if (e.disposed || t._isDisposed) throw new o("Cannot grab a disposed body.");
				let s = typeof a == "number" ? { stiffness: a } : a, c = typeof r == "number" ? {
					body: n,
					vertexIndex: r,
					radius: s.radius,
					target: i,
					stiffness: s.stiffness ?? 500,
					maxForce: s.maxForce,
					damping: s.damping
				} : {
					body: n,
					vertices: r.vertices,
					weights: r.weights,
					target: i,
					stiffness: s.stiffness ?? 500,
					maxForce: s.maxForce,
					damping: s.damping
				}, l = t.addSpring(c);
				return {
					id: l.id,
					setTarget: (e, t) => l.setTarget(e, t),
					setStiffness: (e) => l.setStiffness(e),
					setMaxForce: (e) => l.setMaxForce(e),
					setDamping: (e) => l.setDamping(e),
					release: () => l.dispose()
				};
			},
			getPositionBufferView() {
				if (e.disposed || t._isDisposed) throw new o("Cannot access GPU buffers of a disposed body.");
				if (t.ensureTopologyBuilt(), !t.gpu) throw new o("GPU buffers are unavailable in cpu-ref backend.");
				return t.gpu.getPositionBufferSlice(e.vertOffset, e.vertexCount);
			},
			getNormalBufferView() {
				if (e.disposed || t._isDisposed) throw new o("Cannot access GPU buffers of a disposed body.");
				if (t.ensureTopologyBuilt(), !t.gpu) throw new o("GPU buffers are unavailable in cpu-ref backend.");
				return t.gpu.getNormalBufferSlice(e.vertOffset, e.vertexCount);
			},
			async readPositions(n) {
				if (e.disposed || t._isDisposed) throw new o("Cannot read positions of a disposed body.");
				if (t.ensureTopologyBuilt(), t.gpu) {
					let r = e.stateEpoch, i = !t.isBodyRenderExportActive(e) || t.renderExportStale || e.flagsDirty ? await t.gpu.readBodyPositionsFromPosMass(e.vertOffset, e.vertexCount, n) : await t.gpu.readBodyPositions(e.vertOffset, e.vertexCount, n);
					return !e.disposed && !t._isDisposed && e.stateEpoch === r && e.positions.set(i.subarray(0, e.vertexCount * 3)), i;
				}
				let r = n && n.length >= e.vertexCount * 3 ? n : new Float32Array(e.vertexCount * 3);
				return t.cpuState ? r.set(t.cpuState.positions.subarray(e.vertOffset * 3, (e.vertOffset + e.vertexCount) * 3)) : r.set(e.positions), r;
			},
			async readVelocities(n) {
				if (e.disposed || t._isDisposed) throw new o("Cannot read velocities of a disposed body.");
				if (t.ensureTopologyBuilt(), t.gpu) {
					let r = e.stateEpoch;
					t.flushPendingPatchesImmediate();
					let i = await t.gpu.readBodyVelocities(e.vertOffset, e.vertexCount, n);
					return !e.disposed && !t._isDisposed && e.stateEpoch === r && e.velocities.set(i.subarray(0, e.vertexCount * 3)), i;
				}
				let r = n && n.length >= e.vertexCount * 3 ? n : new Float32Array(e.vertexCount * 3);
				return t.cpuState ? r.set(t.cpuState.velocities.subarray(e.vertOffset * 3, (e.vertOffset + e.vertexCount) * 3)) : r.set(e.velocities), r;
			},
			createReadbackStream(n = {}) {
				if (e.disposed || t._isDisposed) throw new o("Cannot create readback stream for a disposed body.");
				let r = n.includeNormals ?? !1, i = n.includeVelocities ?? !1, a = Math.max(2, Math.min(4, n.ringSize ?? 3)), s = e.vertexCount, c = s * 12, l = s * 16, u = t.isBodyRenderExportActive(e);
				e.readbackStreamRefs++;
				let d = t.isBodyRenderExportActive(e);
				d !== u && (e.flagsDirty = !0, t.bodyFlagsDirty = !0, d && e.hasLiveState && t.flushRenderExportImmediate());
				let f = [], p = !1, m = !1, h = 0, g = 0, _ = 0, v = new Float32Array(s * 3), y = i ? new Float32Array(s * 3) : null, b = r ? new Float32Array(s * 3) : null, x = (t) => {
					if (f.length > 0) return;
					let n = Math.max(16, c + 3 & -4), o = Math.max(16, l + 3 & -4);
					for (let s = 0; s < a; s++) f.push({
						posBuf: t.createBuffer({
							label: `nedo-stream-pos-${e.id}-${s}`,
							size: n,
							usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
						}),
						velBuf: i ? t.createBuffer({
							label: `nedo-stream-vel-${e.id}-${s}`,
							size: o,
							usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
						}) : null,
						normBuf: r ? t.createBuffer({
							label: `nedo-stream-norm-${e.id}-${s}`,
							size: n,
							usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
						}) : null,
						busy: !1
					});
				};
				return {
					get completedSequence() {
						return g;
					},
					get inFlight() {
						return m;
					},
					scheduleReadback(n) {
						if (p || e.disposed || t._isDisposed || m) return !1;
						if (!t.gpu || !t.device) {
							if (t.ensureTopologyBuilt(), t.cpuState ? (v.set(t.cpuState.positions.subarray(e.vertOffset * 3, (e.vertOffset + s) * 3)), y && y.set(t.cpuState.velocities.subarray(e.vertOffset * 3, (e.vertOffset + s) * 3))) : (v.set(e.positions), y && y.set(e.velocities)), b) {
								let t = e.clothTopo?.faces ?? e.tetTopo.surfaceFaces;
								fe(v, t, b);
							}
							return g = ++h, !0;
						}
						t.ensureTopologyBuilt();
						let a = t.device, o = t.gpu.getPositionBufferSlice(e.vertOffset, s), u = r ? t.gpu.getNormalBufferSlice(e.vertOffset, s) : null, d = i ? t.gpu.velCurrBuffer : null;
						x(a);
						let _ = f.find((e) => !e.busy);
						if (!_) return !1;
						let S = ++h;
						_.busy = !0, m = !0;
						let C = n ?? a.createCommandEncoder({ label: "nedo-body-stream-readback" });
						C.copyBufferToBuffer(o.buffer, o.byteOffset, _.posBuf, 0, c), d && _.velBuf && C.copyBufferToBuffer(d, e.vertOffset * 16, _.velBuf, 0, l), u && _.normBuf && C.copyBufferToBuffer(u.buffer, u.byteOffset, _.normBuf, 0, c), n || a.queue.submit([C.finish()]);
						let w = () => {
							if (p || t._isDisposed) {
								p && (_.posBuf.destroy(), _.velBuf?.destroy(), _.normBuf?.destroy()), _.busy = !1, m = !1;
								return;
							}
							let e = [_.posBuf.mapAsync(GPUMapMode.READ, 0, c)];
							d && _.velBuf && e.push(_.velBuf.mapAsync(GPUMapMode.READ, 0, l)), u && _.normBuf && e.push(_.normBuf.mapAsync(GPUMapMode.READ, 0, c)), Promise.all(e).then(() => {
								if (p) _.posBuf.unmap(), _.velBuf?.unmap(), _.normBuf?.unmap(), _.posBuf.destroy(), _.velBuf?.destroy(), _.normBuf?.destroy(), _.busy = !1, m = !1;
								else {
									if (v.set(new Float32Array(_.posBuf.getMappedRange(0, c))), _.posBuf.unmap(), _.velBuf && y && d) {
										let e = new Float32Array(_.velBuf.getMappedRange(0, l));
										for (let t = 0; t < s; t++) y[t * 3] = e[t * 4], y[t * 3 + 1] = e[t * 4 + 1], y[t * 3 + 2] = e[t * 4 + 2];
										_.velBuf.unmap();
									}
									_.normBuf && b && u && (b.set(new Float32Array(_.normBuf.getMappedRange(0, c))), _.normBuf.unmap()), S > g && (g = S), _.busy = !1, m = !1;
								}
							}).catch(() => {
								p && (_.posBuf.destroy(), _.velBuf?.destroy(), _.normBuf?.destroy()), _.busy = !1, m = !1;
							});
						};
						return n ? queueMicrotask(w) : w(), !0;
					},
					consumeLatest(e, t, n) {
						return g <= _ ? !1 : (e.set(v), t && y && t.set(y), n && b && n.set(b), _ = g, !0);
					},
					dispose() {
						if (p) return;
						p = !0;
						let n = t.isBodyRenderExportActive(e);
						e.readbackStreamRefs = Math.max(0, e.readbackStreamRefs - 1), !e.disposed && t.isBodyRenderExportActive(e) !== n && (e.flagsDirty = !0, t.bodyFlagsDirty = !0);
						for (let e of f) e.busy || (e.posBuf.destroy(), e.velBuf?.destroy(), e.normBuf?.destroy());
						f = [];
					}
				};
			},
			reset(n, r) {
				if (e.disposed || t._isDisposed) return;
				let i = e.vertexCount * 3;
				Mn(n, "positions", i), Mn(r, "velocities", i), e.stateEpoch = e.stateEpoch + 1 >>> 0, e.aabbGpuEpoch = -1, t.sleepingCfg.enabled && t.cpuState && t.wakeCpuNeighborsOf(e), t.wakeGroup(e.solverGroup), e.positions.set(n ?? e.restPositions), r ? e.velocities.set(r) : e.velocities.fill(0);
				let a = r ? Nn(r) : 0;
				if (e.enabled ? (t.ballisticSpeedFloor = Math.max(t.ballisticSpeedFloor, a), e.pendingBallisticSpeed = void 0) : e.pendingBallisticSpeed = a, e.pinTargets.set(e.positions), e.prevPinTargets.set(e.positions), e.kind === "animated" && e.animPrevTarget && e.animNextTarget && (e.animPrevTarget.set(e.positions), e.animNextTarget.set(e.positions), e.animTargetsDirty = !1, e.animTargetsSnapPrev = !1, e.animHasMotion = !1, e.animMaxDisp = 0, t.animRestDirty = !0), e.pinMovedMark.fill(0), e.pinCapturedOnGpu.fill(0), e.movedPinCount = 0, e.activeMovedPinCount = 0, e.extForces.fill(0), e.hasActiveExtForce = !1, e.extForceDirtyMin = 1e400, e.extForceDirtyMax = -1, t.purgePendingPatchesForBody(e), !t.topologyDirty && e.hasLiveState && t.gpu && t.gpu.hasTopology) {
					t.flushPendingPatchesImmediate();
					let n = new Float32Array(e.vertexCount * 4), r = new Float32Array(e.vertexCount * 4), i = new Float32Array(e.vertexCount * 4), a = new Float32Array(e.vertexCount * 4), o = new Uint32Array(i.buffer), s = e.kind === "softbody" ? new Uint8Array(e.vertexCount) : null;
					if (s && e.tetTopo) for (let t = 0; t < e.tetTopo.surfaceVertexIds.length; t++) s[e.tetTopo.surfaceVertexIds[t]] = 1;
					let c = t.bodies.indexOf(e);
					for (let l = 0; l < e.vertexCount; l++) {
						let u = e.positions[l * 3], d = e.positions[l * 3 + 1], f = e.positions[l * 3 + 2];
						n[l * 4] = u, n[l * 4 + 1] = d, n[l * 4 + 2] = f, n[l * 4 + 3] = e.masses[l], r[l * 4] = e.velocities[l * 3], r[l * 4 + 1] = e.velocities[l * 3 + 1], r[l * 4 + 2] = e.velocities[l * 3 + 2], a[l * 4] = u, a[l * 4 + 1] = d, a[l * 4 + 2] = f;
						let p = Gn(!s || s[l] !== 0, e.selfContact, Math.max(0, c), e.solverGroup, e.pinned[l] !== 0, !e.enabled, !e.enabled, !t.isBodyRenderExportActive(e));
						i[l * 4] = u, i[l * 4 + 1] = d, i[l * 4 + 2] = f, o[l * 4 + 3] = p;
					}
					e.flagsDirty = !1, e.wakeNeighborsPending = !1, t.renderExportStale = !1;
					let l = Math.max(t.contact.queryRadius, t.contact.bodyContactRadius) + .05;
					t.sleepingCfg.enabled && (t.gpuWakePendingSteps = Math.max(t.gpuWakePendingSteps, 12), t.sleepStepsSincePoll = 10), t.gpu.resetBodyState(e.vertOffset, e.vertexCount, e.solverGroup, n, r, i, a, c, t.sleepingCfg.enabled, l, e.kind === "animated" ? a : void 0);
				} else if (!t.topologyDirty && e.hasLiveState && t.cpuState) {
					let n = e.vertOffset * 3;
					t.cpuState.positions.set(e.positions, n), t.cpuState.pinTargets.set(e.pinTargets, n), t.cpuState.velocities.set(e.velocities, n), t.cpuState.prevVelocities.set(e.velocities, n), e.kind === "animated" && t.cpuState.animPrevTarget && t.cpuState.animNextTarget && (t.cpuState.animPrevTarget.set(e.positions, n), t.cpuState.animNextTarget.set(e.positions, n)), t.cpuState.externalForces.fill(0, n, n + e.vertexCount * 3), t.cpuState.history.lastGradient.fill(0, n, n + e.vertexCount * 3), t.cpuState.history.lastUpdate.fill(0, n, n + e.vertexCount * 3);
					let r = Math.log(t.weights.initialScale), i = e.solverGroup * 3;
					t.cpuState.history.logScale[i] = r, t.cpuState.history.logScale[i + 1] = r, t.cpuState.history.logScale[i + 2] = r, t.cpuState.contactSnapshot = null;
				} else e.hasLiveState = !1, t.topologyDirty = !0;
			}
		};
		return e.kind === "cloth" ? Object.defineProperties(n, Object.getOwnPropertyDescriptors({
			kind: "cloth",
			triangleCount: e.clothTopo.numFaces,
			get material() {
				return e.clothMat;
			},
			setMaterial(n) {
				if (e.disposed || t._isDisposed) return;
				t.wakeGroup(e.solverGroup);
				let r = {
					...e.clothMat,
					...n
				};
				te(r);
				let i = r.density !== e.clothMat.density;
				if (e.clothMat = r, i) {
					for (let t = 0; t < e.vertexCount; t++) e.masses[t] = e.clothTopo.vertexArea[t] * r.density;
					if (e.hasLiveState) {
						if (t.gpu) for (let n = 0; n < e.vertexCount; n++) t.queueMassPatch(e.vertOffset + n, e.masses[n]);
						else t.cpuState && t.cpuState.masses.set(e.masses, e.vertOffset);
					}
				}
				t.materialDirty = !0;
			}
		})) : e.kind === "animated" ? Object.defineProperties(n, Object.getOwnPropertyDescriptors({
			kind: "animated",
			triangleCount: e.clothTopo.numFaces,
			get targetStiffness() {
				return e.animTargetStiffness;
			},
			get membraneStiffness() {
				return e.animMembraneStiffness;
			},
			get regularization() {
				return e.animRegularization;
			},
			get friction() {
				return e.animFriction;
			},
			setTargetPositions(n, r) {
				if (e.disposed || t._isDisposed) return;
				let i = e.vertexCount * 3;
				if (n.length < i) throw new o(`AnimatedBody.setTargetPositions expected Float32Array of length >= ${i}, got ${n.length}.`);
				let a = e.animPrevTarget, s = 0;
				for (let e = 0; e < i; e += 3) {
					let t = n[e], r = n[e + 1], i = n[e + 2];
					if (!Number.isFinite(t) || !Number.isFinite(r) || !Number.isFinite(i)) throw new o(`AnimatedBody.setTargetPositions positions[${e}] must be finite.`);
					let c = t - a[e], l = r - a[e + 1], u = i - a[e + 2], d = c * c + l * l + u * u;
					d > s && (s = d);
				}
				let c = r?.teleport === !0;
				if (c || e.animTargetsDirty || e.animHasMotion || s !== 0) {
					e.animNextTarget.set(n.subarray(0, i)), c ? (e.animPrevTarget.set(e.animNextTarget), e.animTargetsSnapPrev = !0, e.animHasMotion = !1, e.animMaxDisp = 0) : (e.animHasMotion = !0, e.animMaxDisp = Math.sqrt(s)), e.animTargetsDirty = !0, t.animTargetsDirty = !0, t.animRestDirty = !0, t.wakeGroup(e.solverGroup);
					for (let n = 0; n < t.surfaceAttachments.length; n++) {
						let r = t.surfaceAttachments[n];
						!r.disposed && r.enabled && r.surfaceBody === e && r.body.enabled && t.wakeGroup(r.body.solverGroup);
					}
				}
			},
			setTargetStiffness(n) {
				if (e.disposed || t._isDisposed) return;
				if (!Number.isFinite(n) || n < 0) throw new o(`AnimatedBody targetStiffness must be finite and >= 0 (got ${n}).`);
				let r = e.animTargetStiffness ?? 0;
				e.animTargetStiffness = n;
				let i = e.animVertexStiffnessScale;
				for (let t = 0; t < e.vertexCount; t++) e.masses[t] = -Math.max(n * (i ? i[t] : 1), 1e-20);
				if (e.hasLiveState) {
					if (t.gpu) {
						if (r > 0 && n > 0) t.queueRangeMassScale(e, n / r, !0);
						else {
							t.pendingRangeMassScales.length > 0 && (t.pendingRangeMassScales = t.pendingRangeMassScales.filter((t) => t.body !== e));
							for (let n = 0; n < e.vertexCount; n++) t.queueMassPatch(e.vertOffset + n, e.masses[n]);
						}
					} else t.cpuState && t.cpuState.masses.set(e.masses, e.vertOffset);
				}
				t.wakeGroup(e.solverGroup);
			},
			setMembraneStiffness(n) {
				if (!(e.disposed || t._isDisposed)) {
					if (!Number.isFinite(n) || n < 0) throw new o(`AnimatedBody membraneStiffness must be finite and >= 0 (got ${n}).`);
					e.animMembraneStiffness = n, t.materialDirty = !0, t.animRestDirty = !0, t.wakeGroup(e.solverGroup);
				}
			},
			setRegularization(n) {
				if (!(e.disposed || t._isDisposed)) {
					if (n !== "membrane" && n !== "laplacian" && n !== "none") throw new o("AnimatedBody regularization must be 'membrane', 'laplacian', or 'none'.");
					e.animRegularization = n, t.materialDirty = !0, t.animRestDirty = !0, t.wakeGroup(e.solverGroup);
				}
			},
			setFriction(n) {
				if (!(e.disposed || t._isDisposed)) {
					if (!Number.isFinite(n) || n < 0) throw new o(`AnimatedBody friction must be finite and >= 0 (got ${n}).`);
					e.animFriction = n, t.materialDirty = !0, t.wakeGroup(e.solverGroup);
				}
			},
			async readDeformationMetrics() {
				let t = await n.readPositions(), r = e.animNextTarget, i = 0, a = 0, o = 0;
				for (let n = 0; n < e.vertexCount; n++) {
					let e = n * 3, s = Math.hypot(t[e] - r[e], t[e + 1] - r[e + 1], t[e + 2] - r[e + 2]);
					s > i && (i = s), a += s, s > 1e-4 && o++;
				}
				return {
					maxDeviationM: i,
					meanDeviationM: e.vertexCount > 0 ? a / e.vertexCount : 0,
					indentedVertexCount: o
				};
			}
		})) : Object.defineProperties(n, Object.getOwnPropertyDescriptors({
			kind: "softbody",
			tetCount: e.tetTopo.numTets,
			surfaceTriangleCount: e.tetTopo.numSurfaceFaces,
			get material() {
				return e.tetMat;
			},
			setMaterial(n) {
				if (e.disposed || t._isDisposed) return;
				t.wakeGroup(e.solverGroup);
				let r = {
					...e.tetMat,
					...n
				};
				B(r);
				let i = r.density !== e.tetMat.density && !e.tetDensity;
				if (e.tetMat = r, i) {
					for (let t = 0; t < e.vertexCount; t++) e.masses[t] = e.tetTopo.vertexVolume[t] * r.density;
					if (e.hasLiveState) {
						if (t.gpu) for (let n = 0; n < e.vertexCount; n++) t.queueMassPatch(e.vertOffset + n, e.masses[n]);
						else t.cpuState && t.cpuState.masses.set(e.masses, e.vertOffset);
					}
				}
				t.materialDirty = !0;
			}
		}));
	}
	removeBody(e) {
		this.assertNotDisposed();
		let t = this.bodyHandleMap.get(e);
		if (t && !t.disposed) {
			t.disposed = !0, this.bodies = this.bodies.filter((e) => e !== t);
			for (let e = 0; e < this.springs.length; e++) {
				let n = this.springs[e];
				n.body === t && (n.enabled = !1, n.moved && (n.moved = !1, this.movedSpringCount = Math.max(0, this.movedSpringCount - 1)));
			}
			if (this.springs = this.springs.filter((e) => e.body !== t), this.surfaceAttachments.length > 0) {
				let e = null;
				for (let n = 0; n < this.surfaceAttachments.length; n++) {
					let r = this.surfaceAttachments[n];
					(r.body === t || r.surfaceBody === t) && (r.enabled = !1, r.disposed = !0, r.spring.enabled = !1, e ||= /* @__PURE__ */ new Set(), e.add(r.spring));
				}
				if (e) {
					let t = e;
					this.springs = this.springs.filter((e) => !t.has(e)), this.surfaceAttachments = this.surfaceAttachments.filter((e) => !e.disposed), this.surfAttDirty = !0;
				}
			}
			for (let e = 0; e < this.stitches.length; e++) {
				let n = this.stitches[e];
				(n.bodyA === t || n.bodyB === t) && (n.enabled = !1);
			}
			if (this.stitches = this.stitches.filter((e) => e.bodyA !== t && e.bodyB !== t), this.attachments.some((e) => e.deformable === t)) {
				for (let e of this.attachments) e.deformable === t && (this.releaseAttachmentCapture(e), e.disposed = !0);
				this.attachments = this.attachments.filter((e) => !e.disposed), this.markRigidTopologyDirty();
			}
			this.topologyDirty = !0, this.constraintsDirty = !0;
		}
	}
	assertRigidEnabled() {
		if (!this.rigidWeights) throw new o("Rigid body support is not enabled on this World. Pass `rigid: true` (or a `RigidOptions` object) to `createWorld()` to load NeDORigid weights.");
		return this.rigidWeights;
	}
	addRigidBody(e = {}) {
		this.assertNotDisposed(), this.assertRigidEnabled();
		let t = e.shapes ?? [], n = [];
		for (let e = 0; e < t.length; e++) {
			let r = t[e], i = r.friction ?? .6, a = r.contactStiffness ?? this.rigidCfg.contactStiffness, s = r.contactDamping ?? this.rigidCfg.contactDamping, c = r.margin ?? this.rigidCfg.contactMargin;
			if (!Number.isFinite(i) || i < 0) throw new o(`Rigid shape[${e}] friction must be finite and >= 0.`);
			if (!Number.isFinite(a) || a < 0 || !Number.isFinite(s) || s < 0 || !Number.isFinite(c) || c < 0) throw new o(`Rigid shape[${e}] contact parameters must be finite and >= 0.`);
			let l = r.localPosition ? [
				r.localPosition[0],
				r.localPosition[1],
				r.localPosition[2]
			] : [
				0,
				0,
				0
			], u = On(r.localRotation), d;
			if (r.type === "sphere") {
				if (!(r.radius > 0) || !Number.isFinite(r.radius)) throw new o(`Rigid sphere shape[${e}] radius must be > 0.`);
				d = [
					r.radius,
					0,
					0
				];
			} else if (r.type === "box") {
				let [t, n, i] = r.halfExtents;
				if (!(t > 0 && n > 0 && i > 0) || !Number.isFinite(t + n + i)) throw new o(`Rigid box shape[${e}] halfExtents must all be > 0.`);
				d = [
					t,
					n,
					i
				];
			} else {
				if (!(r.radius > 0) || !(r.halfHeight >= 0) || !Number.isFinite(r.radius + r.halfHeight)) throw new o(`Rigid capsule shape[${e}] radius must be > 0 and halfHeight >= 0.`);
				d = [
					r.radius,
					r.halfHeight,
					0
				];
			}
			n.push({
				type: r.type,
				localPos: l,
				localRot: u,
				extents: d,
				friction: i,
				ke: a,
				kd: s,
				margin: c
			});
		}
		let r = !!e.kinematic || e.mass === 0, i = e.density ?? 1e3;
		if (!r && e.mass !== void 0 && (!(e.mass > 0) || !Number.isFinite(e.mass))) throw new o(`RigidBody mass must be > 0 (got ${e.mass}).`);
		if (!(i > 0) || !Number.isFinite(i)) throw new o(`RigidBody density must be > 0 (got ${i}).`);
		let a = de({
			kinematic: r,
			mass: e.mass,
			density: i,
			com: e.com,
			inertia: e.inertia,
			shapes: t
		}), s = e.position ? [
			e.position[0],
			e.position[1],
			e.position[2]
		] : [
			0,
			0,
			0
		], c = On(e.rotation), l = e.linearVelocity ? [
			e.linearVelocity[0],
			e.linearVelocity[1],
			e.linearVelocity[2]
		] : [
			0,
			0,
			0
		], u = e.angularVelocity ? [
			e.angularVelocity[0],
			e.angularVelocity[1],
			e.angularVelocity[2]
		] : [
			0,
			0,
			0
		], d = e.angularDamping ?? 0;
		if (!Number.isFinite(d) || d < 0) throw new o(`RigidBody angularDamping must be finite and >= 0 (got ${d}).`);
		let f = e.collisionGroup ?? 65535, p = e.collisionMask ?? 65535;
		if (!Number.isInteger(f) || f < 0 || f > 65535 || !Number.isInteger(p) || p < 0 || p > 65535) throw new o(`RigidBody collisionGroup (${f}) and collisionMask (${p}) must be integers in [0, 0xffff].`);
		this.snapshotLiveRigidBodiesToRecords();
		let m = this.nextId++, h = {
			id: m,
			index: this.rigidBodies.length,
			label: e.label,
			kinematic: r,
			mass: a.mass,
			invMass: a.invMass,
			com: a.com,
			inertia: a.inertia,
			invInertia: a.invInertia,
			angularDamping: d,
			pos: [...s],
			rot: [...c],
			restPos: [...s],
			restRot: [...c],
			linVel: [...l],
			angVel: [...u],
			initLinVel: [...l],
			initAngVel: [...u],
			extForce: [
				0,
				0,
				0
			],
			extTorque: [
				0,
				0,
				0
			],
			adaptiveScale: +!r,
			collisionGroup: f,
			collisionMask: p,
			userArticulation: e.articulation,
			shapes: n,
			disposed: !1,
			hasLiveState: !1,
			posDirtySinceSync: !1,
			rotDirtySinceSync: !1,
			linVelDirtySinceSync: !1,
			angVelDirtySinceSync: !1
		};
		this.snapshotLiveRigidBodiesToRecords(), this.rigidBodies.push(h), this.rigidTopologyDirty = !0, this.wakeAll();
		let g = this, _ = (e, t, n, r) => {
			if (g.assertNotDisposed(), h.disposed) throw new o("RigidBody has been removed/disposed.");
			let i = n, a = 0;
			if (!g.rigidTopologyDirty) {
				if (g.gpu) {
					let t = g.gpu.getRigidPipeline()?.getLatestBodyStates();
					t && t.length >= (h.index + 1) * 16 && (i = t, a = h.index * 16 + e);
				} else if (g.cpuRigidScene) {
					let t = g.cpuRigidScene;
					e === 0 ? (i = t.bodyPos, a = h.index * 3) : e === 4 ? (i = t.bodyRot, a = h.index * 4) : e === 8 ? (i = t.bodyLinVel, a = h.index * 3) : (i = t.bodyAngVel, a = h.index * 3);
				}
			}
			if (r) {
				for (let e = 0; e < t; e++) r[e] = i[a + e];
				return r;
			}
			return t === 4 ? [
				i[a],
				i[a + 1],
				i[a + 2],
				i[a + 3]
			] : [
				i[a],
				i[a + 1],
				i[a + 2]
			];
		}, v = {
			id: m,
			label: h.label,
			mass: h.mass,
			kinematic: h.kinematic,
			com: h.com,
			shapeCount: h.shapes.length,
			get isDisposed() {
				return h.disposed || g._isDisposed;
			},
			getPosition(e) {
				return _(0, 3, h.pos, e);
			},
			getRotation(e) {
				return _(4, 4, h.rot, e);
			},
			getLinearVelocity(e) {
				return _(8, 3, h.linVel, e);
			},
			getAngularVelocity(e) {
				return _(12, 3, h.angVel, e);
			},
			async readState() {
				if (g.assertNotDisposed(), h.disposed) throw new o("RigidBody has been removed/disposed.");
				if (g.ensureRigidTopologyBuilt(), g.gpu) {
					let e = g.gpu.getRigidPipeline();
					if (e) {
						let t = h.index * 16, n = await e.readBodyStatesNow(g._stepCount, g._simTime);
						return {
							position: [
								n[t],
								n[t + 1],
								n[t + 2]
							],
							rotation: [
								n[t + 4],
								n[t + 5],
								n[t + 6],
								n[t + 7]
							],
							linearVelocity: [
								n[t + 8],
								n[t + 9],
								n[t + 10]
							],
							angularVelocity: [
								n[t + 12],
								n[t + 13],
								n[t + 14]
							]
						};
					}
				}
				let e = g.cpuRigidScene;
				if (e) {
					let t = h.index * 3, n = h.index * 4;
					return {
						position: [
							e.bodyPos[t],
							e.bodyPos[t + 1],
							e.bodyPos[t + 2]
						],
						rotation: [
							e.bodyRot[n],
							e.bodyRot[n + 1],
							e.bodyRot[n + 2],
							e.bodyRot[n + 3]
						],
						linearVelocity: [
							e.bodyLinVel[t],
							e.bodyLinVel[t + 1],
							e.bodyLinVel[t + 2]
						],
						angularVelocity: [
							e.bodyAngVel[t],
							e.bodyAngVel[t + 1],
							e.bodyAngVel[t + 2]
						]
					};
				}
				return {
					position: [...h.pos],
					rotation: [...h.rot],
					linearVelocity: [...h.linVel],
					angularVelocity: [...h.angVel]
				};
			},
			setTransform(e, t) {
				if (g.assertNotDisposed(), h.disposed) return;
				let n = !h.kinematic || h.pos[0] !== e[0] || h.pos[1] !== e[1] || h.pos[2] !== e[2];
				h.pos[0] = e[0], h.pos[1] = e[1], h.pos[2] = e[2], t && kn(h.rot, t) && (n = !0), g.rigidTopologyDirty ? (h.posDirtySinceSync = !0, t && (h.rotDirtySinceSync = !0)) : g.gpu ? g.gpu.getRigidPipeline()?.writeBodyPose(h.index, h.pos, t ? h.rot : null, !h.kinematic) : g.cpuRigidScene && (g.cpuRigidScene.bodyPos.set(h.pos, h.index * 3), t && g.cpuRigidScene.bodyRot.set(h.rot, h.index * 4), h.kinematic || (g.cpuRigidScene.bodyPosPrev.set(h.pos, h.index * 3), t && g.cpuRigidScene.bodyRotPrev.set(h.rot, h.index * 4))), n && g.wakeAll();
			},
			setVelocity(e, t) {
				g.assertNotDisposed(), h.disposed || (h.linVel[0] = e[0], h.linVel[1] = e[1], h.linVel[2] = e[2], t && (h.angVel[0] = t[0], h.angVel[1] = t[1], h.angVel[2] = t[2]), g.rigidTopologyDirty ? (h.linVelDirtySinceSync = !0, t && (h.angVelDirtySinceSync = !0)) : g.gpu ? g.gpu.getRigidPipeline()?.writeBodyVelocity(h.index, h.linVel, t ? h.angVel : null) : g.cpuRigidScene && (g.cpuRigidScene.bodyLinVel.set(h.linVel, h.index * 3), t && g.cpuRigidScene.bodyAngVel.set(h.angVel, h.index * 3)));
			},
			applyForce(e) {
				g.assertNotDisposed(), h.disposed || (h.extForce[0] += e[0], h.extForce[1] += e[1], h.extForce[2] += e[2], g.rigidExtWrenchDirty = !0);
			},
			applyTorque(e) {
				g.assertNotDisposed(), h.disposed || (h.extTorque[0] += e[0], h.extTorque[1] += e[1], h.extTorque[2] += e[2], g.rigidExtWrenchDirty = !0);
			},
			clearForces() {
				g.assertNotDisposed(), h.disposed || (h.extForce[0] = 0, h.extForce[1] = 0, h.extForce[2] = 0, h.extTorque[0] = 0, h.extTorque[1] = 0, h.extTorque[2] = 0, g.rigidExtWrenchDirty = !0);
			},
			reset(e, t, n, r) {
				if (g.assertNotDisposed(), h.disposed) return;
				let i = e ?? h.restPos, a = t ? On(t) : h.restRot, o = n ?? h.initLinVel, s = r ?? h.initAngVel;
				if (h.pos[0] = i[0], h.pos[1] = i[1], h.pos[2] = i[2], h.rot[0] = a[0], h.rot[1] = a[1], h.rot[2] = a[2], h.rot[3] = a[3], h.linVel[0] = o[0], h.linVel[1] = o[1], h.linVel[2] = o[2], h.angVel[0] = s[0], h.angVel[1] = s[1], h.angVel[2] = s[2], h.extForce[0] = 0, h.extForce[1] = 0, h.extForce[2] = 0, h.extTorque[0] = 0, h.extTorque[1] = 0, h.extTorque[2] = 0, h.adaptiveScale = +!h.kinematic, g.rigidTopologyDirty) {
					h.hasLiveState = !1, h.posDirtySinceSync = !0, h.rotDirtySinceSync = !0, h.linVelDirtySinceSync = !0, h.angVelDirtySinceSync = !0;
					for (let e = 0; e < g.joints.length; e++) {
						let t = g.joints[e];
						t.disposed || t.type !== "revolute" || (t.child === h || t.parent === h) && (t.hasLiveState = !1);
					}
				} else {
					if (g.gpu) g.gpu.getRigidPipeline()?.resetBody(h.index, h.pos, h.rot, h.linVel, h.angVel, h.adaptiveScale, h.angularDamping);
					else if (g.cpuRigidScene) {
						let e = g.cpuRigidScene, t = h.index * 3, n = h.index * 4, r = h.index * 6;
						e.bodyPos.set(h.pos, t), e.bodyPosPrev.set(h.pos, t), e.bodyRot.set(h.rot, n), e.bodyRotPrev.set(h.rot, n), e.bodyLinVel.set(h.linVel, t), e.bodyAngVel.set(h.angVel, t), e.bodyExtForce.set(h.extForce, t), e.bodyExtTorque.set(h.extTorque, t), e.adaptiveScale[h.index] = h.adaptiveScale, e.history.rotation.set(h.rot, n), e.history.lastGradient.fill(0, r, r + 6), e.history.lastUpdate.fill(0, r, r + 6);
						let i = e.history.historyWindow;
						if (i > 1) {
							let t = h.index * (i - 1) * 12;
							e.history.older.fill(0, t, t + (i - 1) * 12);
						}
					}
					for (let e = 0; e < g.joints.length; e++) {
						let t = g.joints[e];
						t.disposed || t.type !== "revolute" || (t.child === h || t.parent === h) && (g.gpu ? g.gpu.getRigidPipeline()?.resetJointAnglePrev(t.index, t.restAngle) : g.cpuRigidScene && g.cpuRigidScene.joints[t.index] && (g.cpuRigidScene.joints[t.index].anglePrev = t.restAngle));
					}
				}
				g.wakeAll();
			}
		};
		return this.rigidHandleMap.set(v, h), v;
	}
	markRigidTopologyDirty() {
		this.snapshotLiveRigidBodiesToRecords(), this.rigidTopologyDirty = !0;
	}
	snapshotLiveRigidBodiesToRecords() {
		if (!(this.rigidTopologyDirty || this.rigidBodies.length === 0)) {
			if (this.gpu) {
				let e = this.gpu.getRigidPipeline()?.getLatestBodyStates();
				if (e && e.length >= this.rigidBodies.length * 16) for (let t = 0; t < this.rigidBodies.length; t++) {
					let n = this.rigidBodies[t];
					if (n.disposed) continue;
					let r = t * 16;
					n.pos[0] = e[r], n.pos[1] = e[r + 1], n.pos[2] = e[r + 2], n.rot[0] = e[r + 4], n.rot[1] = e[r + 5], n.rot[2] = e[r + 6], n.rot[3] = e[r + 7], n.linVel[0] = e[r + 8], n.linVel[1] = e[r + 9], n.linVel[2] = e[r + 10], n.adaptiveScale = e[r + 11], n.angVel[0] = e[r + 12], n.angVel[1] = e[r + 13], n.angVel[2] = e[r + 14];
				}
			} else if (this.cpuRigidScene) {
				let e = this.cpuRigidScene;
				for (let t = 0; t < this.rigidBodies.length; t++) {
					let n = this.rigidBodies[t];
					n.disposed || (n.pos[0] = e.bodyPos[t * 3], n.pos[1] = e.bodyPos[t * 3 + 1], n.pos[2] = e.bodyPos[t * 3 + 2], n.rot[0] = e.bodyRot[t * 4], n.rot[1] = e.bodyRot[t * 4 + 1], n.rot[2] = e.bodyRot[t * 4 + 2], n.rot[3] = e.bodyRot[t * 4 + 3], n.linVel[0] = e.bodyLinVel[t * 3], n.linVel[1] = e.bodyLinVel[t * 3 + 1], n.linVel[2] = e.bodyLinVel[t * 3 + 2], n.angVel[0] = e.bodyAngVel[t * 3], n.angVel[1] = e.bodyAngVel[t * 3 + 1], n.angVel[2] = e.bodyAngVel[t * 3 + 2], n.adaptiveScale = e.adaptiveScale[t]);
				}
			}
		}
	}
	removeRigidBody(e) {
		this.assertNotDisposed();
		let t = this.rigidHandleMap.get(e);
		if (t && !t.disposed) {
			this.snapshotLiveRigidBodiesToRecords(), t.disposed = !0, this.rigidBodies = this.rigidBodies.filter((e) => e !== t);
			for (let e of this.joints) (e.parent === t || e.child === t) && (e.disposed = !0);
			this.joints = this.joints.filter((e) => !e.disposed);
			for (let e of this.joints) e.mimicLeader && e.mimicLeader.disposed && (e.mimicLeader = void 0);
			for (let e of this.attachments) e.body === t && (this.releaseAttachmentCapture(e), e.disposed = !0);
			this.attachments = this.attachments.filter((e) => !e.disposed), this.rigidTopologyDirty = !0, this.wakeAll();
		}
	}
	addJoint(e) {
		this.assertNotDisposed(), this.assertRigidEnabled();
		let t = this.rigidHandleMap.get(e.child);
		if (!t || t.disposed) throw new o("Joint child RigidBody does not belong to this World or was disposed.");
		let n = null;
		if (e.parent !== null) {
			let r = this.rigidHandleMap.get(e.parent);
			if (!r || r.disposed) throw new o("Joint parent RigidBody does not belong to this World or was disposed.");
			if (r === t) throw new o("Joint parent and child cannot be the same RigidBody.");
			n = r;
		}
		let r = e.type === "fixed" ? 0 : e.type === "ball" ? 1 : e.type === "revolute" ? 2 : e.type === "prismatic" ? 3 : e.type === "distance" ? 4 : -1;
		if (r < 0) throw new o(`Unsupported joint type: ${String(e.type)}.`);
		let i = e.type === "prismatic" ? [
			1,
			0,
			0
		] : [
			0,
			1,
			0
		], a = jn(e.axis ?? i), s = e.linearStiffness ?? 1e5, c = e.angularStiffness ?? 1e5, l = e.linearDamping ?? 0, u = e.angularDamping ?? 0, d = e.limitLower === void 0 ? e.type === "distance" ? 0 : -1e30 : e.limitLower, f = e.limitUpper === void 0 ? e.type === "distance" ? -1 : 1e30 : e.limitUpper, p = e.limitStiffness ?? (e.type === "revolute" ? c : s), m = e.limitDamping ?? 0, h = e.targetPosition ?? 0, g = e.targetVelocity ?? 0, _ = e.driveStiffness ?? 0, v = e.driveDamping ?? 0, y, b = 1, x = 0;
		if (e.mimic !== void 0) {
			if (e.type !== "revolute" && e.type !== "prismatic") throw new o(`Joint mimic is only supported for 'revolute' and 'prismatic' joints (got '${e.type}').`);
			let t = this.jointHandleMap.get(e.mimic.joint);
			if (!t || t.disposed) throw new o("Joint mimic leader does not belong to this World or was disposed.");
			if (t.type !== e.type) throw new o(`Joint mimic leader type ('${t.type}') must match follower type ('${e.type}').`);
			if (b = e.mimic.multiplier ?? 1, x = e.mimic.offset ?? 0, !Number.isFinite(b) || !Number.isFinite(x)) throw new o(`Joint mimic multiplier (${b}) and offset (${x}) must be finite numbers.`);
			y = t;
		}
		let S = this.nextId++, C = {
			id: S,
			index: this.joints.length,
			type: e.type,
			typeCode: r,
			label: e.label,
			parent: n,
			child: t,
			parentAnchor: e.parentAnchor ? [
				e.parentAnchor[0],
				e.parentAnchor[1],
				e.parentAnchor[2]
			] : [
				0,
				0,
				0
			],
			parentRot: On(e.parentRotation),
			childAnchor: e.childAnchor ? [
				e.childAnchor[0],
				e.childAnchor[1],
				e.childAnchor[2]
			] : [
				0,
				0,
				0
			],
			childRot: On(e.childRotation),
			axis: a,
			linearKe: s,
			angularKe: c,
			linearKd: l,
			angularKd: u,
			limitLower: d,
			limitUpper: f,
			limitKe: p,
			limitKd: m,
			targetQ: h,
			targetQd: g,
			driveKe: _,
			driveKd: v,
			restAngle: 0,
			mimicLeader: y,
			mimicMultiplier: b,
			mimicOffset: x,
			collideConnected: e.collideConnected ?? !1,
			enabled: e.enabled ?? !0,
			disposed: !1,
			hasLiveState: !1
		};
		this.joints.push(C), this.markRigidTopologyDirty();
		let w = this, T = {
			id: S,
			type: C.type,
			label: C.label,
			parent: e.parent,
			child: e.child,
			get isDisposed() {
				return C.disposed || w._isDisposed;
			},
			setTargetPosition(e) {
				w.assertNotDisposed(), !C.disposed && Number.isFinite(e) && (C.targetQ = e, w.rigidTopologyDirty || (w.gpu ? w.gpu.getRigidPipeline()?.writeJointTargets(C.index, C.targetQ, C.targetQd) : w.cpuRigidScene && w.cpuRigidScene.joints[C.index] && (w.cpuRigidScene.joints[C.index].targetQ = C.targetQ)));
			},
			setTargetVelocity(e) {
				w.assertNotDisposed(), !C.disposed && Number.isFinite(e) && (C.targetQd = e, w.rigidTopologyDirty || (w.gpu ? w.gpu.getRigidPipeline()?.writeJointTargets(C.index, C.targetQ, C.targetQd) : w.cpuRigidScene && w.cpuRigidScene.joints[C.index] && (w.cpuRigidScene.joints[C.index].targetQd = C.targetQd)));
			},
			setEnabled(e) {
				w.assertNotDisposed(), C.disposed || C.enabled === e || (C.enabled = e, w.markRigidTopologyDirty());
			},
			dispose() {
				if (!C.disposed) {
					C.disposed = !0, w.joints = w.joints.filter((e) => e !== C);
					for (let e of w.joints) e.mimicLeader === C && (e.mimicLeader = void 0);
					w.markRigidTopologyDirty();
				}
			}
		};
		return this.jointHandleMap.set(T, C), T;
	}
	releaseAttachmentCapture(e) {
		e.capturedLocalPoint &&= (this.gpu?.getRigidPipeline()?.releaseAttachmentLocalPoint(e.capturedLocalPoint), void 0);
	}
	addAttachment(e) {
		this.assertNotDisposed(), this.assertRigidEnabled();
		let t = this.rigidHandleMap.get(e.body);
		if (!t || t.disposed) throw new o("Attachment RigidBody does not belong to this World or was disposed.");
		let n = this.bodyHandleMap.get(e.deformable);
		if (!n || n.disposed) throw new o("Attachment DeformableBody does not belong to this World or was disposed.");
		if (!Number.isInteger(e.vertexIndex) || e.vertexIndex < 0 || e.vertexIndex >= n.vertexCount) throw new o(`Attachment vertexIndex ${e.vertexIndex} out of bounds [0, ${n.vertexCount}).`);
		let r = e.stiffness ?? 1e4, i = e.damping ?? 0;
		if (!(r >= 0) || !Number.isFinite(r) || !(i >= 0) || !Number.isFinite(i)) throw new o("Attachment stiffness and damping must be finite and >= 0.");
		this.snapshotLiveRigidBodiesToRecords();
		let a, s;
		if (e.localPoint) a = [
			e.localPoint[0],
			e.localPoint[1],
			e.localPoint[2]
		];
		else {
			let r = e.vertexIndex * 3, i = [
				n.positions[r],
				n.positions[r + 1],
				n.positions[r + 2]
			], o = this.gpu?.posMassBuffer ?? null, c = (o && n.hasLiveState ? 1 : 0) | (t.hasLiveState && !t.posDirtySinceSync ? 2 : 0) | (t.hasLiveState && !t.rotDirtySinceSync ? 4 : 0);
			if (s = this.gpu?.getRigidPipeline()?.captureAttachmentLocalPoint(o, n.vertOffset + e.vertexIndex, t.index, c, i, t.pos, t.rot) ?? void 0, s) a = [
				0,
				0,
				0
			];
			else {
				let t = e.body.getPosition(), n = e.body.getRotation();
				a = D(n, [
					i[0] - t[0],
					i[1] - t[1],
					i[2] - t[2]
				]);
			}
		}
		let c = this.nextId++, l = {
			id: c,
			body: t,
			deformable: n,
			localVertex: e.vertexIndex,
			localPoint: a,
			capturedLocalPoint: s,
			stiffness: r,
			damping: i,
			enabled: e.enabled ?? !0,
			disposed: !1
		};
		this.attachments.push(l), this.rigidTopologyDirty = !0, l.enabled && this.wakeGroup(n.solverGroup);
		let u = this;
		return {
			id: c,
			body: e.body,
			deformable: e.deformable,
			vertexIndex: e.vertexIndex,
			get isDisposed() {
				return l.disposed || u._isDisposed;
			},
			setStiffness(e) {
				u.assertNotDisposed(), !l.disposed && e >= 0 && Number.isFinite(e) && (l.stiffness = e, u.markRigidTopologyDirty(), l.enabled && u.wakeGroup(l.deformable.solverGroup));
			},
			setDamping(e) {
				u.assertNotDisposed(), !l.disposed && e >= 0 && Number.isFinite(e) && (l.damping = e, u.markRigidTopologyDirty(), l.enabled && u.wakeGroup(l.deformable.solverGroup));
			},
			setEnabled(e) {
				u.assertNotDisposed(), l.disposed || l.enabled === e || (l.enabled = e, u.markRigidTopologyDirty(), u.wakeGroup(l.deformable.solverGroup));
			},
			dispose() {
				l.disposed || (l.disposed = !0, u.releaseAttachmentCapture(l), u.attachments = u.attachments.filter((e) => e !== l), u.markRigidTopologyDirty(), u.wakeGroup(l.deformable.solverGroup));
			}
		};
	}
	addCollider(e) {
		this.assertNotDisposed();
		let t = this.nextId++, n = e.friction ?? .6;
		if (!Number.isFinite(n) || n < 0) throw new o(`Collider friction must be finite and >= 0 (got ${n}).`);
		let r = Pn(e.collisionGroup, "collider.collisionGroup"), i = Pn(e.collisionMask, "collider.collisionMask");
		if (e.type === "trimesh") {
			if (!this.gpu) throw new o("trimesh BVH colliders require the WebGPU backend.");
			let a = he(e.positions, e.indices), s = e.position ? [...e.position] : [
				0,
				0,
				0
			], c = On(e.rotation), l = this.gpu.addTriMeshCollider(t, a, n, e.maxQueryDist ?? .05, s, c, Fn(r, i));
			this.triMeshColliders.set(t, l), this.wakeAll();
			let u = new Uint32Array(e.indices), d = this, f = {
				id: t,
				type: "trimesh",
				label: e.label,
				setTransform(e, t, n) {
					let r = l.pos[0] !== e[0] || l.pos[1] !== e[1] || l.pos[2] !== e[2];
					l.pos[0] = e[0], l.pos[1] = e[1], l.pos[2] = e[2], t && kn(l.quat, t) && (r = !0), n?.teleport && (l.prevPos[0] = l.pos[0], l.prevPos[1] = l.pos[1], l.prevPos[2] = l.pos[2], l.prevQuat[0] = l.quat[0], l.prevQuat[1] = l.quat[1], l.prevQuat[2] = l.quat[2], l.prevQuat[3] = l.quat[3], r = !0), r && d.wakeAll();
				},
				updateMeshPositions: (e) => {
					if (d._isDisposed || !d.triMeshColliders.has(t) || !d.gpu) return;
					let n = he(e, u);
					d.gpu.updateTriMeshBvh(l, n), d.wakeAll();
				},
				setFriction(e) {
					l.friction = Math.max(0, e);
				},
				setEnabled(e) {
					l.enabled = e, d.wakeAll();
				}
			};
			return this.colliderHandleIds.set(f, t), f;
		}
		let a;
		if (e.type === "plane") {
			let o = jn(e.normal);
			a = {
				id: t,
				type: "plane",
				label: e.label,
				enabled: !0,
				friction: n,
				p0: o,
				p1: [
					e.offset,
					0,
					0
				],
				prevP0: [...o],
				prevP1: [
					e.offset,
					0,
					0
				],
				quat: [
					0,
					0,
					0,
					1
				],
				prevQuat: [
					0,
					0,
					0,
					1
				],
				radius: 0,
				collisionGroup: r,
				collisionMask: i,
				baseNormal: [...o],
				interpStartP0: [...o],
				interpStartP1: [
					e.offset,
					0,
					0
				],
				interpStartQuat: [
					0,
					0,
					0,
					1
				],
				interpEndP0: [...o],
				interpEndP1: [
					e.offset,
					0,
					0
				],
				interpEndQuat: [
					0,
					0,
					0,
					1
				]
			};
		} else if (e.type === "sphere") {
			if (!(e.radius > 0)) throw new o("Sphere collider radius must be > 0.");
			a = {
				id: t,
				type: "sphere",
				label: e.label,
				enabled: !0,
				friction: n,
				p0: [...e.center],
				p1: [
					0,
					0,
					0
				],
				prevP0: [...e.center],
				prevP1: [
					0,
					0,
					0
				],
				quat: [
					0,
					0,
					0,
					1
				],
				prevQuat: [
					0,
					0,
					0,
					1
				],
				radius: e.radius,
				collisionGroup: r,
				collisionMask: i,
				interpStartP0: [...e.center],
				interpStartP1: [
					0,
					0,
					0
				],
				interpStartQuat: [
					0,
					0,
					0,
					1
				],
				interpEndP0: [...e.center],
				interpEndP1: [
					0,
					0,
					0
				],
				interpEndQuat: [
					0,
					0,
					0,
					1
				]
			};
		} else if (e.type === "capsule") {
			if (!(e.radius > 0)) throw new o("Capsule collider radius must be > 0.");
			let s = [
				.5 * (e.a[0] + e.b[0]),
				.5 * (e.a[1] + e.b[1]),
				.5 * (e.a[2] + e.b[2])
			];
			a = {
				id: t,
				type: "capsule",
				label: e.label,
				enabled: !0,
				friction: n,
				p0: [...e.a],
				p1: [...e.b],
				prevP0: [...e.a],
				prevP1: [...e.b],
				quat: [
					0,
					0,
					0,
					1
				],
				prevQuat: [
					0,
					0,
					0,
					1
				],
				radius: e.radius,
				collisionGroup: r,
				collisionMask: i,
				baseCapA: [
					e.a[0] - s[0],
					e.a[1] - s[1],
					e.a[2] - s[2]
				],
				baseCapB: [
					e.b[0] - s[0],
					e.b[1] - s[1],
					e.b[2] - s[2]
				],
				interpStartP0: [...e.a],
				interpStartP1: [...e.b],
				interpStartQuat: [
					0,
					0,
					0,
					1
				],
				interpEndP0: [...e.a],
				interpEndP1: [...e.b],
				interpEndQuat: [
					0,
					0,
					0,
					1
				]
			};
		} else if (e.type === "cylinder") {
			if (!(e.radius > 0) || !(e.halfHeight > 0)) throw new o("Cylinder collider radius and halfHeight must be > 0.");
			let s = On(e.rotation);
			a = {
				id: t,
				type: "cylinder",
				label: e.label,
				enabled: !0,
				friction: n,
				p0: [...e.center],
				p1: [
					e.halfHeight,
					0,
					0
				],
				prevP0: [...e.center],
				prevP1: [
					e.halfHeight,
					0,
					0
				],
				quat: s,
				prevQuat: [...s],
				radius: e.radius,
				collisionGroup: r,
				collisionMask: i,
				interpStartP0: [...e.center],
				interpStartP1: [
					e.halfHeight,
					0,
					0
				],
				interpStartQuat: [...s],
				interpEndP0: [...e.center],
				interpEndP1: [
					e.halfHeight,
					0,
					0
				],
				interpEndQuat: [...s]
			};
		} else {
			let o = On(e.rotation);
			a = {
				id: t,
				type: "box",
				label: e.label,
				enabled: !0,
				friction: n,
				p0: [...e.center],
				p1: [...e.halfExtents],
				prevP0: [...e.center],
				prevP1: [...e.halfExtents],
				quat: o,
				prevQuat: [...o],
				radius: 0,
				collisionGroup: r,
				collisionMask: i,
				interpStartP0: [...e.center],
				interpStartP1: [...e.halfExtents],
				interpStartQuat: [...o],
				interpEndP0: [...e.center],
				interpEndP1: [...e.halfExtents],
				interpEndQuat: [...o]
			};
		}
		this.analyticColliders.push(a), this.collidersDirty = !0, this.wakeAll();
		let s = this, c = {
			id: t,
			type: a.type,
			label: a.label,
			setTransform(e, t, n) {
				let r = !1;
				if (a.type === "plane") {
					if (t && a.baseNormal) {
						kn(a.quat, t) && (r = !0);
						let e = a.quat[0], n = a.quat[1], i = a.quat[2], o = a.quat[3], s = a.baseNormal[0], c = a.baseNormal[1], l = a.baseNormal[2], u = 2 * (n * l - i * c), d = 2 * (i * s - e * l), f = 2 * (e * c - n * s), p = s + o * u + (n * f - i * d), m = c + o * d + (i * u - e * f), h = l + o * f + (e * d - n * u), g = 1 / (Math.hypot(p, m, h) || 1), _ = p * g, v = m * g, y = h * g;
						(a.p0[0] !== _ || a.p0[1] !== v || a.p0[2] !== y) && (a.p0[0] = _, a.p0[1] = v, a.p0[2] = y, r = !0);
					}
					let n = e[0] * a.p0[0] + e[1] * a.p0[1] + e[2] * a.p0[2];
					a.p1[0] !== n && (a.p1[0] = n, r = !0);
				} else if (a.type === "capsule" && a.baseCapA && a.baseCapB) {
					t && kn(a.quat, t) && (r = !0);
					let n = a.quat[0], i = a.quat[1], o = a.quat[2], s = a.quat[3], c = a.baseCapA[0], l = a.baseCapA[1], u = a.baseCapA[2], d = 2 * (i * u - o * l), f = 2 * (o * c - n * u), p = 2 * (n * l - i * c), m = e[0] + c + s * d + (i * p - o * f), h = e[1] + l + s * f + (o * d - n * p), g = e[2] + u + s * p + (n * f - i * d), _ = a.baseCapB[0], v = a.baseCapB[1], y = a.baseCapB[2], b = 2 * (i * y - o * v), x = 2 * (o * _ - n * y), S = 2 * (n * v - i * _), C = e[0] + _ + s * b + (i * S - o * x), w = e[1] + v + s * x + (o * b - n * S), T = e[2] + y + s * S + (n * x - i * b);
					(a.p0[0] !== m || a.p0[1] !== h || a.p0[2] !== g || a.p1[0] !== C || a.p1[1] !== w || a.p1[2] !== T) && (a.p0[0] = m, a.p0[1] = h, a.p0[2] = g, a.p1[0] = C, a.p1[1] = w, a.p1[2] = T, r = !0);
				} else (a.p0[0] !== e[0] || a.p0[1] !== e[1] || a.p0[2] !== e[2]) && (a.p0[0] = e[0], a.p0[1] = e[1], a.p0[2] = e[2], r = !0), t && kn(a.quat, t) && (r = !0);
				n?.teleport && (a.prevP0[0] = a.p0[0], a.prevP0[1] = a.p0[1], a.prevP0[2] = a.p0[2], a.prevP1[0] = a.p1[0], a.prevP1[1] = a.p1[1], a.prevP1[2] = a.p1[2], a.prevQuat[0] = a.quat[0], a.prevQuat[1] = a.quat[1], a.prevQuat[2] = a.quat[2], a.prevQuat[3] = a.quat[3], r = !0), r && (s.collidersDirty = !0, s.wakeAll());
			},
			setFriction(e) {
				a.friction = Math.max(0, e), s.collidersDirty = !0;
			},
			setEnabled(e) {
				a.enabled = e, s.collidersDirty = !0, s.wakeAll();
			}
		};
		return this.colliderHandleIds.set(c, t), c;
	}
	removeCollider(e) {
		this.assertNotDisposed();
		let t = this.colliderHandleIds.get(e);
		t !== void 0 && (this.colliderHandleIds.delete(e), this.triMeshColliders.has(t) ? (this.gpu?.removeTriMeshCollider(t), this.triMeshColliders.delete(t), this.tmInterpScratch.delete(t), this.wakeAll()) : (this.analyticColliders = this.analyticColliders.filter((e) => e.id !== t), this.collidersDirty = !0, this.wakeAll()));
	}
	addSpring(e) {
		this.assertNotDisposed();
		let t = this.bodyHandleMap.get(e.body);
		if (!t || t.disposed) throw new o("Spring body does not belong to this World.");
		let n = [
			0,
			0,
			0,
			0
		], r = [
			0,
			0,
			0,
			0
		];
		if (e.vertices && e.vertices.length > 0) {
			let i = e.vertices.length, a = [];
			for (let n = 0; n < i; n++) {
				let r = e.vertices[n];
				if (!Number.isInteger(r) || r < 0 || r >= t.vertexCount) throw new o(`Spring vertices[${n}] (${r}) must be an integer in [0, ${t.vertexCount}).`);
				let s = e.weights ? e.weights[n] : 1 / i;
				if (!Number.isFinite(s) || s < 0) throw new o(`Spring weight must be finite and >= 0 (got ${s}).`);
				s > 0 && a.push({
					v: r,
					w: s
				});
			}
			if (a.length === 0) throw new o("Spring must have at least one positive weight.");
			a.length > 4 && (a.sort((e, t) => t.w - e.w), a.length = 4);
			let s = 0;
			for (let e of a) s += e.w;
			for (let e = 0; e < a.length; e++) n[e] = a[e].v, r[e] = a[e].w / s;
		} else if (e.vertexIndex !== void 0) {
			let i = e.vertexIndex;
			if (!Number.isInteger(i) || i < 0 || i >= t.vertexCount) throw new o(`Spring vertexIndex ${i} must be an integer in [0, ${t.vertexCount}).`);
			if (e.radius && e.radius > 0) {
				let a = e.radius * e.radius, o = t.restPositions[i * 3], s = t.restPositions[i * 3 + 1], c = t.restPositions[i * 3 + 2], l = [];
				for (let e = 0; e < t.vertexCount; e++) {
					let n = t.restPositions[e * 3] - o, r = t.restPositions[e * 3 + 1] - s, i = t.restPositions[e * 3 + 2] - c, u = n * n + r * r + i * i;
					if (u < a) {
						let t = 1 - u / a;
						l.push({
							v: e,
							w: t * t
						});
					}
				}
				l.sort((e, t) => t.w - e.w), l.length > 4 && (l.length = 4);
				let u = 0;
				for (let e of l) u += e.w;
				for (let e = 0; e < l.length; e++) n[e] = l[e].v, r[e] = l[e].w / u;
			} else n[0] = i, r[0] = 1;
		} else throw new o("addSpring requires either `vertexIndex` or `vertices`.");
		let i = e.stiffness ?? 500, a = Math.max(0, e.maxForce ?? 0), s = Math.max(0, e.damping ?? 0), c = {
			id: this.nextId++,
			body: t,
			localVerts: n,
			weights: r,
			target: [
				e.target[0],
				e.target[1],
				e.target[2]
			],
			prevTarget: [
				e.target[0],
				e.target[1],
				e.target[2]
			],
			interpStart: [
				e.target[0],
				e.target[1],
				e.target[2]
			],
			interpEnd: [
				e.target[0],
				e.target[1],
				e.target[2]
			],
			moved: !1,
			stiffness: i,
			maxForce: a,
			damping: s,
			enabled: !0
		};
		this.springs.push(c), this.constraintsDirty = !0, this.wakeGroup(t.solverGroup);
		let l = {
			id: c.id,
			setTarget: (e, t) => {
				!c.enabled || c.body.disposed || this._isDisposed || this.updateSpringTarget(c, e[0], e[1], e[2], t?.teleport === !0);
			},
			setStiffness: (e) => {
				!c.enabled || c.body.disposed || this._isDisposed || (c.stiffness = Math.max(0, e), this.constraintsDirty = !0, this.wakeGroup(t.solverGroup));
			},
			setMaxForce: (e) => {
				!c.enabled || c.body.disposed || this._isDisposed || (c.maxForce = Math.max(0, e), this.constraintsDirty = !0);
			},
			setDamping: (e) => {
				!c.enabled || c.body.disposed || this._isDisposed || (c.damping = Math.max(0, e), this.constraintsDirty = !0);
			},
			dispose: () => {
				c.enabled && (c.enabled = !1, c.moved && (c.moved = !1, this.movedSpringCount = Math.max(0, this.movedSpringCount - 1)), this.springs = this.springs.filter((e) => e !== c), this._isDisposed || (this.constraintsDirty = !0, t.disposed || this.wakeGroup(t.solverGroup)));
			}
		};
		return this.springHandleMap.set(l, c), l;
	}
	addSurfaceAttachment(e) {
		this.assertNotDisposed();
		let t = this.bodyHandleMap.get(e.body), n = this.bodyHandleMap.get(e.surfaceBody);
		if (!t || t.disposed || !n || n.disposed) throw new o("addSurfaceAttachment: both `body` and `surfaceBody` must belong to this World and not be disposed.");
		if (!Number.isInteger(e.vertexIndex) || e.vertexIndex < 0 || e.vertexIndex >= t.vertexCount) throw new o(`addSurfaceAttachment: vertexIndex (${e.vertexIndex}) must be an integer in [0, ${t.vertexCount}).`);
		let r = n.clothTopo ? n.clothTopo.faces : n.tetTopo?.surfaceFaces, i = r ? Math.floor(r.length / 3) : 0;
		if (!r || !Number.isInteger(e.triangleIndex) || e.triangleIndex < 0 || e.triangleIndex >= i) throw new o(`addSurfaceAttachment: triangleIndex (${e.triangleIndex}) must be an integer in [0, ${i}).`);
		let [a, s, c] = e.barycentric;
		if (!Number.isFinite(a) || !Number.isFinite(s) || !Number.isFinite(c)) throw new o("addSurfaceAttachment: barycentric weights must be finite.");
		let l = e.localOffset ? [
			e.localOffset[0],
			e.localOffset[1],
			e.localOffset[2]
		] : [
			0,
			0,
			0
		];
		if (!Number.isFinite(l[0]) || !Number.isFinite(l[1]) || !Number.isFinite(l[2])) throw new o("addSurfaceAttachment: localOffset must be finite.");
		let u = e.stiffness ?? 1e3, d = e.maxForce ?? 0, f = e.damping ?? 0;
		if (!Number.isFinite(d) || d < 0) throw new o(`addSurfaceAttachment: maxForce must be finite and >= 0 (got ${d}).`);
		if (!Number.isFinite(f) || f < 0) throw new o(`addSurfaceAttachment: damping must be finite and >= 0 (got ${f}).`);
		if (!Number.isFinite(u) || u < 0) throw new o(`addSurfaceAttachment: stiffness must be finite and >= 0 (got ${u}).`);
		let p = e.enabled ?? !0, m = r[e.triangleIndex * 3], h = r[e.triangleIndex * 3 + 1], g = r[e.triangleIndex * 3 + 2], _ = n.positions, v = _[m * 3], y = _[m * 3 + 1], b = _[m * 3 + 2], x = _[h * 3], S = _[h * 3 + 1], C = _[h * 3 + 2], w = _[g * 3], T = _[g * 3 + 1], E = _[g * 3 + 2], D = x - v, O = S - y, k = C - b, A = Math.max(Math.hypot(D, O, k), 1e-12), j = D / A, M = O / A, N = k / A, P = w - v, F = T - y, I = E - b, L = M * I - N * F, R = N * P - j * I, z = j * F - M * P, B = Math.max(Math.hypot(L, R, z), 1e-12), V = L / B, H = R / B, U = z / B, ee = H * N - U * M, W = U * j - V * N, te = V * M - H * j, ne = a * v + s * x + c * w + l[0] * j + l[1] * ee + l[2] * V, re = a * y + s * S + c * T + l[0] * M + l[1] * W + l[2] * H, ie = a * b + s * C + c * E + l[0] * N + l[1] * te + l[2] * U, G = {
			id: this.nextId++,
			body: t,
			surfaceBody: n,
			localVerts: [
				e.vertexIndex,
				0,
				0,
				0
			],
			weights: [
				1,
				0,
				0,
				0
			],
			target: [
				ne,
				re,
				ie
			],
			prevTarget: [
				ne,
				re,
				ie
			],
			interpStart: [
				ne,
				re,
				ie
			],
			interpEnd: [
				ne,
				re,
				ie
			],
			moved: !1,
			stiffness: u,
			maxForce: d,
			damping: f,
			enabled: p
		};
		this.springs.push(G);
		let K = {
			id: this.nextId++,
			body: t,
			surfaceBody: n,
			localVertex: e.vertexIndex,
			triangleIndex: e.triangleIndex,
			v0: m,
			v1: h,
			v2: g,
			bary: [
				a,
				s,
				c
			],
			localOffset: l,
			spring: G,
			enabled: p,
			disposed: !1
		};
		this.surfaceAttachments.push(K), this.constraintsDirty = !0, this.surfAttDirty = !0, this.wakeGroup(t.solverGroup), this.wakeGroup(n.solverGroup);
		let q = this;
		return {
			id: K.id,
			body: e.body,
			surfaceBody: e.surfaceBody,
			get isDisposed() {
				return K.disposed || q._isDisposed;
			},
			setStiffness(e) {
				if (!(K.disposed || q._isDisposed)) {
					if (!Number.isFinite(e) || e < 0) throw new o(`SurfaceAttachment stiffness must be finite and >= 0 (got ${e}).`);
					K.spring.stiffness = e, q.constraintsDirty = !0, q.wakeGroup(t.solverGroup);
				}
			},
			setLocalOffset(e) {
				if (!(K.disposed || q._isDisposed)) {
					if (!Number.isFinite(e[0]) || !Number.isFinite(e[1]) || !Number.isFinite(e[2])) throw new o("SurfaceAttachment localOffset must be finite.");
					K.localOffset[0] = e[0], K.localOffset[1] = e[1], K.localOffset[2] = e[2], q.surfAttDirty = !0, q.wakeGroup(t.solverGroup);
				}
			},
			setEnabled(e) {
				K.disposed || q._isDisposed || (K.enabled = e, K.spring.enabled = e, q.constraintsDirty = !0, q.surfAttDirty = !0, q.wakeGroup(t.solverGroup));
			},
			dispose() {
				K.disposed || (K.disposed = !0, K.enabled = !1, K.spring.enabled = !1, q.springs = q.springs.filter((e) => e !== K.spring), q.surfaceAttachments = q.surfaceAttachments.filter((e) => e !== K), q._isDisposed || (q.constraintsDirty = !0, q.surfAttDirty = !0, t.disposed || q.wakeGroup(t.solverGroup)));
			}
		};
	}
	updateSpringTarget(e, t, n, r, i) {
		e.target[0] = t, e.target[1] = n, e.target[2] = r, i || !this.kinematicInterpolation ? (e.prevTarget[0] = t, e.prevTarget[1] = n, e.prevTarget[2] = r, e.moved && (e.moved = !1, this.movedSpringCount = Math.max(0, this.movedSpringCount - 1))) : e.prevTarget[0] === t && e.prevTarget[1] === n && e.prevTarget[2] === r || e.moved || (e.moved = !0, this.movedSpringCount++), this.constraintsDirty = !0, this.wakeGroup(e.body.solverGroup);
	}
	setSpringTargets(e, t, n) {
		this.assertNotDisposed();
		let r = e.length;
		if (t.length < r * 3) throw new o(`setSpringTargets: targets length (${t.length}) must be >= handles.length * 3 (${r * 3}).`);
		let i = n?.teleport === !0;
		for (let n = 0; n < r; n++) {
			let r = this.springHandleMap.get(e[n]);
			if (!r || !r.enabled || r.body.disposed) continue;
			let a = n * 3;
			this.updateSpringTarget(r, t[a], t[a + 1], t[a + 2], i);
		}
	}
	addStitch(e) {
		this.assertNotDisposed();
		let t = this.bodyHandleMap.get(e.bodyA), n = this.bodyHandleMap.get(e.bodyB);
		if (!t || t.disposed || !n || n.disposed) throw new o("Stitch bodies must belong to this World.");
		if (!Number.isInteger(e.vertexA) || e.vertexA < 0 || e.vertexA >= t.vertexCount) throw new o(`Stitch vertexA ${e.vertexA} out of bounds [0, ${t.vertexCount}).`);
		if (!Number.isInteger(e.edgeVertexB0) || e.edgeVertexB0 < 0 || e.edgeVertexB0 >= n.vertexCount) throw new o(`Stitch edgeVertexB0 ${e.edgeVertexB0} out of bounds [0, ${n.vertexCount}).`);
		if (!Number.isInteger(e.edgeVertexB1) || e.edgeVertexB1 < 0 || e.edgeVertexB1 >= n.vertexCount) throw new o(`Stitch edgeVertexB1 ${e.edgeVertexB1} out of bounds [0, ${n.vertexCount}).`);
		let r = e.ratio ?? 0, i = e.stiffness ?? 1e3;
		if (!Number.isFinite(r)) throw new o(`Stitch ratio must be finite (got ${r}).`);
		if (!Number.isFinite(i) || i < 0) throw new o(`Stitch stiffness must be finite and >= 0 (got ${i}).`);
		let a = {
			id: this.nextId++,
			bodyA: t,
			localA: e.vertexA,
			bodyB: n,
			localB0: e.edgeVertexB0,
			localB1: e.edgeVertexB1,
			ratio: r,
			stiffness: i,
			enabled: !0
		};
		return this.stitches.push(a), this.constraintsDirty = !0, this.filtersDirty = !0, this.wakeGroup(t.solverGroup), this.wakeGroup(n.solverGroup), {
			id: a.id,
			setStiffness: (e) => {
				!a.enabled || a.bodyA.disposed || a.bodyB.disposed || this._isDisposed || (a.stiffness = Math.max(0, e), this.constraintsDirty = !0, this.wakeGroup(t.solverGroup), this.wakeGroup(n.solverGroup));
			},
			dispose: () => {
				a.enabled && (a.enabled = !1, this.stitches = this.stitches.filter((e) => e !== a), this._isDisposed || (this.constraintsDirty = !0, this.filtersDirty = !0, t.disposed || this.wakeGroup(t.solverGroup), n.disposed || this.wakeGroup(n.solverGroup)));
			}
		};
	}
	collectActiveStitchFilters() {
		let e = [];
		for (let t = 0; t < this.stitches.length; t++) {
			let n = this.stitches[t];
			!n.enabled || n.bodyA.disposed || n.bodyB.disposed || e.push({
				i: n.bodyA.vertOffset + n.localA,
				j: n.bodyB.vertOffset + n.localB0,
				k: n.bodyB.vertOffset + n.localB1,
				r: n.ratio
			});
		}
		return e;
	}
	ensureTopologyBuilt() {
		if (!this.topologyDirty && (this.gpu?.hasTopology || this.cpuState !== null || this.bodies.length === 0)) return;
		if (this.bodies.length === 0) {
			this.topologyDirty = !1, this.packedVertCount = 0, this.packedNumGroups = 1, this.packedClothFaceCount = 0, this.packedHingeCount = 0, this.packedTetCount = 0, this.packedSurfFaces3 = /* @__PURE__ */ new Uint32Array(), this.packedSurfEdges = /* @__PURE__ */ new Uint32Array(), this.packedRestPos = /* @__PURE__ */ new Float32Array(), this.packedVertRestExcl = void 0, this.packedVertBodyIds = void 0, this.lastCpuGradRms = [], this.lastCpuLogScale = [], this.clearPendingPatches(), this.gpu?.hasTopology && (this.gpu.clearTopology(), this.analyticColliders.length > 0 && (this.collidersDirty = !0)), this.cpuState = null;
			return;
		}
		this.gpu && this.gpu.hasTopology && this.flushPendingPatchesImmediate();
		let e = /* @__PURE__ */ new Map();
		for (let t of this.bodies) e.set(t, {
			vertOffset: t.vertOffset,
			solverGroup: t.solverGroup,
			hasLiveState: t.hasLiveState
		});
		let t = /* @__PURE__ */ new Map(), n = 0;
		for (let e of this.bodies) if (e.userSolverGroup !== void 0) {
			let r = t.get(e.userSolverGroup);
			r === void 0 && (r = n++, t.set(e.userSolverGroup, r)), e.solverGroup = r;
		} else e.solverGroup = n++;
		let r = Math.max(1, n), i = this.gpu !== null, a = this.bodies.map((e, t) => ({
			body: e,
			bodyIdx: t
		}));
		a.sort((e, t) => e.body.solverGroup - t.body.solverGroup || e.bodyIdx - t.bodyIdx);
		let o = 0, s = 0, c = new Int32Array(r).fill(-1), l = new Int32Array(r).fill(0);
		for (let e = 0; e < a.length; e++) {
			let t = a[e].body;
			t.vertOffset = o, s += t.vertexCount;
			let n = i ? t.vertexCount + 63 & -64 : t.vertexCount, r = t.solverGroup;
			c[r] < 0 && (c[r] = o), o += n, l[r] = o;
		}
		let u = new Uint32Array(r * 4), d = 0;
		for (let e = 0; e < r; e++) {
			let t = c[e] >= 0 ? c[e] : 0, n = c[e] >= 0 ? l[e] - t : 0;
			u[e * 4] = t, u[e * 4 + 1] = n, n > d && (d = n);
		}
		let f = 0, p = 0, m = 0, h = 0, g = 0, _ = 0;
		for (let e of this.bodies) e.tetOffset = m, e.clothTopo ? (f += e.clothTopo.numFaces, e.kind === "cloth" && (p += e.clothTopo.numHinges), h += e.clothTopo.numFaces, g += e.clothTopo.numEdges, _ += e.clothTopo.graphEdges.length / 2) : e.tetTopo && (m += e.tetTopo.numTets, h += e.tetTopo.numSurfaceFaces, g += e.tetTopo.numSurfaceEdges, _ += e.tetTopo.graphEdges.length / 2);
		this.packedVertCount = o, this.packedNumGroups = r, this.packedClothFaceCount = f, this.packedHingeCount = p, this.packedTetCount = m;
		let v = new Float32Array(o * 4), y = new Float32Array(o * 4), b = new Float32Array(o * 4), x = new Float32Array(o * 4), S = new Uint32Array(x.buffer), C = new Float32Array(o * 4), w = new Float32Array(o * 4), T = new Float32Array(o * 4), D = new Float32Array(Math.max(1, this.bodies.length) * 4), O = new Uint32Array(Math.max(1, this.bodies.length) * 4);
		for (let e = 0; e < this.bodies.length; e++) {
			let t = this.bodies[e];
			O[e * 4] = t.vertOffset, O[e * 4 + 1] = t.vertexCount, O[e * 4 + 2] = t.id, O[e * 4 + 3] = Fn(t.collisionGroup, t.collisionMask);
		}
		let A = new Uint32Array(f * 4), j = new Float32Array(f * 4), M = new Float32Array(f * 4), N = new Uint32Array(p * 4), P = new Float32Array(p * 4), F = new Uint32Array(m * 4), I = new Float32Array(m * 12), L = new Uint32Array(h * 4), z = new Uint32Array(g * 2), B = new Uint32Array(_ * 2), V = 0, H = 0, U = 0, W = 0, te = 0, ne = 0, re = this.bodies.some((e) => e.kind === "animated"), ie = re ? new Float32Array(o * 4) : void 0, G = re ? new Float32Array(o * 4) : void 0;
		for (let e = 0; e < this.bodies.length; e++) {
			let t = this.bodies[e], n = t.vertOffset, r = t.clothMat?.dampingRate ?? t.tetMat?.dampingRate ?? 0, a = t.kind === "animated" ? t.animFriction ?? .5 : t.clothMat?.friction ?? t.tetMat?.friction ?? .6, o = t.kind === "animated" ? a : t.clothMat?.clothFriction ?? t.tetMat?.clothFriction ?? a, s = t.kind === "animated" ? t.animContactRadius ?? 0 : t.clothMat?.contactRadius ?? t.tetMat?.contactRadius ?? 0;
			if (t.kind === "animated") {
				let n = t.animRegularization === "membrane" ? 1 : t.animRegularization === "laplacian" ? 2 : 0;
				D[e * 4] = 0, D[e * 4 + 1] = 1, D[e * 4 + 2] = t.animMembraneStiffness ?? 800, D[e * 4 + 3] = n;
			} else {
				let n = t.clothMat?.strainDamping ?? t.tetMat?.strainDamping ?? 0;
				D[e * 4] = n;
			}
			let c = null;
			if (t.tetTopo) {
				c = new Uint8Array(t.vertexCount);
				for (let e = 0; e < t.tetTopo.surfaceVertexIds.length; e++) c[t.tetTopo.surfaceVertexIds[e]] = 1;
			}
			for (let i = 0; i < t.vertexCount; i++) {
				let l = (n + i) * 4, u = i * 3;
				v[l] = t.positions[u], v[l + 1] = t.positions[u + 1], v[l + 2] = t.positions[u + 2], v[l + 3] = t.masses[i], y[l] = t.velocities[u], y[l + 1] = t.velocities[u + 1], y[l + 2] = t.velocities[u + 2], b[l] = t.velocities[u], b[l + 1] = t.velocities[u + 1], b[l + 2] = t.velocities[u + 2];
				let d = Gn(!c || c[i] !== 0, t.selfContact, e, t.solverGroup, t.pinned[i] !== 0, !t.enabled, !t.enabled, !this.isBodyRenderExportActive(t));
				x[l] = t.positions[u], x[l + 1] = t.positions[u + 1], x[l + 2] = t.positions[u + 2], S[l + 3] = d;
				let f = this.kinematicInterpolation && t.activeMovedPinCount > 0 ? t.prevPinTargets : t.pinTargets;
				if (C[l] = f[u], C[l + 1] = f[u + 1], C[l + 2] = f[u + 2], w[l] = t.extForces[u], w[l + 1] = t.extForces[u + 1], w[l + 2] = t.extForces[u + 2], T[l] = r, T[l + 1] = a, T[l + 2] = o, T[l + 3] = s, ie && G) {
					let e = t.animPrevTarget ?? t.positions, n = t.animNextTarget ?? t.positions;
					ie[l] = e[u], ie[l + 1] = e[u + 1], ie[l + 2] = e[u + 2], G[l] = n[u], G[l + 1] = n[u + 1], G[l + 2] = n[u + 2];
				}
			}
			if (i) {
				let r = t.vertexCount + 63 & -64, i = Gn(!1, !1, e, t.solverGroup, !0, !0, !0, !0);
				for (let e = t.vertexCount; e < r; e++) {
					let t = (n + e) * 4;
					v[t + 3] = 1, S[t + 3] = i;
				}
			}
			if (t.clothTopo && t.clothMat) {
				let r = t.clothTopo, { mu: i, bulk: a, slope: o } = R(t.clothMat.triKe, t.clothMat.triKa);
				for (let t = 0; t < r.numFaces; t++) A[V * 4] = r.faces[t * 3] + n, A[V * 4 + 1] = r.faces[t * 3 + 1] + n, A[V * 4 + 2] = r.faces[t * 3 + 2] + n, A[V * 4 + 3] = e, j[V * 4] = r.dmInv[t * 4], j[V * 4 + 1] = r.dmInv[t * 4 + 1], j[V * 4 + 2] = r.dmInv[t * 4 + 2], j[V * 4 + 3] = r.dmInv[t * 4 + 3], M[V * 4] = r.faceArea[t], M[V * 4 + 1] = i, M[V * 4 + 2] = a, M[V * 4 + 3] = o, L[W * 4] = r.faces[t * 3] + n, L[W * 4 + 1] = r.faces[t * 3 + 1] + n, L[W * 4 + 2] = r.faces[t * 3 + 2] + n, L[W * 4 + 3] = e, V++, W++;
				for (let e = 0; e < r.numHinges; e++) N[H * 4] = r.hinges[e * 4] + n, N[H * 4 + 1] = r.hinges[e * 4 + 1] + n, N[H * 4 + 2] = r.hinges[e * 4 + 2] + n, N[H * 4 + 3] = r.hinges[e * 4 + 3] + n, P[H * 4] = t.clothMat.edgeKe * r.hingeRestLength[e], P[H * 4 + 1] = r.hingeRestAngle[e], H++;
				for (let e = 0; e < r.numEdges; e++) z[te * 2] = r.edges[e * 2] + n, z[te * 2 + 1] = r.edges[e * 2 + 1] + n, B[ne * 2] = r.edges[e * 2] + n, B[ne * 2 + 1] = r.edges[e * 2 + 1] + n, te++, ne++;
			} else if (t.kind === "animated" && t.clothTopo) {
				let r = t.clothTopo, i = t.animMembraneStiffness ?? 800, a = t.animRegularization === "membrane" && i > 0, o = 3 * i, s = (o * (1e-10 - 1) - i) / 2e-10;
				for (let t = 0; t < r.numFaces; t++) A[V * 4] = r.faces[t * 3] + n, A[V * 4 + 1] = r.faces[t * 3 + 1] + n, A[V * 4 + 2] = r.faces[t * 3 + 2] + n, A[V * 4 + 3] = e, j[V * 4] = r.dmInv[t * 4], j[V * 4 + 1] = r.dmInv[t * 4 + 1], j[V * 4 + 2] = r.dmInv[t * 4 + 2], j[V * 4 + 3] = r.dmInv[t * 4 + 3], a && (M[V * 4] = r.faceArea[t], M[V * 4 + 1] = i, M[V * 4 + 2] = o, M[V * 4 + 3] = s), L[W * 4] = r.faces[t * 3] + n, L[W * 4 + 1] = r.faces[t * 3 + 1] + n, L[W * 4 + 2] = r.faces[t * 3 + 2] + n, L[W * 4 + 3] = e, V++, W++;
				for (let e = 0; e < r.numEdges; e++) z[te * 2] = r.edges[e * 2] + n, z[te * 2 + 1] = r.edges[e * 2 + 1] + n, B[ne * 2] = r.edges[e * 2] + n, B[ne * 2 + 1] = r.edges[e * 2 + 1] + n, te++, ne++;
			} else if (t.tetTopo && t.tetMat) {
				let r = t.tetTopo, { mu: i, lam: a } = E(t.tetMat.youngModulus, t.tetMat.poissonRatio, t.tetMat.lameShift ?? !0);
				for (let e = 0; e < r.numTets; e++) {
					F[U * 4] = r.tets[e * 4] + n, F[U * 4 + 1] = r.tets[e * 4 + 1] + n, F[U * 4 + 2] = r.tets[e * 4 + 2] + n, F[U * 4 + 3] = r.tets[e * 4 + 3] + n;
					let o = r.tetVolume[e] * (t.tetStiffnessScale ? t.tetStiffnessScale[e] : 1), s = e * 9, c = U * 12;
					I[c] = r.tetDmInv[s], I[c + 1] = r.tetDmInv[s + 1], I[c + 2] = r.tetDmInv[s + 2], I[c + 3] = o, I[c + 4] = r.tetDmInv[s + 3], I[c + 5] = r.tetDmInv[s + 4], I[c + 6] = r.tetDmInv[s + 5], I[c + 7] = i, I[c + 8] = r.tetDmInv[s + 6], I[c + 9] = r.tetDmInv[s + 7], I[c + 10] = r.tetDmInv[s + 8], I[c + 11] = a, U++;
				}
				for (let t = 0; t < r.numSurfaceFaces; t++) L[W * 4] = r.surfaceFaces[t * 3] + n, L[W * 4 + 1] = r.surfaceFaces[t * 3 + 1] + n, L[W * 4 + 2] = r.surfaceFaces[t * 3 + 2] + n, L[W * 4 + 3] = e, W++;
				for (let e = 0; e < r.numSurfaceEdges; e++) z[te * 2] = r.surfaceEdges[e * 2] + n, z[te * 2 + 1] = r.surfaceEdges[e * 2 + 1] + n, te++;
				let o = r.graphEdges.length / 2;
				for (let e = 0; e < o; e++) B[ne * 2] = r.graphEdges[e * 2] + n, B[ne * 2 + 1] = r.graphEdges[e * 2 + 1] + n, ne++;
			}
		}
		if (this.gpu) {
			let t = [], n = /* @__PURE__ */ new Map();
			if (this.gpu.hasTopology) for (let r = 0; r < this.bodies.length; r++) {
				let i = this.bodies[r], a = e.get(i);
				if (!a || !a.hasLiveState) continue;
				let o;
				o = new Uint32Array(i.vertexCount);
				let s = null;
				if (i.tetTopo) {
					s = new Uint8Array(i.vertexCount);
					for (let e = 0; e < i.tetTopo.surfaceVertexIds.length; e++) s[i.tetTopo.surfaceVertexIds[e]] = 1;
				}
				for (let e = 0; e < i.vertexCount; e++) {
					let t = !s || s[e] !== 0;
					o[e] = Gn(t, i.selfContact, r, i.solverGroup, i.pinned[e] !== 0, !i.enabled, !i.enabled, !this.isBodyRenderExportActive(i));
				}
				t.push({
					oldVertOffset: a.vertOffset,
					newVertOffset: i.vertOffset,
					vertexCount: i.vertexCount,
					updatedFlags: o
				}), n.has(i.solverGroup) || n.set(i.solverGroup, a.solverGroup);
			}
			let i = [];
			for (let [e, t] of n) i.push({
				oldGroup: t,
				newGroup: e
			});
			let a = new Float32Array(o * 3), s = new Uint32Array(o);
			for (let e = 0; e < this.bodies.length; e++) {
				let t = this.bodies[e];
				a.set(t.initialPositions, t.vertOffset * 3), s.fill(e, t.vertOffset, t.vertOffset + t.vertexCount);
			}
			let c = new Uint32Array(h * 3);
			for (let e = 0; e < h; e++) c[e * 3] = L[e * 4], c[e * 3 + 1] = L[e * 4 + 1], c[e * 3 + 2] = L[e * 4 + 2];
			this.packedSurfFaces3 = c, this.packedSurfEdges = z, this.packedRestPos = a, this.packedVertBodyIds = s;
			let l = !1;
			for (let e = 0; e < this.bodies.length; e++) if (this.bodies[e].restExclusionRadius > 0) {
				l = !0;
				break;
			}
			let _;
			if (l) {
				_ = new Float32Array(o);
				for (let e = 0; e < this.bodies.length; e++) {
					let t = this.bodies[e];
					t.restExclusionRadius > 0 && _.fill(t.restExclusionRadius, t.vertOffset, t.vertOffset + t.vertexCount);
				}
			}
			this.packedVertRestExcl = _;
			let S = this.collectActiveStitchFilters(), E = {
				numVerts: o,
				numGroups: r,
				numClothFaces: f,
				numHinges: p,
				numTets: m,
				numSurfFaces: h,
				numSurfEdges: g,
				posMass: v,
				velCurr: y,
				velPrev: b,
				candPin: x,
				pinTargets: C,
				extForce: w,
				vertProps: T,
				bodyParams: D,
				bodyRanges: O,
				groupRanges: u,
				maxGroupSpan: d,
				clothFaces: A,
				clothDmInv: j,
				clothMat: M,
				hinges: N,
				hingeMat: P,
				tets: F,
				tetData: I,
				surfFaces: L,
				surfEdges: z,
				graphEdges: B,
				restPositions: a,
				filterRings: this.contact.filterRings,
				restExclusionRadius: this.contact.restExclusionRadius,
				vertexRestExclusionRadius: _,
				vertBodyIds: s,
				edgeEps: this.contact.edgeEps,
				stitches: S,
				hasAnimatedBodies: re,
				animPrevTarget: ie,
				animNextTarget: G
			};
			this.gpu.rebuildTopology(E, this.contact.vtPairCapacity, this.contact.eePairCapacity, t, i);
		} else {
			let t = this.cpuState, n = new Float32Array(o * 3), i = new Float32Array(o * 3), a = new Float32Array(o * 3), s = new Float32Array(o), c = new Uint8Array(o), l = new Float32Array(o * 3), u = new Float32Array(o * 3), d = new Uint32Array(o), _ = new Float32Array(o), v = new Float32Array(o), y = new Float32Array(o), b = new Float32Array(o), x = new Uint8Array(o), S = new Uint32Array(o), C = new Uint8Array(o), w = new Uint32Array(o), T = new Uint8Array(o), E = new Uint8Array(o), O = new Float32Array(f), R = new Float32Array(m), V = re ? new Float32Array(o * 3) : void 0, H = re ? new Float32Array(o * 3) : void 0, U = re ? new Uint32Array(f) : void 0, W = new Float32Array(D), te = 0, ne = 0;
			for (let e = 0; e < this.bodies.length; e++) {
				let t = this.bodies[e], n = t.clothMat?.strainDamping ?? t.tetMat?.strainDamping ?? 0;
				t.clothTopo ? (O.fill(t.kind === "animated" ? 0 : n, te, te + t.clothTopo.numFaces), U && U.fill(e, te, te + t.clothTopo.numFaces), te += t.clothTopo.numFaces) : t.tetTopo && (R.fill(n, ne, ne + t.tetTopo.numTets), ne += t.tetTopo.numTets);
			}
			let ie = k(o, this.weights.initialScale, r), G = /* @__PURE__ */ new Set();
			for (let r of this.bodies) {
				let o = r.vertOffset, f = e.get(r);
				if (t && f && f.hasLiveState) {
					let e = f.vertOffset * 3, s = e + r.vertexCount * 3;
					if (n.set(t.positions.subarray(e, s), o * 3), i.set(t.velocities.subarray(e, s), o * 3), a.set(t.prevVelocities.subarray(e, s), o * 3), l.set(t.pinTargets.subarray(e, s), o * 3), ie.lastGradient.set(t.history.lastGradient.subarray(e, s), o * 3), ie.lastUpdate.set(t.history.lastUpdate.subarray(e, s), o * 3), !G.has(r.solverGroup)) {
						G.add(r.solverGroup);
						let e = f.solverGroup * 3, n = r.solverGroup * 3;
						ie.logScale[n] = t.history.logScale[e], ie.logScale[n + 1] = t.history.logScale[e + 1], ie.logScale[n + 2] = t.history.logScale[e + 2];
					}
				} else n.set(r.positions, o * 3), i.set(r.velocities, o * 3), a.set(r.velocities, o * 3), l.set(this.kinematicInterpolation && r.movedPinCount > 0 ? r.prevPinTargets : r.pinTargets, o * 3);
				if (V && H) {
					if (t?.animPrevTarget && t?.animNextTarget && f && f.hasLiveState) {
						let e = f.vertOffset * 3, n = e + r.vertexCount * 3;
						V.set(t.animPrevTarget.subarray(e, n), o * 3), H.set(t.animNextTarget.subarray(e, n), o * 3);
					} else V.set(r.animPrevTarget ?? r.positions, o * 3), H.set(r.animNextTarget ?? r.positions, o * 3);
				}
				s.set(r.masses, o), c.set(r.pinned, o), u.set(r.extForces, o * 3);
				let p = r.clothMat?.dampingRate ?? r.tetMat?.dampingRate ?? 0, m = r.kind === "animated" ? r.animFriction ?? .5 : r.clothMat?.friction ?? r.tetMat?.friction ?? .6, h = r.kind === "animated" ? m : r.clothMat?.clothFriction ?? r.tetMat?.clothFriction ?? m, g = r.kind === "animated" ? r.animContactRadius ?? 0 : r.clothMat?.contactRadius ?? r.tetMat?.contactRadius ?? 0, D = this.bodies.indexOf(r), O = +!!r.selfContact, k = Fn(r.collisionGroup, r.collisionMask);
				r.enabled || (T.fill(1, o, o + r.vertexCount), E.fill(1, o, o + r.vertexCount));
				for (let e = 0; e < r.vertexCount; e++) d[o + e] = r.solverGroup, _[o + e] = p, v[o + e] = m, y[o + e] = h, b[o + e] = g, S[o + e] = D, C[o + e] = O, w[o + e] = k, r.clothTopo && (x[o + e] = 1);
				if (r.tetTopo) for (let e = 0; e < r.tetTopo.surfaceVertexIds.length; e++) x[o + r.tetTopo.surfaceVertexIds[e]] = 1;
			}
			let K = new Uint32Array(f * 3), q = new Float32Array(f), J = new Float32Array(f), ae = new Float32Array(f), oe = new Float32Array(f);
			for (let e = 0; e < f; e++) K[e * 3] = A[e * 4], K[e * 3 + 1] = A[e * 4 + 1], K[e * 3 + 2] = A[e * 4 + 2], q[e] = M[e * 4], J[e] = M[e * 4 + 1], ae[e] = M[e * 4 + 2], oe[e] = M[e * 4 + 3];
			let se = new Float32Array(p), ce = new Float32Array(p);
			for (let e = 0; e < p; e++) se[e] = P[e * 4], ce[e] = P[e * 4 + 1];
			let le = new Float32Array(m * 9), ue = new Float32Array(m), de = new Float32Array(m), fe = new Float32Array(m);
			for (let e = 0; e < m; e++) {
				let t = e * 12;
				le[e * 9] = I[t], le[e * 9 + 1] = I[t + 1], le[e * 9 + 2] = I[t + 2], le[e * 9 + 3] = I[t + 4], le[e * 9 + 4] = I[t + 5], le[e * 9 + 5] = I[t + 6], le[e * 9 + 6] = I[t + 8], le[e * 9 + 7] = I[t + 9], le[e * 9 + 8] = I[t + 10], ue[e] = I[t + 3], de[e] = I[t + 7], fe[e] = I[t + 11];
			}
			let me = new Uint32Array(h * 3);
			for (let e = 0; e < h; e++) me[e * 3] = L[e * 4], me[e * 3 + 1] = L[e * 4 + 1], me[e * 3 + 2] = L[e * 4 + 2];
			let he = new Float32Array(o * 3);
			for (let e = 0; e < this.bodies.length; e++) {
				let t = this.bodies[e];
				he.set(t.initialPositions, t.vertOffset * 3);
			}
			this.packedSurfFaces3 = me, this.packedSurfEdges = z, this.packedRestPos = he, this.packedVertBodyIds = S;
			let ge = !1;
			for (let e = 0; e < this.bodies.length; e++) if (this.bodies[e].restExclusionRadius > 0) {
				ge = !0;
				break;
			}
			let Y;
			if (ge) {
				Y = new Float32Array(o);
				for (let e = 0; e < this.bodies.length; e++) {
					let t = this.bodies[e];
					t.restExclusionRadius > 0 && Y.fill(t.restExclusionRadius, t.vertOffset, t.vertOffset + t.vertexCount);
				}
			}
			this.packedVertRestExcl = Y;
			let X = this.collectActiveStitchFilters(), _e = this.contact.filterRings <= 1 && this.contact.restExclusionRadius <= 0 && !Y && X.length === 0 ? {
				vtExcluded: {
					rowPtr: new Uint32Array(o + 1),
					colIndices: /* @__PURE__ */ new Uint32Array()
				},
				eeExcluded: {
					rowPtr: new Uint32Array(g + 1),
					colIndices: /* @__PURE__ */ new Uint32Array()
				}
			} : pe(me, z, o, this.contact.filterRings, he, this.contact.restExclusionRadius, this.contact.edgeEps, X, Y, S);
			this.cpuState = {
				numVertices: o,
				numGroups: r,
				positions: n,
				velocities: i,
				prevVelocities: a,
				masses: s,
				pinned: c,
				pinTargets: l,
				externalForces: u,
				groupIds: d,
				dampingRates: _,
				frictionCoefs: v,
				clothFrictionCoefs: y,
				contactRadii: b,
				faceStrainDamping: O,
				tetStrainDamping: R,
				graph: ee(B, o),
				surfFaces: L,
				surfEdges: z,
				surfVertMask: x,
				vertBodyIds: S,
				vertAllowSelf: C,
				vertCollisionFilter: w,
				inactive: T,
				disabled: E,
				vtExcluded: _e.vtExcluded,
				eeExcluded: _e.eeExcluded,
				contactSnapshot: null,
				faces: K,
				dmInv: j,
				faceArea: q,
				faceMu: J,
				faceBulk: ae,
				faceSlope: oe,
				hinges: N,
				hingeWeight: se,
				hingeRestAngle: ce,
				tets: F,
				tetDmInv: le,
				tetEffVolume: ue,
				tetMu: de,
				tetLam: fe,
				springs: [],
				surfaceAttachments: [],
				stitches: [],
				colliders: [],
				animPrevTarget: V,
				animNextTarget: H,
				faceBodyIdx: U,
				bodyParams: W,
				history: ie
			};
		}
		for (let e of this.bodies) e.hasLiveState = !0, e.flagsDirty = !1, e.aabbGpuEpoch = -1, e.extForceDirtyMin = 1e400, e.extForceDirtyMax = -1, e.animTargetsDirty = !1, e.animTargetsSnapPrev = !1;
		this.topologyDirty = !1, this.bodyFlagsDirty = !1, this.renderExportStale = !1, this.extForceDirty = !1, this.materialDirty = !1, this.collidersDirty = !0, this.constraintsDirty = !0, this.surfAttDirty = this.surfaceAttachments.length > 0, this.animTargetsDirty = !1, this.animRestDirty = !0, this.filtersDirty = !1, this.groupQuietTime = Array(r).fill(0), this.groupSleeping = Array(r).fill(!1);
		let K = Math.max(r, this.groupWakeEpoch.length);
		for (; this.groupWakeEpoch.length < K;) this.groupWakeEpoch.push(0);
		for (let e = 0; e < K; e++) this.groupWakeEpoch[e] = this.groupWakeEpoch[e] + 1 >>> 0;
		this.sleepStepsSincePoll = 0, this.attachments.length > 0 && this.markRigidTopologyDirty(), this.emit("topologyRebuilt", {
			vertexCount: s,
			triangleCount: h,
			tetCount: m
		});
	}
	syncDynamicStateToBackend(e) {
		if (this.bodies.length === 0 && this.rigidBodies.length === 0) return;
		let t = this.bodies.length > 0;
		if (t && this.gpu && e && (this.pendingPatchCount > 0 || this.pendingRangeImpulses.length > 0 || this.pendingRangeMassScales.length > 0) && this.flushPendingPatchesToEncoder(e), t && this.bodyFlagsDirty) {
			if (this.gpu && e) {
				for (let t = 0; t < this.bodies.length; t++) {
					let n = this.bodies[t];
					if (!n.flagsDirty || !n.hasLiveState) continue;
					let r = !n.enabled || this.sleepingCfg.enabled && !!this.groupSleeping[n.solverGroup], i = !n.enabled, a = !this.isBodyRenderExportActive(n), o = (r ? Hn : 0) | (i ? Wn : 0) | (a ? Un : 0);
					this.gpu.encodeRangeFlags(e, n.vertOffset, n.vertexCount, 805339136, o), n.flagsDirty = !1;
				}
				let t = Math.max(this.contact.queryRadius, this.contact.bodyContactRadius) + .05;
				for (let n = 0; n < this.bodies.length; n++) {
					let r = this.bodies[n];
					r.wakeNeighborsPending &&= (r.hasLiveState && this.sleepingCfg.enabled && (this.gpu.encodeWakeNeighborsOfBody(e, n, t), this.gpuWakePendingSteps = Math.max(this.gpuWakePendingSteps, 12), this.sleepStepsSincePoll = 10), !1);
				}
			} else if (this.cpuState) for (let e = 0; e < this.bodies.length; e++) {
				let t = this.bodies[e];
				t.flagsDirty && t.hasLiveState && this.syncCpuBodyFlags(t), t.wakeNeighborsPending = !1;
			}
			this.bodyFlagsDirty = !1;
		}
		if (t && this.extForceDirty) {
			if (this.gpu && e) for (let t = 0; t < this.bodies.length; t++) {
				let n = this.bodies[t];
				if (n.extForceDirtyMin > n.extForceDirtyMax) continue;
				let r = n.extForceDirtyMin, i = n.extForceDirtyMax - r + 1;
				i * 4 > this.extForceScratch.length && (this.extForceScratch = new Float32Array(Math.max(i, 256) * 4));
				for (let e = 0; e < i; e++) {
					let t = (r + e) * 3, i = e * 4;
					this.extForceScratch[i] = n.extForces[t], this.extForceScratch[i + 1] = n.extForces[t + 1], this.extForceScratch[i + 2] = n.extForces[t + 2], this.extForceScratch[i + 3] = 0;
				}
				this.gpu.encodeUploadExtForceRange(e, n.vertOffset + r, this.extForceScratch, i), n.extForceDirtyMin = 1e400, n.extForceDirtyMax = -1;
			}
			else if (this.cpuState) for (let e = 0; e < this.bodies.length; e++) {
				let t = this.bodies[e];
				if (t.extForceDirtyMin > t.extForceDirtyMax) continue;
				let n = t.extForceDirtyMin, r = t.extForceDirtyMax + 1;
				this.cpuState.externalForces.set(t.extForces.subarray(n * 3, r * 3), (t.vertOffset + n) * 3), t.extForceDirtyMin = 1e400, t.extForceDirtyMax = -1;
			}
			this.extForceDirty = !1;
		}
		if (t && this.materialDirty) {
			if (this.gpu && e) {
				this.vertPropsScratch.length < this.packedVertCount * 4 && (this.vertPropsScratch = new Float32Array(this.packedVertCount * 4)), this.clothMatScratch.length < this.packedClothFaceCount * 4 && (this.clothMatScratch = new Float32Array(this.packedClothFaceCount * 4)), this.hingeMatScratch.length < this.packedHingeCount * 4 && (this.hingeMatScratch = new Float32Array(this.packedHingeCount * 4)), this.tetDataScratch.length < this.packedTetCount * 12 && (this.tetDataScratch = new Float32Array(this.packedTetCount * 12));
				let t = Math.max(1, this.bodies.length) * 4;
				this.bodyParamsScratch.length < t && (this.bodyParamsScratch = new Float32Array(t));
				let n = this.vertPropsScratch.subarray(0, this.packedVertCount * 4), r = this.clothMatScratch.subarray(0, this.packedClothFaceCount * 4), i = this.hingeMatScratch.subarray(0, this.packedHingeCount * 4), a = this.tetDataScratch.subarray(0, this.packedTetCount * 12), o = this.bodyParamsScratch.subarray(0, t);
				o.fill(0);
				let s = 0, c = 0, l = 0;
				for (let e = 0; e < this.bodies.length; e++) {
					let t = this.bodies[e], u = t.clothMat?.dampingRate ?? t.tetMat?.dampingRate ?? 0, d = t.kind === "animated" ? t.animFriction ?? .5 : t.clothMat?.friction ?? t.tetMat?.friction ?? .6, f = t.kind === "animated" ? d : t.clothMat?.clothFriction ?? t.tetMat?.clothFriction ?? d, p = t.kind === "animated" ? t.animContactRadius ?? 0 : t.clothMat?.contactRadius ?? t.tetMat?.contactRadius ?? 0;
					if (t.kind === "animated") {
						let n = t.animRegularization === "membrane" ? 1 : t.animRegularization === "laplacian" ? 2 : 0;
						o[e * 4] = 0, o[e * 4 + 1] = 1, o[e * 4 + 2] = t.animMembraneStiffness ?? 800, o[e * 4 + 3] = n;
					} else o[e * 4] = t.clothMat?.strainDamping ?? t.tetMat?.strainDamping ?? 0;
					for (let e = 0; e < t.vertexCount; e++) {
						let r = (t.vertOffset + e) * 4;
						n[r] = u, n[r + 1] = d, n[r + 2] = f, n[r + 3] = p;
					}
					if (t.clothTopo && t.clothMat) {
						let { mu: e, bulk: n, slope: a } = R(t.clothMat.triKe, t.clothMat.triKa);
						for (let i = 0; i < t.clothTopo.numFaces; i++) r[s * 4] = t.clothTopo.faceArea[i], r[s * 4 + 1] = e, r[s * 4 + 2] = n, r[s * 4 + 3] = a, s++;
						for (let e = 0; e < t.clothTopo.numHinges; e++) i[c * 4] = t.clothMat.edgeKe * t.clothTopo.hingeRestLength[e], i[c * 4 + 1] = t.clothTopo.hingeRestAngle[e], c++;
					} else if (t.kind === "animated" && t.clothTopo) s += t.clothTopo.numFaces;
					else if (t.tetTopo && t.tetMat) {
						let { mu: e, lam: n } = E(t.tetMat.youngModulus, t.tetMat.poissonRatio, t.tetMat.lameShift ?? !0);
						for (let r = 0; r < t.tetTopo.numTets; r++) {
							let i = t.tetTopo.tetVolume[r] * (t.tetStiffnessScale ? t.tetStiffnessScale[r] : 1), o = r * 9, s = l * 12;
							a[s] = t.tetTopo.tetDmInv[o], a[s + 1] = t.tetTopo.tetDmInv[o + 1], a[s + 2] = t.tetTopo.tetDmInv[o + 2], a[s + 3] = i, a[s + 4] = t.tetTopo.tetDmInv[o + 3], a[s + 5] = t.tetTopo.tetDmInv[o + 4], a[s + 6] = t.tetTopo.tetDmInv[o + 5], a[s + 7] = e, a[s + 8] = t.tetTopo.tetDmInv[o + 6], a[s + 9] = t.tetTopo.tetDmInv[o + 7], a[s + 10] = t.tetTopo.tetDmInv[o + 8], a[s + 11] = n, l++;
						}
					}
				}
				this.gpu.encodeUploadMaterialBuffers(e, n, r, i, a, o), this.animRestDirty = !0;
			} else if (this.cpuState) {
				let e = 0, t = 0, n = 0;
				for (let r = 0; r < this.bodies.length; r++) {
					let i = this.bodies[r], a = i.clothMat?.dampingRate ?? i.tetMat?.dampingRate ?? 0, o = i.kind === "animated" ? i.animFriction ?? .5 : i.clothMat?.friction ?? i.tetMat?.friction ?? .6, s = i.kind === "animated" ? o : i.clothMat?.clothFriction ?? i.tetMat?.clothFriction ?? o, c = i.kind === "animated" ? i.animContactRadius ?? 0 : i.clothMat?.contactRadius ?? i.tetMat?.contactRadius ?? 0, l = i.clothMat?.strainDamping ?? i.tetMat?.strainDamping ?? 0;
					if (this.cpuState.bodyParams && i.kind === "animated") {
						let e = i.animRegularization === "membrane" ? 1 : i.animRegularization === "laplacian" ? 2 : 0;
						this.cpuState.bodyParams[r * 4] = 0, this.cpuState.bodyParams[r * 4 + 1] = 1, this.cpuState.bodyParams[r * 4 + 2] = i.animMembraneStiffness ?? 800, this.cpuState.bodyParams[r * 4 + 3] = e;
					}
					for (let e = 0; e < i.vertexCount; e++) this.cpuState.dampingRates[i.vertOffset + e] = a, this.cpuState.frictionCoefs[i.vertOffset + e] = o, this.cpuState.clothFrictionCoefs && (this.cpuState.clothFrictionCoefs[i.vertOffset + e] = s), this.cpuState.contactRadii[i.vertOffset + e] = c;
					if (i.clothTopo && i.clothMat) {
						let { mu: n, bulk: r, slope: a } = R(i.clothMat.triKe, i.clothMat.triKa);
						for (let t = 0; t < i.clothTopo.numFaces; t++) this.cpuState.faceMu[e] = n, this.cpuState.faceBulk[e] = r, this.cpuState.faceSlope[e] = a, this.cpuState.faceStrainDamping[e] = l, e++;
						for (let e = 0; e < i.clothTopo.numHinges; e++) this.cpuState.hingeWeight[t] = i.clothMat.edgeKe * i.clothTopo.hingeRestLength[e], t++;
					} else if (i.kind === "animated" && i.clothTopo) e += i.clothTopo.numFaces;
					else if (i.tetTopo && i.tetMat) {
						let { mu: e, lam: t } = E(i.tetMat.youngModulus, i.tetMat.poissonRatio, i.tetMat.lameShift ?? !0);
						for (let r = 0; r < i.tetTopo.numTets; r++) this.cpuState.tetMu[n] = e, this.cpuState.tetLam[n] = t, this.cpuState.tetStrainDamping[n] = l, n++;
					}
				}
			}
			this.materialDirty = !1;
		}
		if (this.collidersDirty) {
			let t = this.analyticColliders.length;
			if (this.gpu && e) {
				t * 28 > this.analyticScratch.length && (this.analyticScratch = new Float32Array(Math.max(t, 16) * 28), this.analyticScratchU32 = new Uint32Array(this.analyticScratch.buffer));
				let n = {
					plane: 0,
					sphere: 1,
					capsule: 2,
					box: 3,
					cylinder: 4
				};
				for (let e = 0; e < t; e++) {
					let t = this.analyticColliders[e], r = e * 28;
					this.analyticScratch[r] = n[t.type], this.analyticScratch[r + 1] = +!!t.enabled, this.analyticScratch[r + 2] = t.friction, this.analyticScratch[r + 3] = t.radius, this.analyticScratch[r + 4] = t.p0[0], this.analyticScratch[r + 5] = t.p0[1], this.analyticScratch[r + 6] = t.p0[2], this.analyticScratchU32[r + 7] = Fn(t.collisionGroup, t.collisionMask), this.analyticScratch[r + 8] = t.p1[0], this.analyticScratch[r + 9] = t.p1[1], this.analyticScratch[r + 10] = t.p1[2], this.analyticScratch[r + 11] = 0, this.analyticScratch[r + 12] = t.prevP0[0], this.analyticScratch[r + 13] = t.prevP0[1], this.analyticScratch[r + 14] = t.prevP0[2], this.analyticScratch[r + 15] = 0, this.analyticScratch[r + 16] = t.prevP1[0], this.analyticScratch[r + 17] = t.prevP1[1], this.analyticScratch[r + 18] = t.prevP1[2], this.analyticScratch[r + 19] = 0, this.analyticScratch[r + 20] = t.quat[0], this.analyticScratch[r + 21] = t.quat[1], this.analyticScratch[r + 22] = t.quat[2], this.analyticScratch[r + 23] = t.quat[3], this.analyticScratch[r + 24] = t.prevQuat[0], this.analyticScratch[r + 25] = t.prevQuat[1], this.analyticScratch[r + 26] = t.prevQuat[2], this.analyticScratch[r + 27] = t.prevQuat[3];
				}
				this.gpu.encodeUploadAnalyticColliders(e, this.analyticScratch, t);
			} else this.cpuState && (this.cpuState.colliders = this.analyticColliders.map((e) => ({
				type: e.type,
				enabled: e.enabled,
				friction: e.friction,
				p0: [...e.p0],
				p1: [...e.p1],
				prevP0: [...e.prevP0],
				prevP1: [...e.prevP1],
				quat: [...e.quat],
				prevQuat: [...e.prevQuat],
				radius: e.radius,
				collisionGroup: e.collisionGroup,
				collisionMask: e.collisionMask
			})));
			this.collidersDirty = !1;
		}
		if (t && this.constraintsDirty) {
			let t = this.springs.length, n = this.stitches.length;
			if (this.gpu && e) {
				t * 20 > this.springScratch.length && (this.springScratch = new Float32Array(Math.max(t, 64) * 20), this.springScratchU32 = new Uint32Array(this.springScratch.buffer)), n * 8 > this.stitchScratch.length && (this.stitchScratch = new Float32Array(Math.max(n, 64) * 8), this.stitchScratchU32 = new Uint32Array(this.stitchScratch.buffer));
				let r = this.springScratchU32;
				for (let e = 0; e < t; e++) {
					let t = this.springs[e];
					t.packedSlot = e;
					let n = t.body.vertOffset, i = e * 20;
					this.springScratch[i] = t.target[0], this.springScratch[i + 1] = t.target[1], this.springScratch[i + 2] = t.target[2], this.springScratch[i + 3] = t.stiffness, r[i + 4] = n + t.localVerts[0], r[i + 5] = n + t.localVerts[1], r[i + 6] = n + t.localVerts[2], r[i + 7] = n + t.localVerts[3], this.springScratch[i + 8] = t.weights[0], this.springScratch[i + 9] = t.weights[1], this.springScratch[i + 10] = t.weights[2], this.springScratch[i + 11] = t.weights[3];
					let a = t.enabled && t.body.enabled && (!t.surfaceBody || t.surfaceBody.enabled);
					this.springScratch[i + 12] = t.maxForce, this.springScratch[i + 13] = t.damping, this.springScratch[i + 14] = +!!a, this.springScratch[i + 15] = 0, this.springScratch[i + 16] = 0, this.springScratch[i + 17] = 0, this.springScratch[i + 18] = 0, this.springScratch[i + 19] = 0;
				}
				let i = this.stitchScratchU32;
				for (let e = 0; e < n; e++) {
					let t = this.stitches[e], n = e * 8;
					i[n] = t.bodyA.vertOffset + t.localA, i[n + 1] = t.bodyB.vertOffset + t.localB0, i[n + 2] = t.bodyB.vertOffset + t.localB1, i[n + 3] = +!!t.enabled, this.stitchScratch[n + 4] = t.ratio, this.stitchScratch[n + 5] = t.stiffness, this.stitchScratch[n + 6] = 0, this.stitchScratch[n + 7] = 0;
				}
				this.gpu.encodeUploadConstraints(e, this.springScratch, t, this.stitchScratch, n);
			} else this.cpuState && (this.cpuState.springs = this.springs.map((e, t) => {
				e.packedSlot = t;
				let n = e.body.vertOffset;
				return {
					verts: [
						n + e.localVerts[0],
						n + e.localVerts[1],
						n + e.localVerts[2],
						n + e.localVerts[3]
					],
					weights: [...e.weights],
					tx: e.target[0],
					ty: e.target[1],
					tz: e.target[2],
					k: e.stiffness,
					maxForce: e.maxForce,
					damping: e.damping,
					enabled: e.enabled && e.body.enabled && (!e.surfaceBody || e.surfaceBody.enabled)
				};
			}), this.cpuState.stitches = this.stitches.filter((e) => e.enabled).map((e) => ({
				i: e.bodyA.vertOffset + e.localA,
				j: e.bodyB.vertOffset + e.localB0,
				k: e.bodyB.vertOffset + e.localB1,
				r: e.ratio,
				stiffness: e.stiffness
			})));
			this.constraintsDirty = !1, this.surfaceAttachments.length > 0 && (this.surfAttDirty = !0);
		}
		if (t && this.surfAttDirty) {
			let t = this.surfaceAttachments.length;
			if (this.gpu && e) {
				if (t > 0) {
					t * 12 > this.surfAttScratch.length && (this.surfAttScratch = new Float32Array(Math.max(t, 64) * 12), this.surfAttScratchU32 = new Uint32Array(this.surfAttScratch.buffer));
					let n = this.surfAttScratchU32, r = this.surfAttScratch;
					for (let e = 0; e < t; e++) {
						let t = this.surfaceAttachments[e], i = t.surfaceBody.vertOffset, a = t.spring.packedSlot ?? -1, o = this.springs[a] === t.spring ? a : -1, s = e * 12;
						n[s] = i + t.v0, n[s + 1] = i + t.v1, n[s + 2] = i + t.v2, n[s + 3] = o >= 0 ? o : 0, r[s + 4] = t.bary[0], r[s + 5] = t.bary[1], r[s + 6] = t.bary[2], r[s + 7] = t.enabled && o >= 0 && t.body.enabled && t.surfaceBody.enabled ? 1 : 0, r[s + 8] = t.localOffset[0], r[s + 9] = t.localOffset[1], r[s + 10] = t.localOffset[2], r[s + 11] = 0;
					}
					this.gpu.encodeUploadSurfaceAttachments(e, r, t);
				}
			} else this.cpuState && (this.cpuState.surfaceAttachments = this.surfaceAttachments.map((e) => {
				let t = e.surfaceBody.vertOffset, n = e.spring.packedSlot ?? -1, r = this.springs[n] === e.spring ? n : -1;
				return {
					v0: t + e.v0,
					v1: t + e.v1,
					v2: t + e.v2,
					springSlot: r >= 0 ? r : 0,
					w0: e.bary[0],
					w1: e.bary[1],
					w2: e.bary[2],
					offX: e.localOffset[0],
					offY: e.localOffset[1],
					offZ: e.localOffset[2],
					enabled: e.enabled && r >= 0 && e.body.enabled && e.surfaceBody.enabled
				};
			}));
			this.surfAttDirty = !1;
		}
		if (t && this.animTargetsDirty) {
			for (let t = 0; t < this.bodies.length; t++) {
				let n = this.bodies[t];
				if (n.kind !== "animated" || !n.animTargetsDirty || !n.hasLiveState) continue;
				let r = n.animNextTarget, i = !!n.animTargetsSnapPrev;
				if (this.gpu && e) {
					let t = n.vertexCount * 4;
					this.animTargetScratch.length < t && (this.animTargetScratch = new Float32Array(Math.max(t, 1024)));
					let a = this.animTargetScratch;
					for (let e = 0; e < n.vertexCount; e++) {
						let t = e * 3, n = e * 4;
						a[n] = r[t], a[n + 1] = r[t + 1], a[n + 2] = r[t + 2], a[n + 3] = 0;
					}
					this.gpu.encodeUploadAnimatedTargets(e, n.vertOffset, a, n.vertexCount, i);
				} else this.cpuState && this.cpuState.animNextTarget && this.cpuState.animPrevTarget && (this.cpuState.animNextTarget.set(r, n.vertOffset * 3), i && this.cpuState.animPrevTarget.set(r, n.vertOffset * 3));
				n.animTargetsDirty = !1, n.animTargetsSnapPrev = !1;
			}
			this.animTargetsDirty = !1;
		}
		if (t && this.filtersDirty) {
			let t = this.collectActiveStitchFilters(), n = this.packedVertCount, r = this.packedSurfEdges.length / 2, i = this.contact.filterRings <= 1 && this.contact.restExclusionRadius <= 0 && !this.packedVertRestExcl && t.length === 0 ? {
				vtExcluded: {
					rowPtr: new Uint32Array(n + 1),
					colIndices: /* @__PURE__ */ new Uint32Array()
				},
				eeExcluded: {
					rowPtr: new Uint32Array(r + 1),
					colIndices: /* @__PURE__ */ new Uint32Array()
				}
			} : pe(this.packedSurfFaces3, this.packedSurfEdges, n, this.contact.filterRings, this.packedRestPos, this.contact.restExclusionRadius, this.contact.edgeEps, t, this.packedVertRestExcl, this.packedVertBodyIds);
			this.gpu ? this.gpu.updateContactFilters(i.vtExcluded, i.eeExcluded, e) : this.cpuState && (this.cpuState.vtExcluded = i.vtExcluded, this.cpuState.eeExcluded = i.eeExcluded, this.cpuState.contactSnapshot = null), this.filtersDirty = !1;
		}
	}
	emitNanOnce() {
		this._lastNanEmittedStep !== this._stepCount && (this._lastNanEmittedStep = this._stepCount, this.emit("nanDetected", {
			stepCount: this._stepCount,
			simTime: this._simTime
		}));
	}
	hasMovedPins() {
		for (let e = 0; e < this.bodies.length; e++) if (this.bodies[e].activeMovedPinCount > 0) return !0;
		return !1;
	}
	hasMovedSprings() {
		return this.movedSpringCount > 0;
	}
	hasMovedAnimBodies() {
		for (let e = 0; e < this.bodies.length; e++) {
			let t = this.bodies[e];
			if (t.kind === "animated" && t.animHasMotion) return !0;
		}
		return !1;
	}
	finalizeMovedAnimBodies() {
		for (let e = 0; e < this.bodies.length; e++) {
			let t = this.bodies[e];
			t.kind === "animated" && t.animHasMotion && (t.animPrevTarget.set(t.animNextTarget), t.animHasMotion = !1, t.animMaxDisp = 0);
		}
	}
	snapshotSpringInterpEndpoints() {
		for (let e = 0; e < this.springs.length; e++) {
			let t = this.springs[e];
			t.enabled && t.moved && (t.interpStart[0] = t.prevTarget[0], t.interpStart[1] = t.prevTarget[1], t.interpStart[2] = t.prevTarget[2], t.interpEnd[0] = t.target[0], t.interpEnd[1] = t.target[1], t.interpEnd[2] = t.target[2]);
		}
	}
	applyInterpolatedSprings(e, t) {
		let n = !1;
		for (let r = 0; r < this.springs.length; r++) {
			let i = this.springs[r];
			i.enabled && i.moved && (t ? (i.target[0] = i.interpEnd[0], i.target[1] = i.interpEnd[1], i.target[2] = i.interpEnd[2]) : (i.target[0] = i.interpStart[0] + e * (i.interpEnd[0] - i.interpStart[0]), i.target[1] = i.interpStart[1] + e * (i.interpEnd[1] - i.interpStart[1]), i.target[2] = i.interpStart[2] + e * (i.interpEnd[2] - i.interpStart[2])), n = !0);
		}
		n && (this.constraintsDirty = !0);
	}
	finalizeMovedSprings() {
		for (let e = 0; e < this.springs.length; e++) {
			let t = this.springs[e];
			t.moved &&= (t.prevTarget[0] = t.target[0], t.prevTarget[1] = t.target[1], t.prevTarget[2] = t.target[2], !1);
		}
		this.movedSpringCount = 0;
	}
	slerpQuatInPlace(e, t, n, r) {
		let i = t[0] * n[0] + t[1] * n[1] + t[2] * n[2] + t[3] * n[3], a = i < 0 ? -1 : 1, o = n[0] * a, s = n[1] * a, c = n[2] * a, l = n[3] * a;
		i *= a;
		let u, d, f, p;
		if (i > .9995) u = t[0] + r * (o - t[0]), d = t[1] + r * (s - t[1]), f = t[2] + r * (c - t[2]), p = t[3] + r * (l - t[3]);
		else {
			let e = Math.acos(Math.min(1, i)), n = Math.sin(e), a = Math.sin((1 - r) * e) / n, m = Math.sin(r * e) / n;
			u = a * t[0] + m * o, d = a * t[1] + m * s, f = a * t[2] + m * c, p = a * t[3] + m * l;
		}
		let m = 1 / (Math.hypot(u, d, f, p) || 1);
		e[0] = u * m, e[1] = d * m, e[2] = f * m, e[3] = p * m;
	}
	snapshotColliderInterpEndpoints() {
		for (let e = 0; e < this.analyticColliders.length; e++) {
			let t = this.analyticColliders[e];
			t.interpStartP0[0] = t.prevP0[0], t.interpStartP0[1] = t.prevP0[1], t.interpStartP0[2] = t.prevP0[2], t.interpStartP1[0] = t.prevP1[0], t.interpStartP1[1] = t.prevP1[1], t.interpStartP1[2] = t.prevP1[2], t.interpStartQuat[0] = t.prevQuat[0], t.interpStartQuat[1] = t.prevQuat[1], t.interpStartQuat[2] = t.prevQuat[2], t.interpStartQuat[3] = t.prevQuat[3], t.interpEndP0[0] = t.p0[0], t.interpEndP0[1] = t.p0[1], t.interpEndP0[2] = t.p0[2], t.interpEndP1[0] = t.p1[0], t.interpEndP1[1] = t.p1[1], t.interpEndP1[2] = t.p1[2], t.interpEndQuat[0] = t.quat[0], t.interpEndQuat[1] = t.quat[1], t.interpEndQuat[2] = t.quat[2], t.interpEndQuat[3] = t.quat[3];
		}
		for (let [e, t] of this.triMeshColliders) {
			let n = this.tmInterpScratch.get(e);
			n || (n = {
				startPos: [
					0,
					0,
					0
				],
				startQuat: [
					0,
					0,
					0,
					1
				],
				endPos: [
					0,
					0,
					0
				],
				endQuat: [
					0,
					0,
					0,
					1
				]
			}, this.tmInterpScratch.set(e, n)), n.startPos[0] = t.prevPos[0], n.startPos[1] = t.prevPos[1], n.startPos[2] = t.prevPos[2], n.startQuat[0] = t.prevQuat[0], n.startQuat[1] = t.prevQuat[1], n.startQuat[2] = t.prevQuat[2], n.startQuat[3] = t.prevQuat[3], n.endPos[0] = t.pos[0], n.endPos[1] = t.pos[1], n.endPos[2] = t.pos[2], n.endQuat[0] = t.quat[0], n.endQuat[1] = t.quat[1], n.endQuat[2] = t.quat[2], n.endQuat[3] = t.quat[3];
		}
	}
	applyInterpolatedColliders(e, t) {
		let n = !1;
		for (let r = 0; r < this.analyticColliders.length; r++) {
			let i = this.analyticColliders[r];
			if (t) i.p0[0] = i.interpEndP0[0], i.p0[1] = i.interpEndP0[1], i.p0[2] = i.interpEndP0[2], i.p1[0] = i.interpEndP1[0], i.p1[1] = i.interpEndP1[1], i.p1[2] = i.interpEndP1[2], i.quat[0] = i.interpEndQuat[0], i.quat[1] = i.interpEndQuat[1], i.quat[2] = i.interpEndQuat[2], i.quat[3] = i.interpEndQuat[3], n = !0;
			else {
				if (i.type === "plane") {
					if (i.baseNormal) {
						this.slerpQuatInPlace(i.quat, i.interpStartQuat, i.interpEndQuat, e);
						let t = i.quat[0], n = i.quat[1], r = i.quat[2], a = i.quat[3], o = i.baseNormal[0], s = i.baseNormal[1], c = i.baseNormal[2], l = 2 * (n * c - r * s), u = 2 * (r * o - t * c), d = 2 * (t * s - n * o), f = o + a * l + (n * d - r * u), p = s + a * u + (r * l - t * d), m = c + a * d + (t * u - n * l), h = 1 / (Math.hypot(f, p, m) || 1);
						i.p0[0] = f * h, i.p0[1] = p * h, i.p0[2] = m * h;
					}
					i.p1[0] = i.interpStartP1[0] + e * (i.interpEndP1[0] - i.interpStartP1[0]);
				} else if (i.type === "capsule" && i.baseCapA && i.baseCapB) {
					let t = .5 * (i.interpStartP0[0] + i.interpStartP1[0]), n = .5 * (i.interpStartP0[1] + i.interpStartP1[1]), r = .5 * (i.interpStartP0[2] + i.interpStartP1[2]), a = .5 * (i.interpEndP0[0] + i.interpEndP1[0]), o = .5 * (i.interpEndP0[1] + i.interpEndP1[1]), s = .5 * (i.interpEndP0[2] + i.interpEndP1[2]), c = t + e * (a - t), l = n + e * (o - n), u = r + e * (s - r);
					this.slerpQuatInPlace(i.quat, i.interpStartQuat, i.interpEndQuat, e);
					let d = i.quat[0], f = i.quat[1], p = i.quat[2], m = i.quat[3], h = i.baseCapA[0], g = i.baseCapA[1], _ = i.baseCapA[2], v = 2 * (f * _ - p * g), y = 2 * (p * h - d * _), b = 2 * (d * g - f * h);
					i.p0[0] = c + h + m * v + (f * b - p * y), i.p0[1] = l + g + m * y + (p * v - d * b), i.p0[2] = u + _ + m * b + (d * y - f * v);
					let x = i.baseCapB[0], S = i.baseCapB[1], C = i.baseCapB[2], w = 2 * (f * C - p * S), T = 2 * (p * x - d * C), E = 2 * (d * S - f * x);
					i.p1[0] = c + x + m * w + (f * E - p * T), i.p1[1] = l + S + m * T + (p * w - d * E), i.p1[2] = u + C + m * E + (d * T - f * w);
				} else i.p0[0] = i.interpStartP0[0] + e * (i.interpEndP0[0] - i.interpStartP0[0]), i.p0[1] = i.interpStartP0[1] + e * (i.interpEndP0[1] - i.interpStartP0[1]), i.p0[2] = i.interpStartP0[2] + e * (i.interpEndP0[2] - i.interpStartP0[2]), this.slerpQuatInPlace(i.quat, i.interpStartQuat, i.interpEndQuat, e);
				n = !0;
			}
		}
		for (let [n, r] of this.triMeshColliders) {
			let i = this.tmInterpScratch.get(n);
			i && (t ? (r.pos[0] = i.endPos[0], r.pos[1] = i.endPos[1], r.pos[2] = i.endPos[2], r.quat[0] = i.endQuat[0], r.quat[1] = i.endQuat[1], r.quat[2] = i.endQuat[2], r.quat[3] = i.endQuat[3]) : (r.pos[0] = i.startPos[0] + e * (i.endPos[0] - i.startPos[0]), r.pos[1] = i.startPos[1] + e * (i.endPos[1] - i.startPos[1]), r.pos[2] = i.startPos[2] + e * (i.endPos[2] - i.startPos[2]), this.slerpQuatInPlace(r.quat, i.startQuat, i.endQuat, e)));
		}
		n && (this.collidersDirty = !0);
	}
	applyInterpolatedPins(e, t) {
		for (let n = 0; n < this.bodies.length; n++) {
			let r = this.bodies[n], i = r.movedPinCount;
			if (i === 0 || r.disposed) continue;
			let a = r.movedPins, o = r.prevPinTargets, s = r.pinTargets;
			for (let n = 0; n < i; n++) {
				let i = a[n];
				if (r.pinned[i] === 0 || !(r.pinMovedMark[i] & 2) || r.pinCapturedOnGpu[i] !== 0) continue;
				let c = i * 3, l = t ? s[c] : o[c] + e * (s[c] - o[c]), u = t ? s[c + 1] : o[c + 1] + e * (s[c + 1] - o[c + 1]), d = t ? s[c + 2] : o[c + 2] + e * (s[c + 2] - o[c + 2]);
				if (this.gpu) this.queuePinPatch(r.vertOffset + i, In, l, u, d);
				else if (this.cpuState) {
					let e = r.vertOffset + i;
					this.cpuState.pinned[e] = 1, this.cpuState.pinTargets[e * 3] = l, this.cpuState.pinTargets[e * 3 + 1] = u, this.cpuState.pinTargets[e * 3 + 2] = d;
				}
			}
		}
	}
	finalizeMovedPins() {
		for (let e = 0; e < this.bodies.length; e++) {
			let t = this.bodies[e], n = t.movedPinCount;
			if (n === 0) continue;
			let r = t.movedPins, i = t.prevPinTargets, a = t.pinTargets, o = t.pinMovedMark;
			for (let e = 0; e < n; e++) {
				let t = r[e];
				if (o[t] & 2) {
					let e = t * 3;
					i[e] = a[e], i[e + 1] = a[e + 1], i[e + 2] = a[e + 2];
				}
				o[t] = 0;
			}
			t.movedPinCount = 0, t.activeMovedPinCount = 0;
		}
	}
	hasMovedColliders() {
		for (let e = 0; e < this.analyticColliders.length; e++) {
			let t = this.analyticColliders[e];
			if (t.prevP0[0] !== t.p0[0] || t.prevP0[1] !== t.p0[1] || t.prevP0[2] !== t.p0[2] || t.prevP1[0] !== t.p1[0] || t.prevP1[1] !== t.p1[1] || t.prevP1[2] !== t.p1[2] || t.prevQuat[0] !== t.quat[0] || t.prevQuat[1] !== t.quat[1] || t.prevQuat[2] !== t.quat[2] || t.prevQuat[3] !== t.quat[3]) return !0;
		}
		for (let e of this.triMeshColliders.values()) if (e.prevPos[0] !== e.pos[0] || e.prevPos[1] !== e.pos[1] || e.prevPos[2] !== e.pos[2] || e.prevQuat[0] !== e.quat[0] || e.prevQuat[1] !== e.quat[1] || e.prevQuat[2] !== e.quat[2] || e.prevQuat[3] !== e.quat[3]) return !0;
		return !1;
	}
	advanceColliderPrevPoses() {
		let e = !1;
		for (let t of this.analyticColliders) (t.prevP0[0] !== t.p0[0] || t.prevP0[1] !== t.p0[1] || t.prevP0[2] !== t.p0[2] || t.prevP1[0] !== t.p1[0] || t.prevP1[1] !== t.p1[1] || t.prevP1[2] !== t.p1[2] || t.prevQuat[0] !== t.quat[0] || t.prevQuat[1] !== t.quat[1] || t.prevQuat[2] !== t.quat[2] || t.prevQuat[3] !== t.quat[3]) && (t.prevP0[0] = t.p0[0], t.prevP0[1] = t.p0[1], t.prevP0[2] = t.p0[2], t.prevP1[0] = t.p1[0], t.prevP1[1] = t.p1[1], t.prevP1[2] = t.p1[2], t.prevQuat[0] = t.quat[0], t.prevQuat[1] = t.quat[1], t.prevQuat[2] = t.quat[2], t.prevQuat[3] = t.quat[3], e = !0);
		for (let e of this.triMeshColliders.values()) e.prevPos[0] = e.pos[0], e.prevPos[1] = e.pos[1], e.prevPos[2] = e.pos[2], e.prevQuat[0] = e.quat[0], e.prevQuat[1] = e.quat[1], e.prevQuat[2] = e.quat[2], e.prevQuat[3] = e.quat[3];
		e && (this.collidersDirty = !0);
	}
	ensureRigidTopologyBuilt() {
		if (!this.rigidTopologyDirty) return;
		this.rigidTopologyDirty = !1;
		let e = this.rigidBodies.length;
		if (e === 0) {
			this.cpuRigidScene = null, this.gpu?.getRigidPipeline() && this.gpu.uploadRigidTopology({
				numBodies: 0,
				numObjects: 0,
				numGroups: 0,
				numJoints: 0,
				numShapes: 0,
				numAttachments: 0,
				bodyPose: /* @__PURE__ */ new Float32Array(),
				bodyPoseRest: /* @__PURE__ */ new Float32Array(),
				bodyVel: /* @__PURE__ */ new Float32Array(),
				bodyExtWrench: /* @__PURE__ */ new Float32Array(),
				bodyMassProps: /* @__PURE__ */ new Float32Array(),
				objFreeCount: /* @__PURE__ */ new Float32Array(),
				groupInvSize: /* @__PURE__ */ new Float32Array(),
				jointEdges: /* @__PURE__ */ new Uint32Array(),
				excludedBodyEdges: /* @__PURE__ */ new Uint32Array(),
				jointMeta: /* @__PURE__ */ new Float32Array(),
				jointControl: /* @__PURE__ */ new Float32Array(),
				rigidShapes: /* @__PURE__ */ new Float32Array(),
				attachments: /* @__PURE__ */ new Float32Array(),
				historyAtStepStart: this.rigidCfg.historyAtStepStart,
				rigidContactEnabled: this.rigidCfg.rigidContact,
				contactDetectionMargin: this.rigidCfg.contactDetectionMargin,
				contactCapacity: this.rigidCfg.contactCapacity
			});
			return;
		}
		let t = this.assertRigidEnabled(), n = this.cpuRigidScene, r = [];
		for (let t = 0; t < e; t++) {
			let e = this.rigidBodies[t];
			e.hasLiveState && e.index >= 0 && r.push({
				oldIndex: e.index,
				newIndex: t,
				migratePos: !e.posDirtySinceSync,
				migrateRot: !e.rotDirtySinceSync,
				migrateLinVel: !e.linVelDirtySinceSync,
				migrateAngVel: !e.angVelDirtySinceSync,
				migrateHistory: !0
			}), e.index = t;
		}
		let i = [];
		for (let e = 0; e < this.joints.length; e++) {
			let t = this.joints[e];
			t.hasLiveState && t.index >= 0 && i.push({
				oldIndex: t.index,
				newIndex: e
			}), t.index = e;
		}
		let a = new Int32Array(e);
		for (let t = 0; t < e; t++) a[t] = t;
		let o = (e) => {
			for (; a[e] !== e;) a[e] = a[a[e]], e = a[e];
			return e;
		}, s = (e, t) => {
			let n = o(e), r = o(t);
			n !== r && (a[r] = n);
		}, c = [], l = [], u = [];
		for (let e of this.joints) e.enabled && (e.parent !== null && (s(e.parent.index, e.child.index), c.push(e.parent.index, e.child.index), e.collideConnected || l.push(e.parent.index, e.child.index)), e.mimicLeader && e.mimicLeader.enabled && !e.mimicLeader.disposed && (s(e.child.index, e.mimicLeader.child.index), u.push({
			followerJoint: e.index,
			leaderJoint: e.mimicLeader.index,
			multiplier: e.mimicMultiplier,
			offset: e.mimicOffset
		})));
		let d = /* @__PURE__ */ new Map(), f = new Int32Array(e), p = 0;
		for (let t = 0; t < e; t++) {
			let e = this.rigidBodies[t], n = e.userArticulation === void 0 ? `c:${o(t)}` : `u:${e.userArticulation}`, r = d.get(n);
			r === void 0 && (r = p++, d.set(n, r)), f[t] = r;
		}
		let m = new Int32Array(e), h = 1;
		this.rigidCfg.scaleBy === "articulation" && (m.set(f), h = p);
		let g = new Float32Array(p), _ = new Float32Array(h);
		for (let t = 0; t < e; t++) this.rigidBodies[t].kinematic || (g[f[t]] += 1), _[m[t]] += 1;
		let v = new Float32Array(h);
		for (let e = 0; e < h; e++) v[e] = 1 / Math.max(_[e], 1);
		let y = Uint32Array.from(c), b = Uint32Array.from(l);
		if (this.gpu) {
			let t = new Float32Array(e * 8), n = new Float32Array(e * 8), a = new Float32Array(e * 8), o = new Float32Array(e * 8), s = new Float32Array(e * 28), c = new Uint32Array(s.buffer), l = 0;
			for (let r = 0; r < e; r++) {
				let e = this.rigidBodies[r];
				l += e.shapes.length, t.set(e.pos, r * 8), t.set(e.rot, r * 8 + 4), n.set(e.restPos, r * 8), n.set(e.restRot, r * 8 + 4), a.set(e.linVel, r * 8), a[r * 8 + 3] = e.adaptiveScale, a.set(e.angVel, r * 8 + 4), a[r * 8 + 7] = e.angularDamping, o.set(e.extForce, r * 8), o.set(e.extTorque, r * 8 + 4);
				let i = r * 28, u = (+!!e.kinematic | (f[r] & 32767) << 1 | (m[r] & 32767) << 16) >>> 0;
				s[i + 0] = e.com[0], s[i + 1] = e.com[1], s[i + 2] = e.com[2], s[i + 3] = e.mass, s[i + 4] = e.inertia[0], s[i + 5] = e.inertia[1], s[i + 6] = e.inertia[2], s[i + 7] = e.invMass, s[i + 8] = e.inertia[3], s[i + 9] = e.inertia[4], s[i + 10] = e.inertia[5], c[i + 11] = u, s[i + 12] = e.inertia[6], s[i + 13] = e.inertia[7], s[i + 14] = e.inertia[8], c[i + 15] = (e.collisionGroup & 65535 | (e.collisionMask & 65535) << 16) >>> 0, s[i + 16] = e.invInertia[0], s[i + 17] = e.invInertia[1], s[i + 18] = e.invInertia[2], s[i + 20] = e.invInertia[3], s[i + 21] = e.invInertia[4], s[i + 22] = e.invInertia[5], s[i + 24] = e.invInertia[6], s[i + 25] = e.invInertia[7], s[i + 26] = e.invInertia[8];
			}
			let d = this.joints.length, _ = new Float32Array(d * 32), x = new Float32Array(d * 4), S = new Int32Array(_.buffer), C = new Uint32Array(_.buffer);
			for (let e = 0; e < d; e++) {
				let t = this.joints[e], n = e * 32;
				C[n + 0] = t.typeCode, C[n + 1] = +!!t.enabled, S[n + 2] = t.parent ? t.parent.index : -1, S[n + 3] = t.child.index, _[n + 4] = t.parentAnchor[0], _[n + 5] = t.parentAnchor[1], _[n + 6] = t.parentAnchor[2], _[n + 7] = t.restAngle, _[n + 8] = t.parentRot[0], _[n + 9] = t.parentRot[1], _[n + 10] = t.parentRot[2], _[n + 11] = t.parentRot[3], _[n + 12] = t.childAnchor[0], _[n + 13] = t.childAnchor[1], _[n + 14] = t.childAnchor[2], _[n + 15] = t.linearKe, _[n + 16] = t.childRot[0], _[n + 17] = t.childRot[1], _[n + 18] = t.childRot[2], _[n + 19] = t.childRot[3], _[n + 20] = t.axis[0], _[n + 21] = t.axis[1], _[n + 22] = t.axis[2], _[n + 23] = t.angularKe, _[n + 24] = t.linearKd, _[n + 25] = t.angularKd, _[n + 26] = t.limitLower, _[n + 27] = t.limitUpper, _[n + 28] = t.limitKe, _[n + 29] = t.limitKd, _[n + 30] = t.driveKe, _[n + 31] = t.driveKd, x[e * 4 + 0] = t.targetQ, x[e * 4 + 1] = t.targetQd, x[e * 4 + 2] = t.restAngle;
			}
			let w = new Float32Array(l * 16), T = new Uint32Array(w.buffer), E = 0;
			for (let t = 0; t < e; t++) {
				let e = this.rigidBodies[t];
				for (let n of e.shapes) {
					let e = E * 16;
					T[e + 0] = t, T[e + 1] = n.type === "sphere" ? 0 : n.type === "box" ? 1 : 2, w[e + 2] = n.friction, w[e + 3] = n.margin, w[e + 4] = n.localPos[0], w[e + 5] = n.localPos[1], w[e + 6] = n.localPos[2], w[e + 7] = n.ke, w[e + 8] = n.localRot[0], w[e + 9] = n.localRot[1], w[e + 10] = n.localRot[2], w[e + 11] = n.localRot[3], w[e + 12] = n.extents[0], w[e + 13] = n.extents[1], w[e + 14] = n.extents[2], w[e + 15] = n.kd, E++;
				}
			}
			let D = this.attachments.length, O = new Float32Array(D * 8), k = new Uint32Array(O.buffer), A = [];
			for (let e = 0; e < D; e++) {
				let t = this.attachments[e];
				t.capturedLocalPoint && A.push({
					index: e,
					localPoint: t.capturedLocalPoint
				});
				let n = e * 8;
				k[n + 0] = t.body.index, k[n + 1] = t.deformable.vertOffset + t.localVertex, k[n + 2] = +!!t.enabled, O[n + 3] = t.stiffness, O[n + 4] = t.localPoint[0], O[n + 5] = t.localPoint[1], O[n + 6] = t.localPoint[2], O[n + 7] = t.damping;
			}
			let j = u.length, M = j > 0 ? new Float32Array(j * 4) : void 0;
			if (M) {
				let e = new Uint32Array(M.buffer);
				for (let t = 0; t < j; t++) {
					let n = u[t];
					e[t * 4 + 0] = n.followerJoint, e[t * 4 + 1] = n.leaderJoint, M[t * 4 + 2] = n.multiplier, M[t * 4 + 3] = n.offset;
				}
			}
			let N = {
				numBodies: e,
				numObjects: p,
				numGroups: h,
				numJoints: d,
				numMimics: j,
				numShapes: l,
				numAttachments: D,
				bodyPose: t,
				bodyPoseRest: n,
				bodyVel: a,
				bodyExtWrench: o,
				bodyMassProps: s,
				objFreeCount: g,
				groupInvSize: v,
				jointEdges: y,
				excludedBodyEdges: b,
				jointMeta: _,
				jointControl: x,
				mimics: M,
				rigidShapes: w,
				attachments: O,
				capturedAnchors: A,
				historyAtStepStart: this.rigidCfg.historyAtStepStart,
				rigidContactEnabled: this.rigidCfg.rigidContact,
				contactDetectionMargin: this.rigidCfg.contactDetectionMargin,
				contactCapacity: this.rigidCfg.contactCapacity
			};
			this.gpu.uploadRigidTopology(N, this._stepCount, this._simTime, r, i);
			for (let t = 0; t < e; t++) {
				let e = this.rigidBodies[t];
				e.hasLiveState = !0, e.posDirtySinceSync = !1, e.rotDirtySinceSync = !1, e.linVelDirtySinceSync = !1, e.angVelDirtySinceSync = !1;
			}
			for (let e = 0; e < d; e++) this.joints[e].hasLiveState = !0;
			this.rigidExtWrenchDirty = !1, this.collidersDirty = !0;
			return;
		}
		let x = new Float32Array(e * 3), S = new Float32Array(e * 4), C = new Float32Array(e * 3), w = new Float32Array(e * 4), T = new Float32Array(e * 3), E = new Float32Array(e * 3), D = new Float32Array(e * 3), O = new Float32Array(e * 3), k = new Float32Array(e * 3), A = new Float32Array(e), j = new Float32Array(e), M = new Float32Array(e * 9), N = new Float32Array(e * 9), P = new Float32Array(e), F = new Uint8Array(e), L = new Uint16Array(e), R = new Uint16Array(e), z = new Float32Array(e), B = [];
		for (let t = 0; t < e; t++) {
			let e = this.rigidBodies[t];
			x.set(e.pos, t * 3), S.set(e.rot, t * 4), C.set(e.restPos, t * 3), w.set(e.restRot, t * 4), T.set(e.linVel, t * 3), E.set(e.angVel, t * 3), D.set(e.extForce, t * 3), O.set(e.extTorque, t * 3), k.set(e.com, t * 3), A[t] = e.mass, j[t] = e.invMass, M.set(e.inertia, t * 9), N.set(e.invInertia, t * 9), P[t] = e.angularDamping, F[t] = +!!e.kinematic, L[t] = e.collisionGroup, R[t] = e.collisionMask, z[t] = e.adaptiveScale;
			for (let n of e.shapes) B.push({
				bodyIndex: t,
				type: n.type === "sphere" ? 0 : n.type === "box" ? 1 : 2,
				localPos: [...n.localPos],
				localRot: [...n.localRot],
				extents: [...n.extents],
				friction: n.friction,
				ke: n.ke,
				kd: n.kd,
				margin: n.margin
			});
		}
		let V = this.joints.map((e) => ({
			type: e.typeCode,
			enabled: e.enabled,
			parent: e.parent ? e.parent.index : -1,
			child: e.child.index,
			parentAnchor: [...e.parentAnchor],
			parentRot: [...e.parentRot],
			childAnchor: [...e.childAnchor],
			childRot: [...e.childRot],
			axis: [...e.axis],
			linearKe: e.linearKe,
			angularKe: e.angularKe,
			linearKd: e.linearKd,
			angularKd: e.angularKd,
			limitLower: e.limitLower,
			limitUpper: e.limitUpper,
			limitKe: e.limitKe,
			limitKd: e.limitKd,
			targetQ: e.targetQ,
			targetQd: e.targetQd,
			driveKe: e.driveKe,
			driveKd: e.driveKd,
			restAngle: e.restAngle,
			anglePrev: e.restAngle
		})), H = this.attachments.map((e) => ({
			enabled: e.enabled,
			bodyIndex: e.body.index,
			vertexIndex: e.deformable.vertOffset + e.localVertex,
			localPoint: [...e.localPoint],
			stiffness: e.stiffness,
			damping: e.damping
		}));
		if (this.cpuRigidScene = {
			numBodies: e,
			numObjects: p,
			numGroups: h,
			bodyPos: x,
			bodyRot: S,
			bodyPosPrev: new Float32Array(x),
			bodyRotPrev: new Float32Array(S),
			bodyPosRest: C,
			bodyRotRest: w,
			bodyLinVel: T,
			bodyAngVel: E,
			bodyExtForce: D,
			bodyExtTorque: O,
			bodyCom: k,
			bodyMass: A,
			bodyInvMass: j,
			bodyInertia: M,
			bodyInvInertia: N,
			bodyAngDamping: P,
			bodyKinematic: F,
			bodyCollisionGroup: L,
			bodyCollisionMask: R,
			bodyObject: f,
			bodyGroup: m,
			adaptiveScale: z,
			graph: ee(y, e),
			excludedBodyPairs: ee(b, e),
			rigidContactEnabled: this.rigidCfg.rigidContact,
			contactDetectionMargin: this.rigidCfg.contactDetectionMargin,
			activeContacts: [],
			joints: V,
			mimics: u,
			shapes: B,
			attachments: H,
			history: I(e, h, t),
			historyAtStepStart: this.rigidCfg.historyAtStepStart,
			scaleCarryRatio: t.scaleCarryRatio,
			bodyInertiaPos: new Float32Array(e * 3),
			bodyInertiaRot: new Float32Array(e * 4),
			bodyForces: new Float32Array(e * 3),
			bodyTorques: new Float32Array(e * 3),
			gradBodyFrame: new Float32Array(e * 6)
		}, n && (r.length > 0 || i.length > 0)) {
			let e = this.cpuRigidScene;
			for (let t = 0; t < r.length; t++) {
				let i = r[t];
				if (i.oldIndex < 0 || i.oldIndex >= n.numBodies) continue;
				let a = i.oldIndex * 3, o = i.newIndex * 3, s = i.oldIndex * 4, c = i.newIndex * 4, l = i.oldIndex * 6, u = i.newIndex * 6;
				if (i.migratePos && (e.bodyPos.set(n.bodyPos.subarray(a, a + 3), o), e.bodyPosPrev.set(n.bodyPosPrev.subarray(a, a + 3), o)), i.migrateRot && (e.bodyRot.set(n.bodyRot.subarray(s, s + 4), c), e.bodyRotPrev.set(n.bodyRotPrev.subarray(s, s + 4), c)), i.migrateLinVel && e.bodyLinVel.set(n.bodyLinVel.subarray(a, a + 3), o), i.migrateAngVel ? (e.bodyAngVel.set(n.bodyAngVel.subarray(a, a + 3), o), e.adaptiveScale[i.newIndex] = n.adaptiveScale[i.oldIndex]) : i.migrateHistory && (e.adaptiveScale[i.newIndex] = n.adaptiveScale[i.oldIndex]), i.migrateHistory) {
					e.history.rotation.set(n.history.rotation.subarray(s, s + 4), c), e.history.lastGradient.set(n.history.lastGradient.subarray(l, l + 6), u), e.history.lastUpdate.set(n.history.lastUpdate.subarray(l, l + 6), u);
					let t = e.history.historyWindow;
					if (t > 1 && n.history.historyWindow === t) {
						let r = (t - 1) * 12;
						e.history.older.set(n.history.older.subarray(i.oldIndex * r, (i.oldIndex + 1) * r), i.newIndex * r);
					}
				}
			}
			for (let t = 0; t < i.length; t++) {
				let r = i[t];
				r.oldIndex >= 0 && r.oldIndex < n.joints.length && r.newIndex < e.joints.length && (e.joints[r.newIndex].anglePrev = n.joints[r.oldIndex].anglePrev);
			}
		}
		for (let t = 0; t < e; t++) {
			let e = this.rigidBodies[t];
			e.hasLiveState = !0, e.posDirtySinceSync = !1, e.rotDirtySinceSync = !1, e.linVelDirtySinceSync = !1, e.angVelDirtySinceSync = !1;
		}
		for (let e = 0; e < this.joints.length; e++) this.joints[e].hasLiveState = !0;
		this.rigidExtWrenchDirty = !1;
	}
	syncRigidDynamicState(e) {
		if (!this.rigidExtWrenchDirty || this.rigidBodies.length === 0) return;
		this.rigidExtWrenchDirty = !1;
		let t = this.rigidBodies.length;
		if (this.gpu && e) {
			this.rigidExtWrenchScratch.length < t * 8 && (this.rigidExtWrenchScratch = new Float32Array(t * 8));
			for (let e = 0; e < t; e++) {
				let t = this.rigidBodies[e];
				this.rigidExtWrenchScratch.set(t.extForce, e * 8), this.rigidExtWrenchScratch.set(t.extTorque, e * 8 + 4);
			}
			this.gpu.encodeUploadRigidExtWrenches(e, this.rigidExtWrenchScratch.subarray(0, t * 8));
		} else if (this.cpuRigidScene) for (let e = 0; e < t; e++) {
			let t = this.rigidBodies[e];
			this.cpuRigidScene.bodyExtForce.set(t.extForce, e * 3), this.cpuRigidScene.bodyExtTorque.set(t.extTorque, e * 3);
		}
	}
	buildGpuStepUniforms() {
		let e = this.initialization === "inertial" ? 0 : this.initialization === "adaptive" ? 1 : 2, t = this.contact.selfContact && (this.bodies.length > 1 || this.bodies.length === 1 && this.bodies[0].selfContact), n = this.contact.bodyContactRadius, r = !1, i = !1, a = !1, o = this.stepPinsMoved || this.rigidBodies.length > 0, s = this.stepPinMaxDisp;
		for (let e = 0; e < this.bodies.length; e++) {
			let t = this.bodies[e];
			if (t.enabled && t.pinnedCount > 0 && (a = !0, t.movedPinCount > 0 || t.activeMovedPinCount > 0)) {
				o = !0;
				let e = t.activeMovedPinCount > 0 ? t.activeMovedPinCount : t.movedPinCount;
				for (let n = 0; n < e; n++) {
					let e = t.movedPins[n] * 3, r = Math.hypot(t.pinTargets[e] - t.prevPinTargets[e], t.pinTargets[e + 1] - t.prevPinTargets[e + 1], t.pinTargets[e + 2] - t.prevPinTargets[e + 2]);
					r > s && (s = r);
				}
			}
			let c = t.kind === "animated" ? t.animContactRadius ?? 0 : t.clothMat?.contactRadius ?? t.tetMat?.contactRadius ?? 0;
			if (c > n && (n = c), t.kind === "animated" && t.enabled) {
				if (i = !0, t.animHasMotion) {
					o = !0;
					let e = t.animMaxDisp ?? 0;
					e > s && (s = e);
				}
				t.animRegularization === "laplacian" && (t.animMembraneStiffness ?? 0) > 0 && (r = !0);
			}
		}
		let c = 0, l = 0;
		for (let e = 0; e < this.analyticColliders.length; e++) {
			let t = this.analyticColliders[e];
			if (t.enabled && (t.type === "plane" ? c++ : l++, t.p0[0] !== t.prevP0[0] || t.p0[1] !== t.prevP0[1] || t.p0[2] !== t.prevP0[2] || t.p1[0] !== t.prevP1[0] || t.p1[1] !== t.prevP1[1] || t.p1[2] !== t.prevP1[2] || t.quat[0] !== t.prevQuat[0] || t.quat[1] !== t.prevQuat[1] || t.quat[2] !== t.prevQuat[2] || t.quat[3] !== t.prevQuat[3])) {
				o = !0;
				let e = Math.hypot(t.p0[0] - t.prevP0[0], t.p0[1] - t.prevP0[1], t.p0[2] - t.prevP0[2]), n = Math.hypot(t.p1[0] - t.prevP1[0], t.p1[1] - t.prevP1[1], t.p1[2] - t.prevP1[2]), r = Math.min(1, Math.abs(t.quat[0] * t.prevQuat[0] + t.quat[1] * t.prevQuat[1] + t.quat[2] * t.prevQuat[2] + t.quat[3] * t.prevQuat[3])), i = 2 * Math.acos(r) * (t.radius + Math.max(Math.abs(t.p1[0]), Math.abs(t.p1[1]), Math.abs(t.p1[2]), .15)), a = Math.max(e, n, i);
				a > s && (s = a);
			}
		}
		let u = this._gpuStepUniforms;
		return u.dt = this.fixedDt, u.gravity = this.gravity, u.initMode = e, u.iterations = this.solverIterations, u.dat = this.contact.dat, u.datGamma = this.contact.datGamma, u.tetInversionGuard = this.contact.tetInversionGuard, u.tetMinJacobian = this.contact.tetMinJacobian, u.selfContact = t, u.refreshMode = this.contact.refreshMode, u.queryRadius = this.contact.queryRadius, u.clothContactRadius = this.contact.clothContactRadius, u.clothContactStiffness = this.contact.clothContactStiffness, u.bodyContactRadius = this.contact.bodyContactRadius, u.maxBodyContactRadius = n, u.bodyContactStiffness = this.contact.bodyContactStiffness, u.analyticSurfaceContact = this.contact.analyticSurfaceContact, u.frictionEps = this.contact.frictionEps, u.edgeEps = this.contact.edgeEps, u.numAnalyticColliders = this.analyticColliders.length, u.numPlaneColliders = c, u.numNonPlaneColliders = l, u.numSprings = this.springs.length, u.numStitches = this.stitches.length, u.numSurfaceAttachments = this.surfaceAttachments.length, u.animInterpAlpha = 1, u.hasAnimatedLaplacian = r, u.needAnimRestShapeUpdate = i && this.animRestDirty, u.hasAnyPinned = a, u.hasMovedPinsOrColliders = o, u.maxKinematicDisp = s, u.estMaxSpeed = this.ballisticSpeedFloor, u.aabbPad = Math.max(this.contact.queryRadius, n) + .05, u.sleepingEnabled = this.sleepingCfg.enabled, u.sleepSpeedThreshold = this.sleepingCfg.speedThreshold, u.rigidIterations = this.rigidCfg.iterations, u;
	}
	encodeStep(e, t = 1, n) {
		se(t), this.encodeStepInternal(e, t, n, null, !1);
	}
	encodeStepInternal(e, t, n, r, i) {
		if (this.assertNotDisposed(), !this.gpu) throw new o("encodeStep() requires WebGPU backend.");
		if (t <= 0 || this.bodies.length === 0 && this.rigidBodies.length === 0) return;
		if (this.allGroupsSleeping()) {
			this.bodyFlagsDirty && this.gpu.hasTopology && this.syncDynamicStateToBackend(e), this._stepCount += t, this._simTime += t * this.fixedDt, this._lastSubstepCount = 0, this._lastEncodeMs = 0;
			return;
		}
		let a = performance.now();
		this.ensureTopologyBuilt(), this.ensureRigidTopologyBuilt(), this.syncRigidDynamicState(e);
		let s = this.buildGpuStepUniforms(), c = this._stepCount + t, l = this._simTime + t * this.fixedDt, u = n?.exportRender ?? !0, d = r ? r.movedCols : this.hasMovedColliders(), f = r ? r.movedPins : this.hasMovedPins(), p = r ? r.movedSprings : this.hasMovedSprings(), m = r ? r.movedAnim : this.hasMovedAnimBodies(), h = r ? r.stepOffset : 0, g = r ? r.totalSteps : t, _ = !r || r.isFirstBatch, v = !r || r.isLastBatch;
		if (g > 1 && this.kinematicInterpolation && (d || f || p || m)) {
			r || (d && this.snapshotColliderInterpEndpoints(), p && this.snapshotSpringInterpEndpoints());
			for (let n = 0; n < t; n++) {
				let r = h + n, a = r === g - 1, o = n === t - 1, c = a ? 1 : (r + 1) / g;
				d && this.applyInterpolatedColliders(c, a), f && this.applyInterpolatedPins(c, a), p && this.applyInterpolatedSprings(c, a), s.animInterpAlpha = m ? a ? 1 : 1 / (g - r) : 1, this.syncDynamicStateToBackend(e), this.gpu.encodeSubsteps(e, 1, s, this._stepCount + n + 1, this._simTime + (n + 1) * this.fixedDt, o ? u : !1, _ && n === 0, i && o), d && this.advanceColliderPrevPoses();
			}
			v && (f && this.finalizeMovedPins(), p && this.finalizeMovedSprings(), m && this.finalizeMovedAnimBodies());
		} else this.kinematicInterpolation && f && _ && (this.applyInterpolatedPins(1, !0), this.finalizeMovedPins()), this.kinematicInterpolation && p && _ && this.finalizeMovedSprings(), m && v && this.finalizeMovedAnimBodies(), this.syncDynamicStateToBackend(e), t > 1 && d && _ ? (this.gpu.encodeSubsteps(e, 1, s, this._stepCount + 1, this._simTime + this.fixedDt, !1, !0, !1), this.advanceColliderPrevPoses(), this.syncDynamicStateToBackend(e), this.gpu.encodeSubsteps(e, t - 1, s, c, l, u, !1, i)) : (this.gpu.encodeSubsteps(e, t, s, c, l, u, _, i), d && this.advanceColliderPrevPoses());
		this.renderExportStale = !u, s.needAnimRestShapeUpdate && v && (this.animRestDirty = !1), v && (this.stepPinsMoved = !1, this.stepPinMaxDisp = 0, this.ballisticSpeedFloor > 0 && (this.ballisticSpeedFloor *= Math.exp(-.4 * t * this.fixedDt), this.ballisticSpeedFloor < .1 && (this.ballisticSpeedFloor = 0)));
		for (let e = 0; e < this.bodies.length; e++) {
			let t = this.bodies[e];
			t.enabled && (t.aabbGpuEpoch = t.stateEpoch);
		}
		this._stepCount = c, this._simTime = l, this._overflowStepToken++, this.rigidBodies.length > 0 && this._rigidOverflowStepToken++, this._lastSubstepCount = t, this._lastEncodeMs = performance.now() - a;
	}
	step(e = 1) {
		if (this.assertNotDisposed(), se(e), e <= 0 || this.bodies.length === 0 && this.rigidBodies.length === 0) return;
		if (this.allGroupsSleeping()) {
			if (this.bodyFlagsDirty) {
				if (this.gpu && this.device && this.gpu.hasTopology) {
					let e = this.device.createCommandEncoder({ label: "nedo-sleep-flag-sync" });
					this.syncDynamicStateToBackend(e), this.device.queue.submit([e.finish()]);
				} else this.cpuState && this.syncDynamicStateToBackend();
			}
			this._stepCount += e, this._simTime += e * this.fixedDt, this._lastSubstepCount = 0, this._lastEncodeMs = 0;
			return;
		}
		if (this.gpu && this.device) {
			let t = this.hasMovedColliders(), n = this.hasMovedPins(), r = this.hasMovedSprings(), i = this.hasMovedAnimBodies();
			e > 1 && this.kinematicInterpolation && (t || n || r || i) && (t && this.snapshotColliderInterpEndpoints(), r && this.snapshotSpringInterpEndpoints());
			let a = 0, o = e;
			for (; o > 0;) {
				let s = Math.min(o, 16), c = a === 0, l = o === s, u = this.device.createCommandEncoder({ label: "nedo-world-step" });
				this._stepExportOpts.exportRender = l;
				let d = this._stepInterpWindow;
				d.stepOffset = a, d.totalSteps = e, d.movedCols = t, d.movedPins = n, d.movedSprings = r, d.movedAnim = i, d.isFirstBatch = c, d.isLastBatch = l, this.encodeStepInternal(u, s, this._stepExportOpts, d, l);
				let f = l && this.gpu.hasTopology ? this.gpu.encodeOverflowCopyIfIdle(u) : null, p = l && this.rigidCfg.rigidContact && this.rigidBodies.length > 0 ? this.gpu.getRigidPipeline() : null, m = p ? p.encodeOverflowCopyIfIdle(u) : null;
				if (this.device.queue.submit([u.finish()]), this.gpu.schedulePostSubmitTasks(), f) {
					let e = this._overflowStepToken;
					this.gpu.finishOverflowPollAsync(f, (t, n, r, i, a) => {
						a && this.emitNanOnce(), (t > 0 || n > 0) && this.consumeOverflowIncident(e, t, n, r, i, a);
					});
				}
				if (p && m) {
					let e = this._rigidOverflowStepToken;
					p.finishOverflowPollAsync(m, (t, n, r, i) => {
						this.consumeRigidOverflowIncident(e, t, n, r, i);
					});
				}
				a += s, o -= s;
			}
			if (this.sleepingCfg.enabled && this.gpu.hasTopology && (this.gpuWakePendingSteps > 0 && (this.gpuWakePendingSteps = Math.max(0, this.gpuWakePendingSteps - e)), this.sleepStepsSincePoll += e, this.sleepStepsSincePoll >= 10)) {
				let e = this.sleepStepsSincePoll * this.fixedDt, t = this.snapshotSleepPollEpochs();
				this.gpu.pollBodyMaxSpeedsAsync((n, r) => {
					this.updateSleepFromBodySpeeds(n, e, r, t);
				}) && (this.sleepStepsSincePoll = 0);
			}
			return;
		}
		let t = performance.now();
		this.ensureTopologyBuilt(), this.ensureRigidTopologyBuilt();
		let n = this.hasMovedColliders(), r = this.hasMovedPins(), i = this.hasMovedSprings(), a = this.hasMovedAnimBodies(), o = e > 1 && this.kinematicInterpolation && (n || r || i || a);
		if (o ? (n && this.snapshotColliderInterpEndpoints(), i && this.snapshotSpringInterpEndpoints()) : (this.kinematicInterpolation && r && (this.applyInterpolatedPins(1, !0), this.finalizeMovedPins()), this.kinematicInterpolation && i && this.finalizeMovedSprings(), this.syncDynamicStateToBackend()), this.syncRigidDynamicState(), this.cpuState || this.cpuRigidScene) {
			let t = this.contact.selfContact && (this.bodies.length > 1 || this.bodies.length === 1 && this.bodies[0].selfContact), s = this.analyticColliders.map((e) => ({
				type: e.type,
				enabled: e.enabled,
				friction: e.friction,
				p0: [...e.p0],
				p1: [...e.p1],
				prevP0: [...e.prevP0],
				prevP1: [...e.prevP1],
				quat: [...e.quat],
				prevQuat: [...e.prevQuat],
				radius: e.radius,
				collisionGroup: e.collisionGroup,
				collisionMask: e.collisionMask
			})), c = this.cpuRigidScene && this.rigidWeights ? {
				scene: this.cpuRigidScene,
				weights: this.rigidWeights,
				iterations: this.rigidCfg.iterations,
				planes: s
			} : null;
			for (let l = 0; l < e; l++) {
				if (o) {
					let t = l === e - 1, a = t ? 1 : (l + 1) / e;
					n && this.applyInterpolatedColliders(a, t), r && this.applyInterpolatedPins(a, t), i && this.applyInterpolatedSprings(a, t), this.syncDynamicStateToBackend();
					for (let e = 0; e < s.length; e++) {
						let t = this.analyticColliders[e], n = s[e];
						n.p0[0] = t.p0[0], n.p0[1] = t.p0[1], n.p0[2] = t.p0[2], n.p1[0] = t.p1[0], n.p1[1] = t.p1[1], n.p1[2] = t.p1[2], n.quat[0] = t.quat[0], n.quat[1] = t.quat[1], n.quat[2] = t.quat[2], n.quat[3] = t.quat[3], n.prevP0[0] = t.prevP0[0], n.prevP0[1] = t.prevP0[1], n.prevP0[2] = t.prevP0[2], n.prevP1[0] = t.prevP1[0], n.prevP1[1] = t.prevP1[1], n.prevP1[2] = t.prevP1[2], n.prevQuat[0] = t.prevQuat[0], n.prevQuat[1] = t.prevQuat[1], n.prevQuat[2] = t.prevQuat[2], n.prevQuat[3] = t.prevQuat[3];
					}
				}
				this.cpuState && this.sleepingCfg.enabled && this.wakeCpuOverlappingBodies();
				let u = O(this.cpuState, this.weights, {
					dt: this.fixedDt,
					gravity: this.gravity,
					iterations: this.solverIterations,
					initialization: this.initialization,
					bodyContactRadius: this.contact.bodyContactRadius,
					bodyContactStiffness: this.contact.bodyContactStiffness,
					analyticSurfaceContact: this.contact.analyticSurfaceContact,
					frictionEps: this.contact.frictionEps,
					tetInversionGuard: this.contact.tetInversionGuard,
					tetMinJacobian: this.contact.tetMinJacobian,
					dat: this.contact.dat,
					datGamma: this.contact.datGamma,
					selfContact: t,
					refreshMode: this.contact.refreshMode,
					queryRadius: this.contact.queryRadius,
					clothContactRadius: this.contact.clothContactRadius,
					clothContactStiffness: this.contact.clothContactStiffness,
					edgeEps: this.contact.edgeEps,
					animInterpAlpha: o && a ? l === e - 1 ? 1 : 1 / (e - l) : 1
				}, c);
				if (this.cpuState) {
					this.lastCpuGradRms = Array.from(u.gradRms), this.lastCpuLogScale = [];
					for (let e = 0; e < this.packedNumGroups; e++) this.lastCpuLogScale.push([
						u.logScale[e * 3],
						u.logScale[e * 3 + 1],
						u.logScale[e * 3 + 2]
					]);
				}
				this.advanceColliderPrevPoses();
				for (let e = 0; e < s.length; e++) {
					let t = this.analyticColliders[e], n = s[e];
					n.prevP0[0] = t.prevP0[0], n.prevP0[1] = t.prevP0[1], n.prevP0[2] = t.prevP0[2], n.prevP1[0] = t.prevP1[0], n.prevP1[1] = t.prevP1[1], n.prevP1[2] = t.prevP1[2], n.prevQuat[0] = t.prevQuat[0], n.prevQuat[1] = t.prevQuat[1], n.prevQuat[2] = t.prevQuat[2], n.prevQuat[3] = t.prevQuat[3];
				}
				this.collidersDirty && !o && this.syncDynamicStateToBackend();
			}
			if (o && r && this.finalizeMovedPins(), o && i && this.finalizeMovedSprings(), a && this.finalizeMovedAnimBodies(), this.cpuState) {
				let t = this.sleepingCfg.enabled ? new Float32Array(this.bodies.length) : null;
				for (let e = 0; e < this.bodies.length; e++) {
					let n = this.bodies[e];
					if (n.positions.set(this.cpuState.positions.subarray(n.vertOffset * 3, (n.vertOffset + n.vertexCount) * 3)), n.velocities.set(this.cpuState.velocities.subarray(n.vertOffset * 3, (n.vertOffset + n.vertexCount) * 3)), t) {
						let r = 0;
						for (let e = 0; e < n.vertexCount; e++) {
							let t = Math.hypot(n.velocities[e * 3], n.velocities[e * 3 + 1], n.velocities[e * 3 + 2]);
							t > r && (r = t);
						}
						t[e] = r;
					}
				}
				t && this.updateSleepFromBodySpeeds(t, e * this.fixedDt);
			}
			if (this.cpuRigidScene) {
				let e = this.cpuRigidScene;
				for (let t = 0; t < this.rigidBodies.length; t++) {
					let n = this.rigidBodies[t];
					n.pos[0] = e.bodyPos[t * 3], n.pos[1] = e.bodyPos[t * 3 + 1], n.pos[2] = e.bodyPos[t * 3 + 2], n.rot[0] = e.bodyRot[t * 4], n.rot[1] = e.bodyRot[t * 4 + 1], n.rot[2] = e.bodyRot[t * 4 + 2], n.rot[3] = e.bodyRot[t * 4 + 3], n.linVel[0] = e.bodyLinVel[t * 3], n.linVel[1] = e.bodyLinVel[t * 3 + 1], n.linVel[2] = e.bodyLinVel[t * 3 + 2], n.angVel[0] = e.bodyAngVel[t * 3], n.angVel[1] = e.bodyAngVel[t * 3 + 1], n.angVel[2] = e.bodyAngVel[t * 3 + 2], n.adaptiveScale = e.adaptiveScale[t];
				}
			}
		}
		this._stepCount += e, this._simTime += e * this.fixedDt, this._lastSubstepCount = e, this._lastEncodeMs = performance.now() - t;
	}
	advance(e) {
		let t = this._consumeFrameSubsteps(e);
		return t > 0 && this.step(t), t;
	}
	async warmPipelines(e) {
		this.assertNotDisposed(), this.gpu && await this.gpu.warmPipelines(e);
	}
	getStats() {
		let e = 0, t = 0, n = 0;
		for (let r of this.bodies) e += r.vertexCount, t += r.clothTopo ? r.clothTopo.numFaces : r.tetTopo?.numSurfaceFaces ?? 0, n += r.tetTopo?.numTets ?? 0;
		let r = this.gpu && this.rigidBodies.length > 0 ? this.gpu.getRigidPipeline() : null, i = r && !this.rigidTopologyDirty ? r.latestReadbackStepCount : this._stepCount, a = r && !this.rigidTopologyDirty ? r.latestReadbackSimTime : this._simTime;
		return {
			backend: this.backend,
			precision: this.precision,
			simTime: this._simTime,
			stepCount: this._stepCount,
			rigidReadbackStepCount: i,
			rigidReadbackSimTime: a,
			bodyCount: this.bodies.length,
			rigidBodyCount: this.rigidBodies.length,
			jointCount: this.joints.length,
			colliderCount: this.analyticColliders.length + this.triMeshColliders.size,
			vertexCount: e,
			triangleCount: t,
			tetCount: n,
			solverIterations: this.solverIterations,
			lastSubstepCount: this._lastSubstepCount,
			lastEncodeMs: this._lastEncodeMs,
			contactOverflowCount: this._contactOverflowCount,
			isDisposed: this._isDisposed
		};
	}
	consumeOverflowIncident(e, t, n, r, i, a = !1) {
		if (this._isDisposed || !this.gpu || e <= this._consumedOverflowToken || (this._consumedOverflowToken = e, this.gpu.clearOverflowCounters(), a)) return !1;
		let o = this.gpu.getMaxPairCapacity(), s = (e, t) => {
			if (t <= 0) return e;
			let n = e + t, r = Math.max(e * 2, n), i = 1;
			for (; i < r && i < o;) i *= 2;
			return Math.min(o, Math.max(e, i));
		}, c = s(Math.max(r, this.contact.vtPairCapacity), t), l = s(Math.max(i, this.contact.eePairCapacity), n), u = this.gpu.growPairBuffers(c, l);
		return this.contact.vtPairCapacity = u.vtCapacity, this.contact.eePairCapacity = u.eeCapacity, this._contactOverflowCount += t + n, this.emit("contactOverflow", {
			vtOverflow: t,
			eeOverflow: n,
			newVtCapacity: u.vtCapacity,
			newEeCapacity: u.eeCapacity
		}), !0;
	}
	consumeRigidOverflowIncident(e, t, n, r, i) {
		if (this._isDisposed || !this.gpu || e <= this._consumedRigidOverflowToken) return !1;
		let a = this.gpu.getRigidPipeline();
		if (!a) return !1;
		this._consumedRigidOverflowToken = e, a.clearOverflowCounters();
		let o = a.getMaxRigidContactCapacity(), s = (e, t, n) => {
			if (t <= 0) return e;
			let r = e + t, i = Math.max(e * 2, r), a = 1;
			for (; a < i && a < n;) a *= 2;
			return Math.min(n, Math.max(e, a));
		}, c = s(r, t, o), l = s(Math.max(i, this.rigidCfg.contactCapacity), n, o), u = a.growContactBuffers(c, l);
		this.rigidCfg.contactCapacity = u.contactCapacity;
		let d = t + n;
		return this._contactOverflowCount += d, this.emit("contactOverflow", {
			vtOverflow: 0,
			eeOverflow: 0,
			newVtCapacity: this.contact.vtPairCapacity,
			newEeCapacity: this.contact.eePairCapacity,
			rigidOverflow: d,
			newRigidCapacity: u.contactCapacity
		}), !0;
	}
	async readTelemetry() {
		if (this.assertNotDisposed(), this.bodies.length === 0) return [];
		if (this.ensureTopologyBuilt(), this.gpu && this.device) {
			if (this.collidersDirty || this.bodyFlagsDirty || this.filtersDirty || this.materialDirty || this.pendingPatchCount > 0 || this.pendingRangeImpulses.length > 0 || this.pendingRangeMassScales.length > 0) {
				let e = this.device.createCommandEncoder({ label: "nedo-telemetry-sync" });
				this.syncDynamicStateToBackend(e), this.device.queue.submit([e.finish()]);
			}
			return this.gpu.readBodyTelemetry(this.analyticColliders.length, this.contact.bodyContactRadius, this.contact.bodyContactStiffness);
		}
		this.syncDynamicStateToBackend();
		let e = [], t = this.cpuState;
		for (let n = 0; n < this.bodies.length; n++) {
			let r = this.bodies[n], i = 0, a = 0, o = 0, s = 0, c = 0, l = 0, u = 0, d = 0, f = 0, p = 1e400, m = 1e400, h = 1e400, g = -1e400, _ = -1e400, v = -1e400, y = 0, b = 0, x = 0, S = r.clothMat?.contactRadius ?? r.tetMat?.contactRadius ?? 0, C = S > 0 ? S : this.contact.bodyContactRadius;
			for (let e = 0; e < r.vertexCount; e++) {
				let n = r.vertOffset + e, S = t ? t.positions[n * 3] : r.positions[e * 3], w = t ? t.positions[n * 3 + 1] : r.positions[e * 3 + 1], T = t ? t.positions[n * 3 + 2] : r.positions[e * 3 + 2], E = r.kind === "animated" ? 1 : r.masses[e];
				if (i += E * S, a += E * w, o += E * T, s += E, S < p && (p = S), w < m && (m = w), T < h && (h = T), S > g && (g = S), w > _ && (_ = w), T > v && (v = T), r.enabled) {
					let i = t ? t.velocities[n * 3] : r.velocities[e * 3], a = t ? t.velocities[n * 3 + 1] : r.velocities[e * 3 + 1], o = t ? t.velocities[n * 3 + 2] : r.velocities[e * 3 + 2], s = i * i + a * a + o * o, p = Math.sqrt(s);
					if (c += E * i, l += E * a, u += E * o, r.kind !== "animated" && (d += .5 * E * s), p > f && (f = p), r.kind !== "animated" && t && this.contact.bodyContactStiffness > 0) {
						let e = !1;
						for (let n = 0; n < t.colliders.length; n++) {
							let i = t.colliders[n];
							if (!i.enabled || (r.collisionGroup & (i.collisionMask ?? 65535)) === 0 || ((i.collisionGroup ?? 65535) & r.collisionMask) === 0) continue;
							let a = F(i, S, w, T), { load: o } = z(a.gap, C, this.contact.bodyContactStiffness);
							o > 0 && (e = !0, x += o);
						}
						e && (y++, b += E);
					}
				}
			}
			let w = s > 1e-12 ? 1 / s : 0;
			e.push({
				bodyId: r.id,
				centerOfMass: [
					i * w,
					a * w,
					o * w
				],
				meanVelocity: [
					c * w,
					l * w,
					u * w
				],
				totalMass: r.kind === "animated" ? 0 : s,
				kineticEnergy: d,
				maxSpeed: f,
				aabbMin: r.vertexCount > 0 ? [
					p,
					m,
					h
				] : [
					0,
					0,
					0
				],
				aabbMax: r.vertexCount > 0 ? [
					g,
					_,
					v
				] : [
					0,
					0,
					0
				],
				contactVertexCount: y,
				groundedMassFraction: b * w,
				totalContactLoad: x
			});
		}
		return e;
	}
	async readDiagnostics() {
		this.assertNotDisposed();
		let e = this.getStats();
		if (this.gpu) {
			this.ensureTopologyBuilt(), this.ensureRigidTopologyBuilt();
			let e = this._overflowStepToken, t = this._rigidOverflowStepToken, n = await this.gpu.readDiagnostics(), r = n.maxSpeed, i = n.nanDetected, a = 0, o = 0, s = this.rigidCfg.contactCapacity;
			if (this.rigidBodies.length > 0) {
				let e = this.gpu.getRigidPipeline();
				if (e) {
					let [n, c] = await Promise.all([e.readBodyStatesNow(this._stepCount, this._simTime), e.readContactDiagnostics()]);
					a = c.activeContacts, s = c.contactCapacity, (c.pairOverflow > 0 || c.contactOverflow > 0) && (this.consumeRigidOverflowIncident(t, c.pairOverflow, c.contactOverflow, c.pairCapacity, c.contactCapacity) ? (o = c.pairOverflow + c.contactOverflow, s = this.rigidCfg.contactCapacity) : (o = 0, s = this.rigidCfg.contactCapacity));
					let l = this.rigidBodies.length;
					for (let e = 0; e < l; e++) {
						let t = e * 16, a = n[t], o = n[t + 1], s = n[t + 2], c = n[t + 4], l = n[t + 5], u = n[t + 6], d = n[t + 7], f = n[t + 8], p = n[t + 9], m = n[t + 10], h = n[t + 12], g = n[t + 13], _ = n[t + 14];
						if (!Number.isFinite(a + o + s + c + l + u + d + f + p + m + h + g + _)) i = !0;
						else {
							let e = Math.hypot(f, p, m);
							e > r && (r = e);
						}
					}
				}
			}
			let c = this.getStats(), l = n.vtOverflow, u = n.eeOverflow, d = n.vtCapacity, f = n.eeCapacity;
			return (n.vtOverflow > 0 || n.eeOverflow > 0) && (this.consumeOverflowIncident(e, n.vtOverflow, n.eeOverflow, n.vtCapacity, n.eeCapacity, i) ? (d = this.contact.vtPairCapacity, f = this.contact.eePairCapacity) : (l = 0, u = 0, d = this.contact.vtPairCapacity, f = this.contact.eePairCapacity)), i && this.emitNanOnce(), {
				...c,
				...n,
				activeRigidContacts: a,
				rigidContactOverflow: o,
				rigidContactCapacity: s,
				maxSpeed: r,
				nanDetected: i,
				vtOverflow: l,
				eeOverflow: u,
				vtCapacity: d,
				eeCapacity: f,
				contactOverflowCount: this._contactOverflowCount
			};
		}
		let t = 0, n = !1, r = 0;
		if (this.cpuState) {
			for (let e = 0; e < this.cpuState.numVertices; e++) {
				let r = this.cpuState.positions[e * 3], i = this.cpuState.positions[e * 3 + 1], a = this.cpuState.positions[e * 3 + 2], o = this.cpuState.velocities[e * 3], s = this.cpuState.velocities[e * 3 + 1], c = this.cpuState.velocities[e * 3 + 2];
				if (!Number.isFinite(r + i + a + o + s + c)) n = !0;
				else {
					let e = Math.hypot(o, s, c);
					e > t && (t = e);
				}
			}
			let e = this.cpuState.tets.length / 4, i = this.cpuState.positions;
			for (let t = 0; t < e; t++) {
				let e = this.cpuState.tets[t * 4], n = this.cpuState.tets[t * 4 + 1], a = this.cpuState.tets[t * 4 + 2], o = this.cpuState.tets[t * 4 + 3], s = i[n * 3] - i[e * 3], c = i[n * 3 + 1] - i[e * 3 + 1], l = i[n * 3 + 2] - i[e * 3 + 2], u = i[a * 3] - i[e * 3], d = i[a * 3 + 1] - i[e * 3 + 1], f = i[a * 3 + 2] - i[e * 3 + 2], p = i[o * 3] - i[e * 3], m = i[o * 3 + 1] - i[e * 3 + 1], h = i[o * 3 + 2] - i[e * 3 + 2];
				s * (d * h - f * m) + c * (f * p - u * h) + l * (u * m - d * p) <= 0 && r++;
			}
		}
		if (this.cpuRigidScene) {
			let e = this.cpuRigidScene;
			for (let r = 0; r < e.numBodies; r++) {
				let i = r * 3, a = r * 4, o = e.bodyPos[i], s = e.bodyPos[i + 1], c = e.bodyPos[i + 2], l = e.bodyRot[a], u = e.bodyRot[a + 1], d = e.bodyRot[a + 2], f = e.bodyRot[a + 3], p = e.bodyLinVel[i], m = e.bodyLinVel[i + 1], h = e.bodyLinVel[i + 2], g = e.bodyAngVel[i], _ = e.bodyAngVel[i + 1], v = e.bodyAngVel[i + 2];
				if (!Number.isFinite(o + s + c + l + u + d + f + p + m + h + g + _ + v)) n = !0;
				else {
					let e = Math.hypot(p, m, h);
					e > t && (t = e);
				}
			}
		}
		return n && this.emitNanOnce(), {
			...e,
			activeVtPairs: 0,
			activeEePairs: 0,
			evaluatedContactVtPairs: 0,
			evaluatedContactEePairs: 0,
			evaluatedDatVtPairs: 0,
			evaluatedDatEePairs: 0,
			vtOverflow: 0,
			eeOverflow: 0,
			vtCapacity: 0,
			eeCapacity: 0,
			colliderCullOverflow: 0,
			activeRigidContacts: this.cpuRigidScene ? this.cpuRigidScene.activeContacts.length : 0,
			rigidContactOverflow: 0,
			rigidContactCapacity: this.cpuRigidScene ? this.cpuRigidScene.activeContacts.length : 0,
			invertedTetCount: r,
			maxSpeed: t,
			groupGradRms: this.lastCpuGradRms,
			groupLogScale: this.lastCpuLogScale,
			nanDetected: n
		};
	}
	dispose() {
		if (!this._isDisposed) {
			this._isDisposed = !0;
			for (let e of this.bodies) e.disposed = !0;
			for (let e of this.rigidBodies) e.disposed = !0;
			for (let e of this.joints) e.disposed = !0;
			for (let e of this.attachments) e.disposed = !0;
			this.bodies = [], this.rigidBodies = [], this.joints = [], this.attachments = [], this.analyticColliders = [], this.triMeshColliders.clear(), this.tmInterpScratch.clear(), this.springs = [], this.movedSpringCount = 0, this.stitches = [], this.clearPendingPatches(), this.cpuState = null, this.cpuRigidScene = null, this.gpu?.dispose(), this.ownsDevice && this.device && this.device.destroy();
		}
	}
};
async function Yn(e = {}) {
	let t = e.backend ?? "webgpu", n = e.precision ?? "fp32", r = null, i = !1, a = "fp32";
	if (t === "webgpu") {
		if (e.device) {
			r = e.device, i = !1;
			let t = r.features.has("shader-f16");
			if (n === "f16" && !t) throw new o("precision: \"f16\" requested, but the provided GPUDevice does not have the \"shader-f16\" feature enabled.");
			a = n === "f16" || n === "auto" && t ? "f16" : "fp32";
		} else {
			let e = await re(n === "f16" || n === "auto");
			if (r = e.device, i = !0, n === "f16" && !e.supportsF16) throw r.destroy(), new o("precision: \"f16\" requested, but this WebGPU adapter does not support \"shader-f16\".");
			a = n === "f16" || n === "auto" && e.supportsF16 ? "f16" : "fp32";
		}
	}
	let s = null;
	try {
		let n = e.weights ? await b(e.weights) : await w(a === "f16" ? "fp16" : "fp32");
		if (n.modelKind !== "deformable-v1") throw new o(`options.weights must be a 'deformable-v1' checkpoint (113,574 params; got modelKind='${n.modelKind}').`);
		let c = null;
		if (e.rigid) {
			let t = typeof e.rigid == "object" ? e.rigid : {};
			if (c = t.weights ? await b(t.weights) : await T(a === "f16" ? "fp16" : "fp32"), c.modelKind !== "rigid") throw new o(`rigid.weights must be a NEDW v2 'rigid' checkpoint (got modelKind='${c.modelKind}').`);
		}
		let l;
		if (e.preloadPipelines === "all") l = "all";
		else if (e.preloadPipelines) l = e.preloadPipelines;
		else {
			let t = [];
			e.contact?.selfContact !== !1 && t.push("selfContact"), e.contact?.analyticSurfaceContact === !0 && t.push("analyticSurface"), e.rigid && t.push("rigid"), l = t.length > 0 ? t : void 0;
		}
		return s = t === "webgpu" && r ? await Dn.create(r, n, a, l) : null, s && c && s.initRigidPipeline(c), new Jn(r, i, t, a, n, e, s, c);
	} catch (e) {
		throw s?.dispose(), i && r && r.destroy(), e;
	}
}
// src/core/mesh/primitives.ts
function Xn(e) {
	let t = e?.width ?? 1, n = e?.height ?? 1, r = Math.max(1, Math.floor(e?.segmentsX ?? 20)), i = Math.max(1, Math.floor(e?.segmentsY ?? 20)), [a, o, s] = e?.center ?? [
		0,
		.5,
		0
	], c = e?.orientation ?? "xz", l = e?.rotationY ?? 0, u = Math.cos(l), d = Math.sin(l), f = r + 1, p = i + 1, m = f * p, h = new Float32Array(m * 3), g = new Float32Array(m * 2);
	for (let e = 0; e < p; e++) {
		let l = e / i;
		for (let i = 0; i < f; i++) {
			let p = i / r, m = e * f + i, _ = (p - .5) * t, v = c === "xy" ? (.5 - l) * n : 0, y = c === "xz" ? (l - .5) * n : 0, b = _ * u + y * d, x = -_ * d + y * u;
			h[m * 3] = a + b, h[m * 3 + 1] = o + v, h[m * 3 + 2] = s + x, g[m * 2] = p, g[m * 2 + 1] = 1 - l;
		}
	}
	let _ = r * i * 2, v = new Uint32Array(_ * 3), y = 0;
	for (let e = 0; e < i; e++) for (let t = 0; t < r; t++) {
		let n = e * f + t, r = n + 1, i = n + f, a = i + 1;
		(t + e) % 2 == 0 ? (v[y++] = n, v[y++] = i, v[y++] = a, v[y++] = n, v[y++] = a, v[y++] = r) : (v[y++] = n, v[y++] = i, v[y++] = r, v[y++] = r, v[y++] = i, v[y++] = a);
	}
	return {
		positions: h,
		triangles: v,
		uvs: g,
		vertexCount: m,
		triangleCount: _
	};
}
function Zn(e) {
	let [t, n, r] = e?.size ?? [
		.3,
		.3,
		.3
	], [i, a, o] = e?.cells ?? [
		4,
		4,
		4
	], [s, c, l] = e?.center ?? [
		0,
		.5,
		0
	], u = i + 1, d = a + 1, f = o + 1, p = u * d * f, m = new Float32Array(p * 3), h = (e, t, n) => (e * d + t) * f + n;
	for (let e = 0; e < u; e++) {
		let u = s + (e / i - .5) * t;
		for (let t = 0; t < d; t++) {
			let i = c + (t / a - .5) * n;
			for (let n = 0; n < f; n++) {
				let a = l + (n / o - .5) * r, s = h(e, t, n);
				m[s * 3] = u, m[s * 3 + 1] = i, m[s * 3 + 2] = a;
			}
		}
	}
	let g = [
		[
			0,
			1,
			2
		],
		[
			0,
			2,
			1
		],
		[
			1,
			0,
			2
		],
		[
			1,
			2,
			0
		],
		[
			2,
			0,
			1
		],
		[
			2,
			1,
			0
		]
	], _ = i * a * o * 6, v = new Uint32Array(_ * 4), y = 0;
	for (let e = 0; e < i; e++) for (let t = 0; t < a; t++) for (let n = 0; n < o; n++) for (let r of g) {
		let i = [
			e,
			t,
			n
		], a = h(i[0], i[1], i[2]);
		i[r[0]]++;
		let o = h(i[0], i[1], i[2]);
		i[r[1]]++;
		let s = h(i[0], i[1], i[2]);
		i[r[2]]++;
		let c = h(i[0], i[1], i[2]), l = m[o * 3] - m[a * 3], u = m[o * 3 + 1] - m[a * 3 + 1], d = m[o * 3 + 2] - m[a * 3 + 2], f = m[s * 3] - m[a * 3], p = m[s * 3 + 1] - m[a * 3 + 1], g = m[s * 3 + 2] - m[a * 3 + 2], _ = m[c * 3] - m[a * 3], b = m[c * 3 + 1] - m[a * 3 + 1], x = m[c * 3 + 2] - m[a * 3 + 2];
		l * (p * x - g * b) + u * (g * _ - f * x) + d * (f * b - p * _) >= 0 ? (v[y++] = a, v[y++] = o, v[y++] = s, v[y++] = c) : (v[y++] = a, v[y++] = s, v[y++] = o, v[y++] = c);
	}
	return {
		positions: m,
		tetrahedra: v,
		vertexCount: p,
		tetCount: _
	};
}
function Qn(e) {
	let t = e?.radius ?? .15, n = Math.max(2, Math.floor(e?.resolution ?? 6)), [r, i, a] = e?.center ?? [
		0,
		.5,
		0
	], o = Zn({
		size: [
			2,
			2,
			2
		],
		cells: [
			n,
			n,
			n
		],
		center: [
			0,
			0,
			0
		]
	}), s = new Float32Array(o.vertexCount * 3);
	for (let e = 0; e < o.vertexCount; e++) {
		let n = o.positions[e * 3], c = o.positions[e * 3 + 1], l = o.positions[e * 3 + 2], u = n * n, d = c * c, f = l * l, p = n * Math.sqrt(Math.max(0, 1 - d * .5 - f * .5 + d * f / 3)), m = c * Math.sqrt(Math.max(0, 1 - f * .5 - u * .5 + f * u / 3)), h = l * Math.sqrt(Math.max(0, 1 - u * .5 - d * .5 + u * d / 3));
		s[e * 3] = r + p * t, s[e * 3 + 1] = i + m * t, s[e * 3 + 2] = a + h * t;
	}
	let c = new Uint32Array(o.tetrahedra);
	for (let e = 0; e < o.tetCount; e++) {
		let t = c[e * 4], n = c[e * 4 + 1], r = c[e * 4 + 2], i = c[e * 4 + 3], a = s[n * 3] - s[t * 3], o = s[n * 3 + 1] - s[t * 3 + 1], l = s[n * 3 + 2] - s[t * 3 + 2], u = s[r * 3] - s[t * 3], d = s[r * 3 + 1] - s[t * 3 + 1], f = s[r * 3 + 2] - s[t * 3 + 2], p = s[i * 3] - s[t * 3], m = s[i * 3 + 1] - s[t * 3 + 1], h = s[i * 3 + 2] - s[t * 3 + 2];
		a * (d * h - f * m) + o * (f * p - u * h) + l * (u * m - d * p) < 0 && (c[e * 4 + 1] = r, c[e * 4 + 2] = n);
	}
	return {
		positions: s,
		tetrahedra: c,
		vertexCount: o.vertexCount,
		tetCount: o.tetCount
	};
}
// src/core/mesh/embedding.ts
function $n(e, t, n = 1e-5) {
	let r = e.length / 3, i = n > 0 ? n : 1e-6, a = i * i, o = /* @__PURE__ */ new Map(), s = [], c = new Uint32Array(r);
	for (let t = 0; t < r; t++) {
		let n = e[t * 3], r = e[t * 3 + 1], l = e[t * 3 + 2], u = Math.floor(n / i), d = Math.floor(r / i), f = Math.floor(l / i), p = 1e400;
		for (let e = -1; e <= 1; e++) for (let t = -1; t <= 1; t++) for (let i = -1; i <= 1; i++) {
			let c = o.get(`${u + i},${d + t},${f + e}`);
			if (c) for (let e of c) {
				if (e >= p) break;
				let t = e * 3, i = n - s[t], o = r - s[t + 1], c = l - s[t + 2];
				if (i * i + o * o + c * c <= a) {
					p = e;
					break;
				}
			}
		}
		if (p === 1e400) {
			p = s.length / 3;
			let e = `${u},${d},${f}`, t = o.get(e);
			t ? t.push(p) : o.set(e, [p]), s.push(n, r, l);
		}
		c[t] = p;
	}
	let l = [];
	for (let e = 0; e < t.length; e += 3) {
		let n = c[t[e]], r = c[t[e + 1]], i = c[t[e + 2]];
		n !== r && r !== i && i !== n && l.push(n, r, i);
	}
	let u = s.length / 3;
	return {
		simPositions: new Float32Array(s),
		simTriangles: new Uint32Array(l),
		renderToSim: c,
		simVertexCount: u,
		removedDuplicates: r - u
	};
}
function er(e, t, n, r, i, a, o) {
	return L(e[t], e[t + 1], e[t + 2], e[n], e[n + 1], e[n + 2], e[r], e[r + 1], e[r + 2], i, a, o).d2;
}
function tr(e, t, n) {
	let r = e.length / 3, i = n.length / 4, a = new Float32Array(i * 3), o = new Float32Array(i * 3), s = new Float64Array(i * 9), c = new Float64Array(i * 3);
	for (let e = 0; e < i; e++) {
		let r = n[e * 4], i = n[e * 4 + 1], l = n[e * 4 + 2], u = n[e * 4 + 3], d = t[r * 3], f = t[r * 3 + 1], p = t[r * 3 + 2], m = t[i * 3], h = t[i * 3 + 1], g = t[i * 3 + 2], _ = t[l * 3], v = t[l * 3 + 1], y = t[l * 3 + 2], b = t[u * 3], x = t[u * 3 + 1], S = t[u * 3 + 2];
		a[e * 3] = Math.min(d, m, _, b), a[e * 3 + 1] = Math.min(f, h, v, x), a[e * 3 + 2] = Math.min(p, g, y, S), o[e * 3] = Math.max(d, m, _, b), o[e * 3 + 1] = Math.max(f, h, v, x), o[e * 3 + 2] = Math.max(p, g, y, S), c[e * 3] = d, c[e * 3 + 1] = f, c[e * 3 + 2] = p;
		let C = m - d, w = _ - d, T = b - d, E = h - f, D = v - f, O = x - f, k = g - p, A = y - p, j = S - p, M = D * j - O * A, N = -(E * j - O * k), P = E * A - D * k, F = C * M + w * N + T * P, I = F === 0 ? 0 : 1 / F, L = -(w * j - T * A), R = C * j - T * k, z = -(C * A - w * k), B = w * O - T * D, V = -(C * O - T * E), H = C * D - w * E, U = e * 9;
		s[U] = M * I, s[U + 1] = L * I, s[U + 2] = B * I, s[U + 3] = N * I, s[U + 4] = R * I, s[U + 5] = V * I, s[U + 6] = P * I, s[U + 7] = z * I, s[U + 8] = H * I;
	}
	let l = new Uint32Array(r), u = new Float32Array(r * 4), d = 0;
	for (let f = 0; f < r; f++) {
		let r = e[f * 3], p = e[f * 3 + 1], m = e[f * 3 + 2], h = 0, g = !1, _ = 1, v = 0, y = 0, b = 0;
		for (let e = 0; e < i; e++) {
			let t = 1e-4;
			if (r < a[e * 3] - t || r > o[e * 3] + t || p < a[e * 3 + 1] - t || p > o[e * 3 + 1] + t || m < a[e * 3 + 2] - t || m > o[e * 3 + 2] + t) continue;
			let n = r - c[e * 3], i = p - c[e * 3 + 1], l = m - c[e * 3 + 2], u = e * 9, d = s[u] * n + s[u + 1] * i + s[u + 2] * l, f = s[u + 3] * n + s[u + 4] * i + s[u + 5] * l, x = s[u + 6] * n + s[u + 7] * i + s[u + 8] * l, S = 1 - d - f - x;
			if (Math.min(S, d, f, x) >= -1e-6) {
				h = e, g = !0, _ = S, v = d, y = f, b = x;
				break;
			}
		}
		if (!g) {
			let e = 1e400;
			for (let s = 0; s < i; s++) {
				let i = Math.max(0, a[s * 3] - r, r - o[s * 3]), c = Math.max(0, a[s * 3 + 1] - p, p - o[s * 3 + 1]), l = Math.max(0, a[s * 3 + 2] - m, m - o[s * 3 + 2]);
				if (i * i + c * c + l * l >= e) continue;
				let u = n[s * 4] * 3, d = n[s * 4 + 1] * 3, f = n[s * 4 + 2] * 3, g = n[s * 4 + 3] * 3, _ = Math.min(er(t, u, d, f, r, p, m), er(t, u, d, g, r, p, m), er(t, u, f, g, r, p, m), er(t, d, f, g, r, p, m));
				_ < e && (e = _, h = s);
			}
			let l = r - c[h * 3], u = p - c[h * 3 + 1], f = m - c[h * 3 + 2], g = h * 9;
			v = s[g] * l + s[g + 1] * u + s[g + 2] * f, y = s[g + 3] * l + s[g + 4] * u + s[g + 5] * f, b = s[g + 6] * l + s[g + 7] * u + s[g + 8] * f, _ = 1 - v - y - b, d++;
		}
		l[f] = h, u[f * 4] = _, u[f * 4 + 1] = v, u[f * 4 + 2] = y, u[f * 4 + 3] = b;
	}
	return {
		tetIds: l,
		weights: u,
		exteriorCount: d
	};
}
function nr(e, t, n, r) {
	let i = Math.hypot(e, t, n);
	return i > 1e-12 ? [
		e / i,
		t / i,
		n / i
	] : [
		r[0],
		r[1],
		r[2]
	];
}
function rr(e) {
	return Math.abs(e[0]) < .9 ? nr(0, e[2], -e[1], [
		1,
		0,
		0
	]) : nr(-e[2], 0, e[0], [
		1,
		0,
		0
	]);
}
function ir(e, t, n, r) {
	let i = r[1] * n - r[2] * t, a = r[2] * e - r[0] * n, o = r[0] * t - r[1] * e, s = a * r[2] - o * r[1], c = o * r[0] - i * r[2], l = i * r[1] - a * r[0], u = Math.hypot(s, c, l);
	return u > Math.max(1e-12, 4 * 2 ** -52 * Math.hypot(e, t, n)) ? [
		s / u,
		c / u,
		l / u
	] : rr(r);
}
function ar(e, t, n, r, i) {
	let a = tr(new Float32Array([
		e[0],
		e[1],
		e[2]
	]), n, r), o = a.tetIds[0], s = r[o * 4], c = r[o * 4 + 1], l = r[o * 4 + 2], u = r[o * 4 + 3], d = n[s * 3], f = n[s * 3 + 1], p = n[s * 3 + 2], m = n[c * 3] - d, h = n[c * 3 + 1] - f, g = n[c * 3 + 2] - p, _ = n[l * 3] - d, v = n[l * 3 + 1] - f, y = n[l * 3 + 2] - p, b = n[u * 3] - d, x = n[u * 3 + 1] - f, S = n[u * 3 + 2] - p, C = v * S - y * x, w = y * b - _ * S, T = _ * x - v * b, E = x * g - S * h, D = S * m - b * g, O = b * h - x * m, k = h * y - g * v, A = g * _ - m * y, j = m * v - h * _, M = m * C + h * w + g * T, N = Math.abs(M) > 1e-20 ? 1 / M : 0, P = new Float32Array([
		C * N,
		w * N,
		T * N,
		E * N,
		D * N,
		O * N,
		k * N,
		A * N,
		j * N
	]), F = nr(t[0], t[1], t[2], [
		0,
		1,
		0
	]), I = i ? ir(i[0], i[1], i[2], F) : rr(F);
	return {
		kind: "tet",
		vertices: [
			s,
			c,
			l,
			u
		],
		weights: [
			a.weights[0],
			a.weights[1],
			a.weights[2],
			a.weights[3]
		],
		restNormal: F,
		restTangent: I,
		restDmInv: P
	};
}
function or(e, t, n, r, i, a) {
	let o = r + i + a, s = o > 1e-12 ? 1 / o : 1 / 3;
	return {
		kind: "triangle",
		vertices: [
			e,
			t,
			n
		],
		weights: [
			r * s,
			i * s,
			a * s
		],
		restNormal: [
			0,
			1,
			0
		],
		restTangent: [
			1,
			0,
			0
		]
	};
}
function sr(e, t, n) {
	let r = n ?? {
		position: [
			0,
			0,
			0
		],
		normal: [
			0,
			1,
			0
		],
		tangent: [
			1,
			0,
			0
		],
		bitangent: [
			0,
			0,
			1
		]
	};
	if (e.kind === "triangle") {
		let n = e.vertices[0] * 3, i = e.vertices[1] * 3, a = e.vertices[2] * 3, o = e.weights[0], s = e.weights[1], c = e.weights[2], l = t[n], u = t[n + 1], d = t[n + 2], f = t[i], p = t[i + 1], m = t[i + 2], h = t[a], g = t[a + 1], _ = t[a + 2];
		r.position[0] = o * l + s * f + c * h, r.position[1] = o * u + s * p + c * g, r.position[2] = o * d + s * m + c * _;
		let v = f - l, y = p - u, b = m - d, x = h - l, S = g - u, C = _ - d, w = nr(y * C - b * S, b * x - v * C, v * S - y * x, [
			0,
			1,
			0
		]), T = ir(v, y, b, w), E = nr(w[1] * T[2] - w[2] * T[1], w[2] * T[0] - w[0] * T[2], w[0] * T[1] - w[1] * T[0], [
			0,
			0,
			1
		]);
		return r.normal[0] = w[0], r.normal[1] = w[1], r.normal[2] = w[2], r.tangent[0] = T[0], r.tangent[1] = T[1], r.tangent[2] = T[2], r.bitangent[0] = E[0], r.bitangent[1] = E[1], r.bitangent[2] = E[2], r;
	}
	let i = e.vertices[0] * 3, a = e.vertices[1] * 3, o = e.vertices[2] * 3, s = e.vertices[3] * 3, c = e.weights[0], l = e.weights[1], u = e.weights[2], d = e.weights[3], f = t[i], p = t[i + 1], m = t[i + 2], h = t[a], g = t[a + 1], _ = t[a + 2], v = t[o], y = t[o + 1], b = t[o + 2], x = t[s], S = t[s + 1], C = t[s + 2];
	r.position[0] = c * f + l * h + u * v + d * x, r.position[1] = c * p + l * g + u * y + d * S, r.position[2] = c * m + l * _ + u * b + d * C;
	let w = e.restDmInv, T = h - f, E = g - p, D = _ - m, O = v - f, k = y - p, A = b - m, j = x - f, M = S - p, N = C - m, P = T * w[0] + O * w[3] + j * w[6], F = E * w[0] + k * w[3] + M * w[6], I = D * w[0] + A * w[3] + N * w[6], L = T * w[1] + O * w[4] + j * w[7], R = E * w[1] + k * w[4] + M * w[7], z = D * w[1] + A * w[4] + N * w[7], B = T * w[2] + O * w[5] + j * w[8], V = E * w[2] + k * w[5] + M * w[8], H = D * w[2] + A * w[5] + N * w[8], U = R * H - z * V, ee = z * B - L * H, W = L * V - R * B, te = V * I - H * F, ne = H * P - B * I, re = B * F - V * P, ie = F * z - I * R, G = I * L - P * z, K = P * R - F * L, q = e.restNormal, J = nr(U * q[0] + te * q[1] + ie * q[2], ee * q[0] + ne * q[1] + G * q[2], W * q[0] + re * q[1] + K * q[2], [
		q[0],
		q[1],
		q[2]
	]), ae = e.restTangent, oe = ir(P * ae[0] + L * ae[1] + B * ae[2], F * ae[0] + R * ae[1] + V * ae[2], I * ae[0] + z * ae[1] + H * ae[2], J), se = nr(J[1] * oe[2] - J[2] * oe[1], J[2] * oe[0] - J[0] * oe[2], J[0] * oe[1] - J[1] * oe[0], [
		0,
		0,
		1
	]);
	return r.normal[0] = J[0], r.normal[1] = J[1], r.normal[2] = J[2], r.tangent[0] = oe[0], r.tangent[1] = oe[1], r.tangent[2] = oe[2], r.bitangent[0] = se[0], r.bitangent[1] = se[1], r.bitangent[2] = se[2], r;
}
export { C as ClothPresets, o as ConfigValidationError, S as DeviceLostError, n as MeshValidationError, v as NEDO_DEFORMABLE_LOCAL_PARAM_COUNT, m as NEDO_DEPTH, d as NEDO_PARAM_COUNT, a as NEDO_RIGID_DEPTH, h as NEDO_RIGID_HISTORY_WINDOW, _ as NEDO_RIGID_INPUT_SIZE, s as NEDO_RIGID_PARAM_COUNT, f as NEDO_RIGID_SCALE_SIZE, y as NEDO_RIGID_VECTOR_SIZE, c as NEDO_RIGID_WIDTH, l as NEDO_WIDTH, e as NedoError, Jn as NedoWorld, g as RIGID_WEIGHT_OFFSETS, x as SoftBodyPresets, p as WEIGHT_OFFSETS, r as WebGPUUnavailableError, t as WeightsFormatError, U as buildClothTopology, ee as buildMeshGraphCSR, q as buildTetTopology, tr as computeBarycentricEmbedding, u as computeNedoWeightOffsets, Xn as createClothGrid, or as createClothSurfaceSocket, Zn as createTetBox, Qn as createTetSphere, ar as createTetSurfaceSocket, Yn as createWorld, i as parseNedoWeights, H as probeCapabilities, b as resolveWeights, sr as sampleSurfaceSocket, W as validateClothMesh, ce as validateTetMesh, $n as weldSurfaceMesh };

//# sourceMappingURL=index.js.map