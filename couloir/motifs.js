// Murs, sols, tableaux et paysages, dessinés à partir de la palette de l'étage.
import { toile, texture, relief, hash, fbm, pixels } from './textures.js';

const N = 512, PI = Math.PI;
const trait = (g, l, ...p) => { g.lineWidth = l; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const rond = (g, x, y, r, plein) => { g.beginPath(); g.arc(x, y, r, 0, 2 * PI); plein ? g.fill() : g.stroke(); };
// Répète un dessin sur les bords pour que le motif se raccorde.
const raccord = (g, x, y, f) => { for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };
const teinte = (g, i, j, a = 0.16) => { const v = hash(i, j, 5); g.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * a})` : `rgba(0,0,0,${(0.5 - v) * a * 2})`; };

// (g, fond, 2e ton, filet) ; taille réelle en mètres, m = filets métalliques
const MURS = {
  eventails: [0.72, 1, (g, a, b, t) => {
    const r = N / 4;
    for (let j = -1; j <= 9; j++) for (let i = -1; i <= 3; i++) {
      const x = i * 2 * r + (j & 1 ? r : 0), y = j * r / 2 + r / 2;
      g.beginPath(); g.arc(x, y, r, PI, 0); g.lineTo(x, y + r / 2); g.closePath();
      const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, a); d.addColorStop(1, b); g.fillStyle = d; g.fill(); g.strokeStyle = t;
      for (const [k, l] of [[0.97, 4], [0.8, 1.6], [0.4, 1.6]]) { g.lineWidth = l; g.beginPath(); g.arc(x, y, r * k, PI, 0); g.stroke(); }
      for (let q = 1; q < 10; q++) { const e = PI + q * PI / 10; trait(g, 1.4, x + Math.cos(e) * r * 0.4, y + Math.sin(e) * r * 0.4, x + Math.cos(e) * r * 0.8, y + Math.sin(e) * r * 0.8); }
    }
  }],
  rayures: [0.6, 1, (g, a, b, t) => { for (let i = 0; i < 4; i++) { g.fillStyle = b; g.fillRect(i * 128, 0, 64, N); g.fillStyle = t; g.fillRect(i * 128 - 2, 0, 5, N); g.fillRect(i * 128 + 62, 0, 5, N); g.fillRect(i * 128 + 94, 0, 2, N); } }],
  damas: [0.8, 1, (g, a, b, t) => {
    for (const [x, y] of [[128, 128], [384, 384]]) raccord(g, x, y, () => {
      g.fillStyle = b; g.strokeStyle = t; g.lineWidth = 3;
      for (const s of [-1, 1]) for (const k of [-1, 1]) {
        g.beginPath(); g.moveTo(0, k * 118); g.bezierCurveTo(s * 30, k * 70, s * 118, k * 80, s * 96, k * 22); g.bezierCurveTo(s * 80, 0, s * 40, k * 20, s * 54, k * 40); g.bezierCurveTo(s * 40, k * 60, s * 10, k * 40, 0, k * 8); g.fill(); g.stroke();
      }
      g.beginPath(); g.ellipse(0, 0, 16, 46, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = t; rond(g, 0, 0, 7, 1); rond(g, 0, -124, 6, 1); rond(g, 0, 124, 6, 1);
    });
  }],
  losanges: [0.7, 1, (g, a, b, t) => { for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const x = i * 128 + 64, y = j * 128 + 64; g.fillStyle = (i + j) & 1 ? a : b; g.strokeStyle = t; g.beginPath(); g.moveTo(x, y - 64); g.lineTo(x + 64, y); g.lineTo(x, y + 64); g.lineTo(x - 64, y); g.closePath(); g.fill(); g.lineWidth = 4; g.stroke(); trait(g, 2, x, y - 30, x + 30, y, x, y + 30, x - 30, y, x, y - 30); } }],
  chevrons: [0.6, 1, (g, a, b, t) => { for (let j = -2; j < 10; j++) for (let i = 0; i < 4; i++) { g.strokeStyle = j & 1 ? b : t; trait(g, j & 1 ? 22 : 5, i * 128, j * 64 + 64, i * 128 + 64, j * 64, i * 128 + 128, j * 64 + 64); } }],
  etoiles: [0.8, 1, (g, a, b, t) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const k = (i + j) & 1 ? 40 : 16; raccord(g, i * 128 + 64, j * 128 + 64, () => { g.fillStyle = k > 20 ? t : b; g.beginPath(); for (let q = 0; q < 16; q++) { const r = q & 1 ? k * 0.28 : q & 2 ? k * 0.6 : k; g.lineTo(Math.sin(q * PI / 8) * r, -Math.cos(q * PI / 8) * r); } g.fill(); }); } }],
  cercles: [0.8, 0, (g, a, b, t) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) raccord(g, i * 256 + 128, j * 256 + 128, () => { for (const [r, c] of [[126, b], [98, t], [74, a], [44, b], [20, t]]) { g.fillStyle = c; rond(g, 0, 0, r, 1); } }); }],
  points: [0.7, 0, (g, a, b, t) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { g.fillStyle = j % 4 ? b : t; raccord(g, i * 128 + (j & 1) * 64 + 32, j * 64 + 32, () => rond(g, 0, 0, 20, 1)); } }],
  fleurs: [0.9, 0, (g, a, b, t) => { for (let k = 0; k < 26; k++) { const x = hash(k, 1, 3) * N, y = hash(k, 2, 3) * N, r = 18 + hash(k, 3, 3) * 26; raccord(g, x, y, () => { g.rotate(k); g.strokeStyle = b; g.lineWidth = 5; g.beginPath(); g.arc(r * 1.6, 0, r * 1.6, PI * 0.6, PI * 1.05); g.stroke(); for (let p = 0; p < 6; p++) { g.rotate(PI / 3); g.fillStyle = k % 3 ? b : t; g.beginPath(); g.ellipse(0, r * 0.62, r * 0.36, r * 0.58, 0, 0, 7); g.fill(); } g.fillStyle = k % 3 ? t : b; rond(g, 0, 0, r * 0.26, 1); }); } }],
  feuilles: [1.1, 0, (g, a, b, t) => { for (let k = 0; k < 46; k++) { const x = hash(k, 7, 1) * N, y = hash(k, 8, 1) * N, r = 60 + hash(k, 9, 1) * 70; raccord(g, x, y, () => { g.rotate(k * 2.4); g.fillStyle = k % 3 ? b : a; g.strokeStyle = k % 5 ? a : t; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 0.42, r * 0.5, 0, r); g.quadraticCurveTo(-r * 0.42, r * 0.5, 0, 0); g.fill(); g.stroke(); trait(g, 2, 0, 0, 0, r); for (let q = 1; q < 6; q++) trait(g, 1.2, -r * 0.13, r * q / 6 + 8, 0, r * q / 6 - 4, r * 0.13, r * q / 6 + 8); }); } }],
  vagues: [0.9, 0, (g, a, b, t) => { for (let j = -1; j < 10; j++) for (let k = 0; k < 3; k++) { g.strokeStyle = [b, t, b][k]; g.lineWidth = [18, 4, 5][k]; g.beginPath(); for (let x = -8; x <= N + 8; x += 8) g.lineTo(x, j * 64 + k * 17 + Math.sin(x / N * 4 * PI) * 22 * (j & 1 ? 1 : -1) * (j & 1 ? 1 : 0.999)); g.stroke(); } }],
  hexagones: [0.7, 0, (g, a, b, t) => { const w = N / 4, h = N / 3; for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const x = i * w + (j & 1 ? w / 2 : 0), y = j * h / 1.0 * 0.5 * 1.0 * 2 / 2; g.beginPath(); for (let q = 0; q < 6; q++) g.lineTo(x + [0, w / 2, w / 2, 0, -w / 2, -w / 2][q], j * N / 4 + [-85.3, -42.7, 42.7, 85.3, 42.7, -42.7][q]); g.closePath(); g.fillStyle = hash((i + 4) % 4, (j + 4) % 4, 2) > 0.5 ? b : a; g.fill(); g.strokeStyle = t; g.lineWidth = 5; g.stroke(); } }],
  briques: [0.9, 0, (g, a, b, t) => { g.fillStyle = t; g.fillRect(0, 0, N, N); for (let j = 0; j < 12; j++) for (let i = -1; i < 4; i++) { const x = i * 128 + (j & 1) * 64 + 3, y = j * N / 12 + 3; g.fillStyle = hash((i + 4) % 4, j, 1) > 0.5 ? a : b; g.fillRect(x, y, 122, 37); teinte(g, (i + 4) % 4, j, 0.5); g.fillRect(x, y, 122, 37); } }],
  pierre: [1.7, 0, (g, a, b) => { g.fillStyle = '#0008'; g.fillRect(0, 0, N, N); for (let j = 0; j < 5; j++) { let x = 0; for (let i = 0; x < N; i++) { let w = 90 + hash(i, j, 4) * 90; if (N - x - w < 70) w = N - x; g.fillStyle = hash(i, j, 6) > 0.5 ? a : b; g.beginPath(); g.roundRect(x + 4, j * N / 5 + 4, w - 8, N / 5 - 8, 12); g.fill(); teinte(g, i, j, 0.5); g.fill(); x += w; } } }],
  planches: [1.2, 0, (g, a, b) => { for (let i = 0; i < 8; i++) { g.fillStyle = i & 1 ? a : b; g.fillRect(i * 64, 0, 64, N); teinte(g, i, 1, 0.5); g.fillRect(i * 64, 0, 64, N); g.fillStyle = '#000a'; g.fillRect(i * 64 - 2, 0, 4, N); const y = hash(i, 3, 3) * N; g.fillRect(i * 64, y, 64, 3); for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(i * 64 + 6 + hash(i, k, 9) * 52, 0, 1.5, N); } } }],
  carreaux: [0.6, 0, (g, a, b, t) => { g.fillStyle = t; g.fillRect(0, 0, N, N); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 128, y = j * 128; g.fillStyle = b; g.fillRect(x + 3, y + 3, 122, 122); g.fillStyle = a; g.beginPath(); g.arc(x, y, 60, 0, PI / 2); g.lineTo(x, y); g.fill(); g.beginPath(); g.arc(x + 128, y + 128, 60, PI, PI * 1.5); g.lineTo(x + 128, y + 128); g.fill(); } }],
  damiers: [0.5, 0, (g, a, b) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) & 1 ? a : b; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); } }],
  quadrille: [0.9, 0, (g, a, b, t) => { g.fillStyle = b; g.fillRect(0, 0, N, N); g.strokeStyle = t; for (let i = 0; i < 3; i++) { const k = i * N / 3 + 40; trait(g, 11, k, 0, k, N); trait(g, 11, 0, k, N, k); } }],
  panneaux: [1.5, 0, (g, a, b, t) => { g.fillStyle = '#000'; g.fillRect(0, 0, N, N); for (const [x, y, w, h] of [[0, 0, 300, 180], [300, 0, 212, 260], [0, 180, 140, 332], [140, 180, 160, 200], [140, 380, 160, 132], [300, 260, 212, 120], [300, 380, 212, 132]]) { g.fillStyle = (x + y) % 3 ? a : b; g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, 10); g.fill(); g.fillStyle = t; for (const u of [16, w - 16]) for (const v of [16, h - 16]) rond(g, x + u, y + v, 4, 1); if (w > 200) for (let k = 0; k < 4; k++) g.fillRect(x + w / 2 - 40, y + h / 2 - 20 + k * 12, 80, 4); } }],
  circuit: [1, 1, (g, a, b, t) => { for (let k = 0; k < 34; k++) { const x = Math.floor(hash(k, 1, 8) * 32) * 16, y = Math.floor(hash(k, 2, 8) * 32) * 16, l = 40 + hash(k, 3, 8) * 120, d = hash(k, 4, 8) > 0.5 ? 1 : -1; raccord(g, x, y, () => { g.strokeStyle = g.fillStyle = k % 3 ? b : t; trait(g, 5, 0, 0, l, 0, l + 40, 40 * d, l + 40, 40 * d + l * 0.6 * d); rond(g, 0, 0, 8, 1); rond(g, l + 40, 40 * d + l * 0.6 * d, 8, 1); }); } }],
  glace: [1.6, 0, (g, a, b, t) => { for (let k = 0; k < 40; k++) raccord(g, hash(k, 1, 6) * N, hash(k, 2, 6) * N, () => { g.rotate(k); g.globalAlpha = 0.5; g.fillStyle = k & 1 ? b : a; g.strokeStyle = t; g.beginPath(); g.moveTo(-70, -30); g.lineTo(50, -60); g.lineTo(90, 40); g.lineTo(-30, 60); g.closePath(); g.fill(); g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }); }],
  toiles: [1.4, 0, (g, a, b, t) => { g.globalAlpha = 0.6; for (const [x, y, r] of [[128, 128, 190], [384, 380, 190]]) raccord(g, x, y, () => { g.strokeStyle = t; for (let q = 0; q < 12; q++) trait(g, 1.5, 0, 0, Math.cos(q * PI / 6) * r, Math.sin(q * PI / 6) * r); for (let k = 1; k < 7; k++) for (let q = 0; q < 12; q++) { const e = q * PI / 6, f = e + PI / 6, m = r * k / 7; g.lineWidth = 1.5; g.beginPath(); g.moveTo(Math.cos(e) * m, Math.sin(e) * m); g.quadraticCurveTo(Math.cos(e + PI / 12) * m * 0.86, Math.sin(e + PI / 12) * m * 0.86, Math.cos(f) * m, Math.sin(f) * m); g.stroke(); } }); g.globalAlpha = 1; }],
  uni: [1, 0, () => {}],
};
export function mur(nom, [a, b, t]) {
  const [taille, m, f] = MURS[nom], fait = (x, y, z) => toile(N, N, (g) => { g.fillStyle = x; g.fillRect(0, 0, N, N); f(g, x, y, z); });
  const r = { map: texture(fait(a, b, t), { x: taille }), normalMap: texture(relief(fait('#666', '#999', '#ccc'), 0.8), { couleur: false, x: taille }), roughness: 0.8, metalness: 0 };
  if (m) { r.roughnessMap = r.metalnessMap = texture(fait('rgb(0,205,0)', 'rgb(0,190,0)', 'rgb(0,95,225)'), { couleur: false, x: taille }); r.roughness = r.metalness = 1; }
  return r;
}

const grain = (a, b, px, py = px, oct = 5) => pixels(512, (u, v) => { const k = Math.max(0, Math.min(1, fbm(u, v, px, py, oct, 30) * 1.8 - 0.4)); return a.map((c, i) => c + (b[i] - c) * k); });
const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const bordure = (g, n, c, t) => { for (const s of [0, 1]) for (const [d, l, f] of [[0, 132, c], [98, 10, t], [114, 4, t], [128, 6, t]]) { g.fillStyle = f; g.fillRect(s ? n - d - l : d, 0, l, n); } };
// Chaque sol : taille (m), rugosité, dessin (g, n, sol, sol2, filet)
const SOLS = {
  losanges: [2.8, 1, (g, n, a, b, t) => {
    const p = n / 4;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * p + p / 2, y = j * p + p / 2, los = (k, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(x, y - p * k); g.lineTo(x + p * k, y); g.lineTo(x, y + p * k); g.lineTo(x - p * k, y); g.fill(); };
      los(0.44, t); los(0.415, a); los(0.3, b); los(0.13, t); los(0.08, a);
      g.strokeStyle = t; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) trait(g, 5, x + u * p * 0.38, y + v * p * 0.5, x + u * p * 0.5, y + v * p * 0.38);
    }
    bordure(g, n, b, t);
  }],
  rayures: [2.8, 1, (g, n, a, b, t) => { for (let i = 0; i < 16; i++) { g.fillStyle = i & 1 ? b : a; g.fillRect(0, i * 64, n, 64); g.fillStyle = t; g.fillRect(0, i * 64, n, 4); } bordure(g, n, a, t); }],
  etoiles: [2.8, 1, (g, n, a, b, t) => { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const x = (i + 0.5) * n / 6, y = (j + 0.5) * n / 6, k = (i + j) & 1 ? 62 : 30; g.fillStyle = k > 40 ? b : t; g.beginPath(); for (let q = 0; q < 10; q++) g.lineTo(x + Math.sin(q * PI / 5) * (q & 1 ? k * 0.42 : k), y - Math.cos(q * PI / 5) * (q & 1 ? k * 0.42 : k)); g.fill(); } bordure(g, n, a, t); }],
  damier: [2.8, 0.13, (g, n, a, b) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) & 1 ? a : b; g.fillRect(i * 128, j * 128, 127, 127); teinte(g, i, j); g.fillRect(i * 128, j * 128, 127, 127); } }],
  carreaux: [1.4, 0.22, (g, n, a, b, t) => { g.fillStyle = t; g.fillRect(0, 0, n, n); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 256, y = j * 256; g.fillStyle = b; g.fillRect(x + 3, y + 3, 250, 250); g.fillStyle = a; for (const [u, v] of [[0, 0], [256, 0], [0, 256], [256, 256]]) { g.save(); g.beginPath(); g.rect(x + 3, y + 3, 250, 250); g.clip(); rond(g, x + u, y + v, 84, 1); g.restore(); } g.beginPath(); g.moveTo(x + 128, y + 70); g.lineTo(x + 186, y + 128); g.lineTo(x + 128, y + 186); g.lineTo(x + 70, y + 128); g.fill(); } }],
  hexagones: [1.4, 0.25, (g, n, a, b, t) => { g.scale(2, 2); MURS.hexagones[2](g, a, b, t); }],
  chevron: [1.6, 0.35, (g, n, a, b, t, w) => { const L = 256, e = 64; for (let j = -4; j < 20; j++) for (let i = 0; i < 4; i++) { const x = i * L, y = j * e, s = i & 1 ? 1 : -1; g.beginPath(); g.moveTo(x, y + (s < 0 ? L / 2 : 0)); g.lineTo(x + L, y + (s < 0 ? 0 : L / 2)); g.lineTo(x + L, y + (s < 0 ? 0 : L / 2) + e - 3); g.lineTo(x, y + (s < 0 ? L / 2 : 0) + e - 3); g.fillStyle = w; g.fill(); teinte(g, i, (j + 16) % 16, 0.45); g.fill(); } }],
  planches: [2, 0.5, (g, n, a, b, t, w) => { for (let i = 0; i < 12; i++) { const l = n / 12; for (let k = 0; k < 2; k++) { const y = ((hash(i, 0, 2) + k * 0.5) % 1) * n; for (const o of [0, -n]) { g.fillStyle = w; g.fillRect(i * l + 1, y + o + 1, l - 2, n / 2 - 2); teinte(g, i, k, 0.6); g.fillRect(i * l + 1, y + o + 1, l - 2, n / 2 - 2); } } for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(i * l + hash(i, k, 4) * l, 0, 2, n); } } }],
  dalles: [2, 0.7, (g, n, a, b) => { g.scale(2, 2); MURS.pierre[2](g, a, b); }],
  grille: [0.7, 0.4, (g, n, a, b, t) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.save(); g.translate(i * 128 + 64, j * 128 + 64); g.rotate((i + j) & 1 ? PI / 4 : -PI / 4); g.fillStyle = b; g.beginPath(); g.ellipse(0, 0, 46, 11, 0, 0, 7); g.fill(); g.restore(); } }, 1],
  beton: [2.4, 0.75, null, 0, 6], sable: [2, 0.95, null, 0, 4, 34], herbe: [1.2, 0.95, null, 0, 60], glace: [2.2, 0.08, null, 0, 5],
  lave: [2.2, 0.8, null, 0, 6],
};
export function sol(nom, c) {
  const [taille, rug, f, metal = 0, px, py] = SOLS[nom], [, , t, a, b, w] = c, o = { x: taille };
  const img = f ? toile(1024, 1024, (g, n) => { g.fillStyle = f === SOLS.planches[2] || f === SOLS.chevron[2] ? '#1a100a' : a; g.fillRect(0, 0, n, n); f(g, n, a, b, t, w); }) : grain(rvb(a), rvb(b), px, py);
  const r = { map: texture(img, o), roughness: rug, metalness: metal * 0.9 };
  r.map.offset.x = 0.5;
  if (!f || rug > 0.3 && rug < 1) { r.normalMap = texture(relief(img, rug > 0.9 ? 3 : 1.4), { ...o, couleur: false }); r.normalMap.offset.x = 0.5; }
  if (nom === 'lave') { // fissures incandescentes
    r.emissiveMap = texture(pixels(512, (u, v) => { const k = Math.pow(1 - Math.abs(fbm(u, v, 5, 5, 4, 77) * 2 - 1), 16); return [255 * k, 90 * k, 14 * k]; }), o); r.emissiveMap.offset.x = 0.5; r.emissive = 0xffffff; r.emissiveIntensity = 2.6;
  }
  return r;
}
export const estTapis = (nom) => SOLS[nom][1] === 1;

export function tableaux(c, graine) {
  const [m1, m2, t, s1, s2, w] = c, P = [[t, m2, s1, m1], [s2, w, m1, s1], [m2, s2, t, s1], [s1, t, m2, m1]];
  return texture(toile(1024, 1024, (g) => P.forEach((p, q) => {
    const h = (k) => hash(k, q, graine), genre = (graine + q) % 4;
    g.save(); g.beginPath(); g.rect((q % 2) * 512, (q >> 1) * 512, 512, 512); g.clip(); g.translate((q % 2) * 512, (q >> 1) * 512);
    g.fillStyle = '#eee3cb'; g.fillRect(0, 0, 512, 512); g.beginPath(); g.rect(50, 42, 412, 428); g.clip();
    g.fillStyle = p[0]; g.fillRect(0, 0, 512, 512);
    if (genre === 0) { // paysage
      g.fillStyle = '#fbf0d2'; rond(g, 130 + h(1) * 250, 150, 40 + h(2) * 30, 1);
      for (let k = 0; k < 4; k++) { g.fillStyle = p[Math.min(3, k + 1)]; g.beginPath(); g.moveTo(0, 512); for (let x = 0; x <= 512; x += 8) g.lineTo(x, 235 + k * 58 - 150 * (fbm(x / 512, 0.3, 3 + k, 2, 4, graine * 7 + q * 10 + k) - 0.35)); g.lineTo(512, 512); g.fill(); }
    } else if (genre === 1) for (let k = 0; k < 9; k++) { // formes géométriques
      g.fillStyle = p[1 + k % 3]; const x = 80 + h(k) * 340, y = 80 + h(k + 20) * 340, r = 24 + h(k + 40) * 80; if (k % 3) rond(g, x, y, r, 1); else g.fillRect(x - r, y - r * 0.4, r * 2, r * 0.8);
    } else if (genre === 2) for (let k = 0; k < 14; k++) { g.strokeStyle = p[1 + k % 3]; g.lineWidth = 6 + h(k) * 26; g.beginPath(); g.moveTo(40, 60 + k * 30); g.bezierCurveTo(180, h(k) * 512, 330, h(k + 9) * 512, 480, 60 + k * 30); g.stroke(); }
    else { // silhouette en buste
      g.fillStyle = p[1]; rond(g, 256, 230, 190, 1); g.fillStyle = p[3]; g.beginPath(); g.ellipse(256, 480, 150, 130, 0, 0, 7); g.fill(); g.fillRect(222, 290, 68, 90); g.beginPath(); g.ellipse(256, 230, 66, 86, 0, 0, 7); g.fill();
      g.fillStyle = p[2]; if (h(1) > 0.5) { g.fillRect(170, 150, 172, 16); g.fillRect(205, 60, 102, 96); } else { g.beginPath(); g.ellipse(256, 175, 84, 60, 0, PI, 0); g.fill(); }
    }
    g.restore();
  })));
}

// ciel haut, ciel bas, plans du fond vers l'avant
const VUES = {
  ville: ['#070b1c', '#5a3c4c'], nuit: ['#05060f', '#232a48', '#141a2c', '#0a0e1a', '#04060c'], foret: ['#8fc0d8', '#e8ecc8', '#7a9a78', '#46704a', '#24452a'],
  desert: ['#e08a50', '#f8d898', '#d09050', '#b06a38', '#7c4426'], montagne: ['#5a86b8', '#e8d8d0', '#8a9ab8', '#5a6c8c', '#2c3c50'], neige: ['#28406c', '#a8c4dc', '#c8dcea', '#e4eef6', '#ffffff'],
  lave: ['#1a0606', '#a02c0c', '#401008', '#240a06', '#100404'], mer: ['#2a9cc0', '#04283c'], mer2: ['#6ab4e0', '#fbe6c0'], espace: ['#02020a', '#0a0820'], nuages: ['#5aa0e0', '#e4f2fc'],
};
export function vue(nom, n, plafond) {
  return texture(toile(1024, 1024, (g, w) => {
    const V = VUES[nom], h = (k, j) => hash(k, j, n), d = g.createLinearGradient(0, 0, 0, w);
    d.addColorStop(0, V[0]); d.addColorStop(plafond ? 1 : 0.75, plafond ? V[0] : V[1]); g.fillStyle = d; g.fillRect(0, 0, w, w);
    if (/ville|nuit|espace|neige/.test(nom)) for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(255,255,255,${h(k, 3) * 0.9})`; rond(g, h(k, 1) * w, h(k, 2) * w, 0.8 + h(k, 4) * 1.6, 1); }
    if (nom === 'espace') { g.globalAlpha = 0.25; for (let k = 0; k < 60; k++) { g.fillStyle = k & 1 ? '#6a3ac0' : '#2a70d0'; const x = h(k, 5) * w; rond(g, x, x * 0.6 + h(k, 6) * 260, 60 * h(k, 7), 1); } g.globalAlpha = 1; if (!plafond) { const x = 620, q = g.createRadialGradient(x - 80, 380, 20, x, 460, 260); q.addColorStop(0, '#f0c088'); q.addColorStop(1, '#40203c'); g.fillStyle = q; rond(g, x, 460, 230, 1); g.strokeStyle = '#e8d0b0a0'; g.lineWidth = 26; g.beginPath(); g.ellipse(x, 460, 380, 70, -0.3, -0.35, PI + 0.35); g.stroke(); } }
    if (nom === 'neige') for (let k = 0; k < 90; k++) { const x = k * 12, y = 260 + Math.sin(k / 9) * 70, q = g.createLinearGradient(0, y - 240, 0, y); q.addColorStop(0, '#40ffb000'); q.addColorStop(1, '#40ffb050'); g.fillStyle = q; g.fillRect(x, y - 240, 12, 240); }
    if (/nuages|mer2|montagne|foret/.test(nom)) for (let k = 0; k < 14; k++) { const x = h(k, 1) * w, y = h(k, 2) * w * (plafond || nom === 'nuages' ? 1 : 0.4); g.fillStyle = 'rgba(255,255,255,.35)'; for (let q = 0; q < 9; q++) rond(g, x + (h(k, q + 9) - 0.5) * 240, y + (h(q, k + 40) - 0.5) * 50, 26 + h(q, k) * 40, 1); }
    if (nom === 'mer') { g.globalAlpha = 0.1; g.fillStyle = '#fff'; for (let k = 0; k < 8; k++) { const x = h(k, 1) * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x - 80, w); g.lineTo(x - 240, w); g.fill(); } g.globalAlpha = 1; for (let k = 0; k < 26; k++) { const x = h(k, 2) * w, y = h(k, 3) * w, r = 8 + h(k, 4) * 26, s = h(k, 5) > 0.5 ? 1 : -1; g.fillStyle = ['#ff9a40', '#ffe070', '#0a3a50', '#e06a8a'][k % 4]; g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.7, 0, 0, 7); g.moveTo(x - s * r * 1.2, y); g.lineTo(x - s * r * 2.3, y - r * 0.7); g.lineTo(x - s * r * 2.3, y + r * 0.7); g.fill(); } }
    if (plafond) return;
    if (nom === 'mer2') { g.fillStyle = '#fff6d8'; rond(g, 660, 470, 60, 1); for (let y = 560; y < w; y += 14) { const k = (y - 560) / 464; g.fillStyle = `rgb(${50 - 40 * k},${140 - 60 * k},${175 - 50 * k})`; g.fillRect(0, y, w, 14); g.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 9; i++) g.fillRect(h(i, y) * w, y, 20 + k * 90, 2 + k * 3); } }
    if (nom === 'desert' || nom === 'nuit') { g.fillStyle = nom === 'nuit' ? '#e8ecf8' : '#fff4c8'; rond(g, 300 + h(1, 1) * 400, 250, 70, 1); }
    if (nom === 'ville') for (let k = 0; k < 3; k++) for (let x = -20, i = 0; x < w; i++) {
      const l = 60 + h(i, k) * 90, H = 200 + h(i, k + 5) * (430 - k * 90); g.fillStyle = ['#1a2140', '#10152b', '#080b18'][k]; g.fillRect(x, w - H, l, H);
      for (let y = w - H + 14; y < w; y += 20) for (let u = x + 9; u < x + l - 12; u += 17) if (h(u | 0, y | 0) > 0.72) { g.fillStyle = h(y | 0, u | 0) > 0.3 ? '#ffc873' : '#b9d4ff'; g.globalAlpha = 0.35 + k * 0.3; g.fillRect(u, y, 7, 10); g.globalAlpha = 1; }
      x += l + 4;
    }
    else if (V.length === 5) for (let k = 0; k < 3; k++) {
      const pic = /montagne|neige|lave/.test(nom), Y = (x) => 520 + k * 130 - (pic ? 420 - k * 100 : 180) * (fbm(x / w, 0.5, pic ? 4 + k : 2 + k, 2, pic ? 5 : 2, n + k) - 0.4);
      g.fillStyle = V[2 + k]; g.beginPath(); g.moveTo(0, w); for (let x = 0; x <= w; x += 6) g.lineTo(x, Y(x)); g.lineTo(w, w); g.fill();
      if (/foret|nuit/.test(nom) || nom === 'neige' && k > 1) { if (nom === 'neige') g.fillStyle = '#4a6a80'; for (let x = 0; x < w; x += 16 + k * 9) { const y = Y(x) + 8, H = (34 + h(x, k) * 60) * (1 + k * 0.5); g.beginPath(); g.moveTo(x - H * 0.24, y); g.lineTo(x, y - H); g.lineTo(x + H * 0.24, y); g.fill(); } }
      if (nom === 'lave') { g.strokeStyle = '#ff7020'; g.lineWidth = 3 + k * 3; g.beginPath(); for (let x = 0; x <= w; x += 6) g.lineTo(x, Y(x) + 60 + Math.sin(x / 40) * 14); g.stroke(); }
    }
  }));
}
