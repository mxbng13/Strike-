// Lampes murales et objets posés dans les couloirs (et réutilisés dans les pièces).
import * as THREE from 'three';
import { H } from './outils.js';

export function plante(C, M, x, y, z, n, taille, graine, bornes = [-9, 9]) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + graine, l = taille * (0.65 + 0.35 * Math.abs(Math.sin(i * 7.3))), ouv = 0.25 + 0.75 * (i / n);
    const g = new THREE.PlaneGeometry(1, 1, 2, 8), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const t = p.getY(k) + 0.5, w = p.getX(k) * taille * 0.13 * Math.sin(Math.PI * Math.min(1, t * 0.88 + 0.1));
      p.setXYZ(k, w, l * (t * (1.25 - ouv * 0.45) - ouv * 0.65 * t * t) + Math.abs(w) * 0.35, l * ouv * t * 0.8);
    }
    g.computeVertexNormals(); g.rotateY(a); g.computeBoundingBox();
    const d = Math.max(0, bornes[0] - x - g.boundingBox.min.x) - Math.max(0, x + g.boundingBox.max.x - bornes[1]);
    if (Math.abs(d) < 0.06) C.poser(g.translate(x + d, y, z), M.feuille);
  }
}

// x, z : position de la lampe ; s : côté du mur
export const LAMPES = {
  applique(C, M, s, z, mur) {
    const x = s * 1.28;
    mur(M.laiton, z, 1.9, 0.012, 0.11, 0.42, 0.024, 0.01); mur(M.laiton, z, 1.76, 0.07, 0.025, 0.02, 0.1, 0.006);
    C.cyl(M.laiton, x, 1.775, z, 0.055, 0.03, 0.05); C.cyl(M.verre, x, 1.935, z, 0.047, 0.047, 0.26); C.cyl(M.laiton, x, 2.07, z, 0.06, 0.06, 0.014); C.cyl(M.laiton, x, 2.09, z, 0.02, 0.055, 0.04);
    for (let k = 0; k < 6; k++) C.cyl(M.laiton, x + Math.cos(k * 1.047) * 0.054, 1.935, z + Math.sin(k * 1.047) * 0.054, 0.004, 0.004, 0.26, 6);
  },
  globe(C, M, s, z, mur) {
    C.poser(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 24).rotateZ(1.5708).translate(s * 1.39, 1.86, z), M.laiton); mur(M.laiton, z, 1.86, 0.07, 0.02, 0.02, 0.14, 0.008);
    C.cyl(M.laiton, s * 1.26, 1.87, z, 0.045, 0.03, 0.05); C.boule(M.verre, s * 1.26, 1.98, z, 0.1);
  },
  neon(C, M, s, z, mur) {
    for (const k of [-0.09, 0, 0.09]) { mur(M.metal, z + k, 1.8, 0.015, 0.05, 1.1, 0.03, 0.01); C.cyl(M.verre, s * 1.355, 1.8, z + k, 0.014, 0.014, 1.02, 12); }
  },
  torche(C, M, s, z, mur) {
    mur(M.fer, z, 1.66, 0.012, 0.09, 0.26, 0.024, 0.006); mur(M.fer, z, 1.66, 0.08, 0.02, 0.02, 0.14);
    const x = s * 1.25; C.cyl(M.bois, x, 1.66, z, 0.03, 0.018, 0.42, 12); C.poser(new THREE.TorusGeometry(0.04, 0.009, 8, 20).rotateX(1.5708).translate(x, 1.7, z), M.fer); C.cyl(M.fer, x, 1.87, z, 0.06, 0.035, 0.07, 14);
    C.poser(new THREE.LatheGeometry([[0.001, 0], [0.045, 0.03], [0.05, 0.08], [0.028, 0.16], [0.001, 0.25]].map((p) => new THREE.Vector2(...p)), 14).translate(x, 1.89, z), M.verre);
  },
  lanterne(C, M, s, z, mur) {
    const x = s * 1.22; mur(M.fer, z, 2.24, 0.1, 0.02, 0.02, 0.2); mur(M.fer, z, 2.18, 0.012, 0.05, 0.18, 0.02, 0.005); C.cyl(M.fer, x, 2.2, z, 0.003, 0.003, 0.08, 6);
    C.boule(M.verre, x, 1.98, z, 0.13, 1.25); for (const y of [-0.16, 0.16]) C.cyl(M.bois, x, 1.98 + y, z, 0.06, 0.06, 0.025);
    for (let k = -3; k <= 3; k++) { const r = 0.131 * Math.sqrt(1 - (k / 4.4) ** 2); C.poser(new THREE.TorusGeometry(r, 0.0025, 5, 26).rotateX(1.5708).translate(x, 1.98 + k * 0.037, z), M.bois); }
  },
  bougies(C, M, s, z, mur) {
    mur(M.laiton, z, 1.86, 0.012, 0.13, 0.3, 0.024, 0.01);
    for (const k of [-1, 0, 1]) {
      const x = s * (k ? 1.29 : 1.24), y = 1.82 + (k ? 0 : 0.05), a = z + k * 0.13; C.boite(M.laiton, s * 1.32, y - 0.02, z + k * 0.065, 0.015, 0.015, 0.14); C.boite(M.laiton, s * 1.32, y - 0.02, a, 0.13, 0.014, 0.014);
      C.cyl(M.laiton, x, y, a, 0.036, 0.016, 0.03); C.cyl(M.blanc, x, y + 0.08, a, 0.014, 0.014, 0.14, 12); C.boule(M.verre, x, y + 0.18, a, 0.015, 2.2, 10);
    }
  },
  cristal(C, M, s, z, mur) {
    mur(M.laiton, z, 1.92, 0.015, 0.16, 0.16, 0.03, 0.01);
    for (let k = 0; k < 9; k++) { const a = k * 2.4, r = k ? 0.055 : 0; C.poser(new THREE.OctahedronGeometry(0.05).scale(0.5, 1.5 + (k % 3) * 0.6, 0.5).translate(s * 1.29 + Math.cos(a) * r * 0.8, 1.95 - (k % 4) * 0.035, z + Math.sin(a) * r * 1.6), M.verre); }
  },
};

