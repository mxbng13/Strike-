// MODULE 1 — La grande salle de Brumelance (aile est). Module autonome : il se pose sur son propre socle.
import { Builder, Frame, KIND as K, W, H, hash } from './builder.js';
import { SH, C } from './parts.js';
import { gable, coneRoof, ring } from './architecture.js';
import { table, bench, chair, figure, hanging, rnd } from './furniture.js';

export const STAGES = ['Socle', 'Murs du rez-de-chaussée', 'Mobilier de la salle', 'Galeries', 'Murs hauts et arcs-boutants', 'Mobilier des galeries', 'Charpente et lanternes', 'Toiture'];
const U = 88, V = 56, ox = 36, oz = 52, BAY = [0, 1, 2, 3, 4, 5, 6].map(i => 8 + 12 * i), EAVE = 75;
export const SPOTS = [
  ['Le parvis', 'Devant la grande porte, sous la rosace.', -9, 27, 3, 1],
  ["L'entrée", 'Sous la tribune, face à l’allée centrale.', 4, 27, 3, 1],
  ['Le Fanal', 'Le foyer en forme de phare, au cœur de la rose des vents.', 43, 27, 3, 1],
  ['La Grande Tablée', 'Entre les longues tables des élèves.', 34, 22, 3, 1],
  ["L'estrade", 'La table des maîtres gardiens, sous les trois verrières.', 72, 24, 6, 3],
  ['La cheminée nord', 'L’un des deux grands foyers, sous la galerie.', 38, 8, 3, 2],
  ['La galerie nord', 'Accès par l’escalier nord ; vue plongeante sur les tables.', 30, 5, 39, 0],
  ['La galerie sud', 'Accès par l’escalier sud, au pied des bannières.', 50, 49, 39, 2],
  ['La tribune des musiciens', 'Au-dessus de la porte, avec l’orgue des marées.', 6, 20, 39, 1]];
export const ORIGIN = [ox, oz], SIZE = [U, V];

