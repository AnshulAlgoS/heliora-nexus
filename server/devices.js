import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
// Fleet identity: every browser reports under its own revocable token. Only a SHA-256 of the token is stored.
const h = t => createHash('sha256').update(String(t)).digest();
export function createDevices(dir, primaryToken) {
  const file = join(dir, 'devices.json');
  let devices = [];
  if (existsSync(file)) { try { devices = JSON.parse(readFileSync(file, 'utf8')); } catch { throw new Error('Device registry cannot be read; refusing to overwrite it.'); } }
  const save = () => { writeFileSync(file + '.tmp', JSON.stringify(devices, null, 2), { mode: 0o600 }); renameSync(file + '.tmp', file); };
  const primary = h(primaryToken);
  return {
    // Resolve a bearer token to a device id (constant-time over fixed-size digests); null when unknown or revoked.
    authenticate(token) {
      if (typeof token !== 'string' || !token) return null;
      const d = h(token);
      if (timingSafeEqual(d, primary)) return 'primary';
      let found = null;
      for (const dev of devices) if (!dev.revokedAt && timingSafeEqual(d, Buffer.from(dev.tokenHash, 'hex'))) found = dev.id;
      return found;
    },
    enroll(name) {
      const token = randomBytes(32).toString('hex'), id = 'dev-' + randomUUID().slice(0, 8);
      devices.push({ id, name: String(name || 'Unnamed device').slice(0, 60), tokenHash: h(token).toString('hex'), createdAt: new Date().toISOString(), lastSeen: null, revokedAt: null });
      save(); return { id, token };
    },
    revoke(id) { const d = devices.find(x => x.id === id); if (!d || d.revokedAt) return false; d.revokedAt = new Date().toISOString(); save(); return true; },
    seen(id) { const d = devices.find(x => x.id === id); if (d) d.lastSeen = new Date().toISOString(); }, // in memory; persisted on next enroll/revoke
    list() { return [{ id: 'primary', name: 'Primary pairing', createdAt: null, lastSeen: null, revokedAt: null }, ...devices.map(({ tokenHash, ...d }) => d)]; }
  };
}
