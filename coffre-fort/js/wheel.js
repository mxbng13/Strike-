// Roue des prénoms : 5, 10, 20 cases ou un nombre au choix, tirage au sort animé.
const $ = (s) => document.querySelector(s);
const COLORS = ['#e9c46a', '#e76f51', '#2a9d8f', '#8ab17d', '#f4a261', '#9b5de5', '#00bbf9', '#f15bb5', '#43aa8b', '#577590', '#ef476f', '#06d6a0'];
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32; // hasard sûr

let W = null; // { names, angle, spinning, save, ask }

const filled = () => W.names.map((n) => n.trim()).filter(Boolean);

function draw() {
  const cv = $('#w-canvas');
  const css = Math.min(cv.parentElement.clientWidth, 380);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(css * dpr)) {
    cv.width = cv.height = Math.round(css * dpr);
    cv.style.width = cv.style.height = css + 'px';
  }
  const ctx = cv.getContext('2d');
  const S = cv.width, R = S / 2 - 4 * dpr, c = S / 2;
  ctx.clearRect(0, 0, S, S);
  const names = filled();
  const n = Math.max(names.length, 1);
  const seg = (Math.PI * 2) / n;
  ctx.save();
  ctx.translate(c, c);
  ctx.rotate(W.angle);
  for (let i = 0; i < n; i++) {
    let col = names.length < 2 ? '#2a2f3d' : COLORS[i % COLORS.length];
    if (i === n - 1 && n > 1 && n % COLORS.length === 1) col = COLORS[5]; // évite deux cases voisines de même couleur
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, i * seg, (i + 1) * seg); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = '#0d0f14'; ctx.lineWidth = 2 * dpr; ctx.stroke();
    if (!names[i]) continue;
    ctx.save();
    ctx.rotate(i * seg + seg / 2);
    ctx.fillStyle = '#14161c';
    const fs = Math.max(10, Math.min(26, 230 / Math.max(n, 6), (seg * R * 0.55) / dpr)) * dpr;
    ctx.font = `700 ${fs}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    let t = names[i];
    const max = R * 0.68;
    while (t.length > 1 && ctx.measureText(t).width > max) t = t.slice(0, -1);
    if (t !== names[i]) t = t.slice(0, -1) + '…';
    ctx.fillText(t, R - 14 * dpr, 0);
    ctx.restore();
  }
  ctx.restore();
  // anneau extérieur
  ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffffff22'; ctx.lineWidth = 4 * dpr; ctx.stroke();
  if (names.length < 2) {
    ctx.fillStyle = '#8b92a5'; ctx.font = `600 ${15 * dpr}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('Écris au moins 2 prénoms', c, c + R * 0.55);
  }
  $('#w-spin').disabled = names.length < 2 || W.spinning;
}

// Petit « clic » à chaque case qui passe sous la flèche.
let actx = null;
function tick() {
  try {
    actx ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = 1400; g.gain.setValueAtTime(0.06, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.04);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.05);
  } catch { /* pas de son */ }
  navigator.vibrate?.(4);
}

