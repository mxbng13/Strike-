// Dragon noir : corps déformé image par image le long d'une colonne vertébrale, ailes à membrane, gueule articulée.
// Il regarde vers +z ; environ 26 m de long et 30 m d'envergure. Tout dépend seulement des paramètres de pose().
import * as THREE from 'three';
import { tNoise, NOISE } from '/src/village/tex.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { const u = cl((v - a) / (b - a)); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u;
export function makeDragon() {
  const g = new THREE.Group(), RINGS = 84, SEG = 18, LT = 12.5, LB = 5.2, LN = 6.4, TOT = LT + LB + LN;
  // écailles : motif en quinconce calculé dans la matière
  const skin = (color, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: .46, metalness: .18, side: THREE.DoubleSide, vertexColors: !!o.vc, emissive: '#ff3a08', emissiveIntensity: 0 }); m.onBeforeCompile = (s) => { s.uniforms.tNoise = tNoise; s.uniforms.chaud = m.userData.chaud; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvS = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; uniform float chaud;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = vS*vec2(${o.sx || 26}.,${o.sy || 74}.); q.x += .5*mod(floor(q.y),2.); vec2 f = fract(q)-.5; float d = length(f*vec2(1.,.9)+vec2(0.,.22)); float e = smoothstep(.62,.3,d); diffuseColor.rgb *= ${o.flat ? '.8+.4*fbm(vS*9.)' : '.42+.95*e'}; diffuseColor.rgb *= .75+.5*fbm(vS*vec2(7.,18.)); }`); }; m.userData.chaud = { value: 0 }; return m; };
  const uvStd = (q) => { if (!q.attributes.uv) { const n = q.attributes.position.count; q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); } return q; };
  const M = skin('#ffffff', { vc: 1 }), DARK = skin('#3a3036', { sx: 8, sy: 10 }), BONE = new THREE.MeshStandardMaterial({ color: '#b9a98c', roughness: .5 }), WEB = new THREE.MeshStandardMaterial({ color: '#5a1a18', roughness: .7, side: THREE.DoubleSide, emissive: '#7a1406', emissiveIntensity: .25, vertexColors: true });
  // ---- corps ----
  const bq = new THREE.BufferGeometry(), nP = (RINGS + 1) * (SEG + 1), P = new THREE.BufferAttribute(new Float32Array(nP * 3), 3), Nn = new THREE.BufferAttribute(new Float32Array(nP * 3), 3), C = new Float32Array(nP * 3), U = new Float32Array(nP * 2), ix = [];
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SEG; j++) { const k = i * (SEG + 1) + j, a = j / SEG * Math.PI * 2, belly = ss(.35, .85, -Math.cos(a)); U.set([j / SEG, i / RINGS], k * 2); C.set([lerp(.085, .34, belly), lerp(.068, .085, belly), lerp(.08, .045, belly)], k * 3); if (i < RINGS && j < SEG) ix.push(k, k + 1, k + SEG + 1, k + 1, k + SEG + 2, k + SEG + 1); }
  bq.setAttribute('position', P); bq.setAttribute('normal', Nn); bq.setAttribute('color', new THREE.BufferAttribute(C, 3)); bq.setAttribute('uv', new THREE.BufferAttribute(U, 2)); bq.setIndex(ix); const body = new THREE.Mesh(bq, M); g.add(body);
  const rad = (s) => { const d = s * TOT; if (d < LT) return .06 + 1.02 * (d / LT) ** 1.45; if (d < LT + LB) { const u = (d - LT) / LB; return 1.08 + .62 * Math.sin(Math.PI * u * .92) * 1; } const u = (d - LT - LB) / LN; return lerp(1.2, .52, ss(0, .75, u)); };
  // épines du dos
  const SP = 30, spq = new THREE.ConeGeometry(.16, 1, 5); spq.translate(0, .5, 0); spq.scale(.55, 1, 1.35); const spikes = new THREE.InstancedMesh(spq, BONE, SP); g.add(spikes);
  const dart = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.9, 4).scale(1, 1, .25).rotateX(-Math.PI / 2), DARK); g.add(dart);
  // ---- tête ----
  const head = new THREE.Group(), jaw = new THREE.Group(); g.add(head); head.add(jaw);
  const lathe = (rings, m, n = 14) => { const p = [], uv = [], id = []; rings.forEach(([y, z, w, h], i) => { for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = .78; p.push(Math.sign(s) * Math.abs(s) ** e * w, y + Math.sign(c) * Math.abs(c) ** e * h, z); uv.push(j / n, i / rings.length); } }); for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; id.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(id); q.computeVertexNormals(); return new THREE.Mesh(q, m); };
  head.add(lathe([[0, -.55, .4, .42], [.1, -.1, .68, .56], [.16, .35, .72, .52], [.1, .85, .52, .38], [.04, 1.5, .4, .27], [.05, 2.05, .38, .25], [.02, 2.4, .26, .18], [0, 2.52, .02, .02]], DARK));
  jaw.position.set(0, -.2, .1); jaw.add(lathe([[-.05, -.2, .5, .2], [-.12, .4, .5, .17], [-.12, 1.2, .34, .13], [-.08, 1.95, .28, .12], [-.04, 2.2, .02, .02]], DARK));
  const gorge = new THREE.MeshBasicMaterial({ color: '#ff7a1c', transparent: true, opacity: 0, toneMapped: false }), th = new THREE.Mesh(new THREE.SphereGeometry(.34, 10, 8), gorge); th.scale.set(1, .5, 2.4); th.position.set(0, -.14, .9); head.add(th);
  const cone = (par, r, h, x, y, z, rx, rz = 0, m = BONE) => { const c = new THREE.Mesh(uvStd(new THREE.ConeGeometry(r, h, 7).translate(0, h / 2, 0)), m); c.position.set(x, y, z); c.rotation.set(rx, 0, rz); par.add(c); return c; };
  const eyes = new THREE.MeshBasicMaterial({ color: '#ffb327', toneMapped: false }), pup = new THREE.MeshBasicMaterial({ color: '#120402' });
  for (const s of [1, -1]) {
    cone(head, .2, 2.1, s * .42, .42, -.1, -1.95, -s * .28); cone(head, .13, 1.2, s * .62, .2, -.1, -1.8, -s * .7); cone(head, .1, .8, s * .62, -.1, -.05, -1.7, -s * 1.1); cone(head, .09, .5, s * .2, .3, 2.0, -.6, 0);
    const br = new THREE.Mesh(uvStd(new THREE.SphereGeometry(.3, 10, 8)), DARK); br.scale.set(.6, .5, 1.5); br.position.set(s * .5, .5, .62); br.rotation.set(.25, 0, -s * .35); head.add(br);
    const e = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10), eyes); e.scale.set(.6, .8, 1.25); e.position.set(s * .58, .32, .72); e.rotation.y = s * .35; const p = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), pup); p.scale.set(.35, 1.35, .35); p.position.set(s * .67, .33, .8); head.add(e, p);
    for (let i = 0; i < 7; i++) { cone(head, .06, .3 + (i % 3 === 0 ? .16 : 0), s * lerp(.5, .27, i / 6), -.12, .75 + i * .25, Math.PI, 0); cone(jaw, .05, .24 + (i % 3 === 1 ? .14 : 0), s * lerp(.42, .22, i / 6), .02, .6 + i * .23, 0, 0); }
  }
  // ---- ailes ----
  const wing = (s) => {
    const n = 5, bones = [], add = (r0, r1, m = DARK) => { const b = new THREE.Mesh(uvStd(new THREE.CylinderGeometry(r1, r0, 1, 8).translate(0, .5, 0)), m); g.add(b); bones.push(b); return b; }; add(.42, .28); add(.28, .2); for (let i = 0; i < n; i++) add(.13, .03);
    const RU = 7, RV = 7, vq = new THREE.BufferGeometry(), cells = n, cnt = cells * (RU + 1) * (RV + 1), p = new THREE.BufferAttribute(new Float32Array(cnt * 3), 3), col = new Float32Array(cnt * 3), id = []; for (let c = 0; c < cells; c++) for (let i = 0; i <= RU; i++) for (let j = 0; j <= RV; j++) { const k = (c * (RU + 1) + i) * (RV + 1) + j, d = .55 + .45 * Math.sin(j / RV * Math.PI) + .2 * (i / RU); col.set([d, d * .95, d * .95], k * 3); if (i < RU && j < RV) id.push(k, k + 1, k + RV + 1, k + 1, k + RV + 2, k + RV + 1); }
    vq.setAttribute('position', p); vq.setAttribute('color', new THREE.BufferAttribute(col, 3)); vq.setIndex(id); const web = new THREE.Mesh(vq, WEB); g.add(web); const claw = cone(g, .14, .8, 0, 0, 0, 0);
    const up = V(0, 1, 0), d = V(0, 0, 0), place = (b, a, z) => { d.subVectors(z, a); const l = d.length() || 1e-4; b.position.copy(a); b.quaternion.setFromUnitVectors(up, d.divideScalar(l)); b.scale.set(1, l, 1); };
    return (root, flap, fold, back) => {        // flap : angle du battement ; fold : 0 déployée, 1 repliée
      const dir = (a, sw, l) => V(s * Math.cos(a) * Math.cos(sw) * l, Math.sin(a) * l, -Math.sin(sw) * l), S = root.clone(), E = S.clone().add(dir(flap * .8 + fold * .9 + .25, .25 + fold * .9, 4.2)), H = E.clone().add(dir(flap * 1.15 - .1 + fold * .95, -.3 - fold * .2 + back * .3, 4.8)); place(bones[0], S, E); place(bones[1], E, H);
      const tips = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), sw = lerp(.12, 1.75, u) + fold * lerp(1.35, .1, u), a = flap * (1.35 - .45 * u) - .12 - .2 * u - fold * .9; tips.push(H.clone().add(dir(a, sw, lerp(8.6, 6, u)))); place(bones[2 + i], H, tips[i]); }
      const hip = S.clone().add(V(-s * .1, -.5, -4.4)); claw.position.copy(H); claw.rotation.set(.9, 0, -s * .3);
      for (let c = 0; c < cells; c++) for (let i = 0; i <= RU; i++) for (let j = 0; j <= RV; j++) { const u = i / RU, v = j / RV, last = c === cells - 1, A = tips[c], B = last ? hip : tips[c + 1], O2 = last ? S : H, a = H.clone().lerp(A, u), b = O2.clone().lerp(B, u), q = a.lerp(b, v), sag = Math.sin(v * Math.PI); q.y -= sag * u * .55; q.lerp(O2.clone().lerp(H, .5), sag * u * u * .2); p.setXYZ((c * (RU + 1) + i) * (RV + 1) + j, q.x, q.y, q.z); }
      p.needsUpdate = true; vq.computeVertexNormals(); };
  }, wings = [wing(1), wing(-1)];
  // ---- pattes ----
  const legs = []; for (const f of [1, 0]) for (const s of [1, -1]) { const u = new THREE.Group(), l = new THREE.Group(), t = new THREE.Group(); u.add(new THREE.Mesh(uvStd(new THREE.SphereGeometry(1, 14, 12).scale(f ? .5 : .74, 1.25, f ? .62 : .95).translate(0, -.7, 0)), DARK)); l.position.y = -1.7; l.add(new THREE.Mesh(uvStd(new THREE.SphereGeometry(1, 12, 10).scale(f ? .3 : .36, 1.1, f ? .36 : .46).translate(0, -.75, 0)), DARK)); t.position.y = -1.6; for (const a of [-.5, 0, .5]) { const c = cone(t, .13, .85, Math.sin(a) * .15, 0, .1, 1.75, 0); c.rotation.set(1.75, a, 0, 'YXZ'); } l.add(t); u.add(l); g.add(u); legs.push({ u, l, t, f, s }); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });

  const c = Array.from({ length: RINGS + 1 }, () => V(0, 0, 0)), T = V(0, 0, 0), S = V(0, 0, 0), Up = V(0, 0, 0), q = V(0, 0, 0), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), one = V(1, 1, 1), flat = new THREE.Matrix4();
  const mouth = V(0, 0, 0), mdir = V(0, 0, 1);
  /** o : flap (angle), fold, neck (0 tendu, 1 dressé), tail (0 droite, 1 tombante), look [lacet, tangage], jaw 0-1, fire 0-1, legs (0 vol, 1 posé), wave. */
  function pose(t, o = {}) {
    const { flap = 0, fold = 0, neck = 0, tail = 0, look = [0, 0], jaw: J = 0, fire = 0, legs: LG = 0, wave = 1, back = 0 } = o;
    // colonne : on avance par petits pas depuis le bassin vers la queue, puis vers la tête
    const st = TOT / RINGS, i0 = Math.round(LT / st); c[i0].set(0, 0, -2.6); for (let i = i0 - 1; i >= 0; i--) { const u = (i0 - i) / i0, a = -.12 - tail * 1.05 * Math.sin(u * 2.6) + .2 * wave * Math.sin(t * 2.4 - u * 4.5) * u, b = .55 * wave * Math.sin(t * 1.7 - u * 4) * u; c[i].set(c[i + 1].x + Math.sin(b) * st, c[i + 1].y + Math.sin(a) * st * (1), c[i + 1].z - Math.cos(a) * Math.cos(b) * st); }
    for (let i = i0 + 1; i <= RINGS; i++) { const d = i * st, u = cl((d - LT - LB * .75) / (LN + LB * .25)), a = .05 + neck * 1.45 * Math.sin(Math.min(1, u * 1.25) * Math.PI * .78) + .1 * wave * Math.sin(t * 2.4 + u * 3) * u + (1 - neck) * .28 * Math.sin(u * Math.PI) - (1 - neck) * .2 * u, b = look[0] * u * .75; c[i].set(c[i - 1].x + Math.sin(b) * Math.cos(a) * st, c[i - 1].y + Math.sin(a) * st, c[i - 1].z + Math.cos(b) * Math.cos(a) * st); }
    for (let i = 0; i <= RINGS; i++) { T.subVectors(c[Math.min(RINGS, i + 1)], c[Math.max(0, i - 1)]).normalize(); S.set(0, 1, 0).cross(T).normalize(); Up.crossVectors(T, S); const r = rad(i / RINGS); for (let j = 0; j <= SEG; j++) { const a = j / SEG * Math.PI * 2, x = Math.sin(a), y = Math.cos(a), k = i * (SEG + 1) + j; q.copy(S).multiplyScalar(x * .88).addScaledVector(Up, y); Nn.setXYZ(k, q.x, q.y, q.z); q.multiplyScalar(r).add(c[i]); P.setXYZ(k, q.x, q.y, q.z); }
      const sp = Math.round((i - 6) / (RINGS - 8) * SP); if (i >= 6 && i % 1 === 0 && sp < SP && Math.round((i - 5) / (RINGS - 8) * SP) !== sp) { m4.makeBasis(S, Up, T); qt.setFromRotationMatrix(m4).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -.55)); const h = .35 + 1.0 * Math.sin(Math.PI * cl(i / RINGS)) ** 1.2; q.copy(c[i]).addScaledVector(Up, r * .92); spikes.setMatrixAt(sp, m4.compose(q, qt, one.set(1.1, h, 1.1))); } }
    P.needsUpdate = Nn.needsUpdate = true; spikes.instanceMatrix.needsUpdate = true; T.subVectors(c[0], c[2]).normalize(); dart.position.copy(c[0]).addScaledVector(T, .6); dart.quaternion.setFromUnitVectors(V(0, 0, -1), T);
    const e = c[RINGS], h = c[RINGS - 3]; T.subVectors(e, h).normalize(); head.position.copy(e).addScaledVector(T, .25); head.rotation.set(-look[1] - (1 - neck) * .1 + J * -.18, look[0], .06 * Math.sin(t * 1.9) * wave, 'YXZ'); jaw.rotation.x = .62 * J + .03; gorge.opacity = Math.min(1, fire); M.emissiveIntensity = 0; WEB.emissiveIntensity = .25;
    const sh = c[Math.round((LT + LB * .8) / st)]; for (const [i, s] of [[0, 1], [1, -1]]) wings[i](V(sh.x + s * 1.0, sh.y + .75, sh.z), flap, fold, back);
    for (const l of legs) { const b = c[Math.round((l.f ? LT + LB * .85 : LT + LB * .1) / st)]; l.u.position.set(b.x + l.s * (l.f ? .95 : 1.05) * lerp(.72, 1, LG), b.y - .45, b.z); l.u.rotation.set(lerp(l.f ? 1.0 : 1.4, l.f ? -.35 : -.7, LG), 0, l.s * lerp(.02, .3, LG)); l.l.rotation.x = lerp(l.f ? -1.5 : -.5, l.f ? .25 : 1.2, LG); l.t.rotation.x = lerp(.9, l.f ? .1 : -.5, LG); }
    g.updateMatrixWorld(true); mouth.set(0, -.15, 2.1); head.localToWorld(mouth); mdir.set(0, -.12 - .1 * J, 1).transformDirection(head.matrixWorld);
  }
  return Object.assign(g, { pose, mouth, mdir, head, eyes });
}
