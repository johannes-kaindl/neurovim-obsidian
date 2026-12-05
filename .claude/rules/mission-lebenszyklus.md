---
paths:
  - "src/vendor/kit-app/neurovim/core/MissionSession.ts"
  - "src/vendor/kit-app/neurovim/core/MissionHud.tsx"
  - "src/vendor/kit-app/neurovim/core/HudMount.ts"
  - "src/vendor/kit-app/neurovim/obsidian/ObsidianHudDom.ts"
  - "src/vendor/kit-app/neurovim/obsidian/ObsidianMissionApp.ts"
  - "src/vendor/kit-app/neurovim/core/RunTimer.ts"
  - "src/vendor/kit-app/neurovim/core/missionPresence.ts"
  - "src/vendor/kit-app/neurovim/core/hudPlacement.ts"
  - "src/vendor/kit-app/neurovim/core/keystrokeCounter.ts"
---

# Mission-Lebenszyklus, Uhren und HUD — Gotchas

Der Code zu diesen Regeln ist seit Welle 42 die App `neurovim` im obsidian-kit (`src/apps/neurovim/`), hier vendort unter `src/vendor/kit-app/neurovim/`: geändert wird im Kit, nicht hier. Die genannten Tests liegen im Kit unter `tests/apps/neurovim/`.

Gotchas zu Session-Zustand, Anwesenheit und Zeitgeber.

## Run time

- Mission run time lives in `RunTimer` (ClockPort-injected, pausable); the vendored `MetricsTracker` cannot pause and is keystroke-only

## Mission lifecycle

- `MissionSession.state` is `idle | active | paused` — guard on `state === 'active'`, not on "a mission exists", or a paused mission counts keys typed elsewhere
- Presence comes from the **active** note (`resolvePresence`), not from "visible somewhere": Obsidian's Vim mode is global, so leaving the note must restore it
- HUD container: build on `host.createDiv()` (inherits host's document), NOT `activeDocument`
