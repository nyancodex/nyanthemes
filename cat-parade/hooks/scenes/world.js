// The world outside the window: the seasons, the time of day, the moon, and the weather they bring, as one
// step counter that hooks/register.tsx moves on every few minutes (the weatherMinutes setting; scenes/director.js
// keeps the step in the scene as `world`). Not the real date or time: a storybook year that turns while you work.
//
// A step is one time of day. TIMES.length (3) make a day, DAYS (4) a season, SEASONS (4) a year: WORLD_STEPS
// (48) in all, then the year starts over. worldOf(step) says what a step is: { season, day, time, moon, weather }.
// - time: 0, 1 or 2. The room follows the app's light or dark mode, not the world (the app picks the dark room
//   behind the chat), so each time of day has a day face (morning, noon, golden afternoon), drawn in light mode,
//   and a night face (dusk, deep night, before dawn), drawn in dark mode. Only the window and the light it throws
//   (the beam) change with it: the room's own surfaces never do, so the chat over them reads the same.
// - moon: 0 to 7, new moon (0) to full (4) and back, one phase a day: two moon months a year. A fuller moon throws
//   a brighter moonbeam.
// - weather: SEASON_WEATHER[season][step in the season]: no snow outside winter.
// - place: placeOf(step, weather): the room, or the garden (scenes/garden.js) on the fair days of spring, summer and
//   autumn, but for the third time of each day (they come in for the afternoon, and before dawn). Rain, snow and
//   winter keep them in, so no rain or snow is ever drawn over the whole picture behind the chat.
//
// The drawing, used by cats.js room() and sceneShell when a world is given (world null: the window as it always
// was, the shipped everyday scene unchanged):
// - worldCss: the sky, beam, hill and tree colours (day and night rules, laid where the weather's went), and the
//   visitors' motion (WORLD_CSS).
// - worldWindow: inside the window's clip, the sun or the moon, stars, the hill in its season, the tree outside,
//   and the visitors. worldSill: the sill pot in its season.
//
// Weight: the app holds a scene still when it finds it too heavy, so the window keeps to cats.js WINDOW_BUDGET
// animated elements in all, the weather's included: worldWindow gets what the weather leaves (`spare`) and hands it
// out in order (the bird, the meteor, the fireflies, then up to four twinkling stars). Every visitor is one
// animated element moving slowly, mostly off the glass: a glide or a slow fade, never a flash.
//
// To change: the year's shape in SEASONS / DAYS / TIMES, the weather in SEASON_WEATHER, colours in SKY, BEAM,
// HILL and TREE_PAL, places in SUN_AT / MOON_AT / STARS and the tree in treeSvg, visitors in WORLD_CSS and
// worldWindow.
import { blend, n, rng } from './kittens/common.js'

export const SEASONS = ['spring', 'summer', 'autumn', 'winter']
/** Days in a season. */
export const DAYS = 4
/** The times of a day: [day face (light mode), night face (dark mode)]. */
export const TIMES = [['morning', 'dusk'], ['noon', 'night'], ['afternoon', 'before dawn']]
/** Moon phases, new to full and back, one a day. */
export const MOON_PHASES = 8
/** Steps in a year. */
export const WORLD_STEPS = SEASONS.length * DAYS * TIMES.length

/** The weather at each step of a season, one per time of day (DAYS × TIMES.length): mostly fair, no snow but in winter. */
export const SEASON_WEATHER = {
  spring: ['clear', 'cloudy', 'rain', 'cloudy', 'clear', 'clear', 'wind', 'cloudy', 'rain', 'clear', 'clear', 'cloudy'],
  summer: ['clear', 'clear', 'cloudy', 'clear', 'clear', 'rain', 'clear', 'wind', 'clear', 'clear', 'cloudy', 'clear'],
  autumn: ['wind', 'cloudy', 'rain', 'cloudy', 'wind', 'clear', 'cloudy', 'rain', 'rain', 'wind', 'clear', 'cloudy'],
  winter: ['cloudy', 'snow', 'snow', 'cloudy', 'clear', 'snow', 'wind', 'cloudy', 'snow', 'clear', 'clear', 'snow'],
}

/** Where the kittens are: 'room' or 'garden'. */
export const PLACES = ['room', 'garden']

/** Where the kittens are at step `world` in `weather` (null world: the room). Out in the garden on fair steps (clear,
 * cloudy, wind) of spring, summer and autumn, but for each day's third time; in the room otherwise. */
