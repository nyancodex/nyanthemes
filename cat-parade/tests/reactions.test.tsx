// The kittens moving with the session: the director's rules on their own (hooks/scenes/director.js), then the same
// rules through the mod's hooks, as the engine raises the events and draws the backdrop.
import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { readOptions, SCENE, SCENE_ALT } from '../hooks/register'
import { catParadeSvg, PERIOD, posesAt, WEATHERS } from '../hooks/scenes/cats.js'
import type { Kind, Scene } from '../hooks/scenes/director.js'
import {
  altOf,
  BACK_TO_THINK,
  change,
  firstScene,
  HOLD,
  holdOf,
  layoutAt,
  loopAt,
  MAGIC,
  MAGIC_MIN,
  MAGIC_SPAN,
  magicPlan,
  NAP,
  napAsked,
  reweather,
  ritualsInCommand,
  ritualsInPrompt,
  sceneOrNull,
  settledIn,
  Stage,
  svgOf,
  WALK_MAX,
} from '../hooks/scenes/director.js'
import { moodLayout, MOODS, moodSvg, moodTiming } from '../hooks/scenes/moods.js'
import { WORLD_CSS, WORLD_STEPS, worldAt, worldOf } from '../hooks/scenes/world.js'
import { expectBackdropRules } from './backdrop-rules'
import { sceneStats } from './scene-stats.js'

const T0 = 1_000_000
const BACKDROP = {
  plugin: 'cat-parade',
  component: 'Backdrop',
  surface: 'desktop',
  props: { plugin: 'cat-parade', scene: 'cat-parade', glass: { blur: 12, opacity: 0.55 } },
} as const
const SPINNER = { word: 'Working', message: null, suffix: '…' }
const START = { cwd: '/work', surface: 'desktop', isInteractive: true } as const
const TYPED = { wait: false, origin: { kind: 'composer' } } as const
/** The default world step (weatherMinutes 10) and the everyday picture in words at T0: the world is on by default. */
const STEP_MS = 10 * 60_000
const WORLD0 = worldAt(T0, STEP_MS)
const IDLE_ALT = altOf(firstScene(T0, WORLD0))

/** What the engine answers beneath the mod in these tests: the session starts, the look is drawn, logs go nowhere. */
function engine(on: On) {
  on('session.start', (_$, e) => ({ cwd: e.cwd }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'look-1' } }))
  on('ui.log', () => ({ value: undefined }))
}

/** Plays the stage as register.tsx's timers do (decide now, then again when it asks) until it stops asking or ms
 * passes `until`; returns the time it got to and each scene shown, with when. */
function play(stage: Stage, ms: number, until: number) {
  const shown: Array<[number, Kind]> = []
  let t = ms
  for (let k = 0; k < 50; k++) {
    const { show, wakeIn } = stage.decide(t)
    if (show) shown.push([t, show.kind])
    if (wakeIn === null || t + wakeIn > until) break
    t += wakeIn
  }
  return { t, shown }
}

test('a prompt or a command names its rituals, in the order it names them', async () => {
  expect(ritualsInPrompt('commit and push this, then deploy')).toEqual(['commit', 'push', 'deploy'])
  expect(ritualsInPrompt('Ship v0.2.1')).toEqual(['deploy'])
  expect(ritualsInPrompt('merge the PR')).toEqual(['merge'])
  expect(ritualsInPrompt('our relationship, a pushover, a recommitment')).toEqual([])
  expect(ritualsInCommand('git commit -m x && git push')).toEqual(['commit', 'push'])
  expect(ritualsInCommand('git -C repo merge main')).toEqual(['merge'])
  expect(ritualsInCommand('gh pr merge 12 --squash')).toEqual(['merge'])
  expect(ritualsInCommand('git --no-pager -c user.name=x commit -am y')).toEqual(['commit'])
  expect(ritualsInCommand('docker push img && npm publish')).toEqual(['deploy'])
  // Not a ritual: other git commands, a word in an argument, an echo.
  for (const plain of ['git status', 'git log --grep=push', 'echo commit', 'grep -r merge .']) {
    expect(ritualsInCommand(plain)).toEqual([])
  }
})

test('every scene the director draws keeps the backdrop rules, fresh, joined part way and walking home', async () => {
  const idle = firstScene(T0)
  for (const mood of MOODS) {
    for (const weather of WEATHERS) expectBackdropRules(svgOf(change({ ...idle, weather }, mood, T0 + 3000)))
    const k = MOODS.indexOf(mood)
    const on = change({ ...idle, weather: WEATHERS[k % WEATHERS.length] ?? 'clear' }, mood, T0 + 3000)
    const joined = reweather(on, 'rain', T0 + 7400)
    const home = change(joined, 'idle', T0 + 30_000)
    for (const scene of [joined, home, reweather(home, 'snow', T0 + 30_000 + WALK_MAX * 1000)]) {
      expectBackdropRules(svgOf(scene))
      expect(sceneOrNull(JSON.parse(JSON.stringify(scene)))).toEqual(scene)
    }
  }
  // The same scene is the same string (the app restarts a picture whose string changed).
  const think = change(idle, 'think', T0 + 3000)
  expect(svgOf({ ...think })).toBe(svgOf(think))
  expect(altOf(think)).toMatch(/praying/)
  expect(altOf(reweather(idle, 'rain', T0 + 10_000))).toMatch(/rain outside$/)
})

