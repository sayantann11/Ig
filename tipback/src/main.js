// Moving between pages, and the few clicks that belong to no single page. Every screen lives in its own file in parts/.
import "./style.css";
import gsap from "gsap";
import { CATS, item, SHOP } from "./data.js";
import { DOOR_H } from "./fit.js";
import { db, save, orders, wipe } from "./store.js";
import { $, $$, page, pic, swap, chosen, show, toast, filming } from "./parts/ui.js";
import { home } from "./parts/home.js";
import { F, shop } from "./parts/list.js";
import { product, setCol } from "./parts/product.js";
import { add, count, basket } from "./parts/basket.js";
import { owner, STEPS } from "./parts/owner.js";
import { askDoor, gotDoor, check, H } from "./parts/door.js";

/* ---------- moving around ---------- */
page.addEventListener("submit", (e) => { if (!e.target.matches(".mydoor")) return; e.preventDefault(); if (!gotDoor($("input", e.target).value)) return toast("Type a width between 50 and 200 cm"); F.fit = true; F.cat = "sofas"; F.q = F.col = ""; F.max = 0; if (location.hash === "#/shop/sofas") route(); else location.hash = "#/shop/sofas"; });
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-door], [data-clear], [data-hero], [data-no], [data-wipe], [data-chat]"); if (!t) return;
  if ("door" in t.dataset) askDoor(location.hash.startsWith("#/shop") ? null : item("mira"));
  if ("chat" in t.dataset) toast("In a real shop, this opens your WhatsApp");
  if ("clear" in t.dataset) { Object.assign(F, { col: "", max: 0, fit: false, q: "" }); $("#find input").value = ""; shop(); }
  if (t.dataset.hero) { const n = +t.dataset.hero, m = item("mira"), im = $(".hero picture img"); chosen.mira = n; for (const b of $$("[data-hero]")) b.setAttribute("aria-pressed", b === t); $(".tint b").textContent = m.cols[n].name; const wide = matchMedia("(min-width: 800px)").matches, box = $(".pics"); const r = t.getBoundingClientRect(); swap(box, pic("mira", wide ? "hero" : "main", n), `Mira sofa in ${m.cols[n].name}`, [r.left + r.width / 2, r.top + r.height / 2]); }
  if (t.dataset.no) { const o = orders().find((x) => x.no === +t.dataset.no); db.st[o.no] = (o.st + 1) % 3; save(); t.textContent = STEPS[db.st[o.no]]; t.className = `chip s${db.st[o.no]}`; }
  if ("wipe" in t.dataset) { wipe(); count(); owner(); toast("Demo reset"); }
});
addEventListener("popstate", () => H.S.open && H.close()); // phone Back closes the door check, not the page
$("#find").onsubmit = (e) => { e.preventDefault(); $("#find input").blur(); }; $("#find input").oninput = (e) => { F.q = e.target.value; F.cat = ""; if (location.hash !== "#/shop") { history.pushState(null, "", "#/shop"); route(false); $("#find input").focus(); } else shop(); };
$("#cart").onclick = () => { basket(); show($("#basket")); };
$("nav").innerHTML = CATS.map(([k, n]) => `<a href="#/shop/${k}">${n}</a>`).join("");
function route(top = true) {
  const [, a, b] = location.hash.split("/"); H.close(true); document.body.dataset.at = a || "home";
  if (a === "shop") { F.cat = CATS.some((c) => c[0] === b) ? b : ""; if (F.cat) { F.q = ""; $("#find input").value = ""; } shop(); } else if (a === "p") product(b); else if (a === "owner") owner(); else home();
  for (const l of $$("nav a")) l.toggleAttribute("aria-current", a === "shop" && l.hash.endsWith("/" + b)); if (top) { scrollTo(0, 0); }
  document.title = a === "p" && item(b) ? `${item(b).name}, ${item(b).kind} | ${SHOP}` : a === "owner" ? `Owner's side | ${SHOP}` : `${SHOP}, furniture that gets through your door`;
}
addEventListener("redraw", () => route(false)); addEventListener("hashchange", () => { for (const d of $$("dialog[open]")) d.close(); route(); }); count(); route();
if (filming) {
  gsap.ticker.remove(gsap.updateRoot);
  const step = (t, paint = true) => { gsap.updateRoot(t); for (const a of document.getAnimations()) { a.t0 ??= t; a.pause(); const e = a.effect.getComputedTiming().endTime, k = (t - a.t0) * 1000; if (k >= e) a.finish(); else a.currentTime = k; } if (paint) H.draw(t); };
  window.__film = { step, seek: (t) => step(t) }; window.__app = { gsap, H, db, chosen, setCol, check, add, go: (h) => { location.hash = h; }, item, DOOR_H }; step(0);
}
