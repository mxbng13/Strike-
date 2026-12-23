// Le monde : relief, plan du village, obstacles et recherche de chemin.
// Axes : x vers l'est, z vers le sud (vers la caméra), y vers le haut.
export const S = 78;               // demi-taille de la carte
export const WATER = -0.6;         // niveau de l'eau
export const SQUARE = { x: 0, z: 22 };
export const CASTLE = { x: 0, z: -34, y: 6, half: 14 };
export const BRIDGE = { z0: -5.4, z1: 5.4, half: 2 };

let seed = 7;
export function rnd(a = 0, b = 1) {   // hasard reproductible : le village est toujours le même
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a);
}
export const pick = (l) => l[Math.floor(rnd() * l.length)];
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export const riverZ = (x) => 4 * Math.sin(x * 0.07);
const MOUNDS = [[-46, -22, 5, 15], [46, -26, 6, 16], [40, 37, 2.6, 13], [-50, 8, 2.5, 10]];

export function height(x, z) {
  let h = 0;
  for (const [mx, mz, mh, r] of MOUNDS) h += mh * (1 - smooth(r * 0.25, r, Math.hypot(x - mx, z - mz)));
  // plateau du château, avec falaise et rampe d'accès au sud
  const dx = Math.abs(x - CASTLE.x), dz = Math.abs(z - CASTLE.z);
  const d = Math.pow(Math.pow(dx, 8) + Math.pow(dz, 8), 1 / 8);
  let c = 1 - smooth(17.5, 22, d);
  if (z > CASTLE.z) c = lerp(Math.min(1, Math.max(0, (-6.5 - z) / 10)), c, smooth(2.6, 4.6, dx));
  h = Math.max(h, c * CASTLE.y);
  h = lerp(h, -1.8, 1 - smooth(2.2, 4.6, Math.abs(z - riverZ(x))));
  return h;
}
const onBridge = (x, z) => Math.abs(x) < BRIDGE.half && z > BRIDGE.z0 && z < BRIDGE.z1;
export const deckY = (z) => 0.12 + 0.75 * Math.cos((z / BRIDGE.z1) * Math.PI / 2);
export const groundY = (x, z) => onBridge(x, z) ? Math.max(deckY(z), height(x, z)) : height(x, z);
export const slope = (x, z) => Math.hypot(height(x + 0.4, z) - height(x - 0.4, z), height(x, z + 0.4) - height(x, z - 0.4)) / 0.8;

// ---- plan -------------------------------------------------------------
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
const ring = [25, 65, 115, 155, 205, 245, 295, 335].map((a) => {
  const r = a * Math.PI / 180, x = 15 * Math.cos(r), z = SQUARE.z + 15 * Math.sin(r);
  return { x, z, ry: face(x, z, 0, SQUARE.z) };
});
const ROOFS = ['#c4512f', '#b3432c', '#cf6a35', '#a83d33', '#7a5a8c', '#3f7f86'];
const kinds = ['tavern', 'house', 'bakery', 'house', 'house', 'forge', 'house', 'house'];
export const HOUSES = [
  ...ring.map((r, i) => ({ ...r, w: 6 + (i % 3) * 0.5, d: 5.2, h: i % 2 ? 2.9 : 4.6, kind: kinds[i] })),
  { x: 25, z: 16.8, ry: 0, w: 6.4, d: 5, h: 2.9 }, { x: 24, z: 27.4, ry: Math.PI, w: 6.6, d: 5.2, h: 4.4 },
  { x: 34, z: 16.4, ry: 0, w: 6, d: 5, h: 4.4 }, { x: 43, z: 17, ry: 0, w: 5.6, d: 4.8, h: 2.8 },
  { x: -24.5, z: 27.6, ry: Math.PI, w: 6.4, d: 5.2, h: 4.4 }, { x: -36, z: 16.6, ry: 0, w: 6, d: 5, h: 2.9 },
  { x: -7, z: 43.5, ry: Math.PI / 2, w: 6, d: 5, h: 4.4 }, { x: 7, z: 43.5, ry: -Math.PI / 2, w: 6, d: 5, h: 2.9 },
  { x: 7.4, z: 52, ry: -Math.PI / 2, w: 6, d: 5, h: 4.2 }, { x: -7, z: 52, ry: Math.PI / 2, w: 5.6, d: 4.8, h: 2.8 },
  { x: -34, z: -17.5, ry: 0.5, w: 5.4, d: 4.6, h: 2.7, kind: 'cabin' },
].map((h, i) => ({ kind: 'house', roof: ROOFS[(i * 5 + 1) % ROOFS.length], ...h }));

