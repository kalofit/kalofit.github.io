'use strict';
/* Kalo web app — calorie, weight, workout and progress-photo tracker. Everything is stored on this device. */

// ============================ helpers ============================
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, d = 0) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : d; };
const fmt = (n, dec = 1) => { const r = Number(n.toFixed(dec)); return Number.isInteger(r) ? String(r) : r.toFixed(dec).replace(/0+$/, '').replace(/\.$/, ''); };
const grouped = (n) => Math.round(n).toLocaleString('en-US');
const uid = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => iso(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let he = false;
const t = (en, h) => (he ? h : en);
const dfmt = (s, opts) => new Intl.DateTimeFormat(he ? 'he-IL' : 'en-GB', opts).format(new Date(s + 'T12:00:00'));
const HE_DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const EN_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const dayShort = (s) => { const w = new Date(s + 'T12:00:00').getDay(); return he ? HE_DAYS[w] : EN_DAYS[w]; };

// ============================ themes ============================
const THEMES = [
  ['sun', 'Sunshine', 'שמש', '☀️', '#0F0E0B', '#1B1915', '#26231C', '#332E24', '#FFD60A', '#FFE45C', '#FFAA00', '#FFF8E7', '#A9A291'],
  ['ocean', 'Ocean', 'אוקיינוס', '🌊', '#081218', '#111E26', '#1A2A34', '#243844', '#4FD1FF', '#A0EBFF', '#2F8CFF', '#EAF8FF', '#8FA9B6'],
  ['mint', 'Fresh mint', 'מנטה', '🌿', '#09120E', '#121E18', '#1B2A22', '#24382D', '#3EF0A0', '#A6FFD5', '#12B886', '#EBFFF4', '#8DAE9D'],
  ['berry', 'Berry', 'פטל', '🍓', '#130A0F', '#211219', '#2E1A24', '#3E2430', '#FF5FA2', '#FFA6CB', '#E0337E', '#FFEEF5', '#B4919F'],
  ['sunset', 'Sunset', 'שקיעה', '🌅', '#130C09', '#211611', '#2E1F18', '#3F2A20', '#FF8A3D', '#FFC07A', '#FF5E3A', '#FFF2E8', '#B59C8D'],
  ['galaxy', 'Galaxy', 'גלקסיה', '🔮', '#0E0B16', '#181325', '#221B33', '#2F2545', '#B88CFF', '#DCC8FF', '#8A5CFF', '#F4EEFF', '#A197B8'],
  ['lime', 'Neon lime', 'ליים ניאון', '⚡', '#0B0E07', '#151A10', '#1F2618', '#2B3421', '#C6FF3D', '#E8FF9E', '#8BD400', '#F6FFE6', '#9EAA8A'],
  ['cherry', 'Cherry', 'דובדבן', '🍒', '#130909', '#201111', '#2D1818', '#3E2222', '#FF4D4D', '#FF9A8A', '#D7263D', '#FFEDEC', '#B59393'],
  ['gold', 'Black gold', 'זהב שחור', '👑', '#000000', '#111111', '#1B1B1B', '#2A2A2A', '#E5B95C', '#F5DB9C', '#B8862E', '#FAF6EC', '#9C9686'],
  ['ice', 'Ice', 'קרח', '🧊', '#0D0F12', '#171A1F', '#21252C', '#2E333B', '#E8EEF5', '#FFFFFF', '#A9B8C9', '#F7F9FC', '#959DA8'],
].map(([id, en, h, emoji, bg, card, card2, line, accent, light, deep, text, muted]) => ({ id, en, he: h, emoji, bg, card, card2, line, accent, light, deep, text, muted }));

// light / dark: follows the phone unless the user picks one in Settings
const DARK_MQ = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => { const m = D.settings.mode || 'auto'; return m === 'auto' ? DARK_MQ.matches : m === 'dark'; };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, w) => '#' + hex(a).map((x, i) => Math.round(x * w + hex(b)[i] * (1 - w)).toString(16).padStart(2, '0')).join('');
const lum = (c) => { const [r, g, b] = hex(c).map((x) => x / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
function applyTheme() {
  const p = THEMES.find((x) => x.id === D.settings.theme) || THEMES.find((x) => x.id === 'ice');
  const dark = isDark();
  let v;
  if (dark) v = { ...p, on: p.bg, atext: p.accent, danger: '#FF6B5B', coral: '#FF8A65', mint: '#5EE6A8', sky: '#6CC6FF', lilac: '#B69CFF' };
  else {
    const pale = lum(p.accent) > 0.9; // near-white accents (Ice) need a dark accent on a light page
    const accent = pale ? '#3B4452' : p.accent, light = pale ? '#5A6474' : p.light, deep = pale ? '#232932' : p.deep;
    v = { bg: mix(accent, '#F7F6F2', 0.06), card: '#FFFFFF', card2: mix(accent, '#F1F0EC', 0.1), line: mix(accent, '#E2E0DA', 0.18), accent, light, deep,
      text: '#1B1914', muted: '#6B675E', on: pale ? '#FFFFFF' : '#1B1914', atext: pale ? accent : mix(deep, '#000000', 0.62),
      danger: '#D93A2B', coral: '#E0602D', mint: '#139A63', sky: '#1C80C4', lilac: '#6F4BD6' };
  }
  const r = document.documentElement.style;
  for (const k of ['bg', 'card', 'card2', 'line', 'accent', 'light', 'deep', 'text', 'muted', 'on', 'atext', 'danger', 'coral', 'mint', 'sky', 'lilac']) r.setProperty('--' + k, v[k]);
  r.colorScheme = dark ? 'dark' : 'light';
  $('meta[name=theme-color]').setAttribute('content', v.bg);
}
DARK_MQ.addEventListener?.('change', () => { if ((D.settings.mode || 'auto') === 'auto') render(); });
function applyLang() {
  he = D.settings.lang === 'he';
  document.documentElement.lang = he ? 'he' : 'en';
  document.documentElement.dir = he ? 'rtl' : 'ltr';
}

// ============================ storage (IndexedDB) ============================
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('kalo', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  tx(mode, fn) {
    return new Promise((res, rej) => {
      const tx = this.db.transaction('kv', mode); const st = tx.objectStore('kv');
      const req = fn(st);
      tx.oncomplete = () => res(req && req.result); tx.onerror = () => rej(tx.error);
    });
  },
  get(k) { return this.tx('readonly', (s) => s.get(k)); },
  set(k, v) { return this.tx('readwrite', (s) => s.put(v, k)); },
  del(k) { return this.tx('readwrite', (s) => s.delete(k)); },
  keys() { return this.tx('readonly', (s) => s.getAllKeys()); },
};

const defaults = () => ({
  profile: null, foods: [], weights: [], photos: [], products: [], customFoods: [], workouts: [], startDate: null, cloudUid: null, cloudRev: 0,
  settings: {
    lang: /^(he|iw)/i.test(navigator.language || '') ? 'he' : 'en', theme: 'ice', provider: 'kalo',
    mode: 'auto',
  },
});
let D = defaults();
let saveTimer = 0;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(() => DB.set('state', D).catch(() => toast(t('Could not save!', 'השמירה נכשלה!'))), 150); schedulePush(); }

const imgCache = new Map();
async function putImg(id, dataUrl) { imgCache.set(id, dataUrl); await DB.set('img:' + id, dataUrl); }
async function getImg(id) { if (imgCache.has(id)) return imgCache.get(id); const v = await DB.get('img:' + id); if (v) imgCache.set(id, v); return v; }
function delImg(id) { if (!id) return; imgCache.delete(id); DB.del('img:' + id); }
function hydrateImages() {
  $$('img[data-img]').forEach(async (el) => { const v = await getImg(el.dataset.img); if (v) el.src = v; else el.style.visibility = 'hidden'; });
}

// ============================ account & cloud sync (Firebase) ============================
// Signed-in users keep everything in Firestore under users/{uid} (food log split by month in users/{uid}/foods/{YYYY-MM}).
// Photos and AI keys stay on the device.
const FB_CFG = { apiKey: 'AIzaSyA9Ds1KikZgvVKjMZ_k8mpceQP3hi7WXms', authDomain: 'kalo-bbfc7.firebaseapp.com', projectId: 'kalo-bbfc7', appId: '1:1040721034447:web:c072f2108ff83998804bba' };
const FB_V = '12.12.0';
const LOCAL_ONLY = ['geminiKey', 'claudeKey'];
const CLOUD = { user: null, status: 'off', at: 0 };
let fb = null, lastPushed = {}, pushTimer = 0, myRev = 0, unlisten = null;
async function fbInit() {
  if (fb) return fb;
  const [a, au, fs] = await Promise.all(['app', 'auth', 'firestore'].map((n) => import(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-${n}.js`)));
  const app = a.initializeApp(FB_CFG);
  fb = { app, auth: au.getAuth(app), db: fs.getFirestore(app), au, fs };
  au.onAuthStateChanged(fb.auth, onUser);
  return fb;
}
function cloudSplit() {
  const st = JSON.parse(JSON.stringify(D)), months = {};
  for (const f of st.foods) (months[f.date.slice(0, 7)] ||= []).push(f);
  delete st.foods; delete st.photos; delete st.cloudUid; delete st.cloudRev;
  for (const k of LOCAL_ONLY) delete st.settings[k];
  return { main: st, months };
}
// what the Android home-screen widget shows (it reads only this)
function widgetSummary() {
  const p = D.profile; if (!p) return null;
  const day = today(), list = D.foods.filter((f) => f.date === day), sum = (k) => Math.round(list.reduce((a, f) => a + (f[k] || 0), 0));
  const th = THEMES.find((x) => x.id === D.settings.theme) || THEMES.find((x) => x.id === 'ice');
  return { date: day, kcal: sum('calories'), goal: p.calorieGoal, protein: sum('protein'), proteinG: p.proteinG, carbs: sum('carbs'), carbsG: p.carbsG, fat: sum('fat'), fatG: p.fatG,
    streak: streak(), lang: D.settings.lang, accent: th.accent, name: p.name || '',
    // for the app's reminders: the last day anything was logged, which reminders are wanted, and the pet
    last: D.foods.reduce((m, f) => (f.date > m ? f.date : m), ''), notif: notifPrefs(),
    pet: petOn() && D.pet ? { name: D.pet.name, e: PET_EMOJI[D.pet.look?.kind] || '🐾', g: D.pet.gender === 'f' ? 'f' : 'm', loot: D.pet.lootDay || '' } : null };
}
function schedulePush() { if (CLOUD.user && D.cloudUid === CLOUD.user.uid) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 1200); } }
async function push() {
  if (!fb || !CLOUD.user || D.cloudUid !== CLOUD.user.uid) return;
  const { fs, db } = fb, uid = CLOUD.user.uid, { main, months } = cloudSplit();
  const b = fs.writeBatch(db), next = { ...lastPushed };
  let n = 0;
  for (const [m, arr] of Object.entries(months)) { const j = JSON.stringify(arr); if (next['m' + m] !== j) { b.set(fs.doc(db, 'users', uid, 'foods', m), { json: j }); next['m' + m] = j; n++; } }
  for (const k of Object.keys(next)) if (k[0] === 'm' && !months[k.slice(1)]) { b.delete(fs.doc(db, 'users', uid, 'foods', k.slice(1))); delete next[k]; n++; }
  const wj = JSON.stringify(widgetSummary());
  if (next.w !== wj) { b.set(fs.doc(db, 'users', uid, 'widget', 'today'), { json: wj }); next.w = wj; n++; }
  const mj = JSON.stringify(main);
  if (!n && next.main === mj) return;
  myRev = Date.now();
  b.set(fs.doc(db, 'users', uid), { json: mj, rev: myRev });
  next.main = mj;
  CLOUD.status = 'syncing'; refreshAccount();
  try { await b.commit(); lastPushed = next; D.cloudRev = myRev; DB.set('state', D); CLOUD.status = 'synced'; CLOUD.at = Date.now(); boardPush(); }
  catch (e) { console.error(e); CLOUD.status = 'error'; }
  refreshAccount();
}
async function pull() {
  const { fs, db } = fb, uid = CLOUD.user.uid;
  const main = await fs.getDoc(fs.doc(db, 'users', uid));
  if (!main.exists()) return null;
  const docs = await fs.getDocs(fs.collection(db, 'users', uid, 'foods'));
  const foods = [], pushed = { main: main.data().json };
  docs.forEach((d) => { const j = d.data().json; pushed['m' + d.id] = j; foods.push(...JSON.parse(j)); });
  return { st: JSON.parse(main.data().json), foods, rev: main.data().rev || 0, pushed };
}
function applyCloud(c) {
  const keep = {}; for (const k of LOCAL_ONLY) keep[k] = D.settings[k];
  const photos = D.photos;
  D = Object.assign(defaults(), c.st, { foods: c.foods, photos, cloudUid: CLOUD.user.uid, cloudRev: c.rev });
  D.settings = Object.assign(defaults().settings, c.st.settings || {}, keep);
  lastPushed = c.pushed;
  if (cleanFoods()) lastPushed = {}; // push the cleaned list back
  if (D.profile) U.ob = null;
  if (D.pet && U.ps?.must) { U.ps = null; U.dialog = null; } // adopted on another device
  DB.set('state', D); render();
}
// first sign-in on a device that already has data: keep both (the account's profile and settings win)
function mergeLocal(c) {
  const local = D, byKey = (a, b, k) => { const m = new Map(); [...(a || []), ...(b || [])].forEach((x) => m.set(x[k], x)); return [...m.values()]; };
  applyCloud(c);
  D.foods = byKey(c.foods, local.foods, 'id'); D.weights = byKey(D.weights, local.weights, 'id'); D.workouts = byKey(D.workouts, local.workouts, 'id');
  D.customFoods = byKey(D.customFoods, local.customFoods, 'id'); D.products = byKey(D.products, local.products, 'barcode');
  D.startDate = [D.startDate, local.startDate].filter(Boolean).sort()[0] || null;
  lastPushed = {};
}
async function onUser(user) {
  CLOUD.user = user;
  if (unlisten) { unlisten(); unlisten = null; }
  if (!user) { CLOUD.status = 'off'; refreshAccount(); return; }
  CLOUD.status = 'syncing'; refreshAccount();
  try {
    const c = await pull();
    if (D.cloudUid !== user.uid) {
      if (c && c.st.profile) { if (D.profile) mergeLocal(c); else applyCloud(c); }
      D.cloudUid = user.uid; lastPushed = c && !D.profile ? c.pushed : lastPushed;
      DB.set('state', D); render();
    } else if (c && c.rev > (D.cloudRev || 0)) applyCloud(c);
    else if (c) lastPushed = c.pushed;
    if (!D.profile && (!U.ob || U.ob.step === 0)) { // new account: go straight to setting up the profile
      U.ob = U.ob || obNew(); U.ob.step = 1;
      if (!U.ob.name) U.ob.name = (user.displayName || '').split(' ')[0];
      render();
    }
    await push(); boardPush();
    CLOUD.status = 'synced'; CLOUD.at = Date.now(); refreshAccount();
    if (wantDelete) { wantDelete = false; ACT.deleteAccount(); render(); } // came from the "delete my account" web link
    // changes made on another device show up here
    unlisten = fb.fs.onSnapshot(fb.fs.doc(fb.db, 'users', user.uid), (snap) => {
      const rev = snap.exists() ? snap.data().rev || 0 : 0;
      if (rev && rev !== myRev && rev > (D.cloudRev || 0) && !snap.metadata.hasPendingWrites && !U.review && !U.editor && !U.dialog && !U.busy)
        pull().then((x) => x && applyCloud(x)).catch(() => {});
    });
  } catch (e) { console.error(e); CLOUD.status = 'error'; refreshAccount(); }
}
let wantDelete = false;
async function deleteAccountNow() {
  const { fs, db, au, auth } = fb, user = auth.currentUser; if (!user) return;
  busy(t('Deleting your account…', 'מוחק את החשבון…'));
  try {
    clearTimeout(pushTimer); if (unlisten) { unlisten(); unlisten = null; }
    const uid = user.uid, b = fs.writeBatch(db);
    try { await fs.deleteDoc(fs.doc(db, 'board', uid)); } catch (e) { /* never joined */ }
    (await fs.getDocs(fs.collection(db, 'users', uid, 'foods'))).forEach((d) => b.delete(d.ref));
    b.delete(fs.doc(db, 'users', uid, 'widget', 'today')); b.delete(fs.doc(db, 'users', uid));
    await b.commit();
    try { await au.deleteUser(user); }
    catch (e) { // Google wants a fresh sign-in before an account can be deleted
      if (!/requires-recent-login/.test(e.code || '')) throw e;
      U.busy = null; render();
      await au.reauthenticateWithPopup(user, new au.GoogleAuthProvider());
      await au.deleteUser(user);
    }
    for (const k of await DB.keys()) await DB.del(k);
    const keep = { lang: D.settings.lang, theme: D.settings.theme, mode: D.settings.mode }; D = defaults(); Object.assign(D.settings, keep);
    imgCache.clear(); lastPushed = {}; U.ob = null; U.tab = 'home'; await DB.set('state', D);
    U.busy = null; render(); toast(t('Your account was deleted', 'החשבון נמחק'));
  } catch (e) { console.error(e); U.busy = null; render(); alertBox(t('Couldn’t delete the account: ', 'לא הצלחנו למחוק את החשבון: ') + (e.code || e.message)); }
}
async function signIn() {
  try {
    await fbInit();
    const prov = new fb.au.GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' });
    try { await fb.au.signInWithPopup(fb.auth, prov); }
    catch (e) { if (/popup-blocked|operation-not-supported/.test(e.code || '')) await fb.au.signInWithRedirect(fb.auth, prov); else throw e; }
  } catch (e) {
    if (!/popup-closed|cancelled-popup/.test(e.code || '')) alertBox(t('Sign-in didn’t work: ', 'הכניסה לא הצליחה: ') + (e.code || e.message));
  }
}
function accountCard() {
  const u = CLOUD.user;
  const inner = !u && !D.cloudUid
    ? `<div class="muted small" style="margin:-4px 0 12px">${t('Right now your data lives only in this browser. Sign in to back it up and use Kalo on any phone or computer.', 'כרגע הנתונים שמורים רק בדפדפן הזה. התחברו כדי לגבות אותם ולהשתמש ב-Kalo בכל טלפון או מחשב.')}</div>
       <button class="btn" data-a="signIn">${GOOGLE_G} ${t('Sign in with Google', 'כניסה עם Google')}</button>`
    : !u ? `<div class="muted small">${t('Connecting to your account…', 'מתחבר לחשבון…')}</div>`
    : `<div class="row" style="gap:12px">${u.photoURL ? `<img src="${esc(u.photoURL)}" referrerpolicy="no-referrer" style="width:44px;height:44px;border-radius:50%">` : '<div class="emoji">👤</div>'}
        <div class="grow"><div class="bold ellipsis">${esc(u.displayName || '')}</div><div class="muted tiny ellipsis">${esc(u.email || '')}</div></div></div>
       <div class="small" style="margin-top:10px">${{ synced: t('✅ Synced', '✅ מסונכרן'), syncing: t('🔄 Syncing…', '🔄 מסנכרן…'), error: t('⚠️ Couldn’t sync — will retry', '⚠️ הסנכרון נכשל — ננסה שוב'), off: '' }[CLOUD.status] || ''}</div>
       <div class="muted tiny" style="margin-top:4px">${t('Progress photos stay on this device.', 'תמונות ההתקדמות נשארות במכשיר הזה.')}</div>
       ${IN_APP ? `<button class="btn ghost" id="widget-btn" style="margin-top:12px" data-a="connectWidget">📱 ${t('Home-screen widget', 'ווידג׳ט למסך הבית')}</button>` : ''}
       <div class="row between" style="padding-top:10px"><button class="link muted small" data-a="signOut">${t('Sign out', 'התנתקות')}</button>
       <button class="link danger small" data-a="deleteAccount">${t('Delete my account', 'מחיקת החשבון')}</button></div>`;
  return `<div class="card" id="acct-card"><div class="row" style="margin-bottom:10px"><span style="font-size:18px">☁️</span><h2>${t('Account & backup', 'חשבון וגיבוי')}</h2></div>${inner}</div>`;
}
const GOOGLE_G = '<svg width="18" height="18" viewBox="0 0 48 48" style="background:#fff;border-radius:50%;padding:2px"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.7 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.2-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
// a new day (or numbers changed elsewhere): refresh the widget's summary when Kalo is opened again
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') schedulePush(); });
const WIDGET_PKG = 'com.kalofit.app';
// the widget button shows only inside the Kalo Android app (it opens Kalo with an android-app:// referrer)
const IN_APP = (() => { try { if (document.referrer.startsWith('android-app://' + WIDGET_PKG)) sessionStorage.kaloApp = 1; return !!sessionStorage.kaloApp; } catch { return false; } })();
// reminders are shown by the Kalo Android app; the web only says which ones are wanted
const notifPrefs = () => ({ food: true, pet: true, ...(D.settings.notif || {}) });
function connectNotifNow() {
  const u = CLOUD.user; if (!u?.refreshToken) return 'skip';
  D.settings.notifOn = true; save(); push();
  const back = encodeURIComponent('https://play.google.com/store/apps/details?id=' + WIDGET_PKG);
  location.href = `intent://notify#Intent;scheme=kalofit;package=${WIDGET_PKG};S.uid=${encodeURIComponent(u.uid)};S.rt=${encodeURIComponent(u.refreshToken)};S.browser_fallback_url=${back};end`;
  return 'skip';
}
function notifCard() {
  if (!IN_APP) return '';
  const n = notifPrefs(), u = CLOUD.user, row = (l, on, k) => `<div class="row between" style="padding:6px 0"><span class="small">${l}</span>${pill(on ? t('On', 'פועל') : t('Off', 'כבוי'), on, 'notifToggle', k)}</div>`;
  return `<div class="card" id="set-notif"><div class="row" style="margin-bottom:10px"><span style="font-size:18px">🔔</span><h2>${t('Reminders', 'תזכורות')}</h2></div>
    <div class="muted small" style="margin:-4px 0 12px">${t('At most 2 a day, never at night — only when they can actually help.', 'לכל היותר 2 ביום, אף פעם לא בלילה — רק כשזה באמת עוזר.')}</div>
    ${!u ? `<div class="muted small">${t('Sign in (above) to get reminders.', 'התחברו (למעלה) כדי לקבל תזכורות.')}</div>`
    : `${row(t('🍽️ Forgot to log / calories left', '🍽️ שכחתם לתעד / נשארו קלוריות'), n.food, 'food')}${D.pet && petOn() ? row(t('🐾 My pet needs me', '🐾 החיה צריכה אותי'), n.pet, 'pet') : ''}
      <button class="btn ${D.settings.notifOn ? 'ghost' : ''}" style="margin-top:10px" data-a="connectNotif">🔔 ${D.settings.notifOn ? t('Reconnect reminders', 'חיבור התזכורות מחדש') : t('Turn on reminders', 'הפעלת תזכורות')}</button>`}</div>`;
}
function connectWidgetNow() {
  const u = CLOUD.user; if (!u?.refreshToken) return 'skip';
  push(); // make sure today's numbers are up there
  // hands this account's sign-in to the Kalo Android app's widget
  location.href = `intent://connect#Intent;scheme=kalofit;package=${WIDGET_PKG};S.uid=${encodeURIComponent(u.uid)};S.rt=${encodeURIComponent(u.refreshToken)};end`;
  return 'skip';
}
function refreshAccount() { const el = $('#acct-card'); if (el) el.outerHTML = accountCard(); }

// ============================ nutrition ============================
const ACT_MULT = [1.2, 1.375, 1.55, 1.725, 1.9];
const actLabels = () => [
  [t('Sedentary', 'יושבני'), t('Desk job, little exercise', 'עבודה משרדית, מעט ספורט')],
  [t('Light', 'קל'), t('1–3 workouts / week', '1–3 אימונים בשבוע')],
  [t('Moderate', 'בינוני'), t('3–5 workouts / week', '3–5 אימונים בשבוע')],
  [t('Active', 'פעיל'), t('6–7 workouts / week', '6–7 אימונים בשבוע')],
  [t('Athlete', 'ספורטאי'), t('Hard training, physical job', 'אימונים קשים, עבודה פיזית')],
];
const bmr = (sex, kg, cm, age) => 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);
const dailyDelta = (rate) => (rate * 7700) / 7; // kcal/day for losing or gaining `rate` kg a week
function targets(sex, kg, cm, age, act, goal, rate = 0.5) {
  const tdee = bmr(sex, kg, cm, age) * ACT_MULT[clamp(act, 0, 4)];
  const kcal = Math.max(goal === 'lose' ? tdee - dailyDelta(rate) : goal === 'gain' ? tdee + dailyDelta(rate) : tdee, sex === 'male' ? 1500 : 1200);
  const protein = kg * (goal === 'lose' ? 2 : 1.8);
  const fat = (kcal * 0.27) / 9;
  const carbs = Math.max(0, (kcal - protein * 4 - fat * 9) / 4);
  return { calorieGoal: Math.round(kcal), proteinG: Math.round(protein), carbsG: Math.round(carbs), fatG: Math.round(fat) };
}
const maintenance = (p, kg) => Math.round(bmr(p.sex, kg, p.heightCm, p.age) * ACT_MULT[clamp(p.activity, 0, 4)]);
const bmi = (kg, cm) => kg / ((cm / 100) ** 2);
const bmiLabel = (b) => (b < 18.5 ? t('Underweight', 'תת-משקל') : b < 25 ? t('Healthy', 'תקין') : b < 30 ? t('Overweight', 'עודף משקל') : t('Obese', 'השמנה'));
const currentWeight = () => { const w = [...D.weights].sort((a, b) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1)); return w.length ? w[w.length - 1].kg : D.profile?.startWeight; };
function streak() {
  const days = new Set(D.foods.map((f) => f.date));
  let d = today(); if (!days.has(d)) d = addDays(d, -1);
  let n = 0; while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
function greeting(name) {
  const h = new Date().getHours();
  if (h < 5) return t(`Late night, ${name} 🌙`, `לילה טוב, ${name} 🌙`);
  if (h < 12) return t(`Good morning, ${name} ☀️`, `בוקר טוב, ${name} ☀️`);
  if (h < 17) return t(`Good afternoon, ${name} 🌤️`, `צהריים טובים, ${name} 🌤️`);
  if (h < 21) return t(`Good evening, ${name} 🌇`, `ערב טוב, ${name} 🌇`);
  return t(`Good night, ${name} 🌙`, `לילה טוב, ${name} 🌙`);
}

// ============================ UI state ============================
const U = {
  tab: 'home', day: today(), progressTab: 'weight',
  ob: null, // onboarding draft
  sheet: null, // 'add'
  dialog: null, // {title, body, actions:[{label, cls, fn}]}
  review: null, // food draft
  editor: null, // workout draft
  scanner: null, // {mode}
  viewer: null, // photo id
  busy: null, // {text, img}
};
const ACT = {}; // click actions:  data-a="name" data-arg="..."
const LIVE = {}; // live input handlers: data-live="name"

// ============================ small components ============================
const ring = (frac, size, color, track, stroke, inner, key = '', label = '') => {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = clamp(frac, 0, 1);
  return `<div style="position:relative;width:${size}px;height:${size}px;flex:none"${label ? ` role="img" aria-label="${esc(label)}"` : ''}>
    <svg width="${size}" height="${size}" style="transform:rotate(-90deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}"${key ? ` data-ring="${key}"` : ''}/></svg>
    <div style="position:absolute;inset:0;display:grid;place-items:center">${inner}</div></div>`;
};
const field = (label, bind, val, { unit = '', type = 'decimal', ph = '', id = '', live = '', area = false } = {}) => {
  const mode = type === 'text' ? 'text' : type === 'int' ? 'numeric' : 'decimal';
  const attrs = `${bind ? `data-bind="${bind}"` : ''} ${id ? `id="${id}"` : ''} ${live ? `data-live="${live}"` : ''} placeholder="${esc(ph)}"`;
  const input = area ? `<textarea ${attrs} rows="2">${esc(val)}</textarea>`
    : `<input ${attrs} value="${esc(val)}" inputmode="${mode}" ${type === 'text' ? 'type="text" autocomplete="off"' : 'type="text"'}>`;
  return `<div class="field">${label ? `<label>${esc(label)}</label>` : ''}<div class="box">${input}${unit ? `<span class="unit">${esc(unit)}</span>` : ''}</div></div>`;
};
const pill = (label, on, a, arg = '') => `<button class="pill ${on ? 'on' : ''}" data-a="${a}" data-arg="${esc(arg)}">${esc(label)}</button>`;
const chip = (label, sub, on, a, arg = '') => `<button class="chip ${on ? 'on' : ''}" data-a="${a}" data-arg="${esc(arg)}"><b>${esc(label)}</b>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</button>`;
const ICON = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  workouts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6.5 6.5l11 11M4 9l5-5M15 20l5-5M2.5 11.5l2-2M19.5 14.5l2-2M9.5 2.5l-2 2M16.5 21.5l-2-2"/></svg>',
  progress: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M9 9a3 3 0 0 1 6 0M12 9l1.5-1.5"/></svg>',
  pet: '<svg viewBox="0 0 24 24" fill="currentColor"><ellipse cx="12" cy="16.5" rx="4.6" ry="3.8"/><ellipse cx="5.6" cy="10.6" rx="2" ry="2.5"/><ellipse cx="18.4" cy="10.6" rx="2" ry="2.5"/><ellipse cx="9.2" cy="6.4" rx="2" ry="2.6"/><ellipse cx="14.8" cy="6.4" rx="2" ry="2.6"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
};
let toastTimer = 0;
function toast(msg) {
  $('.toast')?.remove(); clearTimeout(toastTimer);
  const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = msg; document.body.appendChild(el);
  toastTimer = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 250); }, 1800);
}
function dialog(title, body, actions) { U.dialog = { title, body, actions }; render(); }
function alertBox(msg, title = t('Heads up 👀', 'רגע 👀')) {
  const isKey = /API/.test(msg);
  dialog(title, `<p>${esc(msg)}</p>`, isKey
    ? [{ label: t('OK', 'הבנתי'), fn: () => {} }, { label: t('Open Settings', 'להגדרות'), cls: 'accent', fn: () => { U.tab = 'settings'; } }]
    : [{ label: t('OK', 'הבנתי'), cls: 'accent', fn: () => {} }]);
}
function busy(text, img = null) { U.busy = text ? { text, img } : null; render(); }

// ============================ rendering ============================
let lastScroll = {};
function render() {
  applyLang(); applyTheme();
  const app = $('#app');
  if (!D.profile || U.ob) {
    app.innerHTML = renderOnboarding(); renderOv(); hydrateImages();
    const step = 'ob' + (U.ob?.step ?? 0);
    if (lastScroll.key && lastScroll.key !== step) app.querySelector('.ob .body')?.classList.add('v-in');
    lastScroll.key = step; syncBack(); return;
  }
  const key = U.tab;
  const sc = window.scrollY;
  let html = '';
  if (U.common) html = renderCommon();
  else if (U.review) html = renderReview();
  else if (U.find) html = renderFind();
  else if (U.editor) html = renderEditor();
  else {
    if (U.tab === 'pet' && !petOn()) U.tab = 'home';
    html = TAB_SCREEN()[U.tab]() + renderNav();
  }
  const deep = !!(U.review || U.editor || U.common || U.find);
  const sk = key + !!U.review + !!U.editor + !!U.common + !!U.find;
  // screen change: the old screen leaves (a picture of it) while the new one comes in
  let kind = '';
  if (lastScroll.key && lastScroll.key !== sk && !noAnim) {
    kind = deep && !lastScroll.deep ? (U.find ? 'up' : 'push') : !deep && lastScroll.deep ? (lastScroll.find ? (keyboardUp() ? 'fade' : 'down') : 'pop')
      : !deep && lastScroll.tab && lastScroll.tab !== key ? (TABS.indexOf(key) > TABS.indexOf(lastScroll.tab) ? 'next' : 'prev') : 'fade';
    if (!REDUCED.matches) ghost(kind);
  }
  if (!SW?.on && !swiping) $$('.swipe-nb').forEach((n) => n.remove());
  app.innerHTML = html;
  renderOv();
  hydrateImages();
  if (lastScroll.key === sk) window.scrollTo(0, sc);
  else {
    window.scrollTo(0, 0);
    if (kind) app.firstElementChild?.classList.add('vt-' + kind);
  }
  lastScroll.key = sk; lastScroll.deep = deep; lastScroll.find = !!U.find && !U.review && !U.common; if (!deep) lastScroll.tab = key;
  tween();
  syncBack();
}

// the pet has its own tab. Everyone gets it (adopting is optional) unless they said no at sign-up or hid it in Settings
const petOn = () => D.settings.petTab ?? true;
const TABS = { indexOf: (k) => tabList().indexOf(k) }; const tabList = () => ['home', 'workouts', 'progress', ...(petOn() ? ['pet'] : []), 'settings'];
// the on-screen keyboard shrinks the page on Android: remember the full height to tell
let fullH = innerHeight; addEventListener('resize', () => { if (innerHeight > fullH) fullH = innerHeight; });
const keyboardUp = () => innerHeight < fullH - 120 || (window.visualViewport && visualViewport.height < fullH - 120) || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
let noAnim = false; // a finger swipe already did the animation

// ---- swipe left / right between the tabs; the page follows the finger ----
let SW = null, swiping = false;
const TAB_SCREEN = () => ({ home: renderHome, workouts: renderWorkouts, progress: renderProgress, pet: renderPet, settings: renderSettings });
const swipeOK = (e) => D.profile && !U.ob && !U.review && !U.editor && !U.common && !U.find && !U.sheet && !U.dialog && !U.busy && !U.viewer && !U.scanner && !swiping
  && !e.target.closest('input, textarea, select, .daystrip, .pills, .themes, .nav, .scrim')
  // the pet's 3D view turns with a drag; near the screen's sides it still switches tabs
  && (!e.target.closest('[data-noswipe]') || Math.min(e.touches[0].clientX, innerWidth - e.touches[0].clientX) < 48);
