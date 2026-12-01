// Mood scenes: what the kittens do when you send a message, while Claude thinks and while it answers, and
// when you merge, commit, push or deploy. Each mood is its own SVG over the same room (and weather, and world
// step through the window: world.js), or over the garden when the world has the kittens out (garden.js: the same
// places, so every mood's layout holds there too);
// scenes/director.js decides which one is on (hooks/register.tsx keeps it in the session's state) and the
// backdrop draws it in place of the everyday scene.
//
// - listen: you sent a message. Every kitten stands up where it is, ears pricked, turned toward the prompt.
// - think: Claude is thinking. They gather in a ring by the window, each turns round on the spot and
//   sits to pray; the room dims, candles light one by one, light rises from every head and gathers in
//   a glowing sphere of knowledge above them. A storm blows up: each kitten wears a cloak of its own colour and
//   holds a magic weapon of its own (CLOAKS, WEAPONS, stormProps), gusts and papers blow through the room (GUSTS,
//   PAPERS), the cloaks flutter, and the sphere grows GROW_TO times bigger and brighter over GROW seconds, then
//   throbs slowly as if about to burst (never fast: a flashing scene is held still by the app).
// - reply: Claude is answering. Each pulls out a little laptop at the sides of the room and types away,
//   code glyphs floating up.
// - merge: they huddle and shrink into one big patchwork kitten (every coat's marks on one cat).
// - commit: they gather round a box; it is closed, taped and stamped with a paw seal.
// - push: in a line, each pushes the one ahead, and the front one pushes the box along.
// - deploy: ginger climbs into a cardboard rocket ("SHIP IT"), three lights count down, it lifts off
//   and the others wave it away.
// - nap: you sent "cat:sleep". Each walks to a spot at the side of the room, yawns, loafs and curls up asleep, one
//   after another; the lights go down a little and z's drift up from every kitten. How long it lasts is the
//   director's (director.js NAP).
// - wake: the nap is over. Each stretches, yawns and sits up where it lies (no walking); the dimness fades away.
// - fly, ghost, stroll: the magic moments (MAGIC_PLANS, below): one kitten does a trick while the others watch.
//   The director plays one now and then while the room is quiet (director.js MAGIC, magicPlan).
//
// How a scene is timed: it starts where the kittens were (`from`: [{ x, y, l, f, p }] per kitten, the
// everyday loop's moment from cats.js posesAt, or where the last mood left them) and each walks to its
// place (walkSteps); the choreography starts once all have arrived (E). Everything is one-shot keyframes
// from that start, held at the end (`both` fill), plus gentle loops (candles, the sphere, typing paws).
// `elapsed` joins a scene part way (every one-shot delay shifted back), so redrawing it later (the
// world moved on) does not start it over. The plain markup is each scene's end state: the still picture.
//
// Rituals happen at the sides of the room, inside CLEAR (the ring, the merge and the rocket right of the chat
// column, the box and the push line left of it; the storm's gusts and papers, and the swollen sphere's outer glow, are
// the deliberate exceptions: they blow and spread across the whole room): what is behind the chat column is blurred by its frosted glass,
// what is left of x ~285 is under the sidebar, the corner plant hides what is behind its leaves (the front right
// of the floor), and a bright sphere behind the text would hurt reading. moodExtents says what each mood leaves in
// view; the tests hold it inside CLEAR and off LEAF_DOTS. REACH (how far each pose reaches) was measured on the
// drawings: remeasure it after changing a mood pose.
//
// To change: places in SEATS and the stage points (RING, MERGE_AT, BOX_AT, LINE, ROCKET_AT) and the bands they
// keep to (CLEAR), timings in the plan of each mood in PLANS (nap's spots in SEATS.nap, how dark in NAP_DIM; the magic
// moments in MAGIC_PLANS, their spots in MAGIC_AT), the
// props' look in the *Svg helpers and MOOD_CSS
// (colours per mode in PROP_PAL), how dark the room goes while thinking in DIM, the storm in stormProps() and its
// tables (CLOAKS, CLOAK_FRONT, CLOAK_BACK, WEAPONS, PAPERS, GUSTS), the sphere's growth in GROW and GROW_TO. How long a scene stays before
// the next may replace it is the director's (director.js HOLD; a ritual's own length comes from moodTiming).
// The kitten poses (alert, pray, type, push, cheer, big) are in kittens/storybook.js (MOOD_DEFS). Classes here
// start with m and are three letters (cats.js uses mv and mo, so never two).
import { n } from './kittens/common.js'
import { moodCss, moodDefs, whimsyCss, whimsyDefs } from './kittens/storybook.js'
import { COATS, depthScale, frames, PLANT_LEAVES, posesAt, sceneShell, STYLES, timelineCat, walkSteps } from './cats.js'

export const MOODS = ['listen', 'think', 'reply', 'merge', 'commit', 'push', 'deploy', 'nap', 'wake', 'fly', 'ghost', 'stroll']
/** How dark the room goes while the kittens nap: [light window, dark window] (softer than praying). */
const NAP_DIM = [0.16, 0.24]
/** How dark the room goes while the kittens pray: [light window, dark window] overlay opacity. */
const DIM = [0.36, 0.48]

/**
 * Where the app leaves the room in view, as x ranges of the 1600-wide scene. From the user's desktop window
 * (2026-11-27 screenshot during a prayer): the scene is drawn at 1.614x (fitted from two candles 83 apart and the
 * sphere), and the chat column's frosted glass ends at x ~1180-1187 (where the picture turns sharp), so the right band
 * starts at 1195. The left band is inferred, not measured (the screenshot showed nothing left of the chat text):
 * the column centred in the main area puts its glass at x ~690 and the sidebar over x < ~285. A mood keeps its kittens
 * and props inside these bands and off the corner plant's leaves (LEAF_DOTS; it is painted over everything), checked
 * by moodExtents in the tests. The everyday loop may wander behind the glass: that is its quiet middle. Listening and
 * waking are the exceptions: the kittens stand up (or wake) wherever they are.
 */
export const CLEAR = [[290, 685], [1195, 1485]]

const ink = (x, y) => ({ x, y, l: 0 })
const RING = { x: 1325, y: 680, rx: 96, ry: 70 }
const SPHERE = { x: RING.x, y: 468 }
/** The sphere grows to GROW_TO times its size over GROW seconds, then throbs slowly. */
const GROW = 40
const GROW_TO = 1.9
const MERGE_AT = ink(1310, 774)
const BOX_AT = ink(487, 728)
// The push line runs diagonally into the room: its back (the nearest kitten) at x0, y0, each next one dx, dy on,
// then the whole line moves `slide` further along, box and all. Straight across it would not fit a band.
const LINE = { x0: 325, y0: 880, dx: 26, dy: -38, slide: 90 }
const ROCKET_AT = ink(1335, 780)
const SEATS = {
  reply: [[370, 600, 1], [340, 722, 1], [512, 676, 1], [522, 822, 1], [1290, 590, -1], [1450, 655, -1], [1300, 770, -1]],
  // Round the box, a little tighter than they stand in the loop.
  commit: [[-164, 706], [-100, 673], [0, 660], [100, 673], [164, 706], [-143, 770], [143, 770]].map(([dx, y]) => [BOX_AT.x + Math.round(dx * 0.95), y]),
  // Round the rocket, clear of its body and of the plant's leaves (the front right is the plant's).
  deploy: [[1238, 640], [1440, 632], [1245, 752], [1255, 885], [1290, 588], [1340, 905]],
  // Curled up on the floor at the sides of the room, a body length apart, clear of the glass and the plant.
  nap: [[385, 625, 1], [575, 690, -1], [430, 790, 1], [610, 875, -1], [1290, 610, -1], [1410, 560, -1], [1300, 825, 1]],
}

/** Match kittens to places so paths cross little: repeatedly the nearest free pair. */
function assign(from, seats) {
  const pairs = []
  for (let i = 0; i < from.length; i++) for (let k = 0; k < seats.length; k++) pairs.push([Math.hypot(from[i].x - seats[k].x, from[i].y - seats[k].y), i, k])
  pairs.sort((a, b) => a[0] - b[0])
  const of = new Array(from.length).fill(-1)
  const taken = new Set()
  for (const [, i, k] of pairs) if (of[i] < 0 && !taken.has(k)) { of[i] = k; taken.add(k) }
  return of
}

