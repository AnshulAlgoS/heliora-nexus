// Builds the static marketing/download site into ./site (deployable as-is on any static host).
import { build } from 'esbuild';
import { mkdirSync, rmSync, copyFileSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
execFileSync(process.execPath, ['scripts/build.js'], { stdio: 'inherit' }); // fresh extension zip
rmSync('site', { recursive: true, force: true });
mkdirSync('site/assets', { recursive: true }); mkdirSync('site/downloads', { recursive: true });
await build({ entryPoints: ['site-src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: 'site/assets/app.js', legalComments: 'none' });
copyFileSync('site-src/style.css', 'site/style.css');
copyFileSync('web/favicon.svg', 'site/favicon.svg');
copyFileSync('dist/heliora-nexus-extension.zip', 'site/downloads/heliora-nexus-extension.zip');
const zip = readFileSync('site/downloads/heliora-nexus-extension.zip');
const sha = createHash('sha256').update(zip).digest('hex');
const size = (statSync('site/downloads/heliora-nexus-extension.zip').size / 1024).toFixed(0) + ' KB';
writeFileSync('site/index.html', readFileSync('site-src/index.html', 'utf8').replace('{{ZIP_SIZE}}', size).replace('{{ZIP_SHA}}', sha));
console.log('Site built: site/  (zip ' + size + ', sha256 ' + sha.slice(0, 12) + '…)');
