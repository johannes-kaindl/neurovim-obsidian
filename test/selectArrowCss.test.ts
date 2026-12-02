import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// Obsidian draws the dropdown arrow as a background image on `.dropdown`. The `background` shorthand wipes it: on the
// iPhone the narrow thinking dropdown of the model row was left as a blank circle with one glyph (measured 2026-12-02).
describe('plugin CSS keeps the dropdown arrow', () => {
  it('no rule that targets a select sets the background shorthand', () => {
    const css = readFileSync('styles.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map((m) => ({ selector: (m[1] ?? '').trim(), body: m[2] ?? '' }))
      .filter((r) => /(^|[\s>+~,])select\b/.test(r.selector));
    expect(rules.length).toBeGreaterThan(0);
    const wiping = rules.filter((r) => r.body.split(';').some((d) => /^\s*background\s*:/.test(d)));
    expect(wiping.map((r) => r.selector)).toEqual([]);
  });
});
