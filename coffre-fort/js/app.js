import * as store from './store.js';
import { openEditor, closeEditor, editorBusy, editorDraft, editorOpen, loadVideo } from './editor.js';
import { openWheel, closeWheel, wheelSpinning } from './wheel.js';
import { openFeed, closeFeed, feedPlaying } from './feed.js';

// Doit être identique au numéro de version.json (les deux changent à chaque mise en ligne).
const VERSION = '22';

const $ = (s) => document.querySelector(s);
const show = (id) => document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
// Son : coupé par défaut, et l'appli se mélange aux autres sons du téléphone
// (on peut écouter sa musique en regardant les vidéos). Si on remet le son, il reste
// activé jusqu'à la fermeture de l'appli.
let soundOn = false;
function setSound(on) {
  soundOn = on;
  try { if (navigator.audioSession) navigator.audioSession.type = on ? 'auto' : 'ambient'; } catch { /* rien */ }
}
setSound(false);
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;

const state = {
  items: [], albums: [], filter: 'albums', album: null,
  selecting: false, sel: new Set(), pickFor: null,
  thumbs: new Map(), // id -> objectURL (révoquées au verrouillage)
  viewIndex: -1, viewUrl: null,
  busy: false, importing: 0, suspendLock: 0, lastActive: Date.now(), hiddenAt: 0,
  lastDraft: null,
};

// Préférences non secrètes (aucune donnée personnelle)
const ls = (k, d) => { const v = localStorage.getItem(k); return v == null ? d : v; };
const PREF = {
  get mode() { return ls('cf-len', '6'); }, set mode(v) { localStorage.setItem('cf-len', v); },
  get idle() { return +ls('cf-idle', 3); }, set idle(v) { localStorage.setItem('cf-idle', v); },
  get grace() { return +ls('cf-grace', 0); }, set grace(v) { localStorage.setItem('cf-grace', v); },
  get loop() { return ls('cf-loop', '1') === '1'; }, set loop(v) { localStorage.setItem('cf-loop', v ? '1' : '0'); },
  get fill() { return false; }, set fill(v) { /* l'image est toujours affichée en entier */ },
  get wipe() { return ls('cf-wipe', '0') === '1'; }, set wipe(v) { localStorage.setItem('cf-wipe', v ? '1' : '0'); },
};
// Sauvegarde : date de la dernière, date du dernier changement, fréquence du rappel (jours, 0 = jamais)
const BACKUP = {
  get last() { return +ls('cf-lastbackup', 0); }, set last(v) { localStorage.setItem('cf-lastbackup', v); },
  get changed() { return +ls('cf-changed', 0); },
  get every() { return +ls('cf-backup-every', 7); }, set every(v) { localStorage.setItem('cf-backup-every', v); },
  get snooze() { return +ls('cf-backup-snooze', 0); }, set snooze(v) { localStorage.setItem('cf-backup-snooze', v); },
};
const markChanged = () => { localStorage.setItem('cf-changed', Date.now()); updateBackupBanner(); };
const modeLabel = (m) => (m === 'pw' ? 'mot de passe' : `code à ${m} chiffres`);

// ---------- Petits outils d'interface ----------
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}
function busy(text, pct) {
  state.busy = text != null;
  $('#busy').classList.toggle('hidden', text == null);
  if (text != null) {
    $('#busy-text').textContent = text;
    $('#busy-bar').parentElement.style.display = pct == null ? 'none' : '';
    $('#busy-bar').style.width = ((pct || 0) * 100) + '%';
  }
}
function openSheet(build) {
  const sheet = $('#sheet'), card = $('#sheet-card');
  card.innerHTML = '';
  $('#toast').classList.remove('show');
  return new Promise((resolve) => {
    const close = (v) => { sheet.classList.add('hidden'); sheet.onclick = null; resolve(v); };
    sheet.onclick = (e) => { if (e.target === sheet) close(null); };
    build(card, close);
    sheet.classList.remove('hidden');
  });
}
function row(label, { value = '', danger = false, icon = '' } = {}) {
  const b = document.createElement('button');
  b.className = 'row' + (danger ? ' danger' : '');
  b.innerHTML = `${icon}<span class="lbl"></span><span class="v"></span>`;
  b.querySelector('.lbl').textContent = label;
  b.querySelector('.v').textContent = value;
  return b;
}
const heading = (card, text) => { const h = document.createElement('h3'); h.textContent = text; card.appendChild(h); };
const group = (card) => { const g = document.createElement('div'); g.className = 'group'; card.appendChild(g); return g; };
function choose(title, options) {
  return openSheet((card, close) => {
    heading(card, title);
    const g = group(card);
    for (const [id, label, danger] of options) { const b = row(label, { danger }); b.onclick = () => close(id); g.appendChild(b); }
    const cancel = row('Annuler'); cancel.onclick = () => close(null); group(card).appendChild(cancel);
  });
}
async function confirmBox(title, okLabel = 'Confirmer', danger = true) {
  return (await choose(title, [['ok', okLabel, danger]])) === 'ok';
}
function promptText(title, initial = '', okLabel = 'OK', { placeholder = "Nom de l'album", numeric = false } = {}) {
  return openSheet((card, close) => {
    heading(card, title);
    const input = Object.assign(document.createElement('input'), { className: 'field', value: initial, maxLength: 60, placeholder });
    if (numeric) { input.inputMode = 'numeric'; input.type = 'number'; input.min = 2; input.max = 100; }
    const btns = document.createElement('div'); btns.className = 'btns';
    const cancel = Object.assign(document.createElement('button'), { textContent: 'Annuler' });
    const ok = Object.assign(document.createElement('button'), { textContent: okLabel, className: 'main' });
    const submit = () => { const v = input.value.trim(); if (v) close(v); else input.focus(); };
    cancel.onclick = () => close(null); ok.onclick = submit;
    input.onkeydown = (e) => { if (e.key === 'Enter') submit(); };
    btns.append(cancel, ok);
    card.append(input, btns);
    setTimeout(() => input.focus(), 50);
  });
}
const ui = { toast, busy, choose, confirm: confirmBox };

// ---------- Saisie du code (pavé ou mot de passe) ----------
function buildEntry({ padEl, dotsEl, formEl, mode, onDone }) {
  const pw = mode === 'pw';
  padEl.classList.toggle('hidden', pw);
  dotsEl.classList.toggle('hidden', pw);
  formEl.classList.toggle('hidden', !pw);
  const entry = {
    locked: false, press: () => {}, error() {
      const el = pw ? formEl : dotsEl;
      el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); navigator.vibrate?.(200);
    },
    focus() { if (pw) setTimeout(() => formEl.querySelector('input').focus(), 60); },
  };
  if (pw) {
    const input = formEl.querySelector('input');
    input.value = '';
    padEl.innerHTML = ''; dotsEl.innerHTML = '';
    formEl.onsubmit = (e) => {
      e.preventDefault();
      if (entry.locked || !input.value) return;
      const v = input.value; input.value = ''; onDone(v);
    };
    entry.focus();
    return entry;
  }
  formEl.onsubmit = null;
  const length = +mode;
  let value = '';
  const paint = () => {
    dotsEl.innerHTML = '';
    for (let i = 0; i < length; i++) { const d = document.createElement('i'); if (i < value.length) d.className = 'on'; dotsEl.appendChild(d); }
  };
  padEl.innerHTML = '';
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del']) {
    const b = document.createElement('button');
    if (k === 'del') { b.className = 'ghost'; b.setAttribute('aria-label', 'Effacer'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1Z"/><path d="m16 9-5 6M11 9l5 6"/></svg>'; }
    else if (!k) b.className = 'blank';
    else b.textContent = k;
    b.onclick = () => entry.press(k);
    padEl.appendChild(b);
  }
  entry.press = (k) => {
    if (entry.locked || !k) return;
    if (k === 'del') value = value.slice(0, -1);
    else if (/^\d$/.test(k) && value.length < length) value += k;
    paint();
    if (value.length === length) { const v = value; entry.locked = true; setTimeout(() => { value = ''; paint(); entry.locked = false; onDone(v); }, 120); }
  };
  paint();
  return entry;
}

let activePad = null;
document.addEventListener('keydown', (e) => {
  if (!activePad || e.target.tagName === 'INPUT') return;
  if (/^[0-9]$/.test(e.key)) activePad.press(e.key);
  else if (e.key === 'Backspace') activePad.press('del');
});

// Fenêtre de saisie d'un code (changer le code, confirmer, restaurer).
function askPin(title, sub, { mode = PREF.mode } = {}) {
  return new Promise((resolve) => {
    const m = $('#pinmodal');
    $('#pm-title').textContent = title; $('#pm-sub').textContent = sub; $('#pm-msg').textContent = '';
    const prev = activePad;
    const finish = (v) => { m.classList.add('hidden'); activePad = prev; resolve(v); };
    activePad = buildEntry({ padEl: $('#pm-pad'), dotsEl: $('#pm-dots'), formEl: $('#pm-pw'), mode, onDone: finish });
    $('#pm-close').onclick = () => finish(null);
    m.classList.remove('hidden');
    activePad.focus();
  });
}

// ---------- Écran du code ----------
const FAILS = {
  get n() { return +ls('cf-fails', 0); }, set n(v) { localStorage.setItem('cf-fails', v); },
  get until() { return +ls('cf-until', 0); }, set until(v) { localStorage.setItem('cf-until', v); },
};

let lockTimer;
function lockCountdown(entry) {
  clearInterval(lockTimer);
  const tick = () => {
    const left = Math.ceil((FAILS.until - Date.now()) / 1000);
    if (left <= 0) { clearInterval(lockTimer); entry.locked = false; $('#lock-msg').textContent = ''; return; }
    entry.locked = true;
    $('#lock-msg').textContent = `Trop d'essais. Réessaie dans ${left >= 60 ? Math.ceil(left / 60) + ' min' : left + ' s'}`;
  };
  tick();
  lockTimer = setInterval(tick, 1000);
}

async function showLock() {
  show('lock');
  $('#privacy').classList.add('hidden');
  const first = !(await store.hasPin());
  $('#lock-msg').textContent = '';
  $('#lock-len').classList.toggle('hidden', !first);
  $('#lock-strength').classList.add('hidden');
  if (first) setupFlow(); else unlockFlow();
}

function unlockFlow() {
  $('#lock-title').textContent = 'Coffre';
  const sub = PREF.mode === 'pw' ? 'Entre ton mot de passe' : 'Entre ton code';
  $('#lock-sub').textContent = sub;
  const entry = buildEntry({
    padEl: $('#lock-pad'), dotsEl: $('#lock-dots'), formEl: $('#lock-pw'), mode: PREF.mode,
    onDone: async (pin) => {
      entry.locked = true;
      $('#lock-sub').textContent = 'Ouverture…';
      $('#lock-msg').textContent = '';
      const ok = await store.unlock(pin);
      $('#lock-sub').textContent = sub;
      entry.locked = false;
      if (ok) { FAILS.n = 0; FAILS.until = 0; enterVault(); return; }
      entry.error();
      entry.focus();
      const n = ++FAILS.n;
      if (PREF.wipe && n >= 10) {
        await store.wipeAll();
        FAILS.n = 0; FAILS.until = 0;
        localStorage.removeItem('cf-resume');
        toast('10 codes faux : le coffre a été effacé');
        showLock();
        return;
      }
      const wipeWarn = PREF.wipe ? ` Effacement du coffre dans ${plural(10 - n, 'essai')}.` : '';
      if (n >= 5) { FAILS.until = Date.now() + Math.min(30000 * 2 ** (n - 5), 15 * 60000); lockCountdown(entry); if (wipeWarn) toast(wipeWarn.trim()); }
      else $('#lock-msg').textContent = (PREF.mode === 'pw' ? 'Mot de passe incorrect.' : 'Code incorrect.') + wipeWarn;
    },
  });
  activePad = entry;
  if (FAILS.until > Date.now()) lockCountdown(entry);
}

