// Assemble le décor : château, village, moulins, champs, forêt.
import * as THREE from 'three';
import * as W from './world.js';
import { Kit, house, roof, win, tower, rampart, spire, barrel, crate, WOOD, STONE, CASTLE_STONE } from './kit.js';
const { rnd, pick, height: H, circle, rect } = W;

export function buildWorld(scene, mats) {
  const k = new Kit(), g = new Kit();           // k : pièces peintes ; g : vitres et feux (éclairés la nuit)
  const smoke = [], flags = [], lamps = [], spin = [];
  const BLUE = '#3565a8';

  // ---- château ----
  const C = W.CASTLE, q = C.half, cz = C.z;
  k.at(C.x, C.y, cz, 0, () => {
    const wh = 5;
    rampart(k, -q, -q, q, -q, wh); rampart(k, -q, -q, -q, q, wh); rampart(k, q, -q, q, q, wh);
    rampart(k, -q, q, -3.4, q, wh); rampart(k, 3.4, q, q, q, wh);
    for (const [x, z] of [[-q, -q], [q, -q], [-q, q], [q, q]]) flags.push([x, C.y + tower(k, g, x, z, 2.5, 8, BLUE), cz + z]);
    // châtelet
    for (const s of [1, -1]) flags.push([s * 3.6, C.y + tower(k, g, s * 3.6, q + .4, 1.75, 8.2, BLUE), cz + q + .4]);
    k.box(CASTLE_STONE, 4.4, 2.6, 2.6, 0, 4.2, q); for (let i = 0; i < 4; i++) k.box(CASTLE_STONE, .65, .7, .35, -1.6 + i * 1.07, 6.8, q + 1.15);
    for (const s of [1, -1]) k.box('#a39c90', .8, 1.2, 2.5, s * 1.5, 3.4, q, { z: s * -.6 });
    for (let i = 0; i < 5; i++) k.box('#3b4048', .1, 1.1, .1, -1.3 + i * .65, 3.3, q + .6);
    k.box('#3b4048', 3, .1, .12, 0, 3.6, q + .6);
    k.box(BLUE, 1.5, 2, .1, 0, 4.4, q + 1.36); k.box('#f0c44c', .5, .9, .12, 0, 4.9, q + 1.38, { z: .78 });
    // donjon
    k.at(0, 0, -5, 0, () => {
      k.box('#a39c90', 12.8, 1.4, 9.8, 0, -.4, 0, {}); k.box(CASTLE_STONE, 12, 9, 9, 0, 0, 0, {});
      k.box('#a39c90', 12.5, .35, 9.5, 0, 8.8, 0);
      for (let i = 0; i < 10; i++) for (const s of [1, -1]) k.box(CASTLE_STONE, .7, .7, .35, -5.6 + i * 1.244, 9.15, s * 4.55);
      for (let i = 0; i < 7; i++) for (const s of [1, -1]) k.box(CASTLE_STONE, .35, .7, .7, s * 6.05, 9.15, -3.7 + i * 1.23);
      k.box(CASTLE_STONE, 8.4, 2, 5.6, 0, 9, 0); roof(k, BLUE, 8.4, 5.6, 11, 3.6);
      k.tri(CASTLE_STONE, 8.3, 3.5, 5.6, 0, 11, 0);
      for (const [x, z] of [[-6, -4.5], [6, -4.5], [-6, 4.5], [6, 4.5]]) tower(k, g, x, z, 1.35, 11.5, BLUE);
      flags.push([0, C.y + tower(k, g, 0, -4.2, 2.5, 18, BLUE), cz - 9.2]);
      for (const x of [-3.6, 3.6]) { win(k, g, x, 5.4, 4.5, 0, .9, 1.9); win(k, g, x, 2, 4.5, 0, .8, 1.3); k.box(BLUE, 1.1, 3, .08, x * .53, 4.6, 4.6); k.box('#f0c44c', 1.1, .25, .1, x * .53, 4.5, 4.6); }
      win(k, g, 0, 5.6, 4.5, 0, 1.2, 2);
      for (const z of [-2, 2]) for (const s of [1, -1]) win(k, g, s * 6, 5, z, s * Math.PI / 2, .8, 1.7);
      k.box(WOOD, 2.8, 3.4, .2, 0, .2, 4.5); k.box('#7e4c2a', 2.3, 3, .2, 0, .2, 4.6); for (const y of [.8, 2.3]) k.box('#3b4048', 2.3, .15, .1, 0, y, 4.72);
      for (let i = 0; i < 3; i++) k.box('#b7b0a4', 4.4 - i * .4, .2, 2 - i * .6, 0, i * .18, 5.4 - i * .3);
    });
    // cour
    k.at(-10.6, 0, 4, Math.PI / 2, () => { k.box('#8a5a35', 9, 2.4, 3, 0, 0, 0); for (let i = 0; i < 4; i++) k.box('#4a2f1c', 1.5, 1.7, .1, -3.3 + i * 2.2, 0, 1.5); k.tri('#8a5a35', 9, 1.6, 3, 0, 2.4, 0); roof(k, '#a8683a', 9, 3, 2.4, 1.6, .4); });
    k.at(10.6, 0, 4, -Math.PI / 2, () => { k.box('#d8cbb2', 9, 2.8, 3, 0, 0, 0); k.tri('#d8cbb2', 9, 1.7, 3, 0, 2.8, 0); roof(k, '#4a6fa3', 9, 3, 2.8, 1.7, .4); for (const x of [-3, 0, 3]) win(k, g, x, 1, 1.5, 0); k.box(WOOD, 1, 1.8, .15, 1.5, 0, 1.5); });
    well(k, -5, 7.5);
    for (const x of [4.5, 6.6]) { k.box(WOOD, .16, 1.7, .16, x, 0, 9); k.box(WOOD, 1.1, .14, .14, x, 1.15, 9); k.ball('#d9b45c', .38, x, 1.05, 9, 1.3); k.ball('#d9b45c', .24, x, 1.75, 9); }
    crate(k, -7.6, 10.5); crate(k, -7.5, 11.5, .7); barrel(k, -6.6, 11.4);
    for (const s of [1, -1]) { k.at(s * 4.4, 0, 1.2, 0, () => { k.cyl('#8f897d', .8, .9, .5, 0, 0, 0, 8); k.ball('#4d8a3c', .75, 0, .95, 0, 1.2); }); }
  });
  for (const [x, z, w, d] of [[0, -q, 2 * q, 1.7], [-q, 0, 1.7, 2 * q], [q, 0, 1.7, 2 * q], [-8.2, q, 11.6, 1.9], [8.2, q, 11.6, 1.9], [0, -5, 13, 10], [-10.6, 4, 3.4, 9], [10.6, 4, 3.4, 9]]) rect(x, cz + z, w, d);
  for (const x of [-q, q]) for (const z of [-q, q]) circle(x, cz + z, 2.8);
  for (const s of [1, -1]) { circle(s * 3.6, cz + q + .4, 1.9); circle(s * 6.2, cz - 1, 1.6); circle(s * 4.4, cz + 1.2, .8); }
  circle(-5, cz + 7.5, 1); circle(4.5, cz + 9, .4); circle(6.6, cz + 9, .4); circle(-7.2, cz + 11, .9);

  // ---- pont ----
  for (let i = 0; i < 14; i++) { const z = W.BRIDGE.z0 + (i + .5) * 10.8 / 14, y = W.deckY(z), a = Math.sin(z / 5.4 * 1.57) * .21;
    for (let j = 0; j < 4; j++) k.box('#b7ada0', 1.08, .4, .82, -1.62 + j * 1.08, y - .4, z, { x: a });
    for (const s of [1, -1]) k.box('#9f978b', .4, .75, .84, s * 2.3, y - .1, z, { x: a }); }
  for (const s of [1, -1]) { for (const z of [-5.4, 5.4]) { k.box('#8f887c', .8, 1.7, .8, s * 2.35, -.3, z); lamps.push([s * 2.35, 1.75, z]); k.box('#3b4048', .4, .1, .4, s * 2.35, 1.4, z); k.box('#3b4048', .45, .1, .45, s * 2.35, 1.95, z); }
    k.box('#9f978b', .5, 1.6, 1.4, s * 2.05, -1.8, 0); rect(s * 2.4, 0, .6, 11.4); }
  k.box('#8f887c', 4.4, 2, 1.3, 0, -1.9, 0);

  // ---- maisons ----
  for (const o of W.HOUSES) {
    const y = H(o.x, o.z);
    k.at(o.x, y, o.z, o.ry, () => { const s = house(k, g, o), v = new THREE.Vector3(s.x, s.y, s.z).applyMatrix4(k.stack.at(-1)); smoke.push(v); });
    rect(o.x, o.z, o.w + .3, o.d + .3, o.ry);
    if (o.kind === 'forge') circle(o.x + Math.cos(o.ry) * -(o.w / 2 + 1.2), o.z + Math.sin(o.ry) * (o.w / 2 + 1.2), 1.3);
  }

  // ---- église ----
  const E = W.CHURCH; k.at(E.x, 0, E.z, 0, () => {
    const wall = '#e9e2d3', slate = '#59657c';
    k.box(STONE, E.w + .4, .9, E.d + .4, 0, -.4, 0); k.box(wall, E.w, 4.6, E.d, 0, 0, 0);
    k.at(0, 0, 0, Math.PI / 2, () => { k.tri(wall, E.d - .1, 4.2, E.w, 0, 4.6, 0); roof(k, slate, E.d, E.w, 4.6, 4.2); });
    for (const s of [1, -1]) for (const z of [-3.2, -.4, 2.4]) { win(k, g, s * E.w / 2, 1.3, z, s * Math.PI / 2, .7, 2); k.box(STONE, .7, 3.4, .5, s * (E.w / 2 + .2), 0, z + 1.4); }
    k.box(wall, 3.4, 10, 3.4, 0, 0, E.d / 2); for (const y of [4.6, 8, 9.9]) k.box(STONE, 3.7, .3, 3.7, 0, y, E.d / 2);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; win(k, g, Math.sin(a) * 1.7, 8.4, E.d / 2 + Math.cos(a) * 1.7, a, .9, 1.3); }
    spire(k, slate, 2.6, 5.5, 0, 10.2, E.d / 2, 4);
    k.box('#f0c44c', .14, 1.4, .14, 0, 15.8, E.d / 2); k.box('#f0c44c', .8, .14, .14, 0, 16.6, E.d / 2);
    k.box(WOOD, 1.7, 2.5, .2, 0, 0, E.d / 2 + 1.7); k.box('#8f4a35', 1.3, 2.2, .2, 0, 0, E.d / 2 + 1.77); k.cyl('#ffd98a', .7, .7, .1, 0, 5.8, E.d / 2 + 1.7, 16, { x: Math.PI / 2 });
    for (let i = 0; i < 8; i++) k.box('#b5b2aa', .6, .9, .2, -4.8 - (i % 2) * 1.5, -.05, -3.5 + (i >> 1) * 1.7, { z: rnd(-.12, .12) });
  });
  rect(E.x, E.z, E.w + 1.2, E.d + .4); rect(E.x, E.z + 5.6, 3.8, 2.4); rect(E.x - 5.6, E.z - 1, 2.6, 7);

  // ---- moulin à eau ----
  const M = W.MILL, mz = M.d / 2; k.at(M.x, 0, M.z, 0, () => { const s = house(k, g, { w: M.w, d: M.d, h: 3.4, roof: '#8a5d3b' }); smoke.push(new THREE.Vector3(M.x + s.x, s.y, M.z + s.z)); k.box(WOOD, .3, .3, 2, -.8, .5, -mz - .8); });
  rect(M.x, M.z, M.w + .3, M.d + .3); rect(M.x, M.z - 3.2, 4.5, 2);
  { const w = new Kit(); for (const s of [.45, -.45]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; w.box('#7a4d2b', 1.15, .22, .14, Math.sin(a) * 2, Math.cos(a) * 2 - .11, s, { z: -a }); if (i % 2) w.box('#6b4428', .14, 2, .12, Math.sin(a), Math.cos(a) - 1, s, { z: -a }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; w.box('#94603a', .1, .6, 1, Math.sin(a) * 2.05, Math.cos(a) * 2.05 - .3, 0, { z: -a }); }
    const m = w.mesh(mats.paint); m.position.set(M.x - .8, .65, M.z - mz - 1.15); scene.add(m); spin.push([m, .7]); }

  // ---- moulin à vent ----
  const V = W.WINDMILL, vy = H(V.x, V.z), va = -.75; k.at(V.x, vy, V.z, va, () => {
    k.cyl(STONE, 3, 3.3, 1.6, 0, -.7, 0, 12); k.cyl('#f3e9d6', 2, 2.8, 7, 0, .8, 0, 12, {}); k.cyl(WOOD, 2.3, 2.3, .3, 0, 7.7, 0, 12); spire(k, '#b3432c', 2.5, 2.8, 0, 7.9, 0);
    k.box(WOOD, 1.3, 2.2, .3, 0, .5, 2.75); k.box('#3f7f86', 1, 2, .3, 0, .5, 2.85); win(k, g, 0, 4.2, 2.35, 0); win(k, g, 2.4, 3, 0, Math.PI / 2); win(k, g, -2.4, 3, 0, -Math.PI / 2);
    k.cyl(WOOD, .25, .25, 1.6, 0, 6.2, 2.5, 8, { x: Math.PI / 2 });
    for (let i = 0; i < 3; i++) k.ball('#dcc79a', .5, 3.5 + (i % 2) * .3, .3, -1 + i, 1.2);
  }); circle(V.x, V.z, 3.4);
  { const w = new Kit(); for (let i = 0; i < 4; i++) { w.stack = [new THREE.Matrix4().makeRotationZ(i * Math.PI / 2)]; w.box(WOOD, .2, 5, .16, 0, 0, 0); w.box('#fbf3e2', 1.15, 3.8, .06, .66, 1.1, 0, {}); for (let j = 0; j < 6; j++) w.box(WOOD, 1.25, .07, .12, .66, 1.1 + j * .75, 0); w.box(WOOD, .08, 3.8, .12, 1.25, 1.1, 0); }
    const m = w.mesh(mats.paint), p = new THREE.Group(); p.position.set(V.x + Math.sin(va) * 3.4, vy + 7, V.z + Math.cos(va) * 3.4); p.rotation.y = va; p.add(m); scene.add(p); spin.push([m, .55]); }

  // ---- place : fontaine, étals, lampadaires ----
  k.at(0, 0, W.SQUARE.z, 0, () => {
    k.cyl('#b7ada0', 2.7, 2.9, .3, 0, 0, 0, 16); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; k.box('#a59c8f', 1, .65, .4, Math.sin(a) * 2.35, .25, Math.cos(a) * 2.35, { y: a }); }
    k.cyl('#4fb6d8', 2.2, 2.2, .1, 0, .6, 0, 16, {}); k.cyl('#b7ada0', .35, .5, 1.6, 0, .3, 0, 8); k.cyl('#b7ada0', 1.1, .5, .35, 0, 1.8, 0, 12); k.cyl('#7fd4ec', .95, .95, .08, 0, 2.12, 0, 12, {}); k.cyl('#b7ada0', .18, .25, .8, 0, 2.1, 0, 8); k.ball('#f0c44c', .28, 0, 3, 0);
  }); circle(0, W.SQUARE.z, 2.9);
  const goods = [['#e2503f', '#8cc152'], ['#f29b34', '#ffd23f'], ['#8d5fb0', '#e2503f'], ['#dcb27a', '#c98b4a']];
  [45, 135, 225, 315].forEach((deg, i) => { const a = deg * Math.PI / 180, x = Math.sin(a) * 7, z = W.SQUARE.z + Math.cos(a) * 7, ry = a + Math.PI;
    k.at(x, 0, z, ry, () => { k.box('#a8743f', 3, .9, 1.1, 0, 0, .2); for (const sx of [1, -1]) for (const sz of [1, -1]) k.box(WOOD, .13, sz > 0 ? 2.1 : 2.6, .13, sx * 1.5, 0, sz * .9);
      const c = ['#d8453b', '#2f7fb8', '#3f9a57', '#e0982c'][i]; for (let j = 0; j < 7; j++) k.box(j % 2 ? '#fbf3e2' : c, .5, .09, 2.5, -1.5 + j * .5, 2.3, 0, { x: .24 });
      for (let j = 0; j < 12; j++) k.ball(pick(goods[i]), .19, -1.25 + (j % 6) * .5, 1.03, j < 6 ? 0 : .45, 1, 0); crate(k, 2, -.4, .7); barrel(k, -2.1, -.3); });
    rect(x, z, 4.6, 1.9, ry); });
  for (const [x, z] of [[4.2, 13.6], [-4.2, 13.6], [4.2, 30.4], [-4.2, 30.4], [18.5, 24.6], [-18.5, 24.6], [29, 19.6], [-29.5, 19.6], [2.6, 39], [-2.6, 48], [2.4, 57.5], [3, -18], [-3, -18], [38, 24.5]]) {
    const y = H(x, z); k.box(STONE, .4, .3, .4, x, y - .05, z); k.box('#33383f', .13, 2.5, .13, x, y, z); k.box('#33383f', .5, .08, .5, x, y + 2.45, z); k.cyl('#33383f', .05, .4, .3, x, y + 3, z, 4); lamps.push([x, y + 2.75, z]); circle(x, z, .2); }
  g.stack = [new THREE.Matrix4()]; for (const [x, y, z] of lamps) g.box('#ffd98a', .32, .44, .32, x, y - .22, z, {});

  // ---- ferme ----
  const B = W.BARN; k.at(B.x, H(B.x, B.z), B.z, B.ry, () => { k.box('#a53c30', B.w, 3.4, B.d, 0, -.2, 0); k.tri('#a53c30', B.w, 3.2, B.d, 0, 3.2, 0); roof(k, '#6d5443', B.w, B.d, 3.2, 3.2); k.box('#f3e4c4', 2.6, 2.6, .12, 0, 0, B.d / 2); k.box('#8a3026', 2.3, 2.4, .16, 0, 0, B.d / 2); for (const s of [1, -1]) k.box('#f3e4c4', .16, 3.1, .2, 0, -.35, B.d / 2 + .02, { z: s * .76 }); });
  rect(B.x, B.z, B.w + .3, B.d + .3, B.ry);
  for (const [x, z] of [[-38, 31], [-37.6, 32.6], [-39.4, 33]]) { k.cyl('#e0b94f', .75, .75, 1.1, x, .2, z, 12, { x: Math.PI / 2, y: rnd(0, 3) }); circle(x, z, .8); }
  for (const f of W.FIELDS) {
    const wheat = f.crop === 'wheat', [c, step] = { wheat: ['#ecc24f', 1.4], cabbage: ['#7cc25a', 1.6], pumpkin: ['#ef8a2c', 1.7] }[f.crop];
    for (let z = -f.d / 2 + 1; z < f.d / 2 - .5; z += step) {
      if (wheat) k.box(c, f.w - 1.4, .7, .8, f.x, H(f.x, f.z + z), f.z + z);
      else for (let x = -f.w / 2 + 1; x < f.w / 2 - .5; x += step) k.ball(c, .42, f.x + x, H(f.x + x, f.z + z) + .25, f.z + z, .8);
    }
    fence(k, f.x, f.z, f.w + .8, f.d + .8, f.x < -25 ? 'e' : 'w');
  }
  const P = W.PASTURE; fence(k, P.x, P.z, P.w, P.d, 'n');
  k.box('#8a5f36', 2.2, .5, .7, P.x + 5, 0, P.z + 3.5); k.box('#4fb6d8', 1.9, .06, .45, P.x + 5, .48, P.z + 3.5); 

  // ---- barques ----
  const boats = [[9, W.riverZ(9), 1.3, '#a8453a'], [-13, W.riverZ(-13), 1.8, '#2f7fb8']].map(([x, z, ry, c]) => { const b = new Kit(); b.box('#7a4d2b', 1.2, .16, 3, 0, 0, 0); for (const s of [1, -1]) { b.box(c, .14, .55, 3, s * .66, .05, 0, { z: -s * .2 }); b.box(c, 1.3, .55, .14, 0, .05, s * 1.5); b.box('#c98b4a', 1.2, .08, .4, 0, .38, s * .7); } b.cyl(WOOD, .07, .08, 3.4, 0, .1, .2, 6); b.box('#fbf3e2', 1.5, .3, .3, 0, 2.9, .2); const m = b.mesh(mats.paint); m.position.set(x, W.WATER, z); m.rotation.y = ry; scene.add(m); return m; });

  // ---- pierres anciennes, tas de bois ----
  const T = W.STONES; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = T.x + Math.sin(a) * T.r, z = T.z + Math.cos(a) * T.r, y = H(x, z); k.box('#8d9094', 1.1, i === 3 ? 1.1 : 2.9, .65, x, y - .4, z, { y: a, z: rnd(-.08, .08) }); k.ball('#6f9a4a', .35, x, y + .1, z, .5, 0); if (i % 4 === 0) k.box('#9a9da1', 1.3, .5, .8, x, y + 2.45, z, { y: a }); circle(x, z, .8); }
  { const y = H(T.x, T.z); k.cyl('#8d9094', 1, 1.2, .7, T.x, y - .1, T.z, 8); circle(T.x, T.z, 1.2); }
  for (let i = 0; i < 6; i++) k.cyl('#94603a', .28, .28, 2.2, -29.5, H(-29.5, -18.5) + (i > 2 ? i > 4 ? .75 : .4 : 0) - .6, -19.2 + (i % 3) * .56 + (i > 2 ? .28 : 0), 8, { z: Math.PI / 2 }); circle(-29.5, -18.6, 1.3);
  k.cyl('#94603a', .5, .6, .6, -31, H(-31, -15.2), -15.2, 9); circle(-31, -15.2, .6);

  // ---- forêt ----
  const kinds = [treeKit('pine'), treeKit('oak'), treeKit('birch')], lists = [[], [], []];
  const fits = (x, z, m) => H(x, z) > -.05 && W.slope(x, z) < .7 && W.pathDist(x, z) > m && !W.near(x, z, m + .9)
    && !(Math.abs(x) < 22 && z < -12) && Math.hypot(x, z - 22) > 21 && Math.hypot(x - P.x, z - P.z) > 11
    && !W.FIELDS.some((f) => Math.abs(x - f.x) < f.w / 2 + 2 && Math.abs(z - f.z) < f.d / 2 + 2) && Math.hypot(x - T.x, z - T.z) > 8;
  const trees = [];
  for (let i = 0; i < 14000 && trees.length < 640; i++) { const x = rnd(-77, 77), z = rnd(-77, 77); if (z > -6 && Math.max(Math.abs(x), z) < 60 && rnd() < .6) continue;
    if (!fits(x, z, .9) || trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 2)) continue;
    trees.push([x, z]); const t = z < -4 ? (rnd() < .75 ? 0 : 1) : pick([0, 1, 1, 2]); lists[t].push([x, z, rnd(.8, 1.35)]); }
  for (const [x, z] of trees) circle(x, z, .35);
  // au-delà de la carte jouable, la forêt continue
  for (let i = 0; i < 1500; i++) { const x = rnd(-190, 190), z = rnd(-150, 150); if (Math.max(Math.abs(x), Math.abs(z)) > 79 && H(x, z) > -.05 && Math.abs(z - 20) > 3.5 && Math.abs(x) > 3.5) lists[pick([0, 0, 1, 1, 2])].push([x, z, rnd(.9, 1.5)]); }
  const o3 = new THREE.Object3D(), c3 = new THREE.Color();
  const scatter = (geo, list, tint) => { const m = new THREE.InstancedMesh(geo, mats.paint, list.length); list.forEach(([x, z, s, y = H(x, z) - .08], i) => { o3.position.set(x, y, z); o3.rotation.set(0, rnd(0, 6.28), 0); o3.scale.setScalar(s); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); m.setColorAt(i, tint ? tint(c3) : c3.set('#fff')); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); };
  kinds.forEach((kk, i) => scatter(kk.geometry(), lists[i], (c) => c.setRGB(1, rnd(.92, 1.08), 1)));
  const loose = (n, m, a, b) => { const l = []; for (let i = 0; i < n * 9 && l.length < n; i++) { const x = rnd(-64, 64), z = rnd(-64, 64); if (H(x, z) > -.1 && W.pathDist(x, z) > m && !W.near(x, z, .4) && Math.hypot(x, z - 22) > 10 && !(Math.abs(x) < 18 && z < -16) && !W.FIELDS.some((f) => Math.abs(x - f.x) < f.w / 2 + 1 && Math.abs(z - f.z) < f.d / 2 + 1)) l.push([x, z, rnd(a, b)]); } return l; };
  const fl = new Kit(); fl.ball('#ffffff', .2, 0, .15, 0, .6);
  scatter(fl.geometry(), loose(150, .3, .8, 1.2), (c) => c.set(pick(['#ff8fa8', '#ffe06a', '#ffffff'])));
  const ro = new Kit(); ro.ball('#96979a', .6, 0, .2, 0, .75, 0); ro.ball('#a5a6a8', .35, .55, .1, .2, .8, 0); scatter(ro.geometry(), loose(35, .8, .6, 1.5));
  scene.add(k.mesh(mats.paint)); const gm = g.mesh(mats.glow); gm.castShadow = false; scene.add(gm);
  return { smoke, flags, lamps, spin, boats };
}
function well(k, x, z) { k.at(x, 0, z, 0, () => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; k.box(STONE, .6, .9, .3, Math.sin(a) * .8, 0, Math.cos(a) * .8, { y: a }); } k.cyl('#2f7fb8', .7, .7, .1, 0, .5, 0, 10); for (const s of [1, -1]) k.box(WOOD, .14, 2.2, .14, s * .85, 0, 0); roof(k, '#a8683a', 1.7, 1.5, 2.1, .7, .2); }); }
function fence(k, x, z, w, d, gate) {
  const side = (x0, z0, x1, z1, open) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.6), a = Math.atan2(-(z1 - z0), x1 - x0), mid = Math.floor(n / 2);
    for (let i = 0; i <= n; i++) { const t = i / n, X = x0 + (x1 - x0) * t, Z = z0 + (z1 - z0) * t, y = H(X, Z); k.box('#a8804f', .17, 1, .17, X, y - .1, Z);
      if (i < n && !(open && Math.abs(i - mid) < 1.1 && i >= mid - 1)) { const X2 = X + (x1 - x0) / n / 2, Z2 = Z + (z1 - z0) / n / 2; for (const h of [.35, .7]) k.box('#b98f5c', L / n, .1, .07, X2, H(X2, Z2) + h, Z2, { y: a }); rect(X2, Z2, L / n, .1, a); } } };
  const l = x - w / 2, r = x + w / 2, t = z - d / 2, b = z + d / 2;
  side(l, t, r, t, gate === 'n'); side(l, b, r, b, gate === 's'); side(l, t, l, b, gate === 'w'); side(r, t, r, b, gate === 'e');
}
function treeKit(t) {
  const k = new Kit();
  if (t === 'pine') { k.cyl('#7a4d2b', .22, .22, 1, 0, 0, 0, 6); k.cyl('#2f7a4c', .3, 1.4, 1.7, 0, .8, 0, 8); k.cyl('#3f9460', .01, 1, 1.7, 0, 2.2, 0, 8); }
  else { k.cyl('#7a4d2b', .22, .25, 1.4, 0, 0, 0, 6); k.ball(t === 'oak' ? '#58a848' : '#9ccc50', t === 'oak' ? 1.45 : 1.15, 0, 2.3, 0); }
  return k;
}
