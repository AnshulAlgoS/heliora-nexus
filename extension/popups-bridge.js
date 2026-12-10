// Isolated-world helper for popup-guard.js: relays the on/off setting and counts blocks. Only a count leaves the page.
const root = document.documentElement, apply = b => { if (b && b.popups === false) root.dataset.helioraPopups = 'off'; else delete root.dataset.helioraPopups; };
chrome.storage.local.get('blocker').then(({ blocker }) => apply(blocker));
chrome.storage.onChanged.addListener(c => { if (c.blocker) apply(c.blocker.newValue); });
let sent = 0;
document.addEventListener('heliora-blocked', e => { if ((e.detail === 'popup' || e.detail === 'overlay' || e.detail === 'redirect') && sent++ < 40) chrome.runtime.sendMessage({ type: 'POPUP_HIT' }).catch(() => {}); }, true);
