// NOVA RING — the hand-in program (Node 22, standard library only).
//
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request). This program copies game/ and screenshots/ from
// beside this file to /output and writes /output/dossier.json, the summary
// the judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in
// all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function checkTree(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  const shotsDir = join(here, 'screenshots');
  let entries = 0;
  let bytes = 0;
  const walk = (dir: string, rel: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
        problems.push(`game/${path} is over ${GAME_PATH_MAX_BYTES} bytes long as a path`);
      }
      if (entry.isDirectory()) walk(join(dir, entry.name), path);
      else if (entry.isFile()) bytes += statSync(join(dir, entry.name)).size;
      else problems.push(`game/${path} is not a plain file (no symlinks or special files)`);
    }
  };
  if (!existsSync(gameDir)) problems.push('game/ is missing');
  else walk(gameDir, '');
  if (entries > 993) problems.push(`game/ holds ${entries} entries (max 993)`);
  if (bytes > 50331648) problems.push(`game/ comes to ${bytes} bytes (max 50331648)`);
  const index = join(gameDir, 'index.html');
  if (!existsSync(index)) problems.push('game/index.html is missing');
  else if (statSync(index).size > INDEX_HTML_MAX_BYTES) {
    problems.push(`game/index.html is ${statSync(index).size} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!existsSync(shotsDir)) problems.push('screenshots/ is missing');
  else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > DOSSIER_MAX_IMAGES) problems.push(`screenshots/ holds ${shots.length} files (max ${DOSSIER_MAX_IMAGES})`);
    for (const name of shots) {
      const file = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: bad name`);
      if (statSync(file).size > DOSSIER_MAX_BYTES) problems.push(`screenshots/${name} is over 256 KiB`);
      const head = readFileSync(file).subarray(0, 8);
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return problems;
}

const problems = checkTree();
if (problems.length > 0) {
  fail(`refusing to hand in:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  fail(`no dossier.json written: buildDossier refuses this entry: ${err.message}`);
}

// Report what landed, so a local run shows the entry's shape at a glance.
const dossierBytes = statSync(join(out, 'dossier.json')).size;
const gameFiles = readdirSync(join(out, 'game'), { recursive: true }).filter((n) => typeof n === 'string').length;
const shotFiles = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
console.log(`main.ts: wrote ${out} (game/ ${gameFiles} entries, ${shotFiles.length} screenshots, dossier.json ${dossierBytes} bytes)`);
