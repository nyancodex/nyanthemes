// Storybook kittens: a soft hand-painted picture-book look. Natural kitten proportions (a smaller head,
// a slimmer body, slim legs and a long curling tail), fur painted as a watercolour wash: each fur shape
// is filled with a per-coat vertical gradient (ids `sb-<key>`, light on top, deeper below) and edged with
// a wide faint stroke where the paint pools. Over that sits a thin warm pencil line that breaks here and
// there (a dash pattern). Faces are simple and gentle: round eyes with two glints, a small y mouth, fine
// whiskers, cheek tufts and a faint blush.
//
// How it is built (to fit sixteen poses in the scene's size limit): every pose is drawn ONCE, in <defs>,
// as `sb-<pose>` (sit, meow, walk, run, loaf, sleep, groom, yawn, stretch, knead, belly, crouch, bat,
// leap, boop, back), from shared parts: head `sb-hd` plus a face (composites `sb-h<face>`: o open,
// s sleepy with a slow blink, c closed, h happy, m meow, y yawn, g grooming with tongue, w wide hunting
// eyes), bodies `sb-sb` (sitting), `sb-rb` (standing), `sb-lb` (loaf), crouch base `sb-cb`. A kitten is
// `<use href="#sb-<pose>"/>` inside its `.k-<coat>` group, and the coat reaches the shared drawing
// through inherited CSS variables set by the `.k-<coat>` rules in css(): --fu fur gradient, --fb plain
// fur, --lg/--lf near and far legs, --pw/--pf paws, --tc tail, --e1/--e2 ears, --pe pencil, --po pool,
// --pq pool strength, --ey eyes, --no nose, --mo mouth line, --ld closed-eye line, --st/--so stripes,
// --be/--bo belly, --bi tuxedo bib, --q1/--q2/--qo calico patches, --pt/--pp siamese points, --hl
// bloom, --tw tail shine, --cs chest shadow. Marks a coat lacks stay at opacity 0.
// Selectors cannot reach into a <use>, so every loop here (legs, tail, blink, breathing) is a plain
// class rule, offset per kitten by the inherited `--dl` delay that cats.js sets.
// Night: dark coats (black, tuxedo) get a brighter pencil and a stronger pooled edge, a moonlit rim, so
// they read on the dark floor.
// Coat marks are clipped to `sb-ch` (head), `sb-cs` (sitting body), `sb-cr` (standing body), `sb-cl`
// (loaf), `sb-ck` (back view): change a shape there too.
// Mood poses (alert, pray, type, push, cheer, big, and the perked head `sb-hp`) live apart in MOOD_DEFS,
// exported through moodDefs() and moodCss() for scenes/moods.js alone, so the everyday scene stays small. The magic
// poses (fly, ghost, upright) live apart the same way, in WHIMSY_DEFS (whimsyDefs(), whimsyCss()), drawn only by the
// magic moments in scenes/moods.js.
// Classes here are all two or three letters starting with s, x or t, never a name cats.js uses.
import { blend, INK, PINK, BLUSH, MOUTH, TONGUE } from './common.js'

const SCALE = 1.3
const HEAD = 'M-24 2C-26 -14 -14 -22 0 -22C14 -22 26 -14 24 2L27.5 5.5L23 7.5L24.5 11C16 20 -16 20 -24.5 11L-23 7.5L-27.5 5.5Z'
const RUN_BODY = 'M-38 -26C-38 -38 -20 -42 -4 -41C12 -40 22 -34 22 -24C22 -14 10 -11 -6 -11C-24 -11 -38 -14 -38 -26Z'
const SIT_BODY = 'M-19 0C-25 -14 -19 -38 0 -40C17 -40 24 -18 19 0Z'
const LOAF_BODY = 'M-30 0C-34 -18 -20 -31 -1 -31C17 -31 29 -22 28 -7C28 -2 25 0 21 0Z'
const BACK_BODY = 'M-20 0C-26 -14 -20 -38 0 -40C20 -38 26 -14 20 0Z'
const BACK_HEAD = 'M-22 -2C-24 -16 -13 -24 0 -24C13 -24 24 -16 22 -2C20 10 10 14 0 14C-10 14 -20 10 -22 -2Z'
const BELLY_BODY = 'M-30 -11C-30 -23 -16 -27 -2 -27C12 -27 24 -23 24 -11C24 -2 12 0 -2 0C-16 0 -30 -2 -30 -11Z'

/** Pencil line: warm brown on light fur, the light coat line on dark fur. */
const pencil = c => (c.dark ? c.line : blend(c.line, '#3b2a20', 0.45))
/** Where the wash pools at the edge: a deeper tone of the fur (lighter on dark fur, so it still reads). */
const pool = c => (c.dark ? blend(c.base, '#ffffff', 0.35) : blend(c.line, '#000000', 0.05))

// Small markup helpers. Every shape is one class; the class rules in css() hold the colours.
const W = (d, cls = '') => `<path class="sw${cls ? ` ${cls}` : ''}" d="${d}"/>`
const L = d => `<path class="sl" d="${d}"/>`
const U = (id, tf, cls) => `<use href="#sb-${id}"${tf ? ` transform="${tf}"` : ''}${cls ? ` class="${cls}"` : ''}/>`
const G = (cls, origin, inner) => `<g class="${cls}" style="transform-origin:${origin}">${inner}</g>`
const clip = (id, inner) => `<g clip-path="url(#sb-${id})">${inner}</g>`
const def = (id, inner) => `<g id="sb-${id}">${inner}</g>`

/** A slim leg as two round strokes (pencil under fur) along d, with an outlined paw at [x, y]. */
const limb = (d, far, paw) =>
  `<path class="xo" d="${d}"/><path class="${far ? 'xr' : 'xn'}" d="${d}"/>` +
  (paw ? `<ellipse class="${far ? 'xv' : 'xq'}" cx="${paw[0]}" cy="${paw[1]}" rx="${paw[2] ?? 4.5}" ry="${paw[3] ?? 2.7}"/>` : '')
