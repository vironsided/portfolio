// Docking with a project's module: a DOCK button on the visor next to the hatch, a short film
// (real-time shots of the module cut with close-ups), the room inside, and EXIT back out to space.
import { createRoom } from './room.js';
const $ = (s, r = document) => r.querySelector(s);

// close-ups cut into the real-time shots: [image, from s, to s, Ken Burns: scale from → to, drift x%, y%]
const IN_CUTS = [
  ['c1', 2.3, 4.5, 1.06, 1.16, -2, 1],
  ['c2', 5.5, 7.9, 1.04, 1.12, 2, 0],
  ['c3', 9.0, 10.9, 1.08, 1.18, 0, -1],
  ['c4', 12.0, 12.9, 1.02, 1.1, 0, 0],
  ['c5', 13.1, 14.2, 1.0, 1.2, 0, 1],
];
const VIDEOS = new Set(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7']);   // close-ups that already have a moving version (cine/<id>.mp4)
const OUT_CUTS = [
  ['c6', 0.5, 2.5, 1.04, 1.12, -1, 0],
  ['c7', 2.9, 4.6, 1.06, 1.14, 0, 0],
];

// fetch the room's pictures and videos while the docking film plays, so the room opens complete
function preload(spec) {
  const urls = [spec.intro.img, spec.table, ...spec.items.map(i => i.img).filter(Boolean), ...(spec.phone ? spec.phone.screens.map(s => s.img) : [])];
  urls.forEach(u => { const i = new Image(); i.src = u; });
  spec.items.filter(i => i.video).forEach(i => { const v = document.createElement('video'); v.preload = 'auto'; v.muted = true; v.src = i.video; v.load(); });
}

export function createDock(opts) {
  const { world, projects } = opts;
  const sfx = () => opts.audio;   // the sound is created later, when the visitor turns it on
  const ui = document.createElement('div');
  ui.className = 'dock';
  ui.innerHTML = `
    <button class="dock-btn mono" type="button" hidden><span class="dock-ring"></span><b>DOCK</b><i></i></button>
    <div class="cine" hidden><div class="cine-bar top"></div><div class="cine-shots"></div><div class="cine-bar bot"></div>
      <div class="cine-cap mono"></div><button class="cine-skip mono" type="button">[ Skip ]</button></div>
    <div class="room" hidden><div class="room-body"></div><button class="room-exit mono" type="button">[ EXIT ]</button></div>`;
  document.body.appendChild(ui);
  const btn = $('.dock-btn', ui), cine = $('.cine', ui), shots = $('.cine-shots', cine), cap = $('.cine-cap', cine);
  const room = $('.room', ui);
  let active = null, busy = false, skipped = false, savedY = 0, roomCtl = null;

  // the button sits on the visor where the hatch is, while that project is on screen
  const sections = Object.keys(projects).map(k => [k, document.getElementById(k)]).filter(([, el]) => el);
  function place() {
    if (busy) return requestAnimationFrame(place);
    let show = null;
    for (const [k, el] of sections) {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4) show = k;
    }
    const h = show && world.hatchScreen(show);
    if (h && h.z < 1 && h.d < 30 && h.x > 0.05 && h.x < 0.95 && h.y > 0.08 && h.y < 0.92) {
      active = show;
      btn.hidden = false;
      btn.style.transform = `translate(${h.x * innerWidth}px, ${h.y * innerHeight}px)`;
      $('i', btn).textContent = `${projects[show].name} · ${h.d.toFixed(1)} M`;
    } else btn.hidden = true;
    requestAnimationFrame(place);
  }
  requestAnimationFrame(place);

  function lock(on) {
    if (on) { savedY = scrollY; document.documentElement.classList.add('docked'); }
    else { document.documentElement.classList.remove('docked'); scrollTo(0, savedY); }
  }

  // play the close-ups over the real-time shots, on the clock of the docking timeline
  function film(cuts, total, caption) {
    shots.innerHTML = '';
    const els = cuts.map(([id, a, b, s0, s1, dx, dy]) => {
      const f = document.createElement('div'); f.className = 'cine-shot';
      f.innerHTML = VIDEOS.has(id) ? `<video src="cine/${id}.mp4" poster="cine/${id}.jpg" muted playsinline preload="auto"></video>` : `<img src="cine/${id}.jpg" alt="">`;
      shots.appendChild(f);
      return { f, a, b, s0, s1, dx, dy, started: false };
    });
    cine.hidden = false; cap.textContent = caption;
    requestAnimationFrame(() => cine.classList.add('on'));
    const t0 = performance.now() / 1000;
    return new Promise(res => {
      (function step() {
        const t = performance.now() / 1000 - t0;
        for (const c of els) {
          const k = (t - c.a) / (c.b - c.a);
          const vis = k > 0 && k < 1;
          const fade = vis ? Math.min(1, Math.min(k, 1 - k) * (c.b - c.a) / 0.3) : 0;
          c.f.style.opacity = fade;
          const s = c.s0 + (c.s1 - c.s0) * Math.max(0, Math.min(1, k));
          c.f.style.transform = `scale(${s}) translate(${c.dx * k}%, ${c.dy * k}%)`;
          const v = c.f.querySelector('video'); if (v && vis && !c.started) { c.started = true; v.currentTime = 0; v.play().catch(() => {}); }
        }
        if (t < total && !skipped) requestAnimationFrame(step); else res();
      })();
    });
  }
  function endFilm() { cine.classList.remove('on'); setTimeout(() => { cine.hidden = true; shots.innerHTML = ''; }, 500); }

  btn.addEventListener('click', async () => {
    if (busy || !active) return;
    busy = true; skipped = false; btn.hidden = true; lock(true);
    const key = active, p = projects[key];
    if (p.spec) preload(p.spec);
    sfx() && sfx().dock();
    await Promise.all([world.dock(key), film(IN_CUTS, 14.2, `${p.name.toUpperCase()} · DOCKING`)]);
    endFilm();
    room.hidden = false;
    if (p.spec) roomCtl = createRoom($('.room-body', room), p.spec, { sound: () => !!(sfx() && sfx().on), duck: v => sfx() && sfx().duck(v) });
    else $('.room-body', room).innerHTML = p.room ? p.room() : `<p class="mono">${p.name}</p>`;
    requestAnimationFrame(() => room.classList.add('on'));
    sfx() && sfx().inside(true, key);
  });
  $('.room-exit', room).addEventListener('click', async () => {
    room.classList.remove('on'); sfx() && sfx().inside(false);
    setTimeout(() => { room.hidden = true; roomCtl && roomCtl.stop(); roomCtl = null; $('.room-body', room).innerHTML = ''; }, 450);
    skipped = false;
    sfx() && sfx().undock();
    await Promise.all([world.dock(active, true), film(OUT_CUTS, 5.0, `${projects[active].name.toUpperCase()} · UNDOCKING`)]);
    endFilm(); lock(false); busy = false;
  });
  $('.cine-skip', cine).addEventListener('click', () => { skipped = true; world.skip(); });
  return { get busy() { return busy; } };
}
