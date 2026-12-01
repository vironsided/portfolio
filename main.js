import { createScene } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── loader and the world ─────────────────────────────────────────────────
const pct = $('[data-pct]');
let ready = false;
const done = () => { if (ready) return; ready = true; root.classList.add('is-ready'); };
setTimeout(done, 8000);

let world = null;
function webgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
if (webgl()) {
  try {
    world = createScene($('#world'), { onProgress: p => { pct.textContent = Math.round(p * 100) + '%'; }, onReady: () => setTimeout(done, 300) });
  } catch (e) { console.warn(e); world = null; }
}
if (!world) { root.classList.add('no-webgl'); done(); }

// ── the work as screens in the scene ─────────────────────────────────────
function titleCard(lines, accent) {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1000;
  const g = c.getContext('2d');
  g.fillStyle = '#0a1d21'; g.fillRect(0, 0, 1600, 1000);
  g.strokeStyle = 'rgba(232,240,239,0.08)'; g.lineWidth = 2;
  for (let x = 100; x < 1600; x += 100) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1000); g.stroke(); }
  for (let y = 100; y < 1000; y += 100) { g.beginPath(); g.moveTo(0, y); g.lineTo(1600, y); g.stroke(); }
  g.fillStyle = accent; g.font = '500 34px "Geist Mono", monospace'; g.fillText(lines[0].toUpperCase(), 100, 170);
  g.fillStyle = '#e8f0ef'; g.font = '500 150px Geist, sans-serif'; g.fillText(lines[1], 92, 520);
  g.fillStyle = 'rgba(232,240,239,0.55)'; g.font = '400 40px "Geist Mono", monospace';
  lines.slice(2).forEach((l, i) => g.fillText(l.toUpperCase(), 100, 680 + i * 64));
  return c;
}

const stops = () => {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const out = {};
  for (const el of $$('[data-panel]')) {
    const top = el.getBoundingClientRect().top + scrollY;
    out[el.dataset.panel] = { p: Math.min(1, Math.max(0, (top + el.offsetHeight / 2 - innerHeight / 2) / max)), side: +el.dataset.side };
  }
  return out;
};

if (world) {
  world.addPanel('royalpark', 'img/royalpark-payments.jpg');
  world.addPanel('toystory', 'img/toystory-flow.mp4', { video: true, aspect: 16 / 9 });
  world.addPanel('elk', 'img/elk.jpg', { aspect: 1280 / 900 });
  world.addPanel('mirprogramm', 'img/mirprogramm.jpg', { aspect: 1280 / 900 });
  document.fonts.ready.then(() => {
    world.addPanel('evist', titleCard(['Azerishiq · 2024–25', 'EVIST reports', 'Oracle · PL/SQL', 'Reports module, built from scratch'], '#ff8a3d'));
    world.addPanel('gastro', titleCard(['Flutter · 2024', 'GastroVoyage', 'Dishes of the world in Baku', 'Flutter · FastAPI · PostGIS'], '#ff8a3d'));
    world.placePanels(stops());
  });
  world.placePanels(stops());
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { world.placePanels(stops()); onScroll(); }, 200); });
}

// ── scroll drives the camera ─────────────────────────────────────────────
function onScroll() {
  if (!world) return;
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  world.setProgress(scrollY / max);
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ── HUD: section, Baku time, frame rate ──────────────────────────────────
const hudSec = $('[data-hud-sec]');
const secs = $$('[data-sec]');
const navLinks = $$('.hud-nav a');
const io = new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const i = secs.indexOf(e.target);
    hudSec.innerHTML = i === 0 ? '<b>[Scroll]</b> to fly to the towers' : `<b>[${String(i).padStart(2, '0')}]</b> ${e.target.dataset.sec}`;
    const id = e.target.id || (e.target.closest('[id]') || {}).id;
    navLinks.forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + id));
  }
}, { rootMargin: '-45% 0px -45% 0px' });
secs.forEach(s => io.observe(s));

const clock = $('[data-clock]'), fpsEl = $('[data-fps]');
const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Baku' });
function tick() { clock.textContent = fmt.format(new Date()); if (world) fpsEl.textContent = Math.round(world.fps); }
tick(); setInterval(tick, 1000);

