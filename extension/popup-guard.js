// Runs in the page's own JS world at document_start. Stops pop-ups, pop-unders and invisible click-hijack overlays,
// the tricks streaming and download sites use to throw you onto ad pages. Reads nothing from the page.
(() => {
  if (window.__helioraGuard) return; window.__helioraGuard = true;
  const root = document.documentElement, on = () => root.dataset.helioraPopups !== 'off';
  const SLD = new Set(['co', 'com', 'org', 'net', 'gov', 'ac', 'edu']);
  const site = h => { const p = String(h).split('.'); return p.length > 2 && SLD.has(p.at(-2)) && p.at(-1).length === 2 ? p.slice(-3).join('.') : p.slice(-2).join('.'); };
  // Real sign-in and payment pop-ups still work.
  const TRUSTED = /(^|\.)(accounts\.google\.com|appleid\.apple\.com|login\.microsoftonline\.com|login\.live\.com|github\.com|facebook\.com|paypal\.com|stripe\.com|twitter\.com|x\.com|linkedin\.com|discord\.com|auth0\.com|okta\.com|razorpay\.com|paytm\.com)$/;
  let hits = 0; const tell = kind => { if (hits++ < 40) document.dispatchEvent(new CustomEvent('heliora-blocked', { detail: kind })); };
  const realOpen = window.open;
  window.open = function (url, ...rest) {
    if (!on()) return realOpen.call(this, url, ...rest);
    let u; try { u = new URL(url || 'about:blank', location.href); } catch { return realOpen.call(this, url, ...rest); }
    const inFrame = window.top !== window;   // ads live in iframes; a frame has no business opening windows
    const cross = /^https?:$/.test(u.protocol) && (inFrame || site(u.hostname) !== site(location.hostname));
    if (cross && !TRUSTED.test(u.hostname)) { tell('popup'); return null; }   // browsers return null for a blocked pop-up
    return realOpen.call(this, url, ...rest);
  };
  // An empty, invisible layer stretched over the page that swallows your click and opens an ad: remove it, keep the click for the page.
  addEventListener('click', e => {
    if (!on()) return;
    const t = e.target; if (!(t instanceof Element) || t === root || t === document.body) return;
    const cs = getComputedStyle(t), r = t.getBoundingClientRect();
    const covers = r.width >= innerWidth * 0.7 && r.height >= innerHeight * 0.7;
    const positioned = cs.position === 'fixed' || cs.position === 'absolute';
    const invisible = +cs.opacity < 0.1 || cs.backgroundColor === 'rgba(0, 0, 0, 0)' || cs.visibility === 'hidden';
    if (covers && positioned && invisible && !t.children.length && !t.textContent.trim() && !/^(VIDEO|CANVAS|IFRAME|IMG|svg|INPUT|BUTTON)$/i.test(t.tagName)) {
      e.stopImmediatePropagation(); e.preventDefault(); t.remove(); tell('overlay');
    }
  }, true);
  addEventListener('click', e => {
    if (!on() || e.isTrusted) return;
    const a = e.target instanceof Element && e.target.closest('a[href]'); if (!a) return;
    try { const u = new URL(a.href, location.href); if (/^https?:$/.test(u.protocol) && site(u.hostname) !== site(location.hostname) && !TRUSTED.test(u.hostname)) { e.stopImmediatePropagation(); e.preventDefault(); tell('popup'); } } catch {}
  }, true);
  // Links that try to open a different site in a new tab from a script-made click.
  const realClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (on() && this.target === '_blank' && !this.isConnected) {
      try { const u = new URL(this.href, location.href); if (/^https?:$/.test(u.protocol) && site(u.hostname) !== site(location.hostname) && !TRUSTED.test(u.hostname)) { tell('popup'); return; } } catch {}
    }
    return realClick.call(this);
  };

  // Redirects: the page's own script sends this tab to another site. A real link click or form submit is "user initiated" and passes.
  let allowed = '', toastEl = null;
  const toast = url => {
    if (!document.documentElement) return; if (toastEl) toastEl.remove();
    const host = document.createElement('div'), sh = host.attachShadow({ mode: 'closed' }), box = document.createElement('div'), msg = document.createElement('span'), b1 = document.createElement('button'), b2 = document.createElement('button');
    box.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;display:flex;gap:12px;align-items:center;background:#0b0b0b;color:#eee;border:1px solid #FDB813;border-radius:12px;padding:10px 14px;font:13px system-ui,sans-serif;box-shadow:0 10px 40px #000a;max-width:90vw';
    let dest = url; try { dest = new URL(url).hostname; } catch {}
    msg.textContent = 'HelioRa stopped a redirect to ' + dest; b1.textContent = 'Allow once'; b2.textContent = '✕';
    for (const b of [b1, b2]) b.style.cssText = 'cursor:pointer;border:0;border-radius:8px;padding:6px 10px;font-weight:700;' + (b === b1 ? 'background:#FDB813;color:#000' : 'background:#262626;color:#ccc');
    b1.onclick = () => { allowed = url; host.remove(); location.href = url; }; b2.onclick = () => host.remove();
    box.append(msg, b1, b2); sh.append(box); (document.body || document.documentElement).append(host); toastEl = host; setTimeout(() => host.remove(), 9000);
  };
  if (window === window.top && window.navigation) {
    navigation.addEventListener('navigate', e => {
      if (!on() || e.userInitiated || !e.cancelable || e.hashChange || e.downloadRequest || e.navigationType === 'reload' || e.navigationType === 'traverse') return;
      let u; try { u = new URL(e.destination.url); } catch { return; }
      if (!/^https?:$/.test(u.protocol) || u.href === allowed) return;
      if (site(u.hostname) === site(location.hostname) || TRUSTED.test(u.hostname)) return;
      e.preventDefault(); tell('redirect'); toast(u.href);
    });
  }
})();
