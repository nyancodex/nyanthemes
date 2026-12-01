// Sketch kittens: a hand-drawn storybook look, all vector. Each shape is a wobbly closed curve through
// jittered points (wob), filled with a crayon hatch pattern (a pattern per coat colour, ids
// `sk-<key>`, `sk-<key>-p` for siamese points, `sk-cal-o`, `sk-cal-k` for calico patches), then inked
// with one or two loose outlines. The wobble is seeded from the coat key, so every build and both
// rooms draw the same lines. Ink is dark brown on light coats and the coat's light `line` on dark
// coats, so black fur stays outlined on the dark floor.
// Sizes: points are rounded to 1 decimal (n1) to keep seven kittens inside the scene's size limit.
import { n1, rng, seedOf, blend, INK, PINK, BLUSH, MOUTH } from './common.js'

const SCALE = 1.2
const DARK_INK = '#3b2d2a'

const ink = c => (c.dark ? c.line : DARK_INK)
const pt = ([x, y]) => `${Math.round(x)} ${Math.round(y)}`

/** Points around an ellipse, k of them. */
const ell = (cx, cy, rx, ry, k = 10) =>
  Array.from({ length: k }, (_, i) => {
    const a = (i / k) * Math.PI * 2
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]
  })

/** A smooth closed path through the points, each nudged by up to amp. */
function wob(r, pts, amp) {
  const p = pts.map(([x, y]) => [x + (r() - 0.5) * 2 * amp, y + (r() - 0.5) * 2 * amp])
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  let d = `M${pt(mid(p[p.length - 1], p[0]))}`
  for (let i = 0; i < p.length; i++) d += `Q${pt(p[i])} ${pt(mid(p[i], p[(i + 1) % p.length]))}`
  return d + 'Z'
}

/** A smooth open path through the points, nudged by up to amp. */
function wobOpen(r, pts, amp) {
  const p = pts.map(([x, y]) => [x + (r() - 0.5) * 2 * amp, y + (r() - 0.5) * 2 * amp])
  let d = `M${pt(p[0])}`
  for (let i = 1; i < p.length - 1; i++) d += `Q${pt(p[i])} ${pt([(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2])}`
  return d + `L${pt(p[p.length - 1])}`
}

/** One sketched shape: hatched fill, then one or two loose ink lines. */
function shape(r, c, pts, fill, twice) {
  const k = ink(c)
  return `<path d="${wob(r, pts, 0.9)}" fill="${fill}"/>` +
    `<path d="${wob(r, pts, 1.3)}" fill="none" stroke="${k}" stroke-width="1.7" stroke-linejoin="round"/>` +
    (twice ? `<path d="${wob(r, pts, 1.6)}" fill="none" stroke="${k}" stroke-width="0.9" opacity="0.55"/>` : '')
}

function pattern(id, color, hatch, op) {
  return `<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="5" height="5" fill="${color}"/><path d="M0 1.2 H5" stroke="${hatch}" stroke-width="1.2" opacity="${op}"/></pattern>`
}

function defs(coats) {
  const out = []
  for (const c of coats) {
    const hatch = c.dark ? c.line : blend(c.base, '#000000', 0.35)
    out.push(pattern(`sk-${c.key}`, c.base, hatch, c.dark ? 0.2 : 0.35))
    if (c.points) out.push(pattern(`sk-${c.key}-p`, c.points, '#000000', 0.3))
    if (c.patches) {
      out.push(pattern('sk-cal-o', c.patches[0], '#8a4a14', 0.35))
      out.push(pattern('sk-cal-k', c.patches[1], '#9a9090', 0.35))
    }
  }
  return out.join('')
}

const fur = c => `url(#sk-${c.key})`
const pointFur = c => (c.points ? `url(#sk-${c.key}-p)` : fur(c))

