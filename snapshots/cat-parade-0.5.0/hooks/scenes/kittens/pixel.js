// Pixel kittens: original pixel art built from rects on a grid (P units a pixel, crisp edges).
// Sprites are rows of letters; each letter is a role that a coat turns into a colour (see roles()),
// so one set of sprites draws all seven coats. Runs of one colour on a row are merged into a single
// path per colour to keep the scene small.
// Running uses a two-frame leg cycle (`.pa` / `.pb` swap every 0.25 s, legs only, kept slow so it never flashes) and a stepped hop;
// the shared swinging-leg and tail-sway animations are not used here.
// To change a drawing, edit the sprite rows below; every row of one sprite has the same length.
import { n, INK, PINK, BLUSH, MOUTH, TONGUE } from './common.js'

const P = 4
const SCALE = 1.25

// Roles: . empty, o outline, b fur, x points-or-fur (ears, tail, legs), p ear pink, t stripe-or-fur,
// c patch one-or-fur, d patch two-or-fur, y belly-or-fur, w muzzle (tuxedo white, siamese mask, else
// fur), f paw, q blush, n nose, m mouth line. Eye cells are k, h, e: drawn as fur in the main layer
// and as pupil, shine and iris in the eye layer, so the eyes can close for a meow.
const HEAD = [
  '..o..........o..',
  '.oxo........oxo.',
  '.oxpo......opxo.',
  '.oxppxooooxppxo.',
  'occcbbtbbtbdddbo',
  'occbbbbttbbbddbo',
  'ocbbbbbbbbbbbbbo',
  'obbbkhbbbbbbkhbo',
  'obbbkkbbbbbbkkbo',
  'obqbeebbbbbbeeqo',
  'obbbbbbwnnwbbbbo',
  'obbbbbwmwwmwbbbo',
  '.obbbbwwmmwwbbo.',
  '..oobbwwwwbbboo.',
]
// Meow overlay on the head: happy closed eyes (l) and an open mouth (r, tongue g), as [col, row, role].
const MEOW = [
  [4, 7, 'l'], [5, 7, 'l'], [3, 8, 'l'], [6, 8, 'l'],
  [12, 7, 'l'], [13, 7, 'l'], [11, 8, 'l'], [14, 8, 'l'],
  [8, 11, 'r'], [9, 11, 'r'], [8, 12, 'r'], [9, 12, 'r'], [8, 13, 'g'], [9, 13, 'g'],
]
const SIT_BODY = [
  '..obbyyyyyybbo..',
  '.obbbyyyyyybbbo.',
  '.otbbyyyyyyddto.',
  'obtbbxxoxxbbbtbo',
  'occbbxxoxxbbbbbo',
  'offbbffoffbbbffo',
  '.oooooooooooooo.',
]
const SIT_TAIL = ['.o.', 'oxo', 'oxo', 'oxo', 'oxo', 'oxo', 'oxx', '.oo']
const RUN_BODY = [
  '...ooooooooo..',
  '..obbbtbbtbbo.',
  '.occbbtbbtbbbo',
  'occcbbbbbbbbbo',
  'occbbbbbbdddbo',
  'obyyyyyyyyybbo',
  '.oyyyyyyyyyyo.',
  '..oooooooooo..',
]
const RUN_TAIL = ['.o..', 'oxo.', 'oxo.', 'oxo.', 'oxo.', '.oxo', '..ox', '...o']
const LEGS_A = [
  '..oxo......oxo..',
  '.oxo........oxo.',
  'off..........ffo',
  '.oo..........oo.',
]
const LEGS_B = [
  '...oxo....oxo...',
  '...oxo....oxo...',
  '..offo....offo..',
  '...oo......oo...',
]

/** The colour of each role for one coat. */
function roles(c) {
  const pts = c.points ?? c.base
  return {
    o: c.line, b: c.base, k: c.base, h: c.base, e: c.base, x: pts, p: PINK,
    t: c.stripe ?? c.base,
    c: c.patches ? c.patches[0] : c.base,
    d: c.patches ? c.patches[1] : c.base,
    y: c.belly ?? c.base,
    w: c.belly && c.paws ? c.belly : c.points ?? c.base,
    f: c.paws ?? pts,
    q: BLUSH, n: c.nose, m: c.mouth ?? c.line,
  }
}

