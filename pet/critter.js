// Kalo pets: soft, toy-like 3D animals built from simple rounded shapes.
// Because every part is ours, any animal can get chubby (a round belly, never a warped body), get strong,
// curl up to sleep, change fur colours and wear things.
import * as THREE from 'three';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const clamp01 = (x) => clamp(x, 0, 1);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SPH = new THREE.SphereGeometry(1, 32, 22), SPH_LO = new THREE.SphereGeometry(1, 14, 10), CONE = new THREE.ConeGeometry(1, 1, 24);
const SHARED = new Set([SPH, SPH_LO, CONE]);
const GREY = new THREE.Color(0.5, 0.48, 0.46);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68, ...o });
const ell = (m, x, y, z, g = SPH) => { const o = new THREE.Mesh(g, m); o.scale.set(x, y, z); return o; };
// turn an object so its +Z faces direction d (in its parent's space)
function aim(o, d) { const n = d.clone().normalize(); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(n, V(), Math.abs(n.y) > 0.95 ? V(0, 0, 1) : V(0, 1, 0))); }

// ---------- fur patterns, painted on the body / head (u = around, front of the animal at 25% across) ----------
function canvasTex(draw) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); draw(g, 256, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const blob = (g, x, y, rx, ry, col, blur = 0) => { g.save(); g.filter = blur ? `blur(${blur}px)` : 'none'; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.restore(); };
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const stripe = (g, x, y0, y1, col, wd = 6) => { g.save(); g.filter = 'blur(1.5px)'; g.strokeStyle = col; g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + 7, (y0 + y1) / 2, x - 2, y1); g.stroke(); g.restore(); };
const BODY = {
  plain() {},
  belly(g, w, h, c) { blob(g, w * 0.25, h * 0.74, w * 0.11, h * 0.26, c.second, 6); g.save(); g.filter = 'blur(6px)'; g.fillStyle = c.second; g.fillRect(-10, h * 0.8, w + 20, h * 0.3); g.restore(); },
  spots(g, w, h, c) { const r = seeded(7); for (let i = 0; i < 48; i++) blob(g, r() * w, h * (0.1 + r() * 0.8), 4 + r() * 6, 3 + r() * 5, c.second); },
  tabby(g, w, h, c) { BODY.belly(g, w, h, c); for (const mid of [0, 0.5, 1]) for (let k = -2; k <= 2; k++) stripe(g, (mid + k * 0.045) * w, h * 0.06, h * 0.62, c.third); },
  calico(g, w, h, c) { const r = seeded(11); for (let i = 0; i < 10; i++) blob(g, r() * w, h * (0.08 + r() * 0.55), 14 + r() * 18, 10 + r() * 12, i % 2 ? c.second : c.third, 2); },
  brindle(g, w, h, c) { for (let k = 0; k < 30; k++) stripe(g, (k / 30) * w, h * 0.05, h * 0.66, c.third, 4); blob(g, w * 0.25, h * 0.78, w * 0.08, h * 0.22, c.second, 6); },
  tux(g, w, h, c) { blob(g, w * 0.25, h * 0.64, w * 0.15, h * 0.5, c.second, 4); },
};
const HEAD = {
  plain() {},
  muzzle(g, w, h, c) { blob(g, w * 0.25, h * 0.72, w * 0.12, h * 0.2, c.second, 5); for (const s of [-1, 1]) blob(g, w * (0.25 + s * 0.09), h * 0.64, w * 0.05, h * 0.1, c.second, 5); },
  husky(g, w, h, c) { blob(g, w * 0.25, h * 0.72, w * 0.16, h * 0.26, c.second, 4); blob(g, w * 0.25, h * 0.4, w * 0.024, h * 0.2, c.second, 3); for (const s of [-1, 1]) blob(g, w * (0.25 + s * 0.06), h * 0.37, w * 0.022, h * 0.035, c.second, 2); },
  dark(g, w, h, c) { blob(g, w * 0.25, h * 0.62, w * 0.1, h * 0.24, c.second, 8); },
  tabby(g, w, h, c) { blob(g, w * 0.25, h * 0.74, w * 0.1, h * 0.16, c.second, 5); for (let k = -1; k <= 1; k++) stripe(g, w * (0.25 + k * 0.024), h * 0.1, h * 0.3, c.third, 5); for (const s of [-1, 1]) for (const y of [0.5, 0.58]) { g.save(); g.filter = 'blur(1px)'; g.strokeStyle = c.third; g.lineWidth = 4; g.beginPath(); g.moveTo(w * (0.25 + s * 0.12), h * y); g.lineTo(w * (0.25 + s * 0.17), h * (y - 0.03)); g.stroke(); g.restore(); } },
  spots(g, w, h, c) { const r = seeded(3); for (let i = 0; i < 16; i++) blob(g, r() * w, h * (0.05 + r() * 0.5), 3 + r() * 5, 3 + r() * 4, c.second); },
  calico(g, w, h, c) { blob(g, w * 0.17, h * 0.25, w * 0.08, h * 0.2, c.second, 2); blob(g, w * 0.34, h * 0.3, w * 0.07, h * 0.17, c.third, 2); blob(g, w * 0.7, h * 0.3, w * 0.12, h * 0.25, c.second, 2); },
  face(g, w, h) { for (const s of [-1, 1]) blob(g, w * (0.25 + s * 0.1), h * 0.5, w * 0.055, h * 0.15, '#ffffff', 3); },
  cap(g, w, h) { blob(g, w * 0.25, h * 0.18, w * 0.12, h * 0.2, '#ffe14b', 5); },
  budgie(g, w, h, c) { const r = seeded(5); g.save(); g.filter = 'blur(0.5px)'; g.strokeStyle = '#3a3a3a'; g.lineWidth = 2; for (let y = 0.05; y < 0.42; y += 0.07) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * y + Math.sin(x * 0.2) * 2); g.stroke(); } g.restore(); for (let i = -1; i <= 1; i++) blob(g, w * (0.25 + i * 0.03), h * 0.8, 3, 3, '#1d1d1d'); blob(g, w * 0.25, h * 0.92, w * 0.5, h * 0.12, c.main, 4); r(); },
  pied(g, w, h, c) { for (const s of [-1, 1]) blob(g, w * (0.25 + s * 0.09), h * 0.4, w * 0.07, h * 0.18, c.second, 3); },
  cheeks(g, w, h, c) { for (const s of [-1, 1]) blob(g, w * (0.25 + s * 0.12), h * 0.6, w * 0.04, h * 0.08, c.third, 2); },
};

