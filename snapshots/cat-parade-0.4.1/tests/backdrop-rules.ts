// The rules every SVG the backdrop draws must keep, shared by the test files.
import { expect } from 'claude-code/testing'

/** The rules every scene the backdrop draws must keep (the everyday loop, each weather, each mood). */
export function expectBackdropRules(svg: string) {
  expect(svg.length).toBeLessThan(131072)
  // Ids without a hyphen can be dropped by the desktop app.
  const ids = [...svg.matchAll(/ id="([^"]*)"/g)].map(m => m[1] ?? '')
  expect(ids.filter(id => !id.includes('-'))).toEqual([])
  // Pure vector: no pictures, CDATA or comments, and links only to the scene's own ids.
  for (const banned of ['<image', 'xlink', 'CDATA', '<!--', '/*', '<script', 'url(http', 'url(data']) {
    expect(svg.includes(banned)).toBe(false)
  }
  const known = new Set(ids)
  const hrefs = [...svg.matchAll(/href="([^"]*)"/g)].map(m => m[1] ?? '')
  expect(hrefs.filter(h => !h.startsWith('#') || !known.has(h.slice(1)))).toEqual([])
  const urls = [...svg.matchAll(/url\(#([^)]*)\)/g)].map(m => m[1] ?? '')
  expect(urls.filter(u => !known.has(u))).toEqual([])
  expect(svg.match(/href="/g)?.length ?? 0).toBe(svg.match(/<use /g)?.length ?? 0)
  // Well-formed text: a raw < or > or a bare & in a text (a code glyph, a word) breaks the whole
  // picture, and the app then draws nothing.
  const texts = [...svg.replace(/<style>[\s\S]*?<\/style>/g, '').matchAll(/>([^<]+)</g)].map(m => m[1] ?? '')
  expect(texts.filter(t => />|&(?!(lt|gt|amp|quot|apos);)/.test(t))).toEqual([])
  // Every < opens a real tag (a glyph like </> would read as a broken closing tag).
  expect(svg.match(/<(?![a-zA-Z/])|<\/(?![a-zA-Z])/g)).toBeNull()
}
