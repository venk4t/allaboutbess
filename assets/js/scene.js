// All About BESS — stylized 3D storage site. Matte, single-accent, germandex palette.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const COL = {
  bg: 0xf5f5f3, ground: 0xe7e7e4, pad: 0xdfdfdc,
  shell: 0xfbfbfa, shellDark: 0xd8d8d5, hvac: 0xc9c9c6,
  pcs: 0xdcdcda, transformer: 0x8e948f, fin: 0x7a807b,
  building: 0xefefec, roof: 0x6e6e6e, fence: 0x9a9a97,
  tank: 0xececea, pylon: 0x8a8a87, accent: 0xd9b63a, dark: 0x141414
};

const groups = {};   // named highlight groups
let renderer, scene, camera, controls, tween = null, hi = null, hiMats = [];

function box(w, h, d, c, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0.05 }));
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, c, x, y, z, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg),
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0.05 }));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  return m;
}

function makeContainer() {
  // one BESS container: shell, end doors, HVAC cabinet on the side
  const g = new THREE.Group();
  g.add(box(12, 3, 3, COL.shell, 0, 1.5, 0));
  g.add(box(0.3, 2.6, 2.6, COL.shellDark, 6.05, 1.4, 0));      // end doors
  g.add(box(1.6, 1.6, 0.5, COL.hvac, -4.4, 1.1, 1.62));        // HVAC unit
  for (let i = -4; i <= 4; i += 2) {                            // side vents
    g.add(box(1.1, 0.5, 0.1, COL.shellDark, i, 2.35, 1.55));
  }
  return g;
}
function makePcs() {
  // inverter skid + transformer with bushings
  const g = new THREE.Group();
  g.add(box(4.5, 2.6, 2.6, COL.pcs, 0, 1.3, 0));
  g.add(box(2.2, 2.8, 2.2, COL.transformer, 4.2, 1.4, 0));
  for (let i = -1; i <= 1; i++) g.add(box(0.18, 2.4, 2.0, COL.fin, 4.2 + i * 0.55, 1.4, 0));
  for (let i = -1; i <= 1; i++) g.add(cyl(0.09, 0.09, 1.0, COL.dark, 4.2 + i * 0.6, 3.3, -0.6));
  return g;
}
function makeBuilding() {
  const g = new THREE.Group();
  g.add(box(7, 3.4, 4.5, COL.building, 0, 1.7, 0));
  g.add(box(7.6, 0.3, 5.1, COL.roof, 0, 3.55, 0));
  g.add(box(1.1, 2.2, 0.15, COL.roof, 2.2, 1.1, 2.28));        // door
  g.add(cyl(0.06, 0.06, 5, COL.pylon, -2.6, 6, -1.2));         // antenna mast
  g.add(box(1.0, 0.12, 0.12, COL.pylon, -2.6, 8.1, -1.2));
  return g;
}
function makePylon() {
  const g = new THREE.Group();
  const h = 16;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const leg = cyl(0.09, 0.16, h, COL.pylon, sx * 1.4, h / 2, sz * 1.4);
    leg.rotation.z = sx * 0.06; leg.rotation.x = -sz * 0.06;
    g.add(leg);
  }
  g.add(box(7.5, 0.25, 0.25, COL.pylon, 0, h * 0.82, 0));
  g.add(box(6.0, 0.25, 0.25, COL.pylon, 0, h * 0.66, 0));
  g.add(box(2.9, 0.2, 2.9, COL.pylon, 0, h * 0.45, 0));
  return g;
}

