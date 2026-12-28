// Gros œuvre de Brumelance : un plan peint étage par étage, converti en murs, dalles, baies, escaliers et toits.
import { W, H, KIND as K, hash, Frame } from './builder.js';
import { SH, C, REF } from './parts.js';
export const CX = 208, CZ = 208, G = 84, ST = 36;              // centre, niveau 0, hauteur d'étage (plaques)
export const Y = l => G + ST * l;
export const LEVELS = [-2, -1, 0, 1, 2, 3, 4, 5, 6];
const PAINT = Object.fromEntries(LEVELS.map(l => [l, { w: new Uint8Array(W * W), f: new Uint8Array(W * W), z: new Uint8Array(W * W) }]));
export const plan = PAINT;
const at = (x, z) => z * W + x;
// zones : [façade, doublage intérieur, cloison, bandeau]
const Z = [null,
  { o: [C.creme, C.creme, C.creme, C.sable, C.blanc], l: [C.blanc, C.creme], p: C.creme, a: C.corail },
  { o: [C.creme, C.creme, C.sable, C.blanc], l: [C.sauge, C.sauge, C.blanc], p: C.sauge, a: C.teal },
  { o: [C.creme, C.creme, C.creme, C.sable], l: [C.creme, C.sable], p: C.creme, a: C.ocre },
  { o: [C.creme, C.creme, C.sable, C.blanc], l: [C.bleuS, C.bleuS, C.blanc], p: C.bleuS, a: C.bordeaux },
  { o: [C.blanc, C.blanc, C.creme], l: [C.creme, C.blanc], p: C.blanc, a: C.corail },      // tour-lanterne
  { o: [C.gris, C.grisF, C.gris, C.tanF], l: [C.gris, C.tanF, C.gris], p: C.gris, a: C.grisF }, // souterrains
  { o: [C.corail, C.corail, C.bordeaux], l: [C.blanc, C.creme], p: C.bois, a: C.blanc }]; // dépendances

// Ailes : a = distance depuis la tour, b = travers (-28…27)
export const WING = {
  S: { o: [CX, CZ + 24], u: [0, 1], v: [1, 0] }, N: { o: [CX - 1, CZ - 25], u: [0, -1], v: [-1, 0] },
  E: { o: [CX + 24, CZ - 1], u: [1, 0], v: [0, -1] }, W: { o: [CX - 25, CZ], u: [-1, 0], v: [0, 1] } };
export const wf = (b, k, l) => { const w = WING[k]; return new Frame(b, w.o, w.u, w.v, Y(l) + 2, 88, 28); };

function paint(l, x0, z0, x1, z1, inside, zone, floor = 1) {
  const p = PAINT[l], w = x1 - x0 + 3, d = z1 - z0 + 3, m = new Uint8Array(w * d);
  for (let k = 1; k < d - 1; k++) for (let i = 1; i < w - 1; i++) if (inside(x0 + i - 1, z0 + k - 1)) m[k * w + i] = 1;
  const near = (i, v) => { for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) if (m[i + q * w + r] === v) return true; return false; };
  for (const [t, v] of [[0, 2], [2, 3]]) { const hit = []; for (let i = 0; i < w * d; i++) if (m[i] === 1 && near(i, t)) hit.push(i); hit.forEach(i => m[i] = v); }
  for (let i = 0; i < w * d; i++) if (m[i]) { const X = x0 + (i % w) - 1, ZZ = z0 + ((i / w) | 0) - 1, j = at(X, ZZ);
    p.w[j] = m[i] === 1 ? 0 : m[i] - 1; p.f[j] = floor; p.z[j] = zone; }
}
const box = (l, x0, z0, x1, z1, zone, fl) => paint(l, x0, z0, x1, z1, () => true, zone, fl);
const disc = (l, cx, cz, r, zone) => paint(l, cx - r, cz - r, cx + r, cz + r, (x, z) => Math.hypot(x + .5 - cx, z + .5 - cz) <= r, zone);
const cells = (f, a, c, da, dc, fn) => { const [x, z, w, d] = f.rect(a, c, da, dc); for (let k = z; k < z + d; k++) for (let i = x; i < x + w; i++) fn(at(i, k), i, k); };
const part = (l, f, a, c, da, dc) => cells(f, a, c, da, dc, i => { if (PAINT[l].w[i] === 0) PAINT[l].w[i] = 3; });
export const hole = (l, f, a, c, da, dc) => cells(f, a, c, da, dc, i => PAINT[l].f[i] = 0);
export const TOWER = { N: [CX, CZ - 24 - 103], E: [CX + 24 + 103, CZ], W: [CX - 24 - 103, CZ] };
export const DIAG = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, c]) => [CX + a * 95, CZ + c * 95]);
export const SECRET = [ // galeries dérobées du niveau -1 : boîtes (x0,z0,x1,z1)
  [[139, 233, 146, 276], [139, 269, 181, 276], [129, 260, 152, 283]],
  [[234, 131, 276, 138], [269, 131, 276, 182], [260, 121, 283, 144]] ];

