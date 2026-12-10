// vendored from obsidian-kit@0.145.0, src/apps/neurovim/obsidian/ObsidianMissionApp.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import { openNote as openInLeaf } from '../../../kit-obsidian/open-note';
import { App, normalizePath } from 'obsidian';
import type { MissionApp } from '../core/MissionSession';
import { t } from '../core/i18n';
import { pathReserved, reservePath } from '../../../kit-obsidian/path-reservation';
import { ensureVaultFolder } from '../../../kit-obsidian/vault-folder';

/** Real MissionApp over the Obsidian vault. Only ever touches the given note paths. */
export class ObsidianMissionApp implements MissionApp {
  constructor(private readonly app: App) {}

  async ensureFolder(folder: string): Promise<void> {
    const made = await ensureVaultFolder(this.app, folder);
    if (!made.ok) throw new Error(made.message);
  }

  /** Upsert on a fixed path (the mission note is keyed by its path), so not obsidian-kit `createNote`, which would number a taken name.
   *  The create branch reserves the path in the kit's shared table: a concurrent `createNote` of another plugin waits instead of being overwritten. */
  async writeNote(path: string, body: string): Promise<void> {
    const p = normalizePath(path);
    const existing = this.app.vault.getFileByPath(p);
    if (existing) { await this.app.vault.modify(existing, body); return; }
    const release = reservePath(this.app, p);
    if (release === null) {
      await pathReserved(this.app, p);
      return this.writeNote(path, body);
    }
    try {
      const now = this.app.vault.getFileByPath(p);
      if (now) await this.app.vault.modify(now, body);
      else await this.app.vault.create(p, body);
    } finally {
      release();
    }
  }

  async readNote(path: string): Promise<string> {
    const f = this.app.vault.getFileByPath(normalizePath(path));
    if (!f) throw new Error(t('error.noteNotFound', path));
    return this.app.vault.read(f);
  }

  async openNote(path: string): Promise<void> {
    const f = this.app.vault.getFileByPath(normalizePath(path));
    if (!f) return;
    const opened = await openInLeaf(this.app, f);
    if (!opened.ok && opened.reason === 'failed') throw new Error(opened.message);
  }

  noteExists(path: string): Promise<boolean> {
    return new Promise((resolve) => resolve(this.app.vault.getFileByPath(normalizePath(path)) !== null));
  }
}