/** A standing leg from (x, top) straight down to the floor. */
const leg = (x, top, far) => limb(`M${x} ${top}L${x + 1} -3.5`, far, [x + 1.5, -2.6])
/** Toe beans on an upturned paw. */
const beans = (x, y) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${PINK}"/><circle cx="${x - 2.4}" cy="${y - 2.2}" r=".9" fill="${PINK}"/><circle cx="${x + 0.4}" cy="${y - 3}" r=".9" fill="${PINK}"/><circle cx="${x + 2.6}" cy="${y - 2}" r=".9" fill="${PINK}"/>`

/** A long soft tail: pooled edge, wash, then a little shine. */
const tail = d => `<path class="st t1" d="${d}"/><path class="st t2" d="${d}"/><path class="st t3" d="${d}" transform="translate(-.5 -1.5)"/>`

/** A soft ear from base a over tip t to base b, with a pale pink inside. */
function ear(cls, a, t, b, inner = true) {
  const d = `M${a.join(' ')}Q${(a[0] + t[0]) / 2 - 1} ${(a[1] + t[1]) / 2} ${t.join(' ')}Q${(t[0] + b[0]) / 2 + 1} ${(t[1] + b[1]) / 2} ${b.join(' ')}Z`
  const g = [(a[0] + t[0] + b[0]) / 3, (a[1] + t[1] + b[1]) / 3 + 4]
  const m = (p, f) => [p[0] + f * (g[0] - p[0]), p[1] + f * (g[1] - p[1])].map(v => Math.round(v * 10) / 10)
  return W(d, cls) + (inner ? `<path class="si" d="M${m(a, 0.45).join(' ')}L${m(t, 0.4).join(' ')}L${m(b, 0.45).join(' ')}Z"/>` : '') + L(d)
}

// ---------------------------------------------------------------------------------------------------
// Heads and faces.

const HEAD_MARKS = [
  `<path class="ss" d="M-5 -22q1 5 0 8M1 -23v9M7 -22q-1 5 0 8M-26 -2q4 1 7 0M-26 4q4 1 6 0"/>`,
  `<circle class="s1" cx="-18" cy="-15" r="13"/><circle class="s2" cx="20" cy="-17" r="10"/>`,
  `<path class="sz" d="M3 -4q-6 8 -14 11q0 11 14 11q14 0 14 -11q-8 -3 -14 -11z"/>`,
  `<ellipse class="sx" cx="3" cy="7" rx="14" ry="11"/>`,
  // A light bloom where the wash is thinnest, and a soft shade under the chin.
  `<ellipse class="sg" cx="-8" cy="-12" rx="12" ry="6"/><ellipse cx="2" cy="20" rx="26" ry="8" fill="#000" opacity=".07"/>`,
].join('')

/** The head below the ears: wash, coat marks, pencil, blush, nose and whiskers. */
const HEAD_REST = [
  W(HEAD),
  clip('ch', HEAD_MARKS),
  L(HEAD),
  `<ellipse class="su" cx="-12" cy="7" rx="4.5" ry="2.4"/><ellipse class="su" cx="17" cy="7" rx="4.5" ry="2.4"/>`,
  `<path class="so" d="M2.3 4.5h3.4l-1.7 2z"/>`,
  `<path class="sk" d="M18 5q8 -3 16 -2M18 8q8 0 15 3M-11 5q-8 -3 -16 -2M-11 8q-8 0 -15 3"/>`,
].join('')

const HEAD_DEF = def('hd', ear('sa', [-22, -10], [-19, -35], [-5, -20]) + ear('sb', [8, -20], [22, -35], [24, -8]) + HEAD_REST)

const MOUTH_Y = `<path class="sm" d="M4 6.5v2M4 8.5q-2 2 -4 .6M4 8.5q2 2 4 .6"/>`

const eye = (x, wide) =>
  `<ellipse class="se" cx="${x}" cy="-2" rx="4.4" ry="5.2"/>` +
  `<ellipse cx="${x + 0.3}" cy="-1.5" rx="${wide ? 3.4 : 2.5}" ry="${wide ? 4.3 : 3.9}" fill="${INK}"/>` +
  `<circle cx="${x + 1.6}" cy="-4.1" r="1.4" fill="#fff"/><circle cx="${x - 1.3}" cy=".7" r=".75" fill="#fff" opacity=".85"/>` +
  `<path class="sh2" d="M${x - 4.8} -4.2Q${x} -9 ${x + 4.8} -4.2"/>`
const sleepyEye = x =>
  `<ellipse class="se" cx="${x}" cy="-1.6" rx="4.4" ry="4.8"/><ellipse cx="${x + 0.3}" cy="-1" rx="2.3" ry="3.4" fill="${INK}"/>` +
  `<circle cx="${x + 1.5}" cy="-1.6" r="1" fill="#fff"/>` +
  `<path class="sfb" d="M${x - 5.6} -1.8Q${x} -4.4 ${x + 5.6} -1.8V-8.6H${x - 5.6}Z"/><path class="sh2" d="M${x - 5} -2Q${x} -4.6 ${x + 5} -2"/>`

