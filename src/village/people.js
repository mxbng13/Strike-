// Personnages : un corps lisse par personne, animé par un squelette (hanches, dos, tête, coudes, genoux, chevilles).
import * as THREE from 'three';
import { head, hand, locks } from './corps.js';
import { tNoise, NOISE } from './tex.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mixn = (a, b, t) => a + (b - a) * t;
// os : [nom, parent, x, y, z] en pose de repos (pieds à 0, 1,78 m)
const BONES = [['hips', -1, 0, .95, 0], ['spine', 0, 0, 1.1, 0], ['head', 1, 0, 1.5, 0], ['armL', 1, .2, 1.4, 0], ['foreL', 3, .255, 1.13, 0], ['armR', 1, -.2, 1.4, 0], ['foreR', 5, -.255, 1.13, 0], ['legL', 0, .095, .92, 0], ['shinL', 7, .1, .5, 0], ['footL', 8, .1, .1, 0], ['legR', 0, -.095, .92, 0], ['shinR', 10, -.1, .5, 0], ['footR', 11, -.1, .1, 0], ['capeA', 1, 0, 1.4, -.13], ['capeB', 13, 0, .95, -.2]];
const B = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

class Body {
  constructor() { this.uv = null; this.uvs = []; this.auto = new Map(); this.p = []; this.c = []; this.m = []; this.si = []; this.sw = []; this.ix = []; this.col = new THREE.Color(); }
  vert(x, y, z, metal, w) { this.p.push(x, y, z); this.c.push(this.col.r, this.col.g, this.col.b); this.m.push(metal); this.uvs.push(...(this.uv || [x + z, y])); for (let i = 0; i < 4; i++) { this.si.push(w[i * 2] ?? 0); this.sw.push(w[i * 2 + 1] ?? 0); } return this.p.length / 3 - 1; }
  // matières : 0 tissu, 1 peau, 2 cuir, 3 mailles, 4 acier poli, 5 cheveux, 6 œil (et corne), 7 pelage ras
  kindOf(color, o) { return o.kind ?? (o.metal >= .9 ? 4 : o.metal > 0 ? 3 : this.auto.get(color) ?? 0); }
  /** Tube le long de points [x, y, z, rayon] ; `flat` = épaisseur relative, `out` = aplati vers l'axe de la tête. */
  tube(color, pts, skin, o = {}) {
    const n = o.n || 8, base = this.p.length / 3, w = typeof skin === 'function' ? skin : () => [skin, 1], K = this.kindOf(color, o), T = new THREE.Vector3(), N = new THREE.Vector3(o.flat ? 0 : .31, o.flat ? 0 : .17, 1), S = new THREE.Vector3(), M = pts.length; this.col.set(color); let len = 0;
    pts.forEach(([x, y, z, q], i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(M - 1, i + 1)]; if (i) len += Math.hypot(x - a[0], y - a[1], z - a[2]); T.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize(); if (o.out) N.set(x, (y - 1.68) * .6, z).normalize(); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N.set(T.y, -T.x, 0); N.normalize(); S.crossVectors(N, T); const f = o.flat || 1, W = w([x, y, z], i);
      for (let j = 0; j <= n; j++) { const A = j / n * TAU, C = Math.cos(A) * q, D = Math.sin(A) * q * f; this.uv = [A * q, len]; this.vert(x + S.x * C + N.x * D, y + S.y * C + N.y * D, z + S.z * C + N.z * D, K, W); } });
    for (let i = 0; i < M - 1; i++) for (let j = 0; j < n; j++) { const a = base + i * (n + 1) + j, b = a + n + 1; this.ix.push(a, a + 1, b, a + 1, b + 1, b); }
    for (const e of [0, M - 1]) { const [x, y, z] = pts[e], c = (this.uv = [0, 0], this.vert(x, y, z, K, w([x, y, z], e))), q = base + e * (n + 1); for (let j = 0; j < n; j++) e ? this.ix.push(c, q + j, q + j + 1) : this.ix.push(c, q + j + 1, q + j); } this.uv = null;
  }
  /** Volume tendu sur des anneaux [x, y, z, rayonX, rayonZ]. `skin(point, i)` donne les os ; `o.dir = 'z'` : anneaux verticaux (pieds). */
  loft(color, rings, skin, o = {}) {
    const n = o.n || 14, a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, open = a1 - a0 < TAU - .01, base = this.p.length / 3, w = typeof skin === 'function' ? skin : () => [skin, 1];
    this.col.set(color); const k = this.col.clone(), K = this.kindOf(color, o), W = rings.reduce((v, q) => v + Math.max(q[3], q[4]), 0) / rings.length;
    rings.forEach(([x, y, z, rx, rz, tint = 1], i) => { for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * j / n, f = 1 + (o.fold ? o.fold(a, i / (rings.length - 1)) : 0), S = Math.sin(a) * f, C = Math.cos(a) * f, q = o.dir === 'z' ? [x + S * rx, y + C * rz, z] : [x + S * rx, y, z + C * rz]; this.col.copy(k).multiplyScalar(tint * (o.shade ? o.shade(a, i) : 1)); this.uv = [a * W, o.dir === 'z' ? z : y]; this.vert(...q, K, w(q, i)); } }); this.uv = null;
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = base + i * (n + 1) + j, b = a + n + 1; o.flip ? this.ix.push(a, b, a + 1, a + 1, b, b + 1) : this.ix.push(a, a + 1, b, a + 1, b + 1, b); }
    if (!open && o.caps !== false) for (const [r, f] of [[0, 1], [rings.length - 1, 0]]) { const [x, y, z] = rings[r], q = [x, y, z]; this.col.copy(k); const c = this.vert(...q, K, w(q, r)), s = base + r * (n + 1); for (let j = 0; j < n; j++) (f !== !!o.flip) ? this.ix.push(c, s + j + 1, s + j) : this.ix.push(c, s + j, s + j + 1); }
  }
  ball(color, x, y, z, rx, ry, rz, bone, o = {}) { const m = o.m || 7, rings = []; for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + i / m * Math.PI; rings.push([x, y + Math.sin(a) * ry, z, Math.max(.0005, Math.cos(a) * rx), Math.max(.0005, Math.cos(a) * rz)]); } this.loft(color, rings, bone, { n: 10, caps: false, ...o }); }
  box(color, w, h, d, x, y, z, bone, o = {}) {
    this.col.set(color); const g = new THREE.BoxGeometry(w, h, d), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)).setPosition(x, y, z); g.applyMatrix4(m);
    const s = this.p.length / 3, p = g.attributes.position; for (let i = 0; i < p.count; i++) this.vert(p.getX(i), p.getY(i), p.getZ(i), this.kindOf(color, o), [bone, 1]); for (const i of g.index.array) this.ix.push(s + i);
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f('position', this.p, 3); f('color', this.c, 3); f('metal', this.m, 1); f('duv', this.uvs, 2); f('skinWeight', this.sw, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setIndex(this.ix); g.computeVertexNormals();
    // couture des anneaux : même normale au premier et au dernier point
    const seen = new Map(), N = g.attributes.normal; for (let i = 0; i < N.count; i++) { const k = [0, 1, 2].map((q) => Math.round(this.p[i * 3 + q] * 2e4)).join() + this.c[i * 3].toFixed(2), j = seen.get(k); if (j === undefined) { seen.set(k, i); continue; } const x = N.getX(i) + N.getX(j), y = N.getY(i) + N.getY(j), z = N.getZ(i) + N.getZ(j), l = Math.hypot(x, y, z); if (l > 1) { N.setXYZ(i, x / l, y / l, z / l); N.setXYZ(j, x / l, y / l, z / l); } }
    return g;
  }
}