const STRENGTH = {
  4: 'Code court : pratique mais plus facile à deviner.',
  6: 'Bon compromis. Pour une sécurité maximale, choisis un mot de passe.',
  8: 'Très bon niveau de protection.',
  pw: 'Le plus sûr : au moins 8 caractères, avec lettres, chiffres et symboles.',
};
function setupFlow() {
  let mode = '6', first = null, entry;
  const lenBox = $('#lock-len');
  const start = () => {
    first = null;
    $('#lock-title').textContent = 'Bienvenue';
    $('#lock-sub').textContent = `Choisis un ${modeLabel(mode)} pour protéger ton coffre`;
    $('#lock-strength').textContent = STRENGTH[mode];
    $('#lock-strength').classList.remove('hidden');
    lenBox.classList.remove('hidden');
    lenBox.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.len === mode));
    entry = buildEntry({ padEl: $('#lock-pad'), dotsEl: $('#lock-dots'), formEl: $('#lock-pw'), mode, onDone });
    activePad = entry;
  };
  const onDone = async (pin) => {
    if (!first) {
      if (mode === 'pw' && pin.length < 6) { entry.error(); $('#lock-msg').textContent = 'Au moins 6 caractères'; entry.focus(); return; }
      first = pin;
      $('#lock-sub').textContent = `Retape le même ${mode === 'pw' ? 'mot de passe' : 'code'} pour confirmer`;
      $('#lock-msg').textContent = '';
      lenBox.classList.add('hidden');
      $('#lock-strength').classList.add('hidden');
      entry.focus();
      return;
    }
    if (pin !== first) { entry.error(); start(); $('#lock-msg').textContent = 'Les deux ne sont pas identiques, recommence'; return; }
    entry.locked = true;
    $('#lock-sub').textContent = 'Création du coffre…';
    await store.createPin(pin);
    PREF.mode = mode;
    entry.locked = false;
    FAILS.n = 0; FAILS.until = 0;
    enterVault();
    toast('Coffre créé. Sans ton code, personne ne peut l’ouvrir : ne l’oublie pas.');
  };
  lenBox.querySelectorAll('button').forEach((b) => { b.onclick = () => { mode = b.dataset.len; $('#lock-msg').textContent = ''; start(); }; });
  start();
}

async function enterVault() {
  activePad = null;
  state.lastActive = Date.now();
  protectStorage();
  store.cleanup().catch(() => {});
  show('gallery');
  await refresh();
  await resume();
  setTimeout(repairVideoThumbs, 1500);
  remindBackup();
}

// Demande au navigateur de ne jamais effacer les données du coffre.
async function protectStorage() {
  try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch { /* rien */ }
}

async function lockNow() {
  if (!store.isUnlocked()) return;
  await saveDraft(true);
  saveResume();
  await closeWheel();
  closeFeed();
  closeEditor();
  closeViewer(true);
  clearViewCache();
  store.lock();
  for (const u of state.thumbs.values()) URL.revokeObjectURL(u);
  state.thumbs.clear();
  state.items = []; state.albums = [];
  setSelecting(false);
  $('#grid').innerHTML = '';
  $('#sheet').classList.add('hidden');
  $('#pinmodal').classList.add('hidden');
  busy(null);
  if (updateReady) { applyUpdate(); return; }
  showLock();
}

// ---------- Mises à jour : l'appli se met à jour toute seule, les photos ne bougent pas ----------
// (elles sont dans le stockage du téléphone, pas dans les fichiers de l'appli).
let updateReady = false;
async function checkUpdate() {
  if (location.protocol === 'file:') return;
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    const { version } = await r.json();
    if (!version || version === VERSION) return;
    updateReady = version;
    navigator.serviceWorker?.getRegistration?.().then((reg) => reg?.update()).catch(() => {});
    if (!store.isUnlocked()) applyUpdate(); // écran du code : on recharge tout de suite, rien à perdre
    else $('#update-bar').classList.remove('hidden');
  } catch { /* hors ligne */ }
}
function applyUpdate() {
  if (sessionStorage.getItem('cf-upd') === updateReady) { showLock(); return; } // une seule fois, pas de boucle
  sessionStorage.setItem('cf-upd', updateReady);
  location.reload();
}
$('#update-bar').onclick = async () => {
  $('#update-bar').classList.add('hidden');
  busy('Mise à jour…');
  await saveDraft(true);
  saveResume();
  await closeWheel();
  applyUpdate();
};
setInterval(checkUpdate, 30 * 60000);

// ---------- Verrouillage automatique ----------
document.addEventListener('visibilitychange', () => {
  if (!store.isUnlocked()) return;
  if (document.hidden) {
    saveResume();
    saveDraft();
    if (state.suspendLock) return;
    $('#privacy').classList.remove('hidden'); // masque le contenu dans la liste des applis
    state.hiddenAt = Date.now();
    if (PREF.grace === 0 && !state.busy && !state.importing) lockNow();
  } else {
    checkUpdate();
    if (!state.suspendLock && state.hiddenAt && Date.now() - state.hiddenAt > PREF.grace * 1000 && !state.busy && !state.importing) lockNow();
    state.hiddenAt = 0;
    $('#privacy').classList.add('hidden');
  }
});
addEventListener('pagehide', () => { saveResume(); });
['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((ev) => addEventListener(ev, () => { state.lastActive = Date.now(); }, { passive: true }));
setInterval(() => {
  if (!store.isUnlocked() || state.busy || state.importing || state.suspendLock || editorBusy() || wheelSpinning()) return;
  const v = $('#v-stage video');
  if ((v && !v.paused) || feedPlaying()) { state.lastActive = Date.now(); return; }
  if (Date.now() - state.lastActive > PREF.idle * 60000) lockNow();
}, 10000);

// Pendant un choix de fichier ou un partage, le téléphone peut masquer la page : on ne verrouille pas.
function holdLock() {
  state.suspendLock++;
  const release = () => { window.removeEventListener('focus', release); setTimeout(() => { if (state.suspendLock) state.suspendLock--; $('#privacy').classList.add('hidden'); }, 1500); };
  window.addEventListener('focus', release);
}
async function withoutAutoLock(fn) {
  state.suspendLock++;
  try { return await fn(); } finally {
    setTimeout(() => { state.suspendLock = Math.max(0, state.suspendLock - 1); $('#privacy').classList.add('hidden'); }, 800);
  }
}

// ---------- Reprise : on retrouve tout comme on l'a laissé ----------
function saveResume() {
  if (!store.isUnlocked()) return;
  const it = currentItem();
  localStorage.setItem('cf-resume', JSON.stringify({
    filter: state.filter, album: state.album,
    view: $('#viewer').classList.contains('active') && it ? it.id : $('#wheel').classList.contains('active') ? 'wheel' : null,
    scroll: $('#grid').scrollTop, t: Date.now(),
  }));
}
async function saveDraft(force) {
  if (!store.isUnlocked() || !editorOpen()) return;
  const d = editorDraft();
  const json = JSON.stringify(d);
  if (!force && json === state.lastDraft) return;
  state.lastDraft = json;
  try { if (d) await store.putSecret('draft', d); } catch { /* rien */ }
}
async function clearDraft() {
  state.lastDraft = null;
  try { await store.delSecret('draft'); } catch { /* rien */ }
}
setInterval(() => saveDraft(), 3000);

async function resume() {
  let r = {};
  try { r = JSON.parse(localStorage.getItem('cf-resume') || '{}'); } catch { /* rien */ }
  // En arrivant sur l'appli : la page des albums. On ne reprend là où on était
  // que si on vient juste de la quitter (moins d'une minute, ex. mise à jour).
  if (!(r.t && Date.now() - r.t < 60000)) r = { filter: 'albums' };
  if (r.album && albumExists(r.album)) { state.filter = 'albums'; state.album = r.album; }
  else if (['all', 'image', 'video', 'fav', 'albums'].includes(r.filter)) state.filter = r.filter;
  renderGrid();
  $('#grid').scrollTop = r.scroll || 0;
  const draft = await store.getSecret('draft');
  if (draft && state.items.some((i) => i.id === draft.itemId)) {
    state.lastDraft = JSON.stringify(draft);
    const it = state.items.find((i) => i.id === draft.itemId);
    await startEditor(it, draft);
    toast('Retouche en cours retrouvée');
    return;
  }
  if (r.view === 'wheel') { await startWheel(); return; }
  if (r.view) {
    const idx = visibleItems().findIndex((i) => i.id === r.view);
    if (idx >= 0) openViewer(idx, { noFullscreen: true });
  }
}

// ---------- Roue des prénoms ----------
async function startWheel() {
  const data = await store.getSecret('wheel');
  show('wheel');
  openWheel({
    data,
    save: (d) => (store.isUnlocked() ? store.putSecret('wheel', d) : null),
    ask: (t) => confirmBox(t, 'Oui', false),
    prompt: (t, v) => promptText(t, v, 'OK', { placeholder: 'Nombre de prénoms', numeric: true }),
  });
  saveResume();
}
$('#btn-wheel').onclick = () => startWheel();

// ---------- Défilement à l'infini ----------
// On choisit les albums (dossiers) à faire défiler ; le choix est retenu pour la prochaine fois.
function feedSelection() {
  try { const v = JSON.parse(localStorage.getItem('cf-feed-sel') || 'null'); if (Array.isArray(v)) return v.filter(albumExists); } catch { /* rien */ }
  return null; // null = tout
}
function pickFeedAlbums() {
  const all = [DEFAULT_ALBUM, ...sortedAlbums().map((a) => a.id)];
  const saved = feedSelection();
  const sel = new Set(state.album ? [state.album] : saved && saved.length ? saved : all);
  return openSheet((card, close) => {
    heading(card, 'Que faire défiler ?');
    const g = group(card);
    const ticks = new Map();
    const tickEl = (on) => { const t = document.createElement('span'); t.className = 'tick' + (on ? ' on' : ''); return t; };
    const allRow = row('Tout');
    const allTick = tickEl(false); allRow.appendChild(allTick);
    g.appendChild(allRow);
    const count = (id) => albumItems(id).filter((i) => !i.pending).length;
    const go = Object.assign(document.createElement('button'), { className: 'main' });
    const refresh = () => {
      for (const [id, t] of ticks) t.classList.toggle('on', sel.has(id));
      allTick.classList.toggle('on', all.every((id) => sel.has(id)));
      const n = new Set(state.items.filter((it) => !it.pending && [...sel].some((id) => albumItems(id).includes(it)))).size;
      go.textContent = n ? `Lancer (${plural(n, 'élément')})` : 'Choisis au moins un album';
      go.disabled = !n;
    };
    allRow.onclick = () => { const on = !all.every((id) => sel.has(id)); for (const id of all) on ? sel.add(id) : sel.delete(id); refresh(); };
    const g2 = group(card);
    for (const id of all) {
      const r = row(albumName(id), { value: String(count(id)) });
      const t = tickEl(sel.has(id)); r.appendChild(t); ticks.set(id, t);
      r.onclick = () => { sel.has(id) ? sel.delete(id) : sel.add(id); refresh(); };
      g2.appendChild(r);
    }
    const btns = document.createElement('div'); btns.className = 'btns';
    const cancel = Object.assign(document.createElement('button'), { textContent: 'Annuler' });
    cancel.onclick = () => close(null);
    go.onclick = () => {
      const ids = [...sel];
      if (!state.album) localStorage.setItem('cf-feed-sel', JSON.stringify(all.every((id) => sel.has(id)) ? null : ids));
      close(ids);
    };
    btns.append(cancel, go);
    card.appendChild(btns);
    refresh();
  });
}
function feedItems(ids) {
  const set = new Set();
  for (const id of ids) for (const it of albumItems(id)) if (!it.pending) set.add(it);
  return [...set];
}
async function startFeed() {
  if (state.selecting) setSelecting(false);
  const ids = await pickFeedAlbums();
  if (!ids) return;
  const items = feedItems(ids);
  if (!items.length) { toast('Rien à faire défiler ici'); return; }
  show('feed');
  openFeed({
    items, fill: PREF.fill, muted: !soundOn, onSound: (on) => setSound(on),
    getData: (id) => store.getData(id),
    isFav: (id) => !!state.items.find((i) => i.id === id)?.fav,
    onFav: (id, on) => { const it = state.items.find((i) => i.id === id); if (it) { it.fav = on; setMeta(it); } },
    onClose: () => { show('gallery'); renderGrid(); },
    onAlbums: () => { closeFeed(); show('gallery'); renderGrid(); startFeed(); },
  });
}
$('#btn-feed').onclick = () => startFeed();
$('#w-back').onclick = async () => { await closeWheel(); show('gallery'); saveResume(); };

// ---------- Données ----------
async function refresh() {
  [state.items, state.albums] = await Promise.all([store.listItems(), store.getAlbums()]);
  // Albums perdus (ancien bug d'enregistrement) : on les recrée à partir des photos.
  const known = new Set(state.albums.map((a) => a.id)), lost = [];
  for (const it of state.items) for (const id of it.albums || []) if (!known.has(id)) { known.add(id); lost.push(id); }
  if (lost.length) {
    lost.forEach((id, i) => state.albums.push({ id, name: lost.length > 1 ? `Album retrouvé ${i + 1}` : 'Album retrouvé', created: Date.now() }));
    try { await saveAlbums(); } catch { /* rien */ }
  }
  if (state.album && !albumExists(state.album)) state.album = null;
  renderGrid();
}

function visibleItems() {
  if (state.pickFor) return state.items.filter((it) => !(it.albums || []).includes(state.pickFor));
  if (state.album) return albumItems(state.album);
  return state.items.filter((it) =>
    state.filter === 'all' || state.filter === 'albums' ? true
      : state.filter === 'fav' ? it.fav
        : it.type.startsWith(state.filter));
}
// Album par défaut : tout ce qui n'est rangé dans aucun autre album.
// Dès qu'une photo est mise dans un album, elle en sort toute seule.
const DEFAULT_ALBUM = '__general';
const DEFAULT_NAME = 'Général';
const isDefault = (id) => id === DEFAULT_ALBUM;
const albumExists = (id) => isDefault(id) || state.albums.some((a) => a.id === id);
const albumItems = (id) => isDefault(id)
  ? state.items.filter((it) => !(it.albums || []).some((a) => state.albums.some((x) => x.id === a)))
  : state.items.filter((it) => (it.albums || []).includes(id));
const albumName = (id) => isDefault(id) ? DEFAULT_NAME : state.albums.find((a) => a.id === id)?.name || 'Album';

async function setMeta(it) {
  const { id, ...meta } = it;
  await store.updateMeta(id, meta);
  markChanged();
}
async function saveAlbums() { await store.saveAlbums(state.albums); markChanged(); }
// Un album modifié (photos ajoutées / retirées, renommé) remonte en haut. Juste l'ouvrir ne change rien.
const albumTime = (a) => a.used || a.created || 0;
const sortedAlbums = () => [...state.albums].sort((a, b) => albumTime(b) - albumTime(a));
function touchAlbum(id) {
  const a = state.albums.find((x) => x.id === id); if (!a) return;
  a.used = Date.now();
  saveAlbums().catch(() => {});
}

// ---------- Galerie ----------
const fmtDur = (t) => { t = Math.round(t || 0); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const fmtSize = (b) => !b ? '' : b > 1e9 ? (b / 1e9).toFixed(1) + ' Go' : b > 1e6 ? (b / 1e6).toFixed(1) + ' Mo' : Math.round(b / 1e3) + ' ko';
const HEART = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5C19 15.6 12 20 12 20Z"/></svg>';

function header() {
  const inAlbum = !!state.album, picking = !!state.pickFor;
  const albumList = state.filter === 'albums' && !inAlbum && !picking;
  $('#btn-back').classList.toggle('hidden', !inAlbum && !picking);
  $('#btn-album-menu').classList.toggle('hidden', !inAlbum || picking || isDefault(state.album));
  $('#btn-settings').classList.toggle('hidden', inAlbum || picking);
  $('#btn-wheel').classList.toggle('hidden', inAlbum || picking);
  $('#btn-feed').classList.toggle('hidden', picking);
  $('#btn-select').classList.toggle('hidden', albumList || picking);
  $('#filters').classList.toggle('hidden', inAlbum || picking);
  $('#fab').classList.toggle('hidden', picking);
  $('#filters').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.f === state.filter));
  if (picking) {
    $('#g-title').textContent = 'Ajouter';
    $('#count').textContent = `dans « ${albumName(state.pickFor)} »`;
  } else if (inAlbum) {
    const l = albumItems(state.album);
    $('#g-title').textContent = albumName(state.album);
    $('#count').textContent = l.length ? plural(l.length, 'élément') : '';
  } else {
    $('#g-title').textContent = 'Coffre';
    const nP = state.items.filter((i) => i.type.startsWith('image')).length;
    const nV = state.items.length - nP;
    $('#count').textContent = albumList ? plural(state.albums.length + 1, 'album')
      : state.items.length ? `${plural(nP, 'photo')} · ${plural(nV, 'vidéo')}` : '';
  }
}