// Every mood in every weather, fresh, joined and walking home: well over the default 5 s on a busy machine.
test('no scene the director draws is heavier than the everyday loop in its weather', { timeoutMs: 30_000 }, async () => {
  // The app holds a scene it finds too heavy still: the loop with walkers on top (about 400 animated) froze the
  // room between turns, while the loop alone (about 320) moves.
  const idle = firstScene(T0)
  for (const weather of WEATHERS) {
    const everyday = sceneStats(svgOf(reweather(idle, weather, T0 + 5000))).animated
    for (const mood of MOODS) {
      const on = change({ ...idle, weather }, mood, T0 + 3000)
      const walking = change(on, 'idle', T0 + 30_000)
      for (const scene of [on, reweather(on, weather, T0 + 8000), walking, reweather(walking, weather, T0 + 30_000 + WALK_MAX * 1000)]) {
        expect(`${weather} ${mood} ${scene.kind}${scene.from ? ' walking home' : ''} ${sceneStats(svgOf(scene)).animated <= everyday}`)
          .toBe(`${weather} ${mood} ${scene.kind}${scene.from ? ' walking home' : ''} true`)
      }
    }
  }
})

test('the walk home ends with the everyday loop, joined where the kittens stand', async () => {
  const stage = new Stage()
  stage.restore(null, T0)
  stage.turnStarted()
  const think = play(stage, T0, T0 + 1000).shown
  expect(think.map(([, kind]) => kind)).toEqual(['think'])
  stage.turnEnded(false)
  const back = stage.decide(T0 + HOLD.think * 1000)
  expect(back.show?.kind).toBe('idle')
  expect(back.show?.from).not.toBeNull()
  // Asked again when the walk is over: then the loop itself, from where the walkers stopped.
  expect(back.wakeIn).toBe(WALK_MAX * 1000)
  const walking = back.show as Scene
  const settled = stage.decide(walking.at + WALK_MAX * 1000)
  expect(settled.show?.from).toBeNull()
  expect(settled.show?.joined).toBe(WALK_MAX)
  expect(settled.wakeIn).toBeNull()
  expect(layoutAt(walking, walking.at + WALK_MAX * 1000)).toEqual(layoutAt(settled.show as Scene, walking.at + WALK_MAX * 1000))
  // A new turn mid-walk waits for the walk, then starts from where the walkers stand.
  const again = new Stage()
  again.restore(walking, walking.at)
  again.turnStarted()
  expect(again.decide(walking.at + 1000)).toEqual({ show: null, wakeIn: (WALK_MAX - 1) * 1000 })
  const next = again.decide(walking.at + WALK_MAX * 1000)
  expect(next.show?.kind).toBe('think')
  expect(next.show?.from).toEqual(layoutAt(walking, walking.at))
})

test('a turn plays in order: ears up, each ritual whole, praying, typing, the rest, then home', async () => {
  const stage = new Stage()
  expect(stage.restore(null, T0).show?.kind).toBe('idle')
  stage.sent({ quiet: true, rituals: ritualsInPrompt('commit and push this') })
  stage.turnStarted()
  const first = play(stage, T0, T0 + 60_000)
  expect(first.shown.map(([, kind]) => kind)).toEqual(['listen', 'commit', 'push', 'think'])
  // Each scene held its time: listening its beat, each ritual until its choreography played out.
  const [tListen, tCommit, tPush, tThink] = first.shown.map(([t]) => t) as [number, number, number, number]
  expect(tCommit - tListen).toBeGreaterThanOrEqual(HOLD.listen * 1000)
  expect(tPush - tCommit).toBeGreaterThanOrEqual(1000 * moodTiming('commit', posesAt(loopAt(T0))).T)
  expect(tThink - tPush).toBeGreaterThanOrEqual(1000 * 10)
  // Claude starts writing: they type, once praying has had its time.
  stage.spinner('reply')
  const answer = play(stage, tThink + 1000, tThink + 60_000)
  expect(answer.shown).toEqual([[tThink + HOLD.think * 1000, 'reply']])
  const tReply = tThink + HOLD.think * 1000
  // Back to thinking only after a long answer; typing again before then keeps them typing.
  stage.spinner('think')
  expect(stage.decide(tReply + 1000)).toEqual({ show: null, wakeIn: (BACK_TO_THINK - 1) * 1000 })
  stage.spinner('reply')
  expect(stage.decide(tReply + BACK_TO_THINK * 1000)).toEqual({ show: null, wakeIn: null })
  // A command that is a ritual already played for this message plays nothing; a new one plays once.
  stage.ran(['commit'])
  stage.ran(['deploy', 'deploy'])
  stage.turnEnded(false)
  const go = stage.decide(tReply + BACK_TO_THINK * 1000)
  expect(go.show?.kind).toBe('deploy')
  const deploy = go.show as Scene
  const back = stage.decide(deploy.at + (go.wakeIn ?? 0))
  const walking = back.show as Scene
  expect(walking.kind).toBe('idle')
  expect(walking.at - deploy.at).toBeGreaterThanOrEqual(1000 * moodTiming('deploy', deploy.from ?? []).T)
  // Home: they walk from where the rocket launch left them, then the everyday loop takes over.
  expect(walking.from).toEqual(layoutAt(deploy, walking.at))
  const rest = play(stage, walking.at + (back.wakeIn ?? 0), walking.at + 200_000)
  expect(rest.shown).toEqual([[walking.at + WALK_MAX * 1000, 'idle']])
  expect(stage.scene?.from).toBeNull()
})

