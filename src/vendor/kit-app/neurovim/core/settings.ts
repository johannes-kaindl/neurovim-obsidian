// vendored from obsidian-kit@0.172.0, src/apps/neurovim/core/settings.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import type { HudPlacement } from './hudPlacement';
import { check, oneOf, validateSettings } from '../../../kit/settings_schema';
import { normalizeVaultDir } from '../../../kit/vault-path';
import { fillMissingRowModels, migrateEndpointList, type EndpointConfig } from '../../../kit/endpoint_config';
import { sanitizeChoice, type EndpointChoice } from '../../../kit/endpoint-source';
import { sanitizeFunctionChoices, type FunctionChoices } from '../../../kit/llm-settings';
import {
  DEFAULT_REQUEST_SETTINGS, foldLegacyThinking, loadRequestSettings,
  type LegacyRequestMigration, type RequestSettings,
} from '../../../kit/sampling-profiles';

export type ColorScheme = 'crt' | 'native';

export interface VimDojoSettings {
  missionFolder: string;
  /** Hides the mission folder in the file explorer (CSS-only — the folder still syncs and
   *  still exists, only the nav row is suppressed). Off by default: a newly installed
   *  plugin should not make a folder disappear without the user asking for it. */
  hideMissionFolder: boolean;
  hudPlacement: HudPlacement;
  colorScheme: ColorScheme;
  autoVim: boolean;
  openPaneOnStartup: boolean;
  /** Ordered fallback list of OpenAI-compatible endpoints — the first reachable one
   *  wins. Each entry carries its own model (and optionally its own API key) — a model
   *  name only means something on the endpoint that reports it in `/v1/models`, so there
   *  is deliberately no global fallback (removed in 0.9.0, see `fillMissingRowModels`). Empty =
   *  feature off. */
  llmEndpoints: EndpointConfig[];
  /** Choice against the LLM Endpoint Manager (endpoint + model). Empty = automatic. Only
   *  relevant while the manager is installed; without it `llmEndpoints` (each with its own
   *  model) is the source. */
  choice: EndpointChoice;
  /** What CIPHER's requests send (sampling values, thinking level): overrides per mode × model
   *  family plus the thinking level. Edited in the "Request" section; the defaults come from
   *  the kit's profile table. */
  request: RequestSettings;
  /** Own model per function (`debrief`). Absent = the debrief asks the chat's model. */
  functions?: FunctionChoices;
  recordTraces: boolean;
  pausedBannerMinutes: number;
  /** Mission timer in the status bar. On by default: an update must not make a display in use disappear (UI-STANDARD §8). */
  showStatusBar: boolean;
  uiCollapsed: Record<string, boolean>;
}

export const DEFAULT_SETTINGS: VimDojoSettings = {
  missionFolder: '_neurovim',
  hideMissionFolder: false,
  hudPlacement: 'auto',
  colorScheme: 'crt',
  autoVim: false,
  openPaneOnStartup: false,
  llmEndpoints: [],
  choice: {},
  request: DEFAULT_REQUEST_SETTINGS,
  recordTraces: true,
  pausedBannerMinutes: 5,
  showStatusBar: true, // = STATUS_BAR_DEFAULT of the kit block (this file stays free of obsidian imports; a test keeps both equal)
  uiCollapsed: {},
};

/** The CIPHER feature is on when at least one endpoint carries its own non-empty model. There is
 *  no global fallback (see the `llmEndpoints` doc comment on why: a model name is meaningless off
 *  the endpoint that reports it). A row without a model does not switch the others off; if that row
 *  is the one that answers, the reply says that its model is missing. */
export function isLlmConfigured(s: Pick<VimDojoSettings, 'llmEndpoints'>): boolean {
  return s.llmEndpoints.some((ep) => (ep.model ?? '').trim() !== '');
}

/** Applies a legacy GLOBAL API key onto every migrated endpoint that doesn't already carry
 *  its own — vim-dojo pre-0.8.0 had one Bearer token shared by every endpoint in the list;
 *  the kit's per-endpoint EndpointConfig has no equivalent global field, so a plain
 *  migrateEndpointList() call would silently drop a configured key on upgrade and every
 *  endpoint would go from authenticated to anonymous without any signal. Pure — no Obsidian
 *  dependency. */
