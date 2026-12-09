import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { analyze, SCENARIOS, SIGNALS } from '../shared/engine.js';
import { verifyBrief } from '../server/verify-claims.js';

gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const GOLD = 0xFDB813;

/* ───────────────────────── 3D world ───────────────────────── */
// Scroll state, tweened by GSAP and read every frame by the renderer.
const S = { coreX: 2.3, coreY: 0, coreS: 1.3, pipe: 0, pipeX: 0, camZ: 9, spread: 1, dim: 1, spin: 1, grid: 1 };
const SCENES = [
  ['#problem',      { coreX: -3.2, coreY: 0.6, coreS: 0.9, pipe: 0, camZ: 9.5, spread: 1, dim: .5, spin: 2.2, grid: 0.4 }],
  ['#action',       { coreX: 3.8,  coreY: 1,   coreS: 0.6, pipe: 0, camZ: 11, spread: 1, dim: .3, spin: 1, grid: .25 }],
  ['#how',          { coreX: -9,   coreY: 3,   coreS: 0.001, pipe: 1, camZ: 12, spread: 1, dim: 1, spin: 1, grid: 0 }],
  ['#features',     { coreX: 3.4,  coreY: 0,   coreS: 1.05, pipe: 0, camZ: 9.5, spread: 1, dim: .42, spin: 1.4, grid: 0.2 }],
  ['#try',          { coreX: 0,    coreY: 0,   coreS: 0.8, pipe: 0, camZ: 11, spread: 1.15, dim: .2, spin: .6, grid: 0 }],
  ['#privacy',      { coreX: -3,   coreY: 0,   coreS: 0.8, pipe: 0, camZ: 10, spread: 1, dim: .3, spin: 1, grid: 0.15 }],
  ['#architecture', { coreX: 3,    coreY: -1,  coreS: 0.8, pipe: 0, camZ: 11, spread: 1, dim: .22, spin: .8, grid: 0 }],
  ['#install',      { coreX: 0,    coreY: 0.1, coreS: 1.9, pipe: 0, camZ: 9, spread: .28, dim: .9, spin: 1.6, grid: 1 }]
];