const FACES = {
  o: `<g class="xbk">${eye(-6)}${eye(11)}</g>${MOUTH_Y}`,
  w: `<g class="xbk">${eye(-6, true)}${eye(11, true)}</g>${MOUTH_Y}`,
  s: `<g class="xsb">${sleepyEye(-6)}${sleepyEye(11)}</g>${MOUTH_Y}`,
  c: `<path class="sh" d="M-10.5 -1q4.5 3.6 9 0M6.5 -1q4.5 3.6 9 0"/>${MOUTH_Y}`,
  h: `<path class="sh" d="M-10.5 0q4.5 -5.6 9 0M6.5 0q4.5 -5.6 9 0"/>${MOUTH_Y}`,
  m: `<path class="sh" d="M-10.5 0q4.5 -5.6 9 0M6.5 0q4.5 -5.6 9 0"/><path d="M1.5 9.5q2.5 -1 5 0q0 6 -2.5 6q-2.5 0 -2.5 -6z" fill="${MOUTH}"/><ellipse cx="4" cy="13.6" rx="1.7" ry="1.1" fill="${TONGUE}"/>${MOUTH_Y}`,
  y: `<path class="sh" d="M-11 -5l5 3l-5 3M15 -5l-5 3l5 3"/><path d="M-1 7.5q5 -2.6 10 0q1 12.5 -5 12.5q-6 0 -5 -12.5z" fill="${MOUTH}"/><ellipse cx="4" cy="17.4" rx="3" ry="1.8" fill="${TONGUE}"/><path d="M.4 8.4l1 2.4l1 -2.6M5.6 8.4l1 2.4l1 -2.6" fill="#fff"/>`,
  g: `<path class="sh" d="M-10.5 -1q4.5 3.6 9 0M6.5 -1q4.5 3.6 9 0"/><path d="M2.4 9q1.6 5 3.2 0z" fill="${TONGUE}"/>${MOUTH_Y}`,
}
const FACE_DEFS = Object.entries(FACES).map(([k, face]) => def(`h${k}`, U('hd') + face)).join('')

// ---------------------------------------------------------------------------------------------------
// Bodies.

const SIT_MARKS = [
  `<ellipse class="sy" cx="3" cy="-17" rx="11" ry="18"/>`,
  `<path class="ss" d="M-21 -28q7 1 9 7M-22 -18q7 1 8 6M21 -28q-7 1 -9 7M22 -18q-7 1 -8 6"/>`,
  `<circle class="s1" cx="-14" cy="-28" r="11"/><ellipse class="s2" cx="15" cy="-10" rx="7" ry="7"/>`,
  `<g opacity=".5"><ellipse class="sx" cx="-16" cy="-12" rx="10" ry="12"/></g>`,
  `<ellipse class="sc" cx="3" cy="-38" rx="16" ry="5"/><ellipse cx="-17" cy="-8" rx="8" ry="14" fill="#000" opacity=".06"/>`,
].join('')
const RUN_MARKS = [
  `<ellipse class="sy" cx="-8" cy="-12" rx="24" ry="7"/>`,
  `<path class="ss" d="M-26 -42q3 7 0 13M-16 -43q3 7 0 13M-6 -42q3 6 0 12"/>`,
  `<ellipse class="s1" cx="-22" cy="-35" rx="12" ry="9"/><ellipse class="s2" cx="2" cy="-18" rx="8" ry="6"/>`,
  `<g opacity=".6"><ellipse class="sx" cx="-34" cy="-26" rx="9" ry="14"/></g>`,
  `<ellipse cx="-6" cy="-12" rx="30" ry="5" fill="#000" opacity=".07"/>`,
].join('')
const LOAF_MARKS = [
  `<path class="ss" d="M-20 -29q4 6 2 12M-9 -31q4 6 2 12M2 -31q3 6 1 12"/>`,
  `<ellipse class="s1" cx="-14" cy="-22" rx="12" ry="9"/><ellipse class="s2" cx="8" cy="-8" rx="8" ry="6"/>`,
  `<g opacity=".5"><ellipse class="sx" cx="-26" cy="-10" rx="9" ry="12"/></g>`,
  `<ellipse cx="0" cy="-2" rx="30" ry="5" fill="#000" opacity=".07"/>`,
].join('')

/** Sitting front leg tapering out of the chest: an open outline, so no line crosses the top. */
const front = x => {
  const d = `M${x - 2.5} -19Q${x - 3.5} -9 ${x - 3.5} -3.5Q${x - 3.5} 0 ${x + 0.5} 0Q${x + 4.5} 0 ${x + 4.5} -3.5Q${x + 4.5} -9 ${x + 3.5} -19`
  return `<path class="sn" d="${d}"/><ellipse class="sq" cx="${x + 0.5}" cy="-2.4" rx="4.8" ry="2.6"/><path class="sf" d="${d}"/>`
}
const SIT_TAIL = G('xts', '-16px -4px', tail('M-16 -4C-24 4 4 6 18 0C22 -2 24 -6 21 -8'))
const RUN_TAIL = 'M-34 -30C-50 -32 -60 -44 -54 -58C-51 -64 -46 -63 -46 -59'
const UP_TAIL = 'M-35 -32C-46 -40 -49 -60 -42 -71C-38 -77 -31 -75 -33 -69'

const BODY_DEFS = [
  def('sb', W(SIT_BODY) + clip('cs', SIT_MARKS) + L(SIT_BODY) + `<path class="sf" d="M-16 -2q-3 -13 9 -17" opacity=".5"/>`),
  def('rb', W(RUN_BODY) + clip('cr', RUN_MARKS) + L(RUN_BODY)),
  def('lb', W(LOAF_BODY) + clip('cl', LOAF_MARKS) + L(LOAF_BODY)),
  // Crouch base: low body, folded haunch, low tail, far front leg; the butt wiggles.
  def('cb', G('xwg', '16px -10px',
    limb('M-26 -13Q-36 -6 -25 -3.5', true, [-23, -2.6]) +
    G('xtw', '-34px -20px', tail('M-34 -20C-46 -18 -56 -17 -64 -11')) +
    U('rb', 'translate(0 5) scale(1 .82)') +
    limb('M-24 -12Q-32 -6 -20 -3.5', false, [-18, -2.6])) +
    limb('M13 -11Q17 -6 22 -3.5', true, [24, -2.6])),
].join('')