const joint = (up, low, y, r = .07) => (q) => { const t = ss(y + r, y - r, q[1]); return [up, 1 - t, low, t]; };
/** Tissu qui pend des hanches : suit un peu chaque jambe, de plus en plus vers le bas. */
const hang = (q) => { const d = ss(.94, .74, q[1]) * .97, L = ss(-.12, .12, q[0]), s = ss(.6, .2, q[1]) * .45; return [B.hips, 1 - d, B.legL, d * L * (1 - s) + d * L * s, B.legR, d * (1 - L)]; };
/** Longue robe du roi : elle suit cuisses et tibias, pour rester belle assise. */
const lap = (q) => { const d = ss(.99, .86, q[1]), L = ss(-.07, .07, q[0]), s = ss(.58, .42, q[1]); if (d < 1) return [B.hips, 1 - d, B.legL, d * L, B.legR, d * (1 - L)]; return [B.legL, L * (1 - s), B.shinL, L * s, B.legR, (1 - L) * (1 - s), B.shinR, (1 - L) * s]; };
const torsoSkin = (q) => { const t = ss(.93, 1.2, q[1]); return [B.hips, 1 - t, B.spine, t]; };

/** Construit l'apparence : `role` = paysan, dame, moine, marchand, chevalier, roi ; couleurs par défaut raisonnables. */
function look(o) {
  const drape = o.role === 'roi' ? lap : hang, b = new Body(), { role = 'paysan', body = '#6b7f56', legs = '#5a4a3a', skin = '#e0ac84', hair = '#4a3222' } = o, dark = (c, f) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();
  const knight = role === 'chevalier', king = role === 'roi', lady = role === 'dame', monk = role === 'moine', long = lady || monk || king, steel = '#b9c0c8', boot = knight ? steel : '#3b2a1e', sleeve = knight ? '#8d949c' : o.sleeve || body, wide = o.fat || (knight ? 1.08 : 1);
  for (const [c, k] of [[skin, 1], [hair, 5], ['#3b2a1e', 2], ['#3f2a1b', 2], ['#5d3f27', 2], ['#4a3322', 2], ['#2e2018', 2], ['#6b4a30', 2], ['#3a2518', 2], ['#5b3d26', 2], ['#e4d8bf', 6.4]]) b.auto.set(c, k);
  // jambes et bottes
  for (const s of [1, -1]) { const L = s > 0 ? 'L' : 'R', x = .1 * s, kn = joint(B['leg' + L], B['shin' + L], .5), c = knight ? '#878e96' : legs;
    b.loft(c, [[x * .8, .86, 0, .06, .075], [x * .92, .78, .005, .08, .09], [x, .64, .008, .076, .082], [x, .5, .012, .062, .068], [x, .4, -.004, .062, .07], [x, .26, -.008, .05, .056], [x, .1, 0, .042, .046]], kn, { metal: knight ? .8 : 0, n: 12 });
    b.loft(boot, [[x, .36, -.006, .072, .08], [x, .34, -.006, .075, .082], [x, .2, -.004, .062, .068], [x, .1, .004, .054, .062]], (q) => q[1] > .12 ? [B['shin' + L], 1] : [B['shin' + L], .5, B['foot' + L], .5], { metal: knight ? .9 : 0, n: 12 });
    b.loft(boot, [[x, .055, -.085, .02, .03], [x, .062, -.07, .045, .055], [x, .07, -.01, .055, .066], [x, .055, .06, .056, .05], [x, .042, .13, .05, .038], [x, .036, .175, .024, .024]], B['foot' + L], { dir: 'z', flip: true, n: 10, metal: knight ? .9 : 0 });
    if (knight) b.ball(steel, x, .5, .035, .07, .075, .055, B['shin' + L], { metal: 1 });
  }
  // buste
  const bust = lady ? .02 : 0, belly = o.fat ? .05 : 0;
  b.loft(body, [[0, .88, 0, .168 * wide, .125 + belly], [0, .98, .004 + belly * .4, (lady ? .15 : .162) * wide, .118 + belly], [0, 1.08, .006 + belly * .4, (lady ? .138 : .162) * wide, .11 + belly], [0, 1.2, .01, .175 * wide, .118 + bust + belly * .5], [0, 1.31, .008, .196 * wide, .12 + bust], [0, 1.375, .002, .196 * wide, .106], [0, 1.42, -.002, .158 * wide, .09], [0, 1.45, -.004, .108, .078], [0, 1.468, -.005, .086, .074]], torsoSkin, { n: 30, shade: (a, i) => i < 2 ? .9 : 1 });
  if (!knight) b.tube(o.empereur ? '#15141c' : o.trim || dark(body, .62), Array.from({ length: 25 }, (_, i) => { const a = i / 24 * TAU; return [Math.sin(a) * .083, 1.468 - .012 * Math.cos(a), -.004 + Math.cos(a) * .078, .0105]; }), torsoSkin, { n: 8 });   // col
  // jupe de la tunique ou robe
  const hem = long ? .07 : knight ? .5 : role === 'marchand' ? .42 : .6, nf = long ? 9 : 7, R = long ? .27 : .225, H = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8, y = mixn(.99, hem, t); H.push([0, y, 0, mixn(.172 * wide, R * wide, t ** .7), mixn(.132 + belly, R * .86 + belly * .6, t ** .8), 1 - .12 * t]); }
  b.loft(o.skirt || body, H.reverse(), drape, { n: 42, caps: false, fold: (a, t) => (1 - t) * (.055 * Math.sin(a * nf) + .025 * Math.sin(a * (nf * 2 + 1) + 1)), shade: (a, i) => 1 + (1 - i / 8) * .13 * Math.sin(a * nf) });
  b.loft(o.trim || dark(o.skirt || body, .72), [[0, hem - .004, 0, R * wide * 1.012, (R * .86 + belly * .6) * 1.012], [0, hem + .035, 0, R * wide * .995, (R * .86 + belly * .6) * .995]], drape, { n: 42, caps: false, fold: (a) => .055 * Math.sin(a * nf) + .025 * Math.sin(a * (nf * 2 + 1) + 1) });
  // ceinture, boucle, bourse
  const by = lady ? 1.04 : .985, bw = (lady ? .152 : .172) * wide, bd = .13 + belly; b.loft(monk ? '#cbb68a' : king ? '#d9a93a' : '#3f2a1b', [[0, by - .024, .002, bw, bd], [0, by, .002, bw + .006, bd + .006], [0, by + .024, .002, bw, bd]], B.hips, { n: 22, caps: false, metal: king ? 1 : 0 });
  if (!monk) b.box('#c9a24a', .045, .05, .015, 0, by, bd + .01, B.hips, { metal: 1 }); if (!knight && !monk && !king) { b.ball('#5d3f27', .155 * wide, by - .08, .06, .038, .055, .035, B.hips); b.box('#5d3f27', .02, .06, .02, .16 * wide, by - .03, .055, B.hips); }
  if (monk) for (const y of [0, 1]) b.loft('#cbb68a', [[.05 + y * .03, .99, .135, .009, .009], [.06 + y * .03, .62 + y * .08, .19, .009, .009]], drape, { n: 6 });
  // bras, manches, mains
  for (const s of [1, -1]) { const L = s > 0 ? 'L' : 'R', el = joint(B['arm' + L], B['fore' + L], 1.13, .06), big = monk || lady && o.wideSleeve, f = big ? 1.75 : 1;
    b.loft(sleeve, [[s * .168, 1.425, 0, .022, .036], [s * .186, 1.408, 0, .045, .056], [s * .207, 1.37, 0, .056, .063], [s * .227, 1.3, 0, .057, .062], [s * .245, 1.22, .002, .052, .056], [s * .255, 1.13, .004, .048 * (big ? 1.2 : 1), .05 * (big ? 1.2 : 1)], [s * .262, 1.02, .006, .043 * f, .046 * f], [s * .268, .905, .008, .036 * f * (big ? 1.15 : 1), .039 * f * (big ? 1.25 : 1)]], (q) => q[1] > 1.4 ? [B.spine, .35, B['arm' + L], .65] : el(q), { n: 12, metal: knight ? .8 : 0 });
    if (!big) b.loft(knight ? steel : dark(sleeve, .7), [[s * .267, .93, .008, .041, .044], [s * .269, .895, .008, .04, .043]], B['fore' + L], { n: 12, metal: knight ? 1 : 0 });
    hand(b, s, knight ? '#8b9198' : o.gloves || skin, B['fore' + L], s < 0 && (o.sword || o.grip) ? 'z' : s < 0 && (o.torch || o.fork || o.spear) ? 'y' : 0, knight ? 4 : o.gloves ? 2 : 1, knight ? 1.12 : 1);
    if (knight) { b.loft(steel, [[s * .271, .868, .012, .031, .037], [s * .269, .9, .009, .038, .041], [s * .264, .965, .007, .058, .061], [s * .264, .972, .007, .055, .058]], B['fore' + L], { n: 16, caps: false, metal: 1 }); b.loft(steel, [[s * .2, 1.33, 0, .098, .094], [s * .215, 1.29, 0, .094, .092], [s * .222, 1.245, .001, .08, .082]], B['arm' + L], { n: 16, caps: false, metal: 1 }); }
    if (knight) { b.ball(steel, s * .205, 1.415, 0, .088, .075, .088, B['arm' + L], { metal: 1, n: 18, m: 10 }); b.loft(steel, [[s * .205, 1.38, 0, .09, .09], [s * .222, 1.31, 0, .082, .084]], B['arm' + L], { n: 14, caps: false, metal: 1 }); b.ball(steel, s * .256, 1.13, -.012, .055, .055, .055, B['fore' + L], { metal: 1 }); }
  }
  // cou et tête
  const hd = B.head; b.loft(skin, [[0, 1.43, -.008, .068, .064], [0, 1.5, -.004, .06, .061], [0, 1.57, .004, .062, .064]], hd, { n: 12, caps: false });
  head(b, o, skin, hair, hd);
  // cheveux, barbe, coiffes
  const cap = (c, k, y0, front = .5, back = 0, o2 = {}) => { const g = []; for (let i = 0; i <= 8; i++) { const t = i / 8, y = mixn(y0, 1.83 + (k - 1) * .1, t), e = Math.sqrt(Math.max(.0004, 1 - ((y - 1.68) / (.152 * k)) ** 2)); g.push([0, y, -.008, .114 * k * e, .126 * k * e]); } const cut = g.findIndex((r) => r[1] > 1.735); b.loft(c, g.slice(0, cut + 1), hd, { n: 22, caps: false, a0: front, a1: TAU - front, ...o2 }); b.loft(c, g.slice(cut), hd, { n: 22, caps: false }); };
  const hooded = monk || o.hood, helm = knight && !o.noHelm, coif = o.hat === 'coiffe';
  if (!helm && !hooded) { const fr = [];                                      // calotte de cheveux avec mèches
    for (let i = 0; i <= 7; i++) { const t = i / 7, y = mixn(1.715, 1.845, t), e = Math.sqrt(Math.max(.0003, 1 - ((y - 1.7) / .146) ** 2)); fr.push([0, y, -.011, .109 * e, .121 * e]); } b.loft(hair, fr, hd, { n: 26, caps: false, fold: (a, t) => .02 * Math.sin(a * 11), shade: (a) => 1 + .16 * Math.sin(a * 11 + 1) });
    const low = coif ? 1.6 : lady || o.longHair ? 1.36 : king ? 1.47 : 1.585; locks(b, hair, low, hd, (q) => q[1] < 1.48 ? [hd, .45, B.spine, .55] : [hd, 1], (o.face || 0) + 1, { n: o.fine ? 74 : 40, front: !o.hat && !o.empereur, fringe: lady ? .012 : 0 });
    if (lady && !o.hat) b.ball(hair, 0, 1.73, -.15, .058, .055, .05, hd); }
  if (o.beard || king) { const l = king ? 1.42 : 1.5, dc = new THREE.Color(hair); for (let i = 0; i < 34; i++) { const a = mixn(-1.62, 1.62, i / 33), A = Math.abs(a), h = (i * .618) % 1, y0 = mixn(1.568, 1.64, ss(.25, 1.5, A)) + h * .012, y1 = mixn(l, 1.55, ss(.3, 1.6, A)) - h * .02, pts = []; for (let q = 0; q <= 5; q++) { const t = q / 5; pts.push([Math.sin(a) * mixn(.094, mixn(.03, .085, A / 1.6), t * t), mixn(y0, y1, t), .012 + Math.cos(a) * mixn(.092, .068, t * t) + .012 * Math.sin(t * 3), .0135 * Math.sin(mixn(.7, 2.95, t)) ** .6 + .001]); } b.tube('#' + dc.clone().multiplyScalar(.72 + .5 * h).getHexString(), pts, hd, { n: 6, flat: .7, out: 1, kind: 5 }); }
    for (const s of [1, -1]) for (const e of [0, 1]) b.tube(e ? dark(hair, .8) : hair, [[s * .0015, 1.612 + e * .003, .1105, .0055], [s * .015, 1.611 + e * .002, .109, .0085], [s * .032, 1.601, .0985, .0078], [s * .049, 1.578 - e * .005, .083, .0016]], hd, { n: 7, kind: 5 }); }
  if (hooded) { cap(body, 1.17, 1.53, .72, 0, { fold: (a) => .015 * Math.sin(a * 6) }); b.loft(body, [[0, 1.36, 0, .215 * wide, .155], [0, 1.42, -.004, .19, .135], [0, 1.5, -.006, .125, .125], [0, 1.55, -.01, .128, .13]], B.spine, { n: 26, caps: false, fold: (a, t) => (1 - t) * .04 * Math.sin(a * 8) }); }
  if (o.hat === 'paille') { b.loft('#d8b35c', [[0, 1.752, -.01, .27, .28], [0, 1.768, -.01, .2, .21], [0, 1.775, -.01, .13, .142], [0, 1.85, -.012, .108, .118], [0, 1.875, -.012, .07, .078], [0, 1.88, -.012, .002, .002]], hd, { n: 24, shade: (a, i) => 1 + .08 * Math.sin(a * 24 + i) }); b.loft('#8a3b2c', [[0, 1.778, -.01, .132, .144], [0, 1.8, -.011, .127, .139]], hd, { n: 22, caps: false }); }
  if (o.hat === 'coiffe') { cap('#f2ece0', 1.15, 1.56, .82); b.loft('#f2ece0', [[0, 1.36, -.05, .15, .1], [0, 1.48, -.045, .125, .09], [0, 1.6, -.02, .127, .125]], (q) => q[1] < 1.5 ? [hd, .5, B.spine, .5] : [hd, 1], { n: 18, a0: 1.3, a1: TAU - 1.3, caps: false }); }
  if (o.hat === 'bonnet') b.loft(o.hatColor || '#7a2f2a', [[0, 1.735, -.008, .128, .14], [0, 1.77, -.01, .13, .142], [0, 1.82, -.02, .108, .12], [.02, 1.865, -.04, .062, .07], [.045, 1.875, -.075, .025, .03], [.05, 1.868, -.09, .002, .002]], hd, { n: 18 });
  // tablier, cape, armure
  if (o.apron) b.loft(o.apron, [[0, .5, .012, .222 * wide, .21], [0, .8, .012, .198 * wide, .168 + belly], [0, 1.0, .012, .17 * wide, .132 + belly], [0, 1.28, .014, .16 * wide, .128]], (q) => q[1] > .97 ? torsoSkin(q) : drape(q), { n: 16, a0: -1, a1: 1, caps: false, fold: (a, t) => (1 - t) * .03 * Math.sin(a * 9) });
  if (o.cape || king) { const c = o.cape || '#8e1f30', w = king ? 1.25 : 1, g = []; for (let i = 0; i <= 9; i++) { const t = i / 9, y = mixn(1.43, king ? .1 : .3, t); g.push([0, y, -.02 - t * .07, mixn(.17, .3 * w, t), mixn(.115, .2 * w, t)]); } const sk = (q) => { const t = ss(1.35, 1.1, q[1]), u = ss(1.05, .6, q[1]); return [B.spine, 1 - t, B.capeA, t * (1 - u), B.capeB, t * u]; }, fo = (a, t) => (1 - t) * .05 * Math.sin(a * 8); g.reverse(); for (const [cc, k] of [[c, 1], [king ? '#e9e2d2' : dark(c, .6), .97]]) b.loft(cc, g.map((r) => [r[0], r[1], r[2], r[3] * k, r[4] * k]), sk, { n: 28, a0: 1.35, a1: TAU - 1.35, caps: false, fold: fo, flip: k < 1, shade: (a) => 1 + .12 * Math.sin(a * 8) });
    if (king) { b.loft('#f1ebdd', [[0, 1.33, 0, .235, .17], [0, 1.4, -.002, .218, .155], [0, 1.45, -.004, .14, .11], [0, 1.47, -.004, .1, .09]], B.spine, { n: 28, caps: false, fold: (a, t) => .025 * Math.sin(a * 13) }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.ball('#2a2320', Math.sin(a) * .222, 1.375 + (i % 2) * .028, Math.cos(a) * .162, .009, .017, .009, B.spine, { m: 4 }); } b.loft('#d9a93a', [[.0, 1.2, .142, .035, .012], [0, 1.24, .142, .035, .012]], B.spine, { n: 10, metal: 1 }); b.loft('#f1ebdd', [[0, .08, 0, .05, .24], [0, .5, 0, .04, .205], [0, .95, 0, .035, .14]], drape, { n: 8, a0: -1.2, a1: 1.2, caps: false }); } }
  if (knight) { const em = o.emblem || '#d9a93a'; b.loft('#8d949c', [[0, 1.42, 0, .12, .092], [0, 1.5, 0, .085, .08], [0, 1.54, 0, .086, .088]], B.spine, { n: 18, caps: false, metal: .8 }); b.box(em, .035, .17, .012, 0, 1.24, .133, B.spine); b.box(em, .12, .035, .012, 0, 1.27, .133, B.spine);
    if (helm) { for (const e of [1, -1]) b.loft(steel, [[0, 1.575, .012, .106, .112], [0, 1.59, .01, .114, .121], [0, 1.63, .006, .121, .132], [0, 1.68, .002, .127, .139], [0, 1.725, .002, .129, .141]], hd, { n: 12, a0: e > 0 ? .74 : TAU - 1.95, a1: e > 0 ? 1.95 : TAU - .74, metal: 1, caps: false }); b.loft(steel, [[0, 1.716, .002, .132, .144], [0, 1.722, .002, .1345, .1465], [0, 1.738, .002, .1345, .1465], [0, 1.744, .002, .129, .141], ...Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 9, c = Math.cos(t * 1.5); return [0, 1.744 + .128 * Math.sin(t * 1.5), -.004 * t, .1275 * c + .001, .1395 * c + .001]; })], hd, { n: 36, metal: 1 }); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; b.ball('#d9a93a', Math.sin(a) * .1345, 1.73, .002 + Math.cos(a) * .1465, .0045, .0045, .0045, hd, { m: 3, n: 6, metal: 1 }); } b.loft(steel, [[0, 1.86, -.006, .02, .02], [0, 1.895, -.006, .008, .008], [0, 1.905, -.006, .001, .001]], hd, { n: 10, metal: 1 }); b.loft(steel, [[0, 1.632, .138, .0135, .004], [0, 1.65, .1415, .0125, .005], [0, 1.7, .1445, .0105, .005], [0, 1.74, .1475, .015, .005]], hd, { n: 10, metal: 1 }); b.loft('#8d949c', [[0, 1.44, -.006, .125, .112], [0, 1.54, -.004, .112, .115], [0, 1.64, 0, .117, .128]], hd, { n: 20, a0: .7, a1: TAU - .7, caps: false, metal: .7 });
      if (o.plume) for (let i = 0; i < 9; i++) { const t = i / 8; b.ball(o.plume, 0, 1.885 + .035 * Math.sin(t * 3) - t * t * .13, .06 - t * .24, .02, .045, .035, hd, { m: 4 }); } }
    // épée au côté (R) et écu dans le dos ou au bras
    if (!o.sword && !o.torch && !o.noSword) { b.box('#4a3322', .03, .72, .055, .215, .74, -.04, B.hips, { rx: .25 }); b.box('#d9a93a', .035, .03, .19, .215, 1.1, .05, B.hips, { rx: .25, metal: 1 }); b.box('#2e2018', .026, .15, .03, .215, 1.18, .072, B.hips, { rx: .25 }); b.ball('#d9a93a', .215, 1.265, .094, .024, .024, .024, B.hips, { metal: 1, m: 5 }); }
    if (o.horns) for (const s of [1, -1]) b.loft('#e4d8bf', [[s * .1, 1.78, 0, .03, .03], [s * .17, 1.8, 0, .026, .026], [s * .215, 1.86, .005, .018, .018], [s * .225, 1.95, .01, .002, .002]], hd, { n: 9 });
    if (o.shield) { const g = []; for (let i = 0; i <= 8; i++) { const t = i / 8, y = mixn(.72, 1.28, t); g.push([.33, y, .0, .035, Math.max(.004, .19 * Math.sqrt(Math.min(1, t * 1.55)))]); } b.loft(o.shield, g, B.foreL, { n: 14, a0: 0, a1: Math.PI }); b.box(em, .012, .4, .035, .368, 1.04, 0, B.foreL); b.box(em, .012, .035, .24, .368, 1.1, 0, B.foreL); }
    if (o.spear) { b.loft('#6b4a30', [[-.29, .0, .05, .014, .014], [-.29, 2.15, .05, .013, .013]], B.foreR, { n: 7 }); b.loft(steel, [[-.29, 2.14, .05, .016, .016], [-.29, 2.2, .05, .038, .012], [-.29, 2.4, .05, .001, .001]], B.foreR, { n: 8, metal: 1 }); } }
  if (o.fatigue) for (const [x, y, z, x2, y2, z2] of [[-.05, 1.653, .087, -.071, 1.632, .066], [-.047, 1.641, .087, -.063, 1.626, .072], [.03, 1.722, .097, .046, 1.734, .086]]) b.tube('#6e1713', [[x, y, z, .0006], [(x + x2) / 2, (y + y2) / 2, (z + z2) / 2 + .003, .0017], [x2, y2, z2, .0006]], hd, { n: 5, kind: 1 });   // égratignures
  // tenue d'empereur : bicorne à cocarde, revers blancs, boutons et épaulettes dorés
  if (o.empereur) {
    const N = '#15141c', G = '#e0b03c'; b.loft(N, [[0, 1.75, -.01, .13, .145], [0, 1.775, -.01, .24, .15], [0, 1.8, -.01, .315, .125], [0, 1.86, -.01, .265, .095], [0, 1.93, -.01, .185, .07], [0, 1.985, -.01, .09, .045], [0, 2.0, -.01, .01, .01]], hd, { n: 28 });
    for (const z of [1, -1]) b.loft(G, [[0, 1.86, -.01 + z * .012, .268, .093], [0, 1.875, -.01 + z * .012, .255, .09]], hd, { n: 28, caps: false }); b.loft('#1f3f9e', [[.0, 1.868, .1, .045, .012], [0, 1.95, .078, .045, .012]], hd, { n: 10 }); b.ball('#f4f1ea', 0, 1.91, .098, .032, .032, .012, hd, { m: 5 }); b.ball('#d3263a', 0, 1.91, .106, .017, .017, .01, hd, { m: 5 });
    b.loft('#f1ebdc', [[0, 1.0, .012, .172 * wide, .125], [0, 1.2, .014, .18 * wide, .124], [0, 1.31, .012, .2 * wide, .126], [0, 1.41, .004, .165 * wide, .1]], B.spine, { n: 12, a0: -.55, a1: .55, caps: false }); for (const s of [1, -1]) { for (let i = 0; i < 5; i++) b.ball(G, s * .072, 1.06 + i * .07, .132, .011, .011, .008, B.spine, { m: 4, metal: 1 }); b.ball(G, s * .205, 1.43, 0, .085, .026, .08, B['arm' + (s > 0 ? 'L' : 'R')], { metal: .9 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.loft(G, [[s * .215 + Math.sin(a) * .07, 1.36, Math.cos(a) * .068, .009, .009], [s * .21 + Math.sin(a) * .07, 1.43, Math.cos(a) * .066, .011, .011]], B['arm' + (s > 0 ? 'L' : 'R')], { n: 7, metal: 1 }); } }
    b.loft('#a3202e', [[0, .955, .002, .178 * wide, .137], [0, 1.02, .002, .176 * wide, .135]], B.hips, { n: 22, caps: false }); b.ball(G, .06, 1.17, .147, .026, .03, .008, B.spine, { m: 5, metal: 1 });
  }
  // armes tenues en main droite : épée (lame vers l'avant), torche ou fourche (verticales)
  if (o.sword) { const at = (d) => [-.262, .82 - d * .42, .03 + d * .91]; const P = (d, a, c) => [...at(d), a, c]; b.loft('#dfe6ee', [P(.1, .009, .034), P(.85, .008, .028), P(.97, .002, .003)], B.foreR, { n: 6, metal: 1, dir: 'z', flip: true }); { const [X, Y, Z] = at(.095); b.tube('#d9a93a', [-1, -.92, -.5, 0, .5, .92, 1].map((t) => [X, Y + t * .1, Z + t * .046 + .012 * t * t, Math.abs(t) > .95 ? .004 : .0095 + .005 * t * t]), B.foreR, { n: 8, metal: 1 }); } b.loft('#3a2518', [P(-.1, .014, .016), P(.08, .014, .016)], B.foreR, { n: 7, dir: 'z', flip: true }); b.ball('#d9a93a', ...at(-.12), .024, .024, .024, B.foreR, { m: 5, metal: 1 }); }
  if (o.torch) { b.loft('#5b3d26', [[-.262, .72, .06, .016, .016], [-.262, 1.42, .06, .022, .022]], B.foreR, { n: 7 }); b.loft('#2a1a10', [[-.262, 1.4, .06, .04, .04], [-.262, 1.56, .06, .05, .05]], B.foreR, { n: 8 }); }
  if (o.fork) { b.loft('#6b4a30', [[-.27, .05, .05, .014, .014], [-.27, 1.95, .05, .014, .014]], B.foreR, { n: 7 }); b.box('#555b62', .22, .02, .02, -.27, 1.94, .05, B.foreR); for (const d of [-.1, 0, .1]) b.loft('#7b828a', [[-.27 + d, 1.94, .05, .01, .01], [-.27 + d, 2.22, .05, .002, .002]], B.foreR, { n: 6 }); }
  if (o.basket) { b.loft('#a97f4c', [[-.33, .6, .06, .1, .12], [-.33, .74, .06, .13, .155]], B.foreR, { n: 14, shade: (a, i) => 1 + .12 * Math.sin(a * 18) }); for (const [x, z, c] of [[-.3, .02, '#b8402e'], [-.36, .08, '#d9a441'], [-.31, .13, '#6f8f3c'], [-.38, 0, '#b8402e']]) b.ball(c, x, .755, z, .042, .042, .042, B.foreR, { m: 5 }); }
  return b.geometry();
}

