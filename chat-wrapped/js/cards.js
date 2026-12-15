// Draws each Wrapped card on a 1080x1920 canvas. The same code powers the
// in-app story viewer, the downloadable share images and the reel frames.
import { fmt, dur, MONTHS, MONTHS_LONG, WEEKDAYS, hourLabel } from './stats.js';

export const W = 1080, H = 1920;
export const FONT = '"Inter", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const BRAND = 'ChatWrapped';

const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const seg = (t, a, b) => ease((t - a) / (b - a));

const THEMES = {
  intro: ['#7c3aed', '#db2777', '#f472b6'],
  total: ['#065f46', '#10b981', '#a7f3d0'],
  talkers: ['#9a3412', '#f97316', '#fed7aa'],
  starter: ['#1e3a8a', '#3b82f6', '#bfdbfe'],
  speed: ['#854d0e', '#eab308', '#fef08a'],
  emoji: ['#831843', '#ec4899', '#fbcfe8'],
  words: ['#134e4a', '#14b8a6', '#99f6e4'],
  night: ['#020617', '#312e81', '#a5b4fc'],
  months: ['#4c1d95', '#8b5cf6', '#ddd6fe'],
  streak: ['#7f1d1d', '#ef4444', '#fecaca'],
  awards: ['#111827', '#b45309', '#fde68a'],
  summary: ['#0b0b12', '#1f1147', '#c4b5fd'],
};

export function buildCards(s, title) {
  const cards = [{ type: 'intro', title }];
  cards.push({ type: 'total' });
  if (s.people.length > 1) cards.push({ type: 'talkers' });
  if (s.people.length > 1) cards.push({ type: 'starter' });
  if (s.people.some((p) => p.avgReplyMin != null)) cards.push({ type: 'speed' });
  if (s.topEmojis.length) cards.push({ type: 'emoji' });
  if (s.topWords.length) cards.push({ type: 'words' });
  cards.push({ type: 'night' });
  cards.push({ type: 'months' });
  if (s.streak.days > 1) cards.push({ type: 'streak' });
  if (s.awards.length) cards.push({ type: 'awards' });
  cards.push({ type: 'summary', title });
  return cards;
}

function bg(ctx, theme, t, seed) {
  const [a, b, c] = THEMES[theme];
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, a); g.addColorStop(1, b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // soft floating blobs
  const drift = Math.sin(t * Math.PI) * 40;
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = c;
  circle(ctx, W * 0.9 + drift, H * 0.12 + seed * 30, 300);
  ctx.globalAlpha = 0.14;
  circle(ctx, W * 0.05 - drift, H * 0.82, 380);
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#ffffff';
  circle(ctx, W * 0.55, H * 0.5 + drift, 520);
  ctx.restore();
}

function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

function text(ctx, str, x, y, size, opts = {}) {
  const { weight = 800, color = '#fff', align = 'left', alpha = 1, maxWidth = W - 160, dy = 0 } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  let s = size;
  ctx.font = `${weight} ${s}px ${FONT}`;
  while (ctx.measureText(str).width > maxWidth && s > 20) { s -= 4; ctx.font = `${weight} ${s}px ${FONT}`; }
  ctx.fillText(str, x, y + dy);
  ctx.restore();
  return s;
}

