// Anime kittens: clean dark line art, cel shading and big glossy eyes. Each eye is a tall iris with a
// dark-to-light gradient (ids `ani-eye-<key>`), a pupil, one big and one small white shine and a thick
// upper lash line with a flick at the outer corner. Shading is hard-edged, not soft: one cel-shadow tone
// per coat (cel() below) under the chin, on the back and where the head shades the body, plus a sharp
// shine streak on the head. Blush is short diagonal hatch lines, the closed mouth shows a tiny fang,
// and a meow opens a wide mouth, closes the eyes into ^ ^ and pops a small sparkle beside the head.
// Coat marks and shadows are clipped to the shapes in CLIPS (`ani-head`, `ani-body-r`, `ani-body-s`):
// change a head or body shape there too.
import { blend, INK, PINK, BLUSH, MOUTH, TONGUE } from './common.js'

const SCALE = 1.15
const HEAD_RX = 30
const HEAD_RY = 25
const RUN_BODY = [-6, -27, 28, 19]
const SIT_BODY = [0, -24, 26, 24]
const ell = ([cx, cy, rx, ry], rest) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${rest}/>`

const CLIPS =
  `<clipPath id="ani-head"><ellipse rx="${HEAD_RX}" ry="${HEAD_RY}"/></clipPath>` +
  `<clipPath id="ani-body-r">${ell(RUN_BODY, '')}</clipPath>` +
  `<clipPath id="ani-body-s">${ell(SIT_BODY, '')}</clipPath>`

/** Line art: the coat line pushed toward ink on light fur, the light coat line on dark fur. */
const ink = c => (c.dark ? c.line : blend(c.line, INK, 0.5))
/** The one cel-shadow tone: a cool violet-tinted shade on light fur, plain darker on dark fur. */
const cel = c => (c.dark ? blend(c.base, '#000000', 0.32) : blend(c.base, '#6a5a8c', 0.26))

function defs(coats) {
  const eyes = coats.map(c =>
    `<linearGradient id="ani-eye-${c.key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${blend(c.eye, INK, 0.6)}"/><stop offset="0.5" stop-color="${c.eye}"/><stop offset="1" stop-color="${blend(c.eye, '#ffffff', 0.5)}"/></linearGradient>`)
  return eyes.join('') + CLIPS
}

/** A pointed ear from base a over tip t to base b, with a pink inside and a little tuft. */
function ear(c, fill, a, t, b) {
  const g = [(a[0] + t[0] + b[0]) / 3, (a[1] + t[1] + b[1]) / 3 + 5]
  const m = (p, f) => [p[0] + f * (g[0] - p[0]), p[1] + f * (g[1] - p[1])].map(v => Math.round(v * 10) / 10)
  const tri = (p, q, r) => `M${p.join(' ')} L${q.join(' ')} L${r.join(' ')} Z`
  const ia = m(a, 0.45)
  const ib = m(b, 0.45)
  return `<path d="${tri(a, t, b)}" fill="${fill}" stroke="${ink(c)}" stroke-width="2.2" stroke-linejoin="round"/>` +
    `<path d="${tri(ia, m(t, 0.38), ib)}" fill="${PINK}"/>` +
    `<path d="M${ia.join(' ')} l2 -6 M${ib.join(' ')} l-2 -6" stroke="${c.points ? PINK : '#ffffff'}" stroke-width="1.1" stroke-linecap="round" opacity="0.8"/>`
}

/** One glossy eye at x; side is -1 for the left eye and 1 for the right, so the lash flicks outward. */
function eye(c, x, side) {
  return `<ellipse cx="${x}" cy="0" rx="7" ry="9" fill="url(#ani-eye-${c.key})" stroke="${INK}" stroke-width="0.9"/>` +
    `<ellipse cx="${x + 0.5}" cy="1" rx="3.3" ry="5.4" fill="${INK}"/>` +
    `<ellipse cx="${x + 2.4}" cy="-3.8" rx="2.7" ry="3.3" fill="#fff"/><circle cx="${x - 2.6}" cy="4.6" r="1.4" fill="#fff"/>` +
    `<path d="M${x - 7.5 * side} -2 Q${x} -12.5 ${x + 7.5 * side} -3 l${2.4 * side} -2.4" stroke="${INK}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
}

