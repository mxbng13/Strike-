// Les pièces derrière les portes. Repère local : u = profondeur depuis la porte (0 à 4,2), v = largeur (-2,35 à 2,35).
import * as THREE from 'three';
import { chantier, H, PI_X, PI_L, PI_Z, PI_H, OUV, HP } from './outils.js';
import { OBJETS } from './objets.js';

const lampadaire = (R, u, v) => { R.cyl(R.M.laiton, u, 0.015, v, 0.13, 0.13, 0.03); R.cyl(R.M.laiton, u, 0.75, v, 0.012, 0.012, 1.45, 10); R.cyl(R.M.verre, u, 1.58, v, 0.11, 0.17, 0.24, 28); };
const chaise = (R, u, v, du, dv, m = R.M.tissu) => { // (du, dv) : direction du dossier
  R.b(m, u, 0.46, v, 0.42, 0.06, 0.42, 0.02); for (const a of [-1, 1]) for (const c of [-1, 1]) R.cyl(R.M.bois, u + a * 0.17, 0.22, v + c * 0.17, 0.017, 0.013, 0.44, 8);
  R.b(R.M.bois, u + du * 0.2, 0.75, v + dv * 0.2, du ? 0.035 : 0.4, 0.55, dv ? 0.035 : 0.4, 0.012); R.b(m, u + du * 0.175, 0.78, v + dv * 0.175, du ? 0.03 : 0.32, 0.36, dv ? 0.03 : 0.32, 0.014);
};
const table = (R, u, v, du, dv, y = 0.75, m = R.M.bois) => { R.b(m, u, y, v, du, 0.045, dv, 0.01, H); R.b(R.M.bois, u, y - 0.06, v, du - 0.1, 0.07, dv - 0.1, 0, H); for (const a of [-1, 1]) for (const c of [-1, 1]) R.b(R.M.bois, u + a * (du / 2 - 0.06), y / 2, v + c * (dv / 2 - 0.06), 0.055, y, 0.055, 0.006); R.ob(u, v, du, dv); };
const fauteuil = (R, u, v, l, dos) => { // dos : ±1 le long de v
  const m = R.M.tissu; R.b(m, u, 0.26, v, l, 0.3, 0.85, 0.05); R.b(m, u, 0.62, v + dos * 0.33, l, 0.62, 0.22, 0.08); for (const k of [-1, 1]) R.b(m, u + k * (l / 2 - 0.09), 0.44, v, 0.18, 0.42, 0.85, 0.06);
  const n = Math.max(1, Math.round((l - 0.36) / 0.65)), w = (l - 0.36) / n; for (let i = 0; i < n; i++) { R.b(m, u - (l - 0.36) / 2 + w * (i + 0.5), 0.47, v - dos * 0.06, w - 0.01, 0.15, 0.62, 0.05); R.b(R.M.deco, u - (l - 0.36) / 2 + w * (i + 0.5), 0.68, v + dos * 0.16, w * 0.55, 0.32, 0.12, 0.05); }
  for (const a of [-1, 1]) for (const c of [-1, 1]) R.cyl(R.M.bois, u + a * (l / 2 - 0.08), 0.055, v + c * 0.36, 0.025, 0.018, 0.11, 10); R.ob(u, v, l, 0.9);
};
const etagere = (R, u, v, s) => { // contre un mur latéral, v = ±
  const l = 1.1; for (const k of [-1, 1]) R.b(R.M.bois, u + k * l / 2, 1.05, v, 0.035, 2.1, 0.3); R.b(R.M.bois, u, 1.05, v + s * 0.14, l, 2.1, 0.02);
  for (let y = 0; y < 7; y++) { R.b(R.M.bois, u, 0.04 + y * 0.34, v, l, 0.028, 0.3, 0, H); if (y < 6) for (let p = -l / 2 + 0.04, i = 0; p < l / 2 - 0.07; i++) { const e = 0.024 + R.h() * 0.026, h = 0.18 + R.h() * 0.1; if (R.h() > 0.1) R.b([R.M.rouge, R.M.tissu, R.M.deco, R.M.ceramique, R.M.noir][R.h() * 5 | 0], u + p + e / 2, 0.055 + y * 0.34 + h / 2, v - s * 0.02, e - 0.002, h, 0.19); p += e; } } R.ob(u, v, l, 0.3);
};
const mural = (R, u, v, s, w = 0.8, h = 0.9) => { // tableau sur un mur latéral
  for (const k of [-1, 1]) { R.b(R.M.laiton, u, 1.65 + k * h / 2, v, w + 0.05, 0.05, 0.04, 0.01, H); R.b(R.M.laiton, u + k * w / 2, 1.65, v, 0.05, h, 0.04, 0.01); }
  const g = new THREE.PlaneGeometry(w, h), t = g.attributes.uv, n = R.h() * 4 | 0; for (let i = 0; i < 4; i++) t.setXY(i, (t.getX(i) + n % 2) / 2, (t.getY(i) + (n >> 1)) / 2);
  if (s > 0) g.rotateY(Math.PI); R.C.poser(g.translate(R.x(u), 1.65, R.zc + v - s * 0.012), R.M.tableau, { uv: 'propre' });
};
const livreOuvert = (R, u, y, v) => { for (const k of [-1, 1]) R.b(R.M.blanc, u, y, v + k * 0.075, 0.2, 0.015, 0.145, 0.005); };