test('a message into a running turn, a stopped turn and a stray spinner leave the room calm', async () => {
  const stage = new Stage()
  stage.restore(null, T0)
  // No turn: the spinner alone wakes nobody.
  stage.spinner('reply')
  expect(play(stage, T0, T0 + 60_000).shown).toEqual([])
  stage.turnStarted()
  const praying = play(stage, T0, T0 + 60_000)
  expect(praying.shown.map(([, kind]) => kind)).toEqual(['think'])
  // Sent while Claude works: no standing up (that would break the ring), but its rituals still queue.
  stage.sent({ quiet: false, rituals: ['merge'] })
  expect(stage.want()).toBe('merge')
  // Stopped: the waiting ritual is dropped, and they go home after the ring's hold.
  stage.turnEnded(true)
  const stopped = play(stage, praying.t, praying.t + 60_000)
  // Home: the walk, then the everyday loop once it is over.
  expect(stopped.shown).toEqual([[T0 + HOLD.think * 1000, 'idle'], [T0 + (HOLD.think + WALK_MAX) * 1000, 'idle']])
})

test('the weather moves on without a jump, and waits for a walk home to end', async () => {
  const idle = firstScene(T0)
  // The loop joins where the clock has it, before and after.
  const rainy = reweather(idle, 'rain', T0 + 40_000)
  expect(rainy.weather).toBe('rain')
  expect(Math.abs(((loopAt(rainy.at) + rainy.joined) % PERIOD) - loopAt(T0 + 40_000))).toBeLessThan(0.11)
  expect(layoutAt(rainy, T0 + 41_000)).toEqual(layoutAt(idle, T0 + 41_000))
  // A mood joins part way: same start, same places.
  const think = change(idle, 'think', T0)
  const later = reweather(think, 'snow', T0 + 5000)
  expect([later.at, later.from, later.joined]).toEqual([think.at, think.from, 5])
  // Walking home it waits, then the walkers are dropped and the loop carries on, the world a step on.
  const stage = new Stage({ stepMs: STEP_MS })
  stage.restore(change({ ...think, world: 5 }, 'idle', T0 + 20_000), T0 + 20_000)
  expect(settledIn(stage.scene as Scene, T0 + 21_000)).toBeGreaterThan(0)
  const early = stage.worldStep(T0 + 21_000)
  expect(early.show).toBeNull()
  expect(early.retryIn).toBeGreaterThan(0)
  const settled = stage.worldStep(T0 + 21_000 + (early.retryIn ?? 0))
  expect(settled.show?.from).toBeNull()
  expect([settled.show?.world, settled.show?.weather]).toEqual([6, worldOf(6).weather])
  // A walk home holds the room too: nothing new starts mid-walk.
  expect(holdOf(change(think, 'idle', T0), 'listen')).toBe(WALK_MAX)
})

test('a scene read back from state is checked before it is drawn', async () => {
  const idle = firstScene(T0)
  expect(sceneOrNull(idle)).toEqual(idle)
  for (const bad of [null, 3, {}, { ...idle, kind: 'dance' }, { ...idle, weather: 'fog' }, { ...idle, at: Number.NaN },
    { ...idle, joined: -1 }, { ...idle, from: [{ x: 1, y: 2 }] }, { ...idle, kind: 'think', from: null }]) {
    expect(sceneOrNull(bad)).toBeNull()
  }
  // After a reload a mood still in state is over: they walk home from it; an idle scene is kept as it is.
  const stage = new Stage()
  const think = change(idle, 'think', T0)
  expect(stage.restore(think, T0 + 9000).show?.kind).toBe('idle')
  expect(stage.scene?.from).toEqual(layoutAt(think, T0 + 9000))
  expect(new Stage().restore(idle, T0 + 9000).show).toBeNull()
})

test('the settings read with their defaults', async () => {
  expect(readOptions({})).toEqual({ reactions: true, weatherMinutes: 10 })
  expect(readOptions({ reactions: false, weatherMinutes: 0 })).toEqual({ reactions: false, weatherMinutes: 0 })
  expect(readOptions({ weatherMinutes: 0.2 })).toEqual({ reactions: true, weatherMinutes: 1 })
  expect(readOptions({ weatherMinutes: -3 }).weatherMinutes).toBe(0)
})

