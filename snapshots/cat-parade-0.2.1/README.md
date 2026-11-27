# Cat Parade

A Claude Code desktop theme: storybook kittens of seven coats (ginger tabby, black, white, grey tabby, tuxedo, Siamese, calico) live in a cozy room behind the chat. They nap (with floating z's), loaf, groom, knead, stretch, yawn, roll over, gaze out of the window, climb the cat tree, sunbathe, and now and then hunt, bat the yarn ball, boop noses (a little heart) or chase each other, with the odd "meow!" in a speech bubble. The room has a bookshelf, a floor lamp, bunting, a curtained window with a window seat, a cat tree, a cat bed, bowls, plants and a braided rug.

Calm first: the scene plays for hours beside your work, so quiet actions dominate, at most two kittens travel at once, fast play is rare and kept to the sides, and the middle of the room (behind the chat text) stays low-contrast. Light windows get a sunny room; dark windows get the same room by moonlight, dimmed close to the app's own dark background so text reads easily. The app's UI colours follow: warm paper by day, dark near-neutral greys by night.

Built on the pattern of Anthropic's `theme-examples` plugin (v0.6.0).

## Use

Enable the plugin. Every session sets the look at its start (`session.start`), so no command is needed. A new session shows it after your first message. There is no sound: a theme's sound is synthesized tones that the app plays on its own cues, so a meow can't be timed to a bubble.

## Reduced motion

With reduced motion on, the room rests in a finished picture: the ginger kitten meows, the Siamese naps in the bed, the tuxedo naps on the cat tree, the white kitten watches the window, the black one loafs in the sunbeam, the grey one grooms and the calico loafs by the yarn.

## Files: to change X, edit Y

| To change | Edit |
| --- | --- |
| How the theme is set, glass, UI colours | `hooks/register.tsx`: `LOOK`, `GLASS`, the `makeColors()` call |
| Which kitten style is used | `hooks/register.tsx`: `SCENE` (second argument of `catParadeSvg`, a key of `STYLES`) |
| How lively it is: action odds, each kitten's tastes, meow chance, travel cap, speeds | `hooks/scenes/cats.js`: `ODDS`, `LIKES`, `MEOW`, `CAP`, `GAIT` |
| The featured moments (yarn, boops, hunt, chase, zoomies) and when they happen | `hooks/scenes/cats.js`: `SCRIPT` |
| Where each kitten starts and ends (the reduced-motion still) | `hooks/scenes/cats.js`: `CAST` (and `SPOTS`, `BALL`) |
| Loop length | `hooks/scenes/cats.js`: `PERIOD` |
| Room shapes, room colours (day and night), how dark the night room is | `hooks/scenes/cats.js`: `room()`, `PAL`, `NIGHT_DIM` |
| Planner and motion scheme | `hooks/scenes/cats.js` (its header explains both) |
| How much room kittens keep from each other | `hooks/scenes/cats.js`: `FOOT` (footprint per pose), `REST_FOOT` (still kittens), `PASS` (depth gap to pass another) |
| Which loop plays (the random draws) | `hooks/scenes/cats.js`: `SEED`; compare candidates with `node preview/sweep.mjs 60 --list`, and the tests must pass for the one you pick |
| One style's kitten drawing | `hooks/scenes/kittens/<style>.js`; the contract and the reserved class names are in `kittens/index.js` |
| A storybook pose | `hooks/scenes/kittens/storybook.js`: `POSE_DEFS` (shared parts in `HEAD_DEF`, `FACES`, `BODY_DEFS`; coat colours in `coatVars()`) |
| Colour-to-design-system mapping | `hooks/make-colors.js` / `.d.ts`: copied unchanged from the plugin-authoring skill; recopy when Claude Code updates and rerun the tests |

Styles: `storybook` (shipped), `chibi`, `flat`, `sketch`, `pixel`, `mochi`, `anime`. All seven ship, because `kittens/index.js` imports them and the previews use them. Only storybook draws every pose; the others have a run and a sit drawing and fall back to those (walking kittens run, sleeping ones sit).

## Rules the scene must keep

- Under 131,072 characters per mode, for every style (storybook is about 82,000; anime, the largest, about 120,000). Storybook fits sixteen poses by drawing each once in `<defs>` and reusing it with `<use>`; coat colours reach the shared drawing as inherited CSS variables. `tests/cat-parade.test.tsx` checks the size.
- Pure vector: no `<image>`, no CDATA, no comments. The only `href`s are `<use href="#id">` links to the scene's own ids (the tests check each target exists).
- Not too heavy: the app holds a scene still when it is. `tests/scene-stats.js` counts animated elements (copies made by `<use>` included); the tests keep storybook under 360 (about 320 today) and the other styles under 200.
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
- Planner check across seeds: `node preview/sweep.mjs [seeds] [--list]` (plain Node, no server). Per seed: wrong-order overlap, close passes, time over the travel cap, travellers on average, idle time, featured moments lost, longest walk; then totals and which actions cause the overlaps.
- Check: `claude plugin validate .`, then `claude plugin test .` (runs `tests/*.test.tsx`).
- Load in the desktop app while developing: copy the folder, without `preview/`, into the session's dev-mods folder (`~/.claude/dev-mods/<session-id>/cat-parade/`). Hot reload picks it up when the turn ends. This project folder is the source of truth; never edit the copy.

## Known limits

- If `theme-examples` (or another backdrop mod) has a `/custom-theme` chosen for the project, the two mods both set the session's one theme, and whichever sets last wins. Clear it with `/custom-theme off`.
- `isDrawn: true` only says a surface that draws themes is attached. Whether the scene actually moves can only be checked by looking. A scene the app finds too heavy is held still; storybook animates about 320 elements (v0.1.0 had about 130), so check it moves after an update.
- All kittens share one loop (`PERIOD`, 240 s), so the room repeats every four minutes.
