# nyanthemes

Animated themes for the Claude Code desktop app: a picture that plays behind the chat (a "backdrop"), plus the app's colours to match. Each theme is a Claude Code plugin (a "mod") built on the pattern of Anthropic's `theme-examples` plugin.

| Theme | What it is |
| --- | --- |
| [`cat-parade`](cat-parade/README.md) | Storybook kittens of seven coats in a cozy room behind the chat. They nap, groom, bat the yarn and boop noses; they react to the session (listen when you send, pray in cloaks in a storm while Claude thinks, type while it answers, play out commits, pushes, merges and deploys; send `cat:sleep` and they nap for three minutes; every 10 to 15 minutes one flies, floats like a ghost or strolls on two legs); and a storybook year turns outside the window. Sunny in light mode, moonlit in dark mode. |

![cat-parade in dark mode: seven kittens in a moonlit room](docs/preview.png)

Released under the [MIT License](LICENSE).

## Contents

- [Repository layout](#repository-layout)
- [Install](#install)
- [Settings](#settings)
- [Update and uninstall](#update-and-uninstall)
- [Troubleshooting](#troubleshooting)
- [Contribute](#contribute)

## Repository layout

```text
nyanthemes/
├── .claude-plugin/
│   └── marketplace.json     # makes this repo a plugin marketplace named "nyanthemes"; lists each theme
├── cat-parade/              # the cat-parade theme: the source of truth, edit here
│   ├── .claude-plugin/plugin.json   # name, version, description, settings (userConfig)
│   ├── hooks/               # the mod: hooks.json -> register.tsx, scenes/ draws the SVG
│   ├── types/index.d.ts     # contract for what the mod keeps in session state
│   ├── tests/               # `claude plugin test` suites and the backdrop rules
│   ├── preview/             # browser previews, not shipped to the app
│   └── README.md            # how the theme works, "to change X, edit Y", rules the scene must keep
├── docs/preview.png         # the picture above, also used by the buildwithclaude.com themes listing
├── snapshots/               # read-only copies of earlier cat-parade releases (0.2.0 to 0.6.0)
└── LICENSE                  # MIT
```

`snapshots/` keeps each earlier release as it shipped, for comparing a change against what used to work and for going back. Don't edit them, and don't install them.

`docs/preview.png` is the storybook scene in dark mode at 1600×900, with every loop paused 30 s in (what `preview/index.html?mode=dark&t=30` shows, without the toolbars). The [buildwithclaude.com themes page](https://buildwithclaude.com/themes) links to it by its raw GitHub URL, so keep the path. When the scene changes a lot, render it again: build the SVG with `catParadeSvg('dark', 'storybook')` from `cat-parade/hooks/scenes/cats.js`, pause it the way `preview/index.html` does (its `SCRUB` style), and screenshot it full-bleed at 1600×900 in a headless browser.

## Install

### What you need

- **Claude Code 2.1.275 or later** (the one-line install needs it). Check with `claude --version`.
- **The Claude desktop app** to see the theme. A theme draws its backdrop only where the app draws themes; a plain terminal session runs the mod but shows no picture.
- **git** on your computer. The repository is public, so no GitHub account or login is needed.

### Option A: from a terminal session (one line)

At the prompt of a Claude Code session in a terminal, type:

```text
/plugin install cat-parade --marketplace nyancodex/nyanthemes
```

Then:

1. **`Add marketplace?`** with source `github:nyancodex/nyanthemes`: answer `y`. (Skipped if you added this marketplace before.)
2. **Scope**: pick **user** (the first choice, Enter) so every session gets the theme. Project scope limits it to one project.
3. **Settings screen**: set the two options (see [Settings](#settings)) or keep the defaults.
4. You see `Installed cat-parade. Plugin is now active.`

Or from a shell, outside a session:

```sh
claude plugin install cat-parade --marketplace nyancodex/nyanthemes
```

### Option B: in the desktop app

`/plugin` does not run in the desktop app. Instead:

1. Click **+** next to the prompt box, then **Plugins**.
2. **Add marketplace**, and enter `nyancodex/nyanthemes`.
3. Find **cat-parade** in the list and click **Add plugin**.

### See it

Start a **new** session in the desktop app and send a first message. The theme is set when a session starts, so sessions that were already open keep their old look. No command is needed after that.

### Option C: run it from a local clone (no install)

For trying a change before it is merged, or running the theme without installing it:

```sh
git clone https://github.com/nyancodex/nyanthemes.git
claude --plugin-dir /path/to/nyanthemes/cat-parade
```

`--plugin-dir` loads the folder for that one session and reloads it when you save a file. The desktop app starts sessions itself, so there you name the folder in `CLAUDE_CODE_PLUGIN_DIRS` instead, in the `env` block of `~/.claude/settings.json` (not a project's settings), as an absolute path:

```json
{
  "env": {
    "CLAUDE_CODE_PLUGIN_DIRS": "/path/to/nyanthemes/cat-parade"
  }
}
```

Several folders are separated by `:` on Linux and macOS, `;` on Windows. Sessions the desktop app starts load the folder when they start; to have them reload it when you save a file too, also set `"CLAUDE_CODE_PLUGIN_DIR_WATCH": "1"` in the same `env` block. Remove the entries to stop loading it. Don't load the same theme both installed and from a folder at once: they would both set the theme, and the last one wins.

## Settings

cat-parade has two options. Set them on the settings screen during install, or later from a shell:

```sh
claude plugin configure cat-parade                                   # show the options and their values
echo '{"weatherMinutes":"0"}' | claude plugin configure cat-parade --values-stdin   # change one
```

| Option | Key | Default | What it does |
| --- | --- | --- | --- |
| Kittens react to the session | `reactions` | `true` | Off: the kittens keep to their everyday loop and ignore prompts, turns and git commands (no nap, no magic moments). |
| Minutes per step of the world outside | `weatherMinutes` | `10` | How often the time of day, moon, season and weather move on. `0` turns the world off: a still, clear day indoors. |

A change reloads the mod. For a copy loaded from a folder (Option C), the options live in `~/.claude/settings.json` under `pluginConfigs`, keyed `cat-parade` or `cat-parade@inline`; the cat-parade README shows the exact JSON.

## Update and uninstall

Update to the latest version on `main`:

```sh
claude plugin update cat-parade
```

The new version applies after a restart: start a new session (or type `/reload-plugins` in a terminal session). If another marketplace you added also has a plugin named `cat-parade`, name this one in full: `cat-parade@nyanthemes`.

Uninstall:

```sh
claude plugin uninstall cat-parade
```

`claude plugin list` shows what is installed.

## Troubleshooting

| What you see | Why, and what to do |
| --- | --- |
| The install fails with a git error | Check that git is installed and can reach GitHub: `git ls-remote https://github.com/nyancodex/nyanthemes.git` should print a list of refs, not an error. |
| `Marketplace file not found at ...` | The source isn't this repo, or it was typed wrong. Use exactly `nyancodex/nyanthemes`. |
| `Plugin "cat-parade" not found in marketplace "nyanthemes"` | The name is wrong. The plugin's name is `cat-parade`. |
| Installed, but no kittens | Start a new session in the desktop app and send a message. Terminal sessions don't draw backdrops. |
| Another theme shows instead | Another backdrop mod (such as `theme-examples` with a `/custom-theme` chosen) also sets the theme, and the last one to set it wins. Clear it with `/custom-theme off`, or disable the other mod. |
| The picture shows but doesn't move | The app holds a scene still when it is too heavy to animate, or reduced motion is on in your system (then a still picture is intended). If reduced motion is off, report the version (`claude plugin list`) in an issue. |

To see why a mod did nothing, start a session with `claude --debug`: the debug log has a line for every hook the engine skipped and why.

## Contribute

### 1. Set up

Fork the repository on GitHub, then clone your fork:

```sh
gh repo fork nyancodex/nyanthemes --clone
cd nyanthemes
```

You need **Claude Code** (its `claude plugin validate` and `claude plugin test` commands are the checks) and **Node.js** (for the seed sweep). There is no `npm install`: the mod has no dependencies. If you use Claude Code to make changes, load its `plugin-authoring` skill first; it carries the mod API and its types.

Read [`cat-parade/README.md`](cat-parade/README.md) before changing anything. Its **Files: to change X, edit Y** table says where each part lives, and **Rules the scene must keep** lists limits the tests enforce (and a few they can't).

### 2. Make a branch

```sh
git checkout -b <short-topic>
```

Work only in `cat-parade/`. Never edit `snapshots/`, and never edit a copy in `~/.claude/dev-mods/` or the plugin cache: those are copies, and the next copy overwrites them.

### 3. Preview first

Anything you can see (new poses, colours, props, scenes, weather) is shown in a browser preview and agreed on **before** it goes into the shipped code. The previews load the scene modules directly, so serve the `cat-parade/` folder over HTTP (opening the file directly does not work: browsers block module imports from `file://`). Bind to `127.0.0.1` only. A server that stops itself after 30 minutes idle:

```sh
cd cat-parade
python3 - <<'EOF'
import os, time, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
PORT, IDLE = 8765, 1800
last = [time.time()]
class H(SimpleHTTPRequestHandler):
    def handle_one_request(self):
        last[0] = time.time()
        return super().handle_one_request()
httpd = ThreadingHTTPServer(("127.0.0.1", PORT), H)
def watch():
    while time.time() - last[0] < IDLE:
        time.sleep(5)
    os._exit(0)
threading.Thread(target=watch, daemon=True).start()
print(f"http://127.0.0.1:{PORT}/preview/index.html")
httpd.serve_forever()
EOF
```

On Windows, run it in Git Bash and write `python` in place of `python3` (there, `python3` is usually the Microsoft Store placeholder, which prints "Python was not found"). Then open:

| Page | Shows |
| --- | --- |
| `preview/index.html` | the room as the app draws it, with a time scrubber, light and dark, the reduced-motion still, and the size |
| `preview/kittens.html` | every coat in every pose |
| `preview/compare.html` | all seven drawing styles side by side |
| `preview/moods.html` | the mood scenes (the nap and the magic moments too), the world, the weathers, and "Play a turn" |
| `preview/stages.html` | every stage side by side (a turn, the rituals, nap and wake, the magic moments), with what triggers each and how long it holds |
| `preview/magic.html` | the three magic poses for every coat |
| `preview/storm.html` | the storm prayer up close: cloaks, weapons and the swelling sphere |
| `preview/world.html` | the whole storybook year, season by season |

URL options for each page are in the cat-parade README, under **Develop**.

### 4. Check

From the repository root:

```sh
claude plugin validate .            # the marketplace, the manifest and the hooks module
claude plugin test cat-parade       # tests/*.test.tsx, must all pass
node cat-parade/preview/sweep.mjs 60 --list   # only after changing the kitten planner (cats.js)
```

- Validation must pass. One warning is known today: cat-parade's `plugin.json` has no `author`.
- Every test must pass. Don't weaken or delete a test to make it pass; a fix comes with a test that would have caught the bug.
- The scene has hard limits the tests hold: under 131,072 characters per light or dark mode, every `id` with a hyphen, no images or comments in the SVG, and no scene heavier than the everyday loop (about 321 animated elements). The app holds a heavier scene still without telling anyone, so a scene that is too heavy looks like a broken theme.
- A change to the planner (`hooks/scenes/cats.js`) is judged across many seeds with the sweep, not only by the shipped loop.

### 5. Try it in the app

Run your branch with `claude --plugin-dir ./cat-parade`, or name the folder in `CLAUDE_CODE_PLUGIN_DIRS` for the desktop app (see [Option C](#option-c-run-it-from-a-local-clone-no-install)). The way this project has loaded it so far is a copy into one desktop session's mods folder, `~/.claude/dev-mods/<session-id>/cat-parade/`, without `preview/`, which hot-reloads when a turn ends; the cat-parade README's **Develop** section has the steps. Never edit that copy: change the source and copy again. Look at it: tests can't tell whether the app actually animates the scene, or whether the chat stays readable over it. Check light mode and dark mode.

### 6. Version, docs, commit

- **Bump the version** in `cat-parade/.claude-plugin/plugin.json` for every change that reaches users: patch for a fix (0.5.0 → 0.5.1), minor for a feature (→ 0.6.0), major for a breaking change. A new version is how people who installed the theme see that there is something to update.
- **Update the docs in the same change**: the cat-parade README's description, its "to change X, edit Y" rows, its rules, and its known limits, and this README if install or layout changes.
- **Keep the release you replaced**: copy it into `snapshots/cat-parade-<old version>/` (without `preview/`), as was done for 0.2.0 to 0.6.0.
- Commit with a message that says what changed and why. Files are committed with LF line endings (`.gitattributes`).
- Never commit secrets, `.env` files, or personal paths. The mod keeps only scene kinds and positions in session state, never prompt or command text: keep it that way.

### 7. Open a pull request

```sh
git push -u origin <short-topic>
gh pr create
```

`origin` is your fork, so the branch goes there and the pull request opens against `nyancodex/nyanthemes`. Say in the pull request what changed, which previews to look at, the test result, and the new version. The owner reviews it and merges into `main`.

### Adding a new theme

1. Make a folder beside `cat-parade/`, with its own `.claude-plugin/plugin.json`, `hooks/hooks.json` and `hooks/register.tsx`, a `README.md`, and tests. `cat-parade/` is the example to follow.
2. Add an entry to `.claude-plugin/marketplace.json`: `{ "name": "<theme>", "source": "./<theme>", "description": "..." }`. The `name` must match its `plugin.json`.
3. Add a row to the theme table at the top of this README, and its install line (`/plugin install <theme> --marketplace nyancodex/nyanthemes`).
4. Run `claude plugin validate .` from the root.
