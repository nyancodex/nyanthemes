// The values Cat Parade keeps in $.state for the session (any plugin may read them; only this one writes).
// scene: what the backdrop draws (hooks/scenes/director.js describes each field). Only kinds and
// positions are kept, never prompt or command text.
declare module 'claude-code' {
  interface PluginState {
    'cat-parade': {
      scene: {
        kind: 'idle' | 'listen' | 'think' | 'reply' | 'merge' | 'commit' | 'push' | 'deploy'
        weather: string
        at: number
        from: Array<{ x: number; y: number; l: number; f: number; p: string }> | null
        joined: number
      }
    }
  }
}
