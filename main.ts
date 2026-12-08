/**
 * CHALKLINE entry packager (Node 22+, stdlib only).
 * Copies static game/ and screenshots/ assets to MAKEFUN_OUTPUT_DIR (or /output)
 * and builds deterministic dossier.json via vendor/makefun-game.ts.
 */
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SCORER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function summarizeTreeIssues(dir: string): string[] {
  const issues: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    issues.push('game/ directory is missing');
  } else {
    let count = 0;
    let totalBytes = 0;
    const walk = (rel: string) => {
      const full = rel ? join(gameDir, rel) : gameDir;
      for (const entry of readdirSync(full, { withFileTypes: true })) {
        count++;
        const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
        const st = lstatSync(join(gameDir, nextRel));
        if (st.isSymbolicLink()) issues.push(`symlink forbidden: game/${nextRel}`);
        else if (st.isDirectory()) walk(nextRel);
        else totalBytes += st.size;
      }
    };
    walk('');
    if (count > 993) issues.push(`game/ entry count ${count} exceeds 993`);
    if (totalBytes > 50331648) issues.push(`game/ bytes ${totalBytes} exceeds 50331648`);
    if (!existsSync(join(gameDir, 'index.html'))) issues.push('game/index.html is missing');
  }

  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    issues.push('screenshots/ directory is missing');
  } else {
    const imgs = readdirSync(shotsDir).filter((f) => !f.startsWith('.')).sort();
    if (imgs.length < 3 || imgs.length > 4) {
      issues.push(`screenshots/ expects 3 or 4 images, found ${imgs.length}`);
    }
    for (const img of imgs) {
      const bytes = lstatSync(join(shotsDir, img)).size;
      if (bytes > 262144) issues.push(`screenshots/${img} is ${bytes} bytes (max 262144)`);
    }
  }
  return issues;
}

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  const dossierJson = buildDossier(outputDir, SCORER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossierJson);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const extra = summarizeTreeIssues(outputDir);
  console.error(`CHALKLINE buildDossier failed: ${err.message}`);
  for (const line of extra) console.error(`  - ${line}`);
  process.exitCode = 1;
}