export const TYPES = {
  Chambre(R) {
    const { M } = R; R.b(M.bois, 2.9, 0.2, 1.3, 1.65, 0.24, 2.05, 0.02, H); R.b(M.blanc, 2.9, 0.42, 1.3, 1.55, 0.24, 1.95, 0.07); R.b(M.tissu, 2.9, 0.5, 0.95, 1.63, 0.16, 1.28, 0.06); R.b(M.deco, 2.9, 0.525, 0.55, 1.65, 0.14, 0.4, 0.05);
    for (const k of [-0.38, 0.38]) R.b(M.blanc, 2.9 + k, 0.6, 2, 0.62, 0.16, 0.4, 0.07); R.b(M.bois, 2.9, 0.65, 2.3, 1.75, 1.3, 0.07, 0.02); R.b(M.tissu, 2.9, 0.85, 2.255, 1.55, 0.72, 0.05, 0.03); R.ob(2.9, 1.3, 1.7, 2.1);
    for (const u of [1.8, 3.98]) { R.b(M.bois, u, 0.28, 2.12, 0.4, 0.5, 0.38, 0.01); R.b(M.laiton, u, 0.36, 1.92, 0.1, 0.015, 0.02, 0.005); R.cyl(M.laiton, u, 0.62, 2.12, 0.02, 0.05, 0.16); R.cyl(M.verre, u, 0.78, 2.12, 0.07, 0.11, 0.17, 24); R.ob(u, 2.12, 0.4, 0.4); }
    R.b(M.bois, 2.2, 1.05, -2.05, 1.5, 2.1, 0.56, 0.012); for (const k of [-1, 1]) { R.b(M.porte, 2.2 + k * 0.36, 1.08, -1.76, 0.68, 1.9, 0.03, 0.01); R.b(M.laiton, 2.2 + k * 0.06, 1.05, -1.735, 0.015, 0.22, 0.025, 0.006); } R.ob(2.2, -2.05, 1.5, 0.6); R.rug(2.9, -0.4, 2, 1.2);
  },
  Salon(R) {
    fauteuil(R, 2.4, 1.75, 2.1, 1); fauteuil(R, 3.6, -1.7, 0.95, -1); table(R, 2.4, 0.35, 1.1, 0.6, 0.4); livreOuvert(R, 2.3, 0.43, 0.35); R.rug(2.4, 0.5, 2.6, 2);
    R.b(R.M.bois, 1.8, 0.25, -2.1, 1.6, 0.42, 0.42, 0.012, H); R.b(R.M.noir, 1.8, 0.95, -2.15, 1.35, 0.8, 0.05, 0.012); R.b(R.M.vue, 1.8, 0.95, -2.12, 1.28, 0.73, 0.004); R.ob(1.8, -2.1, 1.6, 0.42); lampadaire(R, 3.85, 1.9); mural(R, 2.4, 2.33, 1, 1.1, 0.8);
  },
  Bureau(R) {
    table(R, 3, 0, 0.8, 1.7); chaise(R, 3.65, 0, 1, 0); livreOuvert(R, 3, 0.79, 0.1); R.b(R.M.noir, 2.95, 0.96, -0.5, 0.03, 0.32, 0.5, 0.008); R.b(R.M.verre2, 2.968, 0.96, -0.5, 0.004, 0.28, 0.46); R.cyl(R.M.noir, 2.95, 0.79, -0.5, 0.02, 0.09, 0.04);
    R.cyl(R.M.laiton, 2.85, 0.9, 0.6, 0.012, 0.06, 0.26); R.cyl(R.M.verre, 2.85, 1.06, 0.6, 0.06, 0.12, 0.12, 24); etagere(R, 1.6, 2.18, 1); etagere(R, 2.75, 2.18, 1); mural(R, 2.4, -2.33, -1, 1.3, 0.85); R.b(R.M.metal, 1.2, 0.55, -2.05, 0.5, 1.1, 0.55, 0.01); for (const y of [0.2, 0.55, 0.9]) R.b(R.M.noir, 1.2, y, -1.765, 0.14, 0.02, 0.02); R.ob(1.2, -2.05, 0.5, 0.55); R.rug(2.8, 0, 2.2, 2.6);
  },
  'Salle à manger'(R) {
    table(R, 2.5, 0, 1.05, 2.3); for (const v of [-0.7, 0, 0.7]) for (const s of [-1, 1]) { chaise(R, 2.5 + s * 0.72, v, s, 0); R.cyl(R.M.blanc, 2.5 + s * 0.32, 0.78, v, 0.12, 0.09, 0.015, 26); R.cyl(R.M.cristal, 2.5 + s * 0.15, 0.83, v + 0.16, 0.03, 0.018, 0.11, 14); } R.ob(2.5, 0, 1.7, 2.3);
    R.cyl(R.M.ceramique, 2.5, 0.83, 0.35, 0.13, 0.07, 0.09, 26); for (let k = 0; k < 6; k++) R.boule(k % 2 ? R.M.orange : R.M.rouge, 2.5 + Math.cos(k * 1.05) * 0.06, 0.9, 0.35 + Math.sin(k * 1.05) * 0.06, 0.04); mural(R, 1.6, 2.33, 1); mural(R, 3.1, 2.33, 1); R.b(R.M.bois, 2.3, 0.45, -2.1, 1.7, 0.9, 0.42, 0.012, H); R.ob(2.3, -2.1, 1.7, 0.45); R.objet('sculpture', 3.8, -2.0); R.rug(2.5, 0, 2.4, 3.2);
  },
  Bibliothèque(R) {
    for (const s of [-1, 1]) for (const u of [0.75, 1.9, 3.05]) etagere(R, u, s * 2.18, s); table(R, 2.6, 0, 0.7, 1.3); chaise(R, 3.2, 0, 1, 0); livreOuvert(R, 2.6, 0.79, 0.1); for (let k = 0; k < 4; k++) R.b([R.M.rouge, R.M.tissu, R.M.deco][k % 3], 2.6, 0.8 + k * 0.04, -0.42, 0.24, 0.036, 0.17 - k * 0.01, 0.004); lampadaire(R, 3.9, 1.9); R.rug(2.5, 0, 2, 2.4);
  },
  'Salle de bain'(R) {
    const { M } = R; R.b(M.blanc, 3.55, 0.25, 1.0, 0.8, 0.44, 1.75, 0.08); R.b(M.cristal, 3.55, 0.478, 1.0, 0.65, 0.012, 1.58, 0.005); for (const s of [-1, 1]) { R.b(M.blanc, 3.55 + s * 0.38, 0.54, 1.0, 0.09, 0.22, 1.82, 0.035); R.b(M.blanc, 3.55, 0.54, 1 + s * 0.86, 0.85, 0.22, 0.09, 0.035); } R.cyl(M.laiton, 3.55, 0.75, 1.9, 0.018, 0.018, 0.3, 12); R.b(M.laiton, 3.55, 0.9, 1.82, 0.03, 0.03, 0.2, 0.01); R.ob(3.55, 1, 0.95, 1.9);
    R.b(M.bois, 2, 0.4, -2.05, 1.2, 0.76, 0.5, 0.012, H); R.b(M.marbre, 2, 0.8, -2.05, 1.26, 0.04, 0.55, 0.01); R.cyl(M.blanc, 2, 0.87, -2.05, 0.21, 0.13, 0.11, 32); R.cyl(M.cristal, 2, 0.922, -2.05, 0.18, 0.18, 0.012, 32); R.cyl(M.laiton, 2, 0.95, -2.27, 0.014, 0.014, 0.26, 10); R.b(M.laiton, 2, 1.07, -2.2, 0.025, 0.025, 0.17, 0.01); R.ob(2, -2.05, 1.2, 0.55);
    R.b(M.laiton, 2, 1.65, -2.32, 0.94, 1.04, 0.03, 0.012); R.b(M.miroir, 2, 1.65, -2.3, 0.86, 0.96, 0.02); R.b(M.blanc, 1.1, 0.2, 2, 0.36, 0.4, 0.5, 0.08); R.b(M.blanc, 1.1, 0.42, 1.95, 0.4, 0.05, 0.52, 0.02); R.b(M.blanc, 1.1, 0.65, 2.23, 0.42, 0.42, 0.18, 0.03); R.ob(1.1, 2, 0.45, 0.65); for (let k = 0; k < 3; k++) R.b(k % 2 ? M.blanc : M.tissu, 2.5, 0.86 + k * 0.07, -2.05, 0.2, 0.065, 0.32, 0.025);
  },
  Cuisine(R) {
    const { M } = R; R.b(M.deco, 2.2, 0.45, -2.03, 3.2, 0.84, 0.6); R.b(M.marbre, 2.2, 0.9, -2.02, 3.24, 0.045, 0.64, 0.008); for (let k = 0; k < 5; k++) { R.b(M.deco, 0.92 + k * 0.64, 0.47, -1.72, 0.6, 0.74, 0.03, 0.01); R.b(M.laiton, 0.92 + k * 0.64, 0.76, -1.695, 0.18, 0.016, 0.02, 0.006); if (k !== 2) { R.b(M.deco, 0.92 + k * 0.64, 1.85, -2.15, 0.6, 0.7, 0.36, 0.01); R.b(M.laiton, 0.92 + k * 0.64, 1.56, -1.96, 0.14, 0.016, 0.02, 0.006); } }
    R.b(M.noir, 2.2, 0.93, -2.02, 0.56, 0.012, 0.5, 0.004); for (const a of [-0.13, 0.13]) for (const c of [-0.12, 0.12]) R.C.poser(new THREE.TorusGeometry(0.07, 0.008, 6, 26).rotateX(1.5708).translate(R.x(2.2 + a), 0.94, R.zc - 2.02 + c), M.rouge); R.cyl(M.metal, 2.07, 1, -2.14, 0.09, 0.09, 0.12, 28); R.b(M.metal, 2.2, 1.95, -2.1, 0.56, 0.5, 0.44, 0.01); R.b(M.metal, 3.5, 0.915, -2.02, 0.5, 0.025, 0.4, 0.008); R.cyl(M.laiton, 3.5, 1.08, -2.25, 0.013, 0.013, 0.3, 10); R.ob(2.2, -2.03, 3.2, 0.66);
    R.b(M.metal, 3.7, 0.95, 2.0, 0.75, 1.9, 0.66, 0.03); R.b(M.noir, 3.7, 1.25, 1.665, 0.74, 0.012, 0.01); R.b(M.laiton, 3.42, 1.0, 1.65, 0.025, 0.4, 0.03, 0.01); R.ob(3.7, 2, 0.75, 0.7); table(R, 2.2, 0.75, 1.2, 0.8); for (const s of [-1, 1]) chaise(R, 2.2 + s * 0.8, 0.75, s, 0); R.ob(2.2, 0.75, 2, 0.5); for (let k = 0; k < 4; k++) R.boule(M.rouge, 2.2 + Math.cos(k * 1.57) * 0.05, 0.81, 0.75 + Math.sin(k * 1.57) * 0.05, 0.04);
  },
  'Salon de musique'(R) {
    const { M } = R; R.b(M.noir, 2.4, 0.62, 2, 1.5, 1.24, 0.5, 0.015); R.b(M.noir, 2.4, 0.7, 1.66, 1.5, 0.06, 0.32, 0.012); R.b(M.blanc, 2.4, 0.738, 1.6, 1.34, 0.02, 0.17, 0.003); for (let k = 0; k < 34; k++) if (![2, 6].includes(k % 7)) R.b(M.noir, 1.755 + k * 0.0385, 0.755, 1.635, 0.02, 0.02, 0.1); R.ob(2.4, 1.9, 1.5, 0.8); R.b(M.tissu, 2.4, 0.47, 1.05, 0.7, 0.08, 0.34, 0.03); for (const k of [-0.28, 0.28]) R.b(M.noir, 2.4 + k, 0.22, 1.05, 0.05, 0.44, 0.28); R.ob(2.4, 1.05, 0.7, 0.34); R.b(M.blanc, 2.4, 1.0, 1.735, 0.34, 0.24, 0.01);
    for (const [u, v, r, h] of [[3.3, -1.4, 0.3, 0.42], [2.75, -1.75, 0.18, 0.3], [2.6, -1.1, 0.17, 0.26]]) { R.cyl(M.rouge, u, 0.2 + h / 2, v, r, r, h, 32); R.cyl(M.blanc, u, 0.2 + h, v, r * 0.98, r * 0.98, 0.012, 32); R.C.poser(new THREE.TorusGeometry(r, 0.012, 8, 36).rotateX(1.5708).translate(R.x(u), 0.2 + h, R.zc + v), M.laiton); for (let q = 0; q < 3; q++) R.cyl(M.metal, u + Math.cos(q * 2.1) * r, 0.2, v + Math.sin(q * 2.1) * r, 0.01, 0.01, 0.4, 8); } for (const [u, v] of [[3.75, -0.95], [3.7, -1.95]]) { R.cyl(M.metal, u, 0.5, v, 0.01, 0.01, 1, 8); R.cyl(M.laiton, u, 1.01, v, 0.03, 0.2, 0.025, 32); } R.ob(3.2, -1.45, 1.4, 1.2); mural(R, 1.5, -2.33, -1); R.rug(3, -1.4, 2, 1.7);
  },
  'Salle de jeux'(R) {
    const { M } = R; R.b(M.bois, 2.5, 0.72, 0, 1.2, 0.2, 2.2, 0.02, H); R.b(M.feutre, 2.5, 0.825, 0, 1.0, 0.02, 2.0); for (const s of [-1, 1]) { R.b(M.bois, 2.5 + s * 0.56, 0.85, 0, 0.12, 0.08, 2.24, 0.02); R.b(M.bois, 2.5, 0.85, s * 1.06, 1.2, 0.08, 0.12, 0.02, H); for (const c of [-1, 1]) R.cyl(M.bois, 2.5 + s * 0.48, 0.31, c * 0.95, 0.07, 0.05, 0.62); for (const v of [-0.98, 0, 0.98]) R.cyl(M.noir, 2.5 + s * 0.48, 0.838, v, 0.055, 0.055, 0.01, 20); } R.ob(2.5, 0, 1.25, 2.25);
    for (let r = 0, k = 0; r < 4; r++) for (let q = 0; q <= r; q++, k++) R.boule([M.rouge, M.laiton, M.noir, M.orange, M.tissu][k % 5], 2.5 + (q - r / 2) * 0.062, 0.864, 0.4 + r * 0.054, 0.029, 1, 16); R.boule(M.blanc, 2.45, 0.864, -0.5, 0.029, 1, 16); R.C.poser(new THREE.CylinderGeometry(0.006, 0.013, 1.4, 10).rotateX(1.5).translate(R.x(2.42), 0.92, R.zc - 1.2), M.bois); R.objet('borne', 3.95, 1.5); R.objet('borne', 3.95, -1.5); mural(R, 2.2, 2.33, 1, 1.2, 0.8); mural(R, 2.2, -2.33, -1, 1.2, 0.8);
  },
  Serre(R) {
    for (const [u, v] of [[0.6, 1.9], [1.6, 2], [2.7, 1.95], [3.7, 1.9], [3.8, 0.7], [3.8, -0.9], [3.7, -1.95], [2.6, -2], [1.5, -1.95], [0.6, -1.9]]) R.objet(['plante', 'cactus', 'plante', 'bonsai2'][R.h() * 3 | 0], u, v); table(R, 2.2, 0, 0.7, 1.2, 0.5, R.M.marbre); for (const v of [-0.3, 0.3]) R.cyl(R.M.ceramique, 2.2, 0.58, v, 0.08, 0.05, 0.12, 24);
  },
  Atelier(R) {
    const { M } = R; for (const [u, v] of [[2.8, 1], [3.2, -1.1]]) { for (const a of [-0.3, 0.3]) R.C.poser(new THREE.CylinderGeometry(0.014, 0.014, 1.75, 8).rotateX(a * 0.4).translate(R.x(u - 0.05), 0.86, R.zc + v + a), M.bois); R.b(M.bois, u - 0.08, 0.72, v, 0.09, 0.03, 0.75, 0, H); const g = new THREE.PlaneGeometry(0.7, 0.85), t = g.attributes.uv, n = R.h() * 4 | 0; for (let i = 0; i < 4; i++) t.setXY(i, (t.getX(i) + n % 2) / 2, (t.getY(i) + (n >> 1)) / 2); R.C.poser(g.rotateY(-R.s * Math.PI / 2).translate(R.x(u - 0.12), 1.17, R.zc + v), M.tableau, { uv: 'propre' }); R.b(M.blanc, u - 0.1, 1.17, v, 0.03, 0.87, 0.72); R.ob(u, v, 0.4, 0.8); R.cyl(M.bois, u - 0.75, 0.52, v, 0.17, 0.17, 0.04, 24); for (let q = 0; q < 3; q++) R.cyl(M.bois, u - 0.75 + Math.cos(q * 2.1) * 0.12, 0.25, v + Math.sin(q * 2.1) * 0.12, 0.014, 0.014, 0.5, 8); R.ob(u - 0.75, v, 0.3, 0.3); }
    table(R, 1.7, -2, 1.3, 0.5); for (let k = 0; k < 7; k++) R.cyl([M.rouge, M.tissu, M.deco, M.laiton, M.ceramique][k % 5], 1.2 + k * 0.16, 0.82, -2.05 + (k % 2) * 0.1, 0.045, 0.045, 0.1, 18); mural(R, 1.3, 2.33, 1); mural(R, 3.3, 2.33, 1); mural(R, 3.3, -2.33, -1);
  },
  Réserve(R) {
    for (const [u, v, o] of [[0.9, 2, 'caisses'], [1.6, 2.05, 'tonneau'], [2.2, 2, 'caisses'], [3.8, 1.9, 'coffre'], [3.85, 0.9, 'caisses'], [3.85, -0.8, 'tonneau'], [3.85, -1.4, 'tonneau'], [3.8, -2, 'valises'], [2.8, 2, 'tonneau']]) R.objet(o, u, v); etagere(R, 1.2, -2.18, -1); etagere(R, 2.4, -2.18, -1); for (const v of [-0.3, 0.35]) { R.objet('caisses', 2.5, v); }
  },
  Dortoir(R) {
    const { M } = R; for (const s of [-1, 1]) { const v = s * 1.85; for (const y of [0.4, 1.4]) { R.b(M.bois, 2.8, y - 0.09, v, 2.05, 0.09, 0.92, 0.01, H); R.b(M.blanc, 2.8, y + 0.04, v, 1.95, 0.16, 0.84, 0.05); R.b(s > 0 ? M.tissu : M.deco, 2.55, y + 0.08, v, 1.45, 0.14, 0.88, 0.05); R.b(M.blanc, 3.55, y + 0.17, v, 0.36, 0.12, 0.6, 0.05); } for (const a of [-1, 1]) for (const c of [-1, 1]) R.b(M.bois, 2.8 + a * 1.03, 0.95, v + c * 0.45, 0.07, 1.9, 0.07, 0.01); R.b(M.bois, 2.8, 1.66, v - s * 0.45, 1.9, 0.06, 0.03, 0.01, H); for (let y = 0; y < 4; y++) R.b(M.bois, 1.76, 0.35 + y * 0.3, v - s * 0.2, 0.03, 0.03, 0.34); R.ob(2.8, v, 2.2, 0.95); R.b(M.cuir, 1.2, 0.2, v + s * 0.12, 0.5, 0.38, 0.6, 0.02); R.ob(1.2, v + s * 0.12, 0.5, 0.6); } R.rug(2.6, 0, 2.6, 1.3);
  },
};
const NOMS = Object.keys(TYPES);
// Quatre pièces différentes par étage, et jamais le même quatuor d'un étage au suivant.
export const typePiece = (n, k) => NOMS[(n * 5 + k * 3 + Math.floor(n / 13) * (k + 1)) % NOMS.length] ;