document.addEventListener('touchstart', (e) => {
  if (SW?.on) { swipeDone(); return; } // a second finger: settle the page, don't leave it half-way
  SW = null;
  if (e.touches.length !== 1 || !swipeOK(e)) return;
  const p = e.touches[0]; SW = { x: p.clientX, y: p.clientY, t: performance.now(), on: false, dx: 0, side: 0 };
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  if (!SW) return;
  const p = e.touches[0], dx = p.clientX - SW.x, dy = p.clientY - SW.y;
  if (!SW.on) {
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
    if (Math.abs(dx) < Math.abs(dy) * 1.2) { SW = null; return; } // that's a scroll
    SW.on = true; SW.cur = $('#app').firstElementChild; SW.cur.className = 'screen'; SW.w = innerWidth; SW.x = p.clientX; SW.t = performance.now();
    return;
  }
  if (e.cancelable) e.preventDefault();
  if (!SW.cur.isConnected) { SW.cur = $('#app').firstElementChild; SW.cur.className = 'screen'; }
  const sign = dx >= 0 ? 1 : -1;
  if (SW.side !== sign) { // build the tab that's coming in from that side
    SW.side = sign; SW.nb?.remove(); SW.nb = null;
    const dir = document.documentElement.dir === 'rtl' ? -1 : 1;
    SW.target = tabList()[tabList().indexOf(U.tab) - sign * dir] || null;
    if (SW.target) {
      const nb = document.createElement('div'); nb.className = 'swipe-nb'; nb.setAttribute('aria-hidden', 'true');
      nb.innerHTML = `<div class="leaver-in">${TAB_SCREEN()[SW.target]()}</div>`; document.body.appendChild(nb); hydrateImages(); SW.nb = nb;
    }
  }
  SW.vx = (dx - SW.dx) / Math.max(1, performance.now() - (SW.lt || SW.t)); SW.lt = performance.now();
  SW.dx = SW.target ? dx : dx * 0.25; // nothing there: a little rubber band
  SW.cur.style.transform = `translateX(${SW.dx}px)`;
  if (SW.nb) SW.nb.style.transform = `translateX(${SW.dx - sign * SW.w}px)`;
}, { passive: false });
const swipeDone = () => {
  const s = SW; SW = null; if (!s?.on) return;
  const sign = s.side, go = s.target && (Math.abs(s.dx) > s.w * 0.28 || (Math.abs(s.vx || 0) > 0.35 && Math.sign(s.vx) === sign && Math.abs(s.dx) > 24));
  const ms = Math.round(go ? Math.max(160, Math.min(320, (s.w - Math.abs(s.dx)) / Math.max(1.2, Math.abs(s.vx || 0)))) : 260);
  const tr = `transform ${ms}ms cubic-bezier(.2,.8,.2,1)`;
  swiping = true;
  s.cur.style.transition = tr; if (s.nb) s.nb.style.transition = tr;
  s.cur.style.transform = `translateX(${go ? sign * s.w : 0}px)`;
  if (s.nb) s.nb.style.transform = `translateX(${go ? 0 : -sign * s.w}px)`;
  setTimeout(() => {
    swiping = false; // first: an error while drawing the new tab must never leave swiping stuck
    try { if (go) { U.tab = s.target; noAnim = true; render(); } } finally { noAnim = false; swipeClean(); }
  }, ms + 10);
};
// no half-moved page or stray copy is ever left behind
function swipeClean() {
  $$('.swipe-nb').forEach((n) => n.remove());
  const cur = $('#app')?.firstElementChild; if (cur) { cur.style.transition = ''; cur.style.transform = ''; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { SW = null; swiping = false; swipeClean(); } });
