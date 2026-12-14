// Éditeur photo et vidéo : filtres, réglages, recadrage, rotation, miroir,
// dessin (photo), découpe du début / de la fin et son (vidéo).
import { FILTERS, ADJUST, defaultLook, applyLook } from './colors.js';
import { fastExportSupported, fastExportVideo } from './vexport.js';

const $ = (s) => document.querySelector(s);
const FULL = { x: 0, y: 0, w: 1, h: 1 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const COLORS = ['#ffffff', '#111111', '#ff4d4d', '#ffb020', '#ffe14d', '#4cd964', '#3fa9ff', '#a66bff', '#ff6bcb'];

const ICONS = {
  filters: '<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="5.5"/><circle cx="15" cy="9" r="5.5"/><circle cx="12" cy="15" r="5.5"/></svg>',
  adjust: '<svg viewBox="0 0 24 24"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
  crop: '<svg viewBox="0 0 24 24"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M2 6h14a2 2 0 0 1 2 2v14"/></svg>',
  draw: '<svg viewBox="0 0 24 24"><path d="M3 21c3 0 4-1.5 4-3.5a2.5 2.5 0 0 0-5 0"/><path d="M7 17 19.5 4.5a2 2 0 0 1 3 3L10 20"/></svg>',
  sound: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>',
  rotate: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
  flip: '<svg viewBox="0 0 24 24"><path d="M12 3v18"/><path d="M8 7 3 12l5 5V7ZM16 7l5 5-5 5V7Z"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
};

let S = null;
const canvas = () => $('#e-canvas');

const oriented = (w, h) => (S.rot % 180 ? [h, w] : [w, h]);

// Dessine la source orientée et recadrée dans un contexte outW x outH.
function drawOriented(ctx, src, outW, outH, crop) {
  const [rw, rh] = oriented(S.sw, S.sh);
  ctx.save();
  ctx.scale(outW / (crop.w * rw), outH / (crop.h * rh));
  ctx.translate(-crop.x * rw, -crop.y * rh);
  if (S.flip) { ctx.translate(rw, 0); ctx.scale(-1, 1); }
  if (S.rot === 90) { ctx.translate(rw, 0); ctx.rotate(Math.PI / 2); }
  else if (S.rot === 180) { ctx.translate(rw, rh); ctx.rotate(Math.PI); }
  else if (S.rot === 270) { ctx.translate(0, rh); ctx.rotate(-Math.PI / 2); }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, S.sw, S.sh);
  ctx.restore();
}