let thumbObserver;
function observeThumbs() {
  thumbObserver?.disconnect();
  thumbObserver = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { thumbObserver.unobserve(e.target); loadThumb(e.target); }
  }, { root: $('#grid'), rootMargin: '400px' });
}

function renderGrid() {
  header();
  updateBackupBanner();
  const grid = $('#grid');
  grid.innerHTML = '';
  observeThumbs();
  if (state.filter === 'albums' && !state.album && !state.pickFor) return renderAlbums();
  grid.classList.remove('albums');
  const list = visibleItems();
  $('#empty').classList.toggle('hidden', list.length > 0);
  if (!list.length) {
    let t = 'Ton coffre est vide', s = 'Ajoute des photos et des vidéos avec le bouton +. Elles sont chiffrées avec ton code et restent sur ton appareil.';
    if (state.pickFor) { t = 'Tout est déjà dans cet album'; s = ''; }
    else if (isDefault(state.album)) { t = 'Tout est rangé'; s = 'Les photos et vidéos qui ne sont dans aucun album arrivent ici.'; }
    else if (state.album) { t = 'Album vide'; s = 'Touche + pour y ajouter des photos et des vidéos.'; }
    else if (state.items.length) { t = 'Rien ici'; s = state.filter === 'fav' ? 'Touche le cœur sur une photo ou une vidéo pour l’ajouter aux favoris.' : 'Aucun fichier de ce type.'; }
    $('#empty-title').textContent = t; $('#empty-sub').textContent = s;
  }
  const frag = document.createDocumentFragment();
  list.forEach((it, idx) => {
    const t = document.createElement('div');
    t.className = 'tile' + (state.sel.has(it.id) ? ' sel' : '') + (it.pending ? ' pending' : '');
    t.dataset.id = it.id;
    t.innerHTML = '<img alt="" draggable="false" decoding="async"><span class="check"></span>';
    if (it.type.startsWith('video')) t.insertAdjacentHTML('beforeend', `<span class="playmark"></span><span class="badge"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8Z"/></svg>${it.duration ? fmtDur(it.duration) : ''}</span>`);
    if (it.fav) t.insertAdjacentHTML('beforeend', `<span class="fav">${HEART}</span>`);
    t.dataset.sid = it.id;
    t.onclick = () => {
      if (longPressed) { longPressed = false; return; } // le doigt se lève après un appui long : on garde la sélection
      if (state.selecting) toggleSel(it.id, t); else openViewer(idx);
    };
    onLongPress(t, () => {
      if (!state.selecting) setSelecting(true);
      if (!state.sel.has(it.id)) toggleSel(it.id, t);
      dragSel = true; // en gardant le doigt posé, on peut glisser sur d'autres photos
    });
    frag.appendChild(t);
    thumbObserver.observe(t);
  });
  grid.appendChild(frag);
}

// Appui long : vibre et lance l'action ; un petit mouvement (défilement) l'annule.
let longPressed = false, dragSel = false;
function onLongPress(el, fn) {
  let timer, sx = 0, sy = 0;
  el.addEventListener('pointerdown', (e) => {
    longPressed = false; sx = e.clientX; sy = e.clientY;
    clearTimeout(timer);
    timer = setTimeout(() => { longPressed = true; navigator.vibrate?.(15); fn(); }, 450);
  });
  el.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) clearTimeout(timer); });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => clearTimeout(timer));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
// Après un appui long, glisser le doigt sélectionne aussi les photos survolées.
(() => {
  const grid = $('#grid');
  grid.addEventListener('touchmove', (e) => {
    if (!dragSel || !state.selecting) return;
    e.preventDefault();
    const p = e.touches[0];
    const t = document.elementFromPoint(p.clientX, p.clientY)?.closest('.tile');
    if (t && t.dataset.sid && !state.sel.has(t.dataset.sid)) { toggleSel(t.dataset.sid, t); navigator.vibrate?.(5); }
  }, { passive: false });
  const stop = () => { dragSel = false; };
  grid.addEventListener('touchend', stop); grid.addEventListener('touchcancel', stop);
  grid.addEventListener('pointerup', stop);
})();

function renderAlbums() {
  const grid = $('#grid');
  grid.classList.add('albums');
  $('#empty').classList.add('hidden');
  const frag = document.createDocumentFragment();
  const nw = document.createElement('button');
  nw.className = 'album-card new';
  nw.innerHTML = '<div class="cover"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></div><strong>Nouvel album</strong>';
  nw.onclick = () => newAlbum();
  frag.appendChild(nw);
  for (const a of [{ id: DEFAULT_ALBUM, name: DEFAULT_NAME }, ...sortedAlbums()]) {
    const items = albumItems(a.id);
    const c = document.createElement('button');
    c.className = 'album-card' + (isDefault(a.id) ? ' default' : '');
    c.innerHTML = '<div class="cover"><svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/></svg></div><strong></strong><span></span>';
    c.querySelector('strong').textContent = a.name;
    c.querySelector('span').textContent = plural(items.length, 'élément');
    c.onclick = () => { if (longPressed) { longPressed = false; return; } openAlbum(a.id); };
    if (!isDefault(a.id)) onLongPress(c, () => albumMenu(a.id));
    if (items[0]) { c.dataset.id = items[0].id; c.dataset.cover = '1'; thumbObserver.observe(c); }
    frag.appendChild(c);
  }
  grid.appendChild(frag);
}

async function loadThumb(el) {
  const id = el.dataset.id;
  let url = state.thumbs.get(id);
  if (!url) {
    try {
      const buf = await store.getThumb(id);
      if (!store.isUnlocked()) return;
      if (!buf) { if (!el.classList.contains('pending') && el.querySelector('.badge')) el.classList.add('nothumb'); const im = el.querySelector('img'); if (im) { im.removeAttribute('src'); im.classList.remove('ok'); } return; }
      url = URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' }));
      state.thumbs.set(id, url);
    } catch { return; }
  }
  if (el.dataset.cover) { const cv = el.querySelector('.cover'); cv.innerHTML = ''; const im = new Image(); im.src = url; im.alt = ''; cv.appendChild(im); return; }
  const img = el.querySelector('img');
  img.onload = () => img.classList.add('ok');
  img.src = url;
}

function setSelecting(on) {
  state.selecting = on;
  state.sel.clear();
  $('#gallery').classList.toggle('selecting', on);
  $('#selbar').classList.toggle('hidden', !on);
  $('#btn-select').textContent = on ? 'OK' : 'Choisir';
  const pick = !!state.pickFor;
  $('#sel-add').classList.toggle('hidden', !pick);
  $('#sel-cancel').classList.toggle('hidden', pick);
  for (const id of ['#sel-album', '#sel-share', '#sel-delete']) $(id).classList.toggle('hidden', pick);
  $('#sel-remove').classList.toggle('hidden', pick || !state.album || isDefault(state.album));
  document.querySelectorAll('.tile.sel').forEach((t) => t.classList.remove('sel'));
  updateSelCount();
}
function toggleSel(id, tile) {
  if (state.sel.has(id)) state.sel.delete(id); else state.sel.add(id);
  tile.classList.toggle('sel', state.sel.has(id));
  updateSelCount();
}
function updateSelCount() {
  const n = state.sel.size;
  $('#sel-count').textContent = n ? `${n} sélectionné${n > 1 ? 's' : ''}` : 'Touche pour choisir';
}

