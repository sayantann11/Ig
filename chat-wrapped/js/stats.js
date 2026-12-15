// Turns parsed messages into the numbers shown on the Wrapped cards.

const STOP = new Set(`a an the and or but if so to of in on at for with from by is are was were be been am i me my you your u ur we us our he she it they them this that these those it's im i'm its not no yes ok okay oh do did does done have has had will would can could just like what when where who why how then than there here also too very all any some more much one get got go going gonna know yeah ya yes haan han ha hai hain ho hoga hogi tha thi the ka ki ke ko se me mai main mein tu tum tera teri mera meri apna kya kyu kyun kab kaha kaise toh to bhi na nahi nhi ni nai h k hm hmm acha accha achha thik theek ek aur par pe bas bhi wo woh ye yeh unka uska usko isko abhi phir fir kar karo kr krna karna raha rahi rhe hu hun hoon aa ja jaa de do le lo diya kiya gaya gya bol bolo sab koi kuch wala wali vala vali please pls thanks thank media omitted message deleted null near because which think might little instead should about after before really still into been them their`.split(/\s+/));

const EMOJI = /\p{Extended_Pictographic}/u;
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

function graphemes(s) {
  return seg ? [...seg.segment(s)].map((x) => x.segment) : [...s];
}

const DAY = 86400000;
const GAP_NEW_CONVO = 4 * 3600000; // 4h of silence = a new conversation
const MAX_REPLY = 12 * 3600000;

function dayKey(d) { return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; }
function top(map, n) { return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n); }
function inc(map, k, by = 1) { map.set(k, (map.get(k) || 0) + by); }

export function pickYear(messages) {
  const counts = new Map();
  for (const m of messages) inc(counts, m.date.getFullYear());
  return top(counts, 1)[0]?.[0] ?? new Date().getFullYear();
}

export function yearsIn(messages) {
  return [...new Set(messages.map((m) => m.date.getFullYear()))].sort();
}

