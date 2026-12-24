// All furniture: search, filters, sorting.
import { ITEMS, CATS, GROUPS } from "../data.js";
import { fits } from "../fit.js";
import { db, price, rupees } from "../store.js";
import { $, $$, page, card, chosen, show, catName } from "./ui.js";
import { askDoor } from "./door.js";

export const F = { cat: "", q: "", col: "", max: 0, fit: false, sort: "" }; const MAX = 70000;
const MEAN = { gray: "grey", couches: "couch", seats: "seater", seat: "seater", centre: "coffee", white: "light", cream: "light", beige: "light", black: "dark", orange: "red", maroon: "red", purple: "red" }, SKIP = new Set(["a", "the", "for", "with", "in", "and", "set", "my", "of"]);
const wordsOf = (q) => q.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !SKIP.has(w)).map((w) => MEAN[w] || w), textOf = (i) => ` ${i.name} ${i.kind} ${i.cat} ${i.tags} ${i.line} ${i.stuff.join(" ")} ${i.cols.map((c) => `${c.name} ${c.group}${c.group === "dark" ? " grey" : ""}`).join(" ")}`.toLowerCase().replace(/[^a-z0-9]+/g, " ");
const hits = (i, w) => w.filter((x) => textOf(i).includes(" " + (x.length > 4 ? x.replace(/s$/, "") : x))).length;
let close = false;                       // true when nothing matched every word and the nearest pieces are shown
export const found = () => {
  let l = ITEMS.filter((i) => (!F.cat || i.cat === F.cat) && (!F.col || i.cols.some((c) => c.group === F.col)) && (!F.max || price(i) <= F.max) && (!F.fit || !db.door || fits(i, db.door).ok)); close = false; const w = wordsOf(F.q);
  if (w.length) { const n = new Map(l.map((i) => [i, hits(i, w)])), top = Math.max(0, ...n.values()); close = top > 0 && top < w.length; l = l.filter((i) => top && n.get(i) === top); for (const i of l) { const k = i.cols.findIndex((c) => w.some((x) => c.group === x || c.name.toLowerCase() === x || (x === "grey" && c.group === "dark"))); if (k >= 0) chosen[i.id] = k; } }
  if (F.sort) l.sort((a, b) => (price(a) - price(b)) * (F.sort === "up" ? 1 : -1)); return l;
};
export function filterForm() {
  return `<fieldset><legend>Colour</legend><div class="cg">${GROUPS.map(([g, n, h]) => `<button type="button" data-col="${g}" aria-pressed="${F.col === g}"><i style="--c:${h}"></i>${n}</button>`).join("")}</div></fieldset>
  <fieldset><legend>Price up to</legend><label class="range"><output>${F.max ? rupees(F.max) : "Any price"}</output><input type="range" min="5000" max="${MAX}" step="5000" value="${F.max || MAX}" aria-label="Highest price"></label></fieldset>
  <fieldset><legend>My door</legend><label class="sw"><input type="checkbox" ${F.fit ? "checked" : ""}><span>Only show what fits</span></label><button type="button" class="link" data-door>${db.door ? `${db.door} cm wide, change` : "Type in my door"}</button></fieldset>`;
}
export function shop() {
  page.innerHTML = `<div class="shop"><aside class="fl">${filterForm()}</aside><section><header><h1></h1><div class="tools"><button class="chip" id="openF">Filters</button><label class="chip sel"><span class="vh">Sort</span><select aria-label="Sort"><option value="">Our order</option><option value="up">Lowest price</option><option value="down">Highest price</option></select></label></div></header>
    <div class="chips" role="group" aria-label="Kind">${[["", "All"], ...CATS].map(([k, n]) => `<a class="chip" href="#/shop${k && "/" + k}" ${F.cat === k ? 'aria-current="true"' : ""}>${n}</a>`).join("")}</div><div class="grid" id="list"></div></section></div>`;
  $("select", page).value = F.sort; $("select", page).onchange = (e) => { F.sort = e.target.value; list(); }; $("#openF").onclick = () => { $("#filters").innerHTML = `<div class="dh"><h2>Filters</h2><button class="x" aria-label="Close">×</button></div><div class="fl">${filterForm()}</div><button class="btn x">Show furniture</button>`; wire($("#filters")); show($("#filters")); }; wire($(".fl", page)); list();
}
export function list() {
  const l = found(), h = $(".shop h1"); if (!h) return; h.textContent = F.q ? `“${F.q}”` : F.cat ? catName(F.cat) : "All furniture"; const n = !!F.col + !!F.max + (F.fit && !!db.door); $("#openF").textContent = n ? `Filters, ${n} on` : "Filters";
  if (F.col) for (const i of l) { const k = i.cols.findIndex((c) => c.group === F.col); if (i.cols[chosen[i.id] ?? 0].group !== F.col) chosen[i.id] = k; }
  $("#list").innerHTML = l.length ? (close ? `<p class="near">Nothing matches every word. These come closest.</p>` : "") + l.map((i) => card(i)).join("") : `<div class="none"><h2>Nothing matches that.</h2><p>Try another colour or a higher price.</p><button class="btn" data-clear>Clear filters</button></div>`;
}
export function wire(root) {
  if (!root) return; root.onclick = (e) => { const b = e.target.closest("[data-col]"); if (!b) return; F.col = F.col === b.dataset.col ? "" : b.dataset.col; for (const o of $$("[data-col]")) o.setAttribute("aria-pressed", o.dataset.col === F.col); list(); };
  $("input[type=range]", root).oninput = (e) => { const v = +e.target.value; F.max = v >= MAX ? 0 : v; $("output", root).textContent = F.max ? rupees(v) : "Any price"; list(); };
  $("input[type=checkbox]", root).onchange = (e) => { F.fit = e.target.checked; if (F.fit && !db.door) askDoor(null); list(); };
}
