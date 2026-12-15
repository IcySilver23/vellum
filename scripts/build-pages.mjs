import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

const basePath = (process.env.EXPO_PUBLIC_BASE_PATH || '/vellum').replace(/\/+$/, '');
const env = {
  ...process.env,
  NODE_ENV: 'production',
  EXPO_PUBLIC_SITE_BUILD: '1',
  EXPO_PUBLIC_SOCIAL_ENABLED: 'false',
  EXPO_PUBLIC_BASE_PATH: basePath || '/vellum',
};

rmSync('dist', { recursive: true, force: true });

const expo = spawnSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['expo', 'export', '--platform', 'web', '--output-dir', 'dist'],
  { stdio: 'inherit', env, shell: process.platform === 'win32' },
);
if (expo.error) throw expo.error;
if (expo.status !== 0) process.exit(expo.status ?? 1);

// Expo exports bundled router icons under dist/assets/node_modules/... . Keep
// that path out of the published site: rename the folder and fix the bundle's
// own URLs. The files and hashes stay the same.
if (existsSync(resolve('dist/assets/node_modules'))) {
  renameSync(resolve('dist/assets/node_modules'), resolve('dist/assets/vendor'));
  const webBundles = resolve('dist/_expo/static/js/web');
  for (const name of readdirSync(webBundles)) {
    if (!name.endsWith('.js')) continue;
    const file = resolve(webBundles, name);
    const source = readFileSync(file, 'utf8');
    if (!source.includes('assets/node_modules/')) continue;
    writeFileSync(file, source.replaceAll('assets/node_modules/', 'assets/vendor/'));
  }
}

// GitHub Pages has no rewrite rule. A deep link such as /<repo>/card/<id>
// gets 404.html; it loads the same SPA, and the router reads the URL.
copyFileSync(resolve('dist/index.html'), resolve('dist/404.html'));
// Without .nojekyll, Pages skips folders whose names start with an underscore.
writeFileSync(resolve('dist/.nojekyll'), '');

console.log(`GitHub Pages build ready in dist/ with base path ${basePath || '/vellum'}`);
