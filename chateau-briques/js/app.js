// Navigation (orbite, visite à pied, vol), coupe, masquage, montage pas à pas, inventaire.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Builder, W, H, KIND as K } from './builder.js';
import { PAL, REFS, SH } from './parts.js';
import { bakeLight } from './light.js';
import { buildHall, steps, ownerGrid, stageOf, STAGES, SPOTS, ORIGIN, SIZE } from './hall.js';
import { CastleView, U, setLight, PY } from './viewer.js';
const $ = i => document.getElementById(i), el = (t, a = {}, ...c) => { const e = Object.assign(document.createElement(t), a); e.append(...c); return e; }, fr = n => n.toLocaleString('fr-FR');
const wait = () => new Promise(r => setTimeout(r)); const prog = (p, t) => { $('bar').style.width = p * 100 + '%'; $('ptxt').textContent = t; };

async function main() {
  const b = new Builder(); let k = 0;
  for (const s of buildHall(b)) { prog(.05 + .04 * k++, s); await wait(); }
  prog(.5, 'Classement des étapes'); await wait(); const { step, list } = steps(b), owner = ownerGrid(b);
  prog(.6, 'Propagation de la lumière'); await wait(); setLight(bakeLight(b));
  const R = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.localClippingEnabled = true; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NeutralToneMapping;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .15, 900), ctl = new OrbitControls(cam, R.domElement); ctl.enableDamping = true; ctl.maxDistance = 330; ctl.minDistance = 2; ctl.zoomToCursor = true;
  const cx = ORIGIN[0] + SIZE[0] / 2, cz = ORIGIN[1] + SIZE[1] / 2;
  const hemi = new T.HemisphereLight(0xffffff, 0x8a7a66, 1), sun = new T.DirectionalLight(0xffffff, 3); sun.position.set(cx - 95, 120, cz + 80); sun.target.position.set(cx, 25, cz); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 85, bottom: -70, near: 10, far: 330 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; S.add(hemi, sun, sun.target); R.shadowMap.autoUpdate = false;
  const table = new T.Mesh(new T.CircleGeometry(700, 48).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x2c8f98, roughness: .95 })); table.position.set(cx, -.05, cz); table.receiveShadow = true; S.add(table);
  const view = new CastleView(b, step, owner); S.add(view.group); for (const p of view.build()) { prog(.68 + p * .3, 'Moulage des pièces'); await wait(); }
  const redraw = () => { view.update(cam.position); R.shadowMap.needsUpdate = true; };
  const TIME = { jour: [0xa9dfe2, 0xffffff, 1.5, 0xfff0d8, 3.1, 1, .9, 0x2c8f98], soir: [0xf0a184, 0xffe0d0, 1.5, 0xffb07c, 2.6, .75, 1.35, 0x1d6f7c], nuit: [0x0c2c3d, 0x86aee0, .42, 0x9cc4ff, .5, .4, 1.6, 0x0c3f4d] };
  const setTime = t => { const v = TIME[t]; S.background = new T.Color(v[0]); S.fog = new T.Fog(v[0], 260, 680); hemi.color.setHex(v[1]); hemi.intensity = v[2]; sun.color.setHex(v[3]); sun.intensity = v[4]; U.uSky.value = v[5]; U.uLamp.value = v[6]; table.material.color.setHex(v[7]); };
  // --- vues
  let mode = 'orbite', fly = null; const keys = new Set(), pos = new T.Vector3(), look = { y: 0, p: 0 }; let vy = 0;
  const go = (p, t) => { fly = { a: cam.position.clone(), b: new T.Vector3(...p), c: ctl.target.clone(), d: new T.Vector3(...t), t: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0 }; };
  const HOME = [[cx - 112, 78, cz + 104], [cx - 2, 27, cz]];
  const press = (sel, v, at) => document.querySelectorAll(sel).forEach(x => x.setAttribute('aria-pressed', x.dataset[at] === v));
  const setMode = m => { const was = mode; mode = m; press('[data-mode]', m, 'mode'); ctl.enabled = m === 'orbite'; fly = null; $('hint').textContent = m === 'visite' ? 'Glisser pour regarder · ZQSD ou flèches pour marcher · Maj pour courir' : m === 'vol' ? 'Glisser pour regarder · ZQSD pour avancer · Espace et C pour monter et descendre' : 'Glisser pour tourner · molette pour zoomer · clic droit pour déplacer · clic sur une pièce pour l’identifier'; $('pad').hidden = m === 'orbite';
    cam.fov = m === 'visite' ? 72 : m === 'vol' ? 62 : 50; cam.updateProjectionMatrix();
    if (m === 'orbite' && was !== 'orbite') { const d = new T.Vector3(); cam.getWorldDirection(d); ctl.target.copy(cam.position).addScaledVector(d, 24); } };
  const spot = i => { const s = SPOTS[i]; setMode('visite'); pos.set(ORIGIN[0] + s[2] + .5, s[4] * PY, ORIGIN[1] + s[3] + .5); const [dx, dz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][s[5]]; look.y = Math.atan2(-dx, -dz); look.p = -.02; vy = 0; $('where').textContent = s[0]; $('desc').textContent = s[1]; document.querySelectorAll('#spots button').forEach((x, j) => x.setAttribute('aria-pressed', j === i)); };
  SPOTS.forEach((s, i) => $('spots').append(el('button', { textContent: s[0], onclick: () => spot(i) })));
  document.querySelectorAll('[data-mode]').forEach(x => x.onclick = () => { if (x.dataset.mode === 'visite') spot(1); else { setMode(x.dataset.mode); if (mode === 'vol') { const d = new T.Vector3(); cam.getWorldDirection(d); look.y = Math.atan2(-d.x, -d.z); look.p = Math.asin(d.y); } } });
  $('home').onclick = () => { setMode('orbite'); go(...HOME); $('where').textContent = 'La grande salle'; $('desc').textContent = 'Module 1 du château de Brumelance'; };
  $('dessus').onclick = () => { setMode('orbite'); $('h-roof').checked = true; view.hidden.roof = 1; redraw(); go([cx - 1, 112, cz + 42], [cx, 8, cz]); };
  document.querySelectorAll('[data-time]').forEach(x => x.onclick = () => { press('[data-time]', x.dataset.time, 'time'); setTime(x.dataset.time); });
  for (const h of ['roof', 'walls', 'side', 'up', 'furn', 'fig']) $('h-' + h).onchange = e => { view.hidden[h] = e.target.checked ? 1 : 0; redraw(); };
  // --- coupe
  const plane = new T.Plane(); const cut = () => { const a = $('cutaxis').value, v = $('cut').value / 100; $('cut').disabled = a === 'non'; if (a === 'non') return view.clip([]);
    if (a === 'x') plane.set(new T.Vector3(1, 0, 0), -(22 + v * 118)); if (a === 'z') plane.set(new T.Vector3(0, 0, -1), 122 - v * 84); if (a === 'y') plane.set(new T.Vector3(0, -1, 0), 66 - v * 64); if (!view.cut) view.clip([plane]); view.update(cam.position); };
  $('cutaxis').onchange = () => { cut(); const a = $('cutaxis').value; if (mode === 'orbite') a === 'x' ? go([cx - 128, 42, cz + 14], [cx, 26, cz]) : a === 'z' ? go([cx, 40, cz + 122], [cx, 26, cz]) : a === 'y' && go([cx - 40, 110, cz + 70], [cx, 10, cz]); }; $('cut').oninput = cut;
  // --- montage pas à pas
  const N = list.length, byStep = Array.from({ length: N }, () => new Map()), real = i => (b.ctx[i] & 7) !== K.FIG; const inv = new Map(); let total = 0, cost = 0;
  const hang = new Uint8Array(N); for (let i = 0; i < b.n; i++) if (real(i)) { const id = b.ref[i] + ':' + b.col[i], m = byStep[step[i]]; m.set(id, (m.get(id) || 0) + 1); inv.set(id, (inv.get(id) || 0) + 1); total++; cost += REFS[b.ref[i]].prix;
    if (b.y[i] && b.sh[i] !== SH.GLASS) { let ok = 0; for (let z = b.z[i]; z < b.z[i] + b.d[i] && !ok; z++) for (let x = b.x[i]; x < b.x[i] + b.w[i]; x++) { const j = owner[((b.y[i] - 1) * W + z) * W + x]; if (j >= 0 && step[j] <= step[i]) { ok = 1; break; } } if (!ok) hang[step[i]] = 1; } }
  const chips = (m, box) => { box.replaceChildren(...[...m].sort((a, c) => c[1] - a[1]).map(([id, n]) => { const [r, c] = id.split(':').map(Number), sw = el('i'); sw.style.background = '#' + PAL[c].hex.toString(16).padStart(6, '0'); return el('li', {}, sw, el('b', { textContent: n + ' ×' }), ` ${REFS[r].nom} `, el('small', { textContent: REFS[r].id })); })); };
  let cur = 0, play = 0; const setStep = n => { cur = Math.max(0, Math.min(N - 1, n)); U.uStep.value = view.stepMode ? cur : 1e5; U.uHi.value = view.stepMode ? 1 : 0; $('step').value = cur; const st = (list[cur] / 1000) | 0; $('stepname').textContent = `Étape ${cur + 1} sur ${N}`; $('stage').textContent = STAGES[st]; let q = 0; byStep[cur].forEach(v => q += v); $('stepinfo').textContent = `${fr(q)} pièces, à la hauteur ${list[cur] % 1000} plaques.` + (hang[cur] ? ' Certaines s’accrochent par le dessous : assemble-les à part, puis pose-les avec l’étape suivante.' : ''); chips(byStep[cur], $('steplist')); try { localStorage.brumelanceEtape = cur; } catch {} redraw(); };
  $('step').max = N - 1; $('step').oninput = e => setStep(+e.target.value); $('prev').onclick = () => setStep(cur - 1); $('next').onclick = () => setStep(cur + 1); $('play').onclick = () => { play = play ? 0 : 1; $('play').textContent = play ? 'Pause' : 'Lecture'; };
  STAGES.forEach((s, i) => $('stages').append(el('button', { textContent: s, onclick: () => setStep(list.findIndex(k => k >= i * 1000)) })));
  const tab = t => { press('[data-tab]', t, 'tab'); for (const p of ['visiter', 'monter', 'pieces']) $(p).hidden = p !== t; const on = t === 'monter'; if (on !== view.stepMode) { view.stepMode = on; play = 0; $('play').textContent = 'Lecture'; setStep(cur); } };
  document.querySelectorAll('[data-tab]').forEach(x => x.onclick = () => tab(x.dataset.tab));
  try { cur = +localStorage.brumelanceEtape || 0; } catch {}
  // --- inventaire : tout vient des pièces posées
  const types = new Set([...inv.keys()].map(k => k.split(':')[0])).size, W1 = (SIZE[0] + 24) * .8, D1 = (SIZE[1] + 30) * .8, top = Math.max(...b.y.map((y, i) => y + b.h[i])) * .32;
  const facts = [[fr(total), 'pièces à acheter', 'Compté'], [fr(types), 'formes différentes', 'Compté'], [fr(inv.size), 'lots forme + couleur', 'Compté'], [fr(b.figs), 'figurines', 'Compté'], [`${fr(Math.round(W1))} × ${fr(Math.round(D1))} cm`, `au sol, ${Math.round(top)} cm de haut`, 'Calculé'], [`${(W1 * D1 / 1e4).toFixed(2).replace('.', ',')} m²`, 'de socle, 2 niveaux', 'Calculé'], [`${fr(Math.round(cost / 50) * 50)} €`, 'de pièces, port exclu', 'Approximatif'], [`${fr(b.figs * 4)} €`, 'de figurines', 'Approximatif']];
  $('facts').append(...facts.map(f => el('li', {}, el('b', { textContent: f[0] }), el('span', { textContent: f[1] }), el('small', { textContent: f[2], className: f[2] === 'Approximatif' ? 'app' : '' })))); chips(inv, $('inv'));
  $('copy').onclick = async () => { const csv = 'reference;piece;couleur;quantite\n' + [...inv].sort((a, c) => c[1] - a[1]).map(([id, n]) => { const [r, c] = id.split(':'); return [REFS[r].id, REFS[r].nom, PAL[c].nom, n].join(';'); }).join('\n'); try { await navigator.clipboard.writeText(csv); $('copy').textContent = 'Liste copiée'; } catch { $('copy').textContent = 'Copie refusée par le navigateur'; } setTimeout(() => $('copy').textContent = 'Copier la liste (CSV)', 2500); };
  // --- identifier une pièce : lancer de rayon dans la grille
  const ray = new T.Raycaster(), pick = (x, y) => { const r = R.domElement.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), cam); const o = ray.ray.origin, d = ray.ray.direction; let last = -1;
    for (let t = 0; t < 420; t += .12) { const X = Math.floor(o.x + d.x * t), Z = Math.floor(o.z + d.z * t), yy = (o.y + d.y * t), Y = Math.floor(yy / PY); if (Y < 0) break; if (X < 0 || Z < 0 || X >= W || Z >= W || Y >= H) continue; if (view.cut && plane.distanceToPoint(new T.Vector3(o.x + d.x * t, yy, o.z + d.z * t)) < 0) continue; const i = owner[(Y * W + Z) * W + X]; if (i < 0 || i === last) continue; last = i; if (view.stepMode && step[i] > cur || view.isHidden({ k: b.ctx[i] & 7, tag: b.tag[i], up: [3, 5].includes(stageOf(b, i)) }, cam.position)) continue; return i; } return -1; };
  let drag = null; const cv = R.domElement;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, m: 0 }; cv.setPointerCapture(e.pointerId); fly = null; });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (mode !== 'orbite') { look.y += dx * .0042; look.p = Math.max(-1.45, Math.min(1.45, look.p + dy * .0042)); } });
  cv.addEventListener('pointerup', e => { if (drag && drag.m < 5) { const i = pick(e.clientX, e.clientY); $('pick').textContent = i < 0 ? '' : `${REFS[b.ref[i]].nom}, ${PAL[b.col[i]].nom} · réf. ${REFS[b.ref[i]].id} · étape ${step[i] + 1}`; } drag = null; });
  addEventListener('keydown', e => { if (/INPUT|SELECT/.test(e.target.tagName)) return; keys.add(e.code); if (mode !== 'orbite' && /Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  document.querySelectorAll('#pad button').forEach(x => { x.onpointerdown = e => { e.preventDefault(); keys.add(x.dataset.k); }; x.onpointerup = x.onpointerleave = x.onpointercancel = () => keys.delete(x.dataset.k); });
  // --- marche : collisions sur la grille
  const solid = (x, y, z) => x >= 0 && z >= 0 && x < W && z < W && y >= 0 && y < H && b.occ[(y * W + z) * W + x] === 1;
  const ground = (x, z, feet) => { let g = 0; for (const [a, c] of [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]]) { const X = Math.floor(x + a), Z = Math.floor(z + c); for (let y = Math.floor(feet / PY + .01) + 4; y >= 0; y--) if (solid(X, y, Z)) { g = Math.max(g, y + 1); break; } } return g; };
  const free = (x, z, feet) => { const g = Math.max(ground(x, z, feet), Math.round(feet / PY)); if (g > feet / PY + 4.2) return false; for (const [a, c] of [[.55, .55], [-.55, .55], [.55, -.55], [-.55, -.55]]) for (let y = g + 4; y < g + 12; y++) if (solid(Math.floor(x + a), y, Math.floor(z + c))) return false; for (let y = g; y < g + 12; y++) if (solid(Math.floor(x), y, Math.floor(z))) return false; return true; };
  const has = (...k) => k.some(x => keys.has(x)) ? 1 : 0;
  const tick = dt => { const f = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'), s = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft'), run = has('ShiftLeft', 'ShiftRight') ? 2 : 1;
    if (mode === 'visite') { const n = Math.hypot(f, s) || 1, v = 9 * run * dt / n, sy = Math.sin(look.y), cyy = Math.cos(look.y), dx = (-sy * f + cyy * s) * v, dz = (-cyy * f - sy * s) * v; const q = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .3) || 1; for (let i = 0; i < q; i++) { if (free(pos.x + dx / q, pos.z, pos.y)) pos.x += dx / q; if (free(pos.x, pos.z + dz / q, pos.y)) pos.z += dz / q; }
      const g = ground(pos.x, pos.z, pos.y) * PY; if (pos.y > g + .02) { vy -= 60 * dt; pos.y = Math.max(g, pos.y + vy * dt); } else { vy = 0; pos.y = g; } const ey = pos.y + 4.35; cam.position.set(pos.x, Math.abs(cam.position.y - ey) > 4 ? ey : cam.position.y + (ey - cam.position.y) * Math.min(1, dt * 14), pos.z); cam.rotation.set(look.p, look.y, 0, 'YXZ'); }
    else if (mode === 'vol') { const d = new T.Vector3(-Math.sin(look.y) * Math.cos(look.p), Math.sin(look.p), -Math.cos(look.y) * Math.cos(look.p)), v = 26 * run * dt; cam.position.addScaledVector(d, f * v); cam.position.x += Math.cos(look.y) * s * v; cam.position.z -= Math.sin(look.y) * s * v; cam.position.y = Math.max(1, cam.position.y + (has('Space') - has('KeyC')) * v); cam.rotation.set(look.p, look.y, 0, 'YXZ'); }
    else { if (fly) { fly.t = Math.min(1, fly.t + dt * .9); const e = 1 - (1 - fly.t) ** 3; cam.position.lerpVectors(fly.a, fly.b, e); ctl.target.lerpVectors(fly.c, fly.d, e); if (fly.t === 1) fly = null; } ctl.update(); if (cam.position.y < 1) cam.position.y = 1; } };
  const size = () => { const r = $('stagebox').getBoundingClientRect(); R.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); }; const ro = new ResizeObserver(size); ro.observe($('stagebox')); size();
  setTime('jour'); setMode('orbite'); cam.position.set(...HOME[0]); ctl.target.set(...HOME[1]); redraw();
  let t0 = performance.now(), acc = 0, slow = 0; R.setAnimationLoop(t => { const raw = (t - t0) / 1000, dt = Math.min(.05, raw); t0 = t; if (play && (acc += dt) > .22) { acc = 0; if (cur >= N - 1) { play = 0; $('play').textContent = 'Lecture'; } else setStep(cur + 1); } tick(dt); if (view.hidden.side) view.update(cam.position); R.render(S, cam);
    if (raw > .045 && raw < .5) { if (++slow === 60 && R.getPixelRatio() > 1) { R.setPixelRatio(1); size(); } } else slow = Math.max(0, slow - 1); });
  window.brumelance = { cam, ctl, view, setStep, spot, setMode, pos, look, keys, R, go, tab, tick, b, solid };
  $('load').remove();
}
main().catch(e => { console.error(e); $('ptxt').textContent = 'La salle n’a pas pu s’afficher : ' + e.message; });
