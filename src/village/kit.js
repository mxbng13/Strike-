// Petit jeu de construction : pièces simples de couleur unie, fusionnées en un seul maillage.
import * as THREE from 'three';
import { rnd, pick } from './world.js';

const col = new THREE.Color(), v = new THREE.Vector3(), m4 = new THREE.Matrix4();
const cache = new Map();
const geo = (k, make) => { if (!cache.has(k)) { const g = make(); cache.set(k, g.index ? g.toNonIndexed() : g); } return cache.get(k); };
const triGeo = () => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-.5, 0], [.5, 0], [0, 1]].map((p) => new THREE.Vector2(...p))), { depth: 1, bevelEnabled: false });
  return g.translate(0, 0, -.5).rotateY(Math.PI / 2);   // faîtage selon x
};

export class Kit {
  constructor() { this.pos = []; this.col = []; this.stack = [new THREE.Matrix4()]; }
  at(x, y, z, ry, fn) {
    const m = new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z);
    this.stack.push(this.stack.at(-1).clone().multiply(m)); fn(); this.stack.pop();
  }
  put(g, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    m4.compose(v.set(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)).premultiply(this.stack.at(-1));
    col.set(c);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m4); this.pos.push(v.x, v.y, v.z); this.col.push(col.r, col.g, col.b); }
  }
  // y = base de la pièce
  box(c, w, h, d, x = 0, y = 0, z = 0, r = {}) { this.put(geo('b', () => new THREE.BoxGeometry(1, 1, 1)), c, x, y + h / 2, z, w, h, d, r.x, r.y, r.z); }
  cyl(c, rt, rb, h, x = 0, y = 0, z = 0, n = 10, r = {}) { const k = rb ? rt / rb : 1, R = rb || rt; this.put(geo(`c${k.toFixed(2)}_${n}`, () => new THREE.CylinderGeometry(k, 1, 1, n)), c, x, y + h / 2, z, R, h, R, r.x, r.y, r.z); }
  ball(c, r, x, y, z, sy = 1, d = 1) { this.put(geo('i' + d, () => new THREE.IcosahedronGeometry(1, d)), c, x, y, z, r, r * sy, r, rnd(0, 3), rnd(0, 3), 0); }
  tri(c, w, h, d, x, y, z) { this.put(geo('t', triGeo), c, x, y, z, w, h, d); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals(); return g;
  }
  mesh(mat) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = true; return m; }
}

const WOOD = '#6b4428', STONE = '#a9a39a', CASTLE_STONE = '#c3bcb0', GLASS = '#ffd98a', PLASTER = ['#f3e4c4', '#efd9b0', '#f6ecd8', '#e8cfa8'];

