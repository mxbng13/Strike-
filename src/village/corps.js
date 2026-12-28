// Anatomie : tête sculptée par formes fondues (os du crâne, pommettes, nez, lèvres, paupières) et mains à cinq doigts.
import * as THREE from 'three';

const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, G = (d, s) => Math.exp(-d * d / (s * s));
const ell = (x, y, z, a, b, c) => { const k = Math.hypot(x / a, y / b, z / c); return k < 1e-6 ? -Math.min(a, b, c) : (k - 1) * k / Math.hypot(x / a / a, y / b / b, z / c / c); };
const cap = (x, y, z, a, b, r0, r1) => { const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], t = cl(((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z)); return Math.hypot(x - a[0] - X * t, y - a[1] - Y * t, z - a[2] - Z * t) - mix(r0, r1, t); };
const U = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; }, D = (a, b, k) => -U(-a, b, k);
export const EYE = [.0385, .004, .0785], OY = 1.668;      // centre de l'œil, repère de la tête

/** Distance signée au visage ; f = traits (femme, mâchoire, nez, joues…). */
function sdf(x, y, z, f) {
  x = Math.abs(x); let d = ell(x, y - .038, z + .012, .1, .112, .118);
  d = U(d, ell(x, y + .05, z - .02, .079 * f.face, .1, .088), .05);
  d = U(d, ell(x, y + .1, z - .03, .057 * f.jaw, .042, .06), .04); d = U(d, Math.hypot(x - .054 * f.jaw, y + .074, z + .006) - .021, .045);
  d = U(d, ell(x, y + .127 * f.chinY, z - .074, .021 * f.jaw, .017, .02), .032);
  d = U(d, ell(x - .055, y + .027, z - .062, .024, .014, .02), .04);                                          // pommettes
  d = U(d, cap(x, y, z, [.01, .035, .099], [.066, .034, .072], .0125 * f.brow, .01), .026);                       // arcade
  d = D(d, ell(x - .0385, y + .001, z - .114, .026, .0165, .026), .022);                                         // orbites
  d = U(d, Math.hypot(x - EYE[0], y - EYE[1], z - EYE[2]) - .0203, .006);                                        // paupières
  d = U(d, cap(x, y, z, [0, .026, .095], [0, -.028, .119], .0075, .0105 * f.nose), .016); d = U(d, ell(x, y + .034, z - .1225, .0118 * f.nose, .0098, .0108), .01); d = U(d, ell(x - .0135 * f.nose, y + .0385, z - .109, .0078, .0074, .0105), .008);
  d = D(d, ell(x - .0068 * f.nose, y + .0455, z - .1125, .0038, .003, .005), .003);                              // narines
  d = U(d, ell(x, y + .076, z - .071, .043, .036, .029), .045); d = D(d, cap(x, y, z, [0, -.05, .108], [0, -.061, .106], .0028, .003), .008);
  const L = f.lips; d = U(d, cap(x, y, z, [.004, -.0672, .1005], [.029, -.0738, .0875], .0056 * L, .0024), .008); d = U(d, cap(x, y, z, [0, -.0822, .0985], [.025, -.0768, .0885], .0072 * L, .0028), .008);
  d = D(d, cap(x, y, z, [0, -.0742, .107], [.031, -.0757, .0905], .0018, .0014), .004); return d;
}
/** Traits du visage : homme ou femme, avec une petite variation par personne. */
export const traits = (o) => { const n = o.face ?? 0, v = (k) => Math.sin(n * 12.9898 + k * 4.1) * .5, w = o.role === 'dame'; return { w, face: (w ? .95 : 1) + v(1) * .07 + (o.fat ? .07 : 0), jaw: (w ? .82 : 1.02) + v(2) * .13 + (o.fat ? .1 : 0), chinY: (w ? .96 : 1) + v(3) * .05, brow: w ? .72 : 1.05 + v(4) * .2, nose: (w ? .84 : 1.04) + v(5) * .2, lips: (w ? 1.22 : .95) + v(6) * .16, open: o.fatigue ? .58 : w ? 1.06 : .92 + v(7) * .1 }; };

