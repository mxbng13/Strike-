// Cheval blanc harnaché, articulé (jambes, encolure, queue), avec la pose cabrée. Il regarde vers +z ; garrot à environ 1,5 m.
import * as THREE from 'three';
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
/** Tube lisse le long de points [y, z, rayon, largeur ?] dans le plan du cheval. */
function tube(color, pts, x = 0, n = 16, sub = 5, a0 = 0, a1 = Math.PI * 2) {
  const P = [], g = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sub; k++) P.push([0, 1, 2, 3].map((q) => cr(g(i - 1)[q] ?? 1, g(i)[q] ?? 1, g(i + 1)[q] ?? 1, g(i + 2)[q] ?? 1, k / sub))); P.push([0, 1, 2, 3].map((q) => pts.at(-1)[q] ?? 1));
  const v = [], ix = []; P.forEach(([y, z, r, w], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ny = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; for (let j = 0; j <= n; j++) { const t = a0 + (a1 - a0) * j / n, s = Math.sin(t) * r * w, c = Math.cos(t) * r; v.push(x + s, y + ny * c, z + nz * c); } });
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  if (a1 - a0 > 6) for (const e of [0, P.length - 1]) { const c = v.length / 3; v.push(x, P[e][0], P[e][1]); for (let j = 0; j < n; j++) { const s = e * (n + 1) + j; e ? ix.push(s, s + 1, c) : ix.push(s + 1, s, c); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setIndex(ix); q.computeVertexNormals(); const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color, roughness: .75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
}
export function makeHorse(coat = '#ece6da') {
  const g = new THREE.Group(), body = new THREE.Group(), add = (p, ...m) => { p.add(...m); return p; }, joint = (p, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); p.add(j); return j; }; g.add(body);
  const MANE = '#c9c2b6', LEATHER = '#4a2a1a', GOLD = '#e0b03c', RED = '#a3202e', HOOF = '#3a322c';
  add(body, tube(coat, [[1.24, -.98, .1], [1.24, -.86, .26], [1.25, -.62, .32], [1.2, -.2, .33], [1.17, .2, .33], [1.22, .52, .3], [1.24, .7, .18], [1.24, .76, .05]], 0, 22));
  add(body, tube(RED, [[1.22, -.62, .345], [1.21, -.2, .352], [1.19, .2, .35]], 0, 20, 5, -1.75, 1.75), tube(GOLD, [[1.22, -.66, .348], [1.22, -.61, .352]], 0, 20, 2, -1.75, 1.75), tube(GOLD, [[1.19, .19, .354], [1.19, .24, .35]], 0, 20, 2, -1.75, 1.75), tube(LEATHER, [[1.5, -.42, .1, 2], [1.51, -.2, .075, 2.4], [1.55, .06, .1, 1.8]], 0, 16), tube(LEATHER, [[1.18, -.02, .347], [1.18, .05, .347]], 0, 20, 2));
  const neck = joint(body, 0, 1.3, .5); add(neck, tube(coat, [[-.12, -.06, .27, .8], [.1, .12, .25, .72], [.36, .3, .19, .7], [.6, .42, .145, .75], [.72, .48, .11, .8]], 0, 18), tube(MANE, [[.16, -.14, .07, .4], [.42, .08, .1, .35], [.66, .25, .1, .35], [.84, .38, .07, .5], [.86, .5, .03, .6]], 0, 10));
  const head = joint(neck, 0, .68, .46); add(head, tube(coat, [[.1, -.08, .07], [.07, .02, .135, .8], [-.02, .16, .125, .78], [-.14, .32, .085, .85], [-.24, .45, .075, .95], [-.29, .51, .045, 1]], 0, 18), tube('#8f8880', [[-.22, .44, .079, .97], [-.28, .505, .055, 1], [-.3, .525, .02, 1]], 0, 14), tube(LEATHER, [[-.12, .29, .098, .87], [-.14, .32, .094, .88]], 0, 16, 2), tube(LEATHER, [[.09, -.01, .14, .82], [.07, .03, .143, .82]], 0, 16, 2));
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.024, 10, 8), new THREE.MeshStandardMaterial({ color: '#1a120e', roughness: .2 })); e.position.set(s * .092, .05, .13); const o = tube(coat, [[0, 0, .035, .6], [.07, .0, .035, .5], [.15, .015, .004]], 0, 8, 3); o.position.set(s * .06, .15, -.01); o.rotation.z = -s * .2; const r = tube(LEATHER, [[-.18, .4, .008], [-.2, .1, .008], [-.02, -.42, .008], [.2, -.62, .008]], s * .1, 5); head.add(e, o, r); }
  const tail = joint(body, 0, 1.34, -.96); add(tail, tube(MANE, [[0, .04, .05], [-.05, -.12, .08], [-.35, -.24, .1, .8], [-.72, -.27, .075, .7], [-.95, -.24, .01]], 0, 10));
  const legs = []; for (const f of [1, 0]) for (const s of [1, -1]) { const up = joint(body, s * .17, f ? 1.12 : 1.16, f ? .5 : -.68), low = joint(up, 0, f ? -.52 : -.54, f ? 0 : -.06), foot = joint(low, 0, -.44, f ? .0 : .02); add(up, tube(coat, f ? [[.12, 0, .13, .8], [-.1, 0, .13, .75], [-.35, 0, .082], [-.52, 0, .066], [-.56, 0, .05]] : [[.1, .06, .2, .6], [-.14, .05, .17, .65], [-.38, -.02, .095], [-.54, -.06, .07], [-.58, -.06, .05]], 0, 14)); add(low, tube(coat, [[.03, 0, .06], [-.1, 0, .053], [-.32, 0, .045], [-.42, 0, .056]], 0, 12)); add(foot, tube(HOOF, [[.0, 0, .05], [-.06, .02, .064], [-.12, .03, .076]], 0, 12)); legs.push({ up, low, foot, f, s }); }
  const seat = joint(body, 0, .68, -.16); Object.assign(g, { body, neck, head, tail, legs, seat }); return g;
}
/** k : 0 = arrêté, 1 = cabré ; t : temps. */
export function poseHorse(h, t, k = 0) {
  const b = Math.sin(t * 3.1), a = -(.72 + .06 * b) * k, py = 0, pz = -.66; h.body.rotation.x = a; h.body.position.set(0, py - (py * Math.cos(a) - pz * Math.sin(a)) - .02 * k, pz - (py * Math.sin(a) + pz * Math.cos(a)));
  h.neck.rotation.x = .12 * Math.sin(t * .9) * (1 - k) + k * (.28 + .06 * b); h.head.rotation.x = .1 * Math.sin(t * .9 + 1) + k * .3; h.tail.rotation.x = -.15 + .1 * Math.sin(t * 1.7) + k * .5; h.tail.rotation.z = .2 * Math.sin(t * 1.3);
  for (const l of h.legs) { const q = Math.sin(t * 6 + l.s * 1.5); if (l.f) { l.up.rotation.x = k * (-.95 + .28 * q); l.low.rotation.x = k * (1.5 - .3 * q); l.foot.rotation.x = k * .5; } else { l.up.rotation.x = k * .42; l.low.rotation.x = k * .2; l.foot.rotation.x = 0; l.up.position.z = -.68; } }
}
/** À cheval : cuisses écartées, dos droit même quand la monture se cabre. */
export function ride(p, k = 0) { const b = p.bone; for (const [L, s] of [['L', 1], ['R', -1]]) { b['leg' + L].rotation.set(-.85, 0, s * .62); b['shin' + L].rotation.set(.95, 0, -s * .3); b['foot' + L].rotation.set(-.15, 0, 0); } b.hips.rotation.set(0, 0, 0); b.spine.rotation.x = .1 + .38 * k; b.armL.rotation.set(-.65, 0, .1); b.foreL.rotation.set(-.55, 0, 0); b.capeA.rotation.x = .35 + .35 * k; b.capeB.rotation.x = .3 + .2 * k; }
/** Galop : p avance d'un tour par foulée. */
export function gallopHorse(h, p) {
  const s = Math.sin(p), c = Math.cos(p); h.body.rotation.x = .1 * s; h.body.position.set(0, .1 + .1 * c, 0); h.neck.rotation.x = .22 - .16 * s; h.head.rotation.x = -.12 + .1 * s; h.tail.rotation.set(.75 + .15 * c, 0, .1 * s);
  for (const l of h.legs) { const q = p + (l.f ? 0 : 2.4) + l.s * .35, S = Math.sin(q), C = Math.cos(q); l.up.rotation.x = l.f ? -.15 - .8 * S : .1 - .75 * S; l.low.rotation.x = (l.f ? 1.25 : 1.0) * Math.max(0, C) ** 1.3 + .08; l.foot.rotation.x = .6 * Math.max(0, C); }
}
