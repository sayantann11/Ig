import "./style.css";
import gsap from "gsap";
import Lenis from "lenis";
import { S, init, render, resize, mobile } from "./scene.js";

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const K = { red: "#f2330d", yolk: "#ffbe0b", pink: "#ff9fc6", cob: "#1f3df0", ink: "#1c0d16", cream: "#fff1da" };

/* ---------- content ---------- */
const STEPS = [
  ["It starts with a pot that never gets a day off.", "18 h", "Chicken, kombu and burnt onion at a rolling boil."],
  ["Pulled wavy, so the soup has something to hold.", "52 s", "In the water. Not a second more, or we start again."],
  ["Soft in the middle. Soy on the outside.", "6:40", "Boiled on a timer, then a night in sweet soy."],
  ["Rolled, tied, braised, then torched to order.", "4 h", "Belly on a low simmer. The edges get the flame."],
  ["Crisp for about a minute. Move quickly.", "2", "Sheets per bowl. Dunk one, save one."],
  ["The last thing in and the first thing you hear.", "110 dB", "Red chilli and spring onion, added at the counter."],
];
const MENU = [
  { tab: "Low", db: 60, name: "Shoyu, turned down", price: "$14", text: "Clear chicken broth and aged soy. The one you order when you say you're not that hungry.", tags: ["Soy egg", "Pork belly", "Nori"], bg: K.yolk, fg: K.ink, num: K.red },
  { tab: "Mid", db: 85, name: "Miso, turned up", price: "$16", text: "Red miso, brown butter and a ladle of pork fat. Thick enough to slow a spoon.", tags: ["Soy egg", "Torched pork", "Fish cake"], bg: K.pink, fg: K.ink, num: K.cream },
  { tab: "Max", db: 110, name: "Tantan, full blast", price: "$17", text: "Sesame, chilli oil and numbing pepper. The whole counter will hear you eat it.", tags: ["Red chilli", "Soy egg", "Spring onion"], bg: K.red, fg: K.cream, num: K.yolk },
];
$("#steps").innerHTML = STEPS.map(([h, b, p]) => `<article class="st"><h2>${h}</h2><div><b>${b}</b><p>${p}</p></div></article>`).join("");
const steps = $$(".st");

/* ---------- giant words behind the bowl: [text, colour, in, out] ---------- */
const WORDS = [["LOUD", K.cream, -1, 0.35], ["BROTH", K.red, 0.75, 1.85], ["NOODLE", K.red, 1.95, 2.75], ["EGG", K.pink, 2.9, 3.75], ["PORK", K.red, 3.9, 4.75], ["NORI", K.red, 4.9, 5.75], ["HEAT", K.yolk, 5.9, 6.75], ["LOUD", K.pink, 10.75, 11.45], ["LOUD", K.cream, 12.45, 99]];
const addWord = (t, c) => { const el = document.createElement("div"); el.className = "w"; el.style.color = c; el.innerHTML = [...t].map(ch => `<span>${ch}</span>`).join(""); $("#words").append(el); return el; };
const words = WORDS.map(([t, c, a, z], i) => { const el = addWord(t, c); return { el, a, z, i, ch: [...el.children] }; });
const nums = MENU.map(d => { const el = addWord(String(d.db), d.num); return { el, ch: [...el.children] }; });
let VH = innerHeight;
function fit() {
  VH = $("#bg").offsetHeight;
  const m = mobile(), W = innerWidth;
  for (const w of words) {
    w.el.style.fontSize = "100px";
    const bw = w.el.offsetWidth, fs = Math.min(W * 0.96 / bw * 100, m ? 999 : VH * 0.8);
    const sy = clamp(VH * (m ? (w.i === 7 ? 0.2 : w.i && w.i < 7 ? 0.28 : 0.34) : 0.56) / (fs * 0.76), 1, m ? 2.3 : 1.35);   // stretch towards poster height
    w.el.style.fontSize = fs + "px"; w.sy = sy; w.x = (W - bw * fs / 100) / 2; w.h = fs * sy;
    const story = w.i > 0 && w.i < 7;
    w.y = VH * (m && story ? 0.31 : m && w.i === 7 ? 0.17 : 0.1) - w.h * 0.1;
  }
  for (const n of nums) {
    n.el.style.fontSize = "100px"; const bw = n.el.offsetWidth, fs = Math.min(W * (m ? 0.94 : 0.5) / bw * 100, VH * 0.8);
    n.el.style.fontSize = fs + "px"; const nw = bw * fs / 100; n.x = m ? (W - nw) / 2 : W * 0.71 - nw / 2; n.y = m ? VH * 0.09 : VH * 0.1;
  }
}