let MAT;
export const wet = { value: 0 };
/** Relief des matières, calculé dans l'image : trame, plis, cuir, anneaux de maille, acier martelé, mèches. */
export const RELIEF = NOISE + `
  uniform float wet; float dFade;
  float hK(vec2 u, float k){
    if (k < .5) return .0075*vn(vec2(u.x*11., u.y*4.2)) + .0022*vn(u*vec2(38.,17.)) + dFade*.00035*sin(u.x*2100.)*sin(u.y*2100.);
    if (k < 1.5) return .00022*vn(u*260.)*dFade + .00006*vn(u*50.);
    if (k < 2.5) return .0012*vn(u*85.) + .0028*vn(u*21.);
    if (k < 3.5) { vec2 q = u*vec2(88.,104.); q.x += .5*mod(floor(q.y),2.); q = fract(q)-.5; return .0035*smoothstep(.2,.0,abs(length(q*vec2(1.,.86))-.33)) + .006*vn(u*vec2(12.,7.)); }
    if (k < 4.5) return .0011*vn(u*19.) + .00006*vn(u*vec2(300.,40.))*dFade;
    if (k < 5.5) return .0016*vn(vec2(u.x*520., u.y*14.)) + .0011*vn(vec2(u.x*190., u.y*6.));
    if (k > 6.5) return .0005*vn(u*vec2(620.,70.))*dFade + .012*vn(u*vec2(6.,4.5));
    return 0.; }
  vec3 relief(vec3 N, vec3 vp, vec2 u, float k){ vec2 du = dFdx(u), dv = dFdy(u); float h = hK(u,k), hx = hK(u+du,k)-h, hy = hK(u+dv,k)-h; vec3 sx = dFdx(vp), sy = dFdy(vp), A = cross(sy,N), B2 = cross(N,sx); float d = dot(sx,A); return normalize(abs(d)*N - sign(d)*(hx*A+hy*B2)*1.35 + N*1e-12); }`;
