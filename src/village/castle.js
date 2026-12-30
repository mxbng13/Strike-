// Le château : remparts à mâchicoulis, tours rondes, châtelet, logis gothique et donjon.
import * as W from './world.js';
import { WOOD, IRON, GLASS, GOLD } from './kit.js';
import { arch, ring, win, gothic, door, roof, gable, dormer, chimney, house, barrel, crate } from './house.js';

const ST = 'castle', DARK = 'castle:#cfc8bb', TRIM = 'castle:#f2ece0', SL = 'slate:#cfdcf2', PI = Math.PI;
const slit = (k, x, y, z, a, h = 1.1) => k.at(x, y, z, a, () => { k.box(TRIM, .42, h + .3, .1, 0, -.15, .02); k.box('#14161a', .13, h, .06, 0, 0, .06); k.box('#14161a', .36, .13, .06, 0, h * .5, .06); });

/** Toit en poivrière, évasé à la base, avec épi de faîtage. */
export function spire(k, c, r, h, x, y, z, n = 32) {
  k.cyl(c, r * .86, r * 1.16, h * .16, x, y, z, n); k.cyl(c, .02, r * .86, h * .84, x, y + h * .16, z, n); k.cyl('plank:#6b6058', r * 1.14, r * .9, .14, x, y - .14, z, n);
  k.cyl(GOLD, .03, .06, .9, x, y + h - .15, z, 8); k.ball(GOLD, .15, x, y + h + .2, z);
}
/** Couronne de mâchicoulis et créneaux ; renvoie la hauteur du chemin de ronde. */
function crown(k, x, z, r, y) {
  const R = r + .42, n = Math.round(R * 6.283 / .62), m = Math.round(R * 6.283 / 1.35);
  k.cyl(TRIM, r + .06, r + .06, .18, x, y - 1.15, z, 36);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283, S = Math.sin(a), C = Math.cos(a); for (const [d, h] of [[.16, -.95], [.32, -.62], [.44, -.3]]) k.box(TRIM, .24, .34, d, x + S * (r + d / 2 - .04), y + h, z + C * (r + d / 2 - .04), { y: a }); }
  k.cyl(ST, R, R, .95, x, y, z, 36); k.cyl(TRIM, R + .05, R + .05, .14, x, y + .1, z, 36);
  for (let i = 0; i < m; i++) { const a = i / m * 6.283, S = Math.sin(a), C = Math.cos(a), w = R * 6.283 / m * .58; k.box(ST, w, .85, .34, x + S * (R - .17), y + .9, z + C * (R - .17), { y: a }); k.box(TRIM, w + .12, .13, .46, x + S * (R - .17), y + 1.75, z + C * (R - .17), { y: a }); }
  return y + .95;
}
/** Tour ronde : talus, cordons, archères, mâchicoulis et poivrière. */
export function tower(k, g, x, z, r, h, o = {}) {
  const { roofH = r * 2.6, y = 0, lit = true } = o;
  k.cyl(DARK, r, r * 1.28, 2.2, x, y - .7, z, 36); k.cyl(ST, r, r, h, x, y, z, 36); k.cyl(TRIM, r + .07, r + .07, .16, x, y + 1.5, z, 36); if (h > 9) k.cyl(TRIM, r + .07, r + .07, .16, x, y + h * .55, z, 36);
  const wall = crown(k, x, z, r, y + h);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, S = Math.sin(a), C = Math.cos(a); slit(k, x + S * r * .985, y + h * .28, z + C * r * .985, a); if (lit) gothic(k, g, x + S * r * .97, y + h * .66, z + C * r * .97, a, .5, 1.2); }
  const R = r * .84; k.cyl(ST, R, R, 1.9, x, wall - .1, z, 32);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.at(x + Math.sin(a) * R * .97, wall + .75, z + Math.cos(a) * R * .97, a, () => { k.box(TRIM, .5, .75, .1, 0, -.06, .02); g.stack = k.stack; g.base = k.base; g.box(GLASS, .3, .55, .04, 0, .02, .06); }); }
  spire(k, SL, R * 1.12, roofH, x, wall + 1.8, z);
  if (r > 2) for (const a of [0, PI / 2, PI, -PI / 2]) k.at(x + Math.sin(a) * R * .72, wall + 1.8 + roofH * .3, z + Math.cos(a) * R * .72, a, () => { k.box(TRIM, .55, .75, .8, 0, 0, -.1); k.box('#14161a', .3, .45, .04, 0, .15, .31); for (const e of [1, -1]) k.face(SL, [[e * .36, .68, .42], [e * .36, .68, -.9], [0, 1.4, -.9], [0, 1.4, .42]], [e, 1, 0]); k.face(TRIM, [[-.3, .74, .3], [.3, .74, .3], [0, 1.33, .3]], [0, 0, 1]); k.box('#4b525c', .07, .07, 1.34, 0, 1.36, -.24); });
  return wall + 1.8 + roofH;
}
/** Courtine entre deux points (axe x ou z), extérieur du côté `out` (+1 : droite du segment). */
export function rampart(k, x0, z0, x1, z1, h, t = 1.7) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0);
  k.at((x0 + x1) / 2, 0, (z0 + z1) / 2, a, () => {
    k.box(ST, L, h, t, 0, 0, 0); k.box('cobble', L, .1, t + .5, 0, h, 0);
    for (const s of [1, -1]) {
      k.face(DARK, [[-L / 2, -.8, s * (t / 2 + .7)], [L / 2, -.8, s * (t / 2 + .7)], [L / 2, 1.7, s * (t / 2 + .01)], [-L / 2, 1.7, s * (t / 2 + .01)]], [0, .2, s]);
      k.box(TRIM, L, .16, .1, 0, 1.68, s * t / 2);
      for (let i = 0, n = Math.round(L / .62); i < n; i++) { const X = -L / 2 + (i + .5) * L / n; k.box(TRIM, .24, .34, .3, X, h - .72, s * (t / 2 + .1)); k.box(TRIM, .24, .34, .46, X, h - .38, s * (t / 2 + .18)); }
      const Z = s * (t / 2 + .27); k.box(ST, L, .9, .34, 0, h - .06, Z);
      const m = Math.round(L / 1.35); for (let i = 0; i < m; i++) { const X = -L / 2 + (i + .5) * L / m; k.box(ST, L / m * .6, .85, .34, X, h + .84, Z); k.box(TRIM, L / m * .6 + .12, .12, .46, X, h + 1.68, Z); if (i % 2) k.box('#14161a', .1, .5, .36, X, h + 1, Z); }
      for (let i = 1, n = Math.round(L / 4.2); i < n; i++) slit(k, -L / 2 + i * L / n, 2.5, s * t / 2, s > 0 ? 0 : PI);
    }
  });
}