// ---------------------------------------------------------------------------------------------------
// Poses.

const sitWith = (head, extra = '') => U('sb') + front(-2) + front(8) + extra + SIT_TAIL + head

const POSE_DEFS = {
  sit: sitWith(U('ho', 'translate(4 -50)')),
  meow: sitWith(U('hm', 'translate(4 -51) rotate(-7)')),
  yawn: sitWith(U('hy', 'translate(5 -51) rotate(-13)')),
  // Licking a raised paw: the paw and the head nod together.
  groom: U('sb') + front(-2) + SIT_TAIL +
    G('xgh', '4px -40px', U('hg', 'translate(5 -49) rotate(10)')) +
    G('xgp', '8px -20px', limb('M7 -21Q12 -28 10 -35', false, [10.5, -37, 4.2, 3.4])),
  run: G('xbo', '0 0',
    G('xga', '14px -20px', leg(14, -20, true)) +
    G('xgb', '-28px -20px', leg(-28, -20, true)) +
    G('xtl', '-34px -30px', tail(RUN_TAIL)) +
    U('rb') +
    G('xgc', '9px -16px', leg(9, -16)) +
    G('xgd', '-22px -16px', leg(-22, -16)) +
    U('ho', 'translate(22 -42)')),
  walk: G('xwk', '0 0',
    G('xwa', '14px -20px', leg(14, -20, true)) +
    G('xwb', '-28px -20px', leg(-28, -20, true)) +
    G('xtl', '-35px -32px', tail(UP_TAIL)) +
    U('rb') +
    G('xwb', '9px -16px', leg(9, -16)) +
    G('xwa', '-22px -16px', leg(-22, -16)) +
    U('ho', 'translate(23 -44)')),
  // Nose boop: standing still, neck stretched, eyes shut happily, a heart floating up.
  boop: leg(14, -20, true) + leg(-28, -20, true) + G('xtl', '-35px -32px', tail(UP_TAIL)) + U('rb') + leg(9, -16) + leg(-22, -16) +
    U('hh', 'translate(29 -37) rotate(12)') +
    `<g class="xhe"><path class="xht" d="M30 -66c-2 -4 -8 -3.6 -8 1c0 5 8 9 8 9s8 -4 8 -9c0 -4.6 -6 -5 -8 -1z"/></g>`,
  loaf: U('lb') + `<ellipse class="sq" cx="21" cy="-2.6" rx="5" ry="2.8"/><ellipse class="sq" cx="30" cy="-2.6" rx="5" ry="2.8"/>` +
    G('xtt', '-28px -4px', tail('M-28 -4C-22 4 2 5 13 1')) + U('hs', 'translate(17 -36)'),
  // Kneading: front paws press in turn, eyes shut, a contented little smile.
  knead: U('lb') + G('xk1', '0 0', limb('M18 -13L19 -3.5', false, [20.5, -2.6])) + G('xk2', '0 0', limb('M27 -12L28 -3.5', false, [29.5, -2.6])) +
    G('xtt', '-28px -4px', tail('M-28 -4C-22 4 2 5 13 1')) + U('hh', 'translate(18 -39)'),
  // Curled up asleep, breathing slowly, tail wrapped round the nose.
  sleep: G('xbr', '0 0', U('lb', 'scale(1 .92)') + U('hc', 'translate(17 -15) rotate(26) scale(.95)') +
    `<ellipse class="sq" cx="27" cy="-3" rx="5" ry="2.8"/>` + tail('M-28 -4C-20 5 12 6 26 -1C30 -3 31 -7 28 -9')),
  // Downward cat: rump up, front legs reaching forward on the floor.
  stretch: limb('M-30 -30L-31 -3.5', true, [-29.5, -2.6]) + G('xtl', '-36px -42px', tail('M-36 -42C-44 -54 -40 -70 -30 -74C-25 -75 -23 -71 -26 -69')) +
    limb('M12 -8L44 -3.5', true, [46, -2.6]) + U('rb', 'translate(0 -8) rotate(24 -30 -30)') +
    limb('M-24 -28L-25 -3.5', false, [-23.5, -2.6]) + limb('M17 -6L50 -3.5', false, [52, -2.6]) +
    U('hc', 'translate(22 -23) rotate(10) scale(.95)'),
  crouch: U('cb') + limb('M8 -10Q12 -5 18 -3.5', false, [20, -2.6]) + U('hw', 'translate(26 -24)'),
  // Batting: the near paw swipes at whatever is in front.
  bat: U('cb') + U('hw', 'translate(17 -33) rotate(-6)') + G('xbt', '10px -12px', limb('M10 -12Q26 -18 37 -22', false, [39, -22.5, 3.8, 3.6])),
  leap: limb('M14 -26L34 -19', true, [36, -18.5]) + limb('M-28 -24L-49 -15', true, [-51, -14.5]) +
    tail('M-36 -38C-52 -44 -64 -50 -73 -47') + U('rb', 'translate(0 -12) rotate(-12 -8 -26)') +
    limb('M10 -24L33 -14', false, [35, -13.5]) + limb('M-24 -21L-47 -10', false, [-49, -9.5]) +
    U('hw', 'translate(25 -55) rotate(-8)'),
  // Rolled over: belly up, four paws in the air with toe beans showing.
  belly: G('xtl', '-28px -8px', tail('M-28 -8C-40 -6 -49 -10 -50 -19C-50 -23 -46 -24 -45 -21')) +
    W(BELLY_BODY) + `<ellipse class="sye" cx="-3" cy="-20" rx="18" ry="6.5"/>` + L(BELLY_BODY) +
    G('xpb', '-16px -22px', limb('M-20 -22Q-28 -32 -21 -40', true, [-20.5, -41.5, 3.8, 3.8]) + limb('M-12 -24Q-17 -35 -9 -42', false, [-8.5, -43.5, 3.8, 3.8]) + beans(-8.5, -42.6)) +
    G('xpa', '6px -24px', limb('M1 -25Q-1 -34 5 -39', true, [6, -40.5, 3.8, 3.8]) + limb('M8 -24Q11 -34 15 -38', false, [16, -39.5, 3.8, 3.8]) + beans(16, -38.6)) +
    // Lying on its back, the head tips back too: sideways, crown pointing away from the body, chin to the chest.
    U('hh', 'translate(37 -24) rotate(84) scale(.9)'),
  // Seen from behind on the window seat, watching the sky, tail tip and one ear twitching.
  back: W(BACK_BODY) + clip('ck',
    `<path class="ss" d="M0 -38v12M-14 -30q6 2 8 8M-17 -18q6 2 7 7M14 -30q-6 2 -8 8M17 -18q-6 2 -7 7"/>` +
    `<circle class="s1" cx="-10" cy="-26" r="11"/><ellipse class="s2" cx="12" cy="-12" rx="8" ry="7"/>` +
    `<ellipse cx="0" cy="-36" rx="16" ry="5" fill="#000" opacity=".12"/>`) + L(BACK_BODY) +
    G('xtl', '9px -3px', tail('M9 -3C23 0 31 -8 29 -20C28 -26 23 -27 22 -23')) +
    `<g transform="translate(0 -51)">` +
    ear('sa', [-20, -10], [-17, -35], [-5, -21], false) +
    G('xet', '12px -18px', ear('sb', [5, -21], [17, -35], [20, -10], false)) +
    W(BACK_HEAD) + `<path class="ss" d="M-6 -23q0 6 0 9M0 -24v10M6 -23q0 6 0 9"/>` +
    `<g opacity=".7"><circle class="s1" cx="-12" cy="-12" r="9"/></g><ellipse class="sg" cx="-6" cy="-12" rx="10" ry="5"/>` + L(BACK_HEAD) +
    `<path class="sk" d="M-22 4q-8 -1 -14 1M22 4q8 -1 14 1"/></g>`,
}

