// Inside a project's module: the helmet comes off, a table with the project's real things on it,
// the phone picked up and its app walked through, and a short briefing. Driven by plain data.
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const wait = ms => new Promise(r => setTimeout(r, ms));

export function createRoom(host, spec, { sound, duck } = {}) {
  host.innerHTML = '';
  const root = el('div', 'rm');
  host.appendChild(root);
  let alive = true;
  const subs = el('div', 'rm-sub');
  root.appendChild(subs);
  // a subtitle, and the narrator's voice when the sound is on; waits for whichever is longer
  let voice = null;
  async function line(text, ms, vo) {
    if (!alive) return;
    subs.textContent = text; subs.classList.add('on');
    let spoken = Promise.resolve();
    if (vo && sound && sound()) {
      voice && voice.pause();
      voice = new Audio(vo); voice.volume = 0.95;
      duck && duck(true);
      spoken = new Promise(r => { voice.onended = r; voice.onerror = r; voice.play().catch(r); }).then(() => duck && duck(false));
    }
    await Promise.all([wait(ms), spoken]);
    subs.classList.remove('on');
  }

  // 1) the helmet comes off
  const intro = el('div', 'rm-intro', spec.intro.video
    ? `<video src="${spec.intro.video}" poster="${spec.intro.img}" muted playsinline autoplay></video>` : `<img src="${spec.intro.img}" alt="">`);
  root.appendChild(intro);

  // 2) the table, seen from above; things are placed in % of the photo, which covers the screen
  const table = el('div', 'rm-table');
  const rotor = el('div', 'rm-rotor');
  const plate = el('div', 'rm-plate');
  plate.style.backgroundImage = `url(${spec.table})`;
  rotor.appendChild(plate); table.appendChild(rotor);
  root.appendChild(table);
  // the photo covers the screen; on a tall phone screen the table is turned a quarter so its long side runs down the screen
  function fit() {
    const a = spec.tableAspect || 1344 / 768, w = innerWidth, h = innerHeight, tall = h > w;
    const pw = tall ? Math.max(h, w * a) : Math.max(w, h * a), ph = pw / a;
    root.classList.toggle('tall', tall);
    Object.assign(rotor.style, { width: pw + 'px', height: ph + 'px', left: (w - pw) / 2 + 'px', top: (h - ph) / 2 + 'px', transform: tall ? 'rotate(90deg)' : '' });
  }
  fit(); addEventListener('resize', fit);

  const items = spec.items.map(it => {
    const n = el('button', `rm-item rm-${it.type}`);
    n.type = 'button';
    n.style.left = it.x + '%'; n.style.top = it.y + '%';
    n.style.setProperty('--w', it.w + '%'); n.style.setProperty('--rot', (it.rot || 0) + 'deg');
    if (it.type === 'emblem') n.innerHTML = `<span class="rm-bezel"><video src="${it.video}" muted loop playsinline autoplay></video></span>`;
    else if (it.type === 'print') n.innerHTML = `<img src="${it.img}" alt="">`;
    else if (it.type === 'video') n.innerHTML = `<span class="rm-vid"><video src="${it.video}" muted loop playsinline autoplay></video></span>`;
    else if (it.type === 'card') n.innerHTML = `<div class="rm-card-in">${it.html}</div>`;
    n.innerHTML += `<span class="rm-tag mono">${it.label}</span>`;
    n.addEventListener('click', () => inspect(n, it));
    plate.appendChild(n);
    return n;
  });

  // the phone lies on the table until it is picked up (a module may have nothing to pick up)
  const ph = spec.phone || { screens: [], x: -50, y: -50, w: 0 };
  const kind = ph.kind || 'phone';
  const phone = el('button', `rm-item rm-phone rm-${kind}`, `<span class="rm-screen">${ph.screens.map((s, i) =>
    `<img src="${s.img}" alt="" class="${i ? '' : 'on'}">`).join('')}<i class="rm-tap"></i><span class="rm-typed"></span></span><span class="rm-tag mono">Pick up the ${kind}</span>`);
  phone.style.setProperty('--ar', ph.aspect || 585 / 1266);
  phone.type = 'button';
  phone.style.left = ph.x + '%'; phone.style.top = ph.y + '%';
  phone.style.setProperty('--w', ph.w + '%'); phone.style.setProperty('--rot', (ph.rot || 0) + 'deg');
  if (spec.phone) plate.appendChild(phone);

  // looking closer at one thing on the table
  const zoom = el('div', 'rm-zoom', '<div class="rm-zoom-in"></div><p class="rm-zoom-cap mono"></p>');
  root.appendChild(zoom);
  zoom.addEventListener('click', () => zoom.classList.remove('on'));
  function inspect(n, it) {
    const inner = zoom.querySelector('.rm-zoom-in');
    inner.innerHTML = it.type === 'emblem' ? `<span class="rm-bezel big"><video src="${it.big || it.video}" muted loop playsinline autoplay></video></span>`
      : it.type === 'print' ? `<img src="${it.img}" alt="">`
      : it.type === 'video' ? `<span class="rm-vid big"><video src="${it.video}" muted loop playsinline autoplay></video></span>` : `<div class="rm-card-in big">${it.html}</div>`;
    zoom.querySelector('.rm-zoom-cap').textContent = it.label;
    zoom.classList.add('on');
  }

  // 3) the phone: picked up, then its app walked through, a finger tap before every screen
  let touring = false;
  phone.addEventListener('click', async () => {
    if (touring) return; touring = true;
    root.classList.add('holding');
    const imgs = [...phone.querySelectorAll('.rm-screen img')], tap = phone.querySelector('.rm-tap');
    await wait(900);
    for (let i = 0; i < ph.screens.length && alive; i++) {
      const s = ph.screens[i];
      if (i > 0) {
        const t = ph.screens[i].tap || [50, 92];
        tap.style.left = t[0] + '%'; tap.style.top = t[1] + '%';
        tap.classList.remove('go'); void tap.offsetWidth; tap.classList.add('go');
        await wait(380);
        imgs[i - 1].classList.remove('on'); imgs[i].classList.add('on');
      }
      const said = line(s.sub, s.ms || 4200, s.vo);
      if (s.type) await typeInto(s.type, tap);
      await said;
    }
    root.classList.remove('holding'); touring = false;
  });

  // fingers typing into fields of the screen: a tap on the field, then the characters one by one
  async function typeInto(fields, tap) {
    const box = phone.querySelector('.rm-typed');
    for (const f of fields) {
      tap.style.left = f.x + '%'; tap.style.top = f.y + '%';
      tap.classList.remove('go'); void tap.offsetWidth; tap.classList.add('go');
      await wait(420);
      const t = document.createElement('i'); t.style.left = f.x + '%'; t.style.top = f.y + '%'; box.appendChild(t);
      for (const ch of f.text) { if (!alive) return; t.textContent += f.mask ? '•' : ch; await wait(130 + Math.random() * 90); }
      await wait(250);
    }
    if (fields.submit) {
      tap.style.left = fields.submit[0] + '%'; tap.style.top = fields.submit[1] + '%';
      tap.classList.remove('go'); void tap.offsetWidth; tap.classList.add('go'); await wait(500);
    }
    box.innerHTML = '';
  }

  // 4) the briefing: a few slides
  const brief = el('div', 'rm-brief', `<div class="rm-slides">${spec.slides.map((s, i) =>
    `<section class="${i ? '' : 'on'}"><p class="mono">${String(i + 1).padStart(2, '0')} / ${String(spec.slides.length).padStart(2, '0')} · ${s.k}</p><h3>${s.h}</h3><p>${s.p}</p></section>`).join('')}</div>
    <div class="rm-brief-nav mono"><button type="button" data-d="-1">[ ← ]</button><button type="button" data-d="1">[ → ]</button></div>`);
  root.appendChild(brief);
  let si = 0;
  brief.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => {
    const ss = brief.querySelectorAll('section'); ss[si].classList.remove('on');
    si = (si + +b.dataset.d + ss.length) % ss.length; ss[si].classList.add('on');
  }));
  const briefBtn = el('button', 'rm-brief-btn mono', '[ Briefing ]'); briefBtn.type = 'button';
  briefBtn.addEventListener('click', () => brief.classList.toggle('on'));
  root.appendChild(briefBtn);

  // the sequence
  (async () => {
    requestAnimationFrame(() => intro.classList.add('on'));
    await line(spec.intro.sub, spec.intro.ms || 3800, spec.intro.vo);
    intro.classList.add('off'); table.classList.add('on');
    await wait(700);
    items.forEach((n, i) => setTimeout(() => n.classList.add('in'), i * 120));
    if (spec.phone) setTimeout(() => phone.classList.add('in'), items.length * 120);
    await line(spec.tableLine, 4200, spec.tableVo);
  })();

  return { stop() { alive = false; voice && voice.pause(); removeEventListener('resize', fit); host.innerHTML = ''; } };
}