function foldLegacyApiKey(eps: EndpointConfig[], legacyKey: string | undefined): EndpointConfig[] {
  const key = legacyKey?.trim();
  if (!key) return eps;
  return eps.map((cfg) => (cfg.apiKey ? cfg : { ...cfg, apiKey: key }));
}

/** The debrief in `functions`: it may use a model of its own at the chat's endpoint (`functionModelAt`). */
export const FUNCTION_DEBRIEF = 'debrief';

/** CIPHER's request mode in the kit's profile table (see `llm/cipherRequest.ts`). */
const REQUEST_MODE = 'companion';

/** The persisted `request` block is loaded with the kit's `loadRequestSettings(raw, REQUEST_MIGRATIONS)`.
 *  The pre-0.11.0 `llmSuppressThinking` switch is migrated once into `request.thinking.companion`, and only
 *  while nothing is set there explicitly (the rule itself is the kit's `foldLegacyThinking`). */
export const REQUEST_MIGRATIONS: readonly LegacyRequestMigration[] = [
  (raw, request) => { foldLegacyThinking(request, REQUEST_MODE, raw.llmSuppressThinking); },
];

/** The mission folder as stored: no trailing slash (the folder control hands back none), never empty (that would put the notes at the vault root). Older data.json files hold `_neurovim/`. */
export function normalizeMissionFolder(raw: unknown): string {
  const folder = typeof raw === 'string' ? normalizeVaultDir(raw.trim()) : '';
  return folder === '' ? DEFAULT_SETTINGS.missionFolder : folder;
}

/** Merge a raw `data.json` `__settings` blob onto the defaults, migrating both the 0.4.x
 *  single `llmEndpoint` field and the pre-0.8.0 global `llmApiKey` on the way in. Both legacy
 *  fields are destructured out of `rest` — spreading the source wholesale would carry them
 *  onto the merged settings, and persist() writes that object back to data.json verbatim,
 *  re-seeding dead fields on every save. Pure — no Obsidian dependency — so main.ts's onload
 *  can stay a thin wrapper around it and the migration is testable without a plugin mock. */
export function mergeStoredSettings(raw: unknown): VimDojoSettings {
  const { llmEndpoint, llmApiKey, llmModel, llmEndpoints, llmSuppressThinking: _legacySuppress, functions: rawFunctions, ...rest } = (raw ?? {}) as Partial<VimDojoSettings> & {
    llmEndpoint?: string;
    llmApiKey?: string;
    llmModel?: string;
    llmSuppressThinking?: boolean;
    llmEndpoints?: (string | EndpointConfig)[];
  };
  // migrateEndpointList (vendored from the kit) does not guard Array.isArray — a hand-edited or
  // corrupted data.json can put any JSON value under llmEndpoints (e.g. a bare string), and that
  // reaches .map inside migrateEndpointList and throws, taking the whole plugin down with "failed
  // to load plugin" on the next onload. Coerce a non-array value to undefined here, at the
  // untrusted-input boundary, rather than editing the vendored file.
  const safeList = Array.isArray(llmEndpoints) ? llmEndpoints : undefined;
  const migrated = migrateEndpointList(llmEndpoint, safeList);
  const functions = sanitizeFunctionChoices(rawFunctions);
  const merged: VimDojoSettings = {
    ...DEFAULT_SETTINGS,
    ...rest,
    llmEndpoints: fillMissingRowModels(foldLegacyApiKey(migrated, llmApiKey), llmModel),
    choice: sanitizeChoice(rest.choice),
    request: loadRequestSettings(raw, REQUEST_MIGRATIONS).request,
    uiCollapsed: { ...DEFAULT_SETTINGS.uiCollapsed, ...rest.uiCollapsed },
    missionFolder: normalizeMissionFolder(rest.missionFolder),
    ...(functions ? { functions } : {}),
  };
  // Each scalar checks itself (a broken value in data.json resets only itself); keys the plugin does not know stay, so a newer version loses nothing.
  return {
    ...merged,
    ...validateSettings(DEFAULT_SETTINGS, merged, {
      hudPlacement: oneOf(['sidebar', 'box', 'auto']),
      colorScheme: oneOf(['crt', 'native']),
      pausedBannerMinutes: check((v) => typeof v === 'number' && Number.isInteger(v) && v >= 0),
    }),
  };
}