/* ---------- backdrop: each new colour bursts out of the bowl as an ingredient lands ---------- */
const menuBg = { c: MENU[0].bg };
const BG = [[-1, K.red], [0.4, K.yolk], [1.78, K.pink], [2.7, K.cob], [3.7, K.yolk], [4.7, K.pink], [5.7, K.red], [6.7, K.yolk], [9.28, null], [10.45, K.cob], [12.1, K.red]];
const FG = { [K.red]: K.cream, [K.cob]: K.cream, [K.yolk]: K.ink, [K.pink]: K.ink };
const [bgA, bgB] = $$("#bg i"); let lastBg = "", lastFg = ""; const visit = $("#visit");
function paintBg(b) {
  let i = 0; while (i < BG.length - 1 && b > BG[i + 1][0]) i++;
  const cur = BG[i][1] || menuBg.c, prev = i ? BG[i - 1][1] || menuBg.c : cur, p = ss(BG[i][0], BG[i][0] + (i === 1 ? 0.45 : 0.3), b);
  const vr = b > 11.5 ? visit.getBoundingClientRect() : null;
  const fg = vr && vr.top < 44 && vr.bottom > 44 ? K.ink : BG[i][1] === null ? MENU[sel].fg : FG[p > 0.45 ? cur : prev] || K.ink;
  if (fg !== lastFg) document.documentElement.style.setProperty("--fg", lastFg = fg);
  const key = cur + prev + p.toFixed(4); if (key === lastBg) return; lastBg = key;
  bgA.style.background = prev; bgB.style.background = cur;
  bgB.style.clipPath = p >= 1 ? "none" : `circle(${(p * 125).toFixed(2)}% at 50% 76%)`;
}

/* ---------- scroll position -> beat ---------- */
let anchors = [];
function measure() {
  const top = (s) => $(s).getBoundingClientRect().top + scrollY, bot = (s) => top(s) + $(s).offsetHeight - innerHeight;
  anchors = [[0, 0], [top("#bowl"), 1], [bot("#bowl"), 7], [top("#eat"), 7.9], [bot("#eat"), 9], [top("#menu"), 10], [top("#menu") + innerHeight * 0.2, 10.35], [top("#slurp"), 11], [top("#slurp") + innerHeight * 0.18, 11.35], [top("#visit"), 12], [Math.max(bot("#visit"), top("#visit") + 1), 12.1], [bot("#foot"), 13]];
  fit();
}
function beatOf(y) {
  let i = 0; while (i < anchors.length - 2 && y > anchors[i + 1][0]) i++;
  const [a, b] = anchors[i], [c, d] = anchors[i + 1]; return b + (d - b) * clamp((y - a) / Math.max(1, c - a));
}

/* ---------- per-frame DOM ---------- */
let sel = 0; const numP = [1, 0, 0], ring = $("#ring");
function letters(ch, pin, pout, jig = 0) {
  const n = ch.length, t = performance.now();
  ch.forEach((c, k) => {
    const a = clamp(pin * (1 + n * 0.12) - k * 0.12), z = clamp(pout * (1 + n * 0.1) - k * 0.1);
    c.style.transform = `translateY(${((1 - a) * 160 - z * 160 + Math.sin(t * 0.05 + k * 2) * jig).toFixed(2)}%) rotate(${((1 - a) * 12 - z * 8).toFixed(2)}deg)`;
  });
}
function dom(b) {
  paintBg(b);
  for (const w of words) {
    const pin = w.i === 0 ? 1 : ss(w.a, w.a + 0.3, b), pout = ss(w.z, w.z + (w.i === 0 ? 0.45 : 0.22), b), on = pin > 0 && pout < 1;
    w.el.style.visibility = on ? "visible" : "hidden"; if (!on) continue;
    let sy = w.sy, y = w.y;
    if (w.i === 7) { const v = 0.3 + clamp(S.slurp) * 0.7; sy *= v; y += (1 - v) * w.h * 0.5; }   // the word gets louder with you
    w.el.style.transform = `translate(${w.x - S.mx * 14}px,${y - S.my * 8}px) scaleY(${sy})`;
    letters(w.ch, pin, pout, w.i === 7 ? S.slurp * 5 : 0);
  }
  const mOn = ss(9.55, 9.95, b) * (1 - ss(10.5, 10.8, b));
  nums.forEach((n, i) => {
    const p = numP[i] * mOn; n.el.style.visibility = p > 0.001 ? "visible" : "hidden"; if (p <= 0.001) return;
    n.el.style.transform = `translate(${n.x - S.mx * 14}px,${n.y}px) scaleY(1.15)`; n.el.style.opacity = clamp(p * 3); letters(n.ch, p, 0);
  });
  steps.forEach((el, i) => {
    const p = ss(0.95 + i, 1.12 + i, b) * (1 - ss(1.74 + i, 1.88 + i, b)), vis = p > 0.005;
    el.style.visibility = vis ? "visible" : "hidden"; if (!vis) return;
    const dir = b < 1.45 + i ? 1 : -1; el.style.color = i === 2 || i === 5 ? K.cream : K.ink; el.style.opacity = p;
    el.children[0].style.transform = `translateY(${(1 - p) * 60 * dir}px)`; el.children[1].style.transform = `translateY(${(1 - p) * 100 * dir}px)`;
  });
  const r = ss(7.25, 7.8, b) * (1 - ss(8.95, 9.25, b));
  ring.style.opacity = r; ring.style.transform = `rotate(${(b - 7) * 95 + performance.now() * 0.004}deg) scale(${0.7 + r * 0.3 + ss(8.8, 9.3, b) * 0.8})`;
}