// ---------- the animals ----------
// rig: quad | bird | frog. Colours: main / second / third (+ eye). Each variant can override any base value.
const DOG = { rig: 'quad', body: [0.19, 0.175, 0.26], bodyY: 0.3, head: 0.21, snout: [0.085, 0.07, 0.1], snoutC: 'second', nose: 0.032, ears: 'floppy', tail: 'fluffy', legR: 0.05, mouth: 'w', tongue: true, eye: '#2a1a12' };
const CAT = { rig: 'quad', body: [0.17, 0.155, 0.25], bodyY: 0.28, head: 0.21, headW: 1.1, snout: [0.06, 0.045, 0.045], snoutC: 'second', nose: 0.02, noseC: 'pink', ears: 'pointy', catEars: true, tail: 'long', legR: 0.042, mouth: 'w', whiskers: true };
export const SPECIES = {
  dog: { n: ['Dog', 'כלב'], e: '🐶', base: DOG, v: {
    golden: { n: ['Golden', 'גולדן'], main: '#e3b25e', second: '#f6dcaa', third: '#c98e3a', earC: 'third', bodyPat: 'belly', headPat: 'muzzle' },
    husky: { n: ['Husky', 'האסקי'], main: '#6b7685', second: '#f5f5f3', third: '#3f4650', ears: 'pointy', tail: 'curl', tailTip: 'second', headPat: 'husky', bodyPat: 'belly', legC: 'second', eye: '#4aa3ff' },
    shiba: { n: ['Shiba', 'שיבה'], main: '#e08b3e', second: '#fbeedd', ears: 'pointy', tail: 'curl', tailTip: 'second', headPat: 'muzzle', bodyPat: 'belly', pawC: 'second' },
    dalmatian: { n: ['Dalmatian', 'דלמטי'], main: '#fbfbfb', second: '#1f1f22', snoutC: 'main', earC: 'second', bodyPat: 'spots', headPat: 'spots', tail: 'long' },
    corgi: { n: ['Corgi', 'קורגי'], main: '#e48a3b', second: '#ffffff', ears: 'pointy', earS: 1.35, tail: 'stub', bodyY: 0.22, body: [0.19, 0.16, 0.27], headPat: 'husky', bodyPat: 'belly', pawC: 'second' },
    // French bulldog: bat ears, flat face, stocky, stub tail — in the real breed colours
    frenchFawn: { n: ['French bulldog fawn', 'בולדוג צרפתי פאון'], main: '#d6a266', second: '#2b2420', third: '#f3e3cc', ears: 'bat', tail: 'stub', snout: [0.078, 0.062, 0.042], head: 0.225, headW: 1.12, body: [0.2, 0.18, 0.22], bodyY: 0.25, legR: 0.056, tongue: true, headPat: 'dark', earC: 'main' },
    frenchCream: { n: ['French bulldog cream', 'בולדוג צרפתי קרם'], main: '#eee0c6', second: '#f9f3e8', third: '#d8c4a0', ears: 'bat', tail: 'stub', snout: [0.078, 0.062, 0.042], head: 0.225, headW: 1.12, body: [0.2, 0.18, 0.22], bodyY: 0.25, legR: 0.056, tongue: true, headPat: 'muzzle', bodyPat: 'belly' },
    frenchBrindle: { n: ['French bulldog brindle', 'בולדוג צרפתי ברינדל'], main: '#3d322c', second: '#f1ebe2', third: '#5e4a3c', ears: 'bat', tail: 'stub', snout: [0.078, 0.062, 0.042], head: 0.225, headW: 1.12, body: [0.2, 0.18, 0.22], bodyY: 0.25, legR: 0.056, tongue: true, bodyPat: 'brindle', headPat: 'plain', snoutC: 'main' },
    frenchPied: { n: ['French bulldog pied', 'בולדוג צרפתי פייד'], main: '#f7f4ef', second: '#2a2624', third: '#2a2624', ears: 'bat', tail: 'stub', snout: [0.078, 0.062, 0.042], head: 0.225, headW: 1.12, body: [0.2, 0.18, 0.22], bodyY: 0.25, legR: 0.056, tongue: true, bodyPat: 'calico', headPat: 'pied', earC: 'second', snoutC: 'main' },
    pug: { n: ['Pug', 'פאג'], main: '#e5cda4', second: '#2d2622', snout: [0.08, 0.065, 0.05], headPat: 'dark', earC: 'second', earS: 0.75, tail: 'curl', body: [0.2, 0.185, 0.24], tongue: true },
  } },
  cat: { n: ['Cat', 'חתול'], e: '🐱', base: CAT, v: {
    orange: { n: ['Ginger', 'ג׳ינג׳י'], main: '#f2a24c', second: '#fff0dc', third: '#c76a1e', bodyPat: 'tabby', headPat: 'tabby', tailStripes: true, eye: '#7ccf6a' },
    black: { n: ['Black', 'שחור'], main: '#2a2a30', second: '#3b3b44', noseC: '#5a5560', eye: '#f5c542' },
    white: { n: ['White', 'לבן'], main: '#f8f8f8', second: '#ffe4ea', eye: '#55b4ff' },
    grey: { n: ['Grey', 'אפור'], main: '#8d98a8', second: '#d3d9e2', eye: '#6fd28a' },
    calico: { n: ['Calico', 'קליקו'], main: '#fbfaf7', second: '#f2a24c', third: '#2b2b2f', bodyPat: 'calico', headPat: 'calico', earC: 'second', tailC: 'third', snoutC: 'main', eye: '#e0b84a' },
    siamese: { n: ['Siamese', 'סיאמי'], main: '#f4e7d3', second: '#5b4334', headPat: 'dark', earC: 'second', tailC: 'second', legC: 'second', snoutC: 'second', eye: '#4aa3ff' },
  } },
  fox: { n: ['Fox', 'שועל'], e: '🦊', base: { rig: 'quad', body: [0.17, 0.155, 0.27], bodyY: 0.29, head: 0.2, snout: [0.07, 0.06, 0.12], snoutC: 'second', nose: 0.028, ears: 'pointy', earS: 1.3, earTip: 'third', tail: 'fluffy', tailS: 1.35, tailTip: 'second', legR: 0.042, legC: 'third', bodyPat: 'belly', headPat: 'muzzle', mouth: 'w', eye: '#2a1a12' }, v: {
    red: { n: ['Red', 'אדום'], main: '#ea7a2e', second: '#fff6ec', third: '#3a2a22' },
    arctic: { n: ['Arctic', 'ארקטי'], main: '#eef2f7', second: '#ffffff', third: '#b9c4d2', eye: '#4aa3ff' },
    silver: { n: ['Silver', 'כסוף'], main: '#4b505a', second: '#eef0f3', third: '#24272d', eye: '#f5c542' },
  } },
  bunny: { n: ['Bunny', 'ארנב'], e: '🐰', base: { rig: 'quad', body: [0.18, 0.17, 0.21], bodyY: 0.24, head: 0.2, snout: [0.06, 0.05, 0.05], snoutC: 'second', nose: 0.018, noseC: 'pink', ears: 'long', tail: 'stub', tailC: 'second', tailS: 1.3, legR: 0.045, pawBack: 1.6, teeth: true, mouth: 'w', bodyPat: 'belly', headPat: 'muzzle' }, v: {
    white: { n: ['White', 'לבן'], main: '#fafafa', second: '#ffffff', eye: '#d6456a' },
    brown: { n: ['Brown', 'חום'], main: '#a97b55', second: '#f4e6d6' },
    grey: { n: ['Grey', 'אפור'], main: '#9c9ca6', second: '#f1f1f4' },
    black: { n: ['Black', 'שחור'], main: '#2f2f35', second: '#ffffff' },
  } },
  panda: { n: ['Panda', 'פנדה'], e: '🐼', base: { rig: 'quad', body: [0.22, 0.2, 0.26], bodyY: 0.28, head: 0.225, headW: 1.06, snout: [0.075, 0.06, 0.07], snoutC: 'main', nose: 0.03, ears: 'round', earC: 'second', tail: 'stub', legR: 0.06, legC: 'second', patches: true, mouth: 'w', eye: '#1a1210' }, v: {
    classic: { n: ['Panda', 'פנדה'], main: '#fbfbfb', second: '#1e1e24' },
    brown: { n: ['Brown', 'חומה'], main: '#f1e7da', second: '#6a4b3a' },
  } },
  // camel (two humps): long legs, a long neck reaching up and forward
  camel: { n: ['Camel', 'גמל'], e: '🐪', base: { rig: 'quad', body: [0.17, 0.14, 0.26], bodyY: 0.42, headY: 2.05, headZ: 1.3, head: 0.13, headW: 0.95, snout: [0.075, 0.065, 0.12], snoutC: 'second', nose: 0.018,
    ears: 'round', earS: 0.55, tail: 'long', tailS: 0.75, legR: 0.034, neck: 0.052, hump: 2, mouth: 'w', bodyPat: 'belly', headPat: 'muzzle', eye: '#2a1a12' }, v: {
    sand: { n: ['Sand', 'חול'], main: '#c9a06a', second: '#e6cfa6' },
    brown: { n: ['Brown', 'חום'], main: '#8b6a4a', second: '#b89574' },
    white: { n: ['White', 'לבן'], main: '#ece0ca', second: '#f8f1e4' },
    dark: { n: ['Dark brown', 'חום כהה'], main: '#6b4b33', second: '#9c7a5c' } } },
  hamster: { n: ['Hamster', 'אוגר'], e: '🐹', base: { rig: 'quad', body: [0.23, 0.2, 0.24], bodyY: 0.22, headY: 0.05, head: 0.2, snout: [0.05, 0.04, 0.035], snoutC: 'second', nose: 0.016, noseC: 'pink', ears: 'round', earS: 0.75, tail: 'none', legR: 0.035, pouch: true, teeth: true, mouth: 'w', bodyPat: 'belly', headPat: 'muzzle' }, v: {
    golden: { n: ['Golden', 'זהוב'], main: '#e9a868', second: '#fff5e8' },
    grey: { n: ['Grey', 'אפור'], main: '#a3a3ae', second: '#f7f7fa' },
    cream: { n: ['Cream', 'קרם'], main: '#f3dcb8', second: '#fffaf1' },
  } },
  frog: { n: ['Frog', 'צפרדע'], e: '🐸', base: { rig: 'frog', head: 0.17, bodyPat: 'belly', headPat: 'plain', eye: '#1a1210' }, v: {
    green: { n: ['Green', 'ירוקה'], main: '#6cc24a', second: '#eef6c8' },
    blue: { n: ['Poison blue', 'כחולה'], main: '#2f7df6', second: '#1b1b24', bodyPat: 'spots', headPat: 'spots' },
    redeye: { n: ['Red-eyed', 'עיניים אדומות'], main: '#55cf45', second: '#fff1a8', eye: '#ff3b30' },
    golden: { n: ['Golden', 'זהובה'], main: '#ffc93c', second: '#fff0c0' },
  } },
  parrot: { n: ['Parrot', 'תוכי'], e: '🦜', base: { rig: 'bird', body: [0.16, 0.22, 0.155], bodyY: 0.3, head: 0.155, beak: 'hook', tail: 'feathers', eyes: { x: 0.55, y: 0.15, s: 0.22 }, feetC: '#8a8a8a', eye: '#1a1210' }, v: {
    macaw: { n: ['Scarlet macaw', 'מקאו'], main: '#e5322d', second: '#ffd23f', third: '#2f6fe0', wingC: 'second', wingTip: 'third', tailC: 'third', headPat: 'face', beakC: '#efe9dc' },
    green: { n: ['Amazon', 'אמזונה'], main: '#3cbf4a', second: '#2a9a3a', third: '#e8433a', wingC: 'second', wingTip: 'third', tailC: 'second', headPat: 'cap', beakC: '#4a4a4a' },
    budgie: { n: ['Budgie', 'תוכון'], main: '#6fb7ff', second: '#fff7d6', third: '#2b2b2b', headBase: 'second', headPat: 'budgie', wingC: 'main', wingTip: 'third', tailC: 'main', beakC: '#f3c27a' },
    cockatiel: { n: ['Cockatiel', 'קוקטייל'], main: '#b9b9b9', second: '#ffe066', third: '#ff8a3d', headBase: 'second', headPat: 'cheeks', crest: true, wingC: 'main', wingTip: '#ffffff', tailC: 'main', beakC: '#8a8a8a' },
  } },
  penguin: { n: ['Penguin', 'פינגווין'], e: '🐧', base: { rig: 'bird', body: [0.19, 0.24, 0.18], bodyY: 0.29, head: 0.15, beak: 'cone', tail: 'none', eyes: { x: 0.4, y: 0.15, s: 0.22 }, wingC: 'main', bodyPat: 'tux', headPat: 'muzzle', eye: '#1a1210' }, v: {
    emperor: { n: ['Emperor', 'קיסרי'], main: '#262a33', second: '#ffffff', third: '#ffb02e', beakC: '#ffb02e', feetC: '#ffb02e' },
    adelie: { n: ['Adélie', 'אדלי'], main: '#1c1f26', second: '#ffffff', third: '#2a2a2a', beakC: '#2a2a2a', feetC: '#f2a0b0' },
  } },
};