/** Walk each kitten to its seat (pose on arrival), returning per-kitten steps and when all have arrived. */
function walkIn(from, seats, pose) {
  const of = assign(from, seats)
  const steps = from.map((a, i) => {
    const s = seats[of[i]]
    return walkSteps(a, { x: s.x, y: s.y, l: 0, f: s.f ?? a.f ?? 1, p: s.p ?? pose }).steps
  })
  const E = Math.max(0, ...steps.map(st => st[st.length - 1].t))
  return { steps, of, E }
}

/** Steps after a walk: each extra step changes only what it names, carrying on from the step before. */
const then = (steps, ...more) => more.reduce((acc, m) => [...acc, { ...acc[acc.length - 1], ...m }], steps)
const scaleAt = y => 1.3 * depthScale(y)

/** Where the prayer candles stand: an inner ring, between the kittens. */
function candles() {
  return Array.from({ length: 7 }, (_, k) => {
    const a = ((-90 + 360 / 14 + (k * 360) / 7) * Math.PI) / 180
    return [RING.x + RING.rx * 0.58 * Math.cos(a), RING.y + RING.ry * 0.58 * Math.sin(a)]
  })
}

/** The push line's places (back to front), its box (just ahead of the front kitten's paws and a touch farther in,
 * so painted behind it) and how far the line moves on (sx, sy). */
function pushLine() {
  const len = Math.hypot(LINE.dx, LINE.dy)
  const seats = Array.from({ length: 7 }, (_, k) => ({ x: LINE.x0 + k * LINE.dx, y: LINE.y0 + k * LINE.dy, f: 1, p: 'sit' }))
  const head = seats[6]
  const box = ink(head.x + 48 * scaleAt(head.y) + 44 * depthScale(head.y), head.y - 2)
  return { seats, box, sx: (LINE.dx / len) * LINE.slide, sy: (LINE.dy / len) * LINE.slide }
}

// ---------------------------------------------------------------------------------------------------
// The moods. Each plan takes where the kittens are and returns { cats: steps per kitten, E, T, props }.
// props(ctx) draws the scene's things: { under: [[y, svg]] (sorted in with the kittens), over (after the
// room's front layer), light (above the dimming), css }. ctx.at(t) is a delay for something due at t.

