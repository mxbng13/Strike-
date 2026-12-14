import * as store from './store.js';
import { openEditor, closeEditor, editorBusy, loadVideo } from './editor.js';

const $ = (s) => document.querySelector(s);
const show = (id) => document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));

const state = {
  items: [], filter: 'all', selecting: false, sel: new Set(),
  thumbs: new Map(), // id -> objectURL
  viewIndex: -1, viewUrl: null,
  busy: false, suspendLock: 0, lastActive: Date.now(),
};

const PREF = {
  get len() { return +(localStorage.getItem('cf-len') || 6); },
  set len(v) { localStorage.setItem('cf-len', v); },
  get idle() { return +(localStorage.getItem('cf-idle') || 3); },
  set idle(v) { localStorage.setItem('cf-idle', v); },
};

// ---------- Petits outils d'interface ----------
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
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
function choose(title, options) {
  return openSheet((card, close) => {
    card.insertAdjacentHTML('beforeend', '<h3></h3>');
    card.querySelector('h3').textContent = title;
    const g = document.createElement('div'); g.className = 'group';
    for (const [id, label, danger] of options) { const b = row(label, { danger }); b.onclick = () => close(id); g.appendChild(b); }
    const c = document.createElement('div'); c.className = 'group';
    const cancel = row('Annuler'); cancel.onclick = () => close(null); c.appendChild(cancel);
    card.append(g, c);
  });
}
async function confirmBox(title, okLabel = 'Confirmer', danger = true) {
  return (await choose(title, [['ok', okLabel, danger]])) === 'ok';
}
const ui = { toast, busy, choose, confirm: confirmBox };