$('#filters').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (state.selecting) setSelecting(false);
  state.filter = b.dataset.f; state.album = null;
  renderGrid(); $('#grid').scrollTop = 0; saveResume();
};
$('#btn-select').onclick = () => setSelecting(!state.selecting);
$('#sel-cancel').onclick = () => setSelecting(false);
$('#btn-lock').onclick = () => lockNow();
$('#btn-back').onclick = () => {
  if (state.pickFor) { endPick(); return; }
  if (state.selecting) setSelecting(false);
  state.album = null; state.filter = 'albums'; renderGrid(); saveResume();
};
$('#sel-delete').onclick = async () => {
  const ids = [...state.sel]; if (!ids.length) return;
  if (!(await confirmBox(`Supprimer ${plural(ids.length, 'élément')} définitivement ?`, 'Supprimer'))) return;
  await removeItems(ids);
  setSelecting(false);
};
$('#sel-share').onclick = async () => {
  const ids = [...state.sel]; if (!ids.length) return;
  await exportItems(state.items.filter((i) => ids.includes(i.id)));
};
$('#sel-album').onclick = async () => {
  const ids = [...state.sel]; if (!ids.length) return;
  const albumId = await pickAlbum('Ajouter à un album');
  if (!albumId) return;
  await addToAlbum(ids, albumId);
  setSelecting(false);
};
$('#sel-remove').onclick = async () => {
  const ids = [...state.sel]; if (!ids.length || !state.album || isDefault(state.album)) return;
  for (const it of state.items.filter((i) => ids.includes(i.id))) { it.albums = (it.albums || []).filter((a) => a !== state.album); await setMeta(it); }
  touchAlbum(state.album);
  setSelecting(false); renderGrid();
  toast(`${plural(ids.length, 'élément')} retiré${ids.length > 1 ? 's' : ''} de l’album (toujours dans le coffre)`);
};
$('#sel-add').onclick = async () => {
  const ids = [...state.sel], target = state.pickFor;
  endPick();
  if (ids.length) await addToAlbum(ids, target);
};
$('#grid').addEventListener('scroll', () => { clearTimeout(state.scrollT); state.scrollT = setTimeout(saveResume, 300); }, { passive: true });

async function removeItems(ids) {
  await store.deleteItems(ids);
  markChanged();
  for (const id of ids) { const u = state.thumbs.get(id); if (u) URL.revokeObjectURL(u); state.thumbs.delete(id); }
  await refresh();
  toast(ids.length > 1 ? `${ids.length} éléments supprimés` : 'Supprimé');
}

// ---------- Albums ----------
async function newAlbum() {
  const name = await promptText('Nouvel album', '', 'Créer');
  if (!name) return null;
  const a = { id: crypto.randomUUID(), name, created: Date.now() };
  state.albums = [a, ...state.albums];
  await saveAlbums();
  if (state.filter === 'albums' && !state.album) renderGrid();
  return a.id;
}
function openAlbum(id) {
  state.album = id; state.filter = 'albums';
  renderGrid(); $('#grid').scrollTop = 0; saveResume();
}
async function addToAlbum(ids, albumId) {
  let n = 0;
  for (const it of state.items.filter((i) => ids.includes(i.id))) {
    const al = it.albums || [];
    if (al.includes(albumId)) continue;
    it.albums = [...al, albumId]; await setMeta(it); n++;
  }
  if (n) touchAlbum(albumId);
  renderGrid();
  toast(n ? `${plural(n, 'élément')} ajouté${n > 1 ? 's' : ''} à « ${albumName(albumId)} »` : 'Déjà dans cet album');
}
async function pickAlbum(title) {
  const id = await openSheet((card, close) => {
    heading(card, title);
    const g = group(card);
    const nw = row('Nouvel album…'); nw.style.color = 'var(--accent)';
    nw.onclick = () => close('__new__');
    g.appendChild(nw);
    for (const a of sortedAlbums()) { const b = row(a.name, { value: String(albumItems(a.id).length) }); b.onclick = () => close(a.id); g.appendChild(b); }
    const cancel = row('Annuler'); cancel.onclick = () => close(null); group(card).appendChild(cancel);
  });
  return id === '__new__' ? newAlbum() : id;
}
function startPick(albumId) {
  state.pickFor = albumId;
  renderGrid(); $('#grid').scrollTop = 0;
  setSelecting(true);
}
function endPick() {
  const back = state.pickFor;
  state.pickFor = null;
  setSelecting(false);
  state.album = back; state.filter = 'albums';
  renderGrid();
}
$('#btn-album-menu').onclick = () => albumMenu(state.album);
async function albumMenu(id) {
  if (!id || isDefault(id)) return;
  const c = await choose(albumName(id), [['add', 'Ajouter depuis le coffre'], ['rename', "Renommer l'album"], ['delete', "Supprimer l'album", true]]);
  if (c === 'add') startPick(id);
  else if (c === 'rename') {
    const name = await promptText("Renommer l'album", albumName(id), 'Renommer');
    if (!name) return;
    state.albums = state.albums.map((a) => (a.id === id ? { ...a, name, used: Date.now() } : a));
    await saveAlbums(); renderGrid();
  } else if (c === 'delete') {
    if (!(await confirmBox(`Supprimer l'album « ${albumName(id)} » ? Les photos et vidéos restent dans le coffre.`, "Supprimer l'album"))) return;
    for (const it of albumItems(id)) { it.albums = it.albums.filter((a) => a !== id); await setMeta(it); }
    state.albums = state.albums.filter((a) => a.id !== id);
    await saveAlbums();
    state.album = null; renderGrid(); saveResume();
    toast('Album supprimé');
  }
};

// ---------- Ajout de fichiers ----------
function pickFiles(sel) {
  // appelé directement dans le geste de l'utilisateur (sinon le navigateur bloque l'ouverture)
  holdLock();
  const input = $(sel);
  input.value = '';
  input.click();
}
$('#fab').onclick = () => {
  if (state.filter === 'albums' && !state.album) { newAlbum(); return; }
  openSheet((card, close) => {
    heading(card, state.album ? `Ajouter à « ${albumName(state.album)} »` : 'Ajouter au coffre');
    const g = group(card);
    const a = row('Choisir des photos et vidéos'); a.onclick = () => { close(); pickFiles('#file-pick'); };
    const b = row('Prendre une photo ou une vidéo'); b.onclick = () => { close(); pickFiles('#file-camera'); };
    g.append(a, b);
    if (state.album && !isDefault(state.album)) { const c = row('Ajouter depuis le coffre'); c.onclick = () => { close(); startPick(state.album); }; g.appendChild(c); }
    const x = row('Annuler'); x.onclick = () => close(); group(card).appendChild(x);
  });
};
for (const id of ['#file-pick', '#file-camera']) {
  $(id).onchange = async (e) => {
    const files = [...e.target.files];
    if (files.length) await importFiles(files, { fromCamera: id === '#file-camera' });
  };
}

// Ajout : 2 fichiers à la fois, le fichier d'origine est gardé tel quel (aucune compression).
// Ajout rapide : on chiffre et range le fichier d'origine tout de suite (aucune compression),
// la vignette est fabriquée ensuite, en arrière-plan. On peut continuer à utiliser l'appli.
let renderT = 0;
function scheduleRender() {
  if (renderT) return;
  renderT = setTimeout(() => { renderT = 0; if ($('#gallery').classList.contains('active') && !state.selecting) { const y = $('#grid').scrollTop; renderGrid(); $('#grid').scrollTop = y; } else header(); }, 350);
}
function pill(text, pct) {
  const p = $('#import-pill');
  p.classList.toggle('hidden', text == null);
  if (text != null) { p.querySelector('span').textContent = text; p.querySelector('b').style.width = Math.round(pct * 100) + '%'; }
}
async function importFiles(files, { fromCamera = false } = {}) {
  let ok = 0, fail = 0, doneBytes = 0;
  const into = isDefault(state.album) ? null : state.album;
  if (into) touchAlbum(into);
  const media = files.filter((f) => /^(image|video)\//.test(f.type) || /\.(heic|heif|jpe?g|png|gif|webp|mp4|mov|m4v|webm)$/i.test(f.name));
  if (!media.length) return;
  const total = media.reduce((s, f) => s + f.size, 0) || 1;
  const live = new Map(); // octets en cours par fichier
  const paint = () => {
    const cur = doneBytes + [...live.values()].reduce((s, v) => s + v, 0);
    pill(`Ajout ${Math.min(ok + fail + 1, media.length)} / ${media.length} · ${Math.round((cur / total) * 100)} %`, cur / total);
  };
  state.importing++;
  paint();
  const t0 = Date.now();
  let next = 0;
  const worker = async () => {
    while (next < media.length && store.isUnlocked()) {
      const i = next++;
      const f = media[i];
      try {
        const type = f.type || (/\.(mp4|mov|m4v|webm)$/i.test(f.name) ? 'video/mp4' : 'image/jpeg');
        const meta = {
          name: f.name, type, size: f.size, date: f.lastModified || Date.now(), added: t0 + (media.length - i),
          w: 0, h: 0, duration: 0, fav: false, albums: into ? [into] : [], thumbOk: false, pending: true,
        };
        const id = await store.addItem(meta, f, null, undefined, (b) => { live.set(i, b); paint(); });
        const it = { id, ...meta };
        state.items.push(it);
        state.items.sort((x, y) => (y.added || 0) - (x.added || 0));
        scheduleRender();
        queueThumb(it, f);
        ok++;
      } catch (err) {
        console.error(err); fail++;
      }
      live.delete(i); doneBytes += f.size; paint();
    }
  };
  try { await Promise.all([worker(), worker()]); } finally { state.importing--; pill(null); }
  if (ok) markChanged();
  scheduleRender();
  if (ok) toast(`${plural(ok, 'élément')} ajouté${ok > 1 ? 's' : ''} en qualité d’origine` + (fail ? ` · ${plural(fail, 'échec')}` : ''));
  else if (fail) toast("Impossible d'ajouter ces fichiers");
  if (ok && !fromCamera && ls('cf-tip-gallery', '1') === '1') galleryTip(ok);
}

// File d'attente des vignettes (une à la fois, en arrière-plan).
const thumbJobs = [];
const thumbQueued = new Set();
let thumbRunning = false;
function queueThumb(it, file = null) {
  if (thumbQueued.has(it.id)) return;
  thumbQueued.add(it.id);
  thumbJobs.push({ it, file });
  runThumbs();
}
async function runThumbs() {
  if (thumbRunning) return;
  thumbRunning = true;
  try {
    while (thumbJobs.length && store.isUnlocked()) {
      const { it, file } = thumbJobs.shift();
      try { await buildThumb(it, file); } catch (e) { console.error(e); }
      thumbQueued.delete(it.id);
    }
  } finally {
    thumbRunning = false;
    if (!store.isUnlocked()) { thumbJobs.length = 0; thumbQueued.clear(); }
  }
}
async function buildThumb(it, file) {
  let src = file;
  if (!src) { // appli fermée avant la vignette : on repart du fichier chiffré
    const blob = await store.getData(it.id).catch(() => null);
    if (!blob || !store.isUnlocked()) return;
    src = new Blob([blob], { type: it.type });
  }
  const info = await makeThumb(src, it.type).catch(() => ({}));
  if (!store.isUnlocked()) return;
  await store.updateThumb(it.id, info.thumb || null);
  if (info.w) { it.w = info.w; it.h = info.h; }
  if (info.duration) it.duration = info.duration;
  if (info.thumb) it.thumbOk = true; else it.thumbV = 2;
  delete it.pending;
  const { id, ...meta } = it;
  await store.updateMeta(id, meta);
  refreshTile(it.id);
}

// Les fichiers choisis dans la galerie y sont toujours : on explique comment les y retirer.
function galleryTip(n) {
  openSheet((card, close) => {
    heading(card, n > 1 ? `${n} éléments sont dans le coffre` : 'C’est dans le coffre');
    const p1 = document.createElement('p'); p1.className = 'note';
    p1.textContent = 'Le coffre a sa propre copie, chiffrée, en qualité d’origine. Mais un site ou une appli web n’a pas le droit d’effacer ta galerie : les originaux sont donc encore dans l’app Photos.';
    const steps = document.createElement('ol'); steps.className = 'steps';
    const list = isIOS()
      ? ['Ouvre l’app Photos et supprime ces photos et vidéos.', 'Va dans Albums → « Supprimés récemment » et supprime-les aussi.']
      : ['Ouvre ta Galerie (ou Google Photos) et supprime ces photos et vidéos.', 'Vide aussi la « Corbeille ».'];
    for (const t of list) { const li = document.createElement('li'); li.textContent = t; steps.appendChild(li); }
    const p2 = document.createElement('p'); p2.className = 'note';
    p2.textContent = 'Astuce : avec « Prendre une photo ou une vidéo » dans le coffre, la photo va directement dans le coffre, sans passer par ta galerie.';
    const btns = document.createElement('div'); btns.className = 'btns';
    const never = Object.assign(document.createElement('button'), { textContent: 'Ne plus afficher' });
    const ok = Object.assign(document.createElement('button'), { textContent: 'Compris', className: 'main' });
    never.onclick = () => { localStorage.setItem('cf-tip-gallery', '0'); close(); };
    ok.onclick = () => close();
    btns.append(never, ok);
    card.append(p1, steps, p2, btns);
  });
}

// ---------- Vignettes de vidéos ----------
// Sur iPhone, une vidéo qu'on « avance » sans la lire n'affiche souvent rien : l'image capturée est noire.
// On la lit donc un court instant (sans le son), puis on vérifie que l'image n'est pas noire ;
// sinon on essaie plus loin dans la vidéo.
function darkness(canvas) {
  const s = document.createElement('canvas'); s.width = s.height = 24;
  const c = s.getContext('2d', { willReadFrequently: true });
  c.drawImage(canvas, 0, 0, 24, 24);
  const d = c.getImageData(0, 0, 24, 24).data;
  let sum = 0, max = 0;
  for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; sum += l; if (l > max) max = l; }
  return { mean: sum / (d.length / 4), max };
}
const isDark = (canvas) => { const { mean, max } = darkness(canvas); return mean < 14 && max < 40; };