const PLANS = {
  listen(from) {
    // No walking: each stands up where it is, a moment after the last, turned toward the prompt box.
    const order = from.map((a, i) => i).sort((a, b) => from[a].x - from[b].x)
    const cats = from.map((a, i) => {
      const t = 0.3 + order.indexOf(i) * 0.12
      const face = a.l > 1 ? a.f : a.x < 800 ? 1 : -1
      return [{ t: 0, ...a }, { t, ...a, f: face, p: 'alert' }]
    })
    return { cats, E: 0, T: 1.5, props: () => ({}) }
  },

  think(from) {
    const seats = Array.from({ length: 7 }, (_, k) => {
      const a = ((-90 + (k * 360) / 7) * Math.PI) / 180
      const x = RING.x + RING.rx * Math.cos(a)
      const y = RING.y + RING.ry * Math.sin(a)
      const f = x < RING.x - 4 ? 1 : -1
      // The near side of the ring is seen from behind, the far side and the ends face in.
      return { x, y, f, p: Math.sin(a) > 0.3 ? 'back' : 'pray', a }
    })
    const walked = walkIn(from, seats.map(s => ({ ...s, p: 'sit' })), 'sit')
    const { E } = walked
    // Each turns round once on the spot (a little walk in place, facing about), then sits to pray.
    const cats = walked.steps.map((st, i) => {
      const s = seats[walked.of[i]]
      return then(st, { t: E, p: 'walk', f: -s.f }, { t: E + 0.4, f: s.f }, { t: E + 0.8, f: -s.f }, { t: E + 1.2, f: s.f, p: s.p })
    })
    const props = ctx => {
      const storm = stormProps(ctx, E, seats)
      const under = [...storm.under]
      const light = []
      // Candles on an inner ring, between the kittens; lit one by one.
      for (const [k, [x, y]] of candles().entries()) {
        const s = depthScale(y)
        const due = ctx.at(E + 1.6 + k * 0.22)
        under.push([y, `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})"><ellipse rx="9" ry="3" class="rsd"/><rect x="-5" y="-24" width="10" height="24" rx="2.5" class="mcw"/><path d="M0 -24v-5" class="mwk"/></g>`])
        light.push(`<g transform="translate(${n(x)} ${n(y - 29 * s)}) scale(${n(s)})"><g class="mon" style="animation-delay:${due}"><circle r="34" fill="url(#mm-glow)" class="mgw"/><path d="M0 2c-5 -3 -6 -9 0 -18c6 9 5 15 0 18z" class="mfl"/></g></g>`)
      }
      // Light rising from every head into the sphere.
      const beams = cats.map(st => {
        const q = st[st.length - 1]
        const s = scaleAt(q.y)
        return [q.x + (q.p === 'back' ? 0 : q.f * 4 * s), q.y - 76 * s]
      })
      const due = ctx.at(E + 2.8)
      light.push(`<g class="mbm" style="animation-delay:${due}">${beams.map(([x, y]) => {
        const d = `M${n(x)} ${n(y)}L${SPHERE.x} ${SPHERE.y}`
        const len = Math.round(Math.hypot(SPHERE.x - x, SPHERE.y - y))
        return `<circle cx="${n(x)}" cy="${n(y)}" r="9" fill="url(#mm-glow)"/><path d="${d}" class="mbw"/><path d="${d}" class="mbl" style="stroke-dasharray:${len};stroke-dashoffset:${len};animation-delay:${due}"/>`
      }).join('')}</g>`)
      // The sphere grows bigger and brighter (GROW seconds), then throbs slowly as if about to burst.
      light.push(`<g transform="translate(${SPHERE.x} ${SPHERE.y})"><g class="mbx" transform="scale(${GROW_TO})" style="animation-delay:${ctx.at(E + 3.4)}">` +
        `<g class="mtr" style="animation-delay:${ctx.at(E + 3.4 + GROW)}"><g class="mbg" style="animation-delay:${ctx.at(E + 3.4)}"><circle r="120" fill="url(#mm-glow)"/><circle r="52" fill="#fffbea" opacity=".45"/></g>` +
        `<g class="mgr" style="animation-delay:${ctx.at(E + 3.4)}"><g class="mpl">` +
        `<circle r="150" fill="url(#mm-glow)"/><circle r="44" fill="url(#mm-orb)"/>` +
        `<g class="msw"><ellipse rx="34" ry="11" class="msl"/></g><g class="msv"><ellipse rx="34" ry="11" class="msl" transform="rotate(64)"/></g>` +
        `<circle r="4" class="msc"/></g></g></g></g></g>`)
      return { under, over: storm.over, light, dim: true }
    }
    return { cats, E, T: E + 6, props }
  },

  reply(from) {
    const seats = SEATS.reply.map(([x, y, f]) => ({ x, y, f, p: 'type' }))
    const walked = walkIn(from, seats, 'type')
    const cats = walked.steps
    const props = ctx => {
      const over = []
      // Escaped for XML (an unescaped < or > breaks the whole picture).
      const glyphs = ['{ }', '&lt;/&gt;', 'λ', '=&gt;', '#', '✓', '( )']
      cats.forEach((st, i) => {
        const q = st[st.length - 1]
        const s = scaleAt(q.y)
        const x = q.x + q.f * 58 * s
        const y = q.y - 44 * s
        const arrive = ctx.at(st[st.length - 1].t)
        over.push(`<g transform="translate(${n(x)} ${n(y)})"><g class="mon" style="animation-delay:${arrive}">` +
          [0, 1, 2].map(k => `<text class="mgl" style="animation-delay:-${n(i * 0.37 + k * 0.8)}s">${glyphs[(i + k * 3) % glyphs.length]}</text>`).join('') + '</g></g>')
      })
      return { over }
    }
    return { cats, E: walked.E, T: walked.E + 1, props }
  },

  merge(from) {
    const seats = Array.from({ length: 7 }, (_, k) => {
      const a = ((-90 + (k * 360) / 7) * Math.PI) / 180
      return { x: MERGE_AT.x + 80 * Math.cos(a), y: MERGE_AT.y + 34 * Math.sin(a), f: Math.cos(a) < 0 ? 1 : -1, p: 'sit' }
    })
    const walked = walkIn(from, seats, 'sit')
    const { E } = walked
    // A hop into the middle, shrinking away into the big kitten.
    const cats = walked.steps.map(st => then(st, { t: E + 0.6, p: 'sit' }, { t: E + 1.5, x: MERGE_AT.x, y: MERGE_AT.y, k: 0.25, o: 0 }))
    const big = [{ t: 0, ...MERGE_AT, f: 1, p: 'big', k: 0.3, o: 0 }, { t: E + 1.2, ...MERGE_AT, f: 1, p: 'big', k: 0.3, o: 0 },
      { t: E + 2.1, ...MERGE_AT, f: 1, p: 'big', k: 2.5, o: 1 }, { t: E + 2.5, ...MERGE_AT, f: 1, p: 'big', k: 2.3, o: 1 }]
    const props = ctx => {
      const s = scaleAt(MERGE_AT.y)
      const over = `<g transform="translate(${MERGE_AT.x} ${MERGE_AT.y - 40 * s})"><circle r="30" class="mpr" style="animation-delay:${ctx.at(E + 1.5)}"/></g>` +
        `<g class="mon" style="animation-delay:${ctx.at(E + 2.5)}">` + [[-130, -150], [118, -196], [-92, -262], [140, -86]].map(([dx, dy], k) =>
        `<g transform="translate(${MERGE_AT.x + dx} ${MERGE_AT.y + dy})"><path class="mst" style="animation-delay:-${k * 0.9}s" d="M0 -9L2.4 -2.4L9 0L2.4 2.4L0 9L-2.4 2.4L-9 0L-2.4 -2.4Z"/></g>`).join('') +
        `<g transform="translate(${MERGE_AT.x + 52} ${MERGE_AT.y - 250})"><path class="mhe" d="M0 -6c-3 -6 -12 -5.4 -12 1.5c0 7.5 12 13.5 12 13.5s12 -6 12 -13.5c0 -6.9 -9 -7.5 -12 -1.5z"/></g></g>`
      return { over, extra: [[MERGE_AT.y + 0.5, timelineCat(7, big, { T: ctx.T, F: ctx.F, delay: ctx.delay, coat: { key: 'big' } })]] }
    }
    // more: kittens drawn by the props (the big one), for moodExtents.
    return { cats, E, T: E + 4, props, more: [big] }
  },

  commit(from) {
    const seats = SEATS.commit.map(([x, y]) => ({ x, y, f: x < BOX_AT.x ? 1 : -1, p: 'sit' }))
    const walked = walkIn(from, seats, 'sit')
    const { E } = walked
    const cats = walked.steps.map(st => then(st, { t: E + 2.7, p: 'cheer' }))
    const props = ctx => ({ under: [[BOX_AT.y, boxSvg(BOX_AT, ctx, E)]] })
    return { cats, E, T: E + 4, props }
  },

  push(from) {
    // Slots from the back of the line (nearest, bottom left) to the front (farther in, up right); then the line
    // moves on together, along itself. Nearer kittens are painted later, so each pusher's paws lie over the rump ahead.
    const { seats, box, sx, sy } = pushLine()
    const walked = walkIn(from, seats, 'sit')
    const { E } = walked
    const cats = walked.steps.map(st => {
      const q = st[st.length - 1]
      return then(st, { t: E + 0.3, p: 'push', f: 1 }, { t: E + 0.6 }, { t: E + 8.6, x: q.x + sx, y: q.y + sy })
    })
    const props = ctx => ({
      under: [[box.y + sy, boxSvg(box, ctx, -100, { to: ink(box.x + sx, box.y + sy), t0: E + 0.6, t1: E + 8.6 })]],
    })
    return { cats, E, T: E + 9, props }
  },

  deploy(from) {
    // Ginger is the astronaut; the others gather round to wave it off.
    const others = from.map((a, i) => i).filter(i => i !== 0)
    const walked = walkIn(others.map(i => from[i]), SEATS.deploy.map(([x, y]) => ({ x, y, f: x < ROCKET_AT.x ? 1 : -1, p: 'sit' })), 'sit')
    const hatch = { x: ROCKET_AT.x - 58, y: ROCKET_AT.y + 4, l: 0, f: 1, p: 'sit' }
    const pilot = walkSteps(from[0], hatch)
    const E = Math.max(walked.E, pilot.t)
    const cats = from.map((a, i) => {
      if (i === 0) return then(pilot.steps, { t: E + 0.2, p: 'walk' }, { t: E + 0.7, x: ROCKET_AT.x - 20, o: 0, k: 0.8 })
      const st = walked.steps[others.indexOf(i)]
      return then(st, { t: E + 1, p: 'cheer' }, { t: E + 5.2, p: 'alert' })
    })
    const props = ctx => ({ under: [[ROCKET_AT.y, rocketSvg(ctx, E)]], light: [skyStarSvg(ctx, E)] })
    return { cats, E, T: E + 9.5, props }
  },

  nap(from) {
    // Each walks to a spot at the side of the room, sits, yawns, settles into a loaf and curls up asleep; the
    // lights go down a little and z's drift up from every kitten.
    const seats = SEATS.nap.map(([x, y, f]) => ({ x, y, f, p: 'sit' }))
    const walked = walkIn(from, seats, 'sit')
    const { E } = walked
    const sleepAt = i => E + 2.4 + i * 0.35
    const cats = walked.steps.map((st, i) => then(st, { t: E + 0.3 + i * 0.35, p: 'yawn' }, { t: E + 1.4 + i * 0.35, p: 'loaf' }, { t: sleepAt(i), p: 'sleep' }))
    const props = ctx => ({
      extra: cats.map((st, i) => {
        const q = st[st.length - 1]
        const d = depthScale(q.y)
        return [q.y + 0.1, `<g transform="translate(${n(q.x + 10 * d)} ${n(q.y - 57 * d)}) scale(${n(d * 1.3)})"><g class="mon" style="animation-delay:${ctx.at(sleepAt(i) + 0.4)}"><g class="rz">${ZS}</g></g></g>`]
      }),
      dim: 'nap',
    })
    return { cats, E, T: sleepAt(6) + 1, props }
  },

  wake(from) {
    // No walking: each wakes where it lies, stretches, yawns and sits up, one after another; the lights come back.
    const cats = from.map((a, i) => {
      const t = 0.3 + i * 0.25
      return [{ t: 0, ...a }, { t, ...a, p: 'stretch' }, { t: t + 1.1, ...a, p: 'yawn' }, { t: t + 2, ...a, p: 'sit' }]
    })
    return { cats, E: 0, T: 0.3 + 6 * 0.25 + 2.5, props: () => ({ undim: true }) }
  },
}

// ---------------------------------------------------------------------------------------------------
// Magic moments: now and then, while the room is quiet, one kitten does a trick and the others watch.
// Each is its own scene (like a mood): fly (it walks to one side, crouches, takes off with its cape and
// soars across the room in an arc, then lands on the other side), ghost (it turns see-through, floats up,
// drifts about and settles back down) and stroll (it stands up and walks on two legs, there and back).
// Where: the side most kittens are on, at the spot there (MAGIC_AT) with the most room round it (placeTrick); who: the
// kitten nearest that spot (performer). Both come from `from` alone, so the same scene always draws the same picture. The others stay where they are (a walking one sits down) and turn
// to watch; sleepers sleep on.

/** Where a trick may happen, per side of the room: floor spots inside the clear bands (CLEAR) and off the plant's
 * leaves. fly: where it takes off or lands; ghost: where it floats (it drifts 50 either way); stroll: where it starts
 * and how far it strolls (toward the middle of its band). Each trick takes the spot with the most room round it. */
const MAGIC_AT = {
  fly: { left: [[360, 800], [470, 640], [560, 870], [420, 720]], right: [[1300, 610], [1330, 880], [1270, 520], [1250, 740]] },
  ghost: { left: [[440, 760], [460, 620], [470, 880]], right: [[1330, 600], [1290, 520]] },
  stroll: { left: [[380, 760, 200], [370, 620, 210], [380, 880, 190]], right: [[1420, 570, 120], [1400, 500, 110]] },
}