/** Paint sprite rows onto a grid at column x0, row y0 (later paints win). */
function paint(grid, rows, x0, y0) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '.') grid.set(`${x0 + i},${y0 + j}`, ch)
  }))
}

/** Grid cells to one path per colour; (ox, oy) is where cell 0,0 sits in kitten units. */
function draw(grid, colors, ox, oy) {
  const rows = new Map()
  for (const [key, ch] of grid) {
    const color = colors[ch]
    if (!color) continue
    const [i, j] = key.split(',').map(Number)
    if (!rows.has(j)) rows.set(j, [])
    rows.get(j).push([i, color])
  }
  const paths = new Map()
  for (const [j, cells] of rows) {
    cells.sort((a, b) => a[0] - b[0])
    let k = 0
    while (k < cells.length) {
      let e = k
      while (e + 1 < cells.length && cells[e + 1][0] === cells[e][0] + 1 && cells[e + 1][1] === cells[k][1]) e++
      const color = cells[k][1]
      const w = (e - k + 1) * P
      const seg = `M${n(ox + cells[k][0] * P)} ${n(oy + j * P)}h${w}v${P}h-${w}z`
      paths.set(color, (paths.get(color) ?? '') + seg)
      k = e + 1
    }
  }
  return [...paths].map(([color, d]) => `<path d="${d}" fill="${color}"/>`).join('')
}

/** The eye layer (open eyes) and meow layer for a head placed at cell (hx, hy). */
function eyeLayers(c, hx, hy, ox, oy, open) {
  const eyes = new Map()
  HEAD.forEach((row, j) => [...row].forEach((ch, i) => {
    if ('khe'.includes(ch)) eyes.set(`${hx + i},${hy + j}`, ch)
  }))
  const lit = draw(eyes, { k: INK, h: '#ffffff', e: c.eye }, ox, oy)
  const cy = oy + (hy + 8) * P
  const blink = `<g class="bk" style="transform-origin:0px ${n(cy)}px">${lit}</g>`
  if (!open) return blink
  const meow = new Map()
  for (const [i, j, ch] of MEOW) meow.set(`${hx + i},${hy + j}`, ch)
  return `<g class="ey" opacity="1">${blink}</g>` +
    `<g class="mo" opacity="0">${draw(meow, { l: c.dark ? c.eye : INK, r: MOUTH, g: TONGUE }, ox, oy)}</g>`
}

function sit(c) {
  // Sprite 19 cells wide (tail 3 + body 16), 21 tall; feet on the bottom edge, centred near the chest.
  const grid = new Map()
  paint(grid, SIT_TAIL, 0, 12)
  paint(grid, SIT_BODY, 3, 14)
  paint(grid, HEAD, 3, 0)
  const ox = -11 * P
  const oy = -21 * P
  return `<g shape-rendering="crispEdges">${draw(grid, roles(c), ox, oy)}${eyeLayers(c, 3, 0, ox, oy, true)}</g>`
}

function run(c) {
  // Sprite 26 cells wide (tail, body, head forward), 18 tall, legs swapped between two frames.
  const grid = new Map()
  paint(grid, RUN_TAIL, 0, 1)
  paint(grid, RUN_BODY, 2, 7)
  paint(grid, HEAD, 10, 0)
  const ox = -13 * P
  const oy = -18 * P
  const legs = rows => {
    const g = new Map()
    paint(g, rows, 2, 14)
    return draw(g, roles(c), ox, oy)
  }
  return `<g class="bob" shape-rendering="crispEdges"><g class="pa" opacity="1">${legs(LEGS_A)}</g><g class="pb" opacity="0">${legs(LEGS_B)}</g>${draw(grid, roles(c), ox, oy)}${eyeLayers(c, 10, 0, ox, oy, false)}</g>`
}

export default {
  scale: SCALE,
  top: 84,
  shadow: 26,
  defs: () => '',
  css: [
    '.pa{animation:pxa 0.5s step-end infinite}',
    '.pb{animation:pxb 0.5s step-end infinite}',
    '@keyframes pxa{0%{opacity:1}50%{opacity:0}}',
    '@keyframes pxb{0%{opacity:0}50%{opacity:1}}',
    // A stepped hop in time with the legs, with no rocking, so the pixels stay on their grid.
    '.bob{animation:pxbob 0.5s step-end infinite}',
    '@keyframes pxbob{0%{transform:translateY(0)}50%{transform:translateY(-5px)}}',
  ].join('\n'),
  run,
  sit,
}