const openings = [];   // portes : {l, f, a, c, w, along(a|c), d, h}
export function door(l, f, a, c, da, dc, h = 18, leaf = null) { openings.push({ l, f, a, c, da, dc, h, leaf }); }

export function drawPlan(b) {
  for (const k of 'SNEW') for (let l = -1; l <= (k === 'N' ? 2 : 2); l++) { const f = wf(b, k, l), [x, z, w, d] = f.rect(-3, -28, 91, 56); box(l, x, z, x + w - 1, z + d - 1, l < 0 ? 6 : 'SNEW'.indexOf(k) + 1); }
  { const f = wf(b, 'S', -2), [x, z, w, d] = f.rect(-3, -22, 61, 44); box(-2, x, z, x + w - 1, z + d - 1, 6); }
  { const f = wf(b, 'N', -2), [x, z, w, d] = f.rect(-3, -28, 61, 56); const [x2, z2, w2, d2] = f.rect(50, -12, 128, 24); box(-2, x2, z2, x2 + w2 - 1, z2 + d2 - 1, 6, 1); box(-2, x, z, x + w - 1, z + d - 1, 6); }
  for (const k of 'NEW') for (let l = -1; l <= 4; l++) disc(l, ...TOWER[k], 17, l < 0 ? 6 : 'SNEW'.indexOf(k) + 1);
  for (const c of DIAG) disc(0, ...c, 13, 7);
  for (const [i, s] of [[0, -1], [1, 1]]) disc(0, CX + s * 20, CZ + 24 + 96, 9, 1);
  for (const g of SECRET) for (const r of g) box(-1, ...r, 6);
  for (const l of LEVELS) if (l < 6) box(l, CX - 24, CZ - 24, CX + 23, CZ + 23, l < 0 ? 6 : 5);
  disc(6, CX, CZ, 18, 5);
  const tw = new Frame(b, [CX - 24, CZ - 24], [1, 0], [0, 1], 0, 48, 48);
  for (const l of LEVELS) if (l > -2) hole(l, tw, 15, 12, 18, 24);
  // cloisons des ailes
  const rows = (l, k, cor = 1) => { const f = wf(b, k, l); if (cor) { part(l, f, 0, 5, 86, 1); part(l, f, 0, -6, 86, 1); } return f; };
  const cross = (l, f, a, side) => part(l, f, a, side > 0 ? 6 : -26, 1, 20);
  for (const [l, k] of [[-1, 'S'], [-1, 'N'], [-1, 'E'], [-1, 'W'], [0, 'N'], [0, 'W'], [1, 'N'], [2, 'S'], [2, 'N'], [2, 'E']]) {
    const f = rows(l, k); for (const s of [1, -1]) for (const a of [28, 57]) if (!(MERGE[l + k + (s > 0 ? '+' : '-')] || []).includes(a)) cross(l, f, a, s); }
  for (const l of [0, 1]) { const f = wf(b, 'S', l); part(l, f, 0, 5, 28, 1); part(l, f, 0, -6, 28, 1); part(l, f, 28, -26, 1, 52); }
  { const f = wf(b, 'S', -2); part(-2, f, 28, -20, 1, 40); }
  // grands volumes sur deux étages avec galerie périphérique
  hole(1, wf(b, 'S', 1), 35, -19, 45, 38); hole(1, wf(b, 'E', 1), 7, -19, 73, 38); hole(2, wf(b, 'W', 2), 7, -19, 73, 38);
  hole(-2, wf(b, 'N', -2), 14, -9, 164, 18);          // bassin du port
  // escaliers droits des tours d'angle
  for (const k of 'NEW') { const t = towerFrame(b, k, 2); hole(3, t, 3, 20, 24, 4); hole(4, t, 3, 6, 24, 4); }
}
export const MERGE = { '-1E+': [28], '-1S+': [28], '-1N-': [], '0W+': [28], '0W-': [57], '2S+': [28], '2N+': [28], '2E+': [28], '0N+': [], '1N-': [28], '-1W+': [57] };
export const towerFrame = (b, k, l) => { const w = WING[k]; const f = new Frame(b, w.o, w.u, w.v, Y(l) + 2, 0, 0); return new Frame(b, f.cell(88, -15), w.u, w.v, Y(l) + 2, 30, 30); };
export const roomA = i => [0, 29, 58][i];

