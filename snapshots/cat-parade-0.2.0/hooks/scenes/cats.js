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
// To change: coats in COATS, room colours in PAL (how dark the night room is: NIGHT_DIM), room shapes in
// room(), the cast in CAST, the places in SPOTS, liveliness in ODDS, LIKES, MEOW, CAP, GAIT, the
// featured moments in SCRIPT, the loop length in PERIOD, a kitten's look in kittens/<style>.js, a new
// style in kittens/index.js. Room colour classes all start with r (rwa, rsd...): styles must not use those.
// Every SVG id has a hyphen (the desktop app drops ids that clash with web names). Each style's scene
// must stay under 131,072 characters (tests/cat-parade.test.tsx checks every style in every mode).
// Previews: preview/index.html (the room, a time scrubber and an action list), preview/kittens.html
// (every coat in every pose), preview/compare.html (all styles side by side).

import { blend, n, rng } from './kittens/common.js'
import { STYLES } from './kittens/index.js'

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
const depthScale = y => 0.55 + (0.6 * (y - Y_MIN)) / (Y_MAX - Y_MIN)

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
  [126, 'boop', [1, 4]],
  [146, 'zoomies', [0]],
  [158, 'boop', [5, 6]],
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
/** Floor speed in room units per second at depth scale 1 (scaled by depth, so far kittens go slower on screen). */
const GAIT = { walk: 56, run: 215, zoom: 330 }

/** Special places. `l` is the lift above the floor point (x, y); `via` is the way up from the floor,
 * first a floor point, then any landing in between. */
