// The director: which scene the backdrop draws, kept as plain data, and how one scene gives way to the
// next. hooks/register.tsx keeps the session's scene in $.state and asks this file what to draw and
// when a change may happen; the backdrop hook draws svgOf(scene) and nothing else, so a redraw of the
// same scene is the same string (a new string restarts the picture's animations in the app).
//
// A scene: { kind, weather, world, at, from, joined }.
// - kind: 'idle' (the everyday loop, or the walk home to it: see below) or one of moods.js MOODS.
// - weather: one of cats.js WEATHERS, seen through the window.
// - world: the step of world.js's storybook year seen through the window (season, time of day, moon; the
//   weather is the step's), or null: the shipped window, a clear day (the weatherMinutes setting at 0). A scene a
//   0.3 version kept in state has no world field: sceneOrNull reads it as null, and Stage.restore moves it into the
//   world at once when the world is on (else that session's window would wait a whole step for its first change).
// - at: when the scene began (ms, the session clock).
// - from: where each kitten stood then ([{ x, y, l, f, p }]); they walk from there to their places.
// - joined: seconds into the scene this drawing begins (0 for a fresh scene; more after the weather
//   changed mid-scene, so the redraw carries on instead of starting over).
//
// The everyday loop's time is the clock's: loopAt(ms) = (ms / 1000) mod PERIOD. Every idle scene joins
// the loop at loopAt(at), so where the kittens are at any moment is posesAt(loopAt(now)), across moods,
// weather changes and reloads alike.
//
// Coming back from a mood is two drawings, so no picture is ever heavier than the everyday loop (the app holds
// a scene it finds too heavy still; the loop with seven walkers on top was, and the room froze between turns):
// - an idle scene with `from` is the walk home alone (moods.js homeSvg: seven walkers, as light as a mood), each
//   kitten arriving by WALK_MAX where the loop has it at loopAt(at) + WALK_MAX;
// - at WALK_MAX the Stage settles it (decide, or a weather change: reweather), and the loop itself is drawn,
//   joined where the clock has it, the kittens already standing where it puts them.
//
// Rules for changes (why: every change walks the room, and a calm backdrop was asked for):
// - A scene stays at least HOLD[kind] seconds; a ritual stays until its choreography has played out
//   (moods.js moodTiming T), so it is never cut off.
// - Back from answering to praying waits BACK_TO_THINK: a turn flips between them often.
// - A world step (the weather and the window moving on) waits until the walk home is over (WALK_MAX), and
//   then draws the loop.
//
// Stage is what the kittens are asked to do and what they are doing, as plain data: the session's events
// call its methods (sent, turnStarted, spinner, ran, turnEnded), and decide(now) answers what to draw now
// and when to ask again. register.tsx owns the clock and the state; the preview plays a turn with it too.
// What it wants, in order: a listening beat (a message that starts a turn), then each queued ritual (each
// at most once per message, or per turn when no message of the person's started it), then what the turn
// is doing (base: idle, think or reply).
//
// To change: hold times in HOLD and BACK_TO_THINK, the year and its weather in world.js, which words and
// commands start a ritual in RITUAL_WORDS and RITUAL_COMMANDS, what each event asks for in Stage.
import { catParadeSvg, PERIOD, posesAt, WEATHERS } from './cats.js'
import { HOME_WALK, homeSvg, MOODS, moodLayout, moodSvg, moodTiming } from './moods.js'
import { placeOf, WORLD_STEPS, worldAt, worldOf } from './world.js'

export const KINDS = ['idle', ...MOODS]
/** One-shot moods: queued, each played whole. */
export const RITUALS = ['merge', 'commit', 'push', 'deploy']
/** Seconds a kitten may still be walking after a scene starts: walkSteps caps a walk at 4.2 s on the
 * floor plus two 0.55 s leaps; every mood's walk-in is under 4.8 s from any loop moment or mood. It is
 * also how long the walk home takes (moods.js HOME_WALK). */
export const WALK_MAX = HOME_WALK
/** Seconds each lasting scene stays before another may replace it (more than WALK_MAX where they walk). */
export const HOLD = { idle: WALK_MAX, listen: 4, think: 8, reply: 8 }
/** Seconds of answering before the kittens may go back to praying. */
export const BACK_TO_THINK = 30
/** Prompt words that ask for a ritual (whole words, any case). */
export const RITUAL_WORDS = {
  merge: /\bmerg(e|es|ed|ing)\b/i,
  commit: /\bcommit(s|ted|ting)?\b/i,
  push: /\bpush(es|ed|ing)?\b/i,
  deploy: /\b(deploy\w*|ship(s|ped|ping)?)\b/i,
}
// git, then its own options (-C dir, -c key=value, --no-pager...), then the subcommand: `git log --grep=push` is no push.
const GIT = String.raw`\bgit(?:\s+-[Cc]\s+\S+|\s+--?[\w-]+(?:=\S+)?)*\s+`
/** Shell commands that are a ritual: a git merge, commit or push, or a deploy or publish. */
export const RITUAL_COMMANDS = {
  merge: new RegExp(String.raw`${GIT}merge\b|\bgh\s+pr\s+merge\b`, 'i'),
  commit: new RegExp(String.raw`${GIT}commit\b`, 'i'),
  push: new RegExp(String.raw`${GIT}push\b`, 'i'),
  deploy: /\bdeploy\b|\bkubectl\s+(apply|rollout)\b|\bhelm\s+(upgrade|install)\b|\bterraform\s+apply\b|\bgh\s+release\s+create\b|\bdocker\s+push\b|\b(npm|pnpm|yarn|cargo)\s+publish\b/i,
}

