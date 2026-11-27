// Chibi kittens: a big round head about as wide as the body, big shiny eyes with highlight dots,
// pink ears, blush, a w mouth, a chubby body, stubby legs with pink toe beans, a fluffy tail and soft
// outlines (the coat's `line`, so black fur still reads on the dark floor).
// Coat marks are clipped to the shapes in CLIPS: change a head or body shape there too.
import { n, INK, PINK } from './common.js'

// Everything is in a kitten's own units, facing right, feet on y = 0; catSvg() scales it by KITTEN.
// The head is drawn once, centred on 0,0, and placed by each pose.
const KITTEN = 1.15
const HEAD_RX = 30
const HEAD_RY = 26
// Clip shapes for coat markings, shared by every kitten (same geometry for all coats).
const CLIPS =
  `<clipPath id="kit-head"><ellipse rx="${HEAD_RX}" ry="${HEAD_RY}"/></clipPath>` +
  `<clipPath id="kit-body-r"><ellipse cx="-6" cy="-27" rx="28" ry="19"/></clipPath>` +
  `<clipPath id="kit-body-s"><ellipse cx="0" cy="-24" rx="26" ry="24"/></clipPath>`

const pt = p => `${n(p[0])} ${n(p[1])}`
const mix = (a, b, f) => [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]

/** A soft rounded ear from base point a over tip t to base point b, with a pink inside. */
function ear(c, fill, a, t, b) {
  const shape = (a, t, b) => `M${pt(a)} L${pt(mix(t, a, 0.32))} Q${pt(t)} ${pt(mix(t, b, 0.32))} L${pt(b)} Z`
  const g = [(a[0] + t[0] + b[0]) / 3, (a[1] + t[1] + b[1]) / 3 + 4]
  const inner = shape(mix(a, g, 0.45), mix(t, g, 0.42), mix(b, g, 0.45))
  return `<path d="${shape(a, t, b)}" fill="${fill}" stroke="${c.line}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="${inner}" fill="${PINK}"/>`
}