/** Sculpte la tête : rayons lancés depuis l'extérieur vers le centre, plus serrés sur le visage. */
export function head(b, o, skin, hair, bone) {
  const f = traits(o), fine = !!o.fine, nA = fine ? 128 : 60, nE = fine ? 104 : 50, C = [0, -.008, 0], base = b.p.length / 3, col = new THREE.Color(skin), lip = new THREE.Color(f.w ? '#a8433f' : '#8f4a3e'), red = new THREE.Color('#c4503a'), hc = new THREE.Color(hair), k = new THREE.Color(), hx = (X) => (Math.abs(X) - EYE[0]) / .0202;
  const beard = !f.w && !o.beard && o.role !== 'moine' ? .3 + .25 * Math.sin((o.face ?? 0) * 7 + 1) : 0;
  const warp = (n, den) => { const c = [0]; for (let i = 0; i < n * 8; i++) c.push(c.at(-1) + den((i + .5) / (n * 8))); const T = c.at(-1), out = []; let j = 0; for (let i = 0; i <= n; i++) { const g = i / n * T; while (j < c.length - 2 && c[j + 1] < g) j++; out.push((j + (g - c[j]) / (c[j + 1] - c[j] || 1)) / (n * 8)); } return out; };
  // plus de points de face (angle ±50°) et entre le menton et les sourcils
  const A = warp(nA, (u) => { const a = Math.min(u, 1 - u) * 360; return 1 / (.42 + 1.4 * ss(42, 80, a)); }).map((u) => u * Math.PI * 2), E = warp(nE, (u) => { const e = u * 180 - 90; return 1 / (.4 + 1.5 * Math.max(ss(14, 34, e), ss(-50, -70, e))); }).map((u) => u * Math.PI - Math.PI / 2);
  for (let i = 0; i <= nE; i++) for (let j = 0; j <= nA; j++) {
    const e = E[i], a = A[j], dx = Math.sin(a) * Math.cos(e), dy = Math.sin(e), dz = Math.cos(a) * Math.cos(e); let r = .2; for (let q = 0; q < 46; q++) { const d = sdf(C[0] + dx * r, C[1] + dy * r, C[2] + dz * r, f); if (Math.abs(d) < .0002) break; r -= d * .82; if (r < .03) break; }
    let x = dx * r, y = C[1] + dy * r, z = dz * r; const X = hx(x), Y = y - EYE[1], ar = 1 - X * X, tilt = X * .0012, up = .0102 * f.open * Math.max(0, ar) ** .6 + tilt, lo = -.0072 * Math.max(0, ar) ** .75 * mix(1, f.open, .4) + tilt, inside = z > .05 && ar > 0 && Y < up && Y > lo;
    if (inside) { x -= dx * .009; y -= dy * .009; z -= dz * .009; }
    // couleurs : joues, nez et oreilles rosés, lèvres, orbites plus sombres, barbe rasée
    k.copy(col); const ax = Math.abs(x), front = ss(.02, .07, z); k.lerp(red, front * (.16 * G(Math.hypot(ax - .05, y + .03), .024) + .2 * G(Math.hypot(ax, y + .034), .016)) + .05 * G(y + .1, .03)); k.multiplyScalar(1 - .2 * front * G(Math.hypot(ax - EYE[0], (y - .004) * 1.3), .026) - .16 * G(y + .15, .03)); if (o.fatigue) k.lerp(new THREE.Color('#5b3040'), .4 * front * G(Math.hypot(ax - EYE[0], (y + .0125) * 2), .02));
    if (beard) k.lerp(hc, beard * .42 * ss(-.035, -.07, y) * ss(-.03, .02, z) * (1 - .8 * G(Math.hypot(ax, (y + .074) * 1.6), .018)));
    const ly = y + .0745, lw = ss(.0325, .026, ax) * ss(.05, .08, z), lm = lw * (ly > 0 ? ss(.0105, .0085, ly + ax * .1 - .0016 * G(ax - .009, .006)) : ss(.0145, .0115, -ly + ax * .2)); k.lerp(lip, lm * (f.w ? .85 : .62)); k.multiplyScalar(1 - .55 * lw * G(ly, .0016));
    if (inside) k.set('#3a1712'); b.col.copy(k); b.uv = [a * .1, y]; b.vert(x, y + OY, z, 1, [bone, 1]);
  }
  b.uv = null; for (let i = 0; i < nE; i++) for (let j = 0; j < nA; j++) { const s = base + i * (nA + 1) + j, t = s + nA + 1; b.ix.push(s, s + 1, t, s + 1, t + 1, t); }
  // yeux : globe, iris, pupille, reflet ; cils et sourcils
  const dark = new THREE.Color(hair).multiplyScalar(.42).getStyle(), iris = o.eye || ['#5a3b22', '#3f6f8a', '#4e6b3c', '#6a4a2a'][Math.abs(Math.round((o.face ?? 0) * 3)) % 4], N = fine ? 20 : 12;
  for (const s of [1, -1]) {
    const c = [s * EYE[0], OY + EYE[1], EYE[2]], R = .0186, disc = (cc, a0, a1, m, kk) => { const g = []; for (let i = 0; i <= m; i++) { const a = mix(a1, a0, i / m); g.push([c[0], c[1], c[2] + Math.cos(a) * R * kk, Math.max(.0002, Math.sin(a) * R * kk), Math.max(.0002, Math.sin(a) * R * kk)]); } b.loft(cc, g, bone, { dir: 'z', flip: true, n: N, caps: false, kind: 6 }); };
    disc('#d8cdbf', .5, 1.75, 5, 1); disc(new THREE.Color(iris).multiplyScalar(.4).getStyle(), .46, .58, 1, 1.004); disc(iris, .24, .47, 2, 1.004); disc('#050304', 0, .25, 2, 1.006); b.ball('#ffffff', c[0] + .0032, c[1] + .0042, c[2] + R * .955, .0017, .0017, .001, bone, { m: 4, n: 6, kind: 6 });
    const arc = (sg, m) => Array.from({ length: m + 1 }, (_, i) => { const X = mix(-1, 1, i / m), ar = Math.max(0, 1 - X * X), yy = (sg > 0 ? .0102 * f.open * ar ** .6 : -.0072 * ar ** .75 * mix(1, f.open, .4)) + X * .0012, xx = X * .0202, zz = Math.sqrt(Math.max(0, .0207 ** 2 - xx * xx - yy * yy)); return [s * (EYE[0] + xx), OY + EYE[1] + yy, EYE[2] + zz, (sg > 0 ? (f.w ? .0017 : .0012) : .0006) * (.45 + .55 * ar)]; });
    b.tube(sg0(dark), arc(1, fine ? 12 : 7), bone, { n: 5, kind: 5 }); b.tube(new THREE.Color(skin).multiplyScalar(.55).getStyle(), arc(-1, fine ? 12 : 7), bone, { n: 4, kind: 1 });
    // pli de la paupière
    b.tube(new THREE.Color(skin).multiplyScalar(.62).getStyle(), Array.from({ length: 8 }, (_, i) => { const X = mix(-.95, 1.05, i / 7), xx = X * .0202, yy = .0102 * Math.max(0, 1 - X * X * .8) ** .5 + .0042, zz = Math.sqrt(Math.max(0, .0205 ** 2 - xx * xx - yy * yy)); return [s * (EYE[0] + xx), OY + EYE[1] + yy, EYE[2] + zz - .0002, .0006]; }), bone, { n: 4, kind: 1 });
    const br = [], bl = fine ? 9 : 5, td = o.fatigue ? .009 : 0; for (let i = 0; i <= bl; i++) { const t = i / bl, x = mix(.0125, .0665, t), y = .0275 + .0075 * Math.sin(Math.min(1, t * 1.35) * 1.9) - .007 * t * t * (o.fatigue ? 2 : 1) + td * (1 - t) - (f.w ? 0 : .001); let z = .14; for (let q = 0; q < 24; q++) { const d = sdf(x, y, z, f); z -= d * .8; } br.push([s * x, OY + y, z + .0006, (f.w ? .0024 : .0037) * Math.sin(mix(.5, 3.0, t)) ** .6 + .0004]); } b.tube(sg0(dark), br, bone, { n: 6, kind: 5, flat: .55 });
    // oreille : pavillon et creux
    const ex = s * .094, ey = OY - .012, ear = new THREE.Color(skin).lerp(red, .2).getStyle(); b.tube(ear, Array.from({ length: 12 }, (_, i) => { const a = -2.3 + i / 11 * 4.9, q = .5 - .5 * Math.sin(a); return [ex + s * (.013 + .004 * Math.cos(a)), ey + Math.sin(a) * mix(.031, .026, q), -.012 - Math.cos(a) * mix(.019, .012, q), (.0052 - .0012 * q) * Math.min(1, .35 + i * .35, .3 + (11 - i) * .3)]; }), bone, { n: 7, kind: 1 }); b.ball(new THREE.Color(skin).multiplyScalar(.7).getStyle(), ex + s * .006, ey, -.01, .007, .025, .015, bone, { m: 6, n: 9, kind: 1 });
  }
}
const sg0 = (c) => c;

