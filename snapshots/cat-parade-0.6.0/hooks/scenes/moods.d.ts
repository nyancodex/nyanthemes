// Types for moods.js (plain JS so the browser preview can import it unbuilt).
import type { Mode, Pose } from './cats.js'

export type Mood = 'listen' | 'think' | 'reply' | 'merge' | 'commit' | 'push' | 'deploy' | 'nap' | 'wake' | 'fly' | 'ghost' | 'stroll'
/** Every mood, in a sensible order for previews. */
export declare const MOODS: readonly Mood[]
/** E: seconds until every kitten has walked to its place; T: until the one-shot choreography has played out. */
export declare function moodTiming(mood: Mood, from: ReadonlyArray<Pose>): { E: number; T: number }
/** Where the app leaves the room in view: [left, right] x bands of the scene that a mood keeps to (see moods.js). */
export declare const CLEAR: ReadonlyArray<readonly [number, number]>
/** The corner plant's leaves as circles [x, y, r]: what a mood keeps off (the plant is painted over the kittens). */
export declare const LEAF_DOTS: ReadonlyArray<readonly [number, number, number]>
/** What a mood leaves in view once settled, as boxes [left, top, right, bottom] (kittens and props; none for listen). */
export declare function moodExtents(mood: Mood, from: ReadonlyArray<Pose>): Array<[number, number, number, number]>
/** A magic moment's performer (its index and steps) and when it has walked to its spot (E). */
export declare function magicTrace(mood: 'fly' | 'ghost' | 'stroll', from: ReadonlyArray<Pose>): { who: number; performer: Array<Pose & { t: number; o?: number; k?: number }>; E: number }
/** Where each kitten ends up in a mood: where the next scene walks them from. */
export declare function moodLayout(mood: Mood, from: ReadonlyArray<Pose>): Pose[]
/**
 * One mood's scene as an SVG string. from: where each kitten starts (the loop's moment or the last
 * mood's layout; left out, the loop's start). elapsed: seconds the mood has been on (joins part way).
 * world: a step of world.js's year through the window (null: the shipped window).
 */
export declare function moodSvg(mood: Mood, options?: { mode?: Mode; weather?: string; from?: ReadonlyArray<Pose> | null; elapsed?: number; world?: number | null }): string
/** Seconds the walk home from a mood takes, after which the everyday loop is drawn again. */
export declare const HOME_WALK: number
/** The kittens walking home from a mood (from: its layout) to where the loop has them HOME_WALK s after loop time startAt. */
export declare function homeSvg(from: ReadonlyArray<Pose>, startAt: number, options?: { mode?: Mode; weather?: string; elapsed?: number; world?: number | null }): string
