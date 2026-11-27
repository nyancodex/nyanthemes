// Cat Parade: seven kittens live in a cozy room behind the chat. They nap, loaf, groom, gaze out of the
// window, knead, stretch, yawn, roll over, hunt, bat the yarn ball, boop noses and now and then chase
// each other. Light windows get a sunny room, dark windows the same room by moonlight.
// This file owns the room, the plans and all motion; how one kitten looks is a style in kittens/:
// storybook (default, the chosen look), chibi, flat, sketch, pixel, mochi, anime, listed in
// kittens/index.js with the contract a style follows. catParadeSvg(mode, style) picks one.
// Pure string building: no DOM, nothing read from outside, the same string on every call (seeded random).
//
// Calm first: the scene sits behind someone's work for hours, so the plans favour long, quiet actions
// (sleep, loaf, groom, window gazing). Fast play (zoomies, chase, pounce) is rare and kept to the
// sides, at most CAP kittens travel at once, and bubbles are rare. To tune liveliness edit ODDS, LIKES,
// MEOW, CAP and GAIT below; every one of them is a one-line change.
//
// How the plans work (makePlans):
// - All kittens share one loop of PERIOD seconds, so two kittens (a nose boop, a chase) and a kitten
//   and the yarn ball stay in step. Each kitten starts in its CAST pose and spot (that first moment
//   is also the reduced-motion still), wanders, and walks home before PERIOD to the same pose.
// - The kitten that is free earliest picks its next action from ODDS times its LIKES, skipping ones
//   that do not fit (spot taken, no partner near, ball busy). Actions push segments
//   { p: pose, t0, t1, a, b: points { x, y, l: lift above the floor }, f: facing, w: word }.
// - SPOTS are raised or special places (cat tree, window seat, bed, sunbeam); getting up there is
//   a walk plus leaps (leap segments that change the lift).
// - Actions are generators that pause after every move or long pose; the scheduler always advances the
//   kitten furthest behind in time, so each move is checked against what the others are doing then.
//   A featured moment waits until every kitten in it is free, then the leader moves its partner (held).
// - Depth: SVG cannot reorder kittens while they animate, so each is painted at one depth for the whole
//   loop (by where it starts). Two kittens' footprints may overlap only the right way round (the nearer
//   one painted on top), never side by side at nearly the same depth, and a moving kitten only PASS or
//   more apart in depth (clearly in front or behind, not through). `wrong()` is that rule; still
//   kittens count at their largest still footprint (REST_FOOT), as they may stretch or roll at any time.
//   Boops and a chase from its crouch are meant to touch (the `social` windows). The tests hold all this.
// - Keeping to it (`clashes()`): a move is checked along its path, and where it stops for as long as
//   the others are already planned (a walk planned earlier that will pass by). A blocked walk detours
//   (chains of waypoints) or waits; a blocked casual destination moves to a clear place nearby; an
//   exact one (a spot, a boop, home) calls the action off. A kitten touching another where it sets off
//   may leave while they draw apart (1.5 s at most). A free kitten left somewhere with no room steps
//   aside first (`aside`). Forced moves (chase and zoomies runs, home when time is short) skip the
//   checks, so a chase picks the course that runs into the fewest others (`trouble()`).
// - Planning ahead has limits: a kitten that waits jumps ahead of the others' plans, and plans its next
//   move against where they last were. The rules above make the later planner avoid the earlier plan,
//   which covers most of it. The overlap test is held for the shipped SEED; preview/sweep.mjs runs
//   many seeds to show how robust a planner change is (a change that helps one seed only is noise).
// - The corner plant is a foreground layer painted over the kittens (room() returns back and front);
//   kittens stay out of its footprint.
//
// How the motion works (all CSS keyframes inside the SVG's own <style>, one loop of PERIOD):
// - `.mv` moves a kitten (translate plus depth scale, linear between segment starts, held while still);
//   `.fl` flips it to face the way it goes (step-end). Both name their keyframes inline
//   (style="animation-name:m3"), so the shared rule gives the duration and one rule serves all.
// - Every drawing a kitten uses (a style's poses: run, walk, sit, meow, loaf, sleep and so on) sits in
//   its own `.pz` wrapper with class `p-<pose>`; a step-end opacity track per wrapper shows exactly one
//   at a time. Identical tracks share one keyframes block (the z's reuse the sleep track).
// - Bubbles (`.bub` with `w0` or `w1`) show during meow segments; `.zz` floats z's while asleep.
// - The yarn ball (`.ym` moves, `.yr` spins) rolls when a kitten bats it.
// - Legacy styles (only run and sit drawings) still work: missing poses fall back through FALLBACK
//   (walk and leap use run, most others sit), and their meow opens `.mo` and hides `.ey` inside the sit
//   drawing by per-kitten rules, as before.
// - A style whose drawings live in shared <defs> (storybook) gets per-kitten timing offsets through the
//   inherited `--dl` variable on the kitten's group, since selectors cannot reach inside a <use>.
// Reduced motion: the plain markup (transform and opacity attributes) is every kitten's first segment,
// its CAST pose, so the still picture is finished: ginger meows, the others nap, loaf, groom and gaze.
//
// Weather and moods (scenes/director.js picks them, kept in the session's state by hooks/register.tsx):
// - The window shows one of WEATHERS (clear, cloudy, rain, snow, wind): sky and beam colours in
//   WEATHER_PAL, what falls or blows past in windowWeather(), always inside the glass and slow.
// - With a `world` (a step of scenes/world.js's storybook year), the window shows its time of day, moon,
//   season (a tree, the hill, the sill pot) and visitors instead of the shipped sky, within WINDOW_BUDGET
//   animated elements, the weather's included (WEATHER_MOVES). world null draws the window exactly as before
//   worlds, so SCENE (hooks/register.tsx) is unchanged. Visitor and tree classes start with w (wbd, wtk...).
// - On fair days the world puts the kittens out in the garden (world.js placeOf): sceneShell() then draws
//   scenes/garden.js's gardenBack() (gardenScene()) instead of room(), over the same places, so the plans
//   here serve both; the plant in front is plantFront() in both. The garden's palette goes through palRules()
//   like PAL. Garden classes start with g (gwa, glw...).
// - catParadeSvg's `startAt` joins the loop part way (every loop track's delay shifted back), so a redraw
//   (the world moved on, a walk home ended) does not start the room over. The walk home from a mood is its
//   own light scene (moods.js homeSvg, timelineCat and walkSteps from here): the loop with walkers on top
//   was heavier than the app lets move, and it held the room still between turns.
// - posesAt(t) is where everyone is at a loop moment: where a mood scene (scenes/moods.js) starts them.
// - sceneShell() is the frame mood scenes share: defs, palette, weather and loop rules, the room.
//
// To change: kitten footprints for keeping them apart in FOOT (still ones: REST_FOOT; passing: PASS),
// the loop's draws in SEED (pick with preview/sweep.mjs --list; the tests must pass), coats in COATS, room colours in PAL (how dark the night room is: NIGHT_DIM), room shapes in
// room(), the cast in CAST, the places in SPOTS, liveliness in ODDS, LIKES, MEOW, CAP, GAIT, the
// featured moments in SCRIPT, the loop length in PERIOD, a kitten's look in kittens/<style>.js, a new
// style in kittens/index.js. Room colour classes all start with r (rwa, rsd...): styles must not use those.
// Every SVG id has a hyphen (the desktop app drops ids that clash with web names). Each style's scene
// must stay under 131,072 characters (tests/cat-parade.test.tsx checks every style in every mode).
// Previews: preview/index.html (the room, a time scrubber and an action list), preview/kittens.html
// (every coat in every pose), preview/compare.html (all styles side by side).

import { blend, n, rng } from './kittens/common.js'
import { STYLES } from './kittens/index.js'
import { GARDEN_CSS, GARDEN_LIGHTS, GARDEN_MOVES, GARDEN_PAL, gardenBack, gardenCss } from './garden.js'
import { placeOf, WORLD_CSS, worldCss, worldSill, worldWindow } from './world.js'

export { STYLES }
export const WIDTH = 1600
export const HEIGHT = 1000
/** Seconds in one loop of the whole room. */
export const PERIOD = 240

const FLOOR_LINE = 392
const Y_MIN = 470
const Y_MAX = 930
const X_MIN = 90
const X_MAX = 1510
/** The sides, where play happens; the middle is where the chat text sits. */
const LEFT = [X_MIN, 440]
const RIGHT = [1160, X_MAX]

/** Farther up the floor is farther away: smaller cat. */
export const depthScale = y => 0.55 + (0.6 * (y - Y_MIN)) / (Y_MAX - Y_MIN)

// Coat fields: key (short id part for per-coat ids in a style's defs), base fur, shade (far legs), line
// (soft outline), eye, nose; optional stripe (tabby), belly (lighter tummy), paws (white socks), points
// (siamese ears, mask, legs, tail), patches ([orange, black], calico), mouth (mouth colour, default
// line), dark (happy closed eyes drawn in the eye colour so they show on dark fur).
export const COATS = [
  { name: 'ginger tabby', key: 'ginger', base: '#f2a253', shade: '#d6853b', line: '#b0662a', stripe: '#d4782e', belly: '#fde7cb', eye: '#7cb342', nose: '#f08a94' },
  { name: 'black', key: 'black', base: '#3d3848', shade: '#2b2733', line: '#958cab', eye: '#f2c94c', nose: '#d48ea0', dark: true },
  { name: 'white', key: 'white', base: '#fffdf9', shade: '#ebe4d9', line: '#b5a796', eye: '#5aaee8', nose: '#f6a5b0' },
  { name: 'grey tabby', key: 'grey', base: '#a7adb7', shade: '#8a909a', line: '#6c727c', stripe: '#7d838d', belly: '#e6e9ed', eye: '#f0c23a', nose: '#e79aa6' },
  { name: 'tuxedo', key: 'tuxedo', base: '#3b3843', shade: '#29272f', line: '#918ba3', belly: '#fffdf8', paws: '#fffdf8', eye: '#9ccc65', nose: '#f2a0ac', mouth: '#8d8798', dark: true },
  { name: 'siamese', key: 'siamese', base: '#f8eddb', shade: '#e3d3b8', line: '#b19c7e', points: '#6e5243', eye: '#4a9ae8', nose: '#3e2c24', mouth: '#3e2c24' },
  { name: 'calico', key: 'calico', base: '#fffaf2', shade: '#e9dfd0', line: '#b3a796', patches: ['#ef9b47', '#3d3636'], eye: '#d4ad3a', nose: '#f2a7a7' },
]

const WORDS = ['meow!', 'mrrp?', 'mew', 'prrr', 'mrow', 'mew?']

// ---------------------------------------------------------------------------------------------------
// Liveliness. Weights are relative; LIKES multiplies them per kitten (index into COATS).

/** How often each action is picked. Calm ones dominate. */
export const ODDS = {
  sit: 2.4, loaf: 3, sleep: 2.2, groom: 2.2, window: 1, perch: 0.8, sun: 1.2, bed: 0.9,
  knead: 0.7, belly: 0.7, stretch: 0.7, hunt: 0.2, yarn: 0.3, boop: 0.3, chase: 0, zoomies: 0,
}
/** Featured moments at fixed times in the loop, so every loop shows the play, spaced out and never all
 * at once: [time in seconds, action, kitten indexes (the first one leads)]. Times stay well before
 * the kittens head home. */
export const SCRIPT = [
  [16, 'yarn', [6]],
  [38, 'boop', [3, 2]],
  [60, 'hunt', [4]],
  [82, 'chase', [0, 5]],
  [104, 'yarn', [6]],
  [126, 'boop', [1, 3]],
  [146, 'zoomies', [0]],
  [158, 'boop', [5, 4]],
]
/** Each kitten's tastes: ginger plays, black naps in the sun, white watches the window, grey grooms,
 * tuxedo climbs, siamese chats and kneads, calico loves the yarn. */
const LIKES = [
  { hunt: 2, chase: 2.5, zoomies: 2.5, yarn: 1.5, boop: 1.3 },
  { sleep: 1.6, sun: 2.5, loaf: 1.4, bed: 1.5 },
  { window: 3, groom: 1.5, sun: 1.3 },
  { groom: 2.5, boop: 1.6, sit: 1.3 },
  { perch: 3.5, hunt: 1.5, stretch: 1.5 },
  { sit: 1.5, bed: 2, knead: 2.5, boop: 1.5 },
  { yarn: 3.5, belly: 2, hunt: 1.3 },
]
/** Chance that a plain sit includes one meow (with its bubble). Siamese talks most. */
const MEOW = [0.3, 0.18, 0.18, 0.2, 0.18, 0.45, 0.22]
/** At most this many kittens walk, run or leap at the same time. */
export const CAP = 2
/** Depth (room units of y) a walking kitten keeps from another whose footprint it overlaps, so it is
 * clearly passing in front or behind, not through. */
export const PASS = 50
/** Floor speed in room units per second at depth scale 1 (scaled by depth, so far kittens go slower on screen). */
const GAIT = { walk: 56, run: 215, zoom: 330 }

/** Special places. `l` is the lift above the floor point (x, y); `via` is the way up from the floor,
 * first a floor point, then any landing in between. */