// ---------- Pavé numérique ----------
function buildPad(padEl, dotsEl, { length, onDone, okButton = false }) {
  let value = '';
  const paint = () => {
    const n = okButton ? Math.max(length, value.length) : length;
    dotsEl.innerHTML = '';
    for (let i = 0; i < n; i++) { const d = document.createElement('i'); if (i < value.length) d.className = 'on'; dotsEl.appendChild(d); }
    if (okBtn) okBtn.disabled = value.length < 4;
  };
  padEl.innerHTML = '';
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', okButton ? 'ok' : '', '0', 'del'];
  let okBtn = null;
  for (const k of keys) {
    const b = document.createElement('button');
    if (k === 'del') { b.className = 'ghost'; b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1Z"/><path d="m16 9-5 6M11 9l5 6"/></svg>'; b.setAttribute('aria-label', 'Effacer'); }
    else if (k === 'ok') { b.className = 'ok'; b.innerHTML = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>'; okBtn = b; b.setAttribute('aria-label', 'Valider'); }
    else if (!k) b.className = 'blank';
    else b.textContent = k;
    b.onclick = () => press(k);
    padEl.appendChild(b);
  }
  const press = (k) => {
    if (pad.locked) return;
    if (k === 'del') value = value.slice(0, -1);
    else if (k === 'ok') { if (value.length >= 4) { const v = value; value = ''; paint(); onDone(v); } return; }
    else if (k && value.length < (okButton ? 8 : length)) value += k;
    paint();
    if (!okButton && value.length === length) { const v = value; setTimeout(() => { value = ''; paint(); onDone(v); }, 120); }
  };
  const pad = {
    locked: false, press,
    error() { dotsEl.classList.remove('shake'); void dotsEl.offsetWidth; dotsEl.classList.add('shake'); navigator.vibrate?.(200); },
    setLength(n) { length = n; value = ''; paint(); },
  };
  paint();
  return pad;
}

let activePad = null;
document.addEventListener('keydown', (e) => {
  if (!activePad) return;
  if (/^[0-9]$/.test(e.key)) activePad.press(e.key);
  else if (e.key === 'Backspace') activePad.press('del');
  else if (e.key === 'Enter') activePad.press('ok');
});

// Fenêtre de saisie d'un code (changer le code, confirmer une suppression, restaurer).
function askPin(title, sub, { length = PREF.len, free = false } = {}) {
  return new Promise((resolve) => {
    const m = $('#pinmodal');
    $('#pm-title').textContent = title; $('#pm-sub').textContent = sub; $('#pm-msg').textContent = '';
    const prev = activePad;
    const finish = (v) => { m.classList.add('hidden'); activePad = prev; resolve(v); };
    const pad = buildPad($('#pm-pad'), $('#pm-dots'), { length, okButton: free, onDone: (v) => finish(v) });
    activePad = pad;
    $('#pm-close').onclick = () => finish(null);
    m.classList.remove('hidden');
  });
}
function pinMsg(text) { $('#pm-msg').textContent = text; }

// ---------- Écran du code ----------
const FAILS = {
  get n() { return +(localStorage.getItem('cf-fails') || 0); },
  set n(v) { localStorage.setItem('cf-fails', v); },
  get until() { return +(localStorage.getItem('cf-until') || 0); },
  set until(v) { localStorage.setItem('cf-until', v); },
};

let lockTimer;
function lockCountdown(pad) {
  clearInterval(lockTimer);
  const tick = () => {
    const left = Math.ceil((FAILS.until - Date.now()) / 1000);
    if (left <= 0) { clearInterval(lockTimer); pad.locked = false; $('#lock-msg').textContent = ''; return; }
    pad.locked = true;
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
  if (first) setupFlow(); else unlockFlow();
}

function unlockFlow() {
  $('#lock-title').textContent = 'Coffre';
  $('#lock-sub').textContent = 'Entre ton code';
  const pad = buildPad($('#lock-pad'), $('#lock-dots'), {
    length: PREF.len,
    onDone: async (pin) => {
      pad.locked = true;
      $('#lock-sub').textContent = 'Ouverture…';
      const ok = await store.unlock(pin);
      $('#lock-sub').textContent = 'Entre ton code';
      pad.locked = false;
      if (ok) { FAILS.n = 0; FAILS.until = 0; enterVault(); return; }
      pad.error();
      const n = ++FAILS.n;
      if (n >= 5) { FAILS.until = Date.now() + Math.min(30000 * 2 ** (n - 5), 15 * 60000); lockCountdown(pad); }
      else $('#lock-msg').textContent = `Code incorrect (${5 - n} essai${5 - n > 1 ? 's' : ''} avant attente)`;
    },
  });
  activePad = pad;
  if (FAILS.until > Date.now()) lockCountdown(pad);
}

function setupFlow() {
  let len = 6, first = null;
  const lenBox = $('#lock-len');
  const start = () => {
    first = null;
    $('#lock-title').textContent = 'Bienvenue';
    $('#lock-sub').textContent = `Choisis un code à ${len} chiffres pour protéger ton coffre`;
    lenBox.classList.remove('hidden');
    pad.setLength(len);
  };
  const pad = buildPad($('#lock-pad'), $('#lock-dots'), {
    length: len,
    onDone: async (pin) => {
      if (!first) {
        first = pin;
        $('#lock-sub').textContent = 'Retape le même code pour confirmer';
        $('#lock-msg').textContent = '';
        lenBox.classList.add('hidden');
        return;
      }
      if (pin !== first) { pad.error(); $('#lock-msg').textContent = 'Les deux codes sont différents, recommence'; start(); return; }
      pad.locked = true;
      $('#lock-sub').textContent = 'Création du coffre…';
      await store.createPin(pin);
      PREF.len = len;
      pad.locked = false;
      navigator.storage?.persist?.();
      enterVault();
      toast('Coffre créé. Ne perds pas ton code : il est impossible de le récupérer.');
    },
  });
  activePad = pad;
  lenBox.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('on', +b.dataset.len === len);
    b.onclick = () => { len = +b.dataset.len; lenBox.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); start(); };
  });
  start();
}

async function enterVault() {
  activePad = null;
  state.lastActive = Date.now();
  show('gallery');
  await refresh();
}

function lockNow() {
  if (!store.isUnlocked()) return;
  closeEditor();
  closeViewer(true);
  store.lock();
  for (const u of state.thumbs.values()) URL.revokeObjectURL(u);
  state.thumbs.clear();
  state.items = [];
  setSelecting(false);
  $('#grid').innerHTML = '';
  $('#sheet').classList.add('hidden');
  $('#pinmodal').classList.add('hidden');
  busy(null);
  showLock();
}

