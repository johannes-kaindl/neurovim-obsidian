---
plugin: neurovim
bereich: internal
summary: "Layout of neurovim-obsidian and how the vendored game logic gets into it."
---

# Architecture

Layout of `neurovim-obsidian` and how the vendored game logic gets into it. Never loads on its own; the core of `AGENTS.md` points here.

## Repo structure

Since Welle 42 the plugin carries no code of its own beyond the entry: the app lives in obsidian-kit (`src/apps/neurovim/`, tests in `tests/apps/neurovim/`) and is changed there.

```
src/
  main.ts               — Plugin entry point (NeuroVimPlugin), calls mountNeuroVim
  vendor/kit-app/neurovim/ — the app from obsidian-kit
    index.ts            — mountNeuroVim, attachNeuroVim, SEAM (names drivers and tests read on the plugin)
    strings.ts          — UI texts EN/DE
    styles.ts           — NEUROVIM_CSS, source of styles.css
    core/               — modules without obsidian/CodeMirror imports (session, HUD, timer, settings, mission lists)
    obsidian/           — app.ts (wiring, the former main.ts), views, modals, settings tab, storage, CLI
  vendor/kit/, vendor/kit-obsidian/ — kit modules the app uses
  vendor/neurovim/      — Vendored from neurovim-standalone (core + content)
test/                   — wiring (styles.css, core SHA), kit CSS, debrief script; obsidian-mock
scripts/                — vendor-neurovim.mjs, styles.mjs, GUI-smoke driver, shots and sequence recipes (release tooling is central, see Commands in `AGENTS.md`)
```

## Vendor model

`src/vendor/neurovim/` is a pinned snapshot of the `neurovim-standalone` monorepo (core + content), the Kit app and modules come in separately through `tools/kit-sync.json`. Pin and sync rules: `.claude/rules/vendor.md`.
