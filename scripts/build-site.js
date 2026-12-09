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
copyFileSync('web/favicon.svg', 'site/favicon.svg'); copyFileSync('site-src/logo.png', 'site/logo.png');
copyFileSync('dist/heliora-nexus-extension.zip', 'site/downloads/heliora-nexus-extension.zip');
const zip = readFileSync('site/downloads/heliora-nexus-extension.zip');
const sha = createHash('sha256').update(zip).digest('hex');
const size = (statSync('site/downloads/heliora-nexus-extension.zip').size / 1024).toFixed(0) + ' KB';
const { SIGNALS } = await import('../shared/engine.js');
const bench = JSON.parse(readFileSync('site-src/bench.json', 'utf8')), n = x => Number(x).toLocaleString('en-US');
const vars = { ZIP_SIZE: size, ZIP_SHA: sha, SIGNALS: SIGNALS.length, B_SCANS: n(bench.engineScansPerSec), B_US: bench.engineMicrosPerScan, B_APPENDS: n(bench.ledgerSignedAppendsPerSec), B_VERIFY: n(bench.ledgerVerifyEntriesPerSec), B_CORR: bench.correlationMs, B_CASES: n(bench.correlationCases), B_CAMPAIGNS: n(bench.campaignsFound), B_MACHINE: bench.machine, B_NODE: bench.node.replace(/^v/, '') };
writeFileSync('site/index.html', readFileSync('site-src/index.html', 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in vars)) throw new Error('Unfilled placeholder ' + k); return vars[k]; }));
console.log('Site built: site/  (zip ' + size + ', sha256 ' + sha.slice(0, 12) + '…)');
