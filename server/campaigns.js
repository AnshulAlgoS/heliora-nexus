// Local campaign correlation: link scans that share attacker infrastructure, across hosts and across devices.
// Strong indicators (a shared credential collector, a shared IPv4 /24) link on their own; weaker ones
// (same impersonated brand, same domain shape, same tactic) must co-occur. Inverted indexes keep this
// near-linear: only cases that share an indicator are ever compared.
const isIp = h => /^\d{1,3}(\.\d{1,3}){3}$/.test(h);
const WEAK_BUCKET_CAP = 300; // an indicator shared by more cases than this is too generic to be evidence
export function indicators(payload) {
  const strong = new Set(), weak = new Set();
  const snap = payload.snapshot, host = payload.host || '';
  let pageOrigin = null;
  try { pageOrigin = new URL(snap?.url || payload.url).origin; } catch {}
  for (const f of snap?.forms || []) {
    if (!f.hasPassword && !f.hasOtp && !f.hasCard) continue;
    try { const o = new URL(f.action, pageOrigin).origin; if (o !== pageOrigin) strong.add('collector:' + o); } catch {}
  }
  if (isIp(host)) strong.add('ipnet:' + host.split('.').slice(0, 3).join('.'));
  const tld = host.split('.').slice(-1)[0];
  for (const e of payload.evidence || []) {
    if (e.id.startsWith('brand-')) weak.add('lookalike:' + e.id.slice(6) + ':' + tld + ':' + (host.includes('-') ? 'hyphen' : 'plain'));
    if (e.id.startsWith('agent-injection')) weak.add('tactic:agent-injection');
    if (e.id === 'idn') weak.add('tactic:idn');
    if (e.id === 'clickfix') weak.add('tactic:clickfix');
    if (e.id === 'wallet-drainer') weak.add('tactic:wallet-drainer');
    if (e.id === 'tunnel-host') weak.add('infra:' + host.split('.').slice(-2).join('.'));
  }
  return { strong: [...strong], weak: [...weak] };
}
export function correlate(cases) {
  const live = cases.filter(c => c.source !== 'simulation').slice().sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const ind = live.map(indicators);
  const parent = live.map((_, i) => i);
  const find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb); };
  const strongIdx = new Map(), weakIdx = new Map();
  ind.forEach((x, i) => { x.strong.forEach(k => (strongIdx.get(k) || strongIdx.set(k, []).get(k)).push(i)); x.weak.forEach(k => (weakIdx.get(k) || weakIdx.set(k, []).get(k)).push(i)); });
  const sharedFor = new Map(); // component-independent record of which indicators justified links
  const note = (k, i) => (sharedFor.get(i) || sharedFor.set(i, new Set()).get(i)).add(k);
  const strongKeys = new Set();
  for (const [k, members] of strongIdx) {
    if (new Set(members.map(i => live[i].host)).size < 2) continue; // the same destination re-scanned is not a campaign
    strongKeys.add(k); members.forEach(i => { union(members[0], i); note(k, i); });
  }
  const pairCount = new Map();
  for (const [k, members] of weakIdx) {
    if (members.length < 2 || members.length > WEAK_BUCKET_CAP) continue;
    for (let a = 0; a < members.length; a++) for (let b = a + 1; b < members.length; b++) {
      if (live[members[a]].host === live[members[b]].host) continue;
      const key = members[a] * live.length + members[b], rec = pairCount.get(key) || { a: members[a], b: members[b], keys: [] };
      rec.keys.push(k); pairCount.set(key, rec);
    }
  }
  for (const { a, b, keys } of pairCount.values()) if (keys.length >= 2) { union(a, b); keys.forEach(k => { note(k, a); note(k, b); }); }
  const groups = new Map();
  live.forEach((_, i) => { const r = find(i); (groups.get(r) || groups.set(r, []).get(r)).push(i); });
  const campaigns = [];
  for (const members of groups.values()) {
    const hosts = new Set(members.map(i => live[i].host));
    if (hosts.size < 2) continue;
    const cs = members.map(i => live[i]), shared = new Set();
    members.forEach(i => sharedFor.get(i)?.forEach(k => shared.add(k)));
    const devices = [...new Set(cs.map(c => c.deviceId).filter(Boolean))];
    campaigns.push({
      id: 'camp-' + cs[0].id.slice(0, 8),
      confidence: [...shared].some(k => strongKeys.has(k)) ? 'high' : 'medium',
      size: cs.length, hosts: [...hosts], caseIds: cs.map(c => c.id),
      devices, deviceCount: devices.length,
      sharedIndicators: [...shared],
      categories: [...new Set(cs.flatMap(c => c.evidence.map(e => e.category)))],
      maxScore: Math.max(...cs.map(c => c.score)),
      firstSeen: cs[0].timestamp, lastSeen: cs.at(-1).timestamp
    });
  }
  return campaigns.sort((a, b) => b.lastSeen.localeCompare(a.lastSeen));
}
export const campaignFor = (campaigns, caseId) => campaigns.find(c => c.caseIds.includes(caseId)) || null;
