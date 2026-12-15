// Builds a made-up group chat in WhatsApp's Android export format, so people
// can try ChatWrapped without uploading anything. All names and lines are fictional.

function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const CAST = {
  Aarav: { weight: 1.5, hours: [10, 23], lines: ['bhai kal ka plan kya hai', 'scene kya hai aaj', 'chalo chai pe milte hai ☕', 'bro this is insane 🔥', 'koi online hai?', 'match dekh rahe ho?? 🏏', 'momos? momos. 🥟', 'ok final: Saturday 7 pm', 'haha bhai 😂', 'ye dekh 👇', 'kaun aa raha hai bolo jaldi', 'traffic is killing me 😭', 'weekend pe Goa?? 🌴', 'I am SO in', 'arey yaar 🤦‍♂️'] },
  Diya: { weight: 1.1, hours: [7, 21], lines: ['good morning people ☀️', 'guys wake up 😤', 'who is free tonight? ✨', 'I made a plan, don\'t argue 💅', 'omg 💀💀', 'sending pics in a sec 📸', 'this is so us 😭😭', 'okay but why is this so true', 'reminder: dinner at 8 ✨', 'happy birthday!!! 🎂🎉', 'packing list shared, check it 🧳', 'I\'m crying 💀', 'love you idiots ❤️', 'booked it! 🎉'] },
  Kabir: { weight: 0.9, hours: [21, 27], lines: ['lol', 'lmao 😂😂', 'haha', 'can\'t sleep', 'who\'s up?', 'sameee 😂', 'bro 💀', 'gn', 'hahahaha', 'ye kya tha 😂', 'ok', '3 am thoughts: why do we work', 'meme incoming 🤣', 'lol no', 'k'] },
  Meera: { weight: 0.8, hours: [9, 22], lines: ['sorry guys, I was in back to back meetings all day, just saw all of this, I\'m in for Saturday but I might be a little late because my cousin is visiting', 'okay so I looked at three cafes, the one near the metro has outdoor seating and live music on weekends, which I think we would all love', 'sorry sorry sorry, totally forgot to reply 🙈', 'can we please make a proper plan this time instead of deciding at the last minute like always', 'I miss you guys honestly, this month has been so hectic 🥺', 'adding to that, we should book tickets early because prices go up a lot near the date', 'sorry for the late reply!', 'long day. but this chat always makes it better ❤️', 'I made a spreadsheet for the trip budget, everyone please fill in your share by Friday 🙏'] },
};

const NAMES = Object.keys(CAST);
function pad(n) { return String(n).padStart(2, '0'); }
function stamp(d) {
  const h = d.getHours() % 12 || 12;
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}, ${h}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'am' : 'pm'}`;
}

export function sampleChat(year = 2026) {
  const r = rng(2026);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const out = [`${stamp(new Date(year, 0, 1, 0, 2))} - Messages and calls are end-to-end encrypted.`];
  const start = new Date(year, 0, 1);
  for (let day = 0; day < 365; day++) {
    const d = new Date(start.getTime() + day * 86400000);
    const month = d.getMonth();
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    let convos = r() < 0.12 ? 0 : 1 + Math.floor(r() * (weekend ? 3 : 2));
    if (month === 9) convos += 2;      // October: the Goa trip
    if (month === 11) convos += 1;     // December: party season
    for (let c = 0; c < convos; c++) {
      const opener = r() < 0.38 ? 'Diya' : pick(NAMES);
      const [h0, h1] = CAST[opener].hours;
      let t = new Date(d.getTime() + (h0 + r() * (h1 - h0)) * 3600000);
      const len = 4 + Math.floor(r() * 18);
      let who = opener;
      for (let i = 0; i < len; i++) {
        if (t.getFullYear() !== year) break;
        out.push(`${stamp(t)} - ${who}: ${pick(CAST[who].lines)}`);
        if (r() < 0.04) out.push(`${stamp(t)} - ${who}: <Media omitted>`);
        // next speaker, weighted
        let roll = r() * NAMES.reduce((s, n) => s + CAST[n].weight, 0);
        for (const n of NAMES) { roll -= CAST[n].weight; if (roll <= 0) { who = n; break; } }
        const fast = who === 'Kabir' ? 0.6 : who === 'Meera' ? 9 : who === 'Aarav' ? 1.5 : 3;
        t = new Date(t.getTime() + (0.3 + r() * fast) * 60000);
      }
    }
  }
  return out.join('\n');
}

export const SAMPLE_TITLE = 'Goa Trip Gang 🌴';
