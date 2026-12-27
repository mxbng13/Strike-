// Épisode 6 : « Le commandant JSP » (1080 × 1920, 30 images/s). Temps calés sur timing6.json.
import * as THREE from 'three';
import * as W from '/src/village/world.js';
import { Kit } from '/src/village/kit.js';
import { LOOKS } from '/src/village/looks.js';
import { makeFire } from './feu.js';
import { makeHorse, poseHorse, gallopHorse, ride } from './cheval.js';
const WI = 1080, HE = 1920, FPS = 30, GOLD = '#ffc93c', INK = '#1d1530', PSEUDO = 'JSP';
const TM = await (await fetch('./timing6.json')).json(), L = TM.lines, word = (l, re, d = 0, k = 0) => { const w = TM.words.filter((w) => w.l === l && re.test(w.w))[k]; return w ? w.s : L[l].s + d; };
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
  const olds = [ruben, ...vill, ...team(35, [bl])], news = team(12, [{ ...bl, plume: '#f2efe6', cape: '#1f3f80' }]), army = [...olds, ...news], ghosts = team(40, [bl]), red = team(100, [{ ...rd, horns: 1, plume: 0 }, rd, { ...rd, horns: 1, plume: 0, body: '#221c22', cape: '#5a1018' }]);
  const gm = new THREE.MeshStandardMaterial({ color: '#8fb8ff', emissive: '#5f8fe8', emissiveIntensity: .5, transparent: true, opacity: .3, roughness: 1 }); for (const a of ghosts) { a.solid = a.mesh.material; a.mesh.castShadow = false; }
  // Napoléon 2 : cheveux blancs, cape violette et noire comme sur la photo de profil
  const EMP = { role: 'marchand', body: '#232c55', trim: '#e0b03c', legs: '#ece5d4', sleeve: '#232c55', hair: '#f1eff4', longHair: 1, cape: '#5b2a9d', empereur: 1, sword: 1, scale: 1.5 };
  // JSP, commandant : habit vert à galons d'or, cape claire, cheval noir
  const COM = { ...EMP, body: '#1f5a3e', sleeve: '#1f5a3e', hair: '#2a1c14', longHair: 0, cape: '#e9e2d2', scale: 1.46 };
  const steed = (look, coat) => { const h = makeHorse(coat), p = team(1, [{ ...look, scale: 1 }])[0]; h.scale.setScalar(1.5); scene.add(h); h.seat.add(p); h.rider = p; h.visible = false; return h; };
  const emp = team(1, [EMP])[0], com = team(1, [COM])[0], napo = steed(EMP), jsp = steed(COM, '#2b2624');
  const cast = [...army, ...ghosts, ...red, emp, com];

  // ---- gestes ----
  const at = (a, x, z, dir, y = 0) => { a.visible = true; a.position.set(x, W.groundY(x, z) + y, z); a.rotation.set(0, dir, 0); a.scale.setScalar(a.s0); };
  const run = (a, x, z, dir, t, o = {}) => { at(a, x, z, dir); g.animate(a, 1, o.walk ? 0 : 1, t * (o.walk ? 6.5 : 13) + a.seed, t); const b = a.bone; if (o.up) { b.armR.rotation.set(-2.55 + .2 * Math.sin(t * 13 + a.seed), 0, -.2); b.foreR.rotation.x = -.5; } if (a.look.torch) { b.armR.rotation.set(-1.25 + .12 * Math.sin(t * 9 + a.seed), 0, -.25); b.foreR.rotation.x = 1.0; } };
  const stand = (a, x, z, dir, t) => { at(a, x, z, dir); g.animate(a, 0, 0, 0, t); if (a.look.torch) { a.bone.armR.rotation.set(-.5, 0, -.3); a.bone.foreR.rotation.x = .3; } };
  const cheer = (a, t, k = 1) => { const b = a.bone; b.armR.rotation.x = lerp(b.armR.rotation.x, -2.75 + .18 * Math.sin(t * 8 + a.seed), k); b.armR.rotation.z = lerp(b.armR.rotation.z, -.2, k); b.foreR.rotation.x = lerp(b.foreR.rotation.x, a.look.sword ? -.2 : .1, k); };
  const swing = (u) => u < .42 ? lerp(-.95, -2.75, io(u / .42)) : u < .54 ? lerp(-2.75, -.55, ((u - .42) / .12) ** 1.6) : lerp(-.55, -.95, io((u - .54) / .46));      // armé, coup, retour

  // ---- découpage ----
  const t12 = word(0, /douze/i, 2) - .5, tLack = word(0, /manque/i, 5) - .45, t40 = word(0, /quarante/i, 6), tFoe = word(0, /vaincre/i, 7) - .35, tCamp = L[1].s - .4, tCmd = L[2].s - .12, tName = word(2, /jsp/i, .5) - .05, tEff = L[3].s - .35, tCat = word(3, /nous/i, 1.6) - .1, tAbo = L[4].s - .4, tLike = word(4, /like/i, .1), tShare = word(4, /partage/i, .6), tBtn = word(4, /abonne/i, 1.2) - .05, tTap = L[4].e + .5;
  const shots = [  // [début, position A→B, regard A→B, champ A→B, courbe, acteurs(t, u, temps local)]
    [0, [9, 15, 88], [2, 6.5, 86], [0, 0, 68], [0, 2.2, 68], 54, 48, out, (t) => { blocks(t, 0); mount(napo, t, 0, 0, 73.5, .5); }],
    [t12, [1.7, 1.2, 80], [-1.2, 1.9, 82.5], [0, 2.1, 66], [0, 2.4, 68], 48, 48, io, (t) => march(t)],
    [tLack, [0, 4, 83], [0, 12.8, 90], [0, 1.8, 67], [0, .6, 63], 50, 52, io, (t) => missing(t)],
    [tFoe, [-2.4, 1.5, 61.5], [1.4, 1.9, 60], [0, 2.4, 52], [0, 2.8, 50], 48, 44, io, (t) => fear(t)],
    [tCamp, [-2.9, 3.3, 81], [-1, 3, 79.6], [0, 1.9, 71.6], [.15, 2.15, 72], 46, 40, io, (t) => camp(t)],
    [tCmd, [2.6, 1.3, 81], [-1.6, 1.6, 81.6], [.2, 3, 73], [.2, 3.25, 73], 44, 50, out, (t) => named(t)],
    [tEff, [-9, 1.4, 82.5], [8.5, 1.8, 82.5], [-9, 2.7, 71], [9, 2.7, 71], 52, 52, lin, (t, u) => ride2(t, u)],
    [tCat, [6.5, 3.2, 92], [2.5, 5, 90.5], [0, 4.5, 66], [0, 7, 52], 52, 56, io, (t) => siege(t)],
    [tAbo, [1.2, 1.6, 86], [-.6, 2, 85.4], [0, 3.1, 73.4], [0, 3.35, 73.4], 50, 52, out, (t) => { missing(t); const k = t > tTap ? out(prog(t, tTap + .1, tTap + .7)) * (1 - io(prog(t, tTap + 1.6, tTap + 2.3))) : 0; mount(napo, t, 0, -2.1, 73.2, .5); mount(jsp, t, k, 2.1, 73.2, -.5); }],
  ];
  const cuts = shots.map((s) => s[0]);
  // 48 anciens en deux blocs, les 12 nouveaux remontent l'allée au pas, tricolores en tête
  const N0 = 48, slot = (i) => { const s = i % 2 ? 1 : -1, j = i >> 1; return [s * (3 + (j % 4) * 1.5), 70.5 - Math.floor(j / 4) * 1.8]; }, S4 = news.map((a, i) => { a.seed = 0; return [(i % 3 - 1) * 1.35, Math.floor(i / 3) * 1.9]; }), ti = (i) => t12 + .45 + Math.floor(i / 3) / 3 * (tLack - t12 - .9) + (i % 3) * .06;
  const carry = [0, 1].map(() => pole(0, 0, 0, 1.25, triM, 3.2));
  function blocks(t, c, z = 0) { olds.forEach((a, i) => { const [x, q] = slot(i); stand(a, x, q + z, 0, t); if (c) cheer(a, t + i * .05, c); }); }
  function march(t) { blocks(t, .9); const z = 65.5 + (t - t12) * 2.5; news.forEach((a, i) => { const [x, q] = S4[i]; run(a, x, z - q, 0, t, { walk: 1 }); if (i === 0 || i === 2) { const f = carry[i / 2], s = i ? 1 : -1; f.visible = true; f.position.set(x + s * .42, .75, z - q + .28); f.rotation.set(.1, .5, 0); a.bone['arm' + (i ? 'L' : 'R')].rotation.set(-.9, 0, 0); } }); }
  const arm = (rider, t) => { const b = rider.bone; b.armR.rotation.set(-2.5, 0, -.3); b.foreR.rotation.x = .45 + .1 * Math.sin(t * 5); b.head.rotation.set(-.05, .1 * Math.sin(t), 0); b.capeA.rotation.x += .12 * Math.sin(t * 5); b.capeB.rotation.x += .2 * Math.sin(t * 5 - 1); };
  function mount(h, t, k, x, z, dir) { h.visible = h.rider.visible = true; h.position.set(x, 0, z); h.rotation.y = dir; poseHorse(h, t + (h === jsp ? 1.3 : 0), k); g.animate(h.rider, 0, 0, 0, t); ride(h.rider, k); arm(h.rider, t); }
  function rush(h, t, x, z, dir, d = 0) { mount(h, t, 0, x, z, dir); gallopHorse(h, t * 14 + d); const b = h.rider.bone; b.spine.rotation.x = .22 + .05 * Math.sin(t * 14 + d); b.capeA.rotation.x = .95 + .1 * Math.sin(t * 14); b.capeB.rotation.x = .45 + .2 * Math.sin(t * 14 - 1); }
  // l'ennemi commence à avoir peur : il recule et tremble
  function fear(t) { const k = io(prog(t, tFoe + .35, tFoe + 1.1)); red.forEach((a, i) => { const c = i % 5, r = Math.floor(i / 5), z = 55 - r * 1.95 - k * 1.3; stand(a, (c - 2) * 1.35, z, k * .5 * Math.sin(a.seed * 3), t); const b = a.bone, s = .05 * k * Math.sin(t * 38 + a.seed); if (k > 0 && k < 1) { b.legL.rotation.x = .5 * Math.sin(t * 13 + a.seed); b.legR.rotation.x = -b.legL.rotation.x; } b.spine.rotation.set(-.16 * k, 0, s); b.head.rotation.set(-.08 * k, s * 2 + .35 * k * Math.sin(t * 4 + a.seed), 0); b.armL.rotation.set(-1.25 * k, 0, .1); b.foreL.rotation.x = -1.1 * k + s * 2; }); }

  // ---- camp : tentes, table et carte, feux ----
  const camp0 = new THREE.Group(); scene.add(camp0); { const k = new Kit(); for (const [x, z, c] of [[-6.4, 66.5, '#2c559e'], [6.4, 66.5, '#2c559e'], [-10.5, 70, '#d9d0bb'], [10.5, 70, '#d9d0bb'], [-2.6, 63.4, '#d9d0bb'], [3, 63.4, '#d9d0bb']]) { k.cyl(c, 1.9, 2.05, 1.5, x, 0, z, 14); k.cyl(c === '#2c559e' ? '#f0e9d8' : '#2c559e', .06, 2.25, 1.7, x, 1.5, z, 14); k.ball(GOLD, .13, x, 3.28, z); k.box('#1a1412', .95, 1.25, .1, x, .02, z + 1.98); }
    k.box('#5b3a22', 2.5, .12, 1.4, 0, .98, 72.5); for (const [x, z] of [[-1.1, 72], [1.1, 72], [-1.1, 73], [1.1, 73]]) k.box('#46301d', .13, .98, .13, x, 0, z); for (const [x, z, c] of [[-.6, 72.3, '#24509a'], [-.4, 72.5, '#24509a'], [-.65, 72.65, '#24509a'], [.5, 72.35, '#a3182a'], [.7, 72.6, '#a3182a']]) { k.cyl(c, .035, .06, .17, x, 1.12, z, 8); k.ball(c, .045, x, 1.31, z); }
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) k.cyl('#3a2719', .07, .08, .8, s * 3.7 + Math.cos(i * 1.25) * .3, .02, 73.6 + Math.sin(i * 1.25) * .3, 6, { x: 1.35 * Math.sin(i * 1.25 + 1.57), z: 1.35 * Math.cos(i * 1.25 + 1.57) }); camp0.add(k.mesh(wood)); }
  const mapT = flagTex((c, w, h) => { c.fillStyle = '#e6d3a4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8b6b3a'; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12); c.strokeStyle = '#4f8fc0'; c.lineWidth = 9; c.beginPath(); c.moveTo(20, 40); c.bezierCurveTo(90, 90, 130, 10, 236, 70); c.stroke(); c.fillStyle = '#7d8f55'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(30 + i * 24, 112 + 14 * Math.sin(i * 2), 9, 0, 7); c.fill(); } c.strokeStyle = '#b5121f'; c.lineWidth = 8; c.beginPath(); c.moveTo(180, 50); c.lineTo(212, 82); c.moveTo(212, 50); c.lineTo(180, 82); c.stroke(); }, 256, 144), mapM = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.15), new THREE.MeshStandardMaterial({ map: mapT, roughness: .95 })); mapM.rotation.x = -Math.PI / 2; mapM.position.set(0, 1.112, 72.5); camp0.add(mapM);
  function camp(t) { for (const s of [1, -1]) for (let i = 0; i < 3; i++) F.flames.add(s * 3.7 + (i - 1) * .16, .2, 73.6, 1.1, .95, i + s * 5, 1.5);
    [[olds[1], -2.6, 71.4, .9], [olds[2], 2.7, 71.2, -.8], [olds[14], -3.5, 70, .6], [olds[15], 3.6, 69.8, -.6], [olds[3], -1.6, 69.6, .2], [olds[16], 1.7, 69.4, -.2], [olds[4], -5, 71.6, 1], [olds[17], 5, 71.6, -1]].forEach(([a, x, z, d]) => stand(a, x, z, d, t));
    stand(ruben, -1.75, 72.6, 1.2, t); const k = io(prog(t, tCamp + .5, tCamp + 1)); stand(emp, .15, 71.2, 0, t); const b = emp.bone; b.armL.rotation.set(-1.25 * k, 0, -.05); b.foreL.rotation.x = -.25 * k; b.head.rotation.x = .12; b.spine.rotation.x = .08 * k; stand(com, .55, 74.6, Math.PI, t); const s = io(prog(t, tCmd - 1.0, tCmd - .5)); com.bone.armL.rotation.set(-2.2 * s, 0, .5 * s); com.bone.foreL.rotation.x = -1.9 * s; }
  function named(t) { const k = io(prog(t, tCmd + .15, tCmd + .5)); blocks(t, k, -1.5); mount(jsp, t, out(prog(t, tName, tName + .6)) * (1 - io(prog(t, tName + 1.9, tName + 2.6))), .6, 73, .95); mount(napo, t, 0, -2.6, 69.8, .5); }
  function ride2(t, u) { const x = lerp(-9.5, 9, u); army.forEach((a, i) => { const j = i - 24, r = i % 4; run(a, x + 7 - Math.floor(i / 4) * 1.25 + .3 * Math.sin(i * 7), 66.4 - r * 1.35, Math.PI / 2, t, { up: 1 }); a.seed = i * 1.7; }); rush(jsp, t, x + 1.6, 71.4, Math.PI / 2, 1); rush(napo, t, x - 1.9, 69.2, Math.PI / 2); }

  // ---- catapultes ----
  const cats = [-5.4, 0, 5.4].map((x, i) => { const g0 = new THREE.Group(), k = new Kit(), B = '#6a4427', D = '#4a2f1b'; for (const s of [1, -1]) { k.box(B, .26, .3, 4, s * .95, .45, 0); k.box(B, .22, 2.3, .24, s * .95, .7, -.5, { x: 0 }); k.box(D, .16, 2, .16, s * .95, .7, .35, { x: -.55 }); for (const z of [-1.4, 1.4]) { k.cyl(D, .5, .5, .2, s * 1.22, .5, z, 16, { z: Math.PI / 2 }); k.ball('#2b2523', .12, s * 1.36, .5, z); } } k.box(D, 2.1, .24, .26, 0, 2.85, -.5); k.box(D, 2.1, .2, .26, 0, .5, 1.7); g0.add(k.mesh(wood)); const a = new THREE.Group(), q = new Kit(); q.box('#7d5330', .2, 4.1, .22, 0, -1, 0); q.cyl('#3a2a1c', .48, .3, .28, 0, 3.05, .1, 12); q.box('#3c3a3a', .7, .75, .6, 0, -1.4, 0); a.add(q.mesh(wood)); a.position.set(0, 1.5, -.5); g0.add(a); g0.position.set(x, 0, 80 + (i === 1 ? -1.2 : 0)); g0.arm = a; g0.t0 = [.75, .3, 1.15][i]; g0.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(g0); return g0; });
  const stoneM = new THREE.MeshStandardMaterial({ color: '#2b2422', emissive: '#ff5a1c', emissiveIntensity: .6, roughness: 1 }), balls = cats.map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.4, 1), stoneM); scene.add(m); return m; }), HIT = [[-7.5, 4.5, 46], [.8, 5, 34], [7.5, 4.5, 44]];
  function siege(t) { cats.forEach((c, i) => { const s = t - tCat - c.t0, k = s < 0 ? 0 : s < .22 ? (s / .22) ** 1.7 : 1, A = lerp(1.15, -.45, k) + (s > .22 ? .12 * Math.exp(-(s - .22) * 6) * Math.sin((s - .22) * 30) : 0); c.visible = true; c.arm.rotation.x = A; c.updateMatrixWorld(true); const b = balls[i]; b.visible = true; const from = v3.set(0, 3.4, .1); if (s < .2) c.arm.localToWorld(from); else { const u = (s - .2) / 1.05, p0 = [c.position.x, 4.6, c.position.z - 1.9], h = HIT[i]; if (u >= 1) { b.visible = false; const q = (u - 1) * 1.05; if (q < 3.4) { F.clash(h[0], h[1], h[2], q * .5, i); for (let n = 0; n < 16; n++) { const e = out(cl(q * 2.2)), w = n % 3; F.flames.add(h[0] + Math.cos(n * 2.4) * e * (1 + w * 1.1), h[1] - 1 + e * (.4 + w * .9), h[2] + Math.sin(n * 2.4) * e * 1.6, (4.6 - w * .8) * Math.min(1, q * 9) * (1 - q / 3.6), .95, n + i, 1.3); } } return; } from.set(lerp(p0[0], h[0], u), lerp(p0[1], h[1], u) + 9 * 4 * u * (1 - u) * .8, lerp(p0[2], h[2], u)); for (let n = 1; n < 6; n++) { const w = Math.max(0, u - n * .022); F.flames.add(lerp(p0[0], h[0], w), lerp(p0[1], h[1], w) + 7.2 * 4 * w * (1 - w), lerp(p0[2], h[2], w), 1.5 - n * .2, .9 - n * .13, n + i, 1); } } b.position.copy(from); b.rotation.set(t * 5, t * 3, 0); F.flames.add(from.x, from.y - .2, from.z, 1.6, 1, i, 1.4); });
    olds.slice(1, 13).forEach((a, i) => { const c = cats[i % 3], s = i % 2 ? 1 : -1; stand(a, c.position.x + s * (2.1 + .3 * (i % 3)), c.position.z - 1 + Math.floor(i / 6) * 2.2, Math.PI - s * .3, t); cheer(a, t, io(prog(t, tCat + c.t0, tCat + c.t0 + .3))); }); army.slice(13).forEach((a, i) => { const [x, z] = [(i % 12 - 5.5) * 1.6, 72.5 - Math.floor(i / 12) * 1.8]; stand(a, x, z, Math.PI, t); cheer(a, t + i * .05, .85); }); }
  // carré de 100 places : 60 soldats, 40 silhouettes à remplir
  const grid = Array.from({ length: 100 }, (_, i) => [(i % 10 - 4.5) * 1.62, 69.4 - Math.floor(i / 10) * 1.75]);
  function missing(t) { const fin = t >= tAbo, c = fin ? io(prog(t, tAbo + .2, tAbo + .6)) : 0; army.forEach((a, i) => { stand(a, ...grid[i], 0, t); if (c) cheer(a, t + i * .05, c); }); ghosts.forEach((a, i) => { const q = prog(t, tLack + .2 + i * .012, tLack + .5 + i * .012), solid = t > tTap + i * .036; if (!q) return; stand(a, ...grid[N0 + 12 + i], 0, t); a.mesh.material = solid ? a.solid : gm; const p = solid ? pop(t, tTap + i * .036, .3) : 1; a.scale.setScalar(a.s0 * (solid ? .8 + .2 * p : out(q))); if (solid) cheer(a, t, 1); }); }

  const bleus = [[-9.6, 58.6], [9.6, 58.6], [-13, 62], [13, 62]].map(([x, z]) => pole(x, 0, z, 1.7, triM, 4.2));
  const state = (t) => (s, i) => [s.keep ? .5 : s.big ? .74 : .8 + .09 * Math.sin(i * 7), (i % 3 === 0 ? .3 : .05) * (t >= tCat && t < tAbo ? 1.6 : 1), .55];

  // ---- habillage 2D ----
  const cv = document.getElementById('out2'), x = cv.getContext('2d', { alpha: false });
  const font = (s, w = 800) => { x.font = `${w} ${s}px "Baloo 2"`; }, mid = () => { x.textAlign = 'center'; x.textBaseline = 'middle'; }, rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
  function pop(t, a, d = .28) { const u = prog(t, a, a + d); return u <= 0 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; }
  const fit = (s, size, w) => { font(size); const m = x.measureText(s).width; if (m > w) font(size * w / m); };
  const stroke = (s, X, Y, f, lw = 24) => { x.lineJoin = 'round'; x.lineWidth = lw; x.strokeStyle = INK; x.strokeText(s, X, Y + lw / 4); x.fillStyle = f; x.fillText(s, X, Y); };
  const heart = (X, Y, s, f) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = f; x.beginPath(); x.moveTo(0, .9); x.bezierCurveTo(-1.5, -.1, -.95, -1.05, -.45, -.95); x.bezierCurveTo(-.15, -.9, 0, -.6, 0, -.45); x.bezierCurveTo(0, -.6, .15, -.9, .45, -.95); x.bezierCurveTo(.95, -1.05, 1.5, -.1, 0, .9); x.fill(); x.restore(); };

  // photo de profil de JSP ; sans fichier, un médaillon à son nom
  const photo = await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = './avatar6.jpg'; });
  const disc = (X, Y, r, lw = 12) => { x.save(); x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = '#1f5a3e'; x.fill(); x.clip(); if (photo) x.drawImage(photo, X - r * 1.02, Y - r * 1.02, r * 2.04, r * 2.04); else { mid(); x.fillStyle = '#ffd52e'; font(r * .84); x.fillText('JSP', X, Y + r * .05); } x.restore(); x.beginPath(); x.arc(X, Y, r, 0, 7); x.lineWidth = lw; x.strokeStyle = '#ffd52e'; x.stroke(); };
  const groups = []; for (const w of TM.words) { const q = groups.at(-1), n = q && q.map((a) => a.w).join(' ').length; if (!q || q[0].l !== w.l || n + w.w.length > 17 || /[,.!?:]$/.test(q.at(-1).w)) groups.push([w]); else q.push(w); }
  function subs(t) {
    const i = groups.findLastIndex((q) => q[0].s - .06 <= t); if (i < 0) return; const q = groups[i], end = Math.min(q.at(-1).e + .45, groups[i + 1] ? groups[i + 1][0].s - .06 : 1e9); if (t > end) return;
    let s = 104; font(s); const txt = q.map((w) => w.w.replace(/[,.:]+$/, '').toUpperCase()); let W0 = x.measureText(txt.join(' ')).width; if (W0 > 940) { s *= 940 / W0; font(s); W0 = x.measureText(txt.join(' ')).width; }
    x.save(); x.translate(WI / 2, 1385); const p = .8 + .2 * pop(t, q[0].s - .06, .18); x.scale(p, p); x.textAlign = 'left'; x.textBaseline = 'middle'; let X = -W0 / 2; const sp = x.measureText(' ').width;
    q.forEach((w, j) => { stroke(txt[j], X, 0, t >= w.s - .05 && t < (q[j + 1]?.s ?? 1e9) - .05 ? '#ffd52e' : '#fff'); X += x.measureText(txt[j]).width + sp; }); x.restore();
  }

  function counter(t) {                  // l'armée passe de 48 à 60
    const a = pop(t, t12 - .1) * (1 - prog(t, tLack - .1, tLack)); if (a <= 0) return; const n = N0 + news.filter((_, j) => t >= ti(j)).length, tf = ti(11); x.save(); x.translate(WI / 2, 370); x.scale(a, a); x.fillStyle = INK + 'e6'; rr(-440, -170, 880, 340, 54); x.fill(); mid();
    x.fillStyle = '#ffd52e'; font(56, 700); x.fillText('L’armée de Napoléon 2', 0, -104); x.save(); x.translate(0, 14); const z = 1 + .22 * Math.sin(Math.PI * prog(t, tf, tf + .35)); x.scale(z, z); x.fillStyle = n >= 60 ? '#7be07b' : '#fff'; font(150); x.fillText(`${n} / 100`, 0, 0); x.restore(); x.fillStyle = '#ffffff30'; rr(-370, 100, 740, 34, 17); x.fill(); x.fillStyle = '#4f9bff'; rr(-370, 100, 7.4 * n, 34, 17); x.fill();
    const b = pop(t, t12 + .25); if (b) { x.translate(285, 190); x.rotate(-.1); x.scale(b, b); x.fillStyle = '#2fa84f'; rr(-150, -72, 300, 144, 34); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 8; x.stroke(); x.fillStyle = '#fff'; font(108); x.fillText('+ 12', 0, 6); } x.restore();
  }
  function title(t, s, a0, a1) { const a = pop(t, a0) * (1 - prog(t, a1 - .15, a1)); if (a <= 0) return; x.save(); x.translate(WI / 2, 330); x.scale(a, a); mid(); fit(s, 124, 960); stroke(s, 0, 0, '#ffd52e'); x.restore(); }
  function plate(t) {
    if (t < tName || t >= tEff) return; mid(); const a = pop(t, tName, .33); x.save(); x.translate(WI / 2, 345); x.scale(a, a); x.fillStyle = INK + 'e6'; rr(-500, -160, 1000, 320, 70); x.fill(); x.strokeStyle = '#ffd52e'; x.lineWidth = 9; x.stroke(); disc(-325, 0, 145); mid(); x.fillStyle = '#fff'; font(170); x.fillText(PSEUDO, 160, -28); x.fillStyle = '#ffd52e'; font(56, 700); x.fillText('commandant de l’armée', 160, 84, 590); x.restore();
  }
  const CF = Array.from({ length: 110 }, () => ({ x: R(0, WI), v: R(380, 760), s: R(14, 28), p: R(0, 6), d: R(0, .7), c: ['#ffd52e', '#8a4ff0', '#5cc8ff', '#fff', '#ff4d6d'][Math.floor(R(0, 5))] }));
  const confetti = (t, a, d) => { if (t < a || t > a + d) return; for (const f of CF) { const u = t - a - f.d; if (u < 0) continue; x.save(); x.translate(f.x + Math.sin(u * 3 + f.p) * 50, -40 + u * f.v); x.rotate(u * 4 + f.p); x.globalAlpha = cl((a + d - t) * 2.5); x.fillStyle = f.c; x.fillRect(-f.s / 2, -f.s / 4, f.s, f.s / 2 * (.4 + .6 * Math.abs(Math.sin(u * 7 + f.p)))); x.restore(); } };
  function versus(t) {
    const a = pop(t, tFoe + .1) * (1 - prog(t, tCamp - .12, tCamp)); if (a <= 0) return; x.save(); x.translate(WI / 2, 350); x.scale(a, a); mid(); for (const [s, c, n, l] of [[-1, '#24509a', '60', 'NOUS'], [1, '#a3182a', '100', 'ENNEMI']]) { x.fillStyle = c + 'f0'; rr(s < 0 ? -480 : 30, -150, 450, 300, 50); x.fill(); x.fillStyle = '#fff'; font(170); x.fillText(n, s * 255, -20); font(56, 700); x.fillStyle = '#ffe9b0'; x.fillText(l, s * 255, 95); } x.fillStyle = '#ffd52e'; x.beginPath(); x.arc(0, 0, 82, 0, 7); x.fill(); x.fillStyle = INK; font(82); x.fillText('VS', 0, 6); x.restore();
  }
  function lack(t) {
    const a = pop(t, tLack + .1) * (1 - prog(t, tFoe - .1, tFoe)); if (a <= 0) return; const h = 1 + .16 * Math.sin(Math.PI * prog(t, t40, t40 + .4)); x.save(); x.translate(WI / 2, 350); x.scale(a * h, a * h); x.fillStyle = INK + 'e6'; rr(-450, -170, 900, 340, 60); x.fill(); mid(); x.fillStyle = '#ffd52e'; font(64, 700); x.fillText('Il ne manque plus que', 0, -100); x.fillStyle = t > t40 ? '#ff5a5f' : '#fff'; fit('40 ABONNÉS', 170, 800); x.fillText('40 ABONNÉS', 0, 36); x.fillStyle = '#ffffff30'; rr(-370, 118, 740, 26, 13); x.fill(); x.fillStyle = '#4f9bff'; rr(-370, 118, 7.4 * 60, 26, 13); x.fill(); x.restore();
  }
  function cta(t) {
    const a = pop(t, tAbo + .1, .35); if (!a) return; const ok = t > tTap, pr = 1 - .09 * Math.max(0, 1 - Math.abs(t - tTap) * 9); x.save(); x.translate(WI / 2, 270); x.scale(a, a); mid(); fit('PLUS QUE 40 ABONNÉS !', 110, 960); stroke('PLUS QUE 40 ABONNÉS !', 0, 0, '#ffd52e'); x.restore();
    for (const [X, at0, lab, col] of [[330, tLike, 'Like', '#fe2c55'], [750, tShare, 'Partage', '#25a7f0']]) { const b = pop(t, at0 - .05, .32); if (!b) continue; const z = b * (1 + .05 * Math.sin(t * 8 + X)); x.save(); x.translate(X, 500); x.scale(z, z); x.beginPath(); x.arc(0, 0, 108, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 10; x.strokeStyle = INK; x.stroke(); if (X < 500) heart(0, 4, 62, col); else { x.fillStyle = col; x.beginPath(); x.moveTo(72, -4); x.lineTo(8, -64); x.lineTo(8, -30); x.bezierCurveTo(-46, -26, -68, 12, -70, 58); x.bezierCurveTo(-48, 26, -26, 18, 8, 20); x.lineTo(8, 56); x.closePath(); x.fill(); } mid(); font(66); stroke(lab, 0, 158, '#fff', 18); x.restore(); }
    const c = pop(t, tBtn, .33); if (!c) return; x.save(); x.translate(WI / 2, ok ? 1420 : 1560); const z = c * pr * (1 + .02 * Math.sin(t * 8)); x.scale(z, z); x.fillStyle = ok ? '#f1f1f2' : '#fe2c55'; rr(-360, -92, 720, 184, 26); x.fill(); mid(); const f = ok ? '#161823' : '#fff'; x.fillStyle = f; font(100); x.fillText(ok ? 'Suivi' : 'Suivre', 52, 8); x.strokeStyle = f; x.lineWidth = 16; x.lineCap = x.lineJoin = 'round'; x.beginPath(); if (ok) { x.moveTo(-172, 2); x.lineTo(-142, 32); x.lineTo(-88, -32); } else { x.moveTo(-190, 0); x.lineTo(-126, 0); x.moveTo(-158, -32); x.lineTo(-158, 32); } x.stroke(); x.restore();
  }

  // ---- image ---- ambiances : [nuit, ciel, fumée, brume près, brume loin, lueur]
  const mood = (t) => t < tFoe ? [0, '#f0c79a', '#6b625e', 80, 280, .05] : t < tCamp ? [.25, '#8c4a3e', '#241a1a', 45, 200, .5] : t < tCmd ? [.62, '#2c3358', '#20202c', 40, 170, .5] : t < tEff ? [0, '#8fc6ee', '#6b625e', 80, 280, .05] : t < tCat ? [0, '#f2bd8c', '#6b625e', 70, 260, .1] : t < tAbo ? [.4, '#5e3340', '#241a1a', 55, 230, .7] : [0, '#8fc6ee', '#5a4c46', 80, 280, .05];
  let frame = 0; const sky = new THREE.Color(), fog = new THREE.Fog('#fff', 60, 280); g.flagMat.map = FOE; g.flagMat.needsUpdate = true; guards.forEach((a) => { a.visible = false; });
  function sim() { const t = frame++ / FPS; g.setNight(mood(t)[0]); g.update(1 / FPS); return t; }
  function draw(t) {
    const i = shots.findLastIndex((s) => t >= s[0]), s = shots[i], u = prog(t, s[0], cuts[i + 1] ?? TM.end), e = s[7](u), p = mixV(s[1], s[2], e), l = mixV(s[3], s[4], e), [, skyC, smC, n0, n1, glow] = mood(t);
    if (t >= tCat && t < tAbo) for (const c of cats) { const q = t - tCat - c.t0 - 1.25; if (q > 0) { const k = .14 * Math.exp(-q * 5); p[0] += k * Math.sin(q * 60); p[1] += k * Math.cos(q * 73); } } camera.position.set(...p); camera.fov = lerp(s[5], s[6], e); camera.updateProjectionMatrix(); camera.lookAt(...l); sky.set(skyC); scene.background = sky; scene.fog = fog; fog.color.copy(sky); fog.near = n0; fog.far = n1;
    for (const a of cast) a.visible = false; napo.visible = jsp.visible = false; for (const o of [...cats, ...balls, ...carry]) o.visible = false; camp0.visible = t >= tCamp && t < tCmd; F.begin(t, state(t), glow, smC); s[8](t, u, t - s[0]); F.end(); g.mats.glow.emissiveIntensity = 0;
    bulbs.forEach((b) => { b.visible = true; b.intensity = 0; }); if (t >= tCamp && t < tCmd) [-3.7, 3.7, 0].forEach((X, j) => { bulbs[j].position.set(X, j < 2 ? 1.5 : 4.2, j < 2 ? 74 : 75.5); bulbs[j].color.set('#ffa04a'); bulbs[j].intensity = (j < 2 ? 34 : 26) * (1 + .12 * Math.sin(t * 17 + j * 2)); }); if (t >= tFoe && t < tCamp) { bulbs[0].position.set(0, 6, 60); bulbs[0].color.set('#ff8a4c'); bulbs[0].intensity = 32; } if (t >= tCat && t < tAbo) { bulbs[0].position.set(0, 7, 84); bulbs[0].color.set('#ffa05c'); bulbs[0].intensity = 60; let k = 0; cats.forEach((c) => { const q = t - tCat - c.t0 - 1.25; if (q > 0) k = Math.max(k, Math.exp(-q * 2.2)); }); bulbs[1].position.set(0, 7, 48); bulbs[1].color.set('#ff7a2c'); bulbs[1].intensity = 420 * k; }
    bleus.forEach((b) => { b.visible = (t < tFoe || t >= tCmd) && !(t >= tCat && t < tAbo); }); foes.visible = true;
    renderer.render(scene, camera); x.globalAlpha = 1; x.drawImage(renderer.domElement, 0, 0, WI, HE);
    const vg = x.createRadialGradient(WI / 2, HE / 2, 650, WI / 2, HE / 2, 1250); vg.addColorStop(0, '#0000'); vg.addColorStop(1, (t >= tFoe && t < tCmd) || (t >= tCat && t < tAbo) ? '#1a0406b0' : '#0a082055'); x.fillStyle = vg; x.fillRect(0, 0, WI, HE);
    const fl = t >= tCmd ? 1 - prog(t, tCmd, tCmd + .35) : 0; if (fl > 0) { x.fillStyle = `rgba(255,248,225,${fl * .9})`; x.fillRect(0, 0, WI, HE); }
    confetti(t, tName, tEff - tName); confetti(t, tTap, 3); title(t, 'BONNE NOUVELLE !', .1, t12 - .15); title(t, 'LE COMMANDANT ?', tCamp + .3, tCmd); counter(t); plate(t); versus(t); lack(t); cta(t); if (t < L[4].e + .3) subs(t);
  }
  window.total = Math.round(TM.end * FPS);
  window.shoot = (n) => { let t = 0; while (frame <= n) t = sim(); draw(t); return cv.toDataURL('image/jpeg', .95).slice(23); };
  window.marks = { t12, tLack, t40, tFoe, tCamp, tCmd, tName, tEff, tCat, tAbo, tLike, tShare, tBtn, tTap, end: TM.end };
  window.ready = true;
};
await import('/src/village/main.js');