document.addEventListener('touchend', swipeDone);
document.addEventListener('touchcancel', swipeDone);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
// a still copy of the screen that is leaving, animated away on top of / under the new one
function ghost(kind) {
  const old = $('#app')?.firstElementChild; if (!old) return;
  $$('.leaver').forEach((g) => g.remove());
  const w = document.createElement('div'); w.className = 'leaver g-' + kind; w.setAttribute('aria-hidden', 'true'); w.inert = true;
  // pinned to exactly where the real page is, so the copy never shifts by a pixel
  const r = $('#app').getBoundingClientRect();
  const inner = document.createElement('div'); inner.className = 'leaver-in';
  inner.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;max-width:none;margin:0`;
  // the copy must not replay the page's own arrival animation (that made the page behind + slide)
  const copy = old.cloneNode(true); copy.className = copy.className.replace(/\b(vt-\S+|settle)\b/g, '').trim(); copy.style.transform = ''; copy.style.transition = '';
  inner.appendChild(copy); w.appendChild(inner);
  if (kind === 'up') { const nav = $('#app .nav'); if (nav) w.appendChild(nav.cloneNode(true)); }
  document.body.appendChild(w);
  setTimeout(() => w.remove(), 560);
}
// numbers count, rings and bars fill from where they were (or from zero the first time)
const PREV = {};
function tween() {
  const still = REDUCED.matches;
  const slide = (el, prop, from, to, dur) => {
    el.style.transition = 'none'; el.style[prop] = from; el.getBoundingClientRect();
    el.style.transition = `${prop === 'strokeDashoffset' ? 'stroke-dashoffset' : prop} ${dur}s cubic-bezier(.2,.8,.2,1)`; el.style[prop] = to;
  };
  $$('[data-ring]').forEach((c) => {
    const k = 'r-' + c.dataset.ring, to = +c.getAttribute('stroke-dashoffset'), from = PREV[k] ?? +c.getAttribute('stroke-dasharray');
    PREV[k] = to; if (!still && Math.abs(from - to) > 0.5) slide(c, 'strokeDashoffset', from, to, 0.8);
  });
  $$('[data-bar]').forEach((b) => {
    const k = 'b-' + b.dataset.bar, to = parseFloat(b.style.width) || 0, from = PREV[k] ?? 0;
    PREV[k] = to; if (!still && Math.abs(from - to) > 0.5) slide(b, 'width', from + '%', to + '%', 0.7);
  });
  $$('[data-num]').forEach((n) => {
    const k = 'n-' + n.dataset.num, to = +n.dataset.v, from = PREV[k] ?? 0;
    PREV[k] = to; if (still || from === to) return;
    const t0 = performance.now();
    const step = (now) => {
      if (!n.isConnected) return;
      const q = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - q, 3);
      n.textContent = grouped(from + (to - from) * e); if (q < 1) requestAnimationFrame(step);
    };
    n.textContent = grouped(from); requestAnimationFrame(step);
    setTimeout(() => { if (n.isConnected) n.textContent = grouped(to); }, 760); // always land on the right number
  });
  const ind = $('.nav-ind');
  if (ind) {
    const to = +ind.dataset.slot, from = PREV.nav ?? to; PREV.nav = to;
    if (!still && from !== to) { ind.style.transition = 'none'; ind.style.setProperty('--slot', from); ind.getBoundingClientRect(); ind.style.transition = ''; ind.style.setProperty('--slot', to); }
  }
}

// overlays animate in only when they open, not on every redraw while they're open
let lastOv = '';
function renderOv() {
  const ov = $('#ov'), html = renderOverlays();
  const k = [U.sheet, U.dialog && U.dialog.title, !!U.busy, !!U.viewer, !!U.scanner, U.loot?.stage].join('|');
  const changed = k !== lastOv;
  if (changed && !REDUCED.matches) {
    for (const c of ['sheet', 'dialog']) {
      const el = ov.querySelector('.' + c);
      if (el && !html.includes(`class="${c}"`)) leave(el.closest('.scrim'));
    }
  }
  ov.classList.toggle('still', !changed);
  lastOv = k; ov.innerHTML = html;
  mountPet();
  // keyboards and screen readers land inside what just opened
  if (changed) ov.querySelector('.dialog .acts button.accent, .dialog .acts button:last-child, .sheet [data-a]:not(.scrim)')?.focus({ preventScroll: true });
}
function leave(scrim) {
  if (!scrim) return;
  const g = scrim.cloneNode(true); g.classList.add('leaving'); g.removeAttribute('data-a'); g.setAttribute('aria-hidden', 'true'); g.inert = true;
  g.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id')); // the fading copy must never be mistaken for the real thing (the 3D pet got drawn into it and vanished)
  document.body.appendChild(g); setTimeout(() => g.remove(), 260);
}

function renderNav() {
  const item = (id, en, h) => `<button class="nav-item ${U.tab === id ? 'on' : ''}" data-a="tab" data-arg="${id}"${U.tab === id ? ' aria-current="page"' : ''}>${ICON[id]}<span>${t(en, h)}</span></button>`;
  // five slots with + in the middle: the pet takes the last one, and Settings moves up to the home screen's top bar
  const pet = petOn(), slot = { home: 0, workouts: 1, progress: 3, pet: 4, settings: pet ? -1 : 4 }[U.tab] ?? 0;
  return `<nav class="nav"><div class="nav-in"><span class="nav-ind${slot < 0 ? ' off' : ''}" data-slot="${Math.max(slot, 0)}" style="--slot:${Math.max(slot, 0)}"></span>${item('home', 'Home', 'בית')}${item('workouts', 'Workouts', 'אימונים')}
    <div class="nav-add"><button data-a="openAdd" aria-label="${t('Add food', 'הוספת אוכל')}">${ICON.plus}</button></div>
    ${item('progress', 'Progress', 'התקדמות')}${pet ? item('pet', 'Pet', 'החיה') : item('settings', 'Settings', 'הגדרות')}</div></nav>`;
}

function renderOverlays() {
  let h = '';
  if (U.sheet === 'add') {
    const tile = (ic, title, sub, a, main = false, full = false) =>
      `<button class="tile ${main ? 'main' : ''}" style="${full ? 'grid-column:1/-1' : ''}" data-a="${a}"><span class="ic">${ic}</span><span><b>${title}</b><br><span class="s">${sub}</span></span></button>`;
    h += `<div class="scrim" data-a="closeSheet"><div class="sheet" data-stop role="dialog" aria-modal="true" aria-labelledby="sheet-t"><div class="handle"></div>
      <div class="row between" style="margin-bottom:14px"><h2 id="sheet-t">${t('What did you eat? 😋', 'מה אכלתם? 😋')}</h2>
        <button class="iconbtn close" data-a="closeSheet" aria-label="${t('Close', 'סגירה')}">✕</button></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        ${tile('📸', t('Snap meal', 'צילום ארוחה'), t('AI calories', 'קלוריות ב-AI'), 'snapMeal', true)}
        ${tile('🏷️', t('Scan barcode', 'סריקת ברקוד'), t('Israel & worldwide', 'ישראל ועולם'), 'scanFood')}
        ${tile('🖼️', t('From gallery', 'מהגלריה'), t('Analyze a photo', 'ניתוח תמונה'), 'galleryMeal')}
        ${tile('✍️', t('Manual', 'ידני'), t('Type it in', 'הקלדה'), 'manualFood')}
        ${tile('🥚', t('Common foods', 'מאכלים נפוצים'), t('Chicken, eggs, veggies…', 'עוף, ביצים, ירקות…'), 'openCommon')}
        ${tile('🧾', t('Nutrition label', 'תווית תזונה'), t('Photo of a label', 'צילום תווית'), 'labelPhoto')}
      </div></div></div>`;
  }
  if (U.scanner) h += renderScanner();
  if (U.loot) h += renderLoot();
  if (U.viewer) h += renderViewer();
  if (U.dialog) {
    const d = U.dialog;
    h += `<div class="scrim mid" data-a="dlgDismiss"><div class="dialog" data-stop role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t" style="margin-bottom:10px">${esc(d.title)}</h2>${d.body}
      <div class="acts">${d.actions.map((a, i) => `<button class="${a.cls || ''}" data-a="dlg" data-arg="${i}">${esc(a.label)}</button>`).join('')}</div></div></div>`;
  }
  if (U.busy) {
    h += `<div class="busy">${U.busy.img ? `<div class="scanimg"><img src="${U.busy.img}"><div class="line"></div></div>` : '<div class="spinner"></div>'}
      <h2>${esc(U.busy.text)}</h2>${U.busy.img ? `<div class="muted small">${t('Identifying foods and weights', 'מזהה מאכלים ומשקלים')}</div>` : ''}</div>`;
  }
  return h;
}


// ============================ KALO PET ============================
// The pet mirrors the last two weeks: eating over the goal makes it chubby, far under makes it weak,
// workouts make it strong, skipped days make it neglected, a streak makes it happy. XP over all time = levels.
// Things to wear unlock from real progress (days logged, streaks, days on target, workouts, weigh-ins).
// a full day of everything earns ~35 coins: the beach takes about 2 weeks of keeping it up, space about 2 months
const PET_SCENES = [['meadow', 'Meadow', 'אחו', '🌼', 0], ['sea', 'Beach', 'ים', '🏝️', 300], ['forest', 'Autumn forest', 'יער סתווי', '🍂', 400], ['desert', 'Desert', 'מדבר', '🌵', 450],
  ['snow', 'Snow', 'שלג', '❄️', 500], ['candy', 'Candy land', 'ארץ הממתקים', '🍭', 700], ['sakura', 'Blossom', 'פריחה', '🌸', 800], ['camp', 'Night camp', 'קמפינג בלילה', '🏕️', 900],
  ['ocean', 'Under the sea', 'מתחת לים', '🐠', 1200], ['clouds', 'Rainbow clouds', 'עננים וקשת', '🌈', 1500], ['space', 'Space', 'חלל', '🪐', 2000]];
// [id, English, Hebrew, spot, price in coins, colour can be picked]
const PET_ITEMS = [
  ['band', 'Sweatband', 'סרט זיעה', 'head', 60, true],
  ['bow', 'Bow', 'פפיון', 'head', 60, true],
  ['hat', 'Party hat', 'כובע מסיבה', 'head', 100, true],
  ['beanie', 'Beanie', 'כובע גרב', 'head', 200, true],
  ['flowers', 'Flower crown', 'זר פרחים', 'head', 350, false],
  ['phones', 'Headphones', 'אוזניות', 'head', 450, true],
  ['crown', 'Crown', 'כתר', 'head', 1500, false],
  ['glasses', 'Sunglasses', 'משקפי שמש', 'face', 150, true],
  ['collar', 'Collar', 'קולר', 'neck', 100, true],
  ['bowtie', 'Bow tie', 'עניבת פרפר', 'neck', 200, true],
  ['scarf', 'Scarf', 'צעיף', 'neck', 250, true],
  ['medal', 'Gold medal', 'מדליית זהב', 'neck', 700, true],
  ['cape', 'Hero cape', 'גלימת גיבור', 'back', 1000, true],
  ['cap', 'Baseball cap', 'כובע מצחייה', 'head', 120, true],
  ['bunnyears', 'Bunny ears', 'אוזני ארנב', 'head', 150, true],
  ['horns', 'Little horns', 'קרניים קטנות', 'head', 180, true],
  ['chef', 'Chef hat', 'כובע שף', 'head', 220, false],
  ['cowboy', 'Cowboy hat', 'כובע קאובוי', 'head', 300, true],
  ['santa', 'Santa hat', 'כובע סנטה', 'head', 320, false],
  ['tophat', 'Top hat', 'צילינדר', 'head', 400, true],
  ['pirate', 'Pirate hat', 'כובע פיראטים', 'head', 500, false],
  ['viking', 'Viking helmet', 'קסדת ויקינג', 'head', 650, false],
  ['wizard', 'Wizard hat', 'כובע קוסם', 'head', 800, true],
  ['unicorn', 'Unicorn horn', 'קרן חד-קרן', 'head', 900, false],
  ['halo', 'Halo', 'הילה', 'head', 1200, false],
  ['mustache', 'Mustache', 'שפם', 'face', 90, true],
  ['nerd', 'Nerd glasses', 'משקפי חנון', 'face', 130, true],
  ['hearts', 'Heart glasses', 'משקפי לבבות', 'face', 250, true],
  ['monocle', 'Monocle', 'מונוקל', 'face', 450, false],
  ['bandana', 'Bandana', 'בנדנה', 'neck', 90, true],
  ['tie', 'Tie', 'עניבה', 'neck', 150, true],
  ['bell', 'Bell collar', 'קולר פעמון', 'neck', 180, true],
  ['lei', 'Flower lei', 'שרשרת פרחים', 'neck', 300, false],
  ['pearls', 'Pearl necklace', 'שרשרת פנינים', 'neck', 550, false],
  ['chain', 'Gold chain', 'שרשרת זהב', 'neck', 900, false],
  ['backpack', 'Backpack', 'תיק גב', 'back', 250, true],
  ['bwings', 'Butterfly wings', 'כנפי פרפר', 'back', 600, true],
  ['jetpack', 'Jetpack', 'ג׳טפאק', 'back', 1100, false],
  ['wings', 'Angel wings', 'כנפי מלאך', 'back', 1400, false],
  ['dwings', 'Dragon wings', 'כנפי דרקון', 'back', 1800, true],
];
// an icon for each thing (the loot box shows it)
const PET_ICON = { band: '🎽', bow: '🎀', hat: '🥳', beanie: '🧶', flowers: '💐', phones: '🎧', crown: '👑', glasses: '🕶️', collar: '🦮', bowtie: '🎩', scarf: '🧣', medal: '🥇', cape: '🦸',
  cap: '🧢', bunnyears: '🐰', horns: '😈', chef: '👨‍🍳', cowboy: '🤠', santa: '🎅', tophat: '🎩', pirate: '🏴‍☠️', viking: '⚔️', wizard: '🧙', unicorn: '🦄', halo: '😇',
  mustache: '🥸', nerd: '🤓', hearts: '😍', monocle: '🧐', bandana: '🤠', tie: '👔', bell: '🔔', lei: '🌺', pearls: '🦪', chain: '⛓️', backpack: '🎒', bwings: '🦋', jetpack: '🚀', wings: '👼', dwings: '🐉' };
// ---- coins: earned every day you keep it up, spent on things to wear and worlds ----
const PET_COIN = { log: 5, target: 10, protein: 5, workout: 10, weigh: 3, week: 25 };
const COIN_WHY = { log: ['Logged your day', 'תיעדת את היום'], target: ['Calories on target (90–110%)', 'קלוריות ביעד (90–110%)'], protein: ['Hit your protein goal', 'הגעת ליעד החלבון'],
  workout: ['Worked out', 'התאמנת'], weigh: ['Weighed in', 'נשקלת'], week: ['7 days in a row bonus', 'בונוס 7 ימים ברצף'] };
// the app owner's account (Firebase user id, not an email) has unlimited coins
const COIN_VIP = ['e0FzKM06A4U8Lu6oOVHRIKU4JMl2'];
const coinTxt = (c) => (c.vip ? '∞' : grouped(c.bal));
// counted from the day the pet was adopted, from the real log (so it can't be gamed by tapping)
function petCoins() {
  const p = D.profile || {}, goal = p.calorieGoal || 2000, pgoal = p.proteinG || 0, td = today(), from = D.pet?.born || td;
  const by = {}; D.foods.forEach((f) => { if (f.date < from) return; const d = (by[f.date] ||= { kcal: 0, prot: 0, n: 0 }); d.kcal += f.calories || 0; d.prot += f.protein || 0; d.n++; });
  const wk = new Set(D.workouts.map((w) => w.date)), wt = new Set(D.weights.map((w) => w.date));
  let earned = 0, run = 0, todayL = [];
  for (let d = from; d <= td; d = addDays(d, 1)) {
    const x = by[d], full = x && x.n >= 2 && x.kcal >= goal * 0.5, L = [];
    if (full) { L.push('log'); const r = x.kcal / goal; if (r >= 0.9 && r <= 1.1) L.push('target'); if (pgoal && x.prot >= pgoal * 0.9) L.push('protein'); run++; if (run % 7 === 0) L.push('week'); }
    else if (d < td) run = 0;
    if (wk.has(d)) L.push('workout'); if (wt.has(d)) L.push('weigh');
    earned += L.reduce((a, k) => a + PET_COIN[k], 0); if (d === td) todayL = L;
  }
  const vip = COIN_VIP.includes(CLOUD.user?.uid);
  return { earned, vip, bal: vip ? 1e9 : Math.max(0, earned - (D.pet?.spent || 0)), today: todayL, todaySum: todayL.reduce((a, k) => a + PET_COIN[k], 0) };
}
const priceOf = (id) => (id.startsWith('scene:') ? PET_SCENES.find((x) => x[0] === id.slice(6))?.[4] : petItem(id)?.[4]) ?? 0;
const ownName = (id) => { const x = id.startsWith('scene:') ? PET_SCENES.find((y) => y[0] === id.slice(6)) : petItem(id); return x ? (he ? x[2] : x[1]) : id; };
const PET_ITEM_COLORS = ['#ff4d6d', '#ff9f43', '#ffd23f', '#2ecc71', '#3d8bff', '#9b5de5', '#ff8fc7', '#ffffff', '#2b2b30'];
const PET_EYES = [['#2a1a12', 1], ['#4aa3ff', 1], ['#7ccf6a', 1], ['#f5c542', 1], ['#d6456a', 1], ['#9b6bff', 6]];
// ---- the daily loot box: one a day, a random thing from the shop you don't own yet (cheaper = more likely) ----
const lootReady = () => !!D.pet && D.pet.lootDay !== today();
const RARITY = (price) => price >= 1000 ? ['legendary', t('Legendary', 'אגדי'), '#ffc83d'] : price >= 500 ? ['epic', t('Epic', 'אפי'), '#b26bff'] : price >= 200 ? ['rare', t('Rare', 'נדיר'), '#3d9bff'] : ['common', t('Common', 'רגיל'), '#9aa4b2'];
function lootPick() {
  const pool = [...PET_ITEMS.map((x) => x[0]), ...PET_SCENES.filter((x) => x[4] > 0).map((x) => 'scene:' + x[0])].filter((id) => !(D.pet.unlocked || []).includes(id));
  if (!pool.length) return null;
  const w = pool.map((id) => 1 / Math.pow(priceOf(id), 0.75)), sum = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum; for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; } return pool[pool.length - 1];
}
// the case-opening reel: a strip of random shop things slides past a marker and slows down onto what you won
const REEL_W = 96, REEL_N = 46, REEL_WIN = 40, REEL_MS = 5600;
const lootIcon = (id) => (!id ? '🪙' : id.startsWith('scene:') ? PET_SCENES.find((x) => x[0] === id.slice(6))?.[3] || '🌍' : PET_ICON[id] || '✨');
function reelStrip(win) {
  const all = [...PET_ITEMS.map((x) => x[0]), ...PET_SCENES.filter((x) => x[4] > 0).map((x) => 'scene:' + x[0])];
  const w = all.map((id) => 1 / Math.pow(priceOf(id) || 50, 0.75)), sum = w.reduce((a, b) => a + b, 0);
  const one = () => { let r = Math.random() * sum; for (let i = 0; i < all.length; i++) { r -= w[i]; if (r <= 0) return all[i]; } return all[0]; };
  const strip = Array.from({ length: REEL_N }, one);
  // a near miss: something legendary right next to the winner now and then
  const legend = all.filter((id) => priceOf(id) >= 1000); if (legend.length && Math.random() < 0.5) strip[REEL_WIN + (Math.random() < 0.5 ? 1 : -1)] = legend[Math.floor(Math.random() * legend.length)];
  strip[REEL_WIN] = win;
  return strip;
}
function reelTicks() {
  let last = -1, ctx = null;
  const tick = () => {
    if (U.loot?.stage !== 'spin') return;
    const el = $('.reel-strip'); if (el) {
      const x = -new DOMMatrix(getComputedStyle(el).transform).m41, i = Math.floor((x + 150) / REEL_W);
      if (i !== last && last !== -1) { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'square'; o.frequency.value = 1800; g.gain.setValueAtTime(0.03, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.03);
        o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.035); } catch {} }
      last = i;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function renderLoot() {
  const L = U.loot;
  if (L.stage === 'spin') {
    const el = Math.min(REEL_MS, performance.now() - L.t0), to = -(REEL_WIN * REEL_W + REEL_W / 2 - 150 + L.jit);
    return `<div class="scrim mid loot spin" role="dialog" aria-modal="true" aria-label="${t('Daily box', 'קופסה יומית')}">
      <div class="reel"><div class="reel-strip" style="--to:${to}px;animation-delay:-${Math.round(el)}ms !important">${L.strip.map((id) => { const [rk, , rc] = RARITY(priceOf(id));
        return `<div class="reel-tile rar-${rk}" style="--rc:${rc}"><span>${lootIcon(id)}</span></div>`; }).join('')}</div><div class="reel-mark"></div></div>
      <div class="loot-hint" style="position:static;margin-top:18px">${t('Spinning…', 'מסתובב…')}</div></div>`;
  }
  const id = L.id, price = id ? priceOf(id) : 0, [rk, rn, rc] = id ? RARITY(price) : ['rare', '🪙', '#ffc83d'];
  const icon = lootIcon(id);
  const conf = L.stage === 'open' ? Array.from({ length: 28 }, (_, i) => `<i style="--x:${Math.round(Math.cos(i * 0.9) * (90 + (i * 37) % 120))}px;--y:${Math.round(Math.sin(i * 0.9) * (90 + (i * 53) % 120)) - 40}px;--r:${(i * 47) % 360}deg;--c:${['#ff5c8a', '#ffd23f', '#3d9bff', '#4cd964', '#b26bff', '#ff9f1c'][i % 6]};--d:${(i % 5) * 0.03}s"></i>`).join('') : '';
  return `<div class="scrim mid loot ${L.stage}" style="--rc:${rc}" role="dialog" aria-modal="true" aria-label="${t('Daily box', 'קופסה יומית')}">
    <div class="loot-stage">
      ${L.stage === 'open' ? `<div class="loot-rays"></div><div class="loot-conf">${conf}</div>` : ''}
      <div class="loot-box"><div class="loot-lid"></div><div class="loot-body"></div><div class="loot-ribbon"></div></div>
      ${L.stage === 'open' ? `<div class="loot-card rar-${rk}"><div class="loot-ic">${icon}</div><div class="loot-rar">${rn}</div>
        <h2>${id ? esc(ownName(id)) : t('+100 coins', '+100 מטבעות')}</h2>
        <div class="muted small">${id ? t(`Worth 🪙 ${price} — it's yours!`, `שווה 🪙 ${price} — עכשיו זה שלך!`) : t('You already own everything, so here are coins!', 'כבר יש לך הכול, אז קבלו מטבעות!')}</div>
        <div class="row" style="gap:8px;margin-top:14px">${id ? `<button class="btn" data-a="lootWear">${id.startsWith('scene:') ? t('Go there now', 'לעבור לשם') : t('Wear it now', 'ללבוש עכשיו')}</button>` : ''}<button class="btn ghost" data-a="lootClose">${t('Nice!', 'יש!')}</button></div></div>`
      : `<div class="loot-hint">${t('Opening…', 'פותחים…')}</div>`}
    </div></div>`;
}
function petStats() {
  const p = D.profile, goal = p.calorieGoal || 2000, td = today(), start = D.startDate || td;
  const by = {}; D.foods.forEach((f) => { const d = (by[f.date] ||= { kcal: 0, n: 0 }); d.kcal += f.calories || 0; d.n++; });
  const wk = new Set(D.workouts.map((w) => w.date)), wt = new Set(D.weights.map((w) => w.date));
  const full = (d) => by[d] && by[d].n >= 2 && by[d].kcal >= goal * 0.5; // a real day of logging, not one snack
  // last 14 days (today only counts once you're already over the goal)
  const recent = []; for (let i = 14; i >= 0; i--) { const d = addDays(td, -i); if (d >= start && (d !== td || (by[d]?.kcal || 0) > goal * 1.05)) recent.push(d); }
  let overSum = 0, underN = 0, missN = 0, w = 0;
  recent.forEach((d, i) => { const k = 0.5 + i / Math.max(1, recent.length); w += k;
    if (!full(d)) { missN++; return; }
    const r = by[d].kcal / goal; overSum += Math.max(0, r - 1.05) * k; if (r < 0.7) underN++; });
  const fat = clamp(w ? overSum / w / 0.18 : 0, 0, 1);
  const under = clamp(recent.length ? underN / recent.length * 2 : 0, 0, 1);
  let since = 14; for (let i = 0; i < 14; i++) if (by[addDays(td, -i)]) { since = i; break; }
  const neglect = clamp((since - 1) / 3, 0, 1);
  const muscle = clamp(D.workouts.filter((x) => x.date >= addDays(td, -14)).length / 6, 0, 1);
  const st = streak(), missF = recent.length ? missN / recent.length : 0;
  const health = Math.round(clamp(100 - fat * 45 - under * 35 - neglect * 40 - missF * 20, 5, 100));
  const mood = clamp(0.45 + st * 0.08 - neglect * 0.9 - fat * 0.25 - under * 0.2 + muscle * 0.1, 0, 1);
  // XP: every day since you started
  let xp = 0;
  for (let d = start; d <= td; d = addDays(d, 1)) {
    if (full(d)) { xp += 10; const r = by[d].kcal / goal; if (r >= 0.9 && r <= 1.1) xp += 15; else if (r > 1.15) xp -= 8; else if (r < 0.7) xp -= 5; }
    else if (d < td) xp -= 6;
    if (wk.has(d)) xp += 10; if (wt.has(d)) xp += 5;
  }
  xp = Math.max(0, xp);
  const level = 1 + Math.floor(Math.sqrt(xp / 40)), lo = 40 * (level - 1) ** 2, hi = 40 * level ** 2;
  return { fat, under, neglect, muscle, mood, health, streak: st, xp, level, next: hi - xp, prog: (xp - lo) / (hi - lo), stage: level >= 10 ? 'legend' : level >= 4 ? 'adult' : 'young' };
}
// lifetime progress, for unlocking things
function petAch() {
  const goal = D.profile.calorieGoal || 2000, by = {};
  D.foods.forEach((f) => { const d = (by[f.date] ||= { kcal: 0, n: 0 }); d.kcal += f.calories || 0; d.n++; });
  const days = Object.keys(by).sort(); let best = 0, run = 0, prev = null;
  days.forEach((d) => { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; });
  return { lv: petStats().level, days: days.length, streak: Math.max(best, streak()), workouts: D.workouts.length, weighins: D.weights.length,
    target: days.filter((d) => by[d].n >= 2 && by[d].kcal >= goal * 0.9 && by[d].kcal <= goal * 1.1).length };
}
function petReq(req, a) {
  const [k, n] = Object.entries(req)[0], have = a[k] || 0;
  const label = { lv: t(`Level ${n}`, `רמה ${n}`), days: t(`${n} days logged`, `${n} ימי תיעוד`), streak: t(`${n}-day streak`, `רצף של ${n} ימים`), workouts: t(`${n} workouts`, `${n} אימונים`), target: t(`${n} days on target`, `${n} ימים ביעד`), weighins: t(`${n} weigh-ins`, `${n} שקילות`) }[k];
  return { ok: have >= n, label, have: Math.min(have, n), n, ratio: Math.min(1, have / n) };
}
const petItem = (id) => PET_ITEMS.find((x) => x[0] === id);
const petOwns = (id) => !!U.petDemo || priceOf(id) === 0 || (D.pet?.unlocked || []).includes(id);
// older prototype pets (the glTF fox) move to the new animals
function petFix() {
  const p = D.pet; if (!p) return;
  if (p.look && (p.look.main || p.look.second || p.look.eye)) { p.look = { kind: p.look.kind, variant: p.look.variant }; save(); }
  if (p.look && PM?.SPECIES && !PM.SPECIES[p.look.kind]?.v[p.look.variant]) { p.look.variant = Object.keys(PM.SPECIES[p.look.kind].v)[0]; save(); }
  if (p.look) return;
  p.look = { kind: 'fox', variant: 'red' }; p.gender ||= 'm'; p.unlocked ||= [];
  p.acc = (p.acc || []).filter((id) => typeof id === 'string' && petItem(id)).map((id) => ({ id, color: '#9b5de5' }));
  delete p.color; save();
}
const petSrc = () => (U.ps && U.dialog ? U.ps.draft : D.pet);
const pg = (m, f) => (petSrc()?.gender === 'f' ? f : m);
function petState() {
  const s = { ...petStats(), ...(U.petDemo || {}) };
  if (U.petDemo) s.health = Math.round(clamp(100 - s.fat * 45 - s.under * 35 - s.neglect * 40, 5, 100));
  const p = petSrc() || {};
  return { ...s, look: p.look || { kind: 'dog', variant: 'golden' }, acc: p.acc || [], scene: p.scene || 'meadow' };
}
function petMood(s, n) {
  if (s.neglect > 0.75) return t(`${n} fell asleep waiting for you… log something to wake ${pg('him', 'her')} 💤`, `${n} ${pg('נרדם', 'נרדמה')} מרוב המתנה… תעדו משהו כדי ${pg('להעיר אותו', 'להעיר אותה')} 💤`);
  if (s.neglect > 0.35) return t(`${n} feels a bit forgotten. Log today's food 🥺`, `${n} ${pg('מרגיש קצת נשכח', 'מרגישה קצת נשכחת')}. תעדו את האוכל של היום 🥺`);
  if (s.under > 0.5) return t(`${n} is weak — you're eating too little. Fuel up! 🍽️`, `${n} ${pg('חלש', 'חלשה')} — אוכלים מעט מדי. צריך דלק! 🍽️`);
  if (s.fat > 0.6) return t(`${n} is getting chubby… a few days on target will fix it 💪`, `${n} ${pg('משמין', 'משמינה')}… כמה ימים ביעד ${pg('יחזירו אותו', 'יחזירו אותה')} לכושר 💪`);
  if (s.fat > 0.25) return t(`${n} put on a little weight. Stay on target 🎯`, `${n} ${pg('עלה', 'עלתה')} קצת במשקל. שומרים על היעד 🎯`);
  if (s.stage === 'legend') return t(`${n} is legendary. Look at that shine ✨`, `${n} ${pg('אגדי', 'אגדית')}. תראו איך ${pg('הוא זוהר', 'היא זוהרת')} ✨`);
  if (s.muscle > 0.55) return t(`${n} is ripped from your workouts 🏋️`, `${n} ${pg('חטוב', 'חטובה')} מהאימונים שלך 🏋️`);
  if (s.mood > 0.75) return t(`${n} is so happy! ${s.streak} days in a row 🔥`, `${n} ${pg('מאושר', 'מאושרת')}! ${s.streak} ימים ברצף 🔥`);
  return t(`${n} is doing fine. Keep logging to level up ⭐`, `${n} ${pg('מרגיש', 'מרגישה')} טוב. ממשיכים לתעד כדי לעלות רמה ⭐`);
}
function petCard() {
  if (!D.pet) return `<div class="card pet-card pet-empty"><div class="over">KALO PET</div>
    <h2 style="margin:4px 0 6px">${t('Adopt a buddy 🐾', 'אמצו חבר 🐾')}</h2>
    <div class="muted small" style="margin-bottom:12px">${t('A 3D pet that lives on how well you keep up: on target it thrives and levels up, over the goal it gets chubby, skip days and it gets neglected. Dogs, cats, a fox, bunny, panda, hamster, frog, parrot or penguin.', 'חיית מחמד בתלת-ממד שחיה לפי ההקפדה שלך: ביעד היא פורחת ועולה רמות, מעל היעד היא משמינה, ובימים שמדלגים היא מוזנחת. כלבים, חתולים, שועל, ארנב, פנדה, אוגר, צפרדע, תוכי או פינגווין.')}</div>
    <button class="btn" data-a="petAdopt">${t('Choose your pet', 'בחירת חיה')}</button>
    <div class="muted tiny center" style="margin-top:10px">${t('Optional — your calorie tracking works the same without it.', 'לא חובה — מעקב הקלוריות עובד בדיוק אותו דבר גם בלי.')} <button class="link tiny" data-a="petHide">${t('Not for me, hide this tab', 'לא בשבילי, להסתיר את הלשונית')}</button></div></div>`;
  petFix();
  const s = petState(), n = esc(D.pet.name), coins = petCoins();
  // only wear what's really owned
  if (!U.petDemo && (D.pet.acc || []).some((x) => !petOwns(x.id))) { D.pet.acc = D.pet.acc.filter((x) => petOwns(x.id)); save(); }
  if (!U.petDemo && !petOwns('scene:' + (D.pet.scene || 'meadow'))) { D.pet.scene = 'meadow'; save(); }
  // the cheapest thing still to buy = the next goal
  const nextUp = [...PET_ITEMS.map((x) => x[0]), ...PET_SCENES.map((x) => 'scene:' + x[0])].filter((id) => !petOwns(id)).sort((p, q) => priceOf(p) - priceOf(q))[0];
  const bar = (ic, l, v, c) => `<div class="pstat"><span class="pl">${ic} ${l}</span><span class="pb"><i style="width:${Math.round(v)}%;background:${c}"></i></span><span class="pv">${Math.round(v)}</span></div>`;
  const stage = { young: pg(t('Pup', 'גור'), t('Pup', 'גורה')), adult: pg(t('Grown', 'בוגר'), t('Grown', 'בוגרת')), legend: pg(t('Legend', 'אגדי'), t('Legend', 'אגדית')) }[s.stage];
  const em = PET_EMOJI[D.pet.look.kind] || PM?.SPECIES?.[D.pet.look.kind]?.e || '🐾';
  return `<div class="card pet-card${U.petDemo ? ' demo' : ''}">
    <div class="row between"><div class="grow"><div class="over">KALO PET · ${stage}${U.petDemo ? ' · DEMO' : ''}</div><h2>${em} ${n} <span class="plv">${t('Lv', 'רמה')} ${s.level}</span></h2></div>
      <button class="iconbtn" data-a="petDesign" aria-label="${t('Customize', 'עיצוב')}">🎨</button></div>
    <div id="pet-slot" class="pet-slot" data-noturn role="img" aria-label="${esc(petMood(s, D.pet.name))}"><div class="pet-load"><div class="spinner"></div></div><div class="pet-hint">${t('Tap to pet · swipe to switch tabs', 'הקישו ללטף · החליקו להחלפת מסך')}</div></div>
    <div class="pet-msg">${petMood(s, n)}</div>
    <div class="pstats">${bar('❤️', t('Health', 'בריאות'), s.health, 'var(--danger)')}${bar('😊', t('Mood', 'מצב רוח'), s.mood * 100, 'var(--accent)')}
      ${bar('💪', t('Fitness', 'כושר'), s.muscle * 100, 'var(--lilac)')}${bar('⚖️', t('Shape', 'גזרה'), (1 - s.fat) * 100, 'var(--mint)')}</div>
    <div class="pxp"><span class="pb"><i style="width:${Math.round((U.petDemo ? 0.6 : s.prog) * 100)}%"></i></span><span class="tiny muted">${U.petDemo ? t('Demo mode — not your real data', 'מצב דמו — לא הנתונים האמיתיים שלך') : t(`${s.next} XP to level ${s.level + 1}`, `עוד ${s.next} נק׳ לרמה ${s.level + 1}`)}</span></div>
    ${U.petDemo ? '' : `<button class="pnext" data-a="petCoins"><span>🪙 <b>${coinTxt(coins)}</b> ${t('coins', 'מטבעות')} · ${t('today', 'היום')} <b class="pgain">+${coins.todaySum}</b></span>${nextUp ? `<span class="muted">${t('Next', 'הבא')}: ${esc(ownName(nextUp))} · 🪙 ${priceOf(nextUp)}</span><span class="pb"><i style="width:${Math.round(Math.min(1, coins.bal / priceOf(nextUp)) * 100)}%"></i></span>` : `<span class="muted">${t('You own everything! 👑', 'יש לך הכול! 👑')}</span>`}</button>`}
    ${U.petDemo ? '' : lootReady() ? `<button class="lootbtn" data-a="lootOpen"><span class="lb-ic">🎁</span><span><b>${t('Your daily box is here!', 'הקופסה היומית שלך הגיעה!')}</b><br><span class="small">${t('Tap to open — a random item from the shop', 'הקישו לפתוח — פריט אקראי מהחנות')}</span></span></button>`
      : `<div class="lootwait">🎁 ${t('Next box tomorrow', 'הקופסה הבאה מחר')}</div>`}
    <div class="row wrap" style="gap:8px;margin-top:10px"><button class="pill" data-a="petDesign">🛍️ ${t('Shop & wear', 'חנות ולבוש')}</button>
      <button class="pill" data-a="petBoard">🏆 ${t('Leaderboard', 'טבלת מובילים')}</button><button class="pill" data-a="petHow">❓ ${t('How it works', 'איך זה עובד')}</button></div></div>`;
}
let petMod = null, PM = null;
const petLoad = () => (petMod ||= import('./pet/pet.js?v=19').then((m) => (PM = m)));
function mountPet() {
  const ok = (e) => e && !e.closest('.leaving'), slot = [$('#pet-prev'), $('#pet-slot')].find(ok); if (!slot) return; // the shop's preview first
  petLoad().then((m) => m.mount(slot, petState())).catch((e) => { console.error(e); slot.innerHTML = `<div class="muted small center" style="padding:40px 10px">${t('Could not load the 3D pet', 'לא ניתן לטעון את החיה')}</div>`; });
}
// the pet studio. Adopting: pick the animal, breed, name and gender — once, for good.
// Afterwards: buy and wear things, pick a world (everything can be previewed first), rename.
function petStudio() {
  const ps = U.ps, d = ps.draft, adopt = ps.mode === 'adopt', SP = PM.SPECIES, sp = SP[d.look.kind], tab = adopt ? 'animal' : ps.tab, coins = petCoins();
  const tabs = [['items', t('🛍️ Wear', '🛍️ לבוש')], ['world', t('🌍 World', '🌍 עולם')], ['pet', t('🐾 Pet', '🐾 החיה')]];
  const buyBtn = (id) => { const pr = priceOf(id);
    if (ps.buy === id) return `<button class="pbuy sure" data-a="psBuy" data-arg="${id}">${t('Buy?', 'לקנות?')} 🪙 ${pr}</button>`;
    return coins.bal >= pr ? `<button class="pbuy" data-a="psBuy" data-arg="${id}">🪙 ${pr}</button>` : `<button class="pbuy" disabled>🔒 🪙 ${pr}</button>`; };
  const previewing = !adopt && (d.acc.some((x) => !petOwns(x.id)) || !petOwns('scene:' + (d.scene || 'meadow')));
  let body = `<div id="pet-prev" class="pet-slot pet-prev" data-noswipe><div class="pet-load"><div class="spinner"></div></div></div>
    ${previewing ? `<div class="ppreview">👀 ${t('Preview only — buy it with coins to keep it. Anything not bought comes off when you save.', 'תצוגה מקדימה בלבד — קונים במטבעות כדי לשמור. מה שלא נקנה יורד בשמירה.')}</div>` : ''}
    ${adopt ? '' : `<div class="row between pcoins"><span>🪙 <b>${coinTxt(coins)}</b> ${t('coins', 'מטבעות')}</span><button class="link small" data-a="petCoins">${t('How do I earn?', 'איך מרוויחים?')}</button></div>
    <div class="ptabs" role="tablist">${tabs.map(([k, l]) => `<button class="pill ${tab === k ? 'on' : ''}" role="tab" aria-selected="${tab === k}" data-a="psTab" data-arg="${k}">${l}</button>`).join('')}</div>`}`;
  if (adopt) {
    body += `<div class="pwarn">⚠️ ${t('You choose once: after adopting, the animal, breed and gender can’t be changed. Things to wear and worlds are bought later with coins you earn.', 'בוחרים פעם אחת: אחרי האימוץ אי אפשר להחליף את החיה, הגזע או המין. פריטים ועולמות קונים אחר כך במטבעות שמרוויחים.')}</div>
      <div class="pkinds">${Object.entries(SP).map(([k, v]) => `<button class="pkind ${d.look.kind === k ? 'on' : ''}" data-a="psKind" data-arg="${k}"><i>${v.e}</i><span>${he ? v.n[1] : v.n[0]}</span></button>`).join('')}</div>
      <div class="over" style="margin:14px 0 6px">${t('Breed / type', 'גזע / סוג')}</div>
      <div class="row wrap" style="gap:10px">${Object.entries(sp.v).map(([k, v]) => `<button class="pvar ${d.look.variant === k ? 'on' : ''}" data-a="psVar" data-arg="${k}"><i style="--a:${v.main};--b:${v.second}"></i><span>${he ? v.n[1] : v.n[0]}</span></button>`).join('')}</div>
      <div style="height:12px"></div>${field(t('Name', 'שם'), 'ps.draft.name', d.name || '', { type: 'text', ph: t('e.g. Rex', 'למשל רקס') })}
      <div class="over" style="margin:10px 0 6px">${t('Boy or girl?', 'בן או בת?')}</div>
      <div class="row" style="gap:8px">${pill(t('♂ Boy', '♂ בן'), d.gender !== 'f', 'psGender', 'm')}${pill(t('♀ Girl', '♀ בת'), d.gender === 'f', 'psGender', 'f')}</div>`;
  } else if (tab === 'pet') {
    const v = sp.v[d.look.variant] || Object.values(sp.v)[0];
    body += `<div class="plocked"><span class="pe">${sp.e}</span><div><b>${he ? sp.n[1] : sp.n[0]} · ${he ? v.n[1] : v.n[0]} · ${d.gender === 'f' ? t('Girl', 'בת') : t('Boy', 'בן')}</b>
      <div class="muted tiny">🔒 ${t('Chosen for good — the animal, breed and gender can’t be changed.', 'נבחר לתמיד — אי אפשר להחליף חיה, גזע או מין.')}</div></div></div>
      <div style="height:12px"></div>${field(t('Name', 'שם'), 'ps.draft.name', d.name || '', { type: 'text' })}`;
  } else if (tab === 'items') {
    const slots = [['head', t('Head', 'ראש')], ['face', t('Face', 'פנים')], ['neck', t('Neck', 'צוואר')], ['back', t('Back', 'גב')]];
    body += slots.map(([sl, sn]) => `<div class="over" style="margin:10px 0 6px">${sn}</div><div class="col" style="gap:8px">${PET_ITEMS.filter((x) => x[3] === sl).sort((x, y) => x[4] - y[4]).map(([id, en, h2, , , colorable]) => {
      const own = petOwns(id), worn = d.acc.find((x) => x.id === id);
      const sub = own ? (worn ? t('Wearing · tap to take off', 'לבוש · הקישו להוריד') : t('Yours · tap to wear', 'שלך · הקישו ללבוש')) : (worn ? t('👀 Previewing · tap to remove', '👀 בתצוגה · הקישו להוריד') : t('👀 Tap to preview', '👀 הקישו לתצוגה מקדימה'));
      return `<div class="pitem ${own ? '' : 'locked'}"><div class="row" style="gap:8px"><button class="chip grow ${worn ? 'on' : ''}" data-a="psItem" data-arg="${id}"><b>${he ? h2 : en}</b><span class="sub">${sub}</span></button>${own ? '' : buyBtn(id)}</div>
        ${worn && colorable ? `<div class="row wrap pswatch">${PET_ITEM_COLORS.map((c) => `<button class="pcol mini ${worn.color === c ? 'on' : ''}" data-a="psItemColor" data-arg="${id}|${c}" style="--c:${c}" aria-label="${c}"><i></i></button>`).join('')}</div>` : ''}</div>`; }).join('')}</div>`).join('');
  } else {
    const cur = d.scene || 'meadow';
    body += `<div class="row wrap" style="gap:8px">${PET_SCENES.map(([id, en, h2, ic, price]) => { const own = petOwns('scene:' + id);
      return `<button class="pscn ${cur === id ? 'on' : ''}" data-a="psScene" data-arg="${id}" aria-label="${he ? h2 : en}"><i>${ic}</i><span>${he ? h2 : en}</span>${own ? '' : `<em>🔒 🪙${price}</em>`}</button>`; }).join('')}</div>
      ${petOwns('scene:' + cur) ? '' : `<div class="row between pworldbuy"><span>👀 ${t('Previewing', 'תצוגה מקדימה')}: <b>${esc(ownName('scene:' + cur))}</b></span>${buyBtn('scene:' + cur)}</div>`}`;
  }
  dialog(adopt ? t('Choose your buddy 🐾', 'בחירת החבר שלך 🐾') : t('Shop & wear 🛍️', 'חנות ולבוש 🛍️'), body,
    [...(ps.must ? [] : [{ label: t('Cancel', 'ביטול'), fn: () => { U.ps = null; } }]), { label: adopt ? t('Adopt', 'אימוץ') : t('Save', 'שמירה'), cls: 'accent', fn: () => petSave(adopt) }]);
}
function petSave(adopt) {
  const d = U.ps.draft;
  d.name = (d.name || '').trim() || (d.gender === 'f' ? t('Luna', 'לונה') : t('Rex', 'רקס'));
  if (adopt) {
    const sp = PM.SPECIES[d.look.kind], v = sp.v[d.look.variant];
    dialog(t('For good? 🐾', 'לתמיד? 🐾'), `<p style="font-size:40px;text-align:center;margin:0">${sp.e}</p><p class="center">${t(`${esc(d.name)} the ${v.n[0]} ${sp.n[0].toLowerCase()} will be your buddy for good. The animal, breed and gender can’t be changed later.`, `${esc(d.name)}, ${sp.n[1]} ${v.n[1]}, ${d.gender === 'f' ? 'תהיה החברה' : 'יהיה החבר'} שלך לתמיד. אי אפשר להחליף אחר כך חיה, גזע או מין.`)}</p>`,
      [{ label: t('← Back', '→ חזרה'), fn: () => { petStudio(); return 'skip'; } }, { label: t('Yes, adopt', 'כן, לאמץ'), cls: 'accent', fn: () => {
        U.ps = null; D.pet = { name: d.name, gender: d.gender, look: { kind: d.look.kind, variant: d.look.variant }, acc: [], scene: 'meadow', born: today(), unlocked: [], spent: 0 }; save();
        toast(t('Welcome home! 🐾 Keep it up every day to earn coins', 'ברוכים הבאים הביתה! 🐾 מתמידים כל יום ומרוויחים מטבעות')); } }]);
    return 'skip';
  }
  U.ps = null;
  // only what's bought is kept; the look itself never changes
  D.pet = { ...D.pet, name: d.name, acc: d.acc.filter((x) => petOwns(x.id)), scene: petOwns('scene:' + d.scene) ? d.scene : D.pet.scene || 'meadow' }; save();
}
function psRender() { const sc = $('.dialog')?.scrollTop || 0; petStudio(); requestAnimationFrame(() => { const el = $('.dialog'); if (el) el.scrollTop = sc; }); return 'skip'; }
Object.assign(ACT, {
  petAdopt(must) { if (D.pet) return 'skip'; petLoad().then(() => { U.ps = { mode: 'adopt', tab: 'animal', must: must === true, draft: { name: '', gender: 'm', look: { kind: 'dog', variant: 'golden' }, acc: [], scene: 'meadow' } }; petStudio(); }); return 'skip'; },
  petDesign(tab) { petLoad().then(() => { petFix(); const p = D.pet; U.ps = { mode: 'edit', tab: ['items', 'world', 'pet'].includes(tab) ? tab : 'items', draft: JSON.parse(JSON.stringify({ name: p.name, gender: p.gender || 'm', look: p.look, acc: p.acc || [], scene: p.scene || 'meadow' })) }; petStudio(); }); return 'skip'; },
  psBuy(id) {
    const ps = U.ps; if (ps.buy !== id) { ps.buy = id; return psRender(); }
    ps.buy = null; const pr = priceOf(id);
    if (petCoins().bal < pr || petOwns(id)) return psRender();
    D.pet.unlocked = [...(D.pet.unlocked || []), id]; D.pet.spent = (D.pet.spent || 0) + pr;
    if (id.startsWith('scene:')) { ps.draft.scene = id.slice(6); D.pet.scene = id.slice(6); }
    else { if (!ps.draft.acc.some((x) => x.id === id)) ACT.psItem(id); D.pet.acc = ps.draft.acc.filter((x) => petOwns(x.id)); }
    save(); toast(t(`🎉 ${ownName(id)} is yours!`, `🎉 ${ownName(id)} שלך!`)); return psRender(); },
  petCoins() {
    const c = petCoins(), row = (k) => `<div class="pcoinrow ${c.today.includes(k) ? 'got' : ''}"><span>${c.today.includes(k) ? '✅' : '⬜'} ${t(...COIN_WHY[k])}</span><b>+${PET_COIN[k]}</b></div>`;
    dialog(t('🪙 Coins', '🪙 מטבעות'), `<div class="center" style="margin-bottom:10px"><div style="font-size:34px;font-weight:900">🪙 ${coinTxt(c)}</div><div class="muted small">${t(`Earned today: +${c.todaySum}`, `הרווחת היום: ‎+${c.todaySum}`)}</div></div>
      <div class="over">${t('Earn every day you keep it up', 'מרוויחים כל יום שמתמידים')}</div>${['log', 'target', 'protein', 'workout', 'weigh', 'week'].map(row).join('')}
      <div class="muted tiny" style="margin-top:10px">${t('Coins count from your real log since you adopted your pet. A day counts with at least 2 foods and half your calories. Spend them on things to wear and new worlds — you can preview anything first.', 'המטבעות נספרים מהתיעוד האמיתי שלך מאז האימוץ. יום נחשב עם לפחות 2 מאכלים וחצי מהקלוריות. קונים בהם פריטים ועולמות חדשים — ואפשר לראות כל דבר בתצוגה מקדימה קודם.')}</div>`,
      [...(U.ps ? [] : [{ label: t('🛍️ Shop', '🛍️ לחנות'), fn: () => ACT.petDesign('items') }]), { label: t('Got it', 'הבנתי'), cls: 'accent', fn: () => { if (U.ps) { petStudio(); return 'skip'; } } }]);
    return 'skip'; },
  psTab(k) { U.ps.tab = k; return psRender(); },
  psKind(k) { if (U.ps.mode !== 'adopt') return 'skip'; U.ps.draft.look = { kind: k, variant: Object.keys(PM.SPECIES[k].v)[0] }; return psRender(); },
  psVar(k) { if (U.ps.mode !== 'adopt') return 'skip'; U.ps.draft.look = { kind: U.ps.draft.look.kind, variant: k }; return psRender(); },
  psGender(g) { if (U.ps.mode !== 'adopt') return 'skip'; U.ps.draft.gender = g; return psRender(); },
  psItem(id) { const d = U.ps.draft, slot = petItem(id)[3];
    if (d.acc.some((x) => x.id === id)) d.acc = d.acc.filter((x) => x.id !== id);
    else { d.acc = d.acc.filter((x) => petItem(x.id)?.[3] !== slot); d.acc.push({ id, color: PET_ITEM_COLORS[(PET_ITEMS.indexOf(petItem(id)) * 2) % PET_ITEM_COLORS.length] }); }
    return psRender(); },
  psItemColor(arg) { const [id, c] = arg.split('|'), it = U.ps.draft.acc.find((x) => x.id === id); if (it) it.color = c; return psRender(); },
  psScene(id) { U.ps.draft.scene = id; U.ps.buy = null; return psRender(); },
  petDemo() {
    const s = petState(); U.petDemo ||= { fat: s.fat, muscle: s.muscle, neglect: s.neglect, mood: s.mood, under: s.under, stage: s.stage };
    const d = U.petDemo, sl = (k, en, h2) => `<label class="pslide"><span>${he ? h2 : en}</span><input type="range" min="0" max="100" value="${Math.round(d[k] * 100)}" data-pet="${k}"></label>`;
    dialog(t('Try the states 🧪', 'לנסות מצבים 🧪'), `<div class="muted small" style="margin-bottom:10px">${t('Prototype only: drag to see how the pet reacts.', 'רק לאב-טיפוס: גררו כדי לראות איך החיה מגיבה.')}</div>
      ${sl('fat', 'Over the goal (chubby)', 'מעל היעד (השמנה)')}${sl('muscle', 'Workouts (muscle)', 'אימונים (שרירים)')}${sl('neglect', 'Days skipped (neglect)', 'ימים בלי תיעוד (הזנחה)')}${sl('mood', 'Streak (mood)', 'רצף (מצב רוח)')}${sl('under', 'Eating too little (weak)', 'אכילה מעטה מדי (חולשה)')}
      <div class="over" style="margin:10px 0 6px">${t('Stage', 'שלב')}</div><div class="row" style="gap:8px">${[['young', 'Pup', 'גור'], ['adult', 'Grown', 'בוגר'], ['legend', 'Legend', 'אגדי']].map(([k, en, h2]) => `<button class="pill ${d.stage === k ? 'on' : ''}" data-a="petStage" data-arg="${k}">${he ? h2 : en}</button>`).join('')}</div>
      <div class="row wrap" style="gap:8px;margin-top:12px">${[['🌟', t('Perfect', 'מושלם'), { fat: 0, muscle: 0.4, neglect: 0, mood: 1, under: 0 }], ['🍔', t('Overeating', 'אכילת יתר'), { fat: 1, muscle: 0, neglect: 0.1, mood: 0.3, under: 0 }], ['🏋️', t('Gym rat', 'חיית חדר כושר'), { fat: 0, muscle: 1, neglect: 0, mood: 0.9, under: 0 }], ['🕸️', t('Abandoned', 'נזנח'), { fat: 0.3, muscle: 0, neglect: 1, mood: 0, under: 0.2 }]].map(([e, l, v], i) => `<button class="pill" data-a="petPreset" data-arg="${i}">${e} ${l}</button>`).join('')}</div>`,
      [{ label: t('Close', 'סגירה'), cls: 'accent', fn: () => {} }]);
    return 'skip';
  },
  petPreset(i) {
    const v = [{ fat: 0, muscle: 0.4, neglect: 0, mood: 1, under: 0 }, { fat: 1, muscle: 0, neglect: 0.1, mood: 0.3, under: 0 }, { fat: 0, muscle: 1, neglect: 0, mood: 0.9, under: 0 }, { fat: 0.3, muscle: 0, neglect: 1, mood: 0, under: 0.2 }][+i];
    Object.assign(U.petDemo, v); $$('[data-pet]').forEach((r) => { r.value = Math.round(U.petDemo[r.dataset.pet] * 100); }); petLive(); return 'skip';
  },
  petStage(k, el) { U.petDemo.stage = k; $$('[data-a="petStage"]').forEach((b) => b.classList.toggle('on', b === el)); petLive(); return 'skip'; },
  petReal() { U.petDemo = null; },
  petHow() {
    dialog(t('How your pet works', 'איך החיה עובדת'), `<div class="col small" style="gap:8px">
      <div>🎯 ${t('<b>Days on target</b> (90–110% of your calories) → healthy, happy, more XP.', '<b>ימים ביעד</b> (90–110% מהקלוריות) ← בריאה, שמחה, יותר נקודות.')}</div>
      <div>🍔 ${t('<b>Over the goal</b> for days → it slowly gets a round belly. Back on target, it slims down again.', '<b>מעל היעד</b> כמה ימים ← לאט לאט צומחת לה בטן עגולה. חוזרים ליעד, והיא חוזרת לגזרה.')}</div>
      <div>🥗 ${t('<b>Far too little</b> (under 70%) → it gets weak. Starving doesn’t win here.', '<b>מעט מדי</b> (פחות מ-70%) ← היא נחלשת. הרעבה לא משתלמת כאן.')}</div>
      <div>🏋️ ${t('<b>Workouts</b> → stronger legs and a sweatband.', '<b>אימונים</b> ← רגליים חזקות יותר וסרט זיעה.')}</div>
      <div>🕸️ ${t('<b>Days without logging</b> → dull fur, flies, and eventually it curls up asleep.', '<b>ימים בלי תיעוד</b> ← פרווה דהויה, זבובים, ובסוף היא מתכרבלת ונרדמת.')}</div>
      <div>⭐ ${t('<b>Levels</b>: Pup → Grown (level 4) → Legend (level 10).', '<b>רמות</b>: גור ← בוגר (רמה 4) ← אגדי (רמה 10).')}</div>
      <div>🪙 ${t('<b>Coins</b> every day you keep it up: logging, calories on target, protein, workouts, weigh-ins and 7-day streaks. Spend them on things to wear and new worlds (space, beach…) — preview first, buy to keep.', '<b>מטבעות</b> בכל יום שמתמידים: תיעוד, קלוריות ביעד, חלבון, אימונים, שקילות ורצף של 7 ימים. קונים בהם פריטים ועולמות חדשים (חלל, ים…) — רואים בתצוגה מקדימה וקונים כדי לשמור.')}</div>
      <div>🔒 ${t('<b>One pet for good</b>: the animal you adopt can’t be swapped — take care of it!', '<b>חיה אחת לתמיד</b>: את החיה שאימצתם אי אפשר להחליף — תשמרו עליה!')}</div>
      <div class="muted tiny">${t('A day counts only with at least 2 foods and half your calories logged, so an empty day can’t look perfect.', 'יום נחשב רק אם תועדו לפחות 2 מאכלים וחצי מהקלוריות, כדי שיום ריק לא ייראה מושלם.')}</div></div>`,
      [{ label: t('Got it', 'הבנתי'), cls: 'accent', fn: () => {} }]);
    return 'skip';
  },
});
function petLive() { const c = $('.pet-card .pet-msg'); petMod?.then((m) => m.update(petState())); if (c) c.textContent = petMood(petState(), D.pet.name); }
document.addEventListener('input', (e) => { const k = e.target.dataset?.pet; if (k && U.petDemo) { U.petDemo[k] = e.target.value / 100; petLive(); } });

// ============================ HOME ============================
function renderPet() {
  return `<div class="screen"><h1>${t('Kalo Pet', 'החיה שלי')} 🐾</h1>${petCard()}</div>`;
}
function renderHome() {
  const p = D.profile, day = U.day;
  const list = D.foods.filter((f) => f.date === day).sort((a, b) => b.time - a.time);
  const sum = (k) => list.reduce((s, f) => s + (f[k] || 0), 0);
  const kcal = sum('calories'), left = p.calorieGoal - kcal, ratio = kcal / p.calorieGoal;
  const workouts = D.workouts.filter((w) => w.date === day);
  const s = streak();
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;

  // day strip: from the day you started until today (today first, scroll for history)
  const start = D.startDate && D.startDate < today() ? D.startDate : today();
  const days = []; for (let d = today(); d >= start && days.length < 400; d = addDays(d, -1)) days.push(d);
  const has = new Set(D.foods.map((f) => f.date));
  const strip = days.map((d) => `<button class="day ${d === day ? 'on' : ''}" data-a="day" data-arg="${d}" aria-pressed="${d === day}" aria-label="${esc(dfmt(d, { weekday: 'long', day: 'numeric', month: 'long' }))}${has.has(d) ? ' · ' + t('logged', 'יש תיעוד') : ''}"><div class="dw" aria-hidden="true">${dayShort(d)}</div><div class="dn">${+d.slice(8)}</div>
    <div class="dot" style="background:${has.has(d) ? (d === day ? 'var(--on)' : 'var(--accent)') : 'transparent'}"></div></button>`).join('');

  const mood = kcal === 0 ? t("Let's fuel up! Log your first bite 🍳", 'בואו נתחיל! תעדו את הביס הראשון 🍳')
    : ratio < 0.5 ? t('Great start — keep it going! 🌱', 'התחלה מעולה — ממשיכים! 🌱')
      : ratio <= 1 ? t("Looking good, you're on track! 💪", 'נראה מצוין, את/ה במסלול! 💪')
        : t("A little over — no stress, tomorrow's a new day 💛", 'קצת מעל — בלי לחץ, מחר יום חדש 💛');
  const face = kcal === 0 ? '🍽️' : ratio < 0.5 ? '🌱' : ratio <= 1 ? '😋' : '😅';
  const macro = (lbl, emo, v, g, c) => `<div class="macro"><div class="lbl" style="color:${c}">${emo} ${lbl}</div>
    <div class="val">${Math.round(v)}<small> / ${g}${t('g', 'ג׳')}</small></div><div class="bar" role="progressbar" aria-label="${lbl}" aria-valuemin="0" aria-valuemax="${g}" aria-valuenow="${Math.round(v)}"><i data-bar="${emo}" style="width:${clamp((v / g) * 100, 0, 100)}%;background:${c}"></i></div></div>`;

  return `<div class="screen">
    <div class="row between"><div class="grow"><div class="brand">KALO</div><h2 style="font-size:22px;font-weight:800">${esc(greeting(p.name))}</h2></div>
      <div class="row" style="gap:6px"><div class="streak ${s > 0 ? 'hot' : ''}">🔥 ${s}</div>
      ${petOn() ? `<button class="iconbtn topset" data-a="tab" data-arg="settings" aria-label="${t('Settings', 'הגדרות')}">${ICON.settings}</button>` : ''}</div></div>
    ${isIOS && !standalone ? `<div class="banner">📲 ${t('Install Kalo: tap <b>Share</b> ⬆️ then <b>Add to Home Screen</b>.', 'התקינו את Kalo: לחצו על <b>שיתוף</b> ⬆️ ואז <b>הוספה למסך הבית</b>.')}</div>` : ''}
    <div class="daystrip">${strip}</div>
    <div class="sun"><div class="row"><div class="grow">
        <div class="over">${left >= 0 ? t('Calories left', 'קלוריות שנותרו') : t('Over goal', 'מעל היעד')}</div>
        <div class="big" data-num="left" data-v="${Math.round(Math.abs(left))}">${grouped(Math.abs(left))}</div>
        <div class="soft small bold" style="margin-top:4px">${t(`${grouped(kcal)} eaten · ${grouped(p.calorieGoal)} goal`, `${grouped(kcal)} נאכלו · יעד ${grouped(p.calorieGoal)}`)}</div></div>
        ${ring(ratio, 108, 'var(--on)', 'color-mix(in srgb, var(--on) 12%, transparent)', 12, `<span style="font-size:34px" aria-hidden="true">${face}</span>`, 'home', t(`${Math.round(ratio * 100)}% of today's calories`, `${Math.round(ratio * 100)}% מהקלוריות של היום`))}</div>
      <div class="mood" style="margin-top:12px">${mood}</div></div>
    <div class="macros">${macro(t('Protein', 'חלבון'), '🥩', sum('protein'), p.proteinG, 'var(--coral)')}${macro(t('Carbs', 'פחמימות'), '🍞', sum('carbs'), p.carbsG, 'var(--sky)')}${macro(t('Fat', 'שומן'), '🥑', sum('fat'), p.fatG, 'var(--mint)')}</div>
    ${renderWeekly()}
    ${workouts.length ? `<div class="card tight tap" data-a="tab" data-arg="workouts"><div class="row"><div class="emoji" style="background:color-mix(in srgb, var(--lilac) 20%, transparent)">🏋️</div>
      <div class="grow"><div class="bold ellipsis">${esc(workouts.map((w) => w.name).join(' · '))}</div>
      <div class="muted small">${workouts.some((w) => burned(w)) ? t(`${grouped(workouts.reduce((a, w) => a + cardioMin(w), 0))} min · 🔥 ${grouped(workouts.reduce((a, w) => a + burned(w), 0))} kcal burned — nice work! 🙌`, `${grouped(workouts.reduce((a, w) => a + cardioMin(w), 0))} דק׳ · 🔥 ${grouped(workouts.reduce((a, w) => a + burned(w), 0))} קק״ל נשרפו — כל הכבוד! 🙌`)
        : t(`${workouts.reduce((a, w) => a + w.exercises.length, 0)} exercises · ${workouts.reduce((a, w) => a + setCount(w), 0)} sets — nice work! 🙌`, `${workouts.reduce((a, w) => a + w.exercises.length, 0)} תרגילים · ${workouts.reduce((a, w) => a + setCount(w), 0)} סטים — כל הכבוד! 🙌`)}</div></div></div></div>` : ''}
    <h2 style="margin-top:4px">${day === today() ? t("Today's food", 'האוכל של היום') : esc(dfmt(day, { weekday: 'long', day: 'numeric', month: 'short' }))}</h2>
    ${list.length ? list.map(foodRow).join('') : `<div class="card"><div class="row"><div class="emoji lg" style="background:color-mix(in srgb, var(--mint) 15%, transparent)">🥗</div>
      <div><div class="bold">${t('Nothing logged yet', 'עוד לא תועד כלום')}</div><div class="muted small">${t('Tap the + to snap a meal or scan a barcode.', 'לחצו על ה-+ כדי לצלם ארוחה או לסרוק ברקוד.')}</div></div></div></div>`}
  </div>`;
}
function foodRow(f) {
  const time = new Date(f.time).toLocaleTimeString(he ? 'he-IL' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
  return `<div class="card tight tap" data-a="editFood" data-arg="${f.id}"><div class="food">
    <div class="thumb">${f.imageId ? `<img data-img="${f.imageId}" alt="">` : (f.source === 'barcode' || f.source === 'custom' ? '🏷️' : '🍽️')}</div>
    <div class="grow"><div class="row" style="gap:8px"><div class="bold ellipsis grow">${esc(f.name)}</div><span class="muted tiny">${time}</span></div>
      <div class="accent xbold">${f.calories} ${t('kcal', 'קק״ל')}</div>
      <div class="dots"><span><i style="background:var(--coral)"></i>${Math.round(f.protein)}g</span><span><i style="background:var(--sky)"></i>${Math.round(f.carbs)}g</span><span><i style="background:var(--mint)"></i>${Math.round(f.fat)}g</span></div></div>
    <button class="iconbtn" data-a="delFood" data-arg="${f.id}" aria-label="${t('Delete', 'מחיקה')}">🗑️</button></div></div>`;
}

function renderWeekly() {
  const p = D.profile;
  const from = [addDays(today(), -6), D.startDate || today()].sort()[1];
  const by = {}; D.foods.filter((f) => f.date >= from && f.date <= today()).forEach((f) => { by[f.date] = (by[f.date] || 0) + f.calories; });
  const n = Object.keys(by).length, maint = maintenance(p, currentWeight());
  let body;
  if (!n) body = `<div class="muted small">${t(`Log food to see your weekly average vs. your maintenance (${grouped(maint)} kcal/day).`, `תעדו אוכל כדי לראות ממוצע שבועי מול קלוריות התחזוקה שלך (${grouped(maint)} קק״ל ליום).`)}</div>`;
  else {
    const avg = Math.round(Object.values(by).reduce((a, b) => a + b, 0) / n), diff = avg - maint, mx = Math.max(avg, maint);
    const kg = (diff * n) / 7700;
    const bar = (l, v, c) => `<div class="cmp"><span class="l">${l}</span><span class="b"><i style="width:${clamp((v / mx) * 100, 3, 100)}%;background:${c}"></i></span><span class="v">${grouped(v)}</span></div>`;
    const msg = Math.abs(diff) < 100 ? t('⚖️ Right at maintenance — your weight should stay steady.', '⚖️ בדיוק בתחזוקה — המשקל אמור להישאר יציב.')
      : diff < 0 ? t(`🔥 ${grouped(-diff)} kcal/day under maintenance ≈ ${fmt(-kg, 2)} kg less this week`, `🔥 ${grouped(-diff)} קק״ל ליום מתחת לתחזוקה ≈ ${fmt(-kg, 2)} ק״ג פחות השבוע`)
        : t(`📈 ${grouped(diff)} kcal/day over maintenance ≈ +${fmt(kg, 2)} kg this week`, `📈 ${grouped(diff)} קק״ל ליום מעל התחזוקה ≈ +${fmt(kg, 2)} ק״ג השבוע`);
    body = `${bar(t('Your average', 'הממוצע שלך'), avg, diff <= 0 ? 'var(--mint)' : 'var(--coral)')}<div style="height:8px"></div>${bar(t('Maintenance', 'תחזוקה'), maint, 'var(--muted)')}
      <div class="bold small" style="margin-top:12px">${msg}</div>`;
  }
  return `<div class="card"><div class="row" style="margin-bottom:12px"><span style="font-size:20px">📊</span><h2 class="grow">${t('This week', 'השבוע')}</h2>
    <span class="muted tiny">${t(`${n}/7 days logged`, `${n}/7 ימים תועדו`)}</span></div>${body}</div>`;
}

// ============================ REVIEW (after scan / manual) ============================
function renderReview() {
  const r = U.review;
  const per = r.per100g;
  const conf = r.confidence ? { low: t('Low confidence — double-check', 'ביטחון נמוך — כדאי לבדוק'), medium: t('Medium confidence', 'ביטחון בינוני'), high: t('High confidence', 'ביטחון גבוה') }[r.confidence] || r.confidence : '';
  const showSaveProduct = r.barcode && r.source !== 'barcode' && r.source !== 'custom';
  const quick = r.source === 'manual' && !r.barcode, opt = (l) => (quick ? `${l} ${t('(optional)', '(לא חובה)')}` : l);
  return `<div class="full" style="position:static"><div class="inner">
    <div class="topbar"><button class="back" data-a="cancelReview">←</button><h2 class="grow">${r.productOnly ? t('New product', 'מוצר חדש') : r.source === 'manual' ? t('Add food', 'הוספת אוכל') : t('Check & save', 'בדיקה ושמירה')}</h2></div>
    ${r.preview ? `<img src="${r.preview}" style="width:100%;max-height:260px;object-fit:cover;border-radius:24px">` : ''}
    ${r.items?.length ? `<div class="card tight"><div class="over" style="margin-bottom:6px">${t('What the AI sees', 'מה ה-AI רואה')}</div>${r.items.map((i) => `<div class="small">• ${esc(i)}</div>`).join('')}
      ${conf ? `<div class="tiny accent bold" style="margin-top:8px">${esc(conf)}</div>` : ''}<div class="tiny muted" style="margin-top:4px">${t('AI estimate — check the numbers before saving', 'הערכה של AI — בדקו את המספרים לפני השמירה')}</div>${r.notes ? `<div class="tiny muted">${esc(r.notes)}</div>` : ''}</div>` : (r.notes ? `<div class="muted small">${esc(r.notes)}</div>` : '')}
    ${r.source === 'ai' && AI_PHOTO ? `<div class="card tight"><div class="small bold" style="margin-bottom:6px">${t('Not quite right? Tell the AI', 'לא מדויק? ספרו ל-AI')}</div>
      ${field('', 'review.hint', r.hint || '', { type: 'text', ph: t('e.g. 2 slices of bread, no tahini, big plate', 'למשל: 2 פרוסות לחם, בלי טחינה, צלחת גדולה') })}
      <button class="btn ghost sm" data-a="aiRedo">🔄 ${t('Recalculate', 'חישוב מחדש')}</button></div>` : ''}
    ${r.barcode ? `<div class="muted tiny">${t('Barcode', 'ברקוד')} ${esc(r.barcode)}</div>` : ''}
    ${field(opt(t('Name', 'שם')), 'review.name', r.name, { type: 'text', ph: t('e.g. Shakshuka', 'למשל שקשוקה') })}
    ${per ? `<div class="over">${t('Values per 100 g', 'ערכים ל-100 גרם')}</div>` : ''}
    <div class="row">${field(t('Calories', 'קלוריות'), 'review.calories', r.calories ? fmt(r.calories, 0) : '', { unit: t('kcal', 'קק״ל'), live: 'review' })}</div>
    <div class="row">${field(t('Protein', 'חלבון'), 'review.protein', r.protein ? fmt(r.protein) : '', { unit: 'g', live: 'review', ph: '0' })}${field(t('Carbs', 'פחמ׳'), 'review.carbs', r.carbs ? fmt(r.carbs) : '', { unit: 'g', live: 'review', ph: '0' })}${field(t('Fat', 'שומן'), 'review.fat', r.fat ? fmt(r.fat) : '', { unit: 'g', live: 'review', ph: '0' })}</div>
    ${quick ? `<div class="muted tiny" style="margin:-4px 0 8px">${t('Only calories are required — protein, carbs and fat count as 0 if left empty.', 'רק קלוריות חובה — חלבון, פחמימות ושומן ייחשבו 0 אם תשאירו ריק.')}</div>` : ''}
    ${per ? '' : field(opt(t('Weight of this amount', 'משקל הכמות הזו')), 'review.grams', r.grams ? fmt(num(r.grams), 0) : '', { unit: t('g', 'ג׳'), type: 'int', ph: t('e.g. 250', 'למשל 250') })}
    ${per ? `${field(r.productOnly ? t('Usual serving', 'מנה רגילה') : t('How much did you eat?', 'כמה אכלתם?'), 'review.grams', fmt(r.grams || 100, 0), { unit: t('g', 'ג׳'), live: 'review' })}
      ${r.productOnly ? '' : `<div class="card tight"><div class="row between"><span class="muted">${t('Total', 'סה״כ')}</span><span id="rv-total" class="accent xbold" style="font-size:20px"></span></div></div>`}` : ''}
    ${showSaveProduct && !r.productOnly ? `<label class="check"><input type="checkbox" data-bind="review.saveProduct" ${r.saveProduct ? 'checked' : ''}> ${t('Save to My products — recognize this barcode next time', 'שמירה במוצרים שלי — הברקוד יזוהה בפעם הבאה')}</label>` : ''}
    <div style="flex:1"></div>
    <button class="btn" data-a="saveReview">${r.productOnly ? t('Save product 🏷️', 'שמירת מוצר 🏷️') : t('Log it ✅', 'תיעוד ✅')}</button>
  </div></div>`;
}
LIVE.review = () => {
  const r = U.review, el = $('#rv-total'); if (!el || !r?.per100g) return;
  const g = num(r.grams, 100) / 100;
  el.textContent = `${Math.round(num(r.calories) * g)} ${t('kcal', 'קק״ל')} · P ${fmt(num(r.protein) * g, 0)} · C ${fmt(num(r.carbs) * g, 0)} · F ${fmt(num(r.fat) * g, 0)}`;
};

// ============================ WORKOUTS ============================
const EX_GROUPS = [
  { en: 'Chest', he: 'חזה', emoji: '💥', items: [['Bench press', 'לחיצת חזה'], ['Dumbbell bench press', 'לחיצת חזה במשקולות'], ['Incline bench press', 'לחיצת חזה בשיפוע חיובי'], ['Incline dumbbell press', 'לחיצת חזה בשיפוע במשקולות'], ['Decline bench press', 'לחיצת חזה בשיפוע שלילי'], ['Chest press machine', 'מכונת לחיצת חזה'], ['Push-ups', 'שכיבות סמיכה'], ['Chest fly', 'פרפר'], ['Cable crossover', 'קרוס אובר בכבלים'], ['Pec deck', 'מכונת פרפר'], ['Dips (chest)', 'מקבילים לחזה']] },
  { en: 'Back', he: 'גב', emoji: '🧗', items: [['Pull-ups', 'מתח'], ['Chin-ups', 'מתח באחיזה הפוכה'], ['Assisted pull-up', 'מתח בעזרה'], ['Lat pulldown', 'פולי עליון'], ['Close-grip pulldown', 'פולי עליון באחיזה צרה'], ['Barbell row', 'חתירה עם מוט'], ['Dumbbell row', 'חתירה במשקולת'], ['T-bar row', 'חתירת T'], ['Seated cable row', 'חתירה בפולי תחתון'], ['Machine row', 'מכונת חתירה לגב'], ['Straight-arm pulldown', 'פולי בידיים ישרות'], ['Deadlift', 'דדליפט'], ['Rack pull', 'דדליפט חלקי'], ['Back extension', 'פשיטת גב'], ['Shrugs', 'משיכת כתפיים'], ['Face pull', 'פייס פול']] },
  { en: 'Shoulders', he: 'כתפיים', emoji: '🏔️', items: [['Overhead press', 'לחיצת כתפיים'], ['Dumbbell shoulder press', 'לחיצת כתפיים במשקולות'], ['Arnold press', 'לחיצת ארנולד'], ['Shoulder press machine', 'מכונת לחיצת כתפיים'], ['Lateral raises', 'הרחקת כתפיים'], ['Cable lateral raise', 'הרחקה בכבל'], ['Front raises', 'הרמה קדמית'], ['Rear delt fly', 'פרפר אחורי'], ['Upright row', 'חתירה לסנטר']] },
  { en: 'Arms', he: 'ידיים', emoji: '💪', items: [['Biceps curl', 'כפיפת מרפקים'], ['Dumbbell curl', 'כפיפת מרפקים במשקולות'], ['Hammer curl', 'כפיפת פטישים'], ['Preacher curl', 'כפיפה בכיסא כומר'], ['Cable curl', 'כפיפה בכבל'], ['Concentration curl', 'כפיפה מרוכזת'], ['Triceps pushdown', 'פשיטת מרפקים בפולי'], ['Overhead triceps extension', 'פשיטת מרפקים מעל הראש'], ['Skull crushers', 'פשיטת מרפקים בשכיבה'], ['Close-grip bench press', 'לחיצת חזה באחיזה צרה'], ['Dips', 'מקבילים'], ['Bench dips', 'מקבילים על ספסל'], ['Triceps kickback', 'קיקבק'], ['Wrist curl', 'כפיפת שורש כף יד']] },
  { en: 'Legs', he: 'רגליים', emoji: '🦵', items: [['Squat', 'סקוואט'], ['Front squat', 'סקוואט קדמי'], ['Goblet squat', 'סקוואט גביע'], ['Hack squat', 'האק סקוואט'], ['Smith machine squat', 'סקוואט בסמית׳'], ['Leg press', 'לחיצת רגליים'], ['Lunges', 'מכרעים'], ['Walking lunges', 'מכרעים בהליכה'], ['Bulgarian split squat', 'סקוואט בולגרי'], ['Step-ups', 'עליות על ספסל'], ['Romanian deadlift', 'דדליפט רומני'], ['Sumo deadlift', 'דדליפט סומו'], ['Leg curl', 'כפיפת ברכיים'], ['Leg extension', 'פשיטת ברכיים'], ['Calf raises', 'הרמות עקבים'], ['Seated calf raise', 'הרמות עקבים בישיבה'], ['Adductor machine', 'מכונת מקרבים'], ['Abductor machine', 'מכונת מרחיקים']] },
  { en: 'Glutes', he: 'ישבן', emoji: '🍑', items: [['Hip thrust', 'היפ תראסט'], ['Glute bridge', 'גשר ישבן'], ['Cable kickback', 'בעיטה לאחור בכבל'], ['Good morning', 'גוד מורנינג'], ['Kettlebell swing', 'סווינג בקטלבל']] },
  { en: 'Core', he: 'בטן וליבה', emoji: '🔥', items: [['Plank', 'פלאנק'], ['Side plank', 'פלאנק צידי'], ['Crunches', 'כפיפות בטן'], ['Sit-ups', 'כפיפות בטן מלאות'], ['Hanging leg raise', 'הרמת רגליים בתלייה'], ['Lying leg raise', 'הרמת רגליים בשכיבה'], ['Russian twist', 'פיתול רוסי'], ['Cable crunch', 'כפיפות בטן בכבל'], ['Ab wheel', 'גלגלת בטן'], ['Mountain climbers', 'מטפסי הרים'], ['Bicycle crunch', 'אופניים לבטן'], ['Dead bug', 'דד באג']] },
  { en: 'Full body', he: 'כל הגוף', emoji: '⚡', items: [['Burpees', 'ברפיז'], ['Clean and press', 'הנפה ולחיצה'], ['Thrusters', 'תראסטרים'], ['Farmer’s walk', 'הליכת חקלאי'], ['Battle ropes', 'חבלי קרב'], ['Box jumps', 'קפיצות לקופסה'], ['Sled push', 'דחיפת מזחלת'], ['TRX row', 'חתירה ב-TRX']] },
];
const EXERCISES = EX_GROUPS.flatMap((g) => g.items);
// cardio: [id, en, he, emoji, MET, distance unit]  — calories ≈ MET × kg × hours
const CARDIO = [
  ['walk', 'Walking', 'הליכה', '🚶', 3.5, 'km'], ['brisk', 'Brisk walk', 'הליכה מהירה', '🚶‍♀️', 4.5, 'km'], ['hike', 'Hiking', 'טיול רגלי', '🥾', 6, 'km'],
  ['run', 'Running', 'ריצה', '🏃', 9.8, 'km'], ['treadmill', 'Treadmill', 'הליכון', '🏃‍♂️', 7, 'km'], ['swim', 'Swimming', 'שחייה', '🏊', 7, 'm'],
  ['aqua', 'Aqua aerobics', 'התעמלות במים', '💦', 5, ''], ['cycle', 'Cycling', 'רכיבה על אופניים', '🚴', 7.5, 'km'], ['spin', 'Spinning', 'ספינינג', '🚲', 8.5, ''],
  ['elliptical', 'Elliptical', 'אליפטיקל', '⚙️', 5, ''], ['rowing', 'Rowing machine', 'מכונת חתירה', '🚣', 7, 'm'], ['stairs', 'Stair climber', 'מדרגות', '🪜', 9, ''],
  ['rope', 'Jump rope', 'קפיצה בחבל', '🪢', 11, ''], ['hiit', 'HIIT', 'HIIT', '⚡', 8, ''], ['dance', 'Dancing / Zumba', 'ריקוד / זומבה', '💃', 5.5, ''],
  ['yoga', 'Yoga', 'יוגה', '🧘', 2.5, ''], ['pilates', 'Pilates', 'פילאטיס', '🤸', 3, ''], ['football', 'Football', 'כדורגל', '⚽', 7, ''],
  ['basketball', 'Basketball', 'כדורסל', '🏀', 6.5, ''], ['tennis', 'Tennis / Padel', 'טניס / פאדל', '🎾', 7, ''],
];
const cardioOf = (ex) => CARDIO.find((c) => c[0] === ex.cardio);
const cardioName = (c) => (he ? c[2] : c[1]);
const distLabel = (u) => (u === 'm' ? t('meters', 'מטרים') : t('km', 'ק״מ'));
const cardioKcal = (ex) => { const c = cardioOf(ex); return c ? Math.round(c[4] * (num(currentWeight()) || 70) * num(ex.minutes) / 60) : 0; };
const burned = (w) => w.exercises.reduce((a, e) => a + (e.cardio ? num(e.kcal) || cardioKcal(e) : 0), 0);
const cardioMin = (w) => w.exercises.reduce((a, e) => a + (e.cardio ? num(e.minutes) : 0), 0);
const quickNames = () => [t('Walk', 'הליכה'), t('Swimming', 'שחייה'), t('Push day', 'יום דחיפה'), t('Pull day', 'יום משיכה'), t('Leg day', 'יום רגליים'), t('Upper body', 'פלג גוף עליון'), t('Lower body', 'פלג גוף תחתון'), t('Full body', 'כל הגוף'), t('Cardio', 'אירובי'), t('Running', 'ריצה')];
const setCount = (w) => w.exercises.reduce((a, e) => a + (e.sets?.length || 0), 0);
const volume = (w) => w.exercises.reduce((a, e) => a + (e.sets || []).reduce((b, s) => b + s.reps * s.kg, 0), 0);
function wEmoji(n) {
  const s = n.toLowerCase();
  if (/leg|רגל|squat|lower|תחתון/.test(s)) return '🦵';
  if (/walk|הליכ|hik|טיול/.test(s)) return '🚶';
  if (/run|ריצ|cardio|אירובי/.test(s)) return '🏃';
  if (/pull|משיכ|back|גב/.test(s)) return '🧗';
  if (/push|דחיפ|chest|חזה/.test(s)) return '💥';
  if (/yoga|יוגה|stretch|מתיח/.test(s)) return '🧘';
  if (/bike|cycl|אופני/.test(s)) return '🚴';
  if (/swim|שחי/.test(s)) return '🏊';
  return '🏋️';
}
function renderWorkouts() {
  const from = addDays(today(), -6);
  const week = D.workouts.filter((w) => w.date >= from);
  const sets = week.reduce((a, w) => a + setCount(w), 0), kg = week.reduce((a, w) => a + volume(w), 0);
  const kcalW = week.reduce((a, w) => a + burned(w), 0), minW = week.reduce((a, w) => a + cardioMin(w), 0);
  const msg = week.length === 0 ? t('Time to move! Your first workout is waiting 💥', 'הגיע הזמן לזוז! האימון הראשון מחכה 💥')
    : week.length < 3 ? t('Nice! Keep the momentum going 🚀', 'יפה! ממשיכים עם המומנטום 🚀') : t("You're on fire this week! 🔥", 'את/ה בוער/ת השבוע! 🔥');
  const list = [...D.workouts].sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1));
  return `<div class="screen"><h1>${t('Workouts', 'אימונים')} 🏋️</h1>
    <div class="sun"><div class="over">${t('Last 7 days', '7 הימים האחרונים')}</div>
      <div class="row" style="align-items:baseline;gap:8px"><span class="big">${week.length}</span><span class="soft bold" style="font-size:20px">${t('workouts', 'אימונים')}</span></div>
      <div class="row bold wrap" style="gap:6px 18px;margin:8px 0;font-size:18px">${sets || !minW ? `<span>🔁 ${sets} ${t('sets', 'סטים')}</span><span>🏋️ ${grouped(kg)} ${t('kg lifted', 'ק״ג הורמו')}</span>` : ''}
        ${minW ? `<span>⏱️ ${grouped(minW)} ${t('cardio min', 'דק׳ אירובי')}</span><span>🔥 ${grouped(kcalW)} ${t('kcal burned', 'קק״ל נשרפו')}</span>` : ''}</div>
      <div class="bold">${msg}</div></div>
    <button class="btn" data-a="newWorkout">＋ ${t('New workout', 'אימון חדש')}</button>
    <button class="btn ghost" data-a="exGuide">📖 ${t('Exercise guide · how to & muscles', 'מדריך תרגילים · ביצוע ושרירים')}</button>
    ${list.length ? list.map((w) => `<div class="card tap" data-a="editWorkout" data-arg="${w.id}">
      <div class="row"><div class="emoji">${wEmoji(w.name)}</div><div class="grow"><div class="bold ellipsis">${esc(w.name)}</div>
        <div class="muted tiny">${esc(w.date === today() ? t('Today', 'היום') : dfmt(w.date, { weekday: 'short', day: 'numeric', month: 'short' }))}${w.minutes ? ` · ${w.minutes} ${t('min', 'דק׳')}` : ''}</div></div>
        ${workoutMuscles(w).length ? `<button class="pill" data-a="workoutMuscles" data-arg="${w.id}" aria-label="${t('Muscles worked', 'שרירים שעבדו')}">💪</button>` : ''}<button class="pill" data-a="repeatWorkout" data-arg="${w.id}">🔁 ${t('Repeat', 'חזרה')}</button></div>
      <div class="row wrap" style="gap:6px;margin-top:10px"><span class="spill">${w.exercises.length} ${t('exercises', 'תרגילים')}</span>${setCount(w) ? `<span class="spill">${setCount(w)} ${t('sets', 'סטים')}</span>` : ''}${volume(w) ? `<span class="spill">${grouped(volume(w))} ${t('kg', 'ק״ג')}</span>` : ''}
        ${w.exercises.filter((e) => e.cardio && num(e.dist)).map((e) => `<span class="spill">${cardioOf(e)?.[3] || ''} ${fmt(num(e.dist), 2)} ${distLabel(cardioOf(e)?.[5])}</span>`).join('')}${burned(w) ? `<span class="spill">🔥 ${grouped(burned(w))} ${t('kcal', 'קק״ל')}</span>` : ''}</div>
      ${w.exercises.length ? `<div class="muted small ellipsis" style="margin-top:8px">${esc(w.exercises.map((e) => e.name).join(' · '))}</div>` : ''}</div>`).join('')
    : `<div class="card"><div class="row"><div class="emoji lg" style="background:color-mix(in srgb, var(--lilac) 20%, transparent)">💪</div><div><div class="bold">${t('No workouts yet', 'עוד אין אימונים')}</div>
      <div class="muted small">${t('Log weights (sets, reps, kg) or cardio like walking and swimming (time, distance, calories).', 'תעדו כוח (סטים, חזרות, ק״ג) או אירובי כמו הליכה ושחייה (זמן, מרחק, קלוריות).')}</div></div></div></div>`}
  </div>${''}`;
}
let edFor = null, edSnap = ''; // the workout draft as it was when the editor opened
function renderEditor() {
  if (edFor !== U.editor) { edFor = U.editor; edSnap = JSON.stringify(U.editor); }
  const e = U.editor, y = addDays(today(), -1);
  return `<div class="full" style="position:static"><div class="inner">
    <div class="topbar"><button class="back" data-a="closeEditor">←</button><h2 class="grow">${e.isNew ? t('New workout', 'אימון חדש') : t('Edit workout', 'עריכת אימון')}</h2>
      ${e.isNew ? '' : `<button class="iconbtn" data-a="deleteWorkout">🗑️</button>`}</div>
    ${field(t('Workout name', 'שם האימון'), 'editor.name', e.name, { type: 'text', id: 'ed-name' })}
    <div class="pills">${quickNames().map((q) => pill(q, e.name === q, 'quickName', q)).join('')}</div>
    <div class="over">${t('When', 'מתי')}</div>
    <div class="row">${pill(t('Today', 'היום'), e.date === today(), 'edDate', today())}${pill(t('Yesterday', 'אתמול'), e.date === y, 'edDate', y)}
      ${e.date !== today() && e.date !== y ? pill(dfmt(e.date, { day: 'numeric', month: 'short' }), true, 'noop') : ''}<div class="grow"></div>
      <div style="width:130px">${field('', 'editor.minutes', e.minutes, { type: 'int', ph: t('Minutes', 'דקות') })}</div></div>
    <h2 style="margin-top:6px">${t('Exercises', 'תרגילים')}</h2>
    ${e.exercises.map((ex, i) => ex.cardio ? cardioCard(ex, i) : `<div class="card tight">
      <div class="row"><span class="num">${i + 1}</span><div class="grow">${field('', `editor.exercises.${i}.name`, ex.name, { type: 'text', ph: t('Exercise', 'תרגיל') })}</div>
        ${infoBtn(ex)}${moveBtns(i)}<button class="iconbtn" data-a="rmExercise" data-arg="${i}">✕</button></div>
      <div class="setrow muted tiny" style="margin-top:10px"><span class="center">${t('Set', 'סט')}</span><span class="center">${t('Reps', 'חזרות')}</span><span class="center">${t('Weight (kg)', 'משקל (ק״ג)')}</span><span></span></div>
      ${ex.sets.map((s, j) => `<div class="setrow"><span class="accent xbold center">${j + 1}</span>
        <input inputmode="numeric" data-bind="editor.exercises.${i}.sets.${j}.reps" value="${esc(s.reps)}">
        <input inputmode="decimal" data-bind="editor.exercises.${i}.sets.${j}.kg" value="${esc(s.kg)}">
        <button class="iconbtn" style="width:36px;height:36px;font-size:14px" data-a="rmSet" data-arg="${i}:${j}">✕</button></div>`).join('')}
      <button class="link small" style="margin-top:10px;padding:6px 0" data-a="addSet" data-arg="${i}">＋ ${t('Add set', 'הוספת סט')}</button></div>`).join('')}
    <button class="btn ghost" data-a="pickExercise">＋ ${t('Add exercise', 'הוספת תרגיל')}</button>
    ${field(t('Notes (optional)', 'הערות (לא חובה)'), 'editor.notes', e.notes, { type: 'text', area: true })}
    <div style="flex:1"></div>
    <button class="btn" data-a="saveWorkout">${t('Save workout 💪', 'שמירת אימון 💪')}</button>
  </div></div>`;
}
// ↑ / ↓ to change the order of exercises
function moveBtns(i) {
  const n = U.editor.exercises.length;
  if (n < 2) return '';
  const b = (d, ch, off) => `<button class="iconbtn" style="width:34px;height:34px;font-size:15px${off ? ';opacity:.3' : ''}" ${off ? 'disabled' : `data-a="mvExercise" data-arg="${i}:${d}"`} aria-label="${d < 0 ? t('Move up', 'הזזה למעלה') : t('Move down', 'הזזה למטה')}">${ch}</button>`;
  return b(-1, '↑', i === 0) + b(1, '↓', i === n - 1);
}
function cardioCard(ex, i) {
  const c = cardioOf(ex) || ['', ex.name, ex.name, '🏃', 5, ''];
  const est = cardioKcal(ex);
  return `<div class="card tight">
    <div class="row"><span class="num">${i + 1}</span><div class="emoji" style="width:38px;height:38px;font-size:20px">${c[3]}</div><div class="grow bold">${esc(ex.name)}</div>
      ${infoBtn(ex)}${moveBtns(i)}<button class="iconbtn" data-a="rmExercise" data-arg="${i}">✕</button></div>
    <div class="row" style="gap:8px;margin-top:8px">
      ${field(t('Minutes', 'דקות'), `editor.exercises.${i}.minutes`, ex.minutes, { type: 'int' })}
      ${c[5] ? field(distLabel(c[5]), `editor.exercises.${i}.dist`, ex.dist, {}) : ''}
      ${field(t('kcal', 'קק״ל'), `editor.exercises.${i}.kcal`, ex.kcal, { type: 'int', ph: est ? '≈ ' + est : t('auto', 'אוטו׳') })}</div>
    <div class="muted tiny" style="margin-top:6px">${t('Leave calories empty and Kalo estimates them from time and your weight.', 'השאירו קלוריות ריקות ו-Kalo יחשב לפי הזמן והמשקל שלכם.')}</div></div>`;
}
let exQ = ''; // the picker's search, kept while peeking at an exercise's info
function exercisePicker(browse = false, keep = false) {
  if (!keep) exQ = '';
  const ctx = browse ? 'b' : 'p';
  const row = (label, add, info) => `<div class="exrow">${browse ? `<button class="nm" data-a="exInfo" data-arg="${info}">${label}</button>` : `<button class="nm" ${add}>${label}</button>`}<button class="exi" data-a="exInfo" data-arg="${info}" aria-label="${t('How to do it', 'איך עושים')}">ⓘ</button></div>`;
  const list = () => {
    const q = exQ.trim();
    const hit = (n) => !q || n.toLowerCase().includes(q.toLowerCase());
    const cardio = CARDIO.filter((c) => hit(c[1]) || hit(c[2]));
    // search matches English or Hebrew names, and the muscle group's name
    const groups = EX_GROUPS.map((g) => ({ g, items: g.items.filter(([en, h]) => hit(en) || hit(h) || hit(g.en) || hit(g.he) || (q && exMus(en).some(hit))) })).filter((x) => x.items.length);
    const head = (txt) => `<div class="over" style="padding:10px 4px 2px">${txt}</div>`;
    const exact = [...EXERCISES.flat(), ...CARDIO.flatMap((c) => [c[1], c[2]])].some((n) => n.toLowerCase() === q.toLowerCase());
    return (q && !exact && !browse ? `<button class="accent bold" data-a="addExercise" data-arg="${esc(q)}">＋ ${t(`Add “${esc(q)}”`, `הוספת ״${esc(q)}״`)}</button>` : '')
      + groups.map(({ g, items }) => head(`${g.emoji} ${esc(he ? g.he : g.en)}`) + items.map(([en, h]) => row(esc(he ? h : en), `data-a="addExercise" data-arg="${esc(he ? h : en)}"`, esc(`s:${en}|${ctx}`))).join('')).join('')
      + (cardio.length ? head(t('🏃 Cardio · time & distance', '🏃 אירובי · זמן ומרחק')) + cardio.map((c) => row(`${c[3]} ${esc(cardioName(c))}`, `data-a="addCardio" data-arg="${c[0]}"`, `c:${c[0]}|${ctx}`)).join('') : '')
      + (browse && !groups.length && !cardio.length ? `<div class="muted center" style="padding:16px">${t('Nothing found', 'לא נמצא')}</div>` : '');
  };
  LIVE.exq = () => { exQ = $('#ex-q').value; $('#ex-list').innerHTML = list(); };
  dialog(browse ? t('Exercise guide 📖', 'מדריך תרגילים 📖') : t('Add exercise', 'הוספת תרגיל'), `${browse ? `<p class="muted small" style="margin:-4px 0 8px">${t('Tap an exercise to see how to do it and which muscles it works.', 'הקישו על תרגיל כדי לראות איך עושים אותו ועל אילו שרירים הוא עובד.')}</p>` : ''}${field('', '', exQ, { type: 'text', id: 'ex-q', live: 'exq', ph: t('Search exercise or muscle', 'חיפוש תרגיל או שריר') })}
    <div id="ex-list" class="pick-list" style="max-height:${browse ? 52 : 44}vh;overflow-y:auto;margin-top:8px">${list()}</div>`, [{ label: t('Close', 'סגירה'), fn: () => {} }]);
}
// the guide entry for an exercise: by its name in either language, or a cardio id
function exLookup(name, cardio) {
  if (cardio) { const c = CARDIO.find((x) => x[0] === cardio); return c && EXC[cardio] ? { key: `c:${cardio}`, name: cardioName(c), emoji: c[3], d: EXC[cardio] } : null; }
  const n = String(name || '').trim().toLowerCase();
  if (!n) return null;
  const it = EXERCISES.find(([en, h]) => en.toLowerCase() === n || h.toLowerCase() === n);
  if (it && EXI[it[0]]) return { key: `s:${it[0]}`, name: he ? it[1] : it[0], d: EXI[it[0]] };
  const c = CARDIO.find((x) => x[1].toLowerCase() === n || x[2].toLowerCase() === n);
  return c ? exLookup('', c[0]) : null;
}
const infoBtn = (ex) => { const x = exLookup(ex.name, ex.cardio); return x ? `<button class="iconbtn exi" data-a="exInfo" data-arg="${esc(x.key)}|e" aria-label="${t('How to do it', 'איך עושים')}">ⓘ</button>` : ''; };
// which muscles a whole workout worked: main muscles count each set fully, helpers half
function workoutMuscles(w) {
  const sc = {};
  for (const e of w.exercises) {
    const x = exLookup(e.cardio ? '' : e.name, e.cardio); if (!x) continue;
    const k = e.cardio ? Math.max(1, Math.round(num(e.minutes) / 10)) : Math.max(1, e.sets?.length || 0);
    x.d[1].split(' ').filter(Boolean).forEach((m) => { sc[m] = (sc[m] || 0) + k; });
    x.d[2].split(' ').filter(Boolean).forEach((m) => { sc[m] = (sc[m] || 0) + k / 2; });
  }
  return Object.entries(sc).filter(([m]) => MUSCLES[m]).sort((a, b) => b[1] - a[1]);
}
function workoutMuscleDialog(w, fresh) {
  const list = workoutMuscles(w);
  if (!list.length) { if (!fresh) toast(t('No known exercises in this workout to map 🤷', 'אין באימון תרגילים מוכרים להצגת שרירים 🤷')); return false; }
  const top = list[0][1], P = list.filter(([, v]) => v >= top * 0.55).map(([m]) => m), S = list.filter(([, v]) => v < top * 0.55).map(([m]) => m);
  const stats = [setCount(w) && `🔁 ${setCount(w)} ${t('sets', 'סטים')}`, volume(w) && `🏋️ ${grouped(volume(w))} ${t('kg', 'ק״ג')}`, burned(w) && `🔥 ${grouped(burned(w))} ${t('kcal', 'קק״ל')}`, w.minutes && `⏱️ ${w.minutes} ${t('min', 'דק׳')}`].filter(Boolean);
  const rows = list.slice(0, 8).map(([m, v]) => `<div class="wmrow"><span class="small ellipsis">${esc(t(...MUSCLES[m]))}</span><span class="pb"><i style="width:${Math.round(v / top * 100)}%;${P.includes(m) ? '' : 'opacity:.5'}"></i></span></div>`).join('');
  const body = `${stats.length ? `<div class="row wrap bold small" style="gap:6px 14px;margin:-4px 0 10px">${stats.map((x) => `<span>${x}</span>`).join('')}</div>` : ''}
    <div class="exmus">${bodySVG(P, S)}<div class="exleg"><div class="muted tiny bold" style="margin-bottom:6px">${t('Worked the most', 'עבדו הכי הרבה')}</div>${rows}</div></div>
    <div class="row muted tiny" style="gap:12px;margin-top:10px"><span><i class="wmdot"></i> ${t('Main', 'עיקרי')}</span><span><i class="wmdot s"></i> ${t('Also worked', 'עבד גם')}</span></div>`;
  dialog(fresh ? t('Great workout! 💪', 'אימון מעולה! 💪') : `${wEmoji(w.name)} ${w.name}`, body, [{ label: fresh ? t('Done', 'סיום') : t('Close', 'סגירה'), cls: 'accent', fn: () => {} }]);
  return true;
}
// the main muscles' names (both languages), so searching "biceps" finds curls
const exMus = (en) => (EXI[en]?.[1] || '').split(' ').filter(Boolean).flatMap((m) => MUSCLES[m] || []);
function exInfoDialog(arg) {
  const [key, ctx] = String(arg).split('|');
  const x = key.startsWith('c:') ? exLookup('', key.slice(2)) : exLookup(key.slice(2));
  if (!x) return;
  const [fig, prim, sec, sEn, sHe, tipEn, tipHe] = x.d;
  const P = prim.split(' ').filter(Boolean), S = sec.split(' ').filter(Boolean);
  const chips = (list, cls) => list.map((m) => `<span class="mchip ${cls}">${esc(t(...MUSCLES[m]))}</span>`).join('');
  const steps = (he ? sHe : sEn).split('|');
  const body = `${figSVG(fig)}
    <div class="over" style="margin-top:14px">${t('Muscles worked', 'שרירים שעובדים')}</div>
    <div class="exmus">${bodySVG(P, S)}<div class="exleg"><div class="muted tiny bold">${t('Main', 'עיקרי')}</div><div>${chips(P, 'p')}</div>
      ${S.length ? `<div class="muted tiny bold" style="margin-top:8px">${t('Also helps', 'משני')}</div><div>${chips(S, 's')}</div>` : ''}</div></div>
    <div class="over" style="margin-top:14px">${t('How to do it', 'איך עושים את זה')}</div>
    <ol class="exsteps">${steps.map((st) => `<li>${esc(st)}</li>`).join('')}</ol>
    <div class="extip">💡 ${esc(he ? tipHe : tipEn)}</div>`;
  const back = ctx === 'p' || ctx === 'b';
  const add = ctx === 'p' ? [{ label: t('＋ Add to workout', '＋ הוספה לאימון'), cls: 'accent', fn: () => (key.startsWith('c:') ? ACT.addCardio(key.slice(2)) : ACT.addExercise(x.name)) }] : [];
  dialog(`${x.emoji ? x.emoji + ' ' : ''}${x.name}`, body, [
    ...(back ? [{ label: t('← Back', '→ חזרה'), fn: () => { exercisePicker(ctx === 'b', true); return 'skip'; } }] : []),
    ...(add.length ? add : [{ label: t('Close', 'סגירה'), cls: back ? '' : 'accent', fn: () => {} }]),
  ]);
}

// ============================ PROGRESS ============================
function renderProgress() {
  return `<div class="screen"><div class="seg"><button class="${U.progressTab === 'weight' ? 'on' : ''}" data-a="ptab" data-arg="weight">⚖️ ${t('Weight', 'משקל')}</button>
    <button class="${U.progressTab === 'photos' ? 'on' : ''}" data-a="ptab" data-arg="photos">📸 ${t('Photos', 'תמונות')}</button></div>
    ${U.progressTab === 'weight' ? renderWeight() : renderPhotos()}</div>`;
}
function renderWeight() {
  const p = D.profile, cur = currentWeight(), change = cur - p.startWeight;
  const total = p.startWeight - p.goalWeight, done = p.startWeight - cur;
  const frac = Math.abs(total) < 0.01 ? 1 : clamp(done / total, 0, 1);
  const b = bmi(cur, p.heightCm), toGoal = Math.abs(cur - p.goalWeight);
  const sorted = [...D.weights].sort((a, c) => (a.date === c.date ? a.id - c.id : a.date < c.date ? -1 : 1));
  const goodDir = p.goalWeight < p.startWeight ? change < 0 : p.goalWeight > p.startWeight ? change > 0 : Math.abs(change) < 1;
  return `<div class="sun"><div class="over">${t('Current weight', 'משקל נוכחי')}</div>
      <div class="row between" style="align-items:flex-end"><div><span class="big">${fmt(cur)}</span> <span class="bold" style="font-size:20px">${t('kg', 'ק״ג')}</span></div>
        <div class="xbold" style="font-size:20px">${Math.abs(change) < 0.05 ? '0' : (change > 0 ? '+' : '−') + fmt(Math.abs(change))} ${t('kg', 'ק״ג')} ${Math.abs(change) >= 0.05 && goodDir ? '🎉' : ''}</div></div>
      <div class="bar" style="margin:14px 0 8px;height:10px;background:color-mix(in srgb, var(--on) 14%, transparent)"><i style="width:${frac * 100}%;background:var(--on)"></i></div>
      <div class="row between soft small bold"><span>${t('Start', 'התחלה')} ${fmt(p.startWeight)} ${t('kg', 'ק״ג')}</span><span>🎯 ${t('Goal', 'יעד')} ${fmt(p.goalWeight)} ${t('kg', 'ק״ג')}</span></div>
      <button class="btn dark" style="margin-top:14px" data-a="logWeight">${t('Log weight', 'תיעוד משקל')}</button></div>
    <div class="stats3"><div class="stat"><div>🧮</div><div class="over">BMI</div><div class="v">${fmt(b)}</div><div class="small bold" style="color:${b >= 18.5 && b < 25 ? 'var(--mint)' : 'var(--deep)'}">${bmiLabel(b)}</div></div>
      <div class="stat"><div>📏</div><div class="over">${t('Height', 'גובה')}</div><div class="v">${p.heightCm}</div><div class="muted small">${t('cm', 'ס״מ')}</div></div>
      <div class="stat"><div>🎯</div><div class="over">${t('To goal', 'עד היעד')}</div><div class="v">${fmt(toGoal)}</div><div class="muted small">${t('kg', 'ק״ג')}</div></div></div>
    <div class="card"><div class="over" style="margin-bottom:8px">${t('Trend', 'מגמה')}</div>${sorted.length < 2 ? `<div class="muted">${t('Log your weight a few times to see your trend line 📈', 'תעדו משקל כמה פעמים כדי לראות גרף 📈')}</div>` : chart(sorted, p.goalWeight)}</div>
    <h2>${t('History', 'היסטוריה')}</h2>
    ${[...sorted].reverse().map((w) => `<div class="card tight"><div class="row"><span class="grow muted">${esc(dfmt(w.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</span>
      <b>${fmt(w.kg)} ${t('kg', 'ק״ג')}</b><button class="iconbtn" data-a="delWeight" data-arg="${w.id}">🗑️</button></div></div>`).join('')}`;
}
function chart(data, goal) {
  const W = 320, H = 150, pad = 10;
  const vals = data.map((d) => d.kg).concat(goal);
  const mn = Math.min(...vals) - 1, mx = Math.max(...vals) + 1;
  const x = (i) => pad + (i * (W - 2 * pad)) / Math.max(1, data.length - 1);
  const y = (v) => pad + ((mx - v) * (H - 2 * pad)) / (mx - mn);
  const pts = data.map((d, i) => `${x(i)},${y(d.kg)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr">
    <line x1="${pad}" x2="${W - pad}" y1="${y(goal)}" y2="${y(goal)}" stroke="var(--mint)" stroke-dasharray="5 5" stroke-width="1.5"/>
    <polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${data.map((d, i) => `<circle cx="${x(i)}" cy="${y(d.kg)}" r="4" fill="var(--accent)"/>`).join('')}</svg>`;
}
function renderPhotos() {
  const ph = [...D.photos].sort((a, b) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1));
  const tag = (p) => `${esc(dfmt(p.date, { day: 'numeric', month: 'short' }))}${p.weightKg ? ` · ${fmt(p.weightKg)} ${t('kg', 'ק״ג')}` : ''}`;
  let ba = '';
  if (ph.length >= 2) {
    const a = ph[0], b = ph[ph.length - 1];
    const ch = a.weightKg && b.weightKg ? b.weightKg - a.weightKg : null;
    ba = `<div class="card"><div class="row between" style="margin-bottom:10px"><h3>${t('Before & after ✨', 'לפני ואחרי ✨')}</h3>${ch != null ? `<b class="accent">${ch > 0 ? '+' : ch < 0 ? '−' : ''}${fmt(Math.abs(ch))} ${t('kg', 'ק״ג')}</b>` : ''}</div>
      <div class="ba">${[a, b].map((p) => `<div class="ph" data-a="viewPhoto" data-arg="${p.id}"><img data-img="${p.imageId}"><div class="tag">${tag(p)}</div></div>`).join('')}</div></div>`;
  }
  return `<div class="card"><h3>📸 ${t('Progress photos', 'תמונות התקדמות')}</h3><div class="muted small" style="margin:4px 0 12px">${t('Same spot, same light, every week or two. You can add your weight to each photo.', 'אותו מקום, אותה תאורה, כל שבוע-שבועיים. אפשר להוסיף משקל לכל תמונה.')}</div>
      <div class="row"><button class="btn" data-a="photoCamera">📷 ${t('Camera', 'מצלמה')}</button><button class="btn ghost" data-a="photoGallery">🖼️ ${t('Gallery', 'גלריה')}</button></div></div>
    ${ba}
    ${ph.length ? `<div class="grid3">${[...ph].reverse().map((p) => `<div class="ph" data-a="viewPhoto" data-arg="${p.id}"><img data-img="${p.imageId}"><div class="tag">${tag(p)}</div></div>`).join('')}</div>`
    : `<div class="card center muted">${t('No photos yet — your future self will thank you 💛', 'עוד אין תמונות — העצמי העתידי שלך יודה לך 💛')}</div>`}`;
}
function renderViewer() {
  const p = D.photos.find((x) => x.id === U.viewer); if (!p) return '';
  return `<div class="scrim mid" data-a="closeViewer"><div class="dialog viewer" data-stop><img data-img="${p.imageId}">
    <div class="row between" style="margin-top:12px"><div><b>${esc(dfmt(p.date, { day: 'numeric', month: 'long', year: 'numeric' }))}</b>${p.weightKg ? `<div class="muted small">⚖️ ${fmt(p.weightKg)} ${t('kg', 'ק״ג')}</div>` : ''}</div>
    <div class="row"><button class="pill" data-a="photoWeight" data-arg="${p.id}">⚖️</button><button class="pill" data-a="delPhoto" data-arg="${p.id}">🗑️</button><button class="pill on" data-a="closeViewer">${t('Close', 'סגירה')}</button></div></div></div></div>`;
}

// ============================ SETTINGS ============================
function renderSettings() {
  const p = D.profile, s = D.settings;
  const title = (e, x) => `<div class="row" style="margin-bottom:10px"><span style="font-size:18px">${e}</span><h2>${x}</h2></div>`;
  const jump = (id, l) => `<button class="pill" data-a="jump" data-arg="${id}">${l}</button>`;
  return `<div class="screen"><h1>${t('Settings', 'הגדרות')} ⚙️</h1>
    <div class="pills" role="navigation" aria-label="${t('Jump to', 'קפיצה אל')}">${jump('set-me', t('😎 Profile', '😎 פרופיל'))}${jump('set-look', t('🎨 Look', '🎨 מראה'))}${jump('set-goals', t('🎯 Targets', '🎯 יעדים'))}${jump('set-prod', t('🏷️ Products', '🏷️ מוצרים'))}${jump('set-backup', t('💾 Backup', '💾 גיבוי'))}</div>
    ${accountCard()}
    ${notifCard()}
    <div class="sun" id="set-me" style="padding:18px"><div class="row" style="gap:14px"><div class="emoji lg" style="background:color-mix(in srgb, var(--on) 10%, transparent)">😎</div>
      <div class="grow"><h2>${esc(p.name)}</h2><div class="soft small">${p.sex === 'male' ? t('Male', 'זכר') : t('Female', 'נקבה')} · ${p.age} · ${p.heightCm} ${t('cm', 'ס״מ')} · ${actLabels()[p.activity][0]}</div>
      <div class="soft small">${t('Goal', 'יעד')} ${fmt(p.goalWeight)} ${t('kg', 'ק״ג')}</div></div></div>
      <button class="btn dark sm" style="margin-top:12px" data-a="editProfile">✏️ ${t('Edit profile & recalculate', 'עריכת פרופיל וחישוב מחדש')}</button></div>

    <div class="card" id="set-look">${title('🎨', t('Color theme', 'ערכת צבעים'))}<div class="muted small" style="margin:-4px 0 12px">${t('Pick the look you like — it changes the whole app.', 'בחרו את המראה שאתם אוהבים — זה משנה את כל האפליקציה.')}</div>
      <div class="row" style="margin-bottom:12px;flex-wrap:wrap">${[['auto', t('📱 Like my phone', '📱 לפי הטלפון')], ['light', t('☀️ Light', '☀️ בהיר')], ['dark', t('🌙 Dark', '🌙 כהה')]].map(([m, l]) => pill(l, (s.mode || 'auto') === m, 'mode', m)).join('')}</div>
      <div class="themes">${THEMES.map((th) => { const on = s.theme === th.id; return `<button class="sw" data-a="theme" data-arg="${th.id}" style="background:${th.bg};border-color:${on ? th.accent : th.line};border-width:${on ? 2.5 : 1}px">
        <div class="g" style="background:linear-gradient(135deg,${th.light},${th.accent},${th.deep});color:${th.bg}">${on ? '✓' : th.emoji}</div><div class="c" style="background:${th.card2}"></div>
        <div class="n" style="color:${on ? th.accent : th.text}">${he ? th.he : th.en}</div></button>`; }).join('')}</div></div>

    <div class="card">${title('🌍', t('Language', 'שפה'))}<div class="row">${chip('English', '', !he, 'lang', 'en')}${chip('עברית', '', he, 'lang', 'he')}</div></div>

    <div class="card" id="set-goals">${title('🎯', t('Daily targets', 'יעדים יומיים'))}
      <div class="col">${field(t('Calories', 'קלוריות'), '', p.calorieGoal, { id: 'tg-kcal', type: 'int', unit: t('kcal', 'קק״ל') })}
      <div class="row">${field(t('Protein', 'חלבון'), '', p.proteinG, { id: 'tg-p', type: 'int', unit: 'g' })}${field(t('Carbs', 'פחמימות'), '', p.carbsG, { id: 'tg-c', type: 'int', unit: 'g' })}${field(t('Fat', 'שומן'), '', p.fatG, { id: 'tg-f', type: 'int', unit: 'g' })}</div>
      <button class="btn" data-a="saveTargets">${t('Save targets', 'שמירת יעדים')}</button></div></div>

    <div class="card">${title('🤖', t('AI food scanner', 'סורק אוכל AI'))}
      <div class="muted small">${t('✨ Kalo AI is built in — free, nothing to set up. It has a shared daily limit; if it runs out, try again later. Photos are processed by Google Gemini and, on the free tier, may be used by Google to improve its products.', '✨ Kalo AI מובנה באפליקציה — חינמי, בלי שום הגדרה. יש מכסה יומית משותפת; אם היא נגמרת, נסו שוב מאוחר יותר. התמונות מעובדות ב-Google Gemini, ובמסלול החינמי גוגל עשויה להשתמש בהן לשיפור המוצרים שלה.')}</div></div>

    <div class="card" id="set-prod">${title('🏷️', t('My products', 'המוצרים שלי'))}
      <div class="muted small" style="margin-bottom:12px">${t('Barcodes are looked up in Open Food Facts (Israel, then worldwide) and the USDA database of US products. Products it doesn’t know can be added here once — then every scan recognizes them.', 'ברקודים נבדקים ב-Open Food Facts (ישראל ואז כל העולם) ובמאגר USDA של מוצרים מארה״ב. מוצר שלא מוכר שם אפשר להוסיף כאן פעם אחת — ומאז כל סריקה תזהה אותו.')}</div>
      <button class="btn" data-a="scanProduct">${t('Add a product by barcode', 'הוספת מוצר לפי ברקוד')}</button>
      ${[...D.products].sort((a, b) => a.name.localeCompare(b.name)).map((pr) => `<div class="row" style="margin-top:10px"><div class="grow"><div class="bold ellipsis">${esc(pr.name)}</div>
        <div class="muted tiny">${Math.round(pr.calories)} ${t('kcal / 100 g', 'קק״ל / 100 ג׳')} · ${esc(pr.barcode)}</div></div><button class="iconbtn" data-a="delProduct" data-arg="${esc(pr.barcode)}" aria-label="${t('Delete', 'מחיקה')} ${esc(pr.name)}">🗑️</button></div>`).join('')}</div>

    <div class="card" id="set-backup">${title('💾', t('Backup', 'גיבוי'))}
      <div class="muted small" style="margin-bottom:12px">${t('Your data lives only on this device. Save a backup file now and then (e.g. to iCloud Drive) so you never lose it.', 'הנתונים נשמרים רק במכשיר הזה. שמרו קובץ גיבוי מדי פעם (למשל ב-iCloud Drive) כדי לא לאבד אותם.')}</div>
      <div class="row"><button class="btn" data-a="exportData">⬇️ ${t('Save backup', 'שמירת גיבוי')}</button><button class="btn ghost" data-a="importData">⬆️ ${t('Restore', 'שחזור')}</button></div></div>

    <div class="row" style="gap:18px;padding:10px 0"><a class="link muted small" href="terms.html" target="_blank" rel="noopener">${t('Terms of use', 'תנאי שימוש')}</a><a class="link muted small" href="privacy.html" target="_blank" rel="noopener">${t('Privacy policy', 'מדיניות פרטיות')}</a></div>
    <div class="muted tiny" style="margin-bottom:6px">${t('Not medical advice. Food data:', 'לא ייעוץ רפואי. נתוני מזון:')} <a class="link" href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> (ODbL) · USDA FoodData Central</div>
    <div class="row between" style="padding:6px 0"><span class="small">🐾 ${t('Pet tab', 'לשונית החיה')}</span>${pill(petOn() ? t('On', 'פועל') : t('Off', 'כבוי'), petOn(), 'petTabToggle', '')}</div>
    <button class="link danger" style="padding:10px 0" data-a="resetAll">${t('Reset all data', 'איפוס כל הנתונים')}</button>
    <div class="muted tiny center">Kalo web · v58</div>
  </div>`;
}

// ============================ ONBOARDING ============================
const obNew = () => ({ step: 0, name: '', sex: 'male', age: '', height: '', weight: '', goalWeight: '', activity: 1, goal: 'lose', rate: '0.5' });
function renderOnboarding() {
  const o = U.ob || (U.ob = obNew());
  const N = D.profile ? 6 : 7, shown = D.profile && o.step === 7 ? 6 : o.step;
  const prog = `<div class="prog">${Array.from({ length: N }, (_, i) => `<i class="${i <= shown - 1 ? 'on' : ''}"></i>`).join('')}</div>`;
  const head = (e, x, sub) => `<div style="font-size:44px">${e}</div><h1>${x}</h1>${sub ? `<div class="muted">${sub}</div>` : ''}`;
  let body = '', next = t('Next', 'הבא'), nextCls = 'btn', back = o.step > 0 || D.profile;
  switch (o.step) {
    case 0:
      body = `<div class="hero">🍋</div><h1 class="center" style="font-size:38px">Kalo</h1>
        <div class="muted center">${t('Your happy little calorie coach', 'מאמן הקלוריות השמח שלך')}</div>
        <div class="row" style="justify-content:center">${pill('English', !he, 'lang', 'en')}${pill('עברית', he, 'lang', 'he')}</div>
        <div class="card col">${[['📸', t('Snap a meal, AI counts the calories', 'צלמו ארוחה, ה-AI סופר קלוריות')], ['🏷️', t('Scan Israeli barcodes', 'סריקת ברקודים ישראליים')], ['⚖️', t('Track weight & progress photos', 'מעקב משקל ותמונות התקדמות')], ['🏋️', t('Log your workouts', 'תיעוד אימונים')]]
          .map(([e, x]) => `<div class="feat"><div class="emoji">${e}</div><b>${x}</b></div>`).join('')}</div>`;
      next = t("Let's go 🚀", 'יאללה 🚀'); back = !!D.profile;
      if (!D.profile && !CLOUD.user) { // sign up with Google (an existing account just signs in and gets its data back)
        body += `<button class="btn" data-a="signIn">${GOOGLE_G} ${t('Continue with Google', 'המשך עם Google')}</button>
          <div class="muted tiny center" style="margin-top:-6px">${t('New here or already have an account — both work. Your data is backed up.', 'חדשים או כבר עם חשבון — שניהם עובדים. הנתונים שלכם מגובים.')}</div>`;
        next = t('Continue without an account', 'המשך בלי חשבון'); nextCls = 'btn ghost';
      } else if (!D.profile) body += `<div class="muted small center">✅ ${t('Signed in as', 'מחובר/ת בתור')} ${esc(CLOUD.user.email || '')}</div>`;
      break;
    case 1: body = head('👋', t("What's your name?", 'איך קוראים לך?')) + field('', 'ob.name', o.name, { type: 'text', ph: t('Name', 'שם') }); break;
    case 2: body = head('🙂', t('A bit about you', 'קצת עליך'), t('Used to calculate your calories', 'משמש לחישוב הקלוריות'))
      + `<div class="row">${chip(t('Male', 'זכר'), '', o.sex === 'male', 'obSex', 'male')}${chip(t('Female', 'נקבה'), '', o.sex === 'female', 'obSex', 'female')}</div>`
      + field(t('Age', 'גיל'), 'ob.age', o.age, { type: 'int', unit: t('years', 'שנים') }); break;
    case 3: body = head('📏', t('Height & weight', 'גובה ומשקל'))
      + field(t('Height', 'גובה'), 'ob.height', o.height, { type: 'int', unit: t('cm', 'ס״מ') }) + field(t('Current weight', 'משקל נוכחי'), 'ob.weight', o.weight, { unit: t('kg', 'ק״ג') }); break;
    case 4: body = head('🎯', t("What's your goal?", 'מה המטרה?'))
      + `<div class="col">${chip(t('Lose weight', 'לרדת במשקל'), t('You choose the pace', 'אתם בוחרים את הקצב'), o.goal === 'lose', 'obGoal', 'lose')}${chip(t('Stay the same', 'לשמור על המשקל'), '', o.goal === 'maintain', 'obGoal', 'maintain')}${chip(t('Build muscle', 'לעלות במסה'), t('Lean surplus — you choose the pace', 'עודף מתון — אתם בוחרים את הקצב'), o.goal === 'gain', 'obGoal', 'gain')}</div>`
      + (o.goal === 'maintain' ? '' : `<div class="over">${t('How fast? (kg per week)', 'באיזה קצב? (ק״ג בשבוע)')}</div>
        <div class="pills">${['0.25', '0.3', '0.5', '0.75', '1'].map((r) => pill(r, num(o.rate) === num(r), 'obRate', r)).join('')}</div>
        ${field(t('Exact pace', 'קצב מדויק'), 'ob.rate', o.rate, { unit: t('kg / week', 'ק״ג / שבוע'), live: 'rate', id: 'ob-rate' })}
        <div id="rate-hint" class="muted small">${rateHint()}</div>`)
      + field(t('Goal weight', 'משקל יעד'), 'ob.goalWeight', o.goalWeight, { unit: t('kg', 'ק״ג') }); break;
    case 5: body = head('🏃', t('How active are you?', 'כמה את/ה פעיל/ה?'))
      + `<div class="col">${actLabels().map(([a, b], i) => chip(a, b, o.activity === i, 'obAct', i)).join('')}</div>`; if (D.profile) next = t('See my plan ✨', 'לתוכנית שלי ✨'); break;
    case 6: body = head('🐾', t('Want a pet buddy?', 'רוצים חיית מחמד?'), t('Optional — a 3D pet that lives on how well you keep up. It gets its own tab; your home screen stays the same.', 'לא חובה — חיה בתלת-ממד שחיה לפי ההקפדה שלך. היא מקבלת לשונית משלה, והמסך הראשי נשאר כמו שהוא.'))
      + `<div class="col">${chip(t('Yes, I want a pet 🐶', 'כן, אני רוצה חיה 🐶'), t('Earn coins every day, dress it up, climb the leaderboard', 'מרוויחים מטבעות כל יום, מלבישים ומטפסים בטבלה'), o.pet === true, 'obPet', 'yes')}${chip(t('No thanks', 'לא תודה'), t('Just the calorie tracking', 'רק מעקב קלוריות'), o.pet === false, 'obPet', 'no')}</div>`; break;
    case 7: {
      const tg = targets(o.sex, num(o.weight), num(o.height), num(o.age), o.activity, o.goal, num(o.rate));
      const diff = Math.abs(num(o.weight) - num(o.goalWeight)), weeks = Math.max(1, Math.ceil(diff / num(o.rate, 0.5)));
      const st = (e, l, v) => `<div class="stat"><div>${e}</div><div class="over">${l}</div><div class="v" style="font-size:22px">${v}</div></div>`;
      body = head('🎉', t(`Your plan, ${o.name}`, `התוכנית שלך, ${o.name}`), t('You can change these any time in Settings.', 'אפשר לשנות בכל זמן בהגדרות.'))
        + `<div class="sun center"><div class="over">${t('Daily calories', 'קלוריות ביום')}</div><div class="big">${grouped(tg.calorieGoal)}</div></div>
        <div class="stats3">${st('🥩', t('Protein', 'חלבון'), tg.proteinG + 'g')}${st('🍞', t('Carbs', 'פחמ׳'), tg.carbsG + 'g')}${st('🥑', t('Fat', 'שומן'), tg.fatG + 'g')}</div>
        ${o.goal !== 'maintain' && diff > 0 ? `<div class="muted">${t(`${o.goal === 'lose' ? 'Losing' : 'Gaining'} ${fmt(num(o.rate), 2)} kg a week, you could reach ${fmt(num(o.goalWeight))} kg in about ${weeks} weeks. You've got this! 💛`, `${o.goal === 'lose' ? 'בירידה' : 'בעלייה'} של ${fmt(num(o.rate), 2)} ק״ג בשבוע, אפשר להגיע ל-${fmt(num(o.goalWeight))} ק״ג בתוך כ-${weeks} שבועות. את/ה בדרך הנכונה! 💛`)}</div>` : ''}`;
      body += `<div class="muted tiny" style="margin-top:14px;line-height:1.6">⚕️ ${t('These numbers come from general formulas — they are not medical advice. Pregnant, under 18, a medical condition or a history of eating disorders? Check with a doctor or dietitian first.', 'המספרים מחושבים בנוסחאות כלליות ואינם ייעוץ רפואי. בהיריון, מתחת לגיל 18, עם מצב רפואי או היסטוריה של הפרעות אכילה? כדאי להתייעץ קודם עם רופא או דיאטנית.')}<br>
        ${t('By continuing you agree to the', 'בהמשך אתם מסכימים ל')}<a class="link" href="terms.html" target="_blank" rel="noopener">${t('Terms of use', 'תנאי השימוש')}</a> ${t('and the', 'ול')}<a class="link" href="privacy.html" target="_blank" rel="noopener">${t('Privacy policy', 'מדיניות הפרטיות')}</a>.</div>`;
      next = t('Start tracking 💪', 'מתחילים לעקוב 💪'); break;
    }
  }
  return `<div class="ob">${o.step > 0 ? prog : ''}<div class="body">${body}</div>
    <div class="row">${back ? `<button class="btn ghost" style="width:auto;padding:16px 22px" data-a="obBack">←</button>` : ''}<button class="${nextCls}" data-a="obNext">${next}</button></div></div>`;
}

// ============================ images ============================
function readFile(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }
async function compress(fileOrUrl, maxSide = 1280, q = 0.85) {
  const src = typeof fileOrUrl === 'string' ? fileOrUrl : await readFile(fileOrUrl);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(t('Could not read image', 'לא ניתן לקרוא את התמונה'))); i.src = src; });
  const sc = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}
