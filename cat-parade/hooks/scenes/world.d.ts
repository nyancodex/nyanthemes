// Types for world.js (plain JS so the browser preview can import it unbuilt).
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
/** What a step of the year is. time: 0..2 (TIMES); moon: 0 (new) .. 4 (full) .. 7; weather: one of cats.js WEATHERS. */
export type World = { step: number; season: Season; day: number; time: number; moon: number; weather: string }
export declare const SEASONS: readonly Season[]
export declare const DAYS: number
/** The times of a day: [day face (light mode), night face (dark mode)]. */
export declare const TIMES: ReadonlyArray<readonly [string, string]>
export declare const MOON_PHASES: number
/** Steps in a year. */
export declare const WORLD_STEPS: number
/** The weather at each step of a season. */
export declare const SEASON_WEATHER: Readonly<Record<Season, readonly string[]>>
/** Where the kittens are. */
export declare const PLACES: readonly ['room', 'garden']
/** Where the kittens are at a step in a weather: the garden on fair steps of spring, summer and autumn (not the third
 * time of a day), the room otherwise; a null world is the room. */
export declare function placeOf(world: number | null | undefined, weather: string): 'room' | 'garden'
/** The sun at [x, y, r] for a time of day; the moon at [x, y, r] in a phase. */
export declare function sunSvg(at: readonly [number, number, number], time: number): string
export declare function moonSvg(at: readonly [number, number, number], moon: number): string
/** What step `step` of the year is (wraps). */
export declare function worldOf(step: number): World
/** The step the clock has at ms, stepMs per step. */
export declare function worldAt(ms: number, stepMs: number): number
/** How much of the moon is lit, 0 (new) to 1 (full). */
export declare function moonLight(moon: number): number
/** The world's colour rules for a step in a weather, laid where the weather's go. */
export declare function worldCss(world: number, weather: string, wpal: { day: readonly (string | number)[] | null; night: readonly (string | number)[] | null } | null): { day: string; night: string }
/** The visitors' motion rules. */
export declare const WORLD_CSS: string
/** The window's contents for a step in a weather, with `spare` animated elements to hand out. */
export declare function worldWindow(world: number, weather: string, spare: number, clouds: string, deck?: string): string
/** The sill pot in the step's season. */
export declare function worldSill(world: number): string