const SPOTS = {
  tree: { x: 128, y: 532, l: 200, via: [{ x: 254, y: 560, l: 0 }, { x: 196, y: 532, l: 96 }] },
  window: { x: 1300, y: 412, l: 60, via: [{ x: 1300, y: 476, l: 0 }] },
  bed: { x: 300, y: 884, l: 6 },
  sun: { x: 1112, y: 648, l: 0 },
}

/** Where everyone starts (and ends): the reduced-motion still. */
const CAST = [
  { pose: 'meow', at: { x: 405, y: 690 }, face: 1 },
  { pose: 'loaf', at: 'sun', face: -1 },
  { pose: 'back', at: 'window', face: 1 },
  { pose: 'groom', at: { x: 1420, y: 735 }, face: -1 },
  { pose: 'sleep', at: 'tree', face: 1 },
  { pose: 'sleep', at: 'bed', face: -1 },
  { pose: 'loaf', at: { x: 1196, y: 884 }, face: 1 },
]
/** The yarn ball's home, beside calico. */
const BALL = { x: 1262, y: 896, r: 17 }

/** A drawing a style lacks falls back along this chain, ending at sit. */
const FALLBACK = { walk: 'run', leap: 'run', knead: 'loaf', sleep: 'loaf', bat: 'crouch', stretch: 'crouch', crouch: 'sit', boop: 'walk' }
const MOVING = new Set(['walk', 'run', 'leap'])
const RESTING = new Set(['sit', 'loaf', 'sleep', 'groom', 'back'])
/** A kitten's footprint on screen by pose, unscaled: [half width, height above the feet]. The planner keeps
 * these boxes from touching, because each kitten is painted at one fixed depth for the whole loop (SVG
 * cannot reorder while animating), so two overlapping kittens could show the far one on top. */
/** The largest still footprint (sit, groom, stretch, belly...): what planning assumes for a resting kitten. */
const REST_FOOT = [52, 92]
export const FOOT = {
  sit: [30, 88], meow: [30, 88], yawn: [30, 88], groom: [32, 88], back: [30, 92], walk: [50, 80], run: [50, 80],
  boop: [52, 80], loaf: [40, 64], knead: [40, 68], sleep: [38, 48], stretch: [52, 62], crouch: [50, 52],
  bat: [50, 58], leap: [55, 72], belly: [50, 50],
}

// ---------------------------------------------------------------------------------------------------
// Plans.

