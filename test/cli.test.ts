// The plugin's commands at the Obsidian CLI, wired through the real `onload` against the kit mock (`runCli` stands in for the
// CLI). The data is invented; missions, guide and lore are the bundled content. What only the real CLI can show is not claimed here.
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('obsidian', async () => await import('./vendor/kit/obsidian-mock'));

import { makeFakeApp, runCli } from './vendor/kit/obsidian-mock';
import NeuroVimPlugin from '../src/main';
import { neurovimCliActions } from '../src/obsidian/cli';
import { registerCliActions } from '../src/vendor/kit-obsidian/cli-actions';
import { validateCliEnvelope, validateCliStatus } from '../src/vendor/kit/cli-contract';
import { getLore, getMission, listLore } from '@neurovim/content';

const MANIFEST = { id: 'neurovim', name: 'NeuroVim', version: '9.9.9' };
const KEY = 'invented-key-0000';
const ENDPOINT = 'http://127.0.0.1:1';

const STORED = {
  total_xp: 70,
  completed_missions: ['M-01'],
  missions: { 'M-01': { best_time_ms: 42000, best_keystrokes: 30, best_ks_per_min: 43, runs: 2, last_run: '2026-01-02' } },
  streak_current: 1,
  streak_last_date: '2026-01-02',
  __settings: { missionFolder: 'drill-room/', llmEndpoints: [{ url: ENDPOINT, model: 'invented-model', apiKey: KEY }] },
};

/** The plugin after its real `onload`, with every way of writing counted. */
async function loaded(stored: unknown = STORED) {
  vi.stubGlobal('window', { setInterval: () => 0, clearInterval: () => {} });
  const app = makeFakeApp();
  app.workspace.onLayoutReady = () => {};
  app.workspace.on = () => ({});
  app.workspace.containerEl = {};
  const plugin = new NeuroVimPlugin(app as never, MANIFEST as never);
  const loose = plugin as unknown as Record<string, unknown>;
  loose.storedData = JSON.parse(JSON.stringify(stored));
  loose.registerEditorExtension = () => {};
  await plugin.onload();
  const saved = vi.spyOn(plugin, 'saveData');
  const writes = (): number =>
    saved.mock.calls.length + app.vault.create.mock.calls.length + app.vault.modify.mock.calls.length
    + app.vault.adapter.write.mock.calls.length + app.vault.adapter.mkdir.mock.calls.length;
  return { app, plugin, writes };
}

type Answer = { ok: boolean; effect?: string; data: any; error?: { code: string; message: string; hint?: string } };

async function call(plugin: unknown, action: string, params: Record<string, string> = {}): Promise<{ raw: string; answer: Answer }> {
  const raw: string = await runCli(plugin as never, `neurovim:${action}`, { format: 'json', ...params });
  const answer = JSON.parse(raw);
  expect(validateCliEnvelope(answer)).toEqual([]);
  return { raw, answer };
}

const LORE = listLore();
const LOCKED = 'LOOT-09';
const OPEN = 'LOOT-01';
const SOLUTION_LINES = getMission('M-02').solution!.split('\n').filter((l) => l.trim().length > 12);

