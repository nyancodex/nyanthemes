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
/** Every weather the window can show (the order it moves on in is director.js WEATHER_CYCLE). */
export declare const WEATHERS: readonly string[]
/** Where each kitten is at loop time t (seconds; wraps at PERIOD) in the shipped plan. */
export declare function posesAt(t: number): Pose[]
/**
 * The whole scene as one SVG string. `mode` 'auto' follows the window; style defaults to 'storybook'.
 * weather: one of WEATHERS. startAt: seconds into the loop to begin at. from: where each kitten walks
 * home from (a mood's layout; storybook only), joining the loop on arrival.
 */
export declare function catParadeSvg(mode?: Mode, style?: string, options?: { weather?: string; startAt?: number; from?: ReadonlyArray<Partial<Pose> & { x: number; y: number } | null> | null }): string
/** One kitten in one drawing, unanimated, for close-up previews. */
export declare function kittenSvg(style: string, coatIndex: number, drawingName: string): string
