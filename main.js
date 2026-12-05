import { createScene } from './scene.js';
import { createAudio } from './audio.js';
import { createDock } from './dock-ui.js';
import emblemaRoom from './rooms/emblema.js';
import royalparkRoom from './rooms/royalpark.js';
import elkRoom from './rooms/elk.js';
import evistRoom from './rooms/evist.js';
import toystoryRoom from './rooms/toystory.js';
import mirprogrammRoom from './rooms/mirprogramm.js';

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

// ── the work, on displays floating in orbit ──────────────────────────────
function titleCard(lines) {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1000;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 1600, 1000); bg.addColorStop(0, '#0b0e13'); bg.addColorStop(1, '#030405');
  g.fillStyle = bg; g.fillRect(0, 0, 1600, 1000);
  g.fillStyle = '#ffb547'; g.font = '500 34px "Geist Mono", monospace'; g.fillText(lines[0].toUpperCase(), 100, 170);
  g.fillStyle = '#f2f4f5'; g.font = '500 150px Geist, sans-serif'; g.fillText(lines[1], 92, 520);
  g.fillStyle = 'rgba(242,244,245,0.55)'; g.font = '400 40px "Geist Mono", monospace';
  lines.slice(2).forEach((l, i) => g.fillText(l.toUpperCase(), 100, 680 + i * 64));
  return c;
}

const stops = () => {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  return $$('[data-cam]').map(el => {
    const top = el.getBoundingClientRect().top + scrollY;
    const p = el.id === 'top' ? 0 : el.id === 'contact' ? 1 : (top + el.offsetHeight / 2 - innerHeight / 2) / max;
    return { key: el.dataset.cam, p: Math.min(1, Math.max(0, p)) };
  });
};

if (world) {
  world.setStops(stops());
  world.addModule('royalpark', { title: 'ROYAL PARK', sub: 'MOD-01 · 2025–26', mark: (c, r) => {
    c.save(); c.strokeStyle = '#ffb547'; c.fillStyle = '#ffb547'; c.lineWidth = 7; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-r * 0.36, -r * 0.02); c.lineTo(0, -r * 0.36); c.lineTo(r * 0.36, -r * 0.02); c.stroke();   // a roof
    c.strokeRect(-r * 0.26, -r * 0.02, r * 0.52, r * 0.3); c.fillRect(-r * 0.06, r * 0.1, r * 0.12, r * 0.18); c.restore(); } });
  world.addModule('toystory', { title: 'TOYSTORY', sub: 'MOD-02 · 2026', mark: (c, r) => {
    c.save(); c.strokeStyle = '#ffb547'; c.lineWidth = 7;   // two rings
    c.beginPath(); c.arc(-r * 0.12, 0, r * 0.2, 0, 7); c.stroke(); c.beginPath(); c.arc(r * 0.12, 0, r * 0.2, 0, 7); c.stroke(); c.restore(); } });
  world.addModule('emblema', { title: 'EMBLEMA', sub: 'MOD-03 · 2026', mark: (c, r) => {
    c.save(); c.beginPath(); c.arc(0, -8, r * 0.44, 0, 7); c.fillStyle = '#05070a'; c.fill();
    c.lineWidth = 6; c.strokeStyle = '#ffb547'; c.stroke();
    c.fillStyle = '#ffb547'; c.beginPath(); c.arc(0, -8, r * 0.2, 0, 7); c.fill(); c.restore(); } });
  world.addModule('elk', { title: 'ELK NOVATIONS', sub: 'MOD-04 · 2026', mark: (c, r) => {
    c.save(); c.strokeStyle = '#ffb547'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-r * 0.34, r * 0.22); c.lineTo(r * 0.34, r * 0.22); c.stroke();               // the site's skyline: a house and a hammer
    c.beginPath(); c.moveTo(-r * 0.3, r * 0.22); c.lineTo(-r * 0.3, -r * 0.08); c.lineTo(-r * 0.08, -r * 0.3); c.lineTo(r * 0.14, -r * 0.08); c.lineTo(r * 0.14, r * 0.22); c.stroke();
    c.beginPath(); c.moveTo(r * 0.2, -r * 0.3); c.lineTo(r * 0.36, r * 0.1); c.stroke(); c.fillStyle = '#ffb547'; c.fillRect(r * 0.12, -r * 0.38, r * 0.2, r * 0.1); c.restore(); } });
  world.addModule('evist', { title: 'EVIST', sub: 'MOD-05 · 2024–25', mark: (c, r) => {
    c.save(); c.fillStyle = '#ffb547';   // a bolt: electricity
    c.beginPath(); c.moveTo(r * 0.06, -r * 0.4); c.lineTo(-r * 0.2, r * 0.04); c.lineTo(-r * 0.02, r * 0.04); c.lineTo(-r * 0.08, r * 0.36);
    c.lineTo(r * 0.2, -r * 0.06); c.lineTo(r * 0.02, -r * 0.06); c.closePath(); c.fill(); c.restore(); } });
  world.addModule('mirprogramm', { title: 'MIR PROGRAMM', sub: 'MOD-06 · 2026', mark: (c, r) => {
    c.save(); c.strokeStyle = '#ffb547'; c.lineWidth = 7; c.lineJoin = 'round'; c.lineCap = 'round';   // a chevron: the studio's mark
    c.beginPath(); c.moveTo(-r * 0.22, -r * 0.24); c.lineTo(0, 0); c.lineTo(-r * 0.22, r * 0.24); c.stroke();
    c.beginPath(); c.moveTo(r * 0.02, -r * 0.24); c.lineTo(r * 0.24, 0); c.lineTo(r * 0.02, r * 0.24); c.stroke(); c.restore(); } });
  document.fonts.ready.then(() => {
    world.addPanel('gastro', titleCard(['Flutter · 2024', 'GastroVoyage', 'Dishes of the world on a map', 'Flutter · FastAPI · PostGIS']));
    world.setStops(stops());
  });
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { world.setStops(stops()); onScroll(); }, 200); });
}

