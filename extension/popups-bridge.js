// Isolated-world helper for popup-guard.js: relays the on/off setting and counts blocks. Only a count leaves the page.
const root = document.documentElement, apply = b => { if (b && b.popups === false) root.dataset.helioraPopups = 'off'; else delete root.dataset.helioraPopups; };
chrome.storage.local.get('blocker').then(({ blocker }) => apply(blocker));
chrome.storage.onChanged.addListener(c => { if (c.blocker) apply(c.blocker.newValue); });
let sent = 0;
document.addEventListener('heliora-blocked', e => { if ((e.detail === 'popup' || e.detail === 'overlay' || e.detail === 'redirect') && sent++ < 40) chrome.runtime.sendMessage({ type: 'POPUP_HIT' }).catch(() => {}); }, true);

// What the real user just did (trusted events only), so the background can tell a wanted new tab from a pop-under.
let intent = { href: '', t: 0 }, ctx = 0;
const note = e => { if (!e.isTrusted) return; const a = e.target instanceof Element && e.target.closest('a[href]'); intent = { href: a ? a.href : '', t: Date.now() }; };
addEventListener('click', note, true); addEventListener('auxclick', note, true); addEventListener('mousedown', note, true);
addEventListener('contextmenu', e => { if (e.isTrusted) ctx = Date.now(); }, true);
chrome.runtime.onMessage.addListener((m, sender, respond) => { if (m && m.type === 'INTENT_QUERY') respond({ href: intent.href, ageMs: Date.now() - intent.t, ctxMs: ctx ? Date.now() - ctx : 1e9 }); });
