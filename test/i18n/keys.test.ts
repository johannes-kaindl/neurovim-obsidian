import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { STRINGS } from '../../src/i18n/strings';

// PROF-OBS-07 guards: both languages carry the same keys and placeholders, every key the code asks for exists,
// and no text sink in the plugin's own code carries a literal. The scanners have their own self-tests below:
// a scanner that finds nothing is indistinguishable from one that is broken (REGISTRY, "Ein Wächter braucht Selbsttests").

const SRC = join(__dirname, '..', '..', 'src');

/** `{0}`, `{1}` … in a text, sorted and de-duplicated. */
function placeholders(text: string): string[] {
  return [...new Set([...text.matchAll(/\{(\d+)\}/g)].map((m) => m[1]))].sort();
}

/** Keys present in one dictionary but not in the other (both directions). */
function keyDiff(a: Record<string, string>, b: Record<string, string>): { onlyInA: string[]; onlyInB: string[] } {
  return {
    onlyInA: Object.keys(a).filter((k) => !(k in b)),
    onlyInB: Object.keys(b).filter((k) => !(k in a)),
  };
}

/** The plugin's own source files: everything under src/ except the vendored snapshots and the dictionaries. */
function ownSources(dir = SRC): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === 'vendor' || name === 'i18n' ? [] : ownSources(p);
    return /\.(ts|tsx)$/.test(name) ? [p] : [];
  });
}