/** Toit à deux pans : deux dalles et un faîtage. */
export function roof(k, c, w, d, y, rh, ov = 0.5) {
  const a = Math.atan2(rh, d / 2), zE = d / 2 + ov, yE = y - ov * rh / (d / 2), L = Math.hypot(zE, y + rh - yE);
  for (const s of [1, -1]) k.box(c, w + 0.8, 0.22, L, 0, (yE + y + rh) / 2 - 0.05, s * zE / 2, { x: s * a });
  k.box(new THREE.Color(c).multiplyScalar(0.7), w + 0.9, 0.24, 0.45, 0, y + rh - 0.02, 0);
}
export function win(k, g, x, y, z, ry, w = 0.75, h = 0.9) {
  k.at(x, y, z, ry, () => { k.box(WOOD, w + 0.2, h + 0.2, 0.1, 0, -0.1, 0.02); g.stack = k.stack; g.box(GLASS, w, h, 0.06, 0, 0, 0.07); });
}
/** Maison, façade vers +z. */
export function house(k, g, o) {
  const { w, d, h, roof: rc, kind } = o, wall = kind === 'cabin' ? '#8a5a35' : kind === 'forge' ? '#b8afa2' : pick(PLASTER), rh = d * 0.62;
  const sh = pick(['#3f7f86', '#5b7f45', '#a8453a', '#4c6396']);
  k.box(STONE, w + 0.25, 0.9, d + 0.25, 0, -0.4, 0);
  k.box(wall, w, h, d, 0, 0.3, 0); k.tri(wall, w - 0.05, rh, d, 0, h + 0.3, 0);
  const H = h + 0.3;
  for (const sx of [1, -1]) for (const sz of [1, -1]) k.box(WOOD, 0.3, h, 0.3, sx * w / 2, 0.3, sz * d / 2);
  roof(k, rc, w, d, H, rh);
  // porte et fenêtres
  k.box(WOOD, 1.3, 1.95, 0.16, 0, 0.1, d / 2 + 0.04); k.box(sh, 1, 1.75, 0.14, 0, 0.1, d / 2 + 0.09); k.ball('#e8c25a', 0.07, 0.35, 0.95, d / 2 + 0.2, 1, 0);
  k.box(STONE, 1.6, 0.25, 0.7, 0, -0.08, d / 2 + 0.4);
  k.box(rc, 1.7, 0.12, 0.8, 0, 2.2, d / 2 + 0.4, { x: 0.35 });
  for (const s of [1, -1]) { win(k, g, s * w * 0.32, 1.15, d / 2, 0); win(k, g, s * w * 0.27, 1.15, -d / 2, Math.PI); win(k, g, s * w / 2, 1.15, 0, s * Math.PI / 2); win(k, g, s * w / 2, H + 0.25, 0.45, s * Math.PI / 2, 0.5, 0.6); }
  if (h > 3.5) for (const x of [-w * 0.24, w * 0.24, 0]) { win(k, g, x, 3.15, d / 2, 0); if (x) win(k, g, x, 3.15, -d / 2, Math.PI); }
  // cheminée
  const cx = w * 0.28, cz = -d * 0.2, top = H + rh + 0.7;
  k.box(kind === 'forge' ? '#7d766c' : '#a0614a', 0.8, top - H + 0.4, 0.8, cx, H - 0.4, cz); k.box(STONE, 1, 0.22, 1, cx, top, cz);
  // enseignes
  const sign = { tavern: '#e0a12e', bakery: '#e9b872', forge: '#4a4f58' }[kind];
  if (sign) {
    k.box(WOOD, 0.12, 0.12, 1.1, w * 0.45, 2.7, d / 2 + 0.55); k.box(sign, 0.1, 0.75, 0.75, w * 0.45, 1.9, d / 2 + 0.7);
  }
  if (kind === 'forge') { k.at(-w / 2 - 1.2, 0, 1, 0, () => { k.cyl(WOOD, .35, .4, .6, 0, 0, 0, 8); k.box('#3b4048', .4, .3, .9, 0, .6, 0); k.box('#3b4048', .3, .2, .3, 0, .85, .5); }); g.stack = k.stack; k.box('#7d766c', 1.4, 1, 1.4, -w / 2 - 1.2, 0, -1); g.box('#ff7a2a', 0.9, .15, .9, -w / 2 - 1.2, .95, -1); }
  if (kind === 'tavern') for (let i = 0; i < 3; i++) barrel(k, w / 2 + 0.7, -1 + i * 0.95);
  return { x: cx, y: top + 0.3, z: cz };
}
export function barrel(k, x, z) { k.cyl('#94603a', .36, .32, .45, x, 0, z, 9); k.cyl('#94603a', .32, .36, .45, x, .45, z, 9); k.cyl('#4a4f58', .38, .38, .08, x, .41, z, 9); }
export function crate(k, x, z, s = .8, y = 0) { k.box('#b98a55', s, s, s, x, y, z, { y: rnd(-.3, .3) }); k.box('#8a5f36', s * .8, .05, s * .8, x, y + s, z); }
/** Toit conique en ardoises. */
export function spire(k, c, r, h, x, y, z, n = 12) {
  k.cyl(c, .01, r * 1.1, h, x, y, z, n);
  k.ball('#f0c44c', 0.18, x, y + h + 0.1, z);
}
export function tower(k, g, x, z, r, h, rc, y = 0) {
  k.cyl('#a39c90', r * 1.06, r * 1.22, 1.6, x, y - .6, z, 14); k.cyl(CASTLE_STONE, r, r, h, x, y, z, 14);
  k.cyl('#a39c90', r * 1.2, r * 1.02, .6, x, y + h - .5, z, 14);
  const n = Math.round(r * 5); for (let i = 0; i < n; i++) { const a = i / n * 6.283; k.box(CASTLE_STONE, .62, .75, .4, x + Math.sin(a) * r * 1.08, y + h + .05, z + Math.cos(a) * r * 1.08, { y: a }); }
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + .78 * (r < 2 ? 0 : 1); win(k, g, x + Math.sin(a) * r, y + h * .68, z + Math.cos(a) * r, a, .38, .95); }
  if (rc) { k.cyl(CASTLE_STONE, r * .82, r * .82, 1.3, x, y + h, z, 12); spire(k, rc, r * 1.12, r * 2.1, x, y + h + 1.2, z); return y + h + 1.2 + r * 2.1; }
  return y + h;
}
/** Rempart crénelé entre deux points (axe x ou z). */
export function rampart(k, x0, z0, x1, z1, h, t = 1.7) {
  const L = Math.hypot(x1 - x0, z1 - z0);
  k.at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), () => {
    k.box('#a39c90', L, 1.5, t + .4, 0, -.6, 0); k.box(CASTLE_STONE, L, h, t, 0, 0, 0);
    k.box('#a39c90', L, .25, t + .35, 0, h - .2, 0);
    const n = Math.floor(L / 1.25); for (let i = 0; i < n; i++) for (const s of [1, -1]) k.box(CASTLE_STONE, .72, .7, .32, -L / 2 + (i + .5) * L / n, h, s * (t / 2 + .02));
  });
}
export { WOOD, STONE, CASTLE_STONE, GLASS };
