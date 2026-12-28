// Petit jeu de construction : les pièces sont rangées par matière, puis fusionnées (un maillage par matière).
// Une couleur s'écrit '#rrggbb' (peinture unie) ou 'matière' / 'matière:#teinte' (voir TILE dans tex.js).
import * as THREE from 'three';
import { rnd } from './world.js';
import { TILE } from './tex.js';

const col = new THREE.Color(), P = new THREE.Vector3(), N = new THREE.Vector3(), L = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), m3 = new THREE.Matrix3(), sm = new THREE.Matrix3(), q = new THREE.Quaternion(), e = new THREE.Euler();
const GRAIN = { plank: 1, beam: 1 }, cache = new Map();
const flat = (g) => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
const geo = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };
const parse = (c) => { if (typeof c !== 'string') return ['paint', c]; const [m, t] = c.split(':'); return TILE[m] ? [m, t || '#fff'] : ['paint', c]; };
const triGeo = () => flat(new THREE.ExtrudeGeometry(new THREE.Shape([[-.5, 0], [.5, 0], [0, 1]].map((p) => new THREE.Vector2(...p))), { depth: 1, bevelEnabled: false }).translate(0, 0, -.5).rotateY(Math.PI / 2));
/** Cube aux arêtes abattues : elles accrochent la lumière. */
const chanf = (w, h, d, b) => { const x = w / 2, y = h / 2, z = d / 2, s = new THREE.Shape([[-x + b, -y], [x - b, -y], [x, -y + b], [x, y - b], [x - b, y], [-x + b, y], [-x, y - b], [-x, -y + b]].map((p) => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * .9, bevelOffset: -b * .9, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -z + b); const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };
export const DETAIL = !(typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
let count = 0; const frac = (v) => v - Math.floor(v);

export class Kit {
  constructor() { this.parts = {}; this.stack = [new THREE.Matrix4()]; this.base = 0; }
  bucket(m) { return this.parts[m] ||= { p: [], n: [], u: [], c: [], b: [] }; }
  at(x, y, z, ry, fn) {
    if (this.stack.length === 1) this.base = y;
    const m = new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z);
    this.stack.push(this.stack.at(-1).clone().multiply(m)); fn(); this.stack.pop(); if (this.stack.length === 1) this.base = 0;
  }
  // P et N dans le repère courant ; u et v en mètres
  vert(b, u, v, size) {
    const S = this.stack.at(-1); P.applyMatrix4(S); N.applyMatrix3(sm.setFromMatrix4(S)).normalize();
    b.p.push(P.x, P.y, P.z); b.n.push(N.x, N.y, N.z); b.u.push(u / size, v / size); b.c.push(col.r, col.g, col.b); b.b.push(P.y - this.base);
  }
  // repère du mur : u horizontal, v vers le haut (le long de la pente pour un toit)
  frame() { if (Math.abs(N.y) > .99) { U.set(1, 0, 0); V.set(0, 0, -1); } else { U.crossVectors(UP, N).normalize(); V.crossVectors(N, U); } }
  put(g, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, R = 0, dim = null) {
    const [mat, tint] = parse(c), b = this.bucket(mat), size = TILE[mat] || 1, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, wood = GRAIN[mat];
    m4.makeRotationFromEuler(e.set(rx, ry, rz)); m3.setFromMatrix4(m4); col.set(tint);
    const s = dim || [sx, sy, sz], A = s.indexOf(Math.max(...s)), o1 = wood ? frac(++count * .618) * 5 : 0, o2 = wood ? frac(count * .377) * 5 : 0, rep = Math.max(1, Math.round(6.283 * R / size)) * size, slant = R && sy ? Math.hypot(sy, R * .8 * (g.cone || 0)) : sy;
    for (let i = 0; i < p.count; i++) {
      L.set(p.getX(i) * sx, p.getY(i) * sy, p.getZ(i) * sz); N.set(n.getX(i) / sx, n.getY(i) / sy, n.getZ(i) / sz).normalize();
      let u = 0, v = 0; const side = R && !g.cap(i);
      if (side) { u = uv.getX(i) * rep; v = uv.getY(i) * slant + (g.cone ? 0 : y - sy / 2); if (wood) [u, v] = [v, u]; }
      else if (wood) { const a = [L.x, L.y, L.z], m = [Math.abs(N.x), Math.abs(N.y), Math.abs(N.z)], D = m.indexOf(Math.max(...m)), w = [0, 1, 2].filter((k) => k !== D), f = w.includes(A) ? A : w[0]; u = a[f] + o1; v = a[w[0] === f ? w[1] : w[0]] + o2; }
      P.copy(L).applyMatrix3(m3); P.x += x; P.y += y; P.z += z; N.applyMatrix3(m3);
      if (!side && !wood && mat !== 'paint') { this.frame(); u = P.dot(U); v = P.dot(V); }
      this.vert(b, u, v, size);
    }
  }
  // y = base de la pièce
  box(c, w, h, d, x = 0, y = 0, z = 0, r = {}) { const mn = Math.min(w, h, d); if (DETAIL && /^(beam|castle)/.test(c) && mn > .06 && mn < .6) { this.put(chanf(w, h, d, Math.min(.03, mn * .16)), c, x, y + h / 2, z, 1, 1, 1, r.x, r.y, r.z, 0, [w, h, d]); return; } this.put(geo('b', () => new THREE.BoxGeometry(1, 1, 1).toNonIndexed()), c, x, y + h / 2, z, w, h, d, r.x, r.y, r.z); }
  cyl(c, rt, rb, h, x = 0, y = 0, z = 0, n = 10, r = {}) {
    const k = rb ? rt / rb : 1, R = rb || rt, N8 = n <= 8;
    const g = geo(`c${k.toFixed(2)}_${n}`, () => { const i = new THREE.CylinderGeometry(k, 1, 1, n, 1), side = n * (k > 0 ? 6 : 6); let j = i.toNonIndexed(); if (N8) j.computeVertexNormals(); j.cone = Math.abs(1 - k) > .3 ? 1 - k : 0; j.cap = (q) => q >= side; return j; });
    this.put(g, c, x, y + h / 2, z, R, h, R, r.x, r.y, r.z, R);
  }
  ball(c, r, x, y, z, sy = 1, d = 1) { const D = !d ? 0 : r < .16 ? 1 : 2, g = geo('i' + D, () => { const i = new THREE.IcosahedronGeometry(1, D); if (d) i.setAttribute('normal', i.attributes.position.clone()); return i; }); this.put(g, c, x, y, z, r, r * sy, r, rnd(0, 3) * (sy === 1), rnd(0, 3), 0); }
  tri(c, w, h, d, x, y, z) { this.put(geo('t', triGeo), c, x, y, z, w, h, d); }
  /** Polygone plan convexe ; `out` indique vers où il est tourné. */
  face(c, pts, out) {
    const [mat, tint] = parse(c), b = this.bucket(mat), size = TILE[mat] || 1, v = pts.map((p) => new THREE.Vector3(...p)), n = new THREE.Vector3();
    v.forEach((a, i) => { const d = v[(i + 1) % v.length]; n.x += (a.y - d.y) * (a.z + d.z); n.y += (a.z - d.z) * (a.x + d.x); n.z += (a.x - d.x) * (a.y + d.y); }); n.normalize();
    if (n.x * out[0] + n.y * out[1] + n.z * out[2] < 0) { v.reverse(); n.negate(); }
    col.set(tint);
    for (let i = 1; i < v.length - 1; i++) for (const a of [v[0], v[i], v[i + 1]]) { N.copy(n); this.frame(); P.copy(a); this.vert(b, P.dot(U), P.dot(V), size); }
  }
  /** Forme 2D (avec trous) épaissie vers +z. */
  extrude(c, pts, holes, depth, x = 0, y = 0, z = 0) {
    const v2 = (l) => l.map((p) => new THREE.Vector2(...p)), s = new THREE.Shape(v2(pts)); s.holes = holes.map((h) => new THREE.Path(v2(h)));
    this.put(flat(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false })), c, x, y, z, 1, 1, 1);
  }
  geometry(m = 'paint') {
    const b = this.bucket(m), g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    f('position', b.p, 3); f('normal', b.n, 3); f('color', b.c, 3); if (m !== 'paint') { f('uv', b.u, 2); f('base', b.b, 1); } return g;
  }
  /** Maillage des seules pièces peintes. */
  mesh(mat) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = true; return m; }
  /** Un maillage par matière ; avec `cell`, découpés en cases pour ne dessiner que ce qui est à l'écran. */
  meshes(mats, cell) {
    if (cell) { const all = new THREE.Group(), cells = new Map(); for (const n in this.parts) { const b = this.parts[n]; for (let i = 0; i < b.p.length; i += 9) { const key = Math.round((b.p[i] + b.p[i + 3] + b.p[i + 6]) / 3 / cell) + ',' + Math.round((b.p[i + 2] + b.p[i + 5] + b.p[i + 8]) / 3 / cell); let k = cells.get(key); if (!k) cells.set(key, k = new Kit()); const o = k.bucket(n), v = i / 3; for (let q = 0; q < 9; q++) { o.p.push(b.p[i + q]); o.n.push(b.n[i + q]); o.c.push(b.c[i + q]); } for (let q = 0; q < 6; q++) o.u.push(b.u[v * 2 + q]); for (let q = 0; q < 3; q++) o.b.push(b.b[v + q]); } } for (const k of cells.values()) all.add(k.meshes(mats)); return all; } const all = new THREE.Group(); for (const n in this.parts) { const m = new THREE.Mesh(this.geometry(n), mats[n]); m.castShadow = m.receiveShadow = true; all.add(m); } return all; }
}
export const WOOD = 'beam', IRON = '#2f3338', GLASS = '#26313c', FIRE = '#ff7a2a', GOLD = '#d9a93a';
