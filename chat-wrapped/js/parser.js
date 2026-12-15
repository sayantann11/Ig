// Parses a WhatsApp chat export (.txt) into messages.
// Handles Android ("31/12/25, 9:15 pm - Name: text") and
// iPhone ("[31/12/25, 9:15:42 PM] Name: text") exports, 12h and 24h clocks,
// and day-first or month-first dates. Runs entirely in the browser.

const INVISIBLE = /[‎‏‪-‮⁦-⁩﻿]/g;
const SPACES = /[  ]/g;

const ANDROID = /^(\d{1,4})[\/.\-](\d{1,2})[\/.\-](\d{1,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?\s?m\.?)?\s+[-–]\s+(.*)$/i;
const IOS = /^\[(\d{1,4})[\/.\-](\d{1,2})[\/.\-](\d{1,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?\s?m\.?)?\]\s+(.*)$/i;

const MEDIA = /^(<media omitted>|<attached:.*>|(image|video|audio|sticker|gif|document|contact card) omitted|.*\(file attached\))$/i;
const DELETED = /^(this message was deleted|you deleted this message)$/i;

function matchLine(line) {
  return ANDROID.exec(line) || IOS.exec(line);
}

function detectDayFirst(heads) {
  let dayFirst = 0, monthFirst = 0;
  for (const [a, b] of heads) {
    if (a > 12 && a <= 31) dayFirst++;
    if (b > 12 && b <= 31) monthFirst++;
  }
  if (monthFirst > dayFirst) return false;
  return true; // default: day first (India, UK, most of the world)
}

export function parseChat(raw) {
  const text = raw.replace(INVISIBLE, '').replace(SPACES, ' ').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  const rows = [];
  const heads = [];

  for (const line of lines) {
    const m = matchLine(line);
    if (m) {
      const a = +m[1], b = +m[2];
      if (m[1].length !== 4) heads.push([a, b]);
      rows.push({ m, extra: [] });
    } else if (rows.length && line.length) {
      rows[rows.length - 1].extra.push(line);
    }
  }
  if (!rows.length) return { messages: [], people: [] };

  const dayFirst = detectDayFirst(heads);
  const messages = [];

  for (const { m, extra } of rows) {
    let [, p1, p2, p3, hh, mm, ss, ampm, rest] = m;
    let year, month, day;
    if (p1.length === 4) { year = +p1; month = +p2; day = +p3; }
    else {
      year = +p3; if (year < 100) year += 2000;
      if (dayFirst) { day = +p1; month = +p2; } else { month = +p1; day = +p2; }
    }
    let hour = +hh;
    if (ampm) {
      const pm = /p/i.test(ampm);
      if (pm && hour < 12) hour += 12;
      if (!pm && hour === 12) hour = 0;
    }
    const date = new Date(year, month - 1, day, hour, +mm, ss ? +ss : 0);
    if (isNaN(date)) continue;

    const sep = rest.indexOf(': ');
    if (sep < 1) continue; // system line: "X added Y", encryption notice, etc.
    const author = rest.slice(0, sep).trim();
    let body = [rest.slice(sep + 2), ...extra].join('\n').trim();
    const media = MEDIA.test(body);
    const deleted = DELETED.test(body);
    messages.push({ date, author, text: media || deleted ? '' : body, media, deleted });
  }

  const people = [...new Set(messages.map((x) => x.author))];
  return { messages, people };
}