let pickHandler = null;
function pickImage(camera, fn) { pickHandler = fn; const el = $(camera ? '#pick-camera' : '#pick-gallery'); el.value = ''; el.click(); }
['#pick-camera', '#pick-gallery'].forEach((s) => $(s).addEventListener('change', (e) => { const f = e.target.files?.[0]; if (f && pickHandler) pickHandler(f); }));

// ============================ AI ============================
const SYSTEM = `You are a precise nutrition analyst inside a calorie-tracking app used in Israel.
You receive one photo. Reply with ONLY a JSON object, no markdown, no extra text.
Food names in English (you may add the Hebrew name in parentheses for Israeli products/dishes).
Be realistic about portion sizes using plates, cutlery, hands and packaging for scale.
Israeli foods (hummus, shakshuka, schnitzel, pita, sabich, burekas, Bamba, Bissli, cottage, labane, etc.) are common.`;
const MEAL_PROMPT = `Estimate the nutrition of everything edible in this photo, carefully:
1. List every separate component (e.g. rice, chicken breast, salad, tahini, bread slice, drink) — don't merge different foods.
2. Estimate each one's weight in grams from visual scale: a dinner plate is ~26 cm, a fork ~19 cm, a pita ~16 cm, a can 330 ml. Count pieces (eggs, slices, schnitzels) one by one.
3. Include what's easy to miss: cooking oil, butter, dressings, sauces, tahini, sugar in drinks. Fried and restaurant food carries more fat than home-style.
4. Use standard nutrition values for each component (USDA / Israeli food tables) and add them up. Calories must roughly equal 4×protein + 4×carbs + 9×fat.
5. Don't underestimate: when unsure between two sizes, pick the typical real-life portion.
Return JSON exactly in this shape:
{"name": "short meal name", "items": ["item - est. grams - kcal", ...], "total_g": number, "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number, "confidence": "low|medium|high", "notes": "one short sentence"}
Values are for the whole portion shown. If there is no food in the photo, return {"error": "no food"}.`;
const LABEL_PROMPT = `This is a product's nutrition label or packaging (often in Hebrew: אנרגיה = energy, חלבונים = protein, פחמימות = carbohydrates, שומנים = fat, ל-100 גרם = per 100 g).
Read the values PER 100 g (or per 100 ml). Return JSON exactly in this shape:
{"name": "product name", "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number, "serving_g": number or null, "confidence": "low|medium|high", "notes": "one short sentence"}
If no label is readable, estimate from the visible product and set confidence to "low".`;
const nameLang = () => (he ? ' Write the name, items and notes in Hebrew (numbers stay as digits).' : '');