export function* buildHall(b) {
  const f = new Frame(b, [ox, oz], [1, 0], [0, 1], 2, U, V, EAVE), S = (s, k, t = 0) => { b.level = s; b.kind = k; b.tagv = t; };
  const mir = (s, v, dv) => s ? V - v - dv : v;                       // symétrie nord / sud
  const inn = (x, z) => { const u = x - ox, v = z - oz; return Math.min(u, U - 1 - u, v, V - 1 - v); };
  const stone = (x, z, y) => [C.creme, C.creme, C.creme, C.sable, C.blanc][(hash(x, y, z) * 5) | 0];
  const lining = (x, z, y) => [C.sauge, C.sauge, C.sauge, C.blanc][(hash(x, y, z) * 4) | 0];
  const side = (u, v) => v < 2 ? 1 : v > V - 3 ? 2 : u < 2 ? 3 : 4;   // 1 nord, 2 sud, 3 ouest, 4 est

  const gal = (x, z) => { const u = x - ox, v = z - oz; return u >= 1 && u <= 86 && v >= 1 && v <= 54 && (v <= 8 || v >= 47 || u <= 8); };
  // --- Socle
  yield 'Socle';
  S(0, K.GROUND); const gx = ox - 14, gz = oz - 15, gw = U + 24, gd = V + 30;
  for (let j = 0; j < 2; j++) b.layer('p', gx, gz, gw, gd, j, null, C.grisF, { par: j, L: 16 });
  const turrets = [[0, 0], [U, 0], [0, V], [U, V]].map(([u, v]) => [ox + u + (u ? -1 : 1), oz + v + (v ? -1 : 1)]);

  // --- Baies : fenêtres, arcs, porte (posées avant les assises, qui se remplissent autour)
  yield 'Baies et vitraux';
  const G = [C.tBleu, C.tVert, C.tAmbre, C.tBleu, C.tViolet, C.tRouge];
  const lancet = (stage, wall, p, y, n, col) => { // wall 1..4 ; p = position le long du mur ; ouverture 4 × 9n plaques
    const R = (i, o, l) => wall < 3 ? [ox + p + i, oz + (wall === 1 ? o : V - 1 - o), l, 1] : [ox + (wall === 3 ? o : U - 1 - o), oz + p + i, 1, l];
    const rot = [2, 0, 3, 1][wall - 1]; S(stage, K.EXT, wall);
    let r = R(0, 0, 4); for (let j = 0; j < n; j++) if (b.place(SH.WIN, 'w4', r[0], y + j * 9, r[1], r[2], 9, r[3], C.blanc, rot)) b.ghost(SH.GLASS, 'g4', r[0], y + j * 9, r[1], r[2], 9, r[3], j === n - 1 ? C.tAmbre : col, rot);
    r = R(0, 1, 4); b.mark(r[0], y, r[1], r[2], 9 * n, r[3], 2);
    r = R(-1, 0, 6); b.place(SH.ARCH, 'a6', r[0], y + 9 * n, r[1], r[2], 6, r[3], C.corail, rot);
    r = R(-1, 1, 6); b.place(SH.BOX, 'b1x6', r[0], y + 9 * n, r[1], r[2], 3, r[3], C.corail);
    r = R(-1, 0, 6); b.place(SH.BOX, 'b1x6', r[0], y - 3, r[1], r[2], 3, r[3], C.corail);
  };
  for (const s of [0, 1]) BAY.slice(0, 6).forEach((p, i) => { if (i !== 2) lancet(1, s + 1, p + 5, 9, 2, G[i]); lancet(4, s + 1, p + 5, 42, 3, G[(i + 3) % 6]); });
  for (const p of [14, 26, 38]) lancet(4, 4, p, 42, 3, p === 26 ? C.tRouge : C.tBleu);
  for (const p of [14, 38]) lancet(1, 4, p, 15, 1, C.tVert);
  for (const p of [14, 26, 38]) lancet(4, 3, p, 42, 3, p === 26 ? C.tAmbre : C.tVert);
  // grande porte 10 × 24 plaques sous une arche 1 × 12 × 3
  for (let o = 0; o < 2; o++) { b.mark(ox + o, 2, oz + 23, 1, 22, 10, 2); S(1, K.EXT, 3); b.place(SH.ARCH, 'a12', ox + o, 27 - 3, oz + 22, 1, 9, 12, C.corail, 1); b.mark(ox + o, 2, oz + 23, 1, 25, 10, 2); }
  // --- Murs
  yield 'Murs';
  const pil = (u, v) => (v === -1 || v === V) && BAY.some(p => u === p || u === p + 1);
  for (let c = -1; c < 24; c++) { const y = c < 0 ? 2 : 3 + c * 3, st = c < 0 ? 0 : c < 11 ? 1 : 4, t = c < 0 ? 'p' : 'b', band = c === 10 || c === 23 || c < 0;
    for (let w = 1; w <= 4; w++) { S(st, K.EXT, w); const on = (x, z) => side(x - ox, z - oz) === w;
      const o0 = (x, z) => (inn(x, z) === 0 || (c < 18 && pil(x - ox, z - oz))) && on(x, z), o1 = (x, z) => inn(x, z) === 1 && on(x, z);
      if (c % 6 === 4 || band) b.layer(t, ox - 1, oz - 1, U + 2, V + 2, y, (x, z) => (o0(x, z) || o1(x, z)) && !(c === 11 && gal(x, z)), band ? C.corail : stone);
      else { b.layer(t, ox - 1, oz - 1, U + 2, V + 2, y, o0, stone); b.layer(t, ox - 1, oz - 1, U + 2, V + 2, y, (x, z) => o1(x, z) && !(c === 11 && gal(x, z)), lining); } } }
  // --- Arcs-boutants
  yield 'Arcs-boutants';
  for (const s of [0, 1]) for (const p of BAY) { const F = (a, v, y, du, dv, n, col) => { for (let i = 0; i < n; i++) { const r = f.rect(a, mir(s, v, dv), du, dv); b.layer('b', ...r, y + i * 3, null, col); } };
    for (let i = 0; i < 7; i++) { S(4, K.EXT, s + 1); { const r = f.rect(p, mir(s, -10 + i, 4), 2, 4); b.place(SH.BOX, 'b2x4', r[0], 3 + (12 + i) * 3, r[1], r[2], 3, r[3], C.creme); } }
    for (let c = 0; c < 20; c++) { S(c < 11 ? 1 : 4, K.EXT, s + 1); F(p, -13, 3 + c * 3, 2, c < 12 ? 4 : 3, 1, c === 11 ? C.corail : stone); }
    S(4, K.EXT, s + 1); f.y = 0; const v0 = mir(s, -13, 2); f.r2(p, v0, 63, 1, C.corail); f.cone2(p, v0, 66, C.teal); f.cone(p, mir(s, -11, 1), 63, C.or); f.cone(p + 1, mir(s, -11, 1), 63, C.or); f.y = 2; }
  // --- Colonnes et arches des galeries
  yield 'Colonnes et galeries';
  b.where = 'colonnes'; f.y = 0;
  for (const s of [0, 1]) { BAY.forEach((p, i) => { S(1, K.INT); f.b(p, mir(s, 7, 2), 2 + 1 - 1, 2, 2, 0, C.blanc); f.p(p, mir(s, 7, 2), 2, 2, 2, C.corail); f.r2(p, mir(s, 7, 2), 3, 8, C.blanc);
      if (i < 6) { const r = f.rect(p + 1, mir(s, 8, 1), 12, 1); b.place(SH.ARCH, 'a12', r[0], 27, r[1], 12, 9, 1, C.creme, 0); }
      for (let c = 0; c < 3; c++) { const r = f.rect(p, mir(s, 7, 2), 2, 2); b.layer('b', ...r, 27 + c * 3, null, C.creme); } });
    }
  for (const v of [16, 21, 33, 38]) { S(1, K.INT); f.p(7, v, 2, 2, 2, C.corail); f.r2(7, v, 3, 8, C.blanc); f.b(7, v, 27, 2, 2, 1, C.creme); }
  { S(1, K.INT); const r = f.rect(7, 9, 2, 38); for (const u of [7, 8]) for (const [v, n] of [[9, 8], [17, 4], [21, 1], [22, 12], [34, 1], [35, 4], [39, 8]]) b.place(SH.BOX, 'b1x' + n, ox + u, 30, oz + v, 1, 3, n, C.creme); b.layer('b', ...r, 33, null, C.creme, { L: 12 }); }
  b.where = '';
  S(3, K.FLOOR); for (let j = 0; j < 2; j++) b.layer('p', ox, oz, U, V, 36 + j, gal, C.bois, { par: j, L: 16 });
  b.layer('p', ox, oz, U, V, 38, (x, z) => gal(x, z) && inn(x, z) === 1, C.corail);
  // garde-corps (y local 0 = plaque 38)
  f.y = 38; S(3, K.INT); b.where = 'garde-corps';
  for (const s of [0, 1]) { for (let i = 0; i < 19; i++) f.fence(10 + i * 4, mir(s, 8, 1), 0, 1, C.or); }
  for (let i = 0; i < 7; i++) f.fence(8, 14 + i * 4, 0, 0, C.or); b.where = ''; f.y = 2;
  // --- Escaliers vers les galeries
  for (const s of [0, 1]) { S(3, K.INT); for (let i = 0; i < 12; i++) { const u = 31 - 2 * i, r = f.rect(Math.max(9, u - 1), mir(s, 9, 4), Math.min(3, 33 - Math.max(9, u - 1)), 4); b.layer('b', ...r, 3 + i * 3, null, i & 1 ? C.brunC : C.bois, { par: 0 });
      if (i > 0) for (const v of [9, 12]) { const q = f.rect(9, mir(s, v, 1), Math.max(1, 31 - 2 * i - 9 + 0), 1); for (let c = 0; c < 1; c++) b.layer('b', ...q, 3 + (i - 1) * 3, null, C.creme); } } }

  // --- Mobilier de la salle
  yield 'Mobilier';
  S(2, K.FURN); b.where = 'salle';
  // Fanal : foyer central en forme de phare
  const cu = 52, cv = 28; f.b(cu - 3, cv - 3, 0, 6, 6, 1, C.gris); f.b(cu - 2, cv - 2, 3, 4, 4, 2, C.blanc);
  for (let i = 0; i < 6; i++) { for (const [a, c] of [[-1, -1]]) f.r2(cu + a, cv + c, 9 + i * 3, 1, i & 1 ? C.corail : C.blanc); }
  f.p(cu - 2, cv - 2, 27, 4, 4, C.noir); for (const [a, c] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) f.r(cu + a, cv + c, 28, 2, C.or);
  for (const [a, c] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { f.r(cu + a, cv + c, 28, 1, C.lampe); f.r(cu + a, cv + c, 31, 1, C.lampe); } f.light(cu + 2, cv, 29, 21); f.light(cu - 3, cv - 1, 29, 21);
  f.p(cu - 2, cv - 2, 34, 4, 4, C.teal); f.cone2(cu - 1, cv - 1, 35, C.teal);
  for (const [a, c] of [[-3, -3], [2, -3], [-3, 2], [2, 2], [-3, 0], [2, 0], [0, -3], [0, 2]]) f.flame(cu + a, cv + c, 3);
  // longues tables
  const food = ['pain', 'fruit', 'bouteille', 'fruit', 'pain'];
  for (const s of [0, 1]) { const long = (u, v, len) => { table(f, u, mir(s, v, 4), len, 4, C.brunC, food, 9); bench(f, u, mir(s, v - 3, 2), len, 1, C.brun, s ? 2 : 0, .5); bench(f, u, mir(s, v + 5, 2), len, 1, C.brun, s ? 0 : 2, .5); };
    long(36, 15, 30); long(14, 17, 18); }
  // estrade
  f.b(70, 10, 0, 16, 36, 1, C.sable); const q = new Frame(b, f.cell(70, 10), f.u, f.v, 5, 16, 36);
  table(q, 6, 4, 4, 28, C.brun, food, 9); for (let i = 0; i < 9; i++) { chair(q, 12, 4 + i * 3, 3, i === 4 ? C.marine : C.brun, i === 4 ? 4 : 3); if (i % 3 !== 2) figure(q, 12, 4 + i * 3, 5, 3, { sit: 1, coat: i === 4 ? C.blanc : undefined, hat: i === 4 ? C.or : undefined }); }
  for (const v of [1, 33]) { q.b(2, v, 0, 2, 2, 1, C.or); q.r(2, v, 3, 5, C.or); q.r(2, v, 18, 1, C.lampe); q.light(2, v, 19, 14); }
  q.t(0, 0, 0, 16, 36, (0, C.bleuS));
  // cheminées
  for (const s of [0, 1]) { const w = f.sub(BAY[2] + 2, mir(s, 2, 5), s ? 2 : 0, 10, 5);
    w.b(0, 0, 0, 10, 4, 1, C.gris); w.b(0, 0, 3, 2, 4, 5, C.sable); w.b(8, 0, 3, 2, 4, 5, C.sable); w.b(2, 0, 3, 6, 1, 5, C.grisF);
    w.p(0, 0, 18, 10, 5, C.corail); w.p(0, 0, 19, 10, 1, C.corail); w.p(0, 1, 19, 10, 4, C.corail); w.t(0, 4, 20, 10, 1, C.or); w.b(1, 0, 20, 8, 3, 3, C.creme); w.p(1, 0, 29, 8, 3, C.corail);
    for (const a of [3, 4, 5, 6]) { w.r(a, 2, 3, 1, C.brun); w.flame(a, 2, 6, C.feu, 16); }
    for (const a of [1, 8]) { w.r(a, 3, 20, 1, C.or); w.cone(a, 3, 23, C.lampe); } }
  // tonneaux, coffres et vantaux de la porte
  for (const s of [0, 1]) { for (const u of [74, 77]) { const v = mir(s, 3, 2); f.r2(u, v, 0, 3, C.brun); f.rp2(u, v, 9, C.or); } const v = mir(s, 4, 3); f.b(62, v, 0, 5, 3, 1, C.brunC); f.p(62, v, 3, 5, 3, C.or); f.b(62, v, 4, 5, 3, 1, C.brunC); f.t(62, v, 7, 5, 3, C.brun);
    f.b(2, s ? 33 : 22, 0, 5, 1, 8, C.brun); }
  figure(f, 12, 24, 1, 3); figure(f, 24, 31, 1, 1); figure(f, 47, 22, 1, 1); figure(f, 58, 33, 1, 3); figure(f, 66, 27, 1, 3); figure(f, 29, 24, 1, 1);
  S(0, K.GROUND); f.y = 2; for (const [u, v, d] of [[-8, 20, 1], [-10, 33, 2]]) { S(2, K.FURN); figure(f, u, v, 1, d); }
  for (const s of [0, 1]) for (const u of [-12]) { S(2, K.FURN); const v = s ? 38 : 16; f.b(u, v, 0, 2, 2, 1, C.grisF); f.r(u, v, 3, 6, C.noir); f.r(u, v, 21, 1, C.lampe); f.cone(u, v, 24, C.noir); f.light(u, v, 22, 15); }
  // --- Galeries
  S(5, K.FURN); b.where = 'galeries'; f.y = 38;
  const ban = [[C.teal, C.blanc], [C.corail, C.creme], [C.marine, C.ocre], [C.bordeaux, C.blanc]];
  for (const s of [0, 1]) BAY.forEach((p, i) => { if (i === 0) return; const [a, c] = ban[(i + s) % 4]; for (let k = 0; k < 10; k++) f.b(p - 1, mir(s, 2, 1), k * 3, 4, 1, 1, k === 0 ? C.brun : k % 4 === 1 ? c : a); f.t(p - 1, mir(s, 2, 1), 30, 4, 1, C.or); });
  for (const s of [0, 1]) for (const u of [25, 49, 73]) { bench(f, u - 1, mir(s, 3, 2), 6, 1, C.brun, s ? 2 : 0, .6); }
  // orgue des marées : tuyaux de hauteur croissante
  { const o = f.sub(2, 22, 1, 12, 5); o.b(0, 0, 0, 12, 3, 2, C.brun); for (let i = 0; i < 12; i++) { const n = 3 + Math.round(4 * (1 - Math.abs(i - 5.5) / 6)) ; if (n) { o.r(i, 0, 6, n, i % 3 ? C.or : C.cuivre); o.cone(i, 0, 6 + n * 3, C.or); } }
    o.p(2, 1, 6, 8, 2, C.brun); o.t(2, 1, 7, 8, 2, C.blanc); }
  f.y = 2;
  // --- Finition des sols
  yield 'Sols'; b.where = '';
  S(0, K.FLOOR); const hu = ox + cu, hv = oz + cv;
  const star = (x, z) => { const dx = Math.abs(x + .5 - hu), dz = Math.abs(z + .5 - hv), r = Math.hypot(dx, dz); return r > 7 ? C.corail : Math.min(dx, dz) < 1 ? C.marine : Math.abs(dx - dz) < 1 && r < 6 ? C.teal : C.blanc; };
  const inside = (x, z) => inn(x, z) >= 2, R = (x, z) => Math.hypot(x + .5 - hu, z + .5 - hv);
  b.layer('t', hu - 8, hv - 8, 16, 16, 2, (x, z) => R(x, z) < 8, star, { L: 1 });
  b.layer('t', ox, oz, U, V, 2, (x, z) => { const v = z - oz; return inside(x, z) && v >= 23 && v <= 32 && x - ox < 70; }, C.bordeaux, { L: 8 });
  b.layer('t', ox, oz, U, V, 2, (x, z) => inn(x, z) >= 0, (x, z) => ((x >> 1) + (z >> 1)) & 1 ? C.creme : C.bleuS, { L: 2, par: 0 });
  S(3, K.FLOOR); b.layer('t', ox, oz, U, V, 38, gal, [C.bois, C.brunC, C.bois], { L: 8 });
  // --- Charpente : couples de coque renversée, entraits, lanternes, navire
  yield 'Charpente';
  S(6, K.ROOF, 9);
  for (const p of BAY) { for (let k = 0; k < 26; k++) for (const s of [0, 1]) { const L = Math.min(4, 26 - k); if (L < 1) continue; const r = f.rect(p, mir(s, k + 2, L), 1, L); b.layer('b', ...r, EAVE + k * 3, null, k & 1 ? C.brunC : C.brun, { L: 16 }); }
    for (let j = 0; j < 2; j++) { const r = f.rect(p, 14, 1, 28); b.layer('b', ...r, EAVE + (11 + j) * 3, null, C.brun, { L: 12, par: j }); } }
  S(6, K.FURN, 8); b.where = 'lanternes'; f.y = 0; const yb = EAVE + 33;
  BAY.forEach((p, i) => { if (i === 0) { hanging(f, p, 27, yb, 9, C.tBleu); return; } for (const v of [17, 38]) hanging(f, p, v, yb, 11 + (i & 1) * 2, G[(i + (v > 20 ? 2 : 0)) % 6]); if (i === 6) hanging(f, p, 27, yb, 7, C.tAmbre); });
  // le navire suspendu entre les couples 3 et 4 (tenons 44 et 56)
  { const y = yb - 27; for (const u of [44, 56]) f.r(u, 27, y, 9, C.noir);
    f.p(41, 25, y - 1, 18, 1, C.bois); f.p(41, 26, y - 1, 18, 4, C.bois); f.p(41, 25, y - 2, 18, 5, C.brunC); f.b(42, 26, y - 5, 16, 3, 1, C.teal); f.b(43, 26, y - 8, 14, 3, 1, C.blanc); f.b(45, 27, y - 11, 10, 1, 1, C.corail);
    for (const u of [47, 53]) { f.r(u, 27, y, 6, C.bois); }
    for (const u of [47, 53]) { f.p(u, 24, y + 18, 1, 7, C.bois); for (let k = 0; k < 4; k++) for (const v of [24, 28]) f.b(u, v, y + 15 - k * 3, 1, 3, 1, k & 1 ? C.corail : C.blanc); } }
  f.y = 2; b.where = '';
  // --- Tourelles d'angle
  yield 'Tourelles et toiture';
  turrets.forEach(([x, z], i) => { const w = i < 2 ? 1 : 2; for (let c = 0; c < 32; c++) { S(c < 11 ? 1 : c < 24 ? 4 : 7, c < 24 ? K.EXT : K.ROOF, c < 24 ? w : 0);
      b.layer('b', x - 6, z - 6, 12, 12, 3 + c * 3, (X, Z) => { const d = Math.hypot(X + .5 - x, Z + .5 - z); const u = X - ox, v = Z - oz, ins = u > 1 && u < U - 2 && v > 1 && v < V - 2; return d <= 5.6 && d > 3.6 && !ins && !(c < 24 && u >= 0 && v >= 0 && u < U && v < V); }, c === 23 || c === 31 ? C.corail : stone); } });
  // --- Pignons avec rosace, puis toit
  const rose = (u, w) => { for (let k = 2; k < 16; k++) { const y = EAVE + k * 3; S(7, K.ROOF, w); b.layer('b', ox + u, oz, 1, V, y, (x, z) => { const dz = z + .5 - oz - 28, dy = (k + .5 - 9) * 1.2; return Math.hypot(dz, dy) < 8.2; }, (x, z) => { const dz = z + .5 - oz - 28, dy = (k + .5 - 9) * 1.2, r = Math.hypot(dz, dy), a = Math.floor((Math.atan2(dy, dz) / Math.PI + 1) * 6); return r < 2.2 ? C.tAmbre : r < 3.4 ? C.blanc : r > 7.2 ? C.corail : [C.tBleu, C.tRouge, C.tAmbre, C.tViolet][a % 4]; }, { L: 2 }); } };
  rose(0, 0); rose(U - 1, 0);
  S(7, K.ROOF, 8); gable(b, f, 0, 0, U, V, EAVE, [C.teal, C.teal, C.tealF, C.teal, C.tealC], [1, 1], [C.creme, C.creme, C.sable]);
  b.tagv = 0; b.level = 7; b.kind = K.ROOF; turrets.forEach(([x, z]) => coneRoof(b, x, z, 6, 3 + 32 * 3, 2, [C.corail, C.corail, C.bordeaux]));
  // --- Sol extérieur
  S(0, K.GROUND); b.layer('p', gx, gz, gw, gd, 2, (x, z) => inn(x, z) < 0, (x, z) => { const u = x - ox, v = z - oz; return u < 0 && v > 21 && v < 34 ? [C.sable, C.creme][(hash(x, 1, z) * 2) | 0] : [C.olive, C.sauge, C.olive, C.vert][(hash(x, 0, z) * 4) | 0]; }, { L: 6 });
  for (let i = 0; i < b.occ.length; i++) if (b.occ[i] === 2) b.occ[i] = 0;
  return b;
}
// Étapes de montage : par phase, puis de bas en haut.
export function steps(b) {
  const keys = new Map(); for (let i = 0; i < b.n; i++) keys.set(stageOf(b, i) * 1000 + b.y[i], 0);
  const list = [...keys.keys()].sort((a, c) => a - c); list.forEach((k, i) => keys.set(k, i));
  const step = new Uint16Array(b.n); for (let i = 0; i < b.n; i++) step[i] = keys.get(stageOf(b, i) * 1000 + b.y[i]);
  return { step, list };
}
export const stageOf = (b, i) => (b.ctx[i] >> 3) - 2;
export function ownerGrid(b) { const g = new Int32Array(W * W * H).fill(-1); for (let i = 0; i < b.n; i++) { if ((b.ctx[i] & 7) === K.FIG || b.sh[i] === SH.GLASS) continue; for (let j = b.y[i]; j < b.y[i] + b.h[i]; j++) for (let k = b.z[i]; k < b.z[i] + b.d[i]; k++) for (let x = b.x[i]; x < b.x[i] + b.w[i]; x++) g[(j * W + k) * W + x] = i; } return g; }
