// A small pressurised module for one project: quilted thermal blankets (MLI), berthing rings with bolts,
// an end bulkhead with a hinged hatch, EVA handrails, a lit window, nav lights and the project's patch.
// Axis along local X; the hatch end is +X. Units are metres.
import * as THREE from 'three';

const LEN = 5.4, RAD = 1.75;

// quilted blanket: a height map (pillows between stitched seams) -> colour + normal map.
// The height and normal maps are the same for every module, so they are made once and shared.
const SMALL = matchMedia('(max-width: 760px)').matches;
let shared = null;
function blanketBase() {
  if (shared) return shared;
  const W = SMALL ? 1024 : 2048, H = W / 2;
  const hc = document.createElement('canvas'); hc.width = W; hc.height = H;
  const h = hc.getContext('2d');
  h.scale(W / 2048, H / 1024);
  const SW = 2048, SH = 1024;
  h.fillStyle = '#808080'; h.fillRect(0, 0, SW, SH);
  const cols = 9, rows = 3, pw = SW / cols, ph = SH / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = i * pw, y = j * ph;
    const g = h.createRadialGradient(x + pw / 2, y + ph / 2, 4, x + pw / 2, y + ph / 2, Math.max(pw, ph) * 0.62);
    g.addColorStop(0, '#d0d0d0'); g.addColorStop(0.75, '#9a9a9a'); g.addColorStop(1, '#5a5a5a');
    h.fillStyle = g; h.fillRect(x + 3, y + 3, pw - 6, ph - 6);
    // wrinkles: a few soft diagonal folds per pillow
    for (let k = 0; k < 4; k++) {
      h.strokeStyle = `rgba(${Math.random() < 0.5 ? '40,40,40' : '230,230,230'},0.10)`; h.lineWidth = 6 + Math.random() * 10;
      h.beginPath(); const a = x + Math.random() * pw, b = y + Math.random() * ph;
      h.moveTo(a, b); h.quadraticCurveTo(a + (Math.random() - 0.5) * pw, b + (Math.random() - 0.5) * ph, a + (Math.random() - 0.5) * pw, b + (Math.random() - 0.5) * ph); h.stroke();
    }
  }
  // seams between blankets, and the quilting stitch lines inside each blanket (a diamond grid)
  h.fillStyle = '#4a4a4a';
  for (let i = 0; i <= cols; i++) h.fillRect(i * pw - 2, 0, 4, SH);
  for (let j = 0; j <= rows; j++) h.fillRect(0, j * ph - 2, SW, 4);
  h.strokeStyle = 'rgba(90,90,90,0.55)'; h.lineWidth = 2;
  for (let d = -SH; d < SW + SH; d += 74) { h.beginPath(); h.moveTo(d, 0); h.lineTo(d + SH, SH); h.stroke(); h.beginPath(); h.moveTo(d, SH); h.lineTo(d + SH, 0); h.stroke(); }
  // normal map from the height map
  const src = h.getImageData(0, 0, W, H).data, nc = document.createElement('canvas'); nc.width = W; nc.height = H;
  const nx = nc.getContext('2d'), out = nx.createImageData(W, H), o = out.data;
  const at = (x, y) => src[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
  const k = 2.2 * W / 2048;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k;
    const l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    o[i] = (-dx / l * 0.5 + 0.5) * 255; o[i + 1] = (dy / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255;
  }
  nx.putImageData(out, 0, 0);
  const normalMap = new THREE.CanvasTexture(nc); normalMap.anisotropy = 8;
  // per-blanket tints, also shared so every module has the same weathering
  const tints = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const t = Math.random(); tints.push(t < 0.15 ? 'rgba(214,196,150,0.35)' : t < 0.3 ? 'rgba(255,255,255,0.25)' : null); }
  shared = { W, H, hc, normalMap, cols, rows, pw, ph, tints };
  return shared;
}