function waitFrame(v, ms = 900) {
  return new Promise((res) => {
    const to = setTimeout(res, ms);
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => { clearTimeout(to); res(); });
    else v.addEventListener('timeupdate', () => { clearTimeout(to); res(); }, { once: true });
  });
}
async function grabVideoFrame(v) {
  const d = isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
  const times = d ? [Math.min(0.5, d * 0.1), d * 0.35, d * 0.65] : [0];
  const W = v.videoWidth, H = v.videoHeight;
  if (!W || !H) return null;
  const k = Math.min(1, 480 / Math.min(W, H));
  let best = null, bestMean = -1;
  v.muted = true;
  for (const t of times) {
    await new Promise((r) => { const to = setTimeout(r, 2000); v.onseeked = () => { clearTimeout(to); r(); }; v.currentTime = t; });
    try {
      await Promise.race([v.play(), new Promise((_, rej) => setTimeout(() => rej(new Error('lent')), 2000))]);
      await waitFrame(v); v.pause();
    } catch { v.pause(); await waitFrame(v, 400); }
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
    try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); } catch { continue; }
    if (!isDark(c)) return c;
    const m = darkness(c).mean;
    if (m > bestMean) { bestMean = m; best = c; }
  }
  v.pause();
  return bestMean > 3 ? best : null; // vidéo vraiment sombre : on garde la moins noire ; sinon pas de vignette
}

// Répare en arrière-plan les vignettes de vidéos noires ou absentes (ajoutées avant ce correctif).
let repairing = false;
async function repairVideoThumbs() {
  if (repairing) return;
  repairing = true;
  try {
    for (const it of [...state.items]) {
      if (!store.isUnlocked()) break;
      if (thumbQueued.has(it.id)) continue;
      if (it.pending) { queueThumb(it); continue; } // ajout interrompu
      if (!it.type.startsWith('video') || (it.thumbOk && it.duration) || it.thumbV === 2) continue;
      let ok = false;
      const buf = await store.getThumb(it.id).catch(() => null);
      if (buf && it.duration) {
        const bmp = await createImageBitmap(new Blob([buf], { type: 'image/jpeg' })).catch(() => null);
        if (bmp) { const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0); ok = !isDark(c); bmp.close?.(); }
      }
      if (ok) { it.thumbOk = true; const { id, ...meta } = it; await store.updateMeta(id, meta); }
      else queueThumb(it);
    }
  } finally { repairing = false; }
}
async function setVideoThumb(it, canvasSrc) {
  const toBuf = (c) => new Promise((r) => c.toBlob((b) => r(b ? b.arrayBuffer() : null), 'image/jpeg', 0.8));
  const buf = await toBuf(canvasSrc);
  if (!buf || !store.isUnlocked()) return;
  await store.updateThumb(it.id, buf);
  it.thumbOk = true;
  const { id, ...meta } = it; await store.updateMeta(id, meta);
  refreshTile(it.id);
}
function refreshTile(id) {
  const u = state.thumbs.get(id); if (u) URL.revokeObjectURL(u);
  state.thumbs.delete(id);
  const it = state.items.find((x) => x.id === id);
  document.querySelectorAll(`[data-id="${id}"]`).forEach((el) => el.classList.remove('pending'));
  if (it?.duration) document.querySelectorAll(`.tile[data-id="${id}"] .badge`).forEach((b) => { b.lastChild.textContent = fmtDur(it.duration); });
  document.querySelectorAll(`[data-id="${id}"]`).forEach((el) => { el.classList.remove('nothumb'); loadThumb(el); });
}

