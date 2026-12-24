// Épisode 2 : « Le roi Tatox et la guerre » (1080 × 1920, 30 images/s). Temps calés sur timing2.json.
// Le nom du village vient de "nom" dans ep2.json ; tant qu'il est vide, la pancarte affiche « ? ? ? ».
import * as THREE from 'three';
import * as W from '/src/village/world.js';
import { Kit } from '/src/village/kit.js';
const WI = 1080, HE = 1920, FPS = 30, GOLD = '#ffc93c', ROI = 'TATOX', INK = '#1d1530';
const TM = await (await fetch('./timing2.json')).json(), L = TM.lines, word = (l, re, d = 0) => { const w = TM.words.find((w) => w.l === l && re.test(w.w)); return w ? w.s : L[l].s + d; };
const cl = (v) => Math.min(1, Math.max(0, v)), lerp = W.lerp, io = (u) => u * u * (3 - 2 * u), out = (u) => 1 - (1 - u) ** 3, prog = (t, a, b) => cl((t - a) / (b - a));
const mixV = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));

window.FILM = async (g) => {
  const { scene, camera, renderer, hero, folk } = g, paint = g.mats.paint;
  await Promise.all(['700 60px "Baloo 2"', '800 60px "Baloo 2"'].map((f) => document.fonts.load(f)));
  renderer.setPixelRatio(1); renderer.setSize(WI, HE, false); camera.aspect = WI / HE; camera.near = .3; camera.far = 900; g.spot.visible = false;
  let sd = 11; const R = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + sd / 2147483647 * (b - a); };
  const o3 = new THREE.Object3D(), cc = new THREE.Color(), zero = new THREE.Matrix4().makeScale(0, 0, 0), mt = new THREE.Matrix4();

  // ---- décor : drapeaux, trône, plaine dégagée pour la bataille ----
  const fc = document.createElement('canvas'); fc.width = 96; fc.height = 64; { const c = fc.getContext('2d'); ['#1f3f9e', '#ffffff', '#e1303a'].forEach((f, i) => { c.fillStyle = f; c.fillRect(i * 32, 0, 32, 64); }); }
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; g.flagMat.map = ft; g.flagMat.color.set('#fff'); g.flagMat.needsUpdate = true;
  scene.traverse((o) => { if (o.material === g.flagMat) o.parent.scale.setScalar(1.7); if (o.isInstancedMesh && o.material === paint) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); const x = mt.elements[12], z = mt.elements[14]; if (Math.abs(x) < 27 && z > 57 && z < 160) o.setMatrixAt(i, zero); } o.instanceMatrix.needsUpdate = true; } });
  const TH = { x: 0, y: W.CASTLE.y, z: -29.5 }, k = new Kit();
  k.box('#b7b0a4', 5, .3, 4, 0, 0, 0); k.box('#c9c2b5', 3.8, .3, 3, 0, .3, -.2); k.box('#b3263a', 1.5, .04, 9, 0, .02, 5.5); k.box('#b3263a', 1.5, .34, .1, 0, 0, 2.03); k.box('#b3263a', 1.5, .05, 2, 0, .59, .9);
  k.box('#8a5a2c', 1.9, .8, 1.5, 0, .6, -.5); k.box('#b3263a', 1.5, .16, 1.3, 0, 1.4, -.4); k.box('#8a5a2c', 1.9, 3.1, .35, 0, .6, -1.2); k.box('#b3263a', 1.4, 1.7, .1, 0, 1.65, -1.0);
  for (const s of [1, -1]) { k.box(GOLD, .28, .16, 1.5, s * .92, 2, -.45); k.box('#8a5a2c', .24, .65, .24, s * .92, 1.4, .15); k.ball(GOLD, .22, s * .92, 2.15, .25); k.box(GOLD, .3, 3.4, .42, s * .95, .6, -1.2); k.ball(GOLD, .26, s * .95, 4.15, -1.2); }
  k.tri(GOLD, 1.9, .7, .36, 0, 3.7, -1.2); const throne = k.mesh(paint); throne.position.set(TH.x, TH.y, TH.z); scene.add(throne);
  const c = new Kit(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; c.box(GOLD, .22, .26, .08, Math.sin(a) * .5, 0, Math.cos(a) * .5, { y: a }); if (i % 2 === 0) c.at(Math.sin(a) * .5, .24, Math.cos(a) * .5, a, () => { c.tri(GOLD, .06, .36, .24, 0, 0, 0); c.ball('#fff3c4', .075, 0, .4, 0); c.ball(i % 4 ? '#2f7fe0' : '#e0263c', .07, 0, -.1, .06); }); }
  const crown = c.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, emissive: '#7a4a00', emissiveIntensity: .7 })); scene.add(crown);

  // ---- le roi Tatox ----
  const KS = 1.75, king = g.person({ body: '#a81f3a', legs: '#4a2740', hair: '#6b3f1f', scale: KS });
  { const q = new Kit(); q.box('#7d1730', .72, 1.05, .07, 0, .28, -.3); q.box('#fbf7ec', .78, .16, .5, 0, 1.0, -.06); q.box('#fbf7ec', .12, .62, .06, 0, .42, .34); for (const [x, y, r] of [[0, 1.2, .13], [.11, 1.24, .1], [-.11, 1.24, .1], [0, 1.1, .09]]) q.ball('#6b3f1f', r, x, y, .2, 1, 0); q.box(GOLD, .52, .11, .46, 0, .67, 0); king.add(q.mesh(paint)); }

  // la photo de profil (avatar.jpg, hors du dépôt) remplace la tête : médaillon rond tourné vers la caméra
  const photo = await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = './avatar.jpg'; }), face = new THREE.Group(); face.visible = !!photo; face.scale.setScalar(.83); scene.add(face);
  if (photo) { const pt = new THREE.Texture(photo); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8; pt.needsUpdate = true;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ map: pt, toneMapped: false, fog: false })), rim = new THREE.Mesh(new THREE.CylinderGeometry(1.09, 1.09, .12, 48).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: GOLD, roughness: .4, emissive: '#7a4a00', emissiveIntensity: .6 })); disc.position.z = .07; rim.castShadow = true; face.add(rim, disc); }

  // ---- armées : un seul modèle par camp, instancié ----
  const soldier = (body, metal, shield, plume, enemy) => { const q = new Kit(); q.cyl(body, .24, .36, .66, 0, .46, 0, 8); for (const s of [1, -1]) { q.box('#3b3038', .16, .5, .18, s * .13, 0, 0); q.box(body, .15, .42, .17, s * .36, .66, .06, { x: -.5 }); }
    q.ball(enemy ? '#d9a57c' : '#e8b48c', .26, 0, 1.33, .1); for (const s of [1, -1]) q.box('#221c22', .06, .09, .04, s * .1, 1.33, .35); q.ball(metal, .31, 0, 1.47, -.05, .85); if (enemy) for (const s of [1, -1]) q.cyl('#efe4cf', .01, .08, .36, s * .3, 1.55, 0, 6, { z: -s * .5 }); else q.box(plume, .1, .28, .46, 0, 1.68, -.08);
    q.box(shield, .52, .66, .08, -.36, .5, .34); q.box(enemy ? '#1c1a20' : GOLD, .1, .5, .1, -.36, .58, .36); q.box(enemy ? '#1c1a20' : GOLD, .36, .1, .1, -.36, .8, .36);
    q.cyl('#6b4428', .035, .035, 2.4, .44, .1, .3, 5); q.cyl('#e6ecf2', .001, .1, .36, .44, 2.5, .3, 5); return q.geometry(); };
  const army = (geo, n) => { const m = new THREE.InstancedMesh(geo, paint, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const NF = 100, NE = 170, blue = army(soldier('#3565a8', '#d3dbe4', '#3f78c9', '#d8453b', false), NF), red = army(soldier('#b32a38', '#6a6573', '#d0394a', '#000', true), NE);
  const order = Array.from({ length: NF }, (_, i) => [R(), i]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);   // ordre d'arrivée des chevaliers
  const bn = new Kit(); bn.cyl('#3a2a1c', .06, .07, 5, 0, 0, 0, 6); bn.box('#c92a3a', 1.3, 2, .06, .72, 2.7, 0); bn.box('#141216', .5, .5, .1, .72, 3.6, 0, { z: .78 }); const NB = 14, ban = army(bn.geometry(), NB);
  const fire = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.3, 0), new THREE.MeshBasicMaterial({ color: '#ffa53a', toneMapped: false }), 40); fire.frustumCulled = false; scene.add(fire);

  // ---- découpage ----
  const tKing = L[0].s - .2, tCrown = word(0, /Tatox/i, .5), tCheer = word(0, /avec/i, 2.6) - .05, tName = L[1].s - .15, tDrop = L[1].e + .75, tWar = L[2].s - .35, tFoe = word(2, /village/i, 1.6) - .3, tDecl = word(2, /déclarer/i, 3) - .1, tArm = L[3].s - .15, tCent = word(3, /cent/i, 3.4) - .1, tDem = word(3, /avant/i, 4.4) - .1, tAbo = L[4].s - .1;
  const FZ = (t) => 118 - 4.2 * Math.max(0, Math.min(t, tDem + .6) - tFoe) * .9, frontE = (t) => Math.max(84, FZ(t));
  const shots = [  // [début, position A→B, regard A→B, champ A→B, courbe, brume]
    [0, [0, 150, 60], [0, 26, 6], [0, 0, -14], [0, 7, -30], 42, 40, io, 0],
    [tKing, [0, 11.4, -21.8], [0, 9.8, -24], [0, 9.4, -30], [0, 9.6, -30], 66, 60, io, 1],
    [tCheer, [4.6, 11.2, -21.9], [-3.6, 10.6, -22], [0, 9.4, -29.6], [0, 9.6, -29.6], 68, 64, io, 1],
    [tName, [-13, 9, 66], [0, 17, 60], [0, 5, 20], [0, 8, 0], 46, 50, io, 1],
    [tWar, [2.4, 9.9, -23.6], [1.1, 9.5, -24.6], [0, 9.3, -28.4], [0, 9.5, -28.4], 62, 50, out, 1],
    [tFoe, () => [4.5, 1.1, frontE(TT) - 7], null, () => [-1, 2.1, frontE(TT) + 3], null, 50, 44, io, 1],
    [tDecl, () => [-20, 9, frontE(TT) - 16], () => [-30, 25, frontE(TT) - 26], () => [0, 1, frontE(TT) + 6], () => [2, 0, frontE(TT) + 2], 50, 56, out, 1],
    [tArm, [-13, 7, 86], [6, 13, 88], [0, 1, 66], [0, .5, 64], 46, 46, io, 1],
    [tCent, [7, 2.4, 78], [2, 3, 81], [0, 1.4, 68], [0, 2.6, 60], 40, 56, out, 1],
    [tDem, [5, 11, 50], [0, 25, 44], [0, 1, 80], [0, 0, 79], 50, 54, out, 1],
    [tAbo, [0, 30, 118], [0, 150, 112], [0, 0, 74], [0, 0, 62], 46, 40, (u) => io(cl(u * 1.2)), 0],
  ];
  const cuts = shots.map((s) => s[0]); let TT = 0;

  // ---- simulation ----
  let frame = 0, set = false;
  function sim() {
    const t = frame / FPS; TT = t;
    if (!set) { set = true; folk.slice(0, 10).forEach((f, i) => { const s = i % 2 ? 1 : -1, r = i >> 1; Object.assign(f, { x: s * (2.2 + (r % 2) * 1.5), z: -26.6 + r * .85, path: [], wait: 1e9 }); f.dir = Math.atan2(-f.x, TH.z - f.z); f.g.rotation.y = f.dir; }); Object.assign(hero, { x: -3.7, z: -28.6, path: [], dir: .5 }); hero.g.rotation.y = .5; }
    g.setNight(t < tWar ? 0 : t < tArm ? .12 : t < tDem ? .14 : lerp(.14, .5, prog(t, tDem, tAbo + 1)));
    g.update(1 / FPS); frame++;
    folk.slice(0, 10).forEach((f, i) => { const A = f.g.L; if (t > tCrown && t < tWar) { const j = Math.abs(Math.sin(t * 6.5 + i * 1.7)); f.g.position.y += j * .7; A[2].rotation.x = A[3].rotation.x = -2.8 + j * .4; } else A[2].rotation.x = A[3].rotation.x = 0; });
    return t;
  }

  // ---- habillage 2D ----
  const cv = document.getElementById('out2'), x = cv.getContext('2d', { alpha: false });
  const font = (s, w = 800) => { x.font = `${w} ${s}px "Baloo 2"`; }, mid = () => { x.textAlign = 'center'; x.textBaseline = 'middle'; };
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
  const pop = (t, a, d = .28) => { const u = prog(t, a, a + d); return u <= 0 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; };
  const fit = (s, size, w) => { font(size); const m = x.measureText(s).width; if (m > w) font(size * w / m); };
  const stroke = (s, X, Y, f, lw = 24) => { x.lineJoin = 'round'; x.lineWidth = lw; x.strokeStyle = INK; x.strokeText(s, X, Y + lw / 4); x.fillStyle = f; x.fillText(s, X, Y); };
  const groups = []; for (const w of TM.words) { const q = groups.at(-1), n = q && q.map((a) => a.w).join(' ').length; if (!q || q[0].l !== w.l || n + w.w.length > 17 || /[,.!?:]$/.test(q.at(-1).w)) groups.push([w]); else q.push(w); }
  function subs(t) {
    const i = groups.findLastIndex((q) => q[0].s - .06 <= t); if (i < 0) return; const q = groups[i], end = Math.min(q.at(-1).e + .45, groups[i + 1] ? groups[i + 1][0].s - .06 : 1e9); if (t > end) return;
    let s = 104; font(s); const txt = q.map((w) => w.w.replace(/[,.:]+$/, '').toUpperCase()); let W0 = x.measureText(txt.join(' ')).width; if (W0 > 940) { s *= 940 / W0; font(s); W0 = x.measureText(txt.join(' ')).width; }
    x.save(); x.translate(WI / 2, 1385); const p = .8 + .2 * pop(t, q[0].s - .06, .18); x.scale(p, p); x.textAlign = 'left'; x.textBaseline = 'middle'; let X = -W0 / 2; const sp = x.measureText(' ').width;
    q.forEach((w, j) => { stroke(txt[j], X, 0, t >= w.s - .05 && t < (q[j + 1]?.s ?? 1e9) - .05 ? '#ffd52e' : '#fff'); X += x.measureText(txt[j]).width + sp; }); x.restore();
  }
  const crown2 = (X, Y, s) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = '#ffd52e'; x.beginPath(); x.moveTo(-1, .6); x.lineTo(-1.1, -.55); x.lineTo(-.5, .02); x.lineTo(0, -.85); x.lineTo(.5, .02); x.lineTo(1.1, -.55); x.lineTo(1, .6); x.closePath(); x.fill(); for (const [a, b] of [[-1.1, -.6], [0, -.92], [1.1, -.6]]) { x.beginPath(); x.arc(a, b, .15, 0, 7); x.fill(); } x.restore(); };
  function plate(t) {                    // « Tatox, roi du village »
    const a = pop(t, tCrown + .25) * (1 - prog(t, tName - .15, tName)); if (a <= 0) return; x.save(); x.translate(WI / 2, 330); x.scale(a, a); x.fillStyle = INK + 'e6'; rr(-370, -120, 740, 250, 60); x.fill(); x.strokeStyle = '#ffd52e'; x.lineWidth = 8; x.stroke(); crown2(0, -150, 74); mid(); x.fillStyle = '#fff'; font(134); x.fillText(ROI, 0, -12); x.fillStyle = '#ffd52e'; font(50, 700); x.fillText('Roi du village', 0, 82); x.restore();
  }
  const CF = Array.from({ length: 90 }, () => ({ x: R(0, WI), v: R(380, 760), s: R(14, 28), p: R(0, 6), d: R(0, .5), c: ['#ffd52e', '#ff4d6d', '#5cc8ff', '#fff', '#7be07b'][Math.floor(R(0, 5))] }));
  const confetti = (t, a, d) => { if (t < a || t > a + d) return; for (const f of CF) { const u = t - a - f.d; if (u < 0) continue; x.save(); x.translate(f.x + Math.sin(u * 3 + f.p) * 50, -40 + u * f.v); x.rotate(u * 4 + f.p); x.globalAlpha = cl((a + d - t) * 2.5); x.fillStyle = f.c; x.fillRect(-f.s / 2, -f.s / 4, f.s, f.s / 2 * (.4 + .6 * Math.abs(Math.sin(u * 7 + f.p)))); x.restore(); } };
  function sign(t) {                     // pancarte du nom
    if (t < tName + .2 || t > tWar) return; const fall = prog(t, tName + .2, tName + .75), y = lerp(-420, 470, fall < .8 ? (fall / .8) ** 2 : 1 - .05 * Math.sin((fall - .8) / .2 * Math.PI)), on = t > tDrop, sh = on ? 0 : Math.sin(t * 46) * .01 * prog(t, L[1].e, tDrop);
    x.save(); x.translate(WI / 2, y); x.rotate(sh + Math.sin(t * 2) * .01); x.strokeStyle = '#5b3a1e'; x.lineWidth = 14; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 320, -150); x.lineTo(s * 320, -900); x.stroke(); }
    x.fillStyle = '#5b3a1e'; rr(-468, -190, 936, 400, 40); x.fill(); x.fillStyle = '#a8713d'; rr(-450, -172, 900, 364, 28); x.fill(); x.fillStyle = '#97622f'; for (const v of [-58, 62]) x.fillRect(-450, v, 900, 7);
    mid(); x.fillStyle = '#ffeec4'; font(58, 700); x.fillText('Ce village s’appelle', 0, -108); const s = on && TM.nom ? TM.nom.toUpperCase() : '? ? ?', p = on ? pop(t, tDrop, .3) : 1; x.scale(p, p); fit(s, 190, 840); stroke(s, 0, 62, '#ffd52e', 20); x.restore();
  }
  const count = (t) => Math.round(io(prog(t, tArm + .35, tCent + .15)) * 100);
  function counter(t) {                  // 1 abonné = 1 chevalier
    const a = pop(t, tArm + .15) * (1 - prog(t, tDem - .1, tDem + .05)); if (a <= 0) return; const n = count(t); x.save(); x.translate(WI / 2, 360); x.scale(a, a); x.fillStyle = INK + 'e6'; rr(-440, -170, 880, 340, 54); x.fill(); mid();
    x.fillStyle = '#ffd52e'; font(56, 700); x.fillText('1 abonné = 1 chevalier', 0, -104); x.fillStyle = '#fff'; font(150); x.fillText(`${n} / 100`, 0, 14); x.fillStyle = '#ffffff30'; rr(-370, 100, 740, 34, 17); x.fill(); if (n) { x.fillStyle = '#4f9bff'; rr(-370, 100, Math.max(34, 7.4 * n), 34, 17); x.fill(); } x.restore();
  }
  function timer(t) {
    const a = pop(t, tDem + .1) * (1 - prog(t, tAbo - .1, tAbo + .05)); if (a <= 0) return; const s = 59 - Math.floor((t - tDem) * 2) % 60; x.save(); x.translate(WI / 2, 350); x.scale(a, a); x.fillStyle = '#b3182ae8'; rr(-430, -150, 860, 300, 54); x.fill(); mid(); x.fillStyle = '#fff'; font(58, 700); x.fillText('Attaque dans', 0, -80); font(170); x.fillText(`23:59:${String(s).padStart(2, '0')}`, 0, 50); x.restore();
  }
  function war(t) {                      // bandeau de guerre
    const a = pop(t, word(2, /guerre/i, 3.6)) * (1 - prog(t, tArm - .15, tArm)); if (a <= 0) return; x.save(); x.translate(WI / 2 + Math.sin(t * 60) * 7 * (1 - prog(t, tDecl + .6, tDecl + 1.2)), 380); x.rotate(-.05); x.scale(a, a); x.fillStyle = '#b3182a'; x.fillRect(-620, -130, 1240, 260); x.fillStyle = INK; x.fillRect(-620, -146, 1240, 16); x.fillRect(-620, 130, 1240, 16); mid(); font(215); stroke('GUERRE !', 0, 10, '#fff', 18); x.restore();
  }
  function cta(t) {
    const a = pop(t, tAbo + .1, .35); if (!a) return; const tp = L[4].e + .5, ok = t > tp, pr = 1 - .09 * Math.max(0, 1 - Math.abs(t - tp) * 9); x.save(); x.translate(WI / 2, 400); x.scale(a, a); mid(); fit('OBJECTIF : 100 ABONNÉS', 100, 940); stroke('OBJECTIF : 100 ABONNÉS', 0, -90, '#ffd52e'); font(78); stroke('avant demain', 0, 14, '#fff', 20); x.restore();
    // bouton « Suivre » façon TikTok
    x.save(); x.translate(WI / 2, ok ? 1400 : 1130); const z = a * pr * (1 + .02 * Math.sin(t * 8)); x.scale(z, z); x.fillStyle = ok ? '#f1f1f2' : '#fe2c55'; rr(-360, -92, 720, 184, 26); x.fill(); mid(); const f = ok ? '#161823' : '#fff'; x.fillStyle = f; font(100); x.fillText(ok ? 'Suivi' : 'Suivre', 52, 8);
    x.strokeStyle = f; x.lineWidth = 16; x.lineCap = x.lineJoin = 'round'; x.beginPath(); if (ok) { x.moveTo(-172, 2); x.lineTo(-142, 32); x.lineTo(-88, -32); } else { x.moveTo(-190, 0); x.lineTo(-126, 0); x.moveTo(-158, -32); x.lineTo(-158, 32); } x.stroke(); x.restore();
  }

  // ---- image ----
  const sky = new THREE.Color(), fog = new THREE.Fog('#fff', 90, 270);
  function draw(t) {
    TT = t; const i = shots.findLastIndex((s) => t >= s[0]), s = shots[i], u = prog(t, s[0], cuts[i + 1] ?? TM.end), e = s[7](u), val = (f) => typeof f === 'function' ? f() : f, v = (a, b) => b ? mixV(val(a), val(b), e) : val(a);
    const p = v(s[1], s[2]), l = v(s[3], s[4]); if (i === 6 && t < tDecl + .5) { p[1] += Math.sin(t * 70) * .12; } camera.position.set(...p); camera.fov = lerp(s[5], s[6], e); camera.updateProjectionMatrix(); camera.lookAt(...l);
    sky.set(t < tWar ? '#a8dcf6' : t < tArm ? '#d9705c' : t < tDem ? '#f3b27a' : '#d9694a'); if (t > tDem) sky.lerp(cc.set('#5a3a6a'), prog(t, tDem, TM.end) * .6); scene.background = sky; scene.fog = s[8] ? fog : null; fog.color.copy(sky);
    // roi : assis, salue, puis se lève quand la guerre est déclarée
    const up = io(prog(t, tWar + .3, tWar + .8)), A = king.L; king.position.set(0, TH.y + lerp(.72, .62, up), TH.z + lerp(-.3, 1.05, up)); king.rotation.y = lerp(0, .12, up); A[0].rotation.x = A[1].rotation.x = -1.45 * (1 - up);
    const wave = t > tCheer && t < tWar; A[2].rotation.x = wave ? -2.7 + Math.sin(t * 9) * .3 : lerp(-.5, 0, up); A[3].rotation.x = lerp(-.5, -1.7, up);
    const land = out(prog(t, tKing, tCrown + .1)); crown.position.set(king.position.x, king.position.y + (photo ? 3.3 : 1.6 * KS) + (1 - land) * 3.6, king.position.z); crown.rotation.y = king.rotation.y + (1 - land) * 7; crown.scale.setScalar(photo ? 1.08 : .98);
    if (photo) { const hy = king.position.y + 2.68, dx = camera.position.x - king.position.x, dz = camera.position.z - king.position.z, d = Math.hypot(dx, dz), ox = dx / d * .62, oz = dz / d * .62; face.position.set(king.position.x + ox, hy, king.position.z + oz); face.lookAt(camera.position); crown.position.x += ox; crown.position.z += oz; }
    // chevaliers : ils apparaissent un par un
    const n = io(prog(t, tArm + .35, tCent + .15)) * 100; order.forEach((id, j) => { const col = id % 10, row = Math.floor(id / 10), s0 = t < tArm ? 0 : t >= tCent ? 1 : cl((n - j) / 3), b = s0 <= 0 ? 0 : 1 + 2.2 * (s0 - 1) ** 3 + 1.2 * (s0 - 1) ** 2, cheer = t > L[4].s ? Math.abs(Math.sin(t * 7 + id)) * .45 : 0; o3.position.set((col - 4.5) * 1.75, cheer, 70 - row * 1.4); o3.rotation.set(0, 0, 0); o3.scale.setScalar(1.45 * b + 1e-4); o3.updateMatrix(); blue.setMatrixAt(id, o3.matrix); }); blue.instanceMatrix.needsUpdate = true;
    // ennemis : marche au pas depuis le sud
    const z0 = frontE(t), walk = z0 > 84 && t < tDem + .6; red.visible = ban.visible = fire.visible = t >= tWar && (t < tArm || t >= tDem);
    for (let j = 0; j < NE; j++) { const col = j % 17, row = Math.floor(j / 17), h = Math.sin(j * 12.9) * .5; o3.position.set((col - 8) * 1.75 + h * .3, walk ? Math.abs(Math.sin(t * 7 + row * .5)) * .16 : 0, z0 + row * 1.7 + h * .4); o3.rotation.set(0, Math.PI, walk ? Math.sin(t * 7 + row * .5) * .05 : 0); o3.scale.setScalar(1.5); o3.updateMatrix(); red.setMatrixAt(j, o3.matrix); } red.instanceMatrix.needsUpdate = true;
    for (let j = 0; j < NB; j++) { o3.position.set((j % 7 - 3) * 4.6, 0, z0 + 1 + Math.floor(j / 7) * 8); o3.rotation.set(0, Math.PI, Math.sin(t * 3 + j) * .06); o3.scale.setScalar(1.25); o3.updateMatrix(); ban.setMatrixAt(j, o3.matrix); } ban.instanceMatrix.needsUpdate = true;
    for (let j = 0; j < 40; j++) { o3.position.set((j % 10 - 4.5) * 3.2, 3.9 + Math.sin(t * 9 + j) * .08, z0 + .9 + Math.floor(j / 10) * 4); o3.rotation.set(t * 3 + j, t * 2, 0); o3.scale.setScalar(.75 + Math.sin(t * 17 + j * 2) * .25); o3.updateMatrix(); fire.setMatrixAt(j, o3.matrix); } fire.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera); x.drawImage(renderer.domElement, 0, 0, WI, HE);
    const vg = x.createRadialGradient(WI / 2, HE / 2, 700, WI / 2, HE / 2, 1250); vg.addColorStop(0, '#0000'); vg.addColorStop(1, t > tWar && t < tArm ? '#2a050899' : '#0a082055'); x.fillStyle = vg; x.fillRect(0, 0, WI, HE);
    confetti(t, tCrown + .1, tName - tCrown + .1); if (TM.nom) confetti(t, tDrop, tWar - tDrop); plate(t); sign(t); war(t); counter(t); timer(t); cta(t); if (t < L[4].e + .3) subs(t);
  }
  window.total = Math.round(TM.end * FPS);
  window.shoot = (n) => { let t = 0; while (frame <= n) t = sim(); draw(t); return cv.toDataURL('image/jpeg', .95).slice(23); };
  window.marks = { tKing, tCrown, tCheer, tName, tDrop, tWar, tFoe, tDecl, tArm, tCent, tDem, tAbo };
  window.ready = true;
};
await import('/src/village/main.js');
