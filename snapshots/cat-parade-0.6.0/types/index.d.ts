// The values Cat Parade keeps in $.state for the session (any plugin may read them; only this one writes).
// scene: what the backdrop draws (hooks/scenes/director.js describes each field). Only kinds, positions and
// the world's step are kept, never prompt or command text. `world` is missing from a scene a 0.3 version kept:
// read as null (no world), so such a scene still draws, and a reload with the world on moves it into the world at once.
declare module 'claude-code' {
  interface PluginState {
    'cat-parade': {
      scene: {
        kind: 'idle' | 'listen' | 'think' | 'reply' | 'merge' | 'commit' | 'push' | 'deploy' | 'nap' | 'wake' | 'fly' | 'ghost' | 'stroll'
        weather: string
        world?: number | null
        at: number
        from: Array<{ x: number; y: number; l: number; f: number; p: string }> | null
        joined: number
      }
    }
  }
}