export function initScene(canvas, captionEl) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.bg);
  scene.fog = new THREE.Fog(COL.bg, 90, 190);

  camera = new THREE.PerspectiveCamera(42, 2, 0.1, 400);
  camera.position.set(46, 34, 52);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d8d4, 1.05));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(38, 55, 24);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 160 });
  scene.add(sun);

  // ground + pad
  const ground = new THREE.Mesh(new THREE.CircleGeometry(130, 48),
    new THREE.MeshStandardMaterial({ color: COL.ground, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);
  scene.add(box(86, 0.5, 52, COL.pad, 0, 0.25, 0));

  // battery containers: two rows of three
  groups.batteries = new THREE.Group(); groups.enclosures = new THREE.Group();
  const rowZ = [-8, 4];
  rowZ.forEach((z, r) => {
    for (let i = 0; i < 3; i++) {
      const c = makeContainer();
      c.position.set(-24 + i * 16, 0.5, z);
      groups.batteries.add(c);
      if (r === 0 && i === 0) { const c2 = c.clone(); groups.enclosures.add(c2); c2.visible = false; }
    }
  });
  scene.add(groups.batteries);

  // PCS skids between the rows and the transformers
  groups.pcs = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const p = makePcs();
    p.position.set(-24 + i * 16, 0.5, 12.5);
    groups.pcs.add(p);
  }
  scene.add(groups.pcs);

  // control building
  groups.controls = makeBuilding();
  groups.controls.position.set(-32, 0.5, 18);
  scene.add(groups.controls);

  // fire water tank + hydrant
  groups.safety = new THREE.Group();
  groups.safety.add(cyl(2.6, 2.6, 5.4, COL.tank, 0, 3.2, 0));
  groups.safety.add(cyl(2.7, 2.7, 0.5, COL.roof, 0, 6.1, 0));
  groups.safety.add(cyl(0.25, 0.25, 1.1, COL.accent, 3.4, 0.55, 1.8, 10));
  groups.safety.position.set(30, 0.5, 18);
  scene.add(groups.safety);

  // grid: transformer, meter cabinet, pylon
  groups.grid = new THREE.Group();
  groups.grid.add(box(4.2, 3.6, 3.2, COL.transformer, 0, 1.8, 0));
  for (let i = -2; i <= 2; i++) groups.grid.add(box(0.2, 3.2, 2.8, COL.fin, i * 0.62, 1.8, 0));
  for (let i = -1; i <= 1; i++) groups.grid.add(cyl(0.1, 0.1, 1.4, COL.dark, i * 0.8, 4.3, -0.8));
  const meter = box(1.4, 1.8, 0.9, COL.building, 4.0, 0.9, 1.5); // revenue meter cabinet
  groups.grid.add(meter);
  const pyl = makePylon(); pyl.position.set(12, 0, -2);
  groups.grid.add(pyl);
  groups.grid.position.set(26, 0.5, -12);
  scene.add(groups.grid);
  groups.revenue = new THREE.Group();
  groups.revenue.add(meter.clone()); groups.revenue.children[0].visible = false;
  scene.add(groups.revenue);

  // fence
  groups.fence = new THREE.Group();
  const fx = 43, fz = 26;
  for (let x = -fx; x <= fx; x += 4) { groups.fence.add(cyl(0.07, 0.07, 2.2, COL.fence, x, 1.6, -fz, 6)); groups.fence.add(cyl(0.07, 0.07, 2.2, COL.fence, x, 1.6, fz, 6)); }
  for (let z = -fz; z <= fz; z += 4) { groups.fence.add(cyl(0.07, 0.07, 2.2, COL.fence, -fx, 1.6, z, 6)); groups.fence.add(cyl(0.07, 0.07, 2.2, COL.fence, fx, 1.6, z, 6)); }
  for (const zz of [-fz, fz]) { const r1 = box(2 * fx, 0.09, 0.09, COL.fence, 0, 2.5, zz); const r2 = box(2 * fx, 0.09, 0.09, COL.fence, 0, 1.6, zz); groups.fence.add(r1, r2); }
  for (const xx of [-fx, fx]) { const r1 = box(0.09, 0.09, 2 * fz, COL.fence, xx, 2.5, 0); const r2 = box(0.09, 0.09, 2 * fz, COL.fence, xx, 1.6, 0); groups.fence.add(r1, r2); }
  scene.add(groups.fence);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.49; controls.minDistance = 8; controls.maxDistance = 150;
  controls.target.set(0, 2, 0);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w * renderer.getPixelRatio() || canvas.height !== h * renderer.getPixelRatio()) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t0 = performance.now();
  (function animate(now) {
    requestAnimationFrame(animate);
    resize();
    if (tween) {
      const k = Math.min(1, (now - tween.start) / (reduced ? 0 : tween.dur));
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(tween.fromP, tween.toP, e);
      controls.target.lerpVectors(tween.fromT, tween.toT, e);
      if (k >= 1) tween = null;
    }
    controls.update();
    renderer.render(scene, camera);
  })(t0);
}

function clearHi() {
  hiMats.forEach(m => { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; });
  hiMats = []; hi = null;
}
function highlight(name) {
  clearHi();
  const g = groups[name];
  if (!g) return;
  hi = name;
  g.traverse(o => {
    if (o.isMesh) { o.material.emissive.setHex(0xb98f12); o.material.emissiveIntensity = 0.28; hiMats.push(o.material); }
  });
}

// camera presets: pos/target per section, small variation per point index
const VIEWS = {
  site:       { pos: [46, 34, 52], tgt: [0, 2, 0], cap: 'The whole site' },
  batteries:  { pos: [-10, 8, -24], tgt: [-14, 2, -6], hi: 'batteries', cap: 'Battery containers' },
  enclosures: { pos: [-31, 4.5, -16], tgt: [-24, 2, -8], hi: 'batteries', cap: 'One enclosure, up close' },
  pcs:        { pos: [-8, 6, 24], tgt: [-14, 2, 12.5], hi: 'pcs', cap: 'Power conversion units' },
  controls:   { pos: [-40, 7, 30], tgt: [-32, 3, 18], hi: 'controls', cap: 'The control building' },
  project:    { pos: [52, 42, 58], tgt: [0, 1, 0], cap: 'Site layout, from above' },
  revenue:    { pos: [34, 6, 4], tgt: [30, 2, -10.5], hi: 'grid', cap: 'The revenue meter' },
  safety:     { pos: [38, 9, 30], tgt: [30, 3, 18], hi: 'safety', cap: 'Fire water and spacing' },
  grid:       { pos: [42, 12, 4], tgt: [34, 6, -13], hi: 'grid', cap: 'Transformer and grid pylon' },
};

export function setView(key, captionEl) {
  const [sec, idxRaw] = key.split('-');
  const idx = parseInt(idxRaw || '0', 10) || 0;
  const v = VIEWS[sec] || VIEWS.site;
  const off = idx * 1.6; // slight drift per point so consecutive clicks feel alive
  const toP = new THREE.Vector3(v.pos[0] + off, v.pos[1] + idx * 0.5, v.pos[2] - off);
  const toT = new THREE.Vector3(v.tgt[0] + idx * 1.2, v.tgt[1], v.tgt[2]);
  tween = { start: performance.now(), dur: 900, fromP: camera.position.clone(), fromT: controls.target.clone(), toP, toT };
  if (v.hi) highlight(v.hi); else clearHi();
  if (captionEl) captionEl.textContent = v.cap;
}
