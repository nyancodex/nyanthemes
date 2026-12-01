// The kitten drawing styles, by name. cats.js draws the room, plans every kitten's day and moves them;
// a style only draws one kitten. Every style module default-exports:
//   scale   how much to enlarge the drawing (its own units: facing right, feet on y = 0)
//   top     highest point of the sitting kitten, unscaled (the meow bubble's tail sits just above)
//   shadow  floor shadow half-width, unscaled
//   defs    (COATS) => markup for <defs> (gradients, patterns, clip paths, shared drawings; ids need a hyphen)
//   css     a string, or (COATS, night, day) => string, placed after the shared rules; night(rules) and
//           day(rules) wrap rules for one room (they return '' in the other forced mode)
// and draws its kittens one of two ways:
//   Inline (chibi, flat, sketch, pixel, mochi, anime): run(coat) and sit(coat) return the markup, drawn
//     once per kitten. Every other pose falls back (cats.js FALLBACK: walk and leap use run, the rest
//     sit). Running legs carry `lg` plus `fn`, `fb`, `bn` or `bb` and a transform-origin; the running
//     drawing may wrap itself in `.bob`; tails may carry `tl` (and `ts` when sitting); blinking eyes sit in
//     `.bk`. The sit drawing must hold its open eyes in exactly one `<g class="ey" opacity="1">` and every
//     meow part (open mouth, happy eyes) as `class="mo" opacity="0"`: cats.js animates those for the meow
//     and flips them in the markup for the reduced-motion still. These shared cycles live in LEGACY_CSS.
//   Shared poses (storybook): `poses` lists the drawings it has (any of cats.js POSES: sit, meow, walk,
//     run, loaf, sleep, groom, yawn, stretch, knead, belly, crouch, bat, leap, boop, back), drawn once in
//     defs; pose(name, coat) returns the per-kitten markup (a <use>), and catClass(coat) a class for the
//     kitten's group that sets the coat's CSS variables. A `meow` drawing replaces the .mo/.ey scheme.
//     Selectors cannot reach inside a <use>, so loops are plain class rules offset by the inherited
//     `--dl` delay that cats.js puts on each kitten's group.
//   Optional: reach (nose reach in the boop pose, unscaled; two booping kittens stand that far either
//     side of the middle), zTop (unscaled height where a sleeping kitten's z's start).
// A style's own classes must not reuse a name cats.js gives meaning to (c0 to c6, cat, mv, fl, pz, p-<pose>,
// bub, w0, w1, zz, zf, ym, yr, mo, ey, lg, fn, fb, bn, bb, bob, tl, ts, bk, cl, cp, tw, day, night, k-<coat>,
// k-big, any room class: r followed by letters, like rwa or rsd, the weather's and the world's (world.js): w followed
// by two letters or a letter and a digit, like wrn, wcu, wtk, wc1 or wbd, the garden's (garden.js): g followed by two
// letters or a letter and a digit, like gwa or gf1, or
// the mood scenes' (moods.js): m followed by two letters, like mon or mdk): the shared rules would style
// them too.
// Pick names not on this list (storybook uses two or three letters starting with s, x or t; pixel uses pa, pb).
import chibi from './chibi.js'
import flat from './flat.js'
import sketch from './sketch.js'
import pixel from './pixel.js'
import mochi from './mochi.js'
import anime from './anime.js'
import storybook from './storybook.js'

export const STYLES = { chibi, flat, sketch, pixel, mochi, anime, storybook }