const CLIPS =
  `<clipPath id="sb-ch"><path d="${HEAD}"/></clipPath>` +
  `<clipPath id="sb-cr"><path d="${RUN_BODY}"/></clipPath>` +
  `<clipPath id="sb-cs"><path d="${SIT_BODY}"/></clipPath>` +
  `<clipPath id="sb-cl"><path d="${LOAF_BODY}"/></clipPath>` +
  `<clipPath id="sb-ck"><path d="${BACK_BODY}"/></clipPath>`

function defs(coats) {
  const g = coats.map(c => {
    const hi = blend(c.base, '#ffffff', c.dark ? 0.24 : 0.35)
    const lo = c.dark ? blend(c.base, '#000000', 0.12) : blend(c.base, '#7a6a5a', 0.16)
    return `<linearGradient id="sb-${c.key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${c.base}"/><stop offset="1" stop-color="${lo}"/></linearGradient>`
  })
  return g.join('') + CLIPS + HEAD_DEF + FACE_DEFS + BODY_DEFS +
    Object.entries(POSE_DEFS).map(([k, v]) => def(k, v)).join('')
}

/** A coat's CSS variables (see the header for what each one paints). */
function coatVars(c) {
  const fur = `url(#sb-${c.key})`
  const v = {
    fu: fur, fb: c.base, lg: c.points ?? c.base, lf: c.points ?? c.shade,
    pw: c.paws ?? c.points ?? c.base, pf: c.paws ?? c.points ?? c.shade, tc: c.points ?? c.base,
    e1: c.points ?? c.patches?.[0] ?? fur, e2: c.points ?? c.patches?.[1] ?? fur,
    pe: pencil(c), po: pool(c), ey: c.eye, no: c.nose, mo: c.mouth ?? pencil(c), ld: c.dark ? c.eye : INK,
    st: c.stripe, so: c.stripe && 0.75, be: c.belly, bo: c.belly && 0.95, bi: c.belly && c.paws && 0.95,
    q1: c.patches?.[0], q2: c.patches?.[1], qo: c.patches && 0.85, pt: c.points, pp: c.points && 0.6,
    hl: c.dark ? 0.12 : 0.28, tw: c.dark ? 0.1 : 0.22, cs: c.dark ? '#000' : c.line,
  }
  return Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => `--${k}:${x}`).join(';')
}