/** Head centred on 0,0: ears, coat marks, big shiny eyes, tiny nose, w mouth, blush. */
function head(c, open) {
  const earL = c.points ?? (c.patches ? c.patches[0] : c.base)
  const earR = c.points ?? (c.patches ? c.patches[1] : c.base)
  const marks = []
  if (c.stripe) {
    marks.push(`<path d="M-5 -25 l1.5 8 M3 -26 v9 M11 -25 l-1.5 8 M-31 2 h8 M-31 8 h7 M31 2 h-8 M31 8 h-7" stroke="${c.stripe}" stroke-width="3" stroke-linecap="round" fill="none"/>`)
  }
  if (c.patches) {
    marks.push(`<circle cx="-24" cy="-18" r="17" fill="${c.patches[0]}"/><circle cx="25" cy="-21" r="13" fill="${c.patches[1]}"/>`)
  }
  if (c.belly && c.paws) {
    marks.push(`<path d="M3 -6 q-7 10 -17 14 q0 13 17 13 q17 0 17 -13 q-10 -4 -17 -14 z" fill="${c.belly}"/>`)
  }
  if (c.points) marks.push(`<ellipse cx="3" cy="9" rx="17" ry="13" fill="${c.points}" opacity="0.7"/>`)
  const eye = x =>
    `<ellipse cx="${x}" cy="-1" rx="5.8" ry="7" fill="${c.eye}" stroke="${INK}" stroke-width="1.1"/>` +
    `<ellipse cx="${x}" cy="-2" rx="4" ry="5.5" fill="${INK}"/>` +
    `<circle cx="${x + 1.8}" cy="-4.2" r="2.3" fill="#fff"/><circle cx="${x - 1.9}" cy="2.2" r="1.1" fill="#fff" opacity="0.9"/>`
  const eyes = `<g class="bk" style="transform-origin:3px -1px">${eye(-8)}${eye(14)}</g>`
  const lid = c.dark ? c.eye : INK
  return [
    ear(c, earL, [-27, -10], [-23, -42], [-6, -24]),
    ear(c, earR, [9, -24], [27, -42], [29, -8]),
    `<ellipse rx="${HEAD_RX}" ry="${HEAD_RY}" fill="${c.base}"/>`,
    marks.length ? `<g clip-path="url(#kit-head)">${marks.join('')}</g>` : '',
    `<ellipse cx="-13" cy="-15" rx="9" ry="4.5" transform="rotate(-25 -13 -15)" fill="#fff" opacity="0.2"/>`,
    `<ellipse rx="${HEAD_RX}" ry="${HEAD_RY}" fill="none" stroke="${c.line}" stroke-width="2"/>`,
    `<ellipse cx="-16" cy="9" rx="5.5" ry="3.2" fill="#ff8aa0" opacity="0.5"/><ellipse cx="22" cy="9" rx="5.5" ry="3.2" fill="#ff8aa0" opacity="0.5"/>`,
    open ? `<g class="ey" opacity="1">${eyes}</g>` : eyes,
    open ? `<path class="mo" opacity="0" d="M-13.8 0 q5.8 -7 11.6 0 M8.2 0 q5.8 -7 11.6 0" stroke="${lid}" stroke-width="2.4" stroke-linecap="round" fill="none"/>` : '',
    `<path d="M0.6 6 h4.8 q0 1.7 -2.4 3.1 q-2.4 -1.4 -2.4 -3.1 z" fill="${c.nose}" stroke="${c.nose}" stroke-width="1" stroke-linejoin="round"/>`,
    open ? `<g class="mo" opacity="0"><ellipse cx="3" cy="14.5" rx="3.8" ry="4.3" fill="#7a2c3a"/><ellipse cx="3" cy="16.8" rx="2.5" ry="1.6" fill="#ff8f9f"/></g>` : '',
    `<path d="M-2 10.5 q2.5 3 5 0 q2.5 3 5 0" stroke="${c.mouth ?? c.line}" stroke-width="1.4" stroke-linecap="round" fill="none"/>`,
    `<path d="M26 7 l10 -2 M26 11 l10 2 M-20 7 l-10 -2 M-20 11 l-10 2" stroke="${c.line}" stroke-width="1" stroke-linecap="round" opacity="0.6"/>`,
  ].join('')
}

/** A stubby leg from (x, top) down to a round paw on the floor, with a pink toe bean underneath. */
function leg(c, cls, x, top, color, paw) {
  return `<g class="lg ${cls}" style="transform-origin:${x}px ${top}px">` +
    `<line x1="${x}" y1="${top}" x2="${x}" y2="-5" stroke="${c.line}" stroke-width="12.6" stroke-linecap="round"/>` +
    `<line x1="${x}" y1="${top}" x2="${x}" y2="-5" stroke="${color}" stroke-width="10" stroke-linecap="round"/>` +
    `<ellipse cx="${x + 1}" cy="-4.5" rx="6.5" ry="4.5" fill="${paw}" stroke="${c.line}" stroke-width="2"/>` +
    `<ellipse cx="${x + 1.5}" cy="-1.6" rx="3" ry="1.3" fill="${PINK}"/></g>`
}

/** A fluffy tail: a thick soft stroke with an outline. */
function tail(c, d) {
  return `<path d="${d}" stroke="${c.line}" stroke-width="13.6" fill="none" stroke-linecap="round"/>` +
    `<path d="${d}" stroke="${c.points ?? c.base}" stroke-width="11" fill="none" stroke-linecap="round"/>`
}