/** Rituals a text names, in the order they first appear. */
function inOrder(text, table) {
  return Object.entries(table)
    .map(([kind, re]) => [kind, text.search(re)])
    .filter(([, k]) => k >= 0)
    .sort((a, b) => a[1] - b[1])
    .map(([kind]) => kind)
}
/** Rituals a prompt asks for ("commit and push this, then deploy": commit, push, deploy). */
export const ritualsInPrompt = text => inOrder(String(text ?? ''), RITUAL_WORDS)
/** Rituals a shell command is ("git commit -m x && git push": commit, push). */
export const ritualsInCommand = command => inOrder(String(command ?? ''), RITUAL_COMMANDS)

const tenth = x => Math.round(x * 10) / 10
/** The everyday loop's time at clock time ms (seconds, 0 to PERIOD). */
export const loopAt = ms => tenth((ms / 1000) % PERIOD)
const pose = q => ({ x: tenth(q.x), y: tenth(q.y), l: tenth(q.l ?? 0), f: q.f < 0 ? -1 : 1, p: String(q.p ?? 'sit') })

/** The scene a session starts with: the everyday loop, joined where the clock has it, in world step `world` (its
 * weather) or in none (a clear day, the shipped window). */
export function firstScene(ms, world = null) {
  return { kind: 'idle', weather: world === null ? 'clear' : worldOf(world).weather, world, at: ms, from: null, joined: 0 }
}

/** A scene read back from state, or null when it is not one (a bad value). A scene a 0.3 version kept, with no
 * world field, is read as one with no world (world: null). */
export function sceneOrNull(v) {
  if (!v || typeof v !== 'object') return null
  if (!KINDS.includes(v.kind) || !WEATHERS.includes(v.weather)) return null
  if (typeof v.at !== 'number' || !Number.isFinite(v.at) || typeof v.joined !== 'number' || !(v.joined >= 0)) return null
  if (v.from !== null && !(Array.isArray(v.from) && v.from.length === 7 && v.from.every(q => q && Number.isFinite(q.x) && Number.isFinite(q.y)))) return null
  if (v.kind !== 'idle' && v.from === null) return null
  const world = v.world ?? null
  if (world !== null && !(Number.isInteger(world) && world >= 0 && world < WORLD_STEPS)) return null
  return v.world === world ? v : { ...v, world }
}

/** Where every kitten is at clock time ms (exact once nobody is walking: see HOLD). Walking home, they end
 * (and wait) where the loop has them WALK_MAX after the walk began. */
export function layoutAt(scene, ms) {
  if (scene.kind === 'idle' && scene.from !== null) return posesAt(loopAt(scene.at) + WALK_MAX).map(pose)
  if (scene.kind === 'idle') return posesAt(loopAt(ms)).map(pose)
  return moodLayout(scene.kind, scene.from).map(pose)
}

/** Seconds `scene` must have been on before `next` may replace it. */
export function holdOf(scene, next) {
  if (RITUALS.includes(scene.kind)) return Math.max(HOLD.think, moodTiming(scene.kind, scene.from).T + 1)
  if (scene.kind === 'reply' && next === 'think') return BACK_TO_THINK
  if (scene.kind === 'idle' && scene.from === null) return 0
  return HOLD[scene.kind] ?? HOLD.think
}

/** The scene that follows `scene` at clock time ms: `kind`, the kittens walking from where they are. */
export function change(scene, kind, ms) {
  if (!KINDS.includes(kind)) throw new Error(`unknown scene: ${kind}`)
  return { kind, weather: scene.weather, world: scene.world, at: ms, from: layoutAt(scene, ms), joined: 0 }
}

/** Seconds from ms until `scene` can be redrawn part way without a jump (0: now). */
export function settledIn(scene, ms) {
  if (scene.kind !== 'idle' || scene.from === null) return 0
  return Math.max(0, WALK_MAX - (ms - scene.at) / 1000)
}

