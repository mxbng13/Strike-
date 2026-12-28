// Moteur de pose : chaque pièce occupe des cellules (tenon × plaque × tenon) ; deux pièces ne peuvent pas se chevaucher.
import { SH, REF, C, PAL } from './parts.js';
// Grille réglable : le château complet utilise 448 × 440, un module seul une grille plus petite.
export const [W, H] = globalThis.GRILLE ?? [448, 440];
export const KIND = { EXT:0, INT:1, FLOOR:2, ROOF:3, FURN:4, FIG:5, GROUND:6, WATER:7 };
const LEN = { b:[12,10,8,6,4,3,2,1], p:[16,12,10,8,6,4,3,2,1], t:[16,8,6,4,3,2,1] };
const WID = { b:[2,1], p:[16,8,6,4,2,1], t:[8,6,2,1] };
export const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export class Builder {
  constructor() {
    this.occ = new Uint8Array(W * W * H);
    this.n = 0; for (const k of ['sh','ref','x','y','z','w','h','d','rot','col','ctx','tag']) this[k] = [];
    this.lamps = []; this.miss = {}; this.level = 0; this.kind = 0; this.where = ''; this.tagv = 0;
  }
  set(level, kind) { this.level = level; this.kind = kind; return this; }
  idx(x, y, z) { return (y * W + z) * W + x; }
  at(x, y, z) { return x < 0 || z < 0 || y < 0 || x >= W || z >= W || y >= H ? 0 : this.occ[(y * W + z) * W + x]; }
  free(x, y, z, w, h, d) {
    if (x < 0 || y < 0 || z < 0 || x + w > W || y + h > H || z + d > W) return false;
    for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++) { const o = (j * W + k) * W; for (let i = x; i < x + w; i++) if (this.occ[o + i]) return false; }
    return true;
  }
  mark(x, y, z, w, h, d, v) {
    for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let k = Math.max(0, z); k < Math.min(W, z + d); k++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) {
      const o = (j * W + k) * W + i; if (v === 2 ? !this.occ[o] : v === 0 ? this.occ[o] === 2 : true) this.occ[o] = v; }
  }
  push(sh, ref, x, y, z, w, h, d, col, rot) {
    this.sh.push(sh); this.ref.push(ref); this.x.push(x); this.y.push(y); this.z.push(z); this.w.push(w); this.h.push(h); this.d.push(d);
    this.rot.push(rot); this.col.push(col); this.ctx.push((this.level + 2) * 8 + this.kind); this.tag.push(this.tagv); this.n++;
  }
  // Pose stricte : renvoie false (et le note) si la place est prise.
  place(sh, key, x, y, z, w, h, d, col, rot = 0, solid = 1) {
    if (!this.free(x, y, z, w, h, d)) { if (this.where) this.miss[this.where] = (this.miss[this.where] || 0) + 1; return false; }
    this.push(sh, REF[key], x, y, z, w, h, d, col, rot);
    if (solid) this.mark(x, y, z, w, h, d, solid);
    return true;
  }
  ghost(sh, key, x, y, z, w, h, d, col, rot = 0) { this.push(sh, REF[key], x, y, z, w, h, d, col, rot); }
  // Remplit une couche (masque de cellules) avec les plus grandes pièces du catalogue, joints décalés d'une assise à l'autre.
  layer(type, x0, z0, w, d, y, mask, color, o = {}) {
    const h = type === 'b' ? 3 : 1, par = o.par ?? (((y / h) | 0) & 1), L = o.L ?? (type === 'b' ? 4 : 8), ph = par ? L >> 1 : 0;
    const g = new Uint8Array(w * d), sh = type === 't' ? SH.TILE : SH.BOX, maxW = o.maxW ?? 16;
    let any = 0;
    for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) { const X = x0 + i, Z = z0 + k;
      if ((!mask || mask(X, Z)) && this.free(X, y, Z, 1, h, 1)) { g[k * w + i] = 1; any++; } }
    if (!any) return 0;
    const ok = (i, k, a, b) => { if (i + a > w || k + b > d) return false; for (let q = k; q < k + b; q++) for (let p = i; p < i + a; p++) if (!g[q * w + p]) return false; return true; };
    const lim = (c) => L - (((c + ph) % L) + L) % L;
    for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) {
      if (!g[k * w + i]) continue;
      const lx = lim(x0 + i), lz = lim(z0 + k); let best = 0, ba = 1, bb = 1;
      for (const wd of WID[type]) { if (wd > maxW) continue;
        for (const ln of LEN[type]) { if (ln < wd || REF[type + wd + 'x' + ln] === undefined) continue; const s = wd * ln;
          if (s * (par ? 1 : 1.5) > best && ln <= lx && wd <= lz && ok(i, k, ln, wd)) { best = s * (par ? 1 : 1.5); ba = ln; bb = wd; }
          if (s * (par ? 1.5 : 1) > best && wd <= lx && ln <= lz && ok(i, k, wd, ln)) { best = s * (par ? 1.5 : 1); ba = wd; bb = ln; } } }
      for (let q = k; q < k + bb; q++) for (let p = i; p < i + ba; p++) g[q * w + p] = 0;
      const X = x0 + i, Z = z0 + k, col = typeof color === 'function' ? color(X, Z, y) : Array.isArray(color) ? color[(hash(X, y, Z) * color.length) | 0] : color;
      this.push(sh, REF[type + Math.min(ba, bb) + 'x' + Math.max(ba, bb)], X, y, Z, ba, h, bb, col, 0);
      this.mark(X, y, Z, ba, h, bb, 1);
    }
    return any;
  }
  lamp(x, y, z, p = 15) { this.lamps.push([x, y, z, p]); }
}