export function placeOf(world, weather) {
  if (world === null || world === undefined) return 'room'
  const w = worldOf(world)
  if (w.season === 'winter' || w.time === 2) return 'room'
  return weather === 'clear' || weather === 'cloudy' || weather === 'wind' ? 'garden' : 'room'
}

/** What step `step` of the year is (any integer: it wraps). */
export function worldOf(step) {
  const s = ((Math.floor(step) % WORLD_STEPS) + WORLD_STEPS) % WORLD_STEPS
  const perSeason = DAYS * TIMES.length
  const season = SEASONS[Math.floor(s / perSeason)]
  const day = Math.floor(s / TIMES.length)
  return { step: s, season, day, time: s % TIMES.length, moon: day % MOON_PHASES, weather: SEASON_WEATHER[season][s % perSeason] }
}

/** The step the clock has at ms, stepMs per step: where a session with no world yet starts the year. */
export const worldAt = (ms, stepMs) => Math.floor(Math.max(0, ms) / Math.max(1, stepMs)) % WORLD_STEPS

/** How much of the moon is lit, 0 (new) to 1 (full). */
export const moonLight = moon => (1 - Math.cos((moon / MOON_PHASES) * 2 * Math.PI)) / 2

// ---------------------------------------------------------------------------------------------------
// Colours. Day faces are drawn in light mode, night faces in dark mode; the noon and night faces are the window's
// shipped colours (cats.js PAL), so a clear noon or a clear night looks as it always did.

/** The sky [top, horizon] per time of day. */
const SKY = {
  day: [['#a7cbea', '#fbe0c8'], ['#9fd0f0', '#e3f3fb'], ['#a1b6da', '#fbd49e']],
  night: [['#1e1c48', '#5e4068'], ['#0e1230', '#26306a'], ['#0c1534', '#2c4a70']],
}
/** The light through the window per time of day: [colour, opacity]; at night times the moon's light. */
const BEAM = {
  day: [['#ffe2c0', 0.45], ['#fff3d0', 0.55], ['#ffd59a', 0.5]],
  night: [['#d0b8e8', 0.16], ['#b4c2f2', 0.22], ['#aac6ea', 0.18]],
}
/** The beam's shipped opacity (cats.js PAL_OPACITY rbx): the weather's beam is a share of it. */
const BEAM_BASE = { day: 0.55, night: 0.22 }
/** How far the weather's grey sky covers the time of day's colours. */
const OVERCAST = { clear: 0, cloudy: 0.6, rain: 0.75, snow: 0.6, wind: 0.3 }
/** The hill's colour per season: [day, night] (the shipped hill is spring's; winter's is the snow's). */
const HILL = { spring: ['#bfe0b0', '#141a3c'], summer: ['#a6d496', '#13203a'], autumn: ['#e2c890', '#251d36'], winter: ['#f3f6fa', '#9aa2c2'] }
/** The tree outside per season: [trunk, leaves, leaf shade, accent (blossom, light leaves, gold, snow)], by day. */
const TREE_PAL = {
  spring: ['#8a6a52', '#a8d48e', '#86bb74', '#f7b9ca'],
  summer: ['#7e5f48', '#6fae62', '#5a9852', '#93c97e'],
  autumn: ['#7e5f48', '#e39a4e', '#c8743c', '#f2c45a'],
  winter: ['#7a6656', '#7a6656', '#7a6656', '#ffffff'],
}
/** The night sky the tree's colours sink toward after dark. */
const NIGHT_TREE = '#101634'

/**
 * The world's colour rules { day, night } for step `world` in `weather`, laid over the room palette where the
 * weather's own rules (cats.js weatherCss) would go. wpal: cats.js WEATHER_PAL[weather] ({ day, night }: [sky top,
 * sky horizon, cloud, beam opacity] or null).
 */
