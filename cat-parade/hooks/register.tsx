// Cat Parade: sets a look (warm paper by day, a dark near-neutral by night over a dimmed moonlit room) with the kitten room as its
// backdrop scene, draws that scene when the desktop or mobile app asks for it, and moves the kittens with the session:
// - you send a message: their ears perk up (listen), a short beat;
// - Claude works: they gather by the window to pray (think); once it writes its answer, they type on laptops (reply);
// - a merge, commit, push or deploy (asked for in your message, or a git or deploy command Claude ran): its ritual plays whole;
// - the turn ends: they walk home into the everyday loop;
// - you send "cat:sleep" (the whole message): they curl up and nap for a few minutes (scenes/director.js NAP), then wake
//   and go back to what the session is doing; nothing wakes them early;
// - every 10 to 15 minutes, while the room is quiet, a magic moment: one kitten flies across the room in a cape, floats
//   like a ghost, or strolls on two legs while the others watch (scenes/director.js MAGIC, magicPlan);
// - every few minutes the world through the window moves on a step (scenes/world.js): morning, noon and afternoon in
//   light mode (dusk, night and before dawn in dark), the moon's phases day by day, the seasons, and their weather;
//   on fair days of spring, summer and autumn the kittens are out in the garden (scenes/garden.js).
// How it is built: the scene is plain data in $.state (`scene`, see scenes/director.js), written only from events and
// timers; the Backdrop hook only reads it and draws svgOf(scene), so a redraw of the same scene is the same string (a new
// string restarts the picture). Every hook passes its event on unchanged and leaves its work to a timer (drive), so prompts
// and tools never wait on the kittens; that work runs one at a time, in order. What each event asks for and when a scene
// may give way is scenes/director.js Stage (plain data, tested on its own).
// `$` is only ever spelled $.noun.method(...) where it is used (the engine refuses a module that passes it around), so
// the work that needs it is closures made inside session.start, which owns the clock and the state for the load.
// The desktop app does not tell mods about typing in the composer yet (prompt.change's 'app' origin is reserved in this
// build, and prompt.edit is the terminal's editor), so listening happens when a message is sent.
// To change: UI colours in makeColors() below, the frosted glass in GLASS, the kitten style in SCENE (catParadeSvg's
// second argument, a key of STYLES in scenes/kittens/index.js), which event tells the stage what in register() below, hold
// times and ritual words in scenes/director.js, the year and its weather in scenes/world.js, the settings in
// .claude-plugin/plugin.json userConfig (read by readOptions).
import type { PluginOptions, Register, ThemeSetArgs, Timer } from 'claude-code'

import { makeColors } from './make-colors.js'
import { catParadeSvg } from './scenes/cats.js'
import type { Scene } from './scenes/director.js'
import { altOf, magicPlan, napAsked, ritualsInCommand, ritualsInPrompt, sceneOrNull, Stage, svgOf } from './scenes/director.js'

export const PLUGIN = 'cat-parade'
export const SCENE_NAME = 'cat-parade'
const SCENE_REF = { plugin: 'cat-parade', key: 'scene' } as const

// Built once per load: the same string every call (seeded), about 80,000 of the 131,072 allowed. Drawn until the session
// has a scene of its own in state (always, when reactions and the weather are both off).
// 'auto' makes the SVG follow the window's mode with prefers-color-scheme.
export const SCENE = catParadeSvg('auto', 'storybook')
export const SCENE_ALT = 'Storybook kittens napping, grooming, playing with yarn and gazing out of the window in a cozy room'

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

/** The settings (plugin.json userConfig), defaults filled in: reactions on or off, minutes per world step (0: no world, a
 * still clear day). */
export function readOptions(options: PluginOptions): { reactions: boolean; weatherMinutes: number } {
  const minutes = Number(options.weatherMinutes ?? 10)
  return {
    reactions: options.reactions !== false,
    weatherMinutes: Number.isFinite(minutes) && minutes > 0 ? Math.max(1, minutes) : 0,
  }
}

type Task = (stage: Stage) => void

// For the hooks that see a prompt or a tool call through: if one of ours ever fails, the event goes on as if we were not
// there (next(e) replays what an earlier call of ours settled to, so nothing runs twice). Never a refusal.
const passOn = <E, R>(_$: unknown, e: E, next: (e: E) => R) => next(e)