function makePlans(r, reach, scale) {
  /** Every walk, run or leap planned so far: [t0, t1, kitten]. */
  const moves = []
  const events = SCRIPT.map(([t, act, who]) => ({ t, act, who, done: false }))
  /** Times two kittens are meant to be close (a boop, the end of a chase): [i, j, t0, t1]. */
  const social = []
  const owner = {}
  const freeAt = {}
  const home0 = {}
  const ball = { x: BALL.x, y: BALL.y, rot: 0, free: 0, rolls: [] }

  const cats = CAST.map((cast, i) => {
    const spot = typeof cast.at === 'string' ? SPOTS[cast.at] : cast.at
    if (typeof cast.at === 'string') owner[cast.at] = home0[cast.at] = i
    return {
      i, cast, t: 0, x: spot.x, y: spot.y, l: spot.l ?? 0, face: cast.face,
      at: typeof cast.at === 'string' ? cast.at : null, segs: [], acts: [],
      words: [WORDS[Math.floor(r() * WORDS.length)], WORDS[Math.floor(r() * WORDS.length)]],
      homeAt: PERIOD - 30 - r() * 45, done: false,
    }
  })
  cats[0].words[0] = 'meow!'

  /** When each kitten other than `self` that travels some time between t0 and t1 stops travelling (one
   * entry per kitten, so a walk in several legs counts once). */
  function busy(t0, t1, self) {
    const end = new Map()
    for (const [a, b, i] of moves) if (i !== self && a < t1 && b > t0) end.set(i, Math.max(end.get(i) ?? 0, b))
    return [...end.values()]
  }
  /** Where kitten o is at time t (its last known place once t passes what is planned for it). */
  function where(o, t) {
    if (t >= o.t || !o.segs.length) return { x: o.x, y: o.y, l: o.l, p: o.segs.length ? o.segs[o.segs.length - 1].p : o.cast.pose }
    for (let k = o.segs.length - 1; k >= 0; k--) {
      const s = o.segs[k]
      if (s.t0 > t) continue
      const f = Math.min(1, (t - s.t0) / (s.t1 - s.t0))
      return { x: s.a.x + f * (s.b.x - s.a.x), y: s.a.y + f * (s.b.y - s.a.y), l: s.a.l + f * (s.b.l - s.a.l), p: s.p }
    }
    return { ...o.segs[0].a, p: o.segs[0].p }
  }
  // A resting kitten may sit up, groom or stretch at any moment, so planning treats every still pose
  // as the largest still shape (REST_FOOT); only moving poses use their own footprint.
  const boxOf = q => {
    const [hw, h] = MOVING.has(q.p) || q.p === 'boop' ? FOOT[q.p] ?? [45, 88] : REST_FOOT
    const s = depthScale(q.y) * scale
    return [q.x - hw * s, q.x + hw * s, q.y - q.l - h * s, q.y - q.l]
  }
  const touch = (A, B) => A[0] - 8 < B[1] && B[0] - 8 < A[1] && A[2] < B[3] && B[2] < A[3]
  // Each kitten is painted at one depth for the whole loop (rank: by where it starts, as catParadeSvg
  // orders them). An overlap is fine when the nearer kitten (larger y) is the one painted on top; it is
  // wrong when the farther one is, or when two at nearly the same depth merge side by side.
  const rank = []
  cats.map(o => o.i).sort((a, b) => cats[a].y - cats[b].y).forEach((i, k) => { rank[i] = k })
  const wrong = (q, qi, o, oi) => {
    if (!touch(boxOf(q), boxOf(o))) return false
    if (Math.abs(q.y - o.y) < 28) return true
    // Passing in front of (or behind) another needs a clear depth gap, or it reads as walking through it.
    if ((MOVING.has(q.p) || MOVING.has(o.p)) && Math.abs(q.y - o.y) < PASS) return true
    return (q.y > o.y) !== (rank[qi] > rank[oi])
  }
  /** Would kitten c, moving from a to b during [t0, t0 + d] in pose p, touch another kitten (but `ignore`)? */
  function clashes(c, a, b, t0, d, p, ignore) {
    const steps = Math.max(2, Math.ceil(d / 0.2))
    // A kitten it already touches where it sets off (a boop just ended, or it is stepping aside) only
    // counts once they are apart, if they draw closer, or if they still touch after 1.5 s (walking off
    // side by side); otherwise every way out would clash and it could never leave.
    const stuck = new Map()
    for (let k = 0; k <= steps; k++) {
      const f = k / steps
      // The last sample is where it will rest: check it as resting.
      const q = { x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y), l: a.l + f * (b.l - a.l), p: k === steps ? 'sit' : p }
      // Behind furniture it would be painted over (the room is drawn behind every kitten).
      if (q.l < 1 && !open(q.x, q.y) && Math.hypot(q.x - a.x, q.y - a.y) > 70 && Math.hypot(q.x - b.x, q.y - b.y) > 70) return true
      for (const o of cats) {
        if (o === c || o === ignore) continue
        const w = where(o, t0 + f * d)
        const bad = wrong(q, c.i, w, o.i)
        const gap = Math.hypot(q.x - w.x, q.y - w.y)
        if (bad && k === 0) stuck.set(o, gap)
        else if (bad && !(stuck.has(o) && gap >= stuck.get(o) - 0.5 && f * d < 1.5)) return true
        else if (bad) stuck.set(o, gap)
        else stuck.delete(o)
      }
    }
    // Where it stops it stays a while: keep clear of what the others have already planned to do there
    // (a walk that passes by later). A kitten planned later checks against this one in turn.
    const end = { x: b.x, y: b.y, l: b.l, p: 'sit' }
    if (b.l < 1) {
      for (const o of cats) {
        if (o === c || o === ignore || stuck.has(o)) continue
        const until = Math.min(t0 + d + 24, Math.max(t0 + d + 6, o.t))
        for (let u = t0 + d; u < until; u += 0.5) if (wrong(end, c.i, where(o, u), o.i)) return true
      }
    }
    return false
  }
  /** Is pt a place where kitten c could rest for a while without touching anyone? */
  function fits(c, pt) {
    for (let t = c.t; t < c.t + 24; t += 2) {
      for (const o of cats) if (o !== c && wrong({ ...pt, l: 0, p: 'loaf' }, c.i, where(o, t), o.i)) return false
    }
    return true
  }
  function push(c, p, d, to = null, w = null) {
    const a = { x: c.x, y: c.y, l: c.l }
    const b = to ? { x: to.x, y: to.y, l: to.l ?? 0 } : a
    if (to && Math.abs(b.x - a.x) > 4) c.face = b.x > a.x ? 1 : -1
    c.segs.push({ p, t0: c.t, t1: c.t + d, a, b, f: c.face, w })
    if (MOVING.has(p)) moves.push([c.t, c.t + d, c.i])
    c.t += d
    Object.assign(c, b)
  }
  /** Stay put until `until`: stretch the current still pose, or sit. Waits under 0.1 s are skipped, so
   * no segment is shorter than the keyframe percentages can tell apart (0.01% of PERIOD is 0.024 s). */
  function rest(c, until, p) {
    if (until <= c.t + 0.1) return
    const last = c.segs[c.segs.length - 1]
    // Only a resting pose stretches to fill a wait; a boop or a bat would look stuck.
    if (last && RESTING.has(last.p) && last.w === null && (!p || p === last.p)) {
      last.t1 = until
      c.t = until
    } else push(c, p ?? 'sit', until - c.t)
  }
  /** Seconds to walk, run or zoom from a to b (far from the viewer a kitten covers less floor). */
  const legTime = (a, b, gait) => Math.max(0.5, Math.hypot(b.x - a.x, b.y - a.y) / (GAIT[gait] * (depthScale(a.y) + depthScale(b.y)) / 2))
  /** Wait (resting) until fewer than CAP others travel during the next d seconds. */
  function waitCap(c, d, force) {
    for (let k = 0; k < 40 && !force; k++) {
      const others = busy(c.t, c.t + d, c.i)
      if (others.length < CAP) return
      rest(c, Math.min(...others) + 0.05)
    }
  }
  /** Walk or run to `to`, around other kittens and furniture: a detour (a chain of waypoints if need be),
   * else a short wait and look again. Returns whether it got there. Still blocked: a casual stroll settles
   * for a clear place nearby or stays put; an `exact` destination (a spot, a boop, home) gives up and
   * returns false, so the caller can call the action off, unless `force` (time is short, or a chase),
   * which goes anyway. `ignore`: the partner in a boop or a chase. */
  function go(c, to, gait = 'walk', force = false, ignore = null, exact = false, depth = 0) {
    const dist = Math.hypot(to.x - c.x, to.y - c.y)
    if (dist < 3 && Math.abs((to.l ?? 0) - c.l) < 1) return true
    const pose = gait === 'zoom' ? 'run' : gait
    const dur = (a, b) => legTime(a, b, gait)
    const target = { x: to.x, y: to.y, l: to.l ?? 0 }
    if (!depth) waitCap(c, dur(c, target), force)
    // An exact destination (a spot, a boop, home) is worth a longer wait than a casual stroll.
    const tries = force || depth || c.t > PERIOD - 40 ? 1 : 4
    for (let attempt = 0; attempt < tries; attempt++) {
      const here = { x: c.x, y: c.y, l: c.l }
      const d = dur(here, target)
      if (!clashes(c, here, target, c.t, d, pose, ignore)) { push(c, pose, d, target); return true }
      const dx = target.x - here.x
      const dy = target.y - here.y
      const len = Math.hypot(dx, dy) || 1
      const mids = [130, -130, 210, -210, 300, -300].map(amt => ({
        x: Math.min(X_MAX, Math.max(X_MIN, here.x + dx / 2 - (dy / len) * amt)),
        y: Math.min(Y_MAX, Math.max(Y_MIN, here.y + dy / 2 + (dx / len) * amt)), l: 0,
      })).filter(mid => open(mid.x, mid.y) && !clashes(c, here, mid, c.t, dur(here, mid), pose, ignore))
      // A detour round whoever is in the way: one waypoint, or (on a long way) a chain of them.
      for (const mid of mids) {
        const d1 = dur(here, mid)
        if (clashes(c, mid, target, c.t + d1, dur(mid, target), pose, ignore)) continue
        push(c, pose, d1, mid)
        push(c, pose, dur(mid, target), target)
        return true
      }
      if (mids.length && depth < 2) {
        push(c, pose, dur(here, mids[0]), mids[0])
        return go(c, target, gait, force, ignore, exact, depth + 1)
      }
      if (force || depth) break
      rest(c, c.t + 1.6)
    }
    // Still blocked: unless this exact place matters, settle for the nearest clear place around it.
    if (!exact) {
      const here = { x: c.x, y: c.y, l: c.l }
      for (const rad of [90, 150, 220, 300]) {
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2
          const alt = { x: target.x + Math.cos(ang) * rad, y: target.y + Math.sin(ang) * rad * 0.6, l: 0 }
          if (!open(alt.x, alt.y) || !fits(c, alt) || clashes(c, here, alt, c.t, dur(here, alt), pose, ignore)) continue
          push(c, pose, dur(here, alt), alt)
          return true
        }
      }
      if (!force) return false
    }
    // Forced (a chase or zoomies run, or home with time short): it goes regardless.
    if (!force) return false
    push(c, pose, dur(c, target), target)
    return true
  }
  /** Inside the floor and clear of the furniture a kitten would wrongly be painted over: the cat tree,
   * the bed, the bowls, and the plant (painted in front, but a kitten should not hide in it). */
  function open(x, y) {
    if (x < X_MIN || x > X_MAX || y < Y_MIN || y > Y_MAX) return false
    if (x < 280 && y < 590) return false
    if (Math.abs(x - 300) < 120 && y > 815) return false
    if (Math.abs(x - 1478) < 60 && y < 570) return false
    return !(x > 1400 && y > 700)
  }
  function leap(c, to, force = false) {
    const d = 0.45 + Math.hypot(to.x - c.x, to.y - to.l - c.y + c.l) / 1100
    waitCap(c, d, force)
    push(c, 'leap', d, to)
  }
  /** Get down from (or step off) a spot. `step`: also walk a little way off a spot on the floor. */
  function leave(c, force, step) {
    if (!c.at) return
    const name = c.at
    const spot = SPOTS[name]
    c.at = null
    owner[name] = undefined
    if (spot.via) {
      // Wait up there until the landing at the door is clear.
      const door = { ...spot.via[0], p: 'sit' }
      for (let k = 0; k < 8 && !force && cats.some(o => o !== c && wrong(door, c.i, where(o, c.t + 1), o.i)); k++) rest(c, c.t + 2)
      for (const v of [...spot.via].reverse()) leap(c, v, force)
    }
    freeAt[name] = c.t
    if (!spot.via && step) go(c, pick('near', c), 'walk', force)
  }
  /** Go to a spot and up into it. False (the kitten stays where it got to) if the way is blocked. */
  function enter(c, name, gait, force) {
    const spot = SPOTS[name]
    leave(c, force)
    owner[name] = c.i
    if (spot.via) {
      if (!go(c, spot.via[0], gait, force, null, true)) { owner[name] = undefined; return false }
      rest(c, freeAt[name] ?? 0)
      for (const v of spot.via.slice(1)) leap(c, v, force)
      leap(c, spot, force)
    } else {
      rest(c, (freeAt[name] ?? 0) - 2)
      if (!go(c, spot, gait, force, null, true)) { owner[name] = undefined; return false }
    }
    c.at = name
    return true
  }
  /** A spot is free, and someone's CAST home only early in the loop, so its owner can get back. */
  const canTake = (name, c) => {
    const spot = SPOTS[name]
    const door = spot.via ? spot.via[0] : spot
    return owner[name] === undefined && Math.hypot(door.x - c.x, door.y - c.y) < 650 &&
      (home0[name] === undefined || home0[name] === c.i || c.t < PERIOD - 110)
  }
  const gaitFor = (c, to) => (Math.hypot(to.x - c.x, to.y - c.y) > 700 && r() < 0.3 ? 'run' : 'walk')
  function goFloor(c, to, gait, force, ignore, exact) {
    leave(c, force)
    return go(c, to, gait ?? gaitFor(c, to), force, ignore, exact)
  }

  /** A free floor point: not under the cat tree, the bed, the plant or the message box at the foot.
   * zone 'side' keeps to the sides; 'near' stays within reach of `from`. */
  function pick(zone, from) {
    // Picking for a kitten (not just near a point): keep its resting place clear of the others.
    const me = from && from.segs ? from : null
    const roomy = (x, y) => (me ? fits(me, { x, y }) : !cats.some(o => Math.hypot(o.x - x, o.y - y) < 110)) && Math.hypot(ball.x - x, ball.y - y) >= 90
    for (let k = 0; k < 200; k++) {
      const side = zone === 'side' ? (from ? from.x < 800 : r() < 0.5) ? LEFT : RIGHT : null
      // On its own side already: stay within a short stroll.
      if (side && from && zone === 'side' && from.y > 0 && (from.x < LEFT[1] || from.x > RIGHT[0]) && k < 150) {
        const x = from.x + (r() - 0.5) * 520
        const y = from.y + (r() - 0.5) * 360
        if (x < side[0] || x > side[1] || !open(x, y) || Math.hypot(x - from.x, y - from.y) < 100) continue
        if (!roomy(x, y)) continue
        return { x, y, l: 0 }
      }
      const x = side ? side[0] + r() * (side[1] - side[0]) : X_MIN + r() * (X_MAX - X_MIN)
      const y = Y_MIN + r() * (Y_MAX - Y_MIN)
      if (!open(x, y)) continue
      if (x > 440 && x < 1160 && y > 850) continue
      // Keep a little room around the other kittens and the ball.
      if (k < 150 && !roomy(x, y)) continue
      if (from && zone === 'near') {
        const dist = Math.hypot(x - from.x, y - from.y)
        if (dist < 120 || dist > 400) continue
      }
      return { x, y, l: 0 }
    }
    return { x: 300, y: 650, l: 0 }
  }
  /** Stroll out of the middle to the nearer side band, if not there already. */
  function toSide(c) {
    if (c.x < LEFT[1] || c.x > RIGHT[0]) return leave(c)
    const band = c.x < 800 ? LEFT : RIGHT
    goFloor(c, { x: band === LEFT ? between(200, LEFT[1] - 20) : between(RIGHT[0] + 20, 1420), y: Math.min(Y_MAX - 80, Math.max(Y_MIN + 60, c.y)), l: 0 }, 'walk')
  }
  const restZone = () => (r() < 0.65 ? 'side' : 'near')
  const between = (a, b) => a + r() * (b - a)
  const face = (c, x) => { if (Math.abs(x - c.x) > 2) c.face = x > c.x ? 1 : -1 }
  const off = y => reach * depthScale(y)

  function sit(c) {
    const d = between(2.5, 5.5)
    if (r() < MEOW[c.i]) {
      push(c, 'sit', 0.5)
      push(c, 'meow', 1.7, null, r() < 0.6 ? 0 : 1)
    }
    push(c, 'sit', d)
  }
  function wake(c) {
    if (r() < 0.55) push(c, 'stretch', between(2, 2.8))
    if (r() < 0.6) push(c, 'yawn', 1.8)
    push(c, 'sit', between(1, 2))
  }
  // Every action is a generator: it pauses (yield) after each move or long pose, and the scheduler
  // below always advances the kitten that is furthest behind in time. So each move is checked against
  // what the others are really doing then. An action that does not fit returns false before its
  // first pause, having changed nothing.
  const ACTS = {
    *sit(c) { if (r() < 0.3) { goFloor(c, pick(restZone(), c)); yield } sit(c) },
    *loaf(c) { if (r() < 0.4) { goFloor(c, pick(restZone(), c)); yield } push(c, 'loaf', between(6, 12)) },
    *sleep(c) {
      if (r() < 0.4) { goFloor(c, pick('side', c)); yield }
      push(c, 'loaf', between(1.5, 3))
      push(c, 'sleep', between(12, 22))
      yield
      wake(c)
    },
    *groom(c) { if (r() < 0.2) { goFloor(c, pick(restZone(), c)); yield } push(c, 'groom', between(4, 7)); push(c, 'sit', 1) },
    *window(c) {
      if (!canTake('window', c)) return false
      if (!enter(c, 'window')) return
      yield
      push(c, 'back', between(8, 14))
      yield
      leave(c, false, true)
    },
    *perch(c) {
      if (!canTake('tree', c)) return false
      if (!enter(c, 'tree')) return
      yield
      if (r() < 0.5) { push(c, 'sleep', between(10, 18)); yield; wake(c) } else push(c, 'loaf', between(8, 14))
      yield
      leave(c, false, true)
    },
    *sun(c) {
      if (!canTake('sun', c)) return false
      if (!enter(c, 'sun')) return
      yield
      if (r() < 0.5) { push(c, 'sleep', between(10, 16)); yield; wake(c) } else push(c, 'loaf', between(8, 14))
      yield
      leave(c, false, true)
    },
    *bed(c) {
      if (!canTake('bed', c)) return false
      if (!enter(c, 'bed')) return
      yield
      push(c, 'knead', between(3, 4.5))
      push(c, 'sleep', between(14, 22))
      yield
      wake(c)
      yield
      leave(c, false, true)
    },
    *knead(c) { push(c, 'knead', between(4, 6)); push(c, 'loaf', between(4, 8)) },
    *belly(c) { push(c, 'belly', between(3, 5)); push(c, 'sit', 1.2) },
    *stretch(c) { push(c, 'stretch', between(2, 2.8)); if (r() < 0.5) push(c, 'yawn', 1.8); push(c, 'sit', 1) },
    *hunt(c) {
      goFloor(c, pick('side', c))
      yield
      // Pounce toward the nearer wall, onto a clear patch of floor.
      const dir = c.x < 800 ? -1 : 1
      let to = null
      for (let k = 0; !to && k < 30; k++) {
        const q = { x: c.x + (k % 2 ? -dir : dir) * between(110, 170), y: Math.min(Y_MAX, Math.max(Y_MIN, c.y + between(-40, 40))), l: 0 }
        if (open(q.x, q.y) && fits(c, q)) to = q
      }
      if (!to) { push(c, 'crouch', 2); push(c, 'sit', 1.5); return }
      face(c, to.x)
      push(c, 'crouch', between(1.8, 2.8))
      leap(c, to)
      push(c, 'sit', 1.2)
      if (r() < 0.4) push(c, 'groom', 3)
    },
    *yarn(c) {
      if (ball.free > c.t + 2) return false
      // Only a kitten near the ball goes for it (calico, whose home is beside it, always may).
      if (c.i !== 6 && Math.hypot(ball.x - c.x, ball.y - c.y) > 600) return false
      const atHome = Math.hypot(ball.x - BALL.x, ball.y - BALL.y) < 1
      if (c.t > PERIOD - 70 && atHome) return false
      const freeBy = ball.free
      ball.free = Infinity
      // Come at it from the side that leaves the ball room to roll.
      const side = ball.x > 1330 ? 1 : -1
      if (!goFloor(c, { x: ball.x + side * off(ball.y), y: ball.y, l: 0 }, undefined, false, null, true)) { ball.free = freeBy; return }
      rest(c, freeBy)
      yield
      face(c, ball.x)
      push(c, 'crouch', between(1, 1.6))
      // The bat sends the ball rolling away from the kitten; near the end of the loop it rolls home.
      const late = c.t > PERIOD - 70
      let to = late ? { x: BALL.x, y: BALL.y } : null
      for (let k = 0; !to && k < 80; k++) {
        // Away from the kitten (it is on side `side`), within about 35 degrees of straight sideways.
        const ang = (side < 0 ? 0 : Math.PI) + (r() - 0.5) * 1.2
        const d = between(130, 270)
        const q = { x: ball.x + Math.cos(ang) * d, y: ball.y + Math.sin(ang) * d }
        if (q.x < 1180 || q.x > X_MAX || q.y < Y_MIN + 60 || q.y > Y_MAX || (q.x > 1400 && q.y > 700)) continue
        // Not into another kitten: the player follows the ball there.
        if (cats.some(o => o !== c && Math.hypot(o.x - q.x, o.y - q.y) < 190)) continue
        to = q
      }
      to = to ?? { x: BALL.x, y: BALL.y }
      const roll = { t0: c.t + 0.35, t1: c.t + 1.65, a: { x: ball.x, y: ball.y }, b: { x: to.x, y: to.y } }
      ball.rolls.push(roll)
      Object.assign(ball, to)
      push(c, 'bat', 0.9)
      push(c, 'sit', 0.8)
      yield
      const s2 = c.x < ball.x ? -1 : 1
      go(c, { x: ball.x + s2 * off(ball.y) * 1.2, y: ball.y, l: 0 }, 'run')
      face(c, ball.x)
      if (r() < 0.5) { push(c, 'crouch', 0.8); push(c, 'bat', 1.2) } else push(c, 'belly', between(2.5, 4))
      push(c, 'sit', 1)
      ball.free = c.t
    },
    *boop(c, p, e) {
      p = p ?? cats.find(o => o !== c && !o.done && !o.gen && !o.held && !o.event && o.t >= c.t && o.t < c.t + 10 && o.t < o.homeAt - 12)
      if (!p) return false
      p.held = true
      rest(c, p.t)
      const [lft, rgt] = c.x < p.x ? [c, p] : [p, c]
      // A meeting place with room for both noses, best one both can walk straight to now (from the
      // foot of a spot, for a kitten up on one).
      const foot = k => (k.at && SPOTS[k.at].via ? SPOTS[k.at].via[0] : k)
      const straight = (k, to, other) => {
        const a = { x: foot(k).x, y: foot(k).y, l: 0 }
        return !clashes(k, a, to, k.t, legTime(a, to, 'walk'), 'walk', other)
      }
      let m = null
      let roomy = null
      for (let k = 0; k < 60 && !m; k++) {
        const q = pick('side', { x: (c.x + p.x) / 2, y: 0 })
        const g = off(q.y)
        const a = { x: q.x - g, y: q.y, l: 0 }
        const b = { x: q.x + g, y: q.y, l: 0 }
        if (!open(a.x, a.y) || !open(b.x, b.y) || !fits(lft, a) || !fits(rgt, b)) continue
        roomy = roomy ?? q
        // Checked the way they will walk: the first round its partner, the second allowed up to the first.
        if (straight(lft, a, null) && straight(rgt, b, lft)) m = q
      }
      m = m ?? roomy ?? pick('side', { x: (c.x + p.x) / 2, y: 0 })
      const gap = off(m.y)
      // A way to the meeting place blocked: the boop is off (each stays where it got to). A featured
      // one is tried again a little later, a few times, while home time is still far off.
      const callOff = () => {
        p.held = false
        if (e && (e.tries ?? 0) < 3 && c.t + 6 + 24 < Math.min(c.homeAt, p.homeAt)) {
          e.tries = (e.tries ?? 0) + 1
          e.t = c.t + 6
          e.done = false
        }
      }
      // The first walks round its partner (the meeting place is clear of where the partner is now);
      // only the second, who ends nose to nose, may come close to the other.
      if (!goFloor(lft, { x: m.x - gap, y: m.y, l: 0 }, undefined, false, null, true)) return callOff()
      yield
      if (!goFloor(rgt, { x: m.x + gap, y: m.y, l: 0 }, undefined, false, lft, true)) return callOff()
      yield
      const meet = Math.max(lft.t, rgt.t)
      social.push([lft.i, rgt.i, Math.min(lft.t, rgt.t) - 3, meet + 6])
      rest(lft, meet)
      rest(rgt, meet)
      lft.face = 1
      rgt.face = -1
      push(lft, 'boop', 2.6)
      push(rgt, 'boop', 2.6)
      sit(lft)
      yield
      // Then one strolls off a little, so the two do not linger on top of each other (round the other,
      // not across it: starting nose to nose is allowed while they draw apart).
      goFloor(rgt, pick('near', rgt))
      push(rgt, 'loaf', between(3, 6))
      p.held = false
    },
    *chase(c, p) {
      if (!p) return false
      p.held = true
      // Both stroll to the runner's side first, so the running stays at the edge.
      toSide(p)
      yield
      const band = p.x < 800 ? LEFT : RIGHT
      const dir = c.x < p.x ? -1 : 1
      // The chaser walks round its partner, not over it (no `ignore` here).
      goFloor(c, { x: Math.min(band[1], Math.max(band[0], p.x + dir * between(150, 220))), y: Math.min(Y_MAX, Math.max(Y_MIN, p.y + between(-40, 40))), l: 0 }, 'walk')
      yield
      const s = Math.max(c.t, p.t)
      rest(c, s)
      rest(p, s)
      face(c, p.x)
      push(c, 'crouch', 1.4)
      rest(p, c.t)
      const start = { x: p.x, y: p.y, l: 0 }
      // The runs skip the travel cap, so they must keep clear of everyone else by themselves: try a few
      // pairs of turning points and keep the first where every leg of both kittens is clear.
      const course = () => {
        const w1 = pick('side', p)
        let w2 = pick('side', w1)
        for (let k = 0; k < 20 && Math.hypot(w2.x - w1.x, w2.y - w1.y) < 220; k++) w2 = pick('side', w1)
        // The chaser stops nose to nose with the runner, on the side it came from.
        let sx = Math.sign(w1.x - w2.x) || 1
        if (w2.x + sx * 2 * off(w2.y) < X_MIN || w2.x + sx * 2 * off(w2.y) > X_MAX) sx = -sx
        return { w1, w2, end: { x: w2.x + sx * 2 * off(w2.y), y: w2.y, l: 0 } }
      }
      // How badly a course runs into the others (0 is clear). The chaser's first leg, from its crouch to
      // where the runner set off, is the same for every course, so it is left out. A finish spot that is
      // taken counts most: the two stay there for the boop.
      const trouble = ({ w1, w2, end }) => {
        let bad = 0
        const legs = (k, pts, t) => {
          for (let n = 1; n < pts.length; n++) {
            const d = legTime(pts[n - 1], pts[n], 'run')
            const last = n === pts.length - 1
            if (!open(pts[n].x, pts[n].y) || clashes(k, pts[n - 1], pts[n], t, d, 'run', k === c ? p : c)) bad += last ? 10 : 1
            t += d
            if (!last) continue
            for (let u = t; u < t + 10; u += 1) {
              for (const o of cats) if (o !== c && o !== p && wrong({ ...pts[n], p: 'sit' }, k.i, where(o, u), o.i)) { bad += 10; u = Infinity; break }
            }
          }
        }
        legs(p, [start, w1, w2], p.t)
        legs(c, [start, w1, end], c.t + legTime(c, start, 'run'))
        return bad
      }
      let run = course()
      let worst = trouble(run)
      for (let k = 0; k < 24 && worst > 0; k++) {
        const next = course()
        const bad = trouble(next)
        if (bad < worst) [run, worst] = [next, bad]
      }
      const { w1, w2, end } = run
      go(p, w1, 'run', true, c)
      go(p, w2, 'run', true, c)
      go(c, start, 'run', true, p)
      go(c, w1, 'run', true, p)
      go(c, end, 'run', true, p, true)
      const meet = Math.max(c.t, p.t)
      // From the crouch on they are meant to be close: the chaser runs the runner's own path.
      social.push([c.i, p.i, s, meet + 6])
      rest(c, meet)
      rest(p, meet)
      face(c, p.x)
      face(p, c.x)
      push(c, 'boop', 2.2)
      push(p, 'boop', 2.2)
      push(c, 'sit', 1)
      yield
      goFloor(p, pick('near', p))
      push(p, 'groom', 3)
      p.held = false
    },
    *zoomies(c) {
      toSide(c)
      yield
      for (let k = 0; k < 2; k++) go(c, pick('side', c), 'zoom', true)
      push(c, 'sit', 1.5)
      push(c, 'loaf', between(4, 8))
    },
  }

  /** A short walk to a clear place nearby; false (nothing done) if none can be reached. */
  function* aside(c) {
    if (!goFloor(c, pick('near', c))) return false
    yield
  }

  /** Back to the CAST spot and pose by PERIOD, running if a walk would not make it. */
  function* home(c) {
    const cast = c.cast
    // Calico, whose home is beside the ball, brings a stray ball home first.
    if (c.i === 6 && Math.hypot(ball.x - BALL.x, ball.y - BALL.y) > 1 && c.t < PERIOD - 50) {
      while (ball.free === Infinity) { rest(c, c.t + 2); yield }
      rest(c, ball.free)
      yield* ACTS.yarn(c)
      yield
    }
    // Someone still in this kitten's home spot: let them finish and leave first.
    while (typeof cast.at === 'string' && owner[cast.at] !== undefined && owner[cast.at] !== c.i && c.t < PERIOD - 35) {
      rest(c, c.t + 2)
      yield
    }
    const spot = typeof cast.at === 'string' ? SPOTS[cast.at] : cast.at
    const target = spot.via ? spot.via[0] : spot
    // Try the way home; if it is blocked, wait a moment (letting the others move on) and try again.
    // Only when time is short does the kitten go regardless.
    for (;;) {
      const far = Math.hypot(target.x - c.x, target.y - c.y) / (GAIT.walk * depthScale(Math.min(c.y, target.y)))
      const gait = c.t + far + 6 > PERIOD - 2 ? 'run' : 'walk'
      const force = c.t + far / (gait === 'run' ? GAIT.run / GAIT.walk : 1) + 14 > PERIOD
      const ok = typeof cast.at === 'string'
        ? c.at === cast.at || enter(c, cast.at, gait, force)
        : goFloor(c, { ...spot, l: 0 }, gait, force, null, true)
      if (ok || force) break
      rest(c, c.t + 1.5)
      yield
    }
    c.face = cast.face
    const first = c.segs[0]
    if (c.t > PERIOD - 0.5) throw new Error(`kitten ${c.i} cannot get home in time: ${c.segs.slice(-8).map(s => `${s.p}@${s.t0.toFixed(1)}`).join(' ')}`)
    if (first.p === 'meow') push(c, 'sit', PERIOD - c.t)
    else push(c, first.p, PERIOD - c.t)
    c.segs[c.segs.length - 1].f = cast.face
    c.done = true
  }

  // Opening segments: the cast pose.
  for (const c of cats) {
    if (c.cast.pose === 'meow') {
      push(c, 'meow', 1.7, null, 0)
      push(c, 'sit', between(2, 3))
    } else push(c, c.cast.pose, between(5, 13))
  }

  /** Start an action; false (and nothing changed) when it does not fit. */
  function start(c, gen, label) {
    const t0 = c.t
    const first = gen.next()
    if (first.done && first.value === false) return false
    c.acts.push([t0, label])
    c.gen = first.done ? null : gen
    // Called off before doing anything: sit a moment, so the kitten never stands still in time.
    if (first.done && c.t === t0) sit(c)
    return true
  }
  for (const e of events) for (const k of e.who) cats[k].homeAt = Math.max(cats[k].homeAt, e.t + 30)
  // Calico fetches the ball home before going home herself, so she sets off early enough for both.
  cats[6].homeAt = Math.min(cats[6].homeAt, PERIOD - 62)
  const names = Object.keys(ODDS)
  for (let guard = 0; guard < 20000; guard++) {
    // Held kittens are moved by the partner leading their boop or chase.
    const free = cats.filter(c => !c.done && !c.held)
    if (!free.length) break
    const c = free.reduce((a, b) => (b.t < a.t ? b : a))
    if (c.gen) {
      if (c.gen.next().done) c.gen = null
      continue
    }
    c.event = events.find(e => !e.done && e.who.includes(c.i))
    const e = c.event
    // A featured moment is due: start it once every kitten in it has finished what it was doing.
    if (e && c.t >= e.t - 0.01) {
      const group = e.who.map(k => cats[k])
      if (group.some(o => o.gen || o.held)) { rest(c, c.t + 1); continue }
      e.done = true
      const [lead, partner] = group
      if (!start(lead, ACTS[e.act](lead, partner, e), `${e.act}*`) || !lead.gen) group.forEach(o => { o.held = false })
      continue
    }
    // Left somewhere with no room (a blocked route stopped at a waypoint, a boop or chase ended nose
    // to nose): step aside to a clear place before anything else, so no one rests touching another.
    if (c.t < c.homeAt && !c.l && !fits(c, c) && start(c, aside(c), 'aside')) continue
    // A featured moment soon: wait for it, or do something short where it is.
    if (e && e.t - c.t < 9) { rest(c, e.t); continue }
    if (c.t >= c.homeAt) { start(c, home(c), 'home'); continue }
    // Close to home time or a featured moment only short actions in place, so nothing is rushed.
    if (c.t > c.homeAt - 30 || (e && e.t - c.t < 32)) {
      const k = r()
      if (k < 0.4) sit(c)
      else if (k < 0.75) push(c, 'groom', between(3, 5))
      else push(c, 'loaf', between(4, 8))
      continue
    }
    const weights = names.map(k => ODDS[k] * (LIKES[c.i][k] ?? 1))
    let ok = false
    for (let tries = 0; tries < 8 && !ok; tries++) {
      let x = r() * weights.reduce((a, b) => a + b, 0)
      let k = 0
      while (x > weights[k]) x -= weights[k++]
      const name = names[Math.min(k, names.length - 1)]
      ok = start(c, ACTS[name](c), name)
    }
    if (!ok) sit(c)
  }
  if (cats.some(c => !c.done)) throw new Error('the kitten plans did not finish')

  // Close the ball's loop: a whole number of turns, so the wrap does not snap its pattern.
  let turn = 0
  for (const roll of ball.rolls) {
    turn += (Math.hypot(roll.b.x - roll.a.x, roll.b.y - roll.a.y) / BALL.r) * (180 / Math.PI) * Math.sign(roll.b.x - roll.a.x || 1)
    roll.rot = turn
  }
  // Last resort, unused today (a test checks every roll starts with a bat): a ball left out rolls home on its own.
  if (Math.hypot(ball.x - BALL.x, ball.y - BALL.y) > 1) {
    ball.rolls.push({ t0: PERIOD - 3, t1: PERIOD - 0.5, a: { x: ball.x, y: ball.y }, b: { x: BALL.x, y: BALL.y } })
    Object.assign(ball, BALL)
    turn += (Math.hypot(BALL.x - ball.rolls[ball.rolls.length - 1].a.x, BALL.y - ball.rolls[ball.rolls.length - 1].a.y) / BALL.r) * (180 / Math.PI)
    ball.rolls[ball.rolls.length - 1].rot = turn
  }
  if (ball.rolls.length) {
    const last = ball.rolls[ball.rolls.length - 1]
    last.rot = Math.round(last.rot / 360) * 360
    if (Math.hypot(ball.x - BALL.x, ball.y - BALL.y) > 1) throw new Error('the yarn ball did not get home')
  }
  return { cats, ball, social }
}