const V2 = (p) => p.map((k) => new THREE.Vector2(...k));
const console_ = (C, M, x, z) => {
  C.boite(M.marbre, x, 0.83, z, 0.3, 0.035, 0.8, 0.008); C.boite(M.bois, x, 0.765, z, 0.25, 0.09, 0.72, 0.006, H);
  for (const k of [-1, 1]) for (const j of [-1, 1]) C.cyl(M.bois, x + j * 0.1, 0.36, z + k * 0.32, 0.02, 0.011, 0.72, 12);
};
const socle = (C, M, x, z, h = 0.9) => { C.boite(M.marbre, x, 0.04, z, 0.36, 0.08, 0.36, 0.008); C.boite(M.marbre, x, h / 2, z, 0.28, h, 0.28, 0.006); C.boite(M.marbre, x, h, z, 0.34, 0.05, 0.34, 0.008); return h + 0.025; };
// Chaque objet tient dans un cercle d'environ 25 cm ; b = limites en x pour les feuilles.
export const OBJETS = {
  plante(C, M, x, z, g, b) { C.tour(M.ceramique, x, 0, z, [[0.001, 0], [0.11, 0], [0.13, 0.03], [0.17, 0.2], [0.18, 0.36], [0.165, 0.385], [0.16, 0.33]]); C.cyl(M.noir, x, 0.33, z, 0.16, 0.16, 0.01); plante(C, M, x, 0.33, z, 30, 0.85, g, b); },
  vase(C, M, x, z, g, b) { console_(C, M, x, z); C.tour(M.ceramique, x, 0.848, z, [[0.001, 0], [0.05, 0], [0.085, 0.07], [0.09, 0.13], [0.04, 0.22], [0.05, 0.29], [0.03, 0.25]]); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.03 + k * 0.009, y = 1.3 + (k % 3) * 0.06; C.cyl(M.feuille, x + Math.cos(a) * r * 0.5, 1.2, z + Math.sin(a) * r * 0.5, 0.003, 0.003, 0.24, 5); C.boule(k % 2 ? M.deco : M.tissu, x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0.036, 0.8, 12); } plante(C, M, x, 1.1, z, 8, 0.24, g, b); },
  buste(C, M, x, z) { const y = socle(C, M, x, z, 0.95); C.tour(M.blanc, x, y, z, [[0.001, 0], [0.08, 0], [0.05, 0.05], [0.13, 0.12], [0.14, 0.2], [0.05, 0.27], [0.045, 0.32]]); C.boule(M.blanc, x, y + 0.4, z, 0.085, 1.28); C.boite(M.blanc, x - Math.sign(x) * 0.085, y + 0.39, z, 0.03, 0.045, 0.022, 0.008); C.boule(M.blanc, x + Math.sign(x) * 0.015, y + 0.45, z, 0.09, 0.95); },
  sculpture(C, M, x, z, g) { const y = socle(C, M, x, z, 0.8); C.poser((g % 2 ? new THREE.TorusKnotGeometry(0.11, 0.032, 90, 12, 2 + g % 3, 3) : new THREE.IcosahedronGeometry(0.16, 0)).translate(x, y + 0.2, z), M.laiton); },
  cristaux(C, M, x, z) { for (let k = 0; k < 9; k++) { const a = k * 2.4, h = 0.25 + (k * 37 % 10) / 12, r = 0.17 * Math.sqrt(k / 9); C.poser(new THREE.CylinderGeometry(0.02, 0.055, h, 6).translate(0, h / 2, 0).rotateX(Math.sin(a) * r * 2).rotateZ(-Math.cos(a) * r * 2).translate(x + Math.cos(a) * r, 0, z + Math.sin(a) * r), k % 3 ? M.cristal : M.verre2); } },
  tonneau(C, M, x, z) { for (const [y, d] of [[0, 0]]) { C.tour(M.bois, x, y, z + d, [[0.001, 0], [0.18, 0.001], [0.225, 0.35], [0.18, 0.7], [0.001, 0.701]]); for (const [h, r] of [[0.1, 0.197], [0.25, 0.219], [0.45, 0.219], [0.6, 0.197]]) C.poser(new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.035, 32, 1, true).translate(x, h, z), M.fer); C.cyl(M.bois, x, 0.7, z, 0.17, 0.17, 0.02, 28); } },
  caisses(C, M, x, z) { for (const [y, w, dz] of [[0, 0.4, 0], [0.4, 0.28, 0.04]]) { C.boite(M.bois, x, y + w / 2, z + dz, w - 0.03, w - 0.03, w - 0.03); for (const a of [-1, 1]) for (const b of [-1, 1]) { C.boite(M.bois, x + a * (w / 2 - 0.02), y + w / 2, z + dz + b * (w / 2 - 0.02), 0.04, w, 0.04, 0.004); C.boite(M.bois, x + a * (w / 2 - 0.02), y + w / 2 + b * (w / 2 - 0.02), z + dz, 0.04, 0.04, w, 0.004, H); C.boite(M.bois, x, y + w / 2 + a * (w / 2 - 0.02), z + dz + b * (w / 2 - 0.02), w, 0.04, 0.04, 0.004, H); } } },
  jarre(C, M, x, z) { C.tour(M.ceramique, x, 0, z, [[0.001, 0], [0.09, 0], [0.2, 0.25], [0.2, 0.45], [0.09, 0.68], [0.085, 0.76], [0.13, 0.82], [0.1, 0.8], [0.06, 0.7]]); for (const y of [0.3, 0.42]) C.poser(new THREE.TorusGeometry(0.207, 0.007, 8, 36).rotateX(1.5708).translate(x, y, z), M.laiton); for (const s of [-1, 1]) C.poser(new THREE.TorusGeometry(0.07, 0.014, 8, 20, 3.6).rotateZ(s > 0 ? -1.8 : 1.35).rotateY(1.5708).translate(x, 0.63, z + s * 0.12), M.ceramique); },
  champignons(C, M, x, z) { for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.18 * Math.sqrt(k / 7), h = 0.62 - k * 0.075, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, c = 0.16 - k * 0.014; C.cyl(M.blanc, X, h / 2, Z, 0.022, 0.034, h, 12); C.poser(new THREE.SphereGeometry(c, 24, 10, 0, 6.2832, 0, 1.6).scale(1, 0.72, 1).translate(X, h - 0.02, Z), k % 2 ? M.verre2 : M.rouge); for (let q = 0; q < 6; q++) C.boule(M.blanc, X + Math.cos(q * 1.05 + k) * c * 0.66, h + c * 0.5, Z + Math.sin(q * 1.05 + k) * c * 0.66, c * 0.12, 0.6, 8); } },
  cactus(C, M, x, z) { C.tour(M.terre, x, 0, z, [[0.001, 0], [0.12, 0], [0.17, 0.26], [0.18, 0.3], [0.15, 0.3], [0.14, 0.26]]); C.cyl(M.noir, x, 0.26, z, 0.145, 0.145, 0.01); const c = (X, y, Z, r, h) => C.poser(new THREE.CapsuleGeometry(r, h, 6, 14).translate(X, y + h / 2 + r * 0.4, Z), M.feuille); c(x, 0.26, z, 0.08, 0.8); for (const [s, y] of [[1, 0.62], [-1, 0.8]]) { C.poser(new THREE.CapsuleGeometry(0.045, 0.12, 6, 12).rotateX(1.5708).translate(x, y, z + s * 0.12), M.feuille); c(x, y - 0.03, z + s * 0.19, 0.045, 0.22); } C.boule(M.tissu, x, 1.2, z, 0.045); },
  sapin(C, M, x, z) { C.cyl(M.bois, x, 0.1, z, 0.04, 0.05, 0.2); for (let k = 0; k < 5; k++) C.poser(new THREE.ConeGeometry(0.26 - k * 0.045, 0.42, 16).translate(x, 0.4 + k * 0.24, z), M.feuille); for (let k = 0; k < 22; k++) { const t = k / 22, a = k * 2.4, r = 0.235 * (1 - t) + 0.02; C.boule([M.rouge, M.laiton, M.verre][k % 3], x + Math.cos(a) * r, 0.25 + t * 1.12, z + Math.sin(a) * r, 0.022, 1, 10); } C.poser(new THREE.OctahedronGeometry(0.06).translate(x, 1.62, z), M.verre); },
  livres(C, M, x, z, g) { const s = Math.sign(x), l = 0.95, d = 0.26; for (const k of [-1, 1]) C.boite(M.bois, x, 0.95, z + k * l / 2, d, 1.9, 0.03, 0.004); C.boite(M.bois, x + s * 0.12, 0.95, z, 0.015, 1.9, l); for (let y = 0; y < 6; y++) { C.boite(M.bois, x, 0.05 + y * 0.365, z, d, 0.025, l, 0.003, H); if (y < 5) for (let p = -l / 2 + 0.03, i = 0; p < l / 2 - 0.05; i++) { const e = 0.022 + (i * 31 + y * 17 + g) % 7 * 0.004, h = 0.2 + (i * 13 + y * 7 + g) % 6 * 0.02; C.boite([M.rouge, M.tissu, M.deco, M.ceramique, M.noir][(i * 7 + y * 3 + g) % 5], x, 0.065 + y * 0.365 + h / 2, z + p + e / 2, 0.17, h, e - 0.002); p += e; } } },
  serveur(C, M, x, z) { C.boite(M.noir, x, 0.95, z, 0.3, 1.9, 0.6, 0.01); const f = x - Math.sign(x) * 0.152; for (let k = 0; k < 14; k++) { C.boite(M.metal, f, 0.14 + k * 0.125, z, 0.012, 0.1, 0.54, 0.004); for (let q = 0; q < 5; q++) if ((k * 7 + q * 3) % 4) C.boite(q % 3 ? M.verre : M.verre2, f - Math.sign(x) * 0.007, 0.14 + k * 0.125, z - 0.22 + q * 0.035, 0.003, 0.012, 0.018); } },
  valises(C, M, x, z) { for (const [y, w, h, m] of [[0, 0.7, 0.22, M.cuir], [0.22, 0.6, 0.19, M.tissu], [0.41, 0.46, 0.16, M.cuir]]) { C.boite(m, x, y + h / 2, z, 0.34, h - 0.008, w, 0.02); for (const k of [-1, 1]) { C.boite(M.bois, x, y + h / 2, z + k * w * 0.3, 0.346, h, 0.03, 0.004); C.boite(M.laiton, x - Math.sign(x) * 0.172, y + h / 2, z + k * w * 0.3, 0.008, 0.04, 0.036, 0.003); } } },
  corail(C, M, x, z) { C.poser(new THREE.DodecahedronGeometry(0.2, 1).scale(1, 0.45, 1).translate(x, 0.05, z), M.pierre); const b = (X, y, Z, ax, az, l, r, n) => { C.poser(new THREE.CapsuleGeometry(r, l, 4, 9).translate(0, l / 2, 0).rotateX(ax).rotateZ(az).translate(X, y, Z), n % 2 ? M.rouge : M.deco); if (n > 0) { const d = new THREE.Vector3(0, l, 0).applyEuler(new THREE.Euler(ax, 0, 0)).applyAxisAngle(new THREE.Vector3(0, 0, 1), az); for (const s of [-1, 1]) b(X + d.x, y + d.y, Z + d.z, ax * 0.5 + s * 0.4, az * 0.5 - s * 0.35, l * 0.75, r * 0.75, n - 1); } }; for (const [a, c] of [[0.2, 0.1], [-0.25, -0.1]]) b(x, 0.1, z + a * 0.3, a, c, 0.26, 0.026, 3); },
  citrouilles(C, M, x, z) { for (const [d, r, y] of [[-0.12, 0.17, 0], [0.2, 0.12, 0], [-0.1, 0.1, 0.27]]) { for (let k = 0; k < 8; k++) C.boule(M.orange, x + Math.cos(k * 0.785) * r * 0.42, y + r * 0.78, z + d + Math.sin(k * 0.785) * r * 0.42, r * 0.62, 1.25, 14); C.cyl(M.feuille, x, y + r * 1.62, z + d, 0.012, 0.022, 0.07, 8); const f = x - Math.sign(x) * r * 1.0; for (const s of [-1, 1]) C.poser(new THREE.ConeGeometry(r * 0.17, r * 0.24, 3).translate(f, y + r, z + d + s * r * 0.36), M.verre); C.boite(M.verre, f, y + r * 0.58, z + d, 0.03, r * 0.14, r * 0.8); } },
  rochers(C, M, x, z) { for (const [a, b, r] of [[0, 0, 0.21], [0.05, 0.26, 0.13], [-0.03, -0.24, 0.1]]) C.poser(new THREE.DodecahedronGeometry(r, 0).scale(1, 1.2, 1).rotateY(b * 9).translate(x + a, r * 0.75, z + b), M.pierre); },
  coffre(C, M, x, z) { C.boite(M.bois, x, 0.17, z, 0.36, 0.34, 0.62, 0.008, H); C.poser(new THREE.CylinderGeometry(0.18, 0.18, 0.62, 26, 1, false, 0, Math.PI).rotateZ(1.5708).rotateY(1.5708).translate(x, 0.35, z), M.bois); for (const k of [-0.27, 0, 0.27]) { C.boite(M.laiton, x, 0.17, z + k, 0.37, 0.345, 0.045, 0.004); C.poser(new THREE.TorusGeometry(0.182, 0.012, 6, 24, Math.PI).rotateY(0).translate(x, 0.35, z + k), M.laiton); } C.boite(M.laiton, x - Math.sign(x) * 0.186, 0.33, z, 0.02, 0.11, 0.08, 0.006); },
  horloge(C, M, x, z) { const f = x - Math.sign(x) * 0.13; C.boite(M.bois, x, 0.2, z, 0.3, 0.4, 0.48, 0.01); C.boite(M.bois, x, 0.95, z, 0.24, 1.2, 0.36, 0.008); C.boite(M.bois, x, 1.75, z, 0.3, 0.5, 0.48, 0.012); C.boite(M.bois, x, 2.03, z, 0.34, 0.06, 0.54, 0.015); C.boite(M.noir, f + Math.sign(x) * 0.008, 0.95, z, 0.012, 1, 0.22); C.cyl(M.laiton, f - Math.sign(x) * 0.004, 1.05, z, 0.005, 0.005, 0.7, 6); const r = (R, m, e) => C.poser(new THREE.CylinderGeometry(R, R, 0.012, 32).rotateZ(1.5708).translate(f - Math.sign(x) * e, 1.76, z), m); r(0.19, M.laiton, 0.02); r(0.17, M.blanc, 0.024); C.poser(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 24).rotateZ(1.5708).translate(f - Math.sign(x) * 0.006, 0.7, z), M.laiton); C.boite(M.noir, f - Math.sign(x) * 0.033, 1.81, z, 0.004, 0.12, 0.01); C.boite(M.noir, f - Math.sign(x) * 0.033, 1.76, z + 0.04, 0.004, 0.01, 0.09); },
  borne(C, M, x, z) { const s = Math.sign(x); C.boite(M.noir, x + s * 0.02, 0.45, z, 0.32, 0.9, 0.56, 0.01); C.boite(M.tissu, x + s * 0.08, 1.3, z, 0.2, 0.9, 0.56, 0.01); C.boite(M.deco, x - s * 0.02, 1.66, z, 0.2, 0.18, 0.54, 0.01); C.boite(M.verre2, x - s * 0.026, 1.33, z, 0.01, 0.36, 0.44); C.boite(M.noir, x - s * 0.06, 0.95, z, 0.24, 0.05, 0.56, 0.01); C.cyl(M.fer, x - s * 0.08, 1.02, z + 0.12, 0.008, 0.008, 0.1, 8); C.boule(M.rouge, x - s * 0.08, 1.08, z + 0.12, 0.024, 1, 12); for (let k = 0; k < 4; k++) C.cyl([M.rouge, M.verre, M.deco, M.verre2][k], x - s * (0.06 + (k % 2) * 0.05), 0.98, z - 0.06 - (k >> 1) * 0.06, 0.017, 0.017, 0.015, 14); },
  bonsai(C, M, x, z) { console_(C, M, x, z); C.boite(M.ceramique, x, 0.89, z, 0.2, 0.08, 0.32, 0.02); const t = (a, b, r) => { const p = new THREE.CatmullRomCurve3(a.map((q) => new THREE.Vector3(x + q[0], 0.92 + q[1], z + q[2]))); C.poser(new THREE.TubeGeometry(p, 14, r, 8), M.bois); }; t([[0, 0, 0.05], [0, 0.1, 0], [0.02, 0.2, 0.05], [0, 0.32, -0.02]], 0, 0.018); t([[0.01, 0.16, 0.03], [0, 0.2, 0.12], [0, 0.22, 0.18]], 0, 0.01); for (const [a, b, r] of [[0.36, -0.03, 0.12], [0.24, 0.19, 0.09], [0.27, -0.14, 0.08], [0.43, 0.02, 0.07]]) for (let k = 0; k < 6; k++) C.poser(new THREE.IcosahedronGeometry(r * 0.55, 1).scale(1, 0.6, 1).translate(x + Math.cos(k * 1.05) * r * 0.5, 0.92 + a + (k % 2) * 0.02, z + b + Math.sin(k * 1.05) * r * 0.6), M.feuille); },
  sucettes(C, M, x, z) { for (const [d, h, r] of [[0, 1.25, 0.2], [0.24, 0.85, 0.14], [-0.22, 0.7, 0.13]]) { C.cyl(M.blanc, x, h / 2, z + d, 0.014, 0.014, h, 10); for (let k = 0; k < 5; k++) C.poser(new THREE.TorusGeometry(r * (1 - k * 0.2), r * 0.12, 10, 36).rotateY(1.5708).translate(x, h, z + d), k % 2 ? M.blanc : [M.rouge, M.deco, M.tissu][(k / 2 | 0) % 3]); } },
  oeufs(C, M, x, z) { for (const [a, b, r] of [[0, 0, 0.17], [-0.02, 0.28, 0.11], [0.02, -0.26, 0.12]]) { C.tour(M.ceramique, x + a, 0, z + b, [[0.001, 0], [r * 1.1, 0.01], [r * 1.15, r * 0.6], [r * 0.95, r * 1.1], [r * 0.85, r]]); C.boule(M.verre2, x + a, r * 1.45, z + b, r * 0.86, 1.4); } },
};
