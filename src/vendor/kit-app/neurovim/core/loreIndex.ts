// vendored from obsidian-kit@0.145.0, src/apps/neurovim/core/loreIndex.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import type { LoreSummary } from '@neurovim/content';
import { t } from './i18n';

/** One artifact as the archive shows it: index data plus the derived lock state. */
export interface ArchiveEntry {
  id: string;
  title: string;
  summary: string;
  locked: boolean;
  /** LOOT only: the level that unlocks it. null for fragments. */
  unlockLevel: number | null;
}

export interface ArchiveSection {
  kind: 'loot' | 'fragment';
  label: string;
  entries: ArchiveEntry[];
  /** Artifacts in this section. */
  total: number;
  /** How many of them are readable. Shown in the header so a collapsed section
   *  still reports progress instead of hiding it. */
  openCount: number;
}

/** Section order is the reading order of the archive. REF is absent on purpose:
 *  the EN quick reference already lives in the GUIDE tab (getManual), and
 *  99-THE_RAVEN is the sandbox source. */
const SECTIONS: { kind: 'loot' | 'fragment' }[] = [
  { kind: 'loot' },
  { kind: 'fragment' },
];

/**
 * Groups lore artifacts and derives their lock state. Only loot gates on `unlocked`
 * (ProgressionEngine.backfillUnlocks writes loot ids there); fragments are always open.
 */
export function buildArchive(items: LoreSummary[], unlocked: string[]): ArchiveSection[] {
  const owned = new Set(unlocked);
  return SECTIONS.map(({ kind }) => {
    const label = t(`archive.${kind}`);
    const entries = items
      .filter((it) => it.kind === kind)
      .map((it) => ({
        id: it.id,
        title: it.title,
        summary: it.summary,
        locked: kind === 'loot' && !owned.has(it.id),
        unlockLevel: it.unlockLevel,
      }));
    return {
      kind,
      label,
      entries,
      total: entries.length,
      openCount: entries.filter((e) => !e.locked).length,
    };
  }).filter((s) => s.entries.length > 0);
}
