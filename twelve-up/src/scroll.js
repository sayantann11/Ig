// Scroll position as "beats": 0 is the first [data-beat] section at the top, 1.5 is halfway between the second and third.
import Lenis from "lenis";
import { calm, filming } from "./clock.js";
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;

let tops = [0];
const lenis = calm || filming ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
export function measure() {
  const max = document.documentElement.scrollHeight - innerHeight;
  tops = [...document.querySelectorAll("[data-beat]")].map((s) => Math.min(max, s.getBoundingClientRect().top + scrollY));
}
export function beat() {
  const y = scrollY; let i = 0;
  while (i < tops.length - 2 && y >= tops[i + 1]) i++;
  return tops.length < 2 ? 0 : i + clamp((y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]));
}
export function goToBeat(b) {
  const i = Math.min(Math.floor(b), Math.max(0, tops.length - 2));
  scrollTo(0, tops.length < 2 ? 0 : mix(tops[i], tops[i + 1], b - i));
}
export const tick = (t) => lenis?.raf(t * 1000);

document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]'), to = a && a.hash.length > 1 && document.querySelector(a.hash);
  if (!to) return;
  e.preventDefault();
  lenis ? lenis.scrollTo(to, { duration: 1.4 }) : to.scrollIntoView();
});
