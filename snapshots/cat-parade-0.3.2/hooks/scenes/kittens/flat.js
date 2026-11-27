// Flat kittens: geometric shapes with no outlines and a small palette per coat. A circle head with
// straight triangle ears, a dome body, capsule legs, and a two-tone split (the far half one step
// darker, or lighter on dark fur) instead of lines. Coat marks are simple shapes placed inside the
// head circle and body dome, so nothing needs clipping: move a mark with its shape.
import { blend, INK, PINK, BLUSH, MOUTH } from './common.js'

const SCALE = 1.25
const R = 22 // head radius

/** Second tone: a step darker on light fur, a step lighter on dark fur, so dark kittens still read at night. */
const tone = c => (c.dark ? blend(c.base, '#ffffff', 0.36) : blend(c.base, '#000000', 0.08))
const fur = c => (c.dark ? blend(c.base, '#ffffff', 0.22) : c.base)

function head(c, open) {
  const base = fur(c)
  const ear = c.points ?? base
  const marks = []
  if (c.stripe) marks.push(`<rect x="-6" y="-21" width="3" height="8" rx="1.5" fill="${c.stripe}"/><rect x="-0.5" y="-22" width="3" height="9" rx="1.5" fill="${c.stripe}"/><rect x="5" y="-21" width="3" height="8" rx="1.5" fill="${c.stripe}"/>`)
  if (c.patches) marks.push(`<path d="M0 0 L-${R} 0 A${R} ${R} 0 0 1 0 -${R} Z" fill="${c.patches[0]}"/><path d="M0 0 L0 -${R} A${R} ${R} 0 0 1 15.56 -15.56 Z" fill="${c.patches[1]}"/>`)
  if (c.belly && c.paws) marks.push(`<path d="M0 -2 L-11.9 18.5 A${R} ${R} 0 0 0 11.9 18.5 Z" fill="${c.belly}"/>`)
  if (c.points) marks.push(`<circle cx="2" cy="8" r="11" fill="${c.points}"/>`)
  const lid = c.dark ? c.eye : INK
  const eye = x => `<circle cx="${x}" cy="0" r="3.8" fill="${c.eye}"/><circle cx="${x + 0.5}" cy="0.3" r="2.2" fill="${INK}"/><circle cx="${x + 1.3}" cy="-1" r="0.9" fill="#fff"/>`
  const eyes = `<g class="bk" style="transform-origin:2px 0px">${eye(-7)}${eye(11)}</g>`
  return [
    `<path d="M-20 -9 L-17 -33 L-3 -21 Z" fill="${c.patches ? c.patches[0] : ear}"/><path d="M-16 -13 L-15 -27 L-7 -20 Z" fill="${PINK}"/>`,
    `<path d="M7 -21 L21 -33 L24 -9 Z" fill="${c.patches ? c.patches[1] : ear}"/><path d="M11 -20 L19 -27 L20 -13 Z" fill="${PINK}"/>`,
    `<circle r="${R}" fill="${base}"/>`,
    `<path d="M2 -21.9 A${R} ${R} 0 0 1 2 21.9 Z" fill="${tone(c)}" opacity="0.7"/>`,
    marks.join(''),
    `<circle cx="-12" cy="8" r="3.2" fill="${BLUSH}" opacity="0.45"/><circle cx="16" cy="8" r="3.2" fill="${BLUSH}" opacity="0.45"/>`,
    open ? `<g class="ey" opacity="1">${eyes}</g>` : eyes,
    open ? `<path class="mo" opacity="0" d="M-10.5 1 a3.5 3.5 0 0 1 7 0 M7.5 1 a3.5 3.5 0 0 1 7 0" stroke="${lid}" stroke-width="2.2" stroke-linecap="round" fill="none"/>` : '',
    `<path d="M0.5 5.5 h3 l-1.5 2 z" fill="${c.nose}"/>`,
    open ? `<circle class="mo" opacity="0" cx="2" cy="12" r="3.2" fill="${MOUTH}"/>` : '',
    `<path d="M-0.5 9 q1.25 1.6 2.5 0 q1.25 1.6 2.5 0" stroke="${c.mouth ?? c.line}" stroke-width="1.2" stroke-linecap="round" fill="none"/>`,
  ].join('')
}