export function piece(M, s, zc, type, h, graine) {
  const C = chantier(), obstacles = [], x = (u) => s * (PI_X + u), G = new THREE.Group();
  const b = (m, u, y, v, du, dy, dv, r, o) => C.boite(m, x(u), y, zc + v, du, dy, dv, r, o);
  const R = { M, C, s, zc, h, x, b,
    cyl: (m, u, y, v, ...a) => C.cyl(m, x(u), y, zc + v, ...a), boule: (m, u, y, v, ...a) => C.boule(m, x(u), y, zc + v, ...a),
    ob: (u, v, du, dv) => { const a = x(u - du / 2), c = x(u + du / 2); obstacles.push([Math.min(a, c), Math.max(a, c), zc + v - dv / 2, zc + v + dv / 2]); },
    rug: (u, v, du, dv) => { b(M.deco, u, 0.006, v, du, 0.012, dv, 0.004); b(M.tissu, u, 0.008, v, du - 0.16, 0.012, dv - 0.16, 0.004); },
    objet: (o, u, v) => { (OBJETS[o] || OBJETS.plante)(C, M, x(u), zc + v, graine + u * 3 | 0, [Math.min(x(0.08), x(PI_L - 0.08)), Math.max(x(0.08), x(PI_L - 0.08))]); R.ob(u, v, 0.4, 0.45); } };
  // Sol, plafond, murs, plinthes
  const mur = M.papier2;
  b(M.solPiece, PI_L / 2, -0.05, 0, PI_L + 0.02, 0.1, 2 * PI_Z); b(M.platre, PI_L / 2, PI_H + 0.05, 0, PI_L + 0.02, 0.1, 2 * PI_Z);
  b(mur, PI_L + 0.05, PI_H / 2, 0, 0.1, PI_H, 2 * PI_Z);
  const t = OUV / 2, l = PI_Z - t;
  for (const k of [-1, 1]) {
    b(mur, PI_L / 2, PI_H / 2, k * (PI_Z + 0.05), PI_L, PI_H, 0.1); b(mur, 0.005, PI_H / 2, k * (t + l / 2), 0.01, PI_H, l);
    b(M.bois, PI_L / 2, 0.07, k * (PI_Z - 0.01), PI_L, 0.14, 0.025, 0.008, H); b(M.bois, 0.02, 0.07, k * (t + 0.1 + (l - 0.1) / 2), 0.025, 0.14, l - 0.1, 0.008, H);
    b(M.bois, 0.025, HP / 2 + 0.03, k * (t + 0.05), 0.05, HP + 0.06, 0.12, 0.014);
    b(M.platre, PI_L / 2, PI_H - 0.05, k * (PI_Z - 0.04), PI_L, 0.1, 0.08, 0.02);
  }
  b(mur, 0.005, (HP + PI_H) / 2, 0, 0.01, PI_H - HP, OUV); b(M.bois, 0.03, HP + 0.08, 0, 0.06, 0.13, OUV + 0.24, 0.014, H); b(M.bois, PI_L - 0.01, 0.07, 0, 0.025, 0.14, 2 * PI_Z, 0.008, H);
  for (const u of [0.04, PI_L - 0.04]) b(M.platre, u, PI_H - 0.05, 0, 0.08, 0.1, 2 * PI_Z, 0.02);
  // Fenêtre au fond et rideaux
  C.poser(new THREE.PlaneGeometry(1.5, 1.3).rotateY(-s * Math.PI / 2).translate(x(PI_L - 0.006), 1.65, zc), M.vue, { uv: 'propre' });
  for (const k of [-1, 1]) {
    b(M.bois, PI_L - 0.03, 1.65, k * 0.77, 0.07, 1.4, 0.08, 0.012); b(M.bois, PI_L - 0.03, 1.65 + k * 0.68, 0, 0.07, 0.08, 1.62, 0.012, H); b(M.bois, PI_L - 0.02, 1.65, k * 0.25, 0.03, 1.3, 0.03, 0.006);
    const r = new THREE.PlaneGeometry(0.38, 2.1, 50, 1), q = r.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 95) * 0.025); r.computeVertexNormals();
    C.poser(r.rotateY(-s * Math.PI / 2).translate(x(PI_L - 0.11), 1.45, zc + k * 1.0), M.tissu2);
  }
  C.poser(new THREE.CylinderGeometry(0.015, 0.015, 2.5, 12).rotateX(Math.PI / 2).translate(x(PI_L - 0.11), 2.51, zc), M.laiton);
  // Suspension
  R.cyl(M.laiton, PI_L / 2, PI_H - 0.01, 0, 0.06, 0.06, 0.02); R.cyl(M.laiton, PI_L / 2, PI_H - 0.14, 0, 0.006, 0.006, 0.26, 8); R.boule(M.verre, PI_L / 2, PI_H - 0.36, 0, 0.12); R.cyl(M.laiton, PI_L / 2, PI_H - 0.25, 0, 0.03, 0.07, 0.05);
  TYPES[type](R);
  C.finir(G);
  return { G, obstacles };
}
