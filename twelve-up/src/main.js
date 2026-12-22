import "./style.css";
import gsap from "gsap";
import { calm, filming, run } from "./clock.js";
import { makeStage, mobile } from "./stage.js";
import { build, DOOR, TABLES, TOP_Y } from "./world.js";
import * as THREE from "three";

const $ = (s) => document.querySelector(s), V = (...a) => new THREE.Vector3(...a);
const NOTES = {
  1: ["Back row", "You can see everyone. They can see you."], 3: ["By the olive tree", "Sheltered from the wind. Good for a long dinner."],
  4: ["Quiet side", "Off to the left, with the sunset ahead."], 6: ["Open side", "Room to stretch out, city on your right."],
  7: ["Toilet view", "You will meet everyone tonight. Twice."], 8: ["Middle of it all", "Under the lights, with the skyline over the front row."],
  11: ["Front row, centre", "The river, straight ahead."], 12: ["Skyline view", "The corner. Nothing between you and the city."],
};
await Promise.all([document.fonts.load("300px Limelight", "0123456789TOILETS"), document.fonts.ready]);
const stage = makeStage($("#gl"), { room: "#55494a", fov: 50, boxes: [["#ffb27c", 5, 16, 3, [2, 1.5, -10]], ["#ff8d6e", 1.6, 16, 6, [0, 6, -9]], ["#5f98a6", 1.3, 16, 14, [0, 11, 2]], ["#ffcf94", 2, 5, 2, [-6, 3, 6]]] });
let world, sel = null;
if (stage) {
  const { scene, key, rim, fill, renderer } = stage;
  world = build(scene); renderer.toneMappingExposure = 1.12;
  key.color.set("#ff9d66"); key.intensity = 2.1; key.position.set(5, 5.2, -13); key.shadow.camera.far = 40; Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); key.shadow.camera.updateProjectionMatrix(); key.shadow.normalBias = 0.06;
  rim.color.set("#8ec5cf"); rim.intensity = 0.9; rim.position.set(-4, 8, 8); fill.color.set("#ffc79a"); fill.intensity = 0.5; fill.position.set(2, 6, 10);
}

