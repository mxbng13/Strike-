// Épisode 5 : « Ruben, guerrier de Napoléon 2 » (1080 × 1920, 30 images/s). Temps calés sur timing5.json.
import * as THREE from 'three';
import * as W from '/src/village/world.js';
import { Kit } from '/src/village/kit.js';
import { LOOKS } from '/src/village/looks.js';
import { makeFire } from './feu.js';
import { makeHorse, poseHorse, gallopHorse, ride } from './cheval.js';
const WI = 1080, HE = 1920, FPS = 30, GOLD = '#ffc93c', INK = '#1d1530', PSEUDO = 'Ruben';
const TM = await (await fetch('./timing5.json')).json(), L = TM.lines, word = (l, re, d = 0, k = 0) => { const w = TM.words.filter((w) => w.l === l && re.test(w.w))[k]; return w ? w.s : L[l].s + d; };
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
  // Ruben : tout en noir comme sa photo de profil, plumet et cape au bleu de l'armée
  const RUB = { ...bl, body: '#16151b', shield: '#121117', plume: '#2f6fe0', cape: '#1d4fb0', scale: 1.36 }, ruben = team(1, [RUB])[0];
  const olds = [...vill, ...team(22, [bl])], news = [ruben, ...team(13, [{ ...bl, plume: '#f2efe6', cape: '#1f3f80' }])], army = [...olds, ...news], ghosts = team(52, [bl]), red = team(100, [{ ...rd, horns: 1, plume: 0 }, rd, { ...rd, horns: 1, plume: 0, body: '#221c22', cape: '#5a1018' }]);
  const gm = new THREE.MeshStandardMaterial({ color: '#8fb8ff', emissive: '#5f8fe8', emissiveIntensity: .5, transparent: true, opacity: .3, roughness: 1 }); for (const a of ghosts) { a.solid = a.mesh.material; a.mesh.castShadow = false; }
  // Napoléon 2 : cheveux blancs, cape violette et noire comme sur la photo de profil
  const EMP = { role: 'marchand', body: '#232c55', trim: '#e0b03c', legs: '#ece5d4', sleeve: '#232c55', hair: '#f1eff4', longHair: 1, cape: '#5b2a9d', empereur: 1, sword: 1, scale: 1.5 };
  const emp = team(1, [EMP])[0], rider = team(1, [{ ...EMP, scale: 1 }])[0], horse = makeHorse(); horse.scale.setScalar(1.5); scene.add(horse); horse.seat.add(rider);
  const cast = [...army, ...ghosts, ...red, emp];

  // ---- gestes ----
  const at = (a, x, z, dir, y = 0) => { a.visible = true; a.position.set(x, W.groundY(x, z) + y, z); a.rotation.set(0, dir, 0); a.scale.setScalar(a.s0); };
  const run = (a, x, z, dir, t, o = {}) => { at(a, x, z, dir); g.animate(a, 1, o.walk ? 0 : 1, t * (o.walk ? 6.5 : 13) + a.seed, t); const b = a.bone; if (o.up) { b.armR.rotation.set(-2.55 + .2 * Math.sin(t * 13 + a.seed), 0, -.2); b.foreR.rotation.x = -.5; } if (a.look.torch) { b.armR.rotation.set(-1.25 + .12 * Math.sin(t * 9 + a.seed), 0, -.25); b.foreR.rotation.x = 1.0; } };
  const stand = (a, x, z, dir, t) => { at(a, x, z, dir); g.animate(a, 0, 0, 0, t); if (a.look.torch) { a.bone.armR.rotation.set(-.5, 0, -.3); a.bone.foreR.rotation.x = .3; } };
  const cheer = (a, t, k = 1) => { const b = a.bone; b.armR.rotation.x = lerp(b.armR.rotation.x, -2.75 + .18 * Math.sin(t * 8 + a.seed), k); b.armR.rotation.z = lerp(b.armR.rotation.z, -.2, k); b.foreR.rotation.x = lerp(b.foreR.rotation.x, a.look.sword ? -.2 : .1, k); };
  const swing = (u) => u < .42 ? lerp(-.95, -2.75, io(u / .42)) : u < .54 ? lerp(-2.75, -.55, ((u - .42) / .12) ** 1.6) : lerp(-.55, -.95, io((u - .54) / .46));      // armé, coup, retour
  const kneel = (a, k) => { const b = a.bone; a.position.y -= .56 * k; b.legL.rotation.x = lerp(b.legL.rotation.x, -1.5, k); b.shinL.rotation.x = lerp(b.shinL.rotation.x, 1.5, k); b.legR.rotation.x = lerp(b.legR.rotation.x, .12, k); b.shinR.rotation.x = lerp(b.shinR.rotation.x, 1.5, k); b.footR.rotation.x = .5 * k; b.spine.rotation.x = .12 * k; b.head.rotation.x = .38 * k; };

  // ---- découpage ----
  const tNew = word(0, /quatorze/i, 3) - .35, tMore = word(0, /quatorze/i, 5, 1) - .3, tRub = L[1].s - .4, tName = word(1, /ruben/i, 1) - .08, tDub = word(1, /devenir/i, 2) - .25, tHero = L[1].e + 1.15, tMiss = L[2].s - .35, t48 = word(2, /quarante/i, 1), tLack = word(2, /manque/i, 3) - .35, t52 = word(2, /cinquante/i, 4), tWar = word(2, /vaincre/i, 5) - .35, tCharge = word(2, /village/i, 6) - .05, tAbo = L[3].s - .4, tLike = word(3, /like/i, .4), tShare = word(3, /partage/i, 1), tBtn = word(3, /abonne/i, 1.6) - .05, tTap = L[3].e + .5;
  const shots = [  // [début, position A→B, regard A→B, champ A→B, courbe, acteurs(t, u, temps local)]
    [0, [-9, 1.5, 81.5], [8, 1.7, 81.5], [-9.6, 2.9, 71], [9.4, 2.9, 71], 50, 50, lin, (t, u) => gallop(t, u)],
    [tNew, [-10.6, 1.8, 77.5], [-6, 2.1, 77], [-9, 1.9, 69], [1.5, 1.8, 68], 50, 46, io, (t) => arrive(t)],
    [tMore, [0, 3.2, 84], [0, 6, 89], [0, 2.5, 68], [0, 2.9, 66], 48, 50, out, (t) => { arrive(t); mount(t, 0, 0, 72.6, .9); }],
    [tRub, [1.6, 1.5, 80], [.7, 1.9, 77.6], [0, 2.1, 70], [0, 2.55, 73], 44, 40, io, (t) => step(t)],
    [tDub, [1.4, 1.9, 81.2], [-1, 1.8, 80.4], [-.1, 2.35, 73], [-.1, 2.25, 73], 44, 42, io, (t) => dub(t)],
    [tHero, [1.3, 1.2, 78.3], [-1.1, 1.35, 78.9], [0, 2.75, 73], [0, 2.85, 73], 44, 50, out, (t) => heroic(t)],
    [tMiss, [0, 3.4, 81], [0, 12.5, 90], [0, 2, 68], [0, .6, 63], 48, 52, io, (t) => missing(t)],
    [tWar, [3.6, 4.2, 93], [-1, 5.6, 86], [0, 2.6, 62], [0, 2.8, 52], 46, 50, io, (t) => charge(t)],
    [tCharge, [-1.6, 1.2, 62.5], [1.2, 1.5, 60], [0, 2.6, 74], [0, 2.7, 70], 50, 54, lin, (t) => charge(t)],
    [tAbo, [1.6, 1.6, 85.6], [-.6, 2, 85], [0, 3.1, 73.4], [0, 3.4, 73.4], 48, 50, out, (t) => { missing(t); mount(t, t > tTap ? out(prog(t, tTap + .1, tTap + .7)) * (1 - io(prog(t, tTap + 1.6, tTap + 2.3))) : 0, 1.15, 73, .55); stand(ruben, -1.75, 75.4, .15, t); cheer(ruben, t, io(prog(t, tTap, tTap + .3))); }],
  ];
  const cuts = shots.map((s) => s[0]);
  // 34 anciens sur trois rangs, 14 nouveaux qui courent se placer devant, Ruben au centre
  const N0 = 34, slot = (i) => i < 22 ? [(i % 11 - 5) * 1.75 + (i > 10 ? .8 : 0), 66 - Math.floor(i / 11) * 2] : i < N0 ? [(i - 27.5) * 1.7, 62] : [((i - N0 + 7) % 14 - 7) * 1.55, 68.4], ti = (i) => tNew + .7 + ((i - N0) * 5 % 14) / 13 * (tMore - tNew - .5);
  function arrive(t) { const c = io(prog(t, tMore, tMore + .35)); army.forEach((a, i) => { const [x, z] = slot(i); if (i < N0) { stand(a, x, z, 0, t); cheer(a, t + i * .05, c); return; } const s = x < 0 ? -1 : 1, d = (ti(i) - t) * 6.6; if (d > 30) return; if (d > 0) run(a, x + s * d, z + Math.min(2, d * .12), -s * Math.PI / 2, t); else { stand(a, x, z, -s * Math.PI / 2 * Math.exp(d * .9), t); cheer(a, t + i * .05, c); } }); }
  const arm = (t) => { const b = rider.bone; b.armR.rotation.set(-2.5, 0, -.3); b.foreR.rotation.x = .45 + .1 * Math.sin(t * 5); b.head.rotation.set(-.05, .1 * Math.sin(t), 0); b.capeA.rotation.x += .12 * Math.sin(t * 5); b.capeB.rotation.x += .2 * Math.sin(t * 5 - 1); };
  function mount(t, k, x, z, dir) { horse.visible = rider.visible = true; horse.position.set(x, 0, z); horse.rotation.y = dir; poseHorse(horse, t, k); g.animate(rider, 0, 0, 0, t); ride(rider, k); arm(t); }
  function rush(t, x, z, dir) { mount(t, 0, x, z, dir); gallopHorse(horse, t * 14); const b = rider.bone; b.spine.rotation.x = .22 + .05 * Math.sin(t * 14); b.capeA.rotation.x = .95 + .1 * Math.sin(t * 14); b.capeB.rotation.x = .45 + .2 * Math.sin(t * 14 - 1); }
  function gallop(t, u) { olds.forEach((a, i) => { const [x, z] = slot(i); stand(a, x, z, 0, t); cheer(a, t + i * .05, 1); }); rush(t, lerp(-10.5, 9.5, u), 71, Math.PI / 2); }
  function crowd(t, k) { army.forEach((a, i) => { if (a === ruben) return; const [x, z] = slot(i); stand(a, x, z, 0, t); if (k) cheer(a, t + i * .05, k); }); }
  function step(t) { crowd(t, 0); const u = prog(t, tRub + .15, tDub - .1), z = lerp(68.4, 73, u); if (u > 0 && u < 1) { run(ruben, 0, z, 0, t, { walk: 1 }); for (const k of ['legL', 'legR', 'shinL', 'shinR']) ruben.bone[k].rotation.x *= .6; } else stand(ruben, 0, z, 0, t); }
  // adoubement : genou à terre, l'épée de Napoléon 2 touche l'épaule puis se lève
  function dub(t) { crowd(t, 0); stand(ruben, .95, 73, -Math.PI / 2, t); kneel(ruben, io(prog(t, tDub, tDub + .4))); at(emp, -1.35, 73, Math.PI / 2); g.animate(emp, 0, 0, 0, t); const b = emp.bone, d = L[1].e - tDub, a = prog(t, tDub + .3, tDub + .75), s = io(prog(t, tDub + d * .75, tDub + d * .75 + .4)); b.armR.rotation.set(lerp(-.3, -1.13 - 1.1 * s, io(a)), 0, lerp(-.1, -.03, io(a))); b.foreR.rotation.x = lerp(0, .75, io(a)); b.head.rotation.x = .16; b.armL.rotation.set(-.2, 0, .2); }
  function heroic(t) { const k = io(prog(t, tHero + .1, tHero + .45)); crowd(t, k); stand(ruben, 0, 73, 0, t); cheer(ruben, t, k); ruben.bone.head.rotation.set(-.08, .1 * Math.sin(t * 1.4), 0); ruben.bone.capeA.rotation.x = .3 + .1 * Math.sin(t * 4); ruben.bone.capeB.rotation.x = .25 + .14 * Math.sin(t * 4 - 1); stand(emp, -2.7, 70.8, .3, t); cheer(emp, t, k); }
  function enemies(t) { red.forEach((a, i) => { const c = i % 5, r = Math.floor(i / 5); stand(a, (c - 2) * 1.35, 55 - r * 1.95, 0, t); const h = Math.max(0, Math.sin(t * 7.5)) ** 2; a.bone.armR.rotation.set(-1.0 - h * .9, 0, -.2); a.bone.foreR.rotation.x = -.5 - h * .4; a.bone.head.rotation.x = .02; }); }
  function charge(t) { const front = t >= tCharge, z0 = front ? 72 - (t - tCharge) * 2.2 : 77 - (t - tWar) * 4; if (!front) enemies(t); let n = 0; army.forEach((a) => { if (a === ruben) return; const i = n++, x = (i % 10 - 4.5) * 1.65 + .3 * Math.sin(a.seed), z = z0 + 2.2 + Math.floor(i / 10) * 1.9 + .5 * Math.sin(a.seed * 3); run(a, x, z, Math.PI, t, { up: 1 }); }); run(ruben, -1.55, z0 - 1.2, Math.PI, t, { up: 1 }); rush(t, 1, z0, Math.PI); }
  // carré de 100 places : 48 soldats, 52 silhouettes à remplir
  const grid = Array.from({ length: 100 }, (_, i) => [(i % 10 - 4.5) * 1.62, 69.4 - Math.floor(i / 10) * 1.75]);
  function missing(t) { const fin = t >= tAbo, c = fin ? io(prog(t, tAbo + .2, tAbo + .6)) : io(prog(t, t48 - .1, t48 + .2)) * (1 - io(prog(t, tLack - .1, tLack + .3))); let n = 0; army.forEach((a, i) => { if (fin && a === ruben) return; stand(a, ...grid[n++], 0, t); if (c) cheer(a, t + i * .05, c); }); ghosts.forEach((a, i) => { const q = prog(t, tLack + i * .012, tLack + .3 + i * .012), solid = t > tTap + i * .03; if (!q) return; stand(a, ...grid[n + i], 0, t); a.mesh.material = solid ? a.solid : gm; const p = solid ? pop(t, tTap + i * .03, .3) : 1; a.scale.setScalar(a.s0 * (solid ? .8 + .2 * p : out(q))); if (solid) cheer(a, t, 1); }); }

  const bleus = [[-6.6, 60], [6.6, 60], [-11.4, 62], [11.4, 62]].map(([x, z]) => pole(x, 0, z, 1.7, triM, 4.2));
  const state = (t) => (s, i) => [s.keep ? .5 : s.big ? .74 : .8 + .09 * Math.sin(i * 7), (i % 3 === 0 ? .3 : .05) * (t >= tWar && t < tAbo ? 1.6 : 1), .55];

  // ---- habillage 2D ----
  const cv = document.getElementById('out2'), x = cv.getContext('2d', { alpha: false });
  const font = (s, w = 800) => { x.font = `${w} ${s}px "Baloo 2"`; }, mid = () => { x.textAlign = 'center'; x.textBaseline = 'middle'; }, rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
  function pop(t, a, d = .28) { const u = prog(t, a, a + d); return u <= 0 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; }
  const fit = (s, size, w) => { font(size); const m = x.measureText(s).width; if (m > w) font(size * w / m); };
  const stroke = (s, X, Y, f, lw = 24) => { x.lineJoin = 'round'; x.lineWidth = lw; x.strokeStyle = INK; x.strokeText(s, X, Y + lw / 4); x.fillStyle = f; x.fillText(s, X, Y); };
  const heart = (X, Y, s, f) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = f; x.beginPath(); x.moveTo(0, .9); x.bezierCurveTo(-1.5, -.1, -.95, -1.05, -.45, -.95); x.bezierCurveTo(-.15, -.9, 0, -.6, 0, -.45); x.bezierCurveTo(0, -.6, .15, -.9, .45, -.95); x.bezierCurveTo(.95, -1.05, 1.5, -.1, 0, .9); x.fill(); x.restore(); };

  // photo de profil de Ruben : toute noire
  const disc = (X, Y, r, lw = 12) => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = '#000'; x.fill(); x.lineWidth = lw; x.strokeStyle = '#ffd52e'; x.stroke(); };
  const groups = []; for (const w of TM.words) { const q = groups.at(-1), n = q && q.map((a) => a.w).join(' ').length; if (!q || q[0].l !== w.l || n + w.w.length > 17 || /[,.!?:]$/.test(q.at(-1).w)) groups.push([w]); else q.push(w); }
  function subs(t) {
    const i = groups.findLastIndex((q) => q[0].s - .06 <= t); if (i < 0) return; const q = groups[i], end = Math.min(q.at(-1).e + .45, groups[i + 1] ? groups[i + 1][0].s - .06 : 1e9); if (t > end) return;
    let s = 104; font(s); const txt = q.map((w) => w.w.replace(/[,.:]+$/, '').toUpperCase()); let W0 = x.measureText(txt.join(' ')).width; if (W0 > 940) { s *= 940 / W0; font(s); W0 = x.measureText(txt.join(' ')).width; }
    x.save(); x.translate(WI / 2, 1385); const p = .8 + .2 * pop(t, q[0].s - .06, .18); x.scale(p, p); x.textAlign = 'left'; x.textBaseline = 'middle'; let X = -W0 / 2; const sp = x.measureText(' ').width;
    q.forEach((w, j) => { stroke(txt[j], X, 0, t >= w.s - .05 && t < (q[j + 1]?.s ?? 1e9) - .05 ? '#ffd52e' : '#fff'); X += x.measureText(txt[j]).width + sp; }); x.restore();
  }

  function counter(t) {                  // l'armée passe de 34 à 48
    const a = pop(t, tNew - .1) * (1 - prog(t, tRub - .1, tRub)); if (a <= 0) return; const n = N0 + news.filter((_, j) => t >= ti(j + N0)).length, tf = ti(N0 + 11); x.save(); x.translate(WI / 2, 370); x.scale(a, a); x.fillStyle = INK + 'e6'; rr(-440, -170, 880, 340, 54); x.fill(); mid();
    x.fillStyle = '#ffd52e'; font(56, 700); x.fillText('L’armée de Napoléon 2', 0, -104); x.save(); x.translate(0, 14); const z = 1 + .22 * Math.sin(Math.PI * prog(t, tf, tf + .35)); x.scale(z, z); x.fillStyle = n >= 48 ? '#7be07b' : '#fff'; font(150); x.fillText(`${n} / 100`, 0, 0); x.restore(); x.fillStyle = '#ffffff30'; rr(-370, 100, 740, 34, 17); x.fill(); x.fillStyle = '#4f9bff'; rr(-370, 100, 7.4 * n, 34, 17); x.fill();
    const b = pop(t, tNew + .25); if (b) { x.translate(285, 190); x.rotate(-.1); x.scale(b, b); x.fillStyle = '#2fa84f'; rr(-150, -72, 300, 144, 34); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 8; x.stroke(); x.fillStyle = '#fff'; font(108); x.fillText('+ 14', 0, 6); } x.restore();
  }
  function title(t) { const a = pop(t, .1) * (1 - prog(t, tNew - .3, tNew - .15)); if (a <= 0) return; x.save(); x.translate(WI / 2, 330); x.scale(a, a); mid(); fit('SUPER NOUVELLE !', 124, 960); stroke('SUPER NOUVELLE !', 0, 0, '#ffd52e'); x.restore(); }
  function plate(t) {                    // Ruben : carte, puis plaque de guerrier
    if (t < tName || t >= tMiss) return; mid(); const hero = t >= tHero, a = pop(t, hero ? tHero + .05 : tName, .33); x.save(); x.translate(WI / 2, 345); x.scale(a, a);
    if (!hero) { x.shadowColor = '#0008'; x.shadowBlur = 40; x.shadowOffsetY = 14; x.fillStyle = '#fff'; rr(-440, -130, 880, 260, 60); x.fill(); x.shadowColor = 'transparent'; disc(-290, 0, 100, 9); x.textAlign = 'left'; x.fillStyle = INK; font(116); x.fillText(PSEUDO, -150, -22); x.fillStyle = '#8b8794'; font(48, 700); x.fillText('se propose comme guerrier', -150, 64, 550); x.restore(); return; }
    x.fillStyle = INK + 'e6'; rr(-500, -160, 1000, 320, 70); x.fill(); x.strokeStyle = '#ffd52e'; x.lineWidth = 9; x.stroke(); disc(-325, 0, 145); x.fillStyle = '#fff'; font(150); x.fillText('RUBEN', 160, -28); x.fillStyle = '#ffd52e'; font(56, 700); x.fillText('guerrier de Napoléon 2', 160, 80, 590); x.restore();
  }
  const CF = Array.from({ length: 110 }, () => ({ x: R(0, WI), v: R(380, 760), s: R(14, 28), p: R(0, 6), d: R(0, .7), c: ['#ffd52e', '#8a4ff0', '#5cc8ff', '#fff', '#ff4d6d'][Math.floor(R(0, 5))] }));
  const confetti = (t, a, d) => { if (t < a || t > a + d) return; for (const f of CF) { const u = t - a - f.d; if (u < 0) continue; x.save(); x.translate(f.x + Math.sin(u * 3 + f.p) * 50, -40 + u * f.v); x.rotate(u * 4 + f.p); x.globalAlpha = cl((a + d - t) * 2.5); x.fillStyle = f.c; x.fillRect(-f.s / 2, -f.s / 4, f.s, f.s / 2 * (.4 + .6 * Math.abs(Math.sin(u * 7 + f.p)))); x.restore(); } };
  function versus(t) {
    const a = pop(t, tWar + .1) * (1 - prog(t, tAbo - .12, tAbo)); if (a <= 0) return; x.save(); x.translate(WI / 2, 350); x.scale(a, a); mid(); for (const [s, c, n, l] of [[-1, '#24509a', '48', 'NOUS'], [1, '#a3182a', '100', 'ENNEMI']]) { x.fillStyle = c + 'f0'; rr(s < 0 ? -480 : 30, -150, 450, 300, 50); x.fill(); x.fillStyle = '#fff'; font(170); x.fillText(n, s * 255, -20); font(56, 700); x.fillStyle = '#ffe9b0'; x.fillText(l, s * 255, 95); } x.fillStyle = '#ffd52e'; x.beginPath(); x.arc(0, 0, 82, 0, 7); x.fill(); x.fillStyle = INK; font(82); x.fillText('VS', 0, 6); x.restore();
  }
  function lack(t) {                     // 48 / 100, puis « il manque 52 »
    const a = pop(t, tMiss + .15) * (1 - prog(t, tWar - .1, tWar)); if (a <= 0) return; const L2 = t >= tLack, m = L2 ? t52 : t48, h = 1 + .16 * Math.sin(Math.PI * prog(t, m, m + .4)), s = L2 ? '52 ABONNÉS' : '48 / 100'; x.save(); x.translate(WI / 2, 350); x.scale(a * h, a * h); x.fillStyle = INK + 'e6'; rr(-450, -170, 900, 340, 60); x.fill(); mid(); x.fillStyle = '#ffd52e'; font(64, 700); x.fillText(L2 ? 'Il ne manque plus que' : 'Nous sommes', 0, -100); x.fillStyle = L2 ? (t > t52 ? '#ff5a5f' : '#fff') : '#7be07b'; fit(s, 170, 800); x.fillText(s, 0, 36); x.fillStyle = '#ffffff30'; rr(-370, 118, 740, 26, 13); x.fill(); x.fillStyle = '#4f9bff'; rr(-370, 118, 7.4 * 48, 26, 13); x.fill(); x.restore();
  }
  function cta(t) {
    const a = pop(t, tAbo + .1, .35); if (!a) return; const ok = t > tTap, pr = 1 - .09 * Math.max(0, 1 - Math.abs(t - tTap) * 9); x.save(); x.translate(WI / 2, 270); x.scale(a, a); mid(); fit('PLUS QUE 52 ABONNÉS !', 110, 960); stroke('PLUS QUE 52 ABONNÉS !', 0, 0, '#ffd52e'); x.restore();
    for (const [X, at0, lab, col] of [[330, tLike, 'Like', '#fe2c55'], [750, tShare, 'Partage', '#25a7f0']]) { const b = pop(t, at0 - .05, .32); if (!b) continue; const z = b * (1 + .05 * Math.sin(t * 8 + X)); x.save(); x.translate(X, 500); x.scale(z, z); x.beginPath(); x.arc(0, 0, 108, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 10; x.strokeStyle = INK; x.stroke(); if (X < 500) heart(0, 4, 62, col); else { x.fillStyle = col; x.beginPath(); x.moveTo(72, -4); x.lineTo(8, -64); x.lineTo(8, -30); x.bezierCurveTo(-46, -26, -68, 12, -70, 58); x.bezierCurveTo(-48, 26, -26, 18, 8, 20); x.lineTo(8, 56); x.closePath(); x.fill(); } mid(); font(66); stroke(lab, 0, 158, '#fff', 18); x.restore(); }
    const c = pop(t, tBtn, .33); if (!c) return; x.save(); x.translate(WI / 2, ok ? 1420 : 1560); const z = c * pr * (1 + .02 * Math.sin(t * 8)); x.scale(z, z); x.fillStyle = ok ? '#f1f1f2' : '#fe2c55'; rr(-360, -92, 720, 184, 26); x.fill(); mid(); const f = ok ? '#161823' : '#fff'; x.fillStyle = f; font(100); x.fillText(ok ? 'Suivi' : 'Suivre', 52, 8); x.strokeStyle = f; x.lineWidth = 16; x.lineCap = x.lineJoin = 'round'; x.beginPath(); if (ok) { x.moveTo(-172, 2); x.lineTo(-142, 32); x.lineTo(-88, -32); } else { x.moveTo(-190, 0); x.lineTo(-126, 0); x.moveTo(-158, -32); x.lineTo(-158, 32); } x.stroke(); x.restore();
  }

  // ---- image ---- ambiances : [nuit, ciel, fumée, brume près, brume loin, lueur]
  const mood = (t) => t < tRub ? [0, '#9accf0', '#6b625e', 80, 280, .05] : t < tHero ? [.22, '#e59a68', '#4a3a3a', 55, 230, .25] : t < tMiss ? [0, '#8fc6ee', '#6b625e', 80, 280, .05] : t < tWar ? [.05, '#f2bd8c', '#5a4c46', 70, 260, .1] : t < tAbo ? [.28, '#8c4a3e', '#241a1a', 45, 200, .6] : [0, '#8fc6ee', '#5a4c46', 80, 280, .05];
  let frame = 0; const sky = new THREE.Color(), fog = new THREE.Fog('#fff', 60, 280); g.flagMat.map = FOE; g.flagMat.needsUpdate = true; guards.forEach((a) => { a.visible = false; });
  function sim() { const t = frame++ / FPS; g.setNight(mood(t)[0]); g.update(1 / FPS); return t; }
  function draw(t) {
    const i = shots.findLastIndex((s) => t >= s[0]), s = shots[i], u = prog(t, s[0], cuts[i + 1] ?? TM.end), e = s[7](u), p = mixV(s[1], s[2], e), l = mixV(s[3], s[4], e), [, skyC, smC, n0, n1, glow] = mood(t);
    camera.position.set(...p); camera.fov = lerp(s[5], s[6], e); camera.updateProjectionMatrix(); camera.lookAt(...l); sky.set(skyC); scene.background = sky; scene.fog = fog; fog.color.copy(sky); fog.near = n0; fog.far = n1;
    for (const a of cast) a.visible = false; horse.visible = false; F.begin(t, state(t), glow, smC); s[8](t, u, t - s[0]); F.end(); g.mats.glow.emissiveIntensity = 0;
    bulbs.forEach((b) => { b.visible = true; b.intensity = 0; }); if (t >= tRub && t < tHero) { bulbs[0].position.set(0, 4.6, 78); bulbs[0].color.set('#ffcf8a'); bulbs[0].intensity = 26; } if (t >= tWar && t < tAbo) { bulbs[0].position.set(0, 7, t < tCharge ? 62 : 64); bulbs[0].color.set('#ff8a4c'); bulbs[0].intensity = 32; }
    bleus.forEach((b) => { b.visible = t < tWar || t >= tAbo; }); foes.visible = true;
    renderer.render(scene, camera); x.globalAlpha = 1; x.drawImage(renderer.domElement, 0, 0, WI, HE);
    const vg = x.createRadialGradient(WI / 2, HE / 2, 650, WI / 2, HE / 2, 1250); vg.addColorStop(0, '#0000'); vg.addColorStop(1, t >= tWar && t < tAbo ? '#1a0406b0' : '#0a082055'); x.fillStyle = vg; x.fillRect(0, 0, WI, HE);
    const fl = t >= tHero ? 1 - prog(t, tHero, tHero + .35) : 0; if (fl > 0) { x.fillStyle = `rgba(255,248,225,${fl * .9})`; x.fillRect(0, 0, WI, HE); }
    confetti(t, tHero + .05, tMiss - tHero - .05); confetti(t, tTap, 3); title(t); counter(t); plate(t); versus(t); lack(t); cta(t); if (t < L[3].e + .3) subs(t);
  }
  window.total = Math.round(TM.end * FPS);
  window.shoot = (n) => { let t = 0; while (frame <= n) t = sim(); draw(t); return cv.toDataURL('image/jpeg', .95).slice(23); };
  window.marks = { tNew, tMore, tRub, tName, tDub, tHero, tMiss, t48, tLack, t52, tWar, tCharge, tAbo, tLike, tShare, tBtn, tTap, end: TM.end };
  window.ready = true;
};
await import('/src/village/main.js');
