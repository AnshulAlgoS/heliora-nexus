import { analyze } from './engine.js';
import { describe, isWebUrl } from './popup-view.js';

const $ = id => document.getElementById(id);
const make = (tag, text) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; return el; };

function render(view) {
  $('verdict').dataset.tone = view.tone;
  $('title').textContent = view.title;
  $('advice').textContent = view.advice;
  $('host').textContent = view.host;
  $('host').title = view.host;
  $('why').hidden = !view.reasons.length;
  $('reasons').replaceChildren(...view.reasons.map(r => {
    const li = make('li'), top = make('div');
    top.append(make('b', r.title), make('small', '+' + r.points));
    li.append(top, make('p', r.detail));
    return li;
  }));
  $('partial').hidden = !view.partial;
  $('checked').textContent = view.checked;
  $('score').textContent = 'Score ' + view.score + ' of 100.';
}

function unsupported() {
  $('title').textContent = 'Nothing to check here';
  $('advice').textContent = 'HelioRa only looks at http and https pages. Browser settings, the extension store and local files are out of its reach.';
}

// Always describes the tab in front of the user, never the last page that happened to be scanned.
async function check() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !isWebUrl(tab.url)) return unsupported();
  let page = null;
  try { page = await chrome.tabs.sendMessage(tab.id, { type: 'PAGE_CHECK' }, { frameId: 0 }); } catch { /* no content script yet */ }
  render(page?.result ? describe(page.result, page.snapshot) : describe(analyze({ url: tab.url })));
  try {
    const { rulesMatchedInfo } = await chrome.declarativeNetRequest.getMatchedRules({ tabId: tab.id });
    $('tab-blocked').textContent = 'Blocked on this tab in the last 5 minutes: ' + rulesMatchedInfo.length + '.';
    $('tab-blocked').hidden = false;
  } catch { /* the browser only answers after the toolbar button was clicked; leave the line out */ }
}

async function controls() {
  const { pairToken, blocker = {}, blockStats } = await chrome.storage.local.get(['pairToken', 'blocker', 'blockStats']);
  if (pairToken) $('token').value = pairToken;
  const on = await chrome.declarativeNetRequest.getEnabledRulesets();
  $('ads').checked = on.includes('heliora_ads');
  $('trackers').checked = on.includes('heliora_trackers');
  $('popups').checked = on.includes('heliora_popups') && blocker.popups !== false;
  $('cookies').checked = blocker.cookies !== false;
  for (const k of ['ads', 'trackers', 'popups', 'cookies']) $(k).onchange = async () => {
    const r = await chrome.runtime.sendMessage({ type: 'BLOCKER', kind: k, enabled: $(k).checked });
    $('status').textContent = r.ok ? 'Saved. Reload the page to apply it.' : r.error;
  };
  for (const k of ['popups', 'cookies']) { const n = blockStats?.total?.[k]; if (n) $('n-' + k).textContent = n.toLocaleString() + ' handled'; }
  $('pair').onclick = async () => {
    const r = await chrome.runtime.sendMessage({ type: 'PAIR', token: $('token').value });
    $('status').textContent = r.ok ? 'Connected to the local workspace.' : r.error;
  };
}

check().catch(unsupported);
controls();
