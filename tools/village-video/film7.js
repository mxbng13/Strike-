// Épisode 7 : « Le réveil du dragon », bande-annonce de nuit sous l'orage (1080 × 1920, 30 images/s). Temps calés sur timing7.json.
import * as THREE from 'three';
import * as W from '/src/village/world.js';
import { Kit } from '/src/village/kit.js';
import { LOOKS } from '/src/village/looks.js';
import { tNoise, NOISE } from '/src/village/tex.js';
import { makeFire } from './feu.js';
import { makeHorse, poseHorse, gallopHorse, ride } from './cheval.js';
import { makeDragon } from './dragon.js';
import { makeContact, stormEnv, makeGrass } from './image.js';
import { wet } from '/src/village/people.js';
const WI = 1080, HE = 1920, FPS = 30, GOLD = '#ffc93c', INK = '#0d0a14';
const TM = await (await fetch('./timing7.json')).json(), L = TM.lines, word = (l, re, d = 0, k = 0) => { const w = TM.words.filter((w) => w.l === l && re.test(w.w))[k]; return w ? w.s : L[l].s + d; };
const cl = (v) => Math.min(1, Math.max(0, v)), lerp = W.lerp, io = (u) => u * u * (3 - 2 * u), out = (u) => 1 - (1 - u) ** 3, lin = (u) => u, prog = (t, a, b) => cl((t - a) / (b - a)), fr = (v) => v - Math.floor(v);
const mixV = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));

