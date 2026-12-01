// Types for garden.js (plain JS so the browser preview can import it unbuilt).
/** Garden colour classes: [property, day, night]. */
export declare const GARDEN_PAL: Readonly<Record<string, readonly [string, string, string]>>
/** Garden classes that stay bright at night. */
export declare const GARDEN_LIGHTS: ReadonlySet<string>
/** The season's flower colours for a world step. */
export declare function gardenCss(world: number): { day: string; night: string }
/** The wind's leaves over the garden. */
export declare const GARDEN_CSS: string
/** Animated elements each weather adds in the garden. */
export declare const GARDEN_MOVES: Readonly<Record<string, number>>
/** Everything of the garden behind the kittens, for a world step in a weather; spare: twinkling stars it may use. */
export declare function gardenBack(world: number, weather: string, spare: number): string
