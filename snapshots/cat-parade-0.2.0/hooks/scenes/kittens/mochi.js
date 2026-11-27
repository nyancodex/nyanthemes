// Mochi kittens: almost a ball with ears. One soft round body with gradient shading (a radial
// gradient per coat, ids `mochi-<key>`), no hard outlines, tiny dot eyes, little nub feet and a round
// tail nub. A faint light rim along the top keeps dark coats visible on the dark floor.
// The running ball squashes and stretches as it hops (the `mbob` keyframes in css below).
// Coat marks are clipped to the ball (`mochi-ball-s`, `mochi-ball-r`): change a ball there too.
import { blend, INK, PINK, BLUSH, MOUTH, TONGUE } from './common.js'

const SCALE = 1.5
// Sitting ball and running ball, as [cx, cy, rx, ry].
const SIT = [0, -27, 31, 27]
const RUN = [-2, -25, 33, 24]

const ball = ([cx, cy, rx, ry], rest) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${rest}/>`
const grad = c => `url(#mochi-${c.key})`
const sub = c => (c.dark ? blend(c.base, '#ffffff', 0.12) : blend(c.base, '#000000', 0.12))

function defs(coats) {
  const g = coats.map(c => {
    const hi = blend(c.base, '#ffffff', c.dark ? 0.42 : 0.45)
    const lo = blend(c.base, '#000000', c.dark ? 0.05 : 0.13)
    return `<radialGradient id="mochi-${c.key}" cx="0.4" cy="0.32" r="0.75"><stop offset="0" stop-color="${hi}"/><stop offset="0.55" stop-color="${c.base}"/><stop offset="1" stop-color="${lo}"/></radialGradient>`
  })
  return g.join('') +
    `<clipPath id="mochi-ball-s">${ball(SIT, '')}</clipPath><clipPath id="mochi-ball-r">${ball(RUN, '')}</clipPath>`
}

/** Face centred on (fx, fy): tiny dot eyes, blush, a little nose and w mouth. */
function face(c, fx, fy, open) {
  const dot = c.dark ? c.eye : INK
  const eye = x => `<circle cx="${x}" cy="${fy}" r="2.7" fill="${dot}"/><circle cx="${x + 0.9}" cy="${fy - 0.9}" r="0.9" fill="#fff"/>`
  const eyes = `<g class="bk" style="transform-origin:${fx}px ${fy}px">${eye(fx - 8)}${eye(fx + 8)}</g>`
  return [
    `<ellipse cx="${fx - 14}" cy="${fy + 5}" rx="4.6" ry="2.7" fill="${BLUSH}" opacity="0.55"/><ellipse cx="${fx + 14}" cy="${fy + 5}" rx="4.6" ry="2.7" fill="${BLUSH}" opacity="0.55"/>`,
    open ? `<g class="ey" opacity="1">${eyes}</g>` : eyes,
    open ? `<path class="mo" opacity="0" d="M${fx - 11} ${fy + 1} q3 -4 6 0 M${fx + 5} ${fy + 1} q3 -4 6 0" stroke="${dot}" stroke-width="1.8" stroke-linecap="round" fill="none"/>` : '',
    `<ellipse cx="${fx}" cy="${fy + 3}" rx="1.5" ry="1" fill="${c.nose}"/>`,
    open ? `<g class="mo" opacity="0"><ellipse cx="${fx}" cy="${fy + 8}" rx="2.8" ry="3.2" fill="${MOUTH}"/><ellipse cx="${fx}" cy="${fy + 9.8}" rx="1.8" ry="1.1" fill="${TONGUE}"/></g>` : '',
    `<path d="M${fx - 3} ${fy + 5} q1.5 1.8 3 0 q1.5 1.8 3 0" stroke="${c.mouth ?? c.line}" stroke-width="1.1" stroke-linecap="round" fill="none"/>`,
  ].join('')
}

/** Coat marks inside the ball, around a face at (fx, fy). */
function marks(c, b, fx, fy, clip) {
  const [cx, cy, rx, ry] = b
  const top = cy - ry
  const m = []
  if (c.belly) m.push(`<ellipse cx="${fx}" cy="${cy + ry * 0.75}" rx="${rx * 0.6}" ry="${ry * 0.55}" fill="${c.belly}"/>`)
  if (c.belly && c.paws) m.push(`<ellipse cx="${fx}" cy="${fy + 6}" rx="9" ry="7" fill="${c.belly}"/>`)
  if (c.stripe) m.push(`<path d="M${fx - 6} ${top - 1} q1.5 5 0 9 M${fx} ${top - 1} v10 M${fx + 6} ${top - 1} q-1.5 5 0 9 M${cx - rx - 1} ${cy - 2} h8 M${cx - rx - 1} ${cy + 4} h7" stroke="${c.stripe}" stroke-width="2.8" stroke-linecap="round" fill="none" opacity="0.85"/>`)
  if (c.patches) m.push(`<circle cx="${cx - rx * 0.75}" cy="${top + 6}" r="15" fill="${c.patches[0]}" opacity="0.92"/><circle cx="${cx + rx * 0.85}" cy="${cy + 8}" r="11" fill="${c.patches[1]}" opacity="0.92"/>`)
  if (c.points) m.push(`<ellipse cx="${fx}" cy="${fy + 3}" rx="13" ry="9" fill="${c.points}" opacity="0.5"/>`)
  return m.length ? `<g clip-path="url(#${clip})">${m.join('')}</g>` : ''
}

function ears(c, l, r) {
  const fill = c.points ?? c.base
  // A soft rounded triangle around (x, y), tilted by rot degrees, with a pink inside.
  const one = ([x, y, rot], f) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-9 7 Q-4 -12 0 -12 Q4 -12 9 7 Z" fill="${f}" stroke="${f}" stroke-width="3" stroke-linejoin="round"/><path d="M-4.5 6 Q-2 -6 0 -6 Q2 -6 4.5 6 Z" fill="${PINK}" opacity="0.85"/></g>`
  return one(l, c.patches ? c.patches[0] : fill) + one(r, c.patches ? c.patches[1] : fill)
}

const rim = ([cx, cy, rx, ry], c) =>
  `<path d="M${cx - rx * 0.72} ${cy - ry * 0.7} Q${cx} ${cy - ry * 1.32} ${cx + rx * 0.72} ${cy - ry * 0.7}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${c.dark ? 0.55 : 0.3}"/>`

function nub(cls, x, color) {
  return `<ellipse class="lg ${cls}" style="transform-origin:${x}px -8px" cx="${x}" cy="-3.5" rx="6.5" ry="4.2" fill="${color}"/>`
}

function run(c) {
  const feet = c.paws ?? c.points ?? sub(c)
  const [fx, fy] = [14, -27]
  return [
    `<g class="bob">`,
    nub('fb', 14, feet),
    nub('bb', -18, feet),
    `<circle class="tl" style="transform-origin:-30px -22px" cx="-33" cy="-24" r="7.5" fill="${c.points ?? c.base}"/>`,
    ears(c, [-6, -44, -22], [20, -45, 22]),
    ball(RUN, ` fill="${grad(c)}"`),
    marks(c, RUN, fx, fy, 'mochi-ball-r'),
    rim(RUN, c),
    face(c, fx, fy, false),
    nub('fn', 9, feet),
    nub('bn', -13, feet),
    `</g>`,
  ].join('')
}

function sit(c) {
  const feet = c.paws ?? c.points ?? sub(c)
  const [fx, fy] = [3, -30]
  return [
    `<circle class="tl ts" style="transform-origin:-26px -10px" cx="-30" cy="-11" r="8" fill="${c.points ?? c.base}"/>`,
    ears(c, [-15, -49, -20], [19, -49, 20]),
    ball(SIT, ` fill="${grad(c)}"`),
    marks(c, SIT, fx, fy, 'mochi-ball-s'),
    rim(SIT, c),
    face(c, fx, fy, true),
    `<ellipse cx="-9" cy="-2.5" rx="7" ry="4" fill="${feet}"/><ellipse cx="13" cy="-2.5" rx="7" ry="4" fill="${feet}"/>`,
  ].join('')
}

export default {
  scale: SCALE,
  top: 60,
  shadow: 30,
  defs,
  css: [
    // A softer, squishier hop: the ball squashes on landing and stretches in the air.
    '.bob{animation:mbob 0.3s ease-in-out infinite alternate}',
    '@keyframes mbob{from{transform:translateY(0) scale(1.05,0.95)}to{transform:translateY(-8px) scale(0.97,1.04)}}',
  ].join('\n'),
  run,
  sit,
}