/* Where the camera stands: null = above the roof, a table = sitting in that chair. */
function shot(t) {
  const m = mobile();
  if (!t) return m ? { p: V(0.1, 9.9, 16.4), l: V(-0.15, 2.7, -6), fov: 58, sheet: 82 } : { p: V(-2.2, 7.6, 16.4), l: V(-2.6, 2.9, -7), fov: 42 };
  const back = V(Math.sin(t.look), 0, Math.cos(t.look)), c = V(t.x, 0, t.z);
  const p = c.clone().addScaledVector(back, 0.98); p.y = 1.34;
  const l = c.clone().addScaledVector(back, -2.2); l.y = t.id === 7 ? (m ? 1.36 : 1.12) : m ? 1.18 : 1.05;
  return { p, l, fov: m ? (t.id === 7 ? 78 : 74) : 56, sheet: m ? 194 : 0 };
}
/* ---------- camera: everything below depends only on (from, to, k, time) ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const eye = new THREE.PerspectiveCamera(), UP = V(0, 1, 0);
const aim = (p, l) => { eye.position.copy(p); eye.up.copy(UP); eye.lookAt(l); return eye.quaternion.clone(); };
const flight = { from: null, to: null, k: 1, sheet: 1, yaw: 0, pitch: 0, sway: filming ? 1 : 0.45 };
const back = (t) => V(Math.sin(t.look), 0, Math.cos(t.look));
function path(A, B, a, b, k) {          // up and out of one chair, down into the other
  if (a && b) {
    const c1 = A.p.clone().addScaledVector(back(a), 1.6).add(V(0.6, 6, 4.2)), c2 = B.p.clone().addScaledVector(back(b), 3.6).add(V(0, 4.6, 0)), u = 1 - k;
    const p = V().addScaledVector(A.p, u * u * u).addScaledVector(c1, 3 * u * u * k).addScaledVector(c2, 3 * u * k * k).addScaledVector(B.p, k * k * k);
    const mid = c1.clone().lerp(c2, 0.5), qm = aim(mid, V(b.x * 0.35, -4.5, b.z + 3.6)), q = aim(A.p, A.l).slerp(qm, k).slerp(qm.clone().slerp(aim(B.p, B.l), k), k);
    return [p, q];
  }
  const seat = a ? A : B, t = a || b, c = seat.p.clone().addScaledVector(back(t), 2.2).add(V(0, 2.6, 0)), u = 1 - k;
  return [V().addScaledVector(A.p, u * u).addScaledVector(c, 2 * u * k).addScaledVector(B.p, k * k), aim(A.p, A.l).slerp(aim(B.p, B.l), k)];
}
const T7 = Math.PI * 2;
export const doorAt = (t) => -2.02 - 0.3 * Math.sin((T7 * t) / 1.75 - 0.5) - 0.05 * Math.sin((T7 * t * 3) / 1.75);
const tq = new THREE.Quaternion(), te = new THREE.Euler(0, 0, 0, "YXZ");
function frame(t, paint = true) {
  if (!stage) return;
  const { from: a, to: b, k } = flight, A = shot(a), B = shot(b), cam = stage.camera, [p, q] = k >= 1 ? [B.p.clone(), aim(B.p, B.l)] : path(A, B, a, b, k);
  // a slow lean, so a seat never looks like a photo. It repeats every 10.5 s, which is what lets the reel loop.
  for (const [s, w] of [[a, 1 - k], [b, k]]) if (s) { const f = Math.sin((T7 * t) / 10.5) * 0.2 * flight.sway * w * (s.id === 7 ? 1 : -1); p.addScaledVector(back(s), -f); p.y += Math.sin((T7 * t) / 3.5) * 0.012 * flight.sway * w; }
  if (flight.yaw || flight.pitch) { te.set(0, flight.yaw, 0); q.premultiply(tq.setFromEuler(te)); te.set(flight.pitch, 0, 0); q.multiply(tq.setFromEuler(te)); }
  cam.position.copy(p); cam.quaternion.copy(q); cam.fov = mix(A.fov, B.fov, k) + (a && b ? Math.sin(Math.PI * k) * 8 : 0);
  const sheet = mix(A.sheet, B.sheet, k) * flight.sheet;
  if (sheet > 0.5) cam.setViewOffset(innerWidth, innerHeight, 0, sheet / 2, innerWidth, innerHeight); else cam.clearViewOffset();
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // from high up the skyline sits lower, so the title gets clean sky
  const s = mix(1, mobile() ? 0.5 : 0.62, ss(2.5, 9, p.y)); world.far.scale.y = s; world.far.position.y = -62 * (1 - s);
  world.hinge.rotation.y = doorAt(t);
  for (const x of TABLES) {
    const d = Math.hypot(p.x - x.x, p.z - x.z, p.y - 1.34), near = x === b || x === a ? 1 - ss(1.4, 2.4, d) : 0;
    x.own.visible = near < 0.35; x.dress.visible = near > 0.01; x.dress.scale.setScalar(Math.max(0.01, near));
    if (x.near) { x.near.material.opacity = near; x.near.visible = near > 0; x.halo.material.opacity = (0.3 + 0.07 * Math.sin(t * 2.1 + x.id)) * (1 - near); }
  }
  pins(); if (paint) stage.draw();
}

/* ---------- page ---------- */
$("#pins").innerHTML = TABLES.map((t) => `<button data-t="${t.id}" ${t.taken ? "disabled" : ""} aria-label="Table ${t.id}, ${t.taken ? "taken" : NOTES[t.id][0]}"></button>`).join("");
function pins() {
  const v = V();
  for (const t of TABLES) {
    const b = $(`[data-t="${t.id}"]`); v.set(t.x, TOP_Y, t.z).project(stage.camera);
    b.style.transform = `translate(${((v.x + 1) / 2) * innerWidth - 24}px,${((1 - v.y) / 2) * innerHeight - 24}px)`;
  }
}
/* ---------- moving between screens ---------- */
const roofUI = ["#roof h1", "#roof .bar"], SEAT = "#seat", DONE = "#done";
const ui = { on: true };
let now = "roof";
function screen(next, T = 0.45) {        // roof | seat | done
  const was = now; now = next; document.body.dataset.view = next;
  const show = (el, yes, y) => { gsap.killTweensOf(el); if (yes) gsap.set(el, { visibility: "visible" }); gsap.to(el, { y: yes ? 0 : y, opacity: yes || y > 0 ? 1 : 0, duration: T, ease: yes ? "power3.out" : "power2.in", onComplete: () => gsap.set(el, { visibility: yes ? "visible" : "hidden" }) }); };
  const on = (s) => ui.on && next === s;
  show(roofUI[0], on("roof"), -40); show(roofUI[1], on("roof"), 130); show(SEAT, on("seat"), 330); show(DONE, on("done"), 520); show("header", ui.on, -90);
  $("#back").style.visibility = next === "seat" ? "visible" : "hidden"; $("#pins").inert = next !== "roof"; void was;
}
function fill(t) { const [a, b] = NOTES[t.id]; $("#num").textContent = $("#dnum").textContent = t.id; $("#what").textContent = $("#dwhat").textContent = a; $("#why").textContent = b; $("#book").textContent = `Book table ${t.id}`; }
function fly(id, T = 1.5, ease = "power2.inOut") {
  const t = TABLES.find((x) => x.id === id && !x.taken) || null;
  if (calm) T = 0;
  gsap.killTweensOf(flight); Object.assign(flight, { from: sel, to: t, k: t === sel || !T ? 1 : 0 }); sel = t; if (t) fill(t);
  gsap.to(flight, { k: 1, duration: T, ease }); gsap.to(flight, { yaw: 0, pitch: 0, duration: T * 0.5 });
  screen(t ? "seat" : "roof", T ? Math.min(0.45, T * 0.6) : 0);
  if (!T) document.body.dataset.table = t?.id ?? "";
}
$("#pins").onclick = (e) => { const b = e.target.closest("button"); if (b) { fly(+b.dataset.t); $("#back").focus({ preventScroll: true }); } };
$("#back").onclick = $("#again").onclick = () => fly(null);
$("#book").onclick = () => { screen("done"); $("#again").focus({ preventScroll: true }); };
addEventListener("keydown", (e) => e.key === "Escape" && now !== "roof" && fly(null));