/** The kitten on the floor nearest to `at` (raised ones, on the tree or the window seat, stay put). */
function performer(from, at) {
  let best = 0
  let d0 = Infinity
  from.forEach((q, i) => {
    const d = Math.hypot(q.x - at.x, q.y - at.y) + ((q.l ?? 0) > 1 ? 10_000 : 0)
    if (d < d0) {
      d0 = d
      best = i
    }
  })
  return best
}

/** How much room there is round the points `at` (the nearest kitten on the floor, skipping `who`), depth counting double:
 * kittens a little apart in depth already overlap on screen. */
function room(from, who, ...at) {
  let r = Infinity
  from.forEach((q, i) => {
    if (i === who || (q.l ?? 0) > 1) return
    for (const p of at) r = Math.min(r, Math.hypot(q.x - p.x, 2 * (q.y - p.y)))
  })
  return r
}

/** The side a trick plays on (where most of the kittens are) and its spot there with the most room; the performer is
 * the kitten nearest that spot. ends(spot) lists the other points the trick reaches on the floor. */
function placeTrick(from, spots, ends = q => [q]) {
  const side = from.reduce((s, q) => s + q.x, 0) / from.length < 800 ? 'left' : 'right'
  let best = null
  for (const [x, y, reach] of spots[side]) {
    const at = { x, y, reach: reach ?? 0 }
    const who = performer(from, at)
    const r = room(from, who, ...ends(at, side))
    if (best === null || r > best.r) best = { at, who, r }
  }
  return { side, ...best }
}

/** The others, watching: a moving kitten sits down where it is (one mid-leap lands first), each turns toward x. */
function watchers(from, who, x) {
  return from.map((a, i) => {
    if (i === who) return null
    const moving = a.p === 'walk' || a.p === 'run' || a.p === 'leap'
    if (a.p === 'leap' && (a.l ?? 0) > 1) return walkSteps(a, { x: a.x, y: a.y, l: 0, f: x < a.x ? -1 : 1, p: 'sit' }).steps
    const asleep = a.p === 'sleep' || a.p === 'back'
    const f = asleep || (a.l ?? 0) > 1 ? a.f : x < a.x ? -1 : 1
    return [{ t: 0, ...a }, { t: 0.4 + i * 0.15, ...a, f, p: moving ? 'sit' : a.p }]
  })
}

const MAGIC_PLANS = {
  fly(from) {
    // It takes off on the side most kittens are on and lands on the other, each spot the one with the most room.
    const { side, at: A, who } = placeTrick(from, MAGIC_AT.fly)
    let B = null
    let most = -1
    for (const [x, y] of MAGIC_AT.fly[side === 'left' ? 'right' : 'left']) {
      const r = room(from, who, { x, y })
      if (r > most) {
        most = r
        B = { x, y }
      }
    }
    const dir = Math.sign(B.x - A.x)
    const walk = walkSteps(from[who], { x: A.x, y: A.y, l: 0, f: dir, p: 'crouch' })
    const E = walk.t
    // The arc: up from A, over the room, down onto B. y moves from A's depth to B's; l is the height.
    const arc = [0, 0.15, 0.35, 0.5, 0.65, 0.85, 1].map(k => ({
      x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, l: Math.round(260 * Math.sin(Math.PI * k) ** 0.8),
    }))
    const steps = then(walk.steps, { t: E + 0.8, f: dir, p: 'crouch' },
      ...arc.map((q, k) => ({ t: E + 1 + k * 0.9, ...q, f: dir, p: 'fly' })),
      { t: E + 1 + 6 * 0.9 + 0.3, ...B, l: 0, f: dir, p: 'sit' }, { t: E + 8, ...B, l: 0, f: -dir, p: 'meow' }, { t: E + 9.2, p: 'sit' })
    const cats = watchers(from, who, (A.x + B.x) / 2).map(st => st ?? steps)
    return { cats, E, T: E + 10, props: () => ({}), whimsy: true, who }
  },

  ghost(from) {
    const { side, at: C, who } = placeTrick(from, MAGIC_AT.ghost, q => [q, { x: q.x - 50, y: q.y }, { x: q.x + 50, y: q.y }])
    const f = side === 'left' ? 1 : -1
    const walk = walkSteps(from[who], { x: C.x, y: C.y, l: 0, f, p: 'sit' })
    const E = walk.t
    // Turns see-through, floats up, drifts this way and that, settles back down and is solid again.
    const steps = then(walk.steps, { t: E + 0.6, p: 'ghost' }, { t: E + 2, l: 120, x: C.x + 50 * f },
      { t: E + 3.6, l: 160, x: C.x - 30 * f, f: -f }, { t: E + 5.2, l: 130, x: C.x + 40 * f, f }, { t: E + 6.8, l: 0, x: C.x },
      { t: E + 7.4, p: 'sit' }, { t: E + 8.2, p: 'yawn' }, { t: E + 9, p: 'sit' })
    const cats = watchers(from, who, C.x).map(st => st ?? steps)
    return { cats, E, T: E + 9.5, props: () => ({}), whimsy: true, who }
  },

  stroll(from) {
    const toward = side => (side === 'left' ? 1 : -1)
    const { side, at: C, who } = placeTrick(from, MAGIC_AT.stroll,
      (q, sd) => [0, 0.25, 0.5, 0.75, 1].map(k => ({ x: q.x + q.reach * k * toward(sd), y: q.y })))
    const f = toward(side)
    const reach = C.reach
    const walk = walkSteps(from[who], { x: C.x, y: C.y, l: 0, f, p: 'sit' })
    const E = walk.t
    // Up on two legs, a stroll there and back, a bow (a meow), and down on four paws again.
    const steps = then(walk.steps, { t: E + 0.5, p: 'upright' }, { t: E + 3.3, x: C.x + reach * f },
      { t: E + 3.6, f: -f }, { t: E + 6.4, x: C.x }, { t: E + 6.7, f, p: 'meow' }, { t: E + 7.7, p: 'sit' })
    const cats = watchers(from, who, C.x + (reach / 2) * f).map(st => st ?? steps)
    return { cats, E, T: E + 8.5, props: () => ({}), whimsy: true, who }
  },
}

Object.assign(PLANS, MAGIC_PLANS)

// ---------------------------------------------------------------------------------------------------
// The storm while they pray: each kitten wears a cloak of its own colour (witch or knight) and holds a magic weapon of
// its own; a gale blows through the room (wind streaks, papers tumbling across), the cloaks flutter in it, and the
// sphere grows bigger and brighter until it throbs as if about to burst.

/** Cloak colours, one per seat round the ring: [cloth, edge]. */
const CLOAKS = [['#6b4fa0', '#4a3474'], ['#b33a3a', '#7e2626'], ['#2f8f63', '#1f6344'], ['#2f4f8f', '#203766'],
  ['#c9962e', '#8f6a1e'], ['#2a8a8f', '#1c6266'], ['#a3477a', '#743256']]
/** The cloak seen from the front (behind the kitten: its sides show) and from behind (over its back), in pose units. */
const CLOAK_FRONT = 'M-13 -45Q4 -50 21 -45Q30 -24 37 -1Q5 7 -31 -1Q-24 -24 -13 -45Z'
const CLOAK_BACK = 'M-15 -40Q3 -46 21 -40Q27 -21 31 0Q3 6 -25 0Q-21 -21 -15 -40Z'

/** The magic weapons, one per seat, standing at the kitten's side (pose units, foot at 0). Each glows at `tip`. */
const WEAPONS = [
  // A witch's wand with a star.
  { tip: [0, -56], svg: '<path class="mwd" d="M0 0V-50"/><path class="mwz" d="M0 -64L2.6 -58.6L8.4 -57.8L4.2 -53.7L5.2 -47.9L0 -50.6L-5.2 -47.9L-4.2 -53.7L-8.4 -57.8L-2.6 -58.6Z"/>' },
  // A knight's sword, point down, glowing blade.
  { tip: [0, -40], svg: '<path class="mbd" d="M-3 -58L0 2L3 -58Z"/><path class="mgd" d="M-11 -58H11"/><path class="mwd" d="M0 -58V-70"/><circle class="mgm" cx="0" cy="-72" r="3.2"/>' },
  // A wizard's staff with an orb.
  { tip: [0, -86], svg: '<path class="mwd" d="M0 0V-78"/><circle class="mgm" cx="0" cy="-86" r="7"/>' },
  // A crystal staff.
  { tip: [0, -82], svg: '<path class="mwd" d="M0 0V-70"/><path class="mcr" d="M0 -96L6.5 -82L0 -68L-6.5 -82Z"/>' },
  // A knight's shield with a rune.
  { tip: [0, -28], svg: '<path class="mbd" d="M-13 -48H13V-28Q13 -10 0 -3Q-13 -10 -13 -28Z"/><path class="mgd" d="M0 -44V-12M-8 -32H8"/>' },
  // A trident.
  { tip: [0, -86], svg: '<path class="mwd" d="M0 0V-76"/><path class="mgd" d="M-9 -90V-76H9V-90M0 -94V-76"/>' },
  // A staff with a crescent moon.
  { tip: [0, -84], svg: '<path class="mwd" d="M0 0V-74"/><path class="mwz" d="M5 -96A12 12 0 1 0 5 -72A9 9 0 1 1 5 -96Z"/>' },
]

