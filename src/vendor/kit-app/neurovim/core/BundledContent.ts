// vendored from obsidian-kit@0.130.0, src/apps/neurovim/core/BundledContent.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import { listMissions, getMission, getLore } from '@neurovim/content';
import type { ContentPort, MissionSummary, MissionDoc, LoreDoc } from '@neurovim/core';

/** ContentPort backed by the vendored, bundled @neurovim/content (NOT the vault). */
export class BundledContent implements ContentPort {
  async listMissions(arc?: 'I' | 'II'): Promise<MissionSummary[]> {
    return listMissions(arc);
  }
  async getMission(id: string): Promise<MissionDoc> {
    return getMission(id);
  }
  async getLore(id: string): Promise<LoreDoc> {
    return getLore(id);
  }
}