async function analyzeImage(dataUrl, label, hint = '') {
  const b64 = dataUrl.split(',')[1];
  const fix = hint ? `IMPORTANT — the user who ate this meal corrected you: ${JSON.stringify(hint.slice(0, 300))}
Apply it exactly: leave out anything they say they didn't eat or that isn't there, use the amounts and ingredients they give, add what they say is missing. Their words beat what the photo seems to show.\n\n` : '';
  const prompt = fix + (label ? LABEL_PROMPT : MEAL_PROMPT) + nameLang();
  let text;
  try {
    text = await kaloAI(b64, prompt);
  } catch (e) {
    if (e instanceof TypeError) throw new Error(t('No internet connection — the AI scan needs internet.', 'אין חיבור לאינטרנט — סריקת AI צריכה אינטרנט.'));
    throw e;
  }
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  if (s < 0 || e <= s) throw new Error(t("Couldn't read the AI response. Try again.", 'לא הצלחנו לקרוא את תשובת ה-AI. נסו שוב.'));
  const j = JSON.parse(text.slice(s, e + 1));
  if (j.error) throw new Error(t('No food detected in that photo.', 'לא זוהה אוכל בתמונה.'));
  return {
    name: j.name || (label ? '' : t('Meal', 'ארוחה')), calories: num(j.calories), protein: num(j.protein_g), carbs: num(j.carbs_g), fat: num(j.fat_g),
    per100g: label, grams: label ? (num(j.serving_g) > 0 ? num(j.serving_g) : 100) : (num(j.total_g) || (Array.isArray(j.items) ? j.items.reduce((a, i) => a + num((String(i).match(/(\d+(?:\.\d+)?)\s*(?:g|gr|גרם|ג׳)\b/) || [])[1]), 0) : 0) || ''), items: Array.isArray(j.items) ? j.items : [], confidence: j.confidence, notes: j.notes, source: label ? 'label' : 'ai',
  };
}
// ---- Kalo AI: Gemini through Kalo's own Firebase project (Firebase AI Logic) — no key needed from users ----
// App Check (reCAPTCHA Enterprise) proves requests come from Kalo itself, so nobody else can use up the quota.
const RECAPTCHA_KEY = '6Ld920AuAAAAAK1CjiwN9RDCTmfHPkcEQ7xi3ttW';
let kaloModel = null;
async function kaloAIModel() {
  if (kaloModel) return kaloModel;
  await fbInit();
  const [ac, ai] = await Promise.all(['app-check', 'ai'].map((n) => import(`https://www.gstatic.com/firebasejs/${FB_V}/firebase-${n}.js`)));
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true; // local testing only
  ac.initializeAppCheck(fb.app, { provider: new ac.ReCaptchaEnterpriseProvider(RECAPTCHA_KEY), isTokenAutoRefreshEnabled: true });
  const a = ai.getAI(fb.app, { backend: new ai.GoogleAIBackend() });
  // JSON out, and low temperature: the same photo should give (almost) the same numbers
  kaloModel = (m) => ai.getGenerativeModel(a, { model: m, generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } });
  return kaloModel;
}
async function kaloAI(b64, prompt, sys = SYSTEM) {
  const model = await kaloAIModel();
  let last = null;
  for (const m of ['gemini-3.8-flash', 'gemini-3.5-flash-lite']) { // photos: Flash is much better at portions; Flash-Lite (its own daily allowance) if Flash is used up
    try {
      const r = await Promise.race([model(m).generateContent([{ inlineData: { mimeType: 'image/jpeg', data: b64 } }, sys + '\n\n' + prompt]), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 60000))]);
      return r.response.text();
    } catch (e) { last = e; if (!/429|quota|exhausted|404|not found/i.test(String(e?.message))) break; }
  }
  const msg = String(last?.message || '');
  if (!navigator.onLine) throw new TypeError('offline');
  if (/app ?check|appCheck/i.test(msg)) throw new Error(t("Kalo AI couldn't verify this phone right now. Close Kalo completely, open it again and retry.", 'Kalo AI לא הצליח לאמת את הטלפון כרגע. סגרו את Kalo לגמרי, פתחו שוב ונסו שוב.'));
  if (/429|quota|exhausted/i.test(msg)) throw new Error(t("Kalo AI reached today's free limit. Try again later, or add the food by search or barcode.", 'Kalo AI הגיע למכסה החינמית של היום. נסו שוב מאוחר יותר, או הוסיפו את האוכל בחיפוש או בברקוד.'));
  throw new Error(t('AI error: ', 'שגיאת AI: ') + msg);
}
// ---- a new barcode product gets a sanity check before it's saved (and shared with everyone) ----
// first a quick maths check here, then Gemini reads it like a nutritionist. Returns { ok, reason } — ok is null if it couldn't be checked.
async function checkProduct(r) {
  const per100 = r.per100g !== false, grams = num(r.grams, 100);
  const k = num(r.calories), pr = num(r.protein), cb = num(r.carbs), ft = num(r.fat), fromMacros = 4 * pr + 4 * cb + 9 * ft;
  const g100 = per100 ? 1 : 100 / grams; // compare everything per 100 g
  if ((pr + cb + ft) * g100 > 101) return { ok: false, reason: t('Protein, carbs and fat add up to more than 100 g in 100 g of food — that can’t be.', 'חלבון, פחמימות ושומן ביחד יוצאים יותר מ-100 ג׳ ב-100 ג׳ מוצר — זה לא אפשרי.') };
  if (k * g100 > 900) return { ok: false, reason: t('More than 900 calories per 100 g isn’t possible for food — even pure oil is about 884.', 'יותר מ-900 קלוריות ל-100 ג׳ זה לא אפשרי במזון — אפילו שמן טהור הוא בערך 884.') };
  if (Math.abs(k - fromMacros) > Math.max(80 / g100, 0.4 * Math.max(k, fromMacros)))
    return { ok: false, reason: t(`The calories (${Math.round(k)}) don’t match the protein, carbs and fat, which come to about ${Math.round(fromMacros)} calories.`, `הקלוריות (${Math.round(k)}) לא מתאימות לחלבון, הפחמימות והשומן, שיוצאים בערך ${Math.round(fromMacros)} קלוריות.`) };
  const prompt = `You check food products that app users add to a shared barcode database. Decide if this entry is plausible as a real food or drink product with realistic nutrition values.
Reject it if: it is not something people eat or drink (e.g. cigarettes, cleaning products, cosmetics), the name is gibberish, a joke or offensive, or the values are clearly wrong for that kind of product. Accept normal products even if the values are slightly off or the brand is unknown.
Product name: ${JSON.stringify(String(r.name).trim())}
Barcode: ${r.barcode}
Nutrition ${per100 ? 'per 100 g' : `for the whole ${grams} g`}: ${k} kcal, protein ${pr} g, carbs ${cb} g, fat ${ft} g. Serving size: ${grams} g.
Answer with JSON only: {"ok": true or false, "reason_en": "one short sentence for the user, only if not ok", "reason_he": "the same sentence in Hebrew"}`;
  try {
    const model = await kaloAIModel();
    for (const m of ['gemini-3.5-flash-lite', 'gemini-3.8-flash']) {
      try {
        const res = await Promise.race([model(m).generateContent(prompt), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 20000))]);
        const j = JSON.parse(res.response.text().match(/\{[\s\S]*\}/)[0]);
        return j.ok === false ? { ok: false, reason: (he ? j.reason_he : j.reason_en) || t('This doesn’t look like a real product.', 'זה לא נראה כמו מוצר אמיתי.') } : { ok: true };
      } catch (e) { if (!/429|quota|exhausted|404|not found/i.test(String(e?.message))) break; }
    }
  } catch (e) { console.error(e); }
  return { ok: null };
}
let AI_PHOTO = null; // the last meal photo, kept in memory so "fix it" can ask again with the user's words
async function aiRedo() {
  const r = U.review, hint = String(r?.hint || '').trim();
  if (!AI_PHOTO || !hint) { toast(t('Write what to fix first ✏️', 'כתבו קודם מה לתקן ✏️')); return; }
  try {
    busy(t('Recalculating… 🍽️', 'מחשב מחדש… 🍽️'), AI_PHOTO);
    const draft = await analyzeImage(AI_PHOTO, false, hint);
    U.review = { ...r, ...draft, hint: '', preview: r.preview, keepImage: r.keepImage };
    U.busy = null; render(); toast(t('Updated ✨', 'עודכן ✨'));
  } catch (e) { U.busy = null; alertBox(e.message || t('Something went wrong', 'משהו השתבש')); }
}
function startAiScan(camera, label, barcode = null, productOnly = false) {
  pickImage(camera, async (file) => {
    try {
      busy(t('Getting the photo ready…', 'מכין את התמונה…'));
      const big = await compress(file, 1280);
      busy(label ? t('Reading the label… 🔎', 'קורא את התווית… 🔎') : t('Analyzing your meal… 🍽️', 'מנתח את הארוחה… 🍽️'), big);
      const draft = await analyzeImage(big, label);
      const preview = await compress(big, 480, 0.8);
      U.review = { ...draft, preview: label ? null : preview, keepImage: !label, barcode, productOnly, saveProduct: !!barcode };
      AI_PHOTO = label ? null : big;
      U.busy = null; render(); LIVE.review();
    } catch (e) { U.busy = null; alertBox(e.message || t('Something went wrong', 'משהו השתבש')); }
  });
}