/** The same scene in another weather (and world step: left out, the scene's), joined where it has got to at ms
 * (call once settledIn is 0). */
export function reweather(scene, weather, ms, world = scene.world) {
  const joined = Math.max(0, tenth((ms - scene.at) / 1000))
  // A walk home that is over is the everyday loop: drawn joined where the clock has it.
  if (scene.kind === 'idle') return { kind: 'idle', weather, world, at: scene.at, from: null, joined }
  return { ...scene, weather, world, joined }
}

const DOING = {
  idle: 'napping, grooming, playing with yarn and gazing out of the window',
  listen: 'standing up with their ears perked, listening',
  think: 'sitting in a candlelit ring by the window, praying round a glowing sphere of light',
  reply: 'typing away on little laptops',
  merge: 'huddling together into one big patchwork kitten',
  commit: 'closing, taping and stamping a cardboard box',
  push: 'pushing each other and a box along in a line',
  deploy: 'sending the ginger kitten off in a cardboard rocket',
}
const SKY = { clear: '', cloudy: ', clouds outside', rain: ', rain outside', snow: ', snow outside', wind: ', leaves blowing past outside' }
/** With a world, what is outside in its season (the time of day is left out: it is drawn by the app's mode). */
const SEASON_SKY = { clear: s => `, a clear ${s} sky outside`, cloudy: s => `, ${s} clouds outside`, rain: s => `, ${s} rain outside`,
  snow: s => `, ${s} snow outside`, wind: s => `, ${s} leaves blowing past outside` }
/** Out in the garden (world.js placeOf): the everyday loop's words, and what is overhead in its season. */
const GARDEN_DOING = { idle: 'napping, grooming, playing with yarn and peeking in at the window', think: 'sitting in a candlelit ring by the bench, praying round a glowing sphere of light' }
const GARDEN_SKY = { clear: s => ` under a clear ${s} sky`, cloudy: s => ` under ${s} clouds`, wind: s => `, ${s} leaves blowing past` }
/** The picture in words, for the app's alt text. */
export function altOf(scene) {
  const world = scene.world ?? null
  if (placeOf(world, scene.weather) === 'garden') {
    const season = worldOf(world).season
    return `Storybook kittens ${GARDEN_DOING[scene.kind] ?? DOING[scene.kind] ?? DOING.idle} in the garden${(GARDEN_SKY[scene.weather] ?? GARDEN_SKY.clear)(season)}`
  }
  const sky = world === null ? (SKY[scene.weather] ?? '') : (SEASON_SKY[scene.weather] ?? SEASON_SKY.clear)(worldOf(world).season)
  return `Storybook kittens ${DOING[scene.kind] ?? DOING.idle} in a cozy room${sky}`
}

// The last two drawings, by what they depend on: a redraw of the scene on screen costs nothing, and a
// change back and forth does not rebuild either side.
const drawn = []
/** The SVG for a scene: the everyday loop or a mood, in the window's mode ('auto'), with its world through the window. */
export function svgOf(scene) {
  const world = scene.world ?? null
  const key = JSON.stringify([scene.kind, scene.weather, world, scene.kind === 'idle' ? loopAt(scene.at) : 0, scene.from, scene.joined])
  const hit = drawn.find(d => d.key === key)
  if (hit) return hit.svg
  const svg = scene.kind === 'idle' && scene.from !== null
    ? homeSvg(scene.from, loopAt(scene.at), { mode: 'auto', weather: scene.weather, elapsed: scene.joined, world })
    : scene.kind === 'idle'
      ? catParadeSvg('auto', 'storybook', { weather: scene.weather, startAt: tenth(loopAt(scene.at) + scene.joined), world })
      : moodSvg(scene.kind, { mode: 'auto', weather: scene.weather, from: scene.from, elapsed: scene.joined, world })
  drawn.unshift({ key, svg })
  drawn.length = Math.min(drawn.length, 2)
  return svg
}

/** What the kittens are asked to do and what they are doing (see the header). Plain data: no clock, no I/O.
 * stepMs: how long a world step lasts (the weatherMinutes setting), or 0: no world (a clear day, the shipped window). */
export class Stage {
  constructor({ stepMs = 0 } = {}) {
    this.stepMs = stepMs > 0 ? stepMs : 0
    this.scene = null
    this.base = 'idle'
    this.listen = false
    this.queue = []
    this.played = new Set()
    // A message was sent and its turn has not started yet.
    this.sent0 = false
  }

  want() {
    return this.listen ? 'listen' : (this.queue[0] ?? this.base)
  }

  /** Queues a ritual unless it already played (or waits) for this message. */
  ask(kind) {
    if (RITUALS.includes(kind) && !this.played.has(kind)) {
      this.played.add(kind)
      this.queue.push(kind)
    }
  }

