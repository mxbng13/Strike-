// Épisode 4 : « Napoléon 2 » (1080 × 1920, 30 images/s). Temps calés sur timing4.json.
import * as THREE from 'three';
import * as W from '/src/village/world.js';
import { Kit } from '/src/village/kit.js';
import { LOOKS } from '/src/village/looks.js';
import { makeFire } from './feu.js';
import { makeHorse, poseHorse, ride } from './cheval.js';
const WI = 1080, HE = 1920, FPS = 30, GOLD = '#ffc93c', INK = '#1d1530', PSEUDO = 'chelsimae', NOM = 'NAPOLÉON 2';
const TM = await (await fetch('./timing4.json')).json(), L = TM.lines, word = (l, re, d = 0) => { const w = TM.words.find((w) => w.l === l && re.test(w.w)); return w ? w.s : L[l].s + d; };
const cl = (v) => Math.min(1, Math.max(0, v)), lerp = W.lerp, io = (u) => u * u * (3 - 2 * u), out = (u) => 1 - (1 - u) ** 3, lin = (u) => u, prog = (t, a, b) => cl((t - a) / (b - a)), fr = (v) => v - Math.floor(v);
const mixV = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));

window.FILM = async (g) => {
  const { scene, camera, renderer, hero, folk, guards } = g;
  await Promise.all(['700 60px "Baloo 2"', '800 60px "Baloo 2"'].map((f) => document.fonts.load(f)));
  renderer.setPixelRatio(1); renderer.setSize(WI, HE, false); camera.aspect = WI / HE; camera.near = .3; camera.far = 900; g.spot.visible = false;
  let sd = 23; const R = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + sd / 2147483647 * (b - a); };
  const o3 = new THREE.Object3D(), mt = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), v3 = new THREE.Vector3();
  // plaine et clairière dégagées
  scene.traverse((o) => { if (!o.userData.plant) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); const x = mt.elements[12], z = mt.elements[14]; if ((Math.abs(x) < 30 && z > 57 && z < 160) || false) o.setMatrixAt(i, zero); } o.instanceMatrix.needsUpdate = true; });
  scene.traverse((o) => { if (o.isMesh && o.geometry.attributes.position.count === 3) o.visible = false; });      // oiseaux : ils passeraient devant la caméra
  const bulbs = []; scene.traverse((o) => { if (o.isPointLight) bulbs.push(o); }); for (const f of [hero, ...folk]) f.g.visible = false; hero.path = []; folk.forEach((f) => { f.wait = 1e9; f.path = []; });

  // ---- drapeaux : tricolore, puis griffes de l'ennemi ----
  const flagTex = (draw, w = 192, h = 128) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const TRI = flagTex((c, w, h) => ['#1f3f9e', '#ffffff', '#e1303a'].forEach((f, i) => { c.fillStyle = f; c.fillRect(i * w / 3, 0, w / 3 + 1, h); }));
  const griffes = (c, w, h) => { c.fillStyle = '#0f0d11'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b5121f'; c.lineWidth = 12; c.strokeRect(0, 0, w, h); const r = Math.min(w, h) * .36; c.fillStyle = '#b5121f'; c.beginPath(); c.arc(w / 2, h / 2, r, 0, 7); c.fill(); c.fillStyle = '#f4ead8'; for (let i = -1; i <= 1; i++) { const x = w / 2 + i * r * .5, y = h / 2 + Math.abs(i) * r * .1; c.beginPath(); c.moveTo(x + r * .3, y - r * .72); c.quadraticCurveTo(x + r * .16, y, x - r * .26, y + r * .74); c.quadraticCurveTo(x - r * .12, y - r * .05, x + r * .3, y - r * .72); c.fill(); } };
  const FOE = flagTex(griffes), BAN = flagTex(griffes, 160, 300);
  let fg; const poles = []; scene.traverse((o) => { if (o.material === g.flagMat) { fg = o.geometry; o.parent.scale.setScalar(1.7); poles.push(o); } }); g.flagMat.color.set('#fff');
  const flagM = (t) => new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .9 }), foeM = flagM(FOE), triM = flagM(TRI), wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  const pole = (x, y, z, s, m, h = 3) => { const k = new Kit(); k.cyl('#2c2018', .045, .06, h, 0, 0, 0, 7); k.ball(GOLD, .09, 0, h + .05, 0); const a = k.mesh(wood), f = new THREE.Mesh(fg, m); f.position.y = h - .55; f.castShadow = true; a.add(f); a.position.set(x, y, z); a.scale.setScalar(s); a.rotation.y = .5; scene.add(a); return a; };
  const foes = new THREE.Group(); scene.add(foes); const put = (...a) => foes.add(pole(...a));
  W.HOUSES.forEach((h, i) => { if (i < 8 || [14, 15, 16, 17].includes(i)) put(h.x, W.height(h.x, h.z) + h.h + h.d * .84, h.z, 1.5, foeM, 2.6); });
  for (const [x, z] of [[3.4, 32.5], [-3.4, 32.5], [2.9, 37.5], [-2.9, 37.5], [3.4, 58], [-3.4, 58], [3.4, 12.6], [-3.4, 12.6]]) put(x, W.height(x, z), z, 1.55, foeM, 3.4); put(0, 4, 22, 1.8, foeM, 3);
  const tent = (x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flagM(BAN)); m.position.set(x, y, z); foes.add(m); }; for (const s of [1, -1]) tent(s * 2.95, W.CASTLE.y + 6, W.CASTLE.z - .1, 1.7, 5); tent(0, W.CASTLE.y + 6.1, W.CASTLE.z + W.CASTLE.half + 1.95, 1.75, 3.2);
  // débris : poutres noires, boucliers, flèches
  { const k = new Kit(); for (const h of W.HOUSES.slice(0, 18)) for (let i = 0; i < 9; i++) { const a = R(0, 6.28), r = R(3.2, 4.8), x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; k.box(R() < .7 ? '#17110d' : '#3a322b', R(.6, 2), .14, .16, x, W.height(x, z) + R(0, .1), z, { y: R(0, 3), z: R(-.25, .25) }); } for (let i = 0; i < 26; i++) { const x = R(-8, 8), z = R(13, 40); if (!W.free(x, z)) continue; if (i % 2) { k.cyl(i % 4 > 1 ? '#24509a' : '#5e1219', .42, .42, .07, x, .04, z, 14, { x: R(-.12, .12), z: R(-.12, .12) }); k.ball(GOLD, .1, x, .13, z); } else { k.cyl('#5a4028', .02, .02, .9, x, 0, z, 5, { x: R(-.5, .5), z: R(-.5, .5) }); } } foes.add(k.mesh(wood)); }

  const F = makeFire(g, R), KEEP = F.sites.length - 3, CHU = F.sites.length - 4;


  // ---- figurants : une géométrie par tenue ----
  const team = (n, looks) => { const geo = looks.map(() => null); return Array.from({ length: n }, (_, i) => { const j = i % looks.length, p = g.person({ ...looks[j], geometry: geo[j] }); geo[j] ||= p.mesh.geometry; p.seed = R(0, 100); p.rotation.order = 'YXZ'; p.visible = false; p.s0 = p.scale.y; return p; }); };
  const bl = { role: 'chevalier', body: '#24509a', plume: '#24509a', shield: '#24509a', sword: 1, scale: 1.28 }, rd = { role: 'chevalier', body: '#6e141d', plume: '#141014', shield: '#1b171c', emblem: '#3a0b10', sword: 1, scale: 1.32 };
  const vill = team(12, [{ ...LOOKS[3], fork: 1 }, { ...LOOKS[8], sword: 1 }, { ...LOOKS[7], sword: 1 }, { ...LOOKS[9], sword: 1 }, { ...LOOKS[5], sword: 1 }, { ...LOOKS[10], sword: 1 }, { ...LOOKS[11], fork: 1 }, { ...LOOKS[6], fork: 1 }].map((o) => ({ ...o, basket: 0, scale: 1.27 })));
  const olds = [...vill, ...team(10, [bl])], news = team(12, [{ ...bl, plume: '#f2efe6', cape: '#1f3f80' }]), army = [...olds, ...news], ghosts = team(66, [bl]), red = team(100, [{ ...rd, horns: 1, plume: 0 }, rd, { ...rd, horns: 1, plume: 0, body: '#221c22', cape: '#5a1018' }]);
  const gm = new THREE.MeshStandardMaterial({ color: '#8fb8ff', emissive: '#5f8fe8', emissiveIntensity: .5, transparent: true, opacity: .3, roughness: 1 }); for (const a of ghosts) { a.solid = a.mesh.material; a.mesh.castShadow = false; }
  // Napoléon 2 : cheveux blancs, cape violette et noire comme sur la photo de profil
  const EMP = { role: 'marchand', body: '#232c55', trim: '#e0b03c', legs: '#ece5d4', sleeve: '#232c55', hair: '#f1eff4', longHair: 1, cape: '#5b2a9d', empereur: 1, sword: 1, scale: 1.5 };
  const emp = team(1, [EMP])[0], rider = team(1, [{ ...EMP, scale: 1 }])[0], horse = makeHorse(); horse.scale.setScalar(1.5); scene.add(horse); horse.seat.add(rider);
  const black = new THREE.MeshStandardMaterial({ color: '#0b0a10', roughness: .7 }), empM = emp.mesh.material, cast = [...army, ...ghosts, ...red, emp];

  // ---- gestes ----
  const at = (a, x, z, dir, y = 0) => { a.visible = true; a.position.set(x, W.groundY(x, z) + y, z); a.rotation.set(0, dir, 0); a.scale.setScalar(a.s0); };
  const run = (a, x, z, dir, t, o = {}) => { at(a, x, z, dir); g.animate(a, 1, o.walk ? 0 : 1, t * (o.walk ? 6.5 : 13) + a.seed, t); const b = a.bone; if (o.up) { b.armR.rotation.set(-2.55 + .2 * Math.sin(t * 13 + a.seed), 0, -.2); b.foreR.rotation.x = -.5; } if (a.look.torch) { b.armR.rotation.set(-1.25 + .12 * Math.sin(t * 9 + a.seed), 0, -.25); b.foreR.rotation.x = 1.0; } };
  const stand = (a, x, z, dir, t) => { at(a, x, z, dir); g.animate(a, 0, 0, 0, t); if (a.look.torch) { a.bone.armR.rotation.set(-.5, 0, -.3); a.bone.foreR.rotation.x = .3; } };
  const cheer = (a, t, k = 1) => { const b = a.bone; b.armR.rotation.x = lerp(b.armR.rotation.x, -2.75 + .18 * Math.sin(t * 8 + a.seed), k); b.armR.rotation.z = lerp(b.armR.rotation.z, -.2, k); b.foreR.rotation.x = lerp(b.foreR.rotation.x, a.look.sword ? -.2 : .1, k); };
  const swing = (u) => u < .42 ? lerp(-.95, -2.75, io(u / .42)) : u < .54 ? lerp(-2.75, -.55, ((u - .42) / .12) ** 1.6) : lerp(-.55, -.95, io((u - .54) / .46));      // armé, coup, retour
  const tip = (a, S = .75) => { a.updateMatrixWorld(true); a.bone.foreR.localToWorld(v3.set(-.007, .45, .06)); F.flames.add(v3.x, v3.y, v3.z, S, 1, a.seed, 1.5); };

  // ---- découpage ----
  const tNew = word(0, /douze/i, 2) - .35, tWe = word(0, /sommes/i, 4.6) - .35, t34 = word(0, /trente/i, 5.6), tChief = L[1].s - .4, tPse = word(1, /chelsimae/i, 2) - .08, tNap = word(2, /napoléon/i, 1) - .05, tHorse = L[2].e + .55, tFoe = L[3].s - .35, tFight = word(3, /battre/i, 3) - .4, tMiss = word(3, /manque/i, 6) - .75, t66 = word(3, /soixante/i, 7), tAbo = L[4].s - .35, tTap = L[4].e + .45;
  const shots = [  // [début, position A→B, regard A→B, champ A→B, courbe, acteurs(t, u, temps local)]
    [0, [0, 8, 95], [0, 5.4, 86], [0, 3.6, 58], [0, 2.6, 62], 50, 46, out, (t) => arrive(t)],
    [tNew, [-9.6, 1.7, 73.5], [-6.6, 2, 73], [-11, 1.7, 66], [1.5, 1.6, 65.5], 48, 44, io, (t) => arrive(t)],
    [tWe, [0, 3.4, 79], [0, 4.8, 84], [0, 2, 64], [0, 2.6, 64], 48, 50, out, (t) => arrive(t)],
    [tChief, [2.2, 2, 80], [.6, 2.1, 77], [0, 2.9, 70], [0, 3.45, 70], 44, 38, io, (t) => crowd(t)],
    [tNap, [-1.5, 1.35, 75.2], [1.5, 1.6, 75.9], [0, 2.75, 70], [0, 2.85, 70], 42, 48, out, (t) => crowd(t)],
    [tHorse, [1.4, 1.4, 79.6], [-1.6, 1.9, 80.8], [-1, 3.3, 71.4], [-1, 3.4, 71.4], 50, 52, io, (t) => cavalier(t, 1)],
    [tFoe, [1.4, 1.9, 63.5], [-1, 10, 67], [0, 2, 50], [0, 3, 38], 48, 54, io, (t) => enemies(t)],
    [tFight, [4.6, 3.2, 88], [-1.5, 5.8, 84.5], [0, 2.6, 60], [0, 3, 50], 46, 48, io, (t) => face(t)],
    [tMiss, [0, 5, 84], [0, 13, 90], [0, 1.6, 66], [0, .6, 63], 50, 50, io, (t) => missing(t)],
    [tAbo, [2.6, 1.6, 83], [.2, 2, 82.4], [.1, 3, 73.4], [.1, 3.3, 73.4], 48, 50, out, (t) => { missing(t); cavalier(t, t > tTap ? 1 : 0, 73.4); }],
  ];
  const cuts = shots.map((s) => s[0]);
  // 22 anciens sur deux rangs, 12 nouveaux qui courent se placer devant
  const slot = (i) => i < 22 ? [(i % 11 - 5) * 1.75 + (i > 10 ? .8 : 0), 63.6 - Math.floor(i / 11) * 2] : [(i - 27.5) * 1.6, 65.8], ti = (i) => tNew + .75 + ((i - 22) * 5 % 12) / 11 * (tWe - tNew - .1);
  function arrive(t) { army.forEach((a, i) => { const [x, z] = slot(i); if (i < 22) { stand(a, x, z, 0, t); if (t > t34) cheer(a, t, io(prog(t, t34, t34 + .3))); return; } const s = x < 0 ? -1 : 1, d = (ti(i) - t) * 6.6; if (d > 30) return; if (d > 0) run(a, x + s * d, z + Math.min(2, d * .12), -s * Math.PI / 2, t); else { stand(a, x, z, -s * Math.PI / 2 * Math.exp(d * .9), t); if (t > t34) cheer(a, t, io(prog(t, t34, t34 + .3))); } }); }
  function crowd(t) { const on = t >= tNap, k = on ? io(prog(t, tNap + .1, tNap + .45)) : 0; army.forEach((a, i) => { const [x, z] = slot(i); stand(a, x, z + .4, 0, t); if (k) cheer(a, t + i * .05, k); }); at(emp, 0, 70, 0, .62); g.animate(emp, 0, 0, 0, t); emp.mesh.material = on ? empM : black; const b = emp.bone; if (on) { b.head.rotation.set(-.06, Math.sin(t * 1.3) * .12, 0); b.armR.rotation.set(lerp(-.4, -2.85, k), 0, -.12); b.foreR.rotation.x = lerp(-.5, .75, k); b.armL.rotation.set(-.3, 0, .55); b.foreL.rotation.set(-1.5, 0, 0); b.capeA.rotation.x = .3 + .1 * Math.sin(t * 4); b.capeB.rotation.x = .25 + .14 * Math.sin(t * 4 - 1); } }
  function mount(t, k, x, z, dir) { horse.visible = rider.visible = true; horse.position.set(x, 0, z); horse.rotation.y = dir; poseHorse(horse, t, k); g.animate(rider, 0, 0, 0, t); ride(rider, k); const b = rider.bone; b.armR.rotation.set(-2.5, 0, -.3); b.foreR.rotation.x = .45 + .1 * Math.sin(t * 5); b.head.rotation.set(-.05, .1 * Math.sin(t), 0); b.capeA.rotation.x += .12 * Math.sin(t * 5); b.capeB.rotation.x += .2 * Math.sin(t * 5 - 1); }
  function cavalier(t, up, z = 71.4) { const s = up && z < 72 ? tHorse : tTap, k = up ? out(prog(t, s + .1, s + .7)) * (z < 72 ? 1 : 1 - io(prog(t, s + 1.5, s + 2.2))) : 0; if (z < 72) { army.forEach((a, i) => { const [x, q] = slot(i); stand(a, x, q - .4, 0, t); cheer(a, t + i * .05, 1); }); } mount(t, k, 0, z, z < 72 ? 1.2 : 1.0); }
  function enemies(t) { red.forEach((a, i) => { const c = i % 5, r = Math.floor(i / 5); stand(a, (c - 2) * 1.35, 56 - r * 1.95, 0, t); const h = Math.max(0, Math.sin(t * 7.5)) ** 2; a.bone.armR.rotation.set(-1.0 - h * .9, 0, -.2); a.bone.foreR.rotation.x = -.5 - h * .4; a.bone.head.rotation.x = .02; }); }
  function face(t) { enemies(t); army.forEach((a, i) => { const x = (i % 12 - 5.5) * 1.6, z = 71 + Math.floor(i / 12) * 1.9; stand(a, x, z, Math.PI, t); cheer(a, t, .25); }); mount(t, 0, 0, 67.6, Math.PI); }
  // carré de 100 places : 34 soldats, 66 silhouettes à remplir
  const grid = Array.from({ length: 100 }, (_, i) => [(i % 10 - 4.5) * 1.62, 69.4 - Math.floor(i / 10) * 1.75]);
  function missing(t) { army.forEach((a, i) => { stand(a, ...grid[i], 0, t); if (t > tAbo) cheer(a, t + i * .05, io(prog(t, tAbo + .2, tAbo + .6))); }); ghosts.forEach((a, i) => { const j = i + 34, q = prog(t, tMiss + .5 + i * .012, tMiss + .8 + i * .012), solid = t > tTap + i * .024; if (!q) return; stand(a, ...grid[j], 0, t); a.mesh.material = solid ? a.solid : gm; const p = solid ? pop(t, tTap + i * .024, .3) : 1; a.scale.setScalar(a.s0 * (solid ? .8 + .2 * p : out(q))); if (solid) cheer(a, t, 1); }); }

  const rk = new Kit(); rk.cyl('#6d675e', 1.15, 1.5, .5, 0, 0, 0, 9); rk.cyl('#7a746a', .8, 1.1, .2, 0, .45, 0, 8); const rock = rk.mesh(wood); rock.position.set(0, 0, 70); scene.add(rock);
  const bleus = [[-5.6, 61], [5.6, 61], [-10.4, 62], [10.4, 62]].map(([x, z]) => pole(x, 0, z, 1.7, triM, 4.2));
  const state = (t) => (s, i) => [s.keep ? .5 : s.big ? .74 : .8 + .09 * Math.sin(i * 7), (i % 3 === 0 ? .3 : .05) * (t >= tFoe && t < tMiss ? 1.6 : 1), .55];

  // ---- habillage 2D ----
  const cv = document.getElementById('out2'), x = cv.getContext('2d', { alpha: false });
  const font = (s, w = 800) => { x.font = `${w} ${s}px "Baloo 2"`; }, mid = () => { x.textAlign = 'center'; x.textBaseline = 'middle'; }, rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
  function pop(t, a, d = .28) { const u = prog(t, a, a + d); return u <= 0 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; }
  const fit = (s, size, w) => { font(size); const m = x.measureText(s).width; if (m > w) font(size * w / m); };
  const stroke = (s, X, Y, f, lw = 24) => { x.lineJoin = 'round'; x.lineWidth = lw; x.strokeStyle = INK; x.strokeText(s, X, Y + lw / 4); x.fillStyle = f; x.fillText(s, X, Y); };
  const heart = (X, Y, s, f) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = f; x.beginPath(); x.moveTo(0, .9); x.bezierCurveTo(-1.5, -.1, -.95, -1.05, -.45, -.95); x.bezierCurveTo(-.15, -.9, 0, -.6, 0, -.45); x.bezierCurveTo(0, -.6, .15, -.9, .45, -.95); x.bezierCurveTo(.95, -1.05, 1.5, -.1, 0, .9); x.fill(); x.restore(); };

  const photo = await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = './avatar4.jpg'; });
  const disc = (X, Y, r, lw = 12) => { x.save(); x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = '#2a2140'; x.fill(); x.clip(); if (photo) x.drawImage(photo, X - r * 1.02, Y - r * 1.02, r * 2.04, r * 2.04); x.restore(); x.beginPath(); x.arc(X, Y, r, 0, 7); x.lineWidth = lw; x.strokeStyle = '#ffd52e'; x.stroke(); };
  const groups = []; for (const w of TM.words) { const q = groups.at(-1), n = q && q.map((a) => a.w).join(' ').length; if (!q || q[0].l !== w.l || n + w.w.length > 17 || /[,.!?:]$/.test(q.at(-1).w)) groups.push([w]); else q.push(w); }
  function subs(t) {
    const i = groups.findLastIndex((q) => q[0].s - .06 <= t); if (i < 0) return; const q = groups[i], end = Math.min(q.at(-1).e + .45, groups[i + 1] ? groups[i + 1][0].s - .06 : 1e9); if (t > end) return;
    let s = 104; font(s); const txt = q.map((w) => w.w.replace(/[,.:]+$/, '').toUpperCase()); let W0 = x.measureText(txt.join(' ')).width; if (W0 > 940) { s *= 940 / W0; font(s); W0 = x.measureText(txt.join(' ')).width; }
    x.save(); x.translate(WI / 2, 1385); const p = .8 + .2 * pop(t, q[0].s - .06, .18); x.scale(p, p); x.textAlign = 'left'; x.textBaseline = 'middle'; let X = -W0 / 2; const sp = x.measureText(' ').width;
    q.forEach((w, j) => { stroke(txt[j], X, 0, t >= w.s - .05 && t < (q[j + 1]?.s ?? 1e9) - .05 ? '#ffd52e' : '#fff'); X += x.measureText(txt[j]).width + sp; }); x.restore();
  }

  function counter(t) {                  // l'armée passe de 22 à 34
    const a = pop(t, .1) * (1 - prog(t, tChief - .1, tChief)); if (a <= 0) return; const n = 22 + news.filter((_, j) => t >= ti(j + 22)).length, k = pop(t, t34, .3); x.save(); x.translate(WI / 2, 370); x.scale(a, a); x.fillStyle = INK + 'e6'; rr(-440, -170, 880, 340, 54); x.fill(); mid();
    x.fillStyle = '#ffd52e'; font(56, 700); x.fillText('Notre armée', 0, -104); x.save(); x.translate(0, 14); const z = 1 + .22 * Math.sin(Math.PI * prog(t, t34, t34 + .35)); x.scale(z, z); x.fillStyle = t >= t34 ? '#7be07b' : '#fff'; font(150); x.fillText(`${n} / 100`, 0, 0); x.restore(); x.fillStyle = '#ffffff30'; rr(-370, 100, 740, 34, 17); x.fill(); x.fillStyle = '#4f9bff'; rr(-370, 100, 7.4 * n, 34, 17); x.fill();
    const b = pop(t, tNew + .2); if (b) { x.translate(285, 190); x.rotate(-.1); x.scale(b, b); x.fillStyle = '#2fa84f'; rr(-150, -72, 300, 144, 34); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 8; x.stroke(); x.fillStyle = '#fff'; font(108); x.fillText('+ 12', 0, 6); } x.restore();
  }
  function winner(t) {                   // le commentaire gagnant, puis la plaque
    if (t < tChief || t >= tFoe) return; mid(); if (t < tNap) { const q = pop(t, tChief + .15); if (!q) return; x.save(); x.translate(WI / 2, 220); x.scale(q, q); fit('LE CHEF DE L’ARMÉE', 104, 960); stroke('LE CHEF DE L’ARMÉE', 0, 0, '#ffd52e'); x.restore();
      const a = pop(t, tPse, .32); if (!a) return; x.save(); x.translate(WI / 2, 440); x.scale(a, a); x.shadowColor = '#0008'; x.shadowBlur = 40; x.shadowOffsetY = 14; x.fillStyle = '#fff'; rr(-480, -130, 960, 260, 60); x.fill(); x.shadowColor = 'transparent'; disc(-330, 0, 105, 9); x.textAlign = 'left'; x.fillStyle = INK; font(92); x.fillText(PSEUDO, -200, -28); x.fillStyle = '#8b8794'; font(44, 700); x.fillText('Je veux être le chef', -200, 52); heart(395, -4, 44 + 4 * Math.sin(t * 12), '#ff2d55'); x.restore(); return; }
    const a = pop(t, tNap + .05, .35); x.save(); x.translate(WI / 2, 345); x.scale(a, a); x.fillStyle = INK + 'e6'; rr(-500, -160, 1000, 320, 70); x.fill(); x.strokeStyle = '#ffd52e'; x.lineWidth = 9; x.stroke(); disc(-325, 0, 155); x.fillStyle = '#fff'; fit(NOM, 130, 590); x.fillText(NOM, 160, -30); x.fillStyle = '#ffd52e'; font(52, 700); x.fillText(PSEUDO + ' · chef de l’armée', 160, 72, 590); x.restore();
  }
  const CF = Array.from({ length: 110 }, () => ({ x: R(0, WI), v: R(380, 760), s: R(14, 28), p: R(0, 6), d: R(0, .7), c: ['#ffd52e', '#8a4ff0', '#5cc8ff', '#fff', '#ff4d6d'][Math.floor(R(0, 5))] }));
  const confetti = (t, a, d) => { if (t < a || t > a + d) return; for (const f of CF) { const u = t - a - f.d; if (u < 0) continue; x.save(); x.translate(f.x + Math.sin(u * 3 + f.p) * 50, -40 + u * f.v); x.rotate(u * 4 + f.p); x.globalAlpha = cl((a + d - t) * 2.5); x.fillStyle = f.c; x.fillRect(-f.s / 2, -f.s / 4, f.s, f.s / 2 * (.4 + .6 * Math.abs(Math.sin(u * 7 + f.p)))); x.restore(); } };
  function versus(t) {
    const a = pop(t, tFight + .1) * (1 - prog(t, tMiss - .12, tMiss)); if (a <= 0) return; x.save(); x.translate(WI / 2, 350); x.scale(a, a); mid(); for (const [s, c, n, l] of [[-1, '#24509a', '34', 'NOUS'], [1, '#a3182a', '100', 'ENNEMI']]) { x.fillStyle = c + 'f0'; rr(s < 0 ? -480 : 30, -150, 450, 300, 50); x.fill(); x.fillStyle = '#fff'; font(170); x.fillText(n, s * 255, -20); font(56, 700); x.fillStyle = '#ffe9b0'; x.fillText(l, s * 255, 95); } x.fillStyle = '#ffd52e'; x.beginPath(); x.arc(0, 0, 82, 0, 7); x.fill(); x.fillStyle = INK; font(82); x.fillText('VS', 0, 6); x.restore();
  }
  function lack(t) {
    const a = pop(t, tMiss + .15) * (1 - prog(t, tAbo - .1, tAbo)); if (a <= 0) return; const h = 1 + .18 * Math.sin(Math.PI * prog(t, t66, t66 + .4)); x.save(); x.translate(WI / 2, 350); x.scale(a * h, a * h); x.fillStyle = INK + 'e6'; rr(-450, -170, 900, 340, 60); x.fill(); mid(); x.fillStyle = '#ffd52e'; font(64, 700); x.fillText('Il manque encore', 0, -100); x.fillStyle = t > t66 ? '#ff5a5f' : '#fff'; fit('66 ABONNÉS', 170, 800); x.fillText('66 ABONNÉS', 0, 36); x.fillStyle = '#ffffff30'; rr(-370, 118, 740, 26, 13); x.fill(); x.fillStyle = '#4f9bff'; rr(-370, 118, 7.4 * 34, 26, 13); x.fill(); x.restore();
  }
  function cta(t) {
    const a = pop(t, tAbo + .1, .35); if (!a) return; const ok = t > tTap, pr = 1 - .09 * Math.max(0, 1 - Math.abs(t - tTap) * 9); x.save(); x.translate(WI / 2, 300); x.scale(a, a); mid(); fit('REJOINS NAPOLÉON 2', 110, 960); stroke('REJOINS NAPOLÉON 2', 0, -40, '#ffd52e'); font(76); stroke('Objectif : 100 abonnés', 0, 72, '#fff', 20); x.restore();
    x.save(); x.translate(WI / 2, ok ? 1420 : 1560); const z = a * pr * (1 + .02 * Math.sin(t * 8)); x.scale(z, z); x.fillStyle = ok ? '#f1f1f2' : '#fe2c55'; rr(-360, -92, 720, 184, 26); x.fill(); mid(); const f = ok ? '#161823' : '#fff'; x.fillStyle = f; font(100); x.fillText(ok ? 'Suivi' : 'Suivre', 52, 8); x.strokeStyle = f; x.lineWidth = 16; x.lineCap = x.lineJoin = 'round'; x.beginPath(); if (ok) { x.moveTo(-172, 2); x.lineTo(-142, 32); x.lineTo(-88, -32); } else { x.moveTo(-190, 0); x.lineTo(-126, 0); x.moveTo(-158, -32); x.lineTo(-158, 32); } x.stroke(); x.restore();
  }
  const qp = new THREE.Vector3(), qm = document.createElement('canvas'); qm.width = qm.height = 160; { const c = qm.getContext('2d'); c.font = '800 150px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 16; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText('?', 80, 88); c.fillStyle = '#ffd52e'; c.fillText('?', 80, 88); }
  const quest = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(qm), depthTest: false, toneMapped: false, fog: false })); quest.material.map.colorSpace = THREE.SRGBColorSpace; quest.renderOrder = 40; scene.add(quest);

  // ---- image ---- ambiances : [nuit, ciel, fumée, brume près, brume loin, lueur]
  const mood = (t) => t < tChief ? [.05, '#f2bd8c', '#5a4c46', 70, 260, .1] : t < tNap ? [.4, '#4a3f66', '#2a2430', 45, 200, .3] : t < tFoe ? [0, '#8fc6ee', '#6b625e', 80, 280, .05] : t < tMiss ? [.3, '#8c4a3e', '#241a1a', 40, 190, .6] : [.03, '#f4c58e', '#5a4c46', 70, 260, .1];
  let frame = 0; const sky = new THREE.Color(), fog = new THREE.Fog('#fff', 60, 280); g.flagMat.map = FOE; g.flagMat.needsUpdate = true; guards.forEach((a) => { a.visible = false; });
  function sim() { const t = frame++ / FPS; g.setNight(mood(t)[0]); g.update(1 / FPS); return t; }
  function draw(t) {
    const i = shots.findLastIndex((s) => t >= s[0]), s = shots[i], u = prog(t, s[0], cuts[i + 1] ?? TM.end), e = s[7](u), p = mixV(s[1], s[2], e), l = mixV(s[3], s[4], e), [, skyC, smC, n0, n1, glow] = mood(t);
    camera.position.set(...p); camera.fov = lerp(s[5], s[6], e); camera.updateProjectionMatrix(); camera.lookAt(...l); sky.set(skyC); scene.background = sky; scene.fog = fog; fog.color.copy(sky); fog.near = n0; fog.far = n1;
    for (const a of cast) a.visible = false; horse.visible = false; F.begin(t, state(t), glow, smC); s[8](t, u, t - s[0]); F.end(); g.mats.glow.emissiveIntensity = 0;
    bulbs.forEach((b) => { b.visible = true; b.intensity = 0; }); if (t >= tChief && t < tNap) { bulbs[0].position.set(0, 4.6, 66.6); bulbs[0].color.set('#ffcf6a'); bulbs[0].intensity = 60; bulbs[1].position.set(2, 3, 76); bulbs[1].color.set('#8a6cff'); bulbs[1].intensity = 25; } if (t >= tFoe && t < tMiss) { bulbs[0].position.set(0, 7, 62); bulbs[0].color.set('#ff8a4c'); bulbs[0].intensity = 32; }
    rock.visible = t >= tChief && t < tHorse; bleus.forEach((b) => { b.visible = t < tFoe || t >= tMiss; });
    quest.visible = t >= tChief && t < tNap; if (quest.visible) { emp.updateMatrixWorld(true); emp.bone.head.localToWorld(qp.set(0, .19, .1)); quest.position.copy(qp); quest.scale.setScalar(.8 * (1 + .08 * Math.sin(t * 6))); }
    renderer.render(scene, camera); x.globalAlpha = 1; x.drawImage(renderer.domElement, 0, 0, WI, HE);
    const vg = x.createRadialGradient(WI / 2, HE / 2, 650, WI / 2, HE / 2, 1250); vg.addColorStop(0, '#0000'); vg.addColorStop(1, t >= tFoe && t < tMiss ? '#1a0406b0' : '#0a082055'); x.fillStyle = vg; x.fillRect(0, 0, WI, HE);
    const fl = t >= tNap ? 1 - prog(t, tNap, tNap + .35) : 0; if (fl > 0) { x.fillStyle = `rgba(255,248,225,${fl * .9})`; x.fillRect(0, 0, WI, HE); }
    confetti(t, tNap + .05, tFoe - tNap - .05); confetti(t, tTap, 3); counter(t); winner(t); versus(t); lack(t); cta(t); if (t < L[4].e + .3) subs(t);
  }
  window.total = Math.round(TM.end * FPS);
  window.shoot = (n) => { let t = 0; while (frame <= n) t = sim(); draw(t); return cv.toDataURL('image/jpeg', .95).slice(23); };
  window.marks = { tNew, tWe, t34, tChief, tPse, tNap, tHorse, tFoe, tFight, tMiss, t66, tAbo, tTap, end: TM.end };
  window.ready = true;
};
await import('/src/village/main.js');
