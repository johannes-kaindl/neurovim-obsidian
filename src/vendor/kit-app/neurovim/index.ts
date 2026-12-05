// vendored from obsidian-kit@0.130.0, src/apps/neurovim/index.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
/** NeuroVim als App im Kit (Welle 42, reiner Umzug): der Einstieg `mountNeuroVim(plugin)`. Das Plugin trägt nur noch Manifest, `main.ts` (`extends Plugin`, ruft `mountNeuroVim`), `styles.css` (Kopie von `NEUROVIM_CSS` aus `./styles`, nicht aus diesem Index),
 *  den eigenen Abzug des Spielkerns (`src/vendor/neurovim`, aus neurovim-standalone; `@neurovim/core` und `@neurovim/content` sind nackte Bezeichner, die der Konsument per Alias auflöst), Doku, GUI-Smoke und Aufnahme-Treiber.
 *  Vendort wird `src/apps/neurovim/` über `tools/kit-sync` nach `src/vendor/kit-app/neurovim/`. Kein Export über das Haupt-Barrel.
 *
 *  Die Naht für Treiber und Tests bleibt, wie sie am Plugin war ({@link SEAM}). Muster: vault-crews. */
import type { Plugin } from "obsidian";
import { NeuroVimApp } from "./obsidian/app";

export { NeuroVimApp } from "./obsidian/app";
export { NEUROVIM_STRINGS, NEUROVIM_STRINGS_EN, NEUROVIM_STRINGS_DE } from "./strings";
export { NEUROVIM_CORE_SHA } from "./core/core-pin";

/** Die Namen, unter denen die Verdrahtung am Plugin-Objekt sichtbar bleibt (am Plugin standen sie als Felder und Methoden, auch `private`). Gemessen 2026-12-05 an `scripts/gui-smoke.ts`, `scripts/shots.ts`, `scripts/sequenz.ts`
 *  und `test/` des Plugins (0.21.0). NICHT `settingTab`: Obsidian 1.15.1 setzt es in `addSettingTab` selbst (Nachtrag 03:30). */
export const SEAM = [
  "settings", "llm", "session", "data", "content", "cipherSession", "cipherUplink", "statusBar",
  "saveSettings", "applyMissionFolderVisibility", "llmConfigured", "beginMission", "handleStart", "handleSubmit", "handleAbandon",
  "missionEditorView", "repaint", "restoreVim", "uplink", "persist",
] as const;

/** Das Plugin, wie der Einstellungs-Tab und die Treiber es sehen: ein Obsidian-Plugin mit der Naht. */
export type NeuroVimPlugin = Plugin & Pick<NeuroVimApp, "settings" | "llm" | "saveSettings" | "applyMissionFolderVisibility">;

function exposeSeam(plugin: Plugin, app: NeuroVimApp): void {
  const target = app as unknown as Record<string, unknown>;
  const props: PropertyDescriptorMap = {};
  for (const name of SEAM) {
    props[name] = {
      get: (): unknown => {
        const value = target[name];
        return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(app) : value;
      },
      set: (value: unknown): void => { target[name] = value; },
      configurable: true,
    };
  }
  Object.defineProperties(plugin, props);
}

/** Baut die App und legt die Naht ans Plugin; geladen ist damit noch nichts (die mitgezogenen Tests bauen das Plugin ohne `onload`, wie vorher). Das Entladen der App hängt als ERSTE Abmeldung am Plugin:
 *  Obsidian 1.15.1 ruft die `register`-Rückrufe beim Entladen von hinten (`e.pop()()`, gelesen in `app.js` der 1.15.1), danach `onunload` — so läuft es wie das alte `onunload` nach allen anderen. */
export function attachNeuroVim(plugin: Plugin): NeuroVimApp {
  const app = new NeuroVimApp(plugin);
  plugin.register(() => { app.unload(); });
  exposeSeam(plugin, app);
  return app;
}

/** Aufrufort: `onload`. Rückgabe ist der Ablauf (Zustand) für den Verdrahtungstest. */
export async function mountNeuroVim(plugin: Plugin): Promise<NeuroVimApp> {
  const app = attachNeuroVim(plugin);
  await app.load();
  return app;
}
