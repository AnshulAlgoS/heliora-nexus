import { z } from 'zod';
import { digest } from './store.js';
// Signed policy bundles live in the ledger itself (type "policy"), so they are hash-chained, signed, ordered and replayable.
export const policySchema = z.object({
  name: z.string().min(1).max(80), version: z.string().min(1).max(20),
  weights: z.record(z.string().max(60), z.number().int().min(0).max(100)).optional(),
  disabled: z.array(z.string().max(60)).max(60).optional(),
  thresholds: z.object({ elevated: z.number().int().min(1).max(99).optional(), critical: z.number().int().min(2).max(100).optional() }).optional(),
  denyDomains: z.array(z.string().min(3).max(120)).max(500).optional()
}).strict();
export const bundleOf = rules => { const digestHex = digest(rules); return { ...rules, id: 'pol-' + digestHex.slice(0, 8), digest: digestHex }; };
export function policyApi(store) {
  const all = () => store.all().filter(e => e.type === 'policy');
  return {
    active: () => { const p = all().at(-1); return p ? p.payload.bundle : null; },
    list: () => all().map(e => ({ entryId: e.id, timestamp: e.timestamp, id: e.payload.bundle.id, name: e.payload.bundle.name, version: e.payload.bundle.version, digest: e.payload.bundle.digest })),
    byDigest: d => all().map(e => e.payload.bundle).find(b => b.digest === d) || null,
    publish(raw) { const bundle = bundleOf(policySchema.parse(raw)); store.append('policy', { bundle }); return bundle; }
  };
}