/** Where the papers fly (their heights across the room) and how fast: [y, seconds, delay]. */
const PAPERS = [[150, 6.2, 0], [260, 5.4, 2.1], [330, 7, 4.3], [420, 5.8, 1.2], [520, 6.6, 3.5], [610, 5.2, 0.6], [700, 7.4, 2.8], [180, 6.8, 5.1], [470, 6, 4.8], [380, 5.6, 3.1]]
/** Wind streaks: [y, delay]. */
const GUSTS = [[200, 0], [340, 0.7], [470, 1.3], [580, 0.4], [690, 1.0], [800, 1.6]]

/** The storm's props for a prayer whose kittens end at `ends` (in seat order), from E. */
function stormProps(ctx, E, ends) {
  const under = []
  const box = []
  ends.forEach((q, k) => {
    const s = scaleAt(q.y)
    const [cloth, edge] = CLOAKS[k % CLOAKS.length]
    const back = q.p === 'back'
    const at = (dx, flip = true) => `translate(${n(q.x + dx * s * q.f)} ${n(q.y)}) scale(${n(s * (flip ? q.f : 1))} ${n(s)})`
    const on = ctx.at(E + 1.2 + k * 0.15)
    const cloak = `<g transform="${at(0)}"><g class="mon" style="animation-delay:${on}"><g class="mcf" style="animation-delay:-${n(k * 0.23)}s">` +
      `<path d="${back ? CLOAK_BACK : CLOAK_FRONT}" fill="${cloth}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>` +
      (back ? `<path d="M-6 -38Q3 -24 2 -2M10 -38Q14 -22 18 -2" fill="none" stroke="${edge}" stroke-width="1.2" opacity=".6"/>` : '') +
      '</g></g></g>'
    // From the front the cloak hangs behind the kitten (a clasp at the neck in front); from behind it covers its back.
    under.push([q.y + (back ? 0.05 : -0.05), cloak])
    if (!back) under.push([q.y + 0.05, `<g transform="${at(0)}"><g class="mon" style="animation-delay:${on}"><circle cx="4" cy="-40" r="2.6" fill="${edge}" stroke="#f3d27a" stroke-width="1"/></g></g>`])
    const w = WEAPONS[k % WEAPONS.length]
    const side = 27
    under.push([q.y + 0.06, `<g transform="${at(side)}"><g class="mon" style="animation-delay:${on}">${w.svg}` +
      `<circle cx="${w.tip[0]}" cy="${w.tip[1]}" r="16" fill="url(#mm-glow)" class="mwp" style="animation-delay:-${n(k * 0.4)}s"/></g></g>`])
    const wx = q.x + side * s * q.f
    box.push([wx - 14 * s, q.y - 98 * s, wx + 14 * s, q.y + 3])
  })
  // The gale: streaks and papers across the whole room, from when the candles are lit.
  const gale = `<g class="mon" style="animation-delay:${ctx.at(E + 1.6)}">` +
    GUSTS.map(([y, d]) => `<path class="mwi" style="animation-delay:-${d}s" d="M-40 ${y}Q400 ${y - 34} 800 ${y}T1640 ${y}"/>`).join('') +
    PAPERS.map(([y, sec, d], k) => `<g class="mpp" style="--py:${y}px;animation-duration:${sec}s;animation-delay:-${d}s" transform="translate(${120 + k * 150} ${y}) rotate(${k * 37})">` +
      '<rect x="-11" y="-14" width="22" height="28" rx="1.5" class="mpa"/><path d="M-7 -8H7M-7 -3H7M-7 2H5M-7 7H3" class="mpn"/></g>').join('') + '</g>'
  return { under, over: gale, box }
}

// ---------------------------------------------------------------------------------------------------
// Props.

/** A cardboard box: flaps fold shut, tape goes across, a paw seal is stamped on (from E). */
function boxSvg(at, ctx, E, move = null) {
  const t = k => ctx.at(E + k)
  const s = q => n(depthScale(q.y) * 1.05)
  // Pushed along (move: to, from t0 to t1), it shrinks with depth as the kittens do; its plain markup is where it
  // ends up, so the still picture is finished.
  let open = `<g transform="translate(${n(at.x)} ${n(at.y)}) scale(${s(at)})">`
  if (move) {
    const css = q => `transform:translate(${n(q.x)}px,${n(q.y)}px) scale(${s(q)})`
    const kp = k => `${n(Math.max(0, Math.min(100, (k / ctx.T) * 100)))}%`
    const name = ctx.F.name('tb', `0%,${kp(move.t0)}{${css(at)}}${kp(move.t1)},100%{${css(move.to)}}`)
    open = `<g style="animation:${name} ${n(ctx.T)}s linear ${n(ctx.delay)}s 1 both" transform="translate(${n(move.to.x)} ${n(move.to.y)}) scale(${s(move.to)})">`
  }
  return open +
    `<ellipse cx="6" cy="1" rx="62" ry="9" class="rsd"/>` +
    `<path d="M-46 -58L46 -58L58 -70L-34 -70Z" class="mbi"/>` +
    `<g class="mfb" style="animation-delay:${t(0.4)}"><path d="M-34 -70L58 -70L50 -102L-42 -102Z" class="mbs"/></g>` +
    `<path d="M46 -58L58 -70L58 -12L46 0Z" class="mbs"/><rect x="-46" y="-58" width="92" height="58" rx="2" class="mbf"/>` +
    `<g class="mff" style="animation-delay:${t(0.9)}"><path d="M-46 -58L46 -58L40 -88L-52 -88Z" class="mbf"/></g>` +
    `<path d="M-40 -64H52" class="mtp" style="animation-delay:${t(1.5)}"/>` +
    `<g transform="translate(0 -30)"><g class="mpo" style="animation-delay:${t(2.3)}"><circle r="15" class="mse"/>` +
    `<path d="M0 3c-5 0 -8 4 -6 7c2 2 4 1 6 1s4 1 6 -1c2 -3 -1 -7 -6 -7z" class="msp"/><circle cx="-6" cy="-3" r="2.3" class="msp"/><circle cx="-2" cy="-7.5" r="2.3" class="msp"/><circle cx="2.5" cy="-7.5" r="2.3" class="msp"/><circle cx="6.5" cy="-3" r="2.3" class="msp"/></g></g>` +
    `<g transform="translate(26 -96)"><g class="mck" style="animation-delay:${t(2.6)}"><circle r="12" class="mcg"/><path d="M-5 0l3.5 3.5l6.5 -7" class="mcv"/></g></g>` +
    `</g>`
}

