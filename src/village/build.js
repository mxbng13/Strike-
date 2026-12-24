// Assemble le décor : château, village, moulins, champs, forêt.
import * as THREE from 'three';
import * as W from './world.js';
import { Kit, WOOD, IRON, GLASS, FIRE, GOLD } from './kit.js';
import { house, roof, gable, win, gothic, door, barrel, crate } from './house.js';
import { buildCastle, spire } from './castle.js';
import { treeGeo, bushGeo, tuftGeo, rockGeo } from './nature.js';
const { rnd, pick, height: H, circle, rect } = W;

export function buildWorld(scene, mats) {
  const k = new Kit(), g = new Kit();           // k : pièces peintes ; g : vitres et feux (éclairés la nuit)
  const smoke = [], flags = [], lamps = [], spin = [];
  buildCastle(k, g, flags);

  // ---- pont : deux arches de pierre, tablier pavé ----
  { const N = 18, z0 = W.BRIDGE.z0 - .4, z1 = W.BRIDGE.z1 + .4, dy = (z) => W.deckY(Math.max(-5.4, Math.min(5.4, z))), top = [], par = [];
    for (let i = 0; i <= N; i++) { const z = z0 + (z1 - z0) * i / N; top.push([z, dy(z)]); par.push([z, dy(z) + .75]); }
    const hole = (c) => { const o = [[c - 1.75, -2.2], [c + 1.75, -2.2]]; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; o.push([c + 1.75 * Math.cos(a), -1.1 + 1.45 * Math.sin(a)]); } return o; };
    k.at(0, 0, 0, -Math.PI / 2, () => { k.extrude('castle:#d9d2c4', [[z0, -2.6], [z1, -2.6], ...top.slice().reverse()], [hole(-2.15), hole(2.15)], 4.5, 0, 0, -2.25);
      for (const s of [2.05, -2.4]) { k.extrude('castle', [...top, ...par.slice().reverse()], [], .35, 0, 0, s); for (let i = 0; i < N; i++) { const a = par[i], b = par[i + 1]; k.box('castle:#f2ece0', Math.hypot(b[0] - a[0], b[1] - a[1]) + .03, .13, .5, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .02, s + .175, { z: Math.atan2(b[1] - a[1], b[0] - a[0]) }); } } });
    for (let i = 0; i < N; i++) k.face('cobble', [[-2.1, top[i][1] + .03, top[i][0]], [2.1, top[i][1] + .03, top[i][0]], [2.1, top[i + 1][1] + .03, top[i + 1][0]], [-2.1, top[i + 1][1] + .03, top[i + 1][0]]], [0, 1, 0]);
    for (const s of [1, -1]) { k.cyl('castle:#d9d2c4', .55, .75, 2.6, s * 2.3, -2.4, 0, 12); k.cyl('castle:#f2ece0', .05, .6, .5, s * 2.3, .2, 0, 12); rect(s * 2.4, 0, .6, 11.4);
      for (const z of [-5.6, 5.6]) { k.box('castle', .75, 2.1, .75, s * 2.3, -.8, z); k.box('castle:#f2ece0', .92, .16, .92, s * 2.3, 1.25, z); lamps.push([s * 2.3, 1.75, z]); k.box(IRON, .4, .06, .4, s * 2.3, 1.42, z); k.box(IRON, .44, .07, .44, s * 2.3, 1.98, z); } } }

  // ---- maisons ----
  for (const o of W.HOUSES) {
    const y = H(o.x, o.z);
    k.at(o.x, y, o.z, o.ry, () => { const s = house(k, g, o); const v = new THREE.Vector3(s.x, s.y, s.z).applyMatrix4(k.stack.at(-1)); smoke.push(v); });
    rect(o.x, o.z, o.w + .3, o.d + .3, o.ry);
    if (o.kind === 'forge') circle(o.x + Math.cos(o.ry) * -(o.w / 2 + 1.2), o.z + Math.sin(o.ry) * (o.w / 2 + 1.2), 1.3);
  }

  // ---- église ----
  const E = W.CHURCH; k.at(E.x, 0, E.z, 0, () => {
    const ST = 'castle', TR = 'castle:#f2ece0', wall = 'rubble:#fff6e4', SL = 'slate:#cfdcf2', F = E.d / 2;
    k.box(ST, E.w + .5, 1.2, E.d + .5, 0, -.6, 0); k.box(wall, E.w, 5.2, E.d, 0, 0, 0); k.box(TR, E.w + .24, .2, E.d + .1, 0, 4.95, 0);
    k.at(0, 0, 0, Math.PI / 2, () => { gable(k, wall, E.d - .02, E.w, 5.2, 5.6); roof(k, SL, E.d, E.w, 5.2, 5.6, { ov: .3, side: .15 }); });
    for (const s of [1, -1]) { for (const z of [-3.4, -.8, 1.8]) gothic(k, g, s * E.w / 2, 1.3, z, s * Math.PI / 2, .8, 2.7); for (const z of [-4.7, -2.1, .5, 3]) { k.box(ST, .9, 3.6, .55, s * (E.w / 2 + .35), 0, z); k.face(SL, [[s * (E.w / 2 + .85), 3.6, z - .32], [s * (E.w / 2 + .85), 3.6, z + .32], [s * E.w / 2, 4.4, z + .32], [s * E.w / 2, 4.4, z - .32]], [s, 1, 0]); } }
    // chevet arrondi
    k.cyl(wall, 2.2, 2.2, 4, 0, 0, -F, 24); k.cyl(TR, 2.3, 2.3, .16, 0, 3.9, -F, 24); k.cyl(SL, .03, 2.5, 2.6, 0, 4, -F, 24); gothic(k, g, 0, 1.2, -F - 2.17, Math.PI, .7, 2.2);
    // clocher
    k.box(wall, 3.4, 11, 3.4, 0, 0, F); for (const y of [4.4, 8, 10.8]) k.box(TR, 3.66, .24, 3.66, 0, y, F);
    for (const sx of [1, -1]) for (const sz of [1, -1]) for (let i = 0; i < 22; i++) k.box(ST, i % 2 ? .62 : .42, .49, i % 2 ? .42 : .62, sx * 1.55, i * .5, F + sz * 1.55);
    for (let i = 0; i < 4; i++) k.at(0, 0, F, i * Math.PI / 2, () => { gothic(k, g, 0, 8.5, 1.7, 0, .95, 1.9); for (let j = 0; j < 5; j++) k.box('plank:#8a8078', .92, .05, .22, 0, 8.65 + j * .28, 1.8, { x: .6 }); k.box(TR, .26, 1.1, .26, 1.6, 11, 1.6); k.cyl(TR, .01, .2, .8, 1.6, 12.1, 1.6, 4); });
    k.cyl(SL, 1.75, 2.5, .7, 0, 11, F, 8); k.cyl(SL, .03, 1.75, 6.2, 0, 11.7, F, 8);
    k.box(GOLD, .08, 1.3, .08, 0, 17.7, F); k.box(GOLD, .7, .08, .08, 0, 18.45, F); k.ball(GOLD, .14, 0, 17.8, F);
    door(k, 0, .1, F + 1.7, 0, 1.6, 2.7, '#b08a6c'); k.extrude(TR, [...circ(1.02)], [circ(.8)], .16, 0, 5.9, F + 1.7); g.stack = k.stack; g.extrude(GLASS, circ(.8), [], .05, 0, 5.9, F + 1.7); for (let i = 0; i < 4; i++) k.box(TR, .07, 1.6, .1, 0, 5.1, F + 1.76, { z: i * Math.PI / 4 });
    for (let i = 0; i < 8; i++) { const x = -4.8 - (i % 2) * 1.5, z = -3.5 + (i >> 1) * 1.7; k.box('rock', .6, .85, .16, x, -.05, z, { z: rnd(-.12, .12), x: rnd(-.1, .1) }); }
  });
  rect(E.x, E.z, E.w + 1.2, E.d + .4); rect(E.x, E.z + 5.6, 3.8, 2.4); rect(E.x - 5.6, E.z - 1, 2.6, 7);

  // ---- moulin à eau ----
  const M = W.MILL, mz = M.d / 2; k.at(M.x, 0, M.z, 0, () => { const s = house(k, g, { w: M.w, d: M.d, h: 3.4, style: 'stone', hip: 0 }); smoke.push(new THREE.Vector3(M.x + s.x, s.y, M.z + s.z)); k.box(WOOD, .3, .3, 2, -.8, .5, -mz - .8); });
  rect(M.x, M.z, M.w + .3, M.d + .3); rect(M.x, M.z - 3.2, 4.5, 2);
  { const w = new Kit(); for (const s of [.45, -.45]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; w.box('plank', 1.15, .22, .14, Math.sin(a) * 2, Math.cos(a) * 2 - .11, s, { z: -a }); if (i % 2) w.box(WOOD, .14, 2, .12, Math.sin(a), Math.cos(a) - 1, s, { z: -a }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; w.box('plank', .1, .6, 1, Math.sin(a) * 2.05, Math.cos(a) * 2.05 - .3, 0, { z: -a }); }
    const m = w.meshes(mats); m.position.set(M.x - .8, .65, M.z - mz - 1.15); scene.add(m); spin.push([m, .7]); }

  // ---- moulin à vent ----
  const V = W.WINDMILL, vy = H(V.x, V.z), va = -.75; k.at(V.x, vy, V.z, va, () => {
    k.cyl('rubble', 3, 3.3, 1.9, 0, -.7, 0, 28); k.cyl('plaster:#fff6e2', 2.05, 2.85, 6.6, 0, 1.1, 0, 32); k.cyl(WOOD, 2.35, 2.35, .3, 0, 7.6, 0, 28); spire(k, 'thatch', 2.35, 3, 0, 7.95, 0);
    door(k, 0, .1, 2.86, 0, 1.1, 2.1); win(k, g, 0, 4.3, 2.5, 0, .7, .9); win(k, g, 2.62, 3, 0, Math.PI / 2, .7, .9); win(k, g, -2.62, 3, 0, -Math.PI / 2, .7, .9);
    k.cyl(WOOD, .25, .25, 1.6, 0, 6.2, 2.5, 8, { x: Math.PI / 2 });
    for (let i = 0; i < 3; i++) k.ball('plaster:#e8cfa0', .45, 3.5 + (i % 2) * .3, .3, -1 + i, 1.2);
  }); circle(V.x, V.z, 3.4);
  { const w = new Kit(); for (let i = 0; i < 4; i++) { w.stack = [new THREE.Matrix4().makeRotationZ(i * Math.PI / 2)]; w.box(WOOD, .2, 5, .16, 0, 0, 0); w.box('#fbf3e2', 1.15, 3.8, .06, .66, 1.1, 0, {}); for (let j = 0; j < 6; j++) w.box(WOOD, 1.25, .07, .12, .66, 1.1 + j * .75, 0); w.box(WOOD, .08, 3.8, .12, 1.25, 1.1, 0); }
    const m = w.meshes(mats), p = new THREE.Group(); p.position.set(V.x + Math.sin(va) * 3.4, vy + 7, V.z + Math.cos(va) * 3.4); p.rotation.y = va; p.add(m); scene.add(p); spin.push([m, .55]); }

  // ---- place : fontaine, étals, lampadaires ----
  k.at(0, 0, W.SQUARE.z, 0, () => {
    const TR = 'castle:#f2ece0'; k.cyl('castle:#d9d2c4', 2.85, 3, .22, 0, 0, 0, 8); k.cyl('castle', 2.45, 2.55, .85, 0, 0, 0, 8); k.cyl(TR, 2.62, 2.62, .12, 0, .85, 0, 8); k.cyl('#1d4a55', 2.2, 2.2, .03, 0, .955, 0, 8);
    k.cyl('castle', .42, .55, 1.7, 0, .4, 0, 12); k.cyl(TR, 1.25, .4, .4, 0, 2, 0, 24); k.cyl('#2a6272', 1.08, 1.08, .03, 0, 2.39, 0, 24); k.cyl('castle', .2, .28, 1, 0, 2.3, 0, 12); k.cyl(TR, .6, .2, .25, 0, 3.2, 0, 20); k.cyl(TR, .02, .16, .7, 0, 3.4, 0, 12); k.ball(GOLD, .14, 0, 4.15, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; for (let j = 0; j < 7; j++) { const t = j / 6; k.ball('#cfe6ea', .05, Math.sin(a) * (1.25 + t * .6), 2.36 - t * t * 1.38, Math.cos(a) * (1.25 + t * .6), 1.6); } }
  }); circle(0, W.SQUARE.z, 2.9);
  const goods = [['#e2503f', '#8cc152'], ['#f29b34', '#ffd23f'], ['#8d5fb0', '#e2503f'], ['#dcb27a', '#c98b4a']];
  [45, 135, 225, 315].forEach((deg, i) => { const a = deg * Math.PI / 180, x = Math.sin(a) * 7, z = W.SQUARE.z + Math.cos(a) * 7, ry = a + Math.PI;
    k.at(x, 0, z, ry, () => { k.box('plank:#e0bc94', 3, .9, 1.1, 0, 0, .2); k.box(WOOD, 3.2, .08, 1.3, 0, .9, .2); for (const sx of [1, -1]) for (const sz of [1, -1]) k.box(WOOD, .13, sz > 0 ? 2.1 : 2.6, .13, sx * 1.5, 0, sz * .9);
      const c = ['#a83228', '#2d5f86', '#3c6f45', '#b87a24'][i]; for (let j = 0; j < 7; j++) k.box(j % 2 ? '#e9dfc8' : c, .5, .09, 2.5, -1.5 + j * .5, 2.3, 0, { x: .24 });
      for (let j = 0; j < 12; j++) k.ball(pick(goods[i]), .17, -1.25 + (j % 6) * .5, 1.1, j < 6 ? 0 : .45, .95); crate(k, 2, -.4, .7); barrel(k, -2.1, -.3); });
    rect(x, z, 4.6, 1.9, ry); });
  for (const [x, z] of [[4.2, 13.6], [-4.2, 13.6], [4.2, 30.4], [-4.2, 30.4], [18.5, 24.6], [-18.5, 24.6], [29, 19.6], [-29.5, 19.6], [2.6, 39], [-2.6, 48], [2.4, 57.5], [3, -18], [-3, -18], [38, 24.5]]) {
    const y = H(x, z); k.box('castle', .42, .4, .42, x, y - .05, z); k.cyl(IRON, .05, .08, 2.4, x, y, z, 8); k.box(IRON, .44, .06, .44, x, y + 2.45, z); k.cyl(IRON, .04, .36, .28, x, y + 2.99, z, 4); for (const a of [.18, -.18]) for (const b of [.18, -.18]) k.box(IRON, .03, .5, .03, x + a, y + 2.5, z + b); lamps.push([x, y + 2.75, z]); circle(x, z, .2); }
  g.stack = [new THREE.Matrix4()]; for (const [x, y, z] of lamps) g.box('#ffd98a', .32, .44, .32, x, y - .22, z, {});

  // ---- ferme ----
  const B = W.BARN; k.at(B.x, H(B.x, B.z), B.z, B.ry, () => { k.box('rubble', B.w + .2, 1.2, B.d + .2, 0, -.6, 0); k.box('plank:#d0a890', B.w, 3.4, B.d, 0, -.2, 0); gable(k, 'plank:#d0a890', B.w, B.d, 3.2, 4.4); roof(k, 'thatch', B.w, B.d, 3.2, 4.4, { ov: .6 }); for (const s of [1, -1]) { k.box('plank', 1.35, 2.7, .1, s * .7, 0, B.d / 2 + .04); k.box(WOOD, .16, 2.9, .16, s * .68, 0, B.d / 2 + .06, { z: s * .42 }); k.box(WOOD, .2, 3, .2, s * 1.5, 0, B.d / 2 + .06); for (const e of [1, -1]) k.box(WOOD, .24, 3.3, .24, s * B.w / 2, 0, e * B.d / 2); } k.box(WOOD, 3.3, .24, .24, 0, 2.85, B.d / 2 + .06); });
  rect(B.x, B.z, B.w + .3, B.d + .3, B.ry);
  for (const [x, z] of [[-38, 31], [-37.6, 32.6], [-39.4, 33]]) { k.cyl('thatch:#ffe9a8', .75, .75, 1.1, x, .2, z, 18, { x: Math.PI / 2, y: rnd(0, 3) }); circle(x, z, .8); }
  const wheatL = [], cropL = [];
  for (const f of W.FIELDS) {
    const at = (list, x, z, s) => list.push([f.x + x, f.z + z, s]);
    if (f.crop === 'wheat') for (let z = -f.d / 2 + .7; z < f.d / 2 - .5; z += .42) for (let x = -f.w / 2 + .7; x < f.w / 2 - .5; x += .46) at(wheatL, x + rnd(-.12, .12), z + rnd(-.1, .1), rnd(.9, 1.15));
    else for (let z = -f.d / 2 + .9; z < f.d / 2 - .5; z += 1.15) for (let x = -f.w / 2 + .9; x < f.w / 2 - .5; x += f.crop === 'cabbage' ? .95 : 1.3) { at(cropL, x + rnd(-.1, .1), z, f.crop === 'cabbage' ? rnd(.6, .8) : rnd(.7, 1)); if (f.crop === 'pumpkin' && rnd() < .75) { const X = f.x + x + .35, Z = f.z + z + .2, y = H(X, Z), r = rnd(.2, .32); for (let i = 0; i < 6; i++) k.ball('#c8661c', r * .62, X + Math.sin(i * 1.047) * r * .48, y + r * .6, Z + Math.cos(i * 1.047) * r * .48, 1.25); k.box('#5b6b2c', .05, .16, .05, X, y + r * 1.3, Z); } }
    fence(k, f.x, f.z, f.w + .8, f.d + .8, f.x < -25 ? 'e' : 'w');
  }
  const P = W.PASTURE; fence(k, P.x, P.z, P.w, P.d, 'n');
  k.box('plank', 2.2, .5, .7, P.x + 5, 0, P.z + 3.5); k.box('#2a5a66', 1.9, .06, .45, P.x + 5, .48, P.z + 3.5); 

  // ---- barques ----
  const boats = [[9, W.riverZ(9), 1.3, '#e0a090'], [-13, W.riverZ(-13), 1.8, '#a0b8c8']].map(([x, z, ry, c]) => { const b = new Kit(); b.box('plank', 1.2, .16, 3, 0, 0, 0); for (const s of [1, -1]) { b.box('plank:' + c, .14, .55, 3, s * .66, .05, 0, { z: -s * .2 }); b.box('plank:' + c, 1.3, .55, .14, 0, .05, s * 1.5); b.box('plank', 1.2, .08, .4, 0, .38, s * .7); } b.cyl(WOOD, .07, .08, 3.4, 0, .1, .2, 6); b.box('#fbf3e2', 1.5, .3, .3, 0, 2.9, .2); const m = b.meshes(mats); m.position.set(x, W.WATER, z); m.rotation.y = ry; scene.add(m); return m; });

  // ---- pierres anciennes, tas de bois ----
  const T = W.STONES; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = T.x + Math.sin(a) * T.r, z = T.z + Math.cos(a) * T.r, y = H(x, z); k.box('rock', 1.1, i === 3 ? 1.1 : 2.9, .65, x, y - .4, z, { y: a, z: rnd(-.08, .08) });  if (i % 4 === 0) k.box('rock', 1.3, .5, .8, x, y + 2.45, z, { y: a }); circle(x, z, .8); }
  { const y = H(T.x, T.z); k.cyl('rock', 1, 1.2, .7, T.x, y - .1, T.z, 8); circle(T.x, T.z, 1.2); }
  for (let i = 0; i < 6; i++) k.cyl('bark', .28, .28, 2.2, -29.5, H(-29.5, -18.5) + (i > 2 ? i > 4 ? .75 : .4 : 0) - .6, -19.2 + (i % 3) * .56 + (i > 2 ? .28 : 0), 8, { z: Math.PI / 2 }); circle(-29.5, -18.6, 1.3);
  k.cyl('bark', .5, .6, .6, -31, H(-31, -15.2), -15.2, 9); circle(-31, -15.2, .6);

  // ---- forêt ----
  const kinds = ['pine', 'oak', 'birch'], lists = [[], [], []], far = [[], [], []];
  const fits = (x, z, m) => H(x, z) > -.05 && W.slope(x, z) < .7 && W.pathDist(x, z) > m && !W.near(x, z, m + .9)
    && !(Math.abs(x) < 22 && z < -12) && Math.hypot(x, z - 22) > 21 && Math.hypot(x - P.x, z - P.z) > 11
    && !W.FIELDS.some((f) => Math.abs(x - f.x) < f.w / 2 + 2 && Math.abs(z - f.z) < f.d / 2 + 2) && Math.hypot(x - T.x, z - T.z) > 8;
  const trees = [];
  for (let i = 0; i < 14000 && trees.length < 640; i++) { const x = rnd(-77, 77), z = rnd(-77, 77); if (z > -6 && Math.max(Math.abs(x), z) < 60 && rnd() < .6) continue;
    if (!fits(x, z, 1.3) || trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 2.3)) continue;
    trees.push([x, z]); const t = z < -4 ? (rnd() < .75 ? 0 : 1) : pick([0, 1, 1, 2]); lists[t].push([x, z, rnd(.8, 1.35)]); }
  for (const [x, z] of trees) circle(x, z, .35);
  // au-delà de la carte jouable, la forêt continue
  for (let i = 0; i < 3400; i++) { const x = rnd(-170, 170), z = rnd(-150, 150); if (Math.max(Math.abs(x), Math.abs(z)) > 79 && H(x, z) > -.05 && Math.abs(z - 20) > 3.5 && Math.abs(x) > 3.5) far[pick([0, 0, 1, 1, 2])].push([x, z, rnd(.9, 1.5)]); }
  const o3 = new THREE.Object3D(), c3 = new THREE.Color();
  const small = [];                              // petits détails, masqués quand la caméra est loin
  const scatter = (parts, list, tint, cell = 52, tiny) => {   // parts : [géométrie, matière, ombre][], partagent la même pose
    const cells = new Map(); for (const p of list) { const key = Math.round(p[0] / cell) + ',' + Math.round(p[1] / cell); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(p); }
    for (const l of cells.values()) {
      const ms = parts.map(([geo, mat, shadow = true]) => { const m = new THREE.InstancedMesh(geo, mat, l.length); m.castShadow = shadow; m.receiveShadow = true; m.userData.plant = true; if (tiny) small.push(m); return m; });
      l.forEach(([x, z, s, y = H(x, z) - .05], i) => { o3.position.set(x, y, z); o3.rotation.set(0, rnd(0, 6.28), 0); o3.scale.set(s, s * rnd(.88, 1.12), s); o3.updateMatrix(); const c = tint ? tint(c3) : c3.set('#fff'); ms.forEach((m) => { m.setMatrixAt(i, o3.matrix); m.setColorAt(i, c); }); });
      for (const m of ms) { m.computeBoundingSphere(); scene.add(m); } } };
  const green = (c) => { const v = rnd(.72, 1.12); return c.setRGB(v * rnd(.86, 1.22), v, v * rnd(.75, 1)); };
  kinds.forEach((kk, i) => { for (const [l, f] of [[lists[i], false], [far[i], true]]) { const t = treeGeo(kk, f); scatter([[t.bark, mats.bark, !f], [t.leaves, mats[t.mat], !f]], l, green, f ? 110 : 52); } });
  const loose = (n, m, a, b) => { const l = []; for (let i = 0; i < n * 9 && l.length < n; i++) { const x = rnd(-64, 64), z = rnd(-64, 64); if (H(x, z) > -.1 && W.pathDist(x, z) > m && !W.near(x, z, .4) && Math.hypot(x, z - 22) > 10 && !(Math.abs(x) < 18 && z < -16) && !W.FIELDS.some((f) => Math.abs(x - f.x) < f.w / 2 + 1 && Math.abs(z - f.z) < f.d / 2 + 1)) l.push([x, z, rnd(a, b)]); } return l; };
  scatter([[tuftGeo(.42, .3), mats.n_grass, false]], loose(2600, .15, .6, 1.3), green, 40, true); scatter([[tuftGeo(.95, .36), mats.n_wheat]], wheatL); scatter([[bushGeo(), mats.n_leaf]], cropL, (c) => c.setRGB(1.1, 1.5, 1));
  scatter([[bushGeo(), mats.n_leaf]], loose(170, .5, .9, 1.9), green);
  const hedge = []; for (const h of W.HOUSES) for (const s of [1, -1]) if (rnd() < .7) for (let i = 0; i < 3; i++) { const a = s * (h.w / 2 + .75), b = -h.d / 2 + .5 + i * .75, c = Math.cos(h.ry), d = Math.sin(h.ry), x = h.x + a * c + b * d, z = h.z - a * d + b * c; if (W.pathDist(x, z) > .3) hedge.push([x, z, rnd(.7, 1.15)]); } scatter([[bushGeo(), mats.n_leaf]], hedge, green);
  const pot = [1, -1].map((s) => [s * 4.6, W.CASTLE.z + 1.2, 1.5, W.CASTLE.y + .5]); scatter([[bushGeo(), mats.n_leaf]], pot, (c) => c.setRGB(.7, .85, .6));
  const fl = new Kit(); fl.ball('#ffffff', .07, 0, .22, 0, .7); fl.ball('#ffffff', .06, .2, .17, .1, .7); fl.ball('#ffffff', .06, -.1, .19, .2, .7); fl.box('#6f9a3a', .02, .2, .02);
  scatter([[fl.geometry(), mats.paint, false]], loose(260, .3, .8, 1.3), (c) => c.set(pick(['#d8506a', '#f0c840', '#ffffff', '#8a6ac0'])), 40, true);
  scatter([[rockGeo(), mats.rock]], loose(70, .8, .4, 1.5));
  scene.add(k.meshes(mats, 40)); const gm = g.mesh(mats.glow); gm.castShadow = false; scene.add(gm);
  return { small, smoke, flags, lamps, spin, boats };
}
const circ = (r, n = 28) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * r, Math.sin(i / n * 6.283) * r]);
function fence(k, x, z, w, d, gate) {
  const side = (x0, z0, x1, z1, open) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.6), a = Math.atan2(-(z1 - z0), x1 - x0), mid = Math.floor(n / 2);
    for (let i = 0; i <= n; i++) { const t = i / n, X = x0 + (x1 - x0) * t, Z = z0 + (z1 - z0) * t, y = H(X, Z); k.cyl('bark:#e0d0b8', .08, .1, 1.05, X, y - .1, Z, 7);
      if (i < n && !(open && Math.abs(i - mid) < 1.1 && i >= mid - 1)) { const X2 = X + (x1 - x0) / n / 2, Z2 = Z + (z1 - z0) / n / 2; for (const h of [.35, .7]) k.box('plank:#e0d0b8', L / n + .1, .11, .06, X2, H(X2, Z2) + h, Z2, { y: a }); rect(X2, Z2, L / n, .1, a); } } };
  const l = x - w / 2, r = x + w / 2, t = z - d / 2, b = z + d / 2;
  side(l, t, r, t, gate === 'n'); side(l, b, r, b, gate === 's'); side(l, t, l, b, gate === 'w'); side(r, t, r, b, gate === 'e');
}
