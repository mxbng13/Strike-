// Maisons : colombages, pierre, chaume ; toits, portes, fenêtres, lucarnes, cheminées.
import * as THREE from 'three';
import { rnd, pick } from './world.js';
import { WOOD, IRON, GLASS, FIRE, DETAIL } from './kit.js';

export const arch = (w, h, x = 0, y = 0, pointed = false, n = 7) => {      // contour d'une ouverture en arc, base en y
  const r = w / 2, o = [[x - r, y], [x + r, y]];
  if (pointed) { const s = y + h - w * .866, A = Math.PI / 3; for (let i = 0; i <= n; i++) o.push([x - r + w * Math.cos(i / n * A), s + w * Math.sin(i / n * A)]); for (let i = n - 1; i >= 0; i--) o.push([x + r - w * Math.cos(i / n * A), s + w * Math.sin(i / n * A)]); }
  else for (let i = 0; i <= 2 * n; i++) { const a = i / (2 * n) * Math.PI; o.push([x + r * Math.cos(a), y + h - r + r * Math.sin(a)]); }
  return o;
};
/** Encadrement d'une ouverture en arc posée au sol : contour ouvert en bas. */
export const ring = (w, h, t) => { const i = arch(w, h), o = arch(w + 2 * t, h + t); return [o[0], ...o.slice(2).reverse(), o[1], i[1], ...i.slice(2), i[0]]; };
const inG = (k, g, fn) => { g.stack = k.stack; g.base = k.base; fn(); };

/** Fenêtre à petits carreaux, avec appui, volets et jardinière. */
export function win(k, g, x, y, z, ry, w = .8, h = 1, o = {}) {
  k.at(x, y, z, ry, () => {
    const f = o.stone ? 'castle:#d8d2c6' : WOOD, t = o.stone ? .16 : .1;
    inG(k, g, () => g.box(GLASS, w, h, .04, 0, 0, .02));
    for (const s of [1, -1]) k.box(f, t, h + t, .16, s * (w / 2 + t / 2), -t / 2, .04);
    k.box(f, w + 2 * t + .06, t * 1.2, .18, 0, h, .04); k.box(f, w + 2 * t + .14, t, .26, 0, -t, .08);
    k.box(WOOD, .045, h, .07, 0, 0, .04); for (let i = 1; i < 3; i++) k.box(WOOD, w, .04, .06, 0, h * i / 3, .04);
    if (o.shutter) for (const s of [1, -1]) { k.box('plank:' + o.shutter, w * .52, h + .06, .05, s * (w * .78 + t), -.03, .05); for (const yy of [.15, .78]) k.box(IRON, w * .44, .04, .02, s * (w * .78 + t), h * yy, .085); }
    if (o.flowers) { k.box('plank', w + .1, .2, .22, 0, -.28, .24); for (let i = 0; i < 6; i++) { k.ball('#4c7434', .12, -w / 2 + .05 + i * w / 5.5, -.04, .26, .8); k.ball(o.flowers, .065, -w / 2 + .08 + i * w / 5.5, .07, .31, 1); } }
  });
}
/** Fenêtre gothique en pierre. */
export function gothic(k, g, x, y, z, ry, w, h, c = 'castle:#e6e0d4') {
  k.at(x, y, z, ry, () => {
    k.extrude(c, arch(w + .44, h + .36, 0, -.14, true), [arch(w, h, 0, 0, true)], .2);
    inG(k, g, () => g.extrude(GLASS, arch(w, h, 0, 0, true), [], .03));
    k.box(c, .09, h * .97, .12, 0, 0, .06); k.box(c, w, .08, .1, 0, h * .55, .06); k.box(c, w + .6, .14, .34, 0, -.2, .12);
    if (w > .8) for (const s of [1, -1]) k.box(c, .06, w * .5, .1, s * w * .2, h * .62, .06, { z: s * .55 });
  });
}
/** Porte en planches sous un arc de pierre ou un cadre de bois. */
export function door(k, x, y, z, ry, w, h, tint = '#a58a70', stone = true) {
  k.at(x, y, z, ry, () => {
    if (stone) { k.extrude('castle:#ddd6c8', ring(w, h, .25), [], .2); k.extrude('plank:' + tint, arch(w, h), [], .06); }
    else { k.box('plank:' + tint, w, h, .08, 0, 0, .04); for (const s of [1, -1]) k.box(WOOD, .16, h + .1, .18, s * (w / 2 + .08), 0, .06); k.box(WOOD, w + .5, .2, .2, 0, h, .06); }
    const n = Math.round(w / .24); for (let i = 1; i < n; i++) k.box('#1f1712', .02, h * .8, .02, -w / 2 + i * w / n, 0, .075);
    for (const yy of [.2, .68]) k.box(IRON, w * .86, .08, .04, 0, h * yy, .09);
    k.ball('#8c7a4a', .06, w * .34, h * .45, .13); k.box('rubble', w + .7, .2, .7, 0, -.14, .4);
  });
}