export function drawOpenings(b) {
  // tour centrale vers les ailes
  const four = l => l === -2 ? 'SN' : l <= 2 ? 'SNEW' : l === 3 ? 'SNEW' : '';
  for (const l of LEVELS) for (const k of four(l)) door(l, wf(b, k, l), -3, -3, 5, 6, 21);
  for (const k of 'NEW') for (let l = -1; l <= 3; l++) door(l, wf(b, k, l), 83, -3, 9, 6, 21);
  for (const l of [0, 1, 2]) for (const k of 'SNEW') { }
  door(0, wf(b, 'S', 0), 85, -5, 4, 10, 24);                       // grande porte
  for (const s of [-1, 1]) door(0, wf(b, 'S', 0), 84, s > 0 ? 18 : -21, 8, 4, 18);
  door(0, wf(b, 'S', 0), 28, -3, 1, 6, 21); door(1, wf(b, 'S', 1), 28, -3, 1, 6, 21); door(-2, wf(b, 'S', -2), 28, -2, 1, 4, 18);
  // sorties latérales vers les cours
  DIAG.forEach(([x, z], i) => { const sx = x > CX ? 1 : -1; const f = new Frame(b, [x - sx * 13 + (sx > 0 ? -2 : -3), z - 2], [1, 0], [0, 1], Y(0) + 2, 1, 1); door(0, f, 0, 0, 6, 4, 18); });
  // passages dérobés
  door(-1, wf(b, 'W', -1), 38, 25, 5, 4, 18); door(-1, wf(b, 'S', -1), 38, -30, 6, 4, 18);
  door(-1, wf(b, 'N', -1), 46, -30, 6, 4, 18); door(-1, wf(b, 'E', -1), 46, 25, 5, 4, 18);
}
const windows = [];
export function drawWindows(b) {
  const glass = (k, l) => k === 'W' && l > 0 ? C.tAmbre : k === 'E' && l < 2 ? C.tBleu : C.tClair;
  for (const k of 'SNEW') for (let l = 0; l <= 2; l++) { const f = wf(b, k, l);
    for (const r of [0, 29, 58]) for (const u of [5, 19]) for (const s of [1, -1]) {
      const skipDoor = l === 0 && k !== 'S' && r === 0 && u === 19 && k !== 'E' ; 
      if (skipDoor && s > 0) { door(0, f, r + u, 25, 4, 5, 18); continue; }
      windows.push({ l, f, a: r + u, c: s > 0 ? 27 : -28, w: 4, along: 1, s, g: glass(k, l), n: 2 }); } }
  for (const k of 'NEW') for (let l = 0; l <= 4; l++) { const f = wf(b, k, l);
    windows.push({ l, f, a: 119, c: -2, w: 4, along: 0, s: 1, g: C.tClair, n: 2 });
    for (const s of [1, -1]) if (l !== 0 || 1) windows.push({ l, f, a: 101, c: s > 0 ? 16 : -17, w: 4, along: 1, s, g: C.tClair, n: 2 }); }
  for (const l of [4, 5]) for (const k of 'SNEW') { const f = wf(b, k, l); for (const c of [-16, -6, 2, 12]) windows.push({ l, f, a: -1, c, w: 4, along: 0, s: 1, g: C.tAmbre, n: 2 }); }
  { const f = wf(b, 'S', 1); for (const c of [-10, -2, 6]) windows.push({ l: 1, f, a: 87, c, w: 4, along: 0, s: 1, g: C.tRouge, n: 2 }); const f2 = wf(b, 'S', 2); for (const c of [-3, -20, 16]) windows.push({ l: 2, f: f2, a: 87, c, w: 4, along: 0, s: 1, g: C.tAmbre, n: 2 }); }
  for (const s of [-1, 1]) { const f = wf(b, 'S', 0); windows.push({ l: 0, f, a: 104, c: s > 0 ? 18 : -22, w: 4, along: 0, s: 1, g: C.tClair, n: 2 }); }
}

