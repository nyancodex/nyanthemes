// The garden: the outside world the kittens go out into on fair days (world.js placeOf says when). The same seven
// kittens on the same loop (cats.js plans one loop, for the room): the garden only changes what they are drawn
// over. So it keeps the room's places exactly, each with something outdoors to stand on:
// - the cat tree's top (128, 532, lift 200) and landing (196, 532, lift 96): a deck round the big tree's trunk, and
//   a sawn stump beside it;
// - the window seat (1300, 412, lift 60): a bench under the house's window (the white kitten, sitting with her back
//   to us, peeks in over the window box);
// - the bed (300, 884): a wicker basket with a blanket; the bowls (1478, 518) by the back door;
// - the corner plant (cats.js PLANT_LEAVES, painted over the kittens): the same potted plant, on the lawn.
// Nothing else stands up from the lawn where the kittens walk (y 470 to 930): the back layer is painted under every
// kitten, so anything upright there would show behind a kitten in front of it. Flat things (the lawn's mowing
// stripes, the daisy ring, stepping stones) are fine. The sky, the far hills, the fence and the flower border sit
// above y 470, beyond the kittens.
//
// The sky is the world's (world.js): its colours (the rs1, rs2 and rcl classes), the sun or the moon in its phase and
// the stars, all in the left band the app leaves in view (x 290 to 685); the house stands in the right band. The
// tree is the world's tree classes (wtk, wc1, wc2, wca) in its season; flowers take the season's colours (gf1, gf2).
// Rain and snow never fall here (placeOf keeps the kittens in), so the garden's weather is clouds and wind.
//
// Colours: GARDEN_PAL, [property, day, night], night dimmed like the room's (cats.js palRules); GARDEN_LIGHTS stay
// bright. Classes start with g and two letters (gwa, glw...): kitten styles must not use those (kittens/index.js).
// Weight: the window's budget (cats.js WINDOW_BUDGET) is the garden's sky's: the drifting clouds, the weather
// (GARDEN_MOVES) and up to four twinkling stars.
//
// To change: shapes in gardenBack() and its helpers, colours in GARDEN_PAL and FLOWERS, where the sun and the moon
// sit in SUN_AT and MOON_AT, the stars in STARS, the wind in GARDEN_CSS.
import { blend, n, rng } from './kittens/common.js'
import { moonSvg, sunSvg, worldOf } from './world.js'

/** Garden colour classes: [property, day, night] (night dimmed toward the room's night ink, as PAL is). */
export const GARDEN_PAL = {
  gwa: ['fill', '#f1dcc0', '#2f2d45'], gwl: ['stroke', '#dfc6a3', '#3a3752'],
  gfe: ['fill', '#fbf6ec', '#4a4c66'], gfr: ['stroke', '#ddcfb9', '#3e4058'],
  gh2: ['fill', '#aad08e', '#22324a'], gft: ['fill', '#88b97a', '#1f2e44'],
  glw: ['fill', '#c4dda0', '#283240'], glb: ['fill', '#cfe4b0', '#2d3746'], glc: ['fill', '#cde4ae', '#2b3545'],
  gld: ['stroke', '#ffffff', '#5a6478'], gsh: ['fill', '#7fb070', '#2a4040'], gs2: ['fill', '#6a9e62', '#243838'],
  gst: ['fill', '#e4ddd0', '#3c3e50'], gbk: ['fill', '#d9a967', '#4e4050'], gbw: ['stroke', '#b98745', '#3e3242'],
  giw: ['fill', '#bfd9e6', '#c48d52'], gdr: ['fill', '#8fae9b', '#3f5a55'], gpo: ['fill', '#5a5560', '#2a2834'],
  gsr: ['fill', '#e7c99c', '#4a4052'],
}
/** Garden classes that stay bright at night: the house's lit window. */
export const GARDEN_LIGHTS = new Set(['giw'])

/** Flowers in the border and the window box per season: [first, second], by day (night sinks them toward the sky). */
const FLOWERS = { spring: ['#f29bb5', '#f6d365'], summer: ['#e8665a', '#f4c542'], autumn: ['#a98bd6', '#ec9a4c'], winter: ['#ffffff', '#e8eef4'] }