/* drag to look around from your chair */
let drag = null; const gl = $("#gl");
gl.onpointerdown = (e) => { if (now === "seat") { drag = [e.clientX, e.clientY, flight.yaw, flight.pitch]; gl.setPointerCapture(e.pointerId); gsap.killTweensOf(flight, "yaw,pitch"); $("#hint").classList.add("off"); } };
gl.onpointermove = (e) => { if (drag) { flight.yaw = clamp(drag[2] + (e.clientX - drag[0]) * 0.0032, -0.75, 0.75); flight.pitch = clamp(drag[3] + (e.clientY - drag[1]) * 0.0022, -0.3, 0.3); } };
gl.onpointerup = gl.onpointercancel = () => { drag = null; };

let last = innerWidth;
addEventListener("resize", () => { if (mobile() && innerWidth === last) return; last = innerWidth; stage?.resize(); });
const views = [null, 7, 12];
fly(+new URLSearchParams(location.search).get("t") || null, 0);
run(frame, (b) => { const id = views[Math.round(b)] ?? null; if (id !== (sel?.id ?? null)) fly(id, 0); });
if (filming) {
  gsap.set("#hint", { display: "none" });
  window.__cue = {
    fly, screen, clean: (yes, T) => { ui.on = !yes; screen(now, T); gsap.to(flight, { sheet: yes ? 0 : 1, duration: T, ease: "power2.inOut" }); },
    tap: (s) => { const r = $(s).getBoundingClientRect(); gsap.timeline().set("#tap", { x: r.x + r.width / 2 - 26, y: r.y + r.height / 2 - 26, scale: 1.7, opacity: 0 }).to("#tap", { scale: 1, opacity: 0.95, duration: 0.1 }).to("#tap", { scale: 0.75, duration: 0.07 }).to("#tap", { scale: 1.9, opacity: 0, duration: 0.25 }); },
  };
}
