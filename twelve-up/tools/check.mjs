// npm run check: opens the built site as a phone, tablet and laptop, saves screenshots to shots/ and fails on anything broken.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { open } from "./serve.mjs";
const SIZES = { phone: [390, 844], small: [360, 640], tablet: [768, 1024], laptop: [1440, 900] };
const bad = [], files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(d, f.name)) : join(d, f.name)));
mkdirSync("shots", { recursive: true });

/* what gets shipped */
const dist = files("dist"), kb = dist.reduce((n, f) => n + statSync(f).size, 0) / 1024;
if (kb > 3072) bad.push(`site weighs ${kb.toFixed(0)} KB, limit is 3072`);
const privateWords = existsSync("private-words.txt") ? readFileSync("private-words.txt", "utf8").split("\n").map((s) => s.trim().toLowerCase()).filter(Boolean) : [];
if (!privateWords.length) console.log("note: no private-words.txt, so real names were not checked");
for (const f of [...dist, ...files("src"), "index.html", ...["README.md"].filter(existsSync)].filter((f) => /\.(html|js|css|md|json|svg)$/.test(f))) {
  const s = readFileSync(f, "utf8").toLowerCase();
  for (const w of privateWords) if (s.includes(w)) bad.push(`${f} contains a word from private-words.txt (line ${privateWords.indexOf(w) + 1})`);
  if (/[\w.+-]+@gmail\.com/.test(s)) bad.push(`${f} contains a Gmail address`);
}

/* what people see */
const { url, browser, close } = await open();
for (const [name, [width, height]] of Object.entries(SIZES)) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: width < 800, hasTouch: width < 800 }), page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && bad.push(`${name}: console error: ${m.text()}`));
  page.on("pageerror", (e) => bad.push(`${name}: script error: ${e.message}`));
  page.on("requestfailed", (r) => bad.push(`${name}: could not load ${r.url()}`));
  page.on("request", (r) => /^https?:/.test(r.url()) && !r.url().startsWith(url) && bad.push(`${name}: loads from another site: ${r.url()}`));
  await page.goto(url + "?film", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const beats = await page.locator("[data-beat]").count();
  if (!(await page.evaluate(() => !!window.__film))) bad.push(`${name}: window.__film is missing, the page can't be filmed`);
  else for (let i = 0; i < Math.max(1, beats); i++) {
    if (name === "small" && i) break;
    await page.evaluate((b) => window.__film.seek(2, b), i);
    await page.screenshot({ path: `shots/${name}-${i}.jpg`, type: "jpeg", quality: 88 });
  }
  bad.push(...(await page.evaluate(() => {
    const out = [], label = (e) => `${e.tagName.toLowerCase()} "${(e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30)}"`;
    if (document.documentElement.scrollWidth > innerWidth) out.push(`page scrolls sideways (${document.documentElement.scrollWidth}px wide)`);
    for (const e of document.querySelectorAll("body *")) {
      if (!e.checkVisibility({ visibilityProperty: true })) continue;
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()), r = e.getBoundingClientRect();
      if (own && !e.closest("svg") && parseFloat(getComputedStyle(e).fontSize) < 13) out.push(`text under 13px: ${label(e)}`);
      if (e.matches("button, input, select, textarea, a.btn, nav a") && r.width && (r.height < 44 || r.width < 44)) out.push(`too small to tap (${r.width | 0}x${r.height | 0}): ${label(e)}`);
      if (e.matches("img:not([alt])")) out.push(`image without alt text: ${e.src}`);
      if (e.matches("input, select, textarea") && !e.labels?.length && !e.ariaLabel) out.push(`field without a label: ${e.name || e.id}`);
      if (e.matches("button, a") && !e.textContent.trim() && !e.ariaLabel && !e.querySelector("img[alt]")) out.push(`button or link without a name`);
    }
    return out;
  })).map((s) => `${name}: ${s}`));
  await ctx.close();
}
await close();
const list = [...new Set(bad)];
console.log(list.length ? `FAILED, ${list.length} to fix:\n- ${list.join("\n- ")}` : `Passed. ${kb.toFixed(0)} KB. Now look at every picture in shots/.`);
process.exit(list.length ? 1 : 0);