// ---------------------------------------------------------------------------------------------------
// CSS tracks.

const pc = t => `${n(Math.max(0, Math.min(100, (t / PERIOD) * 100)))}%`
const short = v => n(v).replace(/^(-?)0\./, '$1.')
const place = (p) => `translate(${Math.round(p.x)}px,${Math.round(p.y - p.l)}px) scale(${short(depthScale(p.y))})`

/** Step-end keyframes body from [time, value] changes, grouping times that share a value. */
function stepBody(changes, prop) {
  const out = []
  for (const c of changes) {
    if (out.length && Math.abs(out[out.length - 1][0] - c[0]) < 0.001) out[out.length - 1] = c
    else if (!out.length || out[out.length - 1][1] !== c[1]) out.push(c)
  }
  const by = new Map()
  for (const [t, v] of out) by.set(v, [...(by.get(v) ?? []), pc(t)])
  return [...by].map(([v, ts]) => `${ts.join(',')}{${prop}:${v}}`).join('')
}

/** Shared keyframes registry: identical bodies get one name. */
export function frames() {
  const names = new Map()
  const blocks = []
  return {
    name(prefix, body) {
      if (!names.has(body)) {
        const nm = `${prefix}${names.size}`
        names.set(body, nm)
        blocks.push(`@keyframes ${nm}{${body}}`)
      }
      return names.get(body)
    },
    css: () => blocks.join(''),
  }
}