const canvas = $('#gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch { document.body.classList.add('no-gl'); }

const mats = []; // materials whose opacity is driven by S.dim
const track = (m, base) => { m.userData.base = base; mats.push(m); return m; };

if (renderer) {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
  renderer.setClearColor(0x000000, 0);

  // Core: solid dark icosahedron with gold edges, a wire shell, three rings and orbiting packets.
  const core = new THREE.Group();
  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 1), new THREE.MeshBasicMaterial({ color: 0x050505, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(inner.geometry), track(new THREE.LineBasicMaterial({ color: GOLD, transparent: true }), 1));
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 2), track(new THREE.MeshBasicMaterial({ color: GOLD, wireframe: true, transparent: true }), .3));
  core.add(inner, edges, shell);
  const rings = [0, 1, 2].map(i => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(2.4 + i * .38, .007, 8, 220), track(new THREE.MeshBasicMaterial({ color: i === 1 ? 0xffffff : GOLD, transparent: true }), i === 1 ? .35 : .75));
    r.rotation.set(Math.PI / 2 + i * .55, i * .4, i * .7);
    core.add(r); return r;
  });
  const packetGeo = new THREE.OctahedronGeometry(.07);
  const packets = rings.map((r, i) => { const p = new THREE.Mesh(packetGeo, track(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }), 1)); r.add(p); p.userData = { radius: 2.4 + i * .38, speed: .5 + i * .22, phase: i * 2.1 }; return p; });
  scene.add(core);

  // Particle field.
  const N = innerWidth < 700 ? 900 : 2200;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 4 + Math.random() * 16, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * .7, r * Math.cos(ph)], i * 3);
    const g = Math.random() < .28; col.set(g ? [.99, .72, .07] : [.55, .55, .55], i * 3);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const field = new THREE.Points(pg, track(new THREE.PointsMaterial({ size: .045, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), .85));
  scene.add(field);

  // Perspective grid floor, fading with distance, drifting toward the camera.
  const gp = [], gc = [], HALF = 22, gcol = (x, z) => { const f = Math.max(0, 1 - Math.hypot(x, z) / HALF); return [.99 * f, .72 * f, .07 * f]; };
  for (let i = -HALF; i <= HALF; i++) { for (const [x, z] of [[i, -HALF], [i, HALF], [-HALF, i], [HALF, i]]) { gp.push(x, 0, z); gc.push(...gcol(x, z)); } }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3));
  const grid = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false }));
  grid.position.y = -3.6; scene.add(grid);

  // Pipeline world: five stages joined by a path with data packets flowing along it.
  const pipe = new THREE.Group(), GAP = 4.4, STAGES = [
    () => new THREE.OctahedronGeometry(.95),
    () => new THREE.IcosahedronGeometry(1, 1),
    () => new THREE.BoxGeometry(1.5, 1.5, 1.5),
    () => new THREE.SphereGeometry(1, 14, 10),
    () => new THREE.DodecahedronGeometry(1)
  ];
  const nodes = STAGES.map((g, i) => {
    const n = new THREE.Group(); n.position.set(i * GAP, Math.sin(i * 1.3) * .6, 0);
    const geo = g();
    n.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x050505, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })));
    n.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), track(new THREE.LineBasicMaterial({ color: GOLD, transparent: true }), 1)));
    n.add(new THREE.Mesh(geo.clone().scale(1.35, 1.35, 1.35), track(new THREE.MeshBasicMaterial({ color: GOLD, wireframe: true, transparent: true }), .14)));
    if (i === 2) { // ledger: stack of linked blocks
      for (const k of [-1, 1]) { const b = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.1, .5, 1.1)), track(new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true }), .5)); b.position.y = k * 1.5; n.add(b); }
    }
    pipe.add(n); return n;
  });
  const curvePts = nodes.map(n => n.position.clone());
  const curve = new THREE.CatmullRomCurve3(curvePts);
  pipe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(160)), track(new THREE.LineBasicMaterial({ color: GOLD, transparent: true }), .55)));
  const flow = Array.from({ length: 22 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), track(new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffffff : GOLD, transparent: true }), 1)); m.userData.t = i / 22; pipe.add(m); return m; });
  scene.add(pipe);

  // Resize + pointer parallax.
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; });
  let aspect = 1;
  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(innerWidth, innerHeight, false);
    aspect = innerWidth / innerHeight; cam.aspect = aspect; cam.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  const frame = () => {
    const t = clock.getElapsedTime(), dt = Math.min(clock.getDelta(), .05);
    mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
    const portrait = Math.min(1, aspect / 1.5);      // shrink horizontal offsets on narrow screens
    const flat = aspect < .9 ? 0 : 1;                // centre the core on phones, text sits above it

    core.position.set(S.coreX * portrait * flat, S.coreY + (aspect < .9 ? -1.2 : 0), 0);
    core.scale.setScalar(S.coreS * (aspect < .9 ? .75 : 1));
    core.rotation.y = t * .18 * S.spin + mouse.sx * 1.2; core.rotation.x = Math.sin(t * .25) * .15 + mouse.sy * .8;
    rings.forEach((r, i) => { r.rotation.z += (.002 + i * .0015) * S.spin; });
    packets.forEach(p => { const a = t * p.userData.speed + p.userData.phase, R = p.userData.radius; p.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); });
    field.rotation.y = t * .012 + mouse.sx * .15; field.rotation.x = mouse.sy * .1;
    field.scale.setScalar(S.spread);

    grid.visible = S.grid > .01; grid.material.opacity = .55 * S.grid; grid.position.z = (t * .45) % 1;
    const pipeVis = S.pipe;
    pipe.visible = pipeVis > .01;
    nodes.forEach((n, i) => { n.rotation.y = t * (.25 + i * .06); n.rotation.x = t * .12; n.scale.setScalar(Math.max(.001, pipeVis)); });
    flow.forEach((m, i) => { m.userData.t = (m.userData.t + .0016 + i * .00002) % 1; curve.getPoint(m.userData.t, tmp); m.position.copy(tmp); m.scale.setScalar(.6 + Math.sin(t * 4 + i) * .3); });

    const camX = S.pipe * (S.pipeX * GAP * 4 - 4 * Math.min(1, aspect / 1.4));
    cam.position.set(camX + mouse.sx * .6, S.pipe * .4 - mouse.sy * .4, S.camZ * (aspect < .9 ? 1.25 : 1));
    cam.lookAt(camX, S.pipe * .2, 0);

    const d = S.dim;
    for (const m of mats) m.opacity = m.userData.base * d;
    // pipeline materials follow pipe visibility as well as dim
    pipe.traverse(o => { if (o.material && o.material.userData?.base !== undefined) o.material.opacity = o.material.userData.base * Math.min(1, pipeVis * 1.4); });
    renderer.render(scene, cam);
    if (!reduce) requestAnimationFrame(frame);
  };
  frame();
  if (reduce) addEventListener('resize', frame);
}

