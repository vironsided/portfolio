// Sharp ground, like a map app: NASA GIBS imagery in Web Mercator tiles, loaded only where the camera looks,
// finer near the astronaut and coarser toward the horizon. Day: Blue Marble Next Generation (~600 m/px).
// Night: VIIRS Black Marble 2016. Public NASA data, served with CORS by gibs.earthdata.nasa.gov.
import * as THREE from 'three';

const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best';
const DAY = z => `${GIBS}/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/${z}`;
const NIGHT = z => `${GIBS}/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/${z}`;
const MAXZ = 8, MINZ = 2, LIMIT = 420;

const lat = (y, n) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n)));
export const ll = (latR, lonDeg, out = new THREE.Vector3()) => {
  const u = (lonDeg + 180) / 360 * Math.PI * 2;
  return out.set(-Math.cos(u) * Math.cos(latR), Math.sin(latR), Math.sin(u) * Math.cos(latR));
};

export function createTiles({ R, parent, material, phone }) {
  const group = new THREE.Group(); parent.add(group);
  const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
  const cache = new Map(); let tick = 0;
  const split = phone ? 0.42 : 0.3;

  function bounds(z, x, y) {
    const n = 2 ** z, lon0 = x / n * 360 - 180, lon1 = (x + 1) / n * 360 - 180;
    const la0 = lat(y, n), la1 = lat(y + 1, n);
    const c = ll((la0 + la1) / 2, (lon0 + lon1) / 2).multiplyScalar(R);
    const corners = [ll(la0, lon0), ll(la0, lon1), ll(la1, lon0), ll(la1, lon1)].map(v => v.multiplyScalar(R));
    const r = Math.max(...corners.map(v => v.distanceTo(c)));
    return { c, r, size: corners[0].distanceTo(corners[3]) };
  }

  function make(z, x, y) {
    const n = 2 ** z, N = z <= 3 ? 32 : z <= 5 ? 16 : 8;
    const pos = [], uv = [], guv = [], idx = [];
    const v = new THREE.Vector3();
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const fx = (x + i / N) / n, fy = (y + j / N) / n;
      const lonD = fx * 360 - 180, laR = lat(fy * n, n);
      ll(laR, lonD, v).multiplyScalar(R * 1.00002);
      pos.push(v.x, v.y, v.z); uv.push(i / N, 1 - j / N);
      guv.push((lonD + 180) / 360, (laR * 180 / Math.PI + 90) / 180);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('guv', new THREE.Float32BufferAttribute(guv, 2));
    g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const mat = material.clone();
    for (const k of ['uT', 'uSun', 'uBRC', 'uNight']) if (material.uniforms[k]) mat.uniforms[k] = material.uniforms[k];
    mat.uniforms.uTile = { value: null }; mat.uniforms.uNightTile = { value: null }; mat.uniforms.uHasNight = { value: 0 };
    mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -2 - z;
    const mesh = new THREE.Mesh(g, mat); mesh.visible = false; mesh.renderOrder = z;
    group.add(mesh);
    const t = { z, x, y, mesh, ready: false, used: 0, night: false };
    loader.load(`${DAY(z)}/${y}/${x}.jpeg`, tex => { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; mat.uniforms.uTile.value = tex; t.ready = true; }, undefined, () => { t.failed = true; });
    return t;
  }

  function wantNight(t, sunLocal) {
    if (t.night) return;
    const b = bounds(t.z, t.x, t.y);
    if (b.c.clone().normalize().dot(sunLocal) > 0.3) return;
    t.night = true;
    loader.load(`${NIGHT(t.z)}/${t.y}/${t.x}.png`, tex => { tex.colorSpace = THREE.SRGBColorSpace; t.mesh.material.uniforms.uNightTile.value = tex; t.mesh.material.uniforms.uHasNight.value = 1; });
  }

  // choose the tiles for this camera position (in the Earth's own frame)
  function update(camLocal, sunLocal) {
    tick++;
    const dist = camLocal.length(), camDir = camLocal.clone().normalize();
    const horizon = Math.acos(Math.min(1, R / dist));
    const leaves = [];
    const visit = (z, x, y) => {
      const b = bounds(z, x, y);
      const ang = Math.acos(THREE.MathUtils.clamp(b.c.clone().normalize().dot(camDir), -1, 1));
      if (ang - Math.asin(Math.min(1, b.r / R)) > horizon + 0.03) return;
      const d = Math.max(camLocal.distanceTo(b.c) - b.r * 0.7, 0.02);
      if (z < MAXZ && b.size / d > split) { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) visit(z + 1, x * 2 + i, y * 2 + j); }
      else leaves.push([z, x, y]);
    };
    const n0 = 2 ** MINZ;
    for (let x = 0; x < n0; x++) for (let y = 0; y < n0; y++) visit(MINZ, x, y);

    const show = new Set();
    for (const [z, x, y] of leaves) {
      const k = `${z}/${x}/${y}`;
      let t = cache.get(k); if (!t) { t = make(z, x, y); cache.set(k, t); }
      t.used = tick; wantNight(t, sunLocal);
      if (t.ready) { show.add(t); continue; }
      // until a tile arrives, show its nearest loaded ancestor
      for (let zz = z - 1, xx = x >> 1, yy = y >> 1; zz >= MINZ; zz--, xx >>= 1, yy >>= 1) {
        const a = cache.get(`${zz}/${xx}/${yy}`); if (a && a.ready) { a.used = tick; show.add(a); break; }
      }
    }
    for (const t of cache.values()) t.mesh.visible = show.has(t);
    if (cache.size > LIMIT) {
      const old = [...cache.values()].filter(t => t.used < tick).sort((a, b) => a.used - b.used).slice(0, cache.size - LIMIT);
      for (const t of old) {
        t.mesh.geometry.dispose(); const u = t.mesh.material.uniforms;
        if (u.uTile.value) u.uTile.value.dispose(); if (u.uNightTile.value) u.uNightTile.value.dispose();
        t.mesh.material.dispose(); group.remove(t.mesh); cache.delete(`${t.z}/${t.x}/${t.y}`);
      }
    }
    return { leaves: leaves.length, shown: show.size };
  }
  return { update, group };
}
