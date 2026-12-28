// Mobilier réutilisable. Toutes les fonctions reçoivent un repère local (voir Frame) ; y = 0 est le niveau de la tuile de sol.
import { SH, C } from './parts.js';
import { hash, KIND } from './builder.js';
let seed = 1; export const rnd = () => hash(seed++, 7, 13);
const any = a => a[(rnd() * a.length) | 0];

export function item(f, u, v, y, k) {
  if (k === 'assiette') f.put(SH.CYLT, 'rt1', u, v, y, 1, 1, 1, C.blanc);
  if (k === 'gobelet') f.r(u, v, y, 1, any([C.or, C.cuivre, C.tBleu]));
  if (k === 'pain') f.put(SH.SLOPE, 'ch1x1', u, v, y, 1, 1, 2, C.bois, 0);
  if (k === 'fruit') f.rp(u, v, y, any([C.rouge, C.lime, C.ocre]));
  if (k === 'bouteille') { f.r(u, v, y, 1, C.tVert); f.cone(u, v, y + 3, C.tVert); }
  if (k === 'lampe') { f.r(u, v, y, 1, C.or); f.r(u, v, y + 3, 1, C.lampe); f.light(u, v, y + 4, 11); }
}
// Table : pieds en briques, plateau en plaques, objets fixés puis tuiles autour.
export function table(f, u, v, du, dv, col, items = [], lamps = 0) {
  const long = du >= dv, L = long ? du : dv;
  for (let i = 0; i < L; i += 6) { const p = Math.min(i, L - 2); long ? f.b(u + p, v + 1, 0, 2, dv - 2, 2, col) : f.b(u + 1, v + p, 0, du - 2, 2, 2, col); if (p === L - 2) break; }
  if ((L - 2) % 6) long ? f.b(u + L - 2, v + 1, 0, 2, dv - 2, 2, col) : f.b(u + 1, v + L - 2, 0, du - 2, 2, 2, col);
  f.p(u, v, 6, du, dv, col); f.p(u, v, 7, du, dv, col);
  for (let i = 0; i < L; i++) for (const e of [0, 1]) { const w = long ? dv : du; const [a, c] = long ? [u + i, v + (e ? w - 1 : 0)] : [u + (e ? w - 1 : 0), v + i];
    if (i % 3 === 1) item(f, a, c, 8, 'assiette'); else if (i % 3 === 2 && rnd() < .7) item(f, a, c, 8, 'gobelet');
    if (i % 3 === 0) { const [q, r] = long ? [a, v + (e ? w - 2 : 1)] : [u + (e ? w - 2 : 1), c]; if (lamps && i % lamps === 3 && !e) item(f, q, r, 8, 'lampe'); else if (rnd() < .6 && items.length) item(f, q, r, 8, any(items)); } }
  f.t(u, v, 8, du, dv, C.bois);
}
export function figure(f, u, v, y, dir, o = {}) { // assis : y = dessus du siège
  const b = f.bd, k = b.kind, w = b.where; b.kind = KIND.FIG; b.where = '';
  const s = dir & 1, W2 = s ? 1 : 2, D2 = s ? 2 : 1, coat = o.coat ?? any([C.teal, C.corail, C.ocre, C.marine, C.prune, C.sauge, C.bordeaux]);
  const hat = o.hat ?? any([C.noir, C.brun, C.ocre, C.cuivre, C.bois, C.teal]);
  let yy = y; const g = (sh, h, col, key = 'fig') => { const r = f.rect(u, v, W2, D2); b.ghost(sh, key, r[0], f.y + yy, r[1], r[2], h, r[3], col, f.rot(dir)); };
  if (o.sit) { g(SH.SEAT, 2, C.ardoise); yy += 1; } else { g(SH.LEGS, 4, C.ardoise); yy += 4; }
  g(SH.TORSO, 4, coat); yy += 4; g(SH.HEAD, 3, C.peau); yy += 3; g(SH.HAT, 2, hat);
  b.figs = (b.figs || 0) + 1; b.kind = k; b.where = w;
}
export function bench(f, u, v, len, along, col, sitDir, fill = 0) {
  const R = (a, y, l, fn, c) => along ? fn(u + a, v, y, l, 2, c) : fn(u, v + a, y, 2, l, c);
  for (let i = 0; i < len; i += 6) { const p = Math.min(i, len - 2); R(p, 0, 2, (a, c, y, x, z, k) => f.b(a, c, y, x, z, 1, k), col); }
  if ((len - 2) % 6) R(len - 2, 0, 2, (a, c, y, x, z, k) => f.b(a, c, y, x, z, 1, k), col);
  R(0, 3, len, (a, c, y, x, z, k) => f.p(a, c, y, x, z, k), col); R(0, 4, len, (a, c, y, x, z, k) => f.t(a, c, y, x, z, k), C.bois);
  if (fill) for (let i = 0; i + 2 <= len; i += 3) if (rnd() < fill) { const o = sitDir === 0 || sitDir === 1 ? 1 : 0; along ? figure(f, u + i, v + o, 5, sitDir, { sit: 1 }) : figure(f, u + o, v + i, 5, sitDir, { sit: 1 }); }
}
export function chair(f, u, v, dir, col, back = 2) { // assise 2 × 2, dossier opposé à dir
  f.b(u, v, 0, 2, 2, 1, col); f.p(u, v, 3, 2, 2, col); const B = [[u, v, 2, 1], [u, v, 1, 2], [u, v + 1, 2, 1], [u + 1, v, 1, 2]][dir];
  f.b(B[0], B[1], 4, B[2], B[3], back, col); f.t(B[0], B[1], 4 + back * 3, B[2], B[3], C.or); f.t(u, v, 4, 2, 2, C.corail);
}
// Lanterne suspendue à une poutre dont le dessous est à yTop
export function hanging(f, u, v, yTop, n, glass) {
  f.r(u, v, yTop - 3 * n, n, C.noir); let y = yTop - 3 * n - 1;
  f.p(u - 1, v - 1, y, 4, 4, C.noir); y -= 3;
  for (const [a, c] of [[-1, -1], [2, -1], [-1, 2], [2, 2]]) f.r(u + a, v + c, y, 1, C.or);
  for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) f.r(u + a, v + c, y, 1, C.lampe);
  for (const [a, c] of [[0, -1], [1, 2], [-1, 1], [2, 0], [1, -1], [0, 2], [-1, 0], [2, 1]]) f.r(u + a, v + c, y, 1, glass);
  f.p(u - 1, v - 1, y - 1, 4, 4, C.noir); f.rp2(u, v, y - 2, C.or); f.light(u, v, y + 1, 17);
}