// Vignette JPEG (max 480 px) + dimensions et durée.
async function makeThumb(blob, type) {
  const MAX = 480;
  const toJpeg = (src, w, h) => {
    const k = Math.min(1, MAX / Math.min(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return new Promise((r) => c.toBlob((b) => r(b ? b.arrayBuffer() : null), 'image/jpeg', 0.8));
  };
  if (type.startsWith('video')) {
    // une vidéo à la fois (l'iPhone n'aime pas décoder plusieurs vidéos en même temps)
    const prev = videoQueue;
    let release;
    videoQueue = new Promise((r) => { release = r; });
    await prev;
    try { return await videoThumb(blob); } finally { release(); }
  }
  return imageThumb(blob, MAX, toJpeg);
}
let videoQueue = Promise.resolve();
async function videoThumb(blob) {
  const MAX = 480;
  const toJpeg = (src, w, h) => {
    const k = Math.min(1, MAX / Math.min(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return new Promise((r) => c.toBlob((b) => r(b ? b.arrayBuffer() : null), 'image/jpeg', 0.8));
  };
  {
    const url = URL.createObjectURL(blob);
    try {
      const v = await loadVideo(url);
      const frame = await grabVideoFrame(v);
      const out = { w: v.videoWidth, h: v.videoHeight, duration: v.duration, thumb: frame ? await toJpeg(frame, frame.width, frame.height) : null };
      v.removeAttribute('src'); v.load();
      return out;
    } catch {
      return { w: 0, h: 0, duration: 0, thumb: null };
    } finally { URL.revokeObjectURL(url); }
  }
}
async function imageThumb(blob, MAX, toJpeg) {
  // Rapide : on lit seulement la taille, puis on décode directement en petit pour la vignette.
  const dims = await new Promise((res) => {
    const url = URL.createObjectURL(blob);
    const im = new Image();
    im.onload = () => { res({ w: im.naturalWidth, h: im.naturalHeight }); URL.revokeObjectURL(url); };
    im.onerror = () => { res(null); URL.revokeObjectURL(url); };
    im.src = url;
  });
  if (dims && dims.w && dims.h) {
    try {
      const k = Math.min(1, MAX / Math.min(dims.w, dims.h));
      const small = await createImageBitmap(blob, { imageOrientation: 'from-image', resizeWidth: Math.max(1, Math.round(dims.w * k)), resizeHeight: Math.max(1, Math.round(dims.h * k)), resizeQuality: 'medium' });
      const thumb = await toJpeg(small, small.width, small.height);
      small.close?.();
      return { ...dims, thumb };
    } catch { /* on passe à la méthode complète */ }
  }
  let bmp;
  try { bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
  catch {
    const url = URL.createObjectURL(blob);
    try { bmp = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; }); }
    catch { throw new Error('Format d’image non pris en charge'); }
    finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  const w = bmp.naturalWidth || bmp.width, h = bmp.naturalHeight || bmp.height;
  const thumb = await toJpeg(bmp, w, h);
  bmp.close?.();
  return { w, h, thumb };
}

// ---------- Visionneuse plein écran ----------
const canFullscreen = () => !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);
function enterFullscreen() {
  if (canFullscreen() && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
}
function exitFullscreen() { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }

let chromeTimer;
function showChrome(on, autoHide) {
  $('#viewer').classList.toggle('chrome-off', !on);
  clearTimeout(chromeTimer);
  if (on && autoHide) chromeTimer = setTimeout(() => { const v = $('#v-stage video'); if (v && !v.paused) showChrome(false); }, 3000);
}

// Photos voisines déchiffrées à l'avance : passer d'une photo à l'autre est instantané.
const viewCache = new Map(); // id -> URL (photos seulement)
function cacheUrl(id, url) {
  viewCache.delete(id); viewCache.set(id, url);
  while (viewCache.size > 6) { const [k, u] = viewCache.entries().next().value; viewCache.delete(k); URL.revokeObjectURL(u); }
}
function clearViewCache() { for (const u of viewCache.values()) URL.revokeObjectURL(u); viewCache.clear(); }
async function imageUrl(it) {
  if (viewCache.has(it.id)) { const u = viewCache.get(it.id); cacheUrl(it.id, u); return u; }
  const blob = await store.getData(it.id);
  if (!blob || !store.isUnlocked()) return null;
  const url = URL.createObjectURL(new Blob([blob], { type: it.type }));
  cacheUrl(it.id, url);
  // décodage en avance pour un affichage sans à-coup
  const im = new Image(); im.src = url; im.decode?.().catch(() => {});
  return url;
}
function preloadAround(index) {
  const list = visibleItems();
  for (const j of [index + 1, index - 1]) {
    const it = list[((j % list.length) + list.length) % list.length];
    if (it && it.type.startsWith('image') && !viewCache.has(it.id)) imageUrl(it).catch(() => {});
  }
}

async function openViewer(index, { noFullscreen = false, dir = 0 } = {}) {
  const list = visibleItems();
  if (index < 0 || index >= list.length) return;
  if (state.viewIndex === -1 && !noFullscreen) enterFullscreen(); // dans le geste de l'utilisateur
  state.viewIndex = index;
  const it = list[index];
  show('viewer');
  saveResume();
  const isVideo = it.type.startsWith('video');
  $('#viewer').classList.toggle('fill', PREF.fill);
  $('#viewer').classList.toggle('is-video', isVideo);
  $('#v-fill').classList.toggle('on', PREF.fill);
  $('#v-loop').classList.toggle('hidden', !isVideo);
  $('#v-loop').classList.toggle('on', PREF.loop);
  $('#v-vctrl').classList.toggle('hidden', !isVideo);
  $('#v-bigplay').classList.remove('show');
  showChrome(!$('#viewer').classList.contains('chrome-off') || !dir, isVideo);
  const stage = $('#v-stage');
  const old = stage.querySelector('video'); if (old) old.pause();
  if (state.viewUrl) { URL.revokeObjectURL(state.viewUrl); state.viewUrl = null; }
  const enter = dir > 0 ? 'enter-next' : dir < 0 ? 'enter-prev' : 'enter-zoom';
  const place = (el) => { el.classList.add('media', enter); stage.innerHTML = ''; stage.appendChild(el); };
  // aperçu immédiat (photo déjà prête, ou vignette en attendant)
  const ready = !isVideo && viewCache.get(it.id);
  const first = new Image(); first.alt = ''; first.decoding = 'async';
  const preview = ready || state.thumbs.get(it.id);
  if (preview) { first.src = preview; place(first); } else stage.innerHTML = '';
  if (!ready) stage.insertAdjacentHTML('beforeend', '<div class="spinner"></div>');
  const d = new Date(it.date || it.added);
  $('#v-date').textContent = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#v-info').textContent = [it.w && it.h ? `${it.w}×${it.h}` : '', fmtSize(it.size), isVideo ? fmtDur(it.duration) : ''].filter(Boolean).join(' · ');
  $('#v-fav').classList.toggle('on', !!it.fav);
  $('#v-prev').style.visibility = list.length > 1 ? '' : 'hidden';
  $('#v-next').style.visibility = list.length > 1 ? '' : 'hidden';
  if (ready) { preloadAround(index); return; }
  if (!isVideo) {
    let url;
    try { url = await imageUrl(it); } catch { toast('Impossible de déchiffrer ce fichier'); return; }
    if (state.viewIndex !== index || !url || !$('#viewer').classList.contains('active')) return;
    const img = new Image(); img.alt = ''; img.src = url;
    try { await img.decode(); } catch { /* affichage normal */ }
    if (state.viewIndex !== index) return;
    img.classList.add('media'); stage.innerHTML = ''; stage.appendChild(img);
    preloadAround(index);
    return;
  }
  let blob;
  try { blob = await store.getData(it.id); } catch { toast('Impossible de déchiffrer ce fichier'); return; }
  if (state.viewIndex !== index || !blob || !$('#viewer').classList.contains('active')) return;
  const url = URL.createObjectURL(new Blob([blob], { type: it.type }));
  state.viewUrl = url;
  const v = document.createElement('video');
  v.playsInline = true; v.setAttribute('playsinline', ''); v.loop = PREF.loop; v.preload = 'auto';
  v.muted = !soundOn; v.defaultMuted = !soundOn;
  v.src = url;
  v.classList.add('media');
  stage.innerHTML = ''; stage.appendChild(v);
  bindVideoControls(v);
  v.play().catch(() => { v.muted = true; v.play().catch(() => {}); syncVideoUi(v); });
  preloadAround(index);
  // La vidéo s'affiche vraiment ici : si sa vignette est noire, on en prend une meilleure.
  if (!it.thumbOk || !it.duration) {
    const grab = () => {
      if (v.currentTime < 0.3 || !v.videoWidth) return;
      v.removeEventListener('timeupdate', grab);
      const k = Math.min(1, 480 / Math.min(v.videoWidth, v.videoHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
      try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); } catch { return; }
      if (!it.duration && isFinite(v.duration)) { it.duration = v.duration; it.w = v.videoWidth; it.h = v.videoHeight; }
      if (!isDark(c)) setVideoThumb(it, c);
    };
    v.addEventListener('timeupdate', grab);
  }
}

function syncVideoUi(v) {
  const c = $('#v-vctrl');
  c.classList.toggle('playing', !v.paused);
  c.classList.toggle('muted', v.muted);
  const d = isFinite(v.duration) ? v.duration : 0;
  $('#vc-time').textContent = fmtDur(v.currentTime);
  $('#vc-dur').textContent = fmtDur(d);
  if (!state.seeking) $('#vc-seek').value = d ? (v.currentTime / d) * 1000 : 0;
}
function bindVideoControls(v) {
  ['play', 'pause', 'timeupdate', 'loadedmetadata', 'volumechange'].forEach((ev) => v.addEventListener(ev, () => syncVideoUi(v)));
  v.addEventListener('play', () => { $('#v-bigplay').classList.remove('show'); showChrome(!$('#viewer').classList.contains('chrome-off'), true); });
  v.addEventListener('pause', () => { $('#v-bigplay').classList.add('show'); showChrome(true); });
  syncVideoUi(v);
}
$('#vc-play').onclick = () => { const v = $('#v-stage video'); if (!v) return; if (v.paused) v.play(); else v.pause(); };
$('#vc-mute').onclick = () => { const v = $('#v-stage video'); if (!v) return; setSound(v.muted); v.muted = !soundOn; if (v.paused) v.play().catch(() => {}); };
$('#vc-seek').oninput = () => {
  const v = $('#v-stage video'); if (!v || !isFinite(v.duration)) return;
  state.seeking = true; v.currentTime = ($('#vc-seek').value / 1000) * v.duration;
};
$('#vc-seek').onchange = () => { state.seeking = false; };

function closeViewer(silent) {
  const v = $('#v-stage video'); if (v) v.pause();
  $('#v-stage').innerHTML = '';
  $('#v-bigplay').classList.remove('show');
  clearViewCache();
  if (state.viewUrl) { URL.revokeObjectURL(state.viewUrl); state.viewUrl = null; }
  state.viewIndex = -1;
  exitFullscreen();
  if (!silent) { show('gallery'); saveResume(); }
}
const currentItem = () => (state.viewIndex >= 0 ? visibleItems()[state.viewIndex] : null);

$('#v-back').onclick = () => closeViewer();
const wrapIndex = (i) => { const n = visibleItems().length; return ((i % n) + n) % n; };
$('#v-prev').onclick = () => openViewer(wrapIndex(state.viewIndex - 1), { dir: -1 });
$('#v-next').onclick = () => openViewer(wrapIndex(state.viewIndex + 1), { dir: 1 });
$('#v-fill').onclick = () => toggleFill();
function toggleFill() {
  PREF.fill = !PREF.fill;
  $('#viewer').classList.toggle('fill', PREF.fill);
  $('#v-fill').classList.toggle('on', PREF.fill);
  enterFullscreen();
}
$('#v-loop').onclick = () => {
  PREF.loop = !PREF.loop;
  $('#v-loop').classList.toggle('on', PREF.loop);
  const v = $('#v-stage video'); if (v) v.loop = PREF.loop;
  toast(PREF.loop ? 'Lecture en boucle activée' : 'Lecture en boucle désactivée');
};
$('#v-fav').onclick = async () => {
  const it = currentItem(); if (!it) return;
  it.fav = !it.fav;
  await setMeta(it);
  $('#v-fav').classList.toggle('on', it.fav);
  renderGrid();
};
$('#v-album').onclick = async () => {
  const it = currentItem(); if (!it) return;
  await openSheet((card, close) => {
    heading(card, 'Albums');
    const g = group(card);
    const nw = row('Nouvel album…'); nw.style.color = 'var(--accent)';
    nw.onclick = async () => {
      close();
      const id = await newAlbum();
      if (id) { it.albums = [...(it.albums || []), id]; await setMeta(it); touchAlbum(id); toast(`Ajouté à « ${albumName(id)} »`); }
    };
    g.appendChild(nw);
    for (const a of sortedAlbums()) {
      const b = row(a.name);
      const tick = document.createElement('span'); tick.className = 'tick' + ((it.albums || []).includes(a.id) ? ' on' : '');
      b.appendChild(tick);
      b.onclick = async () => {
        const has = (it.albums || []).includes(a.id);
        it.albums = has ? it.albums.filter((x) => x !== a.id) : [...(it.albums || []), a.id];
        tick.classList.toggle('on', !has);
        await setMeta(it); touchAlbum(a.id);
      };
      g.appendChild(b);
    }
    const ok = row('Terminé'); ok.onclick = () => close(); group(card).appendChild(ok);
  });
  renderGrid();
  // Dans « Général » : la photo rangée dans un album en sort, on passe à la suivante.
  const list = visibleItems();
  if (!list.some((i) => i.id === it.id)) {
    if (!list.length) closeViewer();
    else openViewer(Math.min(state.viewIndex, list.length - 1), { noFullscreen: true });
  }
};
$('#v-delete').onclick = async () => {
  const it = currentItem(); if (!it) return;
  if (!(await confirmBox('Supprimer définitivement ?', 'Supprimer'))) return;
  const idx = state.viewIndex;
  await removeItems([it.id]);
  const list = visibleItems();
  if (!list.length) closeViewer(); else openViewer(Math.min(idx, list.length - 1));
};
$('#v-share').onclick = async () => { const it = currentItem(); if (it) await exportItems([it]); };
$('#v-edit').onclick = async () => { const it = currentItem(); if (it) await startEditor(it); };

async function startEditor(it, draft = null) {
  busy('Ouverture…');
  let saved = false;
  try {
    const buf = await store.getData(it.id);
    const blob = new Blob([buf], { type: it.type });
    closeViewer(true);
    show('editor');
    await openEditor({
      item: it, blob, ui, draft,
      onSave: async (res) => { await saveEdit(it, res); saved = true; },
      onRestore: it.origMeta ? async () => { await restoreOriginal(it); saved = true; } : null,
      onClose: () => {
        clearDraft(); show('gallery');
        // Après l'enregistrement, on revoit tout de suite la photo / vidéo modifiée.
        const idx = saved ? visibleItems().findIndex((i) => i.id === it.id) : -1;
        if (idx >= 0) openViewer(idx, { noFullscreen: true });
        saveResume();
      },
    });
  } catch (err) {
    toast(err.message || "Impossible d'ouvrir l'éditeur");
    clearDraft();
    show('gallery');
  } finally { busy(null); }
}

async function restoreOriginal(it) {
  busy("Retour à l'original…");
  try {
    const om = it.origMeta;
    const data = await store.getData(store.origId(it.id));
    if (!data) throw new Error("L'original n'existe plus");
    const blob = new Blob([data], { type: om.type });
    const info = await makeThumb(blob, om.type);
    const meta = { ...it, ...om, duration: om.duration || info.duration || 0 };
    delete meta.id; delete meta.origMeta;
    await store.restoreOriginal(it.id, meta, info.thumb);
    const u = state.thumbs.get(it.id); if (u) URL.revokeObjectURL(u); state.thumbs.delete(it.id);
    clearViewCache();
    await clearDraft();
    markChanged();
    await refresh();
    toast('Original rétabli');
  } finally { busy(null); }
}

async function saveEdit(orig, res) {
  busy('Chiffrement…');
  const info = await makeThumb(res.blob, res.type);
  const buf = res.blob;
  const ext = res.type.split('/')[1].replace('jpeg', 'jpg');
  const base = (orig.name || 'fichier').replace(/\.[^.]+$/, '');
  const meta = {
    ...orig, name: res.mode === 'replace' ? `${base}.${ext}` : `${base}-modifié.${ext}`, type: res.type, size: buf.size,
    w: res.w, h: res.h, duration: res.duration || info.duration || 0,
  };
  delete meta.id;
  if (res.mode === 'replace') {
    // On garde l'original (une seule fois : le tout premier) pour pouvoir y revenir.
    if (!orig.origMeta && await store.keepOriginal(orig.id)) {
      meta.origMeta = { name: orig.name, type: orig.type, size: orig.size, w: orig.w, h: orig.h, duration: orig.duration || 0 };
    }
    await store.replaceItem(orig.id, meta, buf, info.thumb);
    const u = state.thumbs.get(orig.id); if (u) URL.revokeObjectURL(u); state.thumbs.delete(orig.id);
  } else {
    meta.added = Date.now(); meta.date = Date.now(); meta.fav = false;
    await store.addItem(meta, buf, info.thumb);
  }
  await clearDraft();
  markChanged();
  await refresh();
  toast(res.mode === 'replace' ? 'Modifications enregistrées' : 'Copie enregistrée');
}

// Gestes : la photo suit le doigt (balayer = suivante / précédente, glisser vers le bas = fermer),
// toucher le milieu d'une vidéo = pause / lecture, toucher ailleurs = cacher les boutons,
// double-toucher ou pincer = zoom.
function togglePlay() {
  const v = $('#v-stage video'); if (!v) return;
  if (v.paused) v.play().catch(() => {}); else v.pause();
  const b = $('#v-bigplay');
  b.classList.toggle('show', v.paused);
  b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
}
$('#v-bigplay').onclick = (e) => { e.stopPropagation(); togglePlay(); };
(() => {
  const st = $('#v-stage');
  const viewer = $('#viewer');
  const pts = new Map(); // doigts posés
  let x0 = null, y0 = 0, t0 = 0, lastTap = 0, lastTapX = 0, lastTapY = 0, tapTimer, mode = null, dx = 0, dy = 0;
  let lastWasPlayTap = false;
  // Zoom : z = agrandissement, px / py = décalage (depuis le centre)
  let zm = null, z = 1, px = 0, py = 0, pinch = null, pan0 = null;
  const media = () => st.querySelector('.media');
  const setT = (x, y, sc) => { const m = media(); if (m) m.style.transform = `translate(${x}px, ${y}px) scale(${sc})`; };
  const syncZoom = () => { if (media() !== zm) { zm = media(); z = 1; px = py = 0; viewer.classList.remove('zoomed'); } };
  const center = () => { const r = st.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; };
  const bounds = (zz) => {
    const m = media(); const [, , W, H] = center();
    let cw = W, ch = H;
    const nw = m?.naturalWidth || m?.videoWidth, nh = m?.naturalHeight || m?.videoHeight;
    if (nw && nh && !viewer.classList.contains('fill')) { const k = Math.min(W / nw, H / nh); cw = nw * k; ch = nh * k; }
    return [Math.max(0, (zz * cw - W) / 2), Math.max(0, (zz * ch - H) / 2)];
  };
  const clampPan = () => { const [bx, by] = bounds(z); px = Math.max(-bx, Math.min(bx, px)); py = Math.max(-by, Math.min(by, py)); };
  const applyZoom = (anim) => {
    const m = media(); if (!m) return;
    m.style.transition = anim ? 'transform .25s cubic-bezier(.2,.8,.2,1)' : 'none';
    m.style.transform = z === 1 && !px && !py ? '' : `translate(${px}px, ${py}px) scale(${z})`;
    viewer.classList.toggle('zoomed', z > 1.01);
  };
  // Zoom vers un point de l'écran (cx, cy), en gardant ce point sous le doigt.
  const zoomTo = (nz, cx, cy, anim) => {
    const [Cx, Cy] = center();
    const ux = (cx - Cx - px) / z, uy = (cy - Cy - py) / z;
    z = nz; px = cx - Cx - z * ux; py = cy - Cy - z * uy;
    if (z <= 1.01) { z = 1; px = py = 0; }
    clampPan(); applyZoom(anim);
  };

  st.addEventListener('pointerdown', (e) => {
    syncZoom();
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { st.setPointerCapture(e.pointerId); } catch { /* rien */ }
    const m = media(); if (m) { m.style.transition = 'none'; m.classList.remove('enter-next', 'enter-prev', 'enter-zoom'); }
    if (pts.size === 2) { // début du pincement
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, px, py };
      mode = 'pinch'; x0 = null; clearTimeout(tapTimer); lastTap = 0;
      return;
    }
    if (pts.size > 2) return;
    x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); mode = null; dx = dy = 0;
    pan0 = { px, py };
  });
  st.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (mode === 'pinch' && pts.size >= 2 && pinch) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      let nz = pinch.z * d / pinch.d;
      nz = nz < 1 ? 1 - (1 - nz) * 0.4 : nz > 6 ? 6 + (nz - 6) * 0.3 : nz; // effet élastique
      const [Cx, Cy] = center();
      const ux = (pinch.mx - Cx - pinch.px) / pinch.z, uy = (pinch.my - Cy - pinch.py) / pinch.z;
      z = nz; px = mx - Cx - z * ux; py = my - Cy - z * uy;
      applyZoom(false);
      return;
    }
    if (x0 == null) return;
    dx = e.clientX - x0; dy = e.clientY - y0;
    if (!mode && Math.hypot(dx, dy) > 10) mode = z > 1.01 ? 'pan' : Math.abs(dx) > Math.abs(dy) ? 'h' : (dy > 0 ? 'v' : 'x');
    if (mode === 'pan') {
      const [bx, by] = bounds(z);
      const rub = (v, b) => (v > b ? b + (v - b) * 0.3 : v < -b ? -b + (v + b) * 0.3 : v);
      px = rub(pan0.px + dx, bx); py = rub(pan0.py + dy, by);
      applyZoom(false);
    } else if (mode === 'h') {
      const list = visibleItems();
      const edge = list.length < 2; // on tourne en boucle : plus de bord, sauf s'il n'y a qu'une photo
      setT(edge ? dx * 0.3 : dx, 0, 1);
    } else if (mode === 'v') {
      const k = Math.min(1, dy / 400);
      setT(dx * 0.3, dy, 1 - k * 0.25);
      viewer.style.background = `rgba(0,0,0,${1 - k * 0.8})`;
      viewer.classList.add('chrome-off');
    }
  });
  const end = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (mode === 'pinch') {
      if (pts.size) return; // attendre que tous les doigts soient levés
      pinch = null; mode = null; x0 = null;
      if (z < 1) { z = 1; px = py = 0; } else if (z > 6) zoomTo(6, ...center().slice(0, 2), false);
      clampPan(); applyZoom(true);
      return;
    }
    if (x0 == null) return;
    const dt = Date.now() - t0;
    x0 = null;
    const m = media();
    if (mode === 'pan') { clampPan(); applyZoom(true); return; }
    const back = () => { if (m) { m.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)'; m.style.transform = z > 1.01 ? `translate(${px}px, ${py}px) scale(${z})` : ''; } viewer.style.background = ''; };
    if (mode === 'h') {
      const list = visibleItems();
      const next = list.length > 1 ? wrapIndex(state.viewIndex + (dx < 0 ? 1 : -1)) : -1;
      const fast = Math.abs(dx) / Math.max(dt, 1) > 0.4;
      if ((Math.abs(dx) > innerWidth * 0.25 || (fast && Math.abs(dx) > 30)) && next >= 0 && next < list.length) {
        if (m) { m.style.transition = 'transform .16s ease-out, opacity .16s'; m.style.transform = `translateX(${dx < 0 ? -innerWidth : innerWidth}px)`; m.style.opacity = '0'; }
        setTimeout(() => openViewer(next, { dir: dx < 0 ? 1 : -1 }), 120);
      } else back();
      return;
    }
    if (mode === 'v') {
      if (dy > 110) { viewer.style.background = ''; closeViewer(); } else { back(); showChrome(true); }
      return;
    }
    back();
    if (mode || dt > 350 || e.type === 'pointercancel') return;
    // simple toucher / double toucher
    const now = Date.now();
    const dbl = now - lastTap < 300 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 60;
    if (dbl) { // double toucher = zoom (ou retour à la taille normale)
      clearTimeout(tapTimer); lastTap = 0;
      if (lastWasPlayTap) togglePlay(); // annule la pause du premier toucher
      lastWasPlayTap = false;
      if (z > 1.01) { z = 1; px = py = 0; applyZoom(true); } else zoomTo(2.5, e.clientX, e.clientY, true);
      return;
    }
    lastTap = now; lastTapX = e.clientX; lastTapY = e.clientY;
    const r = st.getBoundingClientRect();
    const cx = (e.clientX - r.left) / r.width, cy = (e.clientY - r.top) / r.height;
    const isVideo = !!st.querySelector('video');
    lastWasPlayTap = isVideo && cx > 0.2 && cx < 0.8 && cy > 0.2 && cy < 0.8;
    if (lastWasPlayTap) { clearTimeout(tapTimer); togglePlay(); return; }
    tapTimer = setTimeout(() => showChrome(viewer.classList.contains('chrome-off'), true), 260);
  };
  st.addEventListener('pointerup', end);
  st.addEventListener('pointercancel', end);
  st.addEventListener('gesturestart', (e) => e.preventDefault());
  st.addEventListener('dragstart', (e) => e.preventDefault()); // pas de zoom de la page sur iPhone
  // Zoom à la molette / au pavé tactile (ordinateur)
  st.addEventListener('wheel', (e) => {
    e.preventDefault(); syncZoom();
    zoomTo(Math.max(1, Math.min(6, z * Math.exp(-e.deltaY * 0.004))), e.clientX, e.clientY, false);
  }, { passive: false });
})();

