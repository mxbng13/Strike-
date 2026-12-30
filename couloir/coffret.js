// Le coffret posé dans chaque pièce, sa clé, et les plaques à chercher.
import * as THREE from 'three';
import { chantier, zone, PI_X, PI_L, PI_Z, PI_H } from './outils.js';
import { toile, texture, POLICE } from './textures.js';

const U0 = 0.85, V0 = 1.32, Y = 0.95;
export function coffret(M, s, zc) {
  const G = new THREE.Group(), x = s * (PI_X + U0), z = zc + V0, C = chantier(), D = chantier(), K = chantier();
  C.boite(M.marbre, x, 0.04, z, 0.4, 0.08, 0.5, 0.008); C.boite(M.marbre, x, 0.46, z, 0.26, 0.8, 0.36, 0.006); C.boite(M.laiton, x, 0.82, z, 0.29, 0.015, 0.39, 0.004); C.boite(M.marbre, x, Y - 0.06, z, 0.38, 0.05, 0.48, 0.008);
  const y = Y - 0.035, H = 0.13; // caisse creuse
  C.boite(M.rouge, x, y + 0.01, z, 0.24, 0.02, 0.34); for (const k of [-1, 1]) { C.boite(M.bois, x + k * 0.125, y + H / 2, z, 0.02, H, 0.37, 0.003); C.boite(M.bois, x, y + H / 2, z + k * 0.175, 0.25, H, 0.02, 0.003); C.boite(M.laiton, x, y + H / 2, z + k * 0.12, 0.275, H + 0.004, 0.03, 0.003); C.boite(M.rouge, x, y + H / 2, z + k * 0.12, 0.231, H + 0.006, 0.031); }
  C.finir(G);
  // Couvercle bombé, charnière du côté du fond de la pièce… vu depuis l'entrée
  D.poser(new THREE.CylinderGeometry(0.135, 0.135, 0.37, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), M.bois);
  for (const k of [-0.12, 0.12]) D.poser(new THREE.TorusGeometry(0.136, 0.008, 6, 22, Math.PI).translate(0, 0, k), M.laiton);
  D.boite(M.laiton, -s * 0.136, 0.0, 0, 0.016, 0.075, 0.06, 0.005); D.boite(M.noir, -s * 0.146, -0.005, 0, 0.004, 0.026, 0.01);
  const corps = D.finir(new THREE.Group()), pivot = new THREE.Group(); pivot.position.set(x + s * 0.135, y + H, z); corps.position.x = -s * 0.135; pivot.add(corps); G.add(pivot);
  // Clé
  K.poser(new THREE.TorusGeometry(0.032, 0.009, 10, 26).rotateX(Math.PI / 2).translate(0, 0, -0.08), M.laiton); K.poser(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 12).rotateX(Math.PI / 2).translate(0, 0, 0.02), M.laiton); for (const q of [0.05, 0.078]) K.boite(M.laiton, 0.02, 0, q, 0.032, 0.008, 0.014);
  const cle = K.finir(new THREE.Group()); cle.position.set(x, y + 0.1, z); cle.rotation.z = -s * 0.35; cle.visible = false; G.add(cle);
  const o = { G, cle, zone: zone(G, x, Y + 0.08, z, 0.42, 0.5, 0.52, { type: 'coffret' }), t: 0, but: 0, x, z,
    poser: (t) => { o.t = t; pivot.rotation.z = -s * 1.85 * t * t * (3 - 2 * t); }, obstacle: [x - 0.2, x + 0.2, z - 0.25, z + 0.25] };
  return o;
}

// Emplacements dégagés, en haut des murs : [profondeur, largeur, orientation]
const PLACES = [[0.02, 1.4, 'e'], [0.02, -1.4, 'e'], [PI_L - 0.01, 1.85, 'f'], [PI_L - 0.01, -1.85, 'f'], [0.9, PI_Z - 0.01, 'd'], [2.1, PI_Z - 0.01, 'd'], [3.3, PI_Z - 0.01, 'd'], [0.9, -PI_Z + 0.01, 'g'], [2.1, -PI_Z + 0.01, 'g'], [3.3, -PI_Z + 0.01, 'g'], [1.3, 0, 'p'], [3.2, 0, 'p']];
export function plaques(liste, s, zc, h) {
  const G = new THREE.Group(), p = [...PLACES]; for (let i = p.length - 1; i > 0; i--) { const j = (h() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  liste.forEach((q, i) => {
    const [u, v, o] = p[i], m = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.22), new THREE.MeshBasicMaterial({ map: texture(toile(512, 256, (g) => {
      g.fillStyle = '#16100a'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#d9b36c'; g.lineWidth = 10; g.strokeRect(12, 12, 488, 232); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = q.s[1]; g.font = '170px sans-serif'; g.fillText(q.s[0], 150, 134); g.fillStyle = '#fff4dc'; g.font = '170px ' + POLICE; g.fillText(q.v, 365, 138);
    })) }));
    m.position.set(s * (PI_X + u), o === 'p' ? PI_H - 0.006 : 2.42, zc + v);
    if (o === 'p') { m.rotation.set(Math.PI / 2, 0, s * Math.PI / 2, 'XYZ'); } else m.rotation.y = { e: s * Math.PI / 2, f: -s * Math.PI / 2, d: Math.PI, g: 0 }[o];
    G.add(m);
  });
  return G;
}