export function buildOpenings(b) {
  // 1. réserver le vide des portes, 2. linteaux
  for (const o of openings) { const f = o.f, y = Y(o.l) + 2, [x, z, w, d] = f.rect(o.a, o.c, o.da, o.dc); b.mark(x, y, z, w, o.h + 1, d, 2); }
  const wallAt = (l, x, z) => PAINT[l].w[at(x, z)];
  const beam = (l, f, a, c, along, len, y, col) => { const [x, z, w, d] = f.rect(a, c, along ? len : 1, along ? 1 : len); for (let k = z; k < z + d; k++) for (let i = x; i < x + w; i++) if (!wallAt(l, i, k)) return;
    b.place(SH.BOX, 'b1x' + len, x, y, z, w, 3, d, col); };
  for (const o of openings) { b.set(o.l, o.leaf === null ? K.INT : K.EXT); const t = o.da < o.dc || o.da > 6 || o.da === 5 && o.dc === 6 || (o.dc === 4 && o.da >= 5) ? 0 : 1; // sens du linteau
    const span = t ? o.da : o.dc, thick = t ? o.dc : o.da, len = span <= 4 ? 8 : span <= 6 ? 10 : 12, off = (len - span) / 2 | 0;
    const zone = Z[PAINT[o.l].z[at(...o.f.cell(o.a, o.c))]] || Z[5];
    for (let i = 0; i < thick; i++) t ? beam(o.l, o.f, o.a - off, o.c + i, 1, len, Y(o.l) + 3 + o.h, zone.a) : beam(o.l, o.f, o.a + i, o.c - off, 0, len, Y(o.l) + 3 + o.h, zone.a); }
  for (const w of windows) { const { l, f, a, c, along, s, n } = w, y = Y(l) + 9, zone = Z[PAINT[l].z[at(...f.cell(a, c))]] || Z[1]; b.set(l, K.EXT);
    const out = along ? s : 1, dirn = along ? (s > 0 ? 0 : 2) : 1, q = (i, o, da, dc) => along ? [a + i, c + o * out, da, dc] : [a + o * out, c + i, dc, da];
    const F = (i, o, da) => { const [aa, cc, d1, d2] = q(i, o, da, 1); return f.rect(aa, cc, d1, d2); };
    if (!wallAt(l, ...f.cell(...q(0, 0, 1, 1).slice(0, 2)))) continue;
    for (let j = 0; j < n; j++) { const [x, z, ww, dd] = F(0, 0, 4); if (b.place(SH.WIN, 'w4', x, y + j * 9, z, ww, 9, dd, C.blanc, f.rot(dirn))) b.ghost(SH.GLASS, 'g4', x, y + j * 9, z, ww, 9, dd, w.g, f.rot(dirn)); }
    { const [x, z, ww, dd] = F(0, -1, 4); b.mark(x, y, z, ww, 9 * n, dd, 2); }
    // appui saillant et linteau contrastés
    for (const [yy, m] of [[y - 3, 6], [y + 9 * n, 6]]) { const i = -1, r0 = F(i, 0, m), r1 = F(i, 1, m), x = Math.min(r0[0], r1[0]), z = Math.min(r0[1], r1[1]);
      const ww = Math.max(r0[0] + r0[2], r1[0] + r1[2]) - x, dd = Math.max(r0[1] + r0[3], r1[1] + r1[3]) - z;
      b.place(SH.BOX, 'p1x6', ...[r0[0], yy, r0[1], r0[2], 1, r0[3]], zone.a); b.place(SH.BOX, 'p2x6', x, yy + 1, z, ww, 1, dd, zone.a) || b.place(SH.BOX, 'p1x6', r0[0], yy + 1, r0[1], r0[2], 1, r0[3], zone.a);
      b.place(SH.BOX, 'p1x6', r0[0], yy + 2, r0[1], r0[2], 1, r0[3], zone.a); }
    { const r = F(-1, -1, 6); b.place(SH.BOX, 'b1x6', r[0], y + 9 * n, r[1], r[2], 3, r[3], zone.a); } }
}