function drawStrokes(ctx, outW, outH, crop) {
  if (!S.strokes.length) return;
  const [rw, rh] = oriented(S.sw, S.sh);
  const kx = outW / crop.w, ky = outH / crop.h;
  const diag = Math.hypot(rw, rh) * (outW / (crop.w * rw));
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const st of S.strokes) {
    ctx.strokeStyle = ctx.fillStyle = st.color;
    ctx.lineWidth = st.size * diag;
    const p = st.pts;
    ctx.beginPath();
    if (p.length === 2) {
      ctx.arc((p[0] - crop.x) * kx, (p[1] - crop.y) * ky, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.moveTo((p[0] - crop.x) * kx, (p[1] - crop.y) * ky);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo((p[i] - crop.x) * kx, (p[i + 1] - crop.y) * ky);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- Mise en page et rendu de l'aperçu ----------
function viewCrop() { return S.tool === 'crop' ? FULL : S.crop; }

function layout() {
  const stage = $('#e-stage');
  const maxW = stage.clientWidth - 24, maxH = stage.clientHeight - 24;
  const c = viewCrop();
  const [rw, rh] = oriented(S.sw, S.sh);
  const cw = c.w * rw, ch = c.h * rh;
  const k = Math.min(maxW / cw, maxH / ch);
  const cssW = Math.max(1, Math.floor(cw * k)), cssH = Math.max(1, Math.floor(ch * k));
  let pw = cssW * Math.min(devicePixelRatio || 1, 2), ph = cssH * Math.min(devicePixelRatio || 1, 2);
  const lim = 1100 / Math.max(pw, ph);
  if (lim < 1) { pw *= lim; ph *= lim; }
  const cv = canvas();
  cv.width = Math.max(1, Math.round(pw)); cv.height = Math.max(1, Math.round(ph));
  cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
  S.cache.width = cv.width; S.cache.height = cv.height;
  S.cacheOk = false;
  render();
}

function render() {
  if (!S) return;
  const cv = canvas();
  const ctx = cv.getContext('2d');
  const c = viewCrop();
  if (!S.cacheOk) {
    const cc = S.cache.getContext('2d', { willReadFrequently: true });
    cc.clearRect(0, 0, S.cache.width, S.cache.height);
    drawOriented(cc, S.preview, S.cache.width, S.cache.height, c);
    applyLook(cc, S.cache.width, S.cache.height, S.look);
    S.cacheOk = S.kind === 'image';
  }
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.drawImage(S.cache, 0, 0);
  drawStrokes(ctx, cv.width, cv.height, c);
  if (S.tool === 'crop') placeCropBox();
}
function invalidate() { if (S) { S.cacheOk = false; render(); } }

// ---------- Outils ----------
function tools() {
  return S.kind === 'image'
    ? [['filters', 'Filtres'], ['adjust', 'Réglages'], ['crop', 'Recadrer'], ['draw', 'Dessin']]
    : [['filters', 'Filtres'], ['adjust', 'Réglages'], ['crop', 'Recadrer'], ['sound', 'Son']];
}

function renderTools() {
  const nav = $('#e-tools');
  nav.innerHTML = '';
  for (const [id, name] of tools()) {
    const b = document.createElement('button');
    b.className = S.tool === id ? 'on' : '';
    b.innerHTML = (id === 'sound' && S.muted ? ICONS.mute : ICONS[id]) + `<span>${name}</span>`;
    b.onclick = () => setTool(id);
    nav.appendChild(b);
  }
}

function setTool(id) {
  const wasCrop = S.tool === 'crop';
  S.tool = id;
  $('#crop-box').classList.toggle('hidden', id !== 'crop');
  $('#editor').classList.toggle('drawing', id === 'draw');
  renderTools();
  renderPanel();
  if (wasCrop !== (id === 'crop')) layout(); else render();
}

function renderPanel() {
  const p = $('#e-panel');
  p.innerHTML = '';
  if (S.tool === 'filters') panelFilters(p);
  else if (S.tool === 'adjust') panelAdjust(p);
  else if (S.tool === 'crop') panelCrop(p);
  else if (S.tool === 'draw') panelDraw(p);
  else if (S.tool === 'sound') panelSound(p);
}

function panelFilters(p) {
  const strip = document.createElement('div');
  strip.className = 'strip';
  const size = 64 * Math.min(devicePixelRatio || 1, 2);
  // Petite vignette carrée de la source pour l'aperçu des filtres
  const base = document.createElement('canvas');
  base.width = base.height = size;
  const [rw, rh] = oriented(S.sw, S.sh);
  const side = Math.min(rw, rh);
  const sq = { x: (rw - side) / 2 / rw, y: (rh - side) / 2 / rh, w: side / rw, h: side / rh };
  drawOriented(base.getContext('2d'), S.preview, size, size, sq);
  for (const f of FILTERS) {
    const el = document.createElement('button');
    el.className = 'fthumb' + (S.look.filter === f.id ? ' on' : '');
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(base, 0, 0);
    applyLook(cx, size, size, { ...defaultLook(), filter: f.id });
    el.append(c, Object.assign(document.createElement('span'), { textContent: f.name }));
    el.onclick = () => {
      S.look.filter = f.id;
      strip.querySelectorAll('.fthumb').forEach((x) => x.classList.remove('on'));
      el.classList.add('on');
      S.dirty = true; invalidate();
    };
    strip.appendChild(el);
  }
  p.appendChild(strip);
  requestAnimationFrame(() => strip.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }));
}

function panelAdjust(p) {
  const list = document.createElement('div');
  list.className = 'adj-list';
  const row = document.createElement('div');
  row.className = 'slider-row';
  const range = Object.assign(document.createElement('input'), { type: 'range', step: 1 });
  const out = document.createElement('output');
  out.title = 'Toucher pour remettre à zéro';
  row.append(range, out);
  const show = () => {
    const a = ADJUST.find((x) => x.id === S.adj);
    range.min = a.min; range.max = a.max; range.value = S.look[a.id];
    out.textContent = S.look[a.id] > 0 && a.min < 0 ? '+' + S.look[a.id] : S.look[a.id];
    list.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', b.dataset.id === S.adj);
      b.classList.toggle('mod', !!S.look[b.dataset.id]);
    });
  };
  for (const a of ADJUST) {
    const b = document.createElement('button');
    b.dataset.id = a.id; b.textContent = a.name;
    b.onclick = () => { S.adj = a.id; show(); };
    list.appendChild(b);
  }
  let raf = 0;
  range.oninput = () => {
    S.look[S.adj] = +range.value; S.dirty = true; show();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(invalidate);
  };
  out.onclick = () => { S.look[S.adj] = 0; show(); invalidate(); };
  p.append(list, row);
  show();
}

