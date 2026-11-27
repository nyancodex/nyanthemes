// Types for moods.js (plain JS so the browser preview can import it unbuilt).
import type { Mode, Pose } from './cats.js'

export type Mood = 'listen' | 'think' | 'reply' | 'merge' | 'commit' | 'push' | 'deploy'
/** Every mood, in a sensible order for previews. */
export declare const MOODS: readonly Mood[]
/** E: seconds until every kitten has walked to its place; T: until the one-shot choreography has played out. */
export declare function moodTiming(mood: Mood, from: ReadonlyArray<Pose>): { E: number; T: number }
/** Where each kitten ends up in a mood: where the next scene walks them from. */
export declare function moodLayout(mood: Mood, from: ReadonlyArray<Pose>): Pose[]
/**
 * One mood's scene as an SVG string. from: where each kitten starts (the loop's moment or the last
 * mood's layout; left out, the loop's start). elapsed: seconds the mood has been on (joins part way).
 */
export declare function moodSvg(mood: Mood, options?: { mode?: Mode; weather?: string; from?: ReadonlyArray<Pose> | null; elapsed?: number }): string