export function buildWalls(b, l) {
  const P = PAINT[l], y0 = Y(l); if (l === 6) return;
  let x0 = W, x1 = 0, z0 = W, z1 = 0; for (let i = 0; i < W * W; i++) if (P.z[i]) { const x = i % W, z = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const w = x1 - x0 + 1, d = z1 - z0 + 1, zn = (x, z) => Z[P.z[at(x, z)]], pick = a => (x, z, y) => { const c = zn(x, z)[a]; return Array.isArray(c) ? c[(hash(x, y, z) * c.length) | 0] : c; };
  b.set(l, K.FLOOR); // dalle : deux couches croisées + couche de finition
  for (let j = 0; j < 2; j++) { b.layer('p', x0, z0, w, d, y0 + j, (x, z) => P.f[at(x, z)] && P.w[at(x, z)] !== 1, C.bois, { par: j, L: 16 });
    b.set(l, K.EXT); b.layer('p', x0, z0, w, d, y0 + j, (x, z) => P.f[at(x, z)] && P.w[at(x, z)] === 1, pick('a'), { par: j }); b.set(l, K.FLOOR); }
  for (let c = -1; c < 11; c++) { const y = c < 0 ? y0 + 2 : y0 + 3 + c * 3, t = c < 0 ? 'p' : 'b';
    b.set(l, K.EXT);
    b.layer(t, x0, z0, w, d, y, (x, z) => P.w[at(x, z)] === 1, c === 10 || c < 0 ? pick('a') : pick('o'));
    b.layer(t, x0, z0, w, d, y, (x, z) => P.w[at(x, z)] === 2, pick('l'));
    b.set(l, K.INT); b.layer(t, x0, z0, w, d, y, (x, z) => P.w[at(x, z)] === 3, c < 3 && c >= 0 ? pick('a') : pick('p')); }
}
export function release(b) { const o = b.occ; for (let i = 0; i < o.length; i++) if (o[i] === 2) o[i] = 0; }

// Toit à deux pans en pentes 45°, u = faîtage, v = travers
export function gable(b, f, a, c, L, D, y, col, ends = [1, 1], wallCol = [C.creme, C.sable], o = {}) {
  const n = D >> 1;
  for (let k = 0; k < n; k++) { const yy = y + k * 3; if (yy + 3 >= H) break;
    b.kind = K.EXT; ends.forEach((e, i) => { if (!e) return; const inn = D - 2 * k - 4; if (inn > 0) { const r = f.rect(i ? a + L - 1 : a, c + k + 2, 1, inn); b.layer('b', ...r, yy, (x, z) => !(o.oculus && k > 4 && k < 9 && Math.abs((r[2] > 1 ? x - r[0] : z - r[1]) + .5 - inn / 2) < 2), k % 6 === 5 ? C.ocre : wallCol); } });
    b.kind = K.ROOF;
    for (const s of [0, 1]) { const cc = s ? c + D - 2 - k : c + k;
      if (k === n - 1) { if (!s) for (let i = 0; i < L; i += 2) { const r = f.rect(a + i, c + n - 1, 2, 2); b.place(SH.RIDGE, 'rg2x2', r[0], yy, r[1], r[2], 3, r[3], o.ridge ?? C.ocre, f.rot(0)); } continue; }
      for (let i = 0; i < L;) { let m = Math.min(4, L - i, ((k & 1) && i === 0) ? 2 : 4); const put = q => { const r = f.rect(a + i, cc, q, 2); if (!b.free(r[0], yy, r[1], r[2], 3, r[3])) return false; b.place(SH.SLOPE, 's2x' + q, r[0], yy, r[1], r[2], 3, r[3], Array.isArray(col) ? col[(hash(r[0], yy, r[1]) * col.length) | 0] : col, f.rot(s ? 0 : 2)); return true; };
        while (m > 0 && !put(m)) m--; i += m || 1; } } }
}
export const ring = (cx, cz, r0, r1) => (x, z) => { const d = Math.hypot(x + .5 - cx, z + .5 - cz); return d <= r1 && d > r0; };
// Toit conique : anneaux rentrants, arêtes adoucies par des pentes
export function coneRoof(b, cx, cz, r, y, steep, col, tip = C.or) {
  b.kind = K.ROOF; let yy = y; const at0 = (x, z, q) => Math.hypot(x + .5 - cx, z + .5 - cz) <= q;
  b.layer('p', cx - r - 1, cz - r - 1, 2 * r + 2, 2 * r + 2, yy, (x, z) => at0(x, z, r + .2), C.ocre, { par: 0 }); b.layer('p', cx - r - 1, cz - r - 1, 2 * r + 2, 2 * r + 2, yy + 1, (x, z) => at0(x, z, r + .2), C.ocre, { par: 1 }); yy += 2;
  for (let q = r; q >= 1; q--) { for (let j = 0; j < steep; j++, yy += 3) b.layer('b', cx - q, cz - q, 2 * q, 2 * q, yy, ring(cx, cz, q - 2.6, q), col);
    if (q > 1) for (let z = cz - q; z < cz + q; z++) for (let x = cx - q; x < cx + q; x++) if (at0(x, z, q) && !at0(x, z, q - 1)) { const dx = x + .5 - cx, dz = z + .5 - cz, rot = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 0 : 2; b.place(SH.SLOPE, 'ch1x1', x, yy, z, 1, 2, 1, Array.isArray(col) ? col[0] : col, rot); } }
  b.place(SH.CYL, 'r2', cx - 1, yy, cz - 1, 2, 3, 2, tip); b.place(SH.CONE, 'c2', cx - 1, yy + 3, cz - 1, 2, 6, 2, tip);
  return yy + 9;
}
export function crenel(b, mask, x0, z0, w, d, y, col) {
  b.layer('b', x0, z0, w, d, y, mask, col); b.layer('b', x0, z0, w, d, y + 3, (x, z) => mask(x, z) && ((x + z) % 6 + 6) % 6 < 4 && (((x - z) % 6 + 6) % 6 < 4), col, { maxW: 1 });
}
export function stairs(b) {
  const f = new Frame(b, [CX - 24, CZ - 24], [1, 0], [0, 1], 0, 48, 48);
  for (const l of LEVELS) { const y = Y(l) + 3; b.set(l, K.FURN); const L = (a, c, da, dc, yy, col, par) => { const r = f.rect(a, c, da, dc); b.layer('p', ...r, yy, null, col, { par }); };
    if (l < 6) {
      for (let j = 0; j < 12; j++) { const r = f.rect(23, 12, 2, 19); b.layer('b', ...r, Y(l) + j * 3, (x, z) => l > -2 || j > 0, [C.creme, C.sable], { par: j & 1 }); }
      for (let k = 0; k < 9; k++) for (let j = 0; j < 2; j++) { const z0 = 35 - 2 * k - 3; L(15, Math.max(z0, 18), 8, 35 - 2 * k - Math.max(z0, 18) + 1, y + 2 * k + j, j ? C.corail : C.bois, j);
        const v0 = 18 + 2 * k; if (k < 8) L(25, v0, 8, Math.min(4, 36 - v0), y + 18 + 2 * k + j, j ? C.corail : C.bois, j); else if (!j) L(25, v0, 8, 2, y + 34, C.corail, 0), L(25, v0, 8, 2, y + 35, C.corail, 1); }
      for (let j = 0; j < 2; j++) L(15, 12, 18, 6, y + 16 + j, j ? C.corail : C.bois, j);
    }
    if (l > -2) { const g = new Frame(b, [CX - 24, CZ - 24], [1, 0], [0, 1], Y(l) + 2, 48, 48); b.where = 'garde-corps'; for (let i = 0; i < 6; i++) { g.fence(14, 12 + i * 4, 0, 0, C.or); g.fence(33, 12 + i * 4, 0, 0, C.or); } for (let i = 0; i < 4; i++) g.fence(16 + i * 4, 11, 0, 1, C.or); b.where = ''; }
  }
  // escaliers droits des tours d'angle
  for (const k of 'NEW') for (const [l, c] of [[2, 20], [3, 6]]) { const t = towerFrame(b, k, l); b.set(l, K.FURN);
    for (let i = 0; i < 12; i++) { const r = t.rect(3 + i * 2, c, i < 11 ? 3 : 2, 4); if (i < 11 || 1) b.layer('b', ...r, Y(l) + 3 + i * 3, null, i & 1 ? C.brunC : C.bois, { par: 0 }); }
    const u = towerFrame(b, k, l + 1); b.set(l + 1, K.FURN); for (let i = 0; i < 6; i++) { u.fence(3 + i * 4, c === 20 ? 19 : 10, 0, 1, C.or); } }
}