// Verrouillage quand on quitte l'appli ou après un moment sans rien toucher.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (store.isUnlocked() && !state.suspendLock) $('#privacy').classList.remove('hidden');
    if (store.isUnlocked() && !state.suspendLock && !state.busy) lockNow();
  } else if (!state.suspendLock) {
    $('#privacy').classList.add('hidden');
  }
});
['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((ev) => addEventListener(ev, () => { state.lastActive = Date.now(); }, { passive: true }));
setInterval(() => {
  if (!store.isUnlocked() || state.busy || state.suspendLock || editorBusy()) return;
  const v = $('#v-stage video');
  if (v && !v.paused) { state.lastActive = Date.now(); return; }
  if (Date.now() - state.lastActive > PREF.idle * 60000) lockNow();
}, 10000);

// Pendant un choix de fichier ou un partage, le téléphone peut masquer la page : on ne verrouille pas.
async function withoutAutoLock(fn) {
  state.suspendLock++;
  try { return await fn(); } finally {
    setTimeout(() => { state.suspendLock = Math.max(0, state.suspendLock - 1); $('#privacy').classList.add('hidden'); }, 800);
  }
}

// ---------- Galerie ----------
function visibleItems() {
  return state.items.filter((it) =>
    state.filter === 'all' ? true
      : state.filter === 'fav' ? it.fav
        : it.type.startsWith(state.filter));
}

const fmtDur = (t) => { t = Math.round(t || 0); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

async function refresh() {
  state.items = await store.listItems();
  renderGrid();
}

let thumbObserver;
function renderGrid() {
  const grid = $('#grid');
  grid.innerHTML = '';
  const list = visibleItems();
  const nP = state.items.filter((i) => i.type.startsWith('image')).length;
  const nV = state.items.length - nP;
  $('#count').textContent = state.items.length ? `${nP} photo${nP > 1 ? 's' : ''} · ${nV} vidéo${nV > 1 ? 's' : ''}` : '';
  const empty = !list.length;
  $('#empty').classList.toggle('hidden', !empty);
  if (empty) {
    $('#empty-title').textContent = state.items.length ? 'Rien ici' : 'Ton coffre est vide';
    $('#empty-sub').textContent = state.items.length
      ? (state.filter === 'fav' ? 'Touche le cœur sur une photo ou une vidéo pour l’ajouter aux favoris.' : 'Aucun fichier de ce type.')
      : 'Ajoute des photos et des vidéos avec le bouton +. Elles sont chiffrées avec ton code et restent sur ton appareil.';
  }
  thumbObserver?.disconnect();
  thumbObserver = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { thumbObserver.unobserve(e.target); loadThumb(e.target); }
  }, { root: grid, rootMargin: '400px' });
  const frag = document.createDocumentFragment();
  list.forEach((it, idx) => {
    const t = document.createElement('div');
    t.className = 'tile' + (state.sel.has(it.id) ? ' sel' : '');
    t.dataset.id = it.id;
    t.innerHTML = '<img alt="" draggable="false"><span class="check"></span>';
    if (it.type.startsWith('video')) t.insertAdjacentHTML('beforeend', `<span class="badge"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8Z"/></svg>${fmtDur(it.duration)}</span>`);
    if (it.fav) t.insertAdjacentHTML('beforeend', '<span class="fav"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5C19 15.6 12 20 12 20Z"/></svg></span>');
    t.onclick = () => {
      if (state.selecting) toggleSel(it.id, t);
      else openViewer(idx);
    };
    let press;
    t.onpointerdown = () => { press = setTimeout(() => { if (!state.selecting) { setSelecting(true); toggleSel(it.id, t); } }, 550); };
    t.onpointerup = t.onpointerleave = t.onpointercancel = () => clearTimeout(press);
    t.oncontextmenu = (e) => e.preventDefault();
    frag.appendChild(t);
    thumbObserver.observe(t);
  });
  grid.appendChild(frag);
}