/** Head centred on 0,0. */
function head(r, c, open) {
  const k = ink(c)
  const lid = c.dark ? c.eye : INK
  const earL = [[-24, -6], [-21, -36], [-5, -20]]
  const earR = [[7, -20], [24, -36], [26, -5]]
  const earFill = i => (c.patches ? (i ? 'url(#sk-cal-k)' : 'url(#sk-cal-o)') : pointFur(c))
  const marks = []
  if (c.stripe) marks.push(`<path d="${wobOpen(r, [[-4, -19], [-3, -12]], 0.5)}${wobOpen(r, [[3, -21], [3, -13]], 0.5)}${wobOpen(r, [[10, -19], [9, -12]], 0.5)}" stroke="${c.stripe}" stroke-width="2.6" stroke-linecap="round" fill="none"/>`)
  if (c.patches) marks.push(`<path d="${wob(r, ell(-13, -11, 9, 7, 7), 1)}" fill="url(#sk-cal-o)"/><path d="${wob(r, ell(15, -12, 7, 6, 7), 1)}" fill="url(#sk-cal-k)"/>`)
  if (c.belly && c.paws) marks.push(`<path d="${wob(r, ell(3, 11, 12, 8, 8), 0.8)}" fill="${c.belly}"/>`)
  if (c.points) marks.push(`<path d="${wob(r, ell(3, 8, 12, 9, 8), 0.8)}" fill="url(#sk-${c.key}-p)" opacity="0.85"/>`)
  const eye = x => `<ellipse cx="${x}" cy="0" rx="4.2" ry="5" fill="${c.eye}" stroke="${INK}" stroke-width="1"/><ellipse cx="${x + 0.4}" cy="-0.5" rx="2.6" ry="3.7" fill="${INK}"/><circle cx="${x + 1.6}" cy="-2.2" r="1.4" fill="#fff"/>`
  const eyes = `<g class="bk" style="transform-origin:3px 0px">${eye(-6)}${eye(12)}</g>`
  return [
    shape(r, c, earL, earFill(0), false),
    `<path d="${wob(r, [[-20, -9], [-19, -29], [-9, -19]], 0.6)}" fill="${PINK}" opacity="0.8"/>`,
    shape(r, c, earR, earFill(1), false),
    `<path d="${wob(r, [[11, -19], [21, -29], [22, -8]], 0.6)}" fill="${PINK}" opacity="0.8"/>`,
    `<path d="${wob(r, ell(0, 0, 25, 21, 11), 0.9)}" fill="${fur(c)}"/>`,
    marks.join(''),
    `<path d="${wob(r, ell(0, 0, 25, 21, 11), 1.3)}" fill="none" stroke="${k}" stroke-width="1.7"/>`,
    `<path d="${wob(r, ell(0, 0, 25, 21, 11), 1.7)}" fill="none" stroke="${k}" stroke-width="0.9" opacity="0.55"/>`,
    `<path d="M-17 8 l2 -3 l2 3 l2 -3 l2 3 M17 8 l2 -3 l2 3 l2 -3 l2 3" stroke="${BLUSH}" stroke-width="1.2" fill="none" opacity="0.8"/>`,
    open ? `<g class="ey" opacity="1">${eyes}</g>` : eyes,
    open ? `<path class="mo" opacity="0" d="M-10 1 q4 -6 8 0 M8 1 q4 -6 8 0" stroke="${lid}" stroke-width="2" stroke-linecap="round" fill="none"/>` : '',
    `<path d="M1 5 h4 l-2 2.5 z" fill="${c.nose}" stroke="${k}" stroke-width="0.7" stroke-linejoin="round"/>`,
    open ? `<path class="mo" opacity="0" d="M0 10 q3 8 6 0 z" fill="${MOUTH}" stroke="${k}" stroke-width="0.8"/>` : '',
    `<path d="M-0.5 9.5 q1.8 2.5 3.5 0 q1.8 2.5 3.5 0" stroke="${k}" stroke-width="1.1" stroke-linecap="round" fill="none"/>`,
    `<path d="${wobOpen(r, [[22, 6], [28, 4], [34, 5]], 0.6)}${wobOpen(r, [[22, 10], [28, 11], [33, 13]], 0.6)}${wobOpen(r, [[-16, 6], [-22, 4], [-28, 5]], 0.6)}" stroke="${k}" stroke-width="0.8" fill="none" opacity="0.7"/>`,
  ].join('')
}

/** A short capsule leg from (x, top) to the floor, in a swinging group. */
function leg(r, c, cls, x, top, fill) {
  const pts = [[x - 4.5, top], [x + 4.5, top], [x + 5, -6], [x + 4, -1], [x - 4, -1], [x - 5, -6]]
  return `<g class="lg ${cls}" style="transform-origin:${x}px ${top}px">${shape(r, c, pts, fill, false)}</g>`
}

/** A tail: a thick inked line with a hatched line on top. */
function tail(r, c, pts, cls, origin) {
  const line = wobOpen(r, pts, 0.8)
  return `<g class="${cls}" style="transform-origin:${origin}"><path d="${line}" stroke="${ink(c)}" stroke-width="10.5" fill="none" stroke-linecap="round"/><path d="${line}" stroke="${pointFur(c)}" stroke-width="7.5" fill="none" stroke-linecap="round"/></g>`
}

