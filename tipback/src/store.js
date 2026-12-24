// What this browser remembers: basket, your door, orders placed, and the owner's changes. All of it stays on this device.
import { ITEMS, ORDERS, DOORS } from "./data.js";
const KEY = "tipback-demo-1"; let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
export const db = { basket: [], door: 0, orders: [], doors: [], price: {}, out: {}, st: {}, ...mem };
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
export const price = (i) => db.price[i.id] ?? i.price, soldOut = (i) => !!db.out[i.id];
export const orders = () => [...db.orders, ...ORDERS].map((o) => ({ ...o, st: db.st[o.no] ?? o.st }));
export const doors = () => [...DOORS, ...db.doors];
export const wipe = () => { try { localStorage.removeItem(KEY); } catch {} Object.assign(db, { basket: [], door: 0, orders: [], doors: [], price: {}, out: {}, st: {} }); };
export const rupees = (n) => "₹" + n.toLocaleString("en-IN");
export const cheapest = Math.min(...ITEMS.map((i) => i.price));
