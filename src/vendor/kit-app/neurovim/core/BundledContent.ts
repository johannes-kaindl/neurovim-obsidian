// vendored from obsidian-kit@0.145.0, src/apps/neurovim/core/BundledContent.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import { listMissions, getMission, getLore } from '@neurovim/content';
import type { ContentPort, MissionSummary, MissionDoc, LoreDoc } from '@neurovim/core';

/** ContentPort backed by the vendored, bundled @neurovim/content (NOT the vault).
 *  The port is asynchronous, the bundle is not: `new Promise` turns a throw (unknown id) into a rejected promise. */
export class BundledContent implements ContentPort {
  listMissions(arc?: 'I' | 'II'): Promise<MissionSummary[]> {
    return new Promise((resolve) => resolve(listMissions(arc)));
  }
  getMission(id: string): Promise<MissionDoc> {
    return new Promise((resolve) => resolve(getMission(id)));
  }
  getLore(id: string): Promise<LoreDoc> {
    return new Promise((resolve) => resolve(getLore(id)));
  }
}
