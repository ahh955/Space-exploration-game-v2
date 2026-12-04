// Nusantara Reach II — main.ts (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ from beside this file
// into /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the kit's vendored buildDossier. Run locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: text budget for the dossier, at
// most 4 screenshots of 256 KiB, game/ at most 993 entries / 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listRefusals(out, caps).join('\n'));
  process.exitCode = 1;
}

// Every refusal buildDossier would make, one line each. buildDossier
// stops at its first, so this walk reports them all at once.
function listRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let entries = 0;
  let totalBytes = 0;
  const walk = (path: string) => {
    for (const e of readdirSync(path, { withFileTypes: true })) {
      entries++;
      const full = join(path, e.name);
      if (e.isDirectory()) { walk(full); continue; }
      if (!e.isFile()) { found.push(`dossier: game/${full.slice(gameDir.length + 1)} is not a plain file`); continue; }
      totalBytes += lstatSync(full).size;
    }
  };
  try {
    walk(gameDir);
  } catch {
    found.push('dossier: game/ cannot be read');
  }
  if (entries > (caps.game_max_files ?? Infinity)) {
    found.push(`dossier cap: game/ has ${n(entries)} entries (max ${n(caps.game_max_files ?? 0)})`);
  }
  if (totalBytes > (caps.game_max_bytes ?? Infinity)) {
    found.push(`dossier cap: game/ files total ${n(totalBytes)} bytes (max ${n(caps.game_max_bytes ?? 0)})`);
  }
  try {
    const indexBytes = lstatSync(join(gameDir, 'index.html')).size;
    if (indexBytes > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: game/index.html is ${n(indexBytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
    }
  } catch {
    found.push('dossier: game/index.html is missing');
  }
  try {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: bad name (letters, digits, . _ -, 1-128 chars)`);
      }
      if (lstatSync(join(shotsDir, name)).size > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is over ${n(maxShotBytes)} bytes`);
      }
    }
  } catch {
    found.push('dossier: screenshots/ cannot be read');
  }
  return found.length ? found : ['(no further detail)'];
}
