// Helpers shared by cats.js and every kitten style in this folder.
// Pure functions: number formatting, a seeded random source, colour mixing, shared ink and pink.

/** Round to 2 decimals for markup. */
export const n = v => (Math.round(v * 100) / 100).toString()

/** Round to 1 decimal: for long generated paths (sketch), where size matters more than precision. */
export const n1 = v => (Math.round(v * 10) / 10).toString()

/** Seeded PRNG (mulberry32) so every build draws the same thing. */
export function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A seed from a string, so a style can draw each coat with its own steady wobble. */
export function seedOf(text) {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

/** Mix two #rrggbb colours: f = 0 gives a, f = 1 gives b. */
export function blend(a, b, f) {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const x = p(a)
  const y = p(b)
  return '#' + x.map((v, i) => Math.round(v + f * (y[i] - v)).toString(16).padStart(2, '0')).join('')
}

/** Dark eye and pupil colour used by every style. */
export const INK = '#2a1c22'
/** Inner ear and toe bean pink. */
export const PINK = '#f7a8b4'
/** Blush pink. */
export const BLUSH = '#ff8aa0'
/** Open mouth red and tongue pink. */
export const MOUTH = '#7a2c3a'
export const TONGUE = '#ff8f9f'