const CSS = [
  // Painted fur, pencil and coat marks.
  '.sw{fill:var(--fu);stroke:var(--po);stroke-width:2.6px;stroke-opacity:var(--pq,.4);stroke-linejoin:round}',
  '.sl{fill:none;stroke:var(--pe);stroke-width:1.3px;stroke-dasharray:46 4 30 3;stroke-linecap:round;stroke-linejoin:round}',
  '.sf{fill:none;stroke:var(--pe);stroke-width:1.2px;stroke-linecap:round;opacity:.8}',
  '.sa{fill:var(--e1)}.sb{fill:var(--e2)}.si{fill:#f7a8b4;opacity:.7}',
  '.ss{fill:none;stroke:var(--st);stroke-width:3.2px;stroke-linecap:round;opacity:var(--so,0)}',
  '.sy{fill:var(--be);opacity:var(--bo,0)}.sz{fill:var(--be);opacity:var(--bi,0)}.sye{fill:var(--be,#fff);opacity:var(--bo,.3)}',
  '.s1{fill:var(--q1);opacity:var(--qo,0)}.s2{fill:var(--q2);opacity:var(--qo,0)}.sx{fill:var(--pt);opacity:var(--pp,0)}',
  '.sg{fill:#fff;opacity:var(--hl)}.sc{fill:var(--cs);opacity:.18}',
  `.su{fill:${BLUSH};opacity:.3}.so{fill:var(--no);stroke:var(--no);stroke-width:.6px;stroke-linejoin:round}`,
  '.sm{fill:none;stroke:var(--mo);stroke-width:1.1px;stroke-linecap:round}',
  '.sk{fill:none;stroke:var(--pe);stroke-width:.8px;stroke-linecap:round;opacity:.5}',
  `.se{fill:var(--ey)}.sh2{fill:none;stroke:${INK};stroke-width:1.4px;stroke-linecap:round}`,
  '.sh{fill:none;stroke:var(--ld);stroke-width:1.8px;stroke-linecap:round;stroke-linejoin:round}',
  '.sfb{fill:var(--fb)}.sn{fill:var(--lg)}.sq{fill:var(--pw)}',
  // Legs and tails.
  '.xo{fill:none;stroke:var(--pe);stroke-width:9.4px;stroke-linecap:round;stroke-opacity:.8}',
  '.xn,.xr{fill:none;stroke:var(--lg);stroke-width:7px;stroke-linecap:round}.xr{stroke:var(--lf)}',
  '.xq,.xv{fill:var(--pw);stroke:var(--pe);stroke-width:.9px;stroke-opacity:.8}.xv{fill:var(--pf)}',
  '.st{fill:none;stroke-linecap:round}.t1{stroke:var(--po);stroke-width:10.5px;opacity:.55}.t2{stroke:var(--tc);stroke-width:8px}.t3{stroke:#fff;stroke-width:2.5px;opacity:var(--tw)}',
  `.xht{fill:${BLUSH};opacity:.85}`,
  // Loops. Each is offset per kitten by the inherited --dl delay.
  '.xbo,.xwk,.xga,.xgb,.xgc,.xgd,.xwa,.xwb,.xtl,.xts,.xtt,.xtw,.xbk,.xsb,.xbr,.xgh,.xgp,.xk1,.xk2,.xwg,.xbt,.xpa,.xpb,.xhe,.xet{animation:1s ease-in-out infinite alternate;animation-delay:var(--dl,0s)}',
  '.xbo{animation-name:sbob;animation-duration:.42s}',
  '@keyframes sbob{from{transform:translateY(0) rotate(.5deg)}to{transform:translateY(-4px) rotate(-1.5deg)}}',
  '.xgb,.xgc{animation-name:slf;animation-duration:.34s}.xga,.xgd{animation-name:slb;animation-duration:.34s}',
  '@keyframes slf{from{transform:rotate(-34deg)}to{transform:rotate(30deg)}}',
  '@keyframes slb{from{transform:rotate(28deg)}to{transform:rotate(-32deg)}}',
  '.xwk{animation-name:swk;animation-duration:.45s}',
  '@keyframes swk{from{transform:translateY(0)}to{transform:translateY(-1.5px)}}',
  '.xwa{animation-name:swa;animation-duration:.9s}.xwb{animation-name:swa;animation-duration:.9s;animation-direction:alternate-reverse}',
  '@keyframes swa{from{transform:rotate(-22deg)}to{transform:rotate(20deg)}}',
  '.xtl{animation-name:stl;animation-duration:2.8s}',
  '@keyframes stl{from{transform:rotate(-8deg)}to{transform:rotate(8deg)}}',
  // A tail lying on the floor only lifts its tip a little, never dips below the floor.
  '.xts,.xtt{animation-name:sts;animation-duration:3.4s}',
  '@keyframes sts{from{transform:rotate(-5deg)}to{transform:rotate(0deg)}}',
  '.xtw{animation-name:stw;animation-duration:.7s}',
  '@keyframes stw{from{transform:rotate(-6deg)}to{transform:rotate(7deg)}}',
  '.xbk{transform-origin:2.5px -2px;animation:sbk 5.3s linear infinite;animation-delay:var(--dl,0s)}',
  '@keyframes sbk{0%,95%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}',
  // The slow blink: a cat saying it is at ease.
  '.xsb{transform-origin:2.5px -1.6px;animation:ssb 7s ease-in-out infinite;animation-delay:var(--dl,0s)}',
  '@keyframes ssb{0%,66%,100%{transform:scaleY(1)}76%,86%{transform:scaleY(.12)}}',
  '.xbr{animation-name:sbr;animation-duration:3.2s}',
  '@keyframes sbr{from{transform:scale(1,1)}to{transform:scale(1.02,1.05)}}',
  '.xgh{animation-name:sgh;animation-duration:.6s}.xgp{animation-name:sgp;animation-duration:.6s}',
  '@keyframes sgh{from{transform:rotate(0deg)}to{transform:rotate(5deg)}}',
  '@keyframes sgp{from{transform:rotate(-10deg)}to{transform:rotate(6deg)}}',
  '.xk1,.xk2{animation-name:skn;animation-duration:.8s}.xk2{animation-direction:alternate-reverse}',
  '@keyframes skn{from{transform:translateY(0)}to{transform:translateY(-3.5px)}}',
  '.xwg{animation-name:swg;animation-duration:.5s}',
  '@keyframes swg{from{transform:rotate(-2deg)}to{transform:rotate(2.5deg)}}',
  '.xbt{animation-name:sbt;animation-duration:.45s}',
  '@keyframes sbt{from{transform:rotate(14deg)}to{transform:rotate(-22deg)}}',
  '.xpa,.xpb{animation-name:spw;animation-duration:1.3s}.xpb{animation-direction:alternate-reverse}',
  '@keyframes spw{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}',
  '.xhe{animation:she 2.6s ease-out infinite;animation-delay:var(--dl,0s)}',
  '@keyframes she{0%{transform:translateY(4px);opacity:0}25%{opacity:1}100%{transform:translateY(-14px);opacity:0}}',
  '.xet{animation:set 6s linear infinite;animation-delay:var(--dl,0s)}',
  '@keyframes set{0%,88%,96%,100%{transform:rotate(0deg)}91%{transform:rotate(-14deg)}}',
].join('\n')