  /** A message was sent. quiet: no turn was running (the ears perk up); rituals: what it asks for. */
  sent({ quiet, rituals }) {
    this.played.clear()
    this.sent0 = true
    this.listen = !!quiet
    for (const kind of rituals) this.ask(kind)
  }

  /** A turn of the main loop starts. One no message of the person's started (a prompt the app or a plugin sent)
   * is a fresh start too: its commands may play rituals already played before. */
  turnStarted() {
    if (!this.sent0) this.played.clear()
    this.sent0 = false
    this.base = 'think'
  }

  /** The turn's spinner changed mode: 'reply' once Claude writes, 'think' while it thinks. */
  spinner(base) {
    if (this.base !== 'idle') this.base = base
  }

  /** Claude ran a command that is a ritual (or several). */
  ran(rituals) {
    for (const kind of rituals) this.ask(kind)
  }

  /** The turn ended; stopped (interrupted or failed): drop the rituals still waiting. */
  turnEnded(stopped) {
    this.base = 'idle'
    if (stopped) this.queue.length = 0
  }

  /** The scene a load starts from: the one state kept (a mood in it is over: they walk home), else a new one, in the
   * world step the clock has (worldAt), when there is a world. Whatever was asked before is over too: no turn, nothing
   * queued. A kept scene keeps its world; one with none (a 0.3 version kept it, or the world was off) starts the year
   * where the clock has it when the world is on; with the world off (stepMs 0) a kept world is dropped, back to a
   * clear day in the shipped window. */
  restore(kept, ms) {
    this.base = 'idle'
    this.listen = false
    this.queue.length = 0
    this.played.clear()
    this.sent0 = false
    let scene = kept === null ? firstScene(ms, this.stepMs > 0 ? worldAt(ms, this.stepMs) : null)
      : kept.kind === 'idle' ? kept : change(kept, 'idle', ms)
    // The loop is joined where the clock has it; a walk home goes on from where it has got to (the new picture joins
    // the walk there, so the kittens don't jump back), in the new window.
    const into = (weather, world) => (scene.from === null
      ? reweather(scene, weather, ms, world)
      : { ...scene, weather, world, joined: Math.max(0, tenth((ms - scene.at) / 1000)) })
    if (this.stepMs === 0 && (scene.world !== null || scene.weather !== 'clear')) {
      // The world turned off (weatherMinutes 0, a reload after the setting changed): a clear day in the shipped window.
      scene = into('clear', null)
    } else if (this.stepMs > 0 && scene.world === null) {
      // The world on and none in the scene (kept by a 0.3 version, or while the world was off): it starts now.
      const world = worldAt(ms, this.stepMs)
      scene = into(worldOf(world).weather, world)
    }
    this.scene = scene
    return { show: this.scene === kept ? null : this.scene }
  }

  /** What to draw at ms (show: a new scene, or null to leave it) and in how many ms to ask again (null: no need). */
  decide(ms) {
    const scene = this.scene
    if (scene === null) return { show: null, wakeIn: null }
    const want = this.want()
    const held = (ms - scene.at) / 1000
    if (want === scene.kind) {
      if (want === 'listen') this.listen = false
      if (this.queue[0] === want) this.queue.shift()
      // Home: once the walk is over, the everyday loop itself.
      if (scene.kind === 'idle' && scene.from !== null) {
        if (held < WALK_MAX) return { show: null, wakeIn: Math.ceil((WALK_MAX - held) * 1000) }
        this.scene = reweather(scene, scene.weather, ms)
        return { show: this.scene, wakeIn: null }
      }
      return { show: null, wakeIn: null }
    }
    const need = holdOf(scene, want)
    if (held < need) return { show: null, wakeIn: Math.ceil((need - held) * 1000) }
    if (want === 'listen') this.listen = false
    if (this.queue[0] === want) this.queue.shift()
    this.scene = change(scene, want, ms)
    const after = this.want()
    // Ask again when the next scene may follow, or (walking home) when the walk is over.
    const home = want === 'idle' && this.scene.from !== null
    return { show: this.scene, wakeIn: after !== want ? Math.ceil(holdOf(this.scene, after) * 1000) : home ? WALK_MAX * 1000 : null }
  }

  /** The world moves on a step at ms, and the weather with it (show), or, mid-walk home, retryIn ms later. A scene
   * with no world yet starts the year where the clock has it. */
  worldStep(ms) {
    const scene = this.scene
    if (scene === null) return { show: null, retryIn: null }
    const wait = settledIn(scene, ms)
    if (wait > 0) return { show: null, retryIn: Math.ceil(wait * 1000) + 1 }
    const world = scene.world === null ? worldAt(ms, this.stepMs) : (scene.world + 1) % WORLD_STEPS
    this.scene = reweather(scene, worldOf(world).weather, ms, world)
    return { show: this.scene, retryIn: null }
  }
}