function moveBody(segs) {
  const keys = segs.map(s => [s.t0, place(s.a)])
  keys.push([PERIOD, place(segs[0].a)])
  // Keep the first and last of a run of equal positions; the ones between add nothing.
  const kept = keys.filter((k, j) => j === 0 || j === keys.length - 1 || k[1] !== keys[j - 1][1] || k[1] !== keys[j + 1][1])
  return kept.map(([t, v]) => `${pc(t)}{transform:${v}}`).join('')
}

// ---------------------------------------------------------------------------------------------------
// Markup.

function bubble(cls, word, tip, on) {
  const w = Math.max(54, word.length * 11.5 + 22)
  const top = tip - 46
  const box = `M${-w / 2} ${top} h${w} a14 14 0 0 1 14 14 v6 a14 14 0 0 1 -14 14 h${-w / 2 + 16} l-9 11 l-1 -11 h${-w / 2 - 6} a14 14 0 0 1 -14 -14 v-6 a14 14 0 0 1 14 -14 z`
  return `<g class="bub ${cls}" opacity="${on ? 1 : 0}"><path d="${box}" class="rbs" opacity=".12" transform="translate(2 3)"/>` +
    `<path d="${box}" class="rbu"/><text x="0" y="${top + 23}" text-anchor="middle" class="rbt">${word}</text></g>`
}

/** Three soft z's drifting up from a sleeping kitten. */
/** The markup positions are the reduced-motion still (a rising trail); the float animation replaces them. */
const ZS = '<path class="zf" d="M0 0h7l-7 8h7" transform="translate(0 2) scale(.7)" opacity=".75"/>' +
  '<path class="zf" d="M0 0h9l-9 10h9" style="animation-delay:-1.5s" transform="translate(8 -12) scale(.85)" opacity=".6"/>' +
  '<path class="zf" d="M0 0h6l-6 7h6" style="animation-delay:-3s" transform="translate(16 -26)" opacity=".4"/>'

function catSvg(i, c, st, kit, F) {
  const { segs } = c
  const s0 = segs[0]
  const coat = COATS[i]
  const T = id => ` style="animation-name:${id}"`
  const tip = -Math.round(st.top * st.scale + 6)
  const out = []
  out.push(`<g class="cat c${i}${st.catClass ? ` ${st.catClass(coat)}` : ''}" style="--dl:-${n(i * 0.83)}s">`)
  out.push(`<g class="mv"${T(F.name('m', moveBody(segs)))} transform="translate(${Math.round(s0.a.x)} ${Math.round(s0.a.y - s0.a.l)}) scale(${short(depthScale(s0.a.y))})">`)
  out.push(`<ellipse rx="${n(st.shadow * st.scale)}" ry="${n(6 * st.scale)}" class="rsd"/>`)
  out.push(`<g class="fl"${T(F.name('f', stepBody(segs.map(s => [s.t0, `scale(${s.f},1)`]), 'transform')))} transform="scale(${s0.f} 1)"><g transform="scale(${st.scale})">`)
  for (const d of kit.used) {
    const track = stepBody([[0, 0], ...segs.map(s => [s.t0, kit.drawing(s.p) === d ? 1 : 0])], 'opacity')
    let art = kit.draw(d, coat)
    if (d === 'sit' && kit.legacyMeow && s0.p === 'meow') art = art.replaceAll('class="mo" opacity="0"', 'class="mo" opacity="1"').replace('class="ey" opacity="1"', 'class="ey" opacity="0"')
    out.push(`<g class="pz p-${d}"${T(F.name('q', track))} opacity="${kit.drawing(s0.p) === d ? 1 : 0}">${art}</g>`)
  }
  out.push('</g></g>')
  // Overlays outside the flip, so words and z's never read backwards.
  if (segs.some(s => s.p === 'sleep')) {
    const track = stepBody([[0, 0], ...segs.map(s => [s.t0, s.p === 'sleep' ? 1 : 0])], 'opacity')
    out.push(`<g class="zz rz"${T(F.name('q', track))} opacity="${s0.p === 'sleep' ? 1 : 0}" transform="translate(${n(8 * st.scale)} ${n(-(st.zTop ?? st.top * 0.45) * st.scale)})">${ZS}</g>`)
  }
  for (const w of [0, 1]) {
    if (!segs.some(s => s.w === w)) continue
    const track = stepBody([[0, 0], ...segs.map(s => [s.t0, s.w === w ? 1 : 0])], 'opacity')
    out.push(bubble(`w${w}`, c.words[w], tip, s0.w === w).replace('<g class', `<g${T(F.name('q', track))} class`))
  }
  out.push('</g></g>')
  return out.join('')
}

/** Per-kitten rules a legacy style needs for its meow face (inside its inline sit drawing). */
function legacyMeowCss(i, segs, F) {
  const on = stepBody([[0, 0], ...segs.map(s => [s.t0, s.p === 'meow' ? 1 : 0])], 'opacity')
  const off = stepBody([[0, 1], ...segs.map(s => [s.t0, s.p === 'meow' ? 0 : 1])], 'opacity')
  return `.c${i} .mo{animation-name:${F.name('q', on)}}.c${i} .ey{animation-name:${F.name('q', off)}}`
}

function ballSvg(ball, F) {
  const s0 = { x: BALL.x, y: BALL.y, l: 0 }
  let move = ''
  let spin = ''
  if (ball.rolls.length) {
    const keys = [[0, s0, 0]]
    let at = s0
    let rot = 0
    for (const roll of ball.rolls) {
      keys.push([roll.t0, at, rot])
      at = { ...roll.b, l: 0 }
      rot = roll.rot
      keys.push([roll.t1, at, rot])
    }
    keys.push([PERIOD, s0, rot])
    move = ` style="animation-name:${F.name('y', keys.map(([t, p]) => `${pc(t)}{transform:${place(p)}}`).join(''))}"`
    spin = ` style="animation-name:${F.name('y', keys.map(([t, , a]) => `${pc(t)}{transform:rotate(${Math.round(a)}deg)}`).join(''))}"`
  }
  const R = BALL.r
  return `<g class="ym"${move} transform="translate(${s0.x} ${s0.y}) scale(${short(depthScale(s0.y))})">` +
    `<ellipse cy="1" rx="${R + 3}" ry="5" class="rsd"/><g transform="translate(0 ${-R})"><g class="yr"${spin}>` +
    `<circle r="${R}" class="ryn"/><path d="M-15 -6 q15 -9 30 3 M-16 3 q16 -9 32 4 M-9 13 q8 -24 21 -26 M-4 -16 q12 10 10 30" class="ryl"/>` +
    `<path d="M10 12 q10 6 16 -2" class="ryl"/><circle cx="-6" cy="-7" r="5" fill="#fff" opacity=".25"/></g></g></g>`
}

// ---------------------------------------------------------------------------------------------------
// The room: drawn once; colours come from class rules per mode (PAL), so day and night share shapes.

/** Room colour classes: [property, day, night]. */
const PAL = {
  rwa: ['fill', '#f4e8d6', '#23263f'], rpt: ['fill', '#e8d6bb', '#2c3050'], rbd: ['fill', '#e6d2b4', '#2d3049'],
  rbl: ['stroke', '#d2b994', '#3c3f5e'], rfl: ['fill', '#e9cfa8', '#2b2941'], rpl: ['stroke', '#d6b58a', '#353149'],
  rsm: ['stroke', '#d9bb93', '#322e45'], rao: ['stop-color', '#9c7a52', '#0c0c1c'],
  rfr: ['fill', '#fffaf1', '#3b3e5e'], rfs: ['stroke', '#d9c4a4', '#4b4e70'], rs1: ['stop-color', '#9fd0f0', '#0e1230'],
  rs2: ['stop-color', '#e3f3fb', '#26306a'], rcl: ['fill', '#ffffff', '#f3eccd'],
  rbm: ['stop-color', '#fff3d0', '#b4c2f2'], rcu: ['fill', '#e8b5a4', '#4a3a5e'], rcf: ['stroke', '#d39885', '#3c2f4f'],
  rcr: ['fill', '#c99a6b', '#4a3d52'], rwd: ['fill', '#c79a6c', '#463a4f'], rwk: ['fill', '#a87b52', '#383044'],
  rwb: ['fill', '#b48a62', '#2f2a3d'], rk1: ['fill', '#c9826b', '#6b4552'], rk2: ['fill', '#8fae9b', '#3f5a55'],
  rk3: ['fill', '#e0b45a', '#7a6640'], rk4: ['fill', '#7f97c4', '#40507a'], rk5: ['fill', '#b98fb8', '#5e4a6e'],
  rlf: ['fill', '#7fae7a', '#3f6152'], rl2: ['fill', '#5f9466', '#30503f'], rlv: ['stroke', '#4f8158', '#284436'],
  rpo: ['fill', '#d98d6a', '#6a4048'], rpk: ['fill', '#c47a58', '#56343d'],
  rr1: ['fill', '#e0b293', '#3a2e48'], rr2: ['stroke', '#eac4a6', '#463857'], rr3: ['stroke', '#d8a585', '#33283f'],
  rr4: ['fill', '#e4b99b', '#3c3049'], rct: ['fill', '#e7d8c3', '#4a4560'], rcs: ['fill', '#d8c3a4', '#3c3850'],
  rsi: ['stroke', '#c8ad84', '#5a5068'], rbe: ['fill', '#a9c4b0', '#3f5550'], rbi: ['fill', '#f3e4cc', '#5a5370'],
  rp1: ['fill', '#e7a58f', '#6a4a62'], rp2: ['fill', '#9fc2b0', '#3f5f5a'], rp3: ['fill', '#ecc777', '#7a6a48'],
  rp4: ['fill', '#a7b8de', '#4a5784'], rst: ['stroke', '#c2a27c', '#4c4a68'], rlm: ['fill', '#f0e2c8', '#ffe2a8'],
  rpi: ['fill', '#f6efe2', '#2f3250'], rfi: ['fill', '#e98a5a', '#c9784e'], rbw: ['fill', '#f3f0ea', '#a9b0c8'],
  rbw2: ['fill', '#7f9fd0', '#4a5f90'], rkb: ['fill', '#b5794a', '#6a4c3c'],
  ryn: ['fill', '#6f93d8', '#7f9ae8'], ryl: ['stroke', '#4f72bb', '#5f78c8'],
  rbu: ['fill', '#fffdf8', '#f4f1ff'], rbs: ['fill', '#3a2a1c', '#000000'], rbt: ['fill', '#3a332c', '#1a1a2a'],
  rz: ['stroke', '#8a7258', '#d6dcff'], rfk: ['stroke', '#fffaf1', '#3b3e5e'], rks: ['stroke', '#b5794a', '#6a4c3c'],
}
/** Opacities that differ by mode: [property, day, night]. */
const PAL_OPACITY = {
  rbx: ['opacity', 0.55, 0.22], rsd: ['opacity', 0.14, 0.3], rlg: ['opacity', 0, 1],
}

/** How far the moonlit room's surfaces are dimmed toward NIGHT_INK, so the chat text over them reads
 * easily in a dark window (close to the app's own dark background). Lights stay bright: NIGHT_LIGHTS. */
const NIGHT_DIM = 0.42
const NIGHT_INK = '#141318'
const NIGHT_LIGHTS = new Set(['rao', 'rs1', 'rs2', 'rcl', 'rbm', 'rlm', 'rfi', 'ryn', 'ryl', 'rbu', 'rbs', 'rbt', 'rz'])

/** Colour rules { day, night } for a palette table ([property, day, night] per class), night dimmed toward NIGHT_INK
 * but for `lights`. */
function palRules(table, lights) {
  const day = []
  const dark = []
  for (const [cls, [prop, d, nt]] of Object.entries(table)) {
    day.push(`.${cls}{${prop}:${d}}`)
    const lit = typeof nt !== 'string' || lights.has(cls) ? nt : blend(nt, NIGHT_INK, NIGHT_DIM)
    dark.push(`.${cls}{${prop}:${lit}}`)
  }
  return { day: day.join(''), night: dark.join('') }
}

