// Types for director.js (plain JS so the browser preview can import it unbuilt).
import type { Pose } from './cats.js'
import type { Mood } from './moods.js'

export type Ritual = 'merge' | 'commit' | 'push' | 'deploy'
export type Kind = 'idle' | Mood
/** What the backdrop draws, as plain data: see the header of director.js. */
export type Scene = {
  kind: Kind
  weather: string
  /** The step of world.js's year through the window, or null: the shipped window (a clear day). */
  world: number | null
  /** When the scene began, in ms of the session clock. */
  at: number
  /** Where each kitten stood when it began (null: the everyday loop, nobody walking). */
  from: Pose[] | null
  /** Seconds into the scene this drawing begins. */
  joined: number
}
export declare const KINDS: readonly Kind[]
export declare const RITUALS: readonly Ritual[]
export declare const WALK_MAX: number
export declare const HOLD: Readonly<Record<'idle' | 'listen' | 'think' | 'reply', number>>
export declare const BACK_TO_THINK: number
export declare const RITUAL_WORDS: Readonly<Record<Ritual, RegExp>>
export declare const RITUAL_COMMANDS: Readonly<Record<Ritual, RegExp>>
export declare function ritualsInPrompt(text: string): Ritual[]
export declare function ritualsInCommand(command: string): Ritual[]
/** The everyday loop's time at clock time ms (seconds). */
export declare function loopAt(ms: number): number
export declare function firstScene(ms: number, world?: number | null): Scene
export declare function sceneOrNull(value: unknown): Scene | null
export declare function layoutAt(scene: Scene, ms: number): Pose[]
export declare function holdOf(scene: Scene, next: Kind): number
export declare function change(scene: Scene, kind: Kind, ms: number): Scene
export declare function settledIn(scene: Scene, ms: number): number
export declare function reweather(scene: Scene, weather: string, ms: number, world?: number | null): Scene
export declare function svgOf(scene: Scene): string
/** The picture in words, for the app's alt text. */
export declare function altOf(scene: Scene): string
/** What the kittens are asked to do and what they are doing (see director.js). Plain data: no clock, no I/O. */
export declare class Stage {
  /** stepMs: how long a world step lasts (0: no world). */
  constructor(options?: { stepMs?: number })
  readonly stepMs: number
  scene: Scene | null
  base: 'idle' | 'think' | 'reply'
  listen: boolean
  readonly queue: Ritual[]
  readonly played: Set<Ritual>
  want(): Kind
  ask(kind: Ritual): void
  sent(message: { quiet: boolean; rituals: readonly Ritual[] }): void
  turnStarted(): void
  spinner(base: 'think' | 'reply'): void
  ran(rituals: readonly Ritual[]): void
  turnEnded(stopped: boolean): void
  restore(kept: Scene | null, ms: number): { show: Scene | null }
  decide(ms: number): { show: Scene | null; wakeIn: number | null }
  worldStep(ms: number): { show: Scene | null; retryIn: number | null }
}
