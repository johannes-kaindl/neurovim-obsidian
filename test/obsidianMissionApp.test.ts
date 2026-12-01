import { describe, expect, it } from 'vitest';
import { ObsidianMissionApp } from '../src/ObsidianMissionApp';
import { reservePath } from '../src/vendor/kit-obsidian/path-reservation';

/** A vault whose `create` takes a tick, like Obsidian's: two writers that both saw "no file" would both create (the second silently overwrites). */
function fakeVault() {
  const files = new Map<string, { path: string; body: string }>();
  const calls: string[] = [];
  const vault = {
    getFileByPath: (p: string) => files.get(p) ?? null,
    create: async (p: string, body: string) => {
      calls.push(`create ${p}`);
      await new Promise((r) => setTimeout(r, 5));
      const f = { path: p, body };
      files.set(p, f);
      return f;
    },
    modify: async (f: { path: string; body: string }, body: string) => { calls.push(`modify ${f.path}`); f.body = body; },
  };
  return { app: { vault } as never, files, calls };
}

describe('ObsidianMissionApp.writeNote', () => {
  it('two concurrent writes to a new path: one create, then a modify, the later body wins', async () => {
    const { app, files, calls } = fakeVault();
    const m = new ObsidianMissionApp(app);
    await Promise.all([m.writeNote('Missions/A.md', 'first'), m.writeNote('Missions/A.md', 'second')]);
    expect(calls).toEqual(['create Missions/A.md', 'modify Missions/A.md']);
    expect(files.get('Missions/A.md')?.body).toBe('second');
  });

  it('waits for a reservation held by another writer (obsidian-kit createNote) before it writes', async () => {
    const { app, files, calls } = fakeVault();
    const release = reservePath(app, 'Missions/B.md');
    const m = new ObsidianMissionApp(app);
    const pending = m.writeNote('Missions/B.md', 'mine');
    await new Promise((r) => setTimeout(r, 1));
    expect(calls).toEqual([]);
    files.set('Missions/B.md', { path: 'Missions/B.md', body: 'theirs' });
    release?.();
    await pending;
    expect(calls).toEqual(['modify Missions/B.md']);
    expect(files.get('Missions/B.md')?.body).toBe('mine');
  });
});
