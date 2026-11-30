// Hands in Lantern Dojo: copies game/ and screenshots/ next to this file into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json with the kit's buildDossier.
// Node 22 standard library only; every path is found from this file's own location, never the working directory.

import { mkdirSync, readdirSync, copyFileSync, writeFileSync, lstatSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output'; // the grader's writable output; env override for local runs

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

// Copy a directory tree file by file in sorted order (plain files and folders only).
function copyTree(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let count = 0;
  const names = readdirSync(from).sort();
  for (const name of names) {
    const src = join(from, name);
    const dst = join(to, name);
    const info = lstatSync(src);
    if (info.isSymbolicLink()) throw new Error(`refusing symlink ${src}`);
    if (info.isDirectory()) count += copyTree(src, dst);
    else if (info.isFile()) { copyFileSync(src, dst); count++; }
  }
  return count;
}

const gameFiles = copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
const shotFiles = copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
const dossier = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`Lantern Dojo: ${gameFiles} game files, ${shotFiles} screenshots, dossier ${dossier.length} bytes -> ${outputDir}`);