async function loadThumb(tile) {
  const id = tile.dataset.id;
  let url = state.thumbs.get(id);
  if (!url) {
    try {
      const buf = await store.getThumb(id);
      if (!buf || !store.isUnlocked()) return;
      url = URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' }));
      state.thumbs.set(id, url);
    } catch { return; }
  }
  const img = tile.querySelector('img');
  img.onload = () => img.classList.add('ok');
  img.src = url;
}

function setSelecting(on) {
  state.selecting = on;
  state.sel.clear();
  $('#gallery').classList.toggle('selecting', on);
  $('#selbar').classList.toggle('hidden', !on);
  $('#btn-select').textContent = on ? 'OK' : 'Choisir';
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
  state.filter = b.dataset.f;
  $('#filters').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
  renderGrid();
};
$('#btn-select').onclick = () => setSelecting(!state.selecting);
$('#sel-cancel').onclick = () => setSelecting(false);
$('#btn-lock').onclick = () => lockNow();
$('#sel-delete').onclick = async () => {
  const ids = [...state.sel]; if (!ids.length) return;
  if (!(await confirmBox(`Supprimer ${ids.length} élément${ids.length > 1 ? 's' : ''} définitivement ?`, 'Supprimer'))) return;
  await removeItems(ids);
  setSelecting(false);
};
$('#sel-share').onclick = async () => {
  const ids = [...state.sel]; if (!ids.length) return;
  await exportItems(state.items.filter((i) => ids.includes(i.id)));
};

async function removeItems(ids) {
  await store.deleteItems(ids);
  for (const id of ids) { const u = state.thumbs.get(id); if (u) URL.revokeObjectURL(u); state.thumbs.delete(id); }
  await refresh();
  toast(ids.length > 1 ? `${ids.length} éléments supprimés` : 'Supprimé');
}

// ---------- Ajout de fichiers ----------
function pickFiles(sel) {
  // appelé directement dans le geste de l'utilisateur (sinon le navigateur bloque l'ouverture)
  state.suspendLock++;
  const input = $(sel);
  input.value = '';
  input.click();
  // le compteur est rendu au retour sur la page (fichiers choisis ou annulation)
  const release = () => { window.removeEventListener('focus', release); setTimeout(() => { if (state.suspendLock) state.suspendLock--; }, 1500); };
  window.addEventListener('focus', release);
}
$('#fab').onclick = () => openSheet((card, close) => {
  card.insertAdjacentHTML('beforeend', '<h3>Ajouter au coffre</h3>');
  const g = document.createElement('div'); g.className = 'group';
  const a = row('Choisir des photos et vidéos'); a.onclick = () => { close(); pickFiles('#file-pick'); };
  const b = row('Prendre une photo ou une vidéo'); b.onclick = () => { close(); pickFiles('#file-camera'); };
  g.append(a, b);
  const c = document.createElement('div'); c.className = 'group';
  const x = row('Annuler'); x.onclick = () => close(); c.appendChild(x);
  card.append(g, c);
});
for (const id of ['#file-pick', '#file-camera']) {
  $(id).onchange = async (e) => {
    const files = [...e.target.files];
    if (files.length) await importFiles(files);
  };
}