/* ---------- menu dial ---------- */
const tabs = $(".tabs"), one = (i) => ({ 0: +(i === 0), 1: +(i === 1), 2: +(i === 2) });
tabs.innerHTML = MENU.map((d, i) => `<button role="radio" data-i="${i}">${d.tab} · ${d.db} dB</button>`).join("");
const dish = (d) => `<h3><span>${d.name}</span><span>${d.price}</span></h3><p>${d.text}</p><ul>${d.tags.map(t => `<li>${t}</li>`).join("")}</ul>`;
let spins = 0;
function pick(i, quick) {
  const dir = i >= sel ? 1 : -1, d = MENU[i], T = quick ? 0 : 0.9; if (i === sel && !quick) return; sel = i;
  [...tabs.children].forEach((b, k) => b.setAttribute("aria-checked", k === i));
  gsap.to("#dial", { rotation: -110 + i * 110, duration: T, ease: "back.out(1.8)" });
  gsap.to(menuBg, { c: d.bg, duration: T * 0.6 });
  gsap.to(S.menuMix, { ...one(i), duration: T * 0.7 });
  gsap.to(numP, { ...one(i), duration: T, ease: "power3.out" });
  if (!quick) gsap.to(S, { menuSpin: (spins += dir) * Math.PI * 2, duration: 1.3, ease: "power3.inOut" });
  $("#menu").style.setProperty("--mfg", d.fg);
  if (quick) $("#dish").innerHTML = dish(d);
  else gsap.to("#dish", { opacity: 0, y: -14 * dir, duration: 0.16, overwrite: true, onComplete() { $("#dish").innerHTML = dish(d); gsap.fromTo("#dish", { opacity: 0, y: 22 * dir }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }); } });
}
tabs.onclick = (e) => { const b = e.target.closest("button"); if (b) pick(+b.dataset.i); };
tabs.onkeydown = (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const i = (sel + d + 3) % 3; pick(i); tabs.children[i].focus(); } };
$("#dial").onclick = () => pick((sel + 1) % 3);