export const CHURCH = { x: -24.5, z: 11.5, w: 6.4, d: 10 };
export const MILL = { x: 23, z: 9.9, w: 6, d: 4.6 };           // moulin à eau
export const WINDMILL = { x: 40, z: 37, r: 2.8 };
export const BARN = { x: -43, z: 29, w: 7, d: 6, ry: Math.PI / 2 };
export const FIELDS = [
  { x: -30, z: 38, w: 13, d: 9, crop: 'wheat' }, { x: -17.5, z: 47.5, w: 10, d: 9, crop: 'cabbage' }, { x: -31, z: 49, w: 9, d: 7, crop: 'pumpkin' },
];
export const PASTURE = { x: 22, z: 44, w: 15, d: 11 };
export const STONES = { x: 35, z: -17, r: 5 };
export const PATHS = [
  { w: 3, p: [[0, 5], [0, 14], [0, 32], [0.4, 46], [0, 60], [0, 79]] },
  { w: 2.8, p: [[7, 22], [20, 22.4], [32, 21.6], [46, 22.5], [58, 20], [79, 20]] },
  { w: 2.8, p: [[-7, 22], [-20, 22.4], [-32, 22], [-40, 24], [-42, 25]] },
  { w: 2.8, p: [[-32, 22], [-46, 21], [-60, 20], [-79, 20]] },
  { w: 2, p: [[29, 22], [33, 26], [37, 32.5]] },
  { w: 1.8, p: [[-22, 23], [-21, 30], [-22, 38], [-24, 44]] },
  { w: 3.4, p: [[0, -5], [0, -12], [0, -21]] },
  { w: 1.8, p: [[0, -6], [-12, -9], [-22, -10.5], [-32, -14]] },
  { w: 1.8, p: [[0, -6], [12, -5.4], [23, -7], [31, -13]] },
  { w: 1.6, p: [[8, 14], [16, 11], [20, 13.6], [22, 13]] },
];
export function pathDist(x, z) {      // distance au bord du chemin le plus proche
  let best = 1e9;
  for (const { w, p } of PATHS) for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], bx = p[i][0] - ax, bz = p[i][1] - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
    best = Math.min(best, Math.hypot(x - ax - bx * t, z - az - bz * t) - w / 2);
  }
  return best;
}
// Lieux nommés (nom affiché quand le héros y entre)
export const PLACES = [
  { n: 'Château de Valbourg', x: 0, z: -34, r: 16 }, { n: 'Pont de pierre', x: 0, z: 0, r: 5.5 },
  { n: 'Grand-place', x: 0, z: 22, r: 9 }, { n: 'Église Saint-Aubin', x: -24.5, z: 13, r: 8 },
  { n: 'Moulin à eau', x: 23, z: 10.5, r: 5.5 }, { n: 'Moulin à vent', x: 39, z: 35, r: 8 },
  { n: 'Bergerie', x: 22, z: 44, r: 10 }, { n: 'Champs du sud', x: -26, z: 43, r: 11 },
  { n: 'Route du sud', x: 0, z: 70, r: 9 }, { n: 'Cabane du bûcheron', x: -34, z: -16, r: 7 },
  { n: 'Pierres anciennes', x: 35, z: -17, r: 8 }, { n: 'Village de Valbourg', x: 0, z: 26, r: 38 },
];

// ---- obstacles et chemins ---------------------------------------------
const N = S * 2 + 1, blocked = new Uint8Array(N * N);
const id = (i, j) => j * N + i, cell = (v) => Math.min(N - 1, Math.max(0, Math.round(v) + S));
const obstacles = [];
export const circle = (x, z, r) => obstacles.push([x, z, r]);
export const rect = (x, z, w, d, ry = 0) => obstacles.push([x, z, w / 2, d / 2, Math.cos(ry), Math.sin(ry)]);
export function near(x, z, m) {       // un obstacle à moins de m ?
  return obstacles.some((o) => {
    const dx = x - o[0], dz = z - o[1];
    if (o.length === 3) return dx * dx + dz * dz < (o[2] + m) ** 2;
    return Math.abs(dx * o[4] - dz * o[5]) < o[2] + m && Math.abs(dx * o[5] + dz * o[4]) < o[3] + m;
  });
}
export function bakeGrid() {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i - S, z = j - S;
    const special = onBridge(x, z);
    blocked[id(i, j)] = near(x, z, 0.35) || (!special && (height(x, z) < -0.35 || slope(x, z) > 0.85)) ? 1 : 0;
  }
}
export const free = (x, z) => !blocked[id(cell(x), cell(z))];
function clear(ax, az, bx, bz) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 4);
  for (let k = 0; k <= n; k++) if (!free(lerp(ax, bx, k / n), lerp(az, bz, k / n))) return false;
  return true;
}
/** A* sur la grille ; si le but est inaccessible, va au point accessible le plus proche. */
export function findPath(x0, z0, x1, z1) {
  const s = id(cell(x0), cell(z0)), gi = cell(x1), gj = cell(z1), goal = id(gi, gj);
  const g = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N);
  const heap = [];
  const push = (f, n) => { let c = heap.push([f, n]) - 1; while (c && heap[(c - 1) >> 1][0] > heap[c][0]) { const p = (c - 1) >> 1; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; let c = 0; for (;;) { let m = c; for (const k of [2 * c + 1, 2 * c + 2]) if (k < heap.length && heap[k][0] < heap[m][0]) m = k; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } }
    return top[1];
  };
  const H = (n) => Math.hypot((n % N) - gi, ((n / N) | 0) - gj);
  let best = s; g[s] = 0; push(H(s), s);
  while (heap.length) {
    const n = pop(); if (done[n]) continue; done[n] = 1;
    if (H(n) < H(best)) best = n;
    if (n === goal) break;
    const i = n % N, j = (n / N) | 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if ((!a && !b) || i + a < 0 || j + b < 0 || i + a >= N || j + b >= N) continue;
      const m = id(i + a, j + b);
      if (blocked[m] || (a && b && (blocked[id(i + a, j)] || blocked[id(i, j + b)]))) continue;
      const c = g[n] + (a && b ? 1.414 : 1);
      if (c < g[m]) { g[m] = c; from[m] = n; push(c + H(m), m); }
    }
  }
  const raw = []; for (let n = best; n !== -1; n = from[n]) raw.unshift([(n % N) - S, ((n / N) | 0) - S]);
  if (best === goal) raw[raw.length - 1] = [x1, z1];
  const out = []; let k = 0;            // lissage : on coupe droit quand la voie est libre
  while (k < raw.length - 1) { let m = raw.length - 1; while (m > k + 1 && !clear(...raw[k], ...raw[m])) m--; out.push(raw[m]); k = m; }
  return out;
}