/* ───────────────────── scroll choreography ───────────────────── */
let master;
function buildScroll() {
  master?.scrollTrigger?.kill(); master?.kill();
  if (reduce) return;
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const at = sel => Math.min(1, Math.max(0, (document.querySelector(sel).offsetTop - innerHeight * .55) / max));
  gsap.set(S, { coreX: 2.3, coreY: 0, coreS: 1.3, pipe: 0, camZ: 9, spread: 1, dim: 1, spin: 1, grid: 1 });
  master = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: document.body, start: 0, end: 'bottom bottom', scrub: 1.1 } });
  // Each scene's state holds across its section and eases in just before the section arrives.
  let prevEnd = 0;
  for (const [sel, st] of SCENES) {
    const p = at(sel), start = Math.max(prevEnd, p - .05);
    master.to(S, { ...st, duration: Math.max(.0001, p - start), ease: 'power1.inOut' }, start); prevEnd = Math.max(prevEnd, p);
  }
  master.to({}, { duration: .0001 }, 1 - .0001);
}
buildScroll();
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { buildScroll(); ScrollTrigger.refresh(); }, 250); });

// Pipeline camera travels with the steps list.
ScrollTrigger.create({ trigger: '#steps', start: 'top 55%', end: 'bottom 55%', scrub: true, onUpdate: self => { S.pipeX = self.progress; $('#rail-fill').style.height = (self.progress * 100) + '%'; } });
document.querySelectorAll('.step').forEach(el => ScrollTrigger.create({ trigger: el, start: 'top 60%', end: 'bottom 40%', onToggle: self => el.classList.toggle('on', self.isActive) }));
if (reduce) document.querySelectorAll('.step').forEach(el => el.classList.add('on'));

// Reveals.
if (!reduce) {
  gsap.from('#headline .w', { yPercent: 110, opacity: 0, duration: 1.1, ease: 'power4.out', stagger: .14, delay: .15 });
  gsap.from('.hero .eyebrow, .hero .lead, .hero .cta, .hero .facts', { y: 26, opacity: 0, duration: .9, ease: 'power3.out', stagger: .12, delay: .5 });
  gsap.utils.toArray('[data-reveal]').forEach(el => gsap.from(el, { y: 38, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));
}

// Card tilt + spotlight.
document.querySelectorAll('[data-tilt]').forEach(el => {
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', x * 100 + '%'); el.style.setProperty('--my', y * 100 + '%');
    if (!reduce) el.style.transform = `perspective(900px) rotateX(${(.5 - y) * 6}deg) rotateY(${(x - .5) * 7}deg) translateZ(0)`;
  });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
});

/* ───────────────────── live engine demo ───────────────────── */
const f = { url: $('#t-url'), text: $('#t-text'), hidden: $('#t-hidden'), pw: $('#t-pw'), cam: $('#t-cam'), target: $('#t-target'), brief: $('#t-brief') };
let last = null;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

function run() {
  const input = {
    url: f.url.value.trim(), text: f.text.value, hiddenText: f.hidden.value,
    forms: f.pw.checked ? [{ hasPassword: true, hasOtp: false, action: f.target.value.trim() || f.url.value.trim() }] : [],
    permissions: f.cam.checked ? [{ kind: 'camera', userGesture: false }] : []
  };
  const out = $('#lab-out'); let r;
  try { r = analyze(input); } catch { $('#verdict').textContent = 'invalid url'; $('#verdict').className = 'verdict clear'; $('#nextstep').textContent = 'Enter a full URL such as https://example.com/sign-in'; return; }
  last = r;
  $('#score').textContent = r.score;
  const fg = $('#ring-fg'); fg.style.strokeDashoffset = 326.7 * (1 - r.score / 100); fg.style.stroke = r.verdict === 'critical' ? '#ef756c' : '#FDB813';
  const v = $('#verdict'); v.textContent = r.label; v.className = 'verdict ' + r.verdict;
  $('#nextstep').textContent = r.nextStep;
  const ul = $('#evid'); ul.replaceChildren();
  if (!r.evidence.length) { const li = el('li'); li.append(el('i'), (() => { const d = el('div'); d.append(el('b', '', 'No configured signals matched'), el('span', '', 'This does not establish that a destination is safe.')); return d; })()); ul.append(li); }
  for (const e of r.evidence) { const li = el('li'); const dot = el('i', e.severity === 'critical' ? 'critical' : ''); const d = el('div'); d.append(el('b', '', e.title), el('span', '', e.detail)); li.append(dot, d, el('em', '', '+' + e.weight)); ul.append(li); }
  $('#whatif').textContent = r.counterfactual.statement;
  checkBrief();
}