/** The season's flower colours { day, night }. */
export function gardenCss(world) {
  const [a, b] = FLOWERS[worldOf(world).season]
  const rules = (x, y) => `.gf1{fill:${x}}.gf2{fill:${y}}`
  return { day: rules(a, b), night: rules(blend(a, '#101634', 0.55), blend(b, '#101634', 0.55)) }
}

/** The wind in the garden: leaves blowing across the sky, above the fence, at the window's pace (about 47 units a
 * second: 1,280 in 27 s), so they drift over the top of the chat instead of streaking. */
export const GARDEN_CSS = [
  '.wlg{animation:wlg 27s ease-in-out infinite}',
  '@keyframes wlg{from{transform:translate(-60px,0) rotate(0deg)}to{transform:translate(1220px,-70px) rotate(400deg)}}',
].join('\n')

/** Animated elements each weather adds in the garden (the cloud deck; the wind's leaves). */
export const GARDEN_MOVES = { clear: 0, cloudy: 1, rain: 1, snow: 1, wind: 3 }

/** The sun and the moon per time of day: [x, y, r], in the band left of the chat (x 290..685), below the bunting. */
const SUN_AT = [[372, 250, 34], [520, 134, 30], [650, 214, 34]]
const MOON_AT = [[392, 238, 30], [520, 130, 32], [646, 150, 26]]
/** Stars [x, y] over the garden (the ones near the moon left out; the tree hides those behind it). */
const STARS = [[300, 40], [352, 120], [410, 64], [446, 176], [482, 30], [566, 58], [598, 160], [626, 90], [668, 40],
  [700, 210], [742, 120], [790, 60], [836, 170], [880, 36], [930, 124], [972, 70], [1018, 190], [1060, 40], [1104, 130],
  [330, 280], [470, 300], [560, 262], [610, 304], [760, 268]]

/** A circle as path data (many to one path keeps the markup short). */
const blob = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`
/** An ellipse as path data. */
const oval = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`
/** Fair-weather clouds drifting by day (one animated group, the room's `.cl`). */
const CLOUDS = [[420, 150, 60, 18], [452, 138, 38, 20], [900, 104, 70, 20], [942, 92, 40, 20]].map(([x, y, rx, ry]) => oval(x, y, rx, ry)).join('')

/** The weather overhead: a cloud deck (cloudy, and the rare rain or snow a caller asks for), or leaves on the wind. */
function gardenWeather(weather) {
  if (weather === 'wind') {
    return [196, 268, 330].map((y, k) => `<g class="wlg" transform="translate(-60 0)" style="animation-delay:-${n(k * 9)}s"><path transform="translate(0 ${y})" d="M0 0c6 -8 16 -8 20 -2c-6 8 -16 8 -20 2z" class="rlf"/></g>`).join('')
  }
  if (weather === 'clear') return ''
  return '<g class="cl"><ellipse cx="300" cy="56" rx="160" ry="44" class="rcl"/><ellipse cx="560" cy="40" rx="140" ry="48" class="rcl"/><ellipse cx="820" cy="66" rx="160" ry="42" class="rcl"/>' +
    '<ellipse cx="1080" cy="46" rx="130" ry="40" class="rcl"/><ellipse cx="430" cy="112" rx="120" ry="30" class="rcl" opacity=".9"/><ellipse cx="720" cy="118" rx="110" ry="28" class="rcl" opacity=".9"/></g>'
}

