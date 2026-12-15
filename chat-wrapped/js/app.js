import { parseChat } from './parser.js';
import { computeStats, pickYear, yearsIn, fmt } from './stats.js';
import { buildCards, drawCard } from './cards.js';
import { textFromZip } from './zip.js';
import { sampleChat, SAMPLE_TITLE } from './sample.js';

// Change this to your repository after you fork or publish it.
export const GITHUB_URL = 'https://github.com/sayantann11/Ig/tree/main/chat-wrapped';

const $ = (id) => document.getElementById(id);
for (const id of ['gh-top', 'gh-foot', 'gh-story']) $(id).href = GITHUB_URL;

const CARD_MS = 6500, ANIM_MS = 1400;
let parsed = null, stats = null, cards = [], index = 0, startAt = 0, raf = 0, paused = false, pauseAt = 0;

function show(id) { for (const s of ['home', 'setup', 'story']) $(s).hidden = s !== id; window.scrollTo(0, 0); }
function fail(msg) { const e = $('error'); e.textContent = msg; e.hidden = false; }

async function readFile(file) {
  $('error').hidden = true;
  try {
    const raw = /\.zip$/i.test(file.name) || file.type.includes('zip') ? await textFromZip(await file.arrayBuffer()) : await file.text();
    const name = file.name.replace(/\.(txt|zip)$/i, '').replace(/^WhatsApp Chat (with|-)\s*/i, '').trim();
    load(raw, name || 'Our chat');
  } catch (err) {
    fail('Could not read that file. Export the chat again from WhatsApp, "Without media", and pick the .txt or .zip.');
  }
}

function load(raw, title) {
  parsed = parseChat(raw);
  if (parsed.messages.length < 10) return fail('That file does not look like a WhatsApp chat export, or it has very few messages.');
  $('title').value = title;
  const years = yearsIn(parsed.messages);
  $('year').innerHTML = years.map((y) => `<option>${y}</option>`).join('');
  $('year').value = pickYear(parsed.messages);
  $('year-wrap').hidden = years.length < 2;
  $('found').textContent = `Found ${fmt(parsed.messages.length)} messages from ${parsed.people.length} ${parsed.people.length === 1 ? 'person' : 'people'}. Nothing left your device.`;
  show('setup');
}

function start() {
  stats = computeStats(parsed.messages, +$('year').value);
  if (!stats.total) return;
  cards = buildCards(stats, $('title').value.trim() || 'Our chat');
  $('bars').innerHTML = cards.map(() => '<span><i></i></span>').join('');
  show('story');
  go(0);
}

function go(i) {
  index = Math.max(0, Math.min(cards.length - 1, i));
  startAt = performance.now(); paused = false;
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}

function frame(now) {
  if (paused) { raf = requestAnimationFrame(frame); return; }
  const elapsed = now - startAt;
  const ctx = $('canvas').getContext('2d');
  drawCard(ctx, cards[index], stats, Math.min(1, elapsed / ANIM_MS));
  [...$('bars').children].forEach((b, i) => { b.firstChild.style.width = i < index ? '100%' : i > index ? '0' : `${Math.min(100, (elapsed / CARD_MS) * 100)}%`; });
  if (elapsed >= CARD_MS && index < cards.length - 1) return go(index + 1);
  raf = requestAnimationFrame(frame);
}

function holdStart() { if (!paused) { paused = true; pauseAt = performance.now(); } }
function holdEnd() { if (paused) { startAt += performance.now() - pauseAt; paused = false; } }

function cardBlob() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  drawCard(c.getContext('2d'), cards[index], stats, 1);
  return new Promise((r) => c.toBlob(r, 'image/png'));
}

async function save() {
  const blob = await cardBlob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `chatwrapped-${stats.year}-${index + 1}.png`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function share() {
  const blob = await cardBlob();
  const file = new File([blob], `chatwrapped-${stats.year}.png`, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `Our ${stats.year} chat, wrapped. Make yours: ${location.origin}${location.pathname}` }); } catch {}
  } else save();
}

$('file').addEventListener('change', (e) => e.target.files[0] && readFile(e.target.files[0]));
const drop = $('drop');
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); e.dataTransfer.files[0] && readFile(e.dataTransfer.files[0]); });
$('sample').addEventListener('click', () => load(sampleChat(), SAMPLE_TITLE));
$('go').addEventListener('click', start);
$('back').addEventListener('click', () => show('home'));
$('close').addEventListener('click', () => { cancelAnimationFrame(raf); show('home'); });
// Tap to move, press and hold to pause (like stories).
let holdTimer = 0, held = false;
for (const [el, step] of [[$('next'), 1], [$('prev'), -1]]) {
  el.addEventListener('pointerdown', () => { held = false; holdTimer = setTimeout(() => { held = true; holdStart(); }, 250); });
  el.addEventListener('pointerup', () => { clearTimeout(holdTimer); if (held) holdEnd(); else go(index + step); });
  el.addEventListener('pointerleave', () => { clearTimeout(holdTimer); if (held) { held = false; holdEnd(); } });
}
document.addEventListener('keydown', (e) => {
  if ($('story').hidden) return;
  if (e.key === 'ArrowRight' || e.key === ' ') go(index + 1);
  if (e.key === 'ArrowLeft') go(index - 1);
  if (e.key === 'Escape') $('close').click();
});
$('save').addEventListener('click', save);
$('share').addEventListener('click', share);
