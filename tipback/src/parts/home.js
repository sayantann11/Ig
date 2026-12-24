// Home page: hero, categories, two product rows, the yellow door band.
import { item, VISIT } from "../data.js";
import { fits } from "../fit.js";
import { db } from "../store.js";
import { $, page, pic, card, chosen, catName } from "./ui.js";

export const doorBand = () => `<section class="band"><div><h2>Will it get through your door?</h2><p>Type in your door once. We'll mark everything that fits.</p></div>
  <form class="mydoor"><label><span>My door is</span><input type="number" inputmode="numeric" min="50" max="200" placeholder="85" value="${db.door || ""}" aria-label="My door width in centimetres"><span>cm wide</span></label><button class="btn tape">Show what fits</button></form></section>`;
export function home() {
  const m = item("mira"), c = chosen.mira ?? 0;
  page.innerHTML = `<section class="hero"><div class="pics"><picture><source media="(min-width: 800px)" srcset="${pic("mira", "hero", c)}"><img src="${pic("mira", "main", c)}" alt="Mira sofa in ${m.cols[c].name}" width="1100" height="1100"></picture></div>
    <div class="say"><h1>Sofas that fit your room, your taste and your door.</h1><div class="acts"><a class="btn" href="#/shop/sofas">See sofas</a><button class="btn tape" data-door>Will it fit my door?</button></div></div>
    <div class="tint"><span>Mira in <b>${m.cols[c].name}</b></span><div class="dots">${m.cols.map((k, n) => `<button data-hero="${n}" aria-label="${k.name}" aria-pressed="${n === c}" style="--c:${k.hex}"></button>`).join("")}</div></div></section>
  <section class="cats">${[["sofas", "tara", 1], ["chairs", "gol", 0], ["tables", "thali", 0], ["beds", "neend", 0]].map(([k, id, n]) => `<a href="#/shop/${k}"><img src="${pic(id, "thumb", n)}" alt="" loading="lazy" width="600" height="600"><b>${catName(k)}</b></a>`).join("")}</section>
  <section class="row"><header><h2>Pick a colour, right here</h2><a href="#/shop">All furniture</a></header><div class="grid">${["golu", "tara", "gol", "chhoti"].map((id) => card(item(id))).join("")}</div></section>
  ${doorBand()}
  <section class="row"><header><h2>For the rest of the house</h2></header><div class="grid">${["savera", "pebble", "tikki", "neend"].map((id) => card(item(id))).join("")}</div></section>
  <section class="visit"><div class="shopcard"><h2>Come and sit on it</h2><p class="ad">${VISIT.address}</p><p>${VISIT.hours}</p><p>Phone ${VISIT.phone}</p><button class="btn wa" data-chat>Ask us on WhatsApp</button><p class="fine">Sample details. A real shop's own go here.</p></div>
    <ul>${VISIT.promises.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join("")}</ul></section>`;
}
