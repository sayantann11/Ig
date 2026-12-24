// The sum behind "Will it fit my door?". A piece goes in along one of its sizes; the other two must fit the opening.
export const WAYS = [
  { name: "upright", go: "Stand it up", across: "D", up: "H", along: "L" },
  { name: "tipped on its back", go: "Tip it back", across: "H", up: "D", along: "L" },
  { name: "on one end", go: "Stand it on end", across: "D", up: "L", along: "H" },
  { name: "on one end, turned", go: "Turn it on end", across: "H", up: "L", along: "D" },
];
export const DOOR_H = 205;
export const spare = (s, way, W, T = DOOR_H) => Math.min(W - s[WAYS[way].across], T - s[WAYS[way].up]);
// first way that fits, in the order a person would try them
export function fits(s, W, T = DOOR_H) {
  if (!s.whole) return { ok: true, parts: true };
  const way = WAYS.findIndex((_, i) => spare(s, i, W, T) >= 0), all = WAYS.map((_, i) => spare(s, i, W, T));
  return way < 0 ? { ok: false, short: -Math.max(...all) } : { ok: true, way, gap: all[way] };
}
