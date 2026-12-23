// Mise en scène de la vidéo « Ce village n'a pas de roi » (1080 × 1920, 30 images/s).
// timing.json (calculé à partir de la voix off) : { end, lines:[{s,e}], words:[{w,s,e,l}] }
import * as THREE from 'three';
import * as W from '/src/village/world.js';
import { Kit, WOOD } from '/src/village/kit.js';
const WI = 1080, HE = 1920, FPS = 30, GOLD = '#ffc93c';
const TM = await (await fetch('./timing.json')).json(), L = TM.lines, word = (l, re, d = 0) => { const w = TM.words.find((w) => w.l === l && re.test(w.w)); return w ? w.s : L[l].s + d; };
const cl = (v) => Math.min(1, Math.max(0, v)), lerp = W.lerp, io = (u) => u * u * (3 - 2 * u), out = (u) => 1 - (1 - u) ** 3, prog = (t, a, b) => cl((t - a) / (b - a));
const mixV = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));

window.FILM = async (g) => {
  const { scene, camera, renderer, hero, folk } = g;
  await Promise.all(['700 60px "Baloo 2"', '800 60px "Baloo 2"'].map((f) => document.fonts.load(f)));
  renderer.setPixelRatio(1); renderer.setSize(WI, HE, false); camera.aspect = WI / HE; camera.near = .5; camera.far = 900; g.spot.visible = false; hero.g.visible = false;
  // drapeaux tricolores, plus grands
  const fc = document.createElement('canvas'); fc.width = 96; fc.height = 64; { const c = fc.getContext('2d'); ['#1f3f9e', '#ffffff', '#e1303a'].forEach((f, i) => { c.fillStyle = f; c.fillRect(i * 32, 0, 32, 64); }); }
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; g.flagMat.map = ft; g.flagMat.color.set('#fff'); g.flagMat.needsUpdate = true;
  scene.traverse((o) => { if (o.material === g.flagMat) o.parent.scale.setScalar(1.7); });
  // trône et couronne
  const TH = { x: 0, y: W.CASTLE.y, z: -29.5 }, k = new Kit();
  k.box('#b7b0a4', 5, .3, 4, 0, 0, 0); k.box('#c9c2b5', 3.8, .3, 3, 0, .3, -.2); k.box('#b3263a', 1.5, .04, 9, 0, .02, 5.5); k.box('#b3263a', 1.5, .34, .1, 0, 0, 2.03); k.box('#b3263a', 1.5, .05, 2, 0, .59, .9);
  k.box('#8a5a2c', 1.9, .8, 1.5, 0, .6, -.5); k.box('#b3263a', 1.5, .16, 1.3, 0, 1.4, -.4); k.box('#8a5a2c', 1.9, 3.1, .35, 0, .6, -1.2); k.box('#b3263a', 1.4, 1.7, .1, 0, 1.65, -1.0);
  for (const s of [1, -1]) { k.box(GOLD, .28, .16, 1.5, s * .92, 2, -.45); k.box('#8a5a2c', .24, .65, .24, s * .92, 1.4, .15); k.ball(GOLD, .22, s * .92, 2.15, .25); k.box(GOLD, .3, 3.4, .42, s * .95, .6, -1.2); k.ball(GOLD, .26, s * .95, 4.15, -1.2); }
  k.tri(GOLD, 1.9, .7, .36, 0, 3.7, -1.2); k.ball('#d8263c', .2, 0, 3.95, -.98);
  const throne = k.mesh(g.mats.paint); throne.position.set(TH.x, TH.y, TH.z); scene.add(throne);
  const c = new Kit(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; c.box(GOLD, .22, .26, .08, Math.sin(a) * .5, 0, Math.cos(a) * .5, { y: a }); if (i % 2 === 0) { c.at(Math.sin(a) * .5, .24, Math.cos(a) * .5, a, () => { c.tri(GOLD, .06, .36, .24, 0, 0, 0); c.ball('#fff3c4', .075, 0, .4, 0); c.ball(i % 4 ? '#2f7fe0' : '#e0263c', .07, 0, -.1, .06); }); } }
  c.ball('#a81f35', .42, 0, .12, 0, .55);
  const crown = c.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, emissive: '#7a4a00', emissiveIntensity: .7 })); scene.add(crown);
  const glow = new THREE.PointLight('#ffc860', 0, 14, 1.5); glow.position.set(0, TH.y + 4, TH.z + 1.5); scene.add(glow);
  // nuages
  let sd = 5; const R = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + sd / 2147483647 * (b - a); };
  const clouds = []; const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#9fb4c8', emissiveIntensity: .35 });
  for (let i = 0; i < 26; i++) { const q = new Kit(); for (let j = 0; j < 6; j++) q.ball('#fff', R(5, 9), (j - 2.5) * 6 + R(-2, 2), R(-1, 2), R(-4, 4), .6); const m = new THREE.Mesh(q.geometry(), cm); m.position.set(R(-75, 75), R(125, 215), R(-70, 110)); scene.add(m); clouds.push(m); }
  // feu d'artifice
  const FX = 14, NP = 70, fw = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.42, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), FX * NP), o3 = new THREE.Object3D(), cc = new THREE.Color(); fw.frustumCulled = false; scene.add(fw);
  const bursts = Array.from({ length: FX }, (_, i) => ({ t: L[5].s + .15 + i * .62, p: [R(-24, 24), R(33, 48), R(-52, -14)], c: ['#ff4d6d', '#ffd23f', '#5cc8ff', '#ffffff', '#9dff6b', '#ff9a3c'][i % 6], d: Array.from({ length: NP }, () => new THREE.Vector3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize().multiplyScalar(R(.75, 1))) }));
  bursts.forEach((b, i) => b.d.forEach((_, j) => fw.setColorAt(i * NP + j, cc.set(b.c))));

  // ---- découpage ----
  const tFr = word(0, /France/i, 1.3), tMar = word(1, /march/i, 1.4), tMou = word(1, /moulin/i, 2.1), tCh = word(1, /champ/i, 3), tPl = L[1].s - .1, tRoad = L[0].e + .25, tCas = L[2].s - .15, tImm = word(2, /immense/i, .9), tSad = L[3].s - .25, tPas = word(3, /contient/i, 1.6), tCom = L[4].s - .1, tLike = L[5].s - .1, tName = L[6].s - .1;
  const V = W.WINDMILL, hz = () => hero.z;
  const shots = [   // [début, position A→B, regard A→B, champ A→B, courbe, brouillard]
    [0, [0, 300, 70], [0, 62, 92], [0, 0, -8], [0, 3, 2], 42, 38, io, 0],
    [tFr - .12, [2.6, 33.6, -49.5], [-7, 38, -62], [1.4, 33, -43.2], [0, 20, -20], 34, 52, out, 1],
    [tRoad, () => [2.6, 4.6, hz() + 9], null, () => [0, 3.2, hz() - 8], null, 46, 40, io, 1],
    [tPl, [-9, 13, 40], [7, 8, 36], [0, 1.6, 22], [0, 1.6, 22], 42, 36, io, 1],
    [tMar - .08, [-2.6, 5.4, 26.4], [.2, 3.2, 26.2], [5, 1.6, 27], [5, 1.4, 27], 54, 42, out, 1],
    [tMou - .24, [V.x - 11, 4.5, V.z + 15], [V.x - 13, 9, V.z + 17], [V.x - 1, 7, V.z], [V.x - 1, 7.4, V.z], 34, 50, out, 1],
    [tCh - .24, [-20, 7, 55], [-24, 19, 57], [-29, .5, 40], [-28, 0, 40], 40, 46, io, 1],
    [tCas, [0, 5, 17], [0, 9, -1], [0, 7, -20], [0, 11, -30], 50, 44, io, 1],
    [tImm - .05, [3, 9, 2], [27, 34, 12], [0, 14, -30], [0, 12, -35], 46, 40, out, 1],
    [tSad, [0, 11.6, -21.7], [0, 9.8, -23.4], [0, 8.8, -30], [0, 8, -30], 66, 46, io, 2],
    [tPas, [0, 9.4, -24.2], [0, 9.1, -25], [0, 7.9, -29.8], [0, 7.8, -29.8], 44, 27, out, 2],
    [tCom, [-5, 11.8, -21.8], [5, 11.4, -21.8], [0, 8.4, -29.5], [0, 8.4, -29.5], 54, 48, io, 2],
    [tLike, [4.6, 10.9, -21.9], [-3.4, 10.5, -22], [0, 9.2, -29.8], [0, 9.8, -29.8], 66, 60, io, 2],
    [tName, [0, 24, -4], [0, 215, 48], [0, 10, -31], [0, 0, -1], 52, 40, (u) => io(cl(u * 1.25)), 0],
  ];
  const cuts = shots.map((s) => s[0]);

  // ---- foule de la cour ----
  let gathered = false;
  const gather = () => { gathered = true; folk.forEach((f, i) => { const s = i % 2 ? 1 : -1, r = i >> 1; Object.assign(f, { x: s * (2.1 + (r % 2) * 1.5 + (r >> 2) * .4), z: -26.8 + r * .68, path: [], wait: 1e9 }); f.dir = Math.atan2(-f.x, TH.z - f.z); f.g.rotation.y = f.dir; f.g.scale.setScalar(1.35); }); Object.assign(hero, { x: -3.6, z: -28.6, path: [], dir: .5 }); hero.g.rotation.y = .5; };

  let frame = 0;
  function sim() {                       // une image de simulation (sans dessin)
    const t = frame / FPS;
    if (!hero.g.visible) { hero.g.visible = true; Object.assign(hero, { x: 0, z: 68, path: [], dir: Math.PI, speed: 5 }); }
    if (t >= tRoad - .3 && !hero.go) { hero.go = true; hero.path = [[0, 32]]; }
    if (t >= tSad && !gathered) gather();
    g.setNight(t < tSad ? 0 : t < tLike ? lerp(.5, .62, prog(t, tSad, tLike)) : lerp(.62, .9, prog(t, tLike, tLike + 1)));
    g.update(1 / FPS); frame++;
    if (gathered) folk.forEach((f, i) => { const [a, b, , d] = f.g.L; if (t > tLike) { const j = Math.abs(Math.sin(t * 6.5 + i * 1.7)); f.g.position.y += j * .75; f.g.L[2].rotation.x = f.g.L[3].rotation.x = -2.8 + j * .4; } else { f.g.L[2].rotation.x = f.g.L[3].rotation.x = 0; f.g.rotation.x = 0; f.g.children[0].rotation.y = t > tPas ? Math.sin(t * 5 + i) * .35 : 0; } });
    return t;
  }

  // ---- habillage 2D ----
  const cv = document.getElementById('out2'), x = cv.getContext('2d', { alpha: false });
  const font = (s, w = 800) => { x.font = `${w} ${s}px "Baloo 2"`; };
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
  const pop = (t, a, d = .28) => { const u = prog(t, a, a + d); return u <= 0 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; };
  const heart = (X, Y, s, f) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = f; x.beginPath(); x.moveTo(0, .9); x.bezierCurveTo(-1.5, -.1, -.95, -1.05, -.45, -.95); x.bezierCurveTo(-.15, -.9, 0, -.6, 0, -.45); x.bezierCurveTo(0, -.6, .15, -.9, .45, -.95); x.bezierCurveTo(.95, -1.05, 1.5, -.1, 0, .9); x.fill(); x.restore(); };
  // sous-titres : groupes de 2 à 4 mots, mot prononcé en jaune
  const groups = []; for (const w of TM.words) { const q = groups.at(-1), n = q && q.map((a) => a.w).join(' ').length; if (!q || q[0].l !== w.l || n + w.w.length > 17 || /[,.!?:]$/.test(q.at(-1).w)) groups.push([w]); else q.push(w); }
  function subs(t) {
    const i = groups.findLastIndex((q) => q[0].s - .06 <= t); if (i < 0) return; const q = groups[i], end = Math.min(q.at(-1).e + .45, groups[i + 1] ? groups[i + 1][0].s - .06 : 1e9); if (t > end) return;
    let s = 104; font(s); const txt = q.map((w) => w.w.replace(/[,.:]+$/, '').toUpperCase()); let W0 = x.measureText(txt.join(' ')).width; if (W0 > 940) { s *= 940 / W0; font(s); W0 = x.measureText(txt.join(' ')).width; }
    x.save(); x.translate(WI / 2, 1385); const p = .8 + .2 * pop(t, q[0].s - .06, .18); x.scale(p, p); x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round'; let X = -W0 / 2; const sp = x.measureText(' ').width;
    q.forEach((w, j) => { x.lineWidth = 24; x.strokeStyle = '#1d1530'; x.strokeText(txt[j], X, 6); x.fillStyle = t >= w.s - .05 && t < (q[j + 1]?.s ?? 1e9) - .05 ? '#ffd52e' : '#fff'; x.fillText(txt[j], X, 0); X += x.measureText(txt[j]).width + sp; }); x.restore();
  }
  function comment(t) {
    const a = pop(t, tCom + .15); if (!a || t > tLike + .05) return; const s = 'Je veux devenir le roi', n = Math.floor(prog(t, word(4, /veux/i, .6) - .35, word(4, /roi/i, 1.9) + .2) * s.length);
    x.save(); x.translate(WI / 2, 350); x.scale(a, a); x.shadowColor = '#0008'; x.shadowBlur = 40; x.shadowOffsetY = 14; x.fillStyle = '#fff'; rr(-460, -115, 920, 230, 48); x.fill(); x.shadowColor = 'transparent';
    x.fillStyle = '#3565a8'; x.beginPath(); x.arc(-355, 0, 66, 0, 7); x.fill(); x.fillStyle = '#f0c6a4'; x.beginPath(); x.arc(-355, -12, 26, 0, 7); x.fill(); x.beginPath(); x.ellipse(-355, 48, 42, 26, 0, Math.PI, 0); x.fill();
    x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#8b8794'; font(38, 700); x.fillText('Toi', -262, -48); x.fillStyle = '#1d1530'; font(60); const q = s.slice(0, n); x.fillText(q, -262, 24); if (Math.sin(t * 14) > 0 || n < s.length) x.fillRect(-256 + x.measureText(q).width, -8, 5, 58);
    const done = word(4, /roi/i, 1.9) + .35, h = pop(t, done); heart(388, 4, 30 + (h ? 10 * h : 0), h ? '#ff2d55' : '#d5d1dc'); x.restore();
  }
  const HT = Array.from({ length: 46 }, (_, i) => ({ t: tLike + .1 + i * .085, x: R(80, WI - 80), s: R(26, 58), v: R(420, 700), p: R(0, 6), c: ['#ff2d55', '#ff5c7c', '#ff8aa1'][i % 3] }));
  function likes(t) {
    if (t < tLike || t > tName + 1.4) return; for (const h of HT) { const a = t - h.t; if (a < 0 || a > 2.4) continue; x.globalAlpha = cl(2.4 - a) * .95; heart(h.x + Math.sin(a * 3 + h.p) * 34, HE - 330 - a * h.v, h.s * Math.min(1, a * 6), h.c); } x.globalAlpha = 1;
    const a = pop(t, tLike + .2) * (1 - prog(t, tName - .1, tName + .15)); if (a <= 0) return; const n = Math.floor(out(prog(t, tLike + .3, tName - .2)) * 9999), s = n.toLocaleString('fr-FR').replace(/\s/g, ' ');
    x.save(); x.translate(WI / 2, 270); x.scale(a, a); x.fillStyle = '#1d1530e6'; rr(-255, -78, 510, 156, 78); x.fill(); heart(-155, 4, 46 + 6 * Math.sin(t * 16), '#ff2d55'); x.fillStyle = '#fff'; font(96); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(s, -80, 8); x.restore();
  }
  function banner(t) {
    const a = pop(t, tName + .5, .35); if (!a) return; x.save(); x.translate(WI / 2, 330); x.rotate(Math.sin(t * 2) * .012); x.scale(a, a);
    x.strokeStyle = '#5b3a1e'; x.lineWidth = 12; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 300, -100); x.lineTo(s * 300, -520); x.stroke(); }
    x.fillStyle = '#5b3a1e'; rr(-440, -122, 880, 262, 34); x.fill(); x.fillStyle = '#a8713d'; rr(-424, -106, 848, 230, 24); x.fill(); x.fillStyle = '#97622f'; for (const y of [-34, 44]) x.fillRect(-424, y, 848, 6);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffeec4'; font(54, 700); x.fillText('Nom du village', 0, -52); const n = Math.floor((t - tName) * 3.4) % 4; font(130); x.fillStyle = '#ffd52e'; x.fillText('?'.repeat(n || 1).split('').join(' '), 0, 52); x.restore();
    const b = pop(t, L[6].e + .15); if (b) { x.save(); x.translate(WI / 2, 1400); const s = b * (1 + .02 * Math.sin(t * 7)); x.scale(s, s); x.fillStyle = '#ffd52e'; rr(-470, -125, 940, 250, 56); x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1d1530'; font(54, 700); x.fillText('Écris en commentaire :', 0, -48); font(76); x.fillText('« Je veux devenir le roi »', 0, 42); x.restore(); }
  }

  const sky = new THREE.Color(), fog = new THREE.Fog('#fff', 60, 280);
  function draw(t) {
    let i = shots.findLastIndex((s) => t >= s[0]); const s = shots[i], u = prog(t, s[0], cuts[i + 1] ?? TM.end), e = s[7](u), v = (a, b) => typeof a === 'function' ? a() : mixV(a, b, e);
    const p = v(s[1], s[2]), l = v(s[3], s[4]); camera.position.set(...p); camera.fov = lerp(s[5], s[6], e); camera.updateProjectionMatrix(); camera.lookAt(...l);
    const night = t < tSad ? 0 : t < tLike ? .5 : 1; sky.set('#a8dcf6').lerp(cc.set('#141d4a'), night); scene.background = sky; scene.fog = s[8] ? fog : null; fog.color.copy(sky); fog.near = 90; fog.far = 270;
    clouds.forEach((m, j) => { m.visible = i === 0; m.position.x += .03; });
    crown.visible = throne.visible = true; const rise = io(prog(t, tLike, tLike + 1.4)); crown.position.set(0, TH.y + 1.6 + rise * 3.6 + (rise ? Math.sin(t * 3) * .12 : 0), TH.z - .35 + rise * .3); crown.scale.setScalar(1.15 + rise * .5); crown.rotation.y = t * (.5 + rise * 1.3); glow.intensity = t > tLike ? 24 : t > tSad ? 13 : 0;
    fw.visible = t > L[5].s; let q = 0; for (const b of bursts) { const a = t - b.t; for (const d of b.d) { const r = 11 * (1 - Math.exp(-2.6 * a)), f = a > 0 && a < 1.7 ? 1 - a / 1.7 : 0; o3.position.set(b.p[0] + d.x * r, b.p[1] + d.y * r - 2.2 * a * a, b.p[2] + d.z * r); o3.scale.setScalar(f * (i === shots.length - 1 ? 2 : 1) + 1e-4); o3.updateMatrix(); fw.setMatrixAt(q++, o3.matrix); } } fw.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera); x.drawImage(renderer.domElement, 0, 0, WI, HE);
    // vignette douce et éclair de coupe
    const vg = x.createRadialGradient(WI / 2, HE / 2, 700, WI / 2, HE / 2, 1250); vg.addColorStop(0, '#0000'); vg.addColorStop(1, t > tSad && t < tLike ? '#0a0820aa' : '#0a082055'); x.fillStyle = vg; x.fillRect(0, 0, WI, HE);
    if (i && t - s[0] < .1 && i < 9) { x.fillStyle = `rgba(255,255,255,${.3 * (1 - (t - s[0]) / .1)})`; x.fillRect(0, 0, WI, HE); }
    likes(t); comment(t); banner(t); if (t < L[6].e + .1) subs(t);
  }
  window.total = Math.round(TM.end * FPS);
  /** Dessine l'image n (la simulation avance jusqu'à elle) et la renvoie en JPEG base64. */
  window.shoot = (n) => { let t = 0; while (frame <= n) t = sim(); draw(t); return cv.toDataURL('image/jpeg', .95).slice(23); };
  window.ready = true;
};
await import('/src/village/main.js');
