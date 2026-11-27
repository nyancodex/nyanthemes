import { expect, test } from 'claude-code/testing'

import { COLOR_PROBLEMS, LOOK, SCENE } from '../hooks/register'
import { CAP, catParadeSvg, PERIOD, POSES, SCRIPT, scenePlan, STYLES } from '../hooks/scenes/cats.js'
import { sceneStats } from './scene-stats.js'

const BACKDROP = { plugin: 'cat-parade', component: 'Backdrop' } as const
const GLASS = { blur: 12, opacity: 0.55 }
const OURS = { plugin: 'cat-parade', scene: 'cat-parade', glass: GLASS }
const MODES = ['auto', 'light', 'dark'] as const
const MOVING = new Set(['walk', 'run', 'leap'])
/** xs[k], failing loudly instead of being undefined. */
function at<T>(xs: readonly T[], k: number): T {
  const v = xs[k]
  if (v === undefined) throw new Error(`no item ${k}`)
  return v
}
/** The keyframe percentage cats.js writes for a time (two decimals). */
const pct = (t: number) => (Math.round(Math.min(100, (t / PERIOD) * 100) * 100) / 100).toString()

test('the desktop backdrop draws the kitten scene', async $ => {
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'desktop', props: OURS })
  const svg = await ui.find({ type: 'Svg' })

  expect(svg).toBeDefined()
  expect(svg?.props.source).toBe(SCENE)
  await ui.unmount()
})

test('the mobile backdrop draws the kitten scene too', async $ => {
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'mobile', props: OURS })
  const svg = await ui.find({ type: 'Svg' })

  expect(svg?.props.source).toBe(SCENE)
  await ui.unmount()
})

test('the terminal and another plugin\'s scene are passed on, not drawn', async $ => {
  const terminal = await $.ui.mount({ ...BACKDROP, surface: 'terminal', props: OURS })
  expect(await terminal.find({ type: 'Svg' })).toBeUndefined()
  await terminal.unmount()

  const foreign = await $.ui.mount({
    ...BACKDROP,
    surface: 'desktop',
    props: { plugin: 'theme-examples', scene: 'koi-pond', glass: GLASS },
  })
  expect(await foreign.find({ type: 'Svg' })).toBeUndefined()
  await foreign.unmount()
})