/** Head centred on 0,0. */
function head(c, open) {
  const earL = c.points ?? (c.patches ? c.patches[0] : c.base)
  const earR = c.points ?? (c.patches ? c.patches[1] : c.base)
  const line = ink(c)
  const marks = []
  if (c.stripe) marks.push(`<path d="M-5 -24 l1.5 8 M3 -25 v9 M11 -24 l-1.5 8 M-31 2 h8 M-31 8 h7 M31 2 h-8 M31 8 h-7" stroke="${c.stripe}" stroke-width="3" stroke-linecap="round" fill="none"/>`)
  if (c.patches) marks.push(`<circle cx="-24" cy="-17" r="17" fill="${c.patches[0]}"/><circle cx="25" cy="-20" r="13" fill="${c.patches[1]}"/>`)
  if (c.belly && c.paws) marks.push(`<path d="M3 -5 q-7 10 -17 14 q0 13 17 13 q17 0 17 -13 q-10 -4 -17 -14 z" fill="${c.belly}"/>`)
  if (c.points) marks.push(`<ellipse cx="3" cy="9" rx="17" ry="13" fill="${c.points}" opacity="0.7"/>`)
  // Cel shadow along the jaw and a sharp shine streak across the crown.
  marks.push(`<path d="M-32 6 C-16 19 18 19 32 4 V30 H-32 Z" fill="${cel(c)}" opacity="0.75"/>`)
  marks.push(`<path d="M-21 -15 C-13 -22 3 -24 13 -21 C3 -19 -9 -16 -18 -10 Z" fill="#fff" opacity="${c.dark ? 0.22 : 0.4}"/>`)
  const eyes = `<g class="bk" style="transform-origin:3px 0px">${eye(c, -9, -1)}${eye(c, 15, 1)}</g>`
  const lid = c.dark ? c.eye : INK
  const fang = (x, y) => `<path d="M${x} ${y} l1 2.6 l1 -2.6 z" fill="#fff" stroke="${line}" stroke-width="0.5" stroke-linejoin="round"/>`
  const star = (x, y, r) => `<path d="M${x} ${y - r} Q${x + r * 0.15} ${y - r * 0.15} ${x + r} ${y} Q${x + r * 0.15} ${y + r * 0.15} ${x} ${y + r} Q${x - r * 0.15} ${y + r * 0.15} ${x - r} ${y} Q${x - r * 0.15} ${y - r * 0.15} ${x} ${y - r} Z" fill="#ffe27a" stroke="${line}" stroke-width="0.8" stroke-linejoin="round"/>`
  return [
    ear(c, earL, [-27, -8], [-24, -44], [-5, -23]),
    ear(c, earR, [8, -23], [27, -44], [29, -6]),
    `<ellipse rx="${HEAD_RX}" ry="${HEAD_RY}" fill="${c.base}"/>`,
    `<g clip-path="url(#ani-head)">${marks.join('')}</g>`,
    `<ellipse rx="${HEAD_RX}" ry="${HEAD_RY}" fill="none" stroke="${line}" stroke-width="2.4"/>`,
    `<ellipse cx="-17" cy="10" rx="6" ry="3" fill="${BLUSH}" opacity="0.35"/><ellipse cx="23" cy="10" rx="6" ry="3" fill="${BLUSH}" opacity="0.35"/>`,
    `<path d="M-22 11 l2.4 -3.6 M-18 11 l2.4 -3.6 M-14 11 l2.4 -3.6 M18 11 l2.4 -3.6 M22 11 l2.4 -3.6 M26 11 l2.4 -3.6" stroke="${BLUSH}" stroke-width="1.3" stroke-linecap="round"/>`,
    open ? `<g class="ey" opacity="1">${eyes}</g>` : eyes,
    open ? `<path class="mo" opacity="0" d="M-15 2 L-9 -5 L-3 2 M9 2 L15 -5 L21 2" stroke="${lid}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` : '',
    `<path d="M1.5 7 h3 l-1.5 1.8 z" fill="${c.nose}" stroke="${c.nose}" stroke-width="0.8" stroke-linejoin="round"/>`,
    `<path d="M-1.5 10.5 q2.25 2.6 4.5 0 q2.25 2.6 4.5 0" stroke="${c.mouth ?? line}" stroke-width="1.3" stroke-linecap="round" fill="none"/>`,
    fang(4.6, 11.4),
    open ? `<g class="mo" opacity="0"><path d="M-3.5 11 Q3 9.4 9.5 11 Q8.5 21 3 21 Q-2.5 21 -3.5 11 Z" fill="${MOUTH}" stroke="${line}" stroke-width="1.2" stroke-linejoin="round"/><ellipse cx="3" cy="18.2" rx="3.4" ry="2" fill="${TONGUE}"/>${fang(5.2, 11)}${star(37, -30, 8)}${star(-36, -26, 4.5)}</g>` : '',
    `<path d="M27 6 l10 -2 M27 10 l10 2 M-21 6 l-10 -2 M-21 10 l-10 2" stroke="${line}" stroke-width="1" stroke-linecap="round" opacity="0.55"/>`,
  ].join('')
}

