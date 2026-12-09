import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze, verdictCore } from '../shared/engine.js';
import { digest } from './store.js';
const ENGINE_FILE = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'shared', 'engine.js');
// Identifies the exact rule set that produced a verdict.
export const engineHash = () => createHash('sha256').update(readFileSync(ENGINE_FILE)).digest('hex');
export const verdictDigest = result => digest(verdictCore(result));
// Re-run the engine on the stored, already-redacted input and compare against the recorded verdict.
export function replayEntry(entry, currentEngineHash = engineHash()) {
  const p = entry.payload || {};
  if (entry.type !== 'scan') return { id: entry.id, status: 'not-a-scan' };
  if (!p.snapshot || !p.verdictDigest) return { id: entry.id, status: 'legacy', note: 'Recorded before replay support; no input snapshot to re-run.' };
  let actual;
  try { actual = verdictDigest(analyze(p.snapshot)); } catch (e) { return { id: entry.id, status: 'error', note: e.message }; }
  const reproduced = actual === p.verdictDigest;
  const sameEngine = p.engineHash === currentEngineHash;
  return {
    id: entry.id,
    status: reproduced ? 'reproduced' : (sameEngine ? 'MISMATCH' : 'engine-changed'),
    reproduced, sameEngine, recordedEngine: p.engine, recordedEngineHash: p.engineHash, expected: p.verdictDigest, actual
  };
}
