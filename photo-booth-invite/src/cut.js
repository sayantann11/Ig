// Turns a photo into a paper cut-out on a paper backdrop. Everything runs in this browser.
export const W = 672, H = 648
const base = new URL('./', document.baseURI).href
let seg

export function load() {
  return seg ??= import('@mediapipe/tasks-vision').then(({ ImageSegmenter }) => ImageSegmenter.createFromOptions(
    { wasmLoaderPath: base + 'mp/vision_wasm_internal.js', wasmBinaryPath: base + 'mp/vision_wasm_internal.wasm' },
    { baseOptions: { modelAssetPath: base + 'mp/selfie.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false }
  )).catch(e => { console.info('Paper cut-out not available, keeping plain photos.', e?.message); return null })
}

const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })
const drops = {}
const backdrop = k => drops[k] ??= img(`art/bd${k}.jpg`)
export const canvas = (w = W, h = H) => Object.assign(document.createElement('canvas'), { width: w, height: h })

// smooth noise, for a torn edge that is never the same width
function noise(cell, seed) {
  const gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2, g = new Float32Array(gw * gh)
  let s = seed * 9301 + 49297
  for (let i = 0; i < g.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; g[i] = s / 0x3fffffff - 1 }
  return (x, y) => {
    const a = x / cell, b = y / cell, i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * gw + i
    return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + gw] * (1 - u) + g[k + gw + 1] * u) * v
  }
}

// distance from every pixel to the person, two passes
function distance(inside) {
  const d = new Float32Array(W * H), D = 1.414
  for (let i = 0; i < d.length; i++) d[i] = inside[i] > .5 ? 0 : 1e4
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + D, d[i - W + 1] + D) }
  for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + D, d[i + W - 1] + D) }
  return d
}

function mask(s, photo) {
  const r = s.segment(photo), m = r.confidenceMasks[0], a = m.getAsFloat32Array(), mw = m.width, mh = m.height, out = new Float32Array(W * H)
  let sum = 0
  for (let y = 0; y < H; y++) {
    const fy = Math.min(mh - 1.001, y / H * mh), j = fy | 0, v = fy - j
    for (let x = 0; x < W; x++) {
      const fx = Math.min(mw - 1.001, x / W * mw), i = fx | 0, u = fx - i, k = j * mw + i
      const p = (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + mw] * (1 - u) + a[k + mw + 1] * u) * v
      const q = Math.min(1, Math.max(0, (p - .22) / .3)); out[y * W + x] = q; sum += q
    }
  }
  r.close()
  return { out, part: sum / (W * H) }
}

