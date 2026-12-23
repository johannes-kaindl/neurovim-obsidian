// Vendors a pinned snapshot of @neurovim/core + @neurovim/content into
// src/vendor/neurovim/. Run from the monorepo checkout; re-run to re-pin.
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { homedir } from 'node:os';

// Warnung: Wer hier je eine Herkunftszeile auf den vendorten Baum stempelt, muss im selben Zug in apps/neurovim/consumers.json beim
// Konsumenten `neurovim-obsidian` "provenanceHeader": { "lines": 1, "mustMatch": "^// vendored from neurovim-standalone@" } deklarieren.
// Sonst meldet dort `check-consumers` jede Kopie als `violated`. Die Deklaration gilt alles-oder-nichts und erst, wenn der Stempel steht.
const MONO = process.env.NEUROVIM_MONOREPO ?? join(homedir(), 'Projects/jkaindl/apps/neurovim');
const OUT = 'src/vendor/neurovim';

if (!existsSync(join(MONO, 'packages/core/src/index.ts'))) {
  console.error(`Monorepo not found at ${MONO} (set NEUROVIM_MONOREPO).`);
  process.exit(1);
}

// Ensure content is built (generated/*.ts present).
execSync('npm run build:content', { cwd: MONO, stdio: 'inherit' });

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'core'), { recursive: true });
mkdirSync(join(OUT, 'content', 'generated'), { recursive: true });

// core: whole src tree.
cpSync(join(MONO, 'packages/core/src'), join(OUT, 'core'), { recursive: true });

// content: only the runtime surface (top-level modules + generated JSON), NOT raw markdown.
// Copy EVERY top-level .ts, not just index.ts — a hardcoded file list silently drops new
// modules and the snapshot then fails to resolve its own relative imports (caught only by
// typecheck, after the fact).
const contentSrc = join(MONO, 'packages/content/src');
const contentModules = readdirSync(contentSrc).filter((f) => f.endsWith('.ts'));
for (const f of contentModules) cpSync(join(contentSrc, f), join(OUT, 'content', f));
cpSync(join(contentSrc, 'generated'), join(OUT, 'content/generated'), { recursive: true });

const sha = execSync('git rev-parse HEAD', { cwd: MONO }).toString().trim();
const monoPkg = JSON.parse(readFileSync(join(MONO, 'package.json')));
const version = monoPkg.version;
if (!monoPkg.license) { console.error(`Keine license in ${MONO}/package.json.`); process.exit(1); }
writeFileSync(join(OUT, 'VENDOR.json'), JSON.stringify({
  source: 'neurovim-standalone', sha, version,
  vendored: `@neurovim/core (packages/core/src), @neurovim/content (${contentModules.join(', ')} + generated)`,
  note: 'Verbatim snapshot. Never hand-edit. Re-pin via `npm run vendor`.',
  license: monoPkg.license,
}, null, 2) + '\n');

console.log(`Vendored @neurovim/core + content @ ${version} (${sha.slice(0, 7)}).`);
