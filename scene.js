// Low Earth orbit, first person: you are the astronaut on a jetpack.
// Far layer: the real sky (NASA star map), the Earth (NASA Blue Marble / Black Marble), the Sun.
// Near layer, in metres: the work on floating displays, the ISS in the distance, jetpack gas.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createTiles } from './earth-tiles.js';
import { createModule, patchPainter } from './module.js';

const R = 10;                 // Earth radius in far units (6371 km)
const ALT = R * 408 / 6371;   // the station's altitude
const ORBIT_ARC = 1.45;       // radians of orbit flown over the whole page: day, then the sunset, then night
const PITCH = -0.36;          // the near world is tilted toward the Earth, so a level gaze sees the horizon
const SUN_FAR = new THREE.Vector3(Math.sin(-0.55), Math.cos(-0.55), 0.32).normalize();

export function createScene(canvas, { onProgress, onReady } = {}) {
  const phone = matchMedia('(max-width: 760px)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;

  const manager = new THREE.LoadingManager();
  manager.onProgress = (_, done, total) => onProgress && onProgress(done / total);
  manager.onLoad = () => onReady && onReady();
  const texLoader = new THREE.TextureLoader(manager);
  const srgb = url => { const t = texLoader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  // ── far layer ─────────────────────────────────────────────────────────────
  const far = new THREE.Scene();
  const farCam = new THREE.PerspectiveCamera(phone ? 58 : 44, 1, 0.005, 2000);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), new THREE.MeshBasicMaterial({
    map: srgb(phone ? 'space/stars-4k.jpg' : 'space/stars-8k.jpg'), side: THREE.BackSide, color: new THREE.Color(0.55, 0.55, 0.55), depthWrite: false }));
  sky.rotation.set(0.35, 0, 0.9);
  far.add(sky);

  const time = { value: 0 };
  const earthUniforms = { uDay: { value: srgb('space/earth-day.jpg') }, uNight: { value: srgb('space/earth-night.jpg') },
    uBRC: { value: texLoader.load('space/earth-clouds.jpg') }, uSun: { value: SUN_FAR }, uT: time };
  const earthMaterial = tile => new THREE.ShaderMaterial({
    defines: tile ? { TILE: 1 } : {},
    uniforms: { ...earthUniforms, uTile: { value: null }, uNightTile: { value: null }, uHasNight: { value: 0 } },
    vertexShader: /* glsl */`varying vec2 vUv; varying vec2 vG; varying vec3 vN; varying vec3 vP;
      #ifdef TILE
      attribute vec2 guv;
      #endif
      void main(){ vUv = uv;
        #ifdef TILE
        vG = guv;
        #else
        vG = uv;
        #endif
        vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`uniform sampler2D uDay, uNight, uBRC, uTile, uNightTile; uniform vec3 uSun; uniform float uT, uHasNight;
      varying vec2 vUv; varying vec2 vG; varying vec3 vN; varying vec3 vP;
      void main(){
        vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
        float ndl = dot(n, uSun);
        float day = smoothstep(-0.12, 0.22, ndl);
        vec3 brc = texture2D(uBRC, vG).rgb;
        float cloud = smoothstep(0.3, 0.95, texture2D(uBRC, vG + vec2(uT * 0.00025, 0.0)).b) * 0.6;
        float ocean = 1.0 - smoothstep(0.25, 0.6, brc.g);
        #ifdef TILE
        vec3 ground = texture2D(uTile, vUv).rgb;
        #else
        vec3 ground = texture2D(uDay, vG).rgb;
        #endif
        vec3 col = ground * max(ndl, 0.0) * 1.05;
        vec3 h = normalize(uSun + v);
        col += vec3(1.0, 0.86, 0.66) * pow(max(dot(n, h), 0.0), 90.0) * ocean * 2.5 * step(0.0, ndl);
        col = mix(col, vec3(0.92, 0.94, 0.97) * max(ndl, 0.0) * 0.9, cloud);
        vec3 nightL = pow(texture2D(uNight, vG).rgb, vec3(3.0)) * 3.2;
        #ifdef TILE
        if (uHasNight > 0.5) nightL = pow(texture2D(uNightTile, vUv).rgb, vec3(2.2)) * 2.4;
        #endif
        col += nightL * vec3(1.0, 0.72, 0.4) * (1.0 - day) * (1.0 - cloud * 0.85);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 2.6);
        vec3 atm = mix(vec3(1.0, 0.45, 0.2), vec3(0.32, 0.58, 1.0), smoothstep(-0.1, 0.35, ndl));
        col = mix(col, atm * smoothstep(-0.25, 0.4, ndl) * 0.9, fres * 0.55);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const earthMat = earthMaterial(false);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R, phone ? 96 : 160, phone ? 64 : 100), earthMat);
  // an ISS-like ground track: from the Mediterranean in daylight, east-south-east, into the night over India
  const ll = (lat, lon) => { const u = (lon + 180) / 360 * Math.PI * 2, f = THREE.MathUtils.degToRad(lat);
    return new THREE.Vector3(-Math.cos(u) * Math.cos(f), Math.sin(f), Math.sin(u) * Math.cos(f)); };
  const eStart = ll(41, 12), eEnd = ll(16, 86);
  const eDir = eEnd.clone().addScaledVector(eStart, -eEnd.dot(eStart)).normalize();
  const e3 = new THREE.Vector3().crossVectors(eDir, eStart);
  earth.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(eDir, eStart, e3).transpose());
  far.add(earth);
  const tiles = createTiles({ R, parent: earth, material: earthMaterial(true), phone });
  let lastTiles = 0;

  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.018, 128, 64), new THREE.ShaderMaterial({
    uniforms: { uSun: { value: SUN_FAR } },
    vertexShader: /* glsl */`varying vec3 vN; varying vec3 vP;
      void main(){ vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`uniform vec3 uSun; varying vec3 vN; varying vec3 vP;
      void main(){
        vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
        float rim = pow(1.0 - abs(dot(n, v)), 5.0);
        float lit = smoothstep(-0.3, 0.3, dot(n, uSun));
        vec3 c = mix(vec3(1.0, 0.42, 0.16), vec3(0.35, 0.62, 1.0), smoothstep(-0.05, 0.4, dot(n, uSun)));
        float air = pow(1.0 - abs(dot(n, v)), 70.0) * (1.0 - lit);
        vec3 glow = c * rim * lit * 2.2 + vec3(0.25, 0.75, 0.45) * air * 0.35;
        gl_FragColor = vec4(glow, max(rim * lit, air * 0.3));
      }`,
    side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  far.add(atmo);

  const sun = new THREE.Mesh(new THREE.SphereGeometry(4.2, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(60, 56, 50) }));
  sun.position.copy(SUN_FAR).multiplyScalar(800);
  far.add(sun);

  // ── near layer ────────────────────────────────────────────────────────────
  const near = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(phone ? 58 : 44, 1, 0.05, 3000);
  near.add(cam);

  const sunLight = new THREE.DirectionalLight(0xfff4e6, 3.2);
  near.add(sunLight, sunLight.target);
  const earthShine = new THREE.HemisphereLight(0x0a0f18, 0x3b6ea8, 0.55);
  near.add(earthShine);

  // reflections for the metal: black sky above, the blue Earth below, the Sun
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vD; void main(){ float d = vD.y; vec3 c = mix(vec3(0.12,0.24,0.42), vec3(0.0), smoothstep(-0.15, 0.1, d)); c += vec3(0.5,0.65,0.9)*exp(-abs(d+0.05)*30.0); gl_FragColor = vec4(c,1.0); }' })));
  const envSun = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(40, 38, 34) }));
  envSun.position.set(-4, 8, 3); envScene.add(envSun);
  near.environment = pmrem.fromScene(envScene, 0.02).texture;
  near.environmentIntensity = 0.6;

  // the ISS, far off to the right
  const gltf = new GLTFLoader(manager);
  gltf.setDRACOLoader(new DRACOLoader().setDecoderPath('vendor/addons/libs/draco/'));
  gltf.load('space/iss.glb', g => {
    const iss = g.scene;
    const box = new THREE.Box3().setFromObject(iss), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    iss.position.sub(c);
    const holder = new THREE.Group(); holder.add(iss);
    holder.scale.setScalar(105 / Math.max(size.x, size.y, size.z));
    holder.position.set(150, -34, -380);
    holder.rotation.set(0.35, -0.7, 0.12);
    const arrayMat = new THREE.MeshStandardMaterial({ color: 0x4a3420, metalness: 0.55, roughness: 0.38, envMapIntensity: 1.4 });
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xd9d6cf, metalness: 0.15, roughness: 0.62 });
    const trussMat = new THREE.MeshStandardMaterial({ color: 0x9da2a8, metalness: 0.8, roughness: 0.4 });
    const centers = [];
    iss.traverse(o => { if (o.isMesh) centers.push([o, new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3())]); });
    const mid = new THREE.Vector3(); centers.forEach(([, c]) => mid.add(c)); mid.divideScalar(Math.max(1, centers.length));
    centers.forEach(([o, c]) => { if (c.distanceTo(mid) > Math.max(size.x, size.y, size.z) * 0.6) o.visible = false; });
    iss.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.computeBoundingBox();
      const s = o.geometry.boundingBox.getSize(new THREE.Vector3());
      const dims = [s.x, s.y, s.z].sort((a, b) => a - b);
      const flat = dims[0] < dims[2] * 0.04 && dims[1] > dims[2] * 0.15;
      const name = (o.material && o.material.name || '').toLowerCase();
      o.material = flat ? arrayMat : name.includes('truss') ? trussMat : hullMat;
    });
    near.add(holder);
    issRef = holder;
  });
  let issRef = null;

  // ── displays: one for each project ────────────────────────────────────────
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x8d939a, metalness: 0.92, roughness: 0.32 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, metalness: 0.6, roughness: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.16, envMapIntensity: 2.2 });
  const displays = {};
  function addPanel(key, src, { video, aspect = 1.6 } = {}) {
    let tex;
    if (video) {
      const v = document.createElement('video');
      Object.assign(v, { src, muted: true, loop: true, playsInline: true, autoplay: true });
      v.setAttribute('muted', ''); v.play().catch(() => {});
      tex = new THREE.VideoTexture(v);
    } else if (src instanceof HTMLCanvasElement) tex = new THREE.CanvasTexture(src);
    else tex = texLoader.load(src);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const w = phone ? 3.1 : 3.6, h = w / aspect, b = 0.09, d = 0.1;
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w + b * 2, h + b * 2, d), [frameMat, frameMat, frameMat, frameMat, frameMat, backMat]);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.15, 1.15, 1.15) }));
    screen.position.z = d / 2 + 0.002;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat);
    glass.position.z = d / 2 + 0.006;
    // two mounting struts and a small thruster block, so it reads as hardware, not a card
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 12), frameMat);
    strut.rotation.x = Math.PI / 2; strut.position.set(-w * 0.3, -h / 2 - 0.02, -0.45);
    const strut2 = strut.clone(); strut2.position.x = w * 0.3;
    const pod = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.16, 0.22), backMat);
    pod.position.set(0, -h / 2 - 0.02, -0.9);
    g.add(body, screen, glass, strut, strut2, pod);
    near.add(g);
    displays[key] = g;
    if (poses) placeDisplay(key);
  }

  // ── modules: a small station module per project, the hatch end toward the path ──
  const modules = {};
  const hatchGlow = new THREE.PointLight(0xffc27a, 0, 7, 1.6); near.add(hatchGlow);
  function addModule(key, info) {
    const m = createModule({ patch: patchPainter(info), face: SIDE[key] > 0 ? -1 : 1, glow: hatchGlow });
    near.add(m.group);
    modules[key] = m; displays[key] = m.group; m.group.userData.module = true;
    if (poses) placeDisplay(key);
    return m;
  }

  // ── where the camera stops: one pose per section ─────────────────────────
  let poses = null;          // [{ p, pos, look, key }]
  const SIDE = { royalpark: 1, toystory: -1, emblema: 1, elk: -1, evist: 1, mirprogramm: -1, gastro: 1 };
  const LOW = new Set(['hire', 'experience', 'about', 'contact']);
  const ORDER = ['royalpark', 'toystory', 'emblema', 'elk', 'evist', 'mirprogramm', 'gastro'];
  const panelAt = key => { const i = ORDER.indexOf(key); return new THREE.Vector3(SIDE[key] * 1.0, -0.2 + (i % 2) * 0.35, -36 - i * 24); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const FIXED = {
    top: [V(0, 0, 8), V(0, 1.2, -6)],
    say1: [V(0, 0.6, -2), V(-3, -2.4, -18)],
    work: [V(0, 0.5, -14), V(1.2, -0.4, -34)],
    hire: [V(0, 0.9, -196), V(0, -0.8, -212)],
    say2: [V(-1, 1.4, -208), V(-7, -1.5, -226)],
    say3: [V(1, 1.8, -220), V(-2, -3.2, -240)],
    say4: [V(0, 2.2, -232), V(3, -4.5, -252)],
    experience: [V(0, 2.4, -244), V(-3, 0.4, -262)],
    about: [V(0, 2.5, -255), V(3, 0.2, -273)],
    contact: [V(0, 3.0, -267), V(0, 0.8, -282)],
  };
  function poseFor(key) {
    if (FIXED[key]) return FIXED[key];
    const P = panelAt(key), s = SIDE[key];
    if (phone) return [P.clone().add(V(0, -2.8, 11.2)), P.clone().add(V(0, -2.8, 0))];
    return [P.clone().add(V(-s * 2.45, 0.15, 7.4)), P.clone().add(V(-s * 2.45, 0.05, 0))];
  }
  function placeDisplay(key) {
    const g = displays[key]; if (!g) return;
    const P = panelAt(key), [C] = poseFor(key);
    if (g.userData.module) {
      const s = SIDE[key];
      g.position.copy(P).add(V(s * 3.2, -0.4, -9.5));
      g.rotation.set(0.06, s > 0 ? Math.PI + 0.6 : -0.6, s * 0.05);
    } else { g.position.copy(P); g.lookAt(C.x, P.y, C.z); }
    g.userData.base = g.position.clone();
  }
  function setStops(list) { // [{ key, p }]
    poses = list.map(({ key, p }) => { const [pos, look] = poseFor(key); return { key, p, pos, look }; }).sort((a, b) => a.p - b.p);
    Object.keys(displays).forEach(placeDisplay);
  }

  const tA = new THREE.Vector3(), tB = new THREE.Vector3();
  const smooth = t => t * t * t * (t * (t * 6 - 15) + 10); // glide: thrust, coast, brake
  function poseAt(p, pos, look) {
    if (!poses || !poses.length) { pos.set(0, 0, 8); look.set(0, 1.2, -6); return; }
    if (p <= poses[0].p) { pos.copy(poses[0].pos); look.copy(poses[0].look); return; }
    for (let i = 0; i < poses.length - 1; i++) {
      const a = poses[i], b = poses[i + 1];
      if (p <= b.p) {
        const t = smooth(THREE.MathUtils.clamp((p - a.p) / Math.max(1e-6, b.p - a.p), 0, 1));
        pos.lerpVectors(a.pos, b.pos, t); look.lerpVectors(a.look, b.look, t);
        lowered = THREE.MathUtils.lerp(LOW.has(a.key) ? 1 : 0, LOW.has(b.key) ? 1 : 0, t);
        return;
      }
    }
    const l = poses[poses.length - 1]; pos.copy(l.pos); look.copy(l.look); lowered = LOW.has(l.key) ? 1 : 0;
  }

  // ── docking: a scripted camera around a module (shots in the module's own frame; hatch end is +X) ──
  let cine = null;   // { m, shots, t0, dur, resolve, back }
  const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const DOCK_SHOTS = [
    // [from, to, lookFrom, lookTo, seconds, hands visible]
    [[9.5, 3.2, 7.5], [7.0, 1.6, 9.0], [0, 0, 0], [0.6, 0, 0], 3.2, false],          // establishing: drift around the module
    [[-2.6, 2.35, 1.6], [1.4, 2.15, 1.3], [3.5, 0.6, 0.0], [4.0, 0.2, 0.0], 2.8, false], // low along the hull toward the hatch
    [[6.4, 0.35, 0.9], [4.35, 0.12, 0.15], [2.8, 0.0, 0.0], [2.8, 0.0, 0.0], 3.0, true], // first person: up to the hatch
    [[4.35, 0.12, 0.15], [4.15, 0.08, 0.05], [2.8, 0.0, 0.0], [2.8, 0.0, 0.0], 3.2, true], // the wheel turns, the hatch opens
    [[4.15, 0.08, 0.05], [1.4, 0.0, 0.0], [2.8, 0.0, 0.0], [0.0, 0.0, 0.0], 2.0, false], // in through the hatch
  ];
  function dock(key, back = false) {
    const m = modules[key]; if (!m) return Promise.resolve();
    const shots = back ? [
      [[1.4, 0, 0], [4.3, 0.1, 0], [0, 0, 0], [7, 0.3, 0], 2.4, false],                // out through the hatch, backwards
      [[4.3, 0.1, 0], [6.4, 0.6, 1.6], [2.8, 0, 0], [2.8, 0, 0], 2.6, true],           // the hatch closes behind
    ] : DOCK_SHOTS;
    return new Promise(resolve => { cine = { m, shots, t0: performance.now() / 1000, resolve, back }; });
  }
  const cA = new THREE.Vector3(), cB = new THREE.Vector3(), cL = new THREE.Vector3();
  function cineUpdate(t) {
    const { m, shots, t0, back } = cine;
    let k = t - t0, i = 0;
    while (i < shots.length && k > shots[i][4]) { k -= shots[i][4]; i++; }
    const total = shots.reduce((a, s) => a + s[4], 0), el = t - t0;
    if (i >= shots.length) { const r = cine.resolve; cine = null; hands.visible = true; r(); return false; }
    const [f, to, lf, lt, d, showHands] = shots[i], e = ease(Math.min(1, k / d));
    cA.fromArray(f).lerp(cB.fromArray(to), e); cL.fromArray(lf).lerp(cB.fromArray(lt), e);
    m.group.updateMatrixWorld();
    cam.position.copy(cA.applyMatrix4(m.group.matrixWorld));
    cam.lookAt(cL.applyMatrix4(m.group.matrixWorld));
    hands.visible = showHands;
    // the hatch: opens during shot 4 going in, closes during the last shot going out
    if (!back) m.setOpen(i < 3 ? 0 : i === 3 ? THREE.MathUtils.smoothstep(k, 0.9, d) : 1);
    else m.setOpen(i === 0 ? 1 : 1 - THREE.MathUtils.smoothstep(k, 0.6, d - 0.3));
    m.spin && m.spin(!back && i === 3 ? Math.min(1, k / 0.9) : back && i === 1 ? 1 - Math.min(1, k / 0.9) : (!back && i < 3 ? 0 : 1));
    // white-out as the camera passes the hatch
    flash = !back ? (i === 4 ? THREE.MathUtils.smoothstep(k, d * 0.45, d) : 0) : (i === 0 ? 1 - THREE.MathUtils.smoothstep(k, 0, 0.8) : 0);
    cineProgress = el / total;
    return true;
  }
  let flash = 0, cineProgress = 0;

  // ── his own arms: gloves on the jetpack's hand controllers, lit by the same Sun ──
  const handsTex = srgb('space/hands.webp');
  const handsMat = new THREE.MeshBasicMaterial({ map: handsTex, transparent: true, depthTest: false, depthWrite: false });
  const hands = new THREE.Mesh(new THREE.PlaneGeometry(1, 1344 / 714 > 0 ? 714 / 1344 : 1), handsMat);
  hands.renderOrder = 999; cam.add(hands);
  let handsBaseY = 0, handsDrop = 0, kick = 0, lowered = 0;
  function placeHands() {
    const d = 1, vh = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * d, vw = vh * cam.aspect;
    const w = phone ? vw * 1.25 : Math.min(vw * 0.72, vh * 1.3), h = w * 714 / 1344;
    hands.scale.set(w, w, 1);
    handsBaseY = -vh / 2 + h * (phone ? 0.05 : 0.09);
    handsDrop = h * 0.75;
    hands.position.set(0, handsBaseY, -d);
  }

  // ── jetpack gas ───────────────────────────────────────────────────────────
  const puffTex = smokeTexture();
  const PUFFS = 48, puffs = [];
  for (let i = 0; i < PUFFS; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0, depthWrite: false, color: 0xe9eef2 }));
    m.visible = false; cam.add(m); puffs.push({ m, life: 0, max: 1, v: new THREE.Vector3(), s0: 0.05, s1: 0.6 });
  }
  const NOZZLES = [V(-0.62, -0.42, -0.9), V(0.62, -0.42, -0.9), V(-0.7, 0.36, -1.0), V(0.7, 0.36, -1.0)];
  let puffIdx = 0, lastPuff = 0, onThrust = null;
  function emit(dirCam, strength) {
    // gas leaves opposite to the thrust: braking blows it forward into the view, speeding up blows it past you
    for (const n of NOZZLES) {
      for (let k = 0; k < 3; k++) {
        const pf = puffs[puffIdx++ % PUFFS];
        pf.m.position.copy(n).add(V((Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.06, 0));
        pf.v.copy(dirCam).multiplyScalar(-(1.6 + Math.random() * 1.4) * strength).add(V(n.x * 0.5, n.y * 0.3, 0).multiplyScalar(0.6 + Math.random()));
        pf.life = 0; pf.max = 0.55 + Math.random() * 0.45; pf.s0 = 0.04 + Math.random() * 0.04; pf.s1 = 0.5 + Math.random() * 0.5;
        pf.m.material.rotation = Math.random() * 6.28; pf.m.visible = true;
      }
    }
    onThrust && onThrust(strength);
    kick = Math.min(1, 0.4 + strength * 0.5);
  }

  // ── post: bloom for the Sun and the glints, then a little film grain ─────
  // multisampled target: smooth edges on the station and the displays, even on 1366x768 screens
  const lowRes = devicePixelRatio < 1.5;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: phone ? 2 : 4 }));
  const farPass = new RenderPass(far, farCam);
  const nearPass = new RenderPass(near, cam); nearPass.clear = false; nearPass.clearDepth = true;
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), phone ? 0.5 : 0.65, 0.55, 0.92);
  // the helmet: a curved visor (a little barrel distortion and colour fringing at the edges), its dark rim,
  // a soft reflection of the Sun on the inside of the glass, faint breath fog at the bottom, film grain
  const visor = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uFlash: { value: 0 }, uT: time, uAmt: { value: lowRes ? 0.0 : (phone ? 0.02 : 0.025) }, uAspect: { value: 1.6 }, uFog: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uT, uAmt, uAspect, uFog, uFlash; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT*7.0) * 43758.5453); }
      vec2 barrel(vec2 uv, float k){ vec2 d = uv - 0.5; d.x *= uAspect; float r2 = dot(d, d); d *= 1.0 + k * r2; d.x /= uAspect; return 0.5 + d; }
      void main(){
        vec3 c;
        c.r = texture2D(tDiffuse, barrel(vUv, 0.0515)).r;
        c.g = texture2D(tDiffuse, barrel(vUv, 0.050)).g;
        c.b = texture2D(tDiffuse, barrel(vUv, 0.0485)).b;
        vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
        // the visor's edge: an ellipse wider than tall, darker toward the top corners
        float e = length(q * vec2(0.6, 0.95));
        float rim = smoothstep(0.47, 0.64, e);
        c *= 1.0 - rim * 0.96;
        float bevel = smoothstep(0.035, 0.0, abs(e - 0.5)) * (0.4 + 0.6 * smoothstep(0.2, 0.8, vUv.y));
        c += vec3(0.05, 0.055, 0.06) * bevel; // light caught by the visor's edge
        // the Sun's reflection on the inside of the glass, a faint arc at the upper left
        float arc = exp(-pow((length((vUv - vec2(0.12, 1.05)) * vec2(uAspect, 1.0)) - 0.62) * 9.0, 2.0)) * smoothstep(0.0, 0.5, vUv.y);
        c += vec3(0.07, 0.075, 0.08) * arc;
        // breath fog at the bottom of the visor, pulsing slowly
        float fog = smoothstep(0.32, 0.0, vUv.y) * (0.5 + 0.5 * sin(uT * 0.9)) * uFog;
        c = mix(c, vec3(0.55, 0.58, 0.62) * (0.2 + 0.8 * dot(c, vec3(0.33))), fog * 0.18);
        c += (h(vUv * 1000.0) - 0.5) * uAmt;
        c = mix(c, vec3(1.0, 0.86, 0.66), uFlash);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  composer.addPass(farPass); composer.addPass(nearPass); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(visor);

  // ── loop ──────────────────────────────────────────────────────────────────
  let target = 0, current = 0, mx = 0, my = 0, sx = 0, sy = 0, fps = 60, last = performance.now(), running = true;
  const vel = new THREE.Vector3(), prevPos = new THREE.Vector3(), prevVel = new THREE.Vector3(), acc = new THREE.Vector3();
  const look = new THREE.Vector3(), basis = new THREE.Matrix4(), qOrbit = new THREE.Quaternion();
  const qPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), PITCH);
  const up = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3();
  let first = true; const startT = performance.now() / 1000;

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    for (const c of [cam, farCam]) { c.aspect = w / h; c.updateProjectionMatrix(); }
    visor.uniforms.uAspect.value = w / h;
    placeHands();
  }
  resize();
  addEventListener('resize', resize);
  if (!phone) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(frame); } });

  function frame(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.1); last = now;
    fps += ((dt > 0 ? 1 / dt : 60) - fps) * 0.05;
    const t = now / 1000;
    time.value = reduce ? 0 : t;
    visor.uniforms.uFog.value = reduce ? 0 : 1;
    visor.uniforms.uFlash.value = flash;
    current += (target - current) * (reduce ? 1 : Math.min(1, dt * 2.6));
    sx += (mx - sx) * Math.min(1, dt * 2); sy += (my - sy) * Math.min(1, dt * 2);

    // near camera: the pose for this scroll position, a slow float, the mouse turns your head a little
    if (!(cine && cineUpdate(t))) {
      poseAt(current, cam.position, look);
      if (!reduce) { cam.position.x += Math.sin(t * 0.31) * 0.05; cam.position.y += Math.sin(t * 0.43) * 0.04; }
      cam.lookAt(look.x + sx * 2.2, look.y - sy * 1.4, look.z);
    }
    if (!reduce) cam.rotateZ(Math.sin(t * 0.21) * 0.012);

    // thrust from acceleration
    if (dt > 0) {
      vel.subVectors(cam.position, prevPos).divideScalar(dt);
      if (first) { vel.set(0, 0, 0); first = false; }
      acc.subVectors(vel, prevVel).divideScalar(dt);
      prevVel.lerp(vel, 0.5); prevPos.copy(cam.position);
      const a = acc.length();
      if (!reduce && !cine && a > 4 && now - lastPuff > 380) {
        lastPuff = now;
        const dirCam = acc.clone().normalize().applyQuaternion(cam.quaternion.clone().invert());
        emit(dirCam, Math.min(1.6, a / 14));
      }
    }
    for (const pf of puffs) {
      if (!pf.m.visible) continue;
      pf.life += dt; const k = pf.life / pf.max;
      if (k >= 1) { pf.m.visible = false; continue; }
      pf.m.position.addScaledVector(pf.v, dt); pf.v.multiplyScalar(1 - dt * 1.2);
      const s = pf.s0 + (pf.s1 - pf.s0) * Math.sqrt(k); pf.m.scale.set(s, s, s);
      pf.m.material.opacity = 0.42 * (1 - k) * Math.min(1, k * 8);
    }

    // far camera rides the orbit; its local frame is the near world's frame
    const theta = current * ORBIT_ARC;
    up.set(Math.sin(theta), Math.cos(theta), 0);
    fwd.set(Math.cos(theta), -Math.sin(theta), 0);
    right.crossVectors(fwd, up);
    basis.makeBasis(right, up, fwd.clone().negate());
    qOrbit.setFromRotationMatrix(basis).multiply(qPitch);
    farCam.position.copy(up).multiplyScalar(R + ALT);
    farCam.quaternion.copy(qOrbit).multiply(cam.quaternion);

    // sunlight in the near world follows the real Sun; it goes out after the sunset
    const sunNear = SUN_FAR.clone().applyQuaternion(qOrbit.clone().invert());
    const dip = Math.acos(R / (R + ALT));
    const elev = Math.asin(THREE.MathUtils.clamp(SUN_FAR.dot(up), -1, 1));
    const day = THREE.MathUtils.smoothstep(elev, -dip - 0.03, -dip + 0.06);
    sunLight.position.copy(cam.position).addScaledVector(sunNear, 50);
    sunLight.target.position.copy(cam.position);
    sunLight.intensity = 3.2 * day;
    sunLight.color.setRGB(1, 0.86 + 0.1 * day, 0.75 + 0.2 * day);
    earthShine.intensity = 0.25 + 0.4 * day;
    sun.visible = day > 0.02;
    const shade = 0.16 + 0.84 * day;
    handsMat.color.setRGB(shade, shade, shade * (0.92 + 0.08 * day));
    kick = Math.max(0, kick - dt * 2.2);
    hands.position.y = handsBaseY - lowered * handsDrop + (reduce ? 0 : Math.sin(t * 0.7) * 0.004 - kick * 0.018);
    hands.rotation.z = reduce ? 0 : kick * 0.01 * Math.sin(t * 9);
    if (now - lastTiles > 250) {
      lastTiles = now;
      const inv = earth.quaternion.clone().invert();
      tiles.update(farCam.position.clone().applyQuaternion(inv), SUN_FAR.clone().applyQuaternion(inv));
    }

    for (const key in displays) {
      const g = displays[key];
      if (!reduce && g.userData.base) g.position.y = g.userData.base.y + Math.sin(t * 0.5 + g.userData.base.z) * 0.03;
    }
    if (issRef && !reduce) issRef.rotation.y += dt * 0.004;
    for (const key in modules) modules[key].tick(t);

    // weak graphics card: after a few seconds at a low frame rate, drop the bloom (the most expensive pass)
    if (bloom.enabled && t - startT > 4 && t - startT < 12 && fps < 34) bloom.enabled = false;
    composer.render(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    setProgress(p) { target = p; },
    jump(p) { target = current = p; first = true; },
    addPanel, addModule, setStops, dock, skip() { if (cine) cine.t0 = -1e9; }, get docking() { return !!cine; }, get cineProgress() { return cineProgress; },
    hatchScreen(key) { const m = modules[key]; if (!m) return null; const v = m.hatchWorld().project(cam); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, z: v.z, d: cam.position.distanceTo(m.hatchWorld()) }; },
    onThrust(fn) { onThrust = fn; },
    distanceTo(key) { const g = displays[key]; return g ? cam.position.distanceTo(g.position) : null; },
    get fps() { return fps; },
  };
}

function smokeTexture() {
  const s = 128, c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x = s / 2 + (Math.random() - 0.5) * s * 0.35, y = s / 2 + (Math.random() - 0.5) * s * 0.35, r = s * (0.12 + Math.random() * 0.22);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