// ---------- Export / partage ----------
async function exportItems(items) {
  busy('Préparation…');
  const files = [];
  try {
    for (const it of items) {
      const buf = await store.getData(it.id);
      files.push(new File([buf], it.name || `coffre-${it.id.slice(0, 8)}`, { type: it.type }));
    }
  } finally { busy(null); }
  if (navigator.canShare && navigator.canShare({ files })) {
    await withoutAutoLock(async () => {
      try { await navigator.share({ files }); }
      catch (err) { if (err.name !== 'AbortError') downloadFiles(files); }
    });
  } else downloadFiles(files);
}
function downloadFiles(files) {
  files.forEach((f, i) => setTimeout(() => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }, i * 400));
  toast(files.length > 1 ? 'Téléchargement des fichiers…' : 'Téléchargement…');
}

// ---------- Réglages ----------
$('#btn-settings').onclick = () => settings();

function seg(label, values, current, onPick) {
  const r = document.createElement('div'); r.className = 'row';
  r.innerHTML = '<span class="lbl"></span><div class="seg"></div>';
  r.querySelector('.lbl').textContent = label;
  for (const [v, txt] of values) {
    const b = document.createElement('button'); b.textContent = txt; b.className = current === v ? 'on' : '';
    b.onclick = () => { onPick(v); r.querySelectorAll('.seg button').forEach((x) => x.classList.toggle('on', x === b)); };
    r.querySelector('.seg').appendChild(b);
  }
  return r;
}
function toggleRow(label, on, onChange) {
  const b = row(label);
  const sw = document.createElement('span'); sw.className = 'switch' + (on ? ' on' : '');
  b.appendChild(sw);
  b.onclick = async () => { const v = await onChange(!sw.classList.contains('on')); sw.classList.toggle('on', v); };
  return b;
}

async function settings() {
  const est = await navigator.storage?.estimate?.().catch(() => null);
  const persisted = await navigator.storage?.persisted?.().catch(() => false);
  const total = state.items.reduce((s, i) => s + (i.size || 0), 0);
  const choice = await openSheet((card, close) => {
    heading(card, 'Réglages');
    const sec = (title) => { const t = document.createElement('div'); t.className = 'grp-title'; t.textContent = title; card.appendChild(t); return group(card); };

    const g1 = sec('Sécurité');
    const b1 = row(PREF.mode === 'pw' ? 'Changer le mot de passe' : 'Changer le code', { value: modeLabel(PREF.mode) }); b1.onclick = () => close('pin'); g1.appendChild(b1);
    g1.appendChild(seg('Quand je quitte l’appli', [[0, 'Verrouiller'], [30, '30 s'], [120, '2 min']], PREF.grace, (v) => { PREF.grace = v; }));
    g1.appendChild(seg('Sans activité', [[1, '1 min'], [3, '3 min'], [5, '5 min'], [10, '10 min']], PREF.idle, (v) => { PREF.idle = v; }));
    g1.appendChild(toggleRow('Effacer tout après 10 codes faux', PREF.wipe, async (v) => {
      if (v && !(await confirmBox('Si quelqu’un se trompe 10 fois de code, tout le coffre sera effacé définitivement. Activer ?', 'Activer', false))) return false;
      PREF.wipe = v; return v;
    }));
    const b2 = row('Verrouiller maintenant'); b2.onclick = () => close('lock'); g1.appendChild(b2);

    const g2 = sec('Sauvegarde');
    const b3 = row('Sauvegarder maintenant', { value: lastBackupText() }); b3.onclick = () => close('backup'); g2.appendChild(b3);
    g2.appendChild(seg('Me le rappeler', [[1, 'Jour'], [7, 'Semaine'], [30, 'Mois'], [0, 'Jamais']], BACKUP.every, (v) => { BACKUP.every = v; updateBackupBanner(); }));
    const b4 = row('Restaurer une sauvegarde'); b4.onclick = () => { close(); restoreFlow(); }; g2.appendChild(b4);

    const g3 = sec('Stockage');
    g3.appendChild(Object.assign(row('Dans le coffre', { value: fmtSize(total) || '0 ko' }), { disabled: true }));
    if (est?.quota) g3.appendChild(Object.assign(row('Place disponible', { value: fmtSize(est.quota - est.usage) }), { disabled: true }));
    g3.appendChild(Object.assign(row('Stockage protégé', { value: persisted ? 'Oui' : 'Non (installe l’appli)' }), { disabled: true }));
    const b5 = row('Tout effacer', { danger: true }); b5.onclick = () => close('wipe'); g3.appendChild(b5);
    const note = document.createElement('p'); note.className = 'note';
    note.textContent = 'Tout est chiffré (AES-256, clé dérivée de ton code par Argon2id) et reste sur cet appareil. Il n’y a aucun serveur : sans ton code, personne ne peut voir tes fichiers, pas même le créateur de l’appli. Si tu l’oublies, rien ne peut être récupéré. Exporte une sauvegarde de temps en temps.';
    card.appendChild(note);
    const ver = document.createElement('p'); ver.className = 'note';
    ver.textContent = `Version ${VERSION} · se met à jour toute seule, sans toucher à tes photos.`;
    card.appendChild(ver);
  });
  if (choice === 'pin') changePinFlow();
  else if (choice === 'lock') lockNow();
  else if (choice === 'backup') backupFlow();
  else if (choice === 'wipe') wipeFlow();
}