// Repère local d'une pièce : u = le long du mur de la porte, v = profondeur, y en plaques (0 = niveau de la tuile de sol).
const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export class Frame {
  constructor(b, o, u, v, y, U, V, H = 34) { Object.assign(this, { bd: b, o, u, v, y, U, V, H, late: [] }); this.root = this; }
  cell(a, c) { return [this.o[0] + this.u[0] * a + this.v[0] * c, this.o[1] + this.u[1] * a + this.v[1] * c]; }
  rect(a, c, da, dc) { const p = this.cell(a, c), q = this.cell(a + da - 1, c + dc - 1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.abs(p[0] - q[0]) + 1, Math.abs(p[1] - q[1]) + 1]; }
  sub(a, c, dir, w, d) { // sous-repère de face w × profondeur d, tourné vers dir (0:+v 1:+u 2:-v 3:-u)
    const { u, v } = this, n = t => [-t[0], -t[1]];
    const [oo, uu, vv] = dir === 0 ? [this.cell(a, c), u, v] : dir === 2 ? [this.cell(a + w - 1, c + d - 1), n(u), n(v)]
      : dir === 1 ? [this.cell(a, c + w - 1), n(v), u] : [this.cell(a + d - 1, c), v, n(u)];
    const f = new Frame(this.bd, oo, uu, vv, this.y, w, d, this.H); f.root = this.root; return f;
  }
  wall(s, pos, w, d) { return s === 'd' ? this.sub(pos, 0, 0, w, d) : s === 'f' ? this.sub(pos, this.V - d, 2, w, d) : s === 'l' ? this.sub(0, pos, 1, w, d) : this.sub(this.U - d, pos, 3, w, d); }
  rot(dir) { const [a, c] = DIR[dir], x = this.u[0] * a + this.v[0] * c, z = this.u[1] * a + this.v[1] * c; return z > 0 ? 0 : x > 0 ? 1 : z < 0 ? 2 : 3; }
  put(sh, key, a, c, y, da, dc, h, col, dir = 0, solid = 1) { const [x, z, w, d] = this.rect(a, c, da, dc); return this.bd.place(sh, key, x, this.y + y, z, w, h, d, col, this.rot(dir), solid); }
  fill(t, a, c, y, da, dc, col, strict = 1) { const [x, z, w, d] = this.rect(a, c, da, dc), h = t === 'b' ? 3 : 1;
    if (strict && !this.bd.free(x, this.y + y, z, w, h, d)) { if (this.bd.where) this.bd.miss[this.bd.where] = (this.bd.miss[this.bd.where] || 0) + 1; return; }
    this.bd.layer(t, x, z, w, d, this.y + y, null, col, { L: 1024 }); }
  b(a, c, y, da, dc, n, col) { for (let i = 0; i < n; i++) this.fill('b', a, c, y + i * 3, da, dc, col); }
  p(a, c, y, da, dc, col) { this.fill('p', a, c, y, da, dc, col); }
  t(a, c, y, da, dc, col, strict = 0) { this.fill('t', a, c, y, da, dc, col, strict); }
  r(a, c, y, n, col) { for (let i = 0; i < n; i++) this.put(SH.CYL, 'r1', a, c, y + i * 3, 1, 1, 3, col); }
  r2(a, c, y, n, col) { for (let i = 0; i < n; i++) this.put(SH.CYL, 'r2', a, c, y + i * 3, 2, 2, 3, col); }
  rp(a, c, y, col) { this.put(SH.CYL, 'rp1', a, c, y, 1, 1, 1, col); }
  rp2(a, c, y, col, t = 0) { this.put(t ? SH.CYLT : SH.CYL, t ? 'rt2' : 'rp2', a, c, y, 2, 2, 1, col); }
  cone(a, c, y, col) { this.put(SH.CONE, 'c1', a, c, y, 1, 1, 3, col); }
  cone2(a, c, y, col) { this.put(SH.CONE, 'c2', a, c, y, 2, 2, 6, col); }
  slope(a, c, y, w, dir, col) { const s = dir & 1; this.put(SH.SLOPE, 's2x' + w, a, c, y, s ? 2 : w, s ? w : 2, 3, col, dir); }
  chz(a, c, y, dir, col) { this.put(SH.SLOPE, 'ch1x1', a, c, y, 1, 1, 2, col, dir); }
  light(a, c, y, p) { const [x, z] = this.cell(a, c); this.bd.lamp(x, this.y + y, z, p); }
  flame(a, c, y, col = C.feu, p = 13) { this.cone(a, c, y, col); this.light(a, c, y + 1, p); }
  fence(a, c, y, along, col) { this.put(SH.FENCE, 'fe', a, c, y, along ? 4 : 1, along ? 1 : 4, 6, col, along ? 0 : 1); }
}
export { PAL, C, SH };