// ============================ barcodes ============================
// Same barcode in its other common forms: UPC-A (12 digits) ⇄ EAN-13 (leading 0).
function barcodeVariants(code) {
  const v = [code];
  if (code.length === 12) v.push('0' + code);
  if (code.length === 13 && code[0] === '0') v.push(code.slice(1));
  if (code.length === 8 || code.length === 14) v.push(code.replace(/^0+/, '').padStart(13, '0'));
  return [...new Set(v)];
}
// ---------- shared products (Firebase Firestore): a barcode one user adds is found by everyone ----------
const FB = { projectId: 'kalo-bbfc7', apiKey: '' };
const fbUrl = (code) => `https://firestore.googleapis.com/v1/projects/${FB.projectId}/databases/(default)/documents/products/${code}${FB.apiKey ? `?key=${FB.apiKey}` : ''}`;
const fbNum = (f) => (f ? num(f.doubleValue ?? f.integerValue) : 0);
async function lookupShared(code) {
  if (!FB.projectId) return null;
  try {
    const r = await fetch(fbUrl(code));
    if (!r.ok) return null;
    const f = (await r.json()).fields || {};
    if (!f.name?.stringValue) return null;
    return {
      name: f.name.stringValue, calories: fbNum(f.calories), protein: fbNum(f.protein), carbs: fbNum(f.carbs), fat: fbNum(f.fat),
      per100g: true, grams: fbNum(f.servingG) || 100, notes: t('Added by a Kalo user', 'נוסף על ידי משתמש Kalo'), source: 'barcode', barcode: code,
    };
  } catch { return null; }
}
async function shareProduct(p) {
  if (!FB.projectId || !/^\d{8,14}$/.test(p.barcode)) return;
  const n = (v, max) => Math.min(max, Math.max(0, num(v)));
  const body = { fields: {
    name: { stringValue: String(p.name).trim().slice(0, 80) }, calories: { doubleValue: n(p.calories, 900) }, protein: { doubleValue: n(p.protein, 100) },
    carbs: { doubleValue: n(p.carbs, 100) }, fat: { doubleValue: n(p.fat, 100) }, servingG: { doubleValue: Math.min(2000, num(p.servingG) > 0 ? num(p.servingG) : 100) },
  } };
  try { await fetch(fbUrl(p.barcode), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch {}
}
// Sources, in order: Kalo users (shared) → Open Food Facts Israel → Open Food Facts worldwide → USDA FoodData Central (US branded foods).
async function lookupBarcode(code) {
  const shared = await lookupShared(code); if (shared) return shared;
  for (const c of barcodeVariants(code)) { const r = await lookupOFF(c, code); if (r) return r; }
  return lookupUSDA(code);
}
async function lookupUSDA(code) {
  try {
    const gtin = code.replace(/^0+/, '').padStart(14, '0');
    const r = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?query=${gtin}&dataType=Branded&pageSize=3&api_key=DEMO_KEY`);
    if (!r.ok) return null;
    const j = await r.json();
    const f = (j.foods || []).find((x) => (x.gtinUpc || '').replace(/^0+/, '') === gtin.replace(/^0+/, ''));
    if (!f) return null;
    const val = (no) => { const n = (f.foodNutrients || []).find((x) => x.nutrientNumber === no); return n ? n.value : null; };
    const kcal = val('208');
    if (kcal == null) return null;
    const title = (f.description || '').toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());
    const brand = f.brandName || f.brandOwner || '';
    const g = String(f.servingSizeUnit || '').toUpperCase().startsWith('G') || String(f.servingSizeUnit || '').toUpperCase() === 'ML' ? num(f.servingSize) : 0;
    return {
      name: brand && !title.toLowerCase().includes(brand.toLowerCase()) ? `${title} · ${brand}` : title, calories: num(kcal), protein: num(val('203')), carbs: num(val('205')), fat: num(val('204')),
      per100g: true, grams: g > 0 ? g : 100, notes: t('From USDA (US products)', 'ממאגר USDA (מוצרים מארה״ב)'), source: 'barcode', barcode: code,
    };
  } catch { return null; }
}
async function lookupOFF(code, original) {
  const fields = 'product_name,product_name_he,product_name_en,brands,nutriments,serving_quantity,serving_size';
  for (const host of ['il', 'world']) {
    try {
      const r = await fetch(`https://${host}.openfoodfacts.org/api/v2/product/${code}.json?fields=${fields}`);
      if (!r.ok) continue;
      const j = await r.json();
      if (j.status !== 1 || !j.product) continue;
      const p = j.product, n = p.nutriments || {};
      let kcal = n['energy-kcal_100g'];
      if (kcal == null && n.energy_100g != null) kcal = n.energy_100g / 4.184;
      if (kcal == null) continue;
      const name = [p.product_name_he, p.product_name, p.product_name_en].find((x) => x && x.trim()) || t(`Product ${code}`, `מוצר ${code}`);
      const brand = (p.brands || '').split(',')[0].trim();
      return {
        name: brand && !name.includes(brand) ? `${name} · ${brand}` : name, calories: num(kcal), protein: num(n.proteins_100g), carbs: num(n.carbohydrates_100g), fat: num(n.fat_100g),
        per100g: true, grams: num(p.serving_quantity) > 0 ? num(p.serving_quantity) : 100, notes: p.serving_size ? t(`Serving: ${p.serving_size}`, `מנה: ${p.serving_size}`) : null, source: 'barcode', barcode: original,
      };
    } catch {}
  }
  return null;
}
let scanStop = null;
function renderScanner() {
  return `<div class="full" style="z-index:60"><div class="inner">
    <div class="topbar"><button class="back" data-a="closeScanner">←</button><h2 class="grow">${U.scanner.productOnly ? t('Scan a new product', 'סריקת מוצר חדש') : t('Scan barcode', 'סריקת ברקוד')}</h2></div>
    <div class="video-wrap" data-a="scanFocus"><video id="scan-video" playsinline muted autoplay></video><div class="frame"></div>
      <button id="scan-torch" class="iconbtn" data-a="scanTorch" style="display:none;position:absolute;top:12px;inset-inline-end:12px;background:rgba(0,0,0,.55);color:#fff;font-size:20px">🔦</button>
      <div class="tiny" style="position:absolute;bottom:10px;left:0;right:0;text-align:center;color:#fff;text-shadow:0 1px 3px #000">${t('Tap to focus', 'הקישו למיקוד')}</div></div>
    <div id="scan-msg" class="muted small center">${t('Point the camera at the barcode', 'כוונו את המצלמה לברקוד')}</div>
    <div class="over">${t('Or type the number', 'או הקלידו את המספר')}</div>
    <div class="row">${field('', '', '', { id: 'scan-code', type: 'int', ph: '7290000000000' })}<button class="btn sm" data-a="typedBarcode">${t('Go', 'חיפוש')}</button></div>
  </div></div>`;
}
function loadZXing() {
  if (window.ZXing) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
    s.onload = res; s.onerror = () => rej(new Error('lib')); document.head.appendChild(s);
  });
}
// ---- reading accuracy: only accept codes whose check digit is right, and only after the same code was read several times ----
function gtinOk(code) {
  if (!/^\d+$/.test(code) || ![8, 12, 13, 14].includes(code.length)) return false;
  const d = code.split('').map(Number), check = d.pop();
  const sum = d.reverse().reduce((a, x, i) => a + x * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}
function upcEtoA(e) { // 8-digit UPC-E → 12-digit UPC-A
  if (!/^[01]\d{7}$/.test(e)) return null;
  const [n, x1, x2, x3, x4, x5, x6, c] = e.split('');
  const body = x6 <= '2' ? `${x1}${x2}${x6}0000${x3}${x4}${x5}` : x6 === '3' ? `${x1}${x2}${x3}00000${x4}${x5}` : x6 === '4' ? `${x1}${x2}${x3}${x4}00000${x5}` : `${x1}${x2}${x3}${x4}${x5}0000${x6}`;
  return n + body + c;
}
const validCode = (code) => gtinOk(code) || (code.length === 8 && gtinOk(upcEtoA(code) || ''));
const SCAN = { track: null, caps: {}, torch: false };
// Many phones have several back cameras; browsers sometimes pick the ultra-wide one, which has no autofocus.
async function openBackCamera(cam) {
  // score a camera: flashlight +2, continuous autofocus +1 (Samsung's main back camera has both)
  const score = (tr) => { const c = tr.getCapabilities?.() || {}; return (c.torch ? 2 : 0) + (c.focusMode?.includes('continuous') ? 1 : 0); };
  let stream = await navigator.mediaDevices.getUserMedia(cam);
  try {
    let best = score(stream.getVideoTracks()[0]);
    if (best < 3 && stream.getVideoTracks()[0].getCapabilities) {
      const curId = stream.getVideoTracks()[0].getSettings?.().deviceId;
      const backs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput' && d.deviceId !== curId && /back|rear|environment|אחור/i.test(d.label));
      for (const d of backs) {
        stream.getTracks().forEach((tr) => tr.stop()); // phones can only open one camera at a time
        const s2 = await navigator.mediaDevices.getUserMedia({ ...cam, video: { ...cam.video, facingMode: undefined, deviceId: { exact: d.deviceId } } }).catch(() => null);
        if (!s2) { stream = await navigator.mediaDevices.getUserMedia(cam); continue; }
        const sc = score(s2.getVideoTracks()[0]);
        if (sc > best) { best = sc; stream = s2; if (sc >= 3) break; }
        else { s2.getTracks().forEach((tr) => tr.stop()); stream = await navigator.mediaDevices.getUserMedia(cam); }
      }
    }
  } catch {}
  return stream;
}
// Sharpen along the bars and stretch contrast: helps a reader with a slightly blurry picture
function sharpenBars(src, k = 2, rad = 3) {
  const w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(src, 0, 0);
  const im = ctx.getImageData(0, 0, w, h), d = im.data, g = new Float32Array(w);
  for (let y = 0; y < h; y++) {
    let lo = 255, hi = 0;
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; g[x] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; if (g[x] < lo) lo = g[x]; if (g[x] > hi) hi = g[x]; }
    const span = Math.max(20, hi - lo);
    let s = 0, n = 0;
    for (let x = 0; x <= Math.min(rad, w - 1); x++) { s += g[x]; n++; }
    for (let x = 0; x < w; x++) {
      if (x - rad - 1 >= 0) { s -= g[x - rad - 1]; n--; }
      if (x > 0 && x + rad < w) { s += g[x + rad]; n++; }
      let v = g[x] + k * (g[x] - s / n); v = ((v - lo) / span) * 255;
      const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
  }
  ctx.putImageData(im, 0, 0); return c;
}
function makeVoter(need) {
  const hits = new Map();
  return (code) => {
    code = String(code || '').replace(/\D/g, '');
    if (!validCode(code)) return null;
    const n = (hits.get(code) || 0) + 1; hits.set(code, n);
    return n >= need ? code : null;
  };
}
async function openScanner(productOnly = false) {
  U.scanner = { productOnly }; U.sheet = null; render();
  const video = $('#scan-video'), msg = $('#scan-msg');
  let done = false;
  const onCode = (code) => { if (done) return; done = true; navigator.vibrate?.(60); closeScanner(); handleBarcode(code, productOnly); };
  const cam = { video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 }, advanced: [{ focusMode: 'continuous' }] }, audio: false };
  try {
    const native = 'BarcodeDetector' in window ? new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }) : null;
    // ZXing is a second, independent reader: it often gets codes the phone's own reader misses (blur, glare)
    let zx = null;
    const zxReady = loadZXing().then(() => {
      const Z = window.ZXing, hints = new Map();
      hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]);
      hints.set(Z.DecodeHintType.TRY_HARDER, true);
      const r = new Z.MultiFormatReader(); r.setHints(hints);
      zx = (canvas) => { try { return r.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(canvas)))).getText(); } catch { return null; } };
    }).catch(() => {});
    if (!native) await zxReady;
    if (!native && !zx) throw new Error('lib');
    const stream = await openBackCamera(cam);
    video.srcObject = stream; await video.play();
    let alive = true; scanStop = () => { alive = false; SCAN.track = null; stream.getTracks().forEach((tr) => tr.stop()); };
    // zoom in a little so the phone can stay ~20 cm away, where the camera can focus
    const track = stream.getVideoTracks()[0];
    SCAN.track = track; SCAN.torch = false;
    try {
      const caps = track.getCapabilities?.() || {}, adv = {};
      SCAN.caps = caps;
      if (caps.focusMode?.includes('continuous')) adv.focusMode = 'continuous';
      if (caps.zoom && caps.zoom.max >= 1.5) adv.zoom = Math.min(caps.zoom.max, 2);
      if (Object.keys(adv).length) await track.applyConstraints({ advanced: [adv] });
      // iPhone browsers can't turn on the flashlight; elsewhere show the button and just try
      if (caps.torch || !/iPhone|iPad|iPod/.test(navigator.userAgent)) { const b = $('#scan-torch'); if (b) b.style.display = 'grid'; }
    } catch {}
    const vote = makeVoter(2);
    const crop = document.createElement('canvas'), cx = crop.getContext('2d', { willReadFrequently: true });
    const started = Date.now();
    let frame = 0, hinted = false;
    const tick = async () => {
      if (!alive) return;
      try {
        const vw = video.videoWidth, vh = video.videoHeight;
        if (vw) {
          // the band around the yellow frame, scaled to a size readers like
          const sw = vw * 0.92, sh = vh * 0.42, sc = Math.min(1, 1280 / sw);
          crop.width = Math.round(sw * sc); crop.height = Math.round(sh * sc);
          cx.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, crop.width, crop.height);
          const reads = [];
          if (native) for (const b of await native.detect(frame % 2 ? video : crop)) reads.push(b.rawValue);
          if (zx && (!native || frame % 3 === 0)) { const z = zx(frame % 2 ? sharpenBars(crop) : crop); if (z) reads.push(z); }
          for (const r of reads) { const c = vote(r); if (c) return onCode(c); }
          if (!hinted && Date.now() - started > 5000 && msg) { hinted = true; msg.innerHTML = t('Tip: hold the phone about 20 cm away and tilt it a little so the light doesn’t shine on the bars ✨', 'טיפ: החזיקו את הטלפון במרחק של כ-20 ס״מ והטו מעט, כדי שהאור לא יבריק על הפסים ✨'); }
        }
      } catch {}
      frame++;
      if (native) requestAnimationFrame(tick); else setTimeout(tick, 90);
    };
    tick();
  } catch (e) {
    if (msg) msg.innerHTML = `<span class="danger bold">${e.message === 'lib' ? t('Could not load the scanner (no internet?). Type the barcode number below.', 'לא ניתן לטעון את הסורק (אין אינטרנט?). הקלידו את מספר הברקוד למטה.')
      : t('Camera not available — allow camera access for this site, or type the barcode number below.', 'המצלמה לא זמינה — אשרו גישה למצלמה, או הקלידו את מספר הברקוד למטה.')}</span>`;
  }
}
function closeScanner() { try { scanStop?.(); } catch {} scanStop = null; U.scanner = null; render(); }
async function handleBarcode(code, productOnly) {
  code = String(code).replace(/\D/g, '');
  if (!code) return;
  const mine = D.products.find((p) => p.barcode === code);
  if (mine && !productOnly) { U.review = { name: mine.name, calories: mine.calories, protein: mine.protein, carbs: mine.carbs, fat: mine.fat, per100g: true, grams: mine.servingG || 100, notes: t('From My products', 'מהמוצרים שלי'), source: 'custom', barcode: code }; render(); LIVE.review(); return; }
  busy(t(`Looking up ${code}…`, `מחפש את ${code}…`));
  const found = await lookupBarcode(code);
  U.busy = null;
  if (found && productOnly) return alertBox(t(`Already known: “${found.name}” is in the food database, so you don't need to add it.`, `כבר מוכר: “${found.name}” נמצא במאגר, אין צורך להוסיף.`));
  if (found) { U.review = found; render(); LIVE.review(); return; }
  dialog(t('New product 🆕', 'מוצר חדש 🆕'), `<div class="row" style="gap:8px;margin-bottom:8px">${field('', '', code, { id: 'nf-code', type: 'int' })}<button class="btn sm" style="width:auto" data-a="nfRetry" data-arg="${productOnly ? 1 : ''}">🔎</button></div>
    <div class="muted tiny" style="margin:-2px 0 10px">${t('Check the number matches the one under the barcode — fix it and tap 🔎, or', 'בדקו שהמספר זהה למספר שמתחת לברקוד — תקנו ולחצו 🔎, או')} <button class="link small" data-a="nfRescan" data-arg="${productOnly ? 1 : ''}">${t('scan again', 'סרקו שוב')}</button></div><p>${t(`Barcode ${code} isn't in the food database yet. Add it once and Kalo will recognize it every time you scan it. Photograph the nutrition label (ערכים תזונתיים) and AI fills it in, or type the values yourself.`, `ברקוד ${code} עוד לא במאגר. הוסיפו אותו פעם אחת ו-Kalo יזהה אותו בכל סריקה. צלמו את טבלת הערכים התזונתיים וה-AI ימלא, או הקלידו בעצמכם.`)}</p>`, [
    { label: t('Enter manually', 'הזנה ידנית'), fn: () => { U.review = { name: '', calories: 0, protein: 0, carbs: 0, fat: 0, per100g: true, grams: 100, source: 'manual', barcode: code, productOnly, saveProduct: true }; } },
    { label: t('Photograph label', 'צילום תווית'), cls: 'accent', fn: () => startAiScan(true, true, code, productOnly) },
  ]);
}

