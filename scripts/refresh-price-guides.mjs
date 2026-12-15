import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { build } from 'esbuild';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

// Reuse the app's tested parser without a second copy of its rules.
const bundled = await build({
  entryPoints: ['src/domain/pricecharting.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  tsconfig: 'tsconfig.json',
  write: false,
  logLevel: 'silent',
});
const parserUrl = `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`;
const { parsePriceGuide, priceGuideUrl } = await import(parserUrl);

const dataset = JSON.parse(readFileSync('src/datasets/pricecharting-sets.v1.json', 'utf8'));
const guides = Array.isArray(dataset.guides) ? dataset.guides : [];
if (guides.length === 0) {
  throw new Error('The price guide dataset lists no consoles.');
}

const fetchedAt = new Date().toISOString();
const snapshots = [];

for (const guide of guides) {
  const url = priceGuideUrl(guide.slug);
  let response;
  try {
    response = await fetch(url, {
      headers: {
        'user-agent': 'Vellum/0.1 (static price snapshot; one page per set)',
        accept: '*/*',
        'accept-encoding': 'identity',
      },
    });
  } catch {
    throw new Error(`PriceCharting could not be reached for ${guide.setId}.`);
  }
  if (!response.ok) {
    throw new Error(`PriceCharting answered ${response.status} for ${guide.setId}.`);
  }
  const entries = parsePriceGuide(await response.text());
  if (entries.length === 0) {
    throw new Error(`PriceCharting listed no card rows for ${guide.setId}.`);
  }
  snapshots.push({
    setId: guide.setId,
    body: { status: 'ok', entries, fetchedAt, sourceUrl: url },
  });
  console.log(`Read ${entries.length} rows for ${guide.setId}`);
}

const outDir = resolve('public/price-guides');
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
for (const snapshot of snapshots) {
  writeFileSync(
    resolve(outDir, `${snapshot.setId}.json`),
    `${JSON.stringify(snapshot.body, null, 2)}\n`,
  );
}
console.log(`Wrote ${snapshots.length} price guide snapshots to public/price-guides/.`);
