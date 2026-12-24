// The hallway: push the piece at the door, tip it, see the centimetres.
import gsap from "gsap";
import { makeScene } from "./scene.js";
import { WAYS, spare, DOOR_H, fits } from "./fit.js";
const $ = (s) => document.querySelector(s), CUSH = { mira: "#d9b06a", golu: "#d9b98a", tara: "#d8bd98", chhoti: "#dcc39a", gol: "#c79a63" };
export function hall({ filming, calm, onChange, onClose, onAdd }) {
  const S = { W: 85, T: DOOR_H, way: 0, y: -1.09, yaw: 0, lean: 0, lift: 0, turn: 1, k: 0, inside: false, busy: false, hot: 0, dirty: true }; let it = null, fab = "#b5512d", open = false, scene, ready, back;
  const gapOf = (i) => spare(it, i, S.W, S.T);
  function verdict() {
    const w = WAYS[S.way], gap = gapOf(S.way), n = Math.abs(gap);
    if (gap < 0) { const f = fits(it, S.W, S.T); return { c: "no", big: `${n} cm too big`, why: f.ok ? `Stuck like this. Try it ${WAYS[f.way].name}.` : `No way round fits a ${S.W} cm door.` }; }
    return { c: gap < 3 ? "tight" : "yes", big: `${n} cm to spare`, why: gap < 3 ? "Tight. Measure your door again." : `It goes in ${w.name}.` };
  }
  const TONE = { no: ["#c9281a", "#fff"], tight: ["#ffb01f", "#15130f"], yes: ["#137a45", "#fff"] };
  function nextWay() { const l = [0, 1]; if (gapOf(0) < 0 && gapOf(1) < 0) for (const i of [2, 3]) if (gapOf(i) >= 0) l.push(i); if (S.way > 1 && !l.includes(S.way)) l.push(S.way); return l[(l.indexOf(S.way) + 1) % l.length]; }
  function words() { const v = verdict(), st = $("#fit").style; S.dirty = true; st.setProperty("--v", TONE[v.c][0]); st.setProperty("--on", TONE[v.c][1]); $("#big").textContent = v.big; $("#why").textContent = v.why; $("#tip").textContent = WAYS[nextWay()].go; $("#push").textContent = S.inside ? "Try again" : "Push"; $("#tip").hidden = S.inside; }
  /* ---- turning and placing the piece ---- */
  const q = (axis, a) => { const s = Math.sin(a / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(a / 2)]; };
  const qm = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
  const slerp = (a, b, t) => { let d = a.reduce((s, v, i) => s + v * b[i], 0); if (d < 0) { b = b.map((v) => -v); d = -d; } if (d > 0.9995) return a.map((v, i) => v + (b[i] - v) * t); const o = Math.acos(d), s = Math.sin(o); return a.map((v, i) => (Math.sin((1 - t) * o) * v + Math.sin(t * o) * b[i]) / s); };
  const R90 = Math.PI / 2, POSE = [q([0, 1, 0], 0), q([0, 1, 0], -R90), q([1, 0, 0], R90)]; POSE[3] = qm(q([0, 0, 1], R90), POSE[2]);
  const from = { a: POSE[0], b: POSE[0] }; let land; const stop = () => -0.045 - it[WAYS[S.way].along] / 200;
  function pose() {
    const D = it.D / 100, L = it.L / 100, H = it.H / 100, [x, y, z, w] = qm(q([0, 0, 1], S.yaw), qm(q([0, 1, 0], S.lean), slerp(from.a, from.b, S.turn)));
    const m = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
    const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const a of [-D / 2, D / 2]) for (const b of [-L / 2, L / 2]) for (const c of [0, H]) for (let i = 0; i < 3; i++) { const v = m[i] * a + m[3 + i] * b + m[6 + i] * c; lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }
    const t = [-(lo[0] + hi[0]) / 2, S.y - (lo[1] + hi[1]) / 2, S.lift - lo[2]], T = [0, 1, 2].map((i) => -(m[i * 3] * t[0] + m[i * 3 + 1] * t[1] + m[i * 3 + 2] * t[2]));
    return { M: [m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, ...t, 1], iM: [m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, ...T, 1], size: [D, L, H], box: [lo.map((v, i) => v + t[i]), hi.map((v, i) => v + t[i])] };
  }
  const mark = () => (S.dirty = true), tw = (v, o) => gsap.to(S, { ...v, ...o, duration: calm ? 0 : o.duration, onUpdate: mark });
  function turnTo(i, T = 0.42) { if (i === S.way || S.inside) return; from.a = slerp(from.a, from.b, S.turn); from.b = POSE[i]; S.turn = 0; S.way = i; land?.kill(); if (calm) words(); else land = gsap.delayedCall(T * 0.85, words); gsap.killTweensOf(S, "turn,lift,y"); tw({ turn: 1 }, { duration: T, ease: "power2.inOut" }); if (!calm) gsap.to(S, { keyframes: [{ lift: 0.09, duration: T * 0.5, ease: "power2.out" }, { lift: 0, duration: T * 0.5, ease: "power2.in" }, { lift: 0.018, duration: 0.07 }, { lift: 0, duration: 0.09 }], onUpdate: mark }); S.hot = 0; tw({ y: Math.min(S.y, stop()) }, { duration: T, ease: "power2.out" }); }
  function bump(f = 1) { gsap.killTweensOf(S, "y,yaw,lean,hot"); S.y = stop(); mark(); gsap.fromTo(S, { hot: 1 }, { hot: 0.55, duration: 0.6, onUpdate: mark }); if (calm) return; gsap.to(S, { keyframes: [{ y: stop() - 0.1 * f, duration: 0.11, ease: "power2.out" }, { y: stop(), duration: 0.24, ease: "power2.in" }], onUpdate: mark }); gsap.to(S, { keyframes: [{ yaw: 0.05 * f, lean: 0.03 * f, duration: 0.08 }, { yaw: -0.035 * f, lean: -0.02 * f, duration: 0.12 }, { yaw: 0.018 * f, lean: 0.008 * f, duration: 0.13 }, { yaw: 0, lean: 0, duration: 0.16 }], onUpdate: mark }); gsap.fromTo("#big", { x: 0 }, { keyframes: { x: [-9, 8, -6, 4, 0] }, duration: 0.38, ease: "none" }); }
  const REST = 3.72;
  function enter(T = 1.9) { S.busy = true; S.inside = true; words(); gsap.killTweensOf(S); S.hot = 0; from.a = slerp(from.a, from.b, S.turn); from.b = POSE[0]; S.turn = 0; const d = calm ? 0 : T;
    gsap.timeline({ onUpdate: mark, onComplete: () => { S.busy = false; mark(); if (!filming && open) result(); } }).to(S, { y: 2.1, duration: d * 0.45, ease: "power1.in" }, 0).to(S, { y: REST, duration: d * 0.38, ease: "power2.out" }, d * 0.45).to(S, { k: 1, duration: d * 0.72, ease: "power2.inOut" }, d * 0.12).to(S, { turn: 1, yaw: -R90, duration: d * 0.36, ease: "power2.inOut" }, d * 0.44).to(S, { lift: 0.24, duration: d * 0.18, ease: "power2.out" }, d * 0.44).to(S, { lift: 0, duration: d * 0.18, ease: "power2.in" }, d * 0.62).to(S, { lift: 0.05, duration: d * 0.07, ease: "power2.out" }, d * 0.8).to(S, { lift: 0, duration: d * 0.07, ease: "power2.in" }, d * 0.87); }
  function reset() { gsap.killTweensOf(S); Object.assign(S, { inside: false, busy: false, way: 0, yaw: 0, lean: 0, lift: 0, turn: 1, k: 0, hot: 0 }); from.a = from.b = POSE[0]; S.y = stop() - 0.02; sheet(false); words(); }
  function push() { if (S.busy) return; if (S.inside) return reset(); if (gapOf(S.way) < 0) { gsap.killTweensOf(S, "y"); if (S.y > stop() - 0.03 || calm) bump(); else gsap.to(S, { y: stop(), duration: 0.2, ease: "power2.in", onUpdate: mark, onComplete: () => bump() }); } else enter(); }
  const sheet = (on) => { $("#fits").classList.toggle("on", on); $("#fits").inert = !on; };
  let sold = false; function result() { const g = gapOf(S.way); $("#fBig").textContent = g < 3 ? "It just fits" : "Yes, it fits"; $("#fWhy").textContent = `${it.name}, ${WAYS[S.way].name}, ${g} cm to spare.`; $("#fAdd").textContent = sold ? "Sold out for now" : "Add to basket"; $("#fAdd").disabled = sold; sheet(true); if (!filming) $("#fAdd").focus({ preventScroll: true }); }
  $("#tip").onclick = () => turnTo(nextWay()); $("#push").onclick = push; $("#again").onclick = onChange; $("#fX").onclick = $("#fMore").onclick = () => api.close(); $("#fAdd").onclick = () => onAdd(gapOf(S.way)); addEventListener("keydown", (e) => e.key === "Escape" && open && !document.querySelector("dialog[open]") && api.close());
  /* drag towards the door to push, flick up to tip */
  let drag = null; const cv = $("#gl");
  cv.onpointerdown = (e) => { if (S.busy || S.inside) return; cv.setPointerCapture(e.pointerId); drag = { y0: e.clientY, t0: e.timeStamp, s: S.y, hit: false }; };
  cv.onpointermove = (e) => { if (!drag || S.busy || e.timeStamp - drag.t0 < 180) return; const y = drag.s + ((drag.y0 - e.clientY) / cv.clientHeight) * 5; if (gapOf(S.way) < 0 && y > stop()) { if (!drag.hit) { drag.hit = true; bump(); } } else if (y > stop() + 0.25) { drag = null; enter(1.6); } else if (!drag.hit) { S.y = Math.max(stop() - 0.7, y); mark(); } };
  cv.onpointerup = cv.onpointercancel = (e) => { if (!drag) return; const dy = drag.y0 - e.clientY, quick = e.timeStamp - drag.t0 < 450 && Math.abs(dy) > 34; drag = null; if (quick) turnTo(dy > 0 ? (S.way === 0 ? nextWay() : S.way) : 0); }; cv.onlostpointercapture = () => (drag = null);
  /* ---- drawing ---- */
  const NS = "http://www.w3.org/2000/svg", el = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; }, L = {};
  for (const id of ["door", "piece"]) { L[id] = { l: el("line", {}), a: el("line", {}), b: el("line", {}), r: el("rect", { rx: 10, height: 46, width: 150 }), t: el("text", {}) }; $("#lines").append(...Object.values(L[id])); }
  function measure(id, p0, p1, text, color, ink, on) { const o = L[id], a = scene.at(p0), b = scene.at(p1); for (const e of Object.values(o)) e.style.display = on && a[2] && b[2] ? "" : "none"; if (!on) return; const set = (e, v) => { for (const k in v) e.setAttribute(k, v[k]); }, dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy), ux = (-dy / n) * 8, uy = (dx / n) * 8, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, w = 40 + text.length * 14; set(o.l, { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: color }); set(o.a, { x1: a[0] - ux, y1: a[1] - uy, x2: a[0] + ux, y2: a[1] + uy, stroke: color }); set(o.b, { x1: b[0] - ux, y1: b[1] - uy, x2: b[0] + ux, y2: b[1] + uy, stroke: color }); set(o.r, { x: mx - w / 2, y: my - 23, width: w, fill: color }); set(o.t, { x: mx, y: my + 1, fill: ink }); o.t.textContent = text; }
  function draw(t = 0) { if (!scene || !open || !S.dirty) return; S.dirty = false; const w = WAYS[S.way], P = pose(), c = verdict().c; scene.draw({ k: S.k, model: it.id, ...P, door: [S.W / 100, S.T / 100], clash: [S.W / 100, it[w.across] / 100, it[w.up] / 100], hot: S.hot, time: t, fab, cus: CUSH[it.id] }); const on = S.k < 0.02 && !S.inside, z = Math.min(1.72, P.box[1][2] + 0.32), top = P.box[1][2] * 0.78; measure("door", [-S.W / 200, -0.03, z], [S.W / 200, -0.03, z], `Door ${S.W}`, "#ffcb1f", "#15130f", on); measure("piece", [P.box[0][0], P.box[0][1], top], [P.box[1][0], P.box[0][1], top], `${it.name} ${it[w.across]}`, TONE[c][0], TONE[c][1], on && S.turn > 0.8); }
  const fitIt = () => { if (scene && open) { scene.resize(Math.min(devicePixelRatio, 3)); S.dirty = true; draw(); } }; new ResizeObserver(fitIt).observe(cv); if (!filming) gsap.ticker.add((t) => draw(t));
  const api = {
    S, turnTo, push, enter, bump, reset, result, sheet, draw: (t) => { S.dirty = true; draw(t); }, stop,
    async open(i, colour, W, soldOut) {
      if (!open && !filming) history.pushState({ door: 1 }, ""); it = i; fab = colour; S.W = W; sold = soldOut; back = document.activeElement; open = S.open = true; $("#fit").hidden = false; document.body.classList.add("lock"); reset(); S.y = stop() - 0.4;
      ready ??= makeScene(cv).catch((e) => (console.error(e), null)); scene = await ready; if (!scene) { $("#note").textContent = "This browser can't show the hallway, but the answer above still works."; return; }
      await scene.load(i.id); if (!open) return; fitIt(); if (!filming) { $("#push").focus({ preventScroll: true }); gsap.delayedCall(calm ? 0 : 0.6, () => open && push()); }
    },
    close(quiet) { if (!open) return; open = S.open = false; if (!filming && !quiet && history.state?.door) history.back(); gsap.killTweensOf(S); $("#fit").hidden = true; document.body.classList.remove("lock"); sheet(false); if (!quiet) { onClose(); back?.isConnected && back.focus?.({ preventScroll: true }); } },
  }; return api;
}
