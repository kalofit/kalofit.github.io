// Kalo pet — a 3D buddy that mirrors how well you keep up with Kalo.
// State: fat, muscle, neglect, mood, under (0..1), stage ('young'|'adult'|'legend'), scene, look {kind, variant, main, second, eye}, acc [{id, color}].
import * as THREE from 'three';
import { buildCritter, SPECIES, ACC_SLOT } from './critter.js?v=6';
export { SPECIES, ACC_SLOT };

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

let R = null; // the one live scene, moved between page redraws

function makeTextTexture(text, color = '#fff', size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = color; g.font = `900 ${size * 0.7}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, size / 2, size / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function heartTexture() {
  const s = 128, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
  g.fillStyle = '#ff5c8a'; g.beginPath(); g.moveTo(64, 112);
  g.bezierCurveTo(10, 72, 8, 28, 40, 22); g.bezierCurveTo(56, 19, 64, 34, 64, 40); g.bezierCurveTo(64, 34, 72, 19, 88, 22); g.bezierCurveTo(120, 28, 118, 72, 64, 112); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function glowTexture(rgb = '255,255,255') {
  const s = 64, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},.6)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, s, s); return new THREE.CanvasTexture(c);
}
function gradTex(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...o });
function shadowTexture() {
  const s = 128, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s); return new THREE.CanvasTexture(c);
}

async function build() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement; canvas.className = 'pet-canvas';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(1.12, 0.82, 1.66); camera.lookAt(0, 0.36, 0);

  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x3a3140, 1.3); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(3, 5, 4); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9fc8ff, 1.4); rim.position.set(-4, 2, -3); scene.add(rim);

  // a little island: grass that dries out when the pet is neglected
  const island = new THREE.Group(); scene.add(island);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.05, 0.28, 48), new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 1 }));
  soil.position.y = -0.15; island.add(soil);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x6fcf6b, roughness: 0.9 });
  const grass = new THREE.Mesh(new THREE.CylinderGeometry(1.27, 1.27, 0.06, 48), grassMat); grass.position.y = 0.0; island.add(grass);
  const tufts = new THREE.Group(); island.add(tufts);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.2, r = 0.55 + Math.random() * 0.62;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14 + Math.random() * 0.08, 5), grassMat);
    tuft.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r); tuft.rotation.z = (Math.random() - 0.5) * 0.4; tufts.add(tuft);
  }
  const flowers = new THREE.Group(); island.add(flowers);
  [[0.85, 0.5, 0xffd60a], [-0.7, 0.75, 0xff7aa8], [-0.95, -0.35, 0xffffff], [0.6, -0.85, 0xb69cff]].forEach(([x, z, c]) => {
    const f = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16), new THREE.MeshStandardMaterial({ color: 0x3d8b3d })); stem.position.y = 0.1; f.add(stem);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); head.position.y = 0.19; f.add(head);
    f.position.set(x, 0, z); flowers.add(f);
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.035; scene.add(shadow);

  // ---- worlds: where the pet lives (meadow = the island above) ----
  const W = { meadow: { g: island, bg: null } };
  // space: floats over a little rock, stars all around, a ringed planet
  { const g = new THREE.Group(); scene.add(g);
    const pts = []; for (let i = 0; i < 600; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(12 + Math.random() * 6); pts.push(v.x, v.y, v.z); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.07 })));
    const planet = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 3), M(0xff9a62)); planet.position.set(-4.6, 2.4, -8); g.add(planet);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.55, 2.2, 56), new THREE.MeshStandardMaterial({ color: 0xffdcae, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); ring.rotation.set(1.25, 0.25, 0); planet.add(ring);
    const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), M(0xc9c3dc)); moon.position.set(2.8, 2.2, -3.6); g.add(moon);
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), M(0x8b82a6)); rock.scale.set(1.35, 0.38, 1.15); g.add(rock);
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.02, 8), M(0x6e668a)); const a = i * 1.3; c.position.set(Math.cos(a) * 0.4, 0.2, Math.sin(a) * 0.32); rock.add(c); c.scale.set(1 / 1.35, 1 / 0.38, 1 / 1.15); }
    W.space = { g, bg: gradTex([[0, '#07061a'], [0.55, '#191243'], [1, '#3b1e5e']]), sky: 0x9aa6ff, ground: 0x251a40, hemi: 1.0,
      tick: (t) => { planet.rotation.y = t * 0.05; rock.position.y = -0.32 + Math.sin(t * 1.3 + 1) * 0.04; rock.rotation.y = t * 0.1; g.children[0].rotation.y = t * 0.01; } };
  }
  // sea: a sandy islet with a palm tree in a moving sea
  { const g = new THREE.Group(); scene.add(g);
    const wg = new THREE.PlaneGeometry(18, 18, 44, 44); wg.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(wg, M(0x2aa6d6, { roughness: 0.25, metalness: 0.05 })); water.position.y = -0.1; g.add(water);
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.2, 0.3, 30), M(0xf3d79e)); sand.position.y = -0.12; g.add(sand);
    const palm = new THREE.Group(); palm.position.set(-0.62, 0.03, -0.42); g.add(palm);
    for (let i = 0; i < 6; i++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.058, 0.18, 7), M(0x9a6b3f)); seg.position.set(i * i * 0.006, 0.09 + i * 0.165, 0); seg.rotation.z = -0.06 * i; palm.add(seg); }
    const top = new THREE.Group(); top.position.set(0.2, 1.02, 0); palm.add(top);
    for (let i = 0; i < 7; i++) { const arm = new THREE.Group(); arm.rotation.y = (i / 7) * Math.PI * 2; top.add(arm);
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.62, 4), M(0x37a957)); leaf.scale.z = 0.28; leaf.rotation.z = -1.95; leaf.position.set(0.28, -0.07, 0); arm.add(leaf); }
    [[0.05, -0.06, 0.04], [-0.04, -0.07, -0.03]].forEach(([x, y, z]) => { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), M(0x6b4423)); c.position.set(x, y, z); top.add(c); });
    const ball = new THREE.Group(); ball.position.set(0.62, 0.13, 0.5); g.add(ball);
    [0xff4d5e, 0xffffff, 0x3d8bff, 0xffd23f].forEach((c, i) => ball.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10, i * Math.PI / 2, Math.PI / 2), M(c, { flatShading: false, roughness: 0.4 }))));
    const base = wg.attributes.position.array.slice();
    W.sea = { g, bg: gradTex([[0, '#4fc0ff'], [0.65, '#bfeaff'], [1, '#effaff']]), sky: 0xfff8e8, ground: 0x6f9fb5, hemi: 1.5,
      tick: (t) => { const a = wg.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 1] = Math.sin(base[i] * 1.4 + t * 1.6) * 0.035 + Math.cos(base[i + 2] * 1.2 + t * 1.2) * 0.035; wg.attributes.position.needsUpdate = true;
        top.rotation.z = Math.sin(t * 0.9) * 0.05; ball.rotation.y = t * 0.6; } };
  }
  // snow: a white island, pine trees, a snowman and falling snow
  { const g = new THREE.Group(); scene.add(g);
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.05, 0.28, 40), M(0xf2f7ff, { roughness: 1 })); isl.position.y = -0.11; g.add(isl);
    [[-0.85, -0.5, 1], [0.9, -0.55, 0.8], [-1.0, 0.35, 0.7]].forEach(([x, z, k]) => { const tr = new THREE.Group(); tr.position.set(x, 0.03, z); tr.scale.setScalar(k); g.add(tr);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 6), M(0x6b4a33)); trunk.position.y = 0.08; tr.add(trunk);
      [0, 1, 2].forEach((j) => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.3 - j * 0.07, 0.36, 7), M(0x2f6b50)); c.position.y = 0.3 + j * 0.2; tr.add(c);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17 - j * 0.04, 0.14, 7), M(0xffffff)); cap.position.y = 0.43 + j * 0.2; tr.add(cap); }); });
    const sm = new THREE.Group(); sm.position.set(0.78, 0.03, 0.5); g.add(sm);
    [[0.16, 0.14], [0.11, 0.37], [0.08, 0.54]].forEach(([r, y]) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), M(0xffffff, { flatShading: false })); b.position.y = y; sm.add(b); });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.1, 6), M(0xff8a2a)); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.54, 0.1); sm.add(nose);
    [-1, 1].forEach((d) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), M(0x111111)); e.position.set(d * 0.03, 0.57, 0.07); sm.add(e); });
    const flakes = []; for (let i = 0; i < 260; i++) flakes.push((Math.random() - 0.5) * 5, Math.random() * 3, (Math.random() - 0.5) * 5);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(flakes, 3));
    g.add(new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.9 })));
    W.snow = { g, bg: gradTex([[0, '#8fb8e0'], [1, '#e9f3fc']]), sky: 0xeaf4ff, ground: 0x8aa0b8, hemi: 1.45,
      tick: (t, dt) => { const a = fg.attributes.position.array; for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * (0.25 + (i % 7) * 0.03); a[i] += Math.sin(t + i) * dt * 0.05; if (a[i + 1] < 0) a[i + 1] = 3; } fg.attributes.position.needsUpdate = true; } };
  }
  // blossom: a cherry tree at sunset, petals drifting down
  { const g = new THREE.Group(); scene.add(g);
    const soil2 = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.05, 0.28, 48), M(0x6b4a33, { flatShading: false, roughness: 1 })); soil2.position.y = -0.15; g.add(soil2);
    const grass2 = new THREE.Mesh(new THREE.CylinderGeometry(1.27, 1.27, 0.06, 48), new THREE.MeshStandardMaterial({ color: 0x9ad88a, roughness: 0.9 })); g.add(grass2);
    const tree = new THREE.Group(); tree.position.set(-0.7, 0.03, -0.5); g.add(tree);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.9, 7), M(0x5a3a2a)); trunk.position.y = 0.45; trunk.rotation.z = 0.12; tree.add(trunk);
    [[0, 1.0, 0, 0.36], [0.28, 0.92, 0.1, 0.28], [-0.25, 0.95, -0.05, 0.28], [0.05, 1.2, -0.1, 0.27], [0.12, 0.9, -0.28, 0.24], [-0.1, 0.88, 0.26, 0.24]].forEach(([x, y, z, r], i) => {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), M(i % 2 ? 0xffc2d6 : 0xff9fbf)); b.position.set(x - 0.05, y, z); tree.add(b); });
    const pm = new THREE.MeshBasicMaterial({ color: 0xffb3cc, side: THREE.DoubleSide });
    const petals = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.03), pm); m.userData = { x: (Math.random() - 0.5) * 2.6, z: (Math.random() - 0.5) * 2.6, y: Math.random() * 2, s: 0.15 + Math.random() * 0.2, p: Math.random() * 6 }; g.add(m); return m; });
    W.sakura = { g, grass: grass2.material, bg: gradTex([[0, '#ffc49a'], [0.5, '#ffaecb'], [1, '#b99ae0']]), sky: 0xffe6ee, ground: 0x7a5a7a, hemi: 1.4,
      tick: (t, dt) => petals.forEach((m) => { const u = m.userData; u.y -= dt * u.s; if (u.y < 0.04) u.y = 2; m.position.set(u.x + Math.sin(t * 0.8 + u.p) * 0.2, u.y, u.z + Math.cos(t * 0.6 + u.p) * 0.15); m.rotation.set(t * 2 + u.p, t * 1.3 + u.p, 0); }) };
  }
  Object.values(W).forEach((w) => { w.g.visible = false; });


  const holder = new THREE.Group(); scene.add(holder);
  // a bubble helmet for space (sized in head units, added to the animal's head)
  const helmet = new THREE.Group(); helmet.position.set(0, 0.05, 0.25);
  helmet.add(new THREE.Mesh(new THREE.SphereGeometry(1.62, 28, 20), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false })));
  helmet.add(new THREE.Mesh(new THREE.SphereGeometry(1.64, 16, 12, 0.3, 0.7, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })));

  // particles: sparkles (legend), flies (neglect), hearts (petting), Zzz (asleep), rain cloud (sad)
  const fx = new THREE.Group(); scene.add(fx);
  const sparkMat = new THREE.SpriteMaterial({ map: glowTexture('255,220,120'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = Array.from({ length: 18 }, () => { const s = new THREE.Sprite(sparkMat); s.userData = { a: Math.random() * 6.28, r: 0.5 + Math.random() * 0.5, y: Math.random(), sp: 0.3 + Math.random() * 0.5 }; fx.add(s); return s; });
  const flyMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const flies = Array.from({ length: 4 }, (_, i) => { const f = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), flyMat); f.userData = { p: i * 1.7 }; fx.add(f); return f; });
  const zMat = new THREE.SpriteMaterial({ map: makeTextTexture('Z', '#cfe3ff'), transparent: true, depthWrite: false });
  const zs = Array.from({ length: 3 }, (_, i) => { const z = new THREE.Sprite(zMat.clone()); z.userData = { t: i / 3 }; fx.add(z); return z; });
  const cloud = new THREE.Group(); fx.add(cloud);
  const cloudM = new THREE.MeshStandardMaterial({ color: 0x8a93a6, roughness: 1 });
  [[0, 0, 0, 0.16], [0.15, 0.03, 0, 0.13], [-0.15, 0.02, 0, 0.12], [0.07, 0.1, 0, 0.12]].forEach(([x, y, z, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cloudM); m.position.set(x, y, z); cloud.add(m); });
  const drops = Array.from({ length: 6 }, (_, i) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07), new THREE.MeshBasicMaterial({ color: 0x7fb6ff })); d.userData = { t: i / 6, x: (Math.random() - 0.5) * 0.3 }; cloud.add(d); return d; });
  cloud.position.set(0.15, 1.35, 0);
  const heartMat = new THREE.SpriteMaterial({ map: heartTexture(), transparent: true, depthWrite: false });
  const hearts = [];


  const off = camera.position.clone().sub(new THREE.Vector3(0, 0.36, 0));
  const orbit = { dist: off.length(), yaw: Math.atan2(off.x, off.z), pitch: Math.asin(off.y / off.length()), vel: 0, target: new THREE.Vector3(0, 0.36, 0) };
  return { W, hemi, shadow, helmet, orbit, renderer, canvas, scene, camera, holder, rig: null, lookKey: '', accKey: '', sparks, flies, zs, cloud, drops, grassMat, tufts, flowers, hearts, heartMat,
    state: { fat: 0, muscle: 0, neglect: 0, mood: 0.7, under: 0, stage: 'adult', scene: 'meadow', look: { kind: 'dog', variant: 'golden' }, acc: [] }, cur: null, hop: 0, clock: new THREE.Clock(), raf: 0, t: 0 };
}

function applyState(r, s) { r.state = { ...r.state, ...s }; }

function frame() {
  const r = R; if (!r) return;
  r.raf = 0;
  if (!r.canvas.isConnected || document.hidden) return; // sleeps while off-screen; mount() wakes it
  const dt = Math.min(0.05, r.clock.getDelta()); r.t += dt;
  const s = r.state; r.cur ||= { ...s };
  for (const k of ['fat', 'muscle', 'neglect', 'mood', 'under']) r.cur[k] = lerp(r.cur[k] ?? 0, s[k] ?? 0, Math.min(1, dt * 3));
  const { fat, muscle, neglect, mood, under } = r.cur;
  const asleep = neglect > 0.75;

  // the animal: rebuilt when its kind or colours change
  const lk = JSON.stringify(s.look || {});
  if (lk !== r.lookKey) { if (r.rig) { r.holder.remove(r.rig.root); r.rig.dispose(); } r.rig = buildCritter(s.look || {}); r.holder.add(r.rig.root); r.lookKey = lk; r.accKey = ''; r.helmet.parent?.remove(r.helmet); r.rig.anchor.head.add(r.helmet); }
  const rig = r.rig;
  const acc = (s.acc || []).filter((a) => ACC_SLOT[a.id]);
  const ak = JSON.stringify(acc); if (ak !== r.accKey) { rig.setAcc(acc); r.accKey = ak; }

  // world
  const world = r.W[s.scene] ? s.scene : 'meadow', w = r.W[world], inSpace = world === 'space';
  if (r.world !== world) { r.world = world; Object.entries(r.W).forEach(([k, x]) => { x.g.visible = k === world; });
    r.scene.background = w.bg || null; r.hemi.color.set(w.sky ?? 0xfff4e0); r.hemi.groundColor.set(w.ground ?? 0x3a3140); r.hemi.intensity = w.hemi ?? 1.3; r.shadow.visible = !inSpace; }
  r.helmet.visible = inSpace;
  w.tick?.(r.t, dt);

  // size by stage, hop when petted, float in space
  const scl = s.stage === 'young' ? 0.86 : s.stage === 'legend' ? 1.06 : 1;
  r.hop = Math.max(0, r.hop - dt * 1.6);
  const hopY = Math.sin(r.hop * Math.PI * 2) * 0.2 * r.hop;
  r.holder.scale.setScalar(scl);
  r.holder.position.y = Math.max(0, hopY) + (inSpace ? 0.16 + Math.sin(r.t * 1.3) * 0.06 : 0);
  r.holder.rotation.y = Math.sin(r.t * 0.25) * 0.25;
  r.holder.rotation.z = inSpace ? Math.sin(r.t * 0.7) * 0.07 : 0;
  r.shadow.scale.setScalar((rig.footprint / 0.26) * scl * (1 + fat * 0.3));

  // camera: drag to walk around the pet; it keeps drifting a little after you let go
  const o = r.orbit; if (!o.drag) { o.yaw += o.vel; o.vel *= 0.93; }
  o.pitch = Math.max(inSpace ? -0.35 : 0.02, Math.min(1.15, o.pitch));
  r.camera.position.set(o.target.x + o.dist * Math.cos(o.pitch) * Math.sin(o.yaw), o.target.y + o.dist * Math.sin(o.pitch), o.target.z + o.dist * Math.cos(o.pitch) * Math.cos(o.yaw));
  r.camera.lookAt(o.target);
  r.holder.updateMatrixWorld(true);
  const cam = rig.root.worldToLocal(r.camera.position.clone());
  rig.update({ fat, muscle, neglect, mood, under, asleep, legend: s.stage === 'legend', young: s.stage === 'young' }, r.t, dt, cam);

  r.grassMat.color.setRGB(lerp(0.44, 0.62, neglect), lerp(0.81, 0.52, neglect), lerp(0.42, 0.3, neglect));
  r.W.sakura.grass.color.setRGB(lerp(0.36, 0.62, neglect), lerp(0.72, 0.52, neglect), lerp(0.34, 0.3, neglect));
  r.flowers.children.forEach((f) => { f.visible = neglect < 0.5; f.rotation.z = Math.sin(r.t * 1.5 + f.position.x * 3) * 0.1; });

  // particles
  const top = rig.top();
  r.sparks.forEach((sp) => { const u = sp.userData; sp.visible = s.stage === 'legend' || mood > 0.85; u.a += dt * u.sp; u.y = (u.y + dt * 0.15) % 1;
    sp.position.set(Math.cos(u.a) * u.r, 0.2 + u.y * 1.3, Math.sin(u.a) * u.r); const k = Math.sin(u.y * Math.PI); sp.scale.setScalar(0.07 * k); sp.material.opacity = k; });
  r.flies.forEach((f) => { f.visible = neglect > 0.35; const p = f.userData.p + r.t * 2.4; f.position.set(Math.cos(p) * 0.45 + Math.sin(p * 2.3) * 0.08, 0.6 + Math.sin(p * 3.1) * 0.12, Math.sin(p) * 0.35); });
  r.zs.forEach((z) => { z.visible = asleep; const u = z.userData; u.t = (u.t + dt * 0.35) % 1; z.position.set(top.x + 0.1 + u.t * 0.25, top.y - 0.1 + u.t * 0.55, top.z); z.scale.setScalar(0.08 + u.t * 0.12); z.material.opacity = Math.sin(u.t * Math.PI); });
  r.cloud.visible = mood < 0.3 && !asleep; r.cloud.position.set(top.x + Math.sin(r.t * 0.6) * 0.08, top.y + 0.35, top.z);
  r.drops.forEach((d) => { const u = d.userData; u.t = (u.t + dt * 1.6) % 1; d.position.set(u.x, -0.12 - u.t * 0.45, 0); });
  for (let i = r.hearts.length - 1; i >= 0; i--) { const h = r.hearts[i]; h.userData.t += dt; const k = h.userData.t; h.position.y += dt * 0.5; h.material.opacity = 1 - k; h.scale.setScalar(0.14 + k * 0.08); if (k >= 1) { r.scene.remove(h); r.hearts.splice(i, 1); } }

  r.renderer.render(r.scene, r.camera);
  r.raf = requestAnimationFrame(frame);
}

function size(r) {
  const p = r.canvas.parentElement; if (!p) return;
  const w = p.clientWidth || 300, h = p.clientHeight || 240;
  r.renderer.setSize(w, h, false);
  r.camera.aspect = w / h; r.camera.updateProjectionMatrix();
}

let building = null;
export async function mount(slot, state) {
  if (!R) {
    if (building) { await building; return mount(slot, state); } // a second call while the first is still building waits for it
    building = build(); R = await building; building = null;
    const cv = R.canvas; let d = null;
    cv.addEventListener('pointerdown', (e) => { d = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; R.orbit.vel = 0; });
    cv.addEventListener('pointermove', (e) => { if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved) { if (Math.hypot(dx, dy) < 6) return; d.moved = true; R.orbit.drag = true; try { cv.setPointerCapture(e.pointerId); } catch {} }
      R.orbit.yaw -= dx * 0.011; R.orbit.vel = Math.max(-0.05, Math.min(0.05, -dx * 0.011 * 0.35)); if (e.pointerType === 'mouse') R.orbit.pitch += dy * 0.008;
      d.x = e.clientX; d.y = e.clientY; });
    const end = (tap) => () => { if (d && !d.moved && tap) poke(); d = null; R.orbit.drag = false; };
    cv.addEventListener('pointerup', end(true)); cv.addEventListener('pointercancel', end(false));
    addEventListener('resize', () => R && size(R));
    document.addEventListener('visibilitychange', () => { if (!document.hidden && R && !R.raf) { R.clock.getDelta(); R.raf = requestAnimationFrame(frame); } });
  }
  if (!slot.isConnected) return;
  if (R.canvas.parentElement !== slot) slot.appendChild(R.canvas);
  slot.classList.add('ready');
  applyState(R, state); size(R);
  if (!R.raf) { R.clock.getDelta(); R.raf = requestAnimationFrame(frame); }
}
export function debug() { return R; }
export function update(state) { if (R) applyState(R, state); }
export function poke() {
  if (!R) return; R.hop = 1; R.rig?.poke();
  const top = R.rig ? R.rig.top() : new THREE.Vector3(0, 0.9, 0);
  for (let i = 0; i < 3; i++) { const h = new THREE.Sprite(R.heartMat.clone()); h.position.set(top.x + (Math.random() - 0.5) * 0.4, top.y + i * 0.08, top.z + 0.1); h.userData = { t: -i * 0.15 }; R.scene.add(h); R.hearts.push(h); }
}
// a still picture of the pet (for the leaving-screen copy, or later the widget)
export function snapshot() { if (!R) return null; R.renderer.render(R.scene, R.camera); return R.canvas.toDataURL('image/png'); }
