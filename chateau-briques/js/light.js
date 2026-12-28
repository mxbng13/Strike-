// Volume de lumière : propagation de cellule en cellule (2 × 2 tenons × 4 plaques), bloquée par les briques.
import { W, H } from './builder.js';
export const LX = W / 2, LY = H / 4, LZ = W / 2;
export function bakeLight(b) {
  const N = LX * LY * LZ, op = new Uint8Array(N), lamp = new Uint8Array(N), sky = new Uint8Array(N), I = (x, y, z) => (z * LY + y) * LX + x;
  const occ = b.occ;
  for (let z = 0; z < LZ; z++) for (let y = 0; y < LY; y++) for (let x = 0; x < LX; x++) {
    let c = 0; for (let j = 0; j < 4; j++) for (let k = 0; k < 2; k++) { const o = ((y * 4 + j) * W + z * 2 + k) * W + x * 2; c += (occ[o] === 1) + (occ[o + 1] === 1); }
    if (c >= 7) op[I(x, y, z)] = 1;
  }
  const flood = (a, seeds) => { // files par niveau décroissant
    const q = Array.from({ length: 33 }, () => []);
    for (const [i, v] of seeds) if (a[i] < v) { a[i] = v; q[v].push(i); }
    const st = [1, -1, LX, -LX, LX * LY, -LX * LY];
    for (let v = 32; v > 1; v--) for (let n = 0; n < q[v].length; n++) { const i = q[v][n]; if (a[i] !== v) continue;
      const x = i % LX, y = ((i / LX) | 0) % LY, z = (i / (LX * LY)) | 0;
      for (let s = 0; s < 6; s++) { if ((s === 0 && x === LX - 1) || (s === 1 && !x) || (s === 2 && y === LY - 1) || (s === 3 && !y) || (s === 4 && z === LZ - 1) || (s === 5 && !z)) continue;
        const j = i + st[s]; if (!op[j] && a[j] < v - 1) { a[j] = v - 1; q[v - 1].push(j); } } }
  };
  flood(lamp, b.lamps.map(([x, y, z, p]) => { const i = I(Math.min(LX - 1, x >> 1), Math.min(LY - 1, y >> 2), Math.min(LZ - 1, z >> 1)); op[i] = 0; return [i, Math.min(32, p + 4)]; }));
  const ss = [];
  for (let z = 0; z < LZ; z++) for (let x = 0; x < LX; x++) for (let y = LY - 1; y >= 0; y--) { const i = I(x, y, z); if (op[i]) break; sky[i] = 24; ss.push(i); }
  const edge = []; for (const i of ss) { for (const s of [1, -1, LX * LY, -LX * LY]) { const j = i + s; if (j >= 0 && j < N && !op[j] && !sky[j]) { edge.push([i, 25]); break; } } }
  flood(sky, edge);
  const out = new Uint8Array(N * 2);
  for (let i = 0; i < N; i++) {
    let l = lamp[i], s = Math.min(24, sky[i]);
    if (op[i]) { l = s = 0; for (const d of [1, -1, LX, -LX, LX * LY, -LX * LY]) { const j = i + d; if (j >= 0 && j < N && !op[j]) { l = Math.max(l, lamp[j] - 1); s = Math.max(s, Math.min(24, sky[j]) - 2); } } }
    out[i * 2] = Math.min(255, Math.pow(l / 22, 1.6) * 255); out[i * 2 + 1] = Math.pow(s / 24, 1.5) * 255;
  }
  return out;
}
