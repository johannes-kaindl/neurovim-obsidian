import { afterEach, describe, expect, it } from 'vitest';
import { App } from 'obsidian';
import { NeuroVimSettingTab } from '../../src/SettingsTab';
import { DEFAULT_SETTINGS } from '../../src/settings';
import { setLang } from '../../src/i18n';

type Item = { name?: string; desc?: string; heading?: string; items?: Item[]; control?: { options?: Record<string, string> } };

function definitions(): Item[] {
  const plugin = { settings: { ...DEFAULT_SETTINGS }, saveSettings: async () => undefined, applyMissionFolderVisibility: () => undefined };
  return new NeuroVimSettingTab(new App() as never, plugin as never).getSettingDefinitions() as unknown as Item[];
}

afterEach(() => { setLang('en'); });

describe('settings tab in two languages', () => {
  it('names the groups and rows in English by default', () => {
    const groups = definitions().filter((d) => d.heading);
    expect(groups.map((g) => g.heading)).toEqual(['Missions', 'Appearance', 'CIPHER uplink (experimental)']);
    expect(groups[0].items?.[0].name).toBe('Mission folder');
    expect(groups[1].items?.[0].control?.options?.sidebar).toBe('Sidebar only');
    expect(groups[1].items?.[2].name).toBe('Status bar');
  });

  it('names them in German when the language is German, including the kit status bar row', () => {
    setLang('de');
    const groups = definitions().filter((d) => d.heading);
    expect(groups.map((g) => g.heading)).toEqual(['Missionen', 'Darstellung', 'CIPHER-Uplink (experimentell)']);
    expect(groups[0].items?.[0].name).toBe('Missionsordner');
    expect(groups[1].items?.[0].control?.options?.sidebar).toBe('Nur Seitenleiste');
    expect(groups[1].items?.[2].name).toBe('Statusleiste');
  });

  it('every row of every group carries a name and a description in German', () => {
    setLang('de');
    const rows = definitions().filter((d) => d.heading).flatMap((g) => g.items ?? []);
    expect(rows.length).toBeGreaterThanOrEqual(11);
    expect(rows.filter((r) => !r.name || !r.desc)).toEqual([]);
  });
});
