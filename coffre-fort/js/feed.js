// Défilement à l'infini : toutes les photos et vidéos, plein écran, on glisse vers le haut
// pour passer à la suivante, sans jamais arriver au bout (l'ordre est mélangé à chaque tour).
const $ = (s) => document.querySelector(s);
let F = null;

const HEART = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5C19 15.6 12 20 12 20Z"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
const SOUND_ON = '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const SOUND_OFF = '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>';

function rand(n) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const feedOpen = () => !!F;
export const feedPlaying = () => !!(F && F.current && F.current.querySelector('video') && !F.current.querySelector('video').paused);

export function openFeed({ items, start = null, fill = true, muted = true, onSound = () => {}, onAlbums = null, getData, isFav, onFav, onClose }) {
  closeFeed();
  const list = $('#feed-list');
  list.innerHTML = '';
  list.scrollTop = 0;
  $('#feed').classList.toggle('fit', !fill);
  F = { items: [...items], slides: [], urls: new Map(), muted, gen: 0, current: null, getData, isFav, onFav, onClose, lastTap: 0, tapTimer: 0 };
  const st = F;

  const near = new IntersectionObserver((ents) => {
    for (const e of ents) { if (e.isIntersecting) load(e.target); else unload(e.target); }
  }, { root: list, rootMargin: '120% 0px' });
  const active = new IntersectionObserver((ents) => {
    for (const e of ents) if (e.isIntersecting && e.intersectionRatio >= 0.6) activate(e.target);
  }, { root: list, threshold: [0.6] });
  F.near = near; F.active = active;

  function addRound(first) {
    let round = shuffled(st.items);
    if (first) round = [first, ...round.filter((i) => i.id !== first.id)];
    const last = st.slides[st.slides.length - 1];
    if (last && round.length > 1 && round[0].id === last.dataset.id) round.push(round.shift()); // pas deux fois la même à la suite
    for (const it of round) {
      const s = document.createElement('div');
      s.className = 'fslide';
      s.dataset.id = it.id;
      s.dataset.i = st.slides.length;
      s.innerHTML = '<div class="spinner"></div>';
      s.item = it;
      list.appendChild(s);
      st.slides.push(s);
      near.observe(s); active.observe(s);
    }
  }
  // Toujours assez de photos devant soi : on ajoute un nouveau tour mélangé avant d'arriver au bout.
  F.ensureMore = (s) => { if (+s.dataset.i >= st.slides.length - 4) addRound(); };

  async function load(s) {
    if (s.loaded || F !== st) return;
    s.loaded = true;
    const it = s.item;
    try {
      const blob = await st.getData(it.id);
      if (F !== st || !s.loaded || !blob) return;
      const url = URL.createObjectURL(blob.type ? blob : new Blob([blob], { type: it.type }));
      st.urls.set(s, url);
      let m;
      if (it.type.startsWith('video')) {
        m = document.createElement('video');
        Object.assign(m, { playsInline: true, loop: true, muted: st.muted, preload: 'auto' });
        m.setAttribute('playsinline', '');
        m.src = url;
        m.addEventListener('play', () => s.classList.remove('paused'));
        m.addEventListener('pause', () => { if (st.current === s) s.classList.add('paused'); });
      } else {
        m = new Image(); m.decoding = 'async'; m.alt = ''; m.src = url;
      }
      m.className = 'fmedia';
      m.draggable = false;
      s.innerHTML = '';
      s.appendChild(m);
      const pl = document.createElement('div'); pl.className = 'fplay'; pl.innerHTML = PLAY; s.appendChild(pl);
      if (st.current === s) activate(s, true);
    } catch { s.loaded = false; }
  }
  function unload(s) {
    if (!s.loaded || s === st.current) return;
    s.loaded = false;
    const v = s.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    s.innerHTML = '<div class="spinner"></div>';
    const u = st.urls.get(s); if (u) { URL.revokeObjectURL(u); st.urls.delete(s); }
  }
  function activate(s, again) {
    if (F !== st) return;
    if (st.current === s && !again) return;
    const prev = st.current;
    st.current = s;
    if (prev && prev !== s) { const pv = prev.querySelector('video'); if (pv) pv.pause(); prev.classList.remove('paused'); }
    s.classList.remove('paused');
    const v = s.querySelector('video');
    if (v) {
      v.muted = st.muted;
      if (!again) try { v.currentTime = 0; } catch { /* rien */ }
      v.play().catch(() => { v.muted = true; v.play().catch(() => s.classList.add('paused')); });
      $('#f-mute').innerHTML = v.muted ? SOUND_OFF : SOUND_ON;
    }
    $('#feed').classList.toggle('is-video', s.item.type.startsWith('video'));
    $('#f-fav').classList.toggle('on', !!st.isFav(s.item.id));
    st.ensureMore(s);
  }

  addRound(start);
  activate(st.slides[0]);
  load(st.slides[0]);

  // Toucher = pause / lecture (vidéo) ; double toucher = favori ❤
  list.onclick = (e) => {
    const s = e.target.closest('.fslide'); if (!s || s !== st.current) return;
    const now = Date.now();
    if (now - st.lastTap < 280) {
      clearTimeout(st.tapTimer); st.lastTap = 0;
      if (!st.isFav(s.item.id)) { st.onFav(s.item.id, true); $('#f-fav').classList.add('on'); }
      const h = document.createElement('div'); h.className = 'fheart'; h.innerHTML = HEART;
      h.style.left = e.clientX + 'px'; h.style.top = e.clientY + 'px';
      $('#feed').appendChild(h); setTimeout(() => h.remove(), 800);
      return;
    }
    st.lastTap = now;
    st.tapTimer = setTimeout(() => {
      const v = s.querySelector('video'); if (!v) return;
      if (v.paused) { v.muted = st.muted; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); } else v.pause();
    }, 220);
  };
  $('#f-back').onclick = () => { closeFeed(); st.onClose(); };
  $('#f-albums').onclick = () => { if (onAlbums) onAlbums(); };
  $('#f-mute').innerHTML = muted ? SOUND_OFF : SOUND_ON;
  $('#f-mute').onclick = () => {
    st.muted = !st.muted;
    onSound(!st.muted);
    $('#f-mute').innerHTML = st.muted ? SOUND_OFF : SOUND_ON;
    const v = st.current?.querySelector('video');
    if (v) { v.muted = st.muted; if (v.paused) v.play().catch(() => {}); }
  };
  $('#f-fav').innerHTML = HEART;
  $('#f-fav').onclick = () => {
    const s = st.current; if (!s) return;
    const on = !st.isFav(s.item.id);
    st.onFav(s.item.id, on);
    $('#f-fav').classList.toggle('on', on);
  };
}

export function closeFeed() {
  if (!F) return;
  const st = F; F = null;
  st.near.disconnect(); st.active.disconnect();
  clearTimeout(st.tapTimer);
  for (const s of st.slides) { const v = s.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } }
  for (const u of st.urls.values()) URL.revokeObjectURL(u);
  $('#feed-list').innerHTML = '';
  $('#feed-list').onclick = null;
}