/** Toit complet (faîtage selon x) : coyau en bas de pente, croupes, rives, égout et faîtières. Renvoie la hauteur du faîte. */
export function roof(k, c, w, d, y, rh, o = {}) {
  const { ov = .45, side = .3, hip = 0, ridge = '#c9a08c' } = typeof o === 'number' ? { ov: o } : o, X = w / 2 + side, D = d / 2, T = c.startsWith('thatch') ? .34 : .13;
  const zb = D * .8, yb = rh * .2, ze = D + ov, ye = -ov * .62, zh = zb * (1 - (1 - hip)) , yh = hip ? yb + (rh - yb) * (1 - zh / zb) : rh, xr = hip ? X - Math.min(X * .8, (rh - yh) * .75) : X, Y = (v) => y + v + T;
  for (const s of [1, -1]) {
    const top = hip ? [[-X, Y(yb), s * zb], [X, Y(yb), s * zb], [X, Y(yh), s * zh], [xr, Y(rh), 0], [-xr, Y(rh), 0], [-X, Y(yh), s * zh]] : [[-X, Y(yb), s * zb], [X, Y(yb), s * zb], [X, Y(rh), 0], [-X, Y(rh), 0]];
    k.face(c, top, [0, 1, s]); k.face(c, [[-X, Y(ye), s * ze], [X, Y(ye), s * ze], [X, Y(yb), s * zb], [-X, Y(yb), s * zb]], [0, 1, s]);
    k.face('plank:#6b6058', [[-X, Y(ye) - T, s * ze], [X, Y(ye) - T, s * ze], [X, Y(yb) - T, s * zb], [-X, Y(yb) - T, s * zb]], [0, -1, s * .1]);
    k.face(T > .2 ? c : WOOD, [[-X, Y(ye) - T, s * ze], [X, Y(ye) - T, s * ze], [X, Y(ye), s * ze], [-X, Y(ye), s * ze]], [0, 0, s]);
    if (T < .2) for (let i = 0, n = Math.round(w / .55); i <= n; i++) k.box(WOOD, .1, .12, ov + .25, -w / 2 + i * w / n, y + ye * .55 - .1, s * (D + ov / 2 - .1), { x: s * .5 });
    if (hip) { k.face(c, [[s * X, Y(yh), zh], [s * X, Y(yh), -zh], [s * xr, Y(rh), 0]], [s, 1, 0]); k.face(T > .2 ? c : WOOD, [[s * X, Y(yh), zh], [s * X, Y(yh), -zh], [s * X, Y(yh) - T, -zh], [s * X, Y(yh) - T, zh]], [s, 0, 0]); }
    for (const e of [1, -1]) {                       // rives : planches le long du pignon
      const b = T > .2 ? c : WOOD, u = (z0, y0, z1, y1) => { k.face(b, [[e * X, Y(y0), s * z0], [e * X, Y(y1), s * z1], [e * X, Y(y1) - T - .12, s * z1], [e * X, Y(y0) - T - .12, s * z0]], [e, 0, 0]); k.face('plank:#6b6058', [[e * X, Y(y0) - T, s * z0], [e * X, Y(y1) - T, s * z1], [e * (w / 2), Y(y1) - T, s * z1], [e * (w / 2), Y(y0) - T, s * z0]], [0, -1, 0]); };
      u(ze, ye, zb, yb); u(zb, yb, zh, yh);
    }
  }
  // rangs de tuiles (ou couches de chaume) légèrement relevés et irréguliers
  if (DETAIL) for (const s of [1, -1]) {
    const Lp = Math.hypot(zb - zh * 0, rh - yb), st = T > .2 ? .62 : .3, m = Math.max(2, Math.round(Lp / st)), e = T > .2 ? .075 : .04, nz = (rh - yb) / Lp, ny = zb / Lp;
    for (let i = 0; i < m; i++) { const t0 = i / m, t1 = Math.min(1, (i + 1.12) / m), z0 = zb * (1 - t0), y0 = yb + (rh - yb) * t0, z1 = zb * (1 - t1), y1 = yb + (rh - yb) * t1; if (hip && z0 < zh) break; const lim = (z) => hip && z < zh ? xr + (X - xr) * z / zh : X, q = Math.max(3, Math.round(2 * X / (T > .2 ? .9 : .62)));
      for (let j = 0; j < q; j++) { const H1 = Math.abs(Math.sin(i * 12.9 + j * 78.2 + s * 3 + w * 5) * 43758.5) % 1, h0 = e * (.7 + .65 * H1), dz = -.02 + .05 * (H1 * 7.3 % 1), a = -1 + 2 * j / q, b = -1 + 2 * (j + 1) / q, x0 = a * lim(z0), x1 = b * lim(z0), u0 = a * lim(z1), u1 = b * lim(z1), zz = z0 + dz, yy = y0 - dz * (rh - yb) / zb, A = [x0, Y(yy) + h0 * ny, s * (zz + h0 * nz)], B = [x1, Y(yy) + h0 * ny, s * (zz + h0 * nz)]; k.face(c, [A, B, [u1, Y(y1) + .006, s * z1], [u0, Y(y1) + .006, s * z1]], [0, 1, s]); k.face(c, [A, B, [x1, Y(yy) - .01, s * zz], [x0, Y(yy) - .01, s * zz]], [0, -.2, s]); for (const [P, xx, uu, o] of [[A, x0, u0, -1], [B, x1, u1, 1]]) k.face(c, [P, [xx, Y(yy) - .01, s * zz], [uu, Y(y1) + .006, s * z1]], [o, 0, 0]); } }
  }
  const n = Math.max(2, Math.round(2 * xr / .42)); if (T > .2) k.cyl(c, .26, .26, 2 * xr, 0, Y(rh) - xr - .04, 0, 10, { z: Math.PI / 2 });
  else for (let i = 0; i < n; i++) k.cyl(c.startsWith('slate') ? '#565d66' : ridge, .13, .15, 2 * xr / n + .05, -xr + (i + .5) * 2 * xr / n, Y(rh) - (xr / n) - .03, 0, 8, { z: Math.PI / 2 });
  return y + rh;
}
/** Pignon plein sous le toit (même profil que roof). */
export function gable(k, c, w, d, y, rh, hip = 0) {
  const D = d / 2, zb = D * .8, yb = rh * .2, zh = hip ? zb * hip : 0, yh = hip ? yb + (rh - yb) * (1 - hip) : rh;
  for (const e of [1, -1]) k.face(c, [[e * w / 2, y, D], [e * w / 2, y + yb, zb], [e * w / 2, y + yh, zh], ...(hip ? [[e * w / 2, y + yh, -zh]] : []), [e * w / 2, y + yb, -zb], [e * w / 2, y, -D]], [e, 0, 0]);
}

