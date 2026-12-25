// Update-Zusage: ein Klartext-Schlüssel aus einer alten data.json wandert nach dem Laden in den Schlüsselbund, ohne dass jemand die Verbindung benutzt.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NeuroVimApp } from '../src/vendor/kit-app/neurovim/obsidian/app';
import { mergeStoredSettings } from '../src/vendor/kit-app/neurovim/core/settings';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('Token-Migration beim Laden', () => {
  it('alte data.json mit Klartext-Schlüssel: Schlüsselbund hält ihn, data.json nicht mehr', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    const secrets = new Map<string, string>();
    const ready: (() => void)[] = [];
    const app = {
      workspace: { onLayoutReady: (fn: () => void) => void ready.push(fn), containerEl: {} },
      secretStorage: { getSecret: (id: string) => secrets.get(id) ?? null, setSecret: (id: string, v: string) => void secrets.set(id, v), listSecrets: () => [...secrets.keys()] },
    };
    let saved: unknown;
    const plugin = { app, manifest: { id: 'neurovim' }, loadData: () => Promise.resolve(null), saveData: (d: unknown) => { saved = d; return Promise.resolve(); } };
    const nv = new NeuroVimApp(plugin as never) as unknown as { settings: ReturnType<typeof mergeStoredSettings>; data: unknown };
    nv.settings = mergeStoredSettings({ llmEndpoints: [{ id: 'eins', name: 'a', url: 'https://llm.example.org/v1', apiKey: 'platzhalter-klartext' }] });
    // Der Spielstand ist geladen: vorher sichert das Plugin nichts (ab obsidian-kit 0.171.0), sonst stünden nur die Einstellungen in data.json.
    nv.data = { total_xp: 777 };
    ready.forEach((fn) => fn());
    await vi.advanceTimersByTimeAsync(10_000);
    expect([...secrets.values()]).toContain('platzhalter-klartext');
    expect(nv.settings.llmEndpoints.map((e) => e.apiKey ?? '')).toEqual(['']);
    expect(saved).toMatchObject({ total_xp: 777 });
    expect(JSON.stringify(saved)).not.toContain('platzhalter-klartext');
  });
});
