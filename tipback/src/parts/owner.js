// The owner's side: orders, measured doors, prices and stock.
import { ITEMS, item } from "../data.js";
import { fits } from "../fit.js";
import { db, save, price, soldOut, orders, doors, rupees } from "../store.js";
import { $, page, pic, show, toast } from "./ui.js";

export const STEPS = ["New", "Called", "Sent"];
export function owner() {
  const O = orders(), D = doors(), W = ITEMS.filter((i) => i.whole);
  page.innerHTML = `<div class="own"><header><h1>Owner's side</h1><p>Made-up orders and doors, plus anything you did in this demo.</p></header>
  <section class="od"><h2>Orders</h2>${O.map((o) => { const L = o.lines || [{ id: o.id, c: o.c, n: o.n, door: o.door }]; return `<article class="${o.mine ? "mine" : ""}">${L.map((l) => { const i = item(l.id), f = l.door && i.whole ? fits(i, l.door) : null; return `<div class="ol"><img src="${pic(l.id, "thumb", l.c)}" alt="" width="72" height="72"><p><b>${l.n} × ${i.name}, ${i.cols[l.c].name}</b><span>${rupees((l.p ?? i.price) * l.n)}</span>${f ? `<span class="ft ${f.ok ? "" : "no"}">Door ${l.door} cm: ${f.ok ? (f.way ? "fits, " + ["", "tip it back", "stand it on end", "turn it on end"][f.way] : "fits as it stands") : f.short + " cm too big"}</span>` : ""}</p></div>`; }).join("")}<footer><span>${o.ship ? `Delivery ${rupees(o.ship)}. ` : ""}Order ${o.no}, ${o.who}. To ${o.pin}. ${o.day === "Just now" ? "" : o.day + "."}</span><button class="chip s${o.st}" data-no="${o.no}">${STEPS[o.st]}</button></footer></article>`; }).join("")}<p class="fine">Tap New, Called or Sent to move an order along.</p></section>
  <div><section class="ds"><h2>Doors people measured</h2><p>${D.length} doors, from ${Math.min(...D)} to ${Math.max(...D)} cm wide.</p><table><thead><tr><th>Piece</th><th>Fits</th></tr></thead><tbody>${W.map((i) => `<tr><th scope="row">${i.name}</th><td>${D.filter((d) => fits(i, d).ok).length} of ${D.length} doors</td></tr>`).join("")}</tbody></table></section>
  <section class="st"><h2>Prices and stock</h2>${ITEMS.map((i) => `<div><img src="${pic(i.id, "thumb", 0)}" alt="" loading="lazy" width="56" height="56"><b>${i.name}</b><label>₹<input type="number" step="100" min="0" value="${price(i)}" data-p="${i.id}" aria-label="Price of ${i.name}"></label><label class="sw"><input type="checkbox" data-s="${i.id}" ${soldOut(i) ? "" : "checked"}><span>In stock</span></label></div>`).join("")}<p class="fine">Changes show in the shop straight away, on this device only.</p><button class="link" data-wipe>Reset the demo</button></section></div></div>`;
}
page.addEventListener("change", (e) => { const { p, s } = e.target.dataset; if (p) { db.price[p] = Math.max(0, Math.round(+e.target.value || 0)); save(); toast(`${item(p).name} is now ${rupees(db.price[p])}`); } if (s) { db.out[s] = !e.target.checked; save(); toast(`${item(s).name} is ${db.out[s] ? "sold out" : "in stock"}`); } });