/** A stubby leg from (x, top) to a round paw, with a toe bean. */
function leg(c, cls, x, top, color, paw) {
  const line = ink(c)
  return `<g class="lg ${cls}" style="transform-origin:${x}px ${top}px">` +
    `<line x1="${x}" y1="${top}" x2="${x}" y2="-5" stroke="${line}" stroke-width="13" stroke-linecap="round"/>` +
    `<line x1="${x}" y1="${top}" x2="${x}" y2="-5" stroke="${color}" stroke-width="10" stroke-linecap="round"/>` +
    `<ellipse cx="${x + 1}" cy="-4.5" rx="6.5" ry="4.5" fill="${paw}" stroke="${line}" stroke-width="2"/>` +
    `<ellipse cx="${x + 1.5}" cy="-1.6" rx="3" ry="1.3" fill="${PINK}"/></g>`
}

/** Tail: an inked thick stroke with a cel-shadow stripe along its underside. */
function tail(c, d) {
  const fill = c.points ?? c.base
  return `<path d="${d}" stroke="${ink(c)}" stroke-width="13.8" fill="none" stroke-linecap="round"/>` +
    `<path d="${d}" stroke="${fill}" stroke-width="11" fill="none" stroke-linecap="round"/>` +
    `<path d="${d}" stroke="${c.points ? blend(c.points, '#000000', 0.25) : cel(c)}" stroke-width="3.5" fill="none" stroke-linecap="round" transform="translate(1.5 2.5)" opacity="0.7"/>`
}

