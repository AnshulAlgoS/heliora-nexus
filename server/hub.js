import { mkdirSync, existsSync, readFileSync, writeFileSync, appendFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { digest } from './store.js';
import { verifySignature, keyIdOf } from './signing.js';
import { correlate } from './campaigns.js';
// Edge -> hub sync. Each organisation/workspace keeps its own signed chain. A hub verifies chain continuity and
// signatures against keys that were registered out-of-band, then correlates campaigns across every origin.
export function createHub(dir) {
  const root = join(dir, 'hub'); mkdirSync(join(root, 'chains'), { recursive: true, mode: 0o700 });
  const originsFile = join(root, 'origins.json');
  let origins = existsSync(originsFile) ? JSON.parse(readFileSync(originsFile, 'utf8')) : {};
  const chains = {}; // orgId -> { entries, sigs, sigKeys }
  const chainFile = o => join(root, 'chains', encodeURIComponent(o) + '.jsonl');
  for (const o of Object.keys(origins)) {
    const c = chains[o] = { entries: [], sigs: {}, sigKeys: {} };
    if (existsSync(chainFile(o))) for (const l of readFileSync(chainFile(o), 'utf8').split('\n').filter(Boolean)) { const r = JSON.parse(l); c.entries.push(r.entry); c.sigs[r.entry.id] = r.sig; c.sigKeys[r.entry.id] = r.keyId; }
  }
  const head = o => chains[o]?.entries.at(-1)?.hash || 'GENESIS';
  return {
    origins: () => Object.entries(origins).map(([orgId, v]) => ({ orgId, keys: v.keys.map(k => k.keyId), registeredAt: v.registeredAt, entries: chains[orgId]?.entries.length || 0, head: head(orgId) })),
    // Trust is established out-of-band: an operator registers an organisation's public keys; the key id must match the key.
    register(orgId, keys) {
      if (!/^[\w.-]{1,64}$/.test(orgId) || !Array.isArray(keys) || !keys.length) throw Object.assign(new Error('Provide an orgId and at least one key.'), { status: 400 });
      for (const k of keys) { let id; try { id = keyIdOf(k.publicKey); } catch { throw Object.assign(new Error('Invalid public key.'), { status: 400 }); } if (id !== k.keyId) throw Object.assign(new Error('Key id does not match the public key.'), { status: 400 }); }
      origins[orgId] = { keys: keys.map(({ keyId, publicKey }) => ({ keyId, publicKey })), registeredAt: origins[orgId]?.registeredAt || new Date().toISOString() };
      writeFileSync(originsFile, JSON.stringify(origins, null, 2), { mode: 0o600 }); chains[orgId] ||= { entries: [], sigs: {}, sigKeys: {} };
    },
    head,
    // All-or-nothing: the whole batch is validated before anything is written.
    ingest(orgId, entries, signatures, signatureKeys) {
      const o = origins[orgId]; if (!o) throw Object.assign(new Error('Unknown origin. Register its keys first.'), { status: 403 });
      if (!Array.isArray(entries) || entries.length === 0 || entries.length > 500) throw Object.assign(new Error('Send 1-500 entries.'), { status: 400 });
      let prev = head(orgId);
      for (const e of entries) {
        const { hash, ...body } = e;
        if (body.previousHash !== prev) throw Object.assign(new Error('Chain break at ' + e.id + ': expected previous hash ' + prev.slice(0, 12) + '.'), { status: 409 });
        if (digest(body) !== hash) throw Object.assign(new Error('Hash mismatch at ' + e.id + '.'), { status: 422 });
        const key = o.keys.find(k => k.keyId === signatureKeys?.[e.id]);
        if (!signatures?.[e.id] || !key || !verifySignature(key.publicKey, hash, signatures[e.id])) throw Object.assign(new Error('Missing or invalid signature at ' + e.id + '.'), { status: 422 });
        prev = hash;
      }
      const c = chains[orgId];
      for (const e of entries) { c.entries.push(e); c.sigs[e.id] = signatures[e.id]; c.sigKeys[e.id] = signatureKeys[e.id]; appendFileSync(chainFile(orgId), JSON.stringify({ entry: e, sig: signatures[e.id], keyId: signatureKeys[e.id] }) + '\n', { mode: 0o600 }); }
      return { accepted: entries.length, head: prev };
    },
    cases: () => Object.entries(chains).flatMap(([orgId, c]) => c.entries.filter(e => e.type === 'scan').map(e => ({ ...e.payload, id: e.id, timestamp: e.timestamp, hash: e.hash, origin: orgId, deviceId: orgId + '/' + (e.payload.deviceId || 'workspace') }))),
    campaigns() { return correlate(this.cases()); }
  };
}