function checkBrief() {
  if (!last) return;
  const brief = { summary: f.brief.value, actions: ['Verify the destination independently.'], evidenceIds: last.evidence.map(e => e.id) };
  const v = verifyBrief(brief, last);
  const pill = $('#pill'); pill.textContent = v.status.toUpperCase();
  pill.className = 'pill ' + (v.status === 'verified' ? 'ok' : v.status === 'partial' ? 'mid' : 'bad');
  const ul = $('#checks'); ul.replaceChildren();
  for (const c of v.checks) ul.append(el('li', c.ok ? '' : 'fail', c.ok ? c.id : c.id + ': ' + c.detail));
}

const chips = $('#chips');
for (const s of SCENARIOS) {
  const b = el('button', 'chip', s.name); b.type = 'button';
  b.onclick = () => {
    chips.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); b.classList.add('on');
    f.url.value = s.url; f.text.value = s.text || ''; f.hidden.value = s.hiddenText || '';
    const cred = (s.forms || []).find(x => x.hasPassword || x.hasOtp);
    f.pw.checked = !!cred; f.target.value = cred?.action || ''; f.cam.checked = (s.permissions || []).some(p => !p.userGesture);
    run(); setGood();
  };
  chips.append(b);
}
const setGood = () => { f.brief.value = last.evidence.length ? last.evidence.slice(0, 2).map(e => e.detail).join(' ') : 'No configured signals matched. This does not establish that the destination is safe.'; checkBrief(); };
const setBad = () => { f.brief.value = 'This site is safe to continue. We visited the page and found no malware. The risk score is 87 and traffic only goes to totally-legit-cdn.com.'; checkBrief(); };
$('#p-good').onclick = setGood; $('#p-bad').onclick = setBad;
['url', 'text', 'hidden', 'target'].forEach(k => f[k].addEventListener('input', run));
['pw', 'cam'].forEach(k => f[k].addEventListener('change', run));
f.brief.addEventListener('input', checkBrief);
run(); setGood();
chips.firstChild?.classList.add('on');

/* ───────────────────── graphics layer ───────────────────── */
// Signal marquee, generated from the engine's own catalogue.
{ const tr = $('#marquee-track'); if (tr) { const ids = SIGNALS.map(x => x.id.replace(/^brand-impersonation$/, 'brand-impersonation')); tr.append(...[...ids, ...ids].map(id => el('span', '', id))); } }

// Cursor spotlight.
addEventListener('pointermove', e => { document.documentElement.style.setProperty('--x', e.clientX + 'px'); document.documentElement.style.setProperty('--y', e.clientY + 'px'); });

// Count-up numbers.
document.querySelectorAll('[data-count]').forEach(n => {
  const end = Number(String(n.dataset.count).replace(/,/g, '')); if (!isFinite(end) || reduce) return;
  const o = { v: 0 }; n.textContent = '0';
  ScrollTrigger.create({ trigger: n, start: 'top 92%', once: true, onEnter: () => gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => { n.textContent = Math.round(o.v).toLocaleString('en-US'); } }) });
});