export function buildCastle(k, g, flags) {
  const C = W.CASTLE, q = C.half, cz = C.z, flag = (x, y, z) => flags.push([x, C.y + y, cz + z]);
  k.at(C.x, C.y, cz, 0, () => {
    const wh = 6;
    rampart(k, -q, -q, q, -q, wh); rampart(k, -q, -q, -q, q, wh); rampart(k, q, -q, q, q, wh); rampart(k, -q, q, -3.4, q, wh); rampart(k, 3.4, q, q, q, wh);
    for (const [x, z] of [[-q, -q], [q, -q], [-q, q], [q, q]]) flag(x, tower(k, g, x, z, 2.6, 10), z);
    // tours intermédiaires
    for (const x of [-q, q]) tower(k, g, x, 0, 1.5, 7.6, { roofH: 4.2, lit: false });
    // châtelet d'entrée
    for (const s of [1, -1]) flag(s * 3.7, tower(k, g, s * 3.7, q + .5, 1.8, 10.5, { roofH: 5.4 }), q + .5);
    const ar = arch(3.5, 4.3); k.extrude(ST, [[-2.4, 0], ar[0], ...ar.slice(2).reverse(), ar[1], [2.4, 0], [2.4, 8.2], [-2.4, 8.2]], [], 3, 0, 0, q - 1.4); k.extrude(TRIM, ring(3.5, 4.3, .32), [], .22, 0, 0, q + 1.6); k.extrude(TRIM, ring(3.5, 4.3, .32), [], .2, 0, 0, q - 1.56);
    for (let i = 0; i < 6; i++) k.box(TRIM, .24, .5, .5, -1.7 + i * .68, 7.3, q + 1.75); k.box(ST, 4.2, .9, .4, 0, 7.8, q + 1.85); for (let i = 0; i < 3; i++) { k.box(ST, .8, .85, .4, -1.35 + i * 1.35, 8.7, q + 1.85); k.box(TRIM, .92, .12, .5, -1.35 + i * 1.35, 9.55, q + 1.85); }
    k.box(ST, 3.6, 2.2, 2.4, 0, 8.2, q - .1); k.at(0, 0, q - .1, 0, () => { roof(k, SL, 3.6, 2.4, 10.4, 2.6, { ov: .3, side: .1, hip: .3 }); }); for (const x of [-.9, .9]) win(k, g, x, 8.9, q + 1.1, 0, .5, .8, { stone: 1 });
    for (let i = 0; i < 7; i++) k.box(IRON, .09, 1.7, .09, -1.5 + i * .5, 2.9, q + 1.2); for (const y of [3.1, 3.6, 4.1]) k.box(IRON, 3.3, .08, .1, 0, y, q + 1.2);     // herse relevée
    k.box('#24478c', 1.3, 2, .06, 0, 5, q + 1.64); k.box(GOLD, .5, .5, .05, 0, 5.8, q + 1.68, { z: .785 }); k.box(GOLD, 1.3, .1, .07, 0, 4.95, q + 1.64);
    k.box('plank', 3.3, .16, 3.4, 0, -.04, q + 3.5); for (const s of [1, -1]) { k.box(WOOD, .2, .22, 3.4, s * 1.65, -.02, q + 3.5); k.box(IRON, .07, 5.1, .07, s * 1.6, 2.35 - 2.55 + .05, q + 3.4, { x: -.78 }); if (!globalThis.PORTE_FERMEE) k.at(s * 1.72, 0, q + 1.5, s * -1.1, () => { k.box('plank:#b89a80', 1.6, 3.4, .12, s * .8, 0, 0); for (const y of [.6, 1.7, 2.8]) k.box(IRON, 1.5, .1, .16, s * .8, y, 0); }); }

    // ---- logis ----
    k.at(0, 0, -5, 0, () => {
      const w = 12, d = 9, h = 9.6, F = d / 2;
      k.box(DARK, w + .7, 1.9, d + .7, 0, -.8, 0); k.box(ST, w, h, d, 0, 0, 0); for (const y of [1.05, 4.9, h - .3]) k.box(TRIM, w + .26, .22, d + .26, 0, y, 0);
      for (let i = 0; i < 22; i++) for (const s of [1, -1]) k.box(TRIM, .22, .34, .3, -w / 2 + .3 + i * (w - .6) / 21, h - .62, s * (F + .1));
      // balustrade du toit
      for (const s of [1, -1]) { k.box(TRIM, w + .5, .14, .2, 0, h + .75, s * (F + .12)); for (let i = 0; i < 30; i++) k.box(TRIM, .12, .7, .14, -w / 2 + i * w / 29, h + .05, s * (F + .12)); }
      roof(k, SL, w - .2, d - .3, h, 6.4, { ov: .05, side: 0, hip: .72 }); gable(k, ST, w - .3, d - .3, h, 6.4, .72);
      for (const s of [1, -1]) for (let i = 0; i < 9; i++) k.box(GOLD, .05, .4, .05, -2 + i * .5, h + 6.5, 0);
      // contreforts et baies gothiques
      for (const s of [1, -1]) for (const x of s > 0 ? [-4.55, -1.95, 1.95, 4.55] : [-3.5, 3.5]) { k.box(ST, .6, 7.2, .7, x, 0, s * (F + .2)); k.box(TRIM, .7, .2, .85, x, 7.1, s * (F + .2)); k.face(SL, [[x - .35, 7.3, s * (F + .62)], [x + .35, 7.3, s * (F + .62)], [x + .35, 7.9, s * F], [x - .35, 7.9, s * F]], [0, 1, s]); k.box(DARK, .8, 1.6, .95, x, -.4, s * (F + .2)); }
      for (const s of [1, -1]) { gothic(k, g, s * 3.25, 5.6, F, 0, 1.15, 2.9); gothic(k, g, s * 3.25, 1.7, F, 0, .85, 2.1); k.box('#24478c', .8, 2.5, .05, s * 1.35, 5.2, F + .1); k.box(GOLD, .8, .12, .07, s * 1.35, 5.2, F + .1); k.box(GOLD, .34, .34, .06, s * 1.35, 6.5, F + .11, { z: .785 }); k.box(WOOD, 1, .1, .12, s * 1.35, 7.7, F + .12); }
      gothic(k, g, 0, 5.5, F, 0, 1.35, 3.2);
      for (const z of [-2.2, 1.6]) for (const s of [1, -1]) { gothic(k, g, s * w / 2, 5.6, z, s * PI / 2, 1, 2.6); gothic(k, g, s * w / 2, 1.8, z, s * PI / 2, .7, 1.8); }
      // lucarnes gothiques
      for (const x of [-3.25, 0, 3.25]) k.at(x, h, F - .3, 0, () => { k.box(ST, 1.5, 2.2, 1.9, 0, 0, -.8); gothic(k, g, 0, .45, .16, 0, .7, 1.4); k.at(0, 0, -.8, PI / 2, () => { gable(k, ST, 1.9, 1.5, 2.2, 1.5); roof(k, SL, 1.9, 1.5, 2.2, 1.5, { ov: .12, side: .12 }); }); for (const e of [1, -1]) { k.box(TRIM, .22, 2.8, .22, e * .78, 0, .2); k.cyl(TRIM, .01, .2, .8, e * .78, 2.8, .2, 4); } });
      for (const x of [-4.9, 4.9]) chimney(k, x, -2.4, h, h + 7.2, 1);
      door(k, 0, .52, F + .04, 0, 1.9, 3.1, '#c09a78'); for (let i = 0; i < 4; i++) k.box(TRIM, 5 - i * .55, .18, 2.4 - i * .5, 0, i * .17 - .1, F + 1 - i * .22);
      for (const [x, z] of [[-6, -F], [6, -F], [-6, F], [6, F]]) tower(k, g, x, z, 1.3, 11.6, { roofH: 4.8 });
    });
    // donjon
    flag(0, tower(k, g, 0, -10.4, 2.8, 20.5, { roofH: 7.6 }), -10.4);

    // ---- cour ----
    k.at(-10.5, 0, 5, PI / 2, () => { k.box('rubble', 8, 2.6, .5, 0, 0, -1.2); for (let i = 0; i < 5; i++) { k.box(WOOD, .22, 2.4, .22, -3.9 + i * 1.95, 0, 1.5); for (const s of [1, -1]) k.box(WOOD, .1, .8, .1, -3.9 + i * 1.95 + s * .28, 1.75, 1.5, { z: s * -.75 }); if (i < 4) k.box('plank', 1.7, 1, .08, -2.92 + i * 1.95, 0, 1.45); } k.box(WOOD, 8.2, .22, .24, 0, 2.4, 1.5); k.box('plank:#4a3f36', 7.8, 2.4, .1, 0, 0, -.9); roof(k, 'tile', 8, 3, 2.6, 1.8, .4); gable(k, 'plank', 7.9, 3, 2.6, 1.8); });
    k.at(10.5, 0, 5, -PI / 2, () => house(k, g, { w: 8, d: 3, h: 2.6, style: 'slate', hip: 0 }));
    well(k, -5, 7.5);
    for (const x of [4.5, 6.6]) { k.box(WOOD, .16, 1.7, .16, x, 0, 9); k.box(WOOD, 1.1, .14, .14, x, 1.15, 9); k.ball('thatch', .38, x, 1.05, 9, 1.3); k.ball('thatch', .24, x, 1.75, 9); }
    crate(k, -7.6, 10.5); crate(k, -7.5, 11.5, .7); barrel(k, -6.6, 11.4);
    for (const s of [1, -1]) { k.cyl(TRIM, .85, .7, .7, s * 4.6, 0, 1.2, 16); k.cyl(TRIM, .92, .92, .12, s * 4.6, .65, 1.2, 16); }
  });
  const { rect, circle } = W;
  for (const [x, z, w, d] of [[0, -q, 2 * q, 2.4], [-q, 0, 2.4, 2 * q], [q, 0, 2.4, 2 * q], [-8.2, q, 11.6, 2.4], [8.2, q, 11.6, 2.4], [0, -5, 13, 10.4], [-10.6, 5, 3.6, 8.4], [10.6, 5, 3.8, 8.4]]) rect(x, cz + z, w, d);
  for (const x of [-q, q]) for (const z of [-q, q]) circle(x, cz + z, 3.2);
  for (const s of [1, -1]) { circle(s * 3.7, cz + q + .5, 1.95); circle(s * 6, cz - .5, 1.6); circle(s * 4.6, cz + 1.2, .9); circle(s * q, cz, 1.8); }
  circle(-5, cz + 7.5, 1); circle(4.5, cz + 9, .4); circle(6.6, cz + 9, .4); circle(-7.2, cz + 11, .9); circle(0, cz - 10.4, 3);
}
export function well(k, x, z) { k.at(x, 0, z, 0, () => { k.cyl('rubble', .95, 1, .85, 0, 0, 0, 20); k.cyl(TRIM, 1.05, 1.05, .14, 0, .85, 0, 20); k.cyl('#12202a', .72, .72, .02, 0, .985, 0, 16); for (const s of [1, -1]) k.box(WOOD, .16, 2.3, .16, s * .9, 0, 0); k.cyl(WOOD, .1, .1, 1.8, 0, 1.0, 0, 10, { z: PI / 2 }); k.box('#b59a6a', .03, .7, .03, 0, 1.2, 0); roof(k, 'tile', 1.9, 1.6, 2.2, .85, .25); gable(k, 'plank', 1.9, 1.6, 2.2, .85); }); }