function leg(cls, x, top, color) {
  return `<rect class="lg ${cls}" style="transform-origin:${x}px ${top}px" x="${x - 4}" y="${top}" width="8" height="${-top}" rx="4" fill="${color}"/>`
}

function tail(c, d) {
  return `<path d="${d}" stroke="${c.points ?? fur(c)}" stroke-width="7" fill="none" stroke-linecap="round"/>`
}

function run(c) {
  const base = fur(c)
  const near = c.points ?? c.paws ?? base
  const far = c.points ?? c.paws ?? tone(c)
  const marks = []
  if (c.belly) marks.push(`<rect x="-16" y="-24" width="30" height="10" rx="5" fill="${c.belly}"/>`)
  if (c.stripe) marks.push(`<rect x="-16" y="-42" width="3.5" height="11" rx="1.75" fill="${c.stripe}"/><rect x="-8" y="-42" width="3.5" height="12" rx="1.75" fill="${c.stripe}"/><rect x="0" y="-42" width="3.5" height="11" rx="1.75" fill="${c.stripe}"/>`)
  if (c.patches) marks.push(`<path d="M-14 -42 A14 14 0 0 0 -14 -14 Z" fill="${c.patches[0]}"/><rect x="-4" y="-42" width="10" height="11" fill="${c.patches[1]}"/>`)
  if (c.points) marks.push(`<path d="M-14 -42 A14 14 0 0 0 -14 -14 Z" fill="${c.points}" opacity="0.4"/>`)
  return [
    `<g class="bob">`,
    leg('fb', 10, -18, far),
    leg('bb', -20, -18, far),
    `<g class="tl" style="transform-origin:-26px -32px">${tail(c, 'M-26 -32 Q-42 -36 -38 -54')}</g>`,
    `<rect x="-28" y="-42" width="50" height="28" rx="14" fill="${base}"/>`,
    `<path d="M-14 -28 H8 A14 14 0 0 1 8 -14 H-14 A14 14 0 0 1 -28 -28 Z" fill="${tone(c)}" opacity="0.7"/>`,
    marks.join(''),
    leg('fn', 5, -16, near),
    leg('bn', -16, -16, near),
    `<g transform="translate(20 -46)">${head(c, false)}</g>`,
    `</g>`,
  ].join('')
}

function sit(c) {
  const base = fur(c)
  const paw = c.paws ?? c.points ?? base
  const marks = []
  if (c.belly) marks.push(`<path d="M-9 0 V-20 A9 9 0 0 1 9 -20 V0 Z" fill="${c.belly}"/>`)
  if (c.stripe) marks.push(`<rect x="-20" y="-30" width="8" height="3.5" rx="1.75" fill="${c.stripe}"/><rect x="-20" y="-22" width="7" height="3.5" rx="1.75" fill="${c.stripe}"/><rect x="12" y="-30" width="8" height="3.5" rx="1.75" fill="${c.stripe}"/><rect x="13" y="-22" width="7" height="3.5" rx="1.75" fill="${c.stripe}"/>`)
  if (c.patches) marks.push(`<path d="M-20 -24 A20 20 0 0 1 0 -44 V-24 Z" fill="${c.patches[0]}"/><rect x="8" y="-12" width="12" height="12" fill="${c.patches[1]}"/>`)
  return [
    `<g class="tl ts" style="transform-origin:-16px -6px">${tail(c, 'M-16 -6 Q-36 -6 -32 -32')}</g>`,
    `<path d="M-20 0 V-24 A20 20 0 0 1 20 -24 V0 Z" fill="${base}"/>`,
    `<path d="M2 0 V-43.9 A20 20 0 0 1 20 -24 V0 Z" fill="${tone(c)}" opacity="0.7"/>`,
    marks.join(''),
    `<rect x="-8" y="-9" width="7" height="9" rx="3.5" fill="${paw}"/><rect x="3" y="-9" width="7" height="9" rx="3.5" fill="${paw}"/>`,
    `<g transform="translate(2 -60)">${head(c, true)}</g>`,
  ].join('')
}

export default {
  scale: SCALE,
  top: 93,
  shadow: 26,
  defs: () => '',
  css: '',
  run,
  sit,
}