export function worldCss(world, weather, wpal) {
  const w = worldOf(world)
  const out = {}
  for (const face of ['day', 'night']) {
    const [top, low] = SKY[face][w.time]
    const [beam, glow] = BEAM[face][w.time]
    const wx = wpal?.[face] ?? null
    const mix = wx ? (OVERCAST[weather] ?? 0.6) : 0
    let opacity = glow * (wx ? wx[3] / BEAM_BASE[face] : 1)
    if (face === 'night') opacity *= 0.35 + 0.65 * moonLight(w.moon)
    const hill = weather === 'snow' ? HILL.winter : HILL[w.season]
    const [trunk, leaf, shade, accent] = TREE_PAL[w.season].map(c => (face === 'night' ? blend(c, NIGHT_TREE, 0.6) : c))
    out[face] = [
      `.rs1{stop-color:${wx ? blend(top, wx[0], mix) : top}}.rs2{stop-color:${wx ? blend(low, wx[1], mix) : low}}`,
      wx ? `.rcl{fill:${wx[2]}}` : '',
      `.rbm{stop-color:${beam}}.rbx{opacity:${n(opacity)}}`,
      `.rhl{fill:${hill[face === 'day' ? 0 : 1]}}`,
      `.wtk{fill:${trunk}}.wtb{stroke:${trunk}}.wc1{fill:${leaf}}.wc2{fill:${shade}}.wca{fill:${accent}}`,
    ].join('')
  }
  return out
}

/** The visitors' motion (only in a scene with a world). Each is one element, off the glass most of its loop. A new
 * picture (every mood, the walk home, every world step) starts every animation over, so each visitor's turn on the
 * glass is in the middle of its loop, never at the start: a busy turn shows no bird every few seconds, and the
 * first one comes half a loop after the room settles. */
export const WORLD_CSS = [
  // A bird gliding across now and then (about 8 s of every 53: 50% to 65%).
  '.wbd{animation:wbd 53s linear infinite}',
  '@keyframes wbd{0%,50%{transform:translate(1150px,158px)}54%{transform:translate(1232px,146px)}58%{transform:translate(1312px,152px)}' +
    '62%{transform:translate(1394px,138px)}65%,100%{transform:translate(1450px,132px)}}',
  // A meteor: a slow small fade along a short path (about 3 s of every 37: 50% to 58%), never a flash.
  '.wmt{animation:wmt 37s ease-in-out infinite}',
  '@keyframes wmt{0%,50%{opacity:0;transform:translate(1396px,106px)}53%{opacity:.8}58%,100%{opacity:0;transform:translate(1296px,148px)}}',
  // Fireflies drifting and glowing softly, back and forth.
  '.wff{animation:wff 7s ease-in-out infinite alternate}',
  '@keyframes wff{from{opacity:.25;transform:translate(0,0)}to{opacity:.9;transform:translate(7px,-9px)}}',
].join('\n')

// ---------------------------------------------------------------------------------------------------
// The window's contents (its clip box is 1180..1420 by 90..320; the bars cross at x 1300 and y 205).

/** Where the sun sits per time of day by day, and the moon per time by night: [x, y, r]. Left of the tree. */
const SUN_AT = [[1228, 240, 22], [1254, 128, 20], [1328, 168, 22]]
const MOON_AT = [[1230, 238, 20], [1250, 130, 22], [1334, 128, 17]]
/** Stars [x, y]: the ones near the moon are left out. */
const STARS = [[1192, 112], [1214, 168], [1238, 100], [1268, 186], [1282, 112], [1316, 100], [1330, 190], [1352, 112],
  [1206, 224], [1262, 240], [1318, 246], [1366, 98], [1226, 136], [1296, 218], [1346, 232]]