function bodyMarks(r, c, kind) {
  const m = []
  if (kind === 'run') {
    if (c.belly) m.push(`<path d="${wob(r, ell(-4, -17, 18, 5, 8), 0.7)}" fill="${c.belly}"/>`)
    if (c.stripe) m.push(`<path d="${wobOpen(r, [[-20, -40], [-18, -34], [-19, -29]], 0.6)}${wobOpen(r, [[-10, -42], [-8, -35], [-9, -30]], 0.6)}${wobOpen(r, [[0, -41], [2, -35]], 0.6)}" stroke="${c.stripe}" stroke-width="2.8" stroke-linecap="round" fill="none"/>`)
    if (c.patches) m.push(`<path d="${wob(r, ell(-17, -33, 9, 7, 7), 1)}" fill="url(#sk-cal-o)"/><path d="${wob(r, ell(2, -24, 6, 5, 7), 1)}" fill="url(#sk-cal-k)"/>`)
  } else {
    if (c.belly) m.push(`<path d="${wob(r, ell(3, -19, 11, 14, 8), 0.7)}" fill="${c.belly}"/>`)
    if (c.stripe) m.push(`<path d="${wobOpen(r, [[-21, -30], [-15, -28], [-12, -24]], 0.6)}${wobOpen(r, [[-21, -20], [-15, -18], [-13, -14]], 0.6)}${wobOpen(r, [[21, -30], [15, -28], [12, -24]], 0.6)}" stroke="${c.stripe}" stroke-width="2.8" stroke-linecap="round" fill="none"/>`)
    if (c.patches) m.push(`<path d="${wob(r, ell(-12, -28, 9, 9, 7), 1)}" fill="url(#sk-cal-o)"/><path d="${wob(r, ell(14, -12, 6, 6, 7), 1)}" fill="url(#sk-cal-k)"/>`)
  }
  return m.join('')
}

function run(c) {
  const r = rng(seedOf(c.key + 'run'))
  const near = c.paws ?? pointFur(c)
  const far = c.paws ?? (c.points ? pointFur(c) : fur(c))
  const body = ell(-6, -27, 26, 16, 11)
  return [
    `<g class="bob">`,
    leg(r, c, 'fb', 11, -18, far),
    leg(r, c, 'bb', -21, -18, far),
    tail(r, c, [[-28, -30], [-40, -34], [-46, -46], [-42, -58]], 'tl', '-28px -30px'),
    `<path d="${wob(r, body, 0.9)}" fill="${fur(c)}"/>`,
    bodyMarks(r, c, 'run'),
    `<path d="${wob(r, body, 1.3)}" fill="none" stroke="${ink(c)}" stroke-width="1.7"/>`,
    `<path d="${wob(r, body, 1.7)}" fill="none" stroke="${ink(c)}" stroke-width="0.9" opacity="0.55"/>`,
    leg(r, c, 'fn', 6, -15, near),
    leg(r, c, 'bn', -17, -15, near),
    `<g transform="translate(19 -46)">${head(r, c, false)}</g>`,
    `</g>`,
  ].join('')
}

function sit(c) {
  const r = rng(seedOf(c.key + 'sit'))
  const paw = c.paws ?? pointFur(c)
  const body = ell(0, -22, 22, 22, 11)
  const front = x => shape(r, c, [[x - 4, -24], [x + 4, -24], [x + 4.5, -6], [x + 3.5, -1], [x - 3.5, -1], [x - 4.5, -6]], paw, false)
  return [
    tail(r, c, [[-17, -6], [-34, -6], [-42, -20], [-36, -40]], 'tl ts', '-17px -6px'),
    `<path d="${wob(r, body, 0.9)}" fill="${fur(c)}"/>`,
    bodyMarks(r, c, 'sit'),
    `<path d="${wob(r, body, 1.3)}" fill="none" stroke="${ink(c)}" stroke-width="1.7"/>`,
    `<path d="${wob(r, body, 1.7)}" fill="none" stroke="${ink(c)}" stroke-width="0.9" opacity="0.55"/>`,
    shape(r, c, ell(-16, -4, 8, 4.5, 8), paw, false),
    shape(r, c, ell(18, -4, 8, 4.5, 8), paw, false),
    front(-4),
    front(9),
    `<g transform="translate(3 -60)">${head(r, c, true)}</g>`,
  ].join('')
}

export default {
  scale: SCALE,
  top: 98,
  shadow: 28,
  defs,
  css: '',
  run,
  sit,
}