function makeEye(color) {
  const g = new THREE.Group(), open = new THREE.Group(); g.add(open);
  open.add(ell(mat(color, { roughness: 0.22 }), 1, 1.12, 0.5));
  const pupil = ell(mat('#0c0907', { roughness: 0.12 }), 0.6, 0.68, 0.3); pupil.position.z = 0.26; open.add(pupil);
  const hi = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const h1 = ell(hi, 0.28, 0.28, 0.28, SPH_LO); h1.position.set(0.32, 0.42, 0.42); open.add(h1);
  const h2 = ell(hi, 0.13, 0.13, 0.13, SPH_LO); h2.position.set(-0.3, -0.36, 0.46); open.add(h2);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.17, 8, 20, Math.PI), mat('#1a1210')); arc.visible = false; g.add(arc);
  return { g, open, arc };
}

// ---------- things to wear. Head items live in "head units" (radius 1, front = +Z); neck items in neck units ----------
export const ACC_SLOT = { hat: 'head', crown: 'head', beanie: 'head', bow: 'head', flowers: 'head', band: 'head', phones: 'head', glasses: 'face', collar: 'neck', bowtie: 'neck', scarf: 'neck', medal: 'neck', cape: 'back',
  tophat: 'head', cowboy: 'head', chef: 'head', wizard: 'head', cap: 'head', halo: 'head', viking: 'head', horns: 'head', santa: 'head', unicorn: 'head', bunnyears: 'head', pirate: 'head',
  hearts: 'face', monocle: 'face', mustache: 'face', nerd: 'face',
  bandana: 'neck', pearls: 'neck', bell: 'neck', lei: 'neck', tie: 'neck', chain: 'neck',
  wings: 'back', bwings: 'back', backpack: 'back', jetpack: 'back', dwings: 'back' };