function palCss() {
  return palRules({ ...PAL, ...PAL_OPACITY }, NIGHT_LIGHTS)
}

/** Every weather the window can show (which comes when: world.js SEASON_WEATHER, stepped on a timer by
 * hooks/register.tsx). Rain and snow fall only inside the window glass, and slowly. */
export const WEATHERS = ['clear', 'cloudy', 'rain', 'snow', 'wind']

/** Sky, cloud and sunbeam colours per weather, for day and night: [rs1, rs2, cloud, beam opacity]. */
const WEATHER_PAL = {
  clear: { day: null, night: null },
  cloudy: { day: ['#aebdca', '#e2e8ec', '#f4f6f8', 0.25], night: ['#11152c', '#262c4a', '#3a3f5e', 0.1] },
  rain: { day: ['#8796a4', '#c2ccd4', '#dde2e7', 0.12], night: ['#0b0f22', '#1b2140', '#2f3452', 0.06] },
  snow: { day: ['#c4ced8', '#eef2f6', '#ffffff', 0.32], night: ['#161b34', '#2e3658', '#59607e', 0.14] },
  wind: { day: ['#93c6ea', '#dcf0fa', '#ffffff', 0.5], night: null },
}

/** The weather's colour rules, { day, night }, laid over PAL's. */
export function weatherCss(weather) {
  const w = WEATHER_PAL[weather] ?? WEATHER_PAL.clear
  const rules = v => (v ? `.rs1{stop-color:${v[0]}}.rs2{stop-color:${v[1]}}.rcl{fill:${v[2]}}.rbx{opacity:${v[3]}}` : '')
  const hill = { snow: ['#f3f6fa', '#9aa2c2'] }[weather]
  return {
    day: rules(w.day) + (hill ? `.rhl{fill:${hill[0]}}` : ''),
    night: rules(w.night) + (hill ? `.rhl{fill:${hill[1]}}` : ''),
  }
}

/** Animated elements the window may use in a scene with a world (world.js), the weather's included: what the shipped
 * clear window uses (one drifting cloud group, seven twinkling stars), so no world makes a scene heavier than the
 * everyday loop the app is known to move. */
export const WINDOW_BUDGET = 8
/** Animated elements each weather adds (windowWeather below, and the two curtains in the wind). */
export const WEATHER_MOVES = { clear: 0, cloudy: 1, rain: 2, snow: 3, wind: 5 }

/** The weather's low cloud deck over the sun or the moon (cloudy, rain and snow), or ''. */
function weatherDeck(weather) {
  if (weather !== 'cloudy' && weather !== 'rain' && weather !== 'snow') return ''
  return `<g class="cl"><ellipse cx="1250" cy="128" rx="78" ry="26" class="rcl"/><ellipse cx="1330" cy="112" rx="64" ry="28" class="rcl"/>` +
    `<ellipse cx="1392" cy="134" rx="56" ry="22" class="rcl"/><ellipse cx="1210" cy="150" rx="40" ry="16" class="rcl" opacity=".9"/></g>`
}

/** What falls or blows past inside the window (its clip box is 1180..1420 by 90..320), after the cloud deck unless
 * `deck` is false (a world draws the deck itself, behind its tree). */
function windowWeather(weather, r, { deck = true } = {}) {
  const out = []
  if (deck) out.push(weatherDeck(weather))
  if (weather === 'rain') {
    // Two copies of a field of short slanted streaks, one above the other, sliding down slowly.
    const d = []
    for (let k = 0; k < 46; k++) {
      const x = 1184 + Math.round(r() * 236)
      const y = 90 + Math.round(r() * 230)
      d.push(`M${x} ${y}l-3 11`, `M${x} ${y - 230}l-3 11`)
    }
    out.push(`<path class="wrn" d="${d.join('')}" stroke="#eef4fb" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`)
    out.push(`<g fill="#ffffff" opacity=".45"><ellipse cx="1214" cy="232" rx="2.2" ry="3"/><ellipse cx="1262" cy="276" rx="1.8" ry="2.6"/><ellipse cx="1356" cy="180" rx="2.2" ry="3"/><ellipse cx="1398" cy="262" rx="1.6" ry="2.2"/></g>`)
  }
  if (weather === 'snow') {
    for (const [cls, count, size] of [['wsn', 26, 2.6], ['wsm', 22, 1.7]]) {
      const flakes = []
      for (let k = 0; k < count; k++) {
        const x = 1184 + Math.round(r() * 236)
        const y = 90 + Math.round(r() * 230)
        flakes.push(`<circle cx="${x}" cy="${y}" r="${size}"/><circle cx="${x}" cy="${y - 230}" r="${size}"/>`)
      }
      out.push(`<g class="${cls}" fill="#ffffff" opacity=".85">${flakes.join('')}</g>`)
    }
  }
  if (weather === 'wind') {
    for (const [k, y] of [[0, 150], [1, 214], [2, 264]]) {
      out.push(`<g class="wlf" style="animation-delay:-${k * 2.3}s"><path transform="translate(1180 ${y})" d="M0 0c6 -8 16 -8 20 -2c-6 8 -16 8 -20 2z" class="rlf"/></g>`)
    }
  }
  return out.join('')
}

/** The corner plant's leaves: [x, y] where each leaf's stem ends, its tilt in degrees, and which green. A leaf
 * is 64 tall and about 32 wide at the middle, before the tilt. Painted over the kittens; moods.js keeps clear of it. */
export const PLANT_LEAVES = [[1456, 826, -68, 1], [1474, 752, -38, 0], [1510, 694, -14, 1], [1562, 688, 12, 0], [1598, 744, 40, 1], [1580, 812, 28, 0]]

/** The room in two layers: `back` behind the kittens, `front` (the corner plant) over them. world: a step of world.js's
 * year (the window's season, time of day and moon, and the sill pot), or null for the shipped window. */
