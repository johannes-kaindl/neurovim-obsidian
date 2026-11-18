// Minimal Obsidian mock for vitest — grows only as tasks need it.
export class Plugin {
  private _data: unknown = null;
  constructor(public app: unknown, public manifest: { id: string }) {}
  async loadData(): Promise<unknown> { return this._data; }
  async saveData(data: unknown): Promise<void> { this._data = data; }
}
/** The language `getLanguage()` returns (default `en`); a test sets it with `setMockLanguage` before `onload`. */
let mockLanguage = 'en';
export function setMockLanguage(lang?: string): void { mockLanguage = lang || 'en'; }
export function getLanguage(): string { return mockLanguage; }
export class Notice { constructor(public message: string) {} }
export class TFile { constructor(public path: string) {} }
export class ItemView {}
// Class-extends-undefined at module load otherwise: src/result/ResultModal.tsx extends it, and
// src/main.ts imports that, so the plugin class is not importable without it.
export class Modal { constructor(public app?: unknown) {} }
export class App {}
export class PluginSettingTab { constructor(_app?: unknown, _plugin?: unknown) {} }
/** Zeichnet Name, Beschreibung und Knoepfe auf, damit Tests belegen koennen, was an einer Zeile haengt. */
export class Setting {
  nameValue = '';
  descValue = '';
  components: Array<{ text?: string; iconName?: string; tooltip?: string; clickCB?: () => void }> = [];
  constructor(_containerEl: unknown) {}
  setName(n: string): this { this.nameValue = n; return this; }
  setDesc(d: string): this { this.descValue = d; return this; }
  addButton(cb: (b: unknown) => void): this {
    const c: { text?: string; clickCB?: () => void; setButtonText(t: string): unknown; onClick(f: () => void): unknown } = {
      setButtonText(t: string) { c.text = t; return c; },
      onClick(f: () => void) { c.clickCB = f; return c; },
    };
    this.components.push(c); cb(c); return this;
  }
  addExtraButton(cb: (b: unknown) => void): this {
    const c: { iconName?: string; tooltip?: string; clickCB?: () => void; setIcon(i: string): unknown; setTooltip(t: string): unknown; onClick(f: () => void): unknown } = {
      setIcon(i: string) { c.iconName = i; return c; },
      setTooltip(t: string) { c.tooltip = t; return c; },
      onClick(f: () => void) { c.clickCB = f; return c; },
    };
    this.components.push(c); cb(c); return this;
  }
}
// Minimal stand-in so src/vendor/kit-obsidian/folder-suggest.ts can be imported at all
// (class-extends-undefined otherwise crashes at module load, before any test even runs) —
// nothing in this repo's tests exercises the suggest dropdown itself.
export abstract class AbstractInputSuggest<T> {
  constructor(protected app: unknown, protected inputEl: unknown) {}
  abstract getSuggestions(query: string): T[] | Promise<T[]>;
  abstract renderSuggestion(value: T, el: unknown): void;
  selectSuggestion(_value: T): void {}
  open(): void {}
  close(): void {}
}
export function normalizePath(p: string): string {
  return p.replace(/\\/g, '/').replace(/\/+/g, '/');
}

// ── Fake MissionApp surface (Task 4) ─────────────────────────
export interface FakeStore { [path: string]: string; }
export function makeFakeMissionApp(store: FakeStore = {}) {
  const opened: string[] = [];
  return {
    store, opened,
    async ensureFolder(_folder: string): Promise<void> { /* no-op in mock */ },
    async writeNote(path: string, body: string): Promise<void> { store[path] = body; },
    async readNote(path: string): Promise<string> {
      if (!(path in store)) throw new Error(`ENOENT ${path}`);
      return store[path];
    },
    async openNote(path: string): Promise<void> { opened.push(path); },
    async noteExists(path: string): Promise<boolean> { return path in store; },
  };
}
