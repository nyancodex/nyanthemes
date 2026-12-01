import { expect, test } from 'claude-code/testing'

import { COLOR_PROBLEMS, LOOK, SCENE } from '../hooks/register'
import { CAP, catParadeSvg, depthScale, FOOT, PASS, PERIOD, POSES, posesAt, sceneShell, SCRIPT, scenePlan, STYLES, WEATHERS } from '../hooks/scenes/cats.js'
import { CLEAR, HOME_WALK, homeSvg, LEAF_DOTS, magicTrace, moodExtents, MOODS, moodLayout, moodSvg } from '../hooks/scenes/moods.js'
import { placeOf, SEASONS, WORLD_STEPS, worldOf } from '../hooks/scenes/world.js'
import { expectBackdropRules } from './backdrop-rules'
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
    for (const mode of MODES) expectBackdropRules(catParadeSvg(mode, style))
  }
  // Same string on every call (seeded), so reloads draw the same room.
  expect(catParadeSvg('auto')).toBe(SCENE)
})

test('every weather and every mood fits the backdrop rules and stays light enough to animate', async () => {
  const from = posesAt(40)
  for (const weather of WEATHERS) {
    for (const mode of MODES) expectBackdropRules(catParadeSvg(mode, 'storybook', { weather }))
    for (const mood of MOODS) {
      for (const mode of MODES) expectBackdropRules(moodSvg(mood, { mode, weather, from }))
      // Coming back from the mood: the walk home (its own scene), then the loop resumed part way.
      expectBackdropRules(homeSvg(moodLayout(mood, from), 90, { weather }))
      expectBackdropRules(catParadeSvg('auto', 'storybook', { weather, startAt: 90 + HOME_WALK }))
    }
  }
  // The app holds a scene it finds too heavy still. The everyday loop (about 320 animated) is known to move; the
  // loop with seven walkers on top (about 400) froze the room between turns. So nothing else may be heavier
  // than the everyday loop: a mood or a walk home is well under it.
  const everyday = sceneStats(catParadeSvg('light', 'storybook')).animated
  for (const mood of MOODS) {
    expect(sceneStats(moodSvg(mood, { mode: 'light', from, elapsed: 3 })).animated).toBeLessThan(everyday)
    expect(sceneStats(homeSvg(moodLayout(mood, from), 90, { mode: 'light', weather: 'wind' })).animated).toBeLessThan(everyday)
  }
})