function room(weather = 'clear', world = null) {
  const r = rng(7031)
  const out = []
  // Wall, wallpaper sprigs, crown moulding, and the floor with soft planks.
  out.push(`<rect width="${WIDTH}" height="${HEIGHT}" class="rfl"/>`)
  out.push(`<rect width="${WIDTH}" height="${FLOOR_LINE}" class="rwa"/>`)
  out.push(`<rect y="12" width="${WIDTH}" height="${FLOOR_LINE - 34}" fill="url(#rm-pat)"/>`)
  out.push(`<rect width="${WIDTH}" height="12" class="rbd"/><path d="M0 12.5H${WIDTH}" class="rbl" stroke-width="2"/>`)
  const planks = []
  let y = FLOOR_LINE + 20
  let gap = 20
  let row = 0
  while (y < HEIGHT) {
    planks.push(`M0 ${Math.round(y)}H${WIDTH}`)
    const seams = []
    for (let x = (row * 337) % 460 + 60; x < WIDTH; x += 460) seams.push(`M${x} ${Math.round(y - gap + 2)}v${Math.round(gap - 3)}`)
    planks.push(seams.join(''))
    gap *= 1.15
    y += gap
    row++
  }
  out.push(`<path d="${planks.join('')}" class="rpl" stroke-width="1.5" opacity=".7"/>`)
  out.push(`<rect y="${FLOOR_LINE}" width="${WIDTH}" height="60" fill="url(#rm-ao)"/>`)
  out.push(`<rect y="${FLOOR_LINE - 22}" width="${WIDTH}" height="24" class="rbd"/><path d="M0 ${FLOOR_LINE - 22}H${WIDTH}" class="rbl" stroke-width="2"/>`)

  // Bunting along the top: the busy detail lives up here and at the sides.
  const flags = []
  for (const [x0, x1] of [[0, 520], [520, 1060]]) {
    const count = 11
    for (let k = 1; k < count; k++) {
      const f = k / count
      const x = x0 + (x1 - x0) * f
      const yy = 24 + 4 * 40 * f * (1 - f)
      flags.push(`<path d="M${Math.round(x - 11)} ${Math.round(yy - 1)}h22l-11 22z" class="rp${(k + x0 / 520) % 4 + 1}"/>`)
    }
  }
  out.push(`<path d="M0 24Q260 104 520 24Q790 104 1060 24" class="rst" stroke-width="1.6" fill="none"/>${flags.join('')}`)

  // Bookshelf on the left wall, with seeded books, a plant on top and a trailing vine.
  const shelf = []
  shelf.push(`<ellipse cx="340" cy="402" rx="120" ry="8" fill="#000" class="rsd"/>`)
  shelf.push(`<rect x="232" y="114" width="216" height="288" rx="4" class="rwd"/><rect x="244" y="124" width="192" height="266" class="rwb"/>`)
  for (const [top, bottom] of [[124, 186], [194, 254], [262, 322], [330, 388]]) {
    let x = 248
    while (x < 428) {
      const kind = r()
      if (kind < 0.08 && x < 400) {
        shelf.push(`<rect x="${x}" y="${bottom - 26}" width="22" height="26" rx="3" class="rpo"/><path d="M${x + 11} ${bottom - 26}q-10 -14 -4 -22M${x + 11} ${bottom - 26}q8 -12 3 -24M${x + 11} ${bottom - 26}q2 -16 12 -14" class="rlv" stroke-width="3" fill="none" stroke-linecap="round"/>`)
        x += 30
        continue
      }
      const w = 8 + Math.round(r() * 8)
      const h = Math.round(bottom - top - 6 - r() * 18)
      if (x + w > 432) break
      const lean = kind > 0.93 ? ` transform="rotate(-9 ${x + w} ${bottom})"` : ''
      shelf.push(`<rect x="${x}" y="${bottom - h}" width="${w}" height="${h}" rx="1.5" class="rk${1 + Math.floor(r() * 5)}"${lean}/>`)
      x += w + (r() < 0.15 ? 6 : 1)
    }
    shelf.push(`<rect x="240" y="${bottom}" width="200" height="8" class="rwk"/>`)
  }
  // A potted vine on top, its leaves trailing over the right side.
  shelf.push(`<path d="M388 114l4 -26h36l4 26z" class="rpo"/>`)
  const leaves = []
  for (let k = 0; k < 9; k++) {
    const lx = 420 + k * 3 + Math.round(r() * 8)
    const ly = 96 + k * 20
    leaves.push(`<ellipse cx="${lx}" cy="${ly}" rx="9" ry="5.5" transform="rotate(${Math.round(30 + r() * 50)} ${lx} ${ly})" class="${k % 2 ? 'rlf' : 'rl2'}"/>`)
  }
  shelf.push(`<path d="M424 92q20 40 8 90q-8 40 6 80" class="rlv" stroke-width="2" fill="none"/>${leaves.join('')}`)
  shelf.push(`<path d="M392 88q-14 -24 -2 -40M400 88q0 -30 16 -38M414 88q14 -20 30 -18" class="rlv" stroke-width="3.5" fill="none" stroke-linecap="round"/>`)
  out.push(shelf.join(''))

  // Floor lamp: unlit by day; at night a warm glow on the wall and a pool of light on the floor.
  // Floor lamp in the far left corner (away from the chat column): unlit by day; at night a soft warm
  // glow on the wall and a pool of light on the floor.
  out.push(`<g class="rlg"><circle cx="40" cy="190" r="150" fill="url(#rm-glow)"/><ellipse cx="40" cy="418" rx="120" ry="22" fill="url(#rm-glow)"/></g>`)
  out.push(`<ellipse cx="40" cy="406" rx="22" ry="5" class="rwk"/><path d="M38 404V184h4V404z" class="rwk"/><path d="M8 186l11 -44h42l11 44z" class="rlm"/><path d="M8 186h64" class="rbl" stroke-width="2"/>`)

  // A little framed fish picture.
  out.push(`<rect x="600" y="136" width="118" height="90" rx="4" class="rpi"/><rect x="600" y="136" width="118" height="90" rx="4" class="rfs" fill="none" stroke-width="7"/>`)
  out.push(`<path d="M630 181q26 -24 56 0q-30 24 -56 0zM686 181l18 -13v26z" class="rfi"/><circle cx="645" cy="177" r="2.6" fill="#2a2420"/>`)

  // Hanging plant from the ceiling, left of the window.
  out.push(`<path d="M1048 0L1066 150M1088 0L1070 150" class="rst" stroke-width="1.5"/><path d="M1040 148h60q-4 30 -30 30q-26 0 -30 -30z" class="rpo"/>`)
  const hang = []
  for (let k = 0; k < 8; k++) {
    const side = k % 2 ? 1 : -1
    const lx = 1070 + side * (18 + Math.round(r() * 14))
    const ly = 160 + k * 15
    hang.push(`<ellipse cx="${lx}" cy="${ly}" rx="8" ry="5" transform="rotate(${side * 60} ${lx} ${ly})" class="${k % 3 ? 'rlf' : 'rl2'}"/>`)
  }
  out.push(`<path d="M1052 160q-8 50 -2 110M1090 160q8 46 0 96" class="rlv" stroke-width="2" fill="none"/>${hang.join('')}`)

  // Window: sky (sunny or moonlit), panes, sill, curtains on a rod, and a cushioned window seat.
  out.push(`<rect x="1164" y="74" width="272" height="262" rx="6" class="rfr"/><rect x="1164" y="74" width="272" height="262" rx="6" class="rfs" fill="none" stroke-width="3"/>`)
  out.push(`<rect x="1180" y="90" width="240" height="230" fill="url(#rm-sky)"/>`)
  out.push(`<svg x="1180" y="90" width="240" height="230" viewBox="1180 90 240 230" overflow="hidden">`)
  const clouds = `<g class="cl"><ellipse cx="1240" cy="160" rx="34" ry="13" class="rcl"/><ellipse cx="1262" cy="150" rx="22" ry="14" class="rcl"/><ellipse cx="1360" cy="246" rx="26" ry="9" class="rcl" opacity=".85"/></g>`
  if (world === null) {
    out.push(`<g class="day">${clouds}`)
    out.push(`<path d="M1180 300q60 -30 120 -6q60 -26 120 -4v30h-240z" fill="#bfe0b0" opacity=".7" class="rhl"/></g>`)
    const stars = [[1212, 120], [1262, 172], [1334, 106], [1392, 200], [1242, 250], [1306, 232], [1374, 140]]
    out.push(`<g class="night"><circle cx="1362" cy="140" r="26" class="rcl"/><circle cx="1373" cy="132" r="22" fill="#0e1230" opacity=".9"/>`)
    out.push(stars.map(([x, sy], j) => `<circle class="tw" cx="${x}" cy="${sy}" r="${j % 3 === 0 ? 2.2 : 1.5}" fill="#fff8e0" style="animation-delay:-${j * 1.3}s"/>`).join(''))
    out.push(`<path d="M1180 300q60 -26 120 -6q60 -24 120 -4v30h-240z" fill="#141a3c" class="rhl"/></g>`)
  } else {
    // The world's window: what the weather leaves of the budget, after the drifting clouds, goes to its visitors.
    out.push(worldWindow(world, weather, WINDOW_BUDGET - 1 - (WEATHER_MOVES[weather] ?? 0), clouds, weatherDeck(weather)))
  }
  out.push(windowWeather(weather, rng(4421), { deck: world === null }))
  out.push('</svg>')
  out.push(`<path d="M1300 90v230M1180 205h240" class="rfs" stroke-width="10"/><path d="M1300 90v230M1180 205h240" class="rfk" stroke-width="7"/>`)
  out.push(`<rect x="1152" y="326" width="296" height="14" rx="4" class="rfr"/><rect x="1152" y="326" width="296" height="14" rx="4" class="rfs" fill="none" stroke-width="2"/>`)
  out.push(world === null ? `<path d="M1208 326l3 -18h20l3 18z" class="rpo"/><path d="M1221 308q-12 -10 -8 -22q6 6 8 22q2 -18 10 -24q2 12 -10 24" class="rlf"/>` : worldSill(world))
  out.push(`<path d="M1090 60h420" class="rks" stroke-width="5" stroke-linecap="round"/><circle cx="1088" cy="60" r="7" class="rkb"/><circle cx="1512" cy="60" r="7" class="rkb"/>`)
  const curtain = 'M1100 62h94q-8 90 -34 168q24 60 22 132h-88q-6 -150 6 -300z'
  const folds = 'M1122 70q-4 140 -2 290M1146 70q-8 90 -12 160q10 60 10 130M1172 70q-10 80 -22 150'
  // In the wind the curtains stir.
  const sway = weather === 'wind' ? ' class="wcu"' : ''
  out.push(`<g${sway}><path d="${curtain}" class="rcu"/><path d="${folds}" class="rcf" stroke-width="2.5" fill="none" opacity=".7"/><ellipse cx="1148" cy="232" rx="20" ry="6" class="rcr"/></g>`)
  out.push(`<g transform="matrix(-1 0 0 1 2600 0)"><g${sway}><path d="${curtain}" class="rcu"/><path d="${folds}" class="rcf" stroke-width="2.5" fill="none" opacity=".7"/><ellipse cx="1148" cy="232" rx="20" ry="6" class="rcr"/></g></g>`)
  out.push(`<ellipse cx="1300" cy="416" rx="140" ry="8" fill="#000" class="rsd"/><rect x="1168" y="356" width="264" height="58" rx="4" class="rwd"/><path d="M1168 372h264" class="rbl" stroke-width="2"/>`)
  out.push(`<rect x="1172" y="342" width="256" height="18" rx="9" class="rbe"/><path d="M1190 351h220" stroke="#fff" stroke-width="2" stroke-dasharray="3 7" opacity=".35"/>`)

  // Sunbeam or moonbeam through the window, with the window bars' shadow.
  out.push(`<path class="rbx" d="M1180 418H1420L1300 870H900Z" fill="url(#rm-beam)"/>`)
  out.push(`<g class="rbx"><path d="M1300 418L1100 870M1146 640H1356" stroke="#7a5a3a" stroke-width="10" stroke-opacity=".12"/></g>`)

  // Braided oval rug: braids at the rim, a calm middle under the chat.
  out.push(`<ellipse cx="800" cy="744" rx="440" ry="124" class="rr1"/><ellipse cx="800" cy="744" rx="424" ry="116" class="rr2" fill="none" stroke-width="12" stroke-dasharray="9 5"/>`)
  out.push(`<ellipse cx="800" cy="744" rx="380" ry="100" class="rr3" fill="none" stroke-width="9" stroke-dasharray="9 5"/><ellipse cx="800" cy="744" rx="340" ry="86" class="rr4"/>`)

  // Cat tree on the far left: base, sisal posts, a low landing and a cushioned top.
  const tree = []
  tree.push(`<ellipse cx="150" cy="548" rx="104" ry="16" fill="#000" class="rsd"/><ellipse cx="150" cy="540" rx="96" ry="16" class="rcs"/><ellipse cx="150" cy="534" rx="96" ry="16" class="rct"/>`)
  tree.push(`<rect x="114" y="336" width="30" height="200" class="rcr"/><rect x="184" y="440" width="26" height="96" class="rcr"/>`)
  const rope = []
  for (let yy = 344; yy < 530; yy += 7) rope.push(`M114 ${yy}h30`)
  for (let yy = 448; yy < 530; yy += 7) rope.push(`M184 ${yy}h26`)
  tree.push(`<path d="${rope.join('')}" class="rsi" stroke-width="2"/>`)
  tree.push(`<rect x="148" y="436" width="98" height="14" rx="6" class="rcs"/><rect x="148" y="430" width="98" height="12" rx="6" class="rct"/>`)
  tree.push(`<rect x="66" y="332" width="124" height="16" rx="7" class="rcs"/><rect x="66" y="324" width="124" height="14" rx="7" class="rct"/>`)
  tree.push(`<path d="M232 442v34" class="rst" stroke-width="1.5"/><circle cx="232" cy="482" r="7" class="rp1"/>`)
  out.push(tree.join(''))

  // Cat bed, bottom left: a soft round cushion with a rim.
  out.push(`<ellipse cx="300" cy="900" rx="92" ry="20" fill="#000" class="rsd"/><ellipse cx="300" cy="884" rx="84" ry="32" class="rbe"/><ellipse cx="300" cy="880" rx="62" ry="20" class="rbi"/>`)
  out.push(`<path d="M218 886q82 40 164 0" class="rlv" fill="none" stroke-width="2" opacity=".35"/>`)

  // Food and water bowls by the right wall.
  out.push(`<ellipse cx="1478" cy="534" rx="30" ry="9" fill="#000" class="rsd"/><path d="M1450 518h56l-6 16h-44z" class="rbw2"/><ellipse cx="1478" cy="518" rx="28" ry="6" class="rbw"/><ellipse cx="1478" cy="518" rx="20" ry="3.5" class="rkb"/>`)

  return { back: out.join(''), front: plantFront() }
}

/** The big leafy plant in the bottom right corner: leaves on stems that rise from the pot. It stands in the front
 * corner, nearer than any kitten, so it is painted over them (in the room and in the garden alike). */
function plantFront() {
  const plant = []
  for (const [lx, ly, a, k] of PLANT_LEAVES) {
    plant.push(`<path d="M1536 884Q${Math.round((1536 + lx) / 2)} ${Math.round((884 + ly) / 2 + 20)} ${lx} ${ly}" class="rlv" stroke-width="3" fill="none"/>`)
    plant.push(`<g transform="translate(${lx} ${ly}) rotate(${a})"><path d="M0 0c-22 -16 -18 -52 0 -64c18 12 22 48 0 64z" class="${k ? 'rlf' : 'rl2'}"/><path d="M0 -4V-58M0 -20l-9 -8M0 -34l9 -8M0 -46l-7 -6" class="rlv" stroke-width="1.6" fill="none"/></g>`)
  }
  plant.push(`<path d="M1484 880h104l-10 120h-84z" class="rpo"/><path d="M1478 874h116v18h-116z" class="rpk"/>`)
  return `<ellipse cx="1536" cy="1000" rx="80" ry="12" fill="#000" class="rsd"/>${plant.join('')}`
}

/** The garden (garden.js) in two layers, as room() gives the room: the garden behind the kittens, the plant over them.
 * The window's budget is the garden sky's: what the drifting clouds and the weather leave goes to twinkling stars. */
function gardenScene(weather, world) {
  const spare = WINDOW_BUDGET - 1 - (GARDEN_MOVES[weather] ?? 0)
  return { back: gardenBack(world, weather, spare), front: plantFront() }
}

const ROOM_DEFS = [
  '<pattern id="rm-pat" width="72" height="72" patternUnits="userSpaceOnUse"><circle cx="18" cy="18" r="2.4" class="rpt"/><path d="M54 50q3 -7 6 0q-3 7 -6 0z M52 56q-4 -3 0 -6" class="rpt"/></pattern>',
  '<linearGradient id="rm-ao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="rao" stop-opacity=".22"/><stop offset="1" class="rao" stop-opacity="0"/></linearGradient>',
  '<linearGradient id="rm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="rs1"/><stop offset="1" class="rs2"/></linearGradient>',
  '<linearGradient id="rm-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="rbm" stop-opacity=".9"/><stop offset="1" class="rbm" stop-opacity="0"/></linearGradient>',
  '<radialGradient id="rm-glow"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".26"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>',
].join('')

/** Shared rules: one loop for every per-kitten track, the legacy styles' leg and tail cycles, the room. */
const BASE_CSS = [
  `.mv{animation:${PERIOD}s linear infinite}`,
  `.fl,.pz,.bub,.zz{animation:${PERIOD}s step-end infinite}`,
  `.ym,.yr{animation:${PERIOD}s ease-out infinite}`,
  '.rbt{font:700 19px ui-rounded,system-ui,sans-serif}',
  '.ryl{fill:none;stroke-width:2.2px;stroke-linecap:round}',
  '.zf{fill:none;stroke-width:2.2px;stroke-linecap:round;stroke-linejoin:round;animation:zf 4.5s ease-in-out infinite}',
  '@keyframes zf{0%{transform:translate(0,0) scale(.6);opacity:0}30%{opacity:.85}100%{transform:translate(14px,-34px) scale(1.1);opacity:0}}',
  '.cl{animation:cloud 80s linear infinite alternate}',
  '@keyframes cloud{from{transform:translateX(-30px)}to{transform:translateX(60px)}}',
  '.tw{animation:twinkle 7s ease-in-out infinite alternate}',
  '@keyframes twinkle{from{opacity:.4}to{opacity:1}}',
  // Weather in the window: slow rain and snow, leaves blowing past, the curtains stirring.
  '.wrn{animation:wrn 2.6s linear infinite}@keyframes wrn{from{transform:translate(0,0)}to{transform:translate(-14px,230px)}}',
  '.wsn{animation:wsn 18s linear infinite}.wsm{animation:wsn 26s linear infinite}',
  '@keyframes wsn{from{transform:translate(0,0)}50%{transform:translate(8px,115px)}to{transform:translate(0,230px)}}',
  '.wlf{animation:wlf 7s ease-in-out infinite}',
  '@keyframes wlf{from{transform:translate(-30px,0) rotate(0deg)}to{transform:translate(270px,-40px) rotate(320deg)}}',
  '.wcu{transform-origin:1150px 62px;animation:wcu 6s ease-in-out infinite alternate}',
  '@keyframes wcu{from{transform:skewX(0deg)}to{transform:skewX(-2.5deg)}}',
].join('\n')

/** The shared leg, hop, tail and blink cycles that the inline (legacy) styles were drawn for. */
const LEGACY_CSS = [
  '.fn,.bb{animation:lf .34s ease-in-out infinite alternate}',
  '.fb,.bn{animation:lb .34s ease-in-out infinite alternate}',
  '@keyframes lf{from{transform:rotate(-34deg)}to{transform:rotate(30deg)}}',
  '@keyframes lb{from{transform:rotate(28deg)}to{transform:rotate(-32deg)}}',
  '.bob{animation:bob .17s ease-in-out infinite alternate}',
  '@keyframes bob{from{transform:translateY(0) rotate(1deg)}to{transform:translateY(-6px) rotate(-2.5deg)}}',
  '.tl{animation:tail 2.6s ease-in-out infinite alternate}',
  '.ts{animation-duration:3.4s}',
  '@keyframes tail{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}',
  '.bk{animation:blink 5.3s linear infinite}',
  '@keyframes blink{0%,95%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}',
  `.mo,.ey{animation:${PERIOD}s step-end infinite}`,
].join('\n')