export function material() {
  if (MAT) return MAT; MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, side: THREE.DoubleSide });
  MAT.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tNoise, wet });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float metal; attribute vec2 duv; varying float vM; varying vec3 vP; varying vec2 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = metal; vP = position; vD = duv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vM; varying vec3 vP; varying vec2 vD;' + RELIEF)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float K = floor(vM+.5); dFade = 1.-smoothstep(.0006,.0016,fwidth(vD.y)+fwidth(vD.x)); { float a = vn(vD*vec2(9.,5.)), b = vn(vD*31.), mud = smoothstep(.62,.08,vP.y+(b-.5)*.45);
          if (K < .5) { diffuseColor.rgb *= mix(.74,1.16,a)*mix(.9,1.08,b); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075,.052,.034), mud*.55); diffuseColor.rgb *= 1.-.3*wet; }
          else if (K < 1.5) diffuseColor.rgb *= mix(.93,1.06,b);
          else if (K < 2.5) { diffuseColor.rgb *= mix(.6,1.3,b); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075,.052,.034), mud*.5); }
          else if (K < 3.5) { vec2 q = vD*vec2(88.,104.); q.x += .5*mod(floor(q.y),2.); q = fract(q)-.5; float g = smoothstep(.22,.02,abs(length(q*vec2(1.,.86))-.33)); diffuseColor.rgb *= mix(mix(.62,.22+.95*g,dFade*.6+.4), 1., .12)*mix(.75,1.1,a); }
          else if (K < 4.5) { diffuseColor.rgb *= mix(.72,1.06,a); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07,.05,.035), mud*.35+.25*smoothstep(.62,.9,b)); }
          else if (K < 5.5) diffuseColor.rgb *= mix(.55,1.4,vn(vec2(vD.x*420.,vD.y*11.))); else if (K > 6.5) diffuseColor.rgb *= mix(.72,1.12,a)*mix(.88,1.08,vn(vD*vec2(420.,46.))); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = K < .5 ? mix(.93,.62,wet) : K < 1.5 ? mix(.56,.36,wet) : K < 2.5 ? mix(.6,.36,wet) : K < 3.5 ? .46 : K < 4.5 ? .24+.26*vn(vD*17.) : K < 5.5 ? mix(.52,.34,wet) : K > 6.5 ? mix(.6,.4,wet) : .08;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = K > 2.5 && K < 4.5 ? .92 : 0.;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = relief(normal, -vViewPosition, vD, K);');
  };
  return MAT;
}