async function importFiles(files) {
  let ok = 0, fail = 0;
  const media = files.filter((f) => /^(image|video)\//.test(f.type) || /\.(heic|heif|jpe?g|png|gif|webp|mp4|mov|m4v|webm)$/i.test(f.name));
  for (let i = 0; i < media.length; i++) {
    const f = media[i];
    busy(`Ajout ${i + 1} / ${media.length}…`, i / media.length);
    try {
      const type = f.type || (/\.(mp4|mov|m4v|webm)$/i.test(f.name) ? 'video/mp4' : 'image/jpeg');
      const info = await makeThumb(f, type);
      const buf = await f.arrayBuffer();
      await store.addItem({
        name: f.name, type, size: f.size, date: f.lastModified || Date.now(), added: Date.now() + i,
        w: info.w, h: info.h, duration: info.duration || 0, fav: false,
      }, buf, info.thumb);
      ok++;
    } catch (err) {
      console.error(err); fail++;
    }
  }
  busy(null);
  await refresh();
  if (ok) toast(`${ok} élément${ok > 1 ? 's' : ''} ajouté${ok > 1 ? 's' : ''} et chiffré${ok > 1 ? 's' : ''}` + (fail ? ` · ${fail} échec${fail > 1 ? 's' : ''}` : ''));
  else if (fail) toast("Impossible d'ajouter ces fichiers");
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
    const url = URL.createObjectURL(blob);
    try {
      const v = await loadVideo(url);
      const t = Math.min(1, (v.duration || 0) / 3);
      await new Promise((r) => { const to = setTimeout(r, 4000); v.onseeked = () => { clearTimeout(to); r(); }; v.currentTime = t; });
      const thumb = await toJpeg(v, v.videoWidth, v.videoHeight);
      const out = { w: v.videoWidth, h: v.videoHeight, duration: v.duration, thumb: await thumb };
      v.removeAttribute('src'); v.load();
      return out;
    } catch {
      return { w: 0, h: 0, duration: 0, thumb: null };
    } finally { URL.revokeObjectURL(url); }
  }
  let bmp;
  try { bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
  catch {
    const url = URL.createObjectURL(blob);
    try { bmp = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; }); await bmp.decode?.(); }
    catch { throw new Error('Format d’image non pris en charge'); }
    finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  const w = bmp.naturalWidth || bmp.width, h = bmp.naturalHeight || bmp.height;
  const thumb = await toJpeg(bmp, w, h);
  bmp.close?.();
  return { w, h, thumb };
}

// ---------- Visionneuse ----------
async function openViewer(index) {
  const list = visibleItems();
  if (index < 0 || index >= list.length) return;
  state.viewIndex = index;
  const it = list[index];
  show('viewer');
  $('#viewer').classList.remove('chrome-off');
  const stage = $('#v-stage');
  if (state.viewUrl) { URL.revokeObjectURL(state.viewUrl); state.viewUrl = null; }
  stage.innerHTML = '';
  const thumbUrl = state.thumbs.get(it.id);
  if (thumbUrl && it.type.startsWith('image')) stage.innerHTML = `<img src="${thumbUrl}" alt="">`;
  else stage.innerHTML = '<div class="spinner"></div>';
  const d = new Date(it.date || it.added);
  $('#v-date').textContent = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#v-info').textContent = [it.w && it.h ? `${it.w}×${it.h}` : '', fmtSize(it.size), it.type.startsWith('video') ? fmtDur(it.duration) : ''].filter(Boolean).join(' · ');
  $('#v-fav').classList.toggle('on', !!it.fav);
  $('#v-prev').style.visibility = index > 0 ? '' : 'hidden';
  $('#v-next').style.visibility = index < list.length - 1 ? '' : 'hidden';
  let buf;
  try { buf = await store.getData(it.id); } catch { toast('Impossible de déchiffrer ce fichier'); return; }
  if (state.viewIndex !== index || !buf || !$('#viewer').classList.contains('active')) return;
  const url = URL.createObjectURL(new Blob([buf], { type: it.type }));
  state.viewUrl = url;
  if (it.type.startsWith('video')) {
    const v = document.createElement('video');
    v.src = url; v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.autoplay = true;
    stage.innerHTML = ''; stage.appendChild(v);
  } else {
    const img = new Image();
    img.alt = ''; img.src = url;
    img.onload = () => { if (state.viewUrl === url) { stage.innerHTML = ''; stage.appendChild(img); } };
  }
}
function closeViewer(silent) {
  const v = $('#v-stage video'); if (v) v.pause();
  $('#v-stage').innerHTML = '';
  if (state.viewUrl) { URL.revokeObjectURL(state.viewUrl); state.viewUrl = null; }
  state.viewIndex = -1;
  if (!silent) show('gallery');
}
const fmtSize = (b) => !b ? '' : b > 1e9 ? (b / 1e9).toFixed(1) + ' Go' : b > 1e6 ? (b / 1e6).toFixed(1) + ' Mo' : Math.round(b / 1e3) + ' ko';
const currentItem = () => visibleItems()[state.viewIndex];

