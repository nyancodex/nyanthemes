// Types for cats.js (plain JS so the browser preview can import it unbuilt).
export declare const WIDTH: number
export declare const HEIGHT: number
/** Seconds in one loop of the whole room. */
export declare const PERIOD: number
/** At most this many kittens travel at once. */
export declare const CAP: number
/** Depth a moving kitten keeps from another whose footprint it overlaps (passing in front or behind, not through). */
export declare const PASS: number
export declare const STYLES: Record<string, { poses?: string[]; [key: string]: unknown }>
export declare const COATS: ReadonlyArray<{ key: string; name: string }>
export declare const ODDS: Record<string, number>
/** Featured moments: [time in seconds, action, kitten indexes (the first leads)]. */
export declare const SCRIPT: ReadonlyArray<[number, string, number[]]>
/** Every pose name a plan can use. */
export declare const POSES: string[]
export type Point = { x: number; y: number; l: number }
export type Segment = { p: string; t0: number; t1: number; a: Point; b: Point; f: number; w: number | null }
export type KittenPlan = { i: number; segs: Segment[]; words: string[]; acts: Array<[number, string]> }
/** Farther up the floor is farther away: the depth scale at floor height y. */
export declare function depthScale(y: number): number
/** A kitten's on-screen footprint by pose, unscaled: [half width, height above the feet]. */
export declare const FOOT: Record<string, [number, number]>
/** The seed of the shipped loop. */
export declare const SEED: number
/** Every kitten's plan, the yarn ball's rolls, and the times two kittens are meant to be close
 * ([i, j, from, to]: a boop or the end of a chase), for previews and tests. The scene always uses
 * SEED; another seed is for previews and planner checks only. */
export declare function scenePlan(seed?: number): {
  cats: KittenPlan[]
  social: Array<[number, number, number, number]>
  ball: { rolls: Array<{ t0: number; t1: number; a: { x: number; y: number }; b: { x: number; y: number }; rot: number }> }
}
export type Mode = 'auto' | 'light' | 'dark'
/** Where a kitten stands at a moment: lifted l, facing f (1 right, -1 left), in pose p. */
export type Pose = { x: number; y: number; l: number; f: number; p: string }
/** The corner plant's leaves (painted over the kittens): [stem end x, y, tilt in degrees, which green]. */
export declare const PLANT_LEAVES: ReadonlyArray<readonly [number, number, number, number]>
/** Every weather the window can show (which comes when: world.js SEASON_WEATHER). */
export declare const WEATHERS: readonly string[]
/** Animated elements the window may use in a scene with a world, the weather's included. */
export declare const WINDOW_BUDGET: number
/** Animated elements each weather adds to the window (and curtains). */
export declare const WEATHER_MOVES: Readonly<Record<string, number>>
/** Where each kitten is at loop time t (seconds; wraps at PERIOD) in the shipped plan. */
export declare function posesAt(t: number): Pose[]
/**
 * The whole scene as one SVG string. `mode` 'auto' follows the window; style defaults to 'storybook'.
 * weather: one of WEATHERS. startAt: seconds into the loop to begin at (the walk home from a mood is
 * moods.js homeSvg, its own scene). world: a step of world.js's year through the window (null: the shipped window).
 */
export declare function catParadeSvg(mode?: Mode, style?: string, options?: { weather?: string; startAt?: number; world?: number | null }): string
/**
 * The shared frame of a scene (moods.js draws its scenes in it): the mode's rule wrappers, the opening tag, defs, the
 * rules, and the place: the room, or the garden when the world puts the kittens out (world.js placeOf), in two
 * layers (back behind the kittens, front over them). world: a step of world.js's year, or null (the shipped room).
 */
export declare function sceneShell(mode?: Mode, weather?: string, st?: unknown, world?: number | null): {
  night: (rules: string) => string
  day: (rules: string) => string
  open: string
  defs: string
  css: string
  styleCss: string
  place: 'room' | 'garden'
  room: { back: string; front: string }
}
/** One kitten in one drawing, unanimated, for close-up previews. */
export declare function kittenSvg(style: string, coatIndex: number, drawingName: string): string
