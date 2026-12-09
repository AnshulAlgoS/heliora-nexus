import { generateKeyPairSync, createPrivateKey, createPublicKey, sign, verify, createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
// Ed25519 signatures over ledger entry hashes. The ledger entries themselves are untouched,
// so the hash chain stays byte-compatible; signatures live beside it.
export function loadSigner(dir) {
  const file = join(dir, 'signing-key.pem');
  if (!existsSync(file)) writeFileSync(file, generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
  const priv = createPrivateKey(readFileSync(file));
  const publicKeyPem = createPublicKey(priv).export({ type: 'spki', format: 'pem' });
  const keyId = createHash('sha256').update(createPublicKey(priv).export({ type: 'spki', format: 'der' })).digest('hex').slice(0, 16);
  return { publicKeyPem, keyId, sign: hashHex => sign(null, Buffer.from(hashHex, 'hex'), priv).toString('hex') };
}
export function verifySignature(publicKeyPem, hashHex, sigHex) {
  try { return verify(null, Buffer.from(hashHex, 'hex'), createPublicKey(publicKeyPem), Buffer.from(sigHex, 'hex')); } catch { return false; }
}
