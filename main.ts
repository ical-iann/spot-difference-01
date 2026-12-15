// Twin Lantern Market — make.fun entrypoint (Node 22, standard library only).
//
// The entry is the static game in game/ (index.html plus ES modules, drawn
// entirely with canvas paths: no library, no network, no image assets) and
// the four screenshots in screenshots/. This program hands them in: it copies
// game/ and screenshots/ beside this file into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes
// dossier.json there with the vendored make.fun library, which is the
// summary the judge reads.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Hand it in locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: only text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB, an oversized game/ tree, an over-long path).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Fail early with a plain message when the screenshot set is not the 3–4
// images the bounty asks for, instead of leaving it to the dossier refusal.
const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((name) => !name.startsWith('.'))
  : [];
if (shots.length < 3 || shots.length > caps.screenshots.max) {
  console.error(
    `screenshots/: expected 3-${caps.screenshots.max} images, found ${shots.length}` +
      (shots.length ? ` (${shots.sort().join(', ')})` : ''),
  );
  process.exit(1);
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(
    `Twin Lantern Market: game/, ${shots.length} screenshots and dossier.json written to ${out}`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('dossier refused:', err.message);
  console.error('Fix the file named above, then run main.ts again.');
  process.exitCode = 1;
}
