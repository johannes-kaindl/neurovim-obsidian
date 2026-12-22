// vendored from obsidian-kit@0.159.6, src/apps/neurovim/core/paths.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import { joinVaultPath } from '../../../kit/vault-path';
import { slugify } from '../../../kit/slug';

/** Filesystem-/vault-safe slug: "M-01" + "The Three Modes" → "M-01-The-Three-Modes".
 *  `transliterate: false` keeps the throwaway note names exactly as before ("Größe" → "Gr-e"). */
export function missionNoteSlug(id: string, title: string): string {
  const clean = (s: string) => slugify(s, { keepCase: true, transliterate: false });
  const base = clean(id);
  const t = clean(title);
  return t ? `${base}-${t}` : base;
}

/** Full vault-relative note path for a mission's throwaway working copy. */
export function missionNotePath(folder: string, id: string, title: string): string {
  return joinVaultPath(folder, `${missionNoteSlug(id, title)}.md`);
}
