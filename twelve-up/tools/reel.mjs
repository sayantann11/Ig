// node tools/reel.mjs out/ [every=1] [part/of]   One continuous take of the phone screen, timed to the voice.
import { mkdirSync } from "node:fs";
import { open } from "./serve.mjs";
const [, , out = "shots/take", every = "1", part = "0/1", scale = "2.7693", sub = "1"] = process.argv, [me, of] = part.split("/").map(Number);
const SUB = +sub, FPS = 30, END = 10.5;
const CUES = [
  [0, () => { __cue.clean(true, 0); __cue.fly(7, 0); }],
  [2.36, () => __cue.fly(12, 1.24)],
  [5.5, () => { __cue.clean(false, 0.4); __cue.fly(null, 0.6); }],
  [6.12, () => __cue.tap('[data-t="12"]')],
  [6.25, () => __cue.fly(12, 0.6)],
  [6.95, () => __cue.tap("#book")],
  [7.1, () => __cue.screen("done", 0.3)],
  [7.85, () => __cue.tap("#again")],
  [8.0, () => __cue.fly(null, 0.6)],
  [8.62, () => __cue.tap('[data-t="7"]')],
  [8.76, () => { __cue.fly(7, 0.8); __cue.clean(true, 0.35); }],
];
mkdirSync(out, { recursive: true });
const { url, browser, close } = await open(), page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +scale });
page.on("pageerror", (e) => { console.error(e.message); process.exit(1); });
await page.goto(url + "?film"); await page.waitForFunction(() => window.__cue);
let c = 0; const n = Math.round(END * FPS), t0 = Date.now(); let shots = 0;
for (let f = 0; f < n; f++) {
  const t = f / FPS;
  while (c < CUES.length && CUES[c][0] <= t + 1e-6) await page.evaluate(CUES[c++][1]);
  const mine = f % +every === 0 && (f / +every) % of === me;
  const fast = SUB > 1 && ((t > 2.4 && t < 3.62) || (t > 8.8 && t < 9.56));   // motion blur: several shots inside one frame
  for (let j = 0; j < (mine && fast ? SUB : 1); j++) {
    await page.evaluate(([t, draw]) => window.__film.step(t, draw), [t + (j / SUB) * (0.34 / FPS), mine]);
    if (mine) await page.screenshot({ path: `${out}/${String(f).padStart(5, "0")}-${j}.jpg`, type: "jpeg", quality: 95 });
  }
  if (mine) shots++;
}
await close(); console.log(shots, "frames,", ((Date.now() - t0) / shots / 1000).toFixed(2), "s each");
