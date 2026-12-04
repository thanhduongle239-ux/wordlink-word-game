// WORDLINK — Make.fun harness entry (harness program/v1)
//
// Copies game/ + screenshots/ into /output and writes /output/dossier.json
// with the vendored make.fun library (vendor/makefun-game.ts, copied from the
// kit UNCHANGED). The dossier must be byte-for-byte what buildDossier writes
// — the gate's dossier_matches row compares them — so this program never
// writes a hand-made dossier when the vendor is present: if buildDossier
// refuses, it prints the reason and exits non-zero.
//
// Run with Node 22:  node main.ts
// Output goes to /output (override with MAKEFUN_OUTPUT_DIR, or OUTPUT_DIR).

import { cp, mkdir, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || process.env.OUTPUT_DIR || '/output';

// The scorer's own caps (reference/gate.json, as in the kit's starter
// main.ts): only text_max_bytes shapes the bytes; the others refuse an
// entry the scorer would refuse.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

async function copyDir(src: string, dest: string): Promise<void> {
  await mkdir(dest, { recursive: true });
  await cp(src, dest, { recursive: true });
}

async function listFiles(dir: string, base: string = dir): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await listFiles(p, base)));
    else out.push(path.relative(base, p));
  }
  return out;
}

async function fallbackDossier(): Promise<Record<string, unknown>> {
  const gameDir = path.join(root, 'game');
  const shotsDir = path.join(root, 'screenshots');
  return {
    program: 'harness program/v1',
    title: 'WORDLINK — the category chain game',
    game: { entry: 'game/index.html', files: await listFiles(gameDir) },
    screenshots: existsSync(shotsDir)
      ? (await listFiles(shotsDir)).map((f) => 'screenshots/' + f)
      : [],
    note: 'Local fallback dossier — vendor/makefun-game.ts was not present; use the real harness buildDossier for submission.',
  };
}

async function main(): Promise<void> {
  const gameDir = path.join(root, 'game');
  const shotsDir = path.join(root, 'screenshots');
  await mkdir(outDir, { recursive: true });
  await copyDir(gameDir, path.join(outDir, 'game'));
  if (existsSync(shotsDir)) await copyDir(shotsDir, path.join(outDir, 'screenshots'));

  const vendorPath = path.join(root, 'vendor', 'makefun-game.ts');
  if (!existsSync(vendorPath)) {
    console.warn('[main.ts] vendor/makefun-game.ts not found — wrote fallback dossier.json (local dev only, NOT submittable).');
    const dossier = await fallbackDossier();
    await writeFile(path.join(outDir, 'dossier.json'), JSON.stringify(dossier, null, 2));
    console.log('[main.ts] wrote', path.join(outDir, 'dossier.json'));
    return;
  }

  // The vendor's real signature is buildDossier(dir, caps) -> Uint8Array
  // (canonical JSON bytes). dir is the entry directory just assembled in
  // /output; caps are the scorer's caps above.
  const vendor = (await import(vendorPath)) as {
    buildDossier: (dir: string, caps: unknown) => Uint8Array;
    DossierError: new (message: string) => Error;
  };
  try {
    const bytes = vendor.buildDossier(outDir, caps);
    await writeFile(path.join(outDir, 'dossier.json'), bytes);
    console.log('[main.ts] wrote', path.join(outDir, 'dossier.json'), `(${bytes.length} bytes)`);
  } catch (err) {
    if (err instanceof vendor.DossierError) {
      console.error('[main.ts] dossier refused:', err.message);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