const gold = () => mat('#ffc83d', { metalness: 0.85, roughness: 0.28, emissive: '#3a2500' });
const ACC = {
  hat(c) { const g = new THREE.Group(); const cone = ell(mat(c), 0.5, 1.25, 0.5, CONE); cone.position.y = 0.62; g.add(cone);
    for (let i = 0; i < 5; i++) { const a = i * 2.4, y = 0.2 + i * 0.17, r = 0.5 * (1 - (y + 0.0) / 1.25); const d = ell(mat('#ffffff'), 0.07, 0.07, 0.07, SPH_LO); d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(d); }
    const pom = ell(mat('#ffffff'), 0.17, 0.17, 0.17, SPH_LO); pom.position.y = 1.28; g.add(pom); g.position.set(0.12, 0.82, -0.05); g.rotation.z = -0.22; return g; },
  crown() { const g = new THREE.Group(), m = gold(); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.28, 28, 1, true), m); band.material.side = THREE.DoubleSide; g.add(band);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const sp = ell(m, 0.1, 0.3, 0.1, CONE); sp.position.set(Math.cos(a) * 0.57, 0.28, Math.sin(a) * 0.57); g.add(sp);
      const gem = ell(mat(['#ff4d6d', '#4dd2ff', '#7dff8a'][i % 3], { roughness: 0.15 }), 0.07, 0.07, 0.07, SPH_LO); gem.position.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); g.add(gem); }
    g.position.set(0, 0.98, -0.05); g.rotation.z = -0.12; return g; },
  beanie(c) { const g = new THREE.Group(); const m = mat(c, { roughness: 0.95 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(1.06, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), m));
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.99, 0.14, 10, 36), mat(c, { roughness: 0.95 })); cuff.rotation.x = Math.PI / 2; cuff.position.y = 0.3; g.add(cuff);
    const pom = ell(mat('#ffffff', { roughness: 1 }), 0.24, 0.24, 0.24, SPH_LO); pom.position.y = 1.12; g.add(pom); g.position.y = 0.06; g.rotation.x = -0.18; return g; },
  bow(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.45 });
    for (const s of [-1, 1]) { const w = ell(m, 0.24, 0.36, 0.12, CONE); w.rotation.z = s * Math.PI / 2; w.position.x = s * 0.2; g.add(w); }
    g.add(ell(m, 0.11, 0.11, 0.1, SPH_LO)); g.position.set(0.5, 0.86, 0.15); g.rotation.set(0.2, 0.3, -0.45); return g; },
  flowers() { const g = new THREE.Group(); const vine = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.04, 8, 40), mat('#4caf50')); vine.rotation.x = Math.PI / 2; g.add(vine);
    const cols = ['#ff8fb3', '#ffffff', '#ffd23f', '#c9a7ff'];
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, f = new THREE.Group(); f.position.set(Math.cos(a) * 0.74, 0.04, Math.sin(a) * 0.74);
      const pm = mat(cols[i % 4], { roughness: 0.5 }); for (let k = 0; k < 5; k++) { const b = k / 5 * Math.PI * 2; const p = ell(pm, 0.09, 0.05, 0.09, SPH_LO); p.position.set(Math.cos(b) * 0.09, 0, Math.sin(b) * 0.09); f.add(p); }
      const ce = ell(mat('#ffb300'), 0.06, 0.06, 0.06, SPH_LO); ce.position.y = 0.03; f.add(ce); g.add(f); }
    g.position.y = 0.74; g.rotation.x = -0.18; return g; },
  band(c) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.14, 10, 40), mat(c, { roughness: 0.9 })); t.rotation.x = Math.PI / 2; g.add(t);
    const s = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.05, 6, 40), mat('#ffffff')); s.rotation.x = Math.PI / 2; g.add(s); g.position.y = 0.42; g.rotation.x = -0.15; return g; },
  phones(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.35 }); const arc = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.08, 8, 30, Math.PI), m); arc.position.y = 0.1; g.add(arc);
    for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 24), m); cup.rotation.z = Math.PI / 2; cup.position.set(s * 1.04, 0.1, 0); g.add(cup);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 20), mat('#2b2b30')); pad.rotation.z = Math.PI / 2; pad.position.set(s * 1.16, 0.1, 0); g.add(pad); }
    return g; },
  glasses(c, rig) { const g = new THREE.Group(), e = rig.eyeUnit, fm = mat(c, { roughness: 0.3 }), lm = new THREE.MeshStandardMaterial({ color: '#1b1b22', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.85 });
    const r = Math.max(0.24, e.s * 1.35);
    for (const s of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 8, 24), fm); ring.position.set(s * e.x, e.y, e.z + 0.14); g.add(ring);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(r, 24), lm); lens.position.set(s * e.x, e.y, e.z + 0.13); g.add(lens);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.8), fm); arm.position.set(s * (e.x + r * 0.9), e.y, e.z - 0.3); g.add(arm); }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, Math.max(0.05, 2 * (e.x - r)), 8), fm); bridge.rotation.z = Math.PI / 2; bridge.position.set(0, e.y + 0.05, e.z + 0.16); g.add(bridge); return g; },
  collar(c) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.15, 10, 36), mat(c, { roughness: 0.5 })); t.rotation.x = Math.PI / 2; g.add(t);
    const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), gold()); tag.rotation.x = Math.PI / 2; tag.position.set(0, -0.22, 1.05); g.add(tag); return g; },
  bowtie(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.45 });
    for (const s of [-1, 1]) { const w = ell(m, 0.26, 0.42, 0.13, CONE); w.rotation.z = s * Math.PI / 2; w.position.x = s * 0.22; g.add(w); }
    g.add(ell(m, 0.11, 0.11, 0.1, SPH_LO)); g.position.set(0, -0.05, 1.05); g.scale.setScalar(1.45); return g; },
  scarf(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.95 }); const t = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.3, 12, 36), m); t.rotation.x = Math.PI / 2; g.add(t);
    const st = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.31, 12, 36, Math.PI * 2), mat('#ffffff', { roughness: 0.95, transparent: true, opacity: 0 })); g.add(st);
    const end = ell(m, 0.2, 0.5, 0.08); end.position.set(0.45, -0.5, 0.95); end.rotation.z = 0.25; g.add(end); return g; },
  medal(c) { const g = new THREE.Group(); const rb = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.07, 6, 30), mat(c)); rb.rotation.x = Math.PI / 2 - 0.25; g.add(rb);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.09, 28), gold()); disc.rotation.x = Math.PI / 2; disc.position.set(0, -0.6, 1.08); g.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 24), mat('#fff1a8', { metalness: 0.6, roughness: 0.3 })); ring.position.set(0, -0.6, 1.14); g.add(ring); return g; },
  // ---- more hats (head units: radius 1, top ≈ +1, front +Z) ----
  tophat(c) { const g = new THREE.Group(), k = mat('#1d1d22', { roughness: 0.5 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.06, 32), k); brim.position.y = 0.84; g.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.78, 32), k); crown.position.y = 1.24; g.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.505, 0.505, 0.14, 32), mat(c, { roughness: 0.5 })); band.position.y = 0.95; g.add(band); g.rotation.z = -0.12; return g; },
  cowboy(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.9 });
    const brim = ell(m, 1.3, 0.07, 1.12); brim.position.y = 0.8; g.add(brim);
    for (const s of [-1, 1]) { const up = ell(m, 0.3, 0.2, 0.9); up.position.set(s * 1.12, 0.92, 0); up.rotation.z = s * 0.7; g.add(up); }
    const crown = ell(m, 0.6, 0.48, 0.56); crown.position.y = 1.08; g.add(crown);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.05, 6, 28), mat('#3a2616')); band.rotation.x = Math.PI / 2; band.position.y = 0.88; g.add(band); g.rotation.z = -0.1; return g; },
  chef() { const g = new THREE.Group(), w = mat('#ffffff', { roughness: 0.95 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.42, 28), w); base.position.y = 0.98; g.add(base);
    [[0, 1.42, 0, 0.5], [0.34, 1.34, 0.1, 0.36], [-0.34, 1.34, 0.05, 0.36], [0.05, 1.36, -0.32, 0.36], [0, 1.35, 0.32, 0.34]].forEach(([x, y, z, r]) => { const b = ell(w, r, r * 0.85, r, SPH_LO); b.position.set(x, y, z); g.add(b); });
    g.rotation.z = -0.08; return g; },
  wizard(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.8 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.05, 32), m); brim.position.y = 0.8; g.add(brim);
    const cone = ell(m, 0.62, 1.7, 0.62, CONE); cone.position.set(0.08, 1.62, -0.05); cone.rotation.z = -0.16; g.add(cone);
    for (let i = 0; i < 6; i++) { const a = i * 1.9, y = 1.0 + i * 0.2, r = 0.6 * (1 - (y - 0.8) / 1.7) + 0.02; const st = ell(gold(), 0.07, 0.07, 0.03, SPH_LO); st.position.set(Math.cos(a) * r + 0.05, y, Math.sin(a) * r); g.add(st); }
    return g; },
  cap(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.7 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(1.04, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), m));
    const visor = ell(m, 0.62, 0.05, 0.55); visor.position.set(0, 0.34, 0.92); visor.rotation.x = 0.15; g.add(visor);
    const btn = ell(m, 0.1, 0.06, 0.1, SPH_LO); btn.position.y = 1.04; g.add(btn); g.position.y = 0.08; g.rotation.x = -0.12; return g; },
  halo() { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.075, 10, 40), mat('#ffe27a', { emissive: '#ffcc33', emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.3 }));
    t.rotation.x = Math.PI / 2; g.add(t); g.position.y = 1.55; g.rotation.x = -0.15; g.userData.bob = true; return g; },
  viking() { const g = new THREE.Group(), steel = mat('#9aa3ad', { metalness: 0.7, roughness: 0.35 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(1.05, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), steel));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.08, 8, 36), mat('#b88a3c', { metalness: 0.6, roughness: 0.4 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.16; g.add(rim);
    for (const s of [-1, 1]) { const h = ell(mat('#f3ead6', { roughness: 0.5 }), 0.17, 0.62, 0.17, CONE); h.position.set(s * 1.0, 0.72, 0); h.rotation.z = -s * 0.85; g.add(h); }
    g.position.y = 0.1; g.rotation.x = -0.12; return g; },
  horns(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.4 });
    for (const s of [-1, 1]) { const h = ell(m, 0.15, 0.42, 0.15, CONE); h.position.set(s * 0.45, 0.98, 0.12); h.rotation.z = -s * 0.35; g.add(h); } return g; },
  santa() { const g = new THREE.Group(), red = mat('#d6202f', { roughness: 0.9 }), w = mat('#ffffff', { roughness: 1 });
    const c1 = ell(red, 0.72, 0.8, 0.72, CONE); c1.position.set(0, 1.05, -0.05); g.add(c1);
    const c2 = ell(red, 0.3, 0.55, 0.3, CONE); c2.position.set(0.32, 1.48, -0.05); c2.rotation.z = -1.1; g.add(c2);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.16, 10, 36), w); cuff.rotation.x = Math.PI / 2; cuff.position.y = 0.66; g.add(cuff);
    const pom = ell(w, 0.18, 0.18, 0.18, SPH_LO); pom.position.set(0.62, 1.6, -0.05); g.add(pom); g.position.y = 0.12; g.rotation.z = -0.1; return g; },
  unicorn() { const g = new THREE.Group(); const cols = ['#ffd6f2', '#d8c7ff', '#c4f1ff', '#fff3b0'];
    for (let i = 0; i < 4; i++) { const r = 0.2 - i * 0.042, seg = ell(mat(cols[i], { roughness: 0.35, metalness: 0.2 }), r, 0.22, r, CONE); seg.position.y = 0.11 + i * 0.17; seg.rotation.y = i * 0.8; g.add(seg); }
    g.position.set(0, 0.92, 0.42); g.rotation.x = 0.4; return g; },
  bunnyears(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.8 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.06, 8, 36, Math.PI), m); band.position.y = 0.2; g.add(band);
    for (const s of [-1, 1]) { const e = ell(m, 0.17, 0.62, 0.08); e.position.set(s * 0.38, 1.4, 0); e.rotation.z = -s * 0.18; g.add(e);
      const inn = ell(mat('#ffc2d4'), 0.09, 0.48, 0.04); inn.position.set(s * 0.38, 1.4, 0.05); inn.rotation.z = -s * 0.18; g.add(inn); }
    g.rotation.x = -0.1; return g; },
  pirate() { const g = new THREE.Group(), k = mat('#1b1b20', { roughness: 0.8 });
    const body = ell(k, 1.05, 0.42, 0.62); body.position.y = 0.95; g.add(body);
    const brim = ell(k, 1.25, 0.12, 0.7); brim.position.y = 0.78; g.add(brim);
    const skull = ell(mat('#ffffff'), 0.14, 0.14, 0.05, SPH_LO); skull.position.set(0, 1.0, 0.6); g.add(skull);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.03, 6, 40, Math.PI), gold()); trim.position.set(0, 0.86, 0.12); trim.rotation.x = -0.25; g.add(trim); return g; },
  // ---- more for the face ----
  hearts(c, rig) { const g = new THREE.Group(), e = rig.eyeUnit, m = mat(c, { roughness: 0.2, transparent: true, opacity: 0.9 }), fm = mat('#2b2b30');
    const r = Math.max(0.22, e.s * 1.25);
    for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * e.x, e.y, e.z + 0.14);
      for (const k of [-1, 1]) { const l = ell(m, r * 0.55, r * 0.55, 0.05, SPH_LO); l.position.set(k * r * 0.42, r * 0.18, 0); h.add(l); }
      const tip = ell(m, r * 0.78, r * 0.78, 0.05, CONE); tip.rotation.z = Math.PI; tip.position.y = -r * 0.3; h.add(tip); g.add(h);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.8), fm); arm.position.set(s * (e.x + r * 0.9), e.y, e.z - 0.3); g.add(arm); }
    return g; },
  monocle(c, rig) { const g = new THREE.Group(), e = rig.eyeUnit, r = Math.max(0.24, e.s * 1.4);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 28), gold()); ring.position.set(e.x, e.y, e.z + 0.14); g.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshStandardMaterial({ color: '#dff3ff', transparent: true, opacity: 0.35, roughness: 0.05 })); lens.position.copy(ring.position); g.add(lens);
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.018, 4, 20, Math.PI * 0.8), gold()); chain.position.set(e.x + 0.05, e.y - r - 0.35, e.z + 0.05); chain.rotation.z = -1.2; g.add(chain); return g; },
  mustache(c, rig) { const g = new THREE.Group(), m = mat(c, { roughness: 0.9 }), n = rig.noseUnit || { y: -0.32, z: 1.0 };
    for (const s of [-1, 1]) { const a = ell(m, 0.2, 0.07, 0.07); a.position.set(s * 0.16, n.y - 0.1, n.z); a.rotation.z = s * 0.3; g.add(a);
      const tip = ell(m, 0.1, 0.05, 0.05); tip.position.set(s * 0.34, n.y - 0.02, n.z - 0.04); tip.rotation.z = -s * 0.6; g.add(tip); } return g; },
  nerd(c, rig) { const g = new THREE.Group(), e = rig.eyeUnit, fm = mat(c, { roughness: 0.4 }), r = Math.max(0.24, e.s * 1.35);
    const lm = new THREE.MeshStandardMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.25, roughness: 0.05 });
    for (const s of [-1, 1]) { const fr = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 4, 4), fm); fr.rotation.z = Math.PI / 4; fr.scale.set(1.15, 0.95, 1); fr.position.set(s * e.x, e.y, e.z + 0.14); g.add(fr);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(r, 4), lm); lens.rotation.z = Math.PI / 4; lens.position.set(s * e.x, e.y, e.z + 0.13); g.add(lens);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.8), fm); arm.position.set(s * (e.x + r * 0.95), e.y, e.z - 0.3); g.add(arm); }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.05, 2 * (e.x - r)) + 0.1, 0.06, 0.06), fm); bridge.position.set(0, e.y + 0.02, e.z + 0.16); g.add(bridge); return g; },
  // ---- more for the neck (neck units: a ring of radius 1, front +Z) ----
  bandana(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.9 });
    const t = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.17, 8, 36), m); t.rotation.x = Math.PI / 2; g.add(t);
    const tri = ell(m, 0.62, 0.62, 0.08, new THREE.ConeGeometry(1, 1, 3)); tri.rotation.z = Math.PI; tri.position.set(0, -0.35, 1.02); g.add(tri);
    for (let i = 0; i < 6; i++) { const d = ell(mat('#ffffff'), 0.05, 0.05, 0.02, SPH_LO); d.position.set((i % 3 - 1) * 0.2, -0.2 - Math.floor(i / 3) * 0.2, 1.08); g.add(d); } return g; },
  pearls() { const g = new THREE.Group(), m = mat('#fbf7ef', { roughness: 0.15, metalness: 0.15 });
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, b = ell(m, 0.11, 0.11, 0.11, SPH_LO); b.position.set(Math.cos(a) * 1.05, -0.05, Math.sin(a) * 1.05); g.add(b); } return g; },
  bell(c) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.12, 8, 36), mat(c, { roughness: 0.5 })); t.rotation.x = Math.PI / 2; g.add(t);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), gold()); b.position.set(0, -0.3, 1.12); g.add(b);
    const slit = ell(mat('#3a2a00'), 0.2, 0.03, 0.05); slit.position.set(0, -0.36, 1.4); g.add(slit); return g; },
  lei() { const g = new THREE.Group(); const cols = ['#ff5c8a', '#ffd23f', '#ffffff', '#ff9f43', '#c084fc'];
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, f = new THREE.Group(); f.position.set(Math.cos(a) * 1.08, -0.1, Math.sin(a) * 1.08);
      const pm = mat(cols[i % 5], { roughness: 0.6 }); for (let k = 0; k < 5; k++) { const p = ell(pm, 0.13, 0.13, 0.06, SPH_LO); const b = k / 5 * Math.PI * 2; p.position.set(Math.cos(b) * 0.1, Math.sin(b) * 0.1, 0); f.add(p); }
      f.lookAt(Math.cos(a) * 3, -0.1, Math.sin(a) * 3); g.add(f); } return g; },
  tie(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.5 });
    const knot = ell(m, 0.16, 0.14, 0.1, SPH_LO); knot.position.set(0, -0.05, 1.05); g.add(knot);
    const blade = ell(m, 0.2, 0.75, 0.06); blade.position.set(0, -0.72, 1.12); g.add(blade);
    const t = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.06, 6, 36), mat('#ffffff')); t.rotation.x = Math.PI / 2; g.add(t); return g; },
  chain() { const g = new THREE.Group(), m = gold();
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, l = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 6, 12), m); l.position.set(Math.cos(a) * 1.05, -0.08, Math.sin(a) * 1.05); l.rotation.y = -a + (i % 2) * Math.PI / 2; g.add(l); }
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 6), m); p.rotation.x = Math.PI / 2; p.position.set(0, -0.45, 1.1); g.add(p);
    const gem = ell(mat('#4dd2ff', { roughness: 0.1, metalness: 0.3 }), 0.12, 0.12, 0.06, SPH_LO); gem.position.set(0, -0.45, 1.16); g.add(gem); return g; },
  // ---- more for the back (back units: 1 = half the body's width, placed on the back every frame) ----
  wings() { const g = new THREE.Group(), m = mat('#ffffff', { roughness: 0.6 }); g.userData.back = true; g.userData.flap = [];
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.25, 0.1, 0); g.add(w); g.userData.flap.push([w, s]);
      for (let k = 0; k < 4; k++) { const f = ell(m, 0.62 - k * 0.1, 0.2, 0.05, SPH_LO); f.position.set(s * (0.55 - k * 0.04), 0.25 - k * 0.15, -0.05); f.rotation.z = s * (0.5 - k * 0.12); w.add(f); } }
    return g; },
  bwings(c) { const g = new THREE.Group(); g.userData.back = true; g.userData.flap = []; const m = mat(c, { roughness: 0.4, transparent: true, opacity: 0.92, side: THREE.DoubleSide }), m2 = mat('#ffffff', { transparent: true, opacity: 0.7 });
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.15, 0.1, 0); g.add(w); g.userData.flap.push([w, s]);
      const up = ell(m, 0.55, 0.45, 0.02); up.position.set(s * 0.5, 0.35, 0); up.rotation.z = s * 0.4; w.add(up);
      const lo = ell(m, 0.36, 0.3, 0.02); lo.position.set(s * 0.4, -0.12, 0.01); lo.rotation.z = -s * 0.3; w.add(lo);
      const dot = ell(m2, 0.12, 0.12, 0.025); dot.position.set(s * 0.6, 0.4, 0.01); w.add(dot); }
    return g; },
  backpack(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.8 }); g.userData.back = true;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.55), m); b.position.set(0, 0.25, 0); g.add(b);
    const lid = ell(m, 0.45, 0.14, 0.29); lid.position.set(0, 0.6, 0); g.add(lid);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.32, 0.12), mat('#2b2b30', { roughness: 0.8 })); pocket.position.set(0, 0.12, -0.32); g.add(pocket); return g; },
  jetpack() { const g = new THREE.Group(), m = mat('#c9d2dc', { metalness: 0.7, roughness: 0.3 }); g.userData.back = true; g.userData.flame = [];
    for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.8, 16), m); t.position.set(s * 0.26, 0.3, 0); g.add(t);
      const cap = ell(m, 0.22, 0.16, 0.22, SPH_LO); cap.position.set(s * 0.26, 0.7, 0); g.add(cap);
      const fl = ell(mat('#ff9f1c', { emissive: '#ff6a00', emissiveIntensity: 1.2 }), 0.15, 0.35, 0.15, CONE); fl.rotation.z = Math.PI; fl.position.set(s * 0.26, -0.28, 0); g.add(fl); g.userData.flame.push(fl); }
    return g; },
  dwings(c) { const g = new THREE.Group(), m = mat(c, { roughness: 0.6, side: THREE.DoubleSide }); g.userData.back = true; g.userData.flap = [];
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.2, 0.15, 0); g.add(w); g.userData.flap.push([w, s]);
      for (let k = 0; k < 3; k++) { const f = ell(m, 0.18, 0.75 - k * 0.12, 0.02, CONE); f.position.set(s * (0.35 + k * 0.28), 0.3 - k * 0.06, 0); f.rotation.z = s * (1.2 + k * 0.25); w.add(f); }
      const bone = ell(mat('#3a2a3a'), 0.06, 0.6, 0.06); bone.position.set(s * 0.5, 0.42, 0); bone.rotation.z = s * 1.3; w.add(bone); }
    return g; },
  cape(c) { const g = new THREE.Group(); const geo = new THREE.PlaneGeometry(1, 1, 12, 12);
    const m = new THREE.Mesh(geo, mat(c, { side: THREE.DoubleSide, roughness: 0.6 })); m.frustumCulled = false; g.add(m); g.userData.cape = geo; return g; },
};