/** The cardboard rocket on its pad: countdown lights, the pilot at the porthole, liftoff (from E). */
function rocketSvg(ctx, E) {
  const t = k => ctx.at(E + k)
  const lights = [-24, 0, 24].map((x, k) => `<circle cx="${x}" cy="0" r="4.5" class="mlt" style="animation-delay:${t(1.5 + k)}"/>`).join('')
  const puffs = [[-28, 0], [26, 0.4], [-10, 0.8], [14, 1.2], [-36, 0.6]].map(([px, d]) => `<circle cx="${px}" cy="-4" r="16" class="mpf" style="--px:${px}px;animation-delay:-${d}s"/>`).join('')
  return `<g transform="translate(${ROCKET_AT.x} ${ROCKET_AT.y})">` +
    `<ellipse cx="0" cy="4" rx="78" ry="12" class="rsd"/><rect x="-70" y="-6" width="140" height="12" rx="4" class="mpd"/>${lights}` +
    `<g class="mlf" style="animation-delay:${t(4.5)}">` +
    `<g class="mon" style="animation-delay:${t(4.1)}"><path d="M-13 -14Q0 40 13 -14Z" class="mfm"/><path d="M-7 -14Q0 18 7 -14Z" class="mfi"/></g>` +
    `<path d="M-30 -24L-50 -4L-30 -8Z M30 -24L50 -4L30 -8Z" class="mrf"/>` +
    `<path d="M-30 -14L-30 -130Q-30 -186 0 -212Q30 -186 30 -130L30 -14Z" class="mrb"/>` +
    `<path d="M-23 -168Q-12 -196 0 -212Q12 -196 23 -168Z" class="mrn"/>` +
    `<circle cy="-120" r="18" class="mrw"/>` +
    `<g clip-path="url(#mm-port)"><g class="mon" style="animation-delay:${t(0.6)}"><g class="k-ginger"><use href="#sb-hh" transform="translate(0 -115) scale(.62)"/></g></g></g>` +
    `<circle cy="-120" r="18" class="mrr"/><text y="-60" class="mrt">SHIP IT</text>` +
    `</g><g class="mon" style="animation-delay:${t(4.3)}"><g class="mof" style="animation-delay:${t(8.2)}">${puffs}</g></g></g>`
}

/** Where the rocket went: a small star twinkling up by the ceiling once it is gone. */
function skyStarSvg(ctx, E) {
  return `<g transform="translate(${ROCKET_AT.x} 54)"><g class="mon" style="animation-delay:${ctx.at(E + 8.2)}"><circle r="26" fill="url(#mm-glow)"/>` +
    `<path class="mst" d="M0 -11L3 -3L11 0L3 3L0 11L-3 3L-11 0L-3 -3Z"/></g></g>`
}

/** Three soft z's drifting up (cats.js draws the same for the loop's sleepers; its .zf rule animates them). */
const ZS = '<path class="zf" d="M0 0h7l-7 8h7" transform="translate(0 2) scale(.7)" opacity=".75"/>' +
  '<path class="zf" d="M0 0h9l-9 10h9" style="animation-delay:-1.5s" transform="translate(8 -12) scale(.85)" opacity=".6"/>' +
  '<path class="zf" d="M0 0h6l-6 7h6" style="animation-delay:-3s" transform="translate(16 -26)" opacity=".4"/>'

/** Prop colours per mode: [class, property, day, night]. */
const PROP_PAL = [
  ['mcw', 'fill', '#f6ecd8', '#cfc4b0'], ['mwk', 'stroke', '#4a3a2c', '#2a2430'],
  ['mbf', 'fill', '#cc9a63', '#7a5c45'], ['mbs', 'fill', '#b4834f', '#664b39'], ['mbi', 'fill', '#6d4c30', '#2e2422'],
  ['mtp', 'stroke', '#e8d2a4', '#a8977a'], ['mse', 'fill', '#d9534f', '#c8605c'], ['msp', 'fill', '#fff6ee', '#f4e8e4'],
  ['mcg', 'fill', '#5fae6e', '#5fa06c'], ['mpd', 'fill', '#8f97a6', '#4c5262'],
  ['mrb', 'fill', '#e8e2d6', '#b9b2a6'], ['mrn', 'fill', '#d9534f', '#b84a48'], ['mrf', 'fill', '#c9563f', '#9c4636'],
  ['mrw', 'fill', '#bfe3f5', '#5e7fa6'], ['mrr', 'stroke', '#8f97a6', '#6b7282'], ['mrt', 'fill', '#7a5c45', '#4a3a30'],
  ['mgl', 'fill', '#5a4a3c', '#d8d2e6'],
  ['mpa', 'fill', '#fbf6ea', '#b9b4c6'], ['mpn', 'stroke', '#b9ad96', '#77728a'], ['mwi', 'stroke', '#ffffff', '#c9d0f0'],
]