describe('neurovim at the Obsidian CLI', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('registers the status command and the four reading actions, nothing else', async () => {
    const { plugin } = await loaded();
    const handlers = (plugin as unknown as { cliHandlers: Record<string, unknown> }).cliHandlers;
    expect(Object.keys(handlers)).toEqual(['neurovim:status', 'neurovim:missions', 'neurovim:guide', 'neurovim:archive', 'neurovim:lore']);
    const { answer } = await call(plugin, 'status');
    expect(validateCliStatus(answer)).toEqual([]);
    expect(answer.data.actions.every((a: { writes: boolean }) => a.writes === false)).toBe(true);
  });

  it('status shows where the player stands, and no folder, endpoint or key', async () => {
    const { plugin, writes } = await loaded();
    const { raw, answer } = await call(plugin, 'status');
    expect(answer.data.state).toEqual({
      mission_state: 'idle', mission_id: 'none', mission_elapsed_seconds: 0, level: 2, total_xp: 70, streak_current: 1,
      streak_last_date: '2026-01-02', missions_total: 54, missions_unlocked: expect.any(Number), missions_completed: 1,
      cipher_configured: true, record_traces: true, auto_vim: false,
    });
    for (const hidden of [KEY, ENDPOINT, 'invented-model', 'drill-room']) expect(raw).not.toContain(hidden);
    expect(writes()).toBe(0);
  });

  it('status of a running mission names it and tells nothing about its lines', async () => {
    const { plugin } = await loaded();
    const { session } = plugin as unknown as { session: { start(id: string): Promise<void>; deps: { app: unknown } } };
    session.deps.app = { ensureFolder: async () => {}, writeNote: async () => {}, openNote: async () => {} };
    await session.start('M-02');
    const { raw, answer } = await call(plugin, 'status');
    expect(answer.data.state).toMatchObject({ mission_state: 'active', mission_id: 'M-02' });
    expect(Object.keys(answer.data.state).filter((k) => /line|match|progress|keystroke/.test(k))).toEqual([]);
    expect(SOLUTION_LINES.length).toBeGreaterThan(0);
    for (const line of SOLUTION_LINES) expect(raw).not.toContain(line);
  });

  it('missions lists the rows of the hub, with arc= and limit=', async () => {
    const { plugin, writes } = await loaded();
    const { answer } = await call(plugin, 'missions');
    expect(answer).toMatchObject({ ok: true, effect: 'none', data: { arc: 'all', total: 54, completed: 1 } });
    expect(answer.data.missions).toHaveLength(54);
    expect(answer.data.missions[0]).toMatchObject({ id: 'M-01', completed: true, unlocked: true, best: { keystrokes: 30, runs: 2 } });
    const arc = (await call(plugin, 'missions', { arc: 'II', limit: '3' })).answer;
    expect(arc.data.missions).toHaveLength(3);
    expect(arc.data.total).toBeLessThan(54);
    expect(arc.data.missions.every((m: { arc: string }) => m.arc === 'II')).toBe(true);
    expect(writes()).toBe(0);
  });

  it('missions refuses an arc or a limit it does not know', async () => {
    const { plugin } = await loaded();
    expect((await call(plugin, 'missions', { arc: 'III' })).answer.error?.code).toBe('usage');
    expect((await call(plugin, 'missions', { limit: '0' })).answer.error?.code).toBe('usage');
    expect((await call(plugin, 'missions', { limit: 'many' })).answer.error?.code).toBe('usage');
  });

  it('guide filters like the hub field and caps the list', async () => {
    const { plugin, writes } = await loaded();
    const all = (await call(plugin, 'guide')).answer;
    expect(all.data.entries).toHaveLength(50);
    expect(all.data.total).toBeGreaterThan(50);
    const found = (await call(plugin, 'guide', { query: 'insert after cursor' })).answer;
    expect(found.data.total).toBeGreaterThan(0);
    expect(found.data.entries.every((e: { description: string }) => e.description.toLowerCase().includes('insert after cursor'))).toBe(true);
    const one: string = await runCli(plugin as never, 'neurovim:guide', { query: 'insert after cursor' });
    expect(one.split('\n')[0]).toBe('1 entry of the Vim guide matching "insert after cursor".');
    const none = (await call(plugin, 'guide', { query: 'zzzz-nothing' })).answer;
    expect(none).toMatchObject({ ok: true, data: { total: 0, entries: [] } });
    expect(writes()).toBe(0);
  });

  it('archive names locked artifacts without their summary', async () => {
    const { plugin, writes } = await loaded();
    const { raw, answer } = await call(plugin, 'archive');
    const byId = new Map<string, Record<string, unknown>>(answer.data.artifacts.map((a: { id: string }) => [a.id, a]));
    expect(byId.get(OPEN)).toMatchObject({ locked: false, summary: expect.any(String) });
    expect(byId.get(LOCKED)).toMatchObject({ locked: true });
    expect(byId.get(LOCKED)).not.toHaveProperty('summary');
    const summary = LORE.find((l) => l.id === LOCKED)!.summary;
    expect(summary.length).toBeGreaterThan(0);
    expect(raw).not.toContain(summary);
    expect(byId.has('99-THE_RAVEN')).toBe(false);
    expect((await call(plugin, 'archive', { limit: '2' })).answer.data.artifacts).toHaveLength(2);
    expect(writes()).toBe(0);
  });

  it('lore reads an unlocked artifact', async () => {
    const { plugin, writes } = await loaded();
    const { answer } = await call(plugin, 'lore', { id: OPEN });
    expect(answer).toMatchObject({ ok: true, effect: 'none', data: { id: OPEN, kind: 'loot', body: getLore(OPEN).body } });
    expect(writes()).toBe(0);
  });

  it('lore holds the lock and reads nothing outside the archive', async () => {
    const { plugin } = await loaded();
    const locked = await call(plugin, 'lore', { id: LOCKED });
    expect(locked.answer.error).toMatchObject({ code: 'refused', hint: expect.stringContaining('level') });
    const line = getLore(LOCKED).body.split('\n').find((l) => l.trim().length > 20)!;
    expect(locked.raw).not.toContain(line);
    for (const id of ['99-THE_RAVEN', 'REF-EN-Quick_Reference', 'M-02', 'nothing']) {
      expect((await call(plugin, 'lore', { id })).answer.error?.code).toBe('not-found');
    }
    expect((await call(plugin, 'lore')).answer.error?.code).toBe('usage');
  });

  it('answers usage for an unknown parameter and for vault= behind the command', async () => {
    const { plugin } = await loaded();
    for (const action of ['status', 'missions', 'guide', 'archive']) {
      expect((await call(plugin, action, { bogus: '1' })).answer.error?.code).toBe('usage');
      expect((await call(plugin, action, { vault: 'elsewhere' })).answer.error?.code).toBe('usage');
    }
  });

  it('describes its actions without a defect and registers nothing where the app has no CLI', () => {
    const bare = { manifest: MANIFEST };
    const result = registerCliActions(bare as never, neurovimCliActions({} as never), { state: () => ({}) });
    expect(result).toEqual({ available: false, commands: [], defects: [] });
  });

  it('answers as text without format=json', async () => {
    const { plugin } = await loaded();
    const text: string = await runCli(plugin as never, 'neurovim:missions', { limit: '2' });
    expect(text.split('\n')[0]).toMatch(/^54 missions: \d+ unlocked, 1 completed; showing 2/);
    expect(text).toContain('M-01  completed');
  });
});