// ---------- build ----------
export function buildCritter(look) {
  const sp = SPECIES[look.kind] || SPECIES.dog, vid = sp.v[look.variant] ? look.variant : Object.keys(sp.v)[0];
  const S = { ...sp.base, ...sp.v[vid] };
  const C = { main: look.main || S.main, second: look.second || S.second, third: S.third || S.second, eye: look.eye || S.eye || '#2a1a12' };
  const mats = [], texs = [];
  const M = (c, o) => { const m = mat(c, o); m.userData.base = m.color.clone(); mats.push(m); return m; };
  const tx = (base, pat, lib) => { const t = canvasTex((g, w, h) => { g.fillStyle = C[base] || base; g.fillRect(0, 0, w, h); (lib[pat] || lib.plain)(g, w, h, C); }); texs.push(t); return t; };
  const pal = { main: M(C.main), second: M(C.second), third: M(C.third), pink: M('#ff9db4'), nose: M('#1c1614', { roughness: 0.3 }), beak: M(S.beakC || '#f0b04a', { roughness: 0.45 }) };
  const P = (k) => (k && k[0] === '#' ? M(k) : pal[k] || pal.main);
  const mBody = M('#ffffff', { map: tx('main', S.bodyPat, BODY) }), mHead = M('#ffffff', { map: tx(S.headBase || 'main', S.headPat, HEAD) });

  const R = new THREE.Group();
  const rig = { root: R, S, kind: look.kind, mats, texs, eyes: [], ears: [], legs: [], wings: [], acc: [], A: { sleep: 0, blink: 2, look: 3, yaw: 0, pitch: 0, joy: 0, tw: 3, hop: 0 } };
  let torso, body, hp, head, skull, hr, tail = null, mouthG = null, tongue = null, throat = null;
  let neckPos, neckTilt, neckR;

  // ---- face pieces shared by every animal ----
  const eyesAt = (ex, ey, es, hw, depthK = 0.97) => {
    const zz = Math.sqrt(Math.max(0.05, 1 - ex * ex - ey * ey));
    rig.eyeUnit = { x: ex * hw, y: ey * 0.94, z: zz, s: es };
    for (const sd of [-1, 1]) {
      const p = V(sd * ex * hr * hw, ey * hr * 0.94, zz * hr * depthK);
      if (S.patches) { const pa = ell(P('second'), es * hr * 1.45, es * hr * 1.9, es * hr * 0.5); pa.position.copy(p).multiplyScalar(0.985).add(V(sd * 0.008, -0.012, 0)); aim(pa, V(sd * ex * 0.7, ey * 0.4, 1)); pa.rotateZ(sd * 0.55); head.add(pa); }
      const e = makeEye(C.eye); e.g.position.copy(p); e.g.scale.setScalar(es * hr); aim(e.g, V(sd * ex * 0.55, ey * 0.4, 1)); head.add(e.g); rig.eyes.push(e);
    }
  };
  const cheeks = (x, y) => { const cm = new THREE.MeshBasicMaterial({ color: 0xff7d9c, transparent: true, opacity: 0.42, depthWrite: false });
    for (const sd of [-1, 1]) { const z = Math.sqrt(Math.max(0.05, 1 - x * x - y * y)); const c = new THREE.Mesh(new THREE.CircleGeometry(1, 20), cm); c.position.set(sd * x * hr * (S.headW || 1) * 1.01, y * hr * 0.94, z * hr * 1.01); c.scale.setScalar(hr * 0.15); aim(c, V(sd * x, y, z)); head.add(c); rig.cheeks = (rig.cheeks || []).concat(c); } };
  const wMouth = (pos, k, wide = false) => {
    mouthG = new THREE.Group(); mouthG.position.copy(pos); mouthG.rotation.x = -0.3; head.add(mouthG); const mm = mat('#2a1c18');
    if (wide) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.008, 6, 28, Math.PI), mm); mouthG.add(a); rig.arcs = [a]; }
    else { rig.arcs = [-1, 1].map((s) => { const a = new THREE.Mesh(new THREE.TorusGeometry(0.016 * k, 0.0052 * k, 6, 14, Math.PI), mm); a.position.x = s * 0.0158 * k; mouthG.add(a); return a; }); }
    if (S.tongue) { tongue = ell(mat('#ff6f8f'), 0.018 * k, 0.01 * k, 0.02 * k); tongue.position.set(0, -0.016 * k, 0.004); mouthG.add(tongue); }
    if (S.teeth) for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.011 * k, 0.016 * k, 0.005 * k), mat('#ffffff')); t.position.set(s * 0.0065 * k, -0.012 * k, 0.003); mouthG.add(t); }
  };

  if (S.rig === 'quad') {
    const [bx, by, bz] = S.body; hr = S.head; const hw = S.headW || 1;
    torso = new THREE.Group(); torso.position.y = S.bodyY; R.add(torso);
    body = ell(mBody, bx, by, bz); torso.add(body);
    hp = new THREE.Group(); hp.position.set(0, S.bodyY + by * (S.headY ?? 0.5), bz * (S.headZ ?? 0.62)); R.add(hp);
    head = new THREE.Group(); head.position.set(0, hr * 0.72, hr * 0.28); hp.add(head);
    skull = ell(mHead, hr * hw, hr * 0.94, hr); head.add(skull);
    if (S.neck) { const a = V(0, S.bodyY + by * 0.45, bz * 0.72), b = hp.position.clone().add(V(0, hr * 0.4, hr * 0.1)), d = b.clone().sub(a);
      const nk = new THREE.Mesh(new THREE.CapsuleGeometry(S.neck, d.length(), 6, 12), P('main')); nk.position.copy(a).add(d.clone().multiplyScalar(0.5));
      nk.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); R.add(nk); }
    if (S.hump) for (let i = 0; i < S.hump; i++) { const z = S.hump === 1 ? -bz * 0.05 : (i ? -bz * 0.38 : bz * 0.25);
      const h = ell(P('main'), bx * (S.hump === 1 ? 0.62 : 0.48), by * (S.hump === 1 ? 0.75 : 0.78), bz * (S.hump === 1 ? 0.5 : 0.3)); h.position.set(0, by * (S.hump === 1 ? 0.82 : 0.9), z); torso.add(h); }
    // snout, nose, mouth
    const [sx, sy, sz] = S.snout; const sn = ell(P(S.snoutC || 'second'), sx, sy, sz); sn.position.set(0, -hr * 0.3, hr * 0.8); head.add(sn);
    const nose = ell(P(S.noseC || 'nose'), S.nose * 1.35, S.nose * 0.95, S.nose * 0.9); nose.position.set(0, -hr * 0.3 + sy * 0.55, hr * 0.8 + sz * 0.9); head.add(nose);
    rig.noseUnit = { y: (-hr * 0.3) / hr, z: (hr * 0.8 + sz * 0.95) / hr };
    wMouth(V(0, -hr * 0.3 - sy * 0.5, hr * 0.8 + sz * 0.78), hr / 0.21);
    if (S.whiskers) { const wm = mat(C.main === '#2a2a30' || /^#[0-4]/.test(C.main) ? '#e8e8e8' : '#4a4040');
      for (const sd of [-1, 1]) for (let k = -1; k <= 1; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.13, 4), wm); w.rotation.z = Math.PI / 2 + k * 0.16 * sd; w.position.set(sd * (sx * 0.7 + 0.065), -hr * 0.3 + k * 0.008, hr * 0.8 + sz * 0.4); head.add(w); } }
    if (S.pouch) for (const sd of [-1, 1]) { const p = ell(P('second'), hr * 0.34, hr * 0.3, hr * 0.3); p.position.set(sd * hr * 0.52, -hr * 0.32, hr * 0.48); head.add(p); }
    eyesAt(S.eyes?.x ?? 0.4, S.eyes?.y ?? 0.12, S.eyes?.s ?? 0.2, hw);
    cheeks(0.6, -0.22);
    // ears
    const es = S.earS || 1;
    for (const sd of [-1, 1]) { const piv = new THREE.Group(); head.add(piv);
      if (S.ears === 'pointy') { const w = S.catEars ? 0.1 : 0.075, hh = S.catEars ? 0.13 : 0.16;
        piv.position.set(sd * hr * 0.5 * hw, hr * 0.7, -hr * 0.05); piv.rotation.set(-0.1, 0, -sd * (S.catEars ? 0.42 : 0.3));
        const e = ell(P(S.earC || 'main'), w * es, hh * es, w * 0.55 * es, CONE); e.position.y = hh * es * 0.42; piv.add(e);
        const inn = ell(pal.pink, w * 0.55 * es, hh * 0.68 * es, w * 0.18 * es, CONE); inn.position.set(0, hh * es * 0.34, w * 0.32 * es); piv.add(inn);
        if (S.earTip) { const tp = ell(P(S.earTip), w * 0.44 * es, hh * 0.38 * es, w * 0.28 * es, CONE); tp.position.y = hh * es * 0.78; piv.add(tp); } }
      else if (S.ears === 'floppy') { piv.position.set(sd * hr * 0.74 * hw, hr * 0.5, -hr * 0.02); piv.rotation.set(0, 0, sd * 0.22);
        const e = ell(P(S.earC || 'main'), 0.05 * es, 0.12 * es, 0.085 * es); e.position.set(sd * 0.018, -0.085 * es, 0); piv.add(e); }
      else if (S.ears === 'round') { piv.position.set(sd * hr * 0.6 * hw, hr * 0.74, -hr * 0.08);
        piv.add(ell(P(S.earC || 'main'), 0.065 * es, 0.065 * es, 0.04 * es)); if (!S.patches) { const inn = ell(pal.pink, 0.036 * es, 0.036 * es, 0.02 * es); inn.position.z = 0.026 * es; piv.add(inn); } }
      else if (S.ears === 'bat') { piv.position.set(sd * hr * 0.5 * hw, hr * 0.7, -hr * 0.06); piv.rotation.set(-0.06, 0, -sd * 0.34); // big, upright, rounded
        const e = ell(P(S.earC || 'main'), 0.072 * es, 0.092 * es, 0.03 * es); e.position.y = 0.07 * es; piv.add(e);
        const inn = ell(pal.pink, 0.034 * es, 0.05 * es, 0.012 * es); inn.position.set(0, 0.062 * es, 0.024 * es); piv.add(inn); }
      else if (S.ears === 'long') { piv.position.set(sd * hr * 0.32, hr * 0.8, -hr * 0.1); piv.rotation.set(-0.12, 0, -sd * 0.16);
        const e = ell(P(S.earC || 'main'), 0.048, 0.17, 0.03); e.position.y = 0.15; piv.add(e);
        const inn = ell(pal.pink, 0.03, 0.13, 0.012); inn.position.set(0, 0.15, 0.022); piv.add(inn); }
      rig.ears.push({ piv, sd, r0: piv.rotation.clone(), type: S.ears }); }
    // legs: each hangs from a hip so it can fold under for sleeping
    const hipY = S.bodyY - by * 0.35, L = hipY, lr = S.legR;
    for (const [sx2, sz2] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const piv = new THREE.Group(); piv.position.set(sx2 * bx * 0.52, hipY, sz2 * bz * 0.55); R.add(piv);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(lr, Math.max(0.01, L - 2 * lr), 6, 14), P(S.legC || 'main')); leg.position.y = -L / 2; piv.add(leg);
      const pk = sz2 < 0 && S.pawBack ? S.pawBack : 1;
      const paw = ell(P(S.pawC || S.legC || 'main'), lr * 1.12, lr * 0.62, lr * 1.3 * pk); paw.position.set(0, -L + lr * 0.5, lr * 0.3 * pk); piv.add(paw);
      rig.legs.push({ piv, leg, front: sz2 > 0, x0: piv.position.x }); }
    // tail: a chain of soft balls along a curve
    tail = new THREE.Group(); tail.position.set(0, S.bodyY + by * 0.35, -bz * 0.9); R.add(tail);
    const ts = S.tailS || 1, seg = (p, r, m) => { const s = ell(m, r, r, r, SPH_LO); s.position.copy(p); tail.add(s); };
    const tc = (s, i) => (S.tailStripes && i % 3 === 1 ? P('third') : s > 0.72 && S.tailTip ? P(S.tailTip) : P(S.tailC || 'main'));
    if (S.tail === 'curl') { const Rr = 0.055 * ts; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 1.45; seg(V(0, Rr - Rr * Math.cos(a), -Rr * Math.sin(a)), lerp(0.036, 0.022, i / 12) * ts, tc(i / 12, i)); } }
    else if (S.tail === 'long') { for (let i = 0; i <= 14; i++) { const s = i / 14; seg(V(0, 0.27 * Math.pow(s, 1.25), -0.11 * Math.sin(s * 2.6) - 0.01 * s), 0.024 * ts * (1 - s * 0.2), tc(s, i)); } }
    else if (S.tail === 'fluffy') { for (let i = 0; i <= 12; i++) { const s = i / 12; seg(V(0, 0.05 * s + 0.1 * s * s, -0.2 * s * ts), (0.03 + 0.045 * Math.sin(Math.min(1, s * 1.1) * Math.PI * 0.85)) * ts, tc(s, i)); } }
    else if (S.tail === 'stub') seg(V(0, 0.01, -0.01), 0.045 * ts, P(S.tailC || 'main'));
    neckPos = hp.position.clone(); neckTilt = 0.6; neckR = hr * 0.62;
    rig.dims = { bx, by, bz, bodyY: S.bodyY, hipY };
  } else if (S.rig === 'bird') {
    const [bx, by, bz] = S.body; hr = S.head;
    torso = new THREE.Group(); torso.position.y = S.bodyY; R.add(torso);
    body = ell(mBody, bx, by, bz); torso.add(body);
    hp = new THREE.Group(); hp.position.set(0, S.bodyY + by * 0.62, bz * 0.1); R.add(hp);
    head = new THREE.Group(); head.position.set(0, hr * 0.78, hr * 0.12); hp.add(head);
    skull = ell(mHead, hr, hr * 0.96, hr); head.add(skull);
    if (S.beak === 'hook') { const bk = new THREE.Group(); bk.position.set(0, -hr * 0.12, hr * 0.88); head.add(bk);
      const up = ell(pal.beak, hr * 0.3, hr * 0.3, hr * 0.36); up.position.set(0, hr * 0.05, hr * 0.06); bk.add(up);
      const hook = ell(pal.beak, hr * 0.15, hr * 0.32, hr * 0.15, CONE); hook.rotation.x = Math.PI - 0.5; hook.position.set(0, -hr * 0.1, hr * 0.3); bk.add(hook);
      const lo = ell(M('#3a3a3a'), hr * 0.2, hr * 0.13, hr * 0.2); lo.position.set(0, -hr * 0.18, hr * 0.04); bk.add(lo); }
    else { const bk = ell(pal.beak, hr * 0.17, hr * 0.45, hr * 0.14, CONE); bk.rotation.x = Math.PI / 2; bk.position.set(0, -hr * 0.12, hr * 1.08); head.add(bk); }
    eyesAt(S.eyes.x, S.eyes.y, S.eyes.s, 1);
    cheeks(0.55, -0.25);
    if (S.crest) for (let i = 0; i < 4; i++) { const f = ell(P('second'), 0.02, 0.13, 0.02, CONE); f.position.set(0, hr * 0.92 + 0.04, 0.02 - i * 0.03); f.rotation.x = -0.45 - i * 0.18; head.add(f); }
    for (const sd of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sd * bx * 0.9, S.bodyY + by * 0.38, -bz * 0.05); piv.rotation.z = sd * 0.12; R.add(piv);
      const w = ell(P(S.wingC || 'main'), bx * 0.24, by * 0.62, bz * 0.62); w.position.set(sd * 0.004, -by * 0.42, 0); piv.add(w);
      if (S.wingTip) { const t = ell(P(S.wingTip), bx * 0.2, by * 0.3, bz * 0.42); t.position.set(sd * 0.008, -by * 0.86, -bz * 0.14); piv.add(t); }
      rig.wings.push({ piv, sd }); }
    if (S.tail === 'feathers') { tail = new THREE.Group(); tail.position.set(0, S.bodyY - by * 0.55, -bz * 0.72); tail.rotation.x = -0.55; R.add(tail);
      for (let k = -1; k <= 1; k++) { const f = ell(P(S.tailC || 'third'), 0.03, 0.14, 0.01); f.position.set(k * 0.026, -0.11, 0); f.rotation.z = k * 0.2; tail.add(f); } }
    for (const sd of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.05, 4, 8), P(S.feetC || '#e0a050')); leg.position.set(sd * 0.06, 0.05, bz * 0.2); R.add(leg);
      const f = ell(P(S.feetC || '#e0a050'), 0.045, 0.018, 0.065); f.position.set(sd * 0.065, 0.016, bz * 0.35); R.add(f); }
    neckPos = hp.position.clone(); neckTilt = 0.08; neckR = Math.max(Math.max(bx, bz) * 0.79, hr * 0.62) * 1.13; // ring must clear the round body
    rig.dims = { bx, by, bz, bodyY: S.bodyY, hipY: 0.06 };
  } else { // frog
    hr = S.head;
    torso = new THREE.Group(); torso.position.y = 0.15; R.add(torso);
    body = ell(mBody, 0.24, 0.15, 0.22); torso.add(body);
    hp = new THREE.Group(); hp.position.set(0, 0.2, 0.06); R.add(hp);
    head = new THREE.Group(); head.position.set(0, 0.05, 0.08); hp.add(head);
    skull = ell(mHead, 0.23, 0.14, 0.17); head.add(skull);
    rig.eyeUnit = { x: 0.75, y: 0.85, z: 0.6, s: 0.32 };
    for (const sd of [-1, 1]) { const bulge = ell(P('main'), 0.075, 0.075, 0.072); bulge.position.set(sd * 0.12, 0.12, 0.05); head.add(bulge);
      const e = makeEye(C.eye); e.g.position.set(sd * 0.13, 0.15, 0.105); e.g.scale.setScalar(0.052); aim(e.g, V(sd * 0.35, 0.25, 1)); head.add(e.g); rig.eyes.push(e); }
    wMouth(V(0, -0.035, 0.158), 1, true); mouthG.rotation.x = -0.15;
    const cm = new THREE.MeshBasicMaterial({ color: 0xff7d9c, transparent: true, opacity: 0.4, depthWrite: false });
    for (const sd of [-1, 1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.03, 18), cm); c.position.set(sd * 0.155, 0.0, 0.118); aim(c, V(sd * 0.6, 0, 0.8)); head.add(c); rig.cheeks = (rig.cheeks || []).concat(c); }
    throat = ell(P('second'), 0.09, 0.05, 0.07); throat.position.set(0, -0.08, 0.07); head.add(throat);
    for (const sd of [-1, 1]) {
      const th = ell(P('main'), 0.075, 0.06, 0.12); th.position.set(sd * 0.2, 0.08, -0.06); th.rotation.y = sd * 0.4; R.add(th);
      const ft = ell(P('main'), 0.06, 0.014, 0.085); ft.position.set(sd * 0.26, 0.012, 0.04); ft.rotation.y = sd * 0.3; R.add(ft);
      const fl = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.07, 4, 10), P('main')); fl.position.set(sd * 0.14, 0.06, 0.13); fl.rotation.z = sd * 0.25; R.add(fl);
      const hd = ell(P('main'), 0.04, 0.012, 0.045); hd.position.set(sd * 0.16, 0.012, 0.16); R.add(hd); }
    neckPos = V(0, 0.2, 0.1); neckTilt = 0.35; neckR = 0.17;
    rig.dims = { bx: 0.24, by: 0.15, bz: 0.22, bodyY: 0.15, hipY: 0.05 };
  }
  rig.parts = { torso, body, hp, head, skull };
  rig.hr = hr;
  // anchors for things to wear
  const aHead = new THREE.Group(); aHead.scale.setScalar(hr); head.add(aHead);
  const aNeck = new THREE.Group(); aNeck.position.copy(neckPos); aNeck.rotation.x = neckTilt; aNeck.scale.setScalar(neckR); R.add(aNeck);
  rig.anchor = { head: aHead, face: aHead, neck: aNeck, back: torso };
  rig.footprint = Math.max(rig.dims.bx, rig.dims.bz);

  rig.setAcc = (list) => {
    rig.acc.forEach((o) => { o.parent?.remove(o); disposeTree(o); }); rig.acc = [];
    list.forEach(({ id, color }) => { const f = ACC[id]; if (!f) return; const o = f(color || '#ff4d6d', rig); o.userData.id = id; rig.anchor[ACC_SLOT[id]].add(o); rig.acc.push(o); });
  };
  rig.top = () => aHead.localToWorld(V(0, 1.1, 0));
  rig.poke = () => { rig.A.joy = 1.1; };

  // ---- every frame: shape, pose, face ----
  rig.update = (st, t, dt, cam) => {
    const A = rig.A, D = rig.dims, { fat, muscle, neglect, under } = st;
    let mood = st.mood; if (A.joy > 0) { A.joy -= dt; mood = Math.max(mood, 0.95); }
    A.sleep = lerp(A.sleep, st.asleep ? 1 : 0, Math.min(1, dt * 2.5)); const sl = A.sleep;
    const sad = clamp01(clamp01((0.45 - mood) * 2) * 0.6 + neglect * 0.4);
    // body: fat makes it round and wide, workouts a little broader, too little food thin
    const bw = 1 + fat * 0.5 + muscle * 0.08 - under * 0.22, bh = 1 + fat * 0.3 - under * 0.14, bl = 1 + fat * 0.12;
    const br = 1 + Math.sin(t * (st.asleep ? 1.4 : 2.4)) * 0.014;
    body.scale.set(D.bx * bw, D.by * bh * br, D.bz * bl);
    torso.position.y = Math.max(D.bodyY - fat * 0.015, D.by * bh + 0.012);
    const thick = 1 + muscle * 0.55 + fat * 0.22 - under * 0.3;
    rig.legs.forEach((l) => { const k = thick * (l.front ? 1 + muscle * 0.25 : 1); l.leg.scale.set(k, 1, k); l.piv.position.x = l.x0 * (1 + fat * 0.3 + muscle * 0.1);
      l.piv.rotation.x = (l.front ? -1.45 : 1.45) * sl; });
    rig.wings.forEach((w) => { w.piv.scale.set(1 + muscle * 0.4, 1, 1 + muscle * 0.2); w.piv.position.x = w.sd * D.bx * 0.9 * bw;
      const flap = A.joy > 0 ? Math.abs(Math.sin(t * 18)) * 0.9 : mood > 0.8 ? Math.max(0, Math.sin(t * 2.2)) ** 8 * 0.6 : 0;
      w.piv.rotation.z = w.sd * (0.12 + flap - sl * 0.08); });
    skull.scale.x = (S.rig === 'frog' ? 0.23 : hr * (S.headW || 1)) * (1 + fat * 0.1 - under * 0.05);
    head.scale.setScalar(st.young ? 1.14 : 1);
    // lying down to sleep (four-legged: legs fold under, body to the ground)
    const drop = S.rig === 'quad' ? Math.max(0, torso.position.y - body.scale.y - 0.012) : 0.02;
    R.position.y = -drop * sl;
    // head: wander, sometimes look at you, droop when sad
    A.look -= dt; if (A.look < -3) A.look = 4 + Math.random() * 5;
    let yaw = Math.sin(t * 0.45) * 0.3 + Math.sin(t * 1.13) * 0.06, pitch = 0;
    if ((A.look < 0 || A.joy > 0) && cam) { const d = cam.clone().sub(hp.position); yaw = clamp(Math.atan2(d.x, d.z), -0.8, 0.8); pitch = -clamp(Math.atan2(d.y - 0.3, Math.hypot(d.x, d.z)), -0.3, 0.5) * 0.6; }
    A.yaw = lerp(A.yaw, yaw, Math.min(1, dt * 3)); A.pitch = lerp(A.pitch, pitch, Math.min(1, dt * 3));
    hp.rotation.set((A.pitch + sad * 0.35) * (1 - sl) + sl * 0.18, A.yaw * (1 - sl) + sl * 0.35, Math.sin(t * 0.31 + 1) * 0.16 * mood * (1 - sl) + sl * 0.4);
    // ears: back and down when sad, a twitch now and then
    A.tw -= dt; if (A.tw < 0) A.tw = 2.5 + Math.random() * 4; const tw = A.tw < 0.18 ? Math.sin(A.tw / 0.18 * Math.PI) * 0.35 : 0;
    rig.ears.forEach((e, i) => { const r0 = e.r0, tws = i === (Math.floor(t) % 2) ? tw : 0;
      if (e.type === 'pointy' || e.type === 'bat') e.piv.rotation.set(r0.x - sad * 0.55 - sl * 0.3, 0, r0.z - e.sd * (sad * 0.35 + tws));
      else if (e.type === 'floppy') e.piv.rotation.set(0, 0, r0.z + e.sd * (sad * 0.12 + tws * 0.5));
      else if (e.type === 'long') e.piv.rotation.set(r0.x - sad * 0.9 - sl * 0.9, 0, r0.z - e.sd * tws);
      else e.piv.rotation.set(0, 0, -e.sd * tws * 0.4); });
    // tail
    if (tail) { const wag = Math.sin(t * lerp(2, 13, mood)) * lerp(0.05, 0.55, mood) * (1 - sl);
      if (S.rig === 'bird') tail.rotation.set(-0.55 + Math.sin(t * 2) * 0.05, wag * 0.3, 0);
      else tail.rotation.set(-sad * 0.7 + (S.tail === 'long' ? Math.sin(t * 1.3) * 0.08 : 0), wag + sl * 1.1, 0); }
    // birds waddle, frogs breathe through the throat and hop when happy
    R.rotation.z = S.rig === 'bird' ? Math.sin(t * 2.4) * 0.05 * mood * (1 - sl) : 0;
    if (throat) throat.scale.y = 0.05 * (1 + 0.35 * Math.max(0, Math.sin(t * 4.2)));
    // eyes: blink, ^^ when petted, closed lines when asleep, heavy when sad
    A.blink -= dt; if (A.blink < -0.13) A.blink = 2 + Math.random() * 3.5;
    const open = A.blink < 0 ? 0.1 : lerp(0.55, 1, clamp01(mood * 1.7));
    rig.eyes.forEach((e) => { const closed = sl > 0.5, happy = A.joy > 0 && !closed;
      e.open.visible = !closed && !happy; e.arc.visible = closed || happy; e.arc.rotation.z = closed ? Math.PI : 0; e.arc.position.y = closed ? 0.2 : -0.25;
      e.open.scale.y = lerp(e.open.scale.y, open, Math.min(1, dt * 22)); });
    if (rig.arcs) rig.arcs.forEach((a) => { a.rotation.z = mood > 0.4 || sl > 0.5 ? Math.PI : 0; });
    if (tongue) tongue.visible = mood > 0.75 && sl < 0.5;
    (rig.cheeks || []).forEach((c) => { c.visible = mood > 0.4 && sl < 0.5; });
    // colour: dull and grey when neglected, a warm glow for a legend
    const k = neglect * 0.65 + under * 0.2, glow = st.legend ? 0.07 + 0.03 * Math.sin(t * 3) : 0;
    mats.forEach((m) => { m.color.copy(m.userData.base).lerp(GREY, k); m.emissive.setRGB(glow, glow * 0.65, 0); });
    // cape follows the body
    rig.acc.forEach((o) => { const geo = o.userData.cape; if (geo) shapeCape(geo, o, body.scale, t, S.rig);
      const bs = body.scale, u = o.userData;
      if (u.back) { o.scale.setScalar(Math.max(bs.x, bs.z * 0.8)); if (S.rig === 'bird') { o.position.set(0, bs.y * 0.15, -bs.z * 0.95); o.rotation.set(-1.25, 0, 0); } else { o.position.set(0, bs.y * 0.92, -bs.z * 0.12); o.rotation.set(0, 0, 0); } }
      if (u.flap) u.flap.forEach(([w, s]) => { w.rotation.y = s * (0.25 + Math.sin(t * 3) * 0.25); });
      if (u.flame) u.flame.forEach((f, i) => { f.scale.y = 0.35 * (0.8 + Math.sin(t * 22 + i * 2) * 0.25); });
      if (u.bob) o.position.y = 1.55 + Math.sin(t * 2) * 0.05; });
  };
  rig.dispose = () => { disposeTree(R); texs.forEach((t) => t.dispose()); };
  return rig;
}