/** Pan de colombage : poteaux, sablières, croix et décharges ; `open` = travées avec fenêtre. */
function timber(k, g, w, h, n, open, o) {
  const b = w / n, q = .17, z = .03;
  for (let i = 0; i <= n; i++) k.box(WOOD, i % n ? q : q * 1.35, h, .13, -w / 2 + i * b, 0, z);
  for (const y of [0, h - q]) k.box(WOOD, w + .1, q, .15, 0, y, z);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + .5) * b, wy = h * .36, wh = Math.min(1.15, h * .46);
    if (open.includes(i)) { k.box(WOOD, b, q * .8, .12, x, wy - .24, z); win(k, g, x, wy, .02, 0, Math.min(.85, b - .42), wh, o); continue; }
    if (o.doorBay === i) continue;
    const m = h * .5, L = (a, c) => Math.hypot(a, c); k.box(WOOD, b, q * .8, .12, x, m - .06, z);
    const slash = (y0, y1, s) => { const H = y1 - y0; k.box(WOOD, q * .75, L(b, H) - q, .1, x, (y0 + y1) / 2 - (L(b, H) - q) / 2, z, { z: s * Math.atan2(b, H) }); };
    if (i === 0) slash(q, m, 1); else if (i === n - 1) slash(q, m, -1); else { slash(q, m, 1); slash(q, m, -1); }
    if (i === 0 || i === n - 1) slash(m, h - q, i ? -1 : 1);
  }
}
const bays = (w) => { const n = Math.max(3, Math.round(w / 1.15)); return n % 2 ? n : n + 1; };
export function chimney(k, x, z, y0, y1, s = .75) {
  k.box('rubble', s, y1 - y0, s, x, y0, z); k.box('castle', s + .2, .16, s + .2, x, y1 - .12, z); k.box('rubble', s - .1, .2, s - .1, x, y1, z);
  for (const e of [1, -1]) k.cyl('#a4583c', .1, .13, .4, x + e * s * .22, y1 + .15, z, 10);
}
/** Lucarne à deux pans posée sur la pente avant (s = 1) ou arrière. */
export function dormer(k, g, x, y, z, s, c, wall, w = 1.3, h = 1.25, dep = 2) {
  k.at(x, y, z, s > 0 ? 0 : Math.PI, () => {
    k.box(wall, w, h, dep, 0, 0, -dep / 2); win(k, g, 0, .22, .02, 0, w * .5, h * .62); for (const e of [1, -1]) k.box(WOOD, .13, h, .12, e * (w / 2 - .05), 0, .02);
    k.at(0, 0, -dep / 2, Math.PI / 2, () => { gable(k, wall, dep, w, h, w * .62); roof(k, c, dep, w, h, w * .62, { ov: .2, side: .16 }); });
  });
}