test('a whole turn moves the room the desktop draws, and every hook passes its event on as it came', async ($, on) => {
  const clock = mock.clock(on, { now: T0 })
  engine(on)
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  on('turn.start', (_$, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: 'done' }))
  on('tool.call', { tool: 'Bash' }, () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  await $.session.start(START)
  const room = await $.ui.mount(BACKDROP)
  const drawn = async () => {
    const svg = await room.find({ type: 'Svg' })
    const source = String(svg?.props.source ?? '')
    expectBackdropRules(source)
    return { source, alt: String(svg?.props.alt ?? '') }
  }
  await clock.settle()
  // Its own scene from the start (joined where the clock has the loop, the world where the clock has the year).
  expect((await drawn()).alt).toBe(IDLE_ALT)
  expect((await drawn()).source).not.toBe(SCENE)

  expect(await $.prompt.submit({ text: 'please commit this', ...TYPED })).toMatchObject({ text: 'please commit this' })
  expect(await $.turn.start({ text: 'please commit this', turnId: 't1' })).toEqual({ turnId: 't1' })
  await clock.settle()
  expect((await drawn()).alt).toMatch(/listening/)
  await clock.advance(HOLD.listen * 1000)
  expect((await drawn()).alt).toMatch(/box/)
  await clock.advance(11_000)
  expect((await drawn()).alt).toMatch(/praying/)

  // Claude writes its answer: the desktop's spinner says so, and they type once the ring has had its time.
  const spinner = await $.ui.mount({ plugin: 'cat-parade', component: 'Spinner', surface: 'desktop', props: { ...SPINNER, mode: 'responding' } })
  await clock.advance(HOLD.think * 1000)
  expect((await drawn()).alt).toMatch(/laptops/)

  // Claude pushes: the push ritual plays after typing has had its time; the tool's answer goes back as it came.
  const pushed = await $.tool.call({ tool: 'Bash', command: 'git push origin main' })
  expect(pushed).toMatchObject({ result: { stdout: 'ok' } })
  await clock.advance(HOLD.reply * 1000)
  expect((await drawn()).alt).toMatch(/pushing/)

  expect(await $.turn.complete({ turnId: 't1', reason: 'answer', answer: 'Pushed.', durationMs: 31_000, isAborted: false })).toMatchObject({ text: 'done' })
  await clock.advance(16_000)
  // Home, and the room keeps moving between turns: the walk home is light, then (WALK_MAX later at most) the
  // everyday loop itself, never the loop with walkers on top (too heavy: the app held the room still).
  const walking = await drawn()
  expect(walking.alt).toBe(IDLE_ALT)
  const everyday = sceneStats(catParadeSvg('auto', 'storybook', { weather: worldOf(WORLD0).weather, world: WORLD0 })).animated
  expect(everyday).toBeLessThanOrEqual(sceneStats(SCENE).animated)
  expect(sceneStats(walking.source).animated).toBeLessThanOrEqual(everyday)
  await clock.advance(WALK_MAX * 1000)
  const home = await drawn()
  expect(sceneStats(home.source).animated).toBe(everyday)
  expect(home.source).not.toBe(walking.source)
  await spinner.unmount()
  await room.unmount()
})

test('a refused or failed command, a subagent and the terminal move nothing', async ($, on) => {
  const clock = mock.clock(on, { now: T0 })
  engine(on)
  let answer: 'deny' | 'error' = 'deny'
  on('turn.start', (_$, e) => ({ turnId: e.turnId }))
  on('tool.call', { tool: 'Bash' }, () =>
    answer === 'deny' ? { deny: 'not here' } : { result: { stdout: '', stderr: 'rejected', interrupted: false }, isError: true })
  await $.session.start(START)
  const room = await $.ui.mount(BACKDROP)
  const alt = async () => String((await room.find({ type: 'Svg' }))?.props.alt ?? '')
  await $.turn.start({ text: 'go', turnId: 't1' })
  await clock.advance(HOLD.think * 1000)
  expect(await alt()).toMatch(/praying/)

  await $.tool.call({ tool: 'Bash', command: 'git commit -m x' })
  answer = 'error'
  await $.tool.call({ tool: 'Bash', command: 'git push' })
  // A subagent answering, and the terminal's spinner: the room is not theirs.
  await $.turn.start({ text: 'look around', turnId: 't2', agentId: 'a1' })
  const theirs = await $.ui.mount({ plugin: 'cat-parade', component: 'Spinner', surface: 'desktop', requestId: 'a1', props: { ...SPINNER, mode: 'responding' } })
  const terminal = await $.ui.mount({ plugin: 'cat-parade', component: 'Spinner', surface: 'terminal', props: { ...SPINNER, mode: 'responding' } })
  await clock.advance(60_000)
  expect(await alt()).toMatch(/praying/)
  await theirs.unmount()
  await terminal.unmount()

  // A reload mid-turn (session.start again, the state kept): the mood is over, they walk home, in the same world.
  await $.session.start(START)
  await clock.settle()
  expect(await alt()).toBe(IDLE_ALT)
  await room.unmount()
})

test('with reactions and the weather off, the room is the everyday scene whatever happens', { options: { reactions: false, weatherMinutes: 0 } }, async ($, on) => {
  const clock = mock.clock(on, { now: T0 })
  engine(on)
  on('turn.start', (_$, e) => ({ turnId: e.turnId }))
  await $.session.start(START)
  const room = await $.ui.mount(BACKDROP)
  await $.turn.start({ text: 'commit and push', turnId: 't1' })
  await clock.advance(30 * 60_000)
  expect((await room.find({ type: 'Svg' }))?.props.source).toBe(SCENE)
  await room.unmount()
})

test('the world moves on a step every few minutes, as set, and its weather with it', { options: { weatherMinutes: 2 } }, async ($, on) => {
  const clock = mock.clock(on, { now: T0 })
  engine(on)
  await $.session.start(START)
  const room = await $.ui.mount(BACKDROP)
  const drawn = async () => {
    const svg = await room.find({ type: 'Svg' })
    return [String(svg?.props.alt ?? ''), String(svg?.props.source ?? '')] as const
  }
  // The place alone, room or garden (the loop is joined part way, so its timing differs): from the end of the
  // style to the first kitten.
  const window = (svg: string) => {
    const k = svg.indexOf('</style>')
    const cat = svg.indexOf('<g class="cat')
    expect(k > 0 && cat > k).toBe(true)
    return svg.slice(k, cat)
  }
  const first = worldAt(T0, 120_000)
  const at = (k: number) => [altOf(firstScene(0, k)), window(catParadeSvg('auto', 'storybook', { weather: worldOf(k).weather, world: k }))]
  await clock.advance(60_000)
  expect((await drawn())[0]).toBe(at(first)[0])
  for (const k of [1, 2, 3]) {
    await clock.advance(k === 1 ? 60_000 : 120_000)
    const [alt, source] = await drawn()
    expect([alt, window(source)]).toEqual(at(first + k))
  }
  await room.unmount()
})

