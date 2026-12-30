# Changelog

All notable changes to this project are documented here. Format loosely follows [Keep a Changelog](https://keepachangelog.com/); versions follow SemVer.

## [Unreleased]

## [0.24.0] — 2026-12-30

### Changed

- An API key belongs to the server it was entered for. Endpoints that are already set up keep working. If the address of an entry changes to another server, also through another device, the row names the server of the key and offers **Use it here too**.
- If the LLM Endpoint Manager has a profile for the model, CIPHER uses its values for what you have not set in NeuroVim.
- More kinds of passwords and keys are masked in what is sent to CIPHER.
- The privacy text in the settings names everything CIPHER sends: also the earlier questions and answers of the chat, and for a debrief the keys you pressed in that run.
- The notice about a settings file that cannot be read says what starting over costs: your XP, completed missions, best results and unlocked lore start again from zero.
- The button that closes the result window says “CLOSE”, and the settings name the command “Open sidebar” as it is called.

### Fixed

- Without the LLM Endpoint Manager the model row no longer offers “Automatic”, which cleared the model of the endpoint and switched CIPHER off.
- An endpoint without a model no longer switches CIPHER off for the others, and it gets no questions, not even when the endpoint before it fails.
- Resetting a mission note that is open keeps the reset, and handing in reads what you see, including what Obsidian has not saved yet.
- A settings file arriving from another device no longer silently overwrites your change, or is overwritten by it, in several rare cases.

## [0.23.0] — 2026-12-25

### Added

- “Debrief model” in the connection settings: the debrief after a mission can use a model of its own. Without a choice it asks the chat's model, as before.

### Changed

- If `data.json` is there but cannot be read (damaged or half synced), the plugin does not start. Until now it started with default settings. The file stays as it is. A notice names it and offers “Start over with default settings”, which keeps the damaged file under another name. As soon as a readable version arrives, for example from Obsidian Sync, the plugin starts by itself.

### Fixed

- In rare cases, moving a key to the keychain right after the start left only the settings in `data.json`, without your progress. Nothing is saved any more before the progress is loaded.
- Hiding the folder in the file explorer now also works in pop-out windows.
- A folder that is not text in `data.json`, for example `null` after an edit by hand, no longer keeps the plugin from starting.
- If the chosen endpoint no longer exists, the line below the model says so instead of showing an internal ID.
- While the LLM Endpoint Manager is turned on but cannot read its settings, nothing is sent to an older address stored in this plugin.
- A model server that accepts the connection but never answers no longer holds up the first request for minutes.
- If a settings change cannot be saved, for example on a full disk, a notice says so. Until now it was lost without a message when Obsidian closed.
- Command line: a control character in an answer can no longer clear the terminal or cover earlier lines.

### Known limits

- Without the LLM Endpoint Manager, do not choose “Automatic” in the model row: it clears the model of that endpoint and switches CIPHER off, also for other endpoints, until you enter a model again in the settings.
- The privacy text in the settings names only a part of what CIPHER sends. The README has the full list: the earlier questions and answers of the chat go along too, and a debrief sends the keys you pressed in that run.
- Both are planned to be corrected in the next version.

## [0.22.5] — 2026-12-24

### Fixed

- The mission code in the HUD no longer wraps onto two lines.

### Security

- Requests to a model server no longer follow a redirect to another address. Before, your text and the API key could be sent on to that address. A server entered as `http://` that redirects to `https://` is now refused: enter the `https://` address.
- On phones and tablets, a server that needs an API key must now allow CORS. Without a key nothing changes there.

## [0.22.4] — 2026-12-23

### Changed

- The command "Open hub" is now called "Open sidebar".

### Fixed

- With an endpoint chosen in the settings, CIPHER sends text only to that endpoint instead of falling back to another one.
- Settings are checked field by field when loading, and an emptied banner field no longer counts as 0.
- Dialog titles no longer run under the close button on phones.

## [0.22.3] — 2026-12-23

### Changed

- Requires Obsidian 1.16.2 or later.

### Fixed

- Docs: the plugin also keeps data in its own plugin folder, and with the LLM Endpoint Manager installed CIPHER is available even with an empty local endpoint list.

## [0.22.2] — 2026-12-22

### Changed

- Smaller download: the release build is now minified.
- README: settings screenshot updated to the current settings page.
- Internal: updated the vendored obsidian-kit and code-kit modules.

## [0.22.1] — 2026-12-10

### Changed

- The mission clock shows h:mm:ss after one hour.

### Fixed

- The NEXT MISSION button wraps long mission titles instead of spilling out of a narrow sidebar, and uses the CRT colors in the CRT scheme.

## [0.22.0] — 2026-12-06

### Changed

- **Settings page:** the settings open as one overview with short values and sections instead of one list. The folder row for hiding the mission folder in the file explorer is the shared one used by the other plugins, the mission folder is a folder field, and the reminder is a number field. A trailing slash in a stored mission folder is dropped when the plugin loads; the default folder is `_neurovim`.
- Internal restructuring: the plugin's code now comes from the shared library (obsidian-kit, app `neurovim`). Nothing changes for users.

## [0.21.0] — 2026-12-05

### Added

- **Commands at Obsidian's command line** (Obsidian 1.12.2 or newer): `neurovim:status`, `neurovim:missions`, `neurovim:guide`, `neurovim:archive` and `neurovim:lore`. All of them only read. There is no command for the hint, for submitting or for the CIPHER uplink, and a locked artifact is refused.

### Changed

- Kit pins move to obsidian-kit 0.126.0 and code-kit 0.105.0; the blocks on the settings tab that are drawn by the plugin keep the same inner spacing and divider line as the rows next to them. The command-line binding comes from these libraries; the mission list of the hub and the command line read the same rows.

## [0.20.0] — 2026-12-02

NeuroVim now needs Obsidian 1.15.1.

### Changed

- **Obsidian 1.15.1 or newer is required** (`minAppVersion` 1.11.4 → 1.15.1); older versions keep the last compatible release.
- Kit pins move to obsidian-kit 0.116.0 and code-kit 0.97.0; the settings tab is drawn from its definitions only (no `display()`), and returning to a mission or opening the side panel goes through the kit.

### Fixed

- The dropdowns of the CIPHER model row show their arrow again in the CRT color scheme; on a phone the narrow thinking dropdown was a blank circle.
- Mission notes: when a mission note is written for the first time, the path is reserved in the kit's shared table (obsidian-kit `path-reservation`); a second write at the same moment, or another plugin creating a note there, now waits and updates the note instead of overwriting it silently.

### Changed

- Kit pins move to obsidian-kit 0.115.0 and code-kit 0.96.0 (model row CSS with the hint line, endpoint list CSS copied anew). The mission folder is created through `ensureVaultFolder`, notes are looked up with `getFileByPath`, and the language through `initPluginLanguage`.

### Security

- **A secret glued to a word is now redacted before it is sent** (shared library code-kit 0.87.0): `key_sk-proj-…`, `my_AKIA…` and `x_Bearer …` stayed in clear text before, and an IBAN behind `_` (`iban_DE89…`) was not read as an IBAN. Ordinary words that end in `sk` (`task-…`) stay untouched.

### Added

- **German interface.** Buttons, tab names, the settings, notices, the three commands ("Hub öffnen", "Mission abgeben", "Mission zurücksetzen") and the CIPHER model row follow Obsidian's language, English or German; any other language shows English. The language is read when the plugin loads, so a change of Obsidian's language applies after a reload. The missions, briefings, lore, the cheatsheet and CIPHER's answers stay English.

### Changed

- **Interface wording unified:** a notice for a single differing line now reads "1 line differs" (it said "1 line differ"); the thinking dropdown shows the kit's level names ("Off", "Low", "Medium", …) instead of the raw level ids; the setting for the pane on startup names the command correctly ("Open hub").

- **The model row follows the endpoint manager more closely** (shared library obsidian-kit 0.93.0): when the manager is switched off or comes back, the model row notices within about two seconds and redraws, without a restart.

## [0.19.0] — 2026-11-14

### Added

- **A "Status bar" switch in the settings (Appearance group), on by default.** It shows or hides the mission timer in the status bar. An existing install keeps the timer; turning the switch off removes the entry, turning it on puts it back at the end of the bar. With the entry hidden a paused mission is no longer visible there (the floating reminder after the configured minutes still appears). The status bar is not shown on phones.

### Changed

- **The model row in the CIPHER pane lists the models of every endpoint, grouped by endpoint.** With the LLM Endpoint Manager installed the dropdown shows one group per endpoint (its "Default" entry, then its models) and picking a model also fixes its endpoint. A stored choice whose endpoint was switched off or deleted shows "Automatic" with a warning icon and the reason instead of silently sending the old model name to the automatic endpoint; the stored choice itself is left alone. The "Another endpoint …" entry is now "Manage endpoints …" and appears only when the manager is installed.
- **Thinking is a level dropdown inside the model row** (the levels of the chosen model, the icon in front) instead of an on/off button next to it; models without levels show no control.
- **The model row and the model choice now name and bind the endpoint the manager really uses** (before: the first enabled one, even when it was unreachable). A model choice made while its endpoint is switched off or deleted now acts on the automatically chosen endpoint.

## [0.18.1] — 2026-11-12

### Changed

- **CIPHER now answers in plain text and puts every Vim command in square brackets**, like `[ci"]` or `[:%s/old/new/g]`. The uplink shows the reply as raw text, so Markdown (backticks, bold, lists) only added noise; the brackets make the commands stand out without rendering.

## [0.18.0] — 2026-11-01

### Changed

- **The command that opens the pane is now called "Open hub" in the command palette** (it was just "Open"; Obsidian shows it as "NeuroVim: Open hub"). A name that says what it opens, as the other commands do ("Submit mission", "Reset mission"). A hotkey you bound to it stays, because it hangs on the command id, which did not change. The README and the getting-started guide use the new name.

## [0.17.0] — 2026-10-25

### Added

- A model row at the top of the UPLINK tab shows which model CIPHER uses and switches it without leaving the pane: a dropdown with the models of the active endpoint ("Automatic" leaves the choice to the endpoint), a reload button, "Other endpoint …" (opens the LLM Endpoint Manager when it is installed), and the thinking toggle in the same row. The row is locked while CIPHER answers, picks up a model or thinking change made elsewhere (settings, manager) within a moment, and reloads its list when the endpoint changes. The thinking level it sets is the one the Request section shows for CIPHER.

### Fixed

- `SECURITY.md` said the API key is stored in plaintext in `data.json`; since 0.13.0 it is kept in Obsidian's keychain, and a key from an earlier version moves there when CIPHER first connects or when you open the settings. The text now says so and matches the README (documentation only, no change in behaviour).

### Changed

- Kit pins raised to obsidian-kit 0.70.0 / code-kit 0.37.5 (from 0.69.1 / 0.36.0). For CIPHER nothing changes on screen: the model row now reads the family and backend for its redraw from the thinking control, the model list no longer reports to its listeners when nothing changed (no endless redraw), and the thinking level is written by the kit's `withThinkingLevel` instead of a copy in the plugin (same result: the level, and the one the toggle switches back to). The kit's new link protection and chat window are not used by this plugin.

## [0.16.0] — 2026-10-24

### Added

- CIPHER can now use Claude (Anthropic) when the LLM Endpoint Manager lists a Claude entry. This is an opt-in in the plugin (`transports: { anthropic: true }`); without the manager nothing changes, and a Claude entry never appears in your local endpoint list. **Your CIPHER questions, the earlier turns of the chat, the active mission's ID, title, category, skill line and par and — for a debrief — the keystroke count, time and key sequence then go to Anthropic**, not to a local model. Choice trap: with the choice on "Automatic" the manager's list order decides, the first reachable, enabled chat entry wins, so a Claude entry above your local one is used first; pick your local endpoint explicitly in the settings, or move it up in the manager, to stay local. The README, the privacy paragraph and `SECURITY.md` say so, and the privacy text now also names what was missing before: the mission's skill line, the par, the earlier chat turns and, for a debrief, the keystroke count, the time and the key sequence.

### Changed

- Kit pins raised to obsidian-kit 0.69.1 / code-kit 0.36.0 (from 0.61.0 / 0.28.0); the four modules the newer connection needs (`anthropic-wire`, `override-guard`, `anthropic-transport`, `plugin-api`) are vendored, the bundle grows by about 32 KB (824 KB → 856 KB).
- Settings, "Endpoints and request": thinking and vision now come from the model's LM Studio metadata instead of only its name, so the thinking control can appear for more models. When a request would make LM Studio load a different model and push a loaded one out (JIT loading), the section warns about it. Where "off" is not possible (Gemma 4 on LM Studio, Claude), the control reads "Thinking: lowest level" and the reason is in its tooltip; for Claude the field is called "Thinking effort (effort)". Next to the hint "model family detected" there is a button "Set family in the manager" that opens the LLM Endpoint Manager's settings (shown when the manager supplies the endpoints). New styles for the section are in `styles.css` (`REQUEST_SECTION_CSS`).
- Claude model names now count as models that always think (code-kit 0.33.0), so the thinking control treats them like Gemma 4 on LM Studio: "off" is not offered.

## [0.15.0] — 2026-10-16

### Changed

- Kit pins raised to obsidian-kit 0.61.0 / code-kit 0.28.0 (from 0.60.3 / 0.27.2). With Gemma 4 on LM Studio, "Denken aus" (thinking off) now sends the lowest level (`low`) for CIPHER, because LM Studio ignores `none` for that model and the thought would land in the answer. The debrief stays clean and the thought goes into the collapsible thinking block, but the model still thinks a little (a few tokens, a little time); the "Request" section says the setting cannot be fully switched off here. A backend or model family that this plugin's table does not know no longer throws; the Request section names it and sends only the standard fields. If the LLM Endpoint Manager is switched on after the plugin, the plugin now picks up its changes instead of staying blind for the session.
- Game core updated to 0.2.8. Every one of the 54 missions now has a measured par (before, only six showed a rating), so the rating chip appears everywhere and a few pars moved (KATA-12 22→20, KATA-13 16→15, KATA-14 14→15, R-10 24→25, R-06 14→10, R-14 30→45). Level thresholds 7 to 10 now need 900, 1150, 1300 and 1500 XP (before 1150, 1550, 2000, 2500) so one pass through the story reaches level 10; your XP is kept, so a level can rise after the update.
- A solved mission is scored by the core (`completeMission`), the same rule as in the web app and the Neovim port. Behaviour stays: XP on every completion, bests set only by a run with at least one keystroke.
- The line counter in the mission display no longer loses matches when you delete or insert lines. It aligns lines like the check does, so deleting two lines that the solution does not contain no longer drops the counter (40/45 → 38/45 before).

### Fixed

- The daily streak now counts your local day, not the UTC day. Between local midnight and the zone offset (00:00–02:00 in Berlin in summer) a mission used to count for the day before, so a streak could break or fail to grow.
- Briefings show their last line again. The plugin cut every line containing an arrow and a link; since the core dropped the dead "open to begin" line from all briefings, that filter only removed real content, such as the FRAGMENT-10 link in M-11.
- Mission content fixes from the core: straightened ASCII frames in 58 files, wrong quarters in M-12, coordinates in M-02, a clearer objective for M-04, R-20's roster data, and the level-1 briefing of M-04 now names cut and put.

## [0.14.3] — 2026-10-14

### Fixed

- CIPHER debrief no longer shows a model's thinking as part of the answer: Gemma 4 ignores the "no reasoning" request and writes its thought into the answer text, closed only by a `<channel|>` mark. The kit now recognises it (obsidian-kit 0.60.3, code-kit 0.27.2) and the result modal clears what it showed so far when the connection says it was thinking.

## [0.14.2] — 2026-10-14

### Changed

- Kit pins raised to obsidian-kit 0.60.1 / code-kit 0.27.1 (from 0.59.1 / 0.24.0). With the LLM Endpoint Manager installed, the CIPHER hints now say what is wrong — a missing API key, a switched-off endpoint, an unreachable server — instead of the generic "no endpoint". A warning about discarded request settings lists them sorted instead of in the order they were stored. Nothing else changes for you.

### Fixed

- A mission run just after midnight (local time) is now dated with your local day instead of the previous UTC day (`last_run` in the mission record; it is only stored, not shown). The daily streak is still counted by the vendored game core in UTC, so after midnight it can differ by one day from this date until the core is updated.
- The keystroke counter now works in the main window even when a pop-out window was the active one while the plugin loaded (before, it was tied to that pop-out and counted nothing in the main window, so a mission could end with 0 keystrokes). It now listens in the main window and in every pop-out.
- Settings, "CIPHER uplink": the endpoint explanation no longer appears twice; the hint that the same server can be listed as localhost and as a LAN address now sits in the intro text.

## [0.14.1] — 2026-10-12

### Changed

- Settings, endpoint list: the "move to top" and "remove endpoint" buttons stay together in one row instead of the bin icon sitting alone on a second line. The address and the model ID stay fully visible at normal window width (a very long ID gets a row of its own); in a narrow window the block of model and buttons moves to a second line as a whole, aligned to the right. Only the empty key field shows a shorter placeholder.
- Settings, "Request" section: for an endpoint whose model family or backend is not known yet, the header reads "Family: not detected yet" and "Backend: not detected yet" with a note that this is normal for a freshly added endpoint (it replaces "unknown"), and the fields say "Not sent yet — waits for the model family (see above)." instead of "Not sent — the model family is unknown".
- Kit pins raised to obsidian-kit 0.59.1 / code-kit 0.24.0 (from 0.57.0 / 0.24.0). The stored endpoint choice in `data.json` is now cleaned by the kit's shared `sanitizeChoice` instead of a local copy; the result is identical for every stored value (only non-empty strings survive), so nothing changes for you.

## [0.14.0] — 2026-10-12

### Changed

- **The context length now sits on the endpoint row.** Below an endpoint that is reachable and has a model, the settings show "Context: loaded N · max M tokens" (only "max M" when the model is not loaded; nothing when the server names no number). It used to be a separate "Context" row under the list. Each lookup now gives up after 5 seconds instead of waiting on a server that never answers.
- **A model chosen on an endpoint row can be set back to "— (server picks)".** The model dropdown has that empty option again; picking it removes the row's model, and the server answers with whatever it has loaded. The global-model option of the 0.51 line is gone, and a stored global value is no longer read.
- **Without the LLM Endpoint Manager the model choice counts for the active row only.**
- **More precise endpoint hints.** The status icons say more about a timeout and about a server that does not speak an LLM API ("Not reachable" no longer ends in a stray dash); the input hints and tooltips come in the kit's English or German wording.
- **Secrets in your questions are caught more widely.** The `Bearer <token>` rule now matches from 8 characters and ignores case, so prose such as "Bearer authentication" is replaced too; the reply still shows your original text.
- Removing the model's `<think>` blocks from a reply is linear now; a degenerate answer with tens of thousands of open `<think>` tags used to stall for seconds.

### Fixed

- **A damaged `data.json` no longer stops the plugin from starting.** A non-text value in the old `llmModel` field (for example a number) made loading fail with a TypeError.

### Internal

- Kit pins raised to obsidian-kit 0.56.0 / code-kit 0.23.0 (new vendored modules: `embedding-connection`, `endpoint-plumbing`, `endpoint-status-text`, `embeddings-client`); the endpoint list's context-line CSS is part of `styles.css`.
- The old-setting migrations use the kit's `fillMissingRowModels` and `loadRequestSettings` (the `llmSuppressThinking` switch stays here as a migration callback with `foldLegacyThinking`); the plugin's own context lookup and its test are removed.
- GUI smoke W4 measures the kit's context line (two fake endpoints, plus a counter-probe: no number from the server, no line); the screenshot recipe's fake endpoint reports a context length so `settings.png` shows the line.

## [0.13.1] — 2026-10-10

### Documentation

- Re-captured the settings screenshot to show the shared endpoint list; refreshed two stale test/smoke doc references to the removed `effectiveModel`.

## [0.13.0] — 2026-10-09

### Changed

- **Requires Obsidian 1.11.4 or newer** (was 1.7.2): API keys now live in Obsidian's keychain, which exists from that version on.
- **API keys leave `data.json`.** A key from an earlier version moves into the keychain the first time CIPHER connects or you open the settings; the settings show it as "saved" with change and remove buttons, and `data.json` no longer carries it.
- **CIPHER's connection is the kit's shared one.** The endpoint list, "Request" section and request values come from the same building block as the other plugins, so some wording changed: "Test connection" (was "Test all"), "Try this endpoint first" (was "Use first"), "Timed out — network unreachable." The "Level picker in chat" row is gone (it never did anything here), and the context-length line now sits below the "Request" section and follows a changed endpoint or model right away.
- **A slow model gets time to load.** CIPHER waits up to 10 minutes for the first word instead of 2, so a model that LM Studio loads on demand no longer aborts the question.
- **The server's own error message comes through in full** when it rejects a question (it used to be cut to the status line).
- **Secrets in your questions are not sent.** Keys, tokens (`Bearer …`) and private-key blocks are replaced by placeholders before the question leaves your machine; the reply shows them in the original again.
- Unchanged on purpose: CIPHER still hides the model's reasoning, still treats an answer cut off at the token limit without any text as an error, and still shows replies as plain text.

## [0.12.1] — 2026-10-08

### Fixed

- The store scan warned that the objective panel used a CSS feature (`box-decoration-break`) only partially supported by Obsidian 1.6.5. Removed; a code string that wraps now shows its frame open at the line break.

## [0.12.0] — 2026-10-08

### Added

- **Objective panel in the mission HUD.** The target is now visible for the whole run, not only in the briefing before the start: the HUD lists the concrete edits the mission asks for, with the exact strings set apart as code, so the only challenge left is the Vim motion. The panel is open by default and can be collapsed with its "Objective" toggle; that choice holds until the mission ends. Missions without listed steps show their summary instead. A long list scrolls inside the panel instead of covering the note.

### Fixed

- **Every mission now says exactly what to do.** Some missions could only be solved by guessing — M-04, for example, wanted five blocks in an order that was written nowhere. All 54 missions and katas now list every target (exact spellings, counts, order, what stays), and each was replayed blind from the text and that list alone. Several briefings that contradicted their own solution were corrected on the way (core v0.2.7).
- **Mission M-08 starts again.** It failed with "has no solution — cannot play".
- **Notes changed by other plugins no longer fail a mission.** Plugins such as Obsidian Linter add frontmatter (`title`, `created`, `updated`) to the mission note and strip trailing spaces; the check used to count that as wrong lines and the hint pointed at the `---` fence. Now frontmatter and trailing whitespace are ignored by the check, the line counter and the hint, and the hint's line number is the line you see in the editor.

### Changed

- Hero demo as GIF and MP4 in the README (recorded sequence on mission M-08, theme Birds of Yore); recipe `npm run sequenz`, contract in `docs/images/README.md` § Sequenzen.

## [0.11.1] — 2026-10-03

### Changed

- The README now shows screenshots of the CIPHER uplink and of the settings.
- The manual smoke checklist is merged into `docs/SMOKE.md`; README links point there.
- Internal design notes moved out of the repository; the user documentation is unchanged.

## [0.11.0] — 2026-09-30

### Added

- The GitHub release now also carries a ready-to-unpack `neurovim.zip` (the plugin folder with `main.js`, `manifest.json` and `styles.css`) and a `checksums.sha256` file. For a manual install, download the zip and unpack it into `.obsidian/plugins/` instead of creating the folder and saving three files by hand.

### Changed

- **CIPHER's sampling now comes from the model profile instead of fixed values.** Until now every question went out with temperature 0.7 and `max_tokens` 1024, plus a "don't think" switch. Now the values depend on the model family (Qwen 3.8/3.6, Gemma 4, gpt-oss; detected from the LLM Endpoint Manager or estimated from the model name) and the backend (LM Studio, Open WebUI, …), using the kit's profile table for the `companion` mode. Visible effects: (1) Models get their vendor's recommended `top_p`/`top_k`/`min_p`, so answers differ slightly from 0.10.0. (2) The temperature is the mode's 0.7 unless you override it. (3) The token budget stays 1024; if you raise the thinking level, it is raised to the family's reserve so thinking cannot eat the whole budget. (4) gpt-oss cannot be switched off — it gets its lowest level (`minimal`), never `none`. (5) An unknown model family only gets the temperature, the budget and, where the backend understands it, the thinking level.
- **Settings: the row "Model thinking" is replaced by the section "Request"** (collapsed by default, under the endpoints). It shows per model family what is sent and whether it has an effect on your backend, takes your own values, sets the thinking level, and shows the last request and any deviations (for example: the model thought although thinking is off; an empty answer because thinking used up the budget). Your old "Model thinking" choice migrates once: switched off → thinking level off, switched on → the mode's on-level. The row "Level picker in chat" in that section has no effect here — NeuroVim has no chat button; the kit option to hide it follows.
- Kit chat client 0.44.0 (no user-visible change)

## [0.10.0] — 2026-09-26

### Changed
- **CIPHER: kit chat client instead of a local one** (`obsidian-kit` 0.43.0, `chat-client` + `chat-transport`). Visible effects: (1) The timeout now measures silence, not duration — a long, healthy answer is no longer cut off after 120 s; a server that goes quiet ends the request after 120 s without data. (2) An HTTP error shows the server's reason instead of "HTTP 404: …" plus a raw body excerpt. (3) If the server refuses the stream (origin/CORS check), the client retries once without streaming instead of reporting "unreachable". (4) Answers that end at the token limit before the first word (thinking used the budget) now count as failed with a reason. Sampling stays fixed (temperature 0.7, 1024 tokens); reasoning is still not shown.
- **Hide mission folder now hides the folder's contents too** (kit `folder-hide`): the old rule hid only the folder's title row, the children stayed visible in the explorer. The rule is also applied to the main window's document even when a pop-out window is active while the plugin loads.
- Kit pin raised to `obsidian-kit` 0.43.0; the endpoint list's stylesheet copy follows (a setting inside a row keeps its label). `think-splitter.ts` is vendored under its Kit name (was `think.ts`); the local `XhrSseTransport.ts` and `folder-visibility.ts` are gone.

## [0.9.0] — 2026-09-26

### Added
- **Help row at the top of the settings** with links to the documentation and the issue tracker (kit `help-setting`, `obsidian-kit` 0.43.0).
- **Hide mission folder** setting — hides the mission folder in the file explorer (display only; the folder still exists and still syncs). Off by default.

### Changed
- **Endpoints come from the LLM Endpoint Manager when it is installed** (kit `endpoint-source`, `obsidian-kit` 0.41.1, `code-kit` 0.7.0 re-vendored). The manager takes precedence; your local endpoint list stays as the fallback and is unchanged while the manager is missing or off. Visible effects: (1) With the manager, the CIPHER settings section shows "Endpoints come from the LLM Endpoint Manager" (endpoint choice, model choice, a button that copies your local endpoints into the manager) instead of the local list. The local list and the models on its rows stay saved, just hidden. (2) New setting `choice` (`endpointId`, `model`) holds the choice against the manager; an older `data.json` without it loads unchanged. (3) CIPHER counts as configured whenever the manager is installed; if the manager reports no endpoint there is no fallback to the local list, and if it hands out an endpoint without a model (and none is chosen) the uplink answers "no model set for the endpoint" instead of sending an empty model. (4) The failover stays: without the manager, the first reachable local endpoint still wins, is cached, and is re-resolved after a network failure.
- **Removed the global CIPHER model setting.** Model now lives entirely on the endpoint row (as it already did for overrides) — a model id only means something on the endpoint that reports it, so "global model + per-row override" was the same information in two places. Existing installs migrate automatically: a configured global model is copied onto every endpoint that doesn't already have its own.

### Fixed
- **Tier colours readable on light themes.** With the native colour scheme on a light Obsidian theme, gold measured 1.3:1 and silver 2.0:1 against the pane — invisible in practice. Light-theme native now uses darker metals of the same hue; CRT is unchanged.
- `scripts/debrief-lab.mjs` read `llmEndpoints[0]` as a string, but the field carries objects (`{url, apiKey, model}`) since 0.9.0 — the default path without `--endpoint` threw a `TypeError` on a real `data.json`. The shape is now read by `scripts/debrief-settings.mjs` (with a unit test); the pre-0.9.0 string form still works.

### Added
- **Mastery tiers (gold/silver/bronze) after a run** — but only for missions somebody wrote a par for. The result modal shows a tier badge with that par, and the mission list marks your best run with a small diamond in its tier colour.

  Missions without an authored par show no tier at all, and that is deliberate: the fallback formula computes a gold threshold from difficulty alone, which for many missions lands below the number of characters the solution requires you to type — measured against real runs, it would report failure at something unreachable. About six of 54 missions carry a par today; the rest stay unjudged until one is written.

## [0.8.0] — 2026-08-19

### Changed
- **The CIPHER uplink now comes from `@neurovim/core`.** Prompt building, the chat session and the turn choreography moved upstream behind the new `LlmPort`; this plugin keeps what is genuinely its own — transport, SSE, endpoint resolution and model choice — and wires them into the port via `CorePortAdapter`. Behaviour is unchanged, including the distinction between CUT (the killed turn still lands its partial answer as "— signal cut") and RST (the turn is disowned and the channel cleared). 489 lines removed, 48 added.

### Added
- **THE ARCHIVE** — new hub tab browsing the story layer: 9 loot artifacts and 14 intercepted fragments, read in a modal with rendered markdown. Loot unlocks with your level; fragments are open from the start. The unlock state was already being tracked — this makes it visible.
- Archive groups collapse, and their headers show how many artifacts of the group are readable (`1/9`) — so a long loot list no longer buries the fragments below it. The collapsed state is remembered.

### Fixed
- Hub tabs wrap to a second row instead of running off the pane edge. In a narrow sidebar the last tab (UPLINK) was unreachable.
- The lore reader now follows the CRT colour scheme. It was built as a twin of the briefing modal but never inherited its palette rules, so artifacts rendered in the theme's colours while the hub behind them was green.
- ASCII headers in the reader scroll instead of wrapping — wrapping broke every box frame apart.
- Archive cards align consistently. Unlocked cards are `<button>`s and locked ones `<div>`s; Obsidian centres button content, so the two variants disagreed.

## [0.7.5] — 2026-08-12

### Changed
- CIPHER endpoint settings: each endpoint in the fallback list can now carry its own API key and model override, instead of one API key shared by every endpoint. Existing configurations migrate automatically — a previously-set API key is applied to every endpoint on first load after upgrading.
- A per-endpoint model override alone is enough to enable the CIPHER uplink — the global model field no longer has to be filled in as well. It stays the fallback for endpoints without an override, and an endpoint with neither still counts as unconfigured.
- Saving settings now takes effect on the next CIPHER request instead of after an Obsidian restart: an edited API key or model override no longer keeps serving the previously resolved endpoint configuration.

## [0.7.4] — 2026-07-29

### Changed
- Maintenance release, no functional changes. The community store did not pick up 0.7.3 — it reported no matching release although tag, assets and manifest were correct and publicly readable. This release exists to trigger a fresh scan.

## [0.7.3] — 2026-07-29

### Fixed
- **M-03 "Word Movement" was unsolvable without guessing.** The mission asks you to replace three surveillance codes, but neither the briefing nor the transmission said what to replace them *with* (`SCAN-7741` → `UNIT-7741`, `TRACE-3392` → `RELAY-3392`, `WATCH-0012` → `NODE-0012`). The briefing now names them, as it already did for comparable missions. Fixed upstream in the content monorepo and re-vendored; a new token-level invariant test there makes this class of defect fail the content gate instead of reaching players.

### Added
- German README (`README.de.md`) with a language switcher in both files, plus a community-store downloads badge.
- `CONTRIBUTING.md`, `SECURITY.md`, `LICENSING.md`, `CLA.md` and `LICENSE-DOCS`. `SECURITY.md` documents the threat model in full: mission-folder file access, the scope of keystroke recording, what CIPHER transmits and to whom, and plaintext API-key storage.

### Changed
- README: all repo-internal links are now absolute, since the community plugin directory renders the README without repo-root context and relative links break there. Requirements point at the central local-LLM setup guide instead of repeating server setup.

## [0.7.2] — 2026-07-27

### Changed
- Added a local store-lint gate: `eslint-plugin-obsidianmd` + type-checked `typescript-eslint` via `npm run lint` (`--max-warnings 0`) and a combined `npm run gate` (lint + typecheck + test). The release workflow now runs the gate instead of typecheck+test alone, so guideline findings surface before a release instead of during community-store review.
- Removed an unused type import (`HudPlacement`) from the settings tab.
- `npm run vendor` now copies every top-level content module instead of a hardcoded file list, which silently dropped new modules from the snapshot.
- Release tooling is delegated to the ecosystem's central `../tools/release/` (adds a preflight store checklist, a tag-state-based build and mirror verification) instead of a vendored copy that no longer received those fixes.
- The declared license is now `AGPL-3.0-or-later`, matching the LICENSE text that ships with the plugin (it was declared as `AGPL-3.0-only`). No change to the license itself.
- README restructured to the ecosystem's canonical layout: added Features, Requirements, Install, Usage and Configuration sections (the last documenting every setting), plus a badge row. Existing content was kept.

### Fixed
- The mission briefing's start button read `▶ MISSION BEGINNEN` (German) in an otherwise English UI — now `▶ BEGIN MISSION`.
- Frontmatter values that are YAML maps or lists no longer reach the UI as `[object Object]` (fixed upstream in the monorepo, vendored as `bdefaaa`).

## [0.7.1] — 2026-07-24

### Fixed
- Removed an unnecessary type assertion in the settings tab, flagged by the community-store review (`no-unnecessary-type-assertion`, `SettingsTab.ts`). `SettingDefinition.action` already carries the asserted signature after the `typeof === 'function'` guard.

## [0.7.0] — 2026-07-24

### Changed
- The default mission folder is now `_neurovim/` (was `NeuroVim/`), so it sorts with the other underscore-prefixed utility folders. Existing installs keep their configured folder.
- Settings now use Obsidian's declarative settings API (`getSettingDefinitions()`), so each setting is findable in Obsidian's global settings search on 1.13+. The collapsible sections are replaced by native setting groups (Missions / Appearance / CIPHER uplink). A `display()` fallback keeps the exact same layout on Obsidian ≤1.12, so `minAppVersion` stays at 1.7.2.

### Fixed
- Result screen: the DEBRIEF/RETRY buttons no longer hand a promise-returning function to a click handler that expects no return value (store-review `no-misused-promises` warning).
- Leaving the mission note no longer leaves a mission silently running. Previously the timer kept counting and Obsidian's global Vim mode stayed on, so `hjkl` hijacked typing in other notes and only ABORT restored it.
- Divergent-line highlighting is recomputed live: a line you fix clears its marker right away instead of staying red until the next submit.
- Hints mark the differing characters (`Emergency ex»it«` vs `ex»fil«`), so a slip of a few characters is visible at a glance instead of hiding in two similar-looking lines.
- A successful run without a single recorded keystroke is never stored as a best score. Such a run still awards XP and completion, but is labelled `UNVERIFIED` in the result. Previously a 0 was read as "no value yet" and became an unbeatable best.
- Vendored the content fix from the monorepo (`8f5e5c3`): M-02 and two other missions demanded solution lines absent from their transmission and were unsolvable without knowing the answer. The monorepo now also gates this with a solution-derivability test.

### Added
- Missions pause when you leave the mission note: the timer stops, keystrokes stop counting, and your previous Vim setting is restored. Returning to the note resumes the run. The status bar shows the running or paused mission, and a floating reminder appears once a pause exceeds the configured threshold (default 5 minutes, `0` disables it).
- Live line progress in the HUD (`12/16 lines`) — see how far a restoration has come without submitting. Counted against the solution's line count, so a note missing lines cannot look complete.
- CIPHER debrief: after a successful mission, request an on-demand, sequence-based debriefing in the Result screen — CIPHER names wasted motion and gives the idiomatic fix.
- Run traces: the keystroke sequence of each successful run is recorded locally to `traces.jsonl` (toggle in Settings, on by default) for debriefs and offline balance analysis.

## [0.5.1] — 2026-07-16

### Fixed
- Use Obsidian's DOM helpers throughout (`createDiv` instead of `createEl('div')` and of `activeDocument.createElement`), per the store review's `prefer-create-el` rule. The floating HUD now builds its container from the host element, so a HUD in a pop-out window lands in that window rather than in whichever one happens to be active.

## [0.5.0] — 2026-07-16

### Added
- Settings are grouped into collapsible sections (Missions / Appearance / CIPHER uplink); the open/closed state is remembered.
- The CIPHER endpoint is now an ordered fallback list instead of a single URL — the first reachable one is used. One synced list covers the same local LLM server showing up as `localhost` at your desk and as a LAN IP on the road. Existing single-endpoint settings from 0.4.x migrate automatically.
- New "Model thinking" toggle (off by default): CIPHER answers straight away instead of deliberating. Models that always think (gpt-oss/harmony) are detected and the toggle disables itself instead of promising something the request can't deliver.
- The selected model's context length is shown when the endpoint reports it (LM Studio, Ollama).

## [0.4.3] — 2026-07-15

## [0.4.2] — 2026-07-15

## [0.4.1] — 2026-07-15

## [0.4.0] — 2026-07-15

## [0.3.0] — 2026-07-14

### Added
- Mission briefings are now shown before a mission starts. Selecting a mission opens a briefing modal that renders the briefing's markdown — the CIPHER transmission, objective, skills and XP — as CRT-styled callouts; the mission itself begins only on **▶ Mission beginnen**, so the story is surfaced instead of skipped straight into the editor.

### Fixed
- Light-theme readability for the fixed CRT scheme. Sidebar mission entries kept the theme's light button background (green-on-light, barely legible); the CRT palette now wins on those buttons regardless of theme.
- Briefing callouts were invisible under a light theme: Obsidian blends callouts with `mix-blend-mode: darken`, which erased them against the modal's dark background. They now render on the CRT palette in every theme.
- Removed the copy button Obsidian attaches to the briefing's ASCII code block — meaningless for read-only lore.

## [0.2.2] — 2026-07-12

### Changed
- The NeuroVim pane no longer opens automatically on Obsidian startup. Added an opt-in **Open pane on startup** setting (off by default); open the pane anytime via the ribbon icon or the "Open NeuroVim" command.

## [0.2.1] — 2026-07-12

### Fixed
- Keystroke counting now captures Vim normal-mode commands and navigation (`h`/`j`/`k`/`l`, motions, operators). These are consumed by the CodeMirror/Vim layer and never reached the previous `document`-level listener, so navigating showed 0 keystrokes; counting now happens in the capture phase, scoped to editor targets, so every mission keystroke is counted.

## [0.2.0] — 2026-07-12

### Added
- Result modal after a successful submit: replaces the plain notice with a CRT modal showing time / keystrokes / KS·MIN — each with a delta vs. your best (▲ improvement / ▼ regression) and a `NEW BEST` badge — plus the XP earned. Pure `buildResultView` view-model (unit-tested), rendered via an Obsidian `Modal` with the mission-scheme (CRT/native) applied to the frame.

## [0.1.0] — 2026-07-12

### Added
- MVP vertical slice: pick a mission in the NeuroVim pane (NEXUS), materialize it as a throwaway note in a configurable folder, edit in Obsidian's real Vim mode, submit to verify against the bundled solution, and record XP/best times in `data.json`.
- Standalone plugin repo with `@neurovim/core` + `@neurovim/content` vendored from the `neurovim-standalone` monorepo (pinned at v0.2.4).
- Editor HUD: floating mission control (mission id, timer, keystrokes, submit/reset/abort) over the mission note, with a `hudPlacement` setting (`auto` / `sidebar` / `box`) — sidebar block when the pane is open, floating box otherwise — and a per-mission dismiss (×).
- In-editor diff highlight: a failed submit marks the first divergent line in the editor.
- Color scheme setting (`CRT` fixed dark/phosphor vs. `native` Obsidian-theme-adaptive), applied consistently across the whole NeuroVim UI.
- Auto Vim mode setting: turns Obsidian's Vim mode on for the duration of a mission and restores the previous setting when it ends.
