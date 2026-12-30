// La cabine, ses 100 boutons, les portes et le cadran : construits une seule fois.
import * as THREE from 'three';
import * as T from './textures.js';
import { communs, texturesBase } from './decor.js';
import { std, lueur, chantier, zone, CAB, FOND } from './outils.js';

export function construireCabine(scene) {
  const B = texturesBase(), C = chantier(), { boite, poser } = C, O = CAB.ouv, Z = FOND;
  const M = { ...communs(), porte: std({ ...B.bois, color: 0xb87444, roughness: 0.46 }), platre: std({ color: 0xeadfc8, roughness: 0.9 }), halo: lueur(0xffe0b4, 2), dallage: std({ color: 0xd8ccb4, roughness: 0.14 }) };
  const cz = (CAB.z0 + CAB.z1) / 2, cp = CAB.z0 - CAB.z1, interactifs = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) boite((i + j) % 2 ? M.marbre : M.dallage, -CAB.x + (i + 0.5) * CAB.x / 3, -0.045, CAB.z1 + (j + 0.5) * cp / 6, CAB.x / 3, 0.1, cp / 6);
  boite(M.laiton, 0, -0.045, Z - 0.13, 2 * O + 0.02, 0.1, 0.27); for (const d of [-0.13, -0.16, -0.19]) boite(M.noir, 0, 0.0055, Z + d, 2 * O, 0.001, 0.008);
  const paroi = (l, f) => {
    f(M.porte, 0, CAB.y / 2, -0.02, l, CAB.y, 0.04); f(M.bronze, 0, 1.56, 0.006, l - 0.1, 1.36, 0.012, 0.004); f(M.laiton, 0, 0.07, 0.012, l, 0.14, 0.024, 0.005);
    f(M.laiton, 0, 0.86, 0.01, l, 0.02, 0.02, 0.005); f(M.laiton, 0, 2.27, 0.01, l, 0.02, 0.02, 0.005); for (let i = 0; i < 3; i++) f(M.porte, (i - 1) * l / 3, 0.5, 0.008, l / 3 - 0.09, 0.6, 0.024, 0.01);
  };
  for (const s of [-1, 1]) paroi(cp, (m, a, y, e, l, h, d, r) => boite(m, s * (CAB.x - e), y, cz + a, d, h, l, r));
  paroi(2 * CAB.x, (m, a, y, e, l, h, d, r) => boite(m, a, y, CAB.z1 + e, l, h, d, r));
  for (const s of [-1, 1]) boite(M.bronze, s * (O + CAB.x) / 2, CAB.y / 2, CAB.z0 + 0.02, CAB.x - O, CAB.y, 0.04);
  boite(M.bronze, 0, (CAB.hp + CAB.y) / 2, CAB.z0 + 0.02, 2 * O, CAB.y - CAB.hp, 0.04); boite(M.platre, 0, CAB.y + 0.05, cz, 2 * CAB.x, 0.1, cp + 0.1);
  const halo = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 1.1), M.halo); halo.position.set(0, CAB.y - 0.012, cz); scene.add(halo);
  for (const k of [-1, 1]) { boite(M.laiton, 0, CAB.y - 0.015, cz + k * 0.56, 1.16, 0.04, 0.03, 0.006); boite(M.laiton, k * 0.56, CAB.y - 0.015, cz, 0.03, 0.04, 1.1, 0.006); boite(M.laiton, k * 0.185, CAB.y - 0.024, cz, 0.012, 0.016, 1.1); }

  // ---- Les 100 boutons : 1-30 à gauche, 31-70 au fond, 71-100 à droite
  const R = 0.062, face = std({ map: T.numeros(), roughness: 0.4 }), places = [];
  const pose = (n, col, nCol, ecart, y, mur) => {
    const a = (col - (nCol - 1) / 2) * ecart, g = new THREE.Object3D();
    if (mur === 'gauche') { g.position.set(-CAB.x + 0.014, y, cz - a); g.rotation.y = Math.PI / 2; } else if (mur === 'fond') g.position.set(a, y, CAB.z1 + 0.014); else { g.position.set(CAB.x - 0.014, y, cz + a); g.rotation.y = -Math.PI / 2; }
    g.updateMatrix(); const m = g.matrix;
    poser(new THREE.TorusGeometry(R, R * 0.13, 8, 28).applyMatrix4(m), M.laiton); poser(new THREE.CylinderGeometry(R * 0.86, R * 0.92, 0.024, 28).rotateX(Math.PI / 2).applyMatrix4(m), M.laiton);
    const c = new THREE.CircleGeometry(R * 0.78, 24).translate(0, 0, 0.0126), t = c.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, ((n - 1) % 10 + t.getX(i)) / 10, 1 - (Math.floor((n - 1) / 10) + 1 - t.getY(i)) / 10);
    poser(c.applyMatrix4(m), face, { uv: 'propre' });
    places[n] = g; const z = zone(scene, 0, 0, 0, ecart + 0.004, 0.219, 0.05, { type: 'etage', n, texte: 'Étage ' + n, cabine: true }); z.position.copy(g.position); z.rotation.copy(g.rotation); interactifs.push(z);
  };
  for (let n = 1; n <= 100; n++) {
    const [mur, i, k, e] = n <= 30 ? ['gauche', n - 1, 6, 0.235] : n <= 70 ? ['fond', n - 31, 8, 0.195] : ['droite', n - 71, 6, 0.235];
    pose(n, i % k, k, e, 2.0 - Math.floor(i / k) * 0.215, mur);
  }
  const voyant = (c, k) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R * 1.04, R * 0.17, 10, 36), lueur(c, k)); m.visible = false; scene.add(m); return (n) => { m.visible = !!n; if (n) { m.position.copy(places[n].position); m.quaternion.copy(places[n].quaternion); } }; };
  const ici = voyant(0xffa030, 2.6), vers = voyant(0x50ff90, 2.2);

  // Écran d'étage au-dessus des portes, côté cabine
  const E = T.ecran(), ec = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.18), new THREE.MeshBasicMaterial({ map: E.t, color: new THREE.Color(1.5, 1.5, 1.5) }));
  ec.position.set(0, 2.325, CAB.z0 - 0.012); ec.rotation.y = Math.PI; scene.add(ec); boite(M.laiton, 0, 2.325, CAB.z0 - 0.003, 0.78, 0.22, 0.014, 0.005);

  // Vantaux : l'action « Entrer dans l'ascenseur » est posée dessus
  const vantaux = [-1, 1].map((s) => {
    const g = new THREE.BoxGeometry(O, CAB.hp, 0.045), p = g.attributes.position, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) t.setXY(i, (p.getX(i) + s * O / 2 + O) / (2 * O), p.getY(i) / CAB.hp + 0.5);
    const m = new THREE.Mesh(g, M.portes); m.castShadow = m.receiveShadow = true; m.position.set(s * O / 2, CAB.hp / 2, Z - 0.16); scene.add(m); return m;
  });
  interactifs.push(zone(scene, 0, CAB.hp / 2, Z - 0.14, 2 * O + 0.3, CAB.hp, 0.1, { type: 'ascenseur' }), zone(scene, 0, CAB.hp / 2, CAB.z0 + 0.05, 2 * O, CAB.hp, 0.1, { type: 'portes', cabine: true }));

  // Cadran à aiguille au-dessus de la porte
  const yc = CAB.hp + 0.235, r = 0.32, gc = new THREE.CircleGeometry(r, 48, 0, Math.PI), uvc = gc.attributes.uv, pc = gc.attributes.position;
  for (let i = 0; i < pc.count; i++) uvc.setXY(i, pc.getX(i) / r / 2 + 0.5, pc.getY(i) / r);
  const tc = T.cadran(), cadran = new THREE.Mesh(gc, new THREE.MeshStandardMaterial({ map: tc, emissiveMap: tc, emissive: 0xffb866, emissiveIntensity: 0.4, roughness: 0.4 })); cadran.position.set(0, yc, Z + 0.03); scene.add(cadran);
  poser(new THREE.TorusGeometry(r, 0.02, 14, 60, Math.PI).translate(0, yc, Z + 0.03), M.laiton); poser(new THREE.TorusGeometry(r + 0.045, 0.009, 10, 60, Math.PI).translate(0, yc, Z + 0.015), M.laiton); poser(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 28).rotateX(Math.PI / 2).translate(0, yc + 0.02, Z + 0.05), M.laiton);
  const aiguille = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.26, 4).translate(0, 0.13, 0).scale(1, 1, 0.3), M.noir); aiguille.position.set(0, yc + 0.005, Z + 0.048); scene.add(aiguille);
  C.finir(scene);
  return { M, interactifs, aiguille, ici, vers, ecrire: E.ecrire, ouvrir: (t) => vantaux.forEach((m, i) => { m.position.x = (i ? 1 : -1) * (O / 2 + t * (O - 0.02)); }) };
}