test('the year: four seasons of four days, three times a day, the moon a phase a day, snow only in winter', async () => {
  expect(WORLD_STEPS).toBe(48)
  const seen = Array.from({ length: WORLD_STEPS }, (_, k) => worldOf(k))
  expect([...new Set(seen.map(w => w.season))]).toEqual(['spring', 'summer', 'autumn', 'winter'])
  expect(seen.map(w => w.time).slice(0, 6)).toEqual([0, 1, 2, 0, 1, 2])
  expect(seen.filter((_, k) => k % 3 === 0).map(w => w.moon).slice(0, 9)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0])
  for (const w of seen) {
    expect(WEATHERS).toContain(w.weather)
    if (w.weather === 'snow') expect(w.season).toBe('winter')
  }
  // It wraps, and starts where the clock has it.
  expect(worldOf(WORLD_STEPS + 5)).toEqual(worldOf(5))
  expect(worldOf(-1)).toEqual(worldOf(WORLD_STEPS - 1))
  expect(worldAt(7 * STEP_MS + 5, STEP_MS)).toBe(7)
  expect(worldAt((WORLD_STEPS + 2) * STEP_MS, STEP_MS)).toBe(2)
  // Each step on, and from the last back to the first.
  const stage = new Stage({ stepMs: STEP_MS })
  stage.restore(firstScene(T0, WORLD_STEPS - 1), T0)
  expect(stage.worldStep(T0 + 1000).show?.world).toBe(0)
  expect(stage.worldStep(T0 + 2000).show?.world).toBe(1)
  expect(stage.scene?.weather).toBe(worldOf(1).weather)
  // In words: the season and its weather, and where they are.
  expect(altOf(firstScene(T0, 40))).toMatch(/napping.*in a cozy room, a clear winter sky outside$/)
  expect(altOf(firstScene(T0, 13))).toBe('Storybook kittens napping, grooming, playing with yarn and peeking in at the window in the garden under a clear summer sky')
})

test('with the world off (weatherMinutes 0) a session starts in the shipped window, a clear day', async () => {
  const stage = new Stage({ stepMs: 0 })
  const first = stage.restore(null, T0).show as Scene
  expect([first.world, first.weather]).toEqual([null, 'clear'])
  expect(altOf(first)).toBe(SCENE_ALT)
  expect(svgOf({ ...first, at: 0 })).toBe(SCENE)
  // A scene an earlier load kept with a world (the setting turned off, the mod reloaded) loses it: the loop joined
  // where the clock has it, a mood's walk home from where it stood, both on a clear day.
  const kept = firstScene(T0, 29)
  const off = new Stage({ stepMs: 0 }).restore(kept, T0 + 50_000).show as Scene
  expect([off.world, off.weather, off.from, off.joined]).toEqual([null, 'clear', null, 50])
  const mood = change(kept, 'push', T0 + 9000)
  const home = new Stage({ stepMs: 0 }).restore(mood, T0 + 40_000).show as Scene
  expect([home.kind, home.world, home.weather, home.from]).toEqual(['idle', null, 'clear', layoutAt(mood, T0 + 40_000)])
  // With the world on, a kept scene keeps its step.
  expect(new Stage({ stepMs: STEP_MS }).restore(kept, T0 + 50_000).show).toBeNull()
})

test('a scene a 0.3 version kept (no world field) still draws, and a reload starts the year at once', async () => {
  const old: Record<string, unknown> = { ...change(firstScene(T0), 'reply', T0) }
  delete old.world
  const read = sceneOrNull(JSON.parse(JSON.stringify(old)))
  expect(read?.world).toBeNull()
  expect(read?.kind).toBe('reply')
  expectBackdropRules(svgOf(read as Scene))
  // The mood is over: they walk home from where they stood, already in the world the clock has (not a whole step later).
  const now = T0 + 60_000
  const home = new Stage({ stepMs: STEP_MS }).restore(read, now).show as Scene
  expect([home.kind, home.world, home.weather]).toEqual(['idle', worldAt(now, STEP_MS), worldOf(worldAt(now, STEP_MS)).weather])
  expect(home.from).toEqual(layoutAt(read as Scene, now))
  // A settled loop is joined where the clock has it, in the world.
  const idle: Record<string, unknown> = { ...firstScene(T0) }
  delete idle.world
  const loop = new Stage({ stepMs: STEP_MS }).restore(sceneOrNull(idle), now).show as Scene
  expect([loop.world, loop.from, loop.joined, loop.at]).toEqual([worldAt(now, STEP_MS), null, 60, T0])
  // A walk home kept part way goes on from where it had got to, in the world.
  const walk: Record<string, unknown> = { ...change(read as Scene, 'idle', now) }
  delete walk.world
  const going = new Stage({ stepMs: STEP_MS }).restore(sceneOrNull(walk), now + 2000).show as Scene
  expect([going.world, going.at, going.joined, going.from]).toEqual([worldAt(now + 2000, STEP_MS), now, 2, walk.from])
  // With the world off, a 0.3 clear scene is kept as it is.
  const clear = sceneOrNull(idle)
  expect(new Stage({ stepMs: 0 }).restore(clear, now).show).toBeNull()
  for (const bad of [1.5, -1, WORLD_STEPS, '3']) expect(sceneOrNull({ ...firstScene(T0), world: bad })).toBeNull()
})

