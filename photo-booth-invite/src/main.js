import set from './settings.js'
import art from './art.json'
import { canvas, load, paperCut, W, H } from './cut.js'
import { makeStrip } from './strip.js'

const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms))
const ask = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const quick = +ask.get('gap')   // filming only: one photo on each of 3, 2, 1, this many ms apart
const hold = +(ask.get('hold') || 1500)
const names = `${set.first} & ${set.second}`
const inApp = /Instagram|FBAN|FBAV|Line\/|Snapchat/i.test(navigator.userAgent), iPhone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const move = (el, frames, ms, o = {}) => el.animate(frames, { duration: calm ? 1 : ms, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both', ...o })
document.title = `${names} ${set.line}`

if (matchMedia('(min-width:900px) and (pointer:fine)').matches) document.querySelectorAll('.stay,#turn small').forEach(e => e.textContent = e.textContent.replace('phone', 'computer'))
const device = document.querySelector('.stay').textContent.split(' ').pop()

// ---------- the booth ----------
const layer = n => { const [x, y, r, b] = art[n], i = new Image(); i.src = `art/${n}.webp`; i.alt = ''; i.id = `a-${n}`; i.style.cssText = `left:${x}px;top:${y}px;width:${r - x}px;height:${b - y}px`; return i }
const el = (tag, id, text) => { const e = document.createElement(tag); if (id) e.id = id; if (text) e.textContent = text; return e }
function strip(box) {
  box.classList.add('strip')
  for (let i = 0; i < 3; i++) { const p = new Image(); p.src = `art/ph${i + 1}.jpg`; p.alt = `${names}, photo ${i + 1}`; p.style.top = `calc(${9 + i * 113}*var(--u))`; box.append(p) }
  const cap = el('div', '', ''), when = el('p'); cap.append(`${set.first} &`, el('br'), set.second); when.append(set.when, el('br'), set.where); cap.append(when); box.append(cap)
  return box
}
const booth = $('booth'), clip = el('div', 'slotclip'), inSlot = strip(el('div')), tap = el('button', 'tap'); clip.append(inSlot); tap.setAttribute('aria-label', 'Open the curtain')
booth.append(layer('inside'), layer('latkan'), layer('pair'), layer('curtain-open'), layer('curtain-closed'), layer('booth'), layer('slot'), clip, layer('lip'), layer('lamp'), layer('sign'), layer('garland'), el('div', 'names', names), el('div', 'line', set.line), tap)
$('a-curtain-open').style.opacity = 0
strip($('theirs'))
const nameBox = $('names'), fitNames = () => { nameBox.style.fontSize = ''; const w = nameBox.scrollWidth; if (w > 270) nameBox.style.fontSize = 29 * 270 / w + 'px' }

function layout() {
  const w = innerWidth, h = $('hero').clientHeight, s = Math.min(w / 390, (h - 112) / 723), base = h - 98
  booth.style.transform = `translate(${(w - 390 * s) / 2}px,${base - 760 * s}px) scale(${s})`
  $('floor').style.top = base - 52 * s - 12 + 'px'
}
addEventListener('resize', layout); layout(); document.fonts.ready.then(fitNames)

const flash = (ms = 420) => move($('flash'), [{ opacity: 1 }, { opacity: 1, offset: .15 }, { opacity: 0 }], ms, { easing: 'ease-out', fill: 'none' })
const go = $('go'); go.textContent = 'Tap the curtain'
let open = false
const show = (id, on) => { $(id).hidden = !on; document.body.classList.toggle('lock', ['fore', 'cam', 'mine'].some(i => !$(i).hidden)); $('hero').inert = $('details').inert = $('reply').inert = document.body.classList.contains('lock') }

async function openBooth() {
  if (open) return forward()
  open = true
  move($('a-curtain-closed'), [{ transform: 'none', opacity: 1 }, { transform: 'scaleX(.24) skewX(-1deg)', opacity: 1, offset: .92 }, { transform: 'scaleX(.24)', opacity: 0 }], 400, { easing: 'cubic-bezier(.5,0,.3,1)' }); $('a-curtain-closed').style.transformOrigin = '0 0'
  move($('a-curtain-open'), [{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], 400)
  move($('a-pair'), [{ transform: 'translateY(26px) scale(.96)' }, { transform: 'none' }], 520, { easing: 'cubic-bezier(.3,1.6,.5,1)', delay: 150 })
  await sleep(480); flash()
  await sleep(110); booth.classList.add('open')
  await move(inSlot, [{ transform: 'translateY(-104%)' }, { transform: 'translateY(0)' }], 420, { easing: 'cubic-bezier(.3,.9,.4,1.03)' }).finished
  go.innerHTML = `Your turn: take 3 photos<small>Photos stay on your ${device}</small>`
  tap.setAttribute('aria-label', 'Look at the photo strip')
  forward()
}
function forward() {
  const from = inSlot.getBoundingClientRect(); show('fore', true); const t = $('theirs'), to = t.getBoundingClientRect()
  move(t, [{ transform: `translate(${from.x - to.x + (from.width - to.width) / 2}px,${from.y - to.y + (from.height - to.height) / 2}px) scale(${from.width / to.width})` }, { transform: 'rotate(-1.2deg)' }], 440)
  move($('fore'), [{ backgroundColor: '#3e123000' }, { backgroundColor: '#3e1230b8' }], 300); move($('turn'), [{ transform: 'translateY(90px)' }, { transform: 'none' }], 380, { delay: 160 })
}
tap.onclick = openBooth
go.onclick = () => saved ? mine() : open ? camera() : openBooth()
$('turn').onclick = () => { show('fore', false); saved ? mine() : camera() }

// ---------- the guest's three photos ----------
const video = $('video'), slots = [...$('slots').children]
let stream, shots = [], saved = null, redo = -1, run = 0, busy = false, asleep = false
const say = (title, hint = '') => { $('camtitle').textContent = title; $('hint').textContent = hint }
const stop = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null }
const slotShow = () => slots.forEach((s, i) => { const on = !!shots[i] && i !== redo; s.className = on ? 'full' : ''; s.style.backgroundImage = on ? `url(${shots[i].thumb})` : '' })

async function camera(resume) {
  const me = ++run; busy = asleep = false
  if (redo < 0 && !resume) shots = []
  show('mine', false); show('cam', true); slotShow(); $('num').textContent = ''; $('pick').classList.remove('off'); $('shoot').disabled = false
  $('shoot').textContent = redo < 0 ? 'Start' : `Retake photo ${redo + 1}`; $('shoot').classList.add('off')
  $('cam').classList.remove('nocam'); $('pick').textContent = redo < 0 ? 'Choose photos' : 'Choose a photo'
  say(redo < 0 ? 'Your turn' : 'One more time', 'Say yes to the camera')
  if (set.paperCut) load()
  stop()
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw { name: 'none' }
    const wanted = navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } } })
    wanted.then(s => { if (me !== run || stream !== s && late) s.getTracks().forEach(t => t.stop()) }, () => {})
    let late = false
    const s = await Promise.race([wanted, sleep(inApp ? 8000 : 25000).then(() => { late = true; throw { name: 'silent' } })])
    if (me !== run) return
    stream = s; video.srcObject = s; await video.play()
    say(redo < 0 ? 'Ready? 3 poses' : 'One more time'); $('shoot').classList.remove('off')
  } catch (e) {
    if (me !== run) return
    $('cam').classList.add('nocam')
    const why = e.name === 'NotAllowedError' ? 'The camera is turned off for this page.' : inApp ? "The camera doesn't open inside this app." : 'No camera here.'
    say('Use your own photos', `${why} ${redo < 0 ? 'Choose 3 photos instead, it works the same.' : 'Choose another photo instead.'}`)
  }
}
function keep(source, sw, sh, mirror) {   // crop to the shape of a strip photo
  const c = canvas(), g = c.getContext('2d', { willReadFrequently: true }), k = Math.max(W / sw, H / sh), w = sw * k, h = sh * k
  if (mirror) { g.translate(W, 0); g.scale(-1, 1) }
  g.drawImage(source, (W - w) / 2, (H - h) * (sh > sw ? .3 : .5), w, h)
  return c
}
function put(i, c) {
  const small = canvas(136, 131); small.getContext('2d').drawImage(c, 0, 0, 136, 131)
  shots[i] = { thumb: small.toDataURL('image/jpeg', .8), cut: paperCut(c, i + 1, set.paperCut) }
}
const pop = (n, big) => { const b = $('num'); b.textContent = n; b.className = big ? 'big' : ''; move(b, [{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .3 }, { transform: 'scale(1)', opacity: 1 }], 600) }
function snap(i) {
  flash(380); put(i, keep(video, video.videoWidth, video.videoHeight, true)); const was = redo; redo = -1; slotShow(); redo = was
  move(slots[i], [{ transform: 'scale(1.5) rotate(5deg)' }, { transform: 'none' }], 300)
}
$('shoot').onclick = async () => {
  if (busy || !stream) return
  busy = true; const me = run, list = redo < 0 ? [0, 1, 2].filter(i => !shots[i]) : [redo]; $('shoot').classList.add('off'); $('pick').classList.add('off'); say('Hold a pose')
  if (quick) await sleep(+ask.get('lead') || 1100)
  for (const i of list) {
    if (quick) { if (me !== run) return; pop(3 - i, true); snap(i); if (i !== list.at(-1)) await sleep(quick); continue }
    say(redo < 0 ? `Photo ${i + 1} of 3` : 'One more time')
    for (const n of [3, 2, 1]) { if (me !== run) return; pop(n); await sleep(set.countdown.tick) }
    if (me !== run) return
    $('num').textContent = ''; snap(i)
    if (i !== list.at(-1)) await sleep(set.countdown.rest)
  }
  if (me !== run) return
  await sleep(quick ? 120 : 350); $('num').textContent = ''
  if (me === run) finish()
}
$('pick').onclick = () => { $('file').multiple = redo < 0; $('file').value = ''; $('file').click() }
$('file').onchange = async e => {
  const me = run, files = [...e.target.files]; let bad = 0
  for (const f of files) {
    const at = redo >= 0 ? redo : [0, 1, 2].find(i => !shots[i]); if (at === undefined) break
    const url = URL.createObjectURL(f)
    try { const i = new Image(); i.src = url; await i.decode(); if (me !== run) return; put(at, keep(i, i.naturalWidth, i.naturalHeight)) } catch { bad++ } finally { URL.revokeObjectURL(url) }
    if (redo >= 0) break
  }
  const was = redo; redo = -1; slotShow(); redo = was
  const left = 3 - shots.filter(Boolean).length
  if (bad && left) return say(`${left} more to go`, "One of those files wouldn't open. Try another photo.")
  if (left) return say(`${left} more to go`, stream ? '' : `Choose ${left} more ${left > 1 ? 'photos' : 'photo'}.`)
  finish()
}

