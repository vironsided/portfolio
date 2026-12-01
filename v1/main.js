document.documentElement.classList.add('js');

const CAPTIONS = {
  'toystory': 'ToyStory · toystory.az',
  'toystory-flow': 'ToyStory · QR on the table, camera in the browser',
  'royalpark-payments': 'Royal Park · payments (demo data)',
  'royalpark-phone': 'Royal Park · resident app on a phone',
  'royalpark-resident': 'Royal Park · resident app',
  'elk': 'Elk Novations · elknovations.com',
  'mirprogramm': 'Mir Programm · мирпрограмм.рф',
};

// What each role sees first: a proof line, a CV, the product on the stage
const ROLES = {
  python: { label: 'backend', stage: 'royalpark-payments',
    proof: 'Python and FastAPI in production: about 150 REST endpoints, 28 PostgreSQL tables, card payments, 58 pytest tests.' },
  frontend: { label: 'frontend', stage: 'elk',
    proof: 'React, Next.js and TypeScript: a US client’s site cut from 10.6 s to under 2 s on mobile, and my own product with 250+ tests.' },
  fullstack: { label: 'full-stack', stage: 'toystory',
    proof: 'Royal Park CRM in production: FastAPI, React and Flutter, card payments with Apple Pay and Google Pay.' },
  plsql: { label: 'database', stage: 'royalpark-payments',
    proof: 'Oracle PL/SQL reports for the national electricity distributor, a bank internship, PostgreSQL schemas behind a live CRM.' },
  mobile: { label: 'mobile', stage: 'royalpark-phone',
    proof: 'Flutter app for iOS and Android: bills, payments with Apple Pay and Google Pay, push notifications. MSc thesis on Android storage.' },
};

const shots = [...document.querySelectorAll('.stage .shot')];
const cap = document.querySelector('.stage-cap');
let stageKey = 'toystory';
function stage(key) {
  if (!key || key === stageKey || !shots.some(s => s.dataset.key === key)) return;
  stageKey = key;
  shots.forEach(s => {
    const on = s.dataset.key === key; s.classList.toggle('is-on', on);
    if (s.tagName === 'VIDEO') { if (on && !matchMedia('(prefers-reduced-motion: reduce)').matches) s.play().catch(() => {}); else s.pause(); }
  });
  if (cap) cap.textContent = CAPTIONS[key] || '';
}

// The live thing: "What are you hiring for?"
const ledger = document.querySelector('.ledger');
const projects = [...document.querySelectorAll('.proj')];
const expRows = [...document.querySelectorAll('.exp-row[data-roles]')];
function setRole(role) {
  const r = ROLES[role]; if (!r) return;
  document.body.dataset.role = role;
  document.querySelector('.hire-proof').textContent = r.proof;
  document.querySelectorAll('.cv-link').forEach(a => {
    a.href = `cv/vusal-teymurov-cv-${role}.pdf`;
    if (a.closest('.hire')) a.textContent = `Download the ${r.label} CV`;
  });
  // relevant projects first, the rest stay but step back
  const fit = p => (p.dataset.roles || '').split(' ').indexOf(role);
  projects
    .map((p, i) => ({ p, i, f: fit(p) }))
    .sort((a, b) => ((a.f < 0) - (b.f < 0)) || (a.f < 0 ? a.i - b.i : a.f - b.f) || a.i - b.i)
    .forEach(({ p }) => ledger.appendChild(p));
  projects.forEach(p => p.classList.toggle('is-dim', fit(p) < 0));
  expRows.forEach(e => e.classList.toggle('is-dim', !(e.dataset.roles || '').split(' ').includes(role)));
  stage(r.stage);
}
document.querySelectorAll('input[name="role"]').forEach(i => i.addEventListener('change', e => setRole(e.target.value)));

// Hovering or opening a project puts it on the stage
projects.forEach(p => {
  const show = () => stage(p.dataset.key);
  p.addEventListener('mouseenter', show);
  p.addEventListener('focusin', show);
  p.querySelector('details').addEventListener('toggle', e => { if (e.target.open) show(); });
});

// As sections pass, the stage follows
const SECTION_STAGE = { work: 'royalpark-payments', process: 'royalpark-payments', experience: 'royalpark-resident', about: 'toystory-flow', contact: 'toystory' };
const secIO = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting && SECTION_STAGE[en.target.id]) stage(SECTION_STAGE[en.target.id]); });
}, { rootMargin: '-45% 0px -45% 0px' });
Object.keys(SECTION_STAGE).forEach(id => { const el = document.getElementById(id); if (el) secIO.observe(el); });

// Entrances: heading, then text, then the rest, once per section
const groups = document.querySelectorAll('.hero-text, .work, .process, .exp, .about, .contact');
groups.forEach(g => {
  [...g.querySelectorAll('h2, .lead, .hire, .proj, .process-intro p, .slip, .exp-g, .exp-row, .about > *, .contact-sub, .field, .field-note, .contact-rows')]
    .forEach((el, i) => { el.classList.add('rise'); el.style.setProperty('--i', Math.min(i, 10)); });
});
const riseIO = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); riseIO.unobserve(en.target); } });
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.rise').forEach(el => riseIO.observe(el));

// Contact: one field opens a ready message
const form = document.querySelector('.field');
form.addEventListener('submit', e => {
  e.preventDefault();
  const their = form.querySelector('input').value.trim();
  const role = ROLES[document.body.dataset.role]?.label || 'developer';
  const subject = `Hiring a ${role} developer`;
  const body = `Hi Vusal,\n\nWe are hiring a ${role} developer and would like to talk.\n\nReply to: ${their}\n`;
  location.href = `mailto:vusal.teymurov520@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
