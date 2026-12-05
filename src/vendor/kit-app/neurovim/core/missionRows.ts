// vendored from obsidian-kit@0.129.1, src/apps/neurovim/core/missionRows.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import type { MissionRecord, MissionSummary, PluginData, Tier } from '@neurovim/core';
import { bestTier } from './masteryTier';

/** One mission as the mission list shows it. */
export interface MissionRow {
  mission: MissionSummary;
  unlocked: boolean;
  done: boolean;
  /** Tier of the best run; null when unplayed or without an authored par. */
  tier: Tier;
  /** The player's bests, undefined while unplayed. */
  record: MissionRecord | undefined;
}

/** The mission list joined with the player's data: the hub tab and the CLI read the same rows. */
export function missionRows(missions: MissionSummary[], data: PluginData): MissionRow[] {
  return missions.map((mission) => {
    const record = data.missions[mission.mission_id];
    return {
      mission,
      unlocked: data.unlocked.includes(mission.mission_id),
      done: data.completed_missions.includes(mission.mission_id),
      tier: bestTier(mission, record),
      record,
    };
  });
}