// ============================ actions ============================
Object.assign(ACT, {
  noop() {},
  nfRetry(po) { const c = ($('#nf-code')?.value || '').replace(/\D/g, ''); if (!c) return 'skip'; U.dialog = null; render(); handleBarcode(c, !!po); return 'skip'; },
  async scanTorch() {
    if (!SCAN.track) return 'skip';
    SCAN.torch = !SCAN.torch;
    try {
      await SCAN.track.applyConstraints({ advanced: [{ torch: SCAN.torch }] });
      if (SCAN.torch && SCAN.track.getSettings?.().torch === false) throw 0;
    } catch {
      SCAN.torch = false;
      toast(t('This phone’s browser doesn’t allow the flashlight here 😕', 'הדפדפן בטלפון הזה לא מאפשר להדליק את הפנס 😕'));
    }
    const b = $('#scan-torch'); if (b) b.style.background = SCAN.torch ? 'var(--accent)' : 'rgba(0,0,0,.55)';
    return 'skip';
  },
  async scanFocus() {
    const tr = SCAN.track, modes = SCAN.caps.focusMode || [];
    if (!tr) return 'skip';
    try {
      if (modes.includes('single-shot')) await tr.applyConstraints({ advanced: [{ focusMode: 'single-shot' }] });
      if (modes.includes('continuous')) setTimeout(() => tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}), 800);
    } catch {}
    toast(t('Focusing… 🎯', 'ממקד… 🎯'));
    return 'skip';
  },
  nfRescan(po) { U.dialog = null; openScanner(!!po); return 'skip'; },
  tab(a) { U.tab = a; if (a === 'home') U.day = U.day || today(); },
  day(a) { U.day = a; },
  openAdd() { U.sheet = null; U.find = { q: '', online: null }; },
  closeSheet() { U.sheet = null; },
  snapMeal() { U.sheet = null; startAiScan(true, false); },
  galleryMeal() { U.sheet = null; startAiScan(false, false); },
  labelPhoto() { U.sheet = null; startAiScan(true, true); },
  manualFood() { U.sheet = null; U.review = { name: '', calories: 0, protein: 0, carbs: 0, fat: 0, per100g: false, source: 'manual' }; },
  scanFood() { openScanner(false); return 'skip'; },
  scanProduct() { openScanner(true); return 'skip'; },
  closeScanner() { closeScanner(); return 'skip'; },
  typedBarcode() { const c = $('#scan-code').value; if (!c.trim()) return 'skip'; const po = U.scanner.productOnly; closeScanner(); handleBarcode(c, po); return 'skip'; },
  cancelReview() { U.review = null; },
  aiRedo() { aiRedo(); return 'skip'; },
  async saveReview() {
    const r = U.review;
    // quick add: only the calories matter; no name → "Quick add", no weight → one portion, empty macros → 0
    if (r.source === 'manual' && !r.barcode) {
      if (!(num(r.calories) > 0)) { toast(t('Add the calories 🔥', 'הוסיפו קלוריות 🔥')); return 'skip'; }
      if (!String(r.name || '').trim()) r.name = t('Quick add', 'הוספה מהירה');
      // no weight: one serving. Its hidden weight only has to keep the per-100 g numbers possible
      if (!(num(r.grams) > 0)) { r.grams = Math.ceil(Math.max(100, num(r.calories) / 8, num(r.protein), num(r.carbs), num(r.fat))); r.noGrams = true; }
    }
    if (!String(r.name || '').trim()) { toast(t('Add a name first ✏️', 'הוסיפו שם קודם ✏️')); return 'skip'; }
    if (!r.productOnly && !(num(r.grams) > 0)) { toast(t('Add the weight in grams ⚖️', 'הוסיפו משקל בגרמים ⚖️')); return 'skip'; }
    { const gg = num(r.grams, 100), m = r.per100g ? 1 : 100 / gg, bad = badFood({ kcal: num(r.calories) * m, protein: num(r.protein) * m, carbs: num(r.carbs) * m, fat: num(r.fat) * m }, r.productOnly ? 100 : gg);
      if (bad) { alertBox(bad, t('The details aren’t valid 🤔', 'הנתונים לא תקינים 🤔')); return 'skip'; } }
    let checked = { ok: true };
    if (r.barcode && (r.productOnly || r.saveProduct) && r.source !== 'barcode') {
      busy(t('Checking the product… 🔎', 'בודק את המוצר… 🔎'));
      checked = await checkProduct(r); U.busy = null;
      if (checked.ok === false) { alertBox(checked.reason + ' ' + t('Please fix the details and save again.', 'תקנו את הפרטים ושמרו שוב.'), t('The details aren’t valid 🤔', 'הנתונים לא תקינים 🤔')); return 'skip'; }
    }
    const g = r.per100g ? num(r.grams, 100) / 100 : 1;
    if (r.barcode && (r.productOnly || r.saveProduct)) {
      D.products = D.products.filter((p) => p.barcode !== r.barcode);
      const prod = { barcode: r.barcode, name: r.name.trim(), calories: num(r.calories), protein: num(r.protein), carbs: num(r.carbs), fat: num(r.fat), servingG: num(r.grams, 100) };
      D.products.push(prod);
      if (r.per100g !== false && r.source !== 'barcode' && checked.ok) shareProduct(prod); // couldn't check (offline / AI limit): keep it on this phone only
    }
    if (r.productOnly) { U.review = null; U.tab = 'settings'; save(); toast(t('Product saved 🏷️', 'המוצר נשמר 🏷️')); return; }
    let imageId = null;
    if (r.keepImage && r.preview) { imageId = 'm' + uid(); await putImg(imageId, r.preview); }
    const grams = num(r.grams, 100), m = r.per100g ? 1 : 100 / grams; // whole-amount values → per 100 g
    const base = { emoji: r.barcode ? '🏷️' : '🍽️', name: r.name.trim(), kcal: num(r.calories) * m, protein: num(r.protein) * m, carbs: num(r.carbs) * m, fat: num(r.fat) * m,
      unitG: r.noGrams ? grams : r.per100g && r.barcode ? grams : 0, unit: t('serving', 'מנה'), ...(r.noGrams ? { noG: true } : {}) };
    D.foods.push(logEntry(base, grams, { imageId, source: r.source }));
    U.review = null; U.find = null; U.tab = 'home'; save(); toast(t('Logged! 🎉', 'תועד! 🎉'));
  },
  delFood(id) {
    const f = D.foods.find((x) => x.id == id);
    dialog(t(`Delete ${f.name}?`, `למחוק את ${f.name}?`), '', [{ label: t('Cancel', 'ביטול'), fn: () => {} }, { label: t('Delete', 'מחיקה'), cls: 'danger', fn: () => { delImg(f.imageId); D.foods = D.foods.filter((x) => x !== f); save(); } }]);
    return 'skip';
  },
  // workouts
  newWorkout() { U.editor = { isNew: true, id: uid(), name: '', date: today(), minutes: '', notes: '', exercises: [] }; },
  editWorkout(id) { const w = D.workouts.find((x) => x.id == id); U.editor = { ...JSON.parse(JSON.stringify(w)), minutes: w.minutes ?? '', isNew: false }; },
  repeatWorkout(id) {
    const w = D.workouts.find((x) => x.id == id);
    U.editor = { ...JSON.parse(JSON.stringify(w)), id: uid(), date: today(), isNew: true, minutes: w.minutes ?? '' };
  },
  closeEditor() {
    if (edFor !== U.editor || JSON.stringify(U.editor) === edSnap) { U.editor = null; return; }
    dialog(t('Leave without saving?', 'לצאת בלי לשמור?'), `<p>${t('What you entered in this workout will be lost.', 'מה שרשמתם באימון הזה יימחק.')}</p>`,
      [{ label: t('Keep editing', 'להמשיך לערוך'), cls: 'accent', fn: () => {} }, { label: t('Leave', 'לצאת'), cls: 'danger', fn: () => { U.editor = null; } }]);
    return 'skip';
  },
  mvExercise(a) {
    const [i, d] = a.split(':').map(Number), x = U.editor.exercises, j = i + d;
    if (j < 0 || j >= x.length) return 'skip';
    [x[i], x[j]] = [x[j], x[i]];
  },
  edDate(d) { U.editor.date = d; },
  pickExercise() { exercisePicker(); setTimeout(() => $('#ex-q')?.focus(), 50); return 'skip'; },
  exGuide() { exercisePicker(true); return 'skip'; },
  exInfo(a) { exInfoDialog(a); return 'skip'; },
  addExercise(n) { U.editor.exercises.push({ name: n, sets: [{ reps: '10', kg: '' }] }); U.dialog = null; },
  addCardio(id) { const c = CARDIO.find((x) => x[0] === id); U.editor.exercises.push({ name: cardioName(c), cardio: id, minutes: '', dist: '', kcal: '' }); U.dialog = null; },
  quickName(q) {
    U.editor.name = q;
    const id = q === t('Walk', 'הליכה') ? 'walk' : q === t('Swimming', 'שחייה') ? 'swim' : q === t('Running', 'ריצה') ? 'run' : null;
    if (id && !U.editor.exercises.length) ACT.addCardio(id);
  },
  rmExercise(i) { U.editor.exercises.splice(+i, 1); },
  addSet(i) { const s = U.editor.exercises[+i].sets; const l = s[s.length - 1]; s.push({ reps: l?.reps ?? '10', kg: l?.kg ?? '' }); },
  rmSet(a) { const [i, j] = a.split(':').map(Number); U.editor.exercises[i].sets.splice(j, 1); },
  saveWorkout() {
    const e = U.editor;
    const exercises = e.exercises.filter((x) => x.name.trim()).map((x) => (x.cardio
      ? { name: x.name.trim(), cardio: x.cardio, minutes: Math.round(num(x.minutes)), dist: num(x.dist), kcal: Math.round(num(x.kcal)) || cardioKcal(x), sets: [] }
      : { name: x.name.trim(), sets: x.sets.map((s) => ({ reps: Math.round(num(s.reps)), kg: num(s.kg) })) }));
    if (!e.name.trim()) { toast(t('Give the workout a name ✏️', 'תנו שם לאימון ✏️')); $('#ed-name')?.focus(); return 'skip'; }
    if (!exercises.length) { toast(t('Add at least one exercise 💪', 'הוסיפו לפחות תרגיל אחד 💪')); return 'skip'; }
    const mins = e.minutes ? Math.round(num(e.minutes)) : cardioMin({ exercises }) || null;
    const w = { id: e.id, date: e.date, name: e.name.trim(), exercises, minutes: mins, notes: e.notes || '' };
    D.workouts = D.workouts.filter((x) => x.id !== w.id).concat(w);
    const fresh = e.isNew; U.editor = null; U.tab = 'workouts'; save();
    if (!(fresh && workoutMuscleDialog(w, true))) toast(t('Workout saved 💪', 'האימון נשמר 💪'));
  },
  workoutMuscles(id) { const w = D.workouts.find((x) => x.id == id); if (w) workoutMuscleDialog(w); },
  deleteWorkout() {
    const id = U.editor.id;
    dialog(t('Delete this workout?', 'למחוק את האימון?'), '', [{ label: t('Cancel', 'ביטול'), fn: () => {} }, { label: t('Delete', 'מחיקה'), cls: 'danger', fn: () => { D.workouts = D.workouts.filter((x) => x.id !== id); U.editor = null; save(); } }]);
    return 'skip';
  },
  // progress
  ptab(a) { U.progressTab = a; },
  logWeight() {
    dialog(t('Log weight ⚖️', 'תיעוד משקל ⚖️'), field(t('Weight', 'משקל'), '', fmt(currentWeight()), { id: 'w-in', unit: t('kg', 'ק״ג') }),
      [{ label: t('Cancel', 'ביטול'), fn: () => {} }, { label: t('Save', 'שמירה'), cls: 'accent', fn: () => { const v = num($('#w-in').value); if (v > 20 && v < 400) { addWeight(v); toast(t('Weight saved ⚖️', 'המשקל נשמר ⚖️')); } } }]);
    setTimeout(() => $('#w-in')?.select(), 50); return 'skip';
  },
  delWeight(id) { D.weights = D.weights.filter((w) => w.id != id); save(); },
  photoCamera() { addPhoto(true); return 'skip'; },
  photoGallery() { addPhoto(false); return 'skip'; },
  viewPhoto(id) { U.viewer = +id; },
  closeViewer() { U.viewer = null; },
  photoWeight(id) { askPhotoWeight(+id); return 'skip'; },
  delPhoto(id) {
    const p = D.photos.find((x) => x.id == id);
    dialog(t('Delete this photo?', 'למחוק את התמונה?'), '', [{ label: t('Cancel', 'ביטול'), fn: () => {} }, { label: t('Delete', 'מחיקה'), cls: 'danger', fn: () => { delImg(p.imageId); D.photos = D.photos.filter((x) => x !== p); U.viewer = null; save(); } }]);
    return 'skip';
  },
  // settings
  theme(id) { D.settings.theme = id; save(); },
  mode(m) { D.settings.mode = m; save(); },
  lang(l) { D.settings.lang = l; save(); },
  saveTargets() {
    const p = D.profile, gi = (id, d) => Math.round(num($(id).value, d)) || d;
    Object.assign(p, { calorieGoal: gi('#tg-kcal', p.calorieGoal), proteinG: gi('#tg-p', p.proteinG), carbsG: gi('#tg-c', p.carbsG), fatG: gi('#tg-f', p.fatG) });
    save(); toast(t('Targets saved ✅', 'היעדים נשמרו ✅'));
  },
  delProduct(code) {
    const pr = D.products.find((p) => p.barcode === code);
    dialog(t(`Remove ${pr.name}?`, `להסיר את ${pr.name}?`), `<p>${t(`It will no longer be recognized when you scan barcode ${code}. Food you already logged stays.`, `הוא כבר לא יזוהה בסריקת ברקוד ${code}. אוכל שכבר תיעדתם יישאר.`)}</p>`,
      [{ label: t('Cancel', 'ביטול'), fn: () => {} }, { label: t('Remove', 'הסרה'), cls: 'danger', fn: () => { D.products = D.products.filter((p) => p !== pr); save(); } }]);
    return 'skip';
  },
  editProfile() {
    const p = D.profile;
    U.ob = { step: 1, name: p.name, sex: p.sex, age: String(p.age), height: String(p.heightCm), weight: fmt(currentWeight()), goalWeight: fmt(p.goalWeight), activity: p.activity, goal: p.goal, rate: String(p.weeklyRate ?? (p.goal === 'gain' ? 0.25 : 0.5)) };
  },
  async exportData() {
    const images = {};
    for (const k of await DB.keys()) if (String(k).startsWith('img:')) images[k] = await DB.get(k);
    const blob = new Blob([JSON.stringify({ app: 'kalo', version: 1, data: D, images })], { type: 'application/json' });
    const name = `kalo-backup-${today()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return 'skip'; } catch (e) { if (e.name === 'AbortError') return 'skip'; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return 'skip';
  },
  importData() { const el = $('#pick-backup'); el.value = ''; el.click(); return 'skip'; },
  signIn() { signIn(); return 'skip'; },
  signOut() {
    dialog(t('Sign out?', 'להתנתק?'), `<p class="muted">${t('Your data stays safe in your Google account and is removed from this device. Sign in again any time to get it back.', 'הנתונים נשמרים בחשבון Google ויימחקו מהמכשיר הזה. אפשר להתחבר שוב בכל זמן ולקבל אותם בחזרה.')}</p>`,
      [{ label: t('Cancel', 'ביטול'), fn: () => {} }, { label: t('Sign out', 'התנתקות'), cls: 'danger', fn: async () => {
        clearTimeout(pushTimer); await push();
        await fb.au.signOut(fb.auth);
        for (const k of await DB.keys()) await DB.del(k);
        const keep = { lang: D.settings.lang, theme: D.settings.theme, mode: D.settings.mode };
        D = defaults(); Object.assign(D.settings, keep); imgCache.clear(); lastPushed = {}; U.ob = null; U.tab = 'home'; await DB.set('state', D); render();
      } }]);
    return 'skip';
  },
  // deletes the account and everything Kalo keeps for it in the cloud, then this device's copy
  connectWidget() { return connectWidgetNow(); },
  connectNotif() { return connectNotifNow(); },
  notifToggle(k) { D.settings.notif = { ...notifPrefs(), [k]: !notifPrefs()[k] }; save(); },
  deleteAccount() {
    if (!CLOUD.user) return 'skip';
    dialog(t('Delete your account?', 'למחוק את החשבון?'), `<p>${t('This permanently deletes your Kalo account and all its data — profile, food log, workouts, weights — from the cloud and from this device. It can’t be undone.', 'פעולה זו מוחקת לצמיתות את חשבון Kalo ואת כל הנתונים שלו — פרופיל, יומן אוכל, אימונים ומשקלים — מהענן ומהמכשיר הזה. אי אפשר לבטל.')}</p>`,
      [{ label: t('Cancel', 'ביטול'), fn: () => {} }, { label: t('Delete forever', 'מחיקה לצמיתות'), cls: 'danger', fn: () => deleteAccountNow() }]);
    return 'skip';
  },
  resetAll() {
    dialog(t('Reset everything?', 'לאפס הכול?'), `<p>${t('This deletes your profile, food log, workouts, weights and progress photos from this device. It can’t be undone.', 'פעולה זו מוחקת את הפרופיל, יומן האוכל, האימונים, המשקלים ותמונות ההתקדמות מהמכשיר. אי אפשר לבטל.')}</p>`,
      [{ label: t('Cancel', 'ביטול'), fn: () => {} }, { label: t('Delete all', 'מחיקת הכול'), cls: 'danger', fn: async () => {
        clearTimeout(pushTimer);
        if (CLOUD.user) await fb.au.signOut(fb.auth);
        for (const k of await DB.keys()) await DB.del(k);
        const keep = { lang: D.settings.lang, theme: D.settings.theme, mode: D.settings.mode }; D = defaults(); Object.assign(D.settings, keep); imgCache.clear(); U.ob = null; U.tab = 'home'; await DB.set('state', D); render();
      } }]);
    return 'skip';
  },
  // onboarding
  obSex(s) { U.ob.sex = s; },
  obGoal(g) { U.ob.goal = g; if (g === 'gain' && num(U.ob.rate) > 0.5) U.ob.rate = '0.25'; if (g === 'lose' && !num(U.ob.rate)) U.ob.rate = '0.5'; },
  obRate(r) { U.ob.rate = r; },
  obAct(i) { U.ob.activity = +i; },
  obPet(a) { U.ob.pet = a === 'yes'; },
  lootOpen() {
    if (!lootReady() || U.loot) return 'skip';
    const id = lootPick();
    D.pet.lootDay = today();
    if (id) D.pet.unlocked = [...(D.pet.unlocked || []), id]; else D.pet.spent = (D.pet.spent || 0) - 100;
    save(); U.loot = { id, stage: 'shake' };
    const reduced = REDUCED.matches;
    setTimeout(() => {
      if (!U.loot) return;
      if (!id) { U.loot.stage = 'open'; render(); return; } // the reel plays even with reduced motion: it's what opening the box is
      Object.assign(U.loot, { stage: 'spin', strip: reelStrip(id), jit: Math.round((Math.random() - 0.5) * REEL_W * 0.7), t0: performance.now() }); render(); reelTicks();
      setTimeout(() => { if (U.loot?.stage === 'spin') { U.loot.stage = 'open'; render(); navigator.vibrate?.(40); } }, REEL_MS + 450);
    }, reduced ? 600 : 1100);
  },
  lootClose() { U.loot = null; },
  lootWear() {
    const id = U.loot?.id; U.loot = null; if (!id) return;
    if (id.startsWith('scene:')) D.pet.scene = id.slice(6);
    else { const slot = petItem(id)[3]; D.pet.acc = [...(D.pet.acc || []).filter((x) => petItem(x.id)?.[3] !== slot), { id, color: PET_ITEM_COLORS[(PET_ITEMS.indexOf(petItem(id)) * 2) % PET_ITEM_COLORS.length] }]; }
    save(); toast(t('Looking good! ✨', 'נראה מעולה! ✨'));
  },
  petTabToggle() { D.settings.petTab = !petOn(); save(); },
  petHide() { D.settings.petTab = false; U.tab = 'home'; save(); toast(t('Pet tab hidden — turn it back on in Settings', 'לשונית החיה הוסתרה — אפשר להחזיר בהגדרות')); },
  obBack() { if (U.ob.step === 0 || (U.ob.step === 1 && D.profile)) { if (D.profile) U.ob = null; } else U.ob.step -= U.ob.step === 7 && D.profile ? 2 : 1; },
  obNext() {
    const o = U.ob;
    const bad = (m) => { toast(m); return 'skip'; };
    if (o.step === 1 && !o.name.trim()) return bad(t('What should we call you? 🙂', 'איך לקרוא לך? 🙂'));
    if (o.step === 2 && num(o.age) > 0 && num(o.age) < 16) return bad(t('Kalo is for ages 16 and up 💛', 'Kalo מיועדת לגילאי 16 ומעלה 💛'));
    if (o.step === 2 && !(num(o.age) >= 16 && num(o.age) <= 100)) return bad(t('Enter your age', 'הזינו גיל'));
    if (o.step === 3 && !(num(o.height) >= 120 && num(o.height) <= 230)) return bad(t('Enter your height in cm', 'הזינו גובה בס״מ'));
    if (o.step === 3 && !(num(o.weight) >= 30 && num(o.weight) <= 300)) return bad(t('Enter your weight in kg', 'הזינו משקל בק״ג'));
    if (o.step === 3 && !o.goalWeight) o.goalWeight = o.weight;
    if (o.step === 4 && !(num(o.goalWeight) >= 30 && num(o.goalWeight) <= 300)) return bad(t('Enter your goal weight', 'הזינו משקל יעד'));
    if (o.step === 4 && o.goal !== 'maintain' && !(num(o.rate) >= 0.05 && num(o.rate) <= 1)) return bad(t('Pick a pace between 0.05 and 1 kg a week', 'בחרו קצב בין 0.05 ל-1 ק״ג בשבוע'));
    if (o.step === 4 && o.goal === 'lose' && bmi(num(o.goalWeight), num(o.height)) < 18.5) return bad(t(`That goal is below a healthy weight for your height — the lowest healthy goal is about ${Math.ceil(18.5 * (num(o.height) / 100) ** 2)} kg`, `היעד הזה מתחת למשקל תקין לגובה שלך — היעד הנמוך ביותר שנחשב תקין הוא בערך ${Math.ceil(18.5 * (num(o.height) / 100) ** 2)} ק״ג`));
    if (o.step === 6 && o.pet === undefined) return bad(t('Pick one 🙂', 'בחרו אחת 🙂'));
    if (o.step < 7) { o.step += o.step === 5 && D.profile ? 2 : 1; return; } // editing the profile skips the pet question
    const kg = num(o.weight), first = !D.profile;
    D.profile = { name: o.name.trim(), sex: o.sex, age: Math.round(num(o.age)), heightCm: Math.round(num(o.height)), startWeight: first ? kg : D.profile.startWeight, goalWeight: num(o.goalWeight), activity: o.activity, goal: o.goal,
      weeklyRate: o.goal === 'maintain' ? 0.5 : num(o.rate, 0.5), ...targets(o.sex, kg, num(o.height), num(o.age), o.activity, o.goal, o.goal === 'maintain' ? 0 : num(o.rate, 0.5)) };
    if (first) { D.startDate = today(); D.weights.push({ id: uid(), date: today(), kg }); }
    else if (Math.abs(kg - currentWeight()) > 0.05) addWeight(kg);
    if (first) D.settings.petTab = !!o.pet;
    U.ob = null; U.tab = first && o.pet ? 'pet' : 'home'; U.day = today(); save();
    if (first && o.pet && !D.pet) setTimeout(() => ACT.petAdopt(), 350);
  },
});
// dialog buttons
ACT.dlg = (i) => { const a = U.dialog.actions[+i]; U.dialog = null; const r = a.fn(); if (r instanceof Promise) r.then(render); };
ACT.dlgDismiss = () => { if (U.ps?.must) return 'skip'; U.dialog = null; };

function addWeight(kg, date = today()) {
  D.weights = D.weights.filter((w) => w.date !== date);
  D.weights.push({ id: uid(), date, kg }); save();
}
function addPhoto(camera) {
  pickImage(camera, async (file) => {
    try {
      busy(t('Saving photo…', 'שומר תמונה…'));
      const data = await compress(file, 1400, 0.85);
      const imageId = 'p' + uid(), id = uid();
      await putImg(imageId, data);
      D.photos.push({ id, date: today(), imageId, weightKg: null }); save();
      U.busy = null; U.progressTab = 'photos';
      askPhotoWeight(id, true);
    } catch (e) { U.busy = null; alertBox(e.message); }
  });
}
function askPhotoWeight(id, fresh = false) {
  const p = D.photos.find((x) => x.id === id);
  dialog(t('Add your weight? ⚖️', 'להוסיף משקל? ⚖️'), `<p class="muted small">${t('Optional — it shows on the photo so you can compare later.', 'לא חובה — יוצג על התמונה כדי שתוכלו להשוות אחר כך.')}</p>
    ${field(t('Weight', 'משקל'), '', fmt(p.weightKg || currentWeight()), { id: 'pw-in', unit: t('kg', 'ק״ג') })}
    <label class="check" style="margin-top:12px"><input type="checkbox" id="pw-also" ${fresh ? 'checked' : ''}> ${t("Also save as today's weight", 'לשמור גם כמשקל של היום')}</label>`,
    [{ label: t('Skip', 'דילוג'), fn: () => {} }, { label: t('Save', 'שמירה'), cls: 'accent', fn: () => {
      const v = num($('#pw-in').value); if (!(v > 20 && v < 400)) return;
      p.weightKg = v; if ($('#pw-also').checked) addWeight(v, p.date); save(); toast(t('Saved ✅', 'נשמר ✅'));
    } }]);
}
$('#pick-backup').addEventListener('change', async (e) => {
  const f = e.target.files?.[0]; if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (j.app !== 'kalo' || !j.data) throw new Error();
    dialog(t('Restore this backup?', 'לשחזר את הגיבוי?'), `<p>${t('This replaces everything currently on this device.', 'זה יחליף את כל מה שנמצא כרגע במכשיר.')}</p>`, [{ label: t('Cancel', 'ביטול'), fn: () => {} }, { label: t('Restore', 'שחזור'), cls: 'accent', fn: async () => {
      for (const k of await DB.keys()) await DB.del(k);
      for (const [k, v] of Object.entries(j.images || {})) await DB.set(k, v);
      imgCache.clear(); D = Object.assign(defaults(), j.data); D.settings = Object.assign(defaults().settings, j.data.settings || {});
      await DB.set('state', D); U.tab = 'home'; U.day = today(); toast(t('Restored ✅', 'שוחזר ✅'));
    } }]);
  } catch { alertBox(t('That file is not a Kalo backup.', 'הקובץ הזה אינו גיבוי של Kalo.')); }
});

// ============================ COMMON FOODS ============================
function rateHint() {
  const o = U.ob, r = num(o?.rate);
  if (!o || o.goal === 'maintain') return '';
  if (o.goal === 'lose' && r > 1) return t('⚠️ More than 1 kg a week is very aggressive — consider a slower pace.', '⚠️ יותר מקילו בשבוע זה אגרסיבי מאוד — שקלו קצב איטי יותר.');
  if (o.goal === 'gain' && r > 0.5) return t('⚠️ Gaining faster than 0.5 kg a week is mostly fat — consider 0.25–0.5.', '⚠️ עלייה מהירה מחצי קילו בשבוע היא בעיקר שומן — עדיף 0.25–0.5.');
  if (r >= 0.05 && r <= 1.5) return t(`≈ ${Math.round(dailyDelta(r))} kcal a day ${o.goal === 'lose' ? 'below' : 'above'} maintenance`, `≈ ${Math.round(dailyDelta(r))} קק״ל ביום ${o.goal === 'lose' ? 'מתחת' : 'מעל'} לתחזוקה`);
  return t('Pick between 0.05 and 1.5 kg a week', 'בחרו בין 0.05 ל-1.5 ק״ג בשבוע');
}
LIVE.rate = () => {
  const h = $('#rate-hint'); if (h) h.textContent = rateHint();
  $$('[data-a=obRate]').forEach((b) => b.classList.toggle('on', num(b.dataset.arg) === num(U.ob.rate)));
};
const cfName = (f) => (he ? f.he : f.en);
const cfUnit = (f) => (he ? f.unitHe : f.unitEn);
const isMine = (f) => f.id.startsWith('my_');
const MINE_CAT = { id: 'mine', en: 'My foods', he: 'המאכלים שלי', emoji: '⭐' };
const allFoods = () => [...(D.customFoods || []), ...COMMON_FOODS];
// search: every word, any order, in Hebrew or English name or the tags; ׳ ״ ' " - don't matter
const fold = (x) => String(x || '').toLowerCase().replace(/["'`׳״’‘\-]/g, '').replace(/\s+/g, ' ').trim();
function searchFoods(q, list = allFoods()) {
  const words = fold(q).split(' ').filter(Boolean); if (!words.length) return list;
  const scored = [];
  for (const f of list) {
    const name = fold(cfName(f)), other = fold(he ? f.en : f.he), hay = name + ' ' + other + ' ' + fold(f.tags);
    if (!words.every((w) => hay.includes(w))) continue;
    const q1 = words.join(' ');
    scored.push([name.startsWith(q1) ? 0 : name.includes(q1) ? 1 : other.startsWith(q1) || other.includes(q1) ? 2 : 3, name.length, f]);
  }
  return scored.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
}
function commonList() {
  const q = (U.common.q || '').trim().toLowerCase();
  const shown = searchFoods(q, allFoods().filter((f) => U.common.cat === 'all' || f.cat === U.common.cat || (U.common.cat === 'mine' && isMine(f))));
  const add = `<div class="card tight tap" data-a="newCustom" style="border-color:var(--atext)"><div class="row">
    <div class="emoji">✍️</div><div class="grow"><div class="bold">${t('Add your own food', 'הוספת מאכל משלך')}</div>
    <div class="muted tiny">${t('Saved here for next time', 'נשמר כאן לפעם הבאה')}</div></div>
    <span class="accent" style="font-size:24px;font-weight:900">＋</span></div></div>`;
  if (!shown.length) return add + `<div class="muted" style="padding:20px 0">${t('Nothing found — try another word, or use Manual entry.', 'לא נמצא — נסו מילה אחרת, או הזנה ידנית.')}</div>`;
  return add + shown.map((f) => `<div class="card tight tap" data-a="pickCommon" data-arg="${f.id}"><div class="row">
    <div class="emoji">${f.emoji}</div><div class="grow"><div class="bold">${esc(cfName(f))}</div>
    <div class="muted tiny">${Math.round(f.kcal)} ${t('kcal / 100 g', 'קק״ל / 100 ג׳')}${f.unitG ? ` · 1 ${esc(cfUnit(f))} ≈ ${Math.round((f.kcal * f.unitG) / 100)} ${t('kcal', 'קק״ל')}` : ''}</div></div>
    ${isMine(f) ? `<button class="link muted small" data-a="editCustom" data-arg="${f.id}">${t('Edit', 'עריכה')}</button>` : ''}
    <span class="accent" style="font-size:24px;font-weight:900">＋</span></div></div>`).join('');
}
function renderCommon() {
  return `<div class="full" style="position:static"><div class="inner">
    <div class="topbar"><button class="back" data-a="closeCommon">←</button><h2 class="grow">${t('Common foods 🥚', 'מאכלים נפוצים 🥚')}</h2></div>
    ${field('', 'common.q', U.common.q, { type: 'text', live: 'common', ph: t('Search: chicken, egg, rice…', 'חיפוש: עוף, ביצה, אורז…') })}
    <div class="pills">${(D.customFoods?.length ? [FOOD_CATS[0], MINE_CAT, ...FOOD_CATS.slice(1)] : FOOD_CATS).map((c) => pill(`${c.emoji} ${he ? c.he : c.en}`, U.common.cat === c.id, 'commonCat', c.id)).join('')}</div>
    <div id="common-list" class="col">${commonList()}</div></div></div>`;
}
LIVE.common = () => { $('#common-list').innerHTML = commonList(); };

let AMT = null; // {food, byUnit}
// A food for the amount dialog: values per 100 g, plus an optional unit (egg, slice, serving) and its weight
// { emoji, name, kcal, protein, carbs, fat, unitG, unit }
const entryName = (f, g) => (f.noG ? f.name : `${f.name} (${Math.round(g)}${t('g', 'ג׳')})`);
// ---- limits: no food has more than ~900 kcal or 100 g of nutrients per 100 g, and one entry is at most 5 kg ----
const MAX_G = 5000, MAX_ENTRY = { kcal: 10000, protein: 500, carbs: 1000, fat: 500 }; // one entry can't be more than this
function badFood(p100, grams = 100) {
  const k = num(p100.kcal ?? p100.calories), pr = num(p100.protein), c = num(p100.carbs), f = num(p100.fat);
  if ([k, pr, c, f, grams].some((x) => !isFinite(x) || x < 0)) return t('Numbers can’t be negative.', 'מספרים לא יכולים להיות שליליים.');
  if (grams > MAX_G) return t('That’s more than 5 kg in one go — check the amount.', 'זה יותר מ-5 ק״ג בפעם אחת — בדקו את הכמות.');
  if (k > 900) return t('More than 900 calories per 100 g isn’t possible — even oil is about 884. Check the numbers.', 'יותר מ-900 קלוריות ל-100 ג׳ זה לא אפשרי — אפילו שמן הוא בערך 884. בדקו את המספרים.');
  if (pr + c + f > 101) return t('Protein, carbs and fat can’t add up to more than 100 g per 100 g.', 'חלבון, פחמימות ושומן לא יכולים לעבור ביחד 100 ג׳ ל-100 ג׳.');
  const g = grams / 100;
  if (k * g > MAX_ENTRY.kcal) return t('One entry can be at most 10,000 calories — check the amount.', 'רישום אחד יכול להיות עד 10,000 קלוריות — בדקו את הכמות.');
  if (pr * g > MAX_ENTRY.protein || c * g > MAX_ENTRY.carbs || f * g > MAX_ENTRY.fat) return t('That’s far too much protein, carbs or fat for one entry (max 500 g protein, 1,000 g carbs, 500 g fat).', 'זה יותר מדי חלבון, פחמימות או שומן לרישום אחד (עד 500 ג׳ חלבון, 1,000 ג׳ פחמימות, 500 ג׳ שומן).');
  return '';
}
// impossible entries (e.g. 14 billion kcal from a typo) are dropped — on load and when data comes from the cloud
function cleanFoods() { const n = D.foods.length; D.foods = D.foods.filter((f) => [f.calories, f.protein || 0, f.carbs || 0, f.fat || 0].every((x) => isFinite(x) && x >= 0) && f.calories <= MAX_ENTRY.kcal && (f.protein || 0) <= MAX_ENTRY.protein && (f.carbs || 0) <= MAX_ENTRY.carbs && (f.fat || 0) <= MAX_ENTRY.fat && !(num(f.grams) > MAX_G)); return D.foods.length !== n; }
function logEntry(food, g, extra = {}) {
  const e = { id: uid(), date: U.day, time: Date.now(), imageId: null, source: 'common', ...extra, base: food };
  return applyAmount(e, g);
}
function applyAmount(e, g) {
  g = clamp(num(g), 0, MAX_G); const f = e.base, k = g / 100; // last line of defence against impossible numbers
  for (const [key, max] of [['kcal', 900], ['protein', 100], ['carbs', 100], ['fat', 100]]) f[key] = clamp(num(f[key]), 0, max);
  return Object.assign(e, { grams: g, name: entryName(f, g), calories: Math.min(MAX_ENTRY.kcal, Math.round(f.kcal * k)), protein: Math.min(MAX_ENTRY.protein, f.protein * k), carbs: Math.min(MAX_ENTRY.carbs, f.carbs * k), fat: Math.min(MAX_ENTRY.fat, f.fat * k) });
}
// older entries have no per-100 g base: read the grams from the name ("Chicken (150g)"), otherwise assume 100 g
const GRAMS_RE = /\s*\((\d+(?:\.\d+)?)\s*(?:g|ג׳)\)\s*$/;
const gramsOf = (e) => (e.base && !e.base.portion ? e.grams : num((e.name.match(GRAMS_RE) || [])[1]) || 100);
function baseOf(e) {
  if (e.base && !e.base.portion) return e.base;
  const g = gramsOf(e), m = 100 / g;
  return { emoji: e.base?.emoji || (e.source === 'barcode' || e.source === 'custom' ? '🏷️' : '🍽️'), name: (e.base?.name || e.name).replace(GRAMS_RE, ''),
    kcal: e.calories * m, protein: e.protein * m, carbs: e.carbs * m, fat: e.fat * m, unitG: 0, unit: '' };
}
const amountText = (e) => (e.base?.noG && e.base.unitG > 0 ? `${fmt(e.grams / e.base.unitG, 1)} ${e.base.unit || t('serving', 'מנה')}` : `${Math.round(gramsOf(e))} ${t('g', 'ג׳')}`);
function amountDialog(food, { grams = null, title, saveLabel, onSave, onDelete, onEdit }) {
  const unit = food.unit;
  const half = (g) => Math.abs((g / food.unitG) * 2 - Math.round((g / food.unitG) * 2)) < 0.01;
  AMT = { food: { ...food, unit }, byUnit: (food.unitG > 0 && (grams == null || half(grams))) };
  const start = grams ?? (food.unitG > 0 ? food.unitG : 100);
  const val = AMT.byUnit ? fmt(start / food.unitG, 2) : String(Math.round(start));
  const toggle = food.unitG > 0 ? `<div class="row" style="margin-bottom:10px"><button class="pill ${AMT.byUnit ? 'on' : ''}" data-a="amtMode" data-arg="unit">${t('By ' + esc(unit), 'לפי ' + esc(unit))}</button><button class="pill ${AMT.byUnit ? '' : 'on'}" data-a="amtMode" data-arg="g">${t('By grams', 'לפי גרם')}</button></div>` : '';
  dialog(title, `${toggle}
    <div class="field"><label id="amt-label">${t('How much?', 'כמה?')}</label><div class="box"><input id="amt-in" inputmode="decimal" data-live="amt" value="${val}"><span class="unit" id="amt-unit">${AMT.byUnit ? esc(unit) : t('g', 'ג׳')}</span></div></div>
    <div class="row" id="amt-quick" style="margin-top:10px">${amountQuick()}</div>
    <div class="card tight" style="margin-top:12px;background:var(--card2)"><div id="amt-kcal" class="accent" style="font-size:24px;font-weight:900"></div><div id="amt-macros" class="muted small"></div></div>`,
    [...(onDelete ? [{ label: t('Delete', 'מחיקה'), cls: 'danger', fn: onDelete }] : []),
     ...(onEdit ? [{ label: t('✏️ Fix values', '✏️ תיקון ערכים'), fn: onEdit }] : []),
     { label: t('Cancel', 'ביטול'), fn: () => {} },
     { label: saveLabel, cls: 'accent', fn: () => { const g = AMT.gramsAtClose; if (g > MAX_G) { alertBox(badFood(food, g)); return; } if (g > 0) onSave(g); } }]);
  LIVE.amt();
}
// fix a logged food: name and the numbers for the amount that was eaten (e.g. protein typed into carbs)
function editValues(e) {
  const g0 = Math.round(gramsOf(e)), b = baseOf(e), v = (x) => fmt(Math.round(x * 10) / 10, 1);
  const inp = (id, label, val, unit, mode = 'decimal') => `<div class="field"><label>${label}</label><div class="box"><input id="${id}" inputmode="${mode}" value="${esc(val)}">${unit ? `<span class="unit">${unit}</span>` : ''}</div></div>`;
  const g = t('g', 'ג׳');
  dialog(`✏️ ${t('Fix values', 'תיקון ערכים')}`, `<div class="col" style="gap:10px">
    ${inp('ev-name', t('Name', 'שם'), b.name, '', 'text')}
    ${inp('ev-g', t('Amount eaten', 'כמות שנאכלה'), String(g0), g, 'numeric')}
    <div class="over">${t('For this amount', 'עבור הכמות הזאת')}</div>
    ${inp('ev-kcal', t('Calories', 'קלוריות'), String(e.calories), t('kcal', 'קק״ל'), 'numeric')}
    <div class="row" style="gap:8px">${inp('ev-p', t('Protein', 'חלבון'), v(e.protein), g)}${inp('ev-c', t('Carbs', 'פחמ׳'), v(e.carbs), g)}${inp('ev-f', t('Fat', 'שומן'), v(e.fat), g)}</div>
  </div>`, [
    { label: t('Cancel', 'ביטול'), fn: () => {} },
    { label: t('Save ✅', 'שמירה ✅'), cls: 'accent', fn: () => {
      const val = (id) => ($('#' + id)?.value || '').trim();
      const grams = num(val('ev-g')), kcal = num(val('ev-kcal')), name = val('ev-name') || b.name;
      if (!(grams > 0) || !(kcal >= 0) || val('ev-kcal') === '') { toast(t('Enter the amount and the calories', 'הזינו כמות וקלוריות')); return; }
      const m = 100 / grams, bad = badFood({ kcal: kcal * m, protein: num(val('ev-p')) * m, carbs: num(val('ev-c')) * m, fat: num(val('ev-f')) * m }, grams);
      if (bad) { alertBox(bad); return; }
      e.base = { ...b, name, kcal: kcal * m, protein: num(val('ev-p')) * m, carbs: num(val('ev-c')) * m, fat: num(val('ev-f')) * m };
      applyAmount(e, grams); save(); toast(t('Updated ✅', 'עודכן ✅'));
    } }]);
}
function addFoodDialog(food, source, grams = null) {
  amountDialog(food, { grams, title: `${food.emoji || '🍽️'} ${food.name}`, saveLabel: t('Add ✅', 'הוספה ✅'), onSave: (g) => {
    D.foods.push(logEntry(food, g, { source }));
    U.common = null; U.find = null; U.tab = 'home'; save(); toast(t('Added! 🎉', 'נוסף! 🎉'));
  } });
}

// ============================ ADD FOOD: search + recent ============================
function recentFoods() {
  const seen = new Set(), out = [];
  for (const f of [...D.foods].sort((a, b) => b.time - a.time)) {
    const key = baseOf(f).name.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key); out.push(f);
    if (out.length >= 40) break;
  }
  return out;
}
const plusBtn = (a, arg) => `<button class="iconbtn" style="color:var(--atext);font-size:22px;font-weight:900" data-a="${a}" data-arg="${esc(arg)}">＋</button>`;
const recentRow = (f) => `<div class="card tight tap" data-a="recentPick" data-arg="${f.id}"><div class="row">
  <div class="emoji">${baseOf(f).emoji || '🍽️'}</div><div class="grow" style="min-width:0"><div class="bold ellipsis">${esc(baseOf(f).name)}</div>
  <div class="muted tiny">${f.calories} ${t('kcal', 'קק״ל')} · ${esc(amountText(f))}</div></div>${plusBtn('quickAdd', f.id)}</div></div>`;
