// main.ts — hand-in program for Nusantara Reach III.
// Copies game/ and screenshots/ to the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22, standard library only. Deterministic: two runs write identical bytes.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyEntryGame(): void {
  const indexHtml = join(repoRoot, 'game', 'index.html');
  if (!existsSync(indexHtml)) throw new Error('copyEntryGame: game/index.html is missing');
  // Clear only the entries inside the output dir, never the dir itself:
  // on the grader /output is a mount point owned by root, and removing it
  // fails with EPERM (exit 1). It starts empty, so this is just a safeguard.
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  // dossier.json is freshly written, so its mode follows the umask;
  // the grader reads /output as another user, so force world-readable.
  chmodSync(join(outDir, 'dossier.json'), 0o644);
}

copyEntryGame();