function panelCrop(p) {
  const asp = document.createElement('div');
  asp.className = 'btn-row';
  asp.style.marginBottom = '12px';
  const [rw, rh] = oriented(S.sw, S.sh);
  const ratios = [['Libre', 0], ['Original', rw / rh], ['1:1', 1], ['4:5', 4 / 5], ['16:9', 16 / 9], ['9:16', 9 / 16]];
  for (const [name, r] of ratios) {
    const b = document.createElement('button');
    b.className = 'pill' + (S.aspectName === name ? ' on' : '');
    b.textContent = name;
    b.onclick = () => {
      S.aspectName = name; S.aspect = r;
      if (r) {
        const rn = r * rh / rw; // rapport largeur/hauteur en coordonnées normalisées
        let w = 1, h = 1 / rn;
        if (h > 1) { h = 1; w = rn; }
        S.crop = { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
      }
      S.dirty = true;
      renderPanel(); render();
    };
    asp.appendChild(b);
  }
  const act = document.createElement('div');
  act.className = 'btn-row';
  const mk = (icon, label, fn) => {
    const b = document.createElement('button');
    b.className = 'pill'; b.innerHTML = icon + label; b.onclick = fn; act.appendChild(b);
  };
  mk(ICONS.rotate, 'Pivoter', () => { rotateCW(); });
  mk(ICONS.flip, 'Miroir', () => { flipH(); });
  mk(ICONS.reset, 'Rétablir', () => {
    S.crop = { ...FULL }; S.aspect = 0; S.aspectName = 'Libre';
    renderPanel(); layout();
  });
  p.append(asp, act);
}

function rotateCW() {
  S.rot = (S.rot + (S.flip ? 270 : 90)) % 360;
  const c = S.crop;
  S.crop = { x: 1 - c.y - c.h, y: c.x, w: c.h, h: c.w };
  for (const st of S.strokes) {
    const p = st.pts;
    for (let i = 0; i < p.length; i += 2) { const x = p[i]; p[i] = 1 - p[i + 1]; p[i + 1] = x; }
  }
  if (S.aspect) { S.aspect = 0; S.aspectName = 'Libre'; }
  S.dirty = true;
  renderPanel(); layout();
}
function flipH() {
  S.flip = !S.flip;
  S.crop.x = 1 - S.crop.x - S.crop.w;
  for (const st of S.strokes) for (let i = 0; i < st.pts.length; i += 2) st.pts[i] = 1 - st.pts[i];
  S.dirty = true;
  invalidate();
}

function panelDraw(p) {
  const hint = Object.assign(document.createElement('p'), { className: 'hint', textContent: 'Dessine directement sur la photo' });
  const cols = document.createElement('div');
  cols.className = 'colors';
  for (const c of COLORS) {
    const b = document.createElement('button');
    b.style.background = c;
    b.className = S.brush.color === c ? 'on' : '';
    b.onclick = () => { S.brush.color = c; cols.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); };
    cols.appendChild(b);
  }
  const row = document.createElement('div');
  row.className = 'slider-row';
  const range = Object.assign(document.createElement('input'), { type: 'range', min: 1, max: 40, value: S.brush.size });
  range.oninput = () => { S.brush.size = +range.value; };
  const undo = document.createElement('button');
  undo.className = 'pill'; undo.innerHTML = ICONS.undo + 'Annuler';
  undo.onclick = () => { S.strokes.pop(); render(); };
  row.append(range, undo);
  p.append(hint, cols, row);
}