// Floating live alerts in the hero, scored by the real engine.
{
  const box = $('#alerts');
  if (box) {
    const defs = [SCENARIOS[0], SCENARIOS[1], SCENARIOS[2],
      { url: 'https://secure-check.top/captcha', text: 'Verify you are human. Press Win+R, then Ctrl+V and Enter.' },
      { url: 'https://paypa1-login.test/in', text: 'x', forms: [{ hasPassword: true, action: 'https://drop.test/s' }] },
      { url: 'https://free-airdrop.xyz/', text: 'Connect your wallet to claim your free airdrop' }];
    const items = defs.map(d => { const r = analyze(d), top = [...r.evidence].sort((a, b) => b.weight - a.weight)[0]; return { host: r.host, title: top ? top.title : 'No signals', score: r.score }; });
    let i = 0;
    const push = () => {
      const d = items[i++ % items.length], n = el('div', 'alert' + (d.score >= 65 ? ' crit' : ''));
      const t = el('div'); t.append(el('b', '', d.title), el('span', '', d.host)); n.append(t, el('em', '', String(d.score)));
      box.prepend(n); if (!reduce) gsap.from(n, { x: 60, opacity: 0, duration: .7, ease: 'power3.out' });
      if (box.children.length > 3) { const old = box.lastChild; if (reduce) old.remove(); else gsap.to(old, { opacity: 0, duration: .4, onComplete: () => old.remove() }); }
    };
    push(); push(); push(); if (!reduce) setInterval(() => { if (!document.hidden) push(); }, 2600);
  }
}

// "See it in action": scripted replay of the credential guard, filled from the engine's real findings.
{
  const page = $('#m-page');
  if (page) {
    const guard = $('#m-guard'), cur = $('#m-cursor'), pw = $('#m-pw'), go = $('#m-go'), popup = $('#m-popup'), badge = $('#m-badge'), ring = $('#m-ring'), sc = $('#m-score'), rip = $('#m-ripple');
    const r = analyze(SCENARIOS.find(x => x.id === 'credential-trap'));
    r.evidence.forEach(e => { $('#m-ev').append(el('li', '', e.detail.split('. ')[0].replace(/\.$/, '') + '.')); const li = el('li'); li.append(el('span', '', e.title), el('em', '', '+' + e.weight)); $('#m-list').append(li); });
    const o = { n: 0, score: 0 }, dest = () => { const p = page.getBoundingClientRect(), g = go.getBoundingClientRect(); return { x: g.left - p.left + g.width * .6, y: g.top - p.top + g.height * .45 }; };
    const final = () => { guard.style.cssText = 'opacity:1;visibility:visible'; popup.style.transform = 'none'; sc.textContent = badge.textContent = r.score; ring.style.strokeDashoffset = 326.7 * (1 - r.score / 100); };
    if (reduce) final();
    else {
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.2, onRepeat: () => tl.invalidate(), scrollTrigger: { trigger: '#browser', start: 'top 80%', end: 'bottom 5%', toggleActions: 'play pause resume pause' } });
      tl.set(guard, { autoAlpha: 0 }).set(popup, { xPercent: 130, x: 0 }).set(cur, { opacity: 0, x: () => page.clientWidth * .78, y: () => page.clientHeight * .92 })
        .call(() => { pw.textContent = ''; badge.textContent = sc.textContent = '0'; ring.style.strokeDashoffset = 326.7; o.n = 0; o.score = 0; })
        .to(cur, { opacity: 1, duration: .3 })
        .to(o, { n: 9, duration: 1.2, ease: 'none', onUpdate: () => { pw.textContent = '•'.repeat(Math.round(o.n)); } }, '+=.2')
        .to(cur, { x: () => dest().x, y: () => dest().y, duration: 1.1, ease: 'power2.inOut' }, '+=.2')
        .to(go, { scale: .95, duration: .12, yoyo: true, repeat: 1 })
        .fromTo(rip, { scale: .4, opacity: 1 }, { scale: 3.2, opacity: 0, duration: .6 }, '<')
        .to(guard, { autoAlpha: 1, duration: .4 }, '+=.05')
        .from('#m-guard article', { y: 30, scale: .96, duration: .5, ease: 'power3.out' }, '<')
        .from('#m-ev li', { x: -16, opacity: 0, stagger: .22, duration: .4 }, '+=.1')
        .to(popup, { xPercent: 0, duration: .6, ease: 'power3.out' }, '-=.2')
        .to(o, { score: r.score, duration: 1.1, ease: 'power2.out', onUpdate: () => { const v = Math.round(o.score); sc.textContent = badge.textContent = v; ring.style.strokeDashoffset = 326.7 * (1 - o.score / 100); } }, '<')
        .from('#m-list li', { opacity: 0, x: 12, stagger: .15, duration: .3 }, '<.3')
        .to({}, { duration: 2.8 });
    }
  }
}
