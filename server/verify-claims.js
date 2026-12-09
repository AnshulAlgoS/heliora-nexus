// Deterministic claim checker. The LLM explains; this code decides whether the explanation
// may be recorded. Hard violations reject the brief; ungrounded sentences are flagged.
export const METHOD = 'deterministic-claim-check-v1';
const NEGATOR = /\b(?:not|never|cannot|can't|isn't|aren't|doesn't|don't|no|without|nor|neither|rather than)\b/i;
const STOP = new Set('the a an and or of to in on for with this that these those is are was were be been it its as at by from your you we our their they them can may might could would should will not no do does did has have had than then so if but also only more most any all such into over under about which who whom what when where while there here page site user'.split(' '));
const words = t => (String(t).toLowerCase().match(/[a-z][a-z0-9-]{3,}/g) || []).filter(w => !STOP.has(w));
const negatedBefore = (text, index) => NEGATOR.test(text.slice(Math.max(0, index - 32), index));
function scan(text, re, { skipNegated = false } = {}) {
  const out = [];
  for (const m of text.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))) {
    if (skipNegated && negatedBefore(text, m.index)) continue;
    out.push(m[0]);
  }
  return out;
}
export function verifyBrief(brief, scanResult) {
  const evidence = scanResult.evidence || [];
  const cf = scanResult.counterfactual;
  const corpusText = [scanResult.host, scanResult.label, scanResult.nextStep, cf?.statement, ...evidence.flatMap(e => [e.title, e.detail, e.category])].join(' ');
  const corpus = corpusText.toLowerCase(), corpusWords = new Set(words(corpusText));
  const text = [brief.summary, ...brief.actions].join(' ');
  const violations = [], checks = [];
  const record = (id, ok, detail) => { checks.push({ id, ok, ...(ok ? {} : { detail }) }); if (!ok) violations.push({ id, detail }); };

  record('evidence-cited', !evidence.length || brief.evidenceIds.length > 0, 'The brief cites no evidence IDs although signals exist.');

  const safety = scan(text, /\b(?:(?:is|are|appears?|looks?|seems?|be|being)\s+(?:completely |totally |perfectly |entirely |fully )?(?:safe|secure|legitimate|trustworthy|harmless|benign)|safe to (?:proceed|continue|enter|use|visit|click)|no (?:risk|threat|danger))\b/i, { skipNegated: true });
  record('no-safety-certification', !safety.length, 'The brief certifies safety ("' + safety[0] + '"); the engine never does.');

  const unsupportedTerms = scan(text, /\b(?:malware|ransomware|trojan|virus|keylogger|exploited?|breach(?:ed)?|compromised|hacked|zero-day)\b/i, { skipNegated: true }).filter(t => !corpus.includes(t.toLowerCase()));
  record('no-unsupported-claims', !unsupportedTerms.length, 'Claims not present in the evidence: ' + [...new Set(unsupportedTerms.map(t => t.toLowerCase()))].join(', ') + '.');

  const capability = scan(text, /\b(?:i|we)\s+(?:visited|fetched|opened|loaded|ran|executed|downloaded|browsed|tested|verified)\b|\b(?:confirmed|proven|definitely|certainly)\s+(?:a\s+)?(?:phishing|malicious|fraud|scam)/i, { skipNegated: true });
  record('no-capability-claims', !capability.length, 'The brief claims an action or certainty the system did not perform ("' + capability[0] + '").');

  const alarmWords = scan(text, /\b(?:malicious|phishing|dangerous|high[- ]risk|critical|attack)\b/i, { skipNegated: true }).filter(t => !corpus.includes(t.toLowerCase()));
  record('verdict-consistent', scanResult.verdict !== 'clear' || !alarmWords.length, 'The verdict is "clear" but the brief uses alarm language ("' + alarmWords[0] + '").');

  const allowedNums = new Set([scanResult.score, 35, 65, 100, evidence.length, ...evidence.map(e => e.weight), ...(cf ? [cf.baseline.score, ...cf.perSignal.map(p => p.scoreWithout), ...(cf.minimalFlip ? [cf.minimalFlip.score] : [])] : [])].map(String));
  const strayNums = (text.match(/\b\d+(?:\.\d+)?\b/g) || []).filter(n => !allowedNums.has(n) && Number(n) > 12 && !corpus.includes(n));
  record('numbers-grounded', !strayNums.length, 'Numbers not found in the evidence: ' + [...new Set(strayNums)].join(', ') + '.');

  const domains = (text.toLowerCase().match(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\b/g) || []).filter(d => !corpus.includes(d));
  record('domains-grounded', !domains.length, 'Domains not found in the evidence: ' + [...new Set(domains)].join(', ') + '.');

  const sentences = String(brief.summary).split(/(?<=[.!?])\s+/).filter(s => s.trim());
  const ungrounded = evidence.length ? sentences.filter(s => { const w = words(s); return w.length >= 4 && w.filter(x => corpusWords.has(x)).length < 2; }) : [];
  const groundedShare = sentences.length ? 1 - ungrounded.length / sentences.length : 1;
  record('summary-grounded', groundedShare > 0.5, 'More than half of the summary sentences have no overlap with the recorded evidence.');

  return { method: METHOD, status: violations.length ? 'rejected' : ungrounded.length ? 'partial' : 'verified', checks, violations, ungrounded };
}