function panelSound(p) {
  const row = document.createElement('div');
  row.className = 'btn-row';
  const on = document.createElement('button');
  on.className = 'pill' + (!S.muted ? ' on' : ''); on.innerHTML = ICONS.sound + 'Son activé';
  const off = document.createElement('button');
  off.className = 'pill' + (S.muted ? ' on' : ''); off.innerHTML = ICONS.mute + 'Sans le son';
  on.onclick = () => { S.muted = false; S.video.muted = false; S.dirty = true; renderPanel(); renderTools(); };
  off.onclick = () => { S.muted = true; S.video.muted = true; S.dirty = true; renderPanel(); renderTools(); };
  row.append(on, off);
  const hint = Object.assign(document.createElement('p'), { className: 'hint', textContent: 'Coupe le début et la fin avec les poignées jaunes au-dessus.' });
  hint.style.marginTop = '12px';
  p.append(row, hint);
}

// ---------- Recadrage ----------
function placeCropBox() {
  const b = $('#crop-box');
  const c = S.crop;
  b.style.left = c.x * 100 + '%'; b.style.top = c.y * 100 + '%';
  b.style.width = c.w * 100 + '%'; b.style.height = c.h * 100 + '%';
}

function bindCrop() {
  const box = $('#crop-box');
  box.onpointerdown = (e) => {
    if (!S || S.tool !== 'crop') return;
    e.preventDefault();
    box.setPointerCapture(e.pointerId);
    const h = e.target.dataset.h || 'move';
    const st = { ...S.crop };
    const cv = canvas();
    const W = cv.clientWidth, H = cv.clientHeight;
    const sx = e.clientX, sy = e.clientY;
    const [rw, rh] = oriented(S.sw, S.sh);
    const rn = S.aspect ? S.aspect * rh / rw : 0;
    const MIN = 0.06;
    const move = (ev) => {
      const dx = (ev.clientX - sx) / W, dy = (ev.clientY - sy) / H;
      if (h === 'move') {
        S.crop = { ...st, x: clamp(st.x + dx, 0, 1 - st.w), y: clamp(st.y + dy, 0, 1 - st.h) };
      } else {
        const west = h.includes('w'), north = h.includes('n');
        const ax = west ? st.x + st.w : st.x; // coin opposé, fixe
        const ay = north ? st.y + st.h : st.y;
        const px = (west ? st.x : st.x + st.w) + dx;
        const py = (north ? st.y : st.y + st.h) + dy;
        const maxW = west ? ax : 1 - ax, maxH = north ? ay : 1 - ay;
        let w = clamp(west ? ax - px : px - ax, MIN, maxW);
        let hh = clamp(north ? ay - py : py - ay, MIN, maxH);
        if (rn) {
          if (w / rn > hh) hh = w / rn; else w = hh * rn;
          if (w > maxW) { w = maxW; hh = w / rn; }
          if (hh > maxH) { hh = maxH; w = hh * rn; }
        }
        S.crop = { x: west ? ax - w : ax, y: north ? ay - hh : ay, w, h: hh };
      }
      S.dirty = true;
      placeCropBox();
    };
    const up = () => { box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up); };
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
  };
}

