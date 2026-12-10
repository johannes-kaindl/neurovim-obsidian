// vendored from obsidian-kit@0.145.0, src/apps/neurovim/obsidian/cli.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
// The plugin's actions at the Obsidian CLI (`neurovim:<name>`), under the contract of the kit (`cli-actions`).
// All of them read. Each one translates parameters into the call the hub makes and the result into an answer. The answers are
// English and do not go through the plugin's i18n.
// Left out on purpose: whatever tells a solution for a note the caller can edit (the hint, the line counter of a run), the
// player's own act (submit), the body and summary of a locked artifact, and endpoint addresses and keys.
import { CHEATSHEET, ProgressionEngine, type MissionSummary, type PluginData } from '@neurovim/core';
import { listLore } from '@neurovim/content';
import type { BundledContent } from '../core/BundledContent';
import { filterCheatsheet } from '../core/filterCheatsheet';
import { buildArchive } from '../core/loreIndex';
import { missionRows, type MissionRow } from '../core/missionRows';
import type { MissionSession } from '../core/MissionSession';
import type { VimDojoSettings } from '../core/settings';
import type { CliAction, CliCall } from '../../../kit-obsidian/cli-actions';
import { CliActionError, cliNumberParam, cliStateText, type CliOutcome } from '../../../kit/cli-contract';

/** What the actions read from the running plugin. Every member is read at the time of a call. */
export interface NeuroVimCliDeps {
  content: Pick<BundledContent, 'listMissions' | 'getLore'>;
  session: Pick<MissionSession, 'state' | 'activeMissionId' | 'elapsedMs'>;
  /** The mission list the plugin holds. */
  missions: () => MissionSummary[];
  data: () => PluginData;
  settings: () => VimDojoSettings;
  llmConfigured: () => boolean;
}

/** What `neurovim:status` shows: where the player stands and three switches. No line counter of a running mission (it would tell
 *  whether an edited line matches the solution), no folder, no endpoint. */
export function cliState(deps: NeuroVimCliDeps): Record<string, unknown> {
  const data = deps.data();
  const settings = deps.settings();
  const rows = missionRows(deps.missions(), data);
  return {
    mission_state: deps.session.state,
    mission_id: deps.session.activeMissionId ?? 'none',
    mission_elapsed_seconds: Math.floor(deps.session.elapsedMs() / 1000),
    level: ProgressionEngine.getLevelForXp(data.total_xp),
    total_xp: data.total_xp,
    streak_current: data.streak_current,
    streak_last_date: cliStateText(String(data.streak_last_date || 'never')),
    missions_total: rows.length,
    missions_unlocked: rows.filter((r) => r.unlocked).length,
    missions_completed: rows.filter((r) => r.done).length,
    cipher_configured: deps.llmConfigured(),
    record_traces: settings.recordTraces,
    auto_vim: settings.autoVim,
  };
}

const limitOf = (call: CliCall, fallback: number): number =>
  cliNumberParam(call.values, 'limit', { fallback, min: 1, max: 1000, whole: true });

const shownOf = (shown: number, total: number): string =>
  shown < total ? `; showing ${shown} (raise it with limit=)` : '';

function missionData(row: MissionRow): Record<string, unknown> {
  const { mission, record } = row;
  return {
    id: mission.mission_id,
    title: mission.title,
    arc: mission.arc,
    unlocked: row.unlocked,
    completed: row.done,
    xp_reward: mission.xp_reward,
    tier: row.tier,
    best: record
      ? {
          time_ms: record.best_time_ms, keystrokes: record.best_keystrokes,
          keystrokes_per_minute: record.best_ks_per_min, runs: record.runs, last_run: record.last_run,
        }
      : null,
  };
}

async function listMissions(deps: NeuroVimCliDeps, call: CliCall): Promise<CliOutcome> {
  const arc = call.values.arc;
  if (arc !== undefined && arc !== 'I' && arc !== 'II') {
    throw new CliActionError('usage', `arc is I or II, got "${cliStateText(arc).slice(0, 40)}"`);
  }
  const limit = limitOf(call, 100);
  const rows = missionRows(await deps.content.listMissions(arc), deps.data());
  const shown = rows.slice(0, limit);
  const done = rows.filter((r) => r.done).length;
  const open = rows.filter((r) => r.unlocked).length;
  return {
    summary: `${rows.length} missions${arc ? ` in arc ${arc}` : ''}: ${open} unlocked, ${done} completed${shownOf(shown.length, rows.length)}.`,
    details: shown.map((r) => {
      const state = r.done ? 'completed' : r.unlocked ? 'unlocked' : 'locked';
      return `${r.mission.mission_id}  ${state}  ${r.mission.title}${r.tier ? ` (${r.tier})` : ''}`;
    }),
    effect: 'none',
    data: { arc: arc ?? 'all', total: rows.length, unlocked: open, completed: done, missions: shown.map(missionData) },
  };
}