const MOOD_CSS = [
  // One-shot appearances: fade in, grow, pop, fold shut, draw on, lift off, slide. Each element's own
  // inline animation-delay says when (a negative one joins it part way).
  '.mon{animation:mfi .6s ease-out 1 both}@keyframes mfi{from{opacity:0}to{opacity:1}}',
  '.mof{animation:mfo 1.4s ease-in 1 both}@keyframes mfo{from{opacity:1}to{opacity:0}}',
  '.mgr{animation:mgro 2s cubic-bezier(.3,1.4,.6,1) 1 both}@keyframes mgro{from{transform:scale(0)}to{transform:scale(1)}}',
  '.mpo,.mck{animation:mpop .5s cubic-bezier(.3,1.6,.6,1) 1 both}@keyframes mpop{from{transform:scale(0)}to{transform:scale(1)}}',
  '.mck{animation-name:mpop,mrise;animation-duration:.5s,3s;animation-timing-function:cubic-bezier(.3,1.6,.6,1),ease-out}',
  '@keyframes mrise{0%,20%{translate:0 0;opacity:1}100%{translate:0 -34px;opacity:0}}',
  '.mfb{transform-origin:12px -70px;animation:mflp .7s ease-in-out 1 both}.mff{transform-origin:0 -58px;animation:mflp .7s ease-in-out 1 both}',
  '@keyframes mflp{from{transform:scaleY(1)}to{transform:scaleY(-.42)}}',
  '.mtp{fill:none;stroke-width:9px;stroke-dasharray:92;stroke-dashoffset:92;animation:mdrw .6s ease-out 1 both}',
  '@keyframes mdrw{to{stroke-dashoffset:0}}',
  '.mlf{animation:mlif 3.6s cubic-bezier(.55,0,.9,.45) 1 both}@keyframes mlif{from{transform:translateY(0)}to{transform:translateY(-1150px)}}',
  '.mlt{fill:#3d4a40;animation:mgo .3s ease-out 1 both}@keyframes mgo{to{fill:#8fe6a0}}',
  '.mpr{fill:none;stroke:#fff;stroke-width:4px;animation:mrng 1.1s ease-out 1 both}',
  '@keyframes mrng{from{transform:scale(.4);opacity:.9}to{transform:scale(4);opacity:0}}',
  // The room dims while they pray; light rises from the heads and gathers in the sphere.
  // (The strength per mode is the .mdk opacity in moodSvg's day and night rules: DIM.)
  '.mdk{fill:#0d0c1a}.mdm{animation:mfi 2.4s ease-in-out 1 both}',
  // Napping: softer (.mdn's opacity per mode is NAP_DIM); waking, the same dimness fades away.
  '.mdn{fill:#0d0c1a}.mdu{animation:mfo 2s ease-in-out 1 both}',
  '.mbm{animation:mfi 1s ease-out 1 both}.mbw{stroke:#ffe9b0;stroke-width:10px;opacity:.12}',
  '.mbl{fill:none;stroke:#fff4cf;stroke-width:2.6px;stroke-linecap:round;animation:mdrw 1.6s ease-out 1 both,mshm 3.2s ease-in-out 1.6s infinite alternate}',
  '@keyframes mshm{from{opacity:.95}to{opacity:.45}}',
  '.mpl{animation:mpls 4.2s ease-in-out infinite alternate}@keyframes mpls{from{transform:scale(.96)}to{transform:scale(1.05)}}',
  // Two thin orbits turning slowly round a bright core, like a tiny atom.
  '.msw,.msv{animation:mspn 24s linear infinite}.msv{animation-duration:36s;animation-direction:reverse}@keyframes mspn{to{transform:rotate(360deg)}}',
  '.msl{fill:none;stroke:#fffbe8;stroke-width:2px;opacity:.7}.msc{fill:#fff}',
  // Gentle loops: candle flames, their glow, sparkles, the floating heart, glyphs, the rocket's flame.
  '.mfl{fill:#ffcf6a;transform-origin:0 2px;animation:mflk 1.9s ease-in-out infinite alternate}',
  '@keyframes mflk{from{transform:scale(.92,.9) skewX(-3deg)}to{transform:scale(1.04,1.08) skewX(3deg)}}',
  '.mgw{animation:mglw 2.6s ease-in-out infinite alternate}@keyframes mglw{from{opacity:.6}to{opacity:.9}}',
  '.mst{fill:#fff3c4;animation:mtwk 2.8s ease-in-out infinite alternate}@keyframes mtwk{from{opacity:.25;transform:scale(.7)}to{opacity:1;transform:scale(1.1)}}',
  '.mhe{fill:#f4a3b2;animation:mhrt 3.4s ease-out infinite}@keyframes mhrt{0%{transform:translateY(8px);opacity:0}30%{opacity:.9}100%{transform:translateY(-30px);opacity:0}}',
  '.mgl{font:600 15px ui-monospace,Menlo,Consolas,monospace;text-anchor:middle;animation:mgly 2.4s ease-out infinite}',
  '@keyframes mgly{0%{transform:translate(0,0);opacity:0}20%{opacity:.85}100%{transform:translate(8px,-40px);opacity:0}}',
  '.mfm{fill:#ffb347}.mfi{fill:#fff1a8}.mfm,.mfi{transform-origin:0 -14px;animation:mfla .45s ease-in-out infinite alternate}',
  '@keyframes mfla{from{transform:scaleY(.85)}to{transform:scaleY(1.1)}}',
  '.mpf{fill:#e9e6ef;opacity:0;animation:mpuf 1.6s ease-out infinite}',
  '@keyframes mpuf{from{transform:translate(0,0) scale(.3);opacity:.8}to{transform:translate(var(--px),-24px) scale(1.7);opacity:0}}',
  '.mrr{fill:none;stroke-width:4px}.mrt{font:800 12px ui-rounded,system-ui,sans-serif;text-anchor:middle;letter-spacing:.5px}',
  '.mcv{fill:none;stroke:#fff;stroke-width:2.6px;stroke-linecap:round;stroke-linejoin:round}',
  '.mwk{stroke-width:1.6px}',
  // The storm: cloaks fluttering, weapons glowing, gusts and papers blowing across, the sphere swelling and throbbing.
  '.mcf{transform-origin:4px -44px;animation:mclf .55s ease-in-out infinite alternate}',
  '@keyframes mclf{from{transform:skewX(-5deg) scaleX(1)}to{transform:skewX(9deg) scaleX(1.14)}}',
  '.mwd{fill:none;stroke:#6d4c30;stroke-width:3px;stroke-linecap:round}.mwz{fill:#ffd65a;stroke:#c99a20;stroke-width:1px}',
  '.mbd{fill:#dfe6ef;stroke:#8a96a8;stroke-width:1.2px;stroke-linejoin:round}.mgd{fill:none;stroke:#d9a62e;stroke-width:3px;stroke-linecap:round}',
  '.mgm{fill:#9fd8ff;stroke:#4f8fc9;stroke-width:1px}.mcr{fill:#b6f0ff;stroke:#4fb0c9;stroke-width:1.2px;stroke-linejoin:round}',
  '.mwp{animation:mwpl 1.3s ease-in-out infinite alternate}@keyframes mwpl{from{opacity:.35}to{opacity:1}}',
  '.mwi{fill:none;stroke-width:2.4px;stroke-linecap:round;opacity:.35;stroke-dasharray:160 1700;stroke-dashoffset:1860;animation:mwnd 1.9s linear infinite}',
  '@keyframes mwnd{to{stroke-dashoffset:0}}',
  '.mpa{stroke:#a89c84;stroke-width:.8px}.mpn{fill:none;stroke-width:1.2px}',
  '.mpp{animation:mppr 6s linear infinite}',
  '@keyframes mppr{0%{transform:translate(-80px,var(--py)) rotate(0deg)}25%{transform:translate(380px,calc(var(--py) - 70px)) rotate(230deg)}' +
    '50%{transform:translate(820px,calc(var(--py) + 40px)) rotate(480deg)}75%{transform:translate(1240px,calc(var(--py) - 50px)) rotate(700deg)}100%{transform:translate(1700px,var(--py)) rotate(940deg)}}',
  `.mbx{animation:mbxg ${GROW}s cubic-bezier(.5,0,.9,.6) 1 both}@keyframes mbxg{from{transform:scale(1)}to{transform:scale(${GROW_TO})}}`,
  `.mbg{animation:mbgl ${GROW}s ease-in 1 both}@keyframes mbgl{from{opacity:0}to{opacity:1}}`,
  // Full size, it throbs slowly as if about to burst. Never fast: a bright spot that swings lighter and darker more than
  // three times a second is a flash, and the app holds a flashing scene still (0.6.0 shook it every 0.11 s, the likely
  // cause of the room freezing with its kittens gone). Every mood loop here is 0.45 s or slower (tested).
  '.mtr{animation:mtrm 1.2s ease-in-out infinite alternate}@keyframes mtrm{from{transform:scale(.98)}to{transform:scale(1.035)}}',
].join('\n')

const MOOD_DEFS =
  '<radialGradient id="mm-glow"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".7"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="mm-orb" cx=".42" cy=".38"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#fff3c8"/><stop offset=".85" stop-color="#ffd98a"/><stop offset="1" stop-color="#bfe0ff"/></radialGradient>' +
  `<clipPath id="mm-port"><circle cy="-120" r="16"/></clipPath>`

/** The merged kitten's coat: calico's, with ginger stripes, a siamese mask, tuxedo paws and belly. */
function bigCoat(styleCss) {
  const calico = /\.k-calico\{([^}]*)\}/.exec(styleCss)?.[1] ?? ''
  return `.k-big{${calico};--st:#d4782e;--so:.6;--pt:#6e5243;--pp:.4;--be:#fde7cb;--bo:.95;--pw:#fffdf8;--pf:#f2ece2;--ey:#5aaee8}`
}

/** How a mood is timed from `from`: E, when every kitten has walked to its place; T, when its one-shot
 * choreography has played out (seconds from the scene's start). The director holds a ritual for T. */
export function moodTiming(mood, from) {
  const plan = PLANS[mood]
  if (!plan) throw new Error(`unknown mood: ${mood}`)
  const { E, T } = plan(from.map(q => ({ x: q.x, y: q.y, l: q.l ?? 0, f: q.f ?? 1, p: q.p ?? 'sit' })))
  return { E, T }
}

/** How far each mood pose reaches at depth 1, measured on the drawings: [behind, in front, up from the feet]. sleep is
 * not measured: cats.js FOOT.sleep (38 wide each side, 48 tall, unscaled) times the drawing's 1.3, with a little to spare;
 * ghost and upright are estimated the same way from their drawings (paws reaching forward; the head 63 up). */
const REACH = { ghost: [40, 62, 125], upright: [40, 50, 135], sleep: [50, 55, 64], pray: [39, 53, 119], back: [47, 47, 112], type: [34, 88, 116], cheer: [40, 53, 116], push: [68, 83, 102], alert: [50, 59, 138], sit: [40, 55, 120], big: [40, 55, 120] }

/** The corner plant's leaves (cats.js PLANT_LEAVES), each as three circles along its middle, [x, y, r]: a kitten
 * or prop that overlaps one would be half hidden, as the plant is painted over everything. */
export const LEAF_DOTS = PLANT_LEAVES.flatMap(([lx, ly, a]) => {
  const r = (a * Math.PI) / 180
  return [[0.25, 11], [0.5, 16], [0.75, 11]].map(([t, rad]) => [lx + 64 * t * Math.sin(r), ly - 64 * t * Math.cos(r), rad])
})

/**
 * What a mood leaves in view once settled, as boxes [left, top, right, bottom] in scene units: each kitten in its
 * end place (REACH by pose, facing and depth) and each prop. The tests hold every box inside a band of CLEAR and
 * off the plant's leaves (LEAF_DOTS). Listening and waking have none: the kittens stand up (or wake) wherever they are.
 */