function wrap(ctx, str, x, y, size, lineH, maxWidth, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight || 600} ${size}px ${FONT}`;
  const words = str.split(' ');
  let line = '', lines = [];
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  ctx.restore();
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, { ...opts, maxWidth }));
  return lines.length;
}

function kicker(ctx, str, t) {
  text(ctx, str.toUpperCase(), 80, 300, 40, { weight: 700, alpha: seg(t, 0, 0.3) * 0.85, dy: (1 - seg(t, 0, 0.3)) * 20 });
}

function footer(ctx, s) {
  text(ctx, `${BRAND} · ${s.year}`, 80, H - 90, 34, { weight: 700, alpha: 0.75 });
  text(ctx, 'open source', W - 80, H - 90, 30, { weight: 600, alpha: 0.6, align: 'right' });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function bars(ctx, rows, t, y0, opts = {}) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  const rowH = opts.rowH || 170;
  rows.forEach((r, i) => {
    const p = seg(t, 0.15 + i * 0.1, 0.65 + i * 0.1);
    const y = y0 + i * rowH;
    text(ctx, r.label, 80, y, 50, { weight: 800, alpha: p, maxWidth: 560 });
    text(ctx, r.valueLabel, W - 80, y, 50, { weight: 800, alpha: p, align: 'right', maxWidth: 380 });
    ctx.save();
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#fff';
    roundRect(ctx, 80, y + 30, W - 160, 44, 22); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(255,255,255,0.75)';
    roundRect(ctx, 80, y + 30, Math.max(44, (W - 160) * (r.value / max) * p), 44, 22); ctx.fill();
    ctx.restore();
  });
}

export function drawCard(ctx, card, s, t = 1) {
  ctx.save();
  const draw = DRAW[card.type];
  draw(ctx, card, s, t);
  if (card.type !== 'summary') footer(ctx, s);
  ctx.restore();
}

const DRAW = {
  intro(ctx, card, s, t) {
    bg(ctx, 'intro', t, 0);
    text(ctx, 'YOUR', 80, 620, 90, { weight: 900, alpha: seg(t, 0, 0.3), dy: (1 - seg(t, 0, 0.3)) * 40 });
    text(ctx, String(s.year), 70, 900, 300, { weight: 900, alpha: seg(t, 0.1, 0.45), dy: (1 - seg(t, 0.1, 0.45)) * 60 });
    text(ctx, 'CHAT, WRAPPED', 80, 1040, 96, { weight: 900, alpha: seg(t, 0.25, 0.6) });
    wrap(ctx, card.title || 'Your chat', 80, 1220, 64, 80, W - 160, { weight: 700, alpha: seg(t, 0.4, 0.8) });
    text(ctx, `${s.people.length} ${s.people.length === 1 ? 'person' : 'people'} · ${fmt(s.total)} messages`, 80, 1420, 44, { weight: 600, alpha: seg(t, 0.5, 0.9) * 0.85 });
    text(ctx, 'Tap to begin  →', 80, 1640, 44, { weight: 700, alpha: seg(t, 0.7, 1) * (0.6 + 0.4 * Math.sin(t * 6)) });
  },
  total(ctx, card, s, t) {
    bg(ctx, 'total', t, 1);
    kicker(ctx, 'This year you sent', t);
    const n = s.total * seg(t, 0.1, 0.7);
    text(ctx, fmt(n), 70, 760, 260, { weight: 900, maxWidth: W - 140 });
    text(ctx, 'messages', 80, 880, 90, { weight: 800, alpha: seg(t, 0.2, 0.5) });
    wrap(ctx, `That's about ${fmt(s.perDay)} a day, and ${fmt(s.totalWords)} words in total.`, 80, 1140, 60, 78, W - 160, { weight: 700, alpha: seg(t, 0.45, 0.85) });
    wrap(ctx, `You talked on ${s.activeDays} of 365 days.`, 80, 1420, 56, 72, W - 160, { weight: 600, alpha: seg(t, 0.6, 1) * 0.9 });
  },
  talkers(ctx, card, s, t) {
    bg(ctx, 'talkers', t, 2);
    kicker(ctx, 'Who talks the most', t);
    const top = s.people[0];
    const share = Math.round((top.messages / s.total) * 100);
    wrap(ctx, `${top.name} sent ${share}% of all messages`, 80, 470, 80, 96, W - 160, { weight: 900, alpha: seg(t, 0.05, 0.35) });
    bars(ctx, s.people.slice(0, 5).map((p) => ({ label: p.name, value: p.messages, valueLabel: fmt(p.messages) })), t, 820);
  },
  starter(ctx, card, s, t) {
    bg(ctx, 'starter', t, 3);
    kicker(ctx, 'Who texts first', t);
    const ppl = [...s.people].sort((a, b) => b.starts - a.starts);
    const total = ppl.reduce((x, p) => x + p.starts, 0) || 1;
    const top = ppl[0];
    text(ctx, `${Math.round((top.starts / total) * 100)}%`, 70, 680, 280, { weight: 900, alpha: seg(t, 0.05, 0.4) });
    wrap(ctx, `of conversations were started by ${top.name}.`, 80, 820, 66, 82, W - 160, { weight: 800, alpha: seg(t, 0.2, 0.5) });
    bars(ctx, ppl.slice(0, 4).map((p) => ({ label: p.name, value: p.starts, valueLabel: `${Math.round((p.starts / total) * 100)}%` })), t, 1130, { rowH: 150 });
  },
  speed(ctx, card, s, t) {
    bg(ctx, 'speed', t, 4);
    kicker(ctx, 'Reply speed', t);
    const ppl = s.people.filter((p) => p.avgReplyMin != null).sort((a, b) => a.avgReplyMin - b.avgReplyMin);
    const fast = ppl[0];
    text(ctx, dur(fast.avgReplyMin), 70, 640, 220, { weight: 900, alpha: seg(t, 0.05, 0.4), color: '#1c1917' });
    wrap(ctx, `${fast.name} replies the fastest. Average time to reply:`, 80, 790, 62, 78, W - 160, { weight: 800, alpha: seg(t, 0.2, 0.5), color: '#1c1917' });
    ppl.slice(0, 5).forEach((p, i) => {
      const a = seg(t, 0.35 + i * 0.1, 0.7 + i * 0.1);
      const y = 1100 + i * 130;
      ctx.save(); ctx.globalAlpha = a * 0.25; ctx.fillStyle = '#1c1917'; roundRect(ctx, 80, y - 80, W - 160, 110, 30); ctx.fill(); ctx.restore();
      text(ctx, p.name, 120, y - 6, 50, { weight: 800, alpha: a, color: '#1c1917', maxWidth: 560 });
      text(ctx, dur(p.avgReplyMin), W - 120, y - 6, 50, { weight: 900, alpha: a, color: '#1c1917', align: 'right' });
    });
  },
  emoji(ctx, card, s, t) {
    bg(ctx, 'emoji', t, 5);
    kicker(ctx, 'Your top emojis', t);
    const [first, ...rest] = s.topEmojis;
    const pop = seg(t, 0.05, 0.4);
    text(ctx, first[0], W / 2, 860, 360 * (0.6 + 0.4 * pop), { weight: 400, align: 'center', alpha: pop, maxWidth: W });
    text(ctx, `used ${fmt(first[1])} times`, W / 2, 1000, 58, { weight: 800, align: 'center', alpha: seg(t, 0.25, 0.5) });
    rest.slice(0, 5).forEach(([e, c], i) => {
      const a = seg(t, 0.35 + i * 0.08, 0.65 + i * 0.08);
      const x = 160 + i * 190;
      text(ctx, e, x, 1300, 130, { weight: 400, align: 'center', alpha: a, maxWidth: 200 });
      text(ctx, fmt(c), x, 1400, 40, { weight: 700, align: 'center', alpha: a * 0.9, maxWidth: 190 });
    });
  },
  words(ctx, card, s, t) {
    bg(ctx, 'words', t, 6);
    kicker(ctx, 'Words you couldn\'t stop saying', t);
    s.topWords.slice(0, 7).forEach(([w, c], i) => {
      const a = seg(t, 0.08 + i * 0.08, 0.4 + i * 0.08);
      const size = i === 0 ? 150 : Math.max(64, 110 - i * 8);
      const y = 560 + i * 165 + (i === 0 ? 40 : 60);
      text(ctx, `${i + 1}`, 80, y, 44, { weight: 700, alpha: a * 0.7 });
      text(ctx, w, 160, y, size, { weight: 900, alpha: a, dy: (1 - a) * 30, maxWidth: 640 });
      text(ctx, fmt(c), W - 80, y, 44, { weight: 700, alpha: a * 0.8, align: 'right' });
    });
  },
  night(ctx, card, s, t) {
    bg(ctx, 'night', t, 7);
    // stars
    ctx.save(); ctx.fillStyle = '#fff';
    for (let i = 0; i < 60; i++) { ctx.globalAlpha = (0.2 + ((i * 37) % 10) / 14) * seg(t, 0, 0.4); circle(ctx, (i * 173) % W, (i * 311) % 900 + 120, 2 + (i % 3)); }
    ctx.restore();
    text(ctx, '🌙', W - 120, 330, 140, { weight: 400, align: 'right', alpha: seg(t, 0, 0.4) });
    kicker(ctx, 'After midnight', t);
    text(ctx, `${Math.round(s.nightShare * 100 * seg(t, 0.1, 0.6))}%`, 70, 680, 280, { weight: 900 });
    wrap(ctx, 'of your messages were sent between midnight and 4 AM.', 80, 820, 62, 78, W - 160, { weight: 800, alpha: seg(t, 0.2, 0.5) });
    const owl = [...s.people].sort((a, b) => b.night / b.messages - a.night / a.messages)[0];
    if (owl) wrap(ctx, `Biggest night owl: ${owl.name} 🦉`, 80, 1070, 58, 74, W - 160, { weight: 800, alpha: seg(t, 0.35, 0.65) });
    // 24h activity strip
    const max = Math.max(...s.hours, 1);
    const bw = (W - 160) / 24;
    s.hours.forEach((v, h) => {
      const p = seg(t, 0.4 + h * 0.01, 0.8 + h * 0.01);
      const bh = 380 * (v / max) * p;
      ctx.save(); ctx.fillStyle = h < 4 ? '#a5b4fc' : 'rgba(255,255,255,0.35)';
      roundRect(ctx, 80 + h * bw + 4, 1640 - bh, bw - 8, Math.max(6, bh), 8); ctx.fill(); ctx.restore();
    });
    text(ctx, '12 AM', 80, 1700, 32, { weight: 600, alpha: 0.7 });
    text(ctx, '12 PM', W / 2, 1700, 32, { weight: 600, alpha: 0.7, align: 'center' });
    text(ctx, `Busiest hour: ${hourLabel(s.busiestHour)}`, W - 80, 1700, 32, { weight: 700, alpha: 0.85, align: 'right' });
  },
  months(ctx, card, s, t) {
    bg(ctx, 'months', t, 8);
    kicker(ctx, 'Your busiest month', t);
    text(ctx, MONTHS_LONG[s.busiestMonth], 70, 560, 170, { weight: 900, alpha: seg(t, 0.05, 0.4) });
    if (s.biggestDay) {
      const [y, m, d] = s.biggestDay.key.split('-').map(Number);
      const date = new Date(y, m, d);
      wrap(ctx, `Biggest day: ${d} ${MONTHS[m]}, a ${WEEKDAYS[date.getDay()]}, with ${fmt(s.biggestDay.count)} messages.`, 80, 700, 56, 72, W - 160, { weight: 700, alpha: seg(t, 0.2, 0.5) });
    }
    const max = Math.max(...s.months, 1);
    const bw = (W - 160) / 12;
    s.months.forEach((v, i) => {
      const p = seg(t, 0.3 + i * 0.03, 0.7 + i * 0.03);
      const bh = 640 * (v / max) * p;
      ctx.save(); ctx.fillStyle = i === s.busiestMonth ? '#ffffff' : 'rgba(255,255,255,0.4)';
      roundRect(ctx, 80 + i * bw + 6, 1620 - bh, bw - 12, Math.max(8, bh), 14); ctx.fill(); ctx.restore();
      text(ctx, MONTHS[i][0], 80 + i * bw + bw / 2, 1690, 36, { weight: 700, align: 'center', alpha: 0.8 });
    });
  },
  streak(ctx, card, s, t) {
    bg(ctx, 'streak', t, 9);
    kicker(ctx, 'Longest streak', t);
    text(ctx, '🔥', W - 120, 340, 150, { weight: 400, align: 'right', alpha: seg(t, 0, 0.4) });
    text(ctx, fmt(s.streak.days * seg(t, 0.1, 0.6)), 70, 860, 400, { weight: 900 });
    text(ctx, 'days in a row', 80, 1000, 90, { weight: 900, alpha: seg(t, 0.25, 0.5) });
    if (s.streak.end) {
      const end = s.streak.end, start = new Date(end.getTime() - (s.streak.days - 1) * 86400000);
      wrap(ctx, `From ${start.getDate()} ${MONTHS[start.getMonth()]} to ${end.getDate()} ${MONTHS[end.getMonth()]}, not a single day without talking.`, 80, 1230, 58, 76, W - 160, { weight: 700, alpha: seg(t, 0.4, 0.8) });
    }
  },
  awards(ctx, card, s, t) {
    bg(ctx, 'awards', t, 10);
    kicker(ctx, 'And the awards go to', t);
    s.awards.forEach((a, i) => {
      const p = seg(t, 0.1 + i * 0.15, 0.45 + i * 0.15);
      const y = 440 + i * 330;
      ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, 80, y, W - 160, 280, 40); ctx.fill(); ctx.restore();
      text(ctx, ['🏆', '⚡', '🦉', '📜'][i] || '⭐', 130, y + 170, 110, { weight: 400, alpha: p });
      text(ctx, a.title, 290, y + 105, 60, { weight: 900, alpha: p, color: '#fde68a', maxWidth: W - 420 });
      text(ctx, a.name, 290, y + 180, 56, { weight: 800, alpha: p, maxWidth: W - 420 });
      text(ctx, a.line, 290, y + 240, 38, { weight: 600, alpha: p * 0.8, maxWidth: W - 420 });
    });
  },
  summary(ctx, card, s, t) {
    bg(ctx, 'summary', t, 11);
    text(ctx, `${s.year} WRAPPED`, 80, 220, 52, { weight: 800, alpha: 0.9, color: '#c4b5fd' });
    wrap(ctx, card.title || 'Our chat', 80, 340, 84, 98, W - 160, { weight: 900 });
    const cells = [
      ['Messages', fmt(s.total)],
      ['Top talker', s.people[0]?.name || '–'],
      ['Top emoji', s.topEmojis[0]?.[0] || '–'],
      ['Top word', s.topWords[0]?.[0] || '–'],
      ['Busiest month', MONTHS_LONG[s.busiestMonth]],
      ['Longest streak', `${s.streak.days} days`],
      ['After midnight', `${Math.round(s.nightShare * 100)}%`],
      ['Days talked', `${s.activeDays}`],
    ];
    cells.forEach(([k, v], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 80 + col * 470, y = 560 + row * 270;
      const p = seg(t, 0.05 + i * 0.06, 0.4 + i * 0.06);
      ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = 'rgba(255,255,255,0.08)'; roundRect(ctx, x, y, 450, 240, 36); ctx.fill(); ctx.restore();
      text(ctx, k.toUpperCase(), x + 40, y + 80, 30, { weight: 700, alpha: p * 0.7, maxWidth: 380 });
      text(ctx, v, x + 40, y + 180, 72, { weight: 900, alpha: p, maxWidth: 380 });
    });
    text(ctx, `Made with ${BRAND}`, 80, H - 150, 40, { weight: 800, alpha: 0.9 });
    text(ctx, 'Free and open source · your chat never leaves your phone', 80, H - 90, 30, { weight: 600, alpha: 0.65, maxWidth: W - 160 });
  },
};