export function computeStats(allMessages, year) {
  const messages = allMessages.filter((m) => m.date.getFullYear() === year).sort((a, b) => a.date - b.date);
  const people = new Map(); // name -> per-person stats
  const P = (name) => {
    if (!people.has(name)) people.set(name, { name, messages: 0, words: 0, chars: 0, starts: 0, replyTotal: 0, replyCount: 0, night: 0, sorry: 0, love: 0, laughs: 0, media: 0, deleted: 0, emojis: new Map() });
    return people.get(name);
  };

  const months = new Array(12).fill(0);
  const hours = new Array(24).fill(0);
  const weekdays = new Array(7).fill(0);
  const days = new Map();
  const words = new Map();
  const emojis = new Map();
  let totalWords = 0, nightTotal = 0, laughsTotal = 0, loveTotal = 0;
  let prev = null;

  for (const m of messages) {
    const p = P(m.author);
    p.messages++;
    months[m.date.getMonth()]++;
    hours[m.date.getHours()]++;
    weekdays[m.date.getDay()]++;
    inc(days, dayKey(m.date));
    const h = m.date.getHours();
    if (h < 4) { p.night++; nightTotal++; }
    if (m.media) p.media++;
    if (m.deleted) p.deleted++;

    if (!prev || m.date - prev.date > GAP_NEW_CONVO) p.starts++;
    else if (prev.author !== m.author && m.date - prev.date < MAX_REPLY) {
      p.replyTotal += m.date - prev.date; p.replyCount++;
    }
    prev = m;

    const t = m.text;
    if (!t) continue;
    const lower = t.toLowerCase();
    if (/\b(sorry|sry|maaf|mafi)\b/.test(lower)) p.sorry++;
    if (/\b(love you|luv u|love u|miss you|miss u|ily)\b/.test(lower)) { p.love++; loveTotal++; }
    const laugh = (lower.match(/\b(ha){2,}h?\b|\bhehe+\b|\blol+\b|\blmao+\b|\brofl\b/g) || []).length + (t.match(/😂|🤣/g) || []).length;
    p.laughs += laugh; laughsTotal += laugh;

    for (const g of graphemes(t)) if (EMOJI.test(g)) { inc(emojis, g); inc(p.emojis, g); }
    const ws = lower.replace(/https?:\/\/\S+/g, ' ').match(/[\p{L}']+/gu) || [];
    p.words += ws.length; p.chars += t.length; totalWords += ws.length;
    for (const w of ws) if (w.length > 2 && !STOP.has(w)) inc(words, w);
  }

  // longest streak of consecutive days with at least one message
  const dayTimes = [...days.keys()].map((k) => { const [y, mo, d] = k.split('-').map(Number); return new Date(y, mo, d).getTime(); }).sort((a, b) => a - b);
  let streak = 0, best = 0, bestEnd = null, last = null;
  for (const t of dayTimes) {
    streak = last !== null && Math.round((t - last) / DAY) === 1 ? streak + 1 : 1;
    if (streak > best) { best = streak; bestEnd = t; }
    last = t;
  }

  const ranked = [...people.values()].sort((a, b) => b.messages - a.messages);
  for (const p of ranked) {
    p.avgReplyMin = p.replyCount ? p.replyTotal / p.replyCount / 60000 : null;
    p.avgWords = p.messages ? p.words / p.messages : 0;
    p.topEmoji = top(p.emojis, 1)[0]?.[0] || null;
  }

  const total = messages.length;
  const biggestDay = top(days, 1)[0];
  const activeDays = days.size;
  const busiestMonth = months.indexOf(Math.max(...months));
  const busiestHour = hours.indexOf(Math.max(...hours));
  const busiestWeekday = weekdays.indexOf(Math.max(...weekdays));

  return {
    year, total, totalWords, activeDays,
    perDay: activeDays ? total / 365 : 0,
    people: ranked,
    months, hours, weekdays, busiestMonth, busiestHour, busiestWeekday,
    biggestDay: biggestDay ? { key: biggestDay[0], count: biggestDay[1] } : null,
    streak: { days: best, end: bestEnd ? new Date(bestEnd) : null },
    topEmojis: top(emojis, 6),
    topWords: top(words, 8),
    nightShare: total ? nightTotal / total : 0,
    laughs: laughsTotal, love: loveTotal,
    awards: awards(ranked),
  };
}

function maxBy(list, f, min = -Infinity) {
  let best = null, v = min;
  for (const x of list) { const y = f(x); if (y != null && y > v) { v = y; best = x; } }
  return best;
}

function awards(ranked) {
  const ppl = ranked.filter((p) => p.messages >= 20);
  if (!ppl.length) return [];
  const out = [];
  const add = (who, title, line) => who && out.push({ name: who.name, title, line });
  add(ranked[0], 'The Chatterbox', `${fmt(ranked[0].messages)} messages`);
  add(maxBy(ppl, (p) => p.starts), 'The Starter', 'Breaks the silence first');
  const fast = maxBy(ppl.filter((p) => p.avgReplyMin != null), (p) => -p.avgReplyMin);
  add(fast, 'The Speedster', fast ? `Replies in ${dur(fast.avgReplyMin)}` : '');
  add(maxBy(ppl, (p) => p.night / p.messages), 'The Night Owl', 'Most active after midnight');
  add(maxBy(ppl, (p) => p.avgWords), 'The Novelist', 'Longest messages');
  add(maxBy(ppl, (p) => p.sorry, 0), 'The Apologiser', 'Says sorry the most');
  add(maxBy(ppl, (p) => p.laughs, 0), 'The Laugh Track', 'Laughs the most');
  // one award per person where possible
  const seen = new Set(), final = [];
  for (const a of out) if (!seen.has(a.name)) { seen.add(a.name); final.push(a); }
  for (const a of out) if (final.length < Math.min(4, out.length) && !final.includes(a)) final.push(a);
  return final.slice(0, 4);
}

export function fmt(n) { return Math.round(n).toLocaleString('en-IN'); }
export function dur(min) {
  if (min == null) return '–';
  if (min < 1) return `${Math.max(1, Math.round(min * 60))} sec`;
  if (min < 60) return `${Math.round(min)} min`;
  const h = min / 60;
  return `${h < 10 ? h.toFixed(1) : Math.round(h)} hr`;
}
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function hourLabel(h) { const s = h % 12 || 12; return `${s} ${h < 12 ? 'AM' : 'PM'}`; }
