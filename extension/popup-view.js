// Turns an engine result into what the popup says. Pure (no DOM, no chrome.*) so node tests can cover it.
const VERDICTS = {
  critical: { title: 'High-risk signals', advice: 'Do not type passwords, codes or card details here. Open the service from your own bookmark instead.' },
  elevated: { title: 'Check before you continue', advice: 'Compare the address with the one you expect before signing in or paying.' },
  observe: { title: 'Minor signals only', advice: 'Weak evidence. Many ordinary sites show this, so just confirm the address is the one you meant.' },
  clear: { title: 'No warning signs matched', advice: 'This is not proof the page is safe. It only means none of the rules fired.' }
};
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

// snapshot: what the page's content script could see; null when only the address was available.
export function describe(result, snapshot = null) {
  const v = VERDICTS[result.verdict] || VERDICTS.clear;
  const checked = ['web address'];
  if (snapshot) checked.push(plural(snapshot.forms?.length || 0, 'form'), 'page wording', 'camera, mic and screen requests');
  return {
    tone: VERDICTS[result.verdict] ? result.verdict : 'clear',
    title: v.title,
    advice: v.advice,
    host: result.host,
    score: result.score,
    reasons: [...result.evidence].sort((a, b) => b.weight - a.weight).map(e => ({ title: e.title, detail: e.detail, points: e.weight, category: e.category })),
    checked: 'Checked: ' + checked.join(', ') + '.',
    partial: !snapshot
  };
}
export const isWebUrl = url => /^https?:\/\//i.test(url || '');