function searchGuide(call: CliCall): CliOutcome {
  const query = call.values.query ?? '';
  const limit = limitOf(call, 50);
  const entries = filterCheatsheet(CHEATSHEET, query).flatMap((category) =>
    category.groups.flatMap((group) =>
      group.keys.map((k) => ({ category: category.label, group: group.label, key: k.key, description: k.description })),
    ),
  );
  const shown = entries.slice(0, limit);
  const asked = query.trim() ? ` matching "${cliStateText(query.trim())}"` : '';
  return {
    summary: `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} of the Vim guide${asked}${shownOf(shown.length, entries.length)}.`,
    details: shown.map((e) => `${e.key}  ${e.description} [${e.category} / ${e.group}]`),
    effect: 'none',
    data: { query: query.trim(), total: entries.length, entries: shown },
  };
}

/** The archive as the hub tab derives it, flat: which artifacts there are and which of them are locked. */
function artifacts(data: PluginData) {
  return buildArchive(listLore(), data.unlocked).flatMap((section) =>
    section.entries.map((entry) => ({ kind: section.kind, ...entry })),
  );
}

function listArchive(deps: NeuroVimCliDeps, call: CliCall): CliOutcome {
  const limit = limitOf(call, 100);
  const all = artifacts(deps.data());
  const shown = all.slice(0, limit);
  const open = all.filter((a) => !a.locked).length;
  return {
    summary: `${all.length} artifacts in the archive, ${open} readable${shownOf(shown.length, all.length)}.`,
    details: shown.map((a) => `${a.id}  ${a.locked ? `locked (level ${a.unlockLevel ?? '?'})` : 'readable'}  ${a.title}`),
    effect: 'none',
    data: {
      total: all.length,
      readable: open,
      artifacts: shown.map((a) => ({
        id: a.id, kind: a.kind, title: a.title, locked: a.locked, unlock_level: a.unlockLevel,
        // A locked card shows its title and level, not what it says.
        ...(a.locked ? {} : { summary: a.summary }),
      })),
    },
  };
}

async function readArtifact(deps: NeuroVimCliDeps, call: CliCall): Promise<CliOutcome> {
  const id = call.values.id ?? '';
  const found = artifacts(deps.data()).find((a) => a.id === id);
  if (!found) {
    throw new CliActionError('not-found', `no artifact "${cliStateText(id).slice(0, 80)}" in the archive`, 'neurovim:archive lists the ids.');
  }
  // The hub opens only unlocked cards; the CLI holds the same line before anything of the artifact is read.
  if (found.locked) {
    throw new CliActionError('refused', `artifact ${found.id} is locked`, `It unlocks at level ${found.unlockLevel ?? '?'}.`);
  }
  const { body } = await deps.content.getLore(found.id);
  return {
    summary: `${found.id}: ${found.title}`,
    details: body.split('\n'),
    effect: 'none',
    data: { id: found.id, kind: found.kind, title: found.title, body },
  };
}

const LIMIT = (fallback: number) => ({ name: 'limit', value: '<number>', description: `How many entries to list (default ${fallback}).` });

export function neurovimCliActions(deps: NeuroVimCliDeps): CliAction[] {
  return [
    {
      name: 'missions',
      description: 'List the missions with their state (locked, unlocked, completed), XP reward and your bests.',
      writes: false,
      params: [{ name: 'arc', value: '<I|II>', description: 'Only the missions of this arc.' }, LIMIT(100)],
      run: (call) => listMissions(deps, call),
    },
    {
      name: 'guide',
      description: 'Search the Vim guide of the hub by key or description; without query= every entry.',
      writes: false,
      params: [{ name: 'query', value: '<text>', description: 'Text to look for in a key or its description.' }, LIMIT(50)],
      run: (call) => searchGuide(call),
    },
    {
      name: 'archive',
      description: 'List the lore artifacts of the archive and which of them are still locked.',
      writes: false,
      params: [LIMIT(100)],
      run: (call) => listArchive(deps, call),
    },
    {
      name: 'lore',
      description: 'Read one unlocked lore artifact; a locked one is refused.',
      writes: false,
      params: [{ name: 'id', value: '<artifact-id>', description: 'Id of the artifact, as neurovim:archive lists it.', required: true }],
      run: (call) => readArtifact(deps, call),
    },
  ];
}