test('a reload in a session the 0.3 version ran shows the world right away', { options: { weatherMinutes: 10 } }, async ($, on) => {
  const clock = mock.clock(on, { now: T0 })
  engine(on)
  // The first read (session.start's restore) finds what 0.3.2 kept; later reads are the kit's store, which the mod writes.
  const old: Record<string, unknown> = { ...firstScene(T0 - 90_000) }
  delete old.world
  let first = true
  on('state.get', (_$, e, next) => {
    if (!first) return next(e)
    first = false
    return { value: { value: old, version: 3 } }
  })
  await $.session.start(START)
  await clock.settle()
  const room = await $.ui.mount(BACKDROP)
  const svg = await room.find({ type: 'Svg' })
  expect(String(svg?.props.alt)).toBe(IDLE_ALT)
  expect(String(svg?.props.source)).not.toBe(SCENE)
  await room.unmount()
})

// It draws every world step in every weather and every mood: more than the default 5 s on a slow machine.
test('no world step is heavier than the shipped everyday loop, in any weather, and moods with a world stay lighter', { timeoutMs: 30_000 }, async () => {
  const shipped = sceneStats(SCENE).animated
  for (let k = 0; k < WORLD_STEPS; k++) {
    for (const weather of WEATHERS) {
      const svg = catParadeSvg('auto', 'storybook', { weather, world: k, startAt: 30 })
      const heavy = sceneStats(svg).animated
      expect(`${k} ${weather} ${heavy <= shipped}`).toBe(`${k} ${weather} true`)
      if (weather === worldOf(k).weather) expectBackdropRules(svg)
    }
  }
  const idle = firstScene(T0, 19)
  for (const mood of MOODS) {
    const on = change(idle, mood, T0 + 3000)
    for (const scene of [on, change(on, 'idle', T0 + 30_000)]) expect(sceneStats(svgOf(scene)).animated).toBeLessThanOrEqual(shipped)
  }
})

test('the still picture of a world has no visitor caught mid-flight: the bird off the glass, the meteor unlit', async () => {
  // The plain markup is what reduced motion shows; summer clear nights have fireflies glowing softly, still.
  const svg = catParadeSvg('light', 'storybook', { weather: 'clear', world: 20 })
  expect(svg).toContain('class="wbd" transform="translate(1450 132)"')
  expect(svg).toContain('class="wmt" opacity="0"')
  expect(svg).toContain('class="wff" fill="#f4f0a0" opacity=".6"')
  // A new picture starts every animation over (each mood, each world step), so a visitor's turn on the glass is
  // half a loop in, never at the start: the bird waits left of the glass (it is 16 wide; the glass starts at 1180),
  // the meteor unlit.
  expect(WORLD_CSS).toContain('@keyframes wbd{0%,50%{transform:translate(1150px,158px)}')
  expect(WORLD_CSS).toContain('@keyframes wmt{0%,50%{opacity:0;')
})

test('in a world the cloud deck hangs behind the tree, and rain and snow fall in front of it', async () => {
  for (const weather of ['cloudy', 'rain', 'snow']) {
    const svg = catParadeSvg('light', 'storybook', { weather, world: 40 })
    const deck = svg.indexOf('<ellipse cx="1250" cy="128" rx="78"')
    const tree = svg.indexOf('class="wtk"')
    expect(`${weather} ${deck > 0 && deck < tree}`).toBe(`${weather} true`)
    if (weather !== 'cloudy') expect(svg.indexOf(weather === 'rain' ? 'class="wrn"' : 'class="wsn"')).toBeGreaterThan(tree)
  }
})