/** The sun at [x, y, r]: a soft glow and a disc (warmer low in the sky). Also the garden's (garden.js). */
export function sunSvg([x, y, r], time) {
  const fill = time === 1 ? '#fff6cf' : '#ffe0a6'
  return `<circle cx="${x}" cy="${y}" r="${r * 1.9}" fill="${fill}" opacity=".28"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
}

/** The moon in its phase: the dark of the disc faintly, and the lit part (waxing lit on the right). A new moon is
 * not drawn at all (on a dusk sky even a faint disc reads as a ghost moon). */
export function moonSvg([x, y, r], moon) {
  const theta = (moon / MOON_PHASES) * 2 * Math.PI
  const out = moon === 0 ? [] : [`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity=".05"/>`]
  if (moon !== 0) {
    // From the top along the lit limb to the bottom, then back along the terminator (an ellipse of rx |cos θ|·r).
    const waxing = moon < MOON_PHASES / 2
    const rx = n(Math.abs(Math.cos(theta)) * r)
    const gibbous = Math.cos(theta) < 0
    const limb = waxing ? 1 : 0
    const back = waxing === gibbous ? 1 : 0
    out.push(`<path d="M${x} ${y - r}A${r} ${r} 0 0 ${limb} ${x} ${y + r}A${rx} ${r} 0 0 ${back} ${x} ${y - r}z" fill="#f6efd2"/>`)
  }
  return out.join('')
}

/** The tree outside the window's right edge, in its season (bare with snow on its branches in winter). */
function treeSvg(season, r) {
  const out = ['<path d="M1397 320q5 -64 1 -128h11q-4 64 3 128z" class="wtk"/>']
  const branches = season === 'winter'
    ? 'M1402 252q-18 -10 -30 -34M1386 230q-10 -4 -14 -16M1404 226q14 -12 16 -30M1401 200q-16 -18 -18 -44M1388 170q-12 -6 -16 -18M1403 194q8 -20 4 -52M1406 160q10 -8 14 -22'
    : 'M1402 240q-16 -10 -26 -30M1404 218q12 -10 14 -26'
  out.push(`<path d="${branches}" class="wtb" stroke-width="${season === 'winter' ? 3 : 4}" stroke-linecap="round" fill="none"/>`)
  if (season === 'winter') {
    // Snow lying along the branches.
    out.push('<g class="wca"><ellipse cx="1376" cy="216" rx="7" ry="2.4"/><ellipse cx="1418" cy="200" rx="6" ry="2.2"/><ellipse cx="1386" cy="160" rx="7" ry="2.4"/>' +
      '<ellipse cx="1407" cy="146" rx="5" ry="2"/><ellipse cx="1374" cy="236" rx="5" ry="2"/><ellipse cx="1404" cy="320" rx="16" ry="4"/></g>')
    return out.join('')
  }
  out.push('<g class="wc1"><circle cx="1400" cy="150" r="30"/><circle cx="1374" cy="178" r="22"/><circle cx="1418" cy="186" r="24"/><circle cx="1390" cy="126" r="20"/><circle cx="1424" cy="138" r="18"/></g>')
  out.push('<g class="wc2"><circle cx="1408" cy="198" r="16"/><circle cx="1380" cy="194" r="13"/><circle cx="1426" cy="166" r="12"/></g>')
  const dots = []
  const count = season === 'summer' ? 5 : 11
  for (let k = 0; k < count; k++) {
    const a = r() * 2 * Math.PI
    const d = 8 + r() * 40
    const x = Math.round(1398 + Math.cos(a) * d)
    const y = Math.round(160 + Math.sin(a) * d * 0.8)
    dots.push(season === 'summer' ? `<circle cx="${x}" cy="${y}" r="5" opacity=".7"/>` : `<circle cx="${x}" cy="${y}" r="${season === 'spring' ? 2.6 : 3.4}"/>`)
  }
  if (season === 'autumn') {
    // A few leaves already down on the hill.
    dots.push('<ellipse cx="1372" cy="306" rx="4" ry="2"/><ellipse cx="1388" cy="312" rx="4" ry="2"/><ellipse cx="1350" cy="310" rx="3.5" ry="1.8"/>')
  }
  out.push(`<g class="wca">${dots.join('')}</g>`)
  return out.join('')
}

/**
 * Inside the window's clip for step `world` in `weather`: by day the sun, the shipped drifting clouds (`clouds`, one
 * animated group, already counted) and the hill; by night the stars, a meteor and the moon in its phase over the
 * hill; the weather's cloud deck (`deck`, from cats.js: far off, so behind the tree); the tree; then a bird by day
 * and fireflies on summer nights. What falls or blows past (rain, snow, leaves) cats.js lays over all of it.
 * `spare`: the animated elements the weather leaves the window (cats.js WINDOW_BUDGET), handed out to the visitors in
 * order, then to twinkling stars (four at most; the other stars stay still).
 */
export function worldWindow(world, weather, spare, clouds, deck = '') {
  const w = worldOf(world)
  const r = rng(5113 + w.step)
  let left = spare
  const take = want => {
    if (!want || left <= 0) return false
    left--
    return true
  }
  const open = weather === 'clear' || weather === 'wind'
  const lit = open || weather === 'cloudy'
  const bird = take(weather === 'clear' || weather === 'cloudy')
  const meteor = take(open)
  const flies = take(w.season === 'summer' && weather !== 'rain')
  const moon = MOON_AT[w.time]
  const stars = open ? STARS.filter(([x, y]) => Math.hypot(x - moon[0], y - moon[1]) > moon[2] + 10) : []
  const twinkle = Math.min(4, left)
  const hill = (path, fill, extra = '') => `<path d="${path}" fill="${fill}"${extra} class="rhl"/>`

  const day = [lit ? sunSvg(SUN_AT[w.time], w.time) : '', clouds, hill('M1180 300q60 -30 120 -6q60 -26 120 -4v30h-240z', '#bfe0b0', ' opacity=".7"')]
  const night = [
    stars.map(([x, y], j) => (j < twinkle
      ? `<circle class="tw" cx="${x}" cy="${y}" r="${j % 3 === 0 ? 2.2 : 1.5}" fill="#fff8e0" style="animation-delay:-${n(j * 1.3)}s"/>`
      : `<circle cx="${x}" cy="${y}" r="${j % 4 === 0 ? 1.7 : 1.2}" fill="#fff8e0" opacity=".75"/>`)).join(''),
    // Its path (WORLD_CSS wmt) runs right to left, shifted left before dawn to keep clear of the moon.
    meteor ? `<g transform="translate(${w.time === 2 ? -106 : 0} ${w.time === 2 ? -6 : 0})"><g class="wmt" opacity="0" transform="translate(1296 148)" stroke="#fff8e0" stroke-linecap="round">` +
      '<path d="M0 0l14 -6" stroke-width="2"/><path d="M14 -6l26 -11" stroke-width="1.2" opacity=".45"/></g></g>' : '',
    lit ? moonSvg(moon, w.moon) : '',
    hill('M1180 300q60 -26 120 -6q60 -24 120 -4v30h-240z', '#141a3c'),
  ]
  const out = [`<g class="day">${day.join('')}</g>`, `<g class="night">${night.join('')}</g>`, deck, treeSvg(w.season, r)]
  if (bird) out.push('<g class="day"><path class="wbd" transform="translate(1450 132)" d="M-8 0q4 -6 8 -1q4 -5 8 1" stroke="#4a4458" stroke-width="2" fill="none" stroke-linecap="round"/></g>')
  if (flies) {
    const glow = [[1214, 270], [1252, 252], [1290, 280], [1336, 262], [1372, 288], [1240, 292]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" opacity=".3"/><circle cx="${x}" cy="${y}" r="1.8"/>`).join('')
    out.push(`<g class="night"><g class="wff" fill="#f4f0a0" opacity=".6">${glow}</g></g>`)
  }
  return out.join('')
}