window.FILM = async (g) => {
  const { scene, camera, renderer, hero, folk, guards } = g;
  await Promise.all(['700 60px "Baloo 2"', '800 60px "Baloo 2"', '800 60px "Cinzel"', '600 60px "Cinzel"'].map((f) => document.fonts.load(f)));
  renderer.setPixelRatio(1); renderer.setSize(WI, HE, false); camera.aspect = WI / HE; camera.near = .3; renderer.toneMappingExposure = 1.18; camera.far = 900; g.spot.visible = false;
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

  // ---- qualité « film » : pluie sur les matières, reflets d'orage, herbe, ombres nettes ----
  wet.value = .85; const env = stormEnv(renderer), windT = { value: 0 }, contact = makeContact(renderer, scene, camera, WI, HE); let sun; scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) sun = o; }); sun.shadow.normalBias = .025; sun.shadow.bias = -.0006; { let q = 7; const R2 = (a = 0, b = 1) => { q = (q * 16807) % 2147483647; return a + q / 2147483647 * (b - a); }; scene.add(makeGrass(R2, 12000, -17, 17, 50, 84, windT)); }
  const F = makeFire(g, R);

  // ---- figurants ----
  const team = (n, looks) => { const geo = looks.map(() => null); return Array.from({ length: n }, (_, i) => { const j = i % looks.length, p = g.person({ ...looks[j], geometry: geo[j] }); geo[j] ||= p.mesh.geometry; p.seed = R(0, 100); p.rotation.order = 'YXZ'; p.visible = false; p.s0 = p.scale.y; return p; }); };
  const bl = { role: 'chevalier', body: '#24509a', plume: '#24509a', shield: '#24509a', sword: 1, scale: 1.28 }, SK = ['#e0ac84', '#c98f68', '#8a5a3c', '#edbf9c', '#b67c55'], HR = ['#4a3222', '#1d1511', '#a5622c', '#6a4526', '#2e211a'], face = (o, i, k = 0) => ({ ...o, face: i + k, skin: SK[i % 5], hair: HR[(i * 2 + 1) % 5], fine: 0 }), rd = { role: 'chevalier', body: '#6e141d', plume: '#141014', shield: '#1b171c', emblem: '#3a0b10', sword: 1, scale: 1.32 };
  const vill = team(12, [{ ...LOOKS[3], fork: 1 }, { ...LOOKS[8], sword: 1 }, { ...LOOKS[7], sword: 1 }, { ...LOOKS[9], sword: 1 }, { ...LOOKS[5], sword: 1 }, { ...LOOKS[10], sword: 1 }, { ...LOOKS[11], fork: 1 }, { ...LOOKS[6], fork: 1 }].map((o, i) => ({ ...o, basket: 0, scale: 1.27, face: i + 3, fine: i < 4 ? 1 : 0 })));
  // Ruben : tout en noir comme sa photo de profil, plumet et cape au bleu de l'armée
  const RUB = { ...bl, body: '#16151b', shield: '#121117', plume: '#2f6fe0', cape: '#1d4fb0', scale: 1.36, fine: 1, face: 4 }, ruben = team(1, [RUB])[0];
  const army = [ruben, ...vill, ...team(54, [0, 1, 2, 3, 4].map((i) => face(bl, i)))], red = team(72, [0, 1, 2, 3, 4, 5].map((i) => face([{ ...rd, horns: 1, plume: 0 }, { ...rd, sword: 0, shield: 0, torch: 1 }, { ...rd, horns: 1, plume: 0, body: '#221c22', cape: '#5a1018' }][i % 3], i, 11)));
  // Napoléon 2 : cheveux blancs, cape violette et noire comme sur la photo de profil
  const EMP = { role: 'marchand', body: '#232c55', trim: '#e0b03c', legs: '#ece5d4', sleeve: '#232c55', hair: '#f1eff4', longHair: 1, cape: '#5b2a9d', empereur: 1, sword: 1, scale: 1.5, fine: 1, face: 2 };
  // JSP, commandant : habit vert à galons d'or, cape claire, cheval noir
  const COM = { ...EMP, body: '#1f5a3e', sleeve: '#1f5a3e', hair: '#2a1c14', longHair: 0, cape: '#e9e2d2', scale: 1.46, face: 7, gloves: '#efe8da' };
  const steed = (look, coat) => { const h = makeHorse(coat), p = team(1, [{ ...look, scale: 1 }])[0]; h.scale.setScalar(1.5); scene.add(h); h.seat.add(p); h.rider = p; h.visible = false; return h; };
  const emp = team(1, [{ ...EMP, fatigue: 1 }])[0], com = team(1, [COM])[0], napo = steed(EMP), jsp = steed(COM, '#2b2624');
  const cast = [...army, ...red, emp, com];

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
  const arm = (rider, t) => { const b = rider.bone; b.armR.rotation.set(-2.5, 0, -.3); b.foreR.rotation.x = .45 + .1 * Math.sin(t * 5); b.head.rotation.set(-.05, .1 * Math.sin(t), 0); b.capeA.rotation.x += .12 * Math.sin(t * 5); b.capeB.rotation.x += .2 * Math.sin(t * 5 - 1); };
  function mount(h, t, k, x, z, dir) { h.visible = h.rider.visible = true; h.position.set(x, 0, z); h.rotation.y = dir; poseHorse(h, t + (h === jsp ? 1.3 : 0), k); g.animate(h.rider, 0, 0, 0, t); ride(h.rider, k); arm(h.rider, t); }
  function rush(h, t, x, z, dir, d = 0) { mount(h, t, 0, x, z, dir); gallopHorse(h, t * 14 + d); const b = h.rider.bone; b.spine.rotation.x = .22 + .05 * Math.sin(t * 14 + d); b.capeA.rotation.x = .95 + .1 * Math.sin(t * 14); b.capeB.rotation.x = .45 + .2 * Math.sin(t * 14 - 1); }
  const kneel = (a, k) => { const b = a.bone; a.position.y -= .56 * k * a.s0 / 1.36; b.legL.rotation.x = lerp(b.legL.rotation.x, -1.5, k); b.shinL.rotation.x = lerp(b.shinL.rotation.x, 1.5, k); b.legR.rotation.x = lerp(b.legR.rotation.x, .12, k); b.shinR.rotation.x = lerp(b.shinR.rotation.x, 1.5, k); b.footR.rotation.x = .5 * k; };
  const dragon = makeDragon(); scene.add(dragon);
  const CY = W.CASTLE.y, CZ = W.CASTLE.z, TOP = CY + 9.7 + 6.4;

  // ---- ciel d'orage, éclairs, lune à contre-jour ----
  const skyU = { time: { value: 0 }, tNoise, fl: { value: 0 }, top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vD; uniform float time, fl; uniform vec3 top, hor;' + NOISE + `void main(){ vec3 d = normalize(vD); float h = max(d.y,0.); vec2 q = d.xz/(h+.28)*1.6; float n = fbm(q*1.3+vec2(time*.025,time*.01)), m = fbm(q*3.1-vec2(time*.04,0.)+n*1.4); float c = smoothstep(.25,.85,n*.6+m*.5); vec3 k = mix(hor, top, smoothstep(0.,.5,h)); k *= mix(1., .55+.9*c, smoothstep(.02,.16,h)); float g = smoothstep(.75,0.,length(q-vec2(-.5,-2.2)+n)); k += vec3(.75,.82,1.)*fl*(.25+c*.9)*(.35+g*1.2); gl_FragColor = vec4(k,1.); }` })); dome.frustumCulled = false; dome.renderOrder = -50; scene.add(dome);
  const flashL = new THREE.DirectionalLight('#cfdcff', 0), rim = new THREE.DirectionalLight('#7f9cff', 0); flashL.position.set(-40, 70, -30); rim.position.set(25, 38, -70); scene.add(flashL, rim);
  const boltM = new THREE.MeshBasicMaterial({ color: '#eef3ff', fog: false, toneMapped: false }), bolts = [[-38, -120, 1], [30, -110, 2], [-14, -130, 3]].map(([X, Z]) => { const b = new THREE.Group(); const seg = (x, y, l, w, a) => { while (l > 0 && y > 0) { const d = R(4, 9), n = a + R(-.75, .75), nx = x + Math.sin(n) * d, ny = y - Math.cos(n) * d, m = new THREE.Mesh(new THREE.BoxGeometry(w, d * 1.06, w), boltM); m.position.set((x + nx) / 2, (y + ny) / 2, 0); m.rotation.z = n; b.add(m); if (w > .5 && R() < .3) seg(nx, ny, l * .4, w * .45, n + (R() < .5 ? .7 : -.7)); x = nx; y = ny; l -= d; w *= .985; } }; seg(0, 105, 110, .8, 0); b.position.set(X, 0, Z); b.visible = false; scene.add(b); return b; });

  // ---- places vides : une épée plantée dans un rayon de lumière ----
  const grid = Array.from({ length: 100 }, (_, i) => [(i % 10 - 4.5) * 1.75, 69.4 - Math.floor(i / 10) * 1.85]), holes = [5, 15, 14, 25, 26]; { const o = Array.from({ length: 100 }, (_, i) => i).filter((i) => !holes.includes(i) && i !== 4 && i !== 6); while (holes.length < 33) holes.push(o.splice(Math.floor(R(0, o.length)), 1)[0]); } const full = grid.map((_, i) => i).filter((i) => !holes.includes(i));
  const bc = flagTex((c, w, h) => { const G = c.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#000'); G.addColorStop(.5, '#0c1016'); G.addColorStop(1, '#5c4a2c'); c.fillStyle = G; c.fillRect(0, 0, w, h); }, 8, 256), beamM = new THREE.MeshBasicMaterial({ map: bc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }), beams = new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .5, 1, 20, 1, true).translate(0, .5, 0), beamM, 33); beams.frustumCulled = false; scene.add(beams);
  const sk = new Kit(); sk.box('#dfe5ea', .085, 1.15, .025, 0, .1, 0); sk.box('#c9962e', .42, .07, .08, 0, 1.22, 0); sk.cyl('#4a2a1a', .035, .035, .24, 0, 1.29, 0, 8); sk.ball('#c9962e', .055, 0, 1.57, 0); const steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .55 }), swords = holes.map((h) => { const m = sk.mesh(steel); m.position.set(grid[h][0], 0, grid[h][1]); m.rotation.set(.06 * Math.sin(h), h, .07 * Math.cos(h * 3)); m.scale.setScalar(1.15); scene.add(m); return m; });

  // ---- découpage ----
  const tArmy = L[1].s - .45, tSeul = word(1, /n'est/i, 2) - .45, tDrag = L[1].e + .3, tRoar = tDrag + 1.15, tFly = L[2].s - .4, tMurs = word(2, /murs/i, 2) - .35, tSold = word(2, /soldats/i, 3.6) - .35, tCent = L[3].s - .4, t67 = word(3, /soixante/i, 5) - .05, tVide = L[4].s - .4, t33 = word(4, /trente/i, 1), tVous = word(4, /vous/i, 4), tAbo = L[5].s - .45, tLike = word(5, /likez/i, 1.2) - .05, tTap = tLike - .25, tTard = word(5, /avant/i, 3) - .3, tFeu = L[5].e + .35, tNoir = tFeu + 1.0;
  const shots = [  // [début, position A→B, regard A→B, champ A→B, courbe, acteurs(t, u, temps local), réglages]
    [0, [.9, 2.35, 76.2], [.35, 2.2, 75.1], [0, 1.72, 72], [0, 1.78, 72], 37, 33, io, (t) => plea(t), { rain: 1, blur: 1, sky: 'feu', key: [2.1, 2.3, 74.1, 9], focus: 1 }],
    [tArmy, [-3.4, 1.0, 74], [2.4, 1.7, 72], [0, 2.3, 50], [0, 2.5, 48], 46, 42, lin, (t) => horde(t), { rain: 1, sky: 'nuit', key: [0, 3.5, 67, 30] }],
    [tSeul, [-2.2, 1.35, 77.6], [1.2, 1.5, 77], [.3, 1.85, 71], [.2, 1.95, 71], 40, 36, io, (t) => shadow(t), { rain: 1, sky: 'nuit', key: [1.5, 3.4, 76.5, 36] }],
    [tDrag, [-8, TOP + 2, CZ + 29], [-3.5, TOP + 3.5, CZ + 23], [0, TOP + 3, CZ - 4], [0, TOP + 6.5, CZ - 4], 46, 66, io, (t) => perch(t), { rain: .7, sky: 'nuit', key: [0, CY + 12, CZ + 12, 60] }],
    [tFly, [-.4, 1.8, 54.6], [.2, 2.1, 56.8], [-1, 11, 28], [.5, 9.5, 44], 58, 62, lin, (t) => raid(t), { rain: .6, sky: 'feu', key: [0, 4, 54, 24] }],
    [tMurs, [7, 30, -15], [3, 28, 6], [0, 11, 12], [-2, 9, 40], 58, 60, lin, (t) => chase(t), { rain: .35, sky: 'feu' }],
    [tSold, [-7.6, 1.15, 75.4], [3.4, 1.5, 74.2], [-1.5, 1.7, 67], [.8, 1.7, 67], 44, 42, lin, (t) => battle(t), { rain: 1, sky: 'feu', key: [0, 4.5, 72, 30] }],
    [tCent, [0, 2.2, 77.5], [-1.5, 11.5, 86], [0, 2, 66], [0, .2, 62.5], 48, 52, io, (t) => places(t), { rain: .5, sky: 'aube', key: [0, 6, 74, 26] }],
    [tVide, [4.2, 1.9, 77.4], [1.3, 1.25, 73.4], [.875, 1.5, 68.5], [.875, .92, 69.4], 44, 36, io, (t) => places(t), { rain: .25, sky: 'aube', key: [1.6, 3, 71.8, 5], blur: 1, focus: 2 }],
    [tAbo, [-2.2, 1.1, 82.5], [1.4, 1.35, 81], [0, 3.1, 72], [0, 3.4, 72], 54, 60, out, (t) => rise(t), { rain: .7, sky: 'aube', key: [0, 4, 78, 48] }],
    [tTard, [1.6, 3.3, 88.5], [0, 2.7, 84.5], [-1.5, 7.5, 60], [0, 9.2, 66], 50, 58, io, (t) => dive(t), { rain: 1, sky: 'feu', key: [0, 6, 78, 26] }],
  ];
  const cuts = shots.map((s) => s[0]);
  // éclairs : [instant, force, foudre visible ?]
  const LT = [[.12, .8, 0], [tArmy + .5, 1, 1], [tSeul + .15, .5, -1], [tDrag + .55, 1.1, 0], [tRoar + .5, 1.2, 1], [tRoar + 1.7, .8, 2], [tFly + .35, .6, 2], [tSold + 1.1, .9, 0], [tAbo + .15, 1.1, 0], [tAbo + 1.9, .7, 1], [tTard + .35, 1, 2]];
  const bolt = (t, at0) => { const d = t - at0; return d < 0 || d > .75 ? 0 : d < .06 ? 1 : d < .11 ? .25 : d < .17 ? .85 : .55 * Math.exp(-(d - .17) * 8); }, flash = (t) => Math.min(1.3, LT.reduce((a, [q, k]) => a + k * bolt(t, q), 0));
  const breath = (t, t0, t1, D0 = 20) => { const k = cl((t - t0) * 6) * cl((t1 - t) * 5); if (k <= 0) return 0; const m = dragon.mouth, d = dragon.mdir; for (let i = 0; i < 74; i++) { const a = fr(i * .618 + t * 1.5), q = a * D0 * k, w = a * 2.6 + .12, r = i * 2.4, S = .8 + a * 5; F.flames.add(m.x + d.x * q + Math.cos(r) * w, m.y + d.y * q + Math.sin(r) * w * .7 - S * .45 - a * a * 1.2, m.z + d.z * q + Math.sin(r * 1.7) * w, S, (1 - a) ** .5 * k, i * .37, 1.05); } for (let i = 0; i < 40; i++) F.embers.add(m.x + d.x * D0 * fr(i * .37), m.y + d.y * D0 * fr(i * .37), m.z + d.z * D0 * fr(i * .37), fr(i * .71), fr(i * .29), .4, k); bulbs[4].position.copy(m).addScaledVector(d, 6); bulbs[4].color.set('#ff7a2a'); bulbs[4].distance = 70; bulbs[4].intensity = 170 * k; return k; };
  const beat = (t, s = 5.2) => .12 + .62 * Math.sin(t * s) - .1 * Math.sin(t * s * 2);
  const wind = (a, t, k = 1) => { const b = a.bone; if (!b.capeA) return; b.capeA.rotation.x = .35 * k + .12 * Math.sin(t * 6 + a.seed); b.capeB.rotation.x = .4 * k + .22 * Math.sin(t * 6 - 1 + a.seed); };

  // 1. le chef épuisé, un genou à terre dans la boue
  function plea(t) { stand(emp, 0, 72, .08, t); kneel(emp, 1); const b = emp.bone, u = io(prog(t, .7, 1.7)), s = Math.sin(t * 2.6); b.spine.rotation.set(lerp(.4, .16, u) + .035 * s, .06, 0); b.head.rotation.set(lerp(.62, -.1, u) + .02 * s, .1 - .05 * u + .03 * Math.sin(t * .9), .05); b.armR.rotation.set(-1.05, 0, .1); b.foreR.rotation.x = -.35; b.armL.rotation.set(-.75, 0, -.2); b.foreL.rotation.x = -.9; wind(emp, t, .6);
    [[-3.4, 68, .5, 5], [3.6, 67, -.4, 14], [-5.6, 65.5, .8, 1], [5.8, 65, -.9, 20]].forEach(([x, z, d, i]) => { stand(army[i], x, z, d, t); kneel(army[i], 1); army[i].bone.head.rotation.x = .5; }); }
  // 2. l'armée ennemie à la lueur des torches
  function horde(t) { red.forEach((a, i) => { const c = i % 6, r = Math.floor(i / 6), z = 62.5 - r * 1.9 + (t - tArmy) * 1.5; a.seed = (c + r) % 2 * Math.PI; run(a, (c - 2.5) * 1.55 + .12 * Math.sin(i * 5), z, 0, t, { walk: 1 }); if (a.look.torch) { const b = a.bone; b.armR.rotation.set(-1.9, 0, -.25); b.foreR.rotation.x = -.2; tip(a, 1.05); } a.bone.head.rotation.x = .1; }); }
  // 3. nos soldats lèvent la tête : une ombre immense passe
  function shadow(t) { const k = io(prog(t, tSeul + .5, tSeul + 1.15)); army.slice(0, 26).forEach((a, i) => { const x = (i % 7 - 3) * 1.45 + (Math.floor(i / 7) % 2) * .7, z = 72.4 - Math.floor(i / 7) * 1.7; stand(a, x, z, .06 * Math.sin(i * 3), t); a.bone.head.rotation.x = lerp(.12, -.62, io(cl(k * 1.4 - .4 * fr(i * .37)))); a.bone.spine.rotation.x = -.1 * k; a.bone.armL.rotation.x = -.6 * k; wind(a, t * (1 + k), .4 + .9 * k); }); }
  // 4. le dragon se dresse sur le château
  function perch(t) { const u = io(prog(t, tDrag + .1, tRoar)), r = io(prog(t, tRoar, tRoar + .35)) * (1 - io(prog(t, tRoar + 2.0, tRoar + 2.5))); dragon.visible = true; dragon.position.set(0, TOP + 2.7, CZ - 4); dragon.rotation.set(-.1 * r, .16 * Math.sin(t * .6) - .22, 0); dragon.pose(t, { flap: lerp(-.1, .62 + .09 * Math.sin(t * 5), u), fold: 1 - u, neck: lerp(.35, 1, u), tail: .8, legs: 1, jaw: r, fire: r, look: [.22 + .22 * Math.sin(t * 1.1), lerp(-.5, .12 + .22 * r, u)], wave: .7 }); breath(t, tRoar + .7, tRoar + 2.2, 17); }
  // 5. il passe au-dessus de la rue ; les villageois fuient
  function raid(t) { const u = prog(t, tFly - .1, tMurs + .35); dragon.visible = true; dragon.position.set(lerp(-5, 2.5, u), lerp(20, 13.5, io(u)), lerp(-4, 46, u)); dragon.rotation.set(.16, .1, -.18 * Math.sin(t * 2)); dragon.pose(t, { flap: beat(t), jaw: .8, fire: 1, look: [0, -.7] }); breath(t, tFly, tMurs + 1, 19);
    [...vill, ...army.slice(13, 23)].forEach((a, i) => { const x = (i % 2 ? 1 : -1) * (1.5 + fr(i * .41) * 2.6), z = 29 + fr(i * .618) * 19 + (t - tFly) * 4.6; run(a, x, z, .12 * Math.sin(i), t); if (i % 2) { a.bone.armL.rotation.set(-2.7 + .3 * Math.sin(t * 12 + i), 0, .25); a.bone.armR.rotation.set(-2.6 + .3 * Math.cos(t * 12 + i), 0, -.25); } a.bone.spine.rotation.x = .28; }); }
  // 6. poursuite aérienne au-dessus du village en flammes
  function chase(t) { const u = prog(t, tMurs - .2, tSold + .2); dragon.visible = true; dragon.position.set(lerp(2, -3, u), lerp(18, 16, u), lerp(5, 28, u)); dragon.rotation.set(.12, -.12 + .1 * Math.sin(t * 1.4), .3 * Math.sin(t * 1.8)); dragon.pose(t, { flap: beat(t), jaw: .9, fire: 1, look: [.2 * Math.sin(t * 2), -.5] }); breath(t, tMurs + .1, tSold + 1, 17); }
  // 7. la bataille, au ralenti
  function battle(t) { const T = tSold + (t - tSold) * .62; for (let i = 0; i < 17; i++) { const r = Math.floor(i / 6), x = (i % 6 - 2.5) * 2.7 + (r % 2) * 1.2, z = 70.5 - r * 3, A = i === 2 ? ruben : i === 9 ? com : army[14 + i], B = red[i * 3 % 72]; duel(A, B, x, z, (i % 2 ? 1 : -1) * 1.45 + .3 * Math.sin(i * 5), T, fr(i * .37), 1.5); const k = cl((t - tSold - .5 - fr(i * .53) * 1.2) / .8); if (i % 3 === 1 && k > 0) { at(A, x - .9, z, -1.3 + .5 * Math.sin(i)); fall(A, k); } }
    for (let i = 0; i < 9; i++) { const a = army[40 + i]; at(a, (i - 4) * 2.2 + Math.sin(i * 4), 73 - fr(i * .7) * 9, i * 2.1); fall(a, 1); } }
  // 8. le carré de cent places
  function places(t) { army.forEach((a, i) => { stand(a, ...grid[full[i]], 0, t); a.bone.head.rotation.x = .16; wind(a, t, .3); }); light(t); }
  function light(t, k = 1) { beams.visible = true; holes.forEach((h, i) => { const q = t >= tVide ? 1 : out(prog(t, tCent + .9 + i * .03, tCent + 1.4 + i * .03)); swords[i].visible = q > .3; o3.position.set(grid[h][0], 0, grid[h][1]); o3.scale.set(1, .001 + 7.5 * q * (1 + .06 * Math.sin(t * 2 + i)), 1); o3.updateMatrix(); beams.setMatrixAt(i, o3.matrix); }); beams.instanceMatrix.needsUpdate = true; beamM.opacity = lerp(.62, .34, prog(t, tVide, tVous)) * (t >= tVide && t < tAbo ? 1 : 1.1) * k; }
  // 9. le sursaut : tous lèvent leur arme
  function rise(t) { const k = io(prog(t, tAbo + .15, tAbo + .6)); army.forEach((a, i) => { if (a === ruben) return; stand(a, ...grid[full[i]], 0, t); cheer(a, t + i * .05, k); wind(a, t, .7); }); light(t, .7); mount(napo, t, out(prog(t, tAbo + .1, tAbo + .75)) * (1 - io(prog(t, tAbo + 2.0, tAbo + 2.7))), -1.5, 73.2, .6); mount(jsp, t, 0, 2.3, 72, -.35); stand(ruben, .55, 75.4, .05, t); cheer(ruben, t, k); wind(ruben, t, .8); }
  // 10. le dragon fond sur eux
  function dive(t) { army.forEach((a, i) => { const [x, z] = grid[full[i]]; stand(a, x, z + 5, Math.PI, t); a.bone.head.rotation.x = -.35; a.bone.armL.rotation.set(-1.2, 0, .1); a.bone.foreL.rotation.x = -.9; cheer(a, t + i * .05, .55); }); mount(napo, t, 0, 0, 77.8, Math.PI); const u = prog(t, tTard - .1, tFeu + .55), e = u * u * (1.3 - .3 * u); dragon.visible = true; dragon.position.set(lerp(-15, 0, io(u)), lerp(27, 10.8, u * u), lerp(2, 61, e)); dragon.rotation.set(.2 * (1 - u) + .06, lerp(.22, 0, u), .35 * Math.sin(u * 5) * (1 - u)); dragon.pose(t, { flap: beat(t, 6.5), jaw: io(prog(t, tFeu - .7, tFeu - .1)), fire: prog(t, tFeu - .7, tFeu), look: [0, -.28] }); breath(t, tFeu - .05, tNoir + 1, 26); }

  const bleus = [[-9.6, 58.6], [9.6, 58.6], [-13, 62], [13, 62]].map(([x, z]) => pole(x, 0, z, 1.7, triM, 4.2));
  const near = (s, a, r) => a.some(([x, z]) => Math.hypot(s.x - x, s.z - z) < r);
  const state = (t) => (s, i) => { const hot = t >= tFly && t < tSold ? 1 : t < tFly && t >= tArmy ? .35 : .6; if (s.keep) return [.5, t >= tDrag && t < tCent ? .35 : .1, .3]; return [s.big ? .74 : .8 + .09 * Math.sin(i * 7), (i % 3 === 0 ? 1 : .55) * hot, .6]; };

  // ---- image : habillage de cinéma ----
  const cv = document.getElementById('out2'), x = cv.getContext('2d', { alpha: false });
  const font = (s, w = 800) => { x.font = `${w} ${s}px "Baloo 2"`; }, mid = () => { x.textAlign = 'center'; x.textBaseline = 'middle'; }, rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
  function pop(t, a, d = .28) { const u = prog(t, a, a + d); return u <= 0 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; }
  const fit = (s, size, w) => { font(size); const m = x.measureText(s).width; if (m > w) font(size * w / m); };
  const stroke = (s, X, Y, f, lw = 24) => { x.lineJoin = 'round'; x.lineWidth = lw; x.strokeStyle = INK; x.strokeText(s, X, Y + lw / 4); x.fillStyle = f; x.fillText(s, X, Y); };
  const heart = (X, Y, s, f) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = f; x.beginPath(); x.moveTo(0, .9); x.bezierCurveTo(-1.5, -.1, -.95, -1.05, -.45, -.95); x.bezierCurveTo(-.15, -.9, 0, -.6, 0, -.45); x.bezierCurveTo(0, -.6, .15, -.9, .45, -.95); x.bezierCurveTo(.95, -1.05, 1.5, -.1, 0, .9); x.fill(); x.restore(); };

  const groups = []; for (const w of TM.words) { const q = groups.at(-1), n = q && q.map((a) => a.w).join(' ').length; if (!q || q[0].l !== w.l || n + w.w.length > 17 || /[,.!?:]$/.test(q.at(-1).w)) groups.push([w]); else q.push(w); }
  function subs(t) {
    const i = groups.findLastIndex((q) => q[0].s - .06 <= t); if (i < 0) return; const q = groups[i], end = Math.min(q.at(-1).e + .45, groups[i + 1] ? groups[i + 1][0].s - .06 : 1e9); if (t > end) return;
    let s = 104; font(s); const txt = q.map((w) => w.w.replace(/[,.:]+$/, '').toUpperCase()); let W0 = x.measureText(txt.join(' ')).width; if (W0 > 940) { s *= 940 / W0; font(s); W0 = x.measureText(txt.join(' ')).width; }
    x.save(); x.translate(WI / 2, 1385); const p = .8 + .2 * pop(t, q[0].s - .06, .18); x.scale(p, p); x.textAlign = 'left'; x.textBaseline = 'middle'; let X = -W0 / 2; const sp = x.measureText(' ').width;
    q.forEach((w, j) => { stroke(txt[j], X, 0, t >= w.s - .05 && t < (q[j + 1]?.s ?? 1e9) - .05 ? '#ffcf4a' : '#fff'); X += x.measureText(txt[j]).width + sp; }); x.restore();
  }

  const cin = (s, w = 800) => { x.font = `${w} ${s}px "Cinzel"`; };
  const gild = (s, X, Y, size, w, c = '#ffe3a0') => { cin(size); const m = x.measureText(s).width; if (m > w) cin(size * w / m); x.save(); x.shadowColor = '#000'; x.shadowBlur = 34; x.fillStyle = c; x.fillText(s, X, Y); x.fillText(s, X, Y); x.restore(); };
  const fade = (t, a, b, d = .35) => io(prog(t, a, a + d)) * (1 - io(prog(t, b - d, b)));
  function count(t) { const a = fade(t, t67 - .1, tVide + .05); if (a > 0) { const n = Math.round(lerp(0, 67, out(prog(t, t67 - .05, t67 + .8)))); x.save(); x.globalAlpha = a; mid(); gild(`${n} / 100`, WI / 2, 385, 190, 960); gild('GUERRIERS RÉUNIS', WI / 2, 520, 62, 800, '#fff'); x.fillStyle = '#ffffff35'; x.fillRect(190, 580, 700, 8); x.fillStyle = '#ffcf4a'; x.fillRect(190, 580, 7 * n, 8); x.restore(); }
    const b = fade(t, t33 - .1, tVous - .25); if (b > 0) { x.save(); x.globalAlpha = b; mid(); const z = 1 + .12 * (1 - out(prog(t, t33 - .1, t33 + .5))); x.translate(WI / 2, 400); x.scale(z, z); gild('33', 0, 0, 260, 900, '#ff6a4a'); gild('PLACES VIDES', 0, 150, 78, 900, '#fff'); x.restore(); } }
  function cta(t) { const a = pop(t, tAbo + .2, .35); if (!a || t >= tFeu + .25) return; const ok = t > tTap, pr = 1 - .09 * Math.max(0, 1 - Math.abs(t - tTap) * 9);
    x.save(); x.globalAlpha = cl((tFeu + .25 - t) * 5); x.save(); x.translate(WI / 2, 380); x.scale(a, a); mid(); x.globalAlpha = 1 - prog(t, tTard - .1, tTard + .15); gild('REJOIGNEZ-NOUS', 0, 0, 120, 960); x.restore(); const h = pop(t, tLike, .35); if (h && t < tTard + .15) { x.save(); x.globalAlpha = 1 - prog(t, tTard - .1, tTard + .15); x.translate(WI / 2, 560); const z = h * (1 + .09 * Math.sin(t * 9)); x.scale(z, z); x.shadowColor = '#ff2d55'; x.shadowBlur = 40; heart(0, 0, 78, '#ff2d55'); x.restore(); for (let i = 0; i < 9; i++) { const q = fr((t - tLike) * .7 + i / 9); if (t - tLike < i / 9 * .6) continue; x.save(); x.globalAlpha *= 1 - q; heart(WI / 2 + Math.sin(i * 2.4) * 330 * (.4 + q), 620 - q * 330, 22 + i % 3 * 9, '#ff2d55'); x.restore(); } }
    x.save(); x.translate(WI / 2, 1560); const z = a * pr * (1 + .02 * Math.sin(t * 8)); x.scale(z, z); x.fillStyle = ok ? '#f1f1f2' : '#fe2c55'; rr(-360, -92, 720, 184, 26); x.fill(); mid(); const f = ok ? '#161823' : '#fff'; x.fillStyle = f; font(100); x.fillText(ok ? 'Suivi' : 'Suivre', 52, 8); x.strokeStyle = f; x.lineWidth = 16; x.lineCap = x.lineJoin = 'round'; x.beginPath(); if (ok) { x.moveTo(-172, 2); x.lineTo(-142, 32); x.lineTo(-88, -32); } else { x.moveTo(-190, 0); x.lineTo(-126, 0); x.moveTo(-158, -32); x.lineTo(-158, 32); } x.stroke(); x.restore(); x.restore(); }
  function end(t) { const k = prog(t, tNoir - .25, tNoir + .1); if (!k) return; x.save(); x.globalAlpha = k; x.fillStyle = '#000'; x.fillRect(0, 0, WI, HE); const a = fade(t, tNoir + .3, TM.end - .05, .45); x.globalAlpha = a; mid(); const z = 1 + .05 * prog(t, tNoir, TM.end); x.translate(WI / 2, HE / 2 - 60); x.scale(z, z); gild('LES HOMMAS', 0, -120, 150, 960); x.fillStyle = '#c98f2e'; x.fillRect(-260, -20, 520, 4); gild('IL MANQUE 33 GUERRIERS', 0, 66, 72, 960, '#fff'); gild('À suivre…', 0, 190, 58, 800, '#b9b2a6'); x.restore(); }
  // pluie, halo lumineux, grain, flou
  const cv2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, bl1 = cv2(270, 480), bl2 = cv2(68, 120), b1 = bl1.getContext('2d'), b2 = bl2.getContext('2d'), mk = cv2(WI, HE), mx = mk.getContext('2d', { willReadFrequently: true }), maskM = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, fog: false }), black0 = new THREE.Color('#000'), sm = cv2(108, 192), sx = sm.getContext('2d'), sm2 = cv2(270, 480), s2 = sm2.getContext('2d');
  const grains = Array.from({ length: 6 }, () => { const c = cv2(270, 480), q = c.getContext('2d'), I = q.createImageData(270, 480); for (let i = 0; i < I.data.length; i += 4) { const v = R(0, 255); I.data[i] = I.data[i + 1] = I.data[i + 2] = v; I.data[i + 3] = 255; } q.putImageData(I, 0, 0); return c; });
  const DR = Array.from({ length: 240 }, (_, i) => ({ x: R(-.15, 1.15), p: R(), v: R(1.5, 2.5), l: R(60, 190), w: i % 5 ? R(1.2, 2.4) : R(3, 5), a: i % 5 ? R(.1, .26) : R(.06, .13) }));
  const rain = (t, k, fl) => { if (!k) return; x.save(); x.strokeStyle = '#cfdcf2'; x.lineCap = 'round'; DR.slice(0, Math.round(240 * k)).forEach((d) => { const y = fr(d.p + t * d.v) * (HE + 400) - 200, X = d.x * WI - y * .11; x.globalAlpha = Math.min(1, d.a * (1 + fl * 1.8)); x.lineWidth = d.w; x.beginPath(); x.moveTo(X, y); x.lineTo(X + d.l * .11, y - d.l); x.stroke(); }); x.restore(); };
  function post(t, o, fl) {
    if (o.blur) {            // mise au point sur le sujet : fond flou, sujet découpé par un masque
      const F0 = scene.fog, bgk = scene.background, tm = renderer.toneMapping, vis = scene.children.map((c) => c.visible), keep = o.focus === 1 ? [emp] : [swords[0], beams]; scene.children.forEach((c) => { c.visible = keep.includes(c) && c !== beams; }); scene.fog = null; scene.background = black0; scene.overrideMaterial = maskM; renderer.toneMapping = THREE.NoToneMapping; renderer.render(scene, camera); scene.overrideMaterial = null; renderer.toneMapping = tm; scene.fog = F0; scene.background = bgk; scene.children.forEach((c, i) => { c.visible = vis[i]; });
      mx.globalCompositeOperation = 'source-over'; mx.drawImage(renderer.domElement, 0, 0, WI, HE); const I = mx.getImageData(0, 0, WI, HE), D = I.data; for (let i = 0; i < D.length; i += 4) { D[i + 3] = D[i]; } mx.putImageData(I, 0, 0); mx.globalCompositeOperation = 'source-in'; mx.drawImage(cv, 0, 0);
      const k = o.focus === 1 ? 1 : prog(t, tVide + .4, tVous); sx.imageSmoothingQuality = 'high'; s2.imageSmoothingQuality = 'high'; s2.drawImage(cv, 0, 0, 270, 480); sx.drawImage(sm2, 0, 0, 108, 192); s2.drawImage(sm, 0, 0, 270, 480); x.save(); x.globalAlpha = k; x.imageSmoothingQuality = 'high'; x.drawImage(sm2, 0, 0, WI, HE); x.restore(); x.drawImage(mk, 0, 0); }
    b1.globalCompositeOperation = 'source-over'; b1.drawImage(cv, 0, 0, 270, 480); b1.globalCompositeOperation = 'multiply'; b1.drawImage(bl1, 0, 0); b1.drawImage(bl1, 0, 0); b2.imageSmoothingQuality = 'high'; b2.drawImage(bl1, 0, 0, 68, 120); x.save(); x.globalCompositeOperation = 'lighter'; x.imageSmoothingQuality = 'high'; x.globalAlpha = .55; x.drawImage(bl2, 0, 0, WI, HE); x.globalAlpha = .25; x.drawImage(bl1, 0, 0, WI, HE); x.restore();
    rain(t, o.rain || 0, fl);
    x.save(); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .22; x.fillStyle = o.sky === 'feu' ? '#ff8a3c' : '#4a7cff'; x.fillRect(0, 0, WI, HE); x.globalCompositeOperation = 'overlay'; x.globalAlpha = .11; x.drawImage(grains[Math.floor(t * 15) % 6], 0, 0, WI, HE); x.restore();
    const vg = x.createRadialGradient(WI / 2, HE / 2, 520, WI / 2, HE / 2, 1200); vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#000000a0'); x.fillStyle = vg; x.fillRect(0, 0, WI, HE);
  }
  // ambiances : [nuit, haut du ciel, horizon, brume près, brume loin, lune, fumée]
  const MOOD = { nuit: [.93, '#0d1730', '#24345a', 45, 190, 1.7, '#12131c'], feu: [.86, '#141226', '#6a2a1c', 45, 190, 1.4, '#1c1212'], aube: [.8, '#14254a', '#4a6290', 55, 220, 2.0, '#1d2230'] };
  let frame = 0; const bg0 = new THREE.Color(), fogC = new THREE.Color(), fog = new THREE.Fog('#fff', 60, 280), white = new THREE.Color('#8fa3d8'); scene.fog = fog; g.flagMat.map = FOE; g.flagMat.needsUpdate = true; guards.forEach((a) => { a.visible = false; });
  const shotAt = (t) => shots.findLastIndex((s) => t >= s[0]);
  function sim() { const t = frame++ / FPS; g.setNight(MOOD[shots[shotAt(t)][9].sky][0]); g.update(1 / FPS); return t; }
  const HITS = [[tRoar, .22, 1.4], [tRoar + .7, .1, 3], [tFly, .1, 1], [tFeu, .3, 2]];
  function draw(t) {
    const i = shotAt(t), s = shots[i], o = s[9], u = prog(t, s[0], cuts[i + 1] ?? tNoir + .2), e = s[7](u), p = mixV(s[1], s[2], e), l = mixV(s[3], s[4], e), [, top, hor, n0, n1, moon, smC] = MOOD[o.sky], fl = flash(t);
    let sh = .012; for (const [a, k, d] of HITS) if (t > a) sh += k * Math.exp(-(t - a) * 3 / d); [0, 1, 2].forEach((j) => { const n = .7 * Math.sin(t * 2.3 + j * 2) + .3 * Math.sin(t * 5.1 + j * 4); p[j] += .025 * n + sh * .45 * Math.sin(t * (41 + j * 9) + j); l[j] += sh * .45 * Math.sin(t * (37 + j * 11) + j * 3) + .03 * n; });
    camera.position.set(...p); camera.fov = lerp(s[5], s[6], e); camera.updateProjectionMatrix(); camera.lookAt(...l); scene.background = bg0.copy(skyU.hor.value); dome.position.copy(camera.position); skyU.time.value = t; skyU.fl.value = fl; skyU.top.value.setStyle(top, ''); skyU.hor.value.setStyle(hor, ''); fogC.set(hor).lerp(white, Math.min(.6, fl * .5)); fog.color.copy(fogC); fog.near = n0; fog.far = n1;
    flashL.intensity = 5 * fl; rim.intensity = moon; bolts.forEach((b, j) => { b.visible = LT.some(([q, , w]) => w === j && t >= q && t < q + .2); });
    for (const a of cast) a.visible = false; napo.visible = jsp.visible = dragon.visible = beams.visible = false; swords.forEach((m) => { m.visible = false; }); bulbs.forEach((b) => { b.visible = true; b.intensity = 0; b.distance = 24; });
    if (o.key) { const [X, Y, Z, k] = o.key; bulbs[0].position.set(X, Y, Z); bulbs[0].color.set(o.sky === 'aube' ? '#ffd9a0' : '#ff9a4c'); bulbs[0].intensity = k * (1 + .13 * Math.sin(t * 13) + .08 * Math.sin(t * 29)); }
    F.begin(t, state(t), .55, smC); s[8](t, u, t - s[0]); F.end(); if (dragon.visible) { bulbs[5].position.copy(dragon.position).add(v3.set(3, -7, 7)); bulbs[5].color.set('#ff6a30'); bulbs[5].distance = 60; bulbs[5].intensity = 95; bulbs[3].position.copy(dragon.position).add(v3.set(-9, 8, 9)); bulbs[3].color.set('#8fb0ff'); bulbs[3].distance = 60; bulbs[3].intensity = 200; } g.mats.glow.emissiveIntensity = 0; bleus.forEach((b) => { b.visible = t < tArmy || t >= tCent; }); poles.forEach((q) => { q.parent.visible = !(t >= tDrag && t < tFly); });
    scene.environment = env; scene.environmentIntensity = o.sky === 'aube' ? .72 : .62; windT.value = t; { const d = Math.max(9, Math.min(46, Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) * 1.6)), D = sun.userData.dir ||= sun.position.clone().sub(sun.target.position).normalize(), f = v3.set(l[0] - p[0], 0, l[2] - p[2]).normalize(); sun.target.position.set(p[0] + f.x * d * .75, 1, p[2] + f.z * d * .75); sun.position.copy(sun.target.position).addScaledVector(D, 150); Object.assign(sun.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 40, far: 260 }); sun.shadow.camera.updateProjectionMatrix(); sun.target.updateMatrixWorld(); sun.shadow.needsUpdate = true; sun.intensity *= 1.7; }
    contact(); x.globalAlpha = 1; x.drawImage(renderer.domElement, 0, 0, WI, HE); post(t, o, fl);
    if (t >= tSeul && t < tDrag) { const k = Math.exp(-(((t - tSeul - .85) / .32) ** 2)); x.fillStyle = `rgba(2,3,10,${.72 * k})`; x.fillRect(0, 0, WI, HE); }
    const w = prog(t, tFeu + .15, tFeu + .75) * (1 - prog(t, tNoir - .1, tNoir + .1)); if (w > 0) { const G = x.createRadialGradient(WI / 2, 800, 60, WI / 2, 800, 1500 * w + 100); G.addColorStop(0, `rgba(255,246,214,${w})`); G.addColorStop(.6, `rgba(255,150,40,${w})`); G.addColorStop(1, `rgba(200,50,8,${w * w})`); x.fillStyle = G; x.fillRect(0, 0, WI, HE); }
    count(t); cta(t); if (t < tFeu + .1) subs(t); end(t); x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, WI, 96); x.fillRect(0, HE - 96, WI, 96); const f0 = 1 - prog(t, .02, .4); if (f0 > 0) { x.fillStyle = `rgba(0,0,0,${f0})`; x.fillRect(0, 0, WI, HE); }
  }
  window.total = Math.round(TM.end * FPS);
  window.shoot = (n) => { let t = 0; while (frame <= n) t = sim(); draw(t); return cv.toDataURL('image/jpeg', .95).slice(23); };
  window.marks = { tArmy, tSeul, tDrag, tRoar, tFly, tMurs, tSold, tCent, t67, tVide, t33, tVous, tAbo, tTap, tLike, tTard, tFeu, tNoir, end: TM.end };
  window.ready = true;
};
await import('/src/village/main.js');
