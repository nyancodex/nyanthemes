// Preview helper: the real scene's defs and style with the room's floor behind chosen kittens in
// chosen poses, for close-up checks. Each result is an <img> of its own SVG, like the desktop app draws
// a backdrop, so the style blocks and ids of several scenes on one page never leak into each other.
import { catParadeSvg, kittenSvg } from '../hooks/scenes/cats.js'

/**
 * kittens: [{ coat, pose, x, y, scale, label }] in sheet units (pose: a name from POSES; a style that
 * lacks it shows its fallback). viewBox: the sheet area. Returns an <img>.
 */
export function sheet({ mode, style, viewBox, kittens, width, still }) {
  const svg = catParadeSvg(mode, style)
  const head = svg.slice(0, svg.indexOf('</style>') + '</style>'.length)
    .replace(/viewBox="[^"]*"/, `viewBox="${viewBox}"`)
    .replace('preserveAspectRatio="xMidYMid slice"', 'preserveAspectRatio="xMidYMid meet"')
  const [x0, y0, w, h] = viewBox.split(' ').map(Number)
  const parts = [head, `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" class="rfl"/>`]
  for (const k of kittens) {
    parts.push(`<g transform="translate(${k.x} ${k.y}) scale(${k.scale ?? 1})">${kittenSvg(style, k.coat, k.pose)}</g>`)
    if (k.label) parts.push(`<text x="${k.x}" y="${k.y + 18}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" class="rbt" style="font-weight:400">${k.label}</text>`)
  }
  if (still) parts.push('<style>*{animation:none!important}</style>')
  parts.push('</svg>')
  const img = document.createElement('img')
  img.src = URL.createObjectURL(new Blob([parts.join('')], { type: 'image/svg+xml' }))
  img.alt = `${style} kittens, ${mode} room`
  img.width = w
  img.height = h
  if (width) img.style.width = width
  return img
}