/** Static keys of `t('…')` calls and the prefixes of template keys (`t(`a.b.${x}`)`). */
function usedKeys(source: string): { keys: string[]; prefixes: string[] } {
  const keys: string[] = [];
  const prefixes: string[] = [];
  for (const m of source.matchAll(/\bt\(\s*(['"`])([^'"`]+)\1/g)) {
    const raw = m[2];
    const i = raw.indexOf('${');
    if (i === -1) keys.push(raw); else prefixes.push(raw.slice(0, i));
  }
  // A ternary between two literal keys: t(cond ? 'a' : 'b')
  for (const m of source.matchAll(/\bt\([^()]*\?\s*'([\w.]+)'\s*:\s*'([\w.]+)'/g)) keys.push(m[1], m[2]);
  return { keys, prefixes };
}

/** What a text sink may carry literally: the plugin's name, the game character, the default mission folder (a path). */
const LITERAL_OK = /^(NeuroVim|CIPHER|_neurovim\/)$/;

/** Text sinks that receive a literal with letters in it: `text: 'Foo'`, `title="Foo"`, `placeholder: 'Foo'`, JSX text `>Foo<`. */
function literalSinks(source: string): string[] {
  const hits: string[] = [];
  const attr = /\b(text|title|placeholder|aria-label|name|desc|heading|label|setName|setDesc|setText|setTooltip|setPlaceholder|setButtonText)\s*[:=(]\s*\{?\s*(['"`])([^'"`$]*[A-Za-zÄÖÜäöü][^'"`$]*)\2/g;
  for (const m of source.matchAll(attr)) if (!LITERAL_OK.test(m[3])) hits.push(m[0]);
  for (const m of source.matchAll(/>\s*([A-Z][A-Za-z ]{2,}[A-Za-z])\s*<\//g)) if (!LITERAL_OK.test(m[1])) hits.push(m[0]);
  return hits;
}

describe('dictionaries', () => {
  const en: Record<string, string> = STRINGS.en;
  const de: Record<string, string> = STRINGS.de;

  it('English and German carry exactly the same keys', () => {
    expect(keyDiff(en, de)).toEqual({ onlyInA: [], onlyInB: [] });
  });

  it('every key has the same placeholders in both languages', () => {
    const bad = Object.keys(en).filter((k) => placeholders(en[k]).join() !== placeholders(de[k] ?? '').join());
    expect(bad).toEqual([]);
  });

  it('no text is empty', () => {
    const empty = [...Object.entries(en), ...Object.entries(de)].filter(([, v]) => v.trim() === '').map(([k]) => k);
    expect(empty).toEqual([]);
  });

  it('German texts spell umlauts, not transcriptions', () => {
    const transcription = /\b(fuer|ueber|zurueck|pruef\w*|loesch\w*|oeffn\w*|waehl\w*|aender\w*|koennen|muessen|Groesse|Aenderung|Uebertragung|Loesung|Menue)\b/i;
    const bad = Object.entries(de).filter(([, v]) => transcription.test(v));
    expect(bad).toEqual([]);
  });
});

describe('keys used in the code', () => {
  const en = STRINGS.en as Record<string, string>;
  const files = ownSources();

  it('finds the plugin sources (the scan is not empty)', () => {
    expect(files.length).toBeGreaterThan(15);
  });

  it('every static key exists in the dictionary and every template key has a match', () => {
    const missing: string[] = [];
    let seen = 0;
    for (const f of files) {
      const { keys, prefixes } = usedKeys(readFileSync(f, 'utf8'));
      seen += keys.length + prefixes.length;
      for (const k of keys) if (!(k in en)) missing.push(`${relative(SRC, f)}: ${k}`);
      for (const p of prefixes) if (!Object.keys(en).some((k) => k.startsWith(p))) missing.push(`${relative(SRC, f)}: ${p}…`);
    }
    expect(seen).toBeGreaterThan(40);
    expect(missing).toEqual([]);
  });

  it('every dictionary key is used somewhere (no orphaned texts)', () => {
    const all = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    const { keys, prefixes } = usedKeys(all);
    const quoted = new Set([...all.matchAll(/'([a-z]+(?:\.[A-Za-z]+)+)'/g)].map((m) => m[1]));
    const orphans = Object.keys(en).filter((k) => !keys.includes(k) && !prefixes.some((p) => k.startsWith(p)) && !quoted.has(k));
    expect(orphans).toEqual([]);
  });

  it('no text sink in the plugin code carries a literal', () => {
    // `name:` in the CLI binding is the id of a command or a parameter, and the CLI answers in English by contract.
    const cliName = /^obsidian\/cli\.ts: name:/;
    const hits = files.flatMap((f) => literalSinks(readFileSync(f, 'utf8')).map((h) => `${relative(SRC, f)}: ${h}`))
      .filter((h) => !cliName.test(h));
    expect(hits).toEqual([]);
  });
});

describe('the guards find what they are meant to find (self-tests)', () => {
  it('keyDiff reports a key missing on either side', () => {
    expect(keyDiff({ a: '1', b: '2' }, { a: '1', c: '3' })).toEqual({ onlyInA: ['b'], onlyInB: ['c'] });
  });
  it('placeholders reads the indices, ignoring order and repetition', () => {
    expect(placeholders('{1} von {0} und {1}')).toEqual(['0', '1']);
    expect(placeholders('ohne')).toEqual([]);
  });
  it('usedKeys reads static keys, template prefixes and a ternary of two keys', () => {
    const src = "t('a.b'); t(`c.${x}`); t(n === 1 ? 'd.one' : 'd.other', n);";
    const { keys, prefixes } = usedKeys(src);
    expect(keys).toContain('a.b');
    expect(keys).toEqual(expect.arrayContaining(['d.one', 'd.other']));
    expect(prefixes).toEqual(['c.']);
  });
  it('literalSinks catches a literal in an option, an attribute, a setter and JSX text', () => {
    expect(literalSinks("el.createEl('button', { cls: 'x', text: 'Save' });")).toHaveLength(1);
    expect(literalSinks('<input placeholder="search keys" />')).toHaveLength(1);
    expect(literalSinks("new Setting(el).setName('Mission folder')")).toHaveLength(1);
    expect(literalSinks('<button>Submit now</button>')).toHaveLength(1);
  });
  it('literalSinks lets texts through t(), brand names and non-text options', () => {
    expect(literalSinks("el.createEl('button', { cls: 'nv-btn', text: t('a.b') });")).toEqual([]);
    expect(literalSinks("{ name: 'NeuroVim', label: 'CIPHER' }")).toEqual([]);
    expect(literalSinks("text: `${p.missionId} x`")).toEqual([]);
  });
});