// drops loose scraps: anything much smaller than the biggest piece
function tidy(m) {
  const id = new Int32Array(W * H), size = [0], stack = new Int32Array(W * H)
  for (let i = 0; i < m.length; i++) {
    if (m[i] < .5 || id[i]) continue
    const n = size.length; let top = 0, c = 0; stack[top++] = i; id[i] = n
    while (top) {
      const j = stack[--top], x = j % W; c++
      for (const k of [x ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (k >= 0 && k < m.length && !id[k] && m[k] >= .5) { id[k] = n; stack[top++] = k }
    }
    size.push(c)
  }
  const least = Math.max(...size) * .06, big = i => id[i] && size[id[i]] >= least
  for (let i = 0; i < m.length; i++) if (!big(i) && !(big(i - 2) || big(i + 2) || big(i - 2 * W) || big(i + 2 * W))) m[i] = 0
}

// moves and scales the guest so they fill the frame, and never shows where the camera cut them off
function fill(photo, m) {
  let l = W, r = 0, top = H, bot = 0
  for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (m[i] >= .5) { if (x < l) l = x; if (x > r) r = x; if (y < top) top = y; if (y > bot) bot = y }
  const cutL = l < 4, cutR = r > W - 5, bw = r - l, bh = bot - top
  const s = Math.min(1.6, Math.max(1, Math.min(H * .92 / bh, W * .94 / bw))), dy = H + 2 - bot * s
  let dx = W / 2 - (l + r) / 2 * s
  if (cutL) dx = Math.min(dx, -l * s - 2); if (cutR) dx = Math.max(dx, W + 2 - r * s); if (cutL && cutR) dx = (W - W * s) / 2
  if (s < 1.02 && Math.abs(dx) < 8 && Math.abs(dy) < 8) return { photo, m }
  const move = (src, w, h) => { const c = canvas(), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, dx, dy, w * s, h * s); return c }
  const mc = canvas(), mg = mc.getContext('2d'), d = mg.createImageData(W, H)
  for (let i = 0; i < m.length; i++) d.data[i * 4 + 3] = m[i] * 255
  mg.putImageData(d, 0, 0)
  const a = move(mc, W, H).getContext('2d').getImageData(0, 0, W, H).data, out = new Float32Array(W * H)
  for (let i = 0; i < out.length; i++) out[i] = a[i * 4 + 3] / 255
  return { photo: move(photo, W, H), m: out }
}

/** Finds a corner for the couple (w x h share of the frame) that hides no face. */
export function freeCorner(m, ratio) {
  if (!m) return { size: .3, left: false }
  const top = new Int16Array(W).fill(H)
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (m[y * W + x] >= .5) { top[x] = y; break }
  let best = null
  for (const size of [.36, .3, .24]) for (const left of [false, true]) {
    const w = W * size | 0, h = w * ratio | 0, x0 = left ? 0 : W - w; let bad = 0
    // the first 45% of the frame's height below each outline is where heads are
    for (let x = x0; x < x0 + w; x++) for (let y = H - h; y < H; y++) if (m[y * W + x] >= .5) bad += y - top[x] < H * .45 ? 1 : .12
    bad /= w * h
    if (bad < .1) return { size, left }
    if (!best || bad < best.bad) best = { size, left, bad }
  }
  return best.bad < .3 ? best : null
}

const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))])

/** photo: a W x H canvas. Returns a new canvas; plain photo if no person is found or the cut-out can't run. */
export async function paperCut(photo, k, on = true) {
  const c = canvas(), g = c.getContext('2d')
  try {
    const s = on && await wait(load(), 12000)
    const m = s && mask(s, photo)
    if (!m || m.part < .04 || m.part > .93) throw 0
    tidy(m.out)
    const f = fill(photo, m.out); m.out = f.m; c.person = f.m
    const d = distance(m.out), n1 = noise(21, k), n2 = noise(4, k + 7), src = f.photo.getContext('2d').getImageData(0, 0, W, H).data
    const sheet = canvas(), sg = sheet.getContext('2d'), o = sg.createImageData(W, H), px = o.data
    for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const q = n2(x, y), w = Math.max(3, 9 + 4.5 * n1(x, y) + 2 * q), rim = Math.min(1, Math.max(0, w - d[i] + .5)), a = Math.max(rim, m.out[i]), p = m.out[i], j = i * 4
      const paper = 246 + 7 * q, t = 1.02 + .035 * n1(x, y)
      px[j] = src[j] * t * p + paper * (1 - p); px[j + 1] = src[j + 1] * t * p + (paper - 5) * (1 - p); px[j + 2] = src[j + 2] * t * p + (paper - 13) * (1 - p); px[j + 3] = a * 255
    }
    sg.putImageData(o, 0, 0)
    g.drawImage(await backdrop(k), 0, 0)
    g.shadowColor = '#200818a0'; g.shadowBlur = 18; g.shadowOffsetX = 6; g.shadowOffsetY = 12
    g.drawImage(sheet, 0, 0); g.shadowColor = 'transparent'
    c.cut = true
  } catch (e) { if (e) console.info('Plain photo kept.', e.message); g.drawImage(photo, 0, 0) }
  return c
}