const PLASTER = ['#fffaf0', '#f8e6c8', '#ffffff', '#f4dcc4', '#ece6dc', '#fff4e0'], CLAY = ['#ffffff', '#f0d8cc', '#ffe6d2', '#dcc8c0'], SHUT = ['#7fa3a8', '#8fa878', '#b87b68', '#8c9cc0', '#c9b48c'], FLOWER = ['#e0405a', '#f3c23c', '#e87ab0', '#f4f0f0'];

/** Maison, façade vers +z. Renvoie le sommet de la cheminée. */
export function house(k, g, o) {
  const { w, d, h, kind } = o, tall = h > 3.5, cot = o.style === 'thatch' || kind === 'cabin', stone = kind === 'forge' || o.style === 'stone' || cot;
  const wall = kind === 'cabin' ? 'plank:#d8c2a8' : stone ? 'rubble' : 'plaster:' + pick(PLASTER), rc = cot ? 'thatch' : o.style === 'slate' ? 'slate' : 'tile:' + pick(CLAY);
  const w0 = { shutter: pick(SHUT), flowers: rnd() < .65 && pick(FLOWER) }, rh = d * (cot ? .82 : .86), hip = o.hip ?? pick([0, 0, .45]), H = h + .35;
  k.box('rubble', w + .24, 1.1, d + .24, 0, -.6, 0);
  let W2 = w, D2 = d;
  if (tall) {                                        // rez-de-chaussée en pierre, étage en colombage et en encorbellement
    const h1 = 2.45, h2 = H - h1; W2 = w + .3; D2 = d + .7;
    k.box('rubble', w, h1, d, 0, 0, 0); for (const sx of [1, -1]) for (const sz of [1, -1]) for (let i = 0; i < 5; i++) k.box('castle', i % 2 ? .5 : .34, .48, i % 2 ? .34 : .5, sx * (w / 2 - .12), i * .49, sz * (d / 2 - .12));
    k.box(wall, W2, h2, D2, 0, h1, 0);
    for (const s of [1, -1]) for (let i = 0, n = Math.round(w / .7); i <= n; i++) { k.box(WOOD, .17, .2, .75, -w / 2 + .1 + i * (w - .2) / n, h1 - .2, s * (d / 2 + .1)); if (i % 3 === 0) k.box(WOOD, .15, .62, .15, -w / 2 + .1 + i * (w - .2) / n, h1 - .72, s * (d / 2 + .16), { x: s * .6 }); }
    const n = bays(W2), m = bays(D2);
    k.at(0, h1, D2 / 2, 0, () => timber(k, g, W2, h2, n, [1, (n - 1) / 2, n - 2], w0)); k.at(0, h1, -D2 / 2, Math.PI, () => timber(k, g, W2, h2, n, [1, n - 2], w0));
    for (const s of [1, -1]) k.at(s * W2 / 2, h1, 0, s * Math.PI / 2, () => timber(k, g, D2, h2, m, [(m - 1) / 2], w0));
    for (const s of [1, -1]) { win(k, g, s * w * .32, 1, d / 2, 0, .85, 1, { stone: 1, shutter: w0.shutter }); win(k, g, s * w * .27, 1, -d / 2, Math.PI, .7, .9, { stone: 1 }); win(k, g, s * w / 2, 1, 0, s * Math.PI / 2, .7, .9, { stone: 1 }); }
    door(k, 0, .06, d / 2, 0, 1.15, 2.05, pick(['#c4a58a', '#9fb0a0', '#b98a78']));
  } else {
    k.box(wall, w, H, d, 0, 0, 0);
    if (stone) {
      if (kind !== 'cabin') for (const sx of [1, -1]) for (const sz of [1, -1]) for (let i = 0; i * .49 < H - .3; i++) k.box('castle', i % 2 ? .5 : .34, .48, i % 2 ? .34 : .5, sx * (w / 2 - .12), i * .49, sz * (d / 2 - .12));
      const sw = { stone: kind !== 'cabin', shutter: w0.shutter, flowers: w0.flowers };
      for (const s of [1, -1]) { win(k, g, s * w * .31, 1.1, d / 2, 0, .85, 1, sw); win(k, g, s * w * .26, 1.1, -d / 2, Math.PI, .8, 1, sw); win(k, g, s * w / 2, 1.1, 0, s * Math.PI / 2, .8, 1, sw); }
      door(k, 0, .06, d / 2, 0, 1.15, 2.1, pick(['#c4a58a', '#9fb0a0', '#b98a78']), kind !== 'cabin');
    } else {
      const n = bays(w), m = bays(d), y = .5, hh = H - y;
      k.at(0, y, d / 2, 0, () => timber(k, g, w, hh, n, [1, n - 2], { ...w0, doorBay: (n - 1) / 2 })); k.at(0, y, -d / 2, Math.PI, () => timber(k, g, w, hh, n, [1, n - 2], w0));
      for (const s of [1, -1]) k.at(s * w / 2, y, 0, s * Math.PI / 2, () => timber(k, g, d, hh, m, [(m - 1) / 2], w0));
      door(k, 0, .06, d / 2 + .04, 0, Math.min(1.05, w / n - .1), 2, pick(['#c4a58a', '#9fb0a0', '#b98a78']), false);
    }
    if (!cot) { k.at(0, 2.42, d / 2, 0, () => { k.face(rc, [[-.95, 0, 1], [.95, 0, 1], [.95, .5, 0], [-.95, .5, 0]], [0, 1, 1]); k.face('plank:#6b6058', [[-.95, -.06, 1], [.95, -.06, 1], [.95, .44, 0], [-.95, .44, 0]], [0, -1, 0]); k.box(WOOD, 1.9, .08, .08, 0, -.06, .98); for (const s of [1, -1]) k.box(WOOD, .1, 1.1, .1, s * .82, -.75, .45, { x: .9 }); }); }
  }
  // pignons et toit
  gable(k, wall, W2 - .02, D2, H, rh, hip); roof(k, rc, W2, D2, H, rh, { hip, ov: cot ? .55 : .42, side: .34 });
  if (!stone) for (const s of [1, -1]) k.at(s * W2 / 2, H, 0, s * Math.PI / 2, () => { k.box(WOOD, D2, .18, .13, 0, 0, .03); k.box(WOOD, .16, rh * (hip ? .62 : .84), .12, 0, 0, .03); k.box(WOOD, D2 * .5, .15, .12, 0, rh * .4, .03); for (const e of [1, -1]) { k.box(WOOD, .14, rh * .5, .1, e * D2 * .24, 0, .03); k.box(WOOD, .13, rh * .46, .1, e * D2 * .12, 0, .03, { z: e * .5 }); } });
  if (!hip) for (const s of [1, -1]) win(k, g, s * W2 / 2, H + rh * .46, .01, s * Math.PI / 2, .42, .5, {});
  if (tall && !cot && kind !== 'tavern') { for (const x of w > 6.2 ? [-1.5, 1.5] : [0]) dormer(k, g, x, H + rh * .22, D2 * .36, 1, rc, wall, 1.25, 1.1, 1.9); }
  if (kind === 'tavern') for (const x of [-1.7, 1.7]) dormer(k, g, x, H + rh * .22, D2 * .36, 1, rc, wall, 1.25, 1.1, 1.9);
  const cx = w * .3, cz = -d * .16, top = H + rh + .55; chimney(k, cx, cz, H - .3, top);
  // enseignes et abords
  const sign = { tavern: '#c98a2a', bakery: '#d9a468', forge: '#565c64' }[kind];
  if (sign) { const z = D2 / 2; k.box(IRON, .06, .06, 1.2, w * .44, 2.95, z + .5); k.box(IRON, .04, .3, .04, w * .44, 2.66, z + .55); k.box(WOOD, .1, .85, .95, w * .44, 1.85, z + .6); k.cyl(sign, .3, .3, .14, w * .44, 2.2, z + .6, 16, { z: Math.PI / 2 }); }
  if (kind === 'forge') k.at(-w / 2 - 1.25, 0, 0, 0, () => {
    for (const z of [-1.8, 1.8]) k.box(WOOD, .18, 2.5, .18, -.95, 0, z); k.box(WOOD, .2, .2, 4, -.95, 2.4, 0); k.face(rc, [[-1.3, 2.5, -2.2], [-1.3, 2.5, 2.2], [1.2, 3.3, 2.2], [1.2, 3.3, -2.2]], [-1, 1, 0]); k.face('plank:#6b6058', [[-1.3, 2.42, -2.2], [-1.3, 2.42, 2.2], [1.2, 3.22, 2.2], [1.2, 3.22, -2.2]], [0, -1, 0]);
    k.cyl(WOOD, .3, .36, .6, 0, 0, .9, 10); k.box(IRON, .3, .28, .8, 0, .6, .9); k.box(IRON, .22, .16, .3, 0, .72, 1.4); k.box('rubble', 1.4, 1, 1.4, 0, 0, -1); inG(k, g, () => g.box(FIRE, .9, .12, .9, 0, .97, -1)); });
  if (kind === 'tavern') { for (let i = 0; i < 3; i++) barrel(k, w / 2 + .75, -1 + i * .95); for (const s of [1, -1]) { k.box('plank', 1.5, .08, .7, s * 2.1, .72, d / 2 + 1.7); for (const e of [1, -1]) { k.box(WOOD, .1, .7, .5, s * 2.1 + e * .6, 0, d / 2 + 1.7); k.box('plank', 1.5, .06, .28, s * 2.1, .42, d / 2 + 1.7 + e * .62); } } }
  else if (rnd() < .6) { const s = pick([1, -1]); for (let i = 0; i < 9; i++) k.cyl('bark:#d8b890', .13, .13, .9, s * (w / 2 + .5), .02 + (i / 3 | 0) * .24, -.5 + (i % 3) * .27, 7, { z: Math.PI / 2 }); }
  return { x: cx, y: top + .55, z: cz };
}
export function barrel(k, x, z, y = 0) { k.cyl('plank:#e0b890', .37, .3, .45, x, y, z, 14); k.cyl('plank:#e0b890', .3, .37, .45, x, y + .45, z, 14); for (const h of [.12, .42, .74]) k.cyl(IRON, h === .42 ? .385 : .35, h === .42 ? .385 : .35, .06, x, y + h, z, 14); }
export function crate(k, x, z, s = .8, y = 0) { k.at(x, y, z, rnd(-.3, .3), () => { k.box('plank:#e8c8a0', s, s, s, 0, 0, 0); for (const a of [1, -1]) for (const b of [1, -1]) { k.box(WOOD, .09, s + .04, .09, a * s / 2, 0, b * s / 2); k.box(WOOD, s, .09, .09, 0, a > 0 ? s - .07 : 0, b * s / 2); } }); }
