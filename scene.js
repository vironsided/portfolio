// Baku at night: the Flame Towers over the Caspian, seen through fog.
// The camera flies from the sea to the towers as the page scrolls; the work hangs in the air as screens.
import * as THREE from './vendor/three.module.min.js';

THREE.ColorManagement.enabled = false; // colours below are what you see

const NOISE = /* glsl */`
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a*noise(p); p *= 2.03; a *= 0.5; } return s; }
`;

const FOG = new THREE.Color('#0b2226');
const DENSITY = 0.0085;
const SHORE_Z = -62;
const TOWERS = [ // x, base y, z, height, lean, seed — tallest in the middle, as seen from the boulevard
  { x: -10, y: 4.5, z: -84, h: 29, r: 5.2, lean: 1.6, seed: 0.0 },
  { x: 0.5, y: 6.0, z: -92, h: 37, r: 6.0, lean: -1.2, seed: 3.7 },
  { x: 10.5, y: 4.5, z: -84, h: 32, r: 5.6, lean: -1.8, seed: 7.1 },
];

export function createScene(canvas, { onProgress, onReady } = {}) {
  const phone = matchMedia('(max-width: 760px)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !phone, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = FOG;
  scene.fog = new THREE.FogExp2(FOG, DENSITY);
  const camera = new THREE.PerspectiveCamera(phone ? 60 : 46, 1, 0.1, 420);

  const manager = new THREE.LoadingManager();
  manager.onProgress = (_, done, total) => onProgress && onProgress(done / total);
  manager.onLoad = () => onReady && onReady();
  const loader = new THREE.TextureLoader(manager);

  const time = { value: 0 };
  const common = { uT: time, uFog: { value: FOG }, uDen: { value: DENSITY } };

  // ── the sea ───────────────────────────────────────────────────────────────
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShaderMaterial({
    uniforms: { ...common, uShore: { value: SHORE_Z },
      uTow: { value: TOWERS.map(t => new THREE.Vector3(t.x, t.r * 0.9, t.h)) } },
    vertexShader: /* glsl */`varying vec3 vW; varying float vD;
      void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix*w; vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`uniform float uT, uDen, uShore; uniform vec3 uFog; uniform vec3 uTow[3];
      varying vec3 vW; varying float vD; ${NOISE}
      void main(){
        vec2 p = vW.xz;
        float n = noise(p*vec2(0.22,1.4) + vec2(0.0, uT*0.5))*0.6 + noise(p*vec2(0.7,3.1) - vec2(uT*0.25, uT*0.8))*0.4;
        vec3 col = vec3(0.016, 0.047, 0.053) + vec3(0.03, 0.07, 0.075)*n;
        float behind = vW.z - uShore;                 // metres in front of the shore
        float refl = 0.0;
        for (int i = 0; i < 3; i++){
          float dx = (vW.x - uTow[i].x) / (uTow[i].y * (1.0 + behind*0.012));
          refl += exp(-dx*dx) * (uTow[i].z / 37.0);
        }
        refl *= exp(-max(behind, 0.0) / 55.0) * smoothstep(0.38, 0.8, n) * step(0.0, behind);
        col += vec3(1.0, 0.42, 0.12) * refl * 0.9;
        float fog = 1.0 - exp(-uDen*uDen*vD*vD);
        gl_FragColor = vec4(mix(col, uFog, fog), 1.0);
      }`,
  }));
  sea.rotation.x = -Math.PI / 2;
  scene.add(sea);

  // ── the hill and the city line ────────────────────────────────────────────
  const dark = new THREE.MeshBasicMaterial({ color: '#06171a' });
  const hill = new THREE.Mesh(new THREE.SphereGeometry(30, 40, 16), dark);
  hill.scale.set(1.5, 0.3, 0.75); hill.position.set(0, -1.5, -90);
  scene.add(hill);

  const rnd = mulberry(7);
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#071a1d' }), 220);
  const m4 = new THREE.Matrix4(), winPos = [];
  for (let i = 0; i < 220; i++) {
    const x = (rnd() - 0.5) * 240, z = SHORE_Z - 4 - rnd() * 40;
    const nearTowers = Math.abs(x) < 26 && z < -74;
    const w = 2 + rnd() * 5, h = nearTowers ? 1 + rnd() * 2 : 1.5 + rnd() * (Math.abs(x) > 40 ? 9 : 5), d = 2 + rnd() * 4;
    m4.compose(new THREE.Vector3(x, h / 2, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
    blocks.setMatrixAt(i, m4);
    const lit = Math.floor(rnd() * h * 0.9);
    for (let k = 0; k < lit; k++) winPos.push(x + (rnd() - 0.5) * w * 0.9, 0.5 + rnd() * (h - 0.8), z + d / 2 + 0.05);
  }
  scene.add(blocks);
  const windows = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(winPos, 3)),
    new THREE.PointsMaterial({ color: '#ffc77a', size: 0.22, sizeAttenuation: true, transparent: true, opacity: 0.8 }));
  scene.add(windows);

  // ── the Flame Towers ──────────────────────────────────────────────────────
  const towerMat = new THREE.ShaderMaterial({
    uniforms: { ...common, uSeed: { value: 0 } },
    vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying float vD;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`uniform float uT, uDen, uSeed; uniform vec3 uFog;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying float vD; ${NOISE}
      void main(){
        float h = vUv.y, u = vUv.x;
        vec2 q = vec2(u*7.0, h*2.6 - uT*0.32 + uSeed);
        float f = fbm(q + vec2(0.0, fbm(q*1.6 - vec2(0.0, uT*0.25))));
        float flame = smoothstep(0.40, 0.78, f + (0.5 - h)*0.5);
        vec3 fire = mix(vec3(0.72, 0.10, 0.03), vec3(1.0, 0.50, 0.12), smoothstep(0.45, 0.85, f));
        fire = mix(fire, vec3(1.0, 0.86, 0.50), smoothstep(0.82, 1.05, f + 0.15 - h*0.3));
        float grid = max(smoothstep(0.90, 0.98, fract(h*64.0)), smoothstep(0.93, 0.99, fract(u*96.0)));
        vec3 col = vec3(0.025, 0.06, 0.066) + vec3(0.25, 0.42, 0.44)*grid*0.12;
        col = mix(col, fire*(1.0 - grid*0.45), flame);
        float rim = pow(1.0 - abs(dot(vN, vV)), 3.0);
        col += vec3(0.22, 0.38, 0.40)*rim*0.35;
        float fog = 1.0 - exp(-uDen*uDen*vD*vD);
        gl_FragColor = vec4(mix(col, uFog, fog*0.8), 1.0);
      }`,
  });
  const glowTex = radialTexture('rgba(255,120,40,0.55)', 'rgba(255,90,30,0)');
  for (const t of TOWERS) {
    const g = flameGeometry(t.h, t.r, t.lean, phone ? 40 : 64);
    const mat = towerMat.clone(); mat.uniforms.uT = time; mat.uniforms.uSeed.value = t.seed;
    const tower = new THREE.Mesh(g, mat);
    tower.position.set(t.x, t.y, t.z);
    scene.add(tower);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.55 }));
    glow.scale.set(t.h * 1.3, t.h * 1.6, 1); glow.position.set(t.x, t.y + t.h * 0.42, t.z - 2);
    scene.add(glow);
  }

  // ── embers over the towers, dust in the air ───────────────────────────────
  const dot = radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const embers = particles(phone ? 160 : 320, [-34, 34], [0, 46], [-100, -70], { color: '#ff9a4a', size: 0.45, opacity: 0.9, map: dot, additive: true });
  const dust = particles(phone ? 450 : 900, [-26, 26], [0.3, 16], [-60, 70], { color: '#9fc2c2', size: 0.09, opacity: 0.55, map: dot });
  scene.add(embers.points, dust.points);

  // ── the work, as screens in the air ───────────────────────────────────────
  const panels = [];
  function addPanel(key, src, { video, aspect = 1.6 } = {}) {
    let tex;
    if (video) {
      const v = document.createElement('video');
      Object.assign(v, { src, muted: true, loop: true, playsInline: true, autoplay: true, crossOrigin: 'anonymous' });
      v.setAttribute('muted', ''); v.play().catch(() => {});
      tex = new THREE.VideoTexture(v);
    } else if (src instanceof HTMLCanvasElement) tex = new THREE.CanvasTexture(src);
    else tex = loader.load(src);
    tex.anisotropy = 4;
    const w = phone ? 5.0 : 6.2, h = w / aspect;
    const group = new THREE.Group();
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0 }));
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w + 0.16, h + 0.16)),
      new THREE.LineBasicMaterial({ color: '#cfe3e3', transparent: true, opacity: 0 }));
    group.add(screen, edge);
    scene.add(group);
    panels.push({ key, group, screen, edge, at: 0, side: 1, ready: false });
  }

  // ── the camera's path, from the sea to the towers ─────────────────────────
  const path = new THREE.CatmullRomCurve3([
    [0, 2.2, 66], [-1.6, 2.6, 48], [1.4, 3.0, 30], [-1.2, 3.3, 14], [1.0, 3.6, -2],
    [-0.6, 4.2, -18], [0.4, 5.6, -32], [0, 8.5, -46],
  ].map(p => new THREE.Vector3(...p)), false, 'centripetal');
  const focus = new THREE.Vector3(0.5, 24, -88);
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), look = new THREE.Vector3();

  function camAt(p, out = tmpA, lookOut = look) {
    p = THREE.MathUtils.clamp(p, 0, 1);
    path.getPointAt(p, out);
    path.getPointAt(Math.min(p + 0.06, 1), tmpB);
    const toward = THREE.MathUtils.smoothstep(p, 0.72, 1);
    lookOut.copy(tmpB).lerp(focus, Math.max(toward, 0.12));
    return out;
  }

  // place each screen where the camera will be when its section is centred
  function placePanels(stops) {
    for (const pn of panels) {
      const s = stops[pn.key]; if (!s) continue;
      pn.at = s.p; pn.side = s.side;
      const pos = camAt(s.p, new THREE.Vector3()), lk = look.clone();
      const fwd = lk.sub(pos).setY(0).normalize();
      const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
      const dist = phone ? 10.5 : 11.5;
      pn.group.position.copy(pos).addScaledVector(fwd, dist);
      if (phone) pn.group.position.y += 1.7;
      else { pn.group.position.addScaledVector(right, s.side * 3.3); pn.group.position.y += 0.35; }
      pn.base = pn.group.position.clone();
      pn.group.lookAt(pos.x, pn.group.position.y - 0.2, pos.z);
      pn.ready = true;
    }
  }

  // ── loop ──────────────────────────────────────────────────────────────────
  let target = 0, current = 0, mx = 0, my = 0, sx = 0, sy = 0, last = performance.now(), running = true, fps = 60;
  const clock = new THREE.Clock();
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);
  if (!phone) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(frame); } });

  function frame(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.1); last = now;
    fps += ((dt > 0 ? 1 / dt : 60) - fps) * 0.05;
    const t = reduce ? 0 : clock.getElapsedTime();
    time.value = t;
    current += (target - current) * (reduce ? 1 : Math.min(1, dt * 3.2));
    sx += (mx - sx) * Math.min(1, dt * 2.5); sy += (my - sy) * Math.min(1, dt * 2.5);

    camAt(current, camera.position);
    camera.position.x += sx * 1.1; camera.position.y -= sy * 0.5;
    if (!reduce) camera.position.y += Math.sin(t * 0.6) * 0.06;
    camera.lookAt(look);

    for (const pn of panels) {
      if (!pn.ready) continue;
      const d = current - pn.at;
      const near = THREE.MathUtils.smoothstep(camera.position.distanceTo(pn.group.position), 6, 9.5); // fade before the camera reaches it
      const vis = (1 - THREE.MathUtils.smoothstep(Math.abs(d), 0.022, 0.05)) * near;
      pn.screen.material.opacity = vis; pn.edge.material.opacity = vis * 0.35;
      pn.group.visible = vis > 0.01;
      if (!reduce) pn.group.position.y = pn.base.y + Math.sin(t * 0.8 + pn.at * 40) * 0.08;
    }
    if (!reduce) { embers.step(dt, 1.6, 0.25); dust.step(dt, -0.18, 0.12); }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    setProgress(p) { target = p; },
    addPanel, placePanels,
    get fps() { return fps; },
  };
}

// a flame in silhouette: wide at the foot, swelling, then curving to a point
function flameGeometry(h, r, lean, seg) {
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const rad = r * Math.pow(1 - t, 0.72) * (1 + 0.34 * Math.sin(Math.PI * t * 1.15));
    pts.push(new THREE.Vector2(Math.max(rad, 0.001), t * h));
  }
  const g = new THREE.LatheGeometry(pts, seg);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), t = y / h;
    pos.setZ(i, pos.getZ(i) * 0.62);
    pos.setX(i, pos.getX(i) + lean * t * t * 1.4);
  }
  g.computeVertexNormals();
  return g;
}

function particles(n, [x0, x1], [y0, y1], [z0, z1], { color, size, opacity, map, additive }) {
  const rnd = mulberry(n), pos = new Float32Array(n * 3), drift = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = x0 + rnd() * (x1 - x0); pos[i * 3 + 1] = y0 + rnd() * (y1 - y0); pos[i * 3 + 2] = z0 + rnd() * (z1 - z0);
    drift[i] = 0.4 + rnd();
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map, transparent: true, opacity, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true }));
  let phase = 0;
  return { points, step(dt, rise, sway) {
    phase += dt;
    for (let i = 0; i < n; i++) {
      let y = pos[i * 3 + 1] + rise * drift[i] * dt;
      if (y > y1) y = y0; if (y < y0) y = y1;
      pos[i * 3 + 1] = y;
      pos[i * 3] += Math.sin(phase * 0.7 + i) * sway * dt;
    }
    geo.attributes.position.needsUpdate = true;
  } };
}

function radialTexture(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