$('#v-back').onclick = () => closeViewer();
$('#v-prev').onclick = () => openViewer(state.viewIndex - 1);
$('#v-next').onclick = () => openViewer(state.viewIndex + 1);
$('#v-fav').onclick = async () => {
  const it = currentItem(); if (!it) return;
  it.fav = !it.fav;
  const { id, ...meta } = it;
  await store.updateMeta(id, meta);
  $('#v-fav').classList.toggle('on', it.fav);
  renderGrid();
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
$('#v-edit').onclick = async () => {
  const it = currentItem(); if (!it) return;
  busy('Ouverture…');
  try {
    const buf = await store.getData(it.id);
    const blob = new Blob([buf], { type: it.type });
    closeViewer(true);
    show('editor');
    await openEditor({
      item: it, blob, ui,
      onSave: async (res) => saveEdit(it, res),
      onClose: () => { show('gallery'); },
    });
  } catch (err) {
    toast(err.message || "Impossible d'ouvrir l'éditeur");
    show('gallery');
  } finally { busy(null); }
};

async function saveEdit(orig, res) {
  busy('Chiffrement…');
  const info = await makeThumb(res.blob, res.type);
  const buf = await res.blob.arrayBuffer();
  const ext = res.type.split('/')[1].replace('jpeg', 'jpg');
  const base = (orig.name || 'fichier').replace(/\.[^.]+$/, '');
  const meta = {
    ...orig, name: res.mode === 'replace' ? `${base}.${ext}` : `${base}-modifié.${ext}`, type: res.type, size: buf.byteLength,
    w: res.w, h: res.h, duration: res.duration || info.duration || 0,
  };
  delete meta.id;
  if (res.mode === 'replace') {
    await store.replaceItem(orig.id, meta, buf, info.thumb);
    const u = state.thumbs.get(orig.id); if (u) URL.revokeObjectURL(u); state.thumbs.delete(orig.id);
  } else {
    meta.added = Date.now(); meta.date = Date.now(); meta.fav = false;
    await store.addItem(meta, buf, info.thumb);
  }
  await refresh();
  toast(res.mode === 'replace' ? 'Modifications enregistrées' : 'Copie enregistrée');
}

// Balayage gauche / droite et affichage plein écran
(() => {
  const st = $('#v-stage');
  let x0 = null, y0 = 0, t0 = 0;
  st.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'VIDEO') return; x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); });
  st.addEventListener('pointerup', (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) openViewer(state.viewIndex + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) closeViewer();
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && Date.now() - t0 < 300) $('#viewer').classList.toggle('chrome-off');
  });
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

async function settings() {
  const est = await navigator.storage?.estimate?.().catch(() => null);
  const total = state.items.reduce((s, i) => s + (i.size || 0), 0);
  const choice = await openSheet((card, close) => {
    const h = document.createElement('h3'); h.textContent = 'Réglages';
    card.appendChild(h);
    const sec = (title) => { const t = document.createElement('div'); t.className = 'grp-title'; t.textContent = title; const g = document.createElement('div'); g.className = 'group'; card.append(t, g); return g; };

    const g1 = sec('Sécurité');
    const b1 = row('Changer le code'); b1.onclick = () => close('pin'); g1.appendChild(b1);
    const idle = document.createElement('div'); idle.className = 'row';
    idle.innerHTML = '<span class="lbl">Verrouiller après</span><div class="seg"></div>';
    for (const m of [1, 3, 5, 10]) {
      const b = document.createElement('button'); b.textContent = m + ' min'; b.className = PREF.idle === m ? 'on' : '';
      b.onclick = () => { PREF.idle = m; idle.querySelectorAll('.seg button').forEach((x) => x.classList.toggle('on', x === b)); };
      idle.querySelector('.seg').appendChild(b);
    }
    g1.appendChild(idle);
    const b2 = row('Verrouiller maintenant'); b2.onclick = () => close('lock'); g1.appendChild(b2);

    const g2 = sec('Sauvegarde');
    const b3 = row('Exporter une sauvegarde chiffrée'); b3.onclick = () => close('backup'); g2.appendChild(b3);
    const b4 = row('Restaurer une sauvegarde'); b4.onclick = () => { close(); restoreFlow(); }; g2.appendChild(b4);

    const g3 = sec('Stockage');
    g3.appendChild(Object.assign(row('Dans le coffre', { value: fmtSize(total) || '0 ko' }), { disabled: true }));
    if (est?.quota) g3.appendChild(Object.assign(row('Place disponible', { value: fmtSize(est.quota - est.usage) }), { disabled: true }));
    const b5 = row('Tout effacer', { danger: true }); b5.onclick = () => close('wipe'); g3.appendChild(b5);
    const note = document.createElement('p'); note.className = 'note';
    note.textContent = 'Tout est chiffré (AES-256) avec ton code et reste sur cet appareil. Si tu oublies ton code, personne ne peut récupérer les fichiers. Pense à exporter une sauvegarde de temps en temps.';
    card.appendChild(note);
  });
  if (choice === 'pin') changePinFlow();
  else if (choice === 'lock') lockNow();
  else if (choice === 'backup') backupFlow();
  else if (choice === 'wipe') wipeFlow();
}

