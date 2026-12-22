// One clock for everything. Normal visits run live. With ?film in the address the page stands still and
// window.__film.seek(seconds, beat) draws that exact moment, so a recording never drops a frame.
import gsap from "gsap";
export const filming = new URLSearchParams(location.search).has("film");
export const calm = !filming && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function run(draw, goToBeat) {
  if (!filming) { gsap.ticker.lagSmoothing(0); gsap.ticker.add((t) => draw(calm ? 0 : t)); return; }
  gsap.ticker.remove(gsap.updateRoot);
  const seek = (t, beat) => {
    if (beat !== undefined) goToBeat(beat);
    gsap.updateRoot(t);
    for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; }
    draw(t);
  };
  window.__film = { seek, step: (t, show) => { gsap.updateRoot(t); draw(t, show); } };
  seek(0, 0);
}
