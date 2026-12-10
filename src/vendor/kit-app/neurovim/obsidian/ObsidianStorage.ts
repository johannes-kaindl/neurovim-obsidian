// vendored from obsidian-kit@0.145.0, src/apps/neurovim/obsidian/ObsidianStorage.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import type { Plugin } from 'obsidian';
import type { StoragePort } from '@neurovim/core';

/** StoragePort over Obsidian's single-blob loadData/saveData (data.json). */
export class ObsidianStorage implements StoragePort {
  constructor(private readonly plugin: Plugin) {}

  async loadData<T>(): Promise<T | null> {
    return ((await this.plugin.loadData()) as T) ?? null;
  }
  async saveData<T>(data: T): Promise<void> {
    await this.plugin.saveData(data);
  }
  keys(): Promise<string[]> {
    return Promise.resolve(['pluginData']);
  }
  async delete(): Promise<void> {
    await this.plugin.saveData(null);
  }
}
