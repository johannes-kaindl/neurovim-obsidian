import { afterEach, describe, expect, it } from 'vitest';
import { setLang, t } from '../../src/i18n';
import { buildResultView } from '../../src/result/resultView';
import { buildArchive } from '../../src/lore/loreIndex';
import { thinkingStrings } from '../../src/llm/modelBarHost';
import type { RunResult } from '@neurovim/core';

const result: RunResult = {
  mission_id: 'M-01', elapsed_ms: 700, keystrokes: 2, ks_per_min: 171, xp_earned: 15,
  is_new_best_time: false, is_new_best_ks: false, delta_time_ms: 0, delta_keystrokes: 0, delta_ks_per_min: 0,
};

// The language is process-wide state set in `onload`; every test puts it back.
afterEach(() => { setLang('en'); });

describe('the pure layers follow the language', () => {
  it('result rows are labelled in German and in English', () => {
    setLang('de');
    expect(buildResultView(result).rows.map((r) => r.label)).toEqual(['ZEIT', 'TASTENANSCHLÄGE', 'TA/MIN']);
    setLang('en');
    expect(buildResultView(result).rows.map((r) => r.label)).toEqual(['TIME', 'KEYSTROKES', 'KS/MIN']);
  });

  it('archive sections are labelled in the language of the moment, not of the module load', () => {
    const lore = [{ id: 'L1', kind: 'loot' as const, title: 'T', summary: 'S', unlockLevel: 2 }, { id: 'F1', kind: 'fragment' as const, title: 'T', summary: 'S', unlockLevel: null }];
    setLang('de');
    expect(buildArchive(lore, []).map((s) => s.label)).toEqual(['BEUTE — Geborgene Dateien', 'FRAGMENTE — Abgefangenes']);
    setLang('en');
    expect(buildArchive(lore, []).map((s) => s.label)).toEqual(['LOOT — Recovered Files', 'FRAGMENTS — Intercepts']);
  });
});

describe('t()', () => {
  it('fills placeholders and picks the plural key', () => {
    setLang('de');
    expect(t('notice.differ.one', 1)).toBe('>_ 1 Zeile weicht ab — weitermachen');
    expect(t('notice.differ.other', 3)).toBe('>_ 3 Zeilen weichen ab — weitermachen');
    setLang('en');
    expect(t('notice.differ.one', 1)).toBe('>_ 1 line differs — keep going');
    expect(t('notice.differ.other', 3)).toBe('>_ 3 lines differ — keep going');
  });

  it('answers with the key for an unknown key, never with nothing', () => {
    expect(t('no.such.key')).toBe('no.such.key');
  });
});

describe('thinking control texts', () => {
  it('are built when asked, in the language of the moment', () => {
    setLang('de');
    const de = thinkingStrings();
    expect(de.button('high', false)).toBe('Denken: Hoch');
    expect(de.button('off', false)).toBe('Denken: aus');
    expect(de.pickerLabel).toBe('Denkstufe');
    expect(de.level('medium')).toBe('Mittel');
    setLang('en');
    const en = thinkingStrings();
    expect(en.button('high', false)).toBe('Thinking: High');
    expect(en.pickerLabel).toBe('Thinking level');
  });
});