/** What a style can draw, and how a plan pose maps onto it. */
function kitOf(st) {
  const has = new Set(st.poses ?? ['run', 'sit'])
  const drawing = p => {
    let q = p
    for (let k = 0; k < 8 && !has.has(q); k++) q = FALLBACK[q] ?? 'sit'
    return has.has(q) ? q : 'sit'
  }
  const draw = (d, coat) => (st.pose ? st.pose(d, coat) : st[d](coat))
  return { has, drawing, draw, legacyMeow: !has.has('meow') }
}

/** The seed of the shipped loop. Every seed gives a different, equally valid loop; preview/sweep.mjs
 * runs the planner over many seeds to see how robust a planner change is. */
export const SEED = 278165

/** Every plan, for previews: per kitten its segments and words, plus the ball's rolls. The scene
 * always uses SEED; another seed is only for previews and planner checks. */
export function scenePlan(seed = SEED) {
  // One plan for every style, measured for storybook (the shipped style and what FOOT describes).
  return makePlans(rng(seed), 36 * 1.3, 1.3)
}

/** The shipped plan, made once (the planner takes a moment and the plan never changes). */
let shipped = null
const plan = () => (shipped ??= scenePlan())

/** Where each kitten is at loop time t (seconds, any value: it wraps at PERIOD) in the shipped plan:
 * [{ x, y, l, f, p }]. Where a mood scene starts the kittens from, and where they walk back to. */
export function posesAt(t) {
  const at = ((t % PERIOD) + PERIOD) % PERIOD
  return plan().cats.map(c => {
    const s = c.segs.find(g => g.t0 <= at && at < g.t1) ?? c.segs[c.segs.length - 1]
    const f = (at - s.t0) / (s.t1 - s.t0 || 1)
    return { x: s.a.x + f * (s.b.x - s.a.x), y: s.a.y + f * (s.b.y - s.a.y), l: s.a.l + f * (s.b.l - s.a.l), f: s.f, p: s.p }
  })
}

// ---------------------------------------------------------------------------------------------------
// One-shot timelines: a kitten walking somewhere once (back home after a mood, or into a mood scene's
// places), as opposed to the looping plan. Storybook only (the mood poses exist there alone).

/** A step-end keyframes body over a timeline of T seconds, from [time, value] changes. */
function stepBodyT(changes, prop, T) {
  const kp = t => `${n(Math.max(0, Math.min(100, (t / T) * 100)))}%`
  const out = []
  for (const c of changes) {
    if (out.length && Math.abs(out[out.length - 1][0] - c[0]) < 0.001) out[out.length - 1] = c
    else if (!out.length || out[out.length - 1][1] !== c[1]) out.push(c)
  }
  const by = new Map()
  for (const [t, v] of out) by.set(v, [...(by.get(v) ?? []), kp(t)])
  return [...by].map(([v, ts]) => `${ts.join(',')}{${prop}:${v}}`).join('')
}

/**
 * One storybook kitten following steps [{ t, x, y, l, f, p, k?, o? }]: at time t it is at (x, y) lifted
 * l, facing f (1 right, -1 left), in pose p (until the next step), scaled k (1) and opaque o (1); place,
 * scale and opacity glide between steps, pose and facing switch. T: the timeline's length; delay: its
 * start (negative to join it part way). The plain markup is the last step (the still picture).
 * `cls` adds classes to the kitten's outer group. F: the scene's keyframes registry.
 */
export function timelineCat(i, steps, { T, F, delay = 0, coat = COATS[i], cls = '' }) {
  const st = STYLES.storybook
  const kp = t => `${n(Math.max(0, Math.min(100, (t / T) * 100)))}%`
  const at = q => `translate(${Math.round(q.x)}px,${Math.round(q.y - (q.l ?? 0))}px) scale(${short(depthScale(q.y) * (q.k ?? 1))})`
  const run = (name, timing) => ` style="animation:${name} ${n(T)}s ${timing} ${n(delay)}s 1 both"`
  const last = steps[steps.length - 1]
  const move = steps.map(q => `${kp(q.t)}{transform:${at(q)};opacity:${q.o ?? 1}}`).join('')
  const flip = stepBodyT(steps.map(q => [q.t, `scale(${q.f},1)`]), 'transform', T)
  const used = [...new Set(steps.map(q => q.p))]
  const out = [`<g class="k-${coat.key}${cls ? ` ${cls}` : ''}" style="--dl:-${n(i * 0.83)}s">`]
  out.push(`<g${run(F.name('tg', move), 'linear')} transform="translate(${Math.round(last.x)} ${Math.round(last.y - (last.l ?? 0))}) scale(${short(depthScale(last.y) * (last.k ?? 1))})" opacity="${last.o ?? 1}">`)
  out.push(`<ellipse rx="${n(st.shadow * st.scale)}" ry="${n(6 * st.scale)}" class="rsd"/>`)
  out.push(`<g${run(F.name('tf', flip), 'step-end')} transform="scale(${last.f} 1)"><g transform="scale(${st.scale})">`)
  for (const d of used) {
    const track = stepBodyT([[0, 0], ...steps.map(q => [q.t, q.p === d ? 1 : 0])], 'opacity', T)
    out.push(`<g${run(F.name('tq', track), 'step-end')} opacity="${last.p === d ? 1 : 0}">${st.pose(d)}</g>`)
  }
  out.push('</g></g></g></g>')
  return out.join('')
}

/** Steps for a walk from a to b starting at t0: down off a raised spot (a leap), a walk or a run on the
 * floor (run when far), up onto b if it is raised, then b's pose. Returns { steps, t } (t: arrival). */
export function walkSteps(a, b, t0 = 0) {
  const steps = []
  let t = t0
  let cur = { x: a.x, y: a.y, l: a.l ?? 0 }
  let f = a.f ?? 1
  const toward = (p, q) => (Math.abs(q.x - p.x) > 4 ? Math.sign(q.x - p.x) : f)
  const floorBy = (q, dir) => ({ x: Math.min(X_MAX, Math.max(X_MIN, q.x + 46 * dir)), y: Math.min(Y_MAX, Math.max(Y_MIN, q.y + 34)), l: 0 })
  if (cur.l > 1) {
    const down = floorBy(cur, toward(cur, b))
    f = toward(cur, down)
    steps.push({ t, ...cur, f, p: 'leap' })
    t += 0.55
    cur = down
  }
  const raised = (b.l ?? 0) > 1
  const end = raised ? floorBy(b, -toward(cur, b)) : { x: b.x, y: b.y, l: 0 }
  const dist = Math.hypot(end.x - cur.x, end.y - cur.y)
  if (dist > 3) {
    const ds = (depthScale(cur.y) + depthScale(end.y)) / 2
    const d = Math.min(4.2, Math.max(0.7, dist / (240 * ds)))
    f = toward(cur, end)
    steps.push({ t, ...cur, f, p: dist / d / ds > 120 ? 'run' : 'walk' })
    t += d
    cur = end
  }
  if (raised) {
    f = toward(cur, b)
    steps.push({ t, ...cur, f, p: 'leap' })
    t += 0.55
    cur = { x: b.x, y: b.y, l: b.l }
  }
  steps.push({ t, ...cur, f: b.f ?? f, p: b.p ?? 'sit' })
  return { steps, t }
}

/** The shared frame of a scene: opening tag, defs, the mode, palette, weather and loop rules, and the
 * room, or the garden when the world puts the kittens outside (world.js placeOf). For mood scenes
 * (scenes/moods.js), which add their own kittens and props. world: a step of world.js's year, or null
 * (the shipped window, and the same string as before worlds). */
export function sceneShell(mode = 'auto', weather = 'clear', st = STYLES.storybook, world = null) {
  const night = rules => (mode === 'light' || !rules ? '' : mode === 'dark' ? rules : `@media (prefers-color-scheme: dark){${rules}}`)
  const day = rules => (mode === 'dark' ? '' : rules)
  const pal = palCss()
  // A world's colours (sky, beam, hill, tree) take the weather's place: they mix the weather in themselves.
  const wx = world === null ? weatherCss(weather) : worldCss(world, weather, WEATHER_PAL[weather] ?? WEATHER_PAL.clear)
  const modeCss = mode === 'light' ? '.night{display:none}'
    : mode === 'dark' ? '.day{display:none}'
      : '.night{display:none}@media (prefers-color-scheme: dark){.night{display:inline}.day{display:none}}'
  // Weather rules after the palette's, each in its own mode, so they win where they apply.
  const css = [modeCss, day(pal.day), day(wx.day), night(pal.night + wx.night), BASE_CSS]
  if (world !== null) css.push(WORLD_CSS)
  const place = placeOf(world, weather)
  if (place === 'garden') {
    // The garden's own classes (none of the room's): its palette, the season's flowers, the wind's leaves.
    const g = palRules(GARDEN_PAL, GARDEN_LIGHTS)
    const flowers = gardenCss(world)
    css.push(day(g.day + flowers.day), night(g.night + flowers.night), GARDEN_CSS)
  }
  return {
    place,
    night,
    day,
    open: `<svg class="cp" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice">`,
    defs: `${ROOM_DEFS}${st.defs(COATS)}`,
    css: css.join('\n'),
    styleCss: typeof st.css === 'function' ? st.css(COATS, night, day) : st.css,
    room: place === 'garden' ? gardenScene(weather, world) : room(weather, world),
  }
}

/**
 * The whole scene. `mode`: 'auto' (follows the window via prefers-color-scheme; what the mod uses),
 * or 'light' / 'dark' to force one room (for previews). `style`: a key of STYLES, how the kittens are
 * drawn, 'storybook' by default; the plan, motion and room are the same for all.
 * Options:
 * - weather: one of WEATHERS, what shows through the window ('clear').
 * - startAt: seconds into the loop to begin at (the loop resumes where it would be, not from the start).
 * - world: a step of world.js's year (season, time of day, moon through the window), or null: the
 *   shipped window (SCENE in hooks/register.tsx is drawn with none).
 * The walk home from a mood is moods.js homeSvg, a scene of its own: never draw walkers on top of the
 * loop, which makes it heavier than the app lets move.
 */
export function catParadeSvg(mode = 'auto', style = 'storybook', { weather = 'clear', startAt = 0, world = null } = {}) {
  const st = STYLES[style]
  if (!st) throw new Error(`unknown kitten style: ${style}`)
  const kit = kitOf(st)
  const { cats, ball } = style === 'storybook' ? plan() : scenePlan()
  const F = frames()
  // Paint far cats first, by where each starts.
  const order = cats.map((c, i) => i).sort((a, b) => cats[a].segs[0].a.y - cats[b].segs[0].a.y)
  const shell = sceneShell(mode, weather, st, world)
  const { night, day } = shell

  const marks = order.map(i => {
    const c = cats[i]
    c.used = [...new Set(c.segs.map(s => kit.drawing(s.p)))]
    return catSvg(i, c, st, { ...kit, used: c.used }, F)
  })
  const yarn = ballSvg(ball, F)
  const legacy = kit.legacyMeow ? cats.map((c, i) => legacyMeowCss(i, c.segs, F)).join('') : ''
  const scene = shell.room

  // Joining the loop part way: every loop track starts startAt seconds in.
  const resume = startAt > 0 ? `.mv,.fl,.pz,.bub,.zz,.ym,.yr,.mo,.ey{animation-delay:-${n(startAt % PERIOD)}s}` : ''

  const css = [
    shell.css,
    st.poses ? '' : LEGACY_CSS,
    // The style's own rules come after the shared ones, so it can restyle the hop or add its own.
    shell.styleCss,
    legacy,
    resume,
    F.css(),
  ].join('\n')

  return [
    shell.open,
    `<defs>${shell.defs}</defs>`,
    `<style>${css}</style>`,
    scene.back,
    yarn,
    marks.join(''),
    scene.front,
    `</svg>`,
  ].join('')
}

/** One kitten in one drawing, unanimated, at the origin: for close-up previews. */
export function kittenSvg(style, coatIndex, drawingName) {
  const st = STYLES[style]
  const kit = kitOf(st)
  const coat = COATS[coatIndex]
  const d = kit.drawing(drawingName)
  let art = kit.draw(d, coat)
  if (drawingName === 'meow' && kit.legacyMeow) art = art.replaceAll('class="mo" opacity="0"', 'class="mo" opacity="1"').replace('class="ey" opacity="1"', 'class="ey" opacity="0"')
  return `<g class="cat${st.catClass ? ` ${st.catClass(coat)}` : ''}" style="--dl:-${coatIndex}s"><ellipse rx="${n(st.shadow * st.scale)}" ry="${n(6 * st.scale)}" class="rsd"/><g transform="scale(${st.scale})">${art}</g></g>`
}

/** Every pose name a plan can use, in a sensible order for a contact sheet. */
export const POSES = ['sit', 'meow', 'walk', 'run', 'loaf', 'sleep', 'groom', 'yawn', 'stretch', 'knead', 'belly', 'crouch', 'bat', 'leap', 'boop', 'back']