// ---------------------------------------------------------------------------------------------------
// Mood poses: only the mood scenes (scenes/moods.js) draw these, so the everyday scene does not carry
// them. alert (sitting tall, ears perked, listening), pray (eyes shut, paws together), type (at a little
// laptop, paws tapping), push (leaning into the kitten ahead), cheer (one paw waving), and big (the
// merged cat; its patchwork coat is the `k-big` rule in moodCss). Same parts and coat variables as above.

// Listening: taller, pricked ears and wide eyes, the head tilting now and then.
const PERK_DEF = def('hp', ear('sa', [-22, -10], [-23, -43], [-5, -20]) + ear('sb', [8, -20], [26, -43], [24, -8]) + HEAD_REST + FACES.w)

/** A little laptop: the deck in front of the kitten, the lid's back (with a paw on it) toward us. */
const LAPTOP = `<path class="tkb" d="M17 0H63L58 -7H22Z"/><path class="tkk" d="M26 -4.5h28M30 -2h22"/>` +
  `<path class="tks" d="M44 -7L62 -7L67 -38L49 -38Z"/><circle class="tkp" cx="56" cy="-23" r="3"/>` +
  `<circle class="tkp" cx="52.6" cy="-27.4" r="1.3"/><circle class="tkp" cx="55.6" cy="-29.2" r="1.3"/><circle class="tkp" cx="58.8" cy="-28.2" r="1.3"/>`

const MOOD_DEFS = {
  alert: U('sb') + front(-2) + front(8) + SIT_TAIL + G('xlt', '4px -36px', U('hp', 'translate(4 -55) rotate(-4)')) +
    `<g class="xlw"><path class="tlw" d="M33 -100q6 5 0 12M39 -105q12 10 0 22"/></g>`,
  pray: U('sb') + SIT_TAIL + U('hc', 'translate(4 -53) rotate(-5)') +
    limb('M-2 -20Q-4 -27 4 -31', true, [5, -32, 3.6, 3.4]) + limb('M10 -20Q13 -26 7 -30', false, [6.5, -31.5, 3.6, 3.4]),
  type: U('sb') + SIT_TAIL + LAPTOP +
    G('xty', '4px -20px', limb('M4 -20Q16 -14 29 -9', true, [30.5, -8.6, 3.8, 2.8])) +
    U('ho', 'translate(9 -49) rotate(9)') +
    G('xtz', '12px -19px', limb('M12 -19Q23 -13 38 -9', false, [39.5, -8.6, 3.8, 2.8])),
  push: limb('M-28 -20L-41 -4', true, [-42, -2.6]) + limb('M14 -25L45 -27', true, [47, -27, 3.8, 3.4]) +
    G('xtl', '-35px -32px', tail(UP_TAIL)) + U('rb', 'rotate(-5 0 -20)') +
    limb('M-22 -16L-34 -4', false, [-35, -2.6]) + limb('M10 -21L46 -22', false, [48, -22, 3.8, 3.4]) +
    U('hw', 'translate(23 -38) rotate(12)'),
  cheer: U('sb') + front(-2) + SIT_TAIL + U('hh', 'translate(4 -51) rotate(-6)') +
    G('xwv', '8px -22px', limb('M8 -22Q17 -38 13 -52', false, [13, -54, 4.2, 3.6])),
  big: U('sb') + front(-2) + front(8) + SIT_TAIL + U('hh', 'translate(4 -50)'),
}

const MOOD_CSS = [
  '.tlw{fill:none;stroke:var(--pe);stroke-width:2px;stroke-linecap:round;opacity:.7}',
  '.tkb{fill:#d9dde4;stroke:#7d8594;stroke-width:1px}.tkk{fill:none;stroke:#8a93a3;stroke-width:1.6px;stroke-dasharray:2.5 1.5}',
  '.tks{fill:#c4cad6;stroke:#7d8594;stroke-width:1px}.tkp{fill:#9aa3b3}',
  '.xlt,.xlw,.xty,.xtz,.xwv{animation:1s ease-in-out infinite alternate;animation-delay:var(--dl,0s)}',
  // Listening: a slow curious tilt, the sound arcs breathing in and out.
  '.xlt{animation-name:slt;animation-duration:3.2s}',
  '@keyframes slt{0%,40%{transform:rotate(0deg)}70%,100%{transform:rotate(-7deg)}}',
  '.xlw{animation-name:slw;animation-duration:1.8s}',
  '@keyframes slw{from{opacity:.15}to{opacity:.9}}',
  // Typing: the two front paws tap in turn.
  '.xty,.xtz{animation-name:sty;animation-duration:.4s}.xtz{animation-direction:alternate-reverse}',
  '@keyframes sty{from{transform:translateY(0)}to{transform:translateY(-4px)}}',
  '.xwv{animation-name:swv;animation-duration:.7s}',
  '@keyframes swv{from{transform:rotate(-16deg)}to{transform:rotate(14deg)}}',
].join('\n')

/** The mood poses' defs (ids `sb-<pose>`, plus the perked head `sb-hp`) and their rules. */
export function moodDefs() {
  return PERK_DEF + Object.entries(MOOD_DEFS).map(([k, v]) => def(k, v)).join('')
}
export const MOOD_POSES = Object.keys(MOOD_DEFS)
export function moodCss() {
  return MOOD_CSS
}

// ---------------------------------------------------------------------------------------------------
// Magic poses: drawn only by the magic-moment scene, so the everyday scene does not carry them.
// fly (soaring like a superhero, a little red cape streaming), ghost (see-through, floating, paws drooping
// forward, a soft glow), upright (strolling on two hind legs, front paws swinging like arms).