/** Mèches de cheveux couchées sur le crâne, de la raie vers la nuque. */
export function locks(b, hair, low, bone, skin, seed = 1, o = {}) {
  const c = new THREE.Color(hair), n = o.n || 46, r = (i) => { const v = Math.sin(i * 91.7 + seed * 13.1) * 4375.5; return v - Math.floor(v); };
  for (let i = 0; i < n; i++) {
    const a = mix(o.front ? .0 : .62, Math.PI, (i + .5) / n * 1) * (i % 2 ? 1 : -1) + (r(i) - .5) * .16, A = Math.abs(a), bot = A < 1.15 ? mix(1.748, 1.73, A) + (o.fringe || 0) : A < 1.75 ? mix(1.725, Math.max(low, 1.62), (A - 1.15) / .6) : low, m = low < 1.5 ? 11 : 9, pts = [], sw = (r(i + 50) - .5) * .5, L = r(i + 9) * .028;
    for (let q = 0; q <= m; q++) { const t = q / m, y = mix(1.822 - .006 * r(i), bot - L, t ** (A < 1.15 ? 1.4 : 1.15)), e = y > 1.7 ? Math.sqrt(Math.max(.02, 1 - ((y - 1.7) / .134) ** 2)) : mix(1, low < 1.5 ? .96 : .86, ss(1.7, Math.max(low, 1.5), y)), aa = a + sw * t * .5 + .06 * Math.sin(t * 7 + i), W = .1125 + .005 * r(i + 3); pts.push([Math.sin(aa) * W * e, y, -.011 + Math.cos(aa) * (W + .012) * e - (y < 1.6 ? (1.6 - y) * .12 : 0), (.0135 + .004 * r(i + 7)) * Math.sin(mix(.75, 3.12, t)) ** .8 + .0009]); }
    b.tube(c.clone().multiplyScalar(.72 + .5 * r(i + 21)).getStyle(), pts, skin || bone, { n: 6, kind: 5, flat: .62, out: 1 });
  }
}

