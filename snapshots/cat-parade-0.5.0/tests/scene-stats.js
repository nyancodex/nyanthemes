// Test helper: how many elements in a scene run a CSS animation, counting the copies that each
// <use href="#id"> makes of its target (the browser animates every copy). The desktop app holds a scene
// still when it is too heavy, so the tests keep this under a ceiling.
// A tiny tag reader, enough for the scene's own markup (no comments, no CDATA, attributes in quotes).

/** Class names that a CSS rule (outside @keyframes) gives an animation. */
function animatedClasses(css) {
  const out = new Set()
  const flat = css.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  for (const m of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/animation(-name)?\s*:/.test(m[2]) || /animation(-name)?\s*:\s*none/.test(m[2])) continue
    for (const sel of m[1].split(',')) {
      const last = sel.trim().split(/\s+/).pop() ?? ''
      for (const c of last.matchAll(/\.([\w-]+)/g)) out.add(c[1])
    }
  }
  return out
}

/** Parse into { tag, attrs, kids } nodes. */
function parse(svg) {
  const root = { tag: '#root', attrs: {}, kids: [] }
  const stack = [root]
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g)) {
    const [, close, tag, rawAttrs, self] = m
    if (close) {
      stack.pop()
      continue
    }
    const attrs = {}
    for (const a of rawAttrs.matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[a[1]] = a[2]
    const node = { tag, attrs, kids: [] }
    stack[stack.length - 1].kids.push(node)
    if (!self) stack.push(node)
  }
  return root
}

/** { animated, elements }: elements that animate and all drawn elements, with <use> copies expanded. */
export function sceneStats(svg) {
  const css = [...svg.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n')
  const moving = animatedClasses(css)
  const root = parse(svg)
  const byId = new Map()
  const index = n => {
    if (n.attrs.id) byId.set(n.attrs.id, n)
    n.kids.forEach(index)
  }
  index(root)
  const isAnimated = n =>
    // An inline animation in either form: animation-name: or the animation: shorthand (timelineCat's).
    /animation(-name)?\s*:/.test(n.attrs.style ?? '') || (n.attrs.class ?? '').split(/\s+/).some(c => moving.has(c))
  const count = (n, depth) => {
    if (depth > 12 || n.tag === 'defs' || n.tag === 'style' || n.tag === 'clipPath' || n.tag === 'linearGradient' || n.tag === 'radialGradient' || n.tag === 'pattern') return [0, 0]
    let a = isAnimated(n) ? 1 : 0
    let e = 1
    const parts = n.kids.map(k => count(k, depth))
    if (n.tag === 'use') {
      const target = byId.get((n.attrs.href ?? '').slice(1))
      if (target) parts.push(count(target, depth + 1))
    }
    for (const [pa, pe] of parts) {
      a += pa
      e += pe
    }
    return [a, e]
  }
  const [animated, elements] = count(root, 0)
  return { animated, elements }
}
