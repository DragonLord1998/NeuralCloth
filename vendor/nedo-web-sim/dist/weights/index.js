import { _ as e } from "../chunks/weights-DTLJQGv8.js";
// src/weights/index.ts
var t = new URL(new URL("../assets/nedo-2026-12-08.fp32-C5nn-0tu.nedw", import.meta.url).href, "" + import.meta.url), n = new URL(new URL("../assets/nedo-2026-12-08.fp16-Blg6lZBu.nedw", import.meta.url).href, "" + import.meta.url), r = new URL(new URL("../assets/nedo-2026-12-05.fp32-DR0N67Dr.nedw", import.meta.url).href, "" + import.meta.url), i = new URL(new URL("../assets/nedo-2026-12-05.fp16-Co-Q5lHD.nedw", import.meta.url).href, "" + import.meta.url), a = r, o = i, s = new URL(new URL("../assets/nedo-rigid-pr8.fp32-jYntZaE_.nedw", import.meta.url).href, "" + import.meta.url), c = new URL(new URL("../assets/nedo-rigid-pr8.fp16-C_D22oRg.nedw", import.meta.url).href, "" + import.meta.url), l = new URL(new URL("../assets/nedo-deformable-local-pr8.fp32-O_N1iOsW.nedw", import.meta.url).href, "" + import.meta.url), u = new URL(new URL("../assets/nedo-deformable-local-pr8.fp16-DcbfMebG.nedw", import.meta.url).href, "" + import.meta.url), d = null, f = null, p = null, m = null, h = null, g = null, _ = null, v = null;
async function y(e) {
	if (e.protocol === "file:") {
		let t = await (await import(
			/* @vite-ignore */
			"node:fs/promises"
)).readFile(e);
		return t.buffer.slice(t.byteOffset, t.byteOffset + t.byteLength);
	}
	let t = await fetch(e);
	if (!t.ok) throw Error(`Failed to fetch bundled NeDO weights (${e.href}): HTTP ${t.status}`);
	return t.arrayBuffer();
}
function b(r = "fp32") {
	return r === "fp16" ? (f ||= y(n).then((t) => e(t)), f) : (d ||= y(t).then((t) => e(t)), d);
}
function x(t = "fp32") {
	return t === "fp16" ? (m ||= y(i).then((t) => e(t)), m) : (p ||= y(r).then((t) => e(t)), p);
}
function S(e = "fp32") {
	return x(e);
}
function C(t = "fp32") {
	return t === "fp16" ? (g ||= y(c).then((t) => e(t)), g) : (h ||= y(s).then((t) => e(t)), h);
}
function w(t = "fp32") {
	return t === "fp16" ? (v ||= y(u).then((t) => e(t)), v) : (_ ||= y(l).then((t) => e(t)), _);
}
export { o as DEFAULT_WEIGHTS_FP16_URL, a as DEFAULT_WEIGHTS_FP32_URL, u as LOCAL_DEFORMABLE_WEIGHTS_FP16_URL, l as LOCAL_DEFORMABLE_WEIGHTS_FP32_URL, c as RIGID_WEIGHTS_FP16_URL, s as RIGID_WEIGHTS_FP32_URL, i as WEIGHTS_2026_12_05_FP16_URL, r as WEIGHTS_2026_12_05_FP32_URL, n as WEIGHTS_2026_12_08_FP16_URL, t as WEIGHTS_2026_12_08_FP32_URL, S as loadDefaultWeights, w as loadLocalDeformableWeights, C as loadRigidWeights, x as loadWeights20261205, b as loadWeights20261208 };

//# sourceMappingURL=index.js.map