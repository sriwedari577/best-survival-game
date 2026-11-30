// Embervale hand-in: copies game/ and screenshots/ beside this file to
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, as the kit's
// starter does. Caps match the gate: 160 KiB of dossier text, at most
// 4 screenshots of 256 KiB, game/ within 993 entries and 48 MiB.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  console.error(dossierRefusalHint(err, caps));
  process.exitCode = 1;
}

/** One readable line for a local run when buildDossier refuses the entry. */
function dossierRefusalHint(err, caps) {
  const reason = err instanceof Error ? err.message : String(err);
  return [
    `main.ts: no dossier.json written: ${reason}`,
    `caps: text ${caps.text_max_bytes} bytes, screenshots max ${caps.screenshots.max} x ${caps.screenshots.max_bytes} bytes (library caps ${DOSSIER_MAX_IMAGES} / ${DOSSIER_MAX_BYTES}), game ${caps.game_max_files} files / ${caps.game_max_bytes} bytes, paths ${caps.game_path_max_bytes} bytes`,
    'Check screenshots/ sizes and game/ file count, then re-run.',
  ].join('\n');
}
