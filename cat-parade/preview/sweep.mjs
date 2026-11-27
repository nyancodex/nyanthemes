// Planner robustness check (a dev tool, not shipped). The scene uses one seed (SEED), but a planner change
// that only works for that seed breaks again as soon as ODDS, LIKES or SCRIPT are tuned (every tweak
// reshuffles the draws). This runs scenePlan() over many seeds and reports, per seed and in total:
//   bad     seconds two kittens overlap in the wrong paint order or side by side (the test's rule)
//   close   seconds a moving kitten overlaps another less than PASS apart in depth (walking "through" it)
//   over    seconds more than CAP kittens travel at once
//   mean    kittens travelling, on average; idle: seconds nobody moves (calm)
//   lost    featured moments (SCRIPT) that never show their own pose within 60 s of their time
//   longest the longest walk without a stop, in seconds (a kitten wandering the room distracts)
// Usage, from the cat-parade folder:  node preview/sweep.mjs [seeds=30] [--list]
// The tests hold the shipped seed to the rules; this is for comparing planner variants across seeds.
import { CAP, depthScale, FOOT, PASS, PERIOD, SCRIPT, SEED, scenePlan } from '../hooks/scenes/cats.js'

const N = Number(process.argv.find(a => /^\d+$/.test(a)) ?? 30)
const LIST = process.argv.includes('--list')
const MOVING = new Set(['walk', 'run', 'leap'])
const SCALE = 1.3
const lostBy = {}
const badBy = {}

function measure(seed) {
  const { cats, social } = scenePlan(seed)
  const rank = []
  cats.map(c => c.i).sort((a, b) => cats[a].segs[0].a.y - cats[b].segs[0].a.y).forEach((i, k) => { rank[i] = k })
  const posAt = (k, t) => {
    for (const s of cats[k].segs) {
      if (s.t0 <= t && t < s.t1) {
        const f = (t - s.t0) / (s.t1 - s.t0)
        return { x: s.a.x + f * (s.b.x - s.a.x), y: s.a.y + f * (s.b.y - s.a.y), l: s.a.l + f * (s.b.l - s.a.l), p: s.p }
      }
    }
    return null
  }
  const box = q => {
    const [hw, h] = FOOT[q.p] ?? [45, 88]
    const s = depthScale(q.y) * SCALE
    return [q.x - hw * s, q.x + hw * s, q.y - q.l - h * s, q.y - q.l]
  }
  const actAt = (k, t) => {
    let a = '?'
    for (const [t0, n] of cats[k].acts) if (t0 <= t) a = n
    return a
  }
  let bad = 0
  let close = 0
  let over = 0
  let moving = 0
  let idle = 0
  for (let t = 0; t < PERIOD; t += 0.25) {
    const mv = cats.filter(c => c.segs.some(s => MOVING.has(s.p) && s.t0 <= t && t < s.t1)).length
    moving += mv * 0.25
    if (mv > CAP) over += 0.25
    if (!mv) idle += 0.25
    for (let i = 0; i < cats.length; i++) {
      for (let j = i + 1; j < cats.length; j++) {
        if (social.some(([a, b, t0, t1]) => ((a === i && b === j) || (a === j && b === i)) && t >= t0 && t <= t1)) continue
        const p = posAt(i, t)
        const q = posAt(j, t)
        if (!p || !q) continue
        const A = box(p)
        const B = box(q)
        if (!(A[0] < B[1] && B[0] < A[1] && A[2] < B[3] && B[2] < A[3])) continue
        if ((MOVING.has(p.p) || MOVING.has(q.p)) && Math.abs(p.y - q.y) < PASS) close += 0.25
        if (Math.abs(p.y - q.y) < 20 || (p.y > q.y) !== (rank[i] > rank[j])) {
          bad += 0.25
          const key = [`${p.p}:${actAt(i, t)}`, `${q.p}:${actAt(j, t)}`].sort().join(' x ')
          badBy[key] = (badBy[key] ?? 0) + 0.25
        }
      }
    }
  }
  let lost = 0
  for (const [due, act, who] of SCRIPT) {
    const segs = cats[who[0]].segs.filter(s => s.t0 >= due - 0.01 && s.t0 < due + 60)
    const together = s => s.p === 'boop' && cats[who[1]].segs.some(o => o.p === 'boop' && Math.abs(o.t0 - s.t0) < 0.01)
    const has = p => segs.some(s => s.p === p)
    const ok = act === 'boop' ? segs.some(together)
      : act === 'chase' ? has('crouch') && has('run') && segs.some(together)
        : act === 'yarn' ? has('bat')
          : act === 'hunt' ? has('crouch') && has('leap')
            : act === 'zoomies' ? has('run') : true
    if (!ok) {
      lost++
      lostBy[`${act}@${due}`] = (lostBy[`${act}@${due}`] ?? 0) + 1
    }
  }
  let longest = 0
  for (const c of cats) {
    let run = 0
    for (const s of c.segs) {
      if (s.p === 'walk') longest = Math.max(longest, (run += s.t1 - s.t0))
      else run = 0
    }
  }
  return { bad, close, over, mean: moving / PERIOD, idle, lost, longest }
}

const rows = []
for (let k = 0; k < N; k++) {
  const seed = k === 0 ? SEED : 1000 + k * 7919
  try {
    rows.push({ seed, ...measure(seed) })
  } catch (err) {
    rows.push({ seed, err: String(err.message).slice(0, 80) })
  }
}
const ok = rows.filter(r => !r.err)
const f = x => x.toFixed(2)
const sum = key => ok.reduce((a, r) => a + r[key], 0)
const line = r => (r.err ? `THROWS ${r.err}` : `bad ${r.bad} close ${r.close} over ${r.over} mean ${f(r.mean)} idle ${r.idle} lost ${r.lost} longest walk ${f(r.longest)}`)
if (LIST) for (const r of rows) console.log(`${r.seed}  ${line(r)}`)
console.log(`seeds ${N}, throws ${rows.length - ok.length}; bad over 1 s: ${ok.filter(r => r.bad >= 1).length} seeds, ${sum('bad')} s in all; close passes ${sum('close')} s in all; ` +
  `over CAP: ${f(sum('over') / ok.length)} s a seed; travelling ${f(sum('mean') / ok.length)}; idle ${f(sum('idle') / ok.length)} s; lost moments ${sum('lost')}`)
console.log(`shipped seed ${SEED}: ${line(rows[0])}`)
console.log('lost by moment:', JSON.stringify(lostBy))
console.log('bad by pair (top 10):', Object.entries(badBy).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${v}`).join('; '))
