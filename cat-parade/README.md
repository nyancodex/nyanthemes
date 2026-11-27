# Cat Parade

A Claude Code desktop theme: storybook kittens of seven coats (ginger tabby, black, white, grey tabby, tuxedo, Siamese, calico) live in a cozy room behind the chat. They nap (with floating z's), loaf, groom, knead, stretch, yawn, roll over, gaze out of the window, climb the cat tree, sunbathe, and now and then hunt, bat the yarn ball, boop noses (a little heart) or chase each other, with the odd "meow!" in a speech bubble. The room has a bookshelf, a floor lamp, bunting, a curtained window with a window seat, a cat tree, a cat bed, bowls, plants and a braided rug.

Calm first: the scene plays for hours beside your work, so quiet actions dominate, at most two kittens travel at once, fast play is rare and kept to the sides, and the middle of the room (behind the chat text) stays low-contrast. Light windows get a sunny room; dark windows get the same room by moonlight, dimmed close to the app's own dark background so text reads easily. The app's UI colours follow: warm paper by day, dark near-neutral greys by night.

Built on the pattern of Anthropic's `theme-examples` plugin (v0.6.0).

## Use

Install it from this repository's marketplace (a private repo: you need read access and a git credential for github.com; the [root README](../README.md#install) has every way to install, update and remove it, including the desktop app's menus):

```text
/plugin install cat-parade --marketplace nyancodex/nyanthemes
```

Once installed, it is on. Every session sets the look at its start (`session.start`), so no command is needed. A new session shows it after your first message. There is no sound: a theme's sound is synthesized tones that the app plays on its own cues, so a meow can't be timed to a bubble.

## Moods, weather and the world outside

The kittens react to what happens in the session, each mood its own scene over the same room:

| When | The kittens |
| --- | --- |
| You send a message | stand up where they are, ears pricked, turned toward the prompt, for a short beat (`listen`) |
| Claude thinks (the turn starts) | gather in a ring by the window, each turns round on the spot and sits to pray; the room dims, candles light one by one, light rises from every head into a glowing sphere (`think`) |
| Claude writes its answer (the desktop's spinner says `responding`) | pull out little laptops at the sides of the room and type away, code glyphs floating up (`reply`) |
| A merge | huddle and shrink into one big patchwork kitten (`merge`) |
| A commit | gather round a box, close, tape and stamp it with a paw seal (`commit`) |
| A push | line up, each pushing the one ahead, the front one pushing the box along (`push`) |
| A deploy | ginger climbs into a cardboard rocket ("SHIP IT"), three lights count down, it lifts off, the others wave (`deploy`) |
| The turn ends | walk home (6 s), then the everyday loop carries on where the clock has it |

A ritual (merge, commit, push, deploy) plays when your message asks for it or when Claude runs it, through Bash or PowerShell.
- **Your message:** the words merge, commit, push, and deploy or ship, as whole words. "commit and push this" plays commit, then push. A word is enough: "push back on this" plays the push too.
- **Claude's commands:** `git merge` / `gh pr merge`, `git commit`, `git push` (git's own options like `-C dir` allowed; `git log --grep=push` is no push), or a deploy or publish command (`deploy`, `kubectl apply`, `helm upgrade`, `terraform apply`, `gh release create`, `docker push`, `npm publish`...). Only a command that went through counts.

Each ritual plays whole, at most once per message (or per turn, when a turn starts without a message of yours, like an automated prompt). Several play one after another, then the room goes back to what the turn is doing.

Calm rules: every scene stays at least a few seconds (listening 4 s, praying and typing 8 s, a ritual until it has played out), and the kittens go from typing back to praying only after 30 s, so a turn that switches between thinking and writing doesn't send them walking back and forth. A message sent while Claude is already working doesn't make them stand up (it would break the ring); its rituals still play.

The world through the window moves on a step every 10 minutes, a storybook year not tied to the real date, time or weather (`hooks/scenes/world.js`):

