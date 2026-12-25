// Épisode 3 : « La chute du village » (1080 × 1920, 30 images/s). Temps calés sur timing3.json.
import * as THREE from 'three';
import * as W from '/src/village/world.js';
import { Kit } from '/src/village/kit.js';
import { LOOKS } from '/src/village/looks.js';
import { makeFire } from './feu.js';
const WI = 1080, HE = 1920, FPS = 30, GOLD = '#ffc93c', INK = '#1d1530', PHRASE = 'Je veux être le chef';
const TM = await (await fetch('./timing3.json')).json(), L = TM.lines, word = (l, re, d = 0) => { const w = TM.words.find((w) => w.l === l && re.test(w.w)); return w ? w.s : L[l].s + d; };
const cl = (v) => Math.min(1, Math.max(0, v)), lerp = W.lerp, io = (u) => u * u * (3 - 2 * u), out = (u) => 1 - (1 - u) ** 3, lin = (u) => u, prog = (t, a, b) => cl((t - a) / (b - a)), fr = (v) => v - Math.floor(v);
const mixV = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));

window.FILM = async (g) => {
  const { scene, camera, renderer, hero, folk, guards } = g;
  await Promise.all(['700 60px "Baloo 2"', '800 60px "Baloo 2"'].map((f) => document.fonts.load(f)));
  renderer.setPixelRatio(1); renderer.setSize(WI, HE, false); camera.aspect = WI / HE; camera.near = .3; camera.far = 900; g.spot.visible = false;
  let sd = 23; const R = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + sd / 2147483647 * (b - a); };
  const o3 = new THREE.Object3D(), mt = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), v3 = new THREE.Vector3(), P = W.PASTURE, ST = W.STONES;
  // plaine et clairière dégagées
  scene.traverse((o) => { if (!o.userData.plant) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); const x = mt.elements[12], z = mt.elements[14]; if ((Math.abs(x) < 27 && z > 57 && z < 160) || (Math.hypot(x - ST.x, z - ST.z) < 9) || (x > 12 && x < 32 && z < -14 && z > -30 && Math.abs(z + 21 - (x - 22) * .2) < 5)) o.setMatrixAt(i, zero); } o.instanceMatrix.needsUpdate = true; });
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

  // ---- couronne ----
  const ck = new Kit(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; ck.box(GOLD, .22, .26, .08, Math.sin(a) * .5, 0, Math.cos(a) * .5, { y: a }); if (i % 2 === 0) ck.at(Math.sin(a) * .5, .24, Math.cos(a) * .5, a, () => { ck.tri(GOLD, .06, .36, .24, 0, 0, 0); ck.ball('#fff3c4', .075, 0, .4, 0); ck.ball(i % 4 ? '#2f7fe0' : '#e0263c', .07, 0, -.1, .06); }); }
  const crown = ck.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, emissive: '#7a4a00', emissiveIntensity: .5, side: THREE.DoubleSide })); scene.add(crown);

  // ---- figurants : une géométrie par tenue ----
  const team = (n, looks) => { const geo = looks.map((o) => null); return Array.from({ length: n }, (_, i) => { const j = i % looks.length, p = g.person({ ...looks[j], geometry: geo[j] }); geo[j] ||= p.mesh.geometry; p.seed = R(0, 100); p.rotation.order = 'YXZ'; p.visible = false; p.s0 = p.scale.y; return p; }); };
  const bl = { role: 'chevalier', body: '#24509a', plume: '#24509a', shield: '#24509a', sword: 1, scale: 1.28 }, rd = { role: 'chevalier', body: '#6e141d', plume: '#141014', shield: '#1b171c', emblem: '#3a0b10', sword: 1, scale: 1.32 };
  const blue = team(22, [bl, { ...bl, plume: '#c23128' }]), red = team(64, [{ ...rd, horns: 1, plume: 0 }, rd, { ...rd, horns: 1, plume: 0, body: '#221c22', cape: '#5a1018' }, { ...rd, sword: 0, torch: 1 }]);
  const vill = team(12, [{ ...LOOKS[3], fork: 1 }, { ...LOOKS[8], sword: 1 }, { ...LOOKS[7], torch: 1 }, { ...LOOKS[9], sword: 1 }, { ...LOOKS[5], sword: 1 }, { ...LOOKS[10], torch: 1 }, { ...LOOKS[11], fork: 1 }, { ...LOOKS[6], torch: 1 }].map((o) => ({ ...o, scale: 1.27 })));
  const star = team(1, [{ ...LOOKS[0], sword: 1, scale: 1.4 }])[0], king = team(1, [{ role: 'roi', body: '#8c2036', hair: '#6b3f1f', sword: 1, scale: 1.42 }])[0];
  const chief = team(1, [{ ...LOOKS[0], sword: 1, scale: 1.5 }])[0]; chief.mesh.material = new THREE.MeshStandardMaterial({ color: '#0b0a10', roughness: .7 });
  const cast = [...blue, ...red, ...vill, star, king, chief];

  // ---- gestes ----
  const at = (a, x, z, dir, y = 0) => { a.visible = true; a.position.set(x, W.groundY(x, z) + y, z); a.rotation.set(0, dir, 0); a.scale.setScalar(a.s0); };
  const run = (a, x, z, dir, t, o = {}) => { at(a, x, z, dir); g.animate(a, 1, o.walk ? 0 : 1, t * (o.walk ? 6.5 : 13) + a.seed, t); const b = a.bone; if (o.up) { b.armR.rotation.set(-2.55 + .2 * Math.sin(t * 13 + a.seed), 0, -.2); b.foreR.rotation.x = -.5; } if (a.look.torch) { b.armR.rotation.set(-1.25 + .12 * Math.sin(t * 9 + a.seed), 0, -.25); b.foreR.rotation.x = 1.0; } };
  const stand = (a, x, z, dir, t) => { at(a, x, z, dir); g.animate(a, 0, 0, 0, t); if (a.look.torch) { a.bone.armR.rotation.set(-.5, 0, -.3); a.bone.foreR.rotation.x = .3; } };
  const cheer = (a, t, k = 1) => { const b = a.bone; b.armR.rotation.x = lerp(b.armR.rotation.x, -2.75 + .18 * Math.sin(t * 8 + a.seed), k); b.armR.rotation.z = lerp(b.armR.rotation.z, -.2, k); b.foreR.rotation.x = lerp(b.foreR.rotation.x, a.look.sword ? -.2 : .1, k); };
  const swing = (u) => u < .42 ? lerp(-.95, -2.75, io(u / .42)) : u < .54 ? lerp(-2.75, -.55, ((u - .42) / .12) ** 1.6) : lerp(-.55, -.95, io((u - .54) / .46));      // armé, coup, retour
  /** Combat : u = phase du coup ; l'autre pare avec son bouclier. */
  const fight = (a, x, z, dir, t, ph, T = 1.05) => { const u = fr(t / T + ph), h = u > .4 && u < .7 ? Math.sin((u - .4) / .3 * Math.PI) : 0, w = fr(u + .5), hit = w > .48 && w < .72 ? Math.sin((w - .48) / .24 * Math.PI) : 0, c = Math.sin(t * 2.1 + a.seed) * .16, f = h * .3 - hit * .2;
    at(a, x + Math.sin(dir) * f + Math.cos(dir) * c, z + Math.cos(dir) * f - Math.sin(dir) * c, dir); g.animate(a, 0, 0, 0, t); const b = a.bone;
    b.hips.position.y = .9 - h * .05; b.legL.rotation.x = -.5 - h * .25; b.shinL.rotation.x = .62; b.footL.rotation.x = -.1; b.legR.rotation.x = .34 + h * .12; b.shinR.rotation.x = .4; b.footR.rotation.x = -.3; b.hips.rotation.y = .25;
    b.armR.rotation.set(swing(u), 0, -.25 + h * .35); b.foreR.rotation.set(u < .42 ? lerp(-.7, -1.35, u / .42) : u < .54 ? lerp(-1.35, -.12, (u - .42) / .12) : lerp(-.12, -.7, (u - .54) / .46), 0, 0);
    b.spine.rotation.set(.1 + h * .28 - hit * .22, lerp(-.35, .4, h) * 1, 0); b.head.rotation.set(-.05, 0, 0); const k = a.look.shield ? 1 : .5; b.armL.rotation.set((-.55 - hit * .55) * k, -1.15 * k, .25); b.foreL.rotation.set(-1.05 * k, 0, 0); };
  const fall = (a, k) => { const e = k < .8 ? (k / .8) ** 2 : 1 + .05 * Math.sin((k - .8) / .2 * Math.PI); a.rotation.x = -1.5 * e; a.position.y += .17 * e; const b = a.bone; b.armL.rotation.set(-.4, 0, .2 + e); b.armR.rotation.set(-.5, 0, -.2 - e * .8); b.legL.rotation.x = -.5 * e; b.shinL.rotation.x = .8 * e; };
  /** Deux adversaires face à face autour de (x, z). */
  const duel = (a, b, x, z, ang, t, ph, gap = 1.45, T = 1.05) => { const s = Math.sin(ang) * gap / 2, c = Math.cos(ang) * gap / 2; fight(a, x - s, z - c, ang, t, ph, T); fight(b, x + s, z + c, ang + Math.PI, t, ph + .5, T); for (const q of [0, .5]) F.clash(x + Math.cos(ang) * .2, W.groundY(x, z) + 1.85, z, (fr(t / T + ph + q) - .5) * T, ph * 7 + Math.floor(t / T + ph + q)); };
  const tip = (a, S = .75) => { a.updateMatrixWorld(true); a.bone.foreR.localToWorld(v3.set(-.007, .45, .06)); F.flames.add(v3.x, v3.y, v3.z, S, 1, a.seed, 1.5); };

  // mêlée de la place : combats répartis autour de la fontaine et dans les rues
  const spots = []; for (let i = 0; i < 400 && spots.length < 22; i++) { const x = R(-9.5, 9.5), z = R(12.5, 33); if (W.free(x, z) && Math.hypot(x, z - 22) > 4 && !spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 2.7)) spots.push([x, z, R(0, 6.28), R()]); }
  const melee = (t, n0 = 0, n = 22, die = 0) => { for (let i = n0; i < Math.min(n, spots.length); i++) { const [x, z, a, p] = spots[i], A = i < 14 ? blue[i + 2] : vill[i - 14], B = red[i]; if (A.look.torch) { stand(A, x, z, a, t); cheer(A, t, .4); tip(A); continue; } duel(A, B, x, z, a, t, p); if (B.look.torch) tip(B); if (i % 4 === 1) { const k = cl((t - die) / .7 - .2 * (i % 5)); if (k > 0) { at(A, x - Math.sin(a) * .7, z - Math.cos(a) * .7, a); fall(A, k); } } } };
  const horde = (t, n, row, z0, dz, w, o) => { for (let i = 0; i < n; i++) { const r = Math.floor(i / row), c = i % row, a = red[Math.min(63, r * row + (c * 3 + r * 2) % row)]; run(a, (c - (row - 1) / 2) * w + Math.sin(i * 12.9) * .4, z0 + r * dz + Math.sin(i * 7.7) * .5, Math.PI, t, { up: i % 3 === 0, ...o }); if (a.look.torch) tip(a, .95); } };

  // ---- découpage ----
  const t22 = word(0, /vingt/i, 5), tFew = word(0, /étions/i, 4) - .3, tNight = L[1].s - .35, tAtk = word(1, /village/i, 1.6) - .2, tWar = L[1].e + .15, WAR = L[2].s - .55 - tWar, w = (k) => tWar + WAR * k, tDawn = L[2].s - .3, tKing = word(2, /tatox/i, 2.4) - .3, tFlag = L[2].e + .35, tStreet = tFlag + 2.6, tCamp = L[3].s - .3, tArmy = word(3, /créer/i, 3) - .15, tFoe = word(3, /affronter/i, 5) - .15, tChief = L[4].s - .35, tCom = word(4, /écris/i, 1.4) - .1, tLike = word(4, /celui/i, 4.4) - .1, tHead = word(4, /tête/i, 7) - .1;
  const B1 = w(0), B2 = w(.17), B3 = w(.34), B4 = w(.48), B5 = w(.67), B6 = w(.85), KY = W.groundY(0, -9);
  const FP = poles.map((f) => f.parent.position).sort((a, b) => Math.hypot(a.x - 3.7, a.z + 19.5) - Math.hypot(b.x - 3.7, b.z + 19.5))[0];
  const shots = [  // [début, position A→B, regard A→B, champ A→B, courbe, acteurs(t, u, temps local)]
    [0, [0, 7, 92], [0, 4.4, 80], [0, 4, 50], [0, 3, 55], 50, 44, out, (t) => ranks(t)],
    [tFew, [-8.5, 2.1, 70.5], [-4.5, 1.9, 69], [3, 1.9, 62], [5, 1.8, 62], 42, 36, io, (t) => ranks(t)],
    [tNight, [1.8, 1.5, 88], [-1.2, 1.9, 81.5], [0, 1.9, 100], [0, 2.1, 96], 46, 46, lin, (t, u, s) => horde(t, 64, 8, 99 - s * 3.6, 2.1, 1.35)],
    [tAtk, [10, 15, 88], [3, 8, 70], [0, 2, 52], [0, 2.4, 38], 52, 50, io, (t, u, s) => horde(t, 64, 5, 66 - s * 5.2, 1.9, 1.15)],
    [B1, [.9, 4.6, 31.5], [.5, 3.3, 35.2], [0, 1.5, 48], [0, 1.2, 45.5], 56, 50, io, charge],
    [B2, [3.2, 2, 34.2], [2.7, 1.7, 33.5], [-.35, 1.6, 28.9], [-.3, 1.6, 28.9], 52, 44, io, (t, u, s) => { duel(star, red[0], -.3, 29, 2.35, t, .1, 1.55, .95); [[-5.4, 25.5, .4, 1], [-8.2, 30.5, 2, 5], [4.6, 25.6, 1, 6], [-3.4, 34, .3, 9]].forEach(([x, z, a, i]) => duel(blue[i], red[i + 20], x, z, a, t, i * .23)); }],
    [B3, [.8, 12.5, 45], [-.6, 10.5, 39.5], [-3, 4.6, 20], [-4, 4.4, 16], 58, 54, lin, (t, u, s) => { melee(t); arrows(t, s); }],
    [B4, () => orbit(.3, 20, 15), () => orbit(-.26, 16.5, 12), [0, 1, 22], [0, 1.4, 22], 52, 50, io, (t, u, s) => melee(t, 0, 22, B4 + .5)],
    [B5, [3.4, KY + 1.5, -3.6], [2.3, KY + 2.1, -4.1], [-.1, KY + 2.05, -9.3], [0, KY + 2.15, -9.2], 50, 42, io, (t, u, s) => { fight(king, 0, -9, .1, t, .1, .9); fight(red[0], -.75, -7.45, 2.8, t, .62, .9); fight(red[2], 1.15, -7.6, 3.75, t, .35, 1); F.clash(-.3, KY + 1.9, -8.2, (fr(t / .9 + .1) - .5) * .9, Math.floor(t)); duel(blue[0], red[5], -2.6, -11, .4, t, .3); duel(blue[1], red[6], 2.7, -11.4, 0, t, .7); duel(blue[3], red[8], .6, -13.6, 2.8, t, .5); }],
    [B6, [0, 5.5, 13], [0, 14, 22], [0, 8, -20], [0, 9, -26], 56, 54, io, (t, u, s) => horde(t, 64, 4, -13.5 - s * 4, 1.25, .92)],
    [tDawn, [-5, 15, 63], [2, 11.5, 45], [0, 1, 26], [0, 1, 20], 52, 50, io, () => {}],
    [tKing, [2.3, 1.05, 34.9], [2, .75, 34.1], [.9, .55, 31.6], [.95, .5, 31.6], 42, 34, out, () => {}],
    [tFlag, () => [FP.x - 3.4, FP.y + .6, FP.z + 9], () => [FP.x - 5.5, FP.y + 2.6, FP.z + 15], () => [FP.x + 1.5, FP.y + .7, FP.z], () => [FP.x - .3, FP.y - 1.6, FP.z - 2], 44, 50, io, () => {}],
    [tStreet, [.9, 1.7, 58.5], [-.5, 2.4, 49], [0, 4, 36], [0, 4.4, 30], 60, 58, lin, () => {}],
    [tCamp, [ST.x + 4, 4, ST.z + 9.4], [ST.x + 2.5, 2.7, ST.z + 6.1], [ST.x, 1.7, ST.z], [ST.x, 1.7, ST.z], 46, 40, io, (t) => camp(t)],
    [tArmy, [ST.x + 2.2, 1.5, ST.z + 4.9], [ST.x + 1.3, 1.4, ST.z + 4.3], [ST.x - .2, 2, ST.z - .5], [ST.x - .2, 2.3, ST.z - .5], 60, 58, io, (t) => camp(t)],
    [tFoe, [3.6, 3.4, 82], [-1.5, 5.4, 78], [0, 3.2, 50], [0, 5, 40], 50, 44, io, (t) => army(t, 1)],
    [tChief, [0, 3.2, 87], [0, 2.5, 80.5], [0, 2.6, 68], [0, 2.3, 68], 44, 42, out, (t) => army(t)],
    [tHead, [1.4, 1.3, 77], [0, 1.9, 75.5], [0, 2.6, 68], [0, 2.4, 68], 42, 50, io, (t) => army(t)],
  ];
  const cuts = shots.map((s) => s[0]), orbit = (a, r, h) => [Math.sin(a) * r, h, 22 + Math.cos(a) * r];
  function ranks(t) { const n = count(t); blue.forEach((a, i) => { if (i >= Math.ceil(n)) return; const c = i % 11, r = Math.floor(i / 11); stand(a, (c - 5) * 1.75 + r * .85, 63 - r * 2, 0, t); a.scale.setScalar(a.s0 * pop(n, i, 1)); a.bone.armR.rotation.x = -.35; a.bone.foreR.rotation.x = -.5; if (t > t22) a.bone.head.rotation.set(.32, Math.sin(i * 5) * .35, 0); }); }
  function charge(t, u, s) { const m = 1.05, D = 5.6; for (let i = 0; i < 16; i++) { const c = i % 4, r = Math.floor(i / 4), x = (c - 1.5) * 1.5, z = 44.6 - r * 2.3, A = blue[i + 2], B = red[i]; if (s < m + r * .12) { const d = Math.min(0, s - m) * D; run(A, x, z - .75 + d, 0, t, { up: 1 }); run(B, x + .15, 44.6 + r * 2.1 + .75 - d, Math.PI, t, { up: i % 2 === 0 }); } else if (r < 2) { duel(A, B, x, 43.8 + r * 2.7, .15 * (c - 1.5), t, i * .31 + .1); if (c === 1) { const k = cl((s - m - .5) / .7); if (k > 0) { at(A, x, 43 + r * 2.7, 0); fall(A, k); } } } else { fight(A, x, 40.2 - (r - 2) * 1.8, 0, t, i * .3); run(B, x, 49.5 + (r - 2) * 2, Math.PI, t, { up: 1 }); } if (B.look.torch) tip(B); } for (let i = 16; i < 34; i++) { const c = i % 4; run(red[i], (c - 1.5) * 1.4, 53 + Math.floor((i - 16) / 4) * 1.8 - Math.min(0, s - m) * D, Math.PI, t, { up: i % 2 }); if (red[i].look.torch) tip(red[i]); } if (s > m && s < m + .4) for (let i = 0; i < 4; i++) F.clash((i - 1.5) * 1.5, 1.9, 44.5, s - m, i); }
  const AR = Array.from({ length: 34 }, (_, i) => ({ a: [R(-9, 9), 13, R(50, 58)], b: [R(-24, 16), R(3, 7), R(8, 30)], t: R(0, .75), h: R(7, 11) }));
  function arrows(t, s) { for (const q of AR) { const at2 = (u) => [lerp(q.a[0], q.b[0], u), lerp(q.a[1], q.b[1], u) + q.h * 4 * u * (1 - u) * .5, lerp(q.a[2], q.b[2], u)]; const u = (s - q.t) / 1.05; if (u < 0 || u > 1.15) continue; for (let j = 0; j < 9; j++) { const p = at2(cl(u - j * .014)); F.flames.add(p[0], p[1], p[2], .62 - j * .055, u > 1 ? .4 : 1 - j * .09, q.t + j, 1); } } }
  // survivants autour de la couronne, dans le cercle de pierres
  const ring = vill.map((_, i) => { const a = i / 12 * 6.283 + .26; return [Math.sin(a) * (i % 2 ? 3 : 2.55), Math.cos(a) * (i % 2 ? 3 : 2.55), a + Math.PI]; });
  function camp(t) { const k = io(prog(t, tArmy, tArmy + .6)); vill.forEach((a, i) => { const [x, z, d] = ring[i]; if (z > 1.8) return; stand(a, ST.x + x, ST.z + z, d, t); a.bone.head.rotation.x = lerp(.42, -.05, k); if (k) cheer(a, t, k); if (a.look.torch) tip(a, .8); });
    [[-3.7, -1.9], [-3.4, 1.4], [3.5, .2]].forEach(([x, z], i) => { if (z > 1.8 && k) return; stand(blue[i], ST.x + x, ST.z + z, Math.atan2(-x, -z), t); blue[i].bone.head.rotation.x = lerp(.42, 0, k); if (k) cheer(blue[i], t, k); }); }
  function army(t, back) { const k = back ? io(prog(t, tFoe + 1.1, tFoe + 1.6)) : t > tHead ? io(prog(t, tHead, tHead + .4)) : 0; if (!back) at(chief, 0, 68, 0, .62); g.animate(chief, 0, 0, 0, t); chief.bone.armR.rotation.x = -.35; chief.bone.foreR.rotation.x = -.5; if (k) cheer(chief, t, k);
    [...vill, ...blue.slice(0, 9)].forEach((a, i) => { const r = Math.floor(i / 7), c = i % 7 - 3, x = c * 1.85 + (r % 2) * .8; stand(a, x, back ? 66 + r * 1.9 : 64.6 - r * 1.9, back ? Math.PI : 0, t); if (k) cheer(a, t, k); if (a.look.torch) tip(a, .8); }); }

  // rocher du chef et drapeaux des résistants
  const rk = new Kit(); rk.cyl('#6d675e', 1.15, 1.5, .5, 0, 0, 0, 9); rk.cyl('#7a746a', .8, 1.1, .2, 0, .45, 0, 8); const rock = rk.mesh(wood); rock.position.set(0, 0, 68); scene.add(rock);
  const bleus = [pole(-3.6, 0, 65.4, 1.6, triM, 3.6), pole(3.4, 0, 65.4, 1.6, triM, 3.6), pole(ST.x - 1.6, W.height(ST.x - 1.6, ST.z - 1.7), ST.z - 1.7, 1.25, triM, 3.4)];

  // ---- avancement des incendies ----
  const order = F.sites.map((s, i) => ({ i, d: Math.hypot(s.x, s.z - 52) })).sort((a, b) => a.d - b.d).map((o) => o.i), start = []; order.forEach((id, j) => { start[id] = tAtk - .6 + j * .3; }); start[KEEP] = B6 - .4; start[CHU] = B3 + 1.1; [3, 4, 5].forEach((i) => { start[i] = Math.min(start[i], B2 - 1.5); });
  const state = (t) => (s, i) => { if (t < tNight) return [0, 0, 0]; if (t < tDawn) { const k = prog(t, start[i], start[i] + 1.3), a = prog(t, start[i] + .3, start[i] + 13); return [k * .12 + a * (s.keep ? .25 : .55), k, k * .9]; } const late = t >= tChief ? .35 : t >= tCamp ? .8 : 1; return [s.keep ? .5 : s.big ? .74 : .8 + .09 * Math.sin(i * 7), (i % 3 === 0 ? .42 : i % 3 === 1 ? .16 : .04) * late, .75 * late]; };

  // ---- habillage 2D ----
  const cv = document.getElementById('out2'), x = cv.getContext('2d', { alpha: false });
  const font = (s, w = 800) => { x.font = `${w} ${s}px "Baloo 2"`; }, mid = () => { x.textAlign = 'center'; x.textBaseline = 'middle'; }, rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
  function pop(t, a, d = .28) { const u = prog(t, a, a + d); return u <= 0 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; }
  const fit = (s, size, w) => { font(size); const m = x.measureText(s).width; if (m > w) font(size * w / m); };
  const stroke = (s, X, Y, f, lw = 24) => { x.lineJoin = 'round'; x.lineWidth = lw; x.strokeStyle = INK; x.strokeText(s, X, Y + lw / 4); x.fillStyle = f; x.fillText(s, X, Y); };
  const heart = (X, Y, s, f) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = f; x.beginPath(); x.moveTo(0, .9); x.bezierCurveTo(-1.5, -.1, -.95, -1.05, -.45, -.95); x.bezierCurveTo(-.15, -.9, 0, -.6, 0, -.45); x.bezierCurveTo(0, -.6, .15, -.9, .45, -.95); x.bezierCurveTo(.95, -1.05, 1.5, -.1, 0, .9); x.fill(); x.restore(); };
  const photo = await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = './avatar.jpg'; });
  const groups = []; for (const w of TM.words) { const q = groups.at(-1), n = q && q.map((a) => a.w).join(' ').length; if (!q || q[0].l !== w.l || n + w.w.length > 17 || /[,.!?:]$/.test(q.at(-1).w)) groups.push([w]); else q.push(w); }
  function subs(t) {
    const i = groups.findLastIndex((q) => q[0].s - .06 <= t); if (i < 0) return; const q = groups[i], end = Math.min(q.at(-1).e + .45, groups[i + 1] ? groups[i + 1][0].s - .06 : 1e9); if (t > end) return;
    let s = 104; font(s); const txt = q.map((w) => w.w.replace(/[,.:]+$/, '').toUpperCase()); let W0 = x.measureText(txt.join(' ')).width; if (W0 > 940) { s *= 940 / W0; font(s); W0 = x.measureText(txt.join(' ')).width; }
    x.save(); x.translate(WI / 2, 1385); const p = .8 + .2 * pop(t, q[0].s - .06, .18); x.scale(p, p); x.textAlign = 'left'; x.textBaseline = 'middle'; let X = -W0 / 2; const sp = x.measureText(' ').width;
    q.forEach((w, j) => { stroke(txt[j], X, 0, t >= w.s - .05 && t < (q[j + 1]?.s ?? 1e9) - .05 ? '#ffd52e' : '#fff'); X += x.measureText(txt[j]).width + sp; }); x.restore();
  }
  function count(t) { return out(prog(t, .35, 2.4)) * 22; }
  function counter(t) {
    const a = pop(t, .1) * (1 - prog(t, tNight - .1, tNight)); if (a <= 0) return; const n = Math.round(count(t)), ko = t > t22, sh = ko ? Math.sin(t * 70) * 14 * (1 - prog(t, t22, t22 + .4)) : 0; x.save(); x.translate(WI / 2 + sh, 370); x.scale(a, a); x.fillStyle = INK + 'e6'; rr(-440, -170, 880, 340, 54); x.fill(); mid();
    x.fillStyle = '#ffd52e'; font(56, 700); x.fillText('Objectif : 100 abonnés', 0, -104); x.fillStyle = ko ? '#ff5a5f' : '#fff'; font(150); x.fillText(`${n} / 100`, 0, 14); x.fillStyle = '#ffffff30'; rr(-370, 100, 740, 34, 17); x.fill(); if (n) { x.fillStyle = ko ? '#ff3b45' : '#4f9bff'; rr(-370, 100, Math.max(34, 7.4 * n), 34, 17); x.fill(); }
    const b = prog(t, t22 + .25, t22 + .42); if (b > 0) { x.translate(150, 190); x.rotate(-.12); const z = lerp(2.4, 1, out(b)); x.scale(z, z); x.globalAlpha = b; x.fillStyle = '#d3202c'; rr(-265, -80, 530, 160, 22); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 8; rr(-250, -65, 500, 130, 14); x.stroke(); x.fillStyle = '#fff'; font(112); x.fillText('ÉCHEC', 0, 8); } x.restore();
  }
  function banner(t) { const a = pop(t, tWar + .1) * (1 - prog(t, B2 - .15, B2)); if (a <= 0) return; x.save(); x.translate(WI / 2 + Math.sin(t * 60) * 7 * (1 - prog(t, tWar + .4, tWar + .9)), 380); x.rotate(-.05); x.scale(a, a); x.fillStyle = '#b3182a'; x.fillRect(-620, -130, 1240, 260); x.fillStyle = INK; x.fillRect(-620, -146, 1240, 16); x.fillRect(-620, 130, 1240, 16); mid(); font(215); stroke('GUERRE !', 0, 10, '#fff', 18); x.restore(); }
  function plate(t) {
    const war = t >= B5 && t < B6, a = war ? pop(t, B5 + .15) : pop(t, tKing + .2) * (1 - prog(t, tFlag - .12, tFlag)); if (a <= 0 || (!war && t < tKing)) return; x.save(); x.translate(WI / 2, 330); x.scale(a, a); const w = photo ? 470 : 370, c0 = photo ? 130 : 0; x.fillStyle = INK + 'e6'; rr(-w, -135, 2 * w, 270, 60); x.fill(); x.strokeStyle = war ? '#ffd52e' : '#8d879c'; x.lineWidth = 8; x.stroke(); mid(); x.fillStyle = '#fff'; font(142); x.fillText('TATOX', c0, -18); x.fillStyle = war ? '#ffd52e' : '#b9b3c6'; font(54, 700); x.fillText('Roi du village', c0, 80);
    if (photo) { x.save(); x.beginPath(); x.arc(-300, 0, 140, 0, 7); x.clip(); x.drawImage(photo, -440, -140, 280, 280); x.restore(); x.beginPath(); x.arc(-300, 0, 140, 0, 7); x.lineWidth = 12; x.stroke(); }
    const k = war ? 0 : prog(t, word(2, /plus/i, 3), word(2, /plus/i, 3) + .3); if (k) { x.strokeStyle = '#ff3b45'; x.lineWidth = 16; x.lineCap = 'round'; x.beginPath(); x.moveTo(c0 - 195, 84); x.lineTo(c0 - 195 + 390 * k, 74); x.stroke(); } x.restore();
  }
  function comment(t) {
    const q = pop(t, tChief + .25); if (!q) return; mid(); x.save(); x.translate(WI / 2, 250); x.scale(q, q); fit('QUI SERA LE CHEF ?', 118, 960); stroke('QUI SERA LE CHEF ?', 0, 0, '#ffd52e'); x.restore();
    const a = pop(t, tCom); if (!a) return; const n = Math.floor(prog(t, word(4, /veux/i, 2) - .35, TM.words.findLast((w) => w.l === 4 && /chef/i.test(w.w)).e) * PHRASE.length), t1 = tLike;
    x.save(); x.translate(WI / 2, 470); x.scale(a, a); x.shadowColor = '#0008'; x.shadowBlur = 40; x.shadowOffsetY = 14; x.fillStyle = '#fff'; rr(-460, -115, 920, 230, 48); x.fill(); x.shadowColor = 'transparent';
    x.fillStyle = '#3565a8'; x.beginPath(); x.arc(-355, 0, 66, 0, 7); x.fill(); x.fillStyle = '#f0c6a4'; x.beginPath(); x.arc(-355, -12, 26, 0, 7); x.fill(); x.beginPath(); x.ellipse(-355, 48, 42, 26, 0, Math.PI, 0); x.fill();
    x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#8b8794'; font(38, 700); x.fillText('Toi', -262, -48); x.fillStyle = '#1d1530'; font(58); const s = PHRASE.slice(0, t > t1 ? 99 : n); x.fillText(s, -262, 24); if (s.length < PHRASE.length || Math.sin(t * 14) > 0) x.fillRect(-254 + x.measureText(s).width, -6, 5, 56);
    const h = pop(t, t1), N = Math.floor(out(prog(t, t1, L[4].e)) * 9999); heart(372, h ? -16 : 4, 30 + 10 * h, h ? '#ff2d55' : '#d5d1dc'); if (h) { mid(); x.fillStyle = '#ff2d55'; font(36); x.fillText(N.toLocaleString('fr-FR').replace(/\s/g, ' '), 372, 58); } x.restore();
    if (t > t1) for (const o of HT) { const g2 = t - t1 - o.t; if (g2 < 0 || g2 > 2.4) continue; x.globalAlpha = cl(2.4 - g2) * .9; heart(o.x + Math.sin(g2 * 3 + o.p) * 34, HE - 330 - g2 * o.v, o.s * Math.min(1, g2 * 6), o.c); } x.globalAlpha = 1;
    const b = pop(t, L[4].e + .15); if (b) { x.save(); x.translate(WI / 2, 1400); const z = b * (1 + .02 * Math.sin(t * 7)); x.scale(z, z); x.fillStyle = '#ffd52e'; rr(-470, -125, 940, 250, 56); x.fill(); mid(); x.fillStyle = INK; font(54, 700); x.fillText('Écris en commentaire :', 0, -48); font(82); x.fillText(`« ${PHRASE} »`, 0, 42); x.restore(); }
  }
  const HT = Array.from({ length: 40 }, (_, i) => ({ t: .1 + i * .1, x: R(80, WI - 80), s: R(26, 58), v: R(420, 700), p: R(0, 6), c: ['#ff2d55', '#ff5c7c', '#ff8aa1'][i % 3] }));
  const qp = new THREE.Vector3(), qm = document.createElement('canvas'); qm.width = qm.height = 160; { const c = qm.getContext('2d'); c.font = '800 150px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 16; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText('?', 80, 88); c.fillStyle = '#ffd52e'; c.fillText('?', 80, 88); }
  const quest = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(qm), depthTest: false, toneMapped: false, fog: false })); quest.material.map.colorSpace = THREE.SRGBColorSpace; quest.renderOrder = 40; scene.add(quest);

  // ---- ambiances : [nuit, ciel, fumée, brume près, brume loin, lueur] ----
  const mood = (t) => t < tNight ? [.12, '#e08a5c', '#6b5a55', 70, 260, 0] : t < tDawn ? [.8, '#1b1a35', '#17141a', 45, 210, 1] : t < tCamp ? [.3, '#8d817c', '#2c2826', 34, 170, .35] : t < tChief ? [.62, '#4a3a5c', '#1f1a22', 45, 200, .5] : [.08, '#f0a868', '#4a3f3a', 60, 230, .15];
  let frame = 0; const sky = new THREE.Color(), fog = new THREE.Fog('#fff', 60, 280), top = guardsPos(); function guardsPos() { return guards.map((a) => a.position.clone()); }
  function sim() { const t = frame++ / FPS; g.setNight(mood(t)[0]); g.update(1 / FPS); return t; }
  function draw(t) {
    let i = shots.findLastIndex((s) => t >= s[0]); const s = shots[i], u = prog(t, s[0], cuts[i + 1] ?? TM.end), e = s[7](u), val = (f) => typeof f === 'function' ? f() : f, p = mixV(val(s[1]), val(s[2]), e), l = mixV(val(s[3]), val(s[4]), e), [ni, skyC, smC, n0, n1, glow] = mood(t), war = t >= tNight && t < tDawn, dawn = t >= tDawn;
    const sh = war ? .035 + (i === 4 ? .05 : 0) : 0; p[0] += Math.sin(t * 31) * sh; p[1] += Math.sin(t * 37 + 1) * sh; camera.position.set(...p); camera.fov = lerp(s[5], s[6], e); camera.updateProjectionMatrix(); camera.lookAt(...l);
    sky.set(skyC); scene.background = sky; scene.fog = fog; fog.color.copy(sky); fog.near = n0; fog.far = n1;
    for (const a of cast) a.visible = false; guards.forEach((a) => { a.visible = t < tNight; });
    F.begin(t, state(t), glow, smC); s[8](t, u, t - s[0]); if (t >= tCamp && t < tFoe) { F.flames.add(ST.x - 1.5, W.height(ST.x, ST.z) + .05, ST.z + 1.2, 1.3, 1, .3, 1.3); F.flames.add(ST.x - 1.2, W.height(ST.x, ST.z) + .05, ST.z + 1.3, .9, 1, .8, 1.3); } F.end();
    if (dawn) { g.mats.glow.emissiveIntensity = 0; }
    // lueur des incendies : les lampes du village deviennent des foyers vacillants
    const S = l, near = F.sites.filter((q) => q.a !== undefined).map((q, j) => [Math.hypot(q.x - (p[0] + S[0]) / 2, q.z - (p[2] + S[2]) / 2), q, state(t)(q, j)[1]]).filter((q) => q[2] > .1).sort((a, b) => a[0] - b[0]); bulbs.forEach((b, j) => { const q = near[j]; b.visible = true; b.color.set('#ff7a2c'); b.distance = 30; if (q && t < tChief) { const f = .75 + .16 * Math.sin(t * 11 + j * 2) + .12 * Math.sin(t * 23 + j * 5); b.position.set(q[1].x, q[1].y + q[1].h + 3.2, q[1].z); b.intensity = (war ? 150 : 55) * q[2] * f; } else b.intensity = 0; });
    if (t >= tFoe && t < tChief) { bulbs[5].position.set(0, 4.5, 72); bulbs[5].intensity = 60; bulbs[5].color.set('#ffa45a'); } if (t >= tCamp && t < tFoe) { bulbs[0].position.set(ST.x - .9, 2.2, ST.z + 1.7); bulbs[0].intensity = 26 * (.85 + .15 * Math.sin(t * 13)); bulbs[0].color.set('#ff9a4a'); }
    if (i === 2) [[-3.5, 92], [3.5, 95], [0, 99]].forEach(([X, Z], j) => { bulbs[j].position.set(X, 3.6, Z - (t - tNight) * 3.6); bulbs[j].intensity = 30 * (.85 + .15 * Math.sin(t * 13 + j * 2)); bulbs[j].color.set('#ff8a3c'); });
    if (war && (i === 5 || i === 8)) { const b = bulbs[5]; b.position.set(p[0] + 1.5, p[1] + 3, p[2] + 1); b.color.set('#ffb070'); b.intensity = 34; }
    // drapeaux
    foes.visible = t >= tDawn; const sw = t >= tFlag + 1.25 || (t >= tDawn && t < tFlag); poles.forEach((f) => { f.position.y = 1.65; }); const map = sw || t >= tStreet ? FOE : TRI; if (g.flagMat.map !== map) { g.flagMat.map = map; g.flagMat.needsUpdate = true; } if (t >= tFlag && t < tStreet) { const y = t < tFlag + 1.25 ? 1.65 - 1.5 * io(prog(t, tFlag + .35, tFlag + 1.25)) : .15 + 1.5 * io(prog(t, tFlag + 1.25, tFlag + 2)); poles.forEach((f) => { f.position.y = y; f.scale.y = 1; }); }
    bleus.forEach((b, j) => { b.visible = j < 2 ? t >= tFoe : t >= tCamp && t < tFoe; }); rock.visible = t >= tChief;
    // couronne : sur la tête du roi, tombée sur les pavés, puis posée sur la pierre
    crown.visible = i === 8 || i === 11 || (t >= tCamp && t < tFoe); crown.rotation.set(0, 0, 0); crown.scale.setScalar(.445); if (i === 8) { king.updateMatrixWorld(true); king.bone.head.localToWorld(v3.set(0, .235, -.008)); king.bone.head.getWorldQuaternion(crown.quaternion); crown.position.copy(v3); } else if (i === 11) { const k = prog(t, tKing, tKing + .55), h = Math.abs(Math.cos(k * 7)) * (1 - k); crown.scale.setScalar(.55); crown.position.set(.9, .29 + h * 1.1, 31.6); crown.rotation.set(.95, .4 + (1 - k) * 3, .35); } else { crown.position.set(ST.x, W.height(ST.x, ST.z) + .68, ST.z); crown.scale.setScalar(.6); crown.rotation.y = .3; }
    quest.visible = t >= tChief; if (quest.visible) { chief.updateMatrixWorld(true); chief.bone.head.localToWorld(qp.set(0, .19, .1)); quest.position.copy(qp); quest.scale.setScalar(.85 * (1 + .06 * Math.sin(t * 5))); }
    renderer.render(scene, camera); x.globalAlpha = 1; x.drawImage(renderer.domElement, 0, 0, WI, HE);
    const vg = x.createRadialGradient(WI / 2, HE / 2, 650, WI / 2, HE / 2, 1250); vg.addColorStop(0, '#0000'); vg.addColorStop(1, war ? '#1a0406b0' : dawn && t < tChief ? '#0a0810a0' : '#0a082055'); x.fillStyle = vg; x.fillRect(0, 0, WI, HE);
    const fl = war ? Math.max(0, 1 - (t - s[0]) / .12) * .35 : 0; if (fl) { x.fillStyle = `rgba(255,214,160,${fl})`; x.fillRect(0, 0, WI, HE); }
    const bk = Math.max(prog(t, tDawn - .28, tDawn - .08) * (t < tDawn), t >= tDawn ? 1 - prog(t, tDawn, tDawn + .7) : 0, t >= tCamp - .2 && t < tCamp ? prog(t, tCamp - .2, tCamp) : 0, t >= tCamp ? 1 - prog(t, tCamp, tCamp + .3) : 0); if (bk > 0) { x.fillStyle = `rgba(4,3,6,${bk})`; x.fillRect(0, 0, WI, HE); }
    counter(t); banner(t); plate(t); comment(t); if (t < L[4].e + .12) subs(t);
  }
  window.total = Math.round(TM.end * FPS);
  window.shoot = (n) => { let t = 0; while (frame <= n) t = sim(); draw(t); return cv.toDataURL('image/jpeg', .95).slice(23); };
  window.marks = { tFew, t22, tNight, tAtk, B1, B2, B3, B4, B5, B6, tDawn, tKing, tFlag, tStreet, tCamp, tArmy, tFoe, tChief, tCom, tLike, tHead, end: TM.end };
  window.ready = true;
};
await import('/src/village/main.js');