export function moodExtents(mood, from) {
  if (mood === 'listen' || mood === 'wake' || mood === 'fly') return []
  // Ghost and stroll: every place the performer is once it has arrived (it moves about), the watchers are exempt.
  if (mood === 'ghost' || mood === 'stroll') {
    const { performer: steps, E } = magicTrace(mood, from)
    return steps.filter(q => q.t >= E).map(q => {
      const [back, front, up] = REACH[q.p] ?? REACH.sit
      const d = depthScale(q.y)
      const [l, r] = q.f > 0 ? [q.x - back * d, q.x + front * d] : [q.x - front * d, q.x + back * d]
      return [l, q.y - (q.l ?? 0) - up * d, r, q.y + 8 * d]
    })
  }
  const plan = PLANS[mood]
  if (!plan) throw new Error(`unknown mood: ${mood}`)
  const { cats, more = [] } = plan(from.map(q => ({ x: q.x, y: q.y, l: q.l ?? 0, f: q.f ?? 1, p: q.p ?? 'sit' })))
  const out = []
  const kitten = q => {
    const [back, front, up] = REACH[q.p] ?? REACH.sit
    const d = depthScale(q.y) * (q.k ?? 1)
    const [l, r] = q.f > 0 ? [q.x - back * d, q.x + front * d] : [q.x - front * d, q.x + back * d]
    out.push([l, q.y - (q.l ?? 0) - up * d, r, q.y + 8 * d])
  }
  for (const st of cats) {
    const q = st[st.length - 1]
    if ((q.o ?? 1) !== 0) kitten(q)
  }
  for (const st of more) kitten(st[st.length - 1])
  const boxAt = q => {
    const k = depthScale(q.y) * 1.05
    return [q.x - 52 * k, q.y - 102 * k, q.x + 68 * k, q.y + 10 * k]
  }
  if (mood === 'think') {
    const r = 44 * GROW_TO
    out.push([SPHERE.x - r, SPHERE.y - r, SPHERE.x + r, SPHERE.y + r])
    // Each kitten's weapon at its side.
    for (const st of cats) {
      const q = st[st.length - 1]
      const s = scaleAt(q.y)
      const wx = q.x + 27 * s * q.f
      out.push([wx - 14 * s, q.y - 98 * s, wx + 14 * s, q.y + 3])
    }
    for (const [x, y] of candles()) out.push([x - 9, y - 64 * depthScale(y), x + 9, y + 3])
  }
  if (mood === 'commit') out.push(boxAt(BOX_AT))
  if (mood === 'push') {
    const { box, sx, sy } = pushLine()
    out.push(boxAt(box), boxAt(ink(box.x + sx, box.y + sy)))
  }
  // The rocket: body and fins, then the pad and its shadow.
  if (mood === 'deploy') out.push([ROCKET_AT.x - 50, ROCKET_AT.y - 212, ROCKET_AT.x + 50, ROCKET_AT.y - 4], [ROCKET_AT.x - 78, ROCKET_AT.y - 8, ROCKET_AT.x + 78, ROCKET_AT.y + 16])
  return out
}

/** A magic moment's performer (its index and steps) and when it has walked to its spot (E): for the tests and moodExtents. */
export function magicTrace(mood, from) {
  const { cats, E, who } = MAGIC_PLANS[mood](from.map(q => ({ x: q.x, y: q.y, l: q.l ?? 0, f: q.f ?? 1, p: q.p ?? 'sit' })))
  return { who, performer: cats[who], E }
}

/** Where each kitten ends up in a mood ([{ x, y, l, f, p }]): where the next scene walks them from. */
export function moodLayout(mood, from) {
  const { cats } = PLANS[mood](from)
  return cats.map(st => {
    const q = st[st.length - 1]
    return { x: q.x, y: q.y, l: q.l ?? 0, f: q.f, p: q.p }
  })
}

/**
 * One mood's scene. `mood`: one of MOODS. Options: mode ('auto', 'light' or 'dark'), weather (cats.js
 * WEATHERS), from (where each kitten starts: the everyday loop's moment, or the last mood's layout;
 * left out, the loop's start), elapsed (seconds the mood has been on already: joins it part way), world
 * (a step of world.js's year through the window, or null: the shipped window).
 */
export function moodSvg(mood, { mode = 'auto', weather = 'clear', from = null, elapsed = 0, world = null } = {}) {
  const plan = PLANS[mood]
  if (!plan) throw new Error(`unknown mood: ${mood}`)
  return planSvg(plan, { mode, weather, from, elapsed, world })
}

/**
 * Seconds the walk home takes: every kitten reaches, by then, the place and pose the everyday loop has for it at
 * that moment (a walk is at most 5.3 s: walkSteps). The director then draws the loop itself, joined there.
 */
export const HOME_WALK = 6

/** The walk home from a mood: each kitten from `from` to where the loop has it HOME_WALK s after loop time startAt. */
function homePlan(from, startAt) {
  const goal = posesAt(startAt + HOME_WALK)
  const cats = from.map((a, i) => {
    const g = goal[i]
    const { steps } = walkSteps(a, { x: g.x, y: g.y, l: g.l ?? 0, f: g.f, p: g.p })
    return then(steps, { t: HOME_WALK })
  })
  return { cats, E: HOME_WALK, T: HOME_WALK, props: () => ({}) }
}

/**
 * The kittens walking home from a mood, as their own light scene: only the seven walkers over the room (as light
 * as a mood), not the everyday loop with walkers on top, which is heavier than the app lets move (it holds such a
 * scene still). from: where they start (the mood's layout). startAt: the loop time the walk starts at; they end
 * where the loop has them HOME_WALK seconds later, and the director then draws the loop joined there.
 */
export function homeSvg(from, startAt, { mode = 'auto', weather = 'clear', elapsed = 0, world = null } = {}) {
  return planSvg(start => homePlan(start, startAt), { mode, weather, from, elapsed, world })
}

/** Draws a plan (a mood's, or the walk home): the room (with the world through its window, if any: world.js), the
 * kittens by depth, the plan's props. A plan with `whimsy` (a magic moment) also carries the magic poses' defs. */
function planSvg(plan, { mode, weather, from, elapsed, world }) {
  const start = (from ?? posesAt(0)).map(q => ({ x: q.x, y: q.y, l: q.l ?? 0, f: q.f ?? 1, p: q.p ?? 'sit' }))
  const shell = sceneShell(mode, weather, undefined, world)
  const F = frames()
  const { cats, T, props, whimsy = false } = plan(start)
  const ctx = { F, T, delay: -elapsed, at: t => `${n(t - elapsed)}s` }
  const p = props(ctx)
  const drawn = cats.map((st, i) => {
    const q = st[st.length - 1]
    return { i, x: q.x, y: q.y, svg: timelineCat(i, st, { T, F, delay: -elapsed }) }
  })
  // Kittens and floor props by depth: nearer (lower) is painted later.
  const layer = [...drawn.map(d => [d.y, d.svg]), ...(p.under ?? []), ...(p.extra ?? [])].sort((a, b) => a[0] - b[0]).map(([, svg]) => svg)
  const css = [
    shell.css,
    shell.styleCss,
    moodCss(),
    whimsy ? whimsyCss() : '',
    bigCoat(shell.styleCss),
    MOOD_CSS,
    shell.day(PROP_PAL.map(([c, prop, d]) => `.${c}{${prop}:${d}}`).join('') + `.mdk{opacity:${DIM[0]}}.mdn{opacity:${NAP_DIM[0]}}`),
    shell.night(PROP_PAL.map(([c, prop, , nt]) => `.${c}{${prop}:${nt}}`).join('') + `.mdk{opacity:${DIM[1]}}.mdn{opacity:${NAP_DIM[1]}}`),
    F.css(),
  ].join('\n')
  return [
    shell.open,
    `<defs>${shell.defs}${moodDefs()}${whimsy ? whimsyDefs() : ''}${MOOD_DEFS}</defs>`,
    `<style>${css}</style>`,
    shell.room.back,
    layer.join(''),
    shell.room.front,
    p.over ?? '',
    p.dim === 'nap' ? `<g class="mdm" style="animation-delay:${ctx.at(0)}"><rect width="1600" height="1000" class="mdn"/></g>`
      : p.dim ? `<g class="mdm" style="animation-delay:${ctx.at(0)}"><rect width="1600" height="1000" class="mdk"/></g>` : '',
    // Waking: the nap's dimness fades away; the plain markup (the still picture) is the room lit again.
    p.undim ? `<g class="mdu" opacity="0" style="animation-delay:${ctx.at(0)}"><rect width="1600" height="1000" class="mdn"/></g>` : '',
    (p.light ?? []).join(''),
    '</svg>',
  ].join('')
}

/** Whether a style can play the moods (only storybook draws the mood poses). */
export const moodsDrawnBy = style => style === 'storybook' && !!STYLES.storybook
export { COATS }