- **Time of day:** three steps a day. The room itself follows the app's light or dark mode, so each step has a day face, drawn in light mode (morning with a low sun on the left, noon with the sun high, a golden afternoon), and a night face, drawn in dark mode (a violet dusk with the moon rising, deep night with the moon high, a blue hour before dawn). Only the window and the light it throws on the floor change; the room's surfaces behind the chat stay the same.
- **The moon:** a phase a day, new to full and back (two moon months a year). A fuller moon throws a brighter moonbeam; a new moon is not drawn.
- **Seasons:** four days each. A tree stands outside the window: blossom in spring, full green in summer, orange and gold in autumn (with leaves on the hill), bare with snow on its branches in winter. The hill turns green, gold or snowy, and the pot on the sill grows a tulip, a sunflower, a pumpkin beside it, or a little pine.
- **Weather:** one per step, from the season's own list: mostly fair, rain now and then, wind, and snow only in winter. A grey sky takes on the time of day's colour, and the sun or moon hides behind rain and snow.
- **Visitors:** a bird glides past now and then by day (not in rain, snow or wind); a meteor slides slowly across a clear night sky and fades; fireflies glow softly on summer nights. Each is one slow movement, mostly off the glass, never a flash. More visitors are planned.
- **The garden:** on the fair days of spring, summer and autumn (clear, cloudy or windy), the kittens are out in the back garden, all but each day's third step (they come in for the afternoon, and before dawn). Rain, snow and the whole of winter keep them in. The garden is the outside of the same house: a big tree in its season with a deck round the trunk and a stump beside it, a picket fence with a flower border and a birdhouse, hills beyond, bunting, a garden lamp, a wicker basket, the back door with the bowls on the lawn, and a bench under the house's window, where the white kitten peeks in over the window box. The whole sky is the world's: the sun or the moon in its phase and the stars, clouds or leaves on the wind. By night the lamp glows and the window is lit from inside.

The kittens do the same things in the same spots in both places: the garden is drawn over the room's places (the deck where the cat tree's top is, the stump at its landing, the bench at the window seat, the basket at the bed, the same potted plant), so one loop serves both. Going out or coming in is a cut from one picture to the next, at a world step. The scene on screen carries on through each step (the kittens are joined where they were); mid-walk home it waits until the kittens are home. Rituals stay at the sides of the room, clear of the app's frosted chat column, the sidebar and the corner plant's leaves: the prayer ring, the merge and the rocket right of the column, the box and the push line (diagonal, into the room) left of it.

