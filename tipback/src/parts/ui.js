// Small shared pieces: pictures, product cards, colour change, fit badge, delivery answer.
import { ITEMS, CATS, AREAS, item } from "../data.js";
import { fits } from "../fit.js";
import { db, price, soldOut, rupees } from "../store.js";
export const filming = new URLSearchParams(location.search).has("film"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches && !filming;
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], page = $("#page");
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const pic = (id, view, c) => `./p/${id}-${view}-${c}.webp`, catName = (c) => CATS.find((x) => x[0] === c)[1];
export const show = (d) => { d.showModal(); }; for (const d of $$("dialog")) d.addEventListener("click", (e) => { if (e.target === d || e.target.closest(".x")) d.close(); });
let toastT; export const toast = (t) => { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2600); };

/* ---------- does it fit the door this visitor typed in ---------- */
export const doorLine = (i, W = db.door) => { if (!W) return ""; const f = fits(i, W); return f.parts ? "Comes in parts, fits" : f.ok ? `Fits your ${W} cm door` : `${f.short} cm too big for your door`; };
export const badge = (i) => { if (!db.door) return ""; const f = fits(i, db.door); return `<span class="fit ${f.ok ? "yes" : "no"}">${doorLine(i)}</span>`; };

/* ---------- cards ---------- */
export const chosen = {};                       // colour picked per product, kept while you browse
export const card = (i, big) => { const c = chosen[i.id] ?? 0; return `<article class="card${big ? " big" : ""}" data-id="${i.id}"><a href="#/p/${i.id}" class="shot" aria-label="${i.name}, ${i.kind}"><img src="${pic(i.id, big ? "main" : "thumb", c)}" alt="${i.name} in ${i.cols[c].name}" loading="lazy" width="600" height="600">${badge(i)}${soldOut(i) ? '<span class="fit out">Sold out</span>' : ""}</a>
  <div class="dots" role="group" aria-label="Colours of ${i.name}">${i.cols.map((k, n) => `<button data-c="${n}" aria-label="${k.name}" aria-pressed="${n === c}" style="--c:${k.hex}"></button>`).join("")}</div>
  <h3><a href="#/p/${i.id}">${i.name}</a><b>${rupees(price(i))}</b></h3><p>${i.kind}</p></article>`; };
export function swap(box, src, alt, at) {       // the new colour spreads out from where you tapped
  const old = $("img:last-of-type", box), im = new Image(); im.alt = alt; im.width = old.width; im.height = old.height; im.className = old.className.replace("grow", "");
  const r = box.getBoundingClientRect(); im.style.setProperty("--x", at ? `${at[0] - r.left}px` : "50%"); im.style.setProperty("--y", at ? `${at[1] - r.top}px` : "50%"); box.swapping = src;
  im.src = src; return im.decode().catch(() => {}).then(() => { if (box.swapping !== src) return; old.after(im); if (calm) return old.remove(); im.classList.add("grow"); const done = () => { im.classList.remove("grow"); for (const o of $$("img", box)) if (o !== im && o.compareDocumentPosition(im) & 4) o.remove(); }; im.addEventListener("animationend", done, { once: true }); });
}
page.addEventListener("click", (e) => {
  const b = e.target.closest(".card .dots button"); if (!b) return; const cd = b.closest(".card"), i = item(cd.dataset.id), n = +b.dataset.c; chosen[i.id] = n;
  for (const o of $$(".dots button", cd)) o.setAttribute("aria-pressed", o === b); const s = $(".shot", cd), r = s.getBoundingClientRect(); swap(s, pic(i.id, cd.classList.contains("big") ? "main" : "thumb", n), `${i.name} in ${i.cols[n].name}`, [e.clientX || r.left + 40, r.bottom]);
});

export const where = (pin) => { pin = String(pin).trim(); if (!/^[1-9]\d{5}$/.test(pin)) return { text: "A PIN code has 6 digits." }; const a = AREAS.find((x) => pin.startsWith(x[0])); return a ? { ok: true, cost: a[3], text: `Yes, to ${a[1]} in ${a[2]} days. ${a[3] ? rupees(a[3]) + " delivery." : "Free delivery."}` } : { text: "Not yet. Our vans don't reach that area." }; };
