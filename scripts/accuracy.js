// URL-only accuracy test:  node scripts/accuracy.js <phishing-urls.txt> <tranco-top-1m.csv> [N]
// The engine sees only the URL here (no page text or forms), so this measures the host/URL signals alone.
import { readFileSync } from 'node:fs';
import { analyze } from '../shared/engine.js';
const [pf, tf, n = "5000", sd = "1337"] = process.argv.slice(2), N = Number(n);
let seed = Number(process.argv[5] || 1337); const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const pick = (a, k) => { const c = [...a]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c.slice(0, k); };
const phish = pick(readFileSync(pf, 'utf8').split('\n').map(s => s.trim()).filter(s => /^https?:\/\//.test(s)), N);
const clean = readFileSync(tf, 'utf8').split('\n').slice(0, 10000).map(l => l.split(',')[1]).filter(Boolean).slice(0, N).map(d => 'https://' + d + '/');
const run = urls => urls.map(u => { try { const r = analyze({ url: u }); return { u, s: r.score, ids: r.evidence.map(e => e.id) }; } catch { return null; } }).filter(Boolean);
const P = run(phish), C = run(clean), rate = (a, f) => (100 * a.filter(f).length / a.length).toFixed(1) + '%';
const tiers = [['any signal', x => x.s > 0], ['elevated (>=35)', x => x.s >= 35], ['critical (>=65)', x => x.s >= 65]];
console.log(`phishing URLs: ${P.length}   top-site URLs: ${C.length}\n`);
console.log('threshold'.padEnd(18), 'detected'.padStart(9), 'false-pos'.padStart(10), 'precision'.padStart(10));
for (const [name, f] of tiers) { const tp = P.filter(f).length, fp = C.filter(f).length; console.log(name.padEnd(18), rate(P, f).padStart(9), rate(C, f).padStart(10), (tp + fp ? (100 * tp / (tp + fp)).toFixed(1) + '%' : 'n/a').padStart(10)); }
const count = (a) => { const m = {}; for (const x of a) for (const i of new Set(x.ids)) m[i] = (m[i] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${v}`).join(', '); };
console.log('\ntop signals on phishing:', count(P)); console.log('top signals on top-sites:', count(C));
console.log('\nfalse positives (elevated+):', C.filter(x => x.s >= 35).slice(0, 8).map(x => x.u + ' ' + x.ids.join('+')).join('\n  ') || 'none');
console.log('\nmissed phishing samples (score 0):'); P.filter(x => x.s === 0).slice(0, 8).forEach(x => console.log('  ' + x.u.slice(0, 90)));
