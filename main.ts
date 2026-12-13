// THE NINTH BELL hand-in: copy game/ and screenshots/ from this repository
// to the output directory and write dossier.json with the kit library.
// The output directory itself is never deleted; files land 0644, folders 0755.

import { cpSync, mkdirSync, readdirSync, statSync, chmodSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTreeWithModes(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  chmodSync(targetDir, 0o755);
  const entries = readdirSync(sourceDir).sort();
  for (const entry of entries) {
    const source = join(sourceDir, entry);
    const target = join(targetDir, entry);
    if (statSync(source).isDirectory()) {
      copyTreeWithModes(source, target);
    } else {
      cpSync(source, target);
      chmodSync(target, 0o644);
    }
  }
}

mkdirSync(outputDir, { recursive: true });
copyTreeWithModes(join(repoRoot, 'game'), join(outputDir, 'game'));
copyTreeWithModes(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
chmodSync(join(outputDir, 'dossier.json'), 0o644);
console.log('the-ninth-bell: game/, screenshots/ and dossier.json written to ' + outputDir);
