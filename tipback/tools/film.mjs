// Films one website clip at a time.  node tools/film.mjs NAME|all [every] [scale]   ->  clips/NAME/0000.jpg ... + taps.json
// Change a clip = change its lines here and run only that name. Times are seconds inside the clip.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { open } from "./serve.mjs";
const scroll = (from, to, d) => [`(()=>{const o={y:${from}};__app.gsap.to(o,{y:${to},duration:${d},ease:"power2.inOut",onUpdate:()=>scrollTo(0,o.y)})})()`];
const door85 = `__app.db.door=85`, hall = async (p) => { await p.evaluate(() => { __app.db.door = 85; __app.chosen.mira = 0; location.hash = "#/p/mira"; }); await p.waitForTimeout(300); await p.evaluate(() => __app.check(__app.item("mira"))); };
const go = (h) => async (p) => { await p.evaluate((h) => { location.hash = h; }, h); await p.waitForTimeout(400); };
export const CLIPS = {
  home: { len: 2.0, before: go("#/"), cues: [] },
  pick: { len: 3.2, before: go("#/shop/sofas"), cues: [[0.15, ...scroll(0, 60, 0.4)], [0.75, "tap", "#list .card a.shot"], [1.35, "tap", '#swatches [data-i="1"]'], [1.85, "tap", '#swatches [data-i="2"]'], [2.35, "tap", '#swatches [data-i="4"]'], [2.8, "tap", '#swatches [data-i="0"]']] },
  door: { len: 4.2, before: go("#/p/mira"), cues: [[0.35, "tap", "[data-ask]"], [1.25, 'document.querySelector("#dIn").value="8"'], [1.5, 'document.querySelector("#dIn").value="85"'], [3.5, "mark", "#dGo"]] },
  jam: { len: 2.2, before: hall, cues: [[0.0, "__app.H.push()"]] },
  tip: { len: 2.2, before: async (p) => { await hall(p); await p.evaluate(() => { __app.H.S.y = __app.H.stop(); __app.H.S.hot = 0.55; }); }, cues: [[0.3, "tap", "#tip"]] },
  spare: { len: 2.0, before: async (p) => { await hall(p); await p.evaluate(() => __app.H.turnTo(1, 0.01)); }, cues: [] },
  order: { len: 5.0, before: async (p) => { await hall(p); await p.evaluate(() => { __app.H.turnTo(1, 0.01); }); }, pre: ["__app.H.enter(0.6)"], cues: [[0.0, "__app.H.result()"], [0.95, "tap", "#fAdd"], [1.85, "tap", "#go"], [2.35, 'const i=document.querySelector("#order input");i.value="411001";i.oninput()'], [3.0, "tap", "#send"], [3.55, "tap", "#order a.btn"]] },
  colours: { len: 5.0, before: go("#/shop/sofas"), cues: [[0.4, "tap", '[data-id="mira"] [data-c="2"]'], [0.9, "tap", '[data-id="mira"] [data-c="4"]'], [1.4, "tap", '[data-id="mira"] [data-c="1"]'], [1.9, ...scroll(0, 470, 0.7)], [2.9, "tap", '[data-id="golu"] [data-c="3"]'], [3.4, "tap", '[data-id="golu"] [data-c="4"]'], [3.9, "tap", '[data-id="golu"] [data-c="2"]']] },
};
const [, , which = "all", every = "1", scale = "2.7693"] = process.argv, FPS = 30, K = 1080 / 390;
const { url, browser, close } = await open();
for (const name of which === "all" ? Object.keys(CLIPS) : which.split(",")) {
  const c = CLIPS[name], out = `clips/${name}`; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  const p = await browser.newPage({ viewport: { width: 390, height: 804 }, deviceScaleFactor: +scale }); p.on("pageerror", (e) => { console.error(name, e.message); process.exitCode = 1; });
  await p.goto(url + "?film"); await p.waitForFunction(() => window.__film); await p.addStyleTag({ content: ".demo{display:none!important}*{scrollbar-width:none!important}:focus-visible{outline:0!important}" }); await p.evaluate(() => document.fonts.ready); await c.before(p);
  let t0 = 0; const step = (t, paint) => p.evaluate(([t, x]) => __film.step(t, x), [t, paint]); await step(0.05, false); for (const e of c.pre || []) await p.evaluate(e); for (; t0 < 1.5; t0 += 0.1) await step(t0, false);
  const taps = []; let q = 0;
  for (let f = 0; f < c.len * FPS; f++) {
    const t = f / FPS; while (q < c.cues.length && c.cues[q][0] <= t + 1e-6) { const [at, js, sel] = c.cues[q++]; if (sel) { taps.push([at, ...(await p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + Math.min(r.height / 2, 150)]; }, sel)).map((v) => Math.round(v * K))]); if (js === "tap") await p.evaluate(([s, x]) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); e.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 })); }, [sel]); } else await p.evaluate(js); await p.waitForTimeout(120); }
    const paint = f % +every === 0; await step(t0 + t, paint); if (paint) { await p.waitForLoadState("networkidle"); await p.screenshot({ path: `${out}/${String(f).padStart(4, "0")}.jpg`, type: "jpeg", quality: 95 }); }
  }
  writeFileSync(`${out}/taps.json`, JSON.stringify(taps)); console.log(name, "ok"); await p.close();
}
await close();
