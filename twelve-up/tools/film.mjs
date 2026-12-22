// npm run film -- shot.json out/frames   Steps the page's clock and saves one JPEG per frame.
// shot.json: { "width":1080, "height":1920, "scale":1, "fps":30, "seconds":4, "beats":[[0,0],[1.5,0],[4,2]] }  beats = [second, beat]
// The page is laid out at width/scale, so scale 2.77 films the phone layout (390 px) at 1080 px.
import { mkdirSync, readFileSync } from "node:fs";
import { open } from "./serve.mjs";
const [, , shotFile, out = "shots/film"] = process.argv;
if (!shotFile) { console.error("usage: npm run film -- shot.json out/frames"); process.exit(1); }
const { width = 1080, height = 1920, scale = 1, fps = 30, seconds, beats = [[0, 0]] } = JSON.parse(readFileSync(shotFile, "utf8"));
const at = (t) => {
  if (t <= beats[0][0]) return beats[0][1];
  for (let i = 1; i < beats.length; i++) if (t <= beats[i][0]) {
    const [t0, a] = beats[i - 1], [t1, b] = beats[i], k = (t - t0) / (t1 - t0);
    return a + (b - a) * k * k * (3 - 2 * k);
  }
  return beats.at(-1)[1];
};
mkdirSync(out, { recursive: true });
const { url, browser, close } = await open();
const page = await browser.newPage({ viewport: { width: Math.round(width / scale), height: Math.round(height / scale) }, deviceScaleFactor: scale });
await page.goto(url + "?film", { waitUntil: "load" }); await page.evaluate(() => document.fonts.ready);
const n = Math.round(seconds * fps);
for (let f = 0; f < n; f++) {
  await page.evaluate(([t, b]) => window.__film.seek(t, b), [f / fps, at(f / fps)]);
  await page.screenshot({ path: `${out}/${String(f).padStart(5, "0")}.jpg`, type: "jpeg", quality: 95 });
}
await close(); console.log(`${n} frames in ${out}`);