/** Running drawing: a bouncy trot, round bean body, big head forward, tail up. Facing right, feet on y = 0. */
function runPose(c) {
  const near = c.points ?? c.base
  const far = c.points ?? c.shade
  const paw = c.paws ?? near
  const marks = []
  if (c.belly) marks.push(`<ellipse cx="-4" cy="-12" rx="22" ry="9" fill="${c.belly}"/>`)
  if (c.stripe) marks.push(`<path d="M-24 -46 q4 8 0 15 M-13 -47 q4 8 0 15 M-2 -46 q4 7 0 13" stroke="${c.stripe}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`)
  if (c.patches) marks.push(`<ellipse cx="-20" cy="-38" rx="13" ry="10" fill="${c.patches[0]}"/><ellipse cx="0" cy="-18" rx="9" ry="7" fill="${c.patches[1]}"/>`)
  if (c.points) marks.push(`<ellipse cx="-30" cy="-26" rx="10" ry="16" fill="${c.points}" opacity="0.35"/>`)
  return [
    `<g class="bob">`,
    leg(c, 'fb', 12, -18, far, c.paws ?? far),
    leg(c, 'bb', -24, -18, far, c.paws ?? far),
    `<g class="tl" style="transform-origin:-28px -30px">${tail(c, 'M-28 -30 C-44 -34 -52 -50 -44 -63')}</g>`,
    `<ellipse cx="-6" cy="-27" rx="28" ry="19" fill="${c.base}"/>`,
    marks.length ? `<g clip-path="url(#kit-body-r)">${marks.join('')}</g>` : '',
    `<ellipse cx="-6" cy="-27" rx="28" ry="19" fill="none" stroke="${c.line}" stroke-width="2"/>`,
    leg(c, 'fn', 7, -14, near, paw),
    leg(c, 'bn', -19, -14, near, paw),
    `<g transform="translate(20 -50)">${head(c, false)}</g>`,
    `</g>`,
  ].join('')
}

/** Sitting drawing: a round upright sit, paws together, tail curled up behind. Facing right, feet on y = 0. */
function sitPose(c) {
  const legColor = c.points ?? c.base
  const paw = c.paws ?? legColor
  const marks = []
  if (c.belly) marks.push(`<ellipse cx="3" cy="-18" rx="14" ry="18" fill="${c.belly}"/>`)
  if (c.stripe) marks.push(`<path d="M-27 -32 q8 1 11 8 M-27 -21 q8 1 10 7 M27 -32 q-8 1 -11 8 M27 -21 q-8 1 -10 7" stroke="${c.stripe}" stroke-width="3.2" stroke-linecap="round" fill="none"/>`)
  if (c.patches) marks.push(`<circle cx="-18" cy="-32" r="13" fill="${c.patches[0]}"/><ellipse cx="19" cy="-12" rx="9" ry="8" fill="${c.patches[1]}"/>`)
  if (c.points) marks.push(`<ellipse cx="-22" cy="-14" rx="12" ry="14" fill="${c.points}" opacity="0.3"/>`)
  const foot = x => `<ellipse cx="${x}" cy="-5" rx="9.5" ry="5.5" fill="${legColor}" stroke="${c.line}" stroke-width="2"/>`
  const front = x =>
    `<line x1="${x}" y1="-22" x2="${x}" y2="-6" stroke="${c.line}" stroke-width="11.4" stroke-linecap="round"/>` +
    `<line x1="${x}" y1="-22" x2="${x}" y2="-6" stroke="${legColor}" stroke-width="9" stroke-linecap="round"/>` +
    `<ellipse cx="${x}" cy="-4.8" rx="6.3" ry="4.6" fill="${paw}" stroke="${c.line}" stroke-width="2"/>` +
    `<path d="M${x - 2} -6.5 v2.6 M${x + 2} -6.5 v2.6" stroke="${c.line}" stroke-width="1.1" stroke-linecap="round"/>`
  return [
    `<g class="tl ts" style="transform-origin:-18px -8px">${tail(c, 'M-18 -8 C-44 -6 -50 -32 -37 -46')}</g>`,
    `<ellipse cx="0" cy="-24" rx="26" ry="24" fill="${c.base}"/>`,
    marks.length ? `<g clip-path="url(#kit-body-s)">${marks.join('')}</g>` : '',
    `<ellipse cx="0" cy="-24" rx="26" ry="24" fill="none" stroke="${c.line}" stroke-width="2"/>`,
    foot(-18),
    foot(21),
    front(-4),
    front(10),
    `<g transform="translate(3 -66)">${head(c, true)}</g>`,
  ].join('')
}

export default {
  scale: KITTEN,
  // Highest point of the sitting kitten (ear tips), unscaled: the meow bubble sits above it.
  top: 108,
  shadow: 32,
  defs: () => CLIPS,
  css: '',
  run: runPose,
  sit: sitPose,
}
