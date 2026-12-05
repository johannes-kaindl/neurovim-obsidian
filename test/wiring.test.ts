import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { NEUROVIM_CSS } from '../src/vendor/kit-app/neurovim/styles';
import { NEUROVIM_CORE_SHA } from '../src/vendor/kit-app/neurovim';

/** Verdrahtung nach dem Umzug (Welle 42): main.ts ruft die App, styles.css ist die Kopie der Kit-Konstante, und der eigene Abzug des Spielkerns
 *  hat denselben Stand wie der, gegen den die App im Kit gebaut ist (Hälfte im Plugin des Tests „Kit-SHA = Plugin-SHA“; die Hälfte im Kit: tests/apps/neurovim/core-pin.test.ts). */
describe('NeuroVim-Verdrahtung', () => {
  it('styles.css ist Kopf plus NEUROVIM_CSS (npm run styles)', () => {
    const css = readFileSync('styles.css', 'utf8');
    expect(css.slice(css.indexOf('\n') + 1)).toBe(NEUROVIM_CSS);
  });
  it('Kit-SHA = Plugin-SHA: der vendorte Spielkern hat den Stand der App', () => {
    const vendor = JSON.parse(readFileSync('src/vendor/neurovim/VENDOR.json', 'utf8')) as { sha: string; source: string };
    expect(vendor.source).toBe('neurovim-standalone');
    expect(NEUROVIM_CORE_SHA).toBe(vendor.sha);
  });
});
