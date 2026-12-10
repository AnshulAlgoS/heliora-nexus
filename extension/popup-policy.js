// Pure decision rules for tabs a page opens on its own. No chrome.* calls, so node tests can run them.
const SLD = new Set(['co', 'com', 'org', 'net', 'gov', 'ac', 'edu']);
export const site = h => { const p = String(h).split('.'); return p.length > 2 && SLD.has(p.at(-2)) && p.at(-1).length === 2 ? p.slice(-3).join('.') : p.slice(-2).join('.'); };
export const TRUSTED = /(^|\.)(accounts\.google\.com|appleid\.apple\.com|login\.microsoftonline\.com|login\.live\.com|github\.com|facebook\.com|paypal\.com|stripe\.com|twitter\.com|x\.com|linkedin\.com|discord\.com|auth0\.com|okta\.com|razorpay\.com|paytm\.com)$/;
const parse = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x : null; } catch { return null; } };
const noHash = u => String(u).split('#')[0];
// intent: what the page's content script saw the real user do: { href, ageMs, ctxMs } (last trusted link click, last right-click).
const userMeant = (url, intent) => Boolean(intent && ((intent.ctxMs ?? 1e9) < 15000 || (intent.href && (intent.ageMs ?? 1e9) < 2500 && noHash(intent.href) === noHash(url))));
// A new tab was opened from sourceUrl's page. 'allow' | 'close' | 'watch' (judge it when it gets a real address).
export function newTabVerdict({ url, sourceUrl, intent }) {
  const t = parse(url), s = parse(sourceUrl);
  if (!s) return 'allow';
  if (userMeant(url, intent)) return 'allow';
  if (!t) return 'watch';                                    // about:blank: pop-unders open blank, then navigate
  if (TRUSTED.test(t.hostname)) return 'allow';
  return site(t.hostname) !== site(s.hostname) ? 'close' : 'watch';
}
// A watched tab navigates somewhere (script or server redirect): leaving the opener's site without being asked is closed.
export function redirectVerdict({ url, sourceUrl }) {
  const t = parse(url), s = parse(sourceUrl);
  if (!t || !s || TRUSTED.test(t.hostname)) return 'allow';
  return site(t.hostname) !== site(s.hostname) ? 'close' : 'allow';
}
