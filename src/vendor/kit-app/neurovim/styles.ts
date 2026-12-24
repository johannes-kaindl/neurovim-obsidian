// vendored from obsidian-kit@0.167.0, src/apps/neurovim/styles.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
// NeuroVim — das CSS des Plugins (Welle 42, reiner Umzug aus neurovim-obsidian/styles.css 0.21.0). Das Kit injiziert kein CSS: das Plugin kopiert NEUROVIM_CSS mit Kopf in seine
// styles.css (`npm run styles`), sein Verdrahtungstest vergleicht beide. Die Kit-Konstanten (COLLAPSIBLE_CSS, REQUEST_SECTION_CSS, ENDPOINT_LIST_CSS, MODEL_BAR_CSS, THINKING_CONTROL_CSS,
// STATUS_INDICATOR_CSS, SETTING_BODY_HOST_CSS) stehen als Text an ihrer Stelle in der Kaskade, zwischen eigenen Regeln; tests/apps/neurovim/css.test.ts hält sie wortgleich.
// Die CRT-Farben (--nv-*) sind die deklarierte Abweichung von UI-STANDARD (AGENTS.md des Plugins). Backticks in Kommentaren sind hier ' (Literal-Regel des Kits).
import { DROPDOWN_MEASURE_CSS } from "../../kit-obsidian/dropdown-measure";
export const NEUROVIM_CSS = DROPDOWN_MEASURE_CSS + `/* ── Color schemes ────────────────────────────────────────────────
   Every colored rule below uses a --nv-* variable. A scheme class
   (.nv-crt / .nv-native) sits on each UI root (.nv-root pane, .nv-hud box)
   and supplies the whole palette — so colors never mix theme + fixed. */
.nv-crt {
  --nv-accent: #45ff8a;
  --nv-accent-dim: #9fd7b8;
  --nv-panel: #13271c;
  --nv-pane-bg: #08120c;
  --nv-border: #39ff7a;
  --nv-border-soft: #315f45;
  --nv-text: #eafaf1;
  --nv-text-dim: #a7cdb8;
  --nv-btn-bg: #17331f;
  --nv-submit-bg: #164a2c;
  --nv-submit-fg: #7dffab;
  --nv-danger: #ff6b6b;
  /* Exact strings in the objective: phosphor on the pane's near-black, ~14:1. */
  --nv-code-bg: #08120c;
  --nv-code-fg: #45ff8a;
  /* Metal is metal: these three stay fixed in both schemes because no theme token
     names gold, silver or bronze. Deliberate exception to the mixing rule above. */
  --nv-tier-gold: #ffd24a;
  --nv-tier-silver: #cfd8dc;
  --nv-tier-bronze: #cd7f32;
}
.nv-native {
  --nv-accent: var(--text-accent);
  --nv-accent-dim: var(--text-muted);
  --nv-panel: var(--background-secondary);
  --nv-pane-bg: transparent;
  --nv-border: var(--background-modifier-border);
  --nv-border-soft: var(--background-modifier-border);
  --nv-text: var(--text-normal);
  --nv-text-dim: var(--text-muted);
  --nv-btn-bg: var(--background-secondary);
  --nv-submit-bg: var(--interactive-accent);
  --nv-submit-fg: var(--text-on-accent);
  --nv-danger: var(--text-error, #e05252);
  /* Exact strings in the objective: the editor ground inside the secondary-ground panel,
     plain text color — text-accent drops to ~4.4:1 on white in the default light theme. */
  --nv-code-bg: var(--background-primary);
  --nv-code-fg: var(--text-normal);
  --nv-tier-gold: #ffd24a;
  --nv-tier-silver: #a8b3b8;
  --nv-tier-bronze: #b5722c;
}
/* Light theme, native scheme: the metals above sit on a near-white ground here and drop
   to 1.3:1 (gold) and 2.0:1 (silver) — measured 2026-09-03 by gui-smoke R4-4. Darker
   metals keep the hue and clear 3:1; CRT paints its own dark ground and needs nothing. */
.theme-light .nv-native {
  --nv-tier-gold: #8a6d00;
  --nv-tier-silver: #5f6b70;
  --nv-tier-bronze: #8a4b12;
}

/* ── NEXUS pane ───────────────────────────────────────────────────── */
.nv-root {
  font-family: var(--font-monospace); color: var(--nv-text); padding: 12px;
  min-height: 100%; box-sizing: border-box; background: var(--nv-pane-bg);
}
.nv-title { color: var(--nv-accent); letter-spacing: 0.12em; margin: 0 0 8px; }
.nv-level { color: var(--nv-text-dim); margin-bottom: 12px; font-size: 0.85em; }
.nv-mission-list { display: flex; flex-direction: column; gap: 6px; }
/* EXPERIMENT (2026-07-15): !important replaced with maximum real-DOM-chain
   specificity (.nv-root .nv-nexus .nv-mission = 3 chained classes, up from 2)
   to see whether raw specificity alone can still win. Not scheme-scoped —
   applies to both .nv-crt and .nv-native alike, same as before; the --nv-*
   variables still carry the scheme distinction. If Obsidian's theme CSS uses
   !important itself, this will lose the fight again — revert to the
   !important versions (see git history) if the CRT scheme regresses under a
   light theme. box-shadow:none kills Obsidian's raised-input look. */
.nv-root .nv-nexus .nv-mission {
  display: grid; grid-template-columns: auto 1fr auto; gap: 8px; align-items: center;
  background: var(--nv-panel); border: 1px solid var(--nv-border-soft);
  color: var(--nv-text); padding: 8px 10px; border-radius: 6px; cursor: pointer; text-align: left;
  box-shadow: none; height: auto;
}
.nv-root .nv-nexus .nv-mission:hover:not(.is-locked) { border-color: var(--nv-accent); }
.nv-mission.is-locked { opacity: 0.58; cursor: not-allowed; }
.nv-root .nv-nexus .nv-mission.is-done .nv-mission-xp { color: var(--nv-accent); }
.nv-root .nv-nexus .nv-mission-id { color: var(--nv-accent); font-weight: 600; }
.nv-root .nv-nexus .nv-mission .nv-mission-title { color: var(--nv-text); white-space: normal; overflow-wrap: anywhere; }
.nv-mission-xp { color: var(--nv-text-dim); }
/* Third grid column stays ONE child: the row is 'auto 1fr auto', so a fourth element
   would wrap into a second row instead of sitting beside the XP. */
.nv-root .nv-nexus .nv-mission-meta { display: flex; align-items: center; gap: 6px; }
.nv-root .nv-nexus .nv-mission-tier { font-size: 0.85em; line-height: 1; }
.nv-root .nv-nexus .nv-mission-tier.nv-tier-gold { color: var(--nv-tier-gold); }
.nv-root .nv-nexus .nv-mission-tier.nv-tier-silver { color: var(--nv-tier-silver); }
.nv-root .nv-nexus .nv-mission-tier.nv-tier-bronze { color: var(--nv-tier-bronze); }

/* ── Mission-control HUD (shared by floating box + sidebar block) ───── */
.nv-hud { font-family: var(--font-monospace); color: var(--nv-text); }
.nv-hud-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.nv-hud-mission { color: var(--nv-accent); font-weight: 600; letter-spacing: 0.06em; white-space: nowrap; }
.nv-hud-timer { color: var(--nv-accent); font-variant-numeric: tabular-nums; }
.nv-hud-keystrokes { color: var(--nv-text-dim); font-size: 0.8em; }
.nv-hud-progress { color: var(--nv-text-dim); font-size: 0.8em; font-variant-numeric: tabular-nums; }
/* Paused: dimmed so a suspended mission reads as inactive at a glance. */
.nv-hud.is-paused { opacity: 0.72; }
.nv-hud.is-paused .nv-hud-timer { color: var(--nv-text-dim); }
/* Wrap the button row instead of letting it overflow — the house pattern for tab/button
   rows (cf. vault-rag .vault-rag-hub-tabs). In a narrow sidebar the buttons drop to the
   next line rather than running off the edge. */
.nv-hud-actions { display: flex; gap: 5px; flex-wrap: wrap; }
/* In the wide pane, push the buttons to the right; in the narrow box, keep them
   snug against the metrics so the box stays as narrow as its content. When they wrap in a
   cramped sidebar, justify-content keeps each wrapped row flush right under the metrics. */
.nv-nexus .nv-hud .nv-hud-actions { margin-left: auto; justify-content: flex-end; }
/* EXPERIMENT (2026-07-15): !important → maximum real-DOM-chain specificity
   (.nv-hud .nv-hud-actions .nv-btn = 3 classes, up from 2). See the .nv-mission
   comment above for the full rationale/revert plan. */
.nv-hud .nv-hud-actions .nv-btn {
  padding: 3px 8px; font-size: 0.75em; letter-spacing: 0.05em; border-radius: 4px; cursor: pointer;
  white-space: nowrap;
  background: var(--nv-btn-bg); border: 1px solid var(--nv-border-soft); color: var(--nv-text);
}
.nv-hud .nv-hud-actions .nv-btn-submit { background: var(--nv-submit-bg); border-color: var(--nv-accent); color: var(--nv-submit-fg); }
.nv-hud .nv-hud-actions .nv-btn-abort:hover { border-color: var(--nv-danger); color: var(--nv-danger); }
.nv-hud .nv-hud-actions .nv-btn-hint { border-color: var(--nv-accent-dim); color: var(--nv-accent-dim); }
.nv-hud .nv-hud-actions .nv-btn-hint:hover { border-color: var(--nv-accent); color: var(--nv-accent); }
.nv-hud .nv-hud-close {
  padding: 0 2px; background: transparent; border: none;
  color: var(--nv-text-dim); font-size: 1.1em; line-height: 1; cursor: pointer;
}
.nv-hud .nv-hud-close:hover { color: var(--nv-danger); }
.nv-hud-vimhint { margin-top: 4px; color: var(--nv-text-dim); font-size: 0.72em; }

/* Objective panel: what to change, visible for the whole run (the challenge is the motion,
   never guessing the target). Open by default, collapsible; scrolls inside a max-height so
   the floating box never buries the note it sits on. */
.nv-hud .nv-hud-objective { margin-top: 5px; align-self: stretch; min-width: 0; }
/* In the floating box the metrics row sets the width; the objective wraps inside it.
   Without this, a long step widens the box to its max-width and squeezes the row (mission
   id and buttons wrap) — measured 2026-10-08 in a real Obsidian window. */
.nv-float-hud-container .nv-hud-objective { contain: inline-size; }
.nv-hud .nv-hud-objective-toggle {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 0; height: auto; background: transparent; border: none; box-shadow: none;
  color: var(--nv-text-dim); font-family: inherit; font-size: 0.72em;
  letter-spacing: 0.08em; text-transform: uppercase; cursor: pointer;
}
.nv-hud .nv-hud-objective-toggle:hover,
.nv-hud .nv-hud-objective.is-open .nv-hud-objective-toggle { color: var(--nv-accent); }
.nv-hud .nv-hud-objective-toggle:focus-visible { outline: 1px solid var(--nv-accent); outline-offset: 2px; }
.nv-hud .nv-hud-objective-caret { display: inline-block; width: 1em; }
.nv-hud .nv-hud-objective-body {
  margin-top: 3px; max-height: min(30vh, 12em); overflow-y: auto;
  color: var(--nv-text); font-size: 0.78em; line-height: 1.45;
}
.nv-nexus .nv-hud .nv-hud-objective-body { max-height: 40vh; }
.nv-hud .nv-hud-objective-list { margin: 0; padding-left: 1.6em; }
.nv-hud .nv-hud-objective-list li { margin: 0 0 2px; overflow-wrap: anywhere; }
.nv-hud .nv-hud-objective-summary { margin: 0; overflow-wrap: anywhere; }
/* Exact strings: kept verbatim (spaces included) and set apart from the prose. */
.nv-hud .nv-hud-objective-code {
  padding: 0 3px; border: 1px solid var(--nv-border-soft); border-radius: 3px;
  background: var(--nv-code-bg); color: var(--nv-code-fg);
  font-family: inherit; font-size: 1em; font-weight: 600; white-space: pre-wrap;
  /* A wrapped string's frame stays open at the break: cloning the frame per line is only
     partially supported by the minimum Obsidian version (store scan warning, 0.12.0). */
}

/* Floating box: positioned over the editor, width follows content (stays narrow). */
/* ── Paused reminder (floats over the workspace, not over the mission editor —
      that note is precisely what is NOT visible while paused) ─────────────── */
.nv-paused-banner {
  position: fixed; right: 18px; bottom: 34px; z-index: 30;
  display: flex; align-items: center; gap: 10px;
  padding: 7px 11px; border-radius: 6px;
  background: var(--nv-panel); border: 1px solid var(--nv-border);
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.35);
  font-family: var(--font-monospace); color: var(--nv-text);
}
.nv-paused-label { color: var(--nv-accent); font-weight: 600; letter-spacing: 0.08em; font-size: 0.85em; }
.nv-paused-actions { display: flex; gap: 5px; flex-wrap: wrap; }
/* 3-class chain to match the HUD button specificity. Without this the banner buttons fell
   back to Obsidian's default <button> — grey and read as disabled inside the dark banner. */
.nv-paused-banner .nv-paused-actions .nv-btn {
  padding: 3px 10px; font-size: 0.75em; letter-spacing: 0.05em; border-radius: 4px; cursor: pointer;
  white-space: nowrap;
  background: var(--nv-btn-bg); border: 1px solid var(--nv-border-soft); color: var(--nv-text);
}
/* RETURN is the primary action — accent-filled like SUBMIT. */
.nv-paused-banner .nv-paused-actions .nv-btn-return {
  background: var(--nv-submit-bg); border-color: var(--nv-accent); color: var(--nv-submit-fg);
}
.nv-paused-banner .nv-paused-actions .nv-btn-return:hover { box-shadow: 0 0 8px var(--nv-accent); }
.nv-paused-banner .nv-paused-actions .nv-btn-abort:hover { border-color: var(--nv-danger); color: var(--nv-danger); }
.nv-statusbar { color: var(--nv-text-dim); font-variant-numeric: tabular-nums; }
.nv-statusbar.is-hidden { display: none; }

.nv-float-hud-container {
  position: absolute; top: 6px; right: 12px; z-index: 20; pointer-events: none;
}
.nv-float-hud-container .nv-hud-row { flex-wrap: nowrap; }
.nv-float-hud-container .nv-hud {
  /* inline-flex shrinks to its content — no stray width so the box stays snug. */
  pointer-events: auto; display: inline-flex; flex-direction: column; align-items: flex-start;
  max-width: min(90vw, 460px);
  background: var(--nv-panel); border: 1px solid var(--nv-border); border-radius: 6px;
  padding: 5px 8px; box-shadow: 0 0 10px rgba(0, 0, 0, 0.35);
}

/* Sidebar block: control on top of the NEXUS list. */
.nv-nexus .nv-hud {
  margin-bottom: 12px; padding: 8px 10px; border-radius: 6px;
  border: 1px solid var(--nv-border); background: var(--nv-panel);
}

/* First divergent line, highlighted after a failed submit (editor follows Obsidian theme). */
.nv-diff-line { background: rgba(255, 85, 85, 0.18); box-shadow: inset 2px 0 0 #ff5555; }

/* ── Result modal (shown after a successful submit) ───────────── */
/* Dark CRT frame for the whole modal — Obsidian's modal background is otherwise
   light and clashes with the green panels. Only the CRT scheme overrides it;
   the native scheme keeps Obsidian's themed modal look. */
.modal.nv-result-modal.nv-crt {
  background: var(--nv-pane-bg); border: 1px solid var(--nv-border);
  box-shadow: 0 0 28px rgba(0, 0, 0, 0.55);
}
.nv-result-modal .modal-close-button { color: var(--nv-text-dim); }
.nv-result-modal .modal-close-button:hover { color: var(--nv-accent); }
.nv-result .nv-result-body {
  font-family: var(--font-monospace); color: var(--nv-text);
  display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center;
  /* The CIPHER debrief above the action bar streams unbounded-length text — cap the body
     and let IT scroll (same house pattern as .nv-briefing-body/.nv-lore-body) so the
     "ZURÜCK ZUM NEXUS" button stays reachable instead of being pushed past the modal edge. */
  max-height: 70vh; overflow-y: auto;
}
.nv-result .nv-result-title {
  color: var(--nv-accent); font-size: 1.3em; font-weight: 700; letter-spacing: 0.14em;
  text-shadow: 0 0 8px var(--nv-accent);
}
.nv-result .nv-result-mission { color: var(--nv-text-dim); letter-spacing: 0.1em; font-size: 0.85em; }
.nv-result .nv-result-xp {
  color: var(--nv-accent); font-size: 2em; font-weight: 800;
  text-shadow: 0 0 12px var(--nv-accent); margin: 4px 0;
}
.nv-result .nv-result-metrics { display: flex; flex-direction: column; gap: 6px; width: 100%; }
.nv-result .nv-result-row {
  display: grid; grid-template-columns: 6em 1fr auto auto; align-items: center; gap: 10px;
  padding: 6px 10px; background: var(--nv-panel); border: 1px solid var(--nv-border-soft);
  border-radius: 6px; font-variant-numeric: tabular-nums;
}
.nv-result .nv-result-label { color: var(--nv-text-dim); font-size: 0.78em; letter-spacing: 0.08em; text-align: left; }
.nv-result .nv-result-value { color: var(--nv-text); font-weight: 600; text-align: left; }
.nv-result .nv-result-delta { font-size: 0.82em; }
.nv-result .nv-result-delta.is-good { color: var(--nv-accent); }
.nv-result .nv-result-delta.is-bad { color: var(--nv-danger); }
.nv-result .nv-result-delta.is-neutral { color: var(--nv-text-dim); }
.nv-result .nv-result-newbest {
  color: var(--nv-submit-fg); background: var(--nv-submit-bg); border: 1px solid var(--nv-accent);
  font-size: 0.68em; letter-spacing: 0.08em; padding: 1px 6px; border-radius: 4px;
}
.nv-result .nv-result-unverified {
  color: var(--nv-danger); border: 1px solid var(--nv-danger); background: var(--nv-panel);
  font-size: 0.72em; letter-spacing: 0.06em; padding: 5px 10px; border-radius: 4px;
  width: 100%; text-align: center;
}
.nv-result .nv-result-tier {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  font-size: 0.78em; letter-spacing: 0.12em; font-weight: 700;
  border: 1px solid currentColor; background: var(--nv-panel);
  padding: 5px 12px; border-radius: 4px; width: 100%; text-align: center;
}
.nv-result .nv-tier-gold { color: var(--nv-tier-gold); }
.nv-result .nv-tier-silver { color: var(--nv-tier-silver); }
.nv-result .nv-tier-bronze { color: var(--nv-tier-bronze); }
/* Par without a tier: information, not a verdict — so it stays in the dim text
   colour and gets no border of its own. */
.nv-result .nv-result-par {
  color: var(--nv-text-dim); font-size: 0.7em; letter-spacing: 0.08em;
}
.nv-result .nv-result-actions { margin-top: 6px; }
/* EXPERIMENT (2026-07-15): !important → maximum real-DOM-chain specificity
   (.nv-result .nv-result-actions .nv-btn = 3 classes). See .nv-mission above. */
.nv-result .nv-result-actions .nv-btn {
  padding: 6px 14px; font-size: 0.8em; letter-spacing: 0.06em; border-radius: 4px; cursor: pointer;
  background: var(--nv-btn-bg); border: 1px solid var(--nv-border-soft); color: var(--nv-text);
}
.nv-result .nv-result-actions .nv-btn:hover { border-color: var(--nv-accent); color: var(--nv-accent); }

/* ── CIPHER debrief (on-demand, inside the result modal) ── */
.nv-result .nv-result-debrief { margin-top: 12px; }
/* 3-class chain to match .nv-result-actions .nv-btn specificity (see note above). */
.nv-result .nv-result-debrief .nv-btn {
  padding: 6px 14px; font-size: 0.8em; letter-spacing: 0.06em; border-radius: 4px; cursor: pointer;
  background: var(--nv-btn-bg); border: 1px solid var(--nv-border-soft); color: var(--nv-text);
}
.nv-result .nv-result-debrief .nv-btn:hover { border-color: var(--nv-accent); color: var(--nv-accent); }
.nv-result .nv-result-debrief .nv-debrief-stream {
  white-space: pre-wrap; font-size: 0.85em; line-height: 1.5; color: var(--nv-text);
  border-left: 2px solid var(--nv-accent); padding-left: 8px; text-align: left;
}
.nv-result .nv-result-debrief .nv-debrief-error { font-size: 0.85em; color: var(--nv-danger); text-align: left; }
.nv-result .nv-result-debrief .nv-debrief-detail { display: block; opacity: 0.6; font-size: 0.9em; margin: 4px 0; }

/* ── Briefing modal (shown before a mission's transmission opens) ── */
/* Dark CRT frame (CRT scheme only); native scheme keeps Obsidian's themed modal. */
.modal.nv-briefing-modal.nv-crt {
  background: var(--nv-pane-bg); border: 1px solid var(--nv-border);
  box-shadow: 0 0 28px rgba(0, 0, 0, 0.55);
}
.nv-briefing-modal .modal-close-button { color: var(--nv-text-dim); }
.nv-briefing-modal .modal-close-button:hover { color: var(--nv-accent); }
.nv-briefing .nv-briefing-title {
  color: var(--nv-accent); font-family: var(--font-monospace); letter-spacing: 0.1em;
  font-weight: 700; margin-bottom: 10px; text-shadow: 0 0 8px var(--nv-accent);
}
.nv-briefing .nv-briefing-body { max-height: 60vh; overflow-y: auto; }
/* The body is Obsidian-rendered markdown (callouts, quotes, the ASCII block)
   that inherits the theme's text/code colors. On the fixed-dark CRT modal under
   a LIGHT theme that renders dark-on-dark → unreadable. Remap the theme vars to
   the CRT palette for the rendered content so it reads as dark-mode. Custom
   props set on this closer ancestor win over Obsidian's :root/body defaults. */
.modal.nv-crt .nv-md-surface {
  --text-normal: var(--nv-text);
  --text-muted: var(--nv-text-dim);
  --text-faint: var(--nv-border-soft);
  --text-accent: var(--nv-accent);
  --background-primary: var(--nv-pane-bg);
  --background-primary-alt: var(--nv-panel);
  --background-secondary: var(--nv-panel);
  --code-background: var(--nv-panel);
  --code-normal: var(--nv-text);
  color: var(--nv-text);
}
/* Obsidian blends callouts with mix-blend-mode: darken under a LIGHT theme.
   Against the fixed-black CRT modal that darkens the whole callout to black
   (darken keeps the darker pixel) — no colour override survives it. Force
   normal blending, then paint the CRT palette: green title/icon via
   --callout-color, dark panel bg, light body — monochrome-green terminal look. */
.modal.nv-crt .nv-md-surface .callout {
  mix-blend-mode: normal;
  --callout-color: 69, 255, 138;
  background-color: var(--nv-panel);
  border: 1px solid var(--nv-border-soft);
}
/* CRT hardening: custom themes (e.g. Minimal derivatives) style markdown/callout
   content with rules MORE SPECIFIC than our CSS-variable remap above — the remap
   alone cannot win. On a fixed-dark container text must be forced per element:
   theme-agnostic means theme-agnostic. (Sibling lesson to the mix-blend-mode fix.) */
.modal.nv-crt .nv-md-surface p,
.modal.nv-crt .nv-md-surface li,
.modal.nv-crt .nv-md-surface em,
.modal.nv-crt .nv-md-surface strong,
.modal.nv-crt .nv-md-surface blockquote,
.modal.nv-crt .nv-md-surface blockquote p,
.modal.nv-crt .nv-md-surface .callout-content,
.modal.nv-crt .nv-md-surface .callout-content p,
.modal.nv-crt .nv-md-surface .callout-content em {
  color: var(--nv-text);
}
.modal.nv-crt .nv-md-surface h1,
.modal.nv-crt .nv-md-surface h2,
.modal.nv-crt .nv-md-surface h3,
.modal.nv-crt .nv-md-surface h4,
.modal.nv-crt .nv-md-surface h5,
.modal.nv-crt .nv-md-surface h6,
.modal.nv-crt .nv-md-surface .callout-title,
.modal.nv-crt .nv-md-surface .callout-title-inner {
  color: var(--nv-accent);
}
.modal.nv-crt .nv-md-surface code {
  color: var(--nv-text);
  background: var(--nv-panel);
}
.nv-briefing .nv-briefing-actions { display: flex; justify-content: center; margin-top: 12px; }
/* EXPERIMENT (2026-07-15): !important → maximum real-DOM-chain specificity
   (.nv-briefing .nv-briefing-actions .nv-btn = 3 classes). See .nv-mission above. */
.nv-briefing .nv-briefing-actions .nv-btn {
  padding: 6px 16px; font-size: 0.85em; letter-spacing: 0.06em; border-radius: 4px; cursor: pointer;
  background: var(--nv-submit-bg); border: 1px solid var(--nv-accent); color: var(--nv-submit-fg);
}
.nv-briefing .nv-btn:hover { box-shadow: 0 0 10px var(--nv-accent); }
/* Obsidian auto-adds a copy button to the ASCII code-block that opens every
   briefing. The briefing is read-only lore — the button is meaningless here. */
/* Obsidian auto-adds a copy button to every code block. Briefings and lore are
   read-only fiction — copying an ASCII header is meaningless, and the button
   floats over the frame. Shared with the reader, hence .nv-md-surface. */
.nv-md-surface .copy-code-button { display: none; }
/* ASCII headers are drawn with box-glyphs and depend on fixed line widths. The
   default markdown code block wraps, which snapped every frame apart in a narrow
   modal (smoke test 2026-08-15, step 3). Scroll instead of wrapping — a broken
   box is unreadable, a scrollbar is not. */
.modal.nv-crt .nv-md-surface pre,
.nv-md-surface pre {
  white-space: pre;
  overflow-x: auto;
}
.nv-md-surface pre code { white-space: pre; word-break: normal; overflow-wrap: normal; }

/* ── UPLINK // CIPHER ─────────────────────────────────────────── */
.nv-uplink { margin-top: 1.5em; border-top: 1px dashed currentColor; padding-top: 0.75em; }
.nv-uplink-context { font-size: 0.8em; opacity: 0.7; margin-bottom: 0.5em; }
.nv-uplink-log { max-height: 40vh; overflow-y: auto; display: flex; flex-direction: column; gap: 0.5em; }
.nv-uplink-line { white-space: pre-wrap; word-break: break-word; }
.nv-uplink-prefix { font-weight: bold; margin-right: 0.5em; opacity: 0.8; }
.nv-uplink-user .nv-uplink-prefix { opacity: 0.6; }
.nv-uplink-error { opacity: 0.9; }
.nv-uplink-detail { font-size: 0.75em; opacity: 0.55; margin-left: 1.5em; }
.nv-uplink-cursor { animation: nv-uplink-blink 1s steps(1) infinite; }
@keyframes nv-uplink-blink { 50% { opacity: 0; } }
.nv-uplink-input-row { display: flex; gap: 0.4em; margin-top: 0.6em; }
/* background/color used to be transparent/currentColor, proxying through to
   Obsidian's own <input> styling — under a light theme that painted a light
   field with barely-readable phosphor-green text. Hard-set the scheme's own
   panel/text colors instead (theme-agnostic really means theme-agnostic).
   EXPERIMENT (2026-07-15): !important → maximum real-DOM-chain specificity
   (.nv-root .nv-nexus .nv-uplink .nv-uplink-input-row .nv-uplink-input =
   5 classes). See .nv-mission above for the full rationale/revert plan. */
.nv-root .nv-nexus .nv-uplink .nv-uplink-input-row .nv-uplink-input {
  flex: 1; min-width: 0; font-family: inherit; padding: 0.3em 0.5em;
  background: var(--nv-panel); border: 1px solid var(--nv-border-soft); color: var(--nv-text);
}
.nv-root .nv-nexus .nv-uplink .nv-uplink-input-row .nv-btn {
  padding: 3px 8px; font-size: 0.75em; letter-spacing: 0.05em; border-radius: 4px; cursor: pointer;
  white-space: nowrap;
  background: var(--nv-btn-bg); border: 1px solid var(--nv-border-soft); color: var(--nv-text);
}
.nv-root .nv-nexus .nv-uplink .nv-uplink-input-row .nv-btn-submit { background: var(--nv-submit-bg); border-color: var(--nv-accent); color: var(--nv-submit-fg); }
.nv-root .nv-nexus .nv-uplink .nv-uplink-input-row .nv-btn-abort:hover { border-color: var(--nv-danger); color: var(--nv-danger); }
.nv-crt .nv-uplink-error .nv-uplink-text { color: var(--nv-danger); }
/* The kit's model row (MODEL_BAR_CSS and THINKING_CONTROL_CSS at the end of this file, pasted verbatim) speaks Obsidian
   variables; the CRT pane has its own palette, and a light theme would paint a light select with pale text on the dark
   pane (same trap as .nv-uplink-input above). In the CRT scheme the row takes the pane's colors; in 'native' the Obsidian
   variables already fit. Selectors are stronger than the kit's, so the pasted constants stay untouched. */
.nv-uplink-model { margin-top: 0.6em; }
/* The hint line under the model row (a warning's reason as text) takes its color from --text-muted: under a light theme that is dark grey on the fixed-dark
   pane. Remap the variable for the whole row, so whatever muted text the kit adds there stays readable. */
.nv-crt .nv-uplink-model { --text-muted: var(--nv-text-dim); }
.nv-crt .nv-uplink .okit-model-bar-label { color: var(--nv-text-dim); }
.nv-crt .nv-uplink .okit-model-bar select { background-color: var(--nv-panel); border: 1px solid var(--nv-border-soft); color: var(--nv-text); font-family: inherit; }   /* background-color only: the shorthand would wipe Obsidian's dropdown arrow */
.nv-crt .nv-uplink .okit-model-bar .clickable-icon { color: var(--nv-accent-dim); }
.nv-crt .nv-uplink .okit-model-bar .okit-thinking-toggle { color: var(--nv-accent); }
.nv-crt .nv-uplink .okit-model-bar .okit-thinking-toggle.is-off { color: var(--nv-text-dim); }
.nv-crt .nv-uplink .okit-model-bar-status { color: var(--nv-text-dim); }
.nv-native .nv-uplink-error .nv-uplink-text { color: var(--text-error); }

/* ── Hub tabs ─────────────────────────────────────────────────── */
/* Wrap instead of overflowing — the house pattern for tab/button rows, same as
   .nv-hud-actions above. Fassung uebernommen aus vault-rag/styles.css
   (.vault-rag-hub-tabs / .vault-rag-hub-tab), 2026-08-15: wrap + shrinkable tabs
   + min-width:0 so a long label ellipsizes instead of forcing the row wider.
   Without it the 5th tab (UPLINK) was simply unreachable in a narrow sidebar. */
.nv-tabs {
  display: flex; flex-wrap: wrap; gap: 4px; margin: 0.5em 0 1em;
  border-bottom: 1px solid var(--nv-border-soft);
}
/* EXPERIMENT (2026-07-15): !important → maximum real-DOM-chain specificity
   (.nv-root .nv-nexus .nv-tabs .nv-tab = 4 classes). 'background: transparent'
   had lost to Obsidian's own <button> background under a light theme (it
   painted a visible light pill) — plain 'transparent' was not immune to the
   cascade fight either. See .nv-mission above for the full rationale/revert
   plan if this specificity bump isn't enough either. */
.nv-root .nv-nexus .nv-tabs .nv-tab {
  background: transparent; border: none; border-bottom: 2px solid transparent;
  color: var(--nv-text-dim); font-family: inherit; font-size: 0.8em; letter-spacing: 0.12em;
  padding: 4px 8px; cursor: pointer; box-shadow: none;
  /* '1 1 auto', NICHT 'flex: 1': die Kurzform waere '1 1 0%' und hoebe das
     flex-wrap: wrap oben wieder auf (UI-STANDARD.md §4). Der Zuwachs gegenueber
     dem CSS-Default '0 1 auto' ist das flex-grow — die Tabs fuellen ihre Zeile. */
  flex: 1 1 auto;
  /* min-width:0 lets a tab shrink below its label width, so the row breaks at a
     tab boundary instead of pushing past the pane edge (vault-rag pattern). */
  min-width: 0;
}
.nv-root .nv-nexus .nv-tabs .nv-tab:hover { color: var(--nv-text); }
.nv-root .nv-nexus .nv-tabs .nv-tab.is-active { color: var(--nv-accent); border-bottom-color: var(--nv-accent); }
/* Vierte Zutat der Umbruch-Norm: nackter Text kann nicht ellipsieren, das Label
   braucht ein eigenes Element (src/HubView.tsx, TabBar). Vier-Klassen-Kette aus
   demselben Grund wie im Block darueber — Obsidians eigene <button>-Regeln.
   'display: block' ist hier NICHT optional, auch wenn UI-STANDARD §4 nur die drei
   overflow-Deklarationen nennt: 'overflow' greift an einem nicht-ersetzten INLINE-Kasten
   gar nicht. Das Kit kommt ohne aus, weil sein '.okit-hub-tab' 'display: flex' ist und
   den Label-Span damit zum (blockifizierten) Flex-Item macht — '.nv-tab' ist hier ein
   gewoehnlicher <button>. Ohne die Zeile waere die Regel ein toter Haken. Auch kein
   'inline-block': das schrumpft auf Inhaltsbreite und ellipsiert deshalb nie. */
.nv-root .nv-nexus .nv-tabs .nv-tab .nv-tab-label {
  display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

/* ── NEXUS home ──────────────────────────────────────────────── */
.nv-nexus-home { display: flex; flex-direction: column; gap: 0.9em; }
.nv-welcome-quote {
  border-left: 2px solid var(--nv-accent); padding: 0.4em 0.8em;
  color: var(--nv-text); font-style: italic; background: var(--nv-panel);
}
.nv-welcome-para { color: var(--nv-text); margin: 0; }
/* The label carries a mission title of any length: Obsidian's button is one line of fixed height, so it spilled over the button
   and the pane in a narrow sidebar. Let it wrap and let the button grow. */
.nv-nexus-home .nv-next-mission {
  text-align: left; justify-content: flex-start; white-space: normal; overflow-wrap: anywhere;
  height: auto; min-height: var(--input-height); max-width: 100%; padding-block: 0.4em; line-height: 1.35;
}
/* CRT paints its own dark pane; Obsidian's button colors would be the theme's (a light button under a light theme). */
.nv-crt .nv-nexus-home .nv-next-mission { background: var(--nv-submit-bg); border: 1px solid var(--nv-accent); color: var(--nv-submit-fg); }
.nv-crt .nv-nexus-home .nv-next-mission:hover { box-shadow: 0 0 8px var(--nv-accent); }

/* ── GUIDE (searchable cheatsheet) ───────────────────────────── */
.nv-guide { display: flex; flex-direction: column; gap: 0.5em; }
/* Hard panel bg instead of transparent — same leak as .nv-uplink-input.
   EXPERIMENT (2026-07-15): !important → maximum real-DOM-chain specificity
   (.nv-root .nv-nexus .nv-guide .nv-guide-search = 4 classes). */
.nv-root .nv-nexus .nv-guide .nv-guide-search {
  background: var(--nv-panel); border: 1px solid var(--nv-border-soft); color: var(--nv-text);
  font-family: inherit; padding: 0.35em 0.6em; width: 100%;
}
.nv-root .nv-nexus .nv-guide .nv-guide-search:focus { border-color: var(--nv-accent); outline: none; }
.nv-guide-empty { color: var(--nv-text-dim); font-style: italic; }
.nv-guide-cat-title { color: var(--nv-accent); letter-spacing: 0.1em; font-size: 0.9em; margin: 0.8em 0 0.2em; }
.nv-guide-group { color: var(--nv-text-dim); font-size: 0.75em; letter-spacing: 0.12em; margin-top: 0.4em; }
.nv-guide-row { display: grid; grid-template-columns: minmax(72px, auto) 1fr; gap: 10px; align-items: baseline; }
.nv-guide-key {
  color: var(--nv-accent); font-weight: 600; background: var(--nv-panel);
  border: 1px solid var(--nv-border-soft); border-radius: 4px; padding: 0 6px;
  justify-self: start; white-space: nowrap;
}
.nv-guide-desc { color: var(--nv-text); }

/* --- Kit: collapsible settings sections (obsidian-kit 0.14.0, COLLAPSIBLE_CSS) --------
   The kit ships CSS as a string and injects nothing itself; consumers paste it.
   Settings stay theme-native — the CRT scheme applies to the plugin pane only. */
.okit-collapsible-header {
  display: flex; align-items: center; gap: var(--size-4-2);
  cursor: pointer; padding: var(--size-4-2) 0;
  font-weight: var(--font-semibold); color: var(--text-normal);
  border-bottom: 1px solid var(--background-modifier-border);
}
.okit-collapsible-header:hover { color: var(--text-accent); }
.okit-collapsible-header:focus-visible {
  outline: 2px solid var(--interactive-accent);
  outline-offset: 2px;
  border-radius: var(--radius-s);
}
.okit-collapsible-chevron { display: inline-flex; color: var(--text-muted); }
.okit-collapsible-body { padding-top: var(--size-4-2); }
.okit-collapsible-body.is-collapsed { display: none; }

/* obsidian-kit buildRequestSection — REQUEST_SECTION_CSS, verbatim (section "Request", .okit-request-*).
   The kit injects no CSS itself; the consumer pastes it. */
.okit-request-warning { color: var(--text-warning); margin: var(--size-4-2) 0; }
.okit-request-note { color: var(--text-muted); font-size: var(--font-ui-small); }
.okit-request-own { border-color: var(--interactive-accent); }
.okit-request-last { font-size: var(--font-ui-smaller); background: var(--background-secondary); padding: var(--size-4-2); border-radius: var(--radius-s); white-space: pre-wrap; }
.okit-request-status { display: flex; gap: var(--size-4-2); align-items: center; margin-top: var(--size-4-2); }
.okit-request-status.is-ok { color: var(--text-success); }
.okit-request-status.is-warning { color: var(--text-warning); }
.okit-request-status.is-error { color: var(--text-error); }
.okit-request-deviation-action { margin-inline-start: var(--size-4-2); }
.okit-request-deviation { color: var(--text-muted); font-size: var(--font-ui-small); padding-left: var(--size-4-6); }

/* obsidian-kit buildEndpointList — vendored, do not hand-edit */
/* Pro-Zeile-Status der Endpunkt-Fallback-Liste: Form trägt die Bedeutung, Farbe sekundär (WCAG 1.4.1). */
.okit-ep-status { display: inline-flex; align-items: center; margin-right: 8px; vertical-align: middle; color: var(--text-muted); }
.okit-ep-status svg { width: 14px; height: 14px; }
.okit-ep-status.is-ok { color: var(--text-success); }
.okit-ep-status.is-error { color: var(--text-error); }
/* Die Zeile „weiteren Endpunkt anlegen“ hat kein Status-Symbol: der leere Platz samt Abstand rückte ihr Feld um 16 px gegen die Zeilen darüber ein (gemessen 1.15.1). */
.okit-ep-row > .setting-item-control > .okit-ep-status:empty { display: none; }
.okit-ep-warn { display: inline-flex; align-items: center; margin-right: 8px; vertical-align: middle; color: var(--text-warning); }
.okit-ep-warn svg { width: 14px; height: 14px; }
/* Drittanbieter-Hinweis (Schlüssel gesetzt): sachlicher Hinweis, keine Fehler-Warnung — bewusst
   gedämpfter als .okit-ep-warn, Bedeutung trägt das Dreieck + der Tooltip, nicht die Farbe. */
.okit-ep-thirdparty { display: inline-flex; align-items: center; margin-right: 8px; vertical-align: middle; color: var(--text-muted); }
.okit-ep-thirdparty svg { width: 14px; height: 14px; }
.okit-ep-secret { color: var(--text-muted); font-size: var(--font-ui-small); margin-right: 8px; }
/* Vorlagen und Verbindungstest stehen in einer Reihe: im schmalen Fenster bricht sie um, statt rechts aus der Karte zu ragen (560 px, 1.15.1). */
.okit-ep-presets > .setting-item-control { flex-wrap: wrap; }
/* Der Zusatzcontainer sitzt im Control der Zeile und erbte dessen text-align: end; die Namen der Zusatzzeilen standen im schmalen Fenster rechtsbündig, versetzt zum Schalter (gemessen in llm-endpoint-manager f0d4a69, Fenster 610 px). */
.okit-ep-extra { flex: 0 0 100%; order: 2; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 4px; text-align: start; }
/* Rolle der Zeile als Text unter den Feldern: „aktiv" / „erreichbar, aber Platz N" / … .
   Erreichbarkeit trägt das Icon (Form), die Rolle dieser Text — keins von beiden über Farbe
   allein (WCAG 1.4.1). Die frühere Auszeichnung saß auf dem Icon-Container und war wirkungslos:
   font-weight greift auf einem SVG nicht.
   flex-basis: 100% erzwingt den Umbruch im ohnehin umbrechenden .setting-item-control.
   stateEl wird VOR warnIcon/thirdPartyIcon angelegt (Erst-Render-Reihenfolge in
   buildEndpointList) — ohne order würden die beiden Icons hinter die volle-Breite-Zeile
   rutschen statt in der Feldreihe zu bleiben. order:1 hält die Rolle visuell zuletzt,
   unabhängig davon, was später noch an controlEl angehängt wird. */
.okit-ep-row > .setting-item-control .okit-ep-state {
  flex: 0 0 100%;
  order: 1;
  font-size: var(--font-ui-smaller);
  color: var(--text-muted);
  margin-top: 2px;
}
/* Kontextlänge des Zeilen-Modells: eigene Zeile unter der Rolle, nur wenn der Server die Zahl nennt. */
.okit-ep-row > .setting-item-control .okit-ep-context {
  flex: 0 0 100%;
  order: 2;
  font-size: var(--font-ui-smaller);
  color: var(--text-muted);
}
.okit-ep-row > .setting-item-control .okit-ep-state.is-active {
  color: var(--text-normal);
  font-weight: var(--font-bold);
}
/* Speicher-/Lösch-Fenster: die gerenderten Zeilen-Indizes sind stale, bis der Re-Render kommt —
   Eingaben und Icon-Buttons (divs, kein disabled) sind solange gesperrt. */
.okit-ep-busy { pointer-events: none; opacity: 0.6; }
/* Endpunkt-Zeile: drei Felder (Adresse · Schlüssel · Modell) brauchen die volle Breite.
   Die Beschriftung steht als eigene Zeile darüber, deshalb ist der Info-Block hier leer und
   darf keinen Platz beanspruchen — sonst quetscht er die Felder (gemeldet 2026-08-04).
   Kindselektor (>), kein Nachkomme: der extraRow-Host sitzt in controlEl, und ein Setting
   darin verlor sonst seine Beschriftung (gemessen 2026-09-25, llm-endpoint-manager). */
.okit-ep-row > .setting-item-info {
  display: none;
}
.okit-ep-row > .setting-item-control {
  flex-wrap: wrap;
  justify-content: flex-start;
  gap: var(--size-4-2);
  width: 100%;
}
.okit-ep-row > .setting-item-control input[type="text"],
.okit-ep-row > .setting-item-control input[type="password"] {
  flex: 1 1 12em;
  min-width: 8em;
}
.okit-ep-row > .setting-item-control input[type="password"] {
  flex-basis: 13em;
  min-width: 13em;
}
/* Modell-Platz, Aktionsknöpfe (nach oben, Papierkorb) und Hinweis-Icons sitzen in einem Block
   (okit-ep-tail, darin okit-ep-actions): die Felder dürfen umbrechen, der Block bleibt zusammen
   und steht beim Umbruch rechtsbündig in Zeile zwei, auch wenn nur der Papierkorb da ist.
   Adresse und Modell-ID sind die Hauptinformation der Zeile: eine abgeschnittene Adresse oder ID
   liest sich wie ein anderer Port oder ein anderes Modell. Deshalb behält die Adresse 12em und
   der Modell-Platz mindestens 12em (Basis 14em, reicht für eine typische ID wie
   qwen/qwen3.8-27b); das Schlüsselfeld bekommt mindestens 13em (rund 170 px bei 13 px Schrift): der
   deutsche Platzhalter „API-Schlüssel (optional)" passt in 10em nicht, der englische lief bei 5em bis
   6em abgeschnitten aus dem Feld; wird die Zeile zu schmal, bricht eher das Feld um, als dass es zuschneidet. Eine längere ID endet mit einer Ellipse, die Auswahlliste zeigt sie voll. */
.okit-ep-row > .setting-item-control > .okit-ep-tail {
  display: flex;
  align-items: center;
  gap: var(--size-4-2);
  flex: 1 1 auto;
  min-width: 0;
  justify-content: flex-end;
}
.okit-ep-row > .setting-item-control > .okit-ep-tail > .okit-ep-actions {
  display: flex;
  align-items: center;
  gap: var(--size-4-1);
  flex: 0 0 auto;
}
.okit-ep-row > .setting-item-control > .okit-ep-tail > .okit-ep-actions > .clickable-icon,
.okit-ep-row > .setting-item-control > .okit-ep-tail > .okit-ep-actions > .okit-ep-warn,
.okit-ep-row > .setting-item-control > .okit-ep-tail > .okit-ep-actions > .okit-ep-thirdparty {
  flex: 0 0 auto;
  margin-right: 0;
}
/* Reservierter Platz für das Modell-Dropdown (Auffüllen der Zeile erst nach dem geladenen
   Promise, siehe buildEndpointList). Selbst ein Flex-Container, damit Dropdown/Freitext + der
   „Modelle abrufen"-Knopf innerhalb genauso mitwachsen wie URL/Schlüssel daneben. */
.okit-ep-row > .setting-item-control .okit-model-slot {
  display: flex;
  align-items: center;
  gap: var(--size-4-1);
  flex: 1 1 14em;
  min-width: 12em;
}
.okit-ep-row > .setting-item-control .okit-model-slot select,
.okit-ep-row > .setting-item-control .okit-model-slot input[type="text"] {
  flex: 1 1 auto;
  min-width: 0;
  text-overflow: ellipsis;
}

/* ── ARCHIVE ─────────────────────────────────────────────────────────────
   Cards mirror .nv-mission (see above) including its three-class specificity:
   the CRT scheme has to win against theme defaults on real ancestor chains. */
.nv-archive { display: flex; flex-direction: column; gap: 14px; }
.nv-archive-group { display: flex; flex-direction: column; gap: 6px; }
/* The group header is a <button> (collapse toggle), so it needs the same reset as
   .nv-tab — Obsidian paints its own pill background otherwise. Three-class chain
   for the same cascade reason as .nv-mission. */
.nv-root .nv-nexus .nv-archive-label {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 2px 0;
  background: transparent;
  border: none;
  box-shadow: none;
  height: auto;
  text-align: left;
  cursor: pointer;
  color: var(--nv-accent);
  font-family: inherit;
  font-size: 0.78em;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.nv-root .nv-nexus .nv-archive-label:hover { color: var(--nv-text); }
.nv-archive-caret { font-size: 0.9em; line-height: 1; }
/* Pushed to the far end: reads as a progress tally, not as part of the title. */
.nv-archive-count {
  margin-left: auto;
  color: var(--nv-text-dim);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0;
}
.nv-root .nv-nexus .nv-card {
  display: flex;
  flex-direction: column;
  /* An unlocked card is a <button>, a locked one a <div> (see HubView ArchiveTab).
     Obsidian centres its buttons' flex items, so on the <button> variant every
     span shrank to its text width and sat centred, while the <div> variant
     stretched and read left — same class, two alignments (smoke test 2026-08-15,
     step 7). text-align alone cannot fix that: the box itself was too narrow.
     Restoring the flex default (stretch) makes both variants full-width, which is
     what text-align: left needs to bite. Cf. .nv-mission above, which sidesteps
     the whole issue by being a grid with explicit align-items. */
  align-items: stretch;
  gap: 3px;
  padding: 8px 10px;
  text-align: left;
  background: var(--nv-panel);
  border: 1px solid var(--nv-border);
  border-radius: 4px;
  cursor: pointer;
  height: auto;
}
.nv-root .nv-nexus .nv-card:hover:not(.is-locked) { border-color: var(--nv-accent); }
.nv-card.is-locked { opacity: 0.58; cursor: not-allowed; }
.nv-root .nv-nexus .nv-card-title {
  color: var(--nv-text);
  font-weight: 600;
  white-space: normal;
  overflow-wrap: anywhere;
}
.nv-card-badge { color: var(--nv-accent); font-size: 0.75em; letter-spacing: 0.06em; }
.nv-card-summary {
  color: var(--nv-text-dim);
  font-size: 0.85em;
  white-space: normal;
  overflow-wrap: anywhere;
}

/* Reader modal — mirrors .nv-briefing above */
/* The reader was built as a twin of BriefingModal but never inherited its frame
   rules, so under the CRT scheme it stayed in the theme's colours while the hub
   behind it was green (smoke test 2026-08-15, step 3). These four rules are the
   briefing's, mirrored — the markdown content itself is handled by the shared
   .nv-md-surface block above. */
.modal.nv-lore-modal.nv-crt {
  background: var(--nv-pane-bg); border: 1px solid var(--nv-border);
  box-shadow: 0 0 28px rgba(0, 0, 0, 0.55);
}
.nv-lore-modal .modal-close-button { color: var(--nv-text-dim); }
.nv-lore-modal .modal-close-button:hover { color: var(--nv-accent); }
.nv-lore-title {
  color: var(--nv-accent);
  font-family: var(--font-monospace);
  font-weight: 700;
  text-shadow: 0 0 8px var(--nv-accent);
  margin-bottom: 10px;
  letter-spacing: 0.04em;
}
/* Cap the height like the briefing: a Codex volume is far longer than a
   transmission and pushed the modal past the viewport. */
.nv-lore .nv-lore-body { color: var(--nv-text); max-height: 60vh; overflow-y: auto; }
.nv-lore-actions { display: flex; justify-content: flex-end; margin-top: 14px; }

/* obsidian-kit buildModelBar — MODEL_BAR_CSS, verbatim (obsidian-kit 0.115.0, .okit-model-bar*). The kit injects no CSS itself; the consumer pastes it. */
.okit-model-bar { position: relative; width: 100%; min-width: 0; container-type: inline-size; container-name: okit-model-bar; }
.okit-model-bar-row { display: flex; flex-wrap: nowrap; align-items: center; gap: var(--size-2-2) var(--size-4-1); min-width: 0; }
.okit-model-bar-label { flex: 0 0 auto; color: var(--text-muted); font-size: var(--font-ui-small); white-space: nowrap; }
.okit-model-bar-select { flex: 1 1 auto; min-width: 6em; max-width: 100%; font-size: var(--font-ui-small); text-overflow: ellipsis; }
.okit-model-bar select:disabled { opacity: 0.6; cursor: not-allowed; }
.okit-model-bar-warn { flex: 0 0 auto; display: inline-flex; color: var(--text-warning); }
.okit-model-bar-warn.is-hidden { display: none; }
.okit-model-bar-warn svg { width: var(--icon-xs); height: var(--icon-xs); }
.okit-model-bar .okit-model-bar-hint { display: flex; align-items: flex-start; gap: var(--size-2-2); margin-top: var(--size-2-2); font-size: var(--font-ui-small); line-height: 1.4; color: var(--text-muted); }
.okit-model-bar .okit-model-bar-hint.is-hidden { display: none; }
.okit-model-bar .okit-model-bar-hint .okit-status-icon { flex: 0 0 auto; display: inline-flex; align-items: center; height: 1.4em; color: var(--text-warning); }
.okit-model-bar .okit-model-bar-hint .okit-status-icon svg { width: var(--icon-xs); height: var(--icon-xs); }
.okit-model-bar .okit-model-bar-hint .okit-status-label { min-width: 0; overflow-wrap: anywhere; }
.okit-model-bar-refresh { flex: 0 0 auto; }
/* Tippfläche auf Mobil (44 px, das Symbol bleibt klein): gemessen 30 × 26 ohne diese Regel. */
.is-mobile button.clickable-icon.okit-model-bar-refresh { min-width: calc(var(--size-4-10) + var(--size-4-1)); min-height: calc(var(--size-4-10) + var(--size-4-1)); display: inline-flex; align-items: center; justify-content: center; }
.okit-model-bar-refresh:disabled { opacity: 0.4; cursor: not-allowed; }
.okit-model-bar-refresh svg { width: var(--icon-xs); height: var(--icon-xs); }
.okit-model-bar-refresh.is-loading svg { animation: okit-model-bar-spin 1s linear infinite; }
@keyframes okit-model-bar-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .okit-model-bar-refresh.is-loading svg { animation: none; } .okit-model-bar-refresh.is-loading { opacity: 0.5; } }
.okit-model-bar .okit-thinking-control { flex: 0 0 auto; }
@container okit-model-bar (width < 340px) { .okit-model-bar .okit-thinking-control select { width: calc(var(--size-2-3) + var(--size-4-6) + 1.2em); min-width: 0; padding-inline: var(--size-2-3) var(--size-4-6); text-overflow: clip; } }
@container okit-model-bar (width < 200px) { .okit-model-bar-row { flex-wrap: wrap; } }
.okit-model-bar-status { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden; white-space: nowrap; }

/* obsidian-kit buildThinkingControl — THINKING_CONTROL_CSS, verbatim (obsidian-kit 0.89.0, .okit-thinking-*). The kit injects no CSS itself; the consumer pastes it. */
.okit-thinking-control { display: inline-flex; align-items: center; }
.okit-thinking-toggle {
  display: inline-flex; align-items: center; gap: var(--size-2-1);
  height: auto; font-size: var(--font-ui-small); white-space: nowrap;
}
.okit-thinking-toggle.is-off { color: var(--text-muted); }
.okit-thinking-toggle:disabled { opacity: 0.4; cursor: not-allowed; }
/* Gesperrt „immer an“ (Option locked): lesbarer als ein gewöhnlich deaktivierter Knopf, denn die Beschriftung trägt die Aussage, aber erkennbar nicht bedienbar (kein Zeiger, kein Hover). */
.okit-thinking-toggle.is-locked:disabled { opacity: 0.85; cursor: default; }
.okit-thinking-toggle svg { width: var(--icon-xs); height: var(--icon-xs); }
.okit-thinking-control select { font-size: var(--font-ui-small); }
/* Das Symbol vor dem Dropdown in der Modellzeile (Option inModelBar): es zeigt den Zustand ein zweites Mal, der Name steht am Dropdown (das Symbol ist aria-hidden). */
.okit-thinking-icon { display: inline-flex; align-items: center; margin-inline-end: var(--size-2-1); color: var(--icon-color); }
.okit-thinking-icon svg { width: var(--icon-xs); height: var(--icon-xs); }

/* STATUS_INDICATOR_CSS (obsidian-kit 0.88.0) */
.okit-status { display: flex; gap: var(--size-2-2); align-items: center; font-size: var(--font-ui-small); color: var(--text-muted); }
.okit-status-icon { display: inline-flex; align-items: center; }
.okit-status-icon svg { width: 14px; height: 14px; }
.okit-status.is-ok .okit-status-icon { color: var(--text-success); }
.okit-status.is-error .okit-status-icon { color: var(--text-error); }
.okit-status.is-warning .okit-status-icon { color: var(--text-warning); }
.okit-status.is-checking .okit-status-icon svg { animation: okit-status-spin 1.2s linear infinite; }
@keyframes okit-status-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .okit-status.is-checking .okit-status-icon svg { animation: none; } }

/* SETTING_BODY_HOST_CSS (obsidian-kit, setting-body-host.ts) */
/* Der Wirt steht in der Kartengruppe wie eine Zeile: seitlicher Abstand und Trennlinie wie bei den Nachbarn. flow-root hält die Abstände der Kinder im Wirt. */
.setting-group .okit-setting-body:not(.setting-item) { display: flow-root; position: relative; padding-inline: var(--setting-items-padding-x); }
.setting-group .okit-setting-body:not(.setting-item):not(:first-child)::before {
  content: ""; position: absolute; top: calc(-1 * var(--border-width)); inset-inline: var(--setting-items-padding-x);
  border-top: var(--setting-items-divider-width) solid var(--setting-items-divider-color);
}
/* Eigene Zeilen im Block stehen schon eingerückt: ihr seitlicher Abstand entfällt, auch in einer Hülle. */
.setting-group .okit-setting-body:not(.setting-item) > * { --setting-items-padding-x: 0px; }
/* Eine Überschrift (setHeading) rückt Obsidian mit eigenem seitlichem Innenabstand ein, nicht über die Variable oben: ohne diese Regel stünde sie doppelt eingerückt (gemessen 318 statt 302 px, llm-endpoint-manager). */
.setting-group .okit-setting-body:not(.setting-item) .setting-item.setting-item-heading { padding-inline: 0; }
/* Anderer Inhalt bekommt oben und unten den Zeilenabstand; steht vorn oder hinten eine eigene Zeile, bringt sie ihn mit. */
.setting-group .okit-setting-body:not(.setting-item) > :first-child:not(.setting-item) { margin-top: var(--setting-items-padding-y); }
.setting-group .okit-setting-body:not(.setting-item) > :last-child:not(.setting-item) { margin-bottom: var(--setting-items-padding-y); }
.setting-group .okit-setting-body:not(.setting-item) > :first-child:not(.setting-item) > .setting-item:first-child { padding-top: 0; }
.setting-group .okit-setting-body:not(.setting-item) > :first-child:not(.setting-item) > .setting-item:first-child::before { content: none; }
.setting-group .okit-setting-body:not(.setting-item) > :last-child:not(.setting-item) > .setting-item:last-child { padding-bottom: 0; }
/* Eine geschlossene Klapp-Sektion (collapsibleSection) am Ende des Wirts: unter ihrer Überschrift steht nichts, die Linie trennte nur Leerraum ab. */
.setting-group .okit-setting-body:not(.setting-item) > .okit-collapsible.is-collapsed:last-child > .okit-collapsible-header { border-bottom: 0; }


/* Einstellungsseite aus Bereichen: Warnzeile unter der Schwelle (Kit: SETTINGS_OVERVIEW_CSS, src/obsidian/settings-overview.ts) */
.okit-overview-warning .okit-status { font-size: var(--font-ui-medium); color: var(--text-normal); }
.okit-overview-jump { cursor: var(--cursor-link); }
.okit-overview-jump:focus-visible { box-shadow: 0 0 0 2px var(--background-modifier-border-focus); border-radius: var(--radius-s); }
.okit-overview-jump .setting-item-control { flex: 0 0 auto; gap: var(--size-4-2); }
.okit-overview-value { color: var(--text-muted); font-size: var(--font-ui-small); max-width: 9em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.okit-overview-chevron { display: flex; color: var(--text-muted); }
.okit-overview-jump .okit-status-label { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden; white-space: nowrap; }
.setting-item.okit-overview-jump { align-items: center; }
.is-phone .modal .setting-item.okit-overview-jump { flex-direction: row; align-items: center; }
.is-phone .modal .setting-item.okit-overview-jump .setting-item-info { flex: 1 1 0; min-width: 0; }
.is-phone .modal .setting-item.okit-overview-jump .setting-item-control { width: auto; justify-content: flex-end; }
`;
