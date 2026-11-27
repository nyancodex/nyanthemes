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
//   a glowing sphere of knowledge above them.
// - reply: Claude is answering. Each pulls out a little laptop at the sides of the room and types away,
//   code glyphs floating up.
// - merge: they huddle and shrink into one big patchwork kitten (every coat's marks on one cat).
// - commit: they gather round a box; it is closed, taped and stamped with a paw seal.
// - push: in a line, each pushes the one ahead, and the front one pushes the box along.
// - deploy: ginger climbs into a cardboard rocket ("SHIP IT"), three lights count down, it lifts off
//   and the others wave it away.
//
// How a scene is timed: it starts where the kittens were (`from`: [{ x, y, l, f, p }] per kitten, the
// everyday loop's moment from cats.js posesAt, or where the last mood left them) and each walks to its
// place (walkSteps); the choreography starts once all have arrived (E). Everything is one-shot keyframes
// from that start, held at the end (`both` fill), plus gentle loops (candles, the sphere, typing paws).
// `elapsed` joins a scene part way (every one-shot delay shifted back), so redrawing it later (the
// world moved on) does not start it over. The plain markup is each scene's end state: the still picture.
//
// Rituals happen at the sides of the room, inside CLEAR (the ring, the merge and the rocket right of the chat
// column, the box and the push line left of it): what is behind the chat column is blurred by its frosted glass,
// what is left of x ~285 is under the sidebar, the corner plant hides what is behind its leaves (the front right
// of the floor), and a bright sphere behind the text would hurt reading. moodExtents says what each mood leaves in
// view; the tests hold it inside CLEAR and off LEAF_DOTS. REACH (how far each pose reaches) was measured on the
// drawings: remeasure it after changing a mood pose.
//
// To change: places in SEATS and the stage points (RING, MERGE_AT, BOX_AT, LINE, ROCKET_AT) and the bands they
// keep to (CLEAR), timings in the plan of each mood in PLANS, the props' look in the *Svg helpers and MOOD_CSS
// (colours per mode in PROP_PAL), how dark the room goes while thinking in DIM. How long a scene stays before
// the next may replace it is the director's (director.js HOLD; a ritual's own length comes from moodTiming).
// The kitten poses (alert, pray, type, push, cheer, big) are in kittens/storybook.js (MOOD_DEFS). Classes here
// start with m and are three letters (cats.js uses mv and mo, so never two).
import { n } from './kittens/common.js'
import { moodCss, moodDefs } from './kittens/storybook.js'
import { COATS, depthScale, frames, PLANT_LEAVES, posesAt, sceneShell, STYLES, timelineCat, walkSteps } from './cats.js'

export const MOODS = ['listen', 'think', 'reply', 'merge', 'commit', 'push', 'deploy']
/** How dark the room goes while the kittens pray: [light window, dark window] overlay opacity. */
const DIM = [0.3, 0.42]

/**
 * Where the app leaves the room in view, as x ranges of the 1600-wide scene. From the user's desktop window
 * (2026-11-27 screenshot during a prayer): the scene is drawn at 1.614x (fitted from two candles 83 apart and the
 * sphere), and the chat column's frosted glass ends at x ~1180-1187 (where the picture turns sharp), so the right band
 * starts at 1195. The left band is inferred, not measured (the screenshot showed nothing left of the chat text):
 * the column centred in the main area puts its glass at x ~690 and the sidebar over x < ~285. A mood keeps its kittens
 * and props inside these bands and off the corner plant's leaves (LEAF_DOTS; it is painted over everything), checked
 * by moodExtents in the tests. The everyday loop may wander behind the glass: that is its quiet middle. Listening is
 * the exception: the kittens stand up wherever they are.
 */
export const CLEAR = [[290, 685], [1195, 1485]]

const ink = (x, y) => ({ x, y, l: 0 })
const RING = { x: 1325, y: 680, rx: 96, ry: 70 }
const SPHERE = { x: RING.x, y: 468 }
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
      const under = []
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
      light.push(`<g transform="translate(${SPHERE.x} ${SPHERE.y})"><g class="mgr" style="animation-delay:${ctx.at(E + 3.4)}"><g class="mpl">` +
        `<circle r="150" fill="url(#mm-glow)"/><circle r="44" fill="url(#mm-orb)"/>` +
        `<g class="msw"><ellipse rx="34" ry="11" class="msl"/></g><g class="msv"><ellipse rx="34" ry="11" class="msl" transform="rotate(64)"/></g>` +
        `<circle r="4" class="msc"/></g></g></g>`)
      return { under, light, dim: true }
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

