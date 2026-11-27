// Types for cats.js (plain JS so the browser preview can import it unbuilt).
export declare const WIDTH: number
export declare const HEIGHT: number
/** Seconds in one loop of the whole room. */
export declare const PERIOD: number
/** At most this many kittens travel at once. */
export declare const CAP: number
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
/** Every kitten's plan and the yarn ball's rolls, for previews and tests. */
export declare function scenePlan(style?: string): {
  cats: KittenPlan[]
  ball: { rolls: Array<{ t0: number; t1: number; a: { x: number; y: number }; b: { x: number; y: number }; rot: number }> }
}
/** The whole scene as one SVG string. `mode` 'auto' follows the window; style defaults to 'storybook'. */
export declare function catParadeSvg(mode?: 'auto' | 'light' | 'dark', style?: string): string
/** One kitten in one drawing, unanimated, for close-up previews. */
export declare function kittenSvg(style: string, coatIndex: number, drawingName: string): string