function spin() {
  const names = filled();
  if (names.length < 2 || W.spinning) return;
  actx?.resume?.();
  W.spinning = true; draw();
  const n = names.length, seg = (Math.PI * 2) / n;
  const win = Math.floor(rand() * n);
  // La flèche est en haut (−90°). On choisit l'angle final pour qu'elle tombe dans la case gagnante.
  const inSeg = (0.15 + 0.7 * rand()) * seg;
  const want = -Math.PI / 2 - (win * seg + inSeg);
  const start = W.angle;
  const TAU = Math.PI * 2;
  const delta = (((want - start) % TAU) + TAU) % TAU;
  const end = start + delta + TAU * (6 + Math.floor(rand() * 3));
  const dur = 5200 + rand() * 1200;
  const t0 = performance.now();
  let lastIdx = null;
  const step = (now) => {
    if (!W) return; // roue fermée pendant qu'elle tournait
    const k = Math.min(1, (now - t0) / dur);
    const e = 1 - (1 - k) ** 4;
    W.angle = start + (end - start) * e;
    const at = ((((-Math.PI / 2 - W.angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
    const idx = Math.floor(at / seg);
    if (lastIdx !== null && idx !== lastIdx) tick();
    lastIdx = idx;
    draw();
    if (k < 1) requestAnimationFrame(step);
    else {
      W.angle %= Math.PI * 2;
      W.spinning = false; draw();
      showWinner(names[win]);
    }
  };
  requestAnimationFrame(step);
}

function showWinner(name) {
  $('#w-winner').textContent = name;
  $('#w-result').classList.remove('hidden');
  navigator.vibrate?.([30, 40, 60]);
  $('#w-again').onclick = () => { $('#w-result').classList.add('hidden'); spin(); };
  $('#w-close').onclick = () => $('#w-result').classList.add('hidden');
  $('#w-remove').onclick = () => {
    const i = W.names.findIndex((x) => x.trim() === name);
    if (i >= 0) W.names.splice(i, 1, '');
    compact(); persist(); renderList(); draw();
    $('#w-result').classList.add('hidden');
  };
}

// Les cases vides vont à la fin.
function compact() {
  const full = W.names.filter((x) => x.trim());
  W.names = [...full, ...Array(Math.max(0, W.names.length - full.length)).fill('')];
}

let saveT;
function persist() { clearTimeout(saveT); saveT = setTimeout(() => W && W.save({ names: W.names }), 400); }

function renderCounts() {
  const n = W.names.length;
  $('#w-counts').querySelectorAll('button').forEach((b) => {
    const v = b.dataset.n;
    b.classList.toggle('on', v === 'autre' ? ![5, 10, 20].includes(n) : +v === n);
    if (v === 'autre') b.textContent = ![5, 10, 20].includes(n) ? `${n} cases` : 'Autre…';
  });
}

async function setCount(n) {
  n = Math.max(2, Math.min(100, Math.round(n)));
  const lost = W.names.slice(n).filter((x) => x.trim()).length;
  if (lost && !(await W.ask(`Passer à ${n} cases retire ${lost} prénom${lost > 1 ? 's' : ''}. Continuer ?`))) return;
  if (n > W.names.length) W.names = [...W.names, ...Array(n - W.names.length).fill('')];
  else { compact(); W.names = W.names.slice(0, n); }
  persist(); renderList(); draw();
}

function renderList() {
  renderCounts();
  const list = $('#w-list');
  list.innerHTML = '';
  W.names.forEach((name, i) => {
    const row = document.createElement('label');
    row.className = 'w-row';
    const num = document.createElement('span'); num.textContent = i + 1;
    num.style.background = COLORS[i % COLORS.length];
    const input = Object.assign(document.createElement('input'), { value: name, placeholder: `Prénom ${i + 1}`, maxLength: 30 });
    input.autocapitalize = 'words'; input.enterKeyHint = 'next';
    input.oninput = () => { W.names[i] = input.value; persist(); draw(); info(); };
    input.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); list.querySelectorAll('input')[i + 1]?.focus() ?? input.blur(); } };
    row.append(num, input);
    list.appendChild(row);
  });
  info();
}
function info() {
  const n = filled().length;
  $('#w-info').textContent = `${n} prénom${n > 1 ? 's' : ''} sur ${W.names.length} cases`;
}

export function openWheel({ data, save, ask, prompt }) {
  W = { names: data?.names?.length ? [...data.names] : Array(10).fill(''), angle: 0, spinning: false, save, ask };
  $('#w-result').classList.add('hidden');
  $('#w-spin').onclick = spin;
  $('#w-canvas').onclick = spin;
  $('#w-counts').onclick = async (e) => {
    const b = e.target.closest('button'); if (!b || W.spinning) return;
    if (b.dataset.n === 'autre') {
      const v = await prompt('Combien de prénoms ?', String(W.names.length));
      if (v && +v >= 2) setCount(+v);
    } else setCount(+b.dataset.n);
  };
  $('#w-shuffle').onclick = () => {
    const full = filled();
    for (let i = full.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [full[i], full[j]] = [full[j], full[i]]; }
    W.names = [...full, ...Array(W.names.length - full.length).fill('')];
    persist(); renderList(); draw();
  };
  $('#w-clear').onclick = async () => {
    if (!filled().length || !(await ask('Effacer tous les prénoms ?'))) return;
    W.names = W.names.map(() => ''); persist(); renderList(); draw();
  };
  renderList();
  requestAnimationFrame(draw);
  addEventListener('resize', draw);
}

export async function closeWheel() {
  if (!W) return;
  clearTimeout(saveT);
  const w = W;
  W = null;
  removeEventListener('resize', draw);
  $('#w-result').classList.add('hidden');
  try { await w.save({ names: w.names }); } catch { /* rien */ }
}
export const wheelSpinning = () => !!W?.spinning;
