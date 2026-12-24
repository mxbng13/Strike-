// Village de Valbourg : caméra vue du dessus, héros, habitants, jour et nuit.
import * as THREE from 'three';
import * as W from './world.js';
import { Kit } from './kit.js';
import { buildWorld } from './build.js';
import { makeTerrain, makeWater, blur } from './ground.js';
import { loadTextures, makeMaterials, skyEnv } from './tex.js';
import { natureMaterials } from './nature.js';
import { makePerson, animate, sit } from './people.js';
import { LOOKS } from './looks.js';
const { rnd, pick, groundY, lerp } = W, $ = (i) => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function start(saved, T) {
  const renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 5, 900);
  scene.background = new THREE.Color();
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#cfe6ff', '#8a8f5a', 1.5);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  Object.assign(sun.shadow.camera, { left: -125, right: 125, top: 100, bottom: -100, near: 40, far: 420 }); scene.add(sun, sun.target, hemi);
  scene.environment = skyEnv(renderer);
  const mats = makeMaterials(T); natureMaterials(mats);
  const water = makeWater(), world = buildWorld(scene, mats); W.bakeGrid();
  const [terrain, outskirts] = makeTerrain(T); scene.add(terrain, outskirts, water);

  // ---- lumières de nuit ----
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; { const c = gc.getContext('2d'), r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,200,110,.9)'); r.addColorStop(.3, 'rgba(255,170,70,.35)'); r.addColorStop(1, 'rgba(255,150,50,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }
  const halo = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const halos = new THREE.Group(); for (const p of world.lamps) { const s = new THREE.Sprite(halo); s.position.set(...p); s.scale.setScalar(3.6); halos.add(s); } scene.add(halos);
  const bulbs = [[0, 4, 22, 60], [0, 9.5, -25, 60], [24, 4, 22, 40], [-24, 4, 22, 40], [0, 4, 46, 40], [0, 3.5, 5, 30]].map(([x, y, z, p]) => { const l = new THREE.PointLight('#ffa850', 0, 24, 1.6); l.position.set(x, y, z); l.userData.p = p; scene.add(l); return l; });

  // ---- drapeaux ----
  const fg = new THREE.PlaneGeometry(1.9, 1, 8, 1).translate(.95, 0, 0), flagMat = new THREE.MeshStandardMaterial({ color: '#d8453b', side: THREE.DoubleSide });
  for (const [x, y, z] of world.flags) { const k = new Kit(); k.box('#6b4428', .1, 2.2, .1); const m = k.mesh(mats.paint); m.position.set(x, y, z); const f = new THREE.Mesh(fg, flagMat); f.position.y = 1.65; f.castShadow = true; m.add(f); scene.add(m); }

  // ---- personnages ----
  const person = (o) => { const g = makePerson(o); scene.add(g); return g; };
  const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const move = (a, dt) => {                       // avance le long de son chemin, en accélérant et en freinant en douceur
    const n = a.path[0]; let want = 0;
    if (n) { const dx = n[0] - a.x, dz = n[1] - a.z, d = Math.hypot(dx, dz), last = a.path.length === 1; a.dir = Math.atan2(dx, dz);
      want = a.speed * (last ? Math.min(1, .25 + d / (a.speed * .35)) : 1) * (Math.abs(turn(a.face ?? a.dir, a.dir)) > 1.4 ? .35 : 1);
      a.vel = lerp(a.vel || 0, want, 1 - Math.exp(-dt * 9)); const s = a.vel * dt; if (d <= Math.max(s, .06)) { a.x = n[0]; a.z = n[1]; a.path.shift(); } else { a.x += dx / d * s; a.z += dz / d * s; } }
    else a.vel = (a.vel || 0) * Math.exp(-dt * 12);
    return a.vel;
  };
  const pose = (a, v, dt) => {
    a.face ??= a.dir; a.face += turn(a.face, a.dir) * (1 - Math.exp(-dt * 10)); a.g.rotation.y = a.face;
    a.gy = lerp(a.gy ?? groundY(a.x, a.z), groundY(a.x, a.z), 1 - Math.exp(-dt * 18));
    if (a.g.bone) { const sc = a.g.scale.y, sp = v / sc, run = Math.min(1, Math.max(0, (sp - 2.2) / 1.6)); a.run = lerp(a.run || 0, run, 1 - Math.exp(-dt * 8)); a.ph = (a.ph || 0) + sp * dt * 6.283 / lerp(1.45, 2.5, a.run); a.k = lerp(a.k || 0, Math.min(1, sp / .8), 1 - Math.exp(-dt * 12)); a.g.position.set(a.x, a.gy, a.z); if (a.far) return; animate(a.g, a.k, a.run, a.ph, T0); }
    else { a.t = (a.t || 0) + dt * v * 3; a.g.position.set(a.x, a.gy + Math.abs(Math.sin(a.t)) * .07 * Math.min(1, v), a.z); }
  };
  const okPos = Array.isArray(saved.hero) && saved.hero.every(Number.isFinite) && W.free(...saved.hero);
  const hero = { g: person(LOOKS[0]), x: okPos ? saved.hero[0] : 0, z: okPos ? saved.hero[1] : 27, dir: 0, speed: 6.5, path: [] };
  const spots = [[0, 27], [4.5, 22], [-4.5, 21], [0, 9], [0, -10], [2, -27], [-4, -24], [25, 20.6], [34, 20], [-24, 19.8], [-36, 20.5], [36, 32], [-22, 34], [3, 46], [0, 56], [0, 68], [-30, -13.5], [14, 12.3], [47, 22]].filter((p) => W.free(...p));
  const folk = Array.from({ length: 16 }, (_, i) => { const p = spots[(i + 1) % spots.length], child = i % 5 === 4, o = LOOKS[3 + i % (LOOKS.length - 3)]; return { g: person({ ...o, child, ...(child ? { beard: false, fat: 0, basket: false } : {}), scale: child ? .85 : o.role === 'dame' ? 1.2 : 1.27 }), x: p[0], z: p[1], dir: rnd(0, 6), speed: child ? 2.6 : rnd(1.3, 1.8), path: [], wait: rnd(0, 6) }; });
  const guards = [1, -1].map((s) => { const g = person(LOOKS[1]); g.position.set(s * 2.75, groundY(s * 2.75, -16.4), -16.4); return g; });
  // anneau jaune : on repère le héros d'en haut
  const spot = new THREE.Mesh(new THREE.RingGeometry(.52, .62, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); spot.position.y = .08; hero.g.add(spot);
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
  const pc = document.createElement('canvas'); pc.width = pc.height = 64; { const c = pc.getContext('2d'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 17, x = 32 + Math.cos(a) * r, y = 32 + Math.sin(a) * r, f = c.createRadialGradient(x, y, 0, x, y, 14); f.addColorStop(0, 'rgba(236,232,226,.16)'); f.addColorStop(1, 'rgba(236,232,226,0)'); c.fillStyle = f; c.fillRect(0, 0, 64, 64); } }
  const pt = new THREE.CanvasTexture(pc), NP = world.smoke.length * 6, pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3), pa = new Float32Array(NP * 2);
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('q', new THREE.BufferAttribute(pa, 2));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: pt }, h: { value: 700 }, light: { value: 1 } }, vertexShader: 'attribute vec2 q; varying float a; uniform float h; void main(){ a = q.y; vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_PointSize = q.x*projectionMatrix[1][1]*h*.5/-p.z; }', fragmentShader: 'uniform sampler2D map; uniform float light; varying float a; void main(){ vec4 c = texture2D(map,gl_PointCoord); gl_FragColor = vec4(c.rgb*light, c.a*a); }' });
  const puffs = new THREE.Points(pg, pm); puffs.frustumCulled = false; scene.add(puffs);
  // repère de destination
  const mark = new THREE.Mesh(new THREE.RingGeometry(.5, .72, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, depthWrite: false })); mark.visible = false; scene.add(mark);

  // ---- caméra ----
  const wide = { x: 0, z: 3, pitch: 1.32 }, cam = { x: wide.x, z: wide.z, yaw: 0, pitch: wide.pitch, dist: 0 }, goal = { ...cam }; let mode = 'wide';
  const wideDist = () => { const a = camera.aspect; return Math.max(365, 295 / a); };
  const closeDist = () => camera.aspect < 1 ? 66 : 56;
  const clampCam = () => { goal.dist = Math.min(760, Math.max(30, goal.dist)); goal.pitch = Math.min(1.55, Math.max(.6, goal.pitch)); goal.x = Math.min(76, Math.max(-76, goal.x)); goal.z = Math.min(76, Math.max(-70, goal.z)); };
  function setMode(m) { mode = m; if (m === 'wide') Object.assign(goal, wide, { dist: wideDist() }); if (m === 'hero') { goal.dist = closeDist(); goal.pitch = 1.02; } $('view').ariaLabel = m === 'hero' ? 'Vue d’ensemble' : 'Suivre le héros'; }
  function follow() { if (mode === 'wide') setMode('hero'); else if (mode === 'free') { mode = 'hero'; $('view').ariaLabel = 'Vue d’ensemble'; } }
  let quality = 1;      // la finesse de l'image s'adapte à l'appareil
  const resize = () => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.75 : 2) * quality); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (mode === 'wide') { goal.dist = wideDist(); if (!cam.dist) cam.dist = goal.dist; } };
  // on baisse la finesse par paliers tant que ça accélère vraiment (un téléphone bridé à 30 images/s garde sa netteté)
  const times = []; let stop = false, before = 0;
  function tune(s) { if (stop || document.hidden || s > .5) return; times.push(s); if (times.length < 50) return; const m = times.sort((a, b) => a - b)[25]; times.length = 0;
    if (before && m > before * .93) { quality /= .82; stop = true; resize(); return; } before = 0; if (m > 1 / 50 && quality > .45) { before = m; quality *= .82; resize(); } }
  addEventListener('resize', resize); resize();
  setMode(saved.mode === 'hero' ? 'hero' : 'wide');

  // ---- commandes ----
  const el = $('scene'), ptr = new Map(), ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let moved = 0, multi = false;
  const pan = (dx, dy) => { mode = 'free'; $('view').ariaLabel = 'Suivre le héros'; const k = cam.dist * .353 / innerHeight, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), px = -dx * k, pz = -dy * k / Math.sin(cam.pitch); goal.x += px * c + pz * s; goal.z += -px * s + pz * c; clampCam(); };
  const goTo = (x, z) => { hero.path = W.findPath(hero.x, hero.z, x, z); const e = hero.path.at(-1); if (e) { mark.position.set(e[0], groundY(...e) + .12, e[1]); mark.visible = true; } follow(); };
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
  const label = () => { $('night').ariaLabel = nightGoal ? 'Jour' : 'Nuit'; $('night').classList.toggle('on', !!nightGoal); }; label();
  $('night').onclick = () => { nightGoal = 1 - nightGoal; label(); };

  // ---- boucle ----
  const day = { bg: '#5d6f38', sun: '#ffe8c4', sky: '#cfe2ff', gr: '#6f6a48' }, dark = { bg: '#0a1a38', sun: '#8fb0ff', sky: '#5570b8', gr: '#1f2740' }, A = new THREE.Color(), mixc = (t, k) => t.set(day[k]).lerp(A.set(dark[k]), night);
  let last = performance.now(), T0 = 0;
  function update(dt) {
    T0 += dt; const mt = calm ? 0 : T0;
    // héros
    let ix = 0, iz = 0; for (const k of keys) { ix += DIR[k][0]; iz += DIR[k][1]; }
    let v;
    if (ix || iz) { follow(); hero.path = []; mark.visible = false; const l = Math.hypot(ix, iz), c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), dx = (ix * c + iz * s) / l, dz = (-ix * s + iz * c) / l, st = (hero.vel || 0) * dt + .001; if (W.free(hero.x + dx * st, hero.z)) hero.x += dx * st; if (W.free(hero.x, hero.z + dz * st)) hero.z += dz * st; hero.dir = Math.atan2(dx, dz); v = hero.vel = lerp(hero.vel || 0, hero.speed, 1 - Math.exp(-dt * 9)); }
    else v = move(hero, dt);
    pose(hero, v, dt); if (!hero.path.length) mark.visible = false; mark.scale.setScalar(1 + .15 * Math.sin(T0 * 6));
    let busy = false; guards.forEach((g) => animate(g, 0, 0, 0, T0));
    for (const f of folk) { let w = move(f, dt); if (w < .05 && (f.wait -= dt) < 0 && !busy) { busy = true; const p = pick(spots); f.path = W.findPath(f.x, f.z, p[0] + rnd(-1, 1), p[1] + rnd(-1, 1)); f.wait = rnd(2, 8); } 
      for (const o of [hero, ...folk]) if (o !== f) { const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz); if (d < 1.05 && d > .01) { const k = (1.05 - d) * Math.min(1, dt * 5) / d, x = f.x + dx * k - dz * k * .4, z = f.z + dz * k + dx * k * .4; if (W.free(x, z)) { f.x = x; f.z = z; } } }   // on s'évite
      pose(f, w, dt); }
    for (const b of beasts) { const w = move(b, dt); if (w < .05 && (b.wait -= dt) < 0) { b.path = [[b.hx + rnd(-b.rx, b.rx), b.hz + rnd(-b.rz, b.rz)]]; b.wait = rnd(2, 7); } pose(b, w, dt); }
    // décor animé
    for (const [m, s] of world.spin) m.rotation.z = -mt * s;
    water.material.uniforms.time.value = mt; water.material.uniforms.light.value = 1 - night;
    const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 3.2 - mt * 5) * .16 * x); } p.needsUpdate = true; fg.computeVertexNormals();
    world.boats.forEach((b, i) => { b.position.y = W.WATER + Math.sin(mt * 1.3 + i) * .06; b.rotation.z = Math.sin(mt + i * 2) * .05; });
    birds.forEach(({ g, a, b }) => { const o = g.o, t = mt * o.s + o.p; g.position.set(o.x + Math.cos(t) * o.r, o.y, o.z + Math.sin(t) * o.r); g.rotation.y = -t; const f = Math.sin(mt * 7 + o.p) * .5; a.rotation.z = f; b.rotation.z = -f; });
    world.smoke.forEach((s, i) => { for (let j = 0; j < 6; j++) { const t = (mt * .13 + j / 6 + i * .37) % 1, k = i * 6 + j; pp[k * 3] = s.x + t * t * 2.6; pp[k * 3 + 1] = s.y + t * 4.6; pp[k * 3 + 2] = s.z + Math.sin(t * 5 + i) * .25; pa[k * 2] = .7 + t * 2.3; pa[k * 2 + 1] = Math.sin(Math.sqrt(t) * Math.PI) * .8; } }); pg.attributes.position.needsUpdate = pg.attributes.q.needsUpdate = true; pm.uniforms.h.value = renderer.domElement.height; pm.uniforms.light.value = lerp(1, .28, night);
    // jour / nuit
    night += (nightGoal - night) * Math.min(1, dt * 2.2);
    mixc(scene.background, 'bg'); mixc(sun.color, 'sun'); mixc(hemi.color, 'sky'); mixc(hemi.groundColor, 'gr'); sun.intensity = lerp(3.7, .75, night); hemi.intensity = lerp(.55, .6, night); scene.environmentIntensity = lerp(.6, .1, night);
    mats.glow.emissiveIntensity = night * 2.2; halo.opacity = night; halos.visible = night > .01; for (const l of bulbs) { l.visible = night > .01; l.intensity = l.userData.p * night; }
    sun.position.set(-100, 180, 83);
  }
  function frame(now) {
    const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; update(dt);
    // caméra
    if (mode === 'hero') { goal.x = hero.x; goal.z = hero.z; }
    const e = calm ? 1 : 1 - Math.exp(-dt * 5); for (const k in cam) cam[k] += (goal[k] - cam[k]) * e;
    const ty = Math.max(0, groundY(cam.x, cam.z)) * (mode === 'wide' ? 0 : 1); frame.ty = lerp(frame.ty ?? ty, ty, e);
    const ch = Math.cos(cam.pitch) * cam.dist; camera.position.set(cam.x + Math.sin(cam.yaw) * ch, frame.ty + Math.sin(cam.pitch) * cam.dist, cam.z + Math.cos(cam.yaw) * ch); camera.lookAt(cam.x, frame.ty, cam.z);
    const near = cam.dist < 190 ? 1 : 0; if (near !== frame.near) { frame.near = near; for (const o of world.small) o.visible = !!near; }
    for (const a of folk) a.far = cam.dist > 260 && (frame.n = (frame.n || 0) + 1) % 3 > 0;
    for (const b of birds) b.g.visible = cam.dist > 110;      // de près, un oiseau cacherait la vue
    castBlobs(); tune(raw);
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  // tournage d'une vidéo (tools/village-video) : le film pilote le temps et la caméra
  if (window.FILM) { $('load').remove(); window.FILM({ scene, camera, renderer, world, mats, person, animate, sit, hero, guards, folk, spot, flagMat, update, setNight: (n) => { night = nightGoal = n; } }); return; }
  // Fluidité : les ombres du décor sont calculées une seule fois ; celles des personnages sont des taches allongées dans l'axe du soleil.
  const actors = [hero, ...folk, ...guards.map((g) => ({ g })), ...beasts]; for (const a of actors) a.g.traverse((o) => { o.castShadow = false; });
  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 128; { const c = sc.getContext('2d'); c.fillStyle = '#000'; c.beginPath(); c.ellipse(32, 72, 13, 40, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(32, 24, 8, 10, 0, 0, 7); c.fill(); blur(sc, 4); }
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), actors.length); blobs.frustumCulled = false; scene.add(blobs);
  const SX = .77, SZ = -.64, sq = new THREE.Quaternion(), sv = new THREE.Vector3(), ss = new THREE.Vector3(), sm4 = new THREE.Matrix4(), bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3();
  const castBlobs = () => { actors.forEach((a, i) => { const p = a.g.position, k = a.g.scale.y, h = a.g.bone ? 1.8 * k : .9, L = h * .74, w = (a.g.bone ? .95 * k : 1.1), x = p.x + SX * L * .42, z = p.z + SZ * L * .42, e = .5; const gy = groundY(p.x, p.z), dy = (groundY(p.x + SX * e, p.z + SZ * e) - groundY(p.x - SX * e, p.z - SZ * e)) / (2 * e); bz.set(-SX, -dy, -SZ).multiplyScalar(L * 1.25); bx.set(-SZ, 0, SX).multiplyScalar(w); by.set(0, 1, 0); sm4.makeBasis(bx, by, bz).setPosition(x, gy + dy * L * .42 + .05, z); blobs.setMatrixAt(i, sm4); }); blobs.instanceMatrix.needsUpdate = true; blobs.material.opacity = lerp(.5, .16, night); };
  sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
  // la version de nuit des matières est préparée d'avance : pas d'accroc au premier clic sur la lune
  setTimeout(() => { bulbs.forEach((l) => { l.visible = true; }); renderer.compileAsync?.(scene, camera).catch(() => {}); bulbs.forEach((l) => { l.visible = night > .01; }); }, 1500);
  window.claude?.hot?.snapshot(() => ({ hero: [hero.x, hero.z], night: nightGoal, mode }));
  requestAnimationFrame((t) => { last = t; frame(t); $('load').remove(); });
}
const fail = (e) => { console.error(e); $('load').textContent = 'La 3D n’a pas pu démarrer : ce navigateur ne semble pas prendre en charge WebGL.'; };
const tex = loadTextures(), boot = (d) => tex.then((T) => start(d || {}, T)).catch(fail);
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