// ---------- Dessin ----------
function bindDraw() {
  const cv = canvas();
  cv.onpointerdown = (e) => {
    if (!S || S.tool !== 'draw') return;
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    const r = cv.getBoundingClientRect();
    const c = S.crop;
    const [rw, rh] = oriented(S.sw, S.sh);
    // taille du pinceau : relative à la diagonale de l'image, indépendante du zoom d'affichage
    const cssDiag = Math.hypot(rw, rh) * (r.width / (c.w * rw));
    const stroke = { color: S.brush.color, size: (S.brush.size * 1.2) / cssDiag, pts: [] };
    const add = (ev) => {
      stroke.pts.push(c.x + ((ev.clientX - r.left) / r.width) * c.w, c.y + ((ev.clientY - r.top) / r.height) * c.h);
    };
    add(e);
    S.strokes.push(stroke);
    S.dirty = true;
    render();
    const move = (ev) => { (ev.getCoalescedEvents?.() || [ev]).forEach(add); render(); };
    const up = () => { cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); };
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  };
}

// ---------- Vidéo : lecture et découpe ----------
const fmt = (t) => { t = Math.max(0, t || 0); const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${String(s).padStart(2, '0')}`; };

function updateTimeline() {
  if (!S || S.kind !== 'video') return;
  const d = S.duration || 1;
  const a = S.trim.start / d * 100, b = S.trim.end / d * 100;
  $('#t-sel').style.left = a + '%'; $('#t-sel').style.width = (b - a) + '%';
  $('#t-start').style.left = a + '%'; $('#t-end').style.left = b + '%';
  $('#t-head').style.left = (S.video.currentTime / d * 100) + '%';
  $('#t-time').textContent = `${fmt(S.video.currentTime - S.trim.start)} / ${fmt(S.trim.end - S.trim.start)}`;
  $('#e-timeline').classList.toggle('playing', !S.video.paused);
}

function videoLoop() {
  if (!S || S.kind !== 'video') return;
  const v = S.video;
  if (!v.paused && v.currentTime >= S.trim.end) { v.pause(); v.currentTime = S.trim.start; }
  if (!v.paused || S.needFrame) { S.needFrame = false; S.cacheOk = false; render(); }
  updateTimeline();
  S.raf = requestAnimationFrame(videoLoop);
}

function bindTimeline() {
  const track = $('#t-track');
  const v = () => S.video;
  $('#t-play').onclick = () => {
    const vid = v();
    if (vid.paused) {
      if (vid.currentTime < S.trim.start || vid.currentTime >= S.trim.end - 0.05) vid.currentTime = S.trim.start;
      vid.play().catch(() => {});
    } else vid.pause();
  };
  const timeAt = (ev) => { const r = track.getBoundingClientRect(); return clamp((ev.clientX - r.left) / r.width, 0, 1) * S.duration; };
  track.onpointerdown = (e) => {
    if (!S || S.kind !== 'video') return;
    e.preventDefault();
    track.setPointerCapture(e.pointerId);
    const which = e.target.id === 't-start' ? 'start' : e.target.id === 't-end' ? 'end' : 'seek';
    const vid = v();
    vid.pause();
    const GAP = Math.min(0.5, S.duration / 4);
    const move = (ev) => {
      const t = timeAt(ev);
      if (which === 'start') { S.trim.start = clamp(t, 0, S.trim.end - GAP); vid.currentTime = S.trim.start; S.dirty = true; }
      else if (which === 'end') { S.trim.end = clamp(t, S.trim.start + GAP, S.duration); vid.currentTime = S.trim.end; S.dirty = true; }
      else vid.currentTime = clamp(t, S.trim.start, S.trim.end);
      updateTimeline();
    };
    move(e);
    const up = () => {
      track.removeEventListener('pointermove', move); track.removeEventListener('pointerup', up); track.removeEventListener('pointercancel', up);
      if (which === 'end') vid.currentTime = S.trim.start;
    };
    track.addEventListener('pointermove', move);
    track.addEventListener('pointerup', up);
    track.addEventListener('pointercancel', up);
  };
}

// Charge une vidéo et attend ses dimensions.
// Sur iPhone, une vidéo absente de la page, ou jamais lancée, ne charge souvent rien :
// on la place donc (invisible) dans la page, et on la lance un instant sans le son si elle tarde.
function mediaBox() {
  let box = document.getElementById('hidden-media');
  if (!box) {
    box = document.createElement('div');
    box.id = 'hidden-media';
    box.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:0.01;pointer-events:none;z-index:-1';
    document.body.appendChild(box);
  }
  return box;
}
export function loadVideo(url, { muted = true } = {}) {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.playsInline = true; v.muted = true; v.preload = 'auto';
    v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.style.cssText = 'width:2px;height:2px';
    // retiré de la page dès qu'on libère la vidéo (removeAttribute('src') + load())
    v.addEventListener('emptied', () => { if (!v.getAttribute('src')) v.remove(); });
    let settled = false;
    const finish = (ok) => {
      if (settled) return; settled = true;
      clearTimeout(timer); clearTimeout(kick);
      if (ok) { v.muted = muted; resolve(v); }
      else { v.remove(); reject(new Error('Vidéo illisible sur cet appareil')); }
    };
    const timer = setTimeout(() => finish(false), 20000);
    // pas de nouvelles après 2,5 s : on la lance un instant (sans le son) pour forcer le chargement
    const kick = setTimeout(() => { v.play().then(() => v.pause()).catch(() => {}); }, 800);
    v.onerror = () => finish(false);
    const ready = () => {
      if (settled || !v.videoWidth) return;
      if (v.duration === Infinity || isNaN(v.duration)) {
        v.ontimeupdate = () => { v.ontimeupdate = null; v.onseeked = () => { v.onseeked = null; finish(true); }; v.currentTime = 0; };
        v.currentTime = 1e101;
      } else finish(true);
    };
    v.onloadedmetadata = ready;
    v.onloadeddata = ready;
    mediaBox().appendChild(v);
    v.src = url;
  });
}

const seek = (v, t) => new Promise((r) => { if (Math.abs(v.currentTime - t) < 0.01) return r(); v.onseeked = () => { v.onseeked = null; r(); }; v.currentTime = t; });

// ---------- Export ----------
async function exportPhoto() {
  const [rw, rh] = oriented(S.sw, S.sh);
  let ow = Math.round(S.crop.w * rw), oh = Math.round(S.crop.h * rh);
  const k = Math.min(1, Math.sqrt(16e6 / (ow * oh)), 8192 / Math.max(ow, oh));
  ow = Math.max(1, Math.round(ow * k)); oh = Math.max(1, Math.round(oh * k));
  const c = document.createElement('canvas');
  c.width = ow; c.height = oh;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  drawOriented(ctx, S.src, ow, oh, S.crop);
  applyLook(ctx, ow, oh, S.look);
  drawStrokes(ctx, ow, oh, S.crop);
  const type = S.item.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise((r) => c.toBlob(r, type, 0.97));
  return { blob, type, w: ow, h: oh };
}

function pickMime() {
  const list = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return list.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
}

async function exportVideo(progress) {
  // 1) Méthode rapide (encodeur du téléphone) : rapide et son parfaitement calé.
  if (fastExportSupported()) {
    try {
      const [rw, rh] = oriented(S.sw, S.sh);
      let ow = S.crop.w * rw, oh = S.crop.h * rh;
      const k = Math.min(1, 1920 / Math.max(ow, oh));
      ow = Math.max(2, Math.round(ow * k / 2) * 2); oh = Math.max(2, Math.round(oh * k / 2) * 2);
      S.video.pause();
      return await fastExportVideo({
        blob: S.blob, outW: ow, outH: oh, srcW: S.sw, srcH: S.sh, trim: S.trim, muted: S.muted, look: S.look,
        draw: (ctx, src, w, h) => drawOriented(ctx, src, w, h, S.crop), progress,
      });
    } catch (err) {
      console.warn('Export rapide impossible, méthode classique :', err);
      progress(0);
    }
  }
  // 2) Méthode classique : la vidéo est rejouée et filmée en temps réel.
  return exportVideoRealtime(progress);
}

async function exportVideoRealtime(progress) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) throw new Error("Ton navigateur ne permet pas d'enregistrer une vidéo modifiée");
  const mime = pickMime();
  // L'AudioContext doit être créé tout de suite (pendant le geste de l'utilisateur).
  const actx = S.muted ? null : new (window.AudioContext || window.webkitAudioContext)();
  S.video.pause();
  const [rw, rh] = oriented(S.sw, S.sh);
  let ow = S.crop.w * rw, oh = S.crop.h * rh;
  const k = Math.min(1, 1920 / Math.max(ow, oh)); // jusqu'à la Full HD
  ow = Math.max(2, Math.round(ow * k / 2) * 2); oh = Math.max(2, Math.round(oh * k / 2) * 2);
  const c = document.createElement('canvas');
  c.width = ow; c.height = oh;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const v = await loadVideo(S.url, { muted: !actx });
  await seek(v, S.trim.start);
  const draw = () => { drawOriented(ctx, v, ow, oh, S.crop); applyLook(ctx, ow, oh, S.look); };
  draw();
  const stream = c.captureStream(30);
  if (actx) {
    await actx.resume().catch(() => {});
    const src = actx.createMediaElementSource(v);
    const dest = actx.createMediaStreamDestination();
    src.connect(dest);
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  }
  const rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: Math.round(Math.min(16e6, Math.max(4e6, ow * oh * 30 * 0.2))) });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise((r) => { rec.onstop = r; });
  const len = S.trim.end - S.trim.start;
  let finished = false;
  const finish = () => { if (finished) return; finished = true; v.pause(); if (rec.state !== 'inactive') rec.stop(); };
  const tick = () => {
    if (finished) return;
    if (v.currentTime >= S.trim.end || v.ended) { finish(); return; }
    draw();
    progress(clamp((v.currentTime - S.trim.start) / len, 0, 1));
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick); else requestAnimationFrame(tick);
  };
  v.onended = finish;
  rec.start(500);
  await v.play();
  tick();
  // sécurité : arrêt si la lecture se bloque
  const guard = setInterval(() => { if (!finished && v.paused && !v.seeking) finish(); }, 2000);
  await stopped;
  clearInterval(guard);
  actx?.close();
  v.removeAttribute('src'); v.load();
  const type = (rec.mimeType || mime || 'video/webm').split(';')[0];
  return { blob: new Blob(chunks, { type }), type, w: ow, h: oh, duration: len };
}

// ---------- Ouverture / fermeture ----------
export async function openEditor({ item, blob, ui, onSave, onClose, onRestore = null, draft = null }) {
  const kind = item.type.startsWith('video') ? 'video' : 'image';
  const url = URL.createObjectURL(blob);
  S = {
    item, kind, url, blob, rot: 0, flip: false, crop: { ...FULL }, look: defaultLook(), strokes: [],
    tool: 'filters', adj: 'exposure', brush: { color: '#ff4d4d', size: 8 }, aspect: 0, aspectName: 'Libre',
    cache: document.createElement('canvas'), cacheOk: false, dirty: false, muted: false,
  };
  const st = S;
  try {
    if (kind === 'image') {
      let bmp;
      try { bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
      catch { bmp = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Image illisible')); im.src = url; }); }
      S.src = bmp; S.sw = bmp.width; S.sh = bmp.height;
      const k = Math.min(1, 1400 / Math.max(S.sw, S.sh));
      if (k < 1) {
        const pc = document.createElement('canvas');
        pc.width = Math.round(S.sw * k); pc.height = Math.round(S.sh * k);
        pc.getContext('2d').drawImage(bmp, 0, 0, pc.width, pc.height);
        S.preview = pc;
      } else S.preview = bmp;
    } else {
      const v = await loadVideo(url, { muted: false });
      S.video = S.src = S.preview = v;
      S.sw = v.videoWidth; S.sh = v.videoHeight;
      S.duration = v.duration;
      S.trim = { start: 0, end: v.duration };
      await seek(v, Math.min(0.1, v.duration / 2));
      v.addEventListener('seeked', () => { if (S === st) S.needFrame = true; });
    }
  } catch (err) {
    URL.revokeObjectURL(url);
    S = null;
    throw err;
  }
  if (S !== st) return;
  if (draft) { // reprise d'une retouche interrompue
    for (const k of ['rot', 'flip', 'crop', 'look', 'strokes', 'aspect', 'aspectName', 'muted', 'tool']) if (draft[k] != null) S[k] = draft[k];
    if (kind === 'video' && draft.trim) {
      S.trim = { start: clamp(draft.trim.start, 0, S.duration), end: clamp(draft.trim.end, 0, S.duration) };
      if (S.trim.end <= S.trim.start) S.trim = { start: 0, end: S.duration };
      S.video.muted = S.muted;
      await seek(S.video, S.trim.start);
    }
    if (!tools().some(([id]) => id === S.tool)) S.tool = 'filters';
    S.dirty = true;
  }

  $('#e-title').textContent = kind === 'image' ? 'Modifier la photo' : 'Modifier la vidéo';
  $('#e-timeline').classList.toggle('hidden', kind !== 'video');
  $('#crop-box').classList.toggle('hidden', S.tool !== 'crop');
  $('#editor').classList.toggle('drawing', S.tool === 'draw');
  bindCrop(); bindDraw(); bindTimeline();
  renderTools(); renderPanel();
  const onResize = () => S === st && layout();
  window.addEventListener('resize', onResize);
  requestAnimationFrame(() => { layout(); if (kind === 'video') videoLoop(); });

  const close = () => {
    window.removeEventListener('resize', onResize);
    closeEditor();
    onClose();
  };
  // Enregistrer = les modifications remplacent la photo / vidéo, directement.
  const save = async () => {
    if (S.tool === 'crop') setTool('filters');
    try {
      let res;
      if (S.kind === 'image') {
        ui.busy('Enregistrement…');
        res = await exportPhoto();
      } else {
        ui.busy('Création de la vidéo…', 0);
        res = await exportVideo((p) => ui.busy(`Création de la vidéo… ${Math.round(p * 100)} %`, p));
      }
      await onSave({ ...res, mode: 'replace' });
      close();
    } catch (err) {
      ui.toast(err.message || "Échec de l'enregistrement");
    } finally {
      ui.busy(null);
    }
  };
  $('#e-cancel').onclick = async () => {
    if (S.dirty) {
      const c = await ui.choose('Enregistrer les modifications ?', [['save', 'Enregistrer'], ['drop', 'Ne pas enregistrer', true]]);
      if (!c) return;
      if (c === 'save') { await save(); return; }
    }
    close();
  };
  $('#e-save').onclick = () => save();
  // Revenir à l'original (si la photo / vidéo a déjà été modifiée)
  $('#e-orig').classList.toggle('hidden', !onRestore);
  $('#e-orig').onclick = async () => {
    if (!(await ui.confirm("Revenir à l'original ? Toutes les modifications seront annulées.", "Revenir à l'original", false))) return;
    try { await onRestore(); close(); } catch (err) { ui.toast(err.message || 'Impossible de revenir à l’original'); }
  };
}

export function closeEditor() {
  if (!S) return;
  cancelAnimationFrame(S.raf);
  if (S.video) { S.video.pause(); S.video.removeAttribute('src'); S.video.load(); }
  if (S.src && S.src.close) S.src.close();
  URL.revokeObjectURL(S.url);
  S = null;
  $('#e-panel').innerHTML = '';
  const cv = canvas(); cv.width = cv.height = 1;
}

// État de la retouche en cours, pour la retrouver après un verrouillage.
export function editorDraft() {
  if (!S || !S.dirty) return null;
  const { rot, flip, crop, look, strokes, aspect, aspectName, trim, muted, tool } = S;
  return JSON.parse(JSON.stringify({ itemId: S.item.id, rot, flip, crop, look, strokes, aspect, aspectName, trim, muted, tool }));
}
export const editorOpen = () => !!S;

export const editorBusy = () => !!(S && S.video && !S.video.paused);
