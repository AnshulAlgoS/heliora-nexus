import { generateKeyPairSync, createPrivateKey, createPublicKey, sign, verify, createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
// Per-organisation Ed25519 keyring with rotation. Ledger entries are untouched; signatures live beside them,
// each tagged with the key that made it, so old signatures stay verifiable after a rotation.
export const keyIdOf = pem => createHash('sha256').update(createPublicKey(pem).export({ type: 'spki', format: 'der' })).digest('hex').slice(0, 16);
export function loadSigner(dir, { orgId = process.env.NEXUS_ORG || 'local' } = {}) {
  const kdir = join(dir, 'keys'), meta = join(dir, 'keyring.json'); mkdirSync(kdir, { recursive: true, mode: 0o700 });
  let ring = existsSync(meta) ? JSON.parse(readFileSync(meta, 'utf8')) : { orgId, keys: [] };
  const privOf = id => createPrivateKey(readFileSync(join(kdir, id + '.pem')));
  const add = (privPem) => {
    const priv = createPrivateKey(privPem), publicKey = createPublicKey(priv).export({ type: 'spki', format: 'pem' }), keyId = keyIdOf(publicKey);
    writeFileSync(join(kdir, keyId + '.pem'), privPem, { mode: 0o600 });
    ring.keys.push({ keyId, publicKey, createdAt: new Date().toISOString(), retiredAt: null }); return keyId;
  };
  const save = () => { writeFileSync(meta + '.tmp', JSON.stringify(ring, null, 2), { mode: 0o600 }); renameSync(meta + '.tmp', meta); };
  if (!ring.keys.length) { // first run, or migrate the single legacy key
    const legacy = join(dir, 'signing-key.pem');
    add(existsSync(legacy) ? readFileSync(legacy, 'utf8') : generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' }));
    if (existsSync(legacy)) renameSync(legacy, legacy + '.migrated');
    save();
  }
  const current = () => ring.keys.find(k => !k.retiredAt);
  return {
    get orgId() { return ring.orgId; }, get keyId() { return current().keyId; }, get publicKeyPem() { return current().publicKey; },
    sign: hashHex => sign(null, Buffer.from(hashHex, 'hex'), privOf(current().keyId)).toString('hex'),
    keys: () => ring.keys.map(k => ({ ...k })),
    // Retire the active key (kept for verification) and start signing with a fresh one.
    rotate() { current().retiredAt = new Date().toISOString(); const id = add(generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' })); save(); return id; }
  };
}
export function verifySignature(publicKeyPem, hashHex, sigHex) {
  try { return verify(null, Buffer.from(hashHex, 'hex'), createPublicKey(publicKeyPem), Buffer.from(sigHex, 'hex')); } catch { return false; }
}