async function changePinFlow() {
  const old = await askPin('Code actuel', 'Entre ton code actuel');
  if (old == null) return;
  if (!(await store.checkPin(old))) { toast('Code incorrect'); return; }
  const len = await choose('Longueur du nouveau code', [['4', '4 chiffres'], ['6', '6 chiffres']]);
  if (!len) return;
  const a = await askPin('Nouveau code', `Choisis un code à ${len} chiffres`, { length: +len });
  if (a == null) return;
  const b = await askPin('Confirme', 'Retape le nouveau code', { length: +len });
  if (b == null) return;
  if (a !== b) { toast('Les deux codes sont différents'); return; }
  busy('Changement du code…');
  const ok = await store.changePin(old, a);
  busy(null);
  if (ok) { PREF.len = +len; toast('Code modifié'); } else toast('Échec du changement de code');
}

async function backupFlow() {
  busy('Préparation de la sauvegarde…', 0);
  try {
    const blob = await store.exportBackup((i, n) => busy(`Préparation de la sauvegarde… ${i}/${n}`, i / n));
    const d = new Date().toISOString().slice(0, 10);
    const file = new File([blob], `coffre-${d}.coffre`, { type: 'application/octet-stream' });
    busy(null);
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await withoutAutoLock(async () => { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') downloadFiles([file]); } });
    } else downloadFiles([file]);
  } catch (err) {
    busy(null); toast(err.message || 'Échec de la sauvegarde');
  }
}

function restoreFlow() {
  const input = document.createElement('input');
  input.type = 'file';
  state.suspendLock++;
  const release = () => { window.removeEventListener('focus', release); setTimeout(() => { if (state.suspendLock) state.suspendLock--; }, 1500); };
  window.addEventListener('focus', release);
  input.onchange = async () => {
    const f = input.files[0]; if (!f) return;
    const pin = await askPin('Code de la sauvegarde', 'Entre le code utilisé quand la sauvegarde a été faite', { free: true });
    if (pin == null) return;
    busy('Restauration…', 0);
    try {
      const n = await store.importBackup(f, pin, (p, t) => busy('Restauration…', p / t));
      busy(null);
      await refresh();
      toast(n ? `${n} élément${n > 1 ? 's' : ''} restauré${n > 1 ? 's' : ''}` : 'Rien de nouveau dans cette sauvegarde');
    } catch (err) { busy(null); toast(err.message || 'Échec de la restauration'); }
  };
  input.click();
}

async function wipeFlow() {
  if (!(await confirmBox('Effacer TOUT le coffre ? Les photos, les vidéos et le code seront supprimés.', 'Tout effacer'))) return;
  const pin = await askPin('Confirme avec ton code', 'Cette action est définitive');
  if (pin == null) return;
  if (!(await store.checkPin(pin))) { toast('Code incorrect'); return; }
  await store.wipeAll();
  for (const u of state.thumbs.values()) URL.revokeObjectURL(u);
  state.thumbs.clear();
  localStorage.removeItem('cf-len');
  toast('Coffre effacé');
  showLock();
}

// ---------- Démarrage ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
if (!window.crypto?.subtle || !window.indexedDB) {
  document.body.innerHTML = '<p style="padding:40px;text-align:center">Ce navigateur ne permet pas le chiffrement. Ouvre l’appli en https avec Safari, Chrome ou Firefox à jour.</p>';
} else {
  showLock();
}