// ── text rises as it arrives ─────────────────────────────────────────────
if (!reduce) {
  const items = $$('.hero-line, .hero-stack, .hero-open, .say, .work-h, .work-sub, .proj-text > *, .hire > *, .sheet, .kicker, .big, .foot');
  items.forEach(el => el.classList.add('rise'));
  const ro = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const sibs = [...e.target.parentElement.children].filter(c => c.classList.contains('rise'));
    e.target.style.transitionDelay = (Math.max(0, sibs.indexOf(e.target)) * 70) + 'ms';
    e.target.classList.add('in'); ro.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  items.forEach(el => ro.observe(el));
  // a fast jump can skip the observer; settle anything already on screen when scrolling stops
  let st;
  addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => {
    for (const el of items) { if (el.classList.contains('in')) continue; const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('in'); }
  }, 180); }, { passive: true });
}

// ── what are you hiring for? ─────────────────────────────────────────────
const ROLES = {
  python: { label: 'backend', match: ['royalpark', 'gastro'],
    proof: 'Python and FastAPI in production: about 150 REST endpoints, 28 PostgreSQL tables, card payments, 58 pytest tests.' },
  frontend: { label: 'frontend', match: ['elk', 'toystory'],
    proof: 'React, Next.js and TypeScript: a US client’s site cut from 10.6 s to under 2 s on mobile, and my own product with 250+ tests.' },
  fullstack: { label: 'full-stack', match: ['royalpark', 'toystory'],
    proof: 'Royal Park CRM in production: FastAPI, React and Flutter, card payments with Apple Pay and Google Pay.' },
  plsql: { label: 'database', match: ['evist', 'royalpark'],
    proof: 'Oracle PL/SQL reports for the national electricity distributor, a bank internship, PostgreSQL schemas behind a live CRM.' },
  mobile: { label: 'mobile', match: ['royalpark', 'gastro'],
    proof: 'Flutter app for iOS and Android: bills, payments with Apple Pay and Google Pay, push notifications. MSc thesis on Android storage.' },
};
const NAMES = { royalpark: 'Royal Park CRM', toystory: 'ToyStory', elk: 'Elk Novations', evist: 'EVIST reports', mirprogramm: 'Mir Programm', gastro: 'GastroVoyage' };
function setRole(key) {
  const r = ROLES[key]; if (!r) return;
  $('[data-proof]').textContent = r.proof;
  $('[data-role-label]').textContent = r.label;
  $('[data-match]').innerHTML = 'Look first at: ' + r.match.map(k => `<a href="#${k}">${NAMES[k]}</a>`).join(' · ');
  $$('[data-cv]').forEach(a => { a.href = `cv/vusal-teymurov-cv-${key}.pdf`; });
}
$$('input[name="role"]').forEach(i => i.addEventListener('change', () => setRole(i.value)));
setRole('fullstack');

// ── screens dialog ───────────────────────────────────────────────────────
const SHOTS = {
  royalpark: { title: 'Royal Park CRM · screens (demo data)', items: [
    ['img/royalpark-payments.jpg', 'Admin panel: payments by apartment, amount and method'],
    ['img/royalpark-resident.jpg', 'Resident web cabinet: bills and the balance'],
    ['img/royalpark-phone.jpg', 'Flutter app: the bill and paying the whole debt', 'tall'],
  ] },
  toystory: { title: 'ToyStory · screens', items: [
    ['img/toystory-flow.mp4', 'A guest scans the QR code on the table; the camera opens in the browser', 'video'],
    ['img/toystory.jpg', 'toystory.az'],
    ['img/toystory-phone.jpg', 'The guest camera on a phone', 'tall'],
  ] },
};
const dlg = $('#shots');
$$('[data-open]').forEach(b => b.addEventListener('click', () => {
  const s = SHOTS[b.dataset.open]; if (!s) return;
  $('#shots-h').textContent = s.title;
  $('.shots-body', dlg).innerHTML = s.items.map(([src, cap, kind]) => `<figure>${kind === 'video'
    ? `<video src="${src}" poster="img/toystory-flow-poster.jpg" muted loop playsinline autoplay></video>`
    : `<img src="${src}" alt="${cap}" loading="lazy"${kind === 'tall' ? ' class="tall"' : ''}>`}<figcaption class="mono">${cap}</figcaption></figure>`).join('');
  dlg.showModal();
}));
$('[data-close]', dlg).addEventListener('click', () => dlg.close());
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => { $('.shots-body', dlg).innerHTML = ''; });
