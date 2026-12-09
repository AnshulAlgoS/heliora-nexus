// Local campaign correlation: link separate scans that share attacker infrastructure.
// Strong indicators (a shared credential collector, a shared IPv4 /24) link on their own;
// weaker ones (same impersonated brand, same domain shape, same AI-agent-targeting tactic) must co-occur.
const isIp = h => /^\d{1,3}(\.\d{1,3}){3}$/.test(h);
export function indicators(payload) {
  const strong = new Set(), weak = new Set();
  const snap = payload.snapshot, host = payload.host || '';
  let pageOrigin = null;
  try { pageOrigin = new URL(snap?.url || payload.url).origin; } catch {}
  for (const f of snap?.forms || []) {
    if (!f.hasPassword && !f.hasOtp) continue;
    try { const o = new URL(f.action, pageOrigin).origin; if (o !== pageOrigin) strong.add('collector:' + o); } catch {}
  }
  if (isIp(host)) strong.add('ipnet:' + host.split('.').slice(0, 3).join('.'));
  const tld = host.split('.').slice(-1)[0];
  for (const e of payload.evidence || []) {
    if (e.id.startsWith('brand-')) weak.add('lookalike:' + e.id.slice(6) + ':' + tld + ':' + (host.includes('-') ? 'hyphen' : 'plain'));
    if (e.id.startsWith('agent-injection')) weak.add('tactic:agent-injection');
    if (e.id === 'idn') weak.add('tactic:idn');
  }
  return { strong: [...strong], weak: [...weak] };
}
export function correlate(cases) {
  const live = cases.filter(c => c.source !== 'simulation').slice().sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const ind = live.map(c => indicators(c));
  const parent = live.map((_, i) => i);
  const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
  const links = [];
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    if (live[i].host === live[j].host) continue; // the same destination re-scanned is not a campaign
    const sharedStrong = ind[i].strong.filter(x => ind[j].strong.includes(x));
    const sharedWeak = ind[i].weak.filter(x => ind[j].weak.includes(x));
    if (sharedStrong.length || sharedWeak.length >= 2) { parent[find(j)] = find(i); links.push([i, j, sharedStrong, sharedWeak]); }
  }
  const groups = new Map();
  live.forEach((_, i) => { const r = find(i); groups.set(r, [...(groups.get(r) || []), i]); });
  const campaigns = [];
  for (const members of groups.values()) {
    const hosts = new Set(members.map(i => live[i].host));
    if (hosts.size < 2) continue;
    const memberSet = new Set(members);
    const shared = new Set(), strongShared = new Set();
    for (const [i, j, s, w] of links) if (memberSet.has(i)) { s.forEach(x => { shared.add(x); strongShared.add(x); }); w.forEach(x => shared.add(x)); }
    const cs = members.map(i => live[i]);
    campaigns.push({
      id: 'camp-' + cs[0].id.slice(0, 8),
      confidence: strongShared.size ? 'high' : 'medium',
      size: cs.length, hosts: [...hosts], caseIds: cs.map(c => c.id),
      sharedIndicators: [...shared],
      categories: [...new Set(cs.flatMap(c => c.evidence.map(e => e.category)))],
      maxScore: Math.max(...cs.map(c => c.score)),
      firstSeen: cs[0].timestamp, lastSeen: cs.at(-1).timestamp
    });
  }
  return campaigns.sort((a, b) => b.lastSeen.localeCompare(a.lastSeen));
}
export const campaignFor = (campaigns, caseId) => campaigns.find(c => c.caseIds.includes(caseId)) || null;
