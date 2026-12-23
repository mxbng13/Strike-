// Village de Valbourg : caméra vue du dessus, héros, habitants, jour et nuit.
import * as THREE from 'three';
import * as W from './world.js';
import { Kit } from './kit.js';
import { buildWorld } from './build.js';
import { paintGround, makeTerrain, makeOutskirts, makeWater } from './ground.js';
const { rnd, pick, groundY, lerp } = W, $ = (i) => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function start(saved) {
  const renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 5, 900);
  scene.background = new THREE.Color();
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#cfe6ff', '#8a8f5a', 1.5);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  Object.assign(sun.shadow.camera, { left: -125, right: 125, top: 100, bottom: -100, near: 40, far: 420 }); scene.add(sun, sun.target, hemi);
  const mats = { paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), glow: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, emissive: '#ffb347', emissiveIntensity: 0 }) };

  const ground = paintGround(), terrain = makeTerrain(ground, renderer), water = makeWater(); scene.add(terrain, makeOutskirts(), water);
  const world = buildWorld(scene, mats); W.bakeGrid();

  // ---- lumières de nuit ----
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; { const c = gc.getContext('2d'), r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,200,110,.9)'); r.addColorStop(.3, 'rgba(255,170,70,.35)'); r.addColorStop(1, 'rgba(255,150,50,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }
  const halo = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  for (const p of world.lamps) { const s = new THREE.Sprite(halo); s.position.set(...p); s.scale.setScalar(3.6); scene.add(s); }
  const bulbs = [[0, 4, 22, 60], [0, 9.5, -25, 60], [24, 4, 22, 40], [-24, 4, 22, 40], [0, 4, 46, 40], [0, 3.5, 5, 30]].map(([x, y, z, p]) => { const l = new THREE.PointLight('#ffa850', 0, 24, 1.6); l.position.set(x, y, z); l.userData.p = p; scene.add(l); return l; });

  // ---- drapeaux ----
  const fg = new THREE.PlaneGeometry(1.9, 1, 8, 1).translate(.95, 0, 0), flagMat = new THREE.MeshStandardMaterial({ color: '#d8453b', side: THREE.DoubleSide });
  for (const [x, y, z] of world.flags) { const k = new Kit(); k.box('#6b4428', .1, 2.2, .1); const m = k.mesh(mats.paint); m.position.set(x, y, z); const f = new THREE.Mesh(fg, flagMat); f.position.y = 1.65; f.castShadow = true; m.add(f); scene.add(m); }

  // ---- personnages ----
  function person({ body, legs = '#5a4632', skin = '#e8b48c', hair = '#5a3a22', hero, hat, scale = 1 }) {
    const g = new THREE.Group(), part = (fn, x = 0, y = 0, z = 0) => { const k = new Kit(); fn(k); const m = k.mesh(mats.paint); m.position.set(x, y, z); g.add(m); return m; };
    part((k) => { k.cyl(body, .22, .34, .62, 0, .5, 0, 8); k.box('#4a3524', .5, .1, .42, 0, .68, 0); k.ball(skin, .27, 0, 1.36, 0); k.ball(skin, .06, 0, 1.33, .27, 1, 0);
      for (const s of [1, -1]) k.box('#2a2320', .06, .09, .04, s * .1, 1.38, .25);
      if (hero) { k.ball('#c9d2dc', .31, 0, 1.45, -.04, .9); k.box('#c9d2dc', .06, .3, .06, 0, 1.3, .27); k.box('#d8453b', .1, .3, .5, 0, 1.68, -.08); k.cyl('#c9d2dc', .27, .3, .3, 0, .85, 0, 8); }
      else { k.ball(hair, .28, 0, 1.45, -.06, .85); if (hat) { k.cyl(hat, .46, .46, .06, 0, 1.52, 0, 10); k.cyl(hat, .2, .27, .24, 0, 1.56, 0, 10); } } });
    const limb = (c, h, x, y, end) => part((k) => { k.box(c, .15, h, .17, 0, -h, 0); k.box(end, .17, .12, .22, 0, -h - .04, .03); }, x, y);
    const L = [limb(legs, .44, .12, .52, '#3a2a1c'), limb(legs, .44, -.12, .52, '#3a2a1c'), limb(body, .4, .34, 1.06, skin), limb(body, .4, -.34, 1.06, skin)];
    if (hero) { const k = new Kit(); k.box('#dfe6ee', .08, .8, .05, 0, -.3, .42, { x: 1.2 }); k.box('#f0c44c', .3, .07, .08, 0, -.43, .15); L[3].add(k.mesh(mats.paint)); g.cape = part((q) => q.box('#3565a8', .56, .85, .06, 0, -.85, -.03), 0, 1.15, -.24); }
    g.L = L; g.scale.setScalar(scale); scene.add(g); return g;
  }
  const move = (a, dt) => {                       // avance le long de son chemin
    let v = 0; const n = a.path[0];
    if (n) { const dx = n[0] - a.x, dz = n[1] - a.z, d = Math.hypot(dx, dz), s = a.speed * dt; if (d <= s || d < .05) { a.x = n[0]; a.z = n[1]; a.path.shift(); } else { a.x += dx / d * s; a.z += dz / d * s; a.dir = Math.atan2(dx, dz); } v = 1; }
    return v;
  };
  const pose = (a, v, dt) => {
    a.v = lerp(a.v || 0, v, Math.min(1, dt * 10)); a.t = (a.t || 0) + dt * a.speed * 2.6; const s = Math.sin(a.t) * .75 * a.v, L = a.g.L;
    if (L) { L[0].rotation.x = s; L[1].rotation.x = -s; L[2].rotation.x = -s; L[3].rotation.x = s; }
    a.g.position.set(a.x, groundY(a.x, a.z) + Math.abs(Math.sin(a.t)) * .07 * a.v, a.z);
    let d = a.dir - a.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); a.g.rotation.y += d * Math.min(1, dt * 11);
    if (a.g.cape) a.g.cape.rotation.x = .12 + a.v * .5 + Math.sin(a.t * .8) * .06;
  };
  const okPos = Array.isArray(saved.hero) && saved.hero.every(Number.isFinite) && W.free(...saved.hero);
  const hero = { g: person({ body: '#3565a8', hero: true, legs: '#5d6672', scale: 1.6 }), x: okPos ? saved.hero[0] : 0, z: okPos ? saved.hero[1] : 27, dir: 0, speed: 6.5, path: [] };
  const spots = [[0, 27], [4.5, 22], [-4.5, 21], [0, 9], [0, -10], [2, -27], [-4, -24], [25, 20.6], [34, 20], [-24, 19.8], [-36, 20.5], [36, 32], [-22, 34], [3, 46], [0, 56], [0, 68], [-30, -13.5], [14, 12.3], [47, 22]].filter((p) => W.free(...p));
  const looks = ['#a8453a', '#5b7f45', '#c98b2f', '#7a5a8c', '#3f7f86', '#c46a8a', '#8a6a45', '#e0d2b4'];
  const folk = Array.from({ length: 16 }, (_, i) => { const p = spots[i % spots.length], child = i % 5 === 4; return { g: person({ body: looks[i % 8], skin: pick(['#e8b48c', '#c98d62', '#8a5a3c', '#f0c6a4']), hair: pick(['#3a2618', '#8a4a22', '#d9a94a', '#8f8a84']), hat: i % 3 === 0 && pick(['#d9b45c', '#6b4428', '#4c6396']), scale: child ? .95 : 1.35 }), x: p[0], z: p[1], dir: rnd(0, 6), speed: child ? 3.2 : rnd(1.6, 2.4), path: [], wait: rnd(0, 6) }; });
  for (const s of [1, -1]) { const g = person({ body: '#3565a8', hero: true, legs: '#5d6672', scale: 1.15 }); g.position.set(s * 2.6, groundY(s * 2.6, -16.9), -16.9); }
  // anneau jaune : on repère le héros d'en haut
  const spot = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); spot.position.y = .08; hero.g.add(spot);
  // moutons et poules
  const beasts = []; const P = W.PASTURE;
  for (let i = 0; i < 17; i++) { const hen = i > 8, k = new Kit();
    if (hen) { k.ball('#fbf3e2', .22, 0, .3, 0, .9); k.ball('#fbf3e2', .13, 0, .55, .18); k.box('#e2503f', .05, .12, .14, 0, .64, .18); k.box('#f0a030', .06, .05, .12, 0, .52, .33); k.box('#e8dcc4', .06, .25, .16, 0, .32, -.24, { x: -.5 }); }
    else { for (const [x, y, z, r] of [[0, .72, 0, .48], [0, .75, .35, .38], [0, .75, -.35, .4], [.2, .85, .1, .3], [-.2, .85, -.1, .3]]) k.ball('#fbf7ec', r, x, y, z, .9); k.ball('#4a4038', .22, 0, .85, .78, 1.1); for (const s of [1, -1]) { k.box('#4a4038', .2, .06, .1, s * .22, .92, .7); for (const z of [.3, -.35]) k.box('#4a4038', .11, .45, .11, s * .2, 0, z); } }
    const m = k.mesh(mats.paint), hx = hen ? -39 : P.x, hz = hen ? 26 : P.z, rx = hen ? 2.2 : P.w / 2 - 1.6, rz = hen ? 2.5 : P.d / 2 - 1.6; scene.add(m);
    beasts.push({ g: m, hx, hz, rx, rz, x: hx + rnd(-rx, rx), z: hz + rnd(-rz, rz), dir: rnd(0, 6), speed: hen ? 1.5 : .8, path: [], wait: rnd(0, 5) }); }
  // oiseaux
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .22, 0, 0, -.22, 1.1, 0, -.1], 3)); wing.computeVertexNormals();
  const bm = new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const birds = Array.from({ length: 7 }, (_, i) => { const g = new THREE.Group(), a = new THREE.Mesh(wing, bm), b = new THREE.Mesh(wing, bm); b.scale.x = -1; g.add(a, b); g.o = { r: rnd(20, 50), y: rnd(17, 23), s: rnd(.1, .17), p: i * .9, x: rnd(-10, 10), z: rnd(-10, 20) }; scene.add(g); return { g, a, b }; });
  // fumée
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.5, 1), new THREE.MeshStandardMaterial({ color: '#f4f1ec', transparent: true, opacity: .55, depthWrite: false }), world.smoke.length * 5); puffs.frustumCulled = false; scene.add(puffs);
  const o3 = new THREE.Object3D();
  // repère de destination
  const mark = new THREE.Mesh(new THREE.RingGeometry(.5, .72, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, depthWrite: false })); mark.visible = false; scene.add(mark);

  // ---- caméra ----
  const wide = { x: 0, z: 3, pitch: 1.32 }, cam = { x: wide.x, z: wide.z, yaw: 0, pitch: wide.pitch, dist: 0 }, goal = { ...cam }; let mode = 'wide';
  const wideDist = () => { const a = camera.aspect; return Math.max(365, 295 / a); };
  const closeDist = () => camera.aspect < 1 ? 105 : 88;
  const clampCam = () => { goal.dist = Math.min(760, Math.max(30, goal.dist)); goal.pitch = Math.min(1.55, Math.max(.6, goal.pitch)); goal.x = Math.min(76, Math.max(-76, goal.x)); goal.z = Math.min(76, Math.max(-70, goal.z)); };
  function setMode(m) { mode = m; if (m === 'wide') Object.assign(goal, wide, { dist: wideDist() }); if (m === 'hero') { goal.dist = closeDist(); goal.pitch = 1.25; } $('view').textContent = m === 'hero' ? 'Vue d’ensemble' : 'Suivre le héros'; }
  function follow() { if (mode === 'wide') setMode('hero'); else if (mode === 'free') { mode = 'hero'; $('view').textContent = 'Vue d’ensemble'; } }
  const resize = () => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (mode === 'wide') { goal.dist = wideDist(); if (!cam.dist) cam.dist = goal.dist; } };
  addEventListener('resize', resize); resize();
  setMode(saved.mode === 'hero' ? 'hero' : 'wide');

  // ---- commandes ----
  const el = $('scene'), ptr = new Map(), ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let moved = 0, multi = false;
  const pan = (dx, dy) => { mode = 'free'; $('view').textContent = 'Suivre le héros'; const k = cam.dist * .353 / innerHeight, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), px = -dx * k, pz = -dy * k / Math.sin(cam.pitch); goal.x += px * c + pz * s; goal.z += -px * s + pz * c; clampCam(); };
  const goTo = (x, z) => { hero.path = W.findPath(hero.x, hero.z, x, z); const e = hero.path.at(-1); if (e) { mark.position.set(e[0], groundY(...e) + .12, e[1]); mark.visible = true; } follow(); $('tip').hidden = true; };
  el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch {} if (!ptr.size) { moved = 0; multi = false; } ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size > 1) multi = true; });
  el.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (ptr.size === 1) { moved += Math.hypot(dx, dy); if (moved > 7) { if (e.buttons & 2 || e.shiftKey) { goal.yaw -= dx * .006; goal.pitch += dy * .005; clampCam(); } else if (!multi) pan(dx, dy); } }
    else { const o = [...ptr].find(([i]) => i !== e.pointerId)[1], a = [p.x - o.x, p.y - o.y], b = [e.clientX - o.x, e.clientY - o.y]; goal.dist *= Math.hypot(...a) / Math.max(20, Math.hypot(...b)); let r = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]); goal.yaw += Math.atan2(Math.sin(r), Math.cos(r)); clampCam(); if (mode === 'wide') mode = 'free'; }
    p.x = e.clientX; p.y = e.clientY;
  });
  const up = (e) => { if (!ptr.delete(e.pointerId) || e.type !== 'pointerup' || multi || moved > 7 || e.button === 2) return; v2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(v2, camera); const h = ray.intersectObject(terrain)[0]; if (h) goTo(h.point.x, h.point.z); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('wheel', (e) => { e.preventDefault(); goal.dist *= Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0025); clampCam(); if (mode === 'wide') mode = 'free'; }, { passive: false });
  const keys = new Set(), DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (DIR[e.code]) { keys.add(e.code); e.preventDefault(); } if (e.code === 'KeyQ') goal.yaw -= .4; if (e.code === 'KeyE') goal.yaw += .4; });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  $('view').onclick = () => setMode(mode === 'hero' ? 'wide' : 'hero');
  $('turn').onclick = () => { goal.yaw += Math.PI / 4; };
  $('in').onclick = () => { goal.dist *= .75; clampCam(); if (mode === 'wide') mode = 'free'; }; $('out').onclick = () => { goal.dist *= 1.33; clampCam(); if (mode === 'wide') mode = 'free'; };
  let night = saved.night ? 1 : 0, nightGoal = night;
  const label = () => { $('night').textContent = nightGoal ? 'Jour' : 'Nuit'; }; label();
  $('night').onclick = () => { nightGoal = 1 - nightGoal; label(); };

  // ---- mini-carte ----
  const map = $('map'), mc = map.getContext('2d'), back = document.createElement('canvas'); back.width = back.height = 264; map.width = map.height = 264;
  { const c = back.getContext('2d'), R = 72, u = 264 / (2 * R), off = (1 - R / W.S) / 2 * ground.width; c.imageSmoothingQuality = 'high'; c.drawImage(ground, off, off, ground.width - 2 * off, ground.width - 2 * off, 0, 0, 264, 264); const im = c.getImageData(0, 0, 264, 264);
    for (let j = 0; j < 264; j++) for (let i = 0; i < 264; i++) { const h = W.height(i / u - R, j / u - R); if (h < W.WATER) { const o = (j * 264 + i) * 4; im.data.set([48, 132, 168], o); } } c.putImageData(im, 0, 0);
    c.setTransform(u, 0, 0, u, 132, 132); const b = (x, z, w, d, ry, f) => { c.save(); c.translate(x, z); c.rotate(-ry); c.fillStyle = f; c.fillRect(-w / 2, -d / 2, w, d); c.restore(); };
    b(0, 0, 4.5, 11, 0, '#d8cfc0'); for (const h of W.HOUSES) b(h.x, h.z, h.w + 1, h.d + 1, h.ry, '#b3432c'); b(W.CHURCH.x, W.CHURCH.z, 7, 12, 0, '#59657c'); b(W.MILL.x, W.MILL.z, 6, 5, 0, '#8a5d3b'); b(W.BARN.x, W.BARN.z, 7, 6, W.BARN.ry, '#8a3026'); b(W.WINDMILL.x, W.WINDMILL.z, 5, 5, .7, '#f3e9d6'); b(0, 65, 3, 15, 0, '#a8743f');
    c.strokeStyle = '#5b5a62'; c.lineWidth = 2.4; c.strokeRect(-14, -48, 28, 28); b(0, -39, 13, 10, 0, '#3565a8'); for (const x of [-14, 14]) for (const z of [-48, -20]) b(x, z, 5, 5, 0, '#3565a8'); }
  map.addEventListener('click', (e) => { const r = map.getBoundingClientRect(); goTo(((e.clientX - r.left) / r.width - .5) * 144, ((e.clientY - r.top) / r.height - .5) * 144); });
  const drawMap = () => { mc.drawImage(back, 0, 0); const u = 264 / 144, q = (x) => 132 + x * u; mc.fillStyle = '#fff7dc'; for (const f of folk) { mc.beginPath(); mc.arc(q(f.x), q(f.z), 2.6, 0, 7); mc.fill(); } mc.save(); mc.translate(q(hero.x), q(hero.z)); mc.rotate(Math.PI - hero.g.rotation.y); mc.fillStyle = '#ffd23f'; mc.strokeStyle = '#2b2340'; mc.lineWidth = 2.5; mc.beginPath(); mc.moveTo(0, -11); mc.lineTo(8, 8); mc.lineTo(0, 4); mc.lineTo(-8, 8); mc.closePath(); mc.fill(); mc.stroke(); mc.restore(); };

  // ---- boucle ----
  const day = { bg: '#7fb550', sun: '#ffedcc', sky: '#d6e9ff', gr: '#90945e' }, dark = { bg: '#0a1a38', sun: '#8fb0ff', sky: '#5570b8', gr: '#1f2740' }, A = new THREE.Color(), mixc = (t, k) => t.set(day[k]).lerp(A.set(dark[k]), night);
  let last = performance.now(), T = 0, place = '', tick = 0;
  const setPlace = () => { const p = W.PLACES.find((p) => Math.hypot(hero.x - p.x, hero.z - p.z) < p.r), n = mode === 'wide' ? 'Village de Valbourg' : p ? p.n : 'Forêt de Valbourg'; if (n !== place) { place = n; $('place').textContent = n; } };
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt; const mt = calm ? 0 : T;
    // héros
    let ix = 0, iz = 0; for (const k of keys) { ix += DIR[k][0]; iz += DIR[k][1]; }
    let v;
    if (ix || iz) { follow(); $('tip').hidden = true; hero.path = []; mark.visible = false; const l = Math.hypot(ix, iz), c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), dx = (ix * c + iz * s) / l, dz = (-ix * s + iz * c) / l, st = hero.speed * dt; if (W.free(hero.x + dx * st, hero.z)) hero.x += dx * st; if (W.free(hero.x, hero.z + dz * st)) hero.z += dz * st; hero.dir = Math.atan2(dx, dz); v = 1; }
    else v = move(hero, dt);
    pose(hero, v, dt); if (!hero.path.length) mark.visible = false; mark.scale.setScalar(1 + .15 * Math.sin(T * 6));
    for (const f of folk) { let w = move(f, dt); if (!w && (f.wait -= dt) < 0) { const p = pick(spots); f.path = W.findPath(f.x, f.z, p[0] + rnd(-1, 1), p[1] + rnd(-1, 1)); f.wait = rnd(2, 8); } pose(f, w, dt); }
    for (const b of beasts) { const w = move(b, dt); if (!w && (b.wait -= dt) < 0) { b.path = [[b.hx + rnd(-b.rx, b.rx), b.hz + rnd(-b.rz, b.rz)]]; b.wait = rnd(2, 7); } pose(b, w, dt); }
    // décor animé
    for (const [m, s] of world.spin) m.rotation.z = -mt * s;
    water.material.uniforms.time.value = mt; water.material.uniforms.light.value = 1 - night;
    const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 3.2 - mt * 5) * .16 * x); } p.needsUpdate = true; fg.computeVertexNormals();
    world.boats.forEach((b, i) => { b.position.y = W.WATER + Math.sin(mt * 1.3 + i) * .06; b.rotation.z = Math.sin(mt + i * 2) * .05; });
    birds.forEach(({ g, a, b }) => { const o = g.o, t = mt * o.s + o.p; g.position.set(o.x + Math.cos(t) * o.r, o.y, o.z + Math.sin(t) * o.r); g.rotation.y = -t; const f = Math.sin(mt * 7 + o.p) * .5; a.rotation.z = f; b.rotation.z = -f; });
    world.smoke.forEach((s, i) => { for (let j = 0; j < 5; j++) { const t = (mt * .16 + j / 5 + i * .37) % 1; o3.position.set(s.x + t * t * 2.2, s.y + t * 4, s.z + Math.sin(t * 5 + i) * .25); o3.scale.setScalar(Math.sin(Math.min(1, t * 1.15) * Math.PI) * (.35 + t * .95) + .001); o3.updateMatrix(); puffs.setMatrixAt(i * 5 + j, o3.matrix); } }); puffs.instanceMatrix.needsUpdate = true;
    // jour / nuit
    night += (nightGoal - night) * Math.min(1, dt * 2.2);
    mixc(scene.background, 'bg'); mixc(sun.color, 'sun'); mixc(hemi.color, 'sky'); mixc(hemi.groundColor, 'gr'); sun.intensity = lerp(3.3, .75, night); hemi.intensity = lerp(1.35, .85, night);
    mats.glow.emissiveIntensity = night * 2.2; halo.opacity = night; for (const l of bulbs) l.intensity = l.userData.p * night;
    sun.position.set(-100, 180, 83);
    // caméra
    if (mode === 'hero') { goal.x = hero.x; goal.z = hero.z; }
    const e = calm ? 1 : 1 - Math.exp(-dt * 5); for (const k in cam) cam[k] += (goal[k] - cam[k]) * e;
    const ty = Math.max(0, groundY(cam.x, cam.z)) * (mode === 'wide' ? 0 : 1); frame.ty = lerp(frame.ty ?? ty, ty, e);
    const ch = Math.cos(cam.pitch) * cam.dist; camera.position.set(cam.x + Math.sin(cam.yaw) * ch, frame.ty + Math.sin(cam.pitch) * cam.dist, cam.z + Math.cos(cam.yaw) * ch); camera.lookAt(cam.x, frame.ty, cam.z);
    if (tick++ % 6 === 0) { drawMap(); setPlace(); }
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  window.claude?.hot?.snapshot(() => ({ hero: [hero.x, hero.z], night: nightGoal, mode }));
  requestAnimationFrame((t) => { last = t; frame(t); $('load').remove(); });
}
const boot = (d) => setTimeout(() => { try { start(d || {}); } catch (e) { console.error(e); $('load').textContent = 'La 3D n’a pas pu démarrer : ce navigateur ne semble pas prendre en charge WebGL.'; } }, 30);
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
