import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
const base = new URL('../js/', import.meta.url).href;
const { sampleChat, SAMPLE_TITLE } = await import(base + 'sample.js');
const { parseChat } = await import(base + 'parser.js');
const { computeStats, pickYear } = await import(base + 'stats.js');
const { buildCards, drawCard, W, H, FONT } = await import(base + 'cards.js');
for (const f of fs.readdirSync('/usr/share/fonts/opentype/inter')) if (/^Inter-(Regular|Medium|SemiBold|Bold|ExtraBold|Black)\.otf$/.test(f)) GlobalFonts.registerFromPath('/usr/share/fonts/opentype/inter/' + f, 'Inter');
GlobalFonts.registerFromPath('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 'Noto Color Emoji');

const { messages } = parseChat(sampleChat());
const s = computeStats(messages, pickYear(messages));
const cards = buildCards(s, SAMPLE_TITLE);
const card = (type) => cards.find((c) => c.type === type);
const byMsgs = [...s.people].sort((a, b) => b.messages - a.messages);
const slow = [...s.people].filter((p) => p.avgReplyMin != null).sort((a, b) => b.avgReplyMin - a.avgReplyMin)[0];
const owl = [...s.people].sort((a, b) => b.night / b.messages - a.night / a.messages)[0];

const FPS = 30;
// Timeline in seconds, timed to the Hindi voice-over script.
const SEGS = [
  { a: 0.0, b: 2.8, kind: 'card', type: 'starter', cap: 'I put our group chat into this and it exposed everyone 💀', hook: true },
  { a: 2.8, b: 4.6, kind: 'card', type: 'talkers', cap: `${byMsgs[0].name} never stops talking 😭` },
  { a: 4.6, b: 6.4, kind: 'card', type: 'speed', cap: `${slow.name} takes ${Math.round(slow.avgReplyMin)} min to reply 🙄` },
  { a: 6.4, b: 8.2, kind: 'card', type: 'night', cap: `${owl.name} is still texting at 2 AM 🦉` },
  { a: 8.2, b: 10.0, kind: 'card', type: 'words', cap: `Our top word was… ${s.topWords[0][0]} 💀` },
  { a: 10.0, b: 11.6, kind: 'card', type: 'awards', cap: 'And the awards go to 🏆' },
  { a: 11.6, b: 14.6, kind: 'how' },
  { a: 14.6, b: 18.5, kind: 'end' },
];
const TOTAL = SEGS.at(-1).b;
const N = Math.round(TOTAL * FPS);

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const back = (t) => { t = clamp(t); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const font = (w, px) => `${w} ${px}px ${FONT}`;
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function lines(ctx, str, maxW) { const words = str.split(' '); const out = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

const cardCv = createCanvas(W, H); const cctx = cardCv.getContext('2d');
function renderCard(type, t) { cctx.setTransform(1, 0, 0, 1, 0, 0); cctx.clearRect(0, 0, W, H); drawCard(cctx, card(type), s, t); return cardCv; }

// White caption box with black bold text, inside the safe zone near the top.
function caption(ctx, str, p, y = 200, size = 54) {
  if (p <= 0) return;
  ctx.save(); ctx.font = font(800, size);
  const ls = lines(ctx, str, 860); const lh = size * 1.22;
  const bw = Math.max(...ls.map((l) => ctx.measureText(l).width)) + 70; const bh = ls.length * lh + 44;
  const sc = 0.6 + 0.4 * back(p);
  ctx.globalAlpha = clamp(p * 2.5);
  ctx.translate(W / 2, y + bh / 2); ctx.scale(sc, sc); ctx.translate(-W / 2, -(y + bh / 2));
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#fff'; rr(ctx, (W - bw) / 2, y, bw, bh, 26); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.fillStyle = '#0b0b12'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ls.forEach((l, i) => ctx.fillText(l, W / 2, y + 22 + lh * i + lh / 2));
  ctx.restore();
}

function cardSeg(ctx, seg, local, dur) {
  const enter = seg.hook ? 1 : ease(local / 0.22);
  const t = seg.hook ? 0.6 + 0.4 * clamp(local / 0.7) : clamp(local / 0.9);
  const cv = renderCard(seg.type, t);
  // backdrop: the same card, darkened
  ctx.drawImage(cv, 0, 0); ctx.fillStyle = 'rgba(0,0,0,0.66)'; ctx.fillRect(0, 0, W, H);
  let sc = 0.72; if (seg.hook) sc = 0.72 + 0.1 * (1 - ease(local / 0.35));
  const cw = W * sc, ch = H * sc; const x = (W - cw) / 2 + (1 - enter) * W, y = 400 + (H * 0.72 - ch) / 2;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 20;
  ctx.fillStyle = '#000'; rr(ctx, x, y, cw, ch, 44); ctx.fill(); ctx.restore();
  ctx.save(); rr(ctx, x, y, cw, ch, 44); ctx.clip(); ctx.drawImage(cv, x, y, cw, ch); ctx.restore();
  caption(ctx, seg.cap, seg.hook ? 1 : (local - 0.12) / 0.35, 160, seg.hook ? 60 : 56);
}

function gradientBg(ctx, c1, c2) { const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }

function howSeg(ctx, local) {
  gradientBg(ctx, '#140b2e', '#3b0d3a');
  const px = 250, py = 470, pw = 580, ph = 1180;
  const rise = ease(local / 0.3); ctx.save(); ctx.translate(0, (1 - rise) * 300); ctx.globalAlpha = rise;
  ctx.fillStyle = '#05050a'; rr(ctx, px - 18, py - 18, pw + 36, ph + 36, 80); ctx.fill();
  ctx.strokeStyle = '#3a3a4a'; ctx.lineWidth = 4; ctx.stroke();
  ctx.save(); rr(ctx, px, py, pw, ph, 64); ctx.clip();
  ctx.fillStyle = '#0b0b12'; ctx.fillRect(px, py, pw, ph);
  // mini landing page
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff'; ctx.font = font(900, 50); ctx.fillText('Your WhatsApp', W / 2, py + 210); ctx.fillText('chat, Wrapped.', W / 2, py + 270);
  ctx.fillStyle = '#a1a1b5'; ctx.font = font(500, 26); ctx.fillText('Runs in your browser. Nothing uploaded.', W / 2, py + 320);
  ctx.setLineDash([14, 10]); ctx.strokeStyle = '#8b5cf6'; ctx.lineWidth = 4; rr(ctx, px + 50, py + 400, pw - 100, 300, 34); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#c4b5fd'; ctx.font = font(700, 30); ctx.fillText('Drop your exported chat', W / 2, py + 540); ctx.fillStyle = '#7d7d92'; ctx.font = font(500, 24); ctx.fillText('.txt or .zip', W / 2, py + 585);
  // file chip drops in
  const drop = ease((local - 0.55) / 0.45);
  if (local > 0.55) {
    const cy = py + 470 + (1 - drop) * -520; ctx.save(); ctx.globalAlpha = clamp(drop * 2);
    ctx.fillStyle = '#25d366'; rr(ctx, px + 70, cy, pw - 140, 110, 24); ctx.fill();
    ctx.fillStyle = '#04210f'; ctx.font = font(800, 25); ctx.textAlign = 'left'; ctx.fillText('📄 WhatsApp Chat with', px + 100, cy + 48); ctx.fillText('Goa Trip Gang.txt', px + 100, cy + 84); ctx.restore();
  }
  // then the story starts
  const show = ease((local - 1.55) / 0.4);
  if (show > 0) { const cv = renderCard('intro', clamp((local - 1.55) / 1.0)); ctx.globalAlpha = show; ctx.drawImage(cv, px, py, pw, ph); ctx.globalAlpha = 1; }
  ctx.restore(); ctx.restore();
  caption(ctx, 'Export your chat → drop it in', (local - 0.1) / 0.35, 170, 56);
  // privacy pill
  const pp = ease((local - 0.9) / 0.35); if (pp > 0) {
    ctx.save(); ctx.globalAlpha = pp; ctx.font = font(800, 40); const str = '🔒 Your chat never leaves your phone'; const tw = ctx.measureText(str).width + 70;
    ctx.fillStyle = '#25d366'; rr(ctx, (W - tw) / 2, 1700 + (1 - pp) * 40, tw, 90, 45); ctx.fill(); ctx.fillStyle = '#04210f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, W / 2, 1745 + (1 - pp) * 40); ctx.restore();
  }
}

function endSeg(ctx, local) {
  gradientBg(ctx, '#7c3aed', '#db2777');
  const g = ctx.createRadialGradient(W * 0.8, H * 0.15, 50, W * 0.8, H * 0.15, 900); g.addColorStop(0, 'rgba(251,146,60,0.55)'); g.addColorStop(1, 'rgba(251,146,60,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const a = back((local) / 0.45); ctx.save(); ctx.globalAlpha = clamp(local / 0.2); ctx.translate(W / 2, 640); ctx.scale(0.7 + 0.3 * a, 0.7 + 0.3 * a); ctx.translate(-W / 2, -640);
  ctx.fillStyle = '#fff'; ctx.font = font(900, 92); const ls = lines(ctx, 'Tag the friend who always texts first 👇', 900); ls.forEach((l, i) => ctx.fillText(l, W / 2, 470 + i * 110)); ctx.restore();
  const b = ease((local - 0.9) / 0.4); if (b > 0) {
    ctx.save(); ctx.globalAlpha = b; ctx.translate(0, (1 - b) * 40);
    ctx.fillStyle = '#fff'; rr(ctx, 170, 1010, 740, 120, 60); ctx.fill(); ctx.fillStyle = '#7c3aed'; ctx.font = font(900, 54); ctx.fillText('Free + open source', W / 2, 1090); ctx.restore();
  }
  const c = ease((local - 1.5) / 0.4); if (c > 0) {
    ctx.save(); ctx.globalAlpha = c; ctx.translate(0, (1 - c) * 40);
    ctx.fillStyle = '#fff'; ctx.font = font(900, 64); ctx.fillText('Code on GitHub', W / 2, 1290); ctx.font = font(800, 50); ctx.fillText('link in bio 🔗', W / 2, 1370);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(ctx, 130, 1440, 820, 90, 24); ctx.fill(); ctx.fillStyle = '#fde68a'; ctx.font = font(700, 38); ctx.fillText('github.com/sayantann11/Ig', W / 2, 1499); ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = font(700, 34); ctx.fillText('ChatWrapped · made with sample chat', W / 2, 1640);
}

const cv = createCanvas(W, H); const ctx = cv.getContext('2d');
function frame(i) {
  const tm = i / FPS; const seg = SEGS.find((g) => tm >= g.a && tm < g.b) || SEGS.at(-1); const local = tm - seg.a;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
  if (seg.kind === 'card') cardSeg(ctx, seg, local, seg.b - seg.a); else if (seg.kind === 'how') howSeg(ctx, local); else endSeg(ctx, local);
  // white flash on cuts
  const sinceCut = local; if (sinceCut < 0.08 && seg.a > 0) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - sinceCut / 0.08)})`; ctx.fillRect(0, 0, W, H); }
}

const mode = process.argv[2] || 'video';
if (mode === 'stills') { for (const tsec of process.argv.slice(3).map(Number)) { frame(Math.round(tsec * FPS)); fs.writeFileSync(`frames/f-${tsec}.png`, cv.toBuffer('image/png')); } process.exit(0); }
const out = process.argv[3] || 'out/reel.mp4';
const ff = spawn('ffmpeg', ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '19', '-preset', 'medium', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'inherit'] });
for (let i = 0; i < N; i++) { frame(i); const data = ctx.getImageData(0, 0, W, H).data; if (!ff.stdin.write(Buffer.from(data.buffer))) await new Promise((r) => ff.stdin.once('drain', r)); }
ff.stdin.end(); await new Promise((r) => ff.on('close', r));
frame(Math.round(1.5 * FPS)); fs.writeFileSync('out/cover.png', cv.toBuffer('image/png'));
console.log('done', N, 'frames');
