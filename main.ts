// Slow River Duel: entry program for make.fun.
// Copies game/ and screenshots/ from this repository into the output
// directory, then writes dossier.json with buildDossier from the
// kit's vendor copy. Node 22 standard library only, no network.
// Every path is resolved from this file's own location, never from
// the working directory, so the grader may run it from anywhere.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.length > 0) return fromEnv;
  return '/output';
}

function copyEntryTree(outDir: string): void {
  const gameSrc = join(REPO_ROOT, 'game');
  const shotsSrc = join(REPO_ROOT, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('main.ts: game/ is missing from the repository');
  if (!existsSync(shotsSrc)) throw new Error('main.ts: screenshots/ is missing from the repository');
  mkdirSync(outDir, { recursive: true });
  rmSync(join(outDir, 'game'), { recursive: true, force: true });
  rmSync(join(outDir, 'screenshots'), { recursive: true, force: true });
  rmSync(join(outDir, 'dossier.json'), { force: true });
  cpSync(gameSrc, join(outDir, 'game'), { recursive: true });
  cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });
}

function main(): void {
  const outDir = outputDir();
  copyEntryTree(outDir);
  // The caps below are the bounty's gate caps: text 160 KiB, at most
  // four screenshots of at most 256 KiB each, game/ at most 993
  // entries and 48 MiB, paths at most 1000 bytes. Passing them here
  // makes this program fail exactly where the scorer would.
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
}

main();