// ---------- the guest's strip ----------
let file
async function finish() {
  const me = ++run; stop(); busy = false; redo = -1; $('pick').classList.add('off'); $('shoot').classList.add('off'); say('Printing your strip', set.paperCut ? 'Cutting you out of paper' : '')
  const photos = await Promise.all(shots.map(s => s.cut)); if (me !== run) return
  const c = await makeStrip(photos); if (me !== run) return
  const data = c.toDataURL('image/jpeg', .92), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92))
  file = new File([blob], `${set.first}-${set.second}-photo-strip.jpg`.toLowerCase(), { type: 'image/jpeg' })
  $('yours').src = data; await $('yours').decode().catch(() => {}); if (me !== run) return
  $('yours').alt = `Your photo strip with ${names}, ${set.when}, ${set.where}`
  $('share').hidden = !navigator.canShare?.({ files: [file] })
  saved = [...shots]; go.innerHTML = `See my strip<small>Photos stay on your ${device}</small>`
  mine(true)
}
/** Shows the strip. The first time it drops in large, then makes room for the buttons. */
async function mine(fresh) {
  const box = $('mine'), drop = $('drop'), me = run; box.classList.remove('hold'); $('save').hidden = false; $('tip').textContent = `Your photos stay on your ${device}`
  show('cam', false); show('fore', false); show('mine', true); drop.getAnimations().forEach(a => a.cancel())
  if (!fresh) return
  const r = drop.getBoundingClientRect(), k = Math.max(1, Math.min((innerHeight - 28) / r.height, (innerWidth - 28) / r.width)), y = innerHeight / 2 - r.y - r.height / 2, big = `translateY(${y}px) scale(${k}) rotate(-1deg)`
  const rest = [...box.querySelectorAll('.acts,#tip,.re')], hide = rest.map(e => move(e, [{ opacity: 0 }, { opacity: 0 }], 1))
  if (!calm) petals($('mine'))   // they fall behind the strip, never over a face
  move(drop, [{ transform: `translateY(-110vh) scale(${k}) rotate(-9deg)` }, { transform: `translateY(${y + 12}px) scale(${k}) rotate(2.2deg)`, offset: .62, easing: 'ease-in-out' }, { transform: big }], 620, { easing: 'cubic-bezier(.4,0,.7,1)' })
  await sleep(620 + hold); hide.forEach(a => a.cancel())
  if (me !== run) return
  move(drop, [{ transform: big }, { transform: 'rotate(-1deg)' }], 380); rest.forEach(e => move(e, [{ opacity: 0 }, { opacity: 1 }], 300, { delay: 120, fill: 'backwards' }))
}
function petals(host = document.body) {
  const box = el('div'); box.className = 'petals'; host.prepend(box)
  for (let i = 0; i < 22; i++) {
    const p = new Image(), s = .5 + Math.random() * .9; p.src = `art/flower-${1 + i % 3}.webp`; p.alt = ''; p.className = 'petal'; p.style.left = Math.random() * 100 + '%'; box.append(p)
    p.animate([{ transform: `scale(${s})` }, { transform: `translate(${Math.random() * 90 - 45}px,${innerHeight + 110}px) rotate(${Math.random() * 720 - 360}deg) scale(${s})` }], { duration: 1500 + Math.random() * 1500, delay: Math.random() * 500, easing: 'cubic-bezier(.4,.1,.8,.9)', fill: 'both' })
  }
  setTimeout(() => box.remove(), 3600)
}
document.querySelectorAll('.re').forEach((b, i) => b.onclick = () => { redo = i; camera() })
const share = async () => { try { await navigator.share({ files: [file] }); return true } catch (e) { return e.name === 'AbortError' } }
$('share').onclick = async () => { if (!await share()) $('tip').textContent = 'Press and hold the strip to share it' }
$('save').onclick = async () => {
  const press = () => { $('mine').classList.add('hold'); $('save').hidden = true; $('tip').textContent = 'Press and hold your strip, then save the image' }
  if (inApp) return press()
  if (iPhone && navigator.canShare?.({ files: [file] })) return void (await share() || press())
  const url = URL.createObjectURL(file), a = Object.assign(el('a'), { href: url, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(URL.revokeObjectURL, 30000, url)
  $('tip').textContent = 'Saved to your downloads'
}
const leave = () => { run++; stop(); redo = -1; busy = asleep = false; ['fore', 'cam', 'mine'].forEach(i => show(i, false)) }
const back = () => { const wasCam = !$('cam').hidden; leave(); if (wasCam && saved) { shots = [...saved]; mine() } }   // closing a retake keeps the strip
document.querySelectorAll('.shut').forEach(b => b.onclick = back)
addEventListener('keydown', e => e.key === 'Escape' && back())
$('next').onclick = () => { leave(); $('details').scrollIntoView() }
$('again').onclick = () => { redo = -1; camera() }
addEventListener('pagehide', stop)
// phone locked or another app opened: stop the camera, keep the photos taken so far
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !stream || $('cam').hidden) return
  run++; stop(); busy = false; asleep = true; $('num').textContent = ''; $('shoot').classList.add('off'); $('pick').classList.remove('off'); say(redo < 0 ? 'Your turn' : 'One more time', 'Tap here to turn the camera back on')
})
$('hint').onclick = () => { if (asleep) camera(true) }