export const register: Register = (on, options) => {
  const settings = readOptions(options)
  const live = settings.reactions || settings.weatherMinutes > 0
  const stage = new Stage({ stepMs: settings.weatherMinutes * 60_000 })
  // The main loop's turn: whether one runs, the subagents running now (their spinners are not the room's), and the
  // last spinner mode acted on (a spinner is drawn again for every change of its words).
  let turnOn = false
  const agents = new Set<string>()
  let spun: 'think' | 'reply' | null = null
  // Built by session.start: drive(task) applies task to the stage from a timer, one at a time and in order, then draws
  // what the stage decides. Null until then (and in a test that raises no session.start): hooks only pass events on.
  let drive: ((task: Task) => void) | null = null
  let wake: Timer | null = null
  let cycle: Timer | null = null
  let magic: Timer | null = null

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
    if (!live) {
      return next(e)
    }

    let chain: Promise<void> = Promise.resolve()
    // Runs work after the work before it; work that fails is logged and the next goes on.
    const run = (work: (now: number) => Promise<void> | void) => {
      chain = chain
        .then(async () => {
          await work(await $.clock.now())
        })
        .catch(error => {
          $.ui.log(`${PLUGIN}: ${String(error)}`)
        })
      return chain
    }
    const show = async (scene: Scene | null) => {
      if (scene !== null) {
        await $.state.set(SCENE_REF, scene)
      }
    }
    // What the stage wants now, drawn, and one pending wake-up to ask again (a later one replaces it).
    const step = async (now: number) => {
      const decided = stage.decide(now)

      await show(decided.show)
      if (decided.wakeIn !== null) {
        wake?.cancel()
        wake = $.clock.after(Math.max(1, decided.wakeIn), () => {
          wake = null
          void run(step)
        })
      }
    }
    const world = async (now: number) => {
      const stepped = stage.worldStep(now)

      await show(stepped.show)
      if (stepped.retryIn !== null) {
        $.clock.after(stepped.retryIn, () => {
          void run(world)
        })
      }
    }

    // A fresh session starts the loop where the clock has it; after a reload the state still holds the scene, and
    // any mood in it is over (the turn that asked for it was the old copy's): the kittens walk home.
    wake?.cancel()
    await run(async now => {
      const kept = sceneOrNull((await $.state.get(SCENE_REF)).value)

      await show(stage.restore(kept, now).show)
      // Walking home (a mood was on): ask again when the walk is over, to draw the everyday loop.
      await step(now)
    })
    cycle?.cancel()
    cycle = settings.weatherMinutes > 0 ? $.clock.every(settings.weatherMinutes * 60_000, () => void run(world)) : null
    if (settings.reactions) {
      // A magic moment now and then: when it is due, the stage takes it only if the room is quiet (else it is skipped),
      // and the next one is planned from then.
      const plan = (now: number) => {
        magic?.cancel()
        magic = $.clock.after(magicPlan(now).inMs, () => {
          magic = null
          void run(async later => {
            stage.magic(magicPlan(later).kind)
            await step(later)
            plan(later)
          })
        })
      }
      await run(plan)
      drive = task => {
        $.clock.after(0, () => {
          void run(now => {
            task(stage)
            return step(now)
          })
        })
      }
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    // Only our own scene, and only on surfaces with room behind the chat.
    if (e.props.plugin !== PLUGIN || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    // Reading the scene subscribes this drawing: a new scene draws it again. With reactions and the weather both
    // off, the everyday scene, even if an earlier load left a scene in state (settings changed mid-session).
    const scene = live ? sceneOrNull((await $.state.get(SCENE_REF)).value) : null
    let source = SCENE
    let alt = SCENE_ALT

    if (scene !== null) {
      try {
        source = svgOf(scene)
        alt = altOf(scene)
      } catch (error) {
        $.ui.log(`${PLUGIN}: scene not drawn: ${String(error)}`)
      }
    }

    return <Svg source={source} alt={alt} />
  })

  if (!settings.reactions) {
    return
  }

  on('prompt.submit', async ($, e, next) => {
    // The ears perk up only for a message that starts a turn: one sent into a running turn leaves the ring praying.
    // Read before next(e), so a turn.start raised meanwhile can't make every message look sent into a running turn.
    const quiet = !turnOn
    const result = await next(e)

    // Only what the person sent, and only if no plugin dropped it. Only what it asks for goes on, never its text.
    if (result.drop === undefined && e.isMeta !== true) {
      const nap = napAsked(e.text)
      const message = { quiet, rituals: nap ? [] : ritualsInPrompt(e.text), nap }

      drive?.(s => s.sent(message))
    }

    return result
  }).catch(passOn)

  on('turn.start', ($, e, next) => {
    if (e.agentId !== undefined) {
      agents.add(e.agentId)
      return next(e)
    }
    turnOn = true
    spun = null
    drive?.(s => s.turnStarted())

    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId !== undefined) {
      agents.delete(e.agentId)
      return next(e)
    }
    turnOn = false
    // Stopped or failed: no ceremony left to play.
    const stopped = e.reason !== 'answer'

    drive?.(s => s.turnEnded(stopped))

    return next(e)
  })

  // The desktop's spinner says what the turn is doing: 'responding' while Claude writes its answer. Drawing it as it
  // was (next(e)), this only notes a change of mode for a timer to act on (state can't be written while drawing).
  on('ui.render', { component: 'Spinner' }, ($, e, next) => {
    if (e.surface !== 'desktop' || !turnOn || agents.has(e.requestId)) {
      return next(e)
    }
    const mode = e.props.mode
    const base = mode === 'responding' ? 'reply' : mode === 'thinking' ? 'think' : null

    if (base !== null && base !== spun) {
      spun = base
      drive?.(s => s.spinner(base))
    }

    return next(e)
  })

  // A git merge, commit or push, or a deploy, that Claude ran and that went through: its ritual (once per message).
  const ran = (command: string, result: { deny?: string; isError?: boolean }) => {
    if (result.deny === undefined && result.isError !== true) {
      const rituals = ritualsInCommand(command)

      if (rituals.length > 0) {
        drive?.(s => s.ran(rituals))
      }
    }
  }

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const result = await next(e)

    ran(e.command, result)

    return result
  }).catch(passOn)

  on('tool.call', { tool: 'PowerShell' }, async ($, e, next) => {
    const result = await next(e)

    ran(e.command, result)

    return result
  }).catch(passOn)
}