// ── sound: breathing, life support, the jetpack, radio beeps and quiet music — off until asked for ──
const soundBtn = $('[data-sound]');
let audio = null;
soundBtn.addEventListener('click', async () => {
  if (!audio) audio = createAudio();
  if (audio.on) audio.stop(); else await audio.start();
  soundBtn.setAttribute('aria-pressed', String(audio.on));
  soundBtn.textContent = audio.on ? '[ Sound on ]' : '[ Sound off ]';
  if (audio.on) audio.thrust(0.5);
});
if (world) world.onThrust(s => audio && audio.thrust(s));
// docking with a project's module
const ROOMS = {
  emblema: { name: 'EMBLEMA', spec: emblemaRoom },
  royalpark: { name: 'Royal Park', spec: royalparkRoom },
  elk: { name: 'Elk Novations', spec: elkRoom },
  evist: { name: 'EVIST', spec: evistRoom },
  toystory: { name: 'ToyStory', spec: toystoryRoom },
  mirprogramm: { name: 'Mir Programm', spec: mirprogrammRoom },
};
if (world) createDock({ world, get audio() { return audio; }, projects: ROOMS });
// a radio beep when you reach a project
const arrivals = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && audio) audio.arrive(); }), { rootMargin: '-40% 0px -40% 0px' });
$$('.proj').forEach(el => arrivals.observe(el));

// ── scroll drives the camera ─────────────────────────────────────────────
function onScroll() {
  if (!world) return;
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  world.setProgress(scrollY / max);
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();
// ?at=<section id> opens the page parked at that section (used for previews)
const at = new URLSearchParams(location.search).get('at');
if (at && document.getElementById(at)) addEventListener('load', () => setTimeout(() => {
  const el = document.getElementById(at);
  scrollTo(0, el.getBoundingClientRect().top + scrollY + el.offsetHeight / 2 - innerHeight / 2);
  if (world) { world.setStops(stops()); world.jump(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)); }
  document.querySelectorAll('.rise').forEach(e => e.classList.add('in'));
}, 300));

// ── HUD: section, Baku time, frame rate ──────────────────────────────────
const hudSec = $('[data-hud-sec]');
const secs = $$('[data-sec]');
const navLinks = $$('.hud-nav a');
const io = new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const i = secs.indexOf(e.target);
    hudSec.innerHTML = i === 0 ? '<b>[Scroll]</b> to fire the jetpack' : `<b>[${String(i).padStart(2, '0')}]</b> ${e.target.dataset.sec}`;
    const id = e.target.id || (e.target.closest('[id]') || {}).id;
    navLinks.forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + id));
  }
}, { rootMargin: '-45% 0px -45% 0px' });
secs.forEach(s => io.observe(s));

const clock = $('[data-clock]'), fpsEl = $('[data-fps]');
const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC' });
const targetEl = $('[data-target]');
function tick() { clock.textContent = fmt.format(new Date()); if (world) fpsEl.textContent = Math.round(world.fps); }
tick(); setInterval(tick, 1000);
// distance to the nearest display, as the suit's HUD would show it
if (world) setInterval(() => {
  let best = null;
  for (const k of Object.keys(NAMES)) { const d = world.distanceTo(k); if (d != null && (!best || d < best.d)) best = { k, d }; }
  targetEl.textContent = best && best.d < 60 ? ` · TARGET ${NAMES[best.k].toUpperCase()} ${best.d.toFixed(1)} M` : '';
}, 200);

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
  mobile: { label: 'mobile', match: ['emblema', 'royalpark'],
    proof: 'Flutter app for iOS and Android: bills, payments with Apple Pay and Google Pay, push notifications. MSc thesis on Android storage.' },
};
const NAMES = { royalpark: 'Royal Park CRM', toystory: 'ToyStory', emblema: 'EMBLEMA', elk: 'Elk Novations', evist: 'EVIST reports', mirprogramm: 'Mir Programm', gastro: 'GastroVoyage' };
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
  emblema: { title: 'EMBLEMA · screens', items: [
    ['img/emblema-ring.jpg', 'A frame of an animation as the 480 × 480 emblem shows it'],
    ['img/emblema.jpg', 'The iPhone home-screen widget: what is playing and the library'],
  ] },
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
