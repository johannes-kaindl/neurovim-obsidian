import { afterEach, describe, expect, it, vi } from 'vitest';
import NeuroVimPlugin from '../src/main';
import { setMockLanguage } from './obsidian-mock';
import { setLang } from '../src/i18n';

/** Ein Stellvertreter, der jeden Aufruf und jeden Zugriff schluckt: dieser Test misst nur, welche
 *  Befehle `onload` registriert, nicht den Rest der Verdrahtung (die deckt der GUI-Smoke). */
function schlucker(): unknown {
  const fn = (): unknown => schlucker();
  return new Proxy(fn, {
    get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : schlucker()),
    apply: () => schlucker(),
  });
}

/** UI-STANDARD §11: Verb plus Gegenstand, Sentence case, kein Plugin-Name; die Ids bleiben,
 *  weil gebundene Hotkeys an ihnen hängen. Die Namen kommen aus den Sprachdateien (`cmd.<id>`);
 *  die Sprache folgt `getLanguage()`, einmal in `onload` gelesen (PROF-OBS-07). */
describe('command names (UI-STANDARD §11, PROF-OBS-07)', () => {
  afterEach(() => { vi.unstubAllGlobals(); setMockLanguage(); setLang('en'); });

  async function registeredCommands(): Promise<Array<[string, string]>> {
    const commands: Array<{ id: string; name: string }> = [];
    const echt = new NeuroVimPlugin(schlucker() as never, { id: 'neurovim' } as never);
    const p = new Proxy(echt, {
      get: (t, k) => {
        if (k === 'addCommand') return (c: { id: string; name: string }) => { commands.push(c); };
        return k in t ? (t as never)[k] : schlucker();
      },
    });
    vi.stubGlobal('window', { setInterval: () => 0, clearInterval: () => {} });
    await p.onload();
    return commands.map((c) => [c.id, c.name]);
  }

  it('registers three commands with stable ids and verb-plus-object names (English Obsidian)', async () => {
    expect(await registeredCommands()).toEqual([
      ['open', 'Open hub'],
      ['submit', 'Submit mission'],
      ['reset', 'Reset mission'],
    ]);
  });

  it('keeps the ids and names the commands in German when Obsidian runs in German', async () => {
    setMockLanguage('de');
    expect(await registeredCommands()).toEqual([
      ['open', 'Hub öffnen'],
      ['submit', 'Mission abgeben'],
      ['reset', 'Mission zurücksetzen'],
    ]);
  });

  it('falls back to English for a language the plugin does not have', async () => {
    setMockLanguage('fr');
    expect((await registeredCommands()).map(([, name]) => name)).toEqual(['Open hub', 'Submit mission', 'Reset mission']);
  });
});
