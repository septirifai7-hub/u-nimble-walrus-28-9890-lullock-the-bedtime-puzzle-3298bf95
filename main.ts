// Lullock — the hand-in program (Node 22, standard library only).
//
// The game is this repository's game/ folder: plain static files that a
// desktop browser opens offline (game/index.html and its ES modules, no
// library and no network request). This program copies game/ and
// screenshots/ from beside this file into the output directory and writes
// output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// The grader runs this in a read-only checkout, so nothing is ever written
// beside the script: every output goes to $MAKEFUN_OUTPUT_DIR when it is
// set, and to /output otherwise. Locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes;
// the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB
// of game files in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyFresh(from: string, to: string): void {
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyFresh(join(repoRoot, 'game'), join(outDir, 'game'));
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyFresh(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(outDir, caps, err));
  process.exitCode = 1;
}

console.log(`Lullock handed in: game/ + screenshots/ + dossier.json in ${outDir}`);

// ---- refusal report: every reason buildDossier would refuse, in one go ----
// buildDossier stops at the first refusal it meets; this walks the same
// ground (directory listings and each screenshot's first bytes only) and
// lists all of them, so a local run shows everything to fix at once.

interface FoundFile {
  path: string;
  bytes: number;
}

function walkTree(root: string, rel: string, files: FoundFile[], dirs: string[], problems: string[]): number {
  let entries = 0;
  let listing;
  try {
    listing = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
  } catch {
    problems.push(`dossier: game/${rel === '' ? '' : `${rel}/`} cannot be read`);
    return 0;
  }
  for (const entry of listing) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    entries++;
    if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) {
      problems.push(`dossier cap: game/${path} is a path of ${Buffer.byteLength(path)} bytes (max 1000)`);
    }
    const full = join(root, path);
    const st = lstatSync(full);
    if (st.isDirectory()) {
      dirs.push(path);
      entries += walkTree(root, path, files, dirs, problems);
    } else if (st.isFile()) {
      files.push({ path, bytes: st.size });
    } else {
      problems.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
    }
  }
  return entries;
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const problems: string[] = [];
  const files: FoundFile[] = [];
  const dirs: string[] = [];
  const gameRoot = join(dir, 'game');
  let gameIsDir = false;
  try {
    gameIsDir = lstatSync(gameRoot).isDirectory();
  } catch {
    gameIsDir = false;
  }
  if (!gameIsDir) {
    problems.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    const entries = walkTree(gameRoot, '', files, dirs, problems);
    if (entries > (caps.game_max_files ?? 993)) {
      problems.push(`dossier cap: game/ has ${entries} files and directories (max ${caps.game_max_files})`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > (caps.game_max_bytes ?? 50331648)) {
      problems.push(`dossier cap: game/'s files come to ${total} bytes (max ${caps.game_max_bytes})`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (!index) problems.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: game/index.html is ${index.bytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }

  const shotsRoot = join(dir, 'screenshots');
  let shotsIsDir = false;
  try {
    shotsIsDir = lstatSync(shotsRoot).isDirectory();
  } catch {
    shotsIsDir = false;
  }
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!shotsIsDir) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsRoot, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const full = join(shotsRoot, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const st = lstatSync(full);
      if (st.size > maxShotBytes) problems.push(`dossier cap: screenshots/${name} is ${st.size} bytes (max ${maxShotBytes})`);
      const head = Buffer.alloc(8);
      readFirstBytes(full, head);
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }

  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length} ${problems.length === 1 ? 'reason' : 'reasons'}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

// Read a file's first 8 bytes synchronously, closing the descriptor.
function readFirstBytes(path: string, head: Buffer): void {
  const fd = openSync(path, 'r');
  try {
    readSync(fd, head, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
}