test('every mood stands still as its finished picture (what reduced motion shows)', async () => {
  const from = posesAt(40)
  for (const mood of MOODS) {
    const svg = moodSvg(mood, { mode: 'light', from })
    // Each kitten's plain markup is where the mood leaves it...
    for (const q of moodLayout(mood, from)) {
      expect(`${mood} ${svg.includes(`transform="translate(${Math.round(q.x)} ${Math.round(q.y - q.l)}) scale(`)}`).toBe(`${mood} true`)
    }
    // ...showing exactly one drawing (each kitten of the mood; a coat used by a prop, like ginger in the rocket's
    // porthole, has no --dl).
    const kittens = svg.split('<g class="k-').slice(1).filter(chunk => /^[\w-]+" style="--dl/.test(chunk))
      .map(chunk => chunk.slice(0, chunk.indexOf('</g></g></g></g>')))
    expect(kittens.length).toBeGreaterThanOrEqual(7)
    for (const chunk of kittens) expect(chunk.match(/step-end [^"]*" opacity="1"/g)?.length).toBe(1)
  }
})

test('with reactions and the weather turned off mid-session, a scene an earlier load left in state is not drawn', { options: { reactions: false, weatherMinutes: 0 } }, async ($, on) => {
  on('state.get', () => ({ value: { value: change(firstScene(T0), 'think', T0), version: 3 } }))
  const room = await $.ui.mount(BACKDROP)
  expect((await room.find({ type: 'Svg' }))?.props.source).toBe(SCENE)
  await room.unmount()
})

test('a scene an earlier load left in state is drawn as it was, and a broken one falls back to the everyday scene', async ($, on) => {
  let kept: unknown = change(firstScene(T0), 'reply', T0)
  on('state.get', () => ({ value: { value: kept, version: 3 } }))
  const room = await $.ui.mount(BACKDROP)
  expect((await room.find({ type: 'Svg' }))?.props.source).toBe(svgOf(kept as Scene))
  await room.unmount()
  kept = { kind: 'reply', weather: 'fog' }
  const again = await $.ui.mount(BACKDROP)
  expect((await again.find({ type: 'Svg' }))?.props.source).toBe(SCENE)
  await again.unmount()
})

test('a turn no message started is a fresh start for rituals; one a message started keeps its own', async () => {
  const stage = new Stage()
  stage.restore(null, T0)
  stage.sent({ quiet: true, rituals: ['commit'] })
  stage.turnStarted()
  stage.ran(['commit'])
  expect(stage.queue).toEqual(['commit'])
  play(stage, T0, T0 + 120_000)
  stage.turnEnded(false)
  // An automated prompt starts the next turn: the same command plays again.
  stage.turnStarted()
  stage.ran(['commit'])
  expect(stage.queue).toEqual(['commit'])
})

test('a commit run through PowerShell plays the commit too', async ($, on) => {
  const clock = mock.clock(on, { now: T0 })
  engine(on)
  on('turn.start', (_$, e) => ({ turnId: e.turnId }))
  on('tool.call', { tool: 'PowerShell' }, () => ({ result: { stdout: '', stderr: '', interrupted: false } }))
  await $.session.start(START)
  const room = await $.ui.mount(BACKDROP)
  await $.turn.start({ text: '', turnId: 't1' })
  await clock.advance(HOLD.think * 1000)
  expect(await $.tool.call({ tool: 'PowerShell', command: 'git -C C:/work commit -am "x"' })).toMatchObject({ result: { stdout: '' } })
  await clock.settle()
  expect(String((await room.find({ type: 'Svg' }))?.props.alt)).toMatch(/box/)
  await room.unmount()
})

test('only the whole message "cat:sleep" asks for a nap', async () => {
  for (const yes of ['cat:sleep', '  CAT:Sleep\n', 'Cat:SLEEP']) expect(napAsked(yes)).toBe(true)
  for (const no of ['can I make the cats sleep on cat:sleep?', 'cat: sleep', 'cat:sleeping', 'cat:sleep now', 'sleep', '']) {
    expect(`${no} ${napAsked(no)}`).toBe(`${no} false`)
  }
})

test('a nap comes first, stays its time whatever happens, then they wake and go back to the turn', async () => {
  const stage = new Stage()
  stage.restore(null, T0)
  // "cat:sleep" starts a turn like any message: the nap comes first, no ears perk up.
  stage.sent({ quiet: true, rituals: [], nap: true })
  stage.turnStarted()
  const asleep = stage.decide(T0)
  expect(asleep.show?.kind).toBe('nap')
  expect(asleep.wakeIn).toBe(NAP * 1000)
  const nap = asleep.show as Scene
  // While they nap: messages, rituals, Claude's commands, the spinner and another "cat:sleep" change nothing, and
  // nothing is saved for later.
  stage.sent({ quiet: true, rituals: ['commit'] })
  stage.ran(['push'])
  stage.spinner('reply')
  stage.sent({ quiet: false, rituals: [], nap: true })
  expect(stage.queue).toEqual([])
  expect(stage.listen).toBe(false)
  expect(stage.decide(T0 + 60_000)).toEqual({ show: null, wakeIn: (NAP - 60) * 1000 })
  // A world step mid-nap redraws the nap joined where it has got to: the same nap, the same end.
  const stepped = reweather(nap, 'rain', T0 + 90_000)
  expect([stepped.kind, stepped.at, stepped.joined]).toEqual(['nap', T0, 90])
  // Its time is up: they wake where they lie, then go to what the turn is doing (typing: the spinner said so).
  const rest = play(stage, T0 + NAP * 1000, T0 + NAP * 1000 + 60_000)
  expect(rest.shown).toEqual([[T0 + NAP * 1000, 'wake'], [T0 + (NAP + HOLD.wake) * 1000, 'reply']])
  const wake = change(nap, 'wake', T0 + NAP * 1000)
  expect(layoutAt(wake, wake.at).map(q => [q.x, q.y])).toEqual(layoutAt(nap, wake.at).map(q => [q.x, q.y]))
  // The wake-up's still picture is the room lit again: the nap's dimness ends faded out.
  expect(svgOf(wake)).toContain('<g class="mdu" opacity="0"')
  // Awake again: a ritual asked for now plays.
  stage.ran(['deploy'])
  expect(stage.want()).toBe('deploy')
})

test('a nap asked mid-turn waits for the scene on screen, drops what was queued, and a reload ends it', async () => {
  const stage = new Stage()
  stage.restore(null, T0)
  stage.sent({ quiet: true, rituals: ['merge'] })
  stage.turnStarted()
  const shown = play(stage, T0, T0 + 1000).shown
  expect(shown.map(([, kind]) => kind)).toEqual(['listen'])
  stage.sent({ quiet: false, rituals: [], nap: true })
  expect(stage.queue).toEqual([])
  // Listening keeps its beat, then the nap.
  expect(play(stage, T0, T0 + 10_000).shown).toEqual([[T0 + HOLD.listen * 1000, 'nap']])
  // A reload mid-nap: the new copy never heard the message, so they walk home.
  const again = new Stage()
  again.restore(stage.scene, T0 + 30_000)
  expect(again.scene?.kind).toBe('idle')
  expect(again.napping()).toBe(false)
})

test('"cat:sleep" sent through the hooks puts the room to sleep for the nap, then it wakes', async ($, on) => {
  const clock = mock.clock(on, { now: T0 })
  engine(on)
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  on('turn.start', (_$, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: 'done' }))
  await $.session.start(START)
  const room = await $.ui.mount(BACKDROP)
  const alt = async () => {
    const svg = await room.find({ type: 'Svg' })
    expectBackdropRules(String(svg?.props.source ?? ''))
    return String(svg?.props.alt ?? '')
  }
  await clock.settle()
  expect(await $.prompt.submit({ text: 'cat:sleep', ...TYPED })).toMatchObject({ text: 'cat:sleep' })
  await $.turn.start({ text: 'cat:sleep', turnId: 't1' })
  await clock.settle()
  expect(await alt()).toMatch(/asleep/)
  await $.turn.complete({ turnId: 't1', reason: 'answer', answer: 'Shh.', durationMs: 2000, isAborted: false })
  // Asking for a commit mid-nap: still asleep, and no box later.
  await $.prompt.submit({ text: 'please commit this', ...TYPED })
  await $.turn.start({ text: 'please commit this', turnId: 't2' })
  await clock.advance(60_000)
  expect(await alt()).toMatch(/asleep/)
  await $.turn.complete({ turnId: 't2', reason: 'answer', answer: 'Done.', durationMs: 2000, isAborted: false })
  await clock.advance((NAP - 60) * 1000)
  expect(await alt()).toMatch(/waking/)
  await clock.advance(HOLD.wake * 1000)
  expect(await alt()).toBe(altOf(firstScene(T0, WORLD0)))
  await room.unmount()
})

test('a magic moment comes every 10 to 15 minutes, the same for the same moment, and each trick comes up', async () => {
  const seen = new Set<string>()
  for (let k = 0; k < 400; k++) {
    const ms = T0 + k * 61_237
    const plan = magicPlan(ms)
    expect(plan.inMs).toBeGreaterThanOrEqual(MAGIC_MIN)
    expect(plan.inMs).toBeLessThan(MAGIC_MIN + MAGIC_SPAN)
    expect(magicPlan(ms)).toEqual(plan)
    seen.add(plan.kind)
  }
  expect([...seen].sort()).toEqual([...MAGIC].sort())
})

test('a magic moment plays only in a quiet room, whole, then they walk home', async () => {
  for (const kind of MAGIC) {
    const stage = new Stage()
    stage.restore(null, T0)
    expect(stage.magic(kind)).toBe(true)
    const on = stage.decide(T0)
    expect(on.show?.kind).toBe(kind)
    const trick = on.show as Scene
    // It plays whole, like a ritual: home only once its choreography is over.
    expect(on.wakeIn).toBe(Math.ceil((moodTiming(kind, trick.from ?? []).T + 0.5) * 1000))
    const back = stage.decide(T0 + (on.wakeIn ?? 0))
    expect([back.show?.kind, back.show?.from !== null]).toEqual(['idle', true])
    // No kitten drawn twice or lost: the performer ends where its trick leaves it, the others where they watched.
    expect(back.show?.from).toEqual(layoutAt(trick, T0 + (on.wakeIn ?? 0)))
  }
  // Not quiet: a turn running, a message waiting, a nap: skipped.
  const busy = new Stage()
  busy.restore(null, T0)
  busy.turnStarted()
  expect(busy.magic('fly')).toBe(false)
  const asked = new Stage()
  asked.restore(null, T0)
  asked.sent({ quiet: true, rituals: [] })
  expect(asked.magic('ghost')).toBe(false)
  const napping = new Stage()
  napping.restore(null, T0)
  napping.sent({ quiet: true, rituals: [], nap: true })
  expect(napping.magic('stroll')).toBe(false)
  // Taken, then a message before it starts: dropped, the ears perk up instead.
  const late = new Stage()
  late.restore(change(firstScene(T0), 'idle', T0), T0)
  expect(late.magic('fly')).toBe(true)
  late.sent({ quiet: true, rituals: [] })
  late.turnStarted()
  expect(play(late, T0, T0 + 60_000).shown.map(([, kind]) => kind)).toEqual(['listen', 'think'])
})

test('the timer plays a magic moment in a quiet session, then the everyday loop again', async ($, on) => {
  const clock = mock.clock(on, { now: T0 })
  engine(on)
  await $.session.start(START)
  const room = await $.ui.mount(BACKDROP)
  const alt = async () => {
    const svg = await room.find({ type: 'Svg' })
    expectBackdropRules(String(svg?.props.source ?? ''))
    return String(svg?.props.alt ?? '')
  }
  await clock.settle()
  const due = magicPlan(T0)
  await clock.advance(due.inMs - 1000)
  expect(await alt()).toMatch(/napping, grooming/)
  await clock.advance(1000)
  expect(await alt()).toMatch(/watching one of them/)
  await clock.advance(20_000)
  expect(await alt()).toMatch(/napping, grooming/)
  await room.unmount()
})