function shapeCape(geo, o, bs, t, kind) {
  const p = geo.attributes.position, base = geo.userData.base || (geo.userData.base = p.array.slice());
  for (let i = 0; i < p.count; i++) {
    const u = base[i * 3], v = base[i * 3 + 1] + 0.5; // u: -0.5..0.5 across, v: 0 (far end) .. 1 (neck)
    let x, y, z;
    if (kind === 'bird') { const phi = u * 2.0, yy = lerp(-bs.y * 0.95, bs.y * 0.55, v), k = Math.sqrt(Math.max(0.12, 1 - (yy / bs.y) ** 2)) * 1.06 + (1 - v) * 0.12;
      x = Math.sin(phi) * bs.x * k; y = yy; z = -Math.cos(phi) * bs.z * k - (1 - v) * 0.03 * (1 + Math.sin(t * 4 + u * 6) * 0.5); }
    else { const phi = u * 2.3, zz = lerp(-bs.z * 0.85, bs.z * 0.4, v), k = Math.sqrt(Math.max(0.15, 1 - (zz / bs.z) ** 2)) * 1.05;
      x = Math.sin(phi) * bs.x * k; y = Math.cos(phi) * bs.y * k + Math.sin(t * 5 + u * 7) * 0.006 * (1 - v); z = zz; }
    p.setXYZ(i, x, y, z);
  }
  p.needsUpdate = true; geo.computeVertexNormals();
}
function disposeTree(o) { o.traverse((m) => { if (m.geometry && !SHARED.has(m.geometry)) m.geometry.dispose(); if (m.material) [].concat(m.material).forEach((x) => x.dispose()); }); }