const SPOTS = {
  tree: { x: 128, y: 532, l: 200, via: [{ x: 240, y: 548, l: 0 }, { x: 196, y: 532, l: 96 }] },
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

// ---------------------------------------------------------------------------------------------------
// Plans.

function makePlans(r, reach) {
  const moves = []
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

  const busy = (t0, t1) => moves.filter(([a, b]) => a < t1 && b > t0)
  function push(c, p, d, to = null, w = null) {
    const a = { x: c.x, y: c.y, l: c.l }
    const b = to ? { x: to.x, y: to.y, l: to.l ?? 0 } : a
    if (to && Math.abs(b.x - a.x) > 4) c.face = b.x > a.x ? 1 : -1
    c.segs.push({ p, t0: c.t, t1: c.t + d, a, b, f: c.face, w })
    if (MOVING.has(p)) moves.push([c.t, c.t + d])
    c.t += d
    Object.assign(c, b)
  }
  /** Stay put until `until`: stretch the current still pose, or sit. Waits under 0.1 s are skipped, so
   * no segment is shorter than the keyframe percentages can tell apart (0.01% of PERIOD is 0.024 s). */
  function rest(c, until, p) {
    if (until <= c.t + 0.1) return
    const last = c.segs[c.segs.length - 1]
    if (last && !MOVING.has(last.p) && last.w === null && (!p || p === last.p)) {
      last.t1 = until
      c.t = until
    } else push(c, p ?? 'sit', until - c.t)
  }
  /** Wait (resting) until fewer than CAP others travel during the next d seconds. */
  function waitCap(c, d, force) {
    for (let k = 0; k < 40 && !force; k++) {
      const others = busy(c.t, c.t + d)
      if (others.length < CAP) return
      rest(c, Math.min(...others.map(m => m[1])) + 0.05)
    }
  }
  function go(c, to, gait = 'walk', force = false) {
    const dist = Math.hypot(to.x - c.x, to.y - c.y)
    if (dist < 3 && Math.abs((to.l ?? 0) - c.l) < 1) return
    const speed = GAIT[gait] * (depthScale(c.y) + depthScale(to.y)) / 2
    const d = Math.max(0.5, dist / speed)
    waitCap(c, d, force)
    push(c, gait === 'zoom' ? 'run' : gait, d, to)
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
    if (spot.via) for (const v of [...spot.via].reverse()) leap(c, v, force)
    freeAt[name] = c.t
    if (!spot.via && step) go(c, pick('near', c), 'walk', force)
  }
  function enter(c, name, gait, force) {
    const spot = SPOTS[name]
    leave(c, force)
    owner[name] = c.i
    if (spot.via) {
      go(c, spot.via[0], gait, force)
      rest(c, freeAt[name] ?? 0)
      for (const v of spot.via.slice(1)) leap(c, v, force)
      leap(c, spot, force)
    } else {
      rest(c, (freeAt[name] ?? 0) - 2)
      go(c, spot, gait, force)
    }
    c.at = name
  }
  /** A spot is free, and someone's CAST home only early in the loop, so its owner can get back. */
  const canTake = (name, c) => {
    const spot = SPOTS[name]
    const door = spot.via ? spot.via[0] : spot
    return owner[name] === undefined && Math.hypot(door.x - c.x, door.y - c.y) < 650 &&
      (home0[name] === undefined || home0[name] === c.i || c.t < PERIOD - 85)
  }
  const gaitFor = (c, to) => (Math.hypot(to.x - c.x, to.y - c.y) > 700 && r() < 0.3 ? 'run' : 'walk')
  function goFloor(c, to, gait, force) {
    leave(c, force)
    go(c, to, gait ?? gaitFor(c, to), force)
  }

  /** A free floor point: not under the cat tree, the bed, the plant or the message box at the foot.
   * zone 'side' keeps to the sides; 'near' stays within reach of `from`. */
  function pick(zone, from) {
    for (let k = 0; k < 200; k++) {
      const side = zone === 'side' ? (from ? from.x < 800 : r() < 0.5) ? LEFT : RIGHT : null
      // On its own side already: stay within a short stroll.
      if (side && from && zone === 'side' && from.y > 0 && (from.x < LEFT[1] || from.x > RIGHT[0]) && k < 150) {
        const x = from.x + (r() - 0.5) * 520
        const y = from.y + (r() - 0.5) * 360
        if (x < side[0] || x > side[1] || y < Y_MIN || y > Y_MAX || Math.hypot(x - from.x, y - from.y) < 100) continue
        if (x < 280 && y < 590) continue
        if (Math.abs(x - 300) < 120 && y > 815) continue
        if (x > 1430 && y > 770) continue
        if (cats.some(o => Math.hypot(o.x - x, o.y - y) < 110) || Math.hypot(ball.x - x, ball.y - y) < 90) continue
        return { x, y, l: 0 }
      }
      const x = side ? side[0] + r() * (side[1] - side[0]) : X_MIN + r() * (X_MAX - X_MIN)
      const y = Y_MIN + r() * (Y_MAX - Y_MIN)
      if (x < 280 && y < 590) continue
      if (Math.abs(x - 300) < 120 && y > 815) continue
      if (x > 1430 && y > 770) continue
      if (x > 440 && x < 1160 && y > 850) continue
      // Keep a little room around the other kittens and the ball.
      if (k < 150 && (cats.some(o => Math.hypot(o.x - x, o.y - y) < 110) || Math.hypot(ball.x - x, ball.y - y) < 90)) continue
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
  const ACTS = {
    sit(c) { if (r() < 0.3) goFloor(c, pick(restZone(), c)); sit(c); return true },
    loaf(c) { if (r() < 0.4) goFloor(c, pick(restZone(), c)); push(c, 'loaf', between(6, 12)); return true },
    sleep(c) {
      if (r() < 0.4) goFloor(c, pick('side', c))
      push(c, 'loaf', between(1.5, 3))
      push(c, 'sleep', between(12, 22))
      wake(c)
      return true
    },
    groom(c) { if (r() < 0.2) goFloor(c, pick(restZone(), c)); push(c, 'groom', between(4, 7)); push(c, 'sit', 1); return true },
    window(c) { if (!canTake('window', c)) return false; enter(c, 'window'); push(c, 'back', between(8, 14)); leave(c, false, true); return true },
    perch(c) {
      if (!canTake('tree', c)) return false
      enter(c, 'tree')
      if (r() < 0.5) { push(c, 'sleep', between(10, 18)); wake(c) } else push(c, 'loaf', between(8, 14))
      leave(c, false, true)
      return true
    },
    sun(c) {
      if (!canTake('sun', c)) return false
      enter(c, 'sun')
      if (r() < 0.5) { push(c, 'sleep', between(10, 16)); wake(c) } else push(c, 'loaf', between(8, 14))
      leave(c, false, true)
      return true
    },
    bed(c) {
      if (!canTake('bed', c)) return false
      enter(c, 'bed')
      push(c, 'knead', between(3, 4.5))
      push(c, 'sleep', between(14, 22))
      wake(c)
      leave(c, false, true)
      return true
    },
    knead(c) {
      push(c, 'knead', between(4, 6))
      push(c, 'loaf', between(4, 8))
      return true
    },
    belly(c) { push(c, 'belly', between(3, 5)); push(c, 'sit', 1.2); return true },
    stretch(c) { push(c, 'stretch', between(2, 2.8)); if (r() < 0.5) push(c, 'yawn', 1.8); push(c, 'sit', 1); return true },
    hunt(c) {
      goFloor(c, pick('side', c))
      const dir = c.x < 800 ? 1 : -1
      const to = { x: c.x + dir * between(110, 170), y: Math.min(Y_MAX, Math.max(Y_MIN, c.y + between(-40, 40))), l: 0 }
      face(c, to.x)
      push(c, 'crouch', between(1.8, 2.8))
      leap(c, to)
      push(c, 'sit', 1.2)
      if (r() < 0.4) push(c, 'groom', 3)
      return true
    },
    yarn(c) {
      if (ball.free > c.t + 2) return false
      const atHome = Math.hypot(ball.x - BALL.x, ball.y - BALL.y) < 1
      if (c.t > PERIOD - 70 && atHome) return false
      // Come at it from the side that leaves the ball room to roll.
      const side = ball.x > 1330 ? 1 : -1
      goFloor(c, { x: ball.x + side * off(ball.y), y: ball.y, l: 0 })
      rest(c, ball.free)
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
        if (q.x < 1180 || q.x > X_MAX || q.y < Y_MIN + 60 || q.y > Y_MAX || (q.x > 1430 && q.y > 770)) continue
        to = q
      }
      to = to ?? { x: BALL.x, y: BALL.y }
      const roll = { t0: c.t + 0.35, t1: c.t + 1.65, a: { x: ball.x, y: ball.y }, b: { x: to.x, y: to.y } }
      ball.rolls.push(roll)
      Object.assign(ball, to)
      push(c, 'bat', 0.9)
      push(c, 'sit', 0.8)
      const s2 = c.x < ball.x ? -1 : 1
      go(c, { x: ball.x + s2 * off(ball.y) * 1.2, y: ball.y, l: 0 }, 'run')
      face(c, ball.x)
      if (r() < 0.5) { push(c, 'crouch', 0.8); push(c, 'bat', 1.2) } else push(c, 'belly', between(2.5, 4))
      push(c, 'sit', 1)
      ball.free = c.t
      return true
    },
    boop(c, p) {
      p = p ?? cats.find(o => o !== c && !o.done && !o.event && o.t >= c.t && o.t < c.t + 10 && o.t < o.homeAt - 12)
      if (!p) return false
      rest(c, p.t)
      const m = pick('side', { x: (c.x + p.x) / 2, y: 0 })
      const gap = off(m.y)
      const [lft, rgt] = c.x < p.x ? [c, p] : [p, c]
      goFloor(lft, { x: m.x - gap, y: m.y, l: 0 })
      goFloor(rgt, { x: m.x + gap, y: m.y, l: 0 })
      const meet = Math.max(lft.t, rgt.t)
      rest(lft, meet)
      rest(rgt, meet)
      lft.face = 1
      rgt.face = -1
      push(lft, 'boop', 2.6)
      push(rgt, 'boop', 2.6)
      sit(lft)
      push(rgt, 'loaf', between(3, 6))
      return true
    },
    chase(c, p) {
      if (!p) return false
      // Both stroll to the runner's side first, so the running stays at the edge.
      toSide(p)
      const band = p.x < 800 ? LEFT : RIGHT
      const dir = c.x < p.x ? -1 : 1
      goFloor(c, { x: Math.min(band[1], Math.max(band[0], p.x + dir * between(150, 220))), y: Math.min(Y_MAX, Math.max(Y_MIN, p.y + between(-40, 40))), l: 0 }, 'walk')
      const s = Math.max(c.t, p.t)
      rest(c, s)
      rest(p, s)
      face(c, p.x)
      push(c, 'crouch', 1.4)
      rest(p, c.t)
      const w1 = pick('side', p)
      let w2 = pick('side', w1)
      for (let k = 0; k < 20 && Math.hypot(w2.x - w1.x, w2.y - w1.y) < 220; k++) w2 = pick('side', w1)
      const start = { x: p.x, y: p.y, l: 0 }
      go(p, w1, 'run', true)
      go(p, w2, 'run', true)
      // The chaser stops nose to nose with the runner, on the side it came from.
      let sx = Math.sign(w1.x - w2.x) || 1
      if (w2.x + sx * 2 * off(w2.y) < X_MIN || w2.x + sx * 2 * off(w2.y) > X_MAX) sx = -sx
      go(c, start, 'run', true)
      go(c, w1, 'run', true)
      go(c, { x: w2.x + sx * 2 * off(w2.y), y: w2.y, l: 0 }, 'run', true)
      const meet = Math.max(c.t, p.t)
      rest(c, meet)
      rest(p, meet)
      face(c, p.x)
      face(p, c.x)
      push(c, 'boop', 2.2)
      push(p, 'boop', 2.2)
      push(c, 'sit', 1)
      push(p, 'groom', 3)
      return true
    },
    zoomies(c) {
      toSide(c)
      for (let k = 0; k < 2; k++) go(c, pick('side', c), 'zoom', true)
      push(c, 'sit', 1.5)
      push(c, 'loaf', between(4, 8))
      return true
    },
  }

  /** Back to the CAST spot and pose by PERIOD, running if a walk would not make it. */
  function home(c) {
    const cast = c.cast
    // Calico, whose home is beside the ball, brings a stray ball home first.
    if (c.i === 6 && Math.hypot(ball.x - BALL.x, ball.y - BALL.y) > 1) {
      rest(c, ball.free)
      ACTS.yarn(c)
    }
    const spot = typeof cast.at === 'string' ? SPOTS[cast.at] : cast.at
    const target = spot.via ? spot.via[0] : spot
    const far = Math.hypot(target.x - c.x, target.y - c.y) / (GAIT.walk * depthScale(Math.min(c.y, target.y)))
    const gait = c.t + far + 6 > PERIOD - 2 ? 'run' : 'walk'
    // Keep to the travel cap unless time is short.
    const force = c.t + far + 25 > PERIOD
    c.acts.push([c.t, 'home'])
    if (typeof cast.at === 'string') {
      if (c.at !== cast.at) enter(c, cast.at, gait, force)
    } else goFloor(c, { ...spot, l: 0 }, gait, force)
    c.face = cast.face
    const first = c.segs[0]
    if (c.t > PERIOD - 0.5) throw new Error(`kitten ${c.i} cannot get home in time: ${c.segs.slice(-8).map(s => `${s.p}@${s.t0.toFixed(1)}`).join(" ")}`)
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

  const events = SCRIPT.map(([t, act, who]) => ({ t, act, who, done: false }))
  for (const e of events) for (const k of e.who) cats[k].homeAt = Math.max(cats[k].homeAt, e.t + 30)
  const names = Object.keys(ODDS)
  for (let guard = 0; guard < 3000; guard++) {
    const free = cats.filter(c => !c.done)
    if (!free.length) break
    const c = free.reduce((a, b) => (b.t < a.t ? b : a))
    c.event = events.find(e => !e.done && e.who.includes(c.i))
    const e = c.event
    // A featured moment is due: every kitten in it is free by now (c is the earliest), so start it.
    if (e && c.t >= e.t - 0.01) {
      e.done = true
      const [lead, partner] = e.who.map(k => cats[k])
      const t0 = lead.t
      if (ACTS[e.act](lead, partner)) lead.acts.push([t0, `${e.act}*`])
      continue
    }
    // A featured moment soon: wait for it, or do something short where it is.
    if (e && e.t - c.t < 9) { rest(c, e.t); continue }
    if (c.t >= c.homeAt) { home(c); continue }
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
      const t0 = c.t
      ok = ACTS[name](c)
      if (ok) c.acts.push([t0, name])
    }
    if (!ok) sit(c)
  }

  // Close the ball's loop: a whole number of turns, so the wrap does not snap its pattern.
  let turn = 0
  for (const roll of ball.rolls) {
    turn += (Math.hypot(roll.b.x - roll.a.x, roll.b.y - roll.a.y) / BALL.r) * (180 / Math.PI) * Math.sign(roll.b.x - roll.a.x || 1)
    roll.rot = turn
  }
  if (ball.rolls.length) {
    const last = ball.rolls[ball.rolls.length - 1]
    last.rot = Math.round(last.rot / 360) * 360
    if (Math.hypot(ball.x - BALL.x, ball.y - BALL.y) > 1) throw new Error('the yarn ball did not get home')
  }
  return { cats, ball }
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
function frames() {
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

function palCss() {
  const day = []
  const dark = []
  for (const [cls, [prop, d, nt]] of Object.entries({ ...PAL, ...PAL_OPACITY })) {
    day.push(`.${cls}{${prop}:${d}}`)
    const lit = typeof nt !== 'string' || NIGHT_LIGHTS.has(cls) ? nt : blend(nt, NIGHT_INK, NIGHT_DIM)
    dark.push(`.${cls}{${prop}:${lit}}`)
  }
  return { day: day.join(''), night: dark.join('') }
}

function room() {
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
  out.push(`<g class="day"><g class="cl"><ellipse cx="1240" cy="160" rx="34" ry="13" class="rcl"/><ellipse cx="1262" cy="150" rx="22" ry="14" class="rcl"/><ellipse cx="1360" cy="246" rx="26" ry="9" class="rcl" opacity=".85"/></g>`)
  out.push(`<path d="M1180 300q60 -30 120 -6q60 -26 120 -4v30h-240z" fill="#bfe0b0" opacity=".7"/></g>`)
  const stars = [[1212, 120], [1262, 172], [1334, 106], [1392, 200], [1242, 250], [1306, 232], [1374, 140]]
  out.push(`<g class="night"><circle cx="1362" cy="140" r="26" class="rcl"/><circle cx="1373" cy="132" r="22" fill="#0e1230" opacity=".9"/>`)
  out.push(stars.map(([x, sy], j) => `<circle class="tw" cx="${x}" cy="${sy}" r="${j % 3 === 0 ? 2.2 : 1.5}" fill="#fff8e0" style="animation-delay:-${j * 1.3}s"/>`).join(''))
  out.push(`<path d="M1180 300q60 -26 120 -6q60 -24 120 -4v30h-240z" fill="#141a3c"/></g></svg>`)
  out.push(`<path d="M1300 90v230M1180 205h240" class="rfs" stroke-width="10"/><path d="M1300 90v230M1180 205h240" class="rfk" stroke-width="7"/>`)
  out.push(`<rect x="1152" y="326" width="296" height="14" rx="4" class="rfr"/><rect x="1152" y="326" width="296" height="14" rx="4" class="rfs" fill="none" stroke-width="2"/>`)
  out.push(`<path d="M1208 326l3 -18h20l3 18z" class="rpo"/><path d="M1221 308q-12 -10 -8 -22q6 6 8 22q2 -18 10 -24q2 12 -10 24" class="rlf"/>`)
  out.push(`<path d="M1090 60h420" class="rks" stroke-width="5" stroke-linecap="round"/><circle cx="1088" cy="60" r="7" class="rkb"/><circle cx="1512" cy="60" r="7" class="rkb"/>`)
  const curtain = 'M1100 62h94q-8 90 -34 168q24 60 22 132h-88q-6 -150 6 -300z'
  const folds = 'M1122 70q-4 140 -2 290M1146 70q-8 90 -12 160q10 60 10 130M1172 70q-10 80 -22 150'
  out.push(`<g><path d="${curtain}" class="rcu"/><path d="${folds}" class="rcf" stroke-width="2.5" fill="none" opacity=".7"/><ellipse cx="1148" cy="232" rx="20" ry="6" class="rcr"/></g>`)
  out.push(`<g transform="matrix(-1 0 0 1 2600 0)"><path d="${curtain}" class="rcu"/><path d="${folds}" class="rcf" stroke-width="2.5" fill="none" opacity=".7"/><ellipse cx="1148" cy="232" rx="20" ry="6" class="rcr"/></g>`)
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

  // Big leafy plant in the bottom right corner: leaves on stems that rise from the pot.
  const plant = []
  for (const [lx, ly, a, k] of [[1456, 826, -68, 1], [1474, 752, -38, 0], [1510, 694, -14, 1], [1562, 688, 12, 0], [1598, 744, 40, 1], [1580, 812, 28, 0]]) {
    plant.push(`<path d="M1536 884Q${Math.round((1536 + lx) / 2)} ${Math.round((884 + ly) / 2 + 20)} ${lx} ${ly}" class="rlv" stroke-width="3" fill="none"/>`)
    plant.push(`<g transform="translate(${lx} ${ly}) rotate(${a})"><path d="M0 0c-22 -16 -18 -52 0 -64c18 12 22 48 0 64z" class="${k ? 'rlf' : 'rl2'}"/><path d="M0 -4V-58M0 -20l-9 -8M0 -34l9 -8M0 -46l-7 -6" class="rlv" stroke-width="1.6" fill="none"/></g>`)
  }
  plant.push(`<path d="M1484 880h104l-10 120h-84z" class="rpo"/><path d="M1478 874h116v18h-116z" class="rpk"/>`)
  out.push(`<ellipse cx="1536" cy="1000" rx="80" ry="12" fill="#000" class="rsd"/>${plant.join('')}`)
  return out.join('')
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

/** Every plan, for previews: per kitten its segments and words, plus the ball's rolls. */
export function scenePlan(style = 'storybook') {
  const st = STYLES[style]
  return makePlans(rng(20261127), (st.reach ?? 30) * st.scale)
}

/**
 * The whole scene. `mode`: 'auto' (follows the window via prefers-color-scheme; what the mod uses),
 * or 'light' / 'dark' to force one room (for previews). `style`: a key of STYLES, how the kittens are
 * drawn, 'storybook' by default; the plan, motion and room are the same for all.
 */
export function catParadeSvg(mode = 'auto', style = 'storybook') {
  const st = STYLES[style]
  if (!st) throw new Error(`unknown kitten style: ${style}`)
  const kit = kitOf(st)
  const { cats, ball } = scenePlan(style)
  const F = frames()
  // Paint far cats first, by where each starts.
  const order = cats.map((c, i) => i).sort((a, b) => cats[a].segs[0].a.y - cats[b].segs[0].a.y)

  const night = rules => (mode === 'light' || !rules ? '' : mode === 'dark' ? rules : `@media (prefers-color-scheme: dark){${rules}}`)
  const day = rules => (mode === 'dark' ? '' : rules)
  const pal = palCss()
  const modeCss = mode === 'light' ? '.night{display:none}'
    : mode === 'dark' ? '.day{display:none}'
      : '.night{display:none}@media (prefers-color-scheme: dark){.night{display:inline}.day{display:none}}'

  const marks = order.map(i => {
    const c = cats[i]
    c.used = [...new Set(c.segs.map(s => kit.drawing(s.p)))]
    return catSvg(i, c, st, { ...kit, used: c.used }, F)
  })
  const yarn = ballSvg(ball, F)
  const legacy = kit.legacyMeow ? cats.map((c, i) => legacyMeowCss(i, c.segs, F)).join('') : ''
  const styleCss = typeof st.css === 'function' ? st.css(COATS, night, day) : st.css

  const css = [
    modeCss,
    day(pal.day),
    night(pal.night),
    BASE_CSS,
    st.poses ? '' : LEGACY_CSS,
    // The style's own rules come after the shared ones, so it can restyle the hop or add its own.
    styleCss,
    legacy,
    F.css(),
  ].join('\n')

  return [
    `<svg class="cp" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice">`,
    `<defs>${ROOM_DEFS}${st.defs(COATS)}</defs>`,
    `<style>${css}</style>`,
    room(),
    yarn,
    marks.join(''),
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