/** The big tree on the left (its season's colours), with its deck at the cat tree's top and a stump at its landing. */
function treeSvg(season, r) {
  const out = ['<ellipse cx="150" cy="550" rx="104" ry="16" fill="#000" class="rsd"/>']
  out.push('<path d="M92 548q14 -110 10 -230q-2 -90 -34 -170l26 -8q22 60 30 120q10 -70 50 -130l22 12q-44 70 -46 160q0 130 24 246z" class="wtk"/>')
  out.push('<g class="wc1"><path d="' + [[130, 112, 104], [252, 84, 78], [40, 196, 78], [236, 196, 66], [336, 126, 54], [150, 10, 70]].map(([x, y, q]) => blob(x, y, q)).join('') + '"/></g>')
  out.push('<g class="wc2"><path d="' + [[176, 244, 54], [62, 262, 46], [300, 210, 34]].map(([x, y, q]) => blob(x, y, q)).join('') + '"/></g>')
  const dots = []
  const count = season === 'summer' ? 7 : 16
  for (let k = 0; k < count; k++) {
    const x = Math.round(20 + r() * 340)
    const y = Math.round(20 + r() * 240)
    dots.push(season === 'summer' ? blob(x, y, 9) : blob(x, y, season === 'spring' ? 4 : 5))
  }
  out.push(`<path d="${dots.join('')}" class="wca"${season === 'summer' ? ' opacity=".6"' : ''}/>`)
  // The deck round the trunk, where the cat tree's top was (kittens rest on it at y 332), on two brackets.
  out.push('<path d="M80 348l34 30h6l-34 -30zM176 348l-34 30h-6l34 -30z" class="rwk"/>')
  out.push('<rect x="62" y="332" width="132" height="16" rx="6" class="rwd"/><rect x="62" y="324" width="132" height="12" rx="5" class="gsr"/>')
  // The stump, where the cat tree's landing was (kittens rest on it at y 436).
  out.push('<path d="M156 438v96q42 14 84 0v-96z" class="wtk"/><ellipse cx="198" cy="438" rx="42" ry="11" class="gsr"/><ellipse cx="198" cy="438" rx="24" ry="6" class="gbw" fill="none" stroke-width="1.6"/>')
  return out.join('')
}

/** The house's back wall on the right: its window (the room's, from outside) over a bench, and the back door. */
function houseSvg() {
  const out = ['<rect x="1140" width="460" height="396" class="gwa"/>']
  const lines = []
  for (let y = 20; y < 392; y += 22) lines.push(`M1140 ${y}H1600`)
  out.push(`<path d="${lines.join('')}" class="gwl" stroke-width="2"/><rect x="1134" width="14" height="396" class="rfr"/>`)
  // The window: frame, the glass (the sky's reflection by day, the lamp lit inside by night), curtains inside, bars, sill.
  out.push('<rect x="1164" y="74" width="272" height="262" rx="6" class="rfr"/><rect x="1164" y="74" width="272" height="262" rx="6" class="rfs" fill="none" stroke-width="3"/>')
  out.push('<rect x="1180" y="90" width="240" height="230" class="giw"/>')
  out.push('<path d="M1180 90h46q-6 100 -24 230h-22zM1420 90h-46q6 100 24 230h22z" class="rcu" opacity=".85"/>')
  out.push('<g class="day"><path d="M1240 110l-40 60M1262 110l-52 78M1360 220l-36 54" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/></g>')
  out.push('<path d="M1300 90v230M1180 205h240" class="rfs" stroke-width="10"/><path d="M1300 90v230M1180 205h240" class="rfk" stroke-width="7"/>')
  // A window box of flowers on the sill, behind the bench.
  const flowers = []
  for (let k = 0; k < 11; k++) flowers.push(blob(1206 + k * 19, 296 + (k % 2) * 6, 6))
  out.push(`<rect x="1152" y="326" width="296" height="14" rx="4" class="rfr"/><rect x="1192" y="304" width="216" height="24" rx="3" class="rpo"/>`)
  out.push(`<path d="${blob(1220, 300, 12)}${blob(1270, 298, 13)}${blob(1330, 300, 12)}${blob(1388, 298, 12)}" class="rlf"/>`)
  out.push(`<path d="${flowers.filter((_, k) => k % 2 === 0).join('')}" class="gf1"/><path d="${flowers.filter((_, k) => k % 2 === 1).join('')}" class="gf2"/>`)
  // The bench, where the window seat was (a kitten sits on it at y 352).
  out.push('<ellipse cx="1300" cy="416" rx="140" ry="8" fill="#000" class="rsd"/><rect x="1180" y="364" width="12" height="50" class="rwk"/><rect x="1408" y="364" width="12" height="50" class="rwk"/>')
  out.push('<rect x="1168" y="342" width="264" height="16" rx="4" class="rwd"/><rect x="1172" y="356" width="256" height="10" class="rwk"/><path d="M1168 350h264" class="rbl" stroke-width="1.5"/>')
  // The back door, a step of stones down to the lawn.
  out.push('<rect x="1462" y="140" width="120" height="252" rx="5" class="gdr"/><rect x="1462" y="140" width="120" height="252" rx="5" class="rfs" fill="none" stroke-width="3"/>')
  out.push('<rect x="1488" y="160" width="68" height="56" rx="4" class="giw"/><path d="M1522 160v56" class="rfk" stroke-width="4"/><path d="M1480 240h84v126h-84z" class="rbl" fill="none" stroke-width="2"/><circle cx="1568" cy="290" r="5" class="rk3"/>')
  out.push('<ellipse cx="1522" cy="402" rx="58" ry="9" class="rr1"/>')
  return out.join('')
}