const foodHit = (f) => `<div class="card tight tap" data-a="pickCommon" data-arg="${f.id}"><div class="row">
  <div class="emoji">${f.emoji}</div><div class="grow" style="min-width:0"><div class="bold ellipsis">${esc(cfName(f))}</div>
  <div class="muted tiny">${Math.round(f.kcal)} ${t('kcal / 100 g', 'קק״ל / 100 ג׳')}${f.unitG ? ` · 1 ${esc(cfUnit(f))} ≈ ${Math.round((f.kcal * f.unitG) / 100)}` : ''}</div></div>${plusBtn('pickCommon', f.id)}</div></div>`;
const sec = (txt) => `<div class="over" style="margin:14px 2px 6px">${txt}</div>`;
function findBody() {
  const q = (U.find.q || '').trim().toLowerCase();
  const recent = recentFoods();
  if (!q) {
    const tile = (ic, title, sub, a, main = false) => `<button class="tile ${main ? 'main' : ''}" data-a="${a}"><span class="ic">${ic}</span><span><b>${title}</b><br><span class="s">${sub}</span></span></button>`;
    const small = (ic, label, a) => `<button class="tile" style="flex-direction:column;gap:6px;padding:12px 4px;text-align:center;justify-content:center;min-width:0" data-a="${a}"><span style="font-size:22px">${ic}</span><span class="tiny bold" style="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${label}</span></button>`;
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px">
        ${tile('🏷️', t('Scan barcode', 'סריקת ברקוד'), t('Israel & worldwide', 'ישראל ועולם'), 'scanFood')}
        ${tile('📸', t('Snap meal', 'צילום ארוחה'), t('AI calories', 'קלוריות ב-AI'), 'snapMeal', true)}</div>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:8px">
        ${small('🖼️', t('Gallery', 'גלריה'), 'galleryMeal')}${small('🧾', t('Label', 'תווית'), 'labelPhoto')}${small('⚡', t('Quick add', 'הוספה מהירה'), 'manualFood')}${small('⭐', t('My food', 'מאכל שלי'), 'newCustom')}</div>
      ${sec('🕘 ' + t('Recently eaten', 'נאכל לאחרונה'))}
      ${recent.length ? recent.map(recentRow).join('') : `<div class="muted small" style="padding:6px 2px;overflow-wrap:anywhere">${t('Foods you log show up here, so you can add them again in one tap.', 'מאכלים שתתעדו יופיעו כאן, כדי להוסיף אותם שוב בלחיצה.')}</div>`}`;
  }
  const has = (x) => String(x || '').toLowerCase().includes(q);
  const code = /^\d{8,14}$/.test(q) ? q : null;
  const barcode = code ? sec('🏷️ ' + t('Barcode', 'ברקוד')) + `<div class="card tight tap" data-a="findBarcode" data-arg="${code}" style="border-color:var(--atext)"><div class="row">
      <div class="emoji">🏷️</div><div class="grow" style="min-width:0"><div class="bold">${t('Look up barcode', 'חיפוש ברקוד')} ${code}</div>
      <div class="muted tiny">${t('Kalo users, Open Food Facts & USDA — Israel and worldwide', 'משתמשי Kalo, Open Food Facts ו-USDA — ישראל ועולם')}</div></div>${plusBtn('findBarcode', code)}</div></div>` : '';
  const rec = recent.filter((f) => has(baseOf(f).name)).slice(0, 6);
  const foods = searchFoods(q).slice(0, 30);
  const prods = (D.products || []).filter((pr) => has(pr.name) || (/^\d+$/.test(q) && String(pr.barcode).includes(q))).slice(0, 10);
  const on = U.find.online;
  const online = !on || on.q !== q ? `<div class="muted small" style="padding:6px 2px">🔎 ${t('Searching…', 'מחפש…')}</div>`
    : on.loading ? `<div class="muted small" style="padding:6px 2px">🔎 ${t('Searching…', 'מחפש…')}</div>`
    : on.items.length ? on.items.map((x, i) => `<div class="card tight tap" data-a="pickOnline" data-arg="${i}"><div class="row">
        <div class="emoji">🛒</div><div class="grow" style="min-width:0"><div class="bold ellipsis">${esc(x.name)}</div>
        <div class="muted tiny">${Math.round(x.kcal)} ${t('kcal / 100 g', 'קק״ל / 100 ג׳')}${x.unitG ? ` · ${t('serving', 'מנה')} ${Math.round(x.unitG)} ${t('g', 'ג׳')}` : ''}</div></div>${plusBtn('pickOnline', i)}</div></div>`).join('')
    : `<div class="muted small" style="padding:6px 2px">${on.error ? t('Couldn’t search online right now.', 'החיפוש ברשת לא זמין כרגע.') : t('Nothing found online.', 'לא נמצא ברשת.')}</div>`;
  return barcode + (rec.length ? sec('🕘 ' + t('Recently eaten', 'נאכל לאחרונה')) + rec.map(recentRow).join('') : '')
    + (foods.length ? sec('🥚 ' + t('Foods', 'מאכלים')) + foods.map(foodHit).join('') : '')
    + (prods.length ? sec('🏷️ ' + t('My products', 'המוצרים שלי')) + prods.map((pr) => `<div class="card tight tap" data-a="pickProduct" data-arg="${esc(pr.barcode)}"><div class="row">
        <div class="emoji">🏷️</div><div class="grow" style="min-width:0"><div class="bold ellipsis">${esc(pr.name)}</div><div class="muted tiny">${Math.round(pr.calories)} ${t('kcal / 100 g', 'קק״ל / 100 ג׳')}</div></div>${plusBtn('pickProduct', pr.barcode)}</div></div>`).join('') : '')
    + (code ? '' : sec('🌍 ' + t('Products online (Open Food Facts)', 'מוצרים ברשת (Open Food Facts)')) + online)
    + `<button class="btn ghost" style="margin-top:12px" data-a="manualNamed">✍️ ${t(`Add “${esc(U.find.q.trim())}” manually`, `הוספת ״${esc(U.find.q.trim())}״ ידנית`)}</button>`;
}
function renderFind() {
  const day = U.day === today() ? t('Today', 'היום') : dfmt(U.day, { weekday: 'long', day: 'numeric', month: 'short' });
  return `<div class="full" style="position:static"><div class="inner">
    <div class="topbar"><button class="back" data-a="closeFind">←</button><h2 class="grow">${t('Add food', 'הוספת אוכל')} <span class="muted small">· ${esc(day)}</span></h2></div>
    <div class="field"><div class="box" style="border-color:var(--atext)"><span style="font-size:18px">🔍</span><input id="find-q" type="text" autocomplete="off" enterkeyhint="search" data-bind="find.q" data-live="find" placeholder="${t('Search a food or barcode', 'חיפוש מאכל או ברקוד')}" value="${esc(U.find.q)}"></div></div>
    <div id="find-body">${findBody()}</div></div></div>`;
}
const updateFind = () => { const el = $('#find-body'); if (el && U.find) el.innerHTML = findBody(); };
let findTimer = 0;
LIVE.find = () => {
  updateFind();
  clearTimeout(findTimer);
  const q = (U.find.q || '').trim().toLowerCase();
  if (q.length >= 2 && !/^\d+$/.test(q)) findTimer = setTimeout(() => searchOnline(q), 450);
};
async function searchOnline(q) {
  if (!U.find || (U.find.q || '').trim().toLowerCase() !== q) return;
  if (U.find.online?.q === q && !U.find.online.error) return;
  U.find.online = { q, loading: true, items: [] }; updateFind();
  let items = [], error = false;
  try {
    const r = await fetch(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=30&fields=code,product_name,product_name_he,product_name_en,brands,nutriments,serving_quantity`);
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    const seen = new Set();
    for (const p of j.hits || []) {
      const n = p.nutriments || {};
      const kcal = num(n['energy-kcal_100g'], NaN) || (num(n['energy-kj_100g'], NaN) / 4.184);
      const nm = (he ? p.product_name_he || p.product_name : p.product_name_en || p.product_name || p.product_name_he) || '';
      if (!nm || !(kcal > 0) || kcal > 900) continue;
      const brand = (Array.isArray(p.brands) ? p.brands[0] : p.brands || '').replace(/^\w\w:/, '');
      const name = brand && !nm.includes(brand) ? `${nm} · ${brand}` : nm;
      if (seen.has(name)) continue; seen.add(name);
      items.push({ name, kcal, protein: num(n.proteins_100g), carbs: num(n.carbohydrates_100g), fat: num(n.fat_100g), unitG: num(p.serving_quantity) > 0 && num(p.serving_quantity) <= 2000 ? num(p.serving_quantity) : 0 });
      if (items.length >= 15) break;
    }
  } catch { error = true; }
  if (U.find && (U.find.q || '').trim().toLowerCase() === q) { U.find.online = { q, items, error }; updateFind(); }
}
Object.assign(ACT, {
  closeFind() { U.find = null; },
  findBarcode(code) { handleBarcode(code, false); return 'skip'; },
  editFood(id) {
    const e = D.foods.find((x) => x.id == id); if (!e) return 'skip';
    const base = baseOf(e);
    amountDialog(base, { grams: gramsOf(e), title: `✏️ ${base.name}`, saveLabel: t('Save ✅', 'שמירה ✅'),
      onSave: (g) => { e.base = base; applyAmount(e, g); save(); toast(t('Updated ✅', 'עודכן ✅')); },
      onDelete: () => { delImg(e.imageId); D.foods = D.foods.filter((x) => x !== e); save(); toast(t('Deleted', 'נמחק')); },
      onEdit: () => setTimeout(() => editValues(e), 0) });
    return 'skip';
  },
  recentPick(id) { const e = D.foods.find((x) => x.id == id); if (e) addFoodDialog(baseOf(e), e.source, gramsOf(e)); return 'skip'; },
  quickAdd(id) {
    const e = D.foods.find((x) => x.id == id); if (!e) return 'skip';
    D.foods.push(logEntry(baseOf(e), gramsOf(e), { source: e.source }));
    U.find = null; U.tab = 'home'; save(); toast(t(`Added ${baseOf(e).name} 🎉`, `${baseOf(e).name} נוסף 🎉`));
  },
  pickOnline(i) { const x = U.find?.online?.items?.[+i]; if (x) addFoodDialog({ emoji: '🛒', ...x, unit: t('serving', 'מנה') }, 'barcode'); return 'skip'; },
  pickProduct(code) {
    const pr = D.products.find((x) => x.barcode === code); if (!pr) return 'skip';
    addFoodDialog({ emoji: '🏷️', name: pr.name, kcal: pr.calories, protein: pr.protein, carbs: pr.carbs, fat: pr.fat, unitG: pr.servingG > 0 ? pr.servingG : 0, unit: t('serving', 'מנה') }, 'custom');
    return 'skip';
  },
  manualNamed() { const n = U.find.q.trim(); U.review = { name: n, calories: 0, protein: 0, carbs: 0, fat: 0, per100g: false, source: 'manual' }; },
});
function amountGrams() { const v = num($('#amt-in')?.value); return AMT.byUnit ? v * AMT.food.unitG : v; }
LIVE.amt = () => {
  const f = AMT.food, g = amountGrams(), k = g / 100;
  $('#amt-kcal').textContent = `${Math.round(f.kcal * k)} ${t('kcal', 'קק״ל')}`;
  $('#amt-macros').textContent = `${Math.round(g)}${t('g', 'ג׳')} · ${t('P', 'ח')} ${Math.round(f.protein * k)} · ${t('C', 'פ')} ${Math.round(f.carbs * k)} · ${t('F', 'ש')} ${Math.round(f.fat * k)}`;
  $$('[data-a=amtQuick]').forEach((b) => b.classList.toggle('on', b.dataset.arg === $('#amt-in').value));
};
function amountQuick() {
  return (AMT.byUnit ? ['1', '2', '3', '4'] : ['50', '100', '150', '200']).map((v) => `<button class="pill" data-a="amtQuick" data-arg="${v}">${v}</button>`).join('');
}
Object.assign(ACT, {
  openCommon() { U.sheet = null; U.common = { q: '', cat: 'all' }; },
  closeCommon() { U.common = null; },
  commonCat(c) { U.common.cat = c; },
  pickCommon(id) {
    const f = allFoods().find((x) => x.id === id);
    addFoodDialog({ emoji: f.emoji, name: cfName(f), kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, unitG: f.unitG || 0, unit: f.unitG ? cfUnit(f) : '' }, 'common');
    return 'skip';
  },
  amtQuick(v) { $('#amt-in').value = v; LIVE.amt(); return 'skip'; },
  amtMode(m) {
    const g = amountGrams();
    AMT.byUnit = m === 'unit';
    $('#amt-in').value = AMT.byUnit ? fmt(g / AMT.food.unitG, 1) : String(Math.round(g));
    $('#amt-unit').textContent = AMT.byUnit ? AMT.food.unit : t('g', 'ג׳');
    $$('[data-a=amtMode]').forEach((b) => b.classList.toggle('on', b.dataset.arg === m));
    $('#amt-quick').innerHTML = amountQuick(); LIVE.amt();
    return 'skip';
  },
});
// ---------- your own foods ----------
const CF_EMOJIS = ['🍽️', '🍗', '🥩', '🐟', '🥚', '🧀', '🥛', '🍞', '🍚', '🍝', '🥗', '🥦', '🍎', '🍌', '🥜', '🍫', '🍪', '🍕', '🍔', '🌯', '🥙', '🍲', '🥤', '☕'];
function customEditor(f) {
  const v = (x) => (x > 0 ? fmt(x, 1) : '');
  const inp = (id, label, val, unit, mode = 'decimal') => `<div class="field"><label>${label}</label><div class="box"><input id="${id}" inputmode="${mode}" value="${esc(val)}">${unit ? `<span class="unit">${unit}</span>` : ''}</div></div>`;
  const g = t('g', 'ג׳');
  dialog(f.id ? t('Edit food', 'עריכת מאכל') : t('New food ✍️', 'מאכל חדש ✍️'), `<div class="col" style="gap:10px;max-height:62vh;overflow-y:auto">
    ${inp('cf-name', t('Name', 'שם'), f.en || '', '', 'text')}
    <div class="pills">${CF_EMOJIS.map((e) => `<button class="pill ${e === (f.emoji || '🍽️') ? 'on' : ''}" data-a="cfPick" data-arg="emoji:${e}">${e}</button>`).join('')}</div>
    <div class="pills">${[MINE_CAT, ...FOOD_CATS.slice(1)].map((c) => `<button class="pill ${c.id === (f.cat || 'mine') ? 'on' : ''}" data-a="cfPick" data-arg="cat:${c.id}">${c.emoji} ${esc(he ? c.he : c.en)}</button>`).join('')}</div>
    <div class="over">${t('Per 100 g (see the label)', 'ל-100 גרם (לפי התווית)')}</div>
    ${inp('cf-kcal', t('Calories', 'קלוריות'), v(f.kcal), t('kcal', 'קק״ל'))}
    <div class="row" style="gap:8px">${inp('cf-p', t('Protein', 'חלבון'), v(f.protein), g)}${inp('cf-c', t('Carbs', 'פחמ׳'), v(f.carbs), g)}${inp('cf-f', t('Fat', 'שומן'), v(f.fat), g)}</div>
    <div class="over">${t('Optional: a unit, e.g. bowl = 250 g', 'רשות: יחידה, למשל קערה = 250 ג׳')}</div>
    <div class="row" style="gap:8px">${inp('cf-unit', t('Unit', 'יחידה'), f.unitEn || '', '', 'text')}${inp('cf-ug', t('Weight', 'משקל'), v(f.unitG), g)}</div>
  </div>`, [
    ...(f.id ? [{ label: t('Delete', 'מחיקה'), cls: 'danger', fn: () => {
      dialog(t(`Delete ${f.en}?`, `למחוק את ${f.en}?`), `<p class="muted">${t('It will be removed from your list. Food you already logged stays.', 'המאכל יוסר מהרשימה. מה שכבר רשמת יישאר.')}</p>`,
        [{ label: t('Cancel', 'ביטול'), fn: () => {} }, { label: t('Delete', 'מחיקה'), cls: 'danger', fn: () => { D.customFoods = D.customFoods.filter((x) => x.id !== f.id); save(); } }]);
    } }] : []),
    { label: t('Cancel', 'ביטול'), fn: () => {} },
    { label: t('Save ✅', 'שמירה ✅'), cls: 'accent', fn: () => {
      const val = (id) => ($('#' + id)?.value || '').trim();
      const name = val('cf-name'), unit = val('cf-unit');
      const next = { id: f.id || 'my_' + Date.now(), cat: $('[data-arg^="cat:"].on')?.dataset.arg.slice(4) || 'mine', emoji: $('[data-arg^="emoji:"].on')?.dataset.arg.slice(6) || '🍽️',
        en: name, he: name, kcal: num(val('cf-kcal')), protein: num(val('cf-p')), carbs: num(val('cf-c')), fat: num(val('cf-f')), unitG: unit ? num(val('cf-ug')) : 0, unitEn: unit, unitHe: unit };
      if (!name || !(next.kcal > 0) || (unit && !(next.unitG > 0))) {
        toast(t('Add a name, calories per 100 g, and the unit weight if you set a unit', 'הוסיפו שם, קלוריות ל-100 ג׳ ומשקל יחידה אם הגדרתם יחידה'));
        return customEditor({ ...next, id: f.id });
      }
      const bad = badFood(next, next.unitG || 100); if (bad) { alertBox(bad); return customEditor({ ...next, id: f.id }); }
      D.customFoods = [next, ...(D.customFoods || []).filter((x) => x.id !== next.id)];
      if (U.common) U.common.cat = 'mine'; save(); toast(t('Saved! ⭐', 'נשמר! ⭐'));
    } },
  ]);
}
Object.assign(ACT, {
  newCustom() { customEditor({}); return 'skip'; },
  editCustom(id) { customEditor(D.customFoods.find((x) => x.id === id)); return 'skip'; },
  cfPick(arg, el) { const kind = arg.split(':')[0]; $$(`[data-arg^="${kind}:"]`).forEach((b) => b.classList.toggle('on', b === el)); return 'skip'; },
});
// read the amount before the dialog closes (dialog buttons re-render the screen)
const _dlg = ACT.dlg;
ACT.dlg = (i) => { if (AMT && $('#amt-in')) AMT.gramsAtClose = amountGrams(); return _dlg(i); };


// ============================ PET LEADERBOARD ============================
// Opt-in. Each player shares one small row in Firestore board/{uid}: a nickname they pick, the pet's name, animal and
// state, level, XP, streak and health. No food, weight, email or real name. Ranked by XP (or streak / health).
const PET_EMOJI = { dog: '🐶', cat: '🐱', fox: '🦊', bunny: '🐰', panda: '🐼', hamster: '🐹', frog: '🐸', parrot: '🦜', penguin: '🐧', camel: '🐪' };
// [emoji, English, Hebrew (he), Hebrew (she)] — same order of checks as petMood
const PET_FACES = { sleep: ['💤', 'Asleep', 'נרדם', 'נרדמה'], miss: ['🥺', 'Missing you', 'מתגעגע', 'מתגעגעת'], weak: ['🤒', 'Weak', 'חלש', 'חלשה'],
  chubby: ['🍔', 'Chubby', 'משמין', 'משמינה'], plump: ['🍩', 'A bit plump', 'עלה קצת', 'עלתה קצת'], legend: ['✨', 'Legendary', 'אגדי', 'אגדית'],
  fit: ['💪', 'Ripped', 'חטוב', 'חטובה'], happy: ['🔥', 'On fire', 'בשיא', 'בשיא'], ok: ['🙂', 'Doing fine', 'מרגיש טוב', 'מרגישה טוב'] };
function petFace(s) {
  return s.neglect > 0.75 ? 'sleep' : s.neglect > 0.35 ? 'miss' : s.under > 0.5 ? 'weak' : s.fat > 0.6 ? 'chubby' : s.fat > 0.25 ? 'plump'
    : s.stage === 'legend' ? 'legend' : s.muscle > 0.55 ? 'fit' : s.mood > 0.75 ? 'happy' : 'ok';
}
const faceLabel = (k, g) => { const f = PET_FACES[k] || PET_FACES.ok; return he ? (g === 'f' ? f[3] : f[2]) : f[1]; };
// my row, always from the real data (never the demo sliders)
function boardRow() {
  const s = petStats(), p = D.pet;
  return { nick: p.board.nick, pet: String(p.name || '').slice(0, 20), kind: p.look?.kind || 'dog', g: p.gender === 'f' ? 'f' : 'm', st: petFace(s),
    lv: s.level, xp: Math.round(s.xp), streak: s.streak, hp: s.health };
}
let boardLast = '';
async function boardPush(force) {
  if (!fb || !CLOUD.user || !D.pet?.board?.on || !D.profile) return;
  const row = boardRow(), j = JSON.stringify(row);
  if (!force && j === boardLast) return;
  await fb.fs.setDoc(fb.fs.doc(fb.db, 'board', CLOUD.user.uid), { ...row, at: Date.now() });
  boardLast = j;
}
const BOARD = { sort: 'xp', rows: null, err: '' };
async function boardLoad() {
  BOARD.rows = null; BOARD.err = '';
  try {
    const { fs, db } = fb;
    const snap = await fs.getDocs(fs.query(fs.collection(db, 'board'), fs.orderBy(BOARD.sort, 'desc'), fs.limit(50)));
    BOARD.rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    // not in the top 50: still show where I am
    const me = CLOUD.user.uid;
    if (!BOARD.rows.some((r) => r.id === me)) {
      const mine = await fs.getDoc(fs.doc(db, 'board', me));
      if (mine.exists()) {
        const r = mine.data(), above = await fs.getCountFromServer(fs.query(fs.collection(db, 'board'), fs.where(BOARD.sort, '>', r[BOARD.sort])));
        BOARD.rows.push({ id: me, ...r, rank: above.data().count + 1 });
      }
    }
  } catch (e) { console.error(e); BOARD.err = /permission/i.test(e.code || e.message || '') ? 'rules' : 'net'; }
}
function boardDialog() {
  const p = D.pet, me = CLOUD.user?.uid;
  const title = t('🏆 Pet leaderboard', '🏆 טבלת המובילים');
  if (!CLOUD.user) {
    return dialog(title, `<p>${t('The leaderboard is for players with a Kalo account. Sign in with Google in Settings, then come back to join.', 'טבלת המובילים מיועדת למשתמשים עם חשבון Kalo. התחברו עם Google בהגדרות וחזרו להצטרף.')}</p>`,
      [{ label: t('Close', 'סגירה'), fn: () => {} }, { label: t('Open Settings', 'להגדרות'), cls: 'accent', fn: () => { U.tab = 'settings'; } }]);
  }
  if (!p.board?.on) {
    U.bnick ??= p.board?.nick || '';
    return dialog(title, `<p class="small" style="margin-top:0">${t(`Compete with other Kalo players: who keeps their pet the healthiest and highest level? Everyone sees each pet as an emoji with its mood right now.`, `מתחרים עם משתמשי Kalo אחרים: מי שומר על החיה הכי בריאה ובדרגה הכי גבוהה? כולם רואים את החיה של כל אחד כאימוג׳י עם המצב שלה עכשיו.`)}</p>
      ${field(t('Your nickname on the board', 'הכינוי שלך בטבלה'), 'bnick', U.bnick, { type: 'text', id: 'b-nick', ph: t('e.g. GymFox', 'למשל: שועל_הכושר') })}
      <div class="lb-share small"><b>${t('Shared with other players:', 'מה רואים שחקנים אחרים:')}</b> ${t('the nickname, your pet’s name, animal and mood, level, XP, streak and health.', 'הכינוי, השם של החיה, סוג החיה ומצב הרוח שלה, רמה, נקודות, רצף ובריאות.')}<br>
        <b>${t('Never shared:', 'לא משותף לעולם:')}</b> ${t('what you eat, your weight, your email or real name. You can leave any time.', 'מה שאתם אוכלים, המשקל, המייל או השם האמיתי. אפשר לצאת בכל רגע.')}</div>`,
      [{ label: t('Not now', 'לא עכשיו'), fn: () => {} }, { label: t('Join 🏆', 'הצטרפות 🏆'), cls: 'accent', fn: boardJoin }]);
  }
  const medal = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}`;
  const val = (r) => BOARD.sort === 'streak' ? `🔥 ${r.streak}` : BOARD.sort === 'hp' ? `❤️ ${r.hp}` : `⭐ ${grouped(r.xp)}`;
  const seg = `<div class="seg lb-seg">${[['xp', t('⭐ XP', '⭐ נקודות')], ['streak', t('🔥 Streak', '🔥 רצף')], ['hp', t('❤️ Health', '❤️ בריאות')]].map(([k, l]) => `<button class="${BOARD.sort === k ? 'on' : ''}" data-a="boardSort" data-arg="${k}">${l}</button>`).join('')}</div>`;
  let list;
  if (BOARD.err) list = `<div class="muted center small" style="padding:20px 6px">${BOARD.err === 'rules' ? t('The leaderboard isn’t switched on on the server yet.', 'טבלת המובילים עוד לא הופעלה בשרת.') : t('Couldn’t load the leaderboard. Check your connection.', 'לא הצלחנו לטעון את הטבלה. בדקו את החיבור.')}</div>`;
  else if (!BOARD.rows) list = `<div class="center" style="padding:28px"><div class="spinner" style="margin:auto"></div></div>`;
  else list = `<div class="lb">${BOARD.rows.map((r, i) => `${r.rank ? '<div class="lb-gap">⋯</div>' : ''}<div class="lb-row${r.id === me ? ' me' : ''}${!r.rank && i < 3 ? ' top' : ''}">
      <span class="lb-rank">${r.rank ? r.rank : medal(i)}</span>
      <span class="lb-pet" title="${esc(faceLabel(r.st, r.g))}">${PET_EMOJI[r.kind] || '🐾'}<i>${(PET_FACES[r.st] || PET_FACES.ok)[0]}</i></span>
      <span class="lb-who"><b>${esc(r.nick)}${r.id === me ? ` <span class="lb-you">${t('you', 'את/ה')}</span>` : ''}</b><span class="muted tiny">${esc(r.pet)} · ${esc(faceLabel(r.st, r.g))} · ${t('Lv', 'רמה')} ${r.lv}</span></span>
      <span class="lb-val">${val(r)}</span></div>`).join('')}
      ${BOARD.rows.length < 2 ? `<div class="muted small center" style="padding:12px 6px">${t('You’re the first one here! Tell your friends to join from their pet card 🐾', 'את/ה הראשון/ה כאן! ספרו לחברים להצטרף מכרטיס החיה שלהם 🐾')}</div>` : ''}</div>`;
  dialog(title, seg + list, [{ label: t('Leave', 'יציאה מהטבלה'), cls: 'danger', fn: boardLeave }, { label: t('Close', 'סגירה'), cls: 'accent', fn: () => {} }]);
}
async function boardOpen() {
  boardDialog();
  if (!CLOUD.user || !D.pet?.board?.on) return;
  await boardPush().catch(() => {});
  await boardLoad();
  if (U.dialog?.title?.includes('🏆')) boardDialog();
}
async function boardJoin() {
  const nick = String(U.bnick || '').trim().replace(/\s+/g, ' ').slice(0, 20);
  if (nick.length < 2) { toast(t('Pick a nickname (2+ letters)', 'בחרו כינוי (לפחות 2 תווים)')); boardDialog(); return; }
  D.pet.board = { on: true, nick }; U.bnick = null; save();
  try { await boardPush(true); toast(t('You’re on the board 🏆', 'נכנסתם לטבלה 🏆')); }
  catch (e) { console.error(e); BOARD.err = /permission/i.test(e.code || e.message || '') ? 'rules' : 'net'; }
  boardOpen();
}
async function boardLeave() {
  D.pet.board = { ...D.pet.board, on: false }; save(); boardLast = '';
  try { await fb.fs.deleteDoc(fb.fs.doc(fb.db, 'board', CLOUD.user.uid)); toast(t('You left the leaderboard', 'יצאתם מטבלת המובילים')); }
  catch (e) { console.error(e); }
}
ACT.petBoard = () => { BOARD.rows = null; BOARD.err = ''; if (CLOUD.status === 'off' && !fb) fbInit(); boardOpen(); return 'skip'; };
ACT.boardSort = (k) => { BOARD.sort = k; BOARD.rows = null; boardDialog(); boardLoad().then(() => { if (U.dialog?.title?.includes('🏆')) boardDialog(); }); return 'skip'; };

// ============================ events ============================
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  // clicks inside a sheet/dialog shouldn't trigger the scrim's close action
  const stop = e.target.closest('[data-stop]');
  if (stop && !stop.contains(el)) return;
  if (stop && el.contains(stop)) return;
  const fn = ACT[el.dataset.a]; if (!fn) return;
  e.preventDefault();
  const r = fn(el.dataset.arg, el);
  if (r instanceof Promise) r.then((v) => { if (v !== 'skip') render(); });
  else if (r !== 'skip') render();
});
function openShortcut(go) {
  if (go === 'widget') { U.tab = 'settings'; render(); setTimeout(() => $('#acct-card')?.scrollIntoView({ block: 'center' }), 300); }
  else if (go === 'scan') openScanner(false);
  else if (go === 'pet') { U.tab = petOn() && D.pet ? 'pet' : 'home'; render(); }
  else if (go === 'find') { ACT.openAdd(); render(); }
  else if (go === 'weight') ACT.logWeight();
  // the camera can only open from a tap, so ask for one
  else if (go === 'snap') dialog(t('Snap your meal 📸', 'צילום ארוחה 📸'), '', [{ label: t('Cancel', 'ביטול'), fn: () => {} }, { label: t('📸 Take photo', '📸 צלמו'), cls: 'accent', fn: () => ACT.snapMeal() }]);
}
// ---- Android back button: close whatever is on top instead of leaving the app ----
// the top layer to close, as the action its own ← / close button runs
function backAction() {
  if (U.busy) return 'wait';
  if (U.loot) return U.loot.stage === 'open' ? 'lootClose' : 'wait';
  if (U.viewer) return 'closeViewer';
  if (U.dialog) return 'dlgDismiss';
  if (U.scanner) return 'closeScanner';
  if (U.sheet) return 'closeSheet';
  if (U.ob) return (U.ob.step > 0 || D.profile) ? 'obBack' : null;
  if (!D.profile) return null;
  if (U.common) return 'closeCommon';
  if (U.review) return 'cancelReview';
  if (U.find) return 'closeFind';
  if (U.editor) return 'closeEditor';
  if (U.tab !== 'home') return 'home';
  return null;
}
ACT.home = () => { U.tab = 'home'; };
ACT.jump = (id) => { const el = document.getElementById(id); if (el) { el.scrollIntoView({ behavior: REDUCED.matches ? 'auto' : 'smooth', block: 'start' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } return 'skip'; };
let backSkip = false;
// keep one extra history entry while there's something to go back from
function syncBack() {
  if (backSkip) return; // a history.back() of ours is still on its way
  const want = !!backAction(), have = !!history.state?.kalo;
  if (want && !have) history.pushState({ kalo: 1 }, '');
  else if (!want && have) { backSkip = true; history.back(); }
}
addEventListener('popstate', () => {
  if (backSkip) { backSkip = false; syncBack(); return; }
  const a = backAction();
  if (!a) return;
  if (a === 'wait') { history.pushState({ kalo: 1 }, ''); return; }
  const r = ACT[a]();
  if (r instanceof Promise) r.then((v) => { if (v !== 'skip') render(); else syncBack(); });
  else if (r !== 'skip') render(); else syncBack();
});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.bind) {
    const path = el.dataset.bind.split('.');
    let o = U; for (let i = 0; i < path.length - 1; i++) o = o[isNaN(path[i]) ? path[i] : +path[i]];
    o[path[path.length - 1]] = el.type === 'checkbox' ? el.checked : el.value;
  }
  if (el.dataset.live && LIVE[el.dataset.live]) LIVE[el.dataset.live]();
});
document.addEventListener('change', (e) => { if (e.target.type === 'checkbox' && e.target.dataset.bind) e.target.dispatchEvent(new Event('input', { bubbles: true })); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'scan-code') ACT.typedBarcode();
  if (e.key === 'Escape') { const a = backAction(); if (a && a !== 'wait' && a !== 'obBack') { e.preventDefault(); const r = ACT[a](); if (r instanceof Promise) r.then((v) => v !== 'skip' && render()); else if (r !== 'skip') render(); } }
});

// keep "today" honest: jump back to the real day when the app is reopened or the date changes
let hiddenAt = 0, realToday = today();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  const tdy = today();
  if (tdy !== realToday || Date.now() - hiddenAt > 5 * 60000) { realToday = tdy; U.day = tdy; if (!U.review && !U.editor && !U.dialog) render(); }
});
setInterval(() => { const tdy = today(); if (tdy !== realToday) { realToday = tdy; U.day = tdy; if (!U.review && !U.editor && !U.dialog) render(); } }, 30000);

// ============================ boot ============================
(async () => {
  try {
    await DB.open();
    const saved = await DB.get('state');
    if (saved) { D = Object.assign(defaults(), saved); D.settings = Object.assign(defaults().settings, saved.settings || {}); }
    if (D.profile && !D.startDate) D.startDate = today();
    navigator.storage?.persist?.();
    if (D.cloudUid) fbInit().catch(() => {});
  } catch (e) {
    console.error(e);
  }
  D.settings.provider = 'kalo'; delete D.settings.geminiKey; delete D.settings.claudeKey; // only the built-in Kalo AI now
  if (cleanFoods()) { save(); setTimeout(() => toast(t('Removed an entry with impossible numbers', 'הוסר רישום עם מספרים לא אפשריים')), 1500); }
  U.ob = D.profile ? null : undefined;
  if (!D.profile) U.ob = null;
  render();
  // long-press shortcuts on the app icon: ?go=scan|snap|find|weight
  const go = new URLSearchParams(location.search).get('go');
  if (go) { history.replaceState(history.state, '', location.pathname); if (go === 'delete') { wantDelete = true; if (D.profile) { U.tab = 'settings'; render(); } } else if (D.profile) openShortcut(go); }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