/** Main : s = côté (+1 gauche), grip = axe tenu ('z', 'y') ou main détendue. */
export function hand(b, s, color, bone, grip, kind, wide = 1) {
  const C = [s * .264, .815, .03], F = .0092 * wide, T = [.96, 1.04, 1, .86], K = (d) => new THREE.Color(color).multiplyScalar(d).getStyle();
  if (grip) {                                   // poing fermé autour du manche
    const z = grip === 'z', c = z ? [s * .262, .806, .05] : [s * .262, .815, .058], P = (u, a, r) => z ? [c[0] + s * Math.cos(a) * r, c[1] + Math.sin(a) * r - u * .42, c[2] + u * .91] : [c[0] + s * Math.cos(a) * r, c[1] - u, c[2] + Math.sin(a) * r];
    b.loft(color, [[s * .27, .9, .008, .025 * wide, .027 * wide], [s * .272, .872, .012, .024 * wide, .032 * wide], [s * .278, .845, .024, .021 * wide, .039 * wide], [s * .28, .815, .035, .017 * wide, .041 * wide], [s * .276, .786, .042, .011 * wide, .034 * wide]], bone, { n: 12, kind });
    for (let i = 0; i < 4; i++) { const u = (i - 1.5) * .0196 * wide * (z ? 1 : 1), pts = []; for (let q = 0; q <= 7; q++) { const t = q / 7, a = z ? mix(.5, -4.1, t) : mix(-.6, 4.0, t); pts.push([...P(u, a, .0245), F * T[i] * (1 - .16 * t) * (1 + .1 * Math.cos(t * 12.5))]); } b.tube(K(.94 + i * .02), pts, bone, { n: 8, kind }); }
    b.tube(K(.97), [[s * .262, .858, .036, .0105 * wide], [s * .246, .846, .052, .0108 * wide], ...(z ? [[s * .234, .826, .07, .0098 * wide], [s * .24, .806, .088, .008 * wide]] : [[s * .238, .846, .074, .0098 * wide], [s * .25, .842, .092, .008 * wide]])], bone, { n: 8, kind }); return;
  }
  b.loft(color, [[s * .269, .9, .008, .0235 * wide, .0255 * wide], [s * .271, .872, .01, .0205 * wide, .03 * wide], [s * .271, .845, .012, .0185 * wide, .0375 * wide], [s * .268, .818, .014, .0165 * wide, .04 * wide], [s * .265, .797, .015, .0125 * wide, .037 * wide]], bone, { n: 12, kind });
  for (let i = 0; i < 4; i++) { const z = .015 + (1.5 - i) * .0192 * wide, l = [.066, .075, .07, .056][i], pts = []; for (let q = 0; q <= 6; q++) { const t = q / 6, a = .12 + t * (.75 + i * .12); pts.push([s * (.267 - Math.sin(a) * t * l * .62), .81 - Math.cos(a * .7) * t * l, z + .004 * t, F * T[i] * (1 - .28 * t) * (1 + .08 * Math.cos(t * 12.5))]); } b.tube(K(.95 + i * .015), pts, bone, { n: 8, kind }); }
  b.tube(K(.97), [[s * .267, .868, .03, .012 * wide], [s * .262, .845, .052, .0115 * wide], [s * .255, .82, .064, .0098 * wide], [s * .25, .798, .067, .0078 * wide]], bone, { n: 8, kind });
}