/**
 * Everything of the garden behind the kittens, for step `world` (non-null) in `weather`. `spare`: what the window's
 * budget leaves for twinkling stars once the drifting clouds and the weather have theirs (cats.js).
 */
export function gardenBack(world, weather, spare) {
  const w = worldOf(world)
  const r = rng(6271 + w.season.length)
  const out = []
  const open = weather === 'clear' || weather === 'wind'
  const lit = open || weather === 'cloudy'
  const moon = MOON_AT[w.time]
  // The sky: by day the sun and drifting clouds, by night the stars and the moon; then the weather's clouds or wind.
  out.push('<rect width="1600" height="400" fill="url(#rm-sky)"/>')
  out.push(`<g class="day">${lit ? sunSvg(SUN_AT[w.time], w.time) : ''}<g class="cl"><path d="${CLOUDS}" class="rcl" opacity=".9"/></g></g>`)
  const stars = open ? STARS.filter(([x, y]) => Math.hypot(x - moon[0], y - moon[1]) > moon[2] + 12) : []
  const twinkle = Math.min(4, Math.max(0, spare))
  out.push(`<g class="night">${stars.map(([x, y], j) => (j < twinkle
    ? `<circle class="tw" cx="${x}" cy="${y}" r="2" fill="#fff8e0" style="animation-delay:-${n(j * 1.7)}s"/>`
    : `<circle cx="${x}" cy="${y}" r="${j % 4 === 0 ? 1.8 : 1.3}" fill="#fff8e0" opacity=".75"/>`)).join('')}${lit ? moonSvg(moon, w.moon) : ''}</g>`)
  out.push(gardenWeather(weather))
  // Far hills (the world's hill colour in its season), round trees on them, and the meadow beyond the fence.
  out.push('<path d="M0 334Q220 270 440 316T880 300T1320 314T1760 296V400H0z" class="rhl"/>')
  out.push(`<path d="${[[520, 300, 18], [552, 306, 13], [896, 290, 20], [934, 298, 14], [1064, 300, 16]].map(([x, y, q]) => blob(x, y, q)).join('')}" class="gft"/>`)
  out.push('<path d="M0 362Q400 330 800 352T1600 344V400H0z" class="gh2"/>')
  // The picket fence across the back, rails behind the pickets.
  const pickets = []
  for (let x = 236; x < 1132; x += 26) pickets.push(`M${x} 394V342l7 -9l7 9V394z`)
  out.push(`<path d="M230 352H1140M230 378H1140" class="gfr" stroke-width="6"/><path d="${pickets.join('')}" class="gfe"/>`)
  // The lawn: mowing stripes that widen toward us, shade along the fence, a ring of daisies round the middle.
  out.push('<rect y="392" width="1600" height="608" class="glw"/>')
  const stripes = []
  let y = 392
  let gap = 22
  for (let k = 0; y < 1000; k++) {
    if (k % 2) stripes.push(`M0 ${Math.round(y)}H1600V${Math.round(Math.min(1000, y + gap))}H0z`)
    y += gap
    gap *= 1.16
  }
  out.push(`<path d="${stripes.join('')}" class="glb" opacity=".7"/><rect y="392" width="1600" height="60" fill="url(#rm-ao)"/>`)
  out.push('<ellipse cx="800" cy="744" rx="430" ry="120" class="glc"/><ellipse cx="800" cy="744" rx="400" ry="108" class="gld" fill="none" stroke-width="5" stroke-dasharray="1 17" stroke-linecap="round" opacity=".8"/>')
  // The flower border along the fence: shrubs, and flowers in the season's colours.
  const bushes = []
  const shade = []
  const f1 = []
  const f2 = []
  for (let x = 262; x < 1130; x += 64) {
    const q = 24 + Math.round(r() * 10)
    bushes.push(blob(x, 396 - Math.round(q * 0.4), q))
    shade.push(blob(x + 8, 404, Math.round(q * 0.6)))
    for (let k = 0; k < 2; k++) (k ? f2 : f1).push(blob(x - 12 + Math.round(r() * 24), 380 - Math.round(r() * 22), 5))
  }
  out.push(`<path d="${bushes.join('')}" class="gsh"/><path d="${shade.join('')}" class="gs2"/><path d="${f1.join('')}" class="gf1"/><path d="${f2.join('')}" class="gf2"/>`)
  // A birdhouse on its pole, in the border (where the room's fish picture hangs).
  out.push('<rect x="652" y="226" width="8" height="166" class="rwk"/><rect x="628" y="182" width="56" height="48" rx="3" class="rk2"/><path d="M620 186l36 -28l36 28z" class="rk1"/><circle cx="656" cy="204" r="7" class="rbs"/>')
  // Bunting from the tree to the house.
  const flags = []
  for (let k = 1; k < 16; k++) {
    const f = k / 16
    const fx = 330 + 810 * f
    const fy = 30 + 4 * 50 * f * (1 - f)
    flags.push(`<path d="M${Math.round(fx - 11)} ${Math.round(fy - 1)}h22l-11 22z" class="rp${(k % 4) + 1}"/>`)
  }
  out.push(`<path d="M330 30Q735 130 1140 30" class="rst" stroke-width="1.6" fill="none"/>${flags.join('')}`)
  out.push(houseSvg())
  out.push(treeSvg(w.season, r))
  // The garden lamp where the room's floor lamp stands: unlit by day, a warm glow by night.
  out.push('<g class="rlg"><circle cx="40" cy="176" r="150" fill="url(#rm-glow)"/><ellipse cx="40" cy="418" rx="120" ry="22" fill="url(#rm-glow)"/></g>')
  out.push('<ellipse cx="40" cy="406" rx="20" ry="5" class="rwk"/><rect x="36" y="196" width="8" height="210" class="gpo"/><path d="M22 196h36l-4 -40h-28z" class="rlm"/><path d="M16 160h48l-24 -20z" class="gpo"/>')
  // The basket where the bed is, the stepping stones and the bowls by the back door.
  out.push('<ellipse cx="300" cy="900" rx="92" ry="20" fill="#000" class="rsd"/><ellipse cx="300" cy="884" rx="86" ry="32" class="gbk"/><path d="M226 884q74 34 148 0M232 896q68 28 136 0" class="gbw" fill="none" stroke-width="2.4"/><ellipse cx="300" cy="878" rx="64" ry="19" class="rp2"/>')
  out.push(`<path d="${oval(1482, 440, 26, 9)}${oval(1528, 476, 28, 9)}" class="gst"/>`)
  out.push('<ellipse cx="1478" cy="534" rx="30" ry="9" fill="#000" class="rsd"/><path d="M1450 518h56l-6 16h-44z" class="rbw2"/><ellipse cx="1478" cy="518" rx="28" ry="6" class="rbw"/><ellipse cx="1478" cy="518" rx="20" ry="3.5" class="rkb"/>')
  return out.join('')
}
