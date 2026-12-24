// Arbres, buissons, herbes et cultures : cartes de feuillage dessinées au démarrage et instanciées.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { rnd } from './world.js';

function leafTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), R = rnd;
  const leaf = (px, py, l, w, a, f) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = f; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(w, l * .45, 0, l); x.quadraticCurveTo(-w, l * .45, 0, 0); x.fill(); x.restore(); };
  const g = (l, s = 34, h = 88) => `hsl(${h + R(-10, 10)} ${s}% ${l}%)`;
  if (kind === 'leaf') for (let i = 0; i < 520; i++) { const a = R(0, 6.283), r = Math.sqrt(R()) * 100, t = i / 520; leaf(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, R(17, 27), R(7, 11), R(0, 6.283), g(17 + t * 27 + R(-6, 6))); }
  if (kind === 'pine') { x.strokeStyle = '#4a3422'; x.lineWidth = 5; x.beginPath(); x.moveTo(128, 4); x.lineTo(128, 236); x.stroke(); for (let i = 0; i < 1500; i++) { const y = R(6, 244), w = (1 - y / 262) * 96 + 12, u = R(-1, 1), t = i / 1500; x.strokeStyle = `hsl(${R(105, 135)} 30% ${18 + t * 24}%)`; x.lineWidth = 2.4; x.beginPath(); const px = 128 + u * w, py = y - Math.abs(u) * 10 + 8; x.moveTo(px, py); x.lineTo(px + Math.sign(u) * R(4, 12), py + R(8, 20)); x.stroke(); } }
  if (kind === 'grass' || kind === 'wheat') for (let i = 0; i < 95; i++) { const px = R(24, 232), h = R(110, 235), b = R(-34, 34), w = kind === 'wheat' ? 3 : 6, f = kind === 'wheat' ? `hsl(${R(38, 46)} 62% ${R(46, 66)}%)` : `hsl(${R(74, 100)} 42% ${R(26, 50)}%)`; x.fillStyle = f; x.beginPath(); x.moveTo(px - w, 256); x.quadraticCurveTo(px, 256 - h * .6, px + b, 256 - h); x.quadraticCurveTo(px + w, 256 - h * .5, px + w, 256); x.fill(); if (kind === 'wheat') { x.beginPath(); x.ellipse(px + b, 256 - h, 6, 20, b / 90, 0, 7); x.fill(); } }
  // le vert déborde sous les pixels transparents : pas de liseré sombre
  const im = x.getImageData(0, 0, 256, 256), d = im.data, F = { leaf: [70, 84, 44], pine: [44, 70, 44], grass: [96, 118, 50], wheat: [205, 165, 84] }[kind];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 128) { d[i] = F[0]; d[i + 1] = F[1]; d[i + 2] = F[2]; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), 256, 256, THREE.RGBAFormat); t.flipY = true; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export function natureMaterials(mats) {
  for (const n of ['leaf', 'pine', 'grass', 'wheat']) {
    const m = mats['n_' + n] = new THREE.MeshStandardMaterial({ map: leafTexture(n), alphaTest: .38, side: THREE.DoubleSide, vertexColors: true, roughness: .95 });
    // l'envers d'une carte garde la même normale : feuillage doux, sans facettes noires
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '').replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;')); };
  }
}
/** Accumule des cartes : centre, axes largeur/hauteur, normale d'éclairage, nuance. */
class Cards {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  add(o, a, b, n, s = 1) { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { this.p.push(o.x + a.x * i + b.x * j, o.y + a.y * i + b.y * j, o.z + a.z * i + b.z * j); this.n.push(n.x, n.y, n.z); this.u.push(i / 2 + .5, j / 2 + .5); this.c.push(s, s, s); } }
  geo() { const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); return g; }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function clump(k, cx, cy, cz, rx, ry, n, size) {
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), d = V(Math.cos(a) * r, y, Math.sin(a) * r), f = rnd(.72, 1), o = V(cx + d.x * rx * f, cy + d.y * ry * f, cz + d.z * rx * f), t = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).add(d.clone().multiplyScalar(1.1)).normalize(), A = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).cross(t).normalize(), B = t.clone().cross(A), s = size * rnd(.8, 1.2);
    k.add(o, A.multiplyScalar(s), B.multiplyScalar(s), d.clone().add(V(0, .45, 0)).normalize(), .5 + .5 * Math.min(1, (d.y + 1) * .55 + .15)); }
}
/** Un arbre : bois (kit) et feuillage (cartes). `far` = version légère. */
export function treeGeo(kind, far) {
  const k = new Kit(), c = new Cards(), n = far ? .3 : 1, z = far ? 1.75 : 1;
  if (kind === 'pine') {
    k.cyl('bark', .06, .24, 6.6, 0, -.2, 0, 7);
    const L = far ? 6 : 12; for (let i = 0; i < L; i++) { const t = i / (L - 1), R = 1.95 * (1 - t) ** .85 + .28, y = 1.1 + t * 5.6, m = far ? 4 : Math.round(8 - t * 3); for (let j = 0; j < m; j++) { const a = j / m * 6.283 + i * 1.3 + rnd(-.2, .2), S = Math.cos(a), C = Math.sin(a), dr = .5 - t * .15, o = V(S * R * .5, y - dr * R * .5, C * R * .5), out = V(S * R * .56, -dr * R * .56, C * R * .56), w = V(-C, 0, S).multiplyScalar(R * (far ? .62 : .44)); c.add(o, w, out.negate(), V(S * .7, .8, C * .7).normalize(), .62 + .4 * t); } }
  } else {
    const birch = kind === 'birch', H = birch ? 4.3 : 3.6; k.cyl(birch ? 'bark:#ffffff' : 'bark', birch ? .1 : .16, birch ? .17 : .3, H, 0, -.2, 0, 8);
    if (!far) for (let i = 0; i < 4; i++) { const a = i * 1.6 + .4; k.cyl(birch ? 'bark:#ffffff' : 'bark', .05, .1, 1.7, Math.cos(a) * .55, 1.9 + i * .22, Math.sin(a) * .55, 6, { z: -Math.cos(a) * .75, x: Math.sin(a) * .75 }); }
    if (birch) { clump(c, 0, 3.9, 0, 1.15, 1.9, 60 * n | 0, .55 * z); }
    else { clump(c, 0, 3.9, 0, 1.75, 1.35, 62 * n | 0, .68 * z); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .5; clump(c, Math.cos(a) * 1.05, 3.1 + (i % 2) * .5, Math.sin(a) * 1.05, .95, .8, 18 * n | 0, .6 * z); } }
  }
  return { bark: k.geometry('bark'), leaves: c.geo(), mat: kind === 'pine' ? 'n_pine' : 'n_leaf' };
}
export function bushGeo() { const c = new Cards(); clump(c, 0, .42, 0, .55, .45, 26, .3); return c.geo(); }
export function tuftGeo(h = .5, w = .4, n = 3) { const c = new Cards(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI; c.add(V(0, h / 2 - .03, 0), V(Math.cos(a) * w, 0, Math.sin(a) * w), V(0, h / 2, 0), V(0, 1, 0)); } return c.geo(); }
export function rockGeo() { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = 1 + .22 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.z * 2.7) + .14 * Math.sin(v.y * 5 + v.x * 4); v.multiplyScalar(s); v.y = Math.max(-.3, v.y * .7); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); const k = new Kit(); k.put(g, 'rock', 0, .15, 0, .6, .6, .6); return k.geometry('rock'); }
