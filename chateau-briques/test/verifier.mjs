// Contrôle du module : chevauchements, pièces refusées, appuis, liaison au socle.   node test/verifier.mjs
globalThis.GRILLE = [168, 180];
const { Builder, W, H, KIND } = await import('../js/builder.js'); const { SH, REFS, PAL } = await import('../js/parts.js');
const { buildHall, steps, ownerGrid, stageOf, STAGES } = await import('../js/hall.js');
const b = new Builder(); for (const _ of buildHall(b)); const { step, list } = steps(b), g = ownerGrid(b);
const real = i => (b.ctx[i] & 7) !== KIND.FIG && b.sh[i] !== SH.GLASS;
let over = 0, n = 0; const cnt = new Int32Array(b.n); for (const v of g) if (v >= 0) cnt[v]++;
for (let i = 0; i < b.n; i++) if (real(i)) { n++; if (cnt[i] !== b.w[i] * b.h[i] * b.d[i]) over++; }
const par = Int32Array.from({ length: b.n }, (_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
const below = new Uint8Array(b.n);
for (let i = 0; i < b.n; i++) if (real(i)) { if (!b.y[i]) below[i] = 1; for (let z = b.z[i]; z < b.z[i] + b.d[i]; z++) for (let x = b.x[i]; x < b.x[i] + b.w[i]; x++) if (b.y[i]) { const j = g[((b.y[i] - 1) * W + z) * W + x]; if (j >= 0) { par[find(i)] = find(j); if (step[j] <= step[i]) below[i] = 1; } } }
const root = find(0), off = {}, hang = {}; let o = 0, hg = 0;
const lab = i => `${STAGES[stageOf(b, i)]} | ${REFS[b.ref[i]].nom} | y${b.y[i]}`;
for (let i = 0; i < b.n; i++) if (real(i)) { if (find(i) !== root) { o++; const k = lab(i); (off[k] ??= []).push([b.x[i] - 36, b.z[i] - 52].join()); } else if (!below[i]) { hg++; const k = STAGES[stageOf(b, i)]; hang[k] = (hang[k] || 0) + 1; if (process.argv[2]) console.log('sous:', lab(i), b.x[i] - 36, b.z[i] - 52); } }
console.log({ pieces: n, etapes: list.length, chevauchements: over, refusees: b.miss, nonReliees: o, poseesParDessous: hg, hang, figurines: b.figs, lampes: b.lamps.length });
Object.entries(off).slice(0, 40).forEach(([k, v]) => console.log(k, v.length, v.slice(0, 5).join(' ')));
process.exitCode = over || o ? 1 : 0;