// the colour map: base cloth, tints, the height map multiplied in, stitches, grime, and this module's patch
function blanketMaps(patch, u = 0) {
  const { W, H, hc, normalMap, cols, rows, pw, ph, tints } = blanketBase();
  // colour
  const cc = document.createElement('canvas'); cc.width = W; cc.height = H;
  const c = cc.getContext('2d');
  c.globalAlpha = 1; c.fillStyle = '#e4e1da'; c.fillRect(0, 0, W, H);
  c.globalAlpha = 0.28; c.globalCompositeOperation = 'multiply'; c.drawImage(hc, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  c.save(); c.scale(W / 2048, H / 1024);
  const SW = 2048, SH = 1024;
  tints.forEach((f, n) => { if (!f) return; c.fillStyle = f; c.fillRect(Math.floor(n / rows) * pw, (n % rows) * ph, pw, ph); });
  c.fillStyle = 'rgba(110,104,95,0.55)';
  for (let i = 0; i <= cols; i++) for (let y = 8; y < SH; y += 26) c.fillRect(i * pw - 1, y, 2, 8);
  for (let j = 0; j <= rows; j++) for (let x = 8; x < SW; x += 26) c.fillRect(x, j * ph - 1, 8, 2);
  // grime near the rings
  const gr = c.createLinearGradient(0, 0, 0, SH);
  gr.addColorStop(0, 'rgba(60,55,45,0.18)'); gr.addColorStop(0.12, 'rgba(0,0,0,0)'); gr.addColorStop(0.88, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,55,45,0.18)');
  c.fillStyle = gr; c.fillRect(0, 0, SW, SH);
  if (patch) { patch(c, u * SW, SH * 0.5); if (u === 0) patch(c, SW, SH * 0.5); }   // u = 0 faces the module's +Z side, u = 0.5 its -Z side
  c.restore();
  const map = new THREE.CanvasTexture(cc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return { map, normalMap };
}

// the project's mission patch, drawn into the blanket texture
export function patchPainter({ title, sub, mark }) {
  return (c, cx, cy) => {
    const r = 170;
    c.save(); c.translate(cx, cy); c.rotate(-Math.PI / 2);   // the texture's y runs along the module, so turn the patch upright
    c.fillStyle = '#0c0f14'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.lineWidth = 14; c.strokeStyle = '#ffb547'; c.stroke();
    c.lineWidth = 3; c.strokeStyle = '#e9edf2'; c.beginPath(); c.arc(0, 0, r - 22, 0, 7); c.stroke();
    if (mark) mark(c, r);
    c.fillStyle = '#e9edf2'; c.font = '600 44px Inter, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(title, 0, r * 0.52);
    c.font = '500 22px "JetBrains Mono", monospace'; c.fillStyle = '#ffb547';
    c.fillText(sub, 0, -r * 0.62);
    c.restore();
  };
}

let plainMaps = null;
export function createModule({ patch, face = 1, glow } = {}) {   // face: the local Z side the viewer sees (+1 or -1)
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 0.85, roughness: 0.34 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x55595f, metalness: 0.8, roughness: 0.45 });
  const rail = new THREE.MeshStandardMaterial({ color: 0xd8a63a, metalness: 0.7, roughness: 0.35 });
  const { map, normalMap } = blanketMaps(patch, face > 0 ? 0 : 0.5);
  const blanket = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.82, metalness: 0.02 });
  const plain = plainMaps || (plainMaps = blanketMaps(null));
  const blanketPlain = new THREE.MeshStandardMaterial({ map: plain.map, normalMap: plain.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.82, metalness: 0.02 });

  // body: the cylinder lies along X
  const body = new THREE.Mesh(new THREE.CylinderGeometry(RAD, RAD, LEN, 96, 1, true), blanket);
  body.rotation.z = Math.PI / 2; g.add(body);

  // berthing rings with bolt heads at both ends, and a mid band
  const bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 8), darkMetal, 3 * 40);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1);
  let bi = 0;
  for (const [x, w] of [[-LEN / 2, 0.22], [LEN / 2, 0.26], [0, 0.08]]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(RAD + 0.06, RAD + 0.06, w, 96), x === 0 ? darkMetal : metal);
    ring.rotation.z = Math.PI / 2; ring.position.x = x; g.add(ring);
    for (let k = 0; k < 40; k++) {
      const a = k / 40 * Math.PI * 2, n = new THREE.Vector3(0, Math.cos(a), Math.sin(a));
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      m4.compose(new THREE.Vector3(x, 0, 0).addScaledVector(n, RAD + 0.08), q, s1);
      bolts.setMatrixAt(bi++, m4);
    }
  }
  g.add(bolts);

  // aft end: a shallow dome and a small antenna dish
  const dome = new THREE.Mesh(new THREE.SphereGeometry(RAD, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), blanketPlain);
  dome.scale.y = 0.42; dome.rotation.z = Math.PI / 2; dome.position.x = -LEN / 2; g.add(dome);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 12), metal);
  mast.rotation.z = Math.PI / 2; mast.position.x = -LEN / 2 - 0.95; g.add(mast);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 12, 0, Math.PI * 2, 0, 0.9), new THREE.MeshStandardMaterial({ color: 0xe8e6e0, metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide }));
  dish.rotation.z = Math.PI / 2; dish.position.x = -LEN / 2 - 1.35; g.add(dish);

  // fore bulkhead with the hatch
  const fore = new THREE.Group(); fore.position.x = LEN / 2 + 0.13; g.add(fore);
  const bulk = new THREE.Mesh(new THREE.CylinderGeometry(RAD, RAD, 0.06, 96), new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.75, roughness: 0.42, emissive: 0x1a1d22 }));
  bulk.rotation.z = Math.PI / 2; fore.add(bulk);
  const hs = new THREE.Shape(), hw = 0.62, hh = 0.78, cr = 0.18;
  hs.moveTo(-hw + cr, -hh); hs.lineTo(hw - cr, -hh); hs.quadraticCurveTo(hw, -hh, hw, -hh + cr); hs.lineTo(hw, hh - cr);
  hs.quadraticCurveTo(hw, hh, hw - cr, hh); hs.lineTo(-hw + cr, hh); hs.quadraticCurveTo(-hw, hh, -hw, hh - cr); hs.lineTo(-hw, -hh + cr); hs.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  const frameShape = new THREE.Shape(); frameShape.absarc(0, 0, 1.0, 0, Math.PI * 2); frameShape.holes.push(hs);
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), metal);
  frame.rotation.y = Math.PI / 2; frame.position.x = 0.02; fore.add(frame);
  // the light inside, seen through the opening
  const inside = new THREE.Mesh(new THREE.ShapeGeometry(hs), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.9) }));
  inside.rotation.y = Math.PI / 2; inside.position.x = -0.05; fore.add(inside);
  // the warm light from inside is one shared light, moved to whichever module is opening (lights are costly)
  // a floodlight lamp above the hatch; its light is faked by a lighter bulkhead, so it costs nothing per frame
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.2, 3.5) }));
  lamp.position.set(0.12, 1.32, 0); fore.add(lamp);
  // the door swings on a hinge at its left edge (+Z side when seen from outside)
  const hinge = new THREE.Group(); hinge.position.set(0.11, 0, hw); fore.add(hinge);
  const door = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), metal);
  door.rotation.y = Math.PI / 2; door.position.set(0, 0, -hw); hinge.add(door);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 12, 40), darkMetal);
  wheel.rotation.y = Math.PI / 2; wheel.position.set(0.11, 0.05, -hw); hinge.add(wheel);
  for (let k = 0; k < 3; k++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 8), darkMetal);
    spoke.position.copy(wheel.position); spoke.rotation.x = k * Math.PI / 3; hinge.add(spoke);
  }
  const port = new THREE.Mesh(new THREE.CircleGeometry(0.09, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, 0.65) }));
  port.rotation.y = Math.PI / 2; port.position.set(0.115, 0.48, -hw); hinge.add(port);

  // handrails: yellow U-bars along the body and around the hatch
  const railGeo = (len) => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.14, 0.04), new THREE.Vector3(0, 0.16, len / 2), new THREE.Vector3(0, 0.14, len - 0.04), new THREE.Vector3(0, 0, len)]);
    return new THREE.TubeGeometry(c, 40, 0.022, 10, false);
  };
  const addRail = (x, angle, len) => {
    const r = new THREE.Mesh(railGeo(len), rail);
    const n = new THREE.Vector3(0, Math.cos(angle), Math.sin(angle));
    r.position.set(x - len / 2, 0, 0).addScaledVector(n, RAD + 0.03);
    r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    r.rotateOnWorldAxis(n, 0); r.rotateY(Math.PI / 2);
    g.add(r);
  };
  for (const a of [Math.PI / 2 + 0.5, Math.PI / 2 - 0.5, -Math.PI / 2 + 0.4]) { addRail(-1.2, a, 1.3); addRail(1.0, a, 1.3); }
  for (const [y, z, len, rot] of [[1.0, 0, 0.9, 0], [-1.0, 0, 0.9, 0], [0, 1.05, 0.9, Math.PI / 2], [0, -1.05, 0.9, Math.PI / 2]]) {
    const r = new THREE.Mesh(railGeo(len), rail);
    r.rotation.set(rot, 0, -Math.PI / 2); r.position.set(0.06, y - (rot ? 0 : 0), z - (rot ? 0 : len / 2));
    if (rot) { r.position.y = y - len / 2; r.position.z = z; }
    fore.add(r);
  }

  // a round window on the side that faces the path, warm light behind it
  const win = new THREE.Group(); win.position.set(-1.7, 0.45, face * RAD); if (face < 0) win.rotation.y = Math.PI; g.add(win);
  const winRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 16, 48), metal); win.add(winRing);
  const winGlass = new THREE.Mesh(new THREE.CircleGeometry(0.25, 40), new THREE.MeshPhysicalMaterial({ color: 0x0a0a0a, emissive: new THREE.Color(1.0, 0.62, 0.28), emissiveIntensity: 0.9, roughness: 0.05, metalness: 0, clearcoat: 1 }));
  winGlass.position.z = 0.01; win.add(winGlass);

  // nav lights
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.3, 0.2) }));
  red.position.set(LEN / 2, RAD + 0.1, 0); g.add(red);
  const green = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 4, 0.6) }));
  green.position.set(LEN / 2, -RAD - 0.1, 0); g.add(green);

  let open = 0;
  return {
    group: g,
    hatchWorld: (v = new THREE.Vector3()) => fore.localToWorld(v.set(0.4, 0, 0)),
    setOpen(k) {
      open = k; hinge.rotation.y = -k * 1.9;
      if (glow) { if (glow.parent !== fore) { fore.add(glow); glow.position.set(0.6, 0, 0); } glow.intensity = k * 6; }
    },
    spin(k) { wheel.rotation.x = k * Math.PI * 1.5; },
    tick(t) {
      const blink = (Math.sin(t * 3.1) > 0.92) ? 1 : 0.05, blink2 = (Math.sin(t * 3.1 + 2) > 0.92) ? 1 : 0.05;
      red.material.color.setRGB(4 * blink, 0.3 * blink, 0.2 * blink); green.material.color.setRGB(0.3 * blink2, 4 * blink2, 0.6 * blink2);
      winGlass.material.emissiveIntensity = 0.85 + Math.sin(t * 0.7) * 0.05;
    },
    get open() { return open; },
  };
}