/** Crée un personnage. `g.L` = [cuisse g., cuisse d., bras g., bras d.] ; `g.bone` = tous les os. */
export function makePerson(o) {
  const g = new THREE.Group(), geo = o.geometry || look(o), bones = BONES.map(([n]) => { const b = new THREE.Bone(); b.name = n; return b; }), mesh = new THREE.SkinnedMesh(geo, material());
  BONES.forEach(([, p, x, y, z], i) => { const q = p < 0 ? [0, 0, 0, 0, 0] : BONES[p]; bones[i].position.set(x - q[2], y - q[3], z - q[4]); (p < 0 ? mesh : bones[p]).add(bones[i]); });
  mesh.bind(new THREE.Skeleton(bones)); bones[B.head].scale.setScalar(o.child ? 1.42 : 1.13); bones[B.head].position.y -= .025; mesh.castShadow = mesh.receiveShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.8); g.add(mesh);
  g.headY = .37; g.bone = Object.fromEntries(bones.map((b) => [b.name, b])); g.L = [g.bone.legL, g.bone.legR, g.bone.armL, g.bone.armR]; g.mesh = mesh; g.seed = Math.random() * 100; g.look = o; g.scale.setScalar(o.scale || 1); return g;
}

/** Pose : v = part de marche (0 à 1), run = part de course, ph = phase du pas, t = temps. */
export function animate(g, v, run, ph, t) {
  const b = g.bone, S = Math.sin(ph), C = Math.cos(ph), id = 1 - v, s = g.seed, o = g.look, br = Math.sin(t * 1.7 + s), slow = Math.sin(t * .43 + s), A = mixn(.46, .82, run), long = o.role === 'dame' || o.role === 'moine' || o.role === 'roi' ? .72 : 1;
  const leg = (th, sh, ft, q, c) => { const a = -A * q * long * v - run * v * .12, k = (.1 + mixn(.85, 1.55, run) * long * Math.max(0, c) ** 1.2 + run * .15) * v; th.rotation.x = a + id * -.02; sh.rotation.x = k + id * .04; ft.rotation.x = -(a + k) * .5 * v + Math.max(0, -q) * .25 * v; };
  leg(b.legL, b.shinL, b.footL, S, C); leg(b.legR, b.shinR, b.footR, -S, -C);
  b.legL.rotation.z = id * .045; b.legR.rotation.z = -id * .045;
  b.hips.position.y = .95 + v * (Math.cos(ph * 2) * mixn(.016, .04, run) - mixn(.018, .05, run)) + id * br * .003; b.hips.position.x = v * S * -.012 + id * slow * .018;
  b.hips.rotation.set(run * v * .1, -S * .11 * v, C * .035 * v + id * slow * .02);
  b.spine.rotation.set(v * mixn(.035, .16, run) + id * br * .012, S * .2 * v + id * Math.sin(t * .31 + s) * .06, -C * .03 * v - id * slow * .02);
  const lk = Math.sin(t * .37 + s * 3) + Math.sin(t * .23 + s); b.head.rotation.set(-v * mixn(.02, .14, run) + id * Math.sin(t * .5 + s) * .05, -S * .09 * v + id * lk * .26, 0);
  const talk = id * Math.max(0, Math.sin(t * .29 + s * 2) - .45) * 1.6 * (o.role === 'chevalier' ? 0 : 1), arm = mixn(.42, .75, run);
  b.armL.rotation.set(arm * S * v + id * br * .02 - talk * .35, 0, .07 + run * v * .08); b.armR.rotation.set(-arm * S * v - id * br * .02, 0, -.07 - run * v * .08);
  b.foreL.rotation.set(-(.2 + .22 * Math.max(0, -S) + run * 1.15) * v - id * .14 - talk * (1 + .35 * Math.sin(t * 5 + s)), 0, 0); b.foreR.rotation.set(-(.2 + .22 * Math.max(0, S) + run * 1.15) * v - id * .14, 0, 0);
  if (o.basket) { b.armR.rotation.set(-.12, 0, -.12); b.foreR.rotation.x = -.35 + S * .05 * v; } if (o.spear) { b.armR.rotation.set(-.12 * id, 0, -.1); b.foreR.rotation.x = .12 * id; } if (o.shield) { b.armL.rotation.x *= .35; b.foreL.rotation.x = -.25 - run * v * .5; }
  b.capeA.rotation.x = .1 + v * mixn(.14, .3, run) + Math.sin(ph * 2) * .04 * v + id * br * .015; b.capeB.rotation.x = v * mixn(.1, .2, run) + Math.sin(ph * 2 - 1) * .07 * v + Math.sin(t * 1.3 + s) * .025;
}
/** Assis : cuisses à l'horizontale, mains sur les accoudoirs (k de 0 à 1). */
export function sit(g, k) { const b = g.bone; for (const L of ['L', 'R']) { const s = L === 'L' ? 1 : -1; b['leg' + L].rotation.x = -1.5 * k; b['shin' + L].rotation.x = 1.42 * k; b['foot' + L].rotation.x = .06 * k; b['arm' + L].rotation.x = -.35 * k; b['arm' + L].rotation.z = s * (.07 + .22 * k); b['fore' + L].rotation.x = -.14 - 1.05 * k; } }