/** The sill pot in its season (the pot sits at x 1208..1234 on the sill, y 326): a sprout and what the season adds. */
export function worldSill(world) {
  const { season } = worldOf(world)
  const pot = '<path d="M1208 326l3 -18h20l3 18z" class="rpo"/>'
  const sprout = '<path d="M1221 308q-12 -10 -8 -22q6 6 8 22q2 -18 10 -24q2 12 -10 24" class="rlf"/>'
  if (season === 'spring') {
    // A tulip.
    return `${pot}${sprout}<path d="M1221 304v-20" class="rlv" stroke-width="1.6" fill="none"/><path d="M1215 286q0 -10 6 -12q6 2 6 12q-6 4 -12 0z" class="rp1"/>`
  }
  if (season === 'summer') {
    // A little sunflower.
    return `${pot}${sprout}<path d="M1221 304v-24" class="rlv" stroke-width="1.6" fill="none"/><circle cx="1221" cy="276" r="7" class="rp3"/><circle cx="1221" cy="276" r="3" class="rwk"/>`
  }
  if (season === 'autumn') {
    // A small pumpkin beside the pot.
    return `${pot}${sprout}<ellipse cx="1252" cy="318" rx="11" ry="8" class="rfi"/><path d="M1247 312q-2 6 0 12M1257 312q2 6 0 12" class="rpk" stroke-width="1" fill="none" opacity=".5"/><path d="M1252 311v-5" class="rlv" stroke-width="2.4" stroke-linecap="round"/>`
  }
  // Winter: a tiny pine with a red berry.
  return `${pot}<path d="M1221 279l-7 11h4l-7 10h5l-6 8h22l-6 -8h5l-7 -10h4z" class="rl2"/><circle cx="1225" cy="293" r="2.2" class="rk1"/>`
}