// ---------- functions, map, reply ----------
set.functions.forEach((f, i) => {
  const a = el('a'); a.className = 'ticket'; a.target = '_blank'; a.rel = 'noopener'; a.style.backgroundImage = `url(art/ticket-${'abcd'[i % 4]}.webp)`
  a.href = `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: `${f.name}: ${names}`, dates: `${f.start}/${f.end}`, ctz: 'Asia/Kolkata', location: set.where })}`
  const t = el('em'); t.append(f.day, el('br'), f.time); a.append(el('b', '', f.name), t, el('span', '', f.note), el('u', '', 'Add to calendar')); $('tickets').append(a)
  const c = el('button', '', f.name); c.type = 'button'; c.setAttribute('aria-pressed', 'true'); c.onclick = () => c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true'); $('chips').append(c)
})
document.querySelector('#details h2').textContent = set.functions.length === 4 ? 'Four reasons to dress up' : 'What happens when'
$('map').href = $('maplink').href = set.mapLink; $('place').textContent = `${set.where}. ${set.placeNote}`; $('by').textContent = `Please reply by ${set.replyBy}.`; $('foot').textContent = set.footer
let many = 2; const count = d => { many = Math.min(12, Math.max(1, many + d)); $('many').textContent = many }
$('less').onclick = () => count(-1); $('more').onclick = () => count(1)
const form = [...document.querySelectorAll('#reply label,#who,#reply fieldset,#reply .row,#yes,#no')]
function answer(yes) {
  const who = $('who').value.trim(), at = [...$('chips').children].filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.textContent)
  if (yes && !at.length) return void ($('by').textContent = 'Pick at least one function first.')
  const list = at.length > 1 ? `${at.slice(0, -1).join(', ')} and ${at.at(-1)}` : at[0], sign = who ? `\n${who}` : ''
  const send = set.whatsapp ? `One tap tells ${set.first} and ${set.second}.` : 'Pick a chat to send it.'
  const text = yes ? `${names}, ${many > 1 ? `${many} of us are` : "I'm"} coming! See you at the ${list}.${sign}` : `${names}, I can't make it, but I'm sending lots of love.${sign}`
  $('wa').href = `https://wa.me/${set.whatsapp}?text=${encodeURIComponent(text)}`
  $('stamp').hidden = !yes; $('donetext').textContent = yes ? `${many > 1 ? `${many} of you` : 'You'} at the ${list}. ${send}` : `We'll miss you. ${send}`
  form.forEach(f => f.hidden = true); $('done').hidden = false; $('by').textContent = ''
  $('done').scrollIntoView({ block: 'center', behavior: 'instant' })   // the form above just closed, so the page got shorter
  if (yes) { move($('stamp'), [{ transform: 'scale(2.4) rotate(14deg)', opacity: 0 }, { transform: 'scale(.94) rotate(-5deg)', opacity: 1, offset: .7 }, { transform: 'rotate(-4deg)' }], 380, { easing: 'cubic-bezier(.5,0,.8,.5)' }); if (!calm) petals() }
}
$('yes').onclick = () => answer(true); $('no').onclick = () => answer(false)
$('undo').onclick = () => { form.forEach(f => f.hidden = false); $('done').hidden = true; $('by').textContent = `Please reply by ${set.replyBy}.`; document.querySelector('#reply h2').scrollIntoView({ block: 'start', behavior: 'instant' }) }
document.querySelector('#reply form').onsubmit = e => e.preventDefault()
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { move($('pin'), [{ transform: 'translateY(-160px)', opacity: 0 }, { transform: 'translateY(0) scaleY(.86)', opacity: 1, offset: .7 }, { transform: 'none' }], 520); o.disconnect() } }, { threshold: .5 }).observe($('map'))
