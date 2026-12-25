# NeuroVim (vim-dojo)

> 🇬🇧 English · [🇩🇪 Deutsch](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/README.de.md)

[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/LICENSE) [![Docs: CC BY-SA 4.0](https://img.shields.io/badge/docs-CC%20BY--SA%204.0-lightgrey.svg)](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/LICENSE-DOCS) [![Release](https://img.shields.io/github/v/release/johannes-kaindl/neurovim-obsidian?label=release)](https://github.com/johannes-kaindl/neurovim-obsidian/releases) [![Downloads](https://img.shields.io/badge/dynamic/json?logo=obsidian&color=%23483699&label=downloads&query=%24%5B%22neurovim%22%5D.downloads&url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json)](https://obsidian.md/plugins?id=neurovim) ![Platform](https://img.shields.io/badge/platform-Obsidian%201.16.2%2B%20·%20desktop%20%26%20mobile-7c3aed)

> Learn Vim by playing a cyberpunk spy-thriller — inside Obsidian.

An AI handler named **CIPHER** assigns you "missions" that are really Vim exercises: restore CORP-corrupted transmissions, beat the clock, earn XP. You learn Vim almost by accident; the story is the hook.

<p align="center"><img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/hero.png" width="820" alt="A NeuroVim mission open in an Obsidian note: the corrupted transmission in the editor with Vim mode active, and the mission HUD showing elapsed time, keystrokes, line progress and the steps of the objective"></p>
<p align="center"><img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/hero-demo.gif" width="800" alt="Inside a mission note, the cursor leaves insert mode with ESC, 3w jumps three words to a run of corrupted block glyphs, ciw replaces them with the word midnight, and the HUD's line counter ticks."></p>

NeuroVim originally started life as an Obsidian plugin, then grew into a multi-target game ([`neurovim-standalone`](https://git.jkaindl.de/jkaindl/NeuroVIM): web + desktop + Obsidian). **vim-dojo** brings it back home as a first-class, standalone Obsidian plugin.

## Features

- **54 playable missions** across two story arcs — 40 story transmissions and 14 katas, each one a Vim exercise disguised as a transmission repair job. Missions unlock as you level up.
- **Real Vim, real notes.** Missions materialize as throwaway notes you edit with Obsidian's own Vim mode — not a simulator, not a sandbox widget.
- **Mission HUD** with live line progress, elapsed time, keystroke count, and a diff highlight that clears each line the moment you get it right.
- **Hints after a failed submit** — character-precise, showing exactly where your line diverges (`ex»it«` vs `ex»fil«`).
- **XP, levels, and best scores** per mission (time and keystrokes), so a mission you already solved becomes a speedrun target.
- **Pause-safe.** Leave the mission note and the timer stops, your previous Vim setting is back, and typing elsewhere does not count. Click into the note to go on. After five minutes a banner also offers RETURN or ABORT.
- **CIPHER uplink** (optional) — in-character Vim advice and post-run debriefs from any OpenAI-compatible LLM endpoint, including fully local ones — or Claude, through the LLM Endpoint Manager.
- **Cheatsheet** — a searchable Vim reference built into the pane.
- **English and German interface** — buttons, tab names (in German: MISSIONEN, ARCHIV, LEITFADEN), settings, notices and commands follow Obsidian's language. The missions, lore and the cheatsheet stay English.

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/briefing.png" width="584" alt="The mission briefing: CIPHER explaining the job in character before the mission starts">

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/missions.png" width="412" alt="The MISSIONS tab: completed missions marked with a check, available ones showing their XP reward, later ones still locked">

## Requirements

- **Obsidian 1.16.2 or newer**, desktop or mobile.
- **Obsidian's Vim mode** (Settings → Editor → Vim key bindings) for the intended experience. Without it the game still works — you just fix transmissions without Vim keybindings, which rather misses the point.
- **Optional, for CIPHER only:** an OpenAI-compatible endpoint (LM Studio, Ollama, OpenRouter, …). Without the LLM Endpoint Manager, the whole feature stays off as long as the endpoint list is empty or one of its rows has no model. Setting up a local LLM server is covered once, centrally, in the [local LLM setup guide](https://jkaindl.de/uplink/llm-setup/) — including the `/v1` pitfall and reaching your desktop server from a phone.
- **Optional, for Claude:** the **LLM Endpoint Manager** plugin with a Claude entry (API key in the manager's keychain). CIPHER then sends its questions to Anthropic's API instead of a local model whenever that entry is the one in use — see the choice rule under [Connection](#connection) below.

## Install

**From the community store:** Settings → Community plugins → Browse → search "NeuroVim" → Install → Enable.

**Manually, from a release:** download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/johannes-kaindl/neurovim-obsidian/releases) into `<vault>/.obsidian/plugins/neurovim/`, then enable NeuroVim under Community plugins.

Building from source is described under [Develop / build from source](#develop--build-from-source).

## Usage

Open the pane via the ribbon's terminal icon or the command **NeuroVim: Open sidebar**. It is organized in tabs:

- **NEXUS** — your status (level/XP), the welcome transmission, and a one-click "next mission" button.
- **MISSIONS** — the full mission list.
- **ARCHIVE** — the lore artifacts you have earned.
- **GUIDE** — a searchable Vim cheatsheet (filter by key or description).
- **UPLINK** — the CIPHER chat (appears once every endpoint in your list has a model, or when the LLM Endpoint Manager is installed).

A mission runs like this:

1. Pick a mission (or hit "next mission"). A briefing explains the objective; **BEGIN MISSION** materializes the transmission as a note and starts the timer.
2. Fix the corrupted lines in the note using Vim. The HUD tracks progress, time and keystrokes.
3. Press **SUBMIT** when you think the text matches. If a line still diverges, the HUD offers **HINT**, which points at the first one. If everything matches, you earn XP, and your time and keystroke count are recorded. Beating them later is the actual game.

Commands available in the palette: **NeuroVim: Open sidebar**, **NeuroVim: Submit mission**, **NeuroVim: Reset mission**.

## Command line

The plugin adds commands to Obsidian's command line interface (switched on in Obsidian's general settings). The commands need Obsidian 1.12.2 or newer (this plugin needs 1.16.2 anyway), run against the running desktop app and answer in English. In a vault that is not the default vault only `vault=<name>` **in first place** reaches them; without it the CLI answers `Error: Command … not found`. The exit code of the CLI is 0 even on an error and stderr stays empty, so read `ok` in the `format=json` answer; `obsidian-shell run` turns a failed answer into exit 20.

| Command | Parameters | What it does |
|---|---|---|
| `neurovim:status` | | Lists the commands; mission state, id and elapsed time, level, XP, streak, mission counts, whether CIPHER is set up, run traces and auto Vim mode on or off |
| `neurovim:missions` | `arc=I` or `arc=II`, `limit=` (default 100) | The missions with locked, unlocked or completed, XP reward and your bests |
| `neurovim:guide` | `query=`, `limit=` (default 50) | Searches the Vim guide by key or description |
| `neurovim:archive` | `limit=` (default 100) | The lore artifacts and which of them are locked; a locked one has no summary |
| `neurovim:lore` | `id=` (required) | The text of one unlocked artifact |

Every command takes `format=json`. All of them only read; none starts, resets or submits a mission, none gives a hint or says how many lines of a run match, and none talks to an endpoint.

```text
$ obsidian vault=<vault> neurovim:missions limit=2
54 missions: 12 unlocked, 1 completed; showing 2 (raise it with limit=).
M-01  completed  The Three Modes (gold)
M-02  unlocked  Basic Navigation — hjkl

$ obsidian vault=<vault> neurovim:guide "query=insert after cursor"
1 entry of the Vim guide matching "insert after cursor".
a  insert after cursor [FUNDAMENTALS / MODES]

$ obsidian vault=<vault> neurovim:lore id=LOOT-09 format=json
{"contract":1,"ok":false,"command":"neurovim:lore","error":{"code":"refused","message":"artifact LOOT-09 is locked","hint":"It unlocks at level 10."}}
```

## Configuration

Settings → NeuroVim, one page with the sections **Missions**, **Storage**, **Appearance**, and **Connection**.

### Missions

- **Auto Vim mode** — turn Obsidian's Vim mode on while a mission is active and restore your previous setting when it ends. Note that this changes your *global* editor Vim setting for the duration.
- **Paused reminder after** — minutes a paused mission may sit before the floating reminder with RETURN and ABORT appears (default 5); `0` disables it. A paused mission also shows in the status bar, unless **Status bar** is off. Phones have no status bar.
- **Record run traces** — see [Run traces & privacy](#run-traces--privacy).

### Storage

- **Mission folder** — where throwaway mission notes are created (default `_neurovim/`).
- **Hide mission folder in the file explorer** — display only; the folder still exists and still syncs. Off by default.

### Appearance

- **Open pane on startup** — off by default; the pane opens only when you ask for it.
- **HUD placement** — where mission control (timer, submit/reset/abort) appears during a mission. The floating box can also be dismissed per mission via its × button.
- **CRT color scheme** — on: a fixed cyberpunk look (dark background, phosphor green), theme-independent and always legible. Off: adaptive colors that blend into your light/dark Obsidian theme.
- **Status bar** — shows the mission timer in the status bar; on by default.

### Connection

- **Endpoints** — an ordered list rather than a single URL. The first reachable endpoint wins, so one synced list covers the same local LLM server showing up as `localhost` at your desk and as a LAN IP on the road. Add endpoints via presets or by typing a URL; "Test connection" probes every entry and marks the active one. Existing single-endpoint configs from 0.4.x migrate automatically — nothing to do on upgrade.

If the **LLM Endpoint Manager** plugin is installed, the endpoints (and their keys) come from it instead, and the settings offer an endpoint and model choice. With an endpoint chosen there, CIPHER sends your text only to that endpoint. Your local list is used only with "automatic (first reachable)" while the manager is off. If the manager reports no endpoint or cannot read its settings, there is no fallback to the local list.

**Claude (Anthropic):** Claude is only offered through the manager: with a Claude entry in its list, CIPHER can use it, and then your questions go to Anthropic (not to a local model). With the choice on "Automatic" the first reachable, enabled chat entry in the manager's list order wins, so a Claude entry placed above your local one is used first; pick your local endpoint explicitly in the settings, or move it up in the manager's list, if you want CIPHER to stay local. Without the manager nothing changes.

- **Model** — every endpoint in the list needs one; a single row without a model keeps CIPHER off. The dropdown is filled from the endpoint's `/v1/models`. If the endpoint answers without a list, you type the name. While the endpoint is unreachable, the field is locked and keeps the saved model. When the endpoint reports it (LM Studio, Ollama), the model's context length is shown below the endpoint row.
- **Debrief model** — a model of its own for the debrief after a mission. Without a choice the debrief asks the chat's model. The choice applies to the endpoint it was made for; if another endpoint answers, the debrief uses the chat's model.
- **Request** — what CIPHER sends with each question: sampling values (temperature, top_p, top_k, …) and the thinking level. The defaults come from a profile table per model family (Qwen, Gemma, gpt-oss) and backend, so a model gets the settings its vendor recommends instead of one fixed set for all. The section (collapsed by default) shows what is sent and what has an effect, lets you override a value per model family, and lists the last request and any deviations seen this session. Thinking is off by default, which is the faster path: CIPHER answers straight away instead of deliberating; set a level to let the model reason first. gpt-oss cannot be switched off entirely, so its lowest level is sent.
- **API key** — optional, for endpoints that require one. It is kept in Obsidian's keychain, not in the plugin's `data.json`; a key from an earlier version moves there shortly after Obsidian starts.

<a href="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/settings.png"><img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/thumbs/settings.png" width="380" alt="NeuroVim settings on one page: the help row and the sections Missions, Storage, Appearance (with the Status bar row) and Connection with an active CIPHER endpoint, the Request section and the Debrief model row"></a>

<sub>Click the preview for the full page.</sub>

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/archive.png" width="412" alt="The ARCHIVE tab: a recovered loot artifact next to locked ones, each showing the level needed to unlock it">

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/reader.png" width="584" alt="A lore artifact open in the reader, rendered as markdown in the CRT colour scheme">

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/guide.png" width="412" alt="The GUIDE tab filtered by the search term delete, listing the matching Vim keys">

## How it works

- **Content is bundled in the plugin** — the story is *earned by playing*, never spoiled by files sitting in your vault. Missions unlock progressively as you level up.
- **Menus, story, and progression live in a plugin pane** (NEXUS). XP and best times are stored by the plugin (`data.json`).
- **Missions materialize as throwaway notes** in a folder you configure (default `_neurovim/`). You fix the transmission in a **real Obsidian note with real Vim mode**. Deleting a mission note — or the whole folder — loses no progress; the next mission re-creates it. (Fits the lore: transmissions are ephemeral.)

Among your notes, the plugin **only writes into the configured mission folder**; its own data (`data.json`, `traces.jsonl`) stays in its plugin folder.

## CIPHER uplink (experimental, optional)

Ask CIPHER for Vim advice — in character, powered by any OpenAI-compatible endpoint (LM Studio, Ollama, OpenRouter, …) or by Claude through the LLM Endpoint Manager. Configure endpoint + model under Settings → NeuroVim → Connection → Endpoints. Without the LLM Endpoint Manager, the feature stays fully off as long as the list is empty or one of its rows has no model. During a mission, the HUD gains a CIPHER button that opens the uplink with the mission's context attached.

A model row at the top of the UPLINK tab shows which model CIPHER is using and lets you switch without leaving the pane. Without the LLM Endpoint Manager the dropdown lists the models of the active endpoint. Do not pick "Automatic" there: it clears the model you had chosen, and CIPHER stays off until you choose one again under Settings → NeuroVim → Connection → Endpoints. With the manager the dropdown lists the models of all its endpoints, grouped by endpoint: your pick sets both endpoint and model, "Automatic" takes the first reachable endpoint, and "Manage endpoints …" opens the manager. "Reload models" fetches the list again. If the model has thinking levels, a second dropdown sets the level (for example Off, Low, Medium or High). If the endpoint you picked is gone, switched off or has no key, a line below the row says so. The row is locked while CIPHER is answering.

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/uplink.png" width="412" alt="The UPLINK tab: the model row with the dropdowns for model and thinking level above the chat, a question from the player and CIPHER's answer in character">

Privacy: What goes out with the chat: your question, the earlier questions and answers of the same chat, and — with a mission active — its ID, title, category, the line on why the skill matters and the par; plus the bundled Vim quick reference and key cheatsheet that CIPHER works from. A debrief sends the same mission fields, the keystroke count, the time and the keystroke sequence of the run. Never any other vault content. It goes to the endpoint in use: a local one keeps it on your machine, a hosted one and Claude (Anthropic) do not.

## Run traces & privacy

NeuroVim can record the keystroke sequence of each successful mission to a local file (`traces.jsonl`, inside the plugin folder). This powers CIPHER's debrief ("you walked to word 3 with `l l l` — `3w` is one move") and lets you analyse mission balance offline.

- **Local only.** Traces are written to your vault's plugin folder and never sent anywhere automatically. Requesting a CIPHER debrief sends that run's sequence to the LLM endpoint you configured (a local model via LM Studio/Ollama stays on your machine) — the same connection the CIPHER chat already uses.
- **Claude gets the key sequence too.** If CIPHER uses a Claude entry of the Endpoint Manager, a debrief sends the run's sequence to Anthropic.
- **Scoped.** Only keystrokes inside an active mission's editor are recorded. Nothing else in your vault is ever touched.
- **Optional.** Turn it off in Settings → "Record run traces". Delete `traces.jsonl` anytime.

## Documentation

Start at the [documentation index](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/docs/README.md):

- **[Getting started](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/docs/getting-started.md)** — from the install to your first finished mission.
- **[Troubleshooting](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/docs/troubleshooting.md)** — the message you see, what it means, what to do.

## Develop / build from source

```bash
npm install
npm run vendor    # snapshot @neurovim/core + @neurovim/content from the monorepo
npm run build     # → main.js
npm run gate      # lint + typecheck + tests
```

`npm run vendor` reads the monorepo from `NEUROVIM_MONOREPO` (default: the maintainer's checkout of `neurovim-standalone` at `~/Projects/jkaindl/apps/neurovim` — set the variable if yours lives elsewhere) and writes a pinned snapshot into `src/vendor/neurovim/` (see `src/vendor/neurovim/VENDOR.json`). The monorepo remains the single source of truth for game logic and content.

`npm run lint` runs `eslint-plugin-obsidianmd` — the same rule set the community store scans with — at `--max-warnings 0`. Manual smoke test: [`docs/SMOKE.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/docs/SMOKE.md#manual-smoke-test-3-min).

Before opening a pull request, please read [`CONTRIBUTING.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/CONTRIBUTING.md) — in particular which changes belong here and which belong in the monorepo. Conventions live in [`AGENTS.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/AGENTS.md), the architecture in [`docs/internal/architecture.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/docs/internal/architecture.md), the known gotchas per area in [`.claude/rules/`](https://github.com/johannes-kaindl/neurovim-obsidian/tree/main/.claude/rules).

## Release

`npm run release <version>` follows the ecosystem's dual-push flow (Forgejo origin + GitHub mirror; the GitHub tag triggers the community-store release). The release tooling itself lives centrally in `../../tools/release/`, so releasing requires the repo to sit inside the `obsidian-plugins/` workspace; building and testing work from a standalone clone. Prerequisites, set up once: a Forgejo repo as `origin`, a `github` remote (`git remote add github git@github.com:<owner>/<repo>.git`), and `~/.forgejo-token`.

## Security

Among your notes, the plugin writes only into the configured mission folder, and it makes no network requests unless a CIPHER endpoint is configured, in the plugin or through the LLM Endpoint Manager. What gets recorded, what gets sent where, and how to report a vulnerability privately: [`SECURITY.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/SECURITY.md).

## License

- **Code:** [GNU AGPL-3.0-or-later](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/LICENSE).
- **Documentation & text:** [CC BY-SA 4.0](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/LICENSE-DOCS).
- **Missions and story:** inherited from the [monorepo](https://git.jkaindl.de/jkaindl/NeuroVIM) under CC BY-SA 4.0.

A commercial license is available for uses the AGPL does not fit — see [`LICENSING.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/LICENSING.md).