/* ---------- hold to slurp ---------- */
const hold = $("#hold"), bars = $("#bars"); bars.innerHTML = "<i></i>".repeat(18);
let holding = false, peak = 0, full = false, au, pull;
function sound(on) {
  try {
    if (!au) {
      const c = new (window.AudioContext || window.webkitAudioContext)(), n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(); s.buffer = n; s.loop = true; const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 5; f.frequency.value = 500;
      const g = c.createGain(); g.gain.value = 0; const l = c.createOscillator(), lg = c.createGain(); l.type = "triangle"; l.frequency.value = 24; lg.gain.value = 260; l.connect(lg).connect(f.frequency);
      s.connect(f).connect(g).connect(c.destination); s.start(); l.start(); au = { c, f, g };
    }
    au.c.resume(); const t = au.c.currentTime; au.g.gain.cancelScheduledValues(t); au.g.gain.setTargetAtTime(on ? 0.5 : 0, t, on ? 0.12 : 0.05);
    au.f.frequency.cancelScheduledValues(t); if (on) { au.f.frequency.setValueAtTime(420, t); au.f.frequency.exponentialRampToValueAtTime(2600, t + 2.4); }
  } catch { /* no audio: the slurp still works */ }
}
function start(e) {
  if (holding) return; e.preventDefault(); holding = true; peak = 0; full = false; sound(true); $("#verdict").textContent = "Louder...";
  pull?.kill(); pull = gsap.to(S, { slurp: 1, duration: 2.4, ease: "power1.in", onComplete() { full = true; end(); } });
}
function end() {
  if (!holding) return; holding = false; sound(false); const db = Math.round(38 + peak * 74);
  $("#verdict").textContent = full ? `${db} dB. The chef just bowed.` : db > 82 ? `${db} dB. Above average. Again.` : `${db} dB. Was that a sip?`;
  pull?.kill(); pull = gsap.to(S, { slurp: 0, duration: 1, ease: "power3.inOut", delay: full ? 0.35 : 0 });
}
hold.addEventListener("pointerdown", start); addEventListener("pointerup", end); addEventListener("pointercancel", end); hold.oncontextmenu = (e) => e.preventDefault();
hold.onkeydown = (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) start(e); }; hold.onkeyup = end; hold.onblur = end;
function meter(t) {
  const v = clamp(S.slurp); peak = Math.max(peak, v); $("#db").textContent = Math.round(38 + v * 74); hold.style.setProperty("--p", v);
  [...bars.children].forEach((b, i) => { const n = 0.5 + 0.5 * Math.sin(t * (9 + i % 5 * 2) + i * 1.9); b.style.transform = `scaleY(${clamp(0.06 + n * 0.07 + v * (0.35 + 0.6 * n), 0.05, 1)})`; });
}

/* ---------- stools ---------- */
let stool = 5, slot = "19:30"; const taken = [2, 3, 7];
$("#stools").innerHTML = Array.from({ length: 9 }, (_, i) => i + 1).map(n => `<button role="radio" data-n="${n}" aria-label="Stool ${n}${taken.includes(n) ? ", taken" : ""}" ${taken.includes(n) ? "disabled" : ""} aria-checked="${n === stool}">${n}</button>`).join("");
$("#times").innerHTML = ["18:00", "19:30", "21:00", "22:30"].map(t => `<button role="radio" aria-checked="${t === slot}">${t}</button>`).join("");
const radio = (box, fn) => { $(box).onclick = (e) => { const b = e.target.closest("button:not(:disabled)"); if (!b) return; [...$(box).children].forEach(x => x.setAttribute("aria-checked", x === b)); fn(b); $("#reserve").textContent = `Hold stool ${stool} at ${slot}`; }; };
radio("#stools", b => stool = +b.dataset.n); radio("#times", b => slot = b.textContent);
$("#reserve").onclick = () => { $("#ticket").textContent = `Stool ${stool}, ${slot}. Come hungry. (Demo, nothing was sent.)`; gsap.fromTo("#stools [aria-checked=true]", { rotation: 0 }, { rotation: 360, duration: 0.9, ease: "back.out(1.6)", clearProps: "transform" }); };

/* ---------- go ---------- */
pick(0, true);
init($("#gl"));
history.scrollRestoration = "manual";
const lenis = calm ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
$$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
  e.preventDefault(); const y = a.hash === "#top" ? 0 : $(a.hash).getBoundingClientRect().top + scrollY;
  lenis ? lenis.scrollTo(y, { duration: 1.8, easing: x => 1 - Math.pow(1 - x, 4) }) : scrollTo(0, y);
}));
let mx = 0, my = 0, lastW = innerWidth;
addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } });
addEventListener("resize", () => { if (mobile() && innerWidth === lastW) return; lastW = innerWidth; resize(); measure(); });
// The page opens mid-explosion: frame one is already the poster, then it settles.
S.intro = calm ? 1 : 0.72; if (!calm) gsap.to(S, { intro: 1, duration: 2.2, ease: "elastic.out(1,.55)", delay: 0.05 });
measure(); document.fonts.ready.then(measure); addEventListener("load", measure);
gsap.ticker.lagSmoothing(0);
gsap.ticker.add((t) => {
  lenis?.raf(t * 1000); S.beat = beatOf(scrollY); S.mx += (mx - S.mx) * 0.06; S.my += (my - S.my) * 0.06;
  dom(S.beat); if (S.beat > 10.3 && S.beat < 12) meter(t); render(calm ? 1 : t);
});
window.__loud = { S, anchors: () => anchors, lenis };
