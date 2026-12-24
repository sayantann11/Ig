// Product page: pictures, colours, size, delivery, add to basket.
import { ITEMS, item } from "../data.js";
import { fits } from "../fit.js";
import { db, price, soldOut, rupees } from "../store.js";
import { $, $$, page, pic, card, swap, chosen, catName, where } from "./ui.js";
import { askDoor, check } from "./door.js";
import { add } from "./basket.js";

export let cur = null, gv = "main";
export const setCol = (n, at) => { chosen[cur.id] = n; const k = cur.cols[n]; $("#cName").textContent = k.name; for (const b of $$("#swatches button")) b.setAttribute("aria-checked", +b.dataset.i === n); for (const t of $$(".thumbs button")) $("img", t).src = pic(cur.id, t.dataset.v === "main" ? "thumb" : t.dataset.v, n); return swap($(".stage"), pic(cur.id, gv, n), `${cur.name} in ${k.name}`, at); };
export function product(id) {
  const i = (cur = item(id)); if (!i) return (location.hash = "#/shop"); gv = "main"; const c = chosen[id] ?? 0, out = soldOut(i), f = db.door ? fits(i, db.door) : null;
  page.innerHTML = `<div class="pd"><div class="gal"><a class="crumb" href="#/shop/${i.cat}">‹ ${catName(i.cat)}</a><div class="stage"><img src="${pic(id, "main", c)}" alt="${i.name} in ${i.cols[c].name}" width="1100" height="1100"></div>
    <div class="thumbs" role="group" aria-label="Pictures">${[["main", "Whole"], ["front", "Side"], ["macro", "Close up"]].map(([v, n]) => `<button data-v="${v}" aria-label="${n}" aria-pressed="${v === "main"}"><img src="${pic(id, v === "main" ? "thumb" : v, c)}" alt="" width="120" height="120"></button>`).join("")}</div></div>
  <div class="info"><h1>${i.name}</h1><p class="kind">${i.kind}</p><p class="pr">${rupees(price(i))}</p><p>${i.line}</p>
    <div class="colr"><p>${i.cat === "tables" || id === "savera" ? "Wood" : "Colour"}: <b id="cName">${i.cols[c].name}</b></p><div id="swatches" role="radiogroup" aria-label="Colour">${i.cols.map((k, n) => `<button role="radio" data-i="${n}" aria-label="${k.name}" aria-checked="${n === c}" style="--c:${k.hex}"></button>`).join("")}</div></div>
    ${i.whole ? `<button class="btn tape" id="ask">${f ? (f.ok ? `Fits your ${db.door} cm door, watch it` : `${f.short} cm too big for your door, see why`) : "Will it fit my door?"}</button>` : `<p class="parts">Comes in parts, so it fits any normal door.</p>`}
    <button class="btn" id="add" ${out ? "disabled" : ""}>${out ? "Sold out for now" : "Add to basket"}</button>
    <form class="pin"><label>Do you deliver to me?<input inputmode="numeric" maxlength="6" placeholder="PIN code, try 411001" autocomplete="off"></label><button class="chip">Check</button><p role="status"></p></form>
    <dl><div><dt>Length</dt><dd>${i.L} cm</dd></div><div><dt>Depth</dt><dd>${i.D} cm</dd></div><div><dt>Height</dt><dd>${i.H} cm</dd></div></dl><ul>${i.stuff.map((s) => `<li>${s}</li>`).join("")}</ul></div></div>
  <div class="buy"><b>${rupees(price(i))}</b>${i.whole ? `<button class="btn tape" data-ask>${f ? (f.ok ? "It fits" : `${f.short} cm too big`) : "Will it fit?"}</button>` : ""}<button class="btn" data-add ${out ? "disabled" : ""}>${out ? "Sold out" : "Add"}</button></div>
  <section class="row"><header><h2>Goes well with</h2></header><div class="grid">${ITEMS.filter((o) => o.id !== id && (i.cat === "beds" ? ["gol", "pebble", "tikki", "savera", "neend"].includes(o.id) : o.cat !== "beds")).slice(0, 5).filter((o) => o.id !== id).slice(0, 4).map((o) => card(o)).join("")}</div></section>`;
  $("#swatches").onclick = (e) => { const b = e.target.closest("button"); if (b) { const r = b.getBoundingClientRect(); setCol(+b.dataset.i, [r.left + r.width / 2, r.top + r.height / 2]); } };
  $("#swatches").onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = ((chosen[id] ?? 0) + d + i.cols.length) % i.cols.length; setCol(n); $$("#swatches button")[n].focus(); };
  $(".thumbs").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; gv = b.dataset.v; for (const o of $$(".thumbs button")) o.setAttribute("aria-pressed", o === b); swap($(".stage"), pic(id, gv, chosen[id] ?? 0), `${i.name}, ${b.ariaLabel}`); };
  if ($("#ask")) $("#ask").onclick = () => (db.door ? check(i) : askDoor(i)); $("#add").onclick = $("[data-add]").onclick = () => add(i); if ($("[data-ask]")) $("[data-ask]").onclick = $("#ask").onclick;
  $(".pin").onsubmit = (e) => { e.preventDefault(); $(".pin p").innerHTML = where($(".pin input").value).text; };
}
