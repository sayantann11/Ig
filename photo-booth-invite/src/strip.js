import set from './settings.js'
import { canvas, freeCorner, W, H } from './cut.js'
const U = 6
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })

/** Draws the guest's strip: three photos, the couple's names, date and place. */
export async function makeStrip(photos) {
  const [paper, peek] = await Promise.all([img('art/strip.webp'), set.couplePeeks ? img('art/peek.webp') : null, document.fonts.load('126px Shri'), document.fonts.load('600 78px Anek')])
  const c = canvas(128 * U, 438 * U), g = c.getContext('2d')
  g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, c.width, c.height)
  g.drawImage(paper, 0, 0, c.width, c.height)
  photos.forEach((p, i) => {
    const x = 8 * U, y = (9 + i * 113) * U
    g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip()
    g.drawImage(p, x, y, W, H)
    const at = peek && i === 1 && freeCorner(p.person, peek.height / peek.width)
    if (at) { const w = W * at.size, h = w * peek.height / peek.width; g.drawImage(peek, at.left ? x - 6 : x + W - w + 6, y + H - h + 6, w, h) }
    g.restore()
  })
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#c41c2c'
  const fit = (t, size, font, max) => { g.font = font(size); const k = Math.min(1, max / g.measureText(t).width); g.font = font(size * k) }
  const shri = s => `${s}px Shri`, anek = s => `600 ${s}px Anek`, mid = c.width / 2
  fit(`${set.first} &`, 21 * U, shri, 112 * U); g.fillText(`${set.first} &`, mid, 367 * U)
  fit(set.second, 21 * U, shri, 112 * U); g.fillText(set.second, mid, 387 * U)
  g.fillStyle = '#3e1230'
  fit(set.when, 13 * U, anek, 114 * U); g.fillText(set.when, mid, 406 * U)
  fit(set.where, 13 * U, anek, 114 * U); g.fillText(set.where, mid, 422.5 * U)
  return c
}