/** Prop colours per mode: [class, property, day, night]. */
const PROP_PAL = [
  ['mcw', 'fill', '#f6ecd8', '#cfc4b0'], ['mwk', 'stroke', '#4a3a2c', '#2a2430'],
  ['mbf', 'fill', '#cc9a63', '#7a5c45'], ['mbs', 'fill', '#b4834f', '#664b39'], ['mbi', 'fill', '#6d4c30', '#2e2422'],
  ['mtp', 'stroke', '#e8d2a4', '#a8977a'], ['mse', 'fill', '#d9534f', '#c8605c'], ['msp', 'fill', '#fff6ee', '#f4e8e4'],
  ['mcg', 'fill', '#5fae6e', '#5fa06c'], ['mpd', 'fill', '#8f97a6', '#4c5262'],
  ['mrb', 'fill', '#e8e2d6', '#b9b2a6'], ['mrn', 'fill', '#d9534f', '#b84a48'], ['mrf', 'fill', '#c9563f', '#9c4636'],
  ['mrw', 'fill', '#bfe3f5', '#5e7fa6'], ['mrr', 'stroke', '#8f97a6', '#6b7282'], ['mrt', 'fill', '#7a5c45', '#4a3a30'],
  ['mgl', 'fill', '#5a4a3c', '#d8d2e6'],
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

/** How far each mood pose reaches at depth 1, measured on the drawings: [behind, in front, up from the feet]. */
const REACH = { pray: [39, 53, 119], back: [47, 47, 112], type: [34, 88, 116], cheer: [40, 53, 116], push: [68, 83, 102], alert: [50, 59, 138], sit: [40, 55, 120], big: [40, 55, 120] }

/** The corner plant's leaves (cats.js PLANT_LEAVES), each as three circles along its middle, [x, y, r]: a kitten
 * or prop that overlaps one would be half hidden, as the plant is painted over everything. */
export const LEAF_DOTS = PLANT_LEAVES.flatMap(([lx, ly, a]) => {
  const r = (a * Math.PI) / 180
  return [[0.25, 11], [0.5, 16], [0.75, 11]].map(([t, rad]) => [lx + 64 * t * Math.sin(r), ly - 64 * t * Math.cos(r), rad])
})

/**
 * What a mood leaves in view once settled, as boxes [left, top, right, bottom] in scene units: each kitten in its
 * end place (REACH by pose, facing and depth) and each prop. The tests hold every box inside a band of CLEAR and
 * off the plant's leaves (LEAF_DOTS). Listening has none: the kittens stand up wherever they are.
 */
export function moodExtents(mood, from) {
  if (mood === 'listen') return []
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
    out.push([SPHERE.x - 44, SPHERE.y - 44, SPHERE.x + 44, SPHERE.y + 44])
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
 * kittens by depth, the plan's props. */
function planSvg(plan, { mode, weather, from, elapsed, world }) {
  const start = (from ?? posesAt(0)).map(q => ({ x: q.x, y: q.y, l: q.l ?? 0, f: q.f ?? 1, p: q.p ?? 'sit' }))
  const shell = sceneShell(mode, weather, undefined, world)
  const F = frames()
  const { cats, T, props } = plan(start)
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
    bigCoat(shell.styleCss),
    MOOD_CSS,
    shell.day(PROP_PAL.map(([c, prop, d]) => `.${c}{${prop}:${d}}`).join('') + `.mdk{opacity:${DIM[0]}}`),
    shell.night(PROP_PAL.map(([c, prop, , nt]) => `.${c}{${prop}:${nt}}`).join('') + `.mdk{opacity:${DIM[1]}}`),
    F.css(),
  ].join('\n')
  return [
    shell.open,
    `<defs>${shell.defs}${moodDefs()}${MOOD_DEFS}</defs>`,
    `<style>${css}</style>`,
    shell.room.back,
    layer.join(''),
    shell.room.front,
    p.over ?? '',
    p.dim ? `<g class="mdm" style="animation-delay:${ctx.at(0)}"><rect width="1600" height="1000" class="mdk"/></g>` : '',
    (p.light ?? []).join(''),
    '</svg>',
  ].join('')
}

/** Whether a style can play the moods (only storybook draws the mood poses). */
export const moodsDrawnBy = style => style === 'storybook' && !!STYLES.storybook
export { COATS }