const CAPE = 'M10 -40C-4 -48 -22 -56 -44 -58C-40 -54 -44 -50 -52 -48C-36 -44 -18 -40 -4 -38Z'
const WHIMSY_DEFS = {
  fly: G('xfy', '0 -30px',
    limb('M14 -30L46 -36', true, [48, -36.5, 4.2, 3.2]) + limb('M-28 -26L-58 -23', true, [-60, -23, 4.2, 3.2]) +
    G('xtl', '-36px -32px', tail('M-36 -32C-52 -30 -66 -36 -78 -31C-82 -29 -82 -25 -78 -25')) +
    G('xcp', '8px -40px', `<path class="tcp" d="${CAPE}"/><path class="tcl" d="M0 -42C-14 -48 -28 -52 -42 -54"/>`) +
    U('rb') + '<circle class="tcp" cx="12" cy="-38" r="3.2"/>' +
    limb('M10 -27L45 -27', false, [47, -27, 4.2, 3.2]) + limb('M-24 -22L-56 -16', false, [-58, -16, 4.2, 3.2]) +
    U('hh', 'translate(28 -46) rotate(-6)')),
  ghost: G('xgo', '0 0',
    `<ellipse fill="url(#sb-gh)" cx="2" cy="-36" rx="52" ry="56"/>` +
    `<g opacity=".62">` + U('sb') + G('xts', '-16px -4px', tail('M-16 -4C-26 2 -30 12 -22 18C-16 22 -12 16 -16 12')) +
    U('hc', 'translate(4 -52) rotate(-4)') +
    limb('M0 -30Q10 -34 16 -29', true, [17, -27.5, 3.8, 3]) + limb('M8 -29Q18 -32 24 -26', false, [25, -24.5, 3.8, 3]) + `</g>`),
  upright: G('xup', '0 0',
    G('xua', '-6px -40px', limb('M-6 -40Q-10 -32 -9 -25', true, [-9, -23.5, 3.8, 3.2])) +
    G('xul', '-2px -14px', limb('M-2 -14L-3 -3.5', true, [-1.5, -2.6])) +
    G('xtl', '-12px -18px', tail('M-12 -18C-28 -18 -36 -32 -32 -44C-30 -50 -24 -49 -25 -45')) +
    U('sb', 'translate(0 -12) scale(.92 1.02)') +
    G('xur', '6px -14px', limb('M6 -14L7 -3.5', false, [8.5, -2.6])) +
    G('xub', '10px -40px', limb('M10 -40Q14 -32 13 -25', false, [13, -23.5, 3.8, 3.2])) +
    U('ho', 'translate(4 -63)')),
}

const WHIMSY_CSS = [
  '.tcp{fill:#d9534f;stroke:#a83a36;stroke-width:1.2px;stroke-linejoin:round}.tcl{fill:none;stroke:#b8443f;stroke-width:1px;opacity:.6}',
  '.xfy,.xcp,.xgo,.xup,.xul,.xur,.xua,.xub{animation:1s ease-in-out infinite alternate;animation-delay:var(--dl,0s)}',
  // Flying: a gentle rise and dip, the cape rippling.
  '.xfy{animation-name:sfy;animation-duration:1.6s}',
  '@keyframes sfy{from{transform:translateY(0) rotate(-2deg)}to{transform:translateY(-6px) rotate(1deg)}}',
  '.xcp{animation-name:scp;animation-duration:.5s}',
  '@keyframes scp{from{transform:scaleY(.86) skewX(4deg)}to{transform:scaleY(1.12) skewX(-4deg)}}',
  // Ghost: drifting up and down, slowly.
  '.xgo{animation-name:sgo;animation-duration:2.4s}',
  '@keyframes sgo{from{transform:translateY(0)}to{transform:translateY(-12px)}}',
  // Upright: a little bounce per step, legs and arms swinging in turn.
  '.xup{animation-name:sup;animation-duration:.45s}',
  '@keyframes sup{from{transform:translateY(0)}to{transform:translateY(-2px)}}',
  '.xul,.xub{animation-name:sul;animation-duration:.9s}.xur,.xua{animation-name:sul;animation-duration:.9s;animation-direction:alternate-reverse}',
  '@keyframes sul{from{transform:rotate(-22deg)}to{transform:rotate(22deg)}}',
].join('\n')

/** The magic poses' defs (ids `sb-fly`, `sb-ghost`, `sb-upright`) and their rules. */
export function whimsyDefs() {
  return '<radialGradient id="sb-gh"><stop offset="0" stop-color="#f2f6ff" stop-opacity=".55"/><stop offset="1" stop-color="#f2f6ff" stop-opacity="0"/></radialGradient>' +
    Object.entries(WHIMSY_DEFS).map(([k, v]) => def(k, v)).join('')
}
export const WHIMSY_POSES = Object.keys(WHIMSY_DEFS)
export function whimsyCss() {
  return WHIMSY_CSS
}

export default {
  scale: SCALE,
  top: 86,
  shadow: 28,
  /** Nose reach in the boop pose (unscaled): two booping kittens stand this far either side of the middle. */
  reach: 36,
  /** Where the sleeping kitten's z's start (unscaled height). */
  zTop: 44,
  poses: Object.keys(POSE_DEFS),
  defs,
  catClass: c => `k-${c.key}`,
  /** night(rules) wraps rules for the moonlit room; dark coats get a moonlit rim there. */
  css: (coats, night) => [
    CSS,
    coats.map(c => `.k-${c.key}{${coatVars(c)}}`).join(''),
    night(coats.filter(c => c.dark).map(c => `.k-${c.key}{--pe:${blend(c.line, '#ffffff', 0.35)};--po:${blend(c.base, '#ffffff', 0.55)};--pq:.75;--hl:.2}`).join('')),
  ].join('\n'),
  pose: name => U(name),
}
