// The door question, and the bridge to the 3D hallway (../hall.js).
import { db, save, soldOut } from "../store.js";
import { $, chosen, show, toast, filming, calm } from "./ui.js";
import { product } from "./product.js";
import { add } from "./basket.js";
import { hall } from "../hall.js";

export const at = { cur: null };
export let asking = null;
export function askDoor(i) { asking = i; $("#dIn").value = db.door || ""; $("#dHelp").textContent = "Measure the opening, frame to frame."; $("#dGo").textContent = i ? "Check my door" : "Save my door"; show($("#door")); }
export function gotDoor(v) { v = Math.round(+v); if (!(v >= 50 && v <= 200)) return false; db.door = v; if (!filming) db.doors.push(v); save(); return true; }
$("#dGo").onclick = () => { if (!gotDoor($("#dIn").value)) { $("#dHelp").textContent = "Type a width between 50 and 200 cm."; return $("#dIn").focus(); } $("#door").close(); if (asking) check(asking); else { dispatchEvent(new Event("redraw")); toast(`Your door: ${db.door} cm`); } };
$("#dIn").onkeydown = (e) => e.key === "Enter" && $("#dGo").click();
export const H = hall({ filming, calm, onChange: () => askDoor(at.cur), onClose: () => at.cur && location.hash.startsWith("#/p/") && product(at.cur.id), onAdd: (gap) => { H.close(); if (soldOut(at.cur)) return toast(`${at.cur.name} is sold out for now`); add(at.cur, gap); } });
export const check = (i) => { at.cur = i; return H.open(i, i.cols[chosen[i.id] ?? 0].hex, db.door, soldOut(i)); };