test('the walk home ends where the loop has each kitten, so the loop takes over without a jump', async () => {
  for (const mood of MOODS) {
    const svg = homeSvg(moodLayout(mood, posesAt(40)), 90, { mode: 'light' })
    // The plain markup is each walker's last step: where the loop has the kitten HOME_WALK seconds in.
    for (const q of posesAt(90 + HOME_WALK)) {
      expect(`${mood} ${svg.includes(`transform="translate(${Math.round(q.x)} ${Math.round(q.y - q.l)}) scale(`)}`).toBe(`${mood} true`)
    }
  }
})

test('a mood starts from where the kittens are, ends in its places, and can be joined part way', async () => {
  const from = posesAt(40)
  for (const mood of MOODS) {
    const layout = moodLayout(mood, from)
    expect(layout.length).toBe(from.length)
    // Joined part way, it is the same picture with every one-shot animation shifted back.
    const fresh = moodSvg(mood, { mode: 'light', from })
    const later = moodSvg(mood, { mode: 'light', from, elapsed: 5 })
    expect(later.replace(/-?\d+(\.\d+)?s(?=[ ;"])/g, 'Ts')).toBe(fresh.replace(/-?\d+(\.\d+)?s(?=[ ;"])/g, 'Ts'))
    expect(later).not.toBe(fresh)
  }
  // Listening, nobody walks: each stands up where it was.
  const listen = moodLayout('listen', from)
  for (let i = 0; i < from.length; i++) {
    expect(Math.round(at(listen, i).x)).toBe(Math.round(at(from, i).x))
    expect(at(listen, i).p).toBe('alert')
  }
  // Every kitten prays in the ring, seen from the front or from behind.
  expect(moodLayout('think', from).every(q => q.p === 'pray' || q.p === 'back')).toBe(true)
})

test('every mood keeps its kittens and props out from under the sidebar, the chat column and the plant', async () => {
  // The app's frosted glass blurs what is behind the chat column and the sidebar (measured in the user's window:
  // moods.js CLEAR), and the corner plant is painted over the kittens (its leaves: LEAF_DOTS). From any moment of the
  // loop or any other mood, every kitten and prop of a mood ends up inside a clear band and off the leaves; listening
  // has the kittens stand up where they are, so it has none.
  const touchesLeaf = ([l, t, r, b]: readonly [number, number, number, number]) =>
    LEAF_DOTS.some(([x, y, rad]) => Math.hypot(Math.max(l, Math.min(x, r)) - x, Math.max(t, Math.min(y, b)) - y) < rad)
  const froms = [...[0, 30, 60, 90, 120, 150, 180, 210].map(t => posesAt(t)), ...MOODS.map(mood => moodLayout(mood, posesAt(40)))]
  for (const mood of MOODS) {
    for (const from of froms) {
      for (const box of moodExtents(mood, from)) {
        const [l, , r] = box
        const where = !CLEAR.some(([a, b]) => l >= a && r <= b) ? 'under the glass or the sidebar' : touchesLeaf(box) ? 'in the plant' : 'clear'
        expect(`${mood} ${box.map(Math.round).join(',')} ${where}`).toBe(`${mood} ${box.map(Math.round).join(',')} clear`)
      }
    }
  }
  // Each kitten counts, and the props too (the ring's sphere at its full size, the candles and each kitten's weapon).
  expect(moodExtents('think', posesAt(0)).length).toBe(22)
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

test('the kittens go out to the garden on fair days of spring, summer and autumn; rain, snow and winter keep them in', async () => {
  const out = new Map<string, number>(SEASONS.map(s => [s, 0]))
  for (let k = 0; k < WORLD_STEPS; k++) {
    const w = worldOf(k)
    const place = placeOf(k, w.weather)
    if (place === 'garden') out.set(w.season, (out.get(w.season) ?? 0) + 1)
    if (w.season === 'winter' || w.time === 2) expect(`${k} ${place}`).toBe(`${k} room`)
    // Whatever weather a caller asks for: rain and snow are never drawn over the whole picture.
    for (const weather of ['rain', 'snow']) expect(placeOf(k, weather)).toBe('room')
  }
  expect(out.get('winter')).toBe(0)
  for (const s of ['spring', 'summer', 'autumn']) expect(out.get(s)).toBeGreaterThan(4)
  expect(placeOf(null, 'clear')).toBe('room')
})

test('the garden keeps the room\'s places, its plant over the kittens, and the backdrop rules, in every style', async () => {
  // A garden step (summer, noon or night, clear) and an indoor one (summer, afternoon or before dawn).
  const garden = sceneShell('auto', 'clear', STYLES.storybook, 13)
  const room = sceneShell('auto', 'clear', STYLES.storybook, 14)
  expect([garden.place, room.place]).toEqual(['garden', 'room'])
  // The same plant in front (moods keep off its leaves), and something to stand on at every raised place.
  expect(garden.room.front).toBe(room.room.front)
  for (const place of ['<rect x="62" y="324"', '<ellipse cx="198" cy="438"', '<rect x="1168" y="342"', '<ellipse cx="300" cy="884"', '<ellipse cx="1478" cy="518"']) {
    expect(`${place} ${garden.room.back.includes(place)}`).toBe(`${place} true`)
  }
  for (const k of [0, 13, 24, 31]) {
    const weather = worldOf(k).weather
    for (const mode of MODES) expectBackdropRules(catParadeSvg(mode, 'storybook', { weather, world: k }))
    expectBackdropRules(moodSvg('think', { weather, world: k, from: posesAt(40) }))
    expectBackdropRules(homeSvg(moodLayout('deploy', posesAt(40)), 90, { weather, world: k }))
  }
  for (const style of Object.keys(STYLES)) {
    for (const mode of MODES) expect(catParadeSvg(mode, style, { weather: 'wind', world: 24 }).length).toBeLessThan(131_072)
  }
})

test('the weight meter counts every way an element is animated', async () => {
  // A class with an animation rule, an inline animation-name, the inline animation shorthand (timelineCat's), and
  // each copy a <use> makes; not a rule that turns animation off, nor what <defs> holds unused.
  const svg = '<svg><defs><g id="k-a"><path class="sp"/></g></defs><style>.sp{animation:sp 2s infinite}.no{animation:none}</style>' +
    '<g class="sp"/><g class="no"/><g style="animation-name:x"/><g style="animation:tg 6s linear 0s 1 both"/><use href="#k-a"/><use href="#k-a"/></svg>'
  expect(sceneStats(svg).animated).toBe(5)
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

test('no kitten is painted over a nearer one, merges side by side, or walks through another', async () => {
  // Each kitten is painted at one depth for the whole loop (ordered by where it starts), so when two
  // kittens' footprints overlap, the nearer one (larger y) must be the one painted later. A moving one
  // that overlaps another must also be PASS apart in depth (clearly in front or behind, not through
  // it). Boops and the end of a chase are meant to touch, so they are left out.
  const { cats, social } = scenePlan()
  const scale = 1.3
  const rank: number[] = []
  cats.map(c => c.i).sort((a, b) => at(cats, a).segs[0]!.a.y - at(cats, b).segs[0]!.a.y).forEach((i, k) => { rank[i] = k })
  const posAt = (k: number, t: number) => {
    for (const s of at(cats, k).segs) {
      if (s.t0 <= t && t < s.t1) {
        const f = (t - s.t0) / (s.t1 - s.t0)
        return { x: s.a.x + f * (s.b.x - s.a.x), y: s.a.y + f * (s.b.y - s.a.y), l: s.a.l + f * (s.b.l - s.a.l), p: s.p }
      }
    }
    return null
  }
  const box = (q: { x: number; y: number; l: number; p: string }) => {
    const [hw, h] = FOOT[q.p] ?? [45, 88]
    const s = depthScale(q.y) * scale
    return [q.x - hw * s, q.x + hw * s, q.y - q.l - h * s, q.y - q.l]
  }
  let bad = 0
  let through = 0
  for (let t = 0; t < PERIOD; t += 0.25) {
    for (let i = 0; i < cats.length; i++) {
      for (let j = i + 1; j < cats.length; j++) {
        if (social.some(([a, b, t0, t1]) => ((a === i && b === j) || (a === j && b === i)) && t >= t0 && t <= t1)) continue
        const p = posAt(i, t)
        const q = posAt(j, t)
        if (!p || !q) continue
        const A = box(p)
        const B = box(q)
        if (!(A[0]! < B[1]! && B[0]! < A[1]! && A[2]! < B[3]! && B[2]! < A[3]!)) continue
        if (Math.abs(p.y - q.y) < 20 || (p.y > q.y) !== (at(rank, i) > at(rank, j))) bad += 0.25
        else if ((MOVING.has(p.p) || MOVING.has(q.p)) && Math.abs(p.y - q.y) < PASS) through += 0.25
      }
    }
  }
  expect(bad).toBeLessThan(1)
  expect(through).toBeLessThan(1)
})

test('no kitten walks or rests behind the furniture the room paints under it', async () => {
  // The room is painted behind every kitten, so a kitten behind the cat tree, the bed or the bowls (a
  // smaller y than their base, overlapping them) would wrongly show on top. Lifted kittens and leaps
  // are up on the furniture, not behind it.
  const { cats } = scenePlan()
  const behind = [
    (x: number, y: number) => x > 40 && x < 270 && y < 545,
    (x: number, y: number) => Math.abs(x - 300) < 110 && y > 840 && y < 884,
    (x: number, y: number) => Math.abs(x - 1478) < 55 && y < 545,
  ]
  let seconds = 0
  for (const c of cats) {
    for (const s of c.segs) {
      if (s.p === 'leap') continue
      for (let t = s.t0; t < s.t1; t += 0.25) {
        const f = (t - s.t0) / (s.t1 - s.t0)
        const x = s.a.x + f * (s.b.x - s.a.x)
        const y = s.a.y + f * (s.b.y - s.a.y)
        if (s.a.l + f * (s.b.l - s.a.l) > 1) continue
        if (behind.some(z => z(x, y))) seconds += 0.25
      }
    }
  }
  expect(seconds).toBeLessThan(0.5)
})

test('every yarn roll starts with a kitten batting it', async () => {
  // So the last-resort roll home (a ball rolling on its own) stays unused.
  const { cats, ball } = scenePlan()
  for (const roll of ball.rolls) {
    expect(cats.some(c => c.segs.some(s => s.p === 'bat' && s.t0 <= roll.t0 && roll.t0 <= s.t1))).toBe(true)
  }
})

test('every featured moment happens, and the reduced-motion still is a finished picture', async () => {
  const { cats } = scenePlan()
  // Not just started (a blocked boop is called off after its label is written): while the moment runs
  // (from its label, through any retries of a called-off boop, to the lead's next action) it shows its
  // own pose, so a run home or a random crouch later cannot stand in for it.
  for (const [due, act, who] of SCRIPT) {
    const lead = at(cats, at(who, 0))
    const partner = who.length > 1 ? at(cats, at(who, 1)) : null
    const acts: Array<[number, string]> = lead.acts
    const first = acts.findIndex(([t, a]) => a === `${act}*` && t >= due - 0.01)
    expect(`${act}@${due} ${first >= 0 ? 'started' : 'never started'}`).toBe(`${act}@${due} started`)
    let next = first + 1
    while (next < acts.length && (acts[next]?.[1] === `${act}*` || acts[next]?.[1] === 'aside')) next++
    const from = acts[first]?.[0] ?? due
    const until = acts[next]?.[0] ?? PERIOD
    const segs = lead.segs.filter(s => s.t0 >= from - 0.01 && s.t0 < until)
    const has = (p: string) => segs.some(s => s.p === p)
    // A boop is both noses at the same moment.
    const together = () => segs.some(s => s.p === 'boop' && !!partner?.segs.some(o => o.p === 'boop' && Math.abs(o.t0 - s.t0) < 0.01))
    const shown = act === 'boop' ? together()
      : act === 'chase' ? has('crouch') && has('run') && together()
        : act === 'yarn' ? has('bat')
          : act === 'hunt' ? has('crouch') && has('leap')
            : has('run')
    expect(`${act}@${due} ${shown ? 'shown' : 'missing'}`).toBe(`${act}@${due} shown`)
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

test('a magic trick plays where there is room: the performer keeps off the kittens watching', async () => {
  // The watchers stay where they are, so the trick's floor spots are picked for room (moods.js placeTrick). From any
  // moment of the loop, the performer's places on the floor once it has arrived keep clear of every watcher on the
  // floor (footprints from FOOT, depth within PASS); the stroll, the longest, may brush one in a few moments.
  const touches = { fly: 0, ghost: 0, stroll: 0 }
  let moments = 0
  for (let t = 0; t < 240; t += 1.5) {
    moments++
    const from = posesAt(t)
    for (const mood of ['fly', 'ghost', 'stroll'] as const) {
      const { who, performer, E } = magicTrace(mood, from)
      const hit = performer.filter(q => q.t >= E && (q.l ?? 0) <= 1).some(q => from.some((w, i) => {
        if (i === who || (w.l ?? 0) > 1) return false
        const half = (FOOT[q.p as keyof typeof FOOT] ?? FOOT.sit)[0] * 1.3 * depthScale(q.y) + (FOOT[w.p as keyof typeof FOOT] ?? FOOT.sit)[0] * 1.3 * depthScale(w.y)
        return Math.abs(q.x - w.x) < half && Math.abs(q.y - w.y) < PASS
      }))
      if (hit) touches[mood]++
    }
  }
  expect(touches.fly).toBe(0)
  expect(touches.ghost).toBe(0)
  expect(touches.stroll).toBeLessThanOrEqual(Math.ceil(moments * 0.02))
})

test('the prayer is a storm: cloaks and weapons for all, papers and gusts, a sphere that swells, still or moving', async () => {
  const svg = moodSvg('think', { mode: 'light', from: posesAt(40) })
  // Seven cloaks (each its own colour), seven weapons glowing at the tip, ten papers, six gusts.
  expect(svg.match(/class="mcf"/g)?.length).toBe(7)
  expect(new Set(svg.match(/<path d="M-1[35] -4[05]Q[^"]*" fill="(#[0-9a-f]{6})"/g)).size).toBe(7)
  expect(svg.match(/class="mwp"/g)?.length).toBe(7)
  expect(svg.match(/class="mpp"/g)?.length).toBe(10)
  expect(svg.match(/class="mwi"/g)?.length).toBe(6)
  // The still picture (reduced motion) is the end of the swell: the sphere at its full size, its glow on.
  expect(svg).toContain('class="mbx" transform="scale(1.9)"')
  // The papers' still places are spread across the room, not piled in a corner.
  const xs = [...svg.matchAll(/class="mpp"[^>]*transform="translate\((\d+) /g)].map(m => Number(m[1]))
  expect(Math.min(...xs)).toBeLessThan(300)
  expect(Math.max(...xs)).toBeGreaterThan(1300)
})

test('no mood flashes: every looping animation of a mood prop is 0.45 s or slower', async () => {
  // The app holds a scene still when it flashes (a spot swinging lighter and darker more than three times a second).
  // 0.6.0's storm sphere shook every 0.11 s, and in the app the room went still with its kittens gone (a flash is the
  // likely cause). Mood props are the m* classes of moods.js; a rule's duration is the first time in its animation.
  let checked = 0
  for (const mood of MOODS) {
    const svg = moodSvg(mood, { mode: 'light', from: posesAt(40) })
    const css = svg.slice(svg.indexOf('<style>'), svg.indexOf('</style>'))
    for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/infinite/.test(body)) continue
      if (!sel.split(',').some(s => /^\.m[a-z]{2}$/.test(s.trim()))) continue
      for (const [, value] of body.matchAll(/animation(?:-duration)?\s*:\s*([^;]+)/g)) {
        const time = /(\d*\.?\d+)(ms|s)\b/.exec(value)
        if (!time) continue
        const sec = Number(time[1]) / (time[2] === 'ms' ? 1000 : 1)
        checked++
        expect(`${mood} ${sel.trim()} ${sec}s ${sec >= 0.45}`).toBe(`${mood} ${sel.trim()} ${sec}s true`)
      }
    }
  }
  // It really read the loops (the storm alone has a dozen).
  expect(checked).toBeGreaterThan(20)
})