function run(c) {
  const near = c.points ?? c.base
  const far = c.points ?? c.shade
  const paw = c.paws ?? near
  const marks = []
  if (c.belly) marks.push(`<ellipse cx="-4" cy="-12" rx="22" ry="9" fill="${c.belly}"/>`)
  if (c.stripe) marks.push(`<path d="M-24 -46 q4 8 0 15 M-13 -47 q4 8 0 15 M-2 -46 q4 7 0 13" stroke="${c.stripe}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`)
  if (c.patches) marks.push(`<ellipse cx="-20" cy="-38" rx="13" ry="10" fill="${c.patches[0]}"/><ellipse cx="0" cy="-18" rx="9" ry="7" fill="${c.patches[1]}"/>`)
  if (c.points) marks.push(`<ellipse cx="-30" cy="-26" rx="10" ry="16" fill="${c.points}" opacity="0.35"/>`)
  marks.push(`<path d="M-36 -22 C-20 -11 8 -11 24 -22 V0 H-36 Z" fill="${cel(c)}" opacity="0.7"/>`)
  marks.push(`<ellipse cx="15" cy="-30" rx="13" ry="10" fill="${cel(c)}" opacity="0.7"/>`)
  return [
    `<g class="bob">`,
    leg(c, 'fb', 12, -18, far, c.paws ?? far),
    leg(c, 'bb', -24, -18, far, c.paws ?? far),
    `<g class="tl" style="transform-origin:-28px -30px">${tail(c, 'M-28 -30 C-44 -34 -52 -50 -44 -63')}</g>`,
    ell(RUN_BODY, ` fill="${c.base}"`),
    `<g clip-path="url(#ani-body-r)">${marks.join('')}</g>`,
    ell(RUN_BODY, ` fill="none" stroke="${ink(c)}" stroke-width="2.4"`),
    leg(c, 'fn', 7, -14, near, paw),
    leg(c, 'bn', -19, -14, near, paw),
    `<g transform="translate(20 -50)">${head(c, false)}</g>`,
    `</g>`,
  ].join('')
}

function sit(c) {
  const legColor = c.points ?? c.base
  const paw = c.paws ?? legColor
  const line = ink(c)
  const marks = []
  if (c.belly) marks.push(`<ellipse cx="3" cy="-18" rx="14" ry="18" fill="${c.belly}"/>`)
  if (c.stripe) marks.push(`<path d="M-27 -32 q8 1 11 8 M-27 -21 q8 1 10 7 M27 -32 q-8 1 -11 8 M27 -21 q-8 1 -10 7" stroke="${c.stripe}" stroke-width="3.2" stroke-linecap="round" fill="none"/>`)
  if (c.patches) marks.push(`<circle cx="-18" cy="-32" r="13" fill="${c.patches[0]}"/><ellipse cx="19" cy="-12" rx="9" ry="8" fill="${c.patches[1]}"/>`)
  if (c.points) marks.push(`<ellipse cx="-22" cy="-14" rx="12" ry="14" fill="${c.points}" opacity="0.3"/>`)
  // Cel shadow on the back and where the head shades the chest.
  marks.push(`<path d="M-28 -50 C-12 -40 -12 -14 -20 0 H-30 Z" fill="${cel(c)}" opacity="0.7"/>`)
  marks.push(`<ellipse cx="3" cy="-44" rx="22" ry="7" fill="${cel(c)}" opacity="0.7"/>`)
  const foot = x => `<ellipse cx="${x}" cy="-5" rx="9.5" ry="5.5" fill="${legColor}" stroke="${line}" stroke-width="2"/>`
  const front = x =>
    `<line x1="${x}" y1="-22" x2="${x}" y2="-6" stroke="${line}" stroke-width="12" stroke-linecap="round"/>` +
    `<line x1="${x}" y1="-22" x2="${x}" y2="-6" stroke="${legColor}" stroke-width="9" stroke-linecap="round"/>` +
    `<ellipse cx="${x}" cy="-4.8" rx="6.3" ry="4.6" fill="${paw}" stroke="${line}" stroke-width="2"/>` +
    `<path d="M${x - 2} -6.5 v2.6 M${x + 2} -6.5 v2.6" stroke="${line}" stroke-width="1.1" stroke-linecap="round"/>`
  return [
    `<g class="tl ts" style="transform-origin:-18px -8px">${tail(c, 'M-18 -8 C-44 -6 -50 -32 -37 -46')}</g>`,
    ell(SIT_BODY, ` fill="${c.base}"`),
    `<g clip-path="url(#ani-body-s)">${marks.join('')}</g>`,
    ell(SIT_BODY, ` fill="none" stroke="${line}" stroke-width="2.4"`),
    foot(-18),
    foot(21),
    front(-4),
    front(10),
    `<g transform="translate(3 -66)">${head(c, true)}</g>`,
  ].join('')
}

export default {
  scale: SCALE,
  top: 110,
  shadow: 32,
  defs,
  css: '',
  run,
  sit,
}
