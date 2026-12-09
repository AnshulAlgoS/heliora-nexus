// Cookie-banner handling: prefers the banner's own "reject" button, otherwise hides it. Counts hits; reads nothing else.
(async () => {
  const { blocker = {} } = await chrome.storage.local.get('blocker');
  if (blocker.cookies === false) return;
  const SEL = ['#onetrust-banner-sdk', '#onetrust-consent-sdk', '#CybotCookiebotDialog', '#cookie-banner', '.cookie-banner', '#cookieConsent', '.cookie-consent', '.cc-window', '.cc-banner', '#gdpr-cookie-notice', '.gdpr-banner', '#truste-consent-track', '.fc-consent-root', '.qc-cmp2-container', '#didomi-host', '[id*="cookie" i][class*="banner" i]', '[aria-label*="cookie" i][role="dialog"]'];
  const REJECT = /^(reject all|reject|decline|deny|refuse|only necessary|necessary only|use necessary cookies only)/i;
  let reported = false;
  const sweep = () => {
    for (const s of SEL) {
      const el = document.querySelector(s); if (!el || el.dataset.helioraDone) continue;
      el.dataset.helioraDone = '1';
      const btn = [...el.querySelectorAll('button,a[role="button"],[role="button"]')].find(b => REJECT.test((b.textContent || '').trim()));
      if (btn) btn.click(); else el.style.setProperty('display', 'none', 'important');
      document.documentElement.style.setProperty('overflow', 'auto', 'important');
      if (!reported) { reported = true; chrome.runtime.sendMessage({ type: 'COOKIE_HIT' }).catch(() => {}); }
    }
  };
  sweep();
  const mo = new MutationObserver(sweep); mo.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(() => mo.disconnect(), 8000);
})();