async function changePinFlow() {
  const old = await askPin('Code actuel', PREF.mode === 'pw' ? 'Entre ton mot de passe actuel' : 'Entre ton code actuel');
  if (old == null) return;
  busy('Vérification…');
  const valid = await store.checkPin(old);
  busy(null);
  if (!valid) { toast('Code incorrect'); return; }
  const mode = await choose('Nouveau code', [['4', '4 chiffres'], ['6', '6 chiffres'], ['8', '8 chiffres (recommandé)'], ['pw', 'Mot de passe (le plus sûr)']]);
  if (!mode) return;
  const a = await askPin('Nouveau', `Choisis un ${modeLabel(mode)}`, { mode });
  if (a == null) return;
  if (mode === 'pw' && a.length < 6) { toast('Au moins 6 caractères'); return; }
  const b = await askPin('Confirme', 'Retape-le', { mode });
  if (b == null) return;
  if (a !== b) { toast('Les deux ne sont pas identiques'); return; }
  busy('Changement du code…');
  const ok = await store.changePin(old, a);
  busy(null);
  if (ok) { PREF.mode = mode; toast('Code modifié'); } else toast('Échec du changement de code');
}

const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function lastBackupText() {
  const t = BACKUP.last;
  if (!t) return 'jamais';
  const days = Math.floor((Date.now() - t) / 864e5);
  return days === 0 ? "aujourd'hui" : days === 1 ? 'hier' : `il y a ${days} jours`;
}
// Changements pas encore sauvegardés et rappel dépassé ?
function backupDue() {
  if (!BACKUP.every || !state.items.length || BACKUP.changed <= BACKUP.last) return false;
  return !BACKUP.last || Date.now() - BACKUP.last > BACKUP.every * 864e5;
}
// L'appli doit être installée sur l'écran d'accueil : dans un simple onglet, le navigateur
// (surtout Safari sur iPhone) peut effacer les données d'un site après quelques jours sans visite.
const installed = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
let installPrompt = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; });
addEventListener('appinstalled', () => { installPrompt = null; $('#install-banner').classList.add('hidden'); });
function updateInstallBanner() { $('#install-banner').classList.toggle('hidden', installed()); }
$('#install-banner').onclick = () => openSheet((card, close) => {
  heading(card, 'Installer le coffre');
  const p1 = document.createElement('p'); p1.className = 'note';
  p1.textContent = 'Installée sur l’écran d’accueil, l’appli garde tes photos et vidéos pour de bon. Dans un onglet du navigateur, elles peuvent être effacées si tu ne l’ouvres pas pendant quelques jours, ou si tu vides l’historique.';
  const steps = document.createElement('ol'); steps.className = 'steps';
  const list = isIOS()
    ? ['Ouvre ce lien dans Safari.', 'Touche le bouton Partager (carré avec une flèche).', 'Choisis « Sur l’écran d’accueil », puis « Ajouter ».', 'Ouvre ensuite le coffre avec l’icône « Coffre », toujours.']
    : ['Touche le menu ⋮ de Chrome.', 'Choisis « Installer l’application » (ou « Ajouter à l’écran d’accueil »).', 'Ouvre ensuite le coffre avec l’icône « Coffre », toujours.'];
  for (const t of list) { const li = document.createElement('li'); li.textContent = t; steps.appendChild(li); }
  const p2 = document.createElement('p'); p2.className = 'note';
  p2.textContent = 'Attention : l’appli installée et l’onglet du navigateur sont deux coffres séparés. Ajoute tes photos depuis l’appli installée (ou fais une sauvegarde ici et restaure-la là-bas).';
  const btns = document.createElement('div'); btns.className = 'btns';
  const ok = Object.assign(document.createElement('button'), { textContent: installPrompt ? 'Installer maintenant' : 'Compris', className: 'main' });
  ok.onclick = () => { close(); if (installPrompt) { installPrompt.prompt(); installPrompt = null; } };
  btns.appendChild(ok);
  card.append(p1, steps, p2, btns);
});

function updateBackupBanner() {
  updateInstallBanner();
  const due = false; // bandeau de sauvegarde retiré à ta demande (le rappel reste réglable dans ⚙️)
  $('#backup-banner').classList.toggle('hidden', !due);
  if (!due) return;
  const n = state.items.filter((i) => (i.added || 0) > BACKUP.last).length;
  $('#backup-text').textContent = !BACKUP.last
    ? 'Aucune sauvegarde : si tu perds ton téléphone, tout est perdu.'
    : n ? `${n > 1 ? n + ' nouveaux éléments' : '1 nouvel élément'} pas encore sauvegardé${n > 1 ? 's' : ''} (dernière : ${lastBackupText()}).`
      : `Des changements ne sont pas sauvegardés (dernière : ${lastBackupText()}).`;
}
$('#backup-banner').onclick = () => backupFlow();
async function remindBackup() {
  if (!backupDue() || Date.now() < BACKUP.snooze || !$('#gallery').classList.contains('active')) return;
  const c = await choose(!BACKUP.last ? 'Tu n’as encore jamais sauvegardé ton coffre' : `Dernière sauvegarde : ${lastBackupText()}`,
    [['now', 'Sauvegarder maintenant (1 min)'], ['later', 'Me le rappeler demain']]);
  if (c === 'now') backupFlow();
  else BACKUP.snooze = Date.now() + 864e5;
}

// 1) on prépare le fichier chiffré ; 2) un bouton l'envoie vers iCloud / Google Drive
// (le partage doit partir directement d'un toucher, sinon le téléphone le bloque).
async function backupFlow() {
  busy('Préparation de la sauvegarde…', 0);
  let file;
  try {
    const blob = await store.exportBackup((i, n) => busy(`Préparation de la sauvegarde… ${i}/${n}`, i / n));
    const d = new Date().toISOString().slice(0, 10);
    file = new File([blob], `coffre-${d}.coffre`, { type: 'application/octet-stream' });
  } catch (err) {
    busy(null); toast(err.message || 'Échec de la sauvegarde'); return;
  }
  busy(null);
  const done = () => { BACKUP.last = Date.now(); BACKUP.snooze = 0; updateBackupBanner(); toast('Sauvegarde enregistrée ✓'); };
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  await openSheet((card, close) => {
    heading(card, 'Sauvegarde prête');
    const p1 = document.createElement('p'); p1.className = 'note';
    p1.textContent = `${plural(state.items.length, 'élément')} · ${fmtSize(file.size)}. Le fichier est chiffré : sans ton code, il est illisible, même pour Apple ou Google.`;
    const steps = document.createElement('ol'); steps.className = 'steps';
    const list = !canShare ? ['Touche « Enregistrer » : le fichier est téléchargé.', 'Copie-le ensuite dans ton Google Drive, iCloud ou sur une clé USB.']
      : isIOS() ? ['Touche « Enregistrer ».', 'Choisis « Enregistrer dans Fichiers ».', 'Choisis « iCloud Drive », puis « Enregistrer ».']
        : ['Touche « Enregistrer ».', 'Choisis « Drive » (Google Drive).', 'Valide avec « Enregistrer ».'];
    for (const t of list) { const li = document.createElement('li'); li.textContent = t; steps.appendChild(li); }
    const btns = document.createElement('div'); btns.className = 'btns';
    const cancel = Object.assign(document.createElement('button'), { textContent: 'Annuler' });
    const ok = Object.assign(document.createElement('button'), { textContent: 'Enregistrer', className: 'main' });
    cancel.onclick = () => close();
    ok.onclick = () => {
      close();
      if (!canShare) { downloadFiles([file]); done(); return; }
      state.suspendLock++;
      navigator.share({ files: [file], title: 'Sauvegarde du coffre' })
        .then(done)
        .catch((e) => { if (e.name !== 'AbortError') { downloadFiles([file]); done(); } })
        .finally(() => setTimeout(() => { state.suspendLock = Math.max(0, state.suspendLock - 1); $('#privacy').classList.add('hidden'); }, 800));
    };
    btns.append(cancel, ok);
    const p2 = document.createElement('p'); p2.className = 'note';
    p2.textContent = 'Pour tout récupérer sur un nouveau téléphone : installe l’appli, puis Réglages → « Restaurer une sauvegarde » et entre le code de l’époque.';
    card.append(p1, steps, btns, p2);
  });
}

function restoreFlow() {
  const input = document.createElement('input');
  input.type = 'file';
  holdLock();
  input.onchange = async () => {
    const f = input.files[0]; if (!f) return;
    const mode = await choose('La sauvegarde est protégée par…', [['4', 'Un code à 4 chiffres'], ['6', 'Un code à 6 chiffres'], ['8', 'Un code à 8 chiffres'], ['pw', 'Un mot de passe']]);
    if (!mode) return;
    const pin = await askPin('Code de la sauvegarde', 'Celui utilisé quand la sauvegarde a été faite', { mode });
    if (pin == null) return;
    busy('Restauration…', 0);
    try {
      const n = await store.importBackup(f, pin, (p, t) => busy('Restauration…', p / t));
      busy(null);
      await refresh();
      toast(n ? `${plural(n, 'élément')} restauré${n > 1 ? 's' : ''}` : 'Rien de nouveau dans cette sauvegarde');
    } catch (err) { busy(null); toast(err.message || 'Échec de la restauration'); }
  };
  input.click();
}

async function wipeFlow() {
  if (!(await confirmBox('Effacer TOUT le coffre ? Les photos, les vidéos, les albums et le code seront supprimés.', 'Tout effacer'))) return;
  const pin = await askPin('Confirme avec ton code', 'Cette action est définitive');
  if (pin == null) return;
  busy('Vérification…');
  const valid = await store.checkPin(pin);
  busy(null);
  if (!valid) { toast('Code incorrect'); return; }
  closeViewer(true);
  await store.wipeAll();
  for (const u of state.thumbs.values()) URL.revokeObjectURL(u);
  state.thumbs.clear();
  ['cf-len', 'cf-resume', 'cf-lastbackup', 'cf-changed', 'cf-backup-snooze'].forEach((k) => localStorage.removeItem(k));
  state.filter = 'albums'; state.album = null; state.pickFor = null;
  toast('Coffre effacé');
  showLock();
}

// ---------- Démarrage ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
if (!window.crypto?.subtle || !window.indexedDB || !self.hashwasm) {
  document.body.innerHTML = '<p style="padding:40px;text-align:center">Ce navigateur ne permet pas le chiffrement. Ouvre l’appli en https avec Safari, Chrome ou Firefox à jour.</p>';
} else {
  showLock();
  checkUpdate();
}