test('every style in every mode fits the backdrop rules', async () => {
  for (const style of Object.keys(STYLES)) {
    for (const mode of MODES) {
      const svg = catParadeSvg(mode, style)

      expect(svg.length).toBeLessThan(131072)
      // Ids without a hyphen can be dropped by the desktop app.
      const ids = [...svg.matchAll(/ id="([^"]*)"/g)].map(m => m[1] ?? '')
      expect(ids.filter(id => !id.includes('-'))).toEqual([])
      // Pure vector: no pictures, CDATA or comments, and links only to the scene's own ids.
      for (const banned of ['<image', 'xlink', 'CDATA', '<!--', '/*', '<script', 'url(http', 'url(data']) {
        expect(svg.includes(banned)).toBe(false)
      }
      const known = new Set(ids)
      const hrefs = [...svg.matchAll(/href="([^"]*)"/g)].map(m => m[1] ?? '')
      expect(hrefs.filter(h => !h.startsWith('#') || !known.has(h.slice(1)))).toEqual([])
      const urls = [...svg.matchAll(/url\(#([^)]*)\)/g)].map(m => m[1] ?? '')
      expect(urls.filter(u => !known.has(u))).toEqual([])
      expect(svg.match(/href="/g)?.length ?? 0).toBe(svg.match(/<use /g)?.length ?? 0)
    }
  }
  // Same string on every call (seeded), so reloads draw the same room.
  expect(catParadeSvg('auto')).toBe(SCENE)
})

test('the scene stays light enough to animate', async () => {
  // The app holds a scene still when it is too heavy. These ceilings sit a little above today's
  // counts (storybook about 320 animated elements, the inline styles about 150); raise them only
  // after checking the scene still moves in the app.
  for (const style of Object.keys(STYLES)) {
    const { animated } = sceneStats(catParadeSvg('light', style))
    expect(animated).toBeLessThan(style === 'storybook' ? 360 : 200)
  }
})

test('every kitten plan loops: it starts and ends at home, in time, within the travel cap', async () => {
  const { cats, ball } = scenePlan()
  for (const c of cats) {
    const first = at(c.segs, 0)
    const last = at(c.segs, c.segs.length - 1)
    expect(first.t0).toBe(0)
    expect(Math.abs(last.t1 - PERIOD)).toBeLessThan(0.001)
    // The loop wraps from the last segment into the first without a jump.
    expect(Math.round(last.b.x)).toBe(Math.round(first.a.x))
    expect(Math.round(last.b.y)).toBe(Math.round(first.a.y))
    expect(Math.round(last.b.l)).toBe(Math.round(first.a.l))
    for (let k = 1; k < c.segs.length; k++) {
      const seg = at(c.segs, k)
      const before = at(c.segs, k - 1)
      // Segments are back to back, and each one starts where the one before ended.
      expect(Math.abs(seg.t0 - before.t1)).toBeLessThan(0.001)
      expect(Math.round(seg.a.x)).toBe(Math.round(before.b.x))
      // Long enough that two segment starts never round to the same keyframe percentage, which would
      // let the wrong drawing win for the whole next segment.
      expect(seg.t1 - seg.t0).toBeGreaterThan(0.099)
      expect(pct(seg.t0)).not.toBe(pct(before.t0))
    }
  }
  // At most CAP kittens travel at once, except for brief overlaps when a kitten heads home late.
  let over = 0
  for (let t = 0; t < PERIOD; t += 0.25) {
    const moving = cats.filter(c => c.segs.some(s => MOVING.has(s.p) && s.t0 <= t && t < s.t1)).length
    if (moving > CAP) over += 0.25
  }
  expect(over).toBeLessThan(8)
  // The yarn ball ends where it started, after a whole number of turns.
  if (ball.rolls.length) {
    const last = at(ball.rolls, ball.rolls.length - 1)
    expect(Math.abs(Math.round(last.rot) % 360)).toBe(0)
  }
})

test('every featured moment happens, and the reduced-motion still is a finished picture', async () => {
  const { cats } = scenePlan()
  for (const [, act, who] of SCRIPT) {
    expect(at(cats, at(who, 0)).acts.some(([, a]: [number, string]) => a === `${act}*`)).toBe(true)
  }
  const still = catParadeSvg('light')
  // Ginger meows in the still: one bubble shown.
  expect(still.match(/<g style="animation-name:\w+" class="bub w\d" opacity="1"/g)?.length).toBe(1)
  // Every kitten shows exactly one drawing in the plain markup.
  for (let i = 0; i < cats.length; i++) {
    const cat = still.slice(still.indexOf(`<g class="cat c${i} `), still.indexOf('</g></g></g>', still.indexOf(`<g class="cat c${i} `)))
    expect(cat.match(/class="pz p-\w+" style="[^"]*" opacity="1"/g)?.length).toBe(1)
  }
})

test('storybook draws every pose; the inline styles fall back to their run and sit drawings', async () => {
  expect([...(STYLES.storybook?.poses ?? [])].sort()).toEqual([...POSES].sort())
  const svg = catParadeSvg('light', 'storybook')
  for (const p of POSES) expect(svg.includes(`id="sb-${p}"`)).toBe(true)
  const pixel = catParadeSvg('light', 'pixel')
  const drawn = new Set([...pixel.matchAll(/class="pz p-(\w+)"/g)].map(m => m[1]))
  expect([...drawn].sort()).toEqual(['run', 'sit'])
})

test('the look names our scene and paints on desktop', async () => {
  expect(LOOK.backdrop).toEqual({ scene: 'cat-parade', glass: { blur: 12, opacity: 0.55 } })
  expect(COLOR_PROBLEMS.filter(line => line.startsWith("Desktop won't paint"))).toEqual([])
})