Settings (the plugin's options): **Kittens react to the session** (`reactions`, on by default; off keeps them to the everyday loop) and **Minutes per step of the world outside** (`weatherMinutes`, 10 by default, the same key as before 0.4; 0 turns the world off: a still clear day in the shipped window). With both off the room is exactly the v0.2 scene. A session starts the year where the clock has it (step = minutes since 1970 / `weatherMinutes`, round the 48-step year), so each new session picks up a different moment. A session that a 0.3 version ran (its scene kept with no world) is moved into the world as soon as the mod reloads. Where the app has no settings screen for plugin options, set them in `~/.claude/settings.json`: `"pluginConfigs": { "cat-parade": { "options": { "reactions": false, "weatherMinutes": 0 } } }` (a folder-loaded copy may be keyed `cat-parade@inline`); a change reloads the mod.

What it can't see yet: the desktop app doesn't tell mods about typing in its message box (in Claude Code 2.1.330 the event for it, `prompt.change` with origin `app`, is reserved and never raised), so the kittens perk up when you send, not while you type. Listening while you type is a matter of hooking that event in `hooks/register.tsx` once the app raises it. The "answering" switch depends on the desktop raising its spinner to mods (`ui.render` of `Spinner`, `mode: 'responding'`); where it doesn't, they keep praying until the turn ends.

## Reduced motion

With reduced motion on, the room rests in a finished picture: the ginger kitten meows, the Siamese naps in the bed, the tuxedo naps on the cat tree, the white kitten watches the window, the black one loafs in the sunbeam, the grey one grooms and the calico loafs by the yarn.

## Files: to change X, edit Y

| To change | Edit |
| --- | --- |
| How the theme is set, glass, UI colours | `hooks/register.tsx`: `LOOK`, `GLASS`, the `makeColors()` call |
| Which kitten style is used | `hooks/register.tsx`: `SCENE` (second argument of `catParadeSvg`, a key of `STYLES`), and `svgOf()` in `hooks/scenes/director.js` for the scenes after the first; only storybook draws the moods (`moodsDrawnBy`) |
| How lively it is: action odds, each kitten's tastes, meow chance, travel cap, speeds | `hooks/scenes/cats.js`: `ODDS`, `LIKES`, `MEOW`, `CAP`, `GAIT` |
| The featured moments (yarn, boops, hunt, chase, zoomies) and when they happen | `hooks/scenes/cats.js`: `SCRIPT` |
| Where each kitten starts and ends (the reduced-motion still) | `hooks/scenes/cats.js`: `CAST` (and `SPOTS`, `BALL`) |
| Loop length | `hooks/scenes/cats.js`: `PERIOD` |
| Room shapes, room colours (day and night), how dark the night room is | `hooks/scenes/cats.js`: `room()`, `PAL`, `NIGHT_DIM` |
| When the kittens are in the garden | `hooks/scenes/world.js`: `placeOf()` (drawn by `sceneShell()` in `hooks/scenes/cats.js`, its `place`) |
| The garden's shapes and colours: the tree, deck and stump, fence, border, birdhouse, house, window box, bench, door, basket, lawn, where the sun and the moon sit | `hooks/scenes/garden.js`: `gardenBack()` and its helpers (`treeSvg()`, `houseSvg()`, `gardenWeather()`), `GARDEN_PAL` (night dimmed by `palRules()` in `cats.js`), `FLOWERS`, `SUN_AT`, `MOON_AT`, `STARS`, the wind in `GARDEN_CSS` and its weight in `GARDEN_MOVES`; the plant in front is `plantFront()` in `cats.js`, shared with the room |
| Planner and motion scheme | `hooks/scenes/cats.js` (its header explains both) |
| How much room kittens keep from each other | `hooks/scenes/cats.js`: `FOOT` (footprint per pose), `REST_FOOT` (still kittens), `PASS` (depth gap to pass another) |
| Which loop plays (the random draws) | `hooks/scenes/cats.js`: `SEED`; compare candidates with `node preview/sweep.mjs 60 --list`, and the tests must pass for the one you pick |
| One style's kitten drawing | `hooks/scenes/kittens/<style>.js`; the contract and the reserved class names are in `kittens/index.js` |
| A storybook pose | `hooks/scenes/kittens/storybook.js`: `POSE_DEFS` (shared parts in `HEAD_DEF`, `FACES`, `BODY_DEFS`; coat colours in `coatVars()`) |
| A mood pose (alert, pray, type, push, cheer, big) | `hooks/scenes/kittens/storybook.js`: `MOOD_DEFS`, `PERK_DEF`, `LAPTOP`, `MOOD_CSS` |
| What the kittens do in a mood, where, and when | `hooks/scenes/moods.js`: `PLANS` (one per mood), places in `SEATS`, `RING`, `MERGE_AT`, `BOX_AT`, `LINE`, `ROCKET_AT`, kept inside the clear bands `CLEAR` and off the plant's `LEAF_DOTS` (what each mood leaves in view: `moodExtents()`, pose sizes in `REACH`); props in `boxSvg()`, `rocketSvg()`, `MOOD_CSS`, colours per mode in `PROP_PAL`; how dark it gets while praying in `DIM`; how long each takes in `moodTiming()` (from the plan) |
| Which event moves the kittens how (prompt, turn, spinner, commands) | `hooks/register.tsx`: the hooks in `register()`, which only tell the `Stage` what happened |
| When a scene may give way, and in what order moods and rituals play | `hooks/scenes/director.js`: `Stage` (`want()`, `decide()`), `HOLD`, `BACK_TO_THINK`, `holdOf()` |
| Which prompt words and commands start a ritual | `hooks/scenes/director.js`: `RITUAL_WORDS`, `RITUAL_COMMANDS` (`GIT` for git's own options) |
| The year: seasons, days, times of day, moon phases, and which weather comes when | `hooks/scenes/world.js`: `SEASONS`, `DAYS`, `TIMES`, `MOON_PHASES`, `SEASON_WEATHER`, `worldOf()`; where a session starts the year in `worldAt()`; stepping on in `Stage.worldStep()` in `hooks/scenes/director.js`; the default minutes per step in `.claude-plugin/plugin.json` `userConfig.weatherMinutes` (read by `readOptions()` in `hooks/register.tsx`) |
| How the world looks through the window: sky and beam colours per time of day, the hill and the tree per season, the sun, the moon and the stars, the sill pot | `hooks/scenes/world.js`: `SKY`, `BEAM`, `OVERCAST` (how far a grey sky covers them), `HILL`, `TREE_PAL`, `SUN_AT`, `MOON_AT`, `STARS`, `sunSvg()`, `moonSvg()`, `treeSvg()`, `worldSill()`; laid in by `room()` and `sceneShell()` in `hooks/scenes/cats.js` |
| The visitors (bird, meteor, fireflies) and how many may move | `hooks/scenes/world.js`: `worldWindow()` (who comes when) and `WORLD_CSS` (their motion); the window's budget is `WINDOW_BUDGET` and each weather's share `WEATHER_MOVES` in `hooks/scenes/cats.js` |
| The settings | `.claude-plugin/plugin.json` `userConfig`, read by `readOptions()` in `hooks/register.tsx` |
| What is kept in `$.state` | `types/index.d.ts` (the contract `claude plugin validate` checks) and `hooks/scenes/director.js` (its header explains each field); `sceneOrNull()` checks a value read back |
| The alt text of each scene | `hooks/scenes/director.js`: `altOf()` (`DOING`, `SKY`, and `SEASON_SKY` with a world; `GARDEN_DOING`, `GARDEN_SKY` in the garden); the everyday one is `SCENE_ALT` in `hooks/register.tsx` |
| The weathers and how they look | `hooks/scenes/cats.js`: `WEATHERS`, `WEATHER_PAL` (with a world, mixed into its sky by `worldCss()` in `world.js`), `windowWeather()`, the weather loops at the end of `BASE_CSS` |
| Walking between scenes, the walk home, and joining the loop part way | `hooks/scenes/cats.js`: `walkSteps()`, `timelineCat()`, the `startAt` option of `catParadeSvg()`; the walk home is `homeSvg()` and `HOME_WALK` in `hooks/scenes/moods.js`, settled into the loop by `Stage.decide()` in `hooks/scenes/director.js` |
| Colour-to-design-system mapping | `hooks/make-colors.js` / `.d.ts`: copied unchanged from the plugin-authoring skill; recopy when Claude Code updates and rerun the tests |

Styles: `storybook` (shipped), `chibi`, `flat`, `sketch`, `pixel`, `mochi`, `anime`. All seven ship, because `kittens/index.js` imports them and the previews use them. Only storybook draws every pose; the others have a run and a sit drawing and fall back to those (walking kittens run, sleeping ones sit).

## Rules the scene must keep

- Under 131,072 characters per mode, for every style (storybook is about 82,000, up to about 88,500 with the world through the window; anime, the largest, about 120,000). Storybook fits sixteen poses by drawing each once in `<defs>` and reusing it with `<use>`; coat colours reach the shared drawing as inherited CSS variables. `tests/cat-parade.test.tsx` checks the size.
- Pure vector: no `<image>`, no CDATA, no comments. The only `href`s are `<use href="#id">` links to the scene's own ids (the tests check each target exists).
- Well-formed: a raw `<`, `>` or bare `&` in any text (a code glyph, a word) breaks the whole picture and the app draws nothing; escape it (`&lt;`). The tests check every scene: each style, each weather, each mood, and the walk home from each mood.
- Mood scenes, weathers and every step of the world follow the same rules (size, ids, links, weight); a mood joined part way is the same picture shifted in time (tested). With no world (`world: null`) the window is drawn exactly as before 0.4, so `SCENE` is byte for byte the shipped everyday scene.
- The garden keeps the room's places: something to stand on at the cat tree's top and landing, the window seat and the bed, the bowls in their place, and the same plant painted over the kittens (tested). Nothing else stands up from the lawn where the kittens walk (y 470 to 930), because the back layer is painted under every kitten; flat things (mowing stripes, the daisy ring, stepping stones) are fine. Rain and snow never fall over the garden (`placeOf()` keeps the kittens in, whatever weather a caller asks for), so no shower is ever drawn over the whole picture behind the chat. The sky now fills the top of the picture, behind the top of the chat column: check the chat reads over every day and night face (preview with the app mock) after changing sky colours. Garden classes start with `g` and two letters (kitten styles must not use them). The garden's markup is smaller than the room's, so every style stays under the size limit (tested).
- A mood keeps its kittens and props out from under the app's glass and off the corner plant: inside `CLEAR` in `moods.js` (x 290–685 and 1195–1485 of the 1600-wide scene) and clear of `LEAF_DOTS` (the leaves, from `PLANT_LEAVES` in `cats.js`, painted over everything). The right band was measured in the user's desktop window (2026-11-27: the scene drawn at 1.614x, fitted from two prayer candles and the sphere; the chat column's glass ends at x ~1180–1187). The left band is inferred: the screenshot showed nothing left of the chat text, so the glass at x ~690 and the sidebar over x < ~285 assume a column centred in the main area. The tests hold every mood's `moodExtents()` (boxes from `REACH`, measured per pose on the drawings) inside them from any starting moment. Listening is the exception (the kittens stand up where they are), and the everyday loop may wander behind the glass. Another window size moves the column: re-measure from a screenshot (two known points, such as the candles either side of the top praying kitten) and update `CLEAR` and the preview mock together.
- The backdrop draws from state only: `svgOf(scene)` in `hooks/scenes/director.js`, the scene written by events and timers (a state write is refused while drawing). The same scene must give the same string: a new string restarts the picture in the app, so nothing time-dependent goes into the drawing but the scene's own fields. With no scene in state, the backdrop is `SCENE` exactly.
- No hook makes the app wait on the kittens: each passes its event on unchanged and leaves its work to a zero timer (`drive` in `register.tsx`); the hooks that see a prompt or a tool call through have a `.catch` that passes the event on if ours ever fails. Only kinds and positions are kept in state, never prompt or command text (any plugin can read state).
- `$` is only ever written `$.noun.method(...)` where it is used (the engine refuses a module that passes `$` around), so the work that needs the clock and state is closures made inside `session.start`.
- A change never cuts a walk short: a walk takes at most 5.3 s (`walkSteps`), every hold is longer (`WALK_MAX` is 6 s), and a world step mid-walk home waits until the walk is over (`settledIn()`), then draws the loop in the new step: simpler than redrawing the walk part way (which `homeSvg`'s `elapsed` would allow).
- Not too heavy: the app holds a scene still when it is. `tests/scene-stats.js` counts animated elements (copies made by `<use>` included, and an inline `animation:` shorthand as well as a class rule: before 0.4 it missed the shorthand, so the mood and walk-home figures were undercounted); the tests keep storybook under 360 (321 today) and the other styles under 200. The everyday loop in the clear shipped window (321) is the heaviest the app is known to move, so no other scene may be heavier: every scene the director draws, and every step of the world in every weather (the window keeps to `WINDOW_BUDGET`, 8 animated elements, the weather's included, so the visitors and twinkling stars share what the weather leaves). Moods weigh 88 to 204, the walk home about 100 to 113. In 0.3.0–0.3.1 the walk home was the loop with seven walkers on top (about 400) and the room froze after every turn; now the walk home is its own scene (`homeSvg`) and the loop is drawn again once it is over. Never draw extra animated things on top of the loop.
- The world's visitors are calm: each is one element on a slow loop (a glide of about 8 s in 53, a fade of about 3 s in 37, a soft 7 s glow), off the glass or unlit in the plain markup, so the reduced-motion still shows no visitor caught mid-flight (tested). A new picture starts every animation over (each mood, the walk home, each world step), so a visitor's turn on the glass is half its loop in, never at the start: a busy turn doesn't send a bird past every few seconds (tested). In a world, the cloud deck hangs behind the tree and the rain and snow fall in front of it.
- Kitten plans loop seamlessly: every kitten ends its `PERIOD` where and how it started, and the tests check it, the travel cap, and that every `SCRIPT` moment really shows its pose (a boop on both noses at once, a bat, a crouch and a run), not just its name.
- Depth stays right: each kitten is painted at one fixed depth for the whole loop (SVG cannot reorder while animating), so the planner only lets two kittens overlap with the nearer one on top, never side by side, and a moving kitten only at least `PASS` apart in depth (clearly in front or behind, not walking through), except in a boop or a chase. The tests check every quarter second of the loop. The corner plant is painted over the kittens, as it stands in front of them.
- The tests hold one loop (`SEED`). The planner is not perfect for every seed (about 9 in 30 still have a second or more of overlap), so a planner change is judged across seeds with `preview/sweep.mjs`, not by the shipped loop alone: any change reshuffles the draws, and one seed going green can be luck.
- Every `id` contains a hyphen. The desktop app silently drops ids that clash with web names.
- A style's CSS classes must not reuse a class `cats.js` uses (the list is in `kittens/index.js`).
- The glass has no `tint`: a tint is one raw colour for both modes, and this scene serves both.

## Develop

- Preview without the app: serve this folder on `127.0.0.1` (with an idle exit) and open:
  - `preview/index.html`: the room, drawn as an image like the app does. A time scrubber, a "jump to an action" list, light and dark, the reduced-motion still, and the size. URL options: `?mode=dark`, `?t=84` (pause at 84 s), `?focus=1300,850,400` (crop to a 400-wide area around a point), `?mock=0` (hide the app mock).
  - `preview/kittens.html`: every coat in every pose; `?pose=sleep` for one pose, `?coats=0,1` for every pose of some coats, big; `?still` stops the loops.
  - `preview/compare.html`: all styles side by side.
  - `preview/moods.html`: the mood scenes as the mod draws them (as an image, a new picture per mood, kittens walking between them), the world (a step picker and "Run the world", a step every 5 s), the weathers (the step's own, or any), light and dark, and "Play a turn" (send, think, answer, commit, push, deploy, back to idle; a quick tour, not the mod's hold times). The app mock is laid out as in the user's window (the chat column's glass ending at 73.9% of the width, measured; its left edge at 43.1% and the sidebar to 17.8%, inferred; the whole height), so whatever it blurs is what the app would blur; view it at a 1600x1000 window. URL options: `?mood=think`, `?at=14` (join the mood 14 s in, to see it settled at once), `?mode=dark`, `?weather=rain`, `?world=13` (a step of the year; `?world=` for the shipped window). A browser tab in the background barely runs animations: use `?at=` there.
  - `preview/world.html`: a contact sheet of the year, a season at a time: every step, light and dark side by side, the whole scene (room or garden) or the window alone, in its own weather or any. URL options: `?season=winter`, `?weather=snow`, `?view=window`, `?still` (the reduced-motion still), `?large` (one card a row).
- Planner check across seeds: `node preview/sweep.mjs [seeds] [--list]` (plain Node, no server). Per seed: wrong-order overlap, close passes, time over the travel cap, travellers on average, idle time, featured moments lost, longest walk; then totals and which actions cause the overlaps.
- Check: `claude plugin validate .`, then `claude plugin test .` (runs `tests/*.test.tsx`: `cat-parade.test.tsx` for the room and the scenes, `reactions.test.tsx` for the director and the hooks, with a mocked clock; `tests/backdrop-rules.ts` holds the rules every drawn SVG must keep).
- Load in the desktop app while developing: copy the folder, without `preview/`, into the session's dev-mods folder (`~/.claude/dev-mods/<session-id>/cat-parade/`): `.claude-plugin/plugin.json`, `hooks/`, `types/`, `tests/`, `README.md`. Hot reload picks it up when the turn ends. This project folder is the source of truth; never edit the copy.

## Known limits

- If `theme-examples` (or another backdrop mod) has a `/custom-theme` chosen for the project, the two mods both set the session's one theme, and whichever sets last wins. Clear it with `/custom-theme off`.
- `isDrawn: true` only says a surface that draws themes is attached. Whether the scene actually moves can only be checked by looking. A scene the app finds too heavy is held still; storybook animates about 320 elements (v0.1.0 had about 130), so check it moves after an update.
- All kittens share one loop (`PERIOD`, 240 s), so the room repeats every four minutes.
- A session's first scene restarts the picture once (the loop is joined where the session clock has it), so the kittens may jump once as a session starts. A reload mid-turn sends them home: the new copy of the mod never heard the old turn's start.
- In the app, only the kit tests vouch for the "answering" switch (a timer armed while the spinner draws); whether the desktop raises `Spinner` to mods is checked by looking.
- The garden is the room's loop on garden furniture: the kittens do the same things in the same spots in both places, and going out or coming in is a cut at a world step, not a walk through the door. Winter, rain and snow stay indoors. The garden has no visitors of its own yet (no bird, meteor or fireflies out there either); squirrels, a fox, an owl, passers-by beyond the fence and others are planned, each counted against the window's budget, which is the garden sky's too.
- Whether the bigger sky's drifting clouds cost the app more to paint than the window's did is unseen: the weight test counts animated elements, not painted area.
- The time of day follows the world's step, not the clock, and the room's light or dark follows the app: a light window shows the morning, noon or afternoon face, a dark one the dusk, night or before-dawn face of the same step.
