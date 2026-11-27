// Cat Parade: sets a look (warm paper by day, a dark near-neutral by night over a dimmed moonlit room) with the kitten room as its
// backdrop scene, and draws that scene when the desktop or mobile app asks for it.
// The scene itself is built in scenes/cats.js (see its header); this file only wires it in.
// To change: UI colours in makeColors() below, the frosted glass in GLASS, the kitten style in
// SCENE (catParadeSvg's second argument, a key of STYLES in scenes/kittens/index.js).
import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { catParadeSvg } from './scenes/cats.js'

export const PLUGIN = 'cat-parade'
export const SCENE_NAME = 'cat-parade'

// Built once per load: the same string every call (seeded), about 80,000 of the 131,072 allowed.
// 'auto' makes the SVG follow the window's mode with prefers-color-scheme.
export const SCENE = catParadeSvg('auto', 'storybook')

const { theme, problems } = makeColors({
  label: 'Cat Parade',
  roles: { accent: '#d9772e', danger: '#c0453a', success: '#4f8a45', warning: '#b8862a', pro: '#7a5fb0' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#efe3cf',
        'surface-1': '#f5ebdb',
        'surface-2': '#faf4e9',
        'text-primary': '#2b2119',
        'text-secondary': '#54463a',
        'text-muted': '#6b5c4d',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        // Near-neutral dark greys close to the app's own dark theme, with only a hint of moonlit
        // violet, so text stays easy to read over the dimmed night room.
        'surface-0': '#1c1b1f',
        'surface-1': '#232227',
        'surface-2': '#2a292f',
        'surface-3': '#323137',
        'text-primary': '#eeebf2',
        'text-secondary': '#ccc8d4',
        'text-muted': '#a9a5b3',
      },
    },
  },
})

export const COLOR_PROBLEMS = problems

// No tint: a tint is one raw colour for both modes, and this scene serves both,
// so the panels keep the app's own per-mode colour and only blur and opacity are set.
const GLASS = { blur: 12, opacity: 0.55 }

export const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: GLASS },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.log(`${PLUGIN}: ${unpainted}`)
    }
    try {
      const set = await $.theme.set(LOOK)

      if (!set.isDrawn) {
        $.ui.log(`${PLUGIN}: theme not drawn here (${set.reason})`)
      }
    } catch (error) {
      // A look the engine refuses must not cost the session its start.
      $.ui.log(`${PLUGIN}: theme refused: ${String(error)}`)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    // Only our own scene, and only on surfaces with room behind the chat.
    if (e.props.plugin !== PLUGIN || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="Storybook kittens napping, grooming, playing with yarn and gazing out of the window in a cozy room" />
  })
}
