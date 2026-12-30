// Construction du couloir et de l'ascenseur. Unités : mètres.
// Le joueur part de z = 0 et avance vers z négatif ; l'ascenseur est au bout, à z = -LONG.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';

export const LARG = 2.8, HAUT = 3, LONG = 21;
const X = LARG / 2;
const PORTES = [-3.2, -7.7, -12.2, -16.7], OUV = 1.0, HP = 2.18, NICHE = 0.16;
const APPLIQUES = [0, 1, 2, 3, 4].map((k) => -0.95 - 4.5 * k);
export const CAB = { x: 0.85, y: 2.45, z0: -LONG - 0.26, z1: -LONG - 1.95, ouv: 0.65, hp: 2.2 };

// Ajoute aux matériaux l'éclairage des appliques et l'ombrage des angles (occlusion ambiante),
// calculés directement dans le shader : bien moins cher que 10 vraies lumières.
function eclairer(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMonde = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMonde;
      float coin(float d, float n) { return 1. - .62 * exp(-max(d, 0.) / .16) * (1. - abs(n)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 nM = inverseTransformDirection(normal, viewMatrix);
      if (vMonde.z > -${LONG.toFixed(1)} - .12) {
        float k = floor((-.95 - vMonde.z) / 4.5);
        float lum = 0.;
        for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) {
          vec3 L = vec3(j == 0 ? -${(X - 0.2).toFixed(3)} : ${(X - 0.2).toFixed(3)}, 1.93, -.95 - 4.5 * clamp(k + float(i), 0., 4.)) - vMonde;
          float d2 = dot(L, L);
          lum += max(dot(nM, L) / sqrt(d2), 0.) / (d2 + .05);
        }
        totalEmissiveRadiance += diffuseColor.rgb * (1. - metalnessFactor * .8) * vec3(1., .72, .45) * lum * .4;
      }`)
      .replace('#include <opaque_fragment>', `
      bool dansCabine = vMonde.z < ${CAB.z0.toFixed(2)};
      vec3 b = dansCabine ? vec3(${CAB.x}, ${CAB.y}, ${CAB.z1}) : vec3(${X}, ${HAUT.toFixed(1)}, -${LONG.toFixed(1)});
      outgoingLight *= coin(b.x - abs(vMonde.x), nM.x) * coin(vMonde.y, nM.y) * coin(b.y - vMonde.y, nM.y) * coin(vMonde.z - b.z, nM.z);
      #include <opaque_fragment>`);
  };
  return m;
}
const std = (p) => eclairer(new THREE.MeshStandardMaterial(p));

export function construire(scene) {
  const noyer = T.bois([66, 38, 24], [142, 90, 56]), porte = T.bois([92, 52, 31], [176, 114, 70]);
  const pp = T.papierPeint(), mq = T.moquette(LARG), pl = T.platre(), mb = T.marbre();
  const M = {
    noyer: std({ ...noyer, roughness: 0.52, normalScale: new THREE.Vector2(0.5, 0.5) }),
    porte: std({ ...porte, roughness: 0.46, normalScale: new THREE.Vector2(0.5, 0.5) }),
    papier: std({ map: pp.map, normalMap: pp.normalMap, roughnessMap: pp.metal, metalnessMap: pp.metal, metalness: 1, roughness: 1 }),
    moquette: std({ ...mq, roughness: 1, envMapIntensity: 0.8 }),
    platre: std({ color: 0xeadfc8, normalMap: pl, roughness: 0.9, normalScale: new THREE.Vector2(0.35, 0.35) }),
    marbre: std({ map: mb, roughness: 0.14 }),
    laiton: std({ color: 0xf0c983, metalness: 1, roughness: 0.4, envMapIntensity: 2.2, roughnessMap: T.brosse(false) }),
    bronze: std({ color: 0xb5a58c, metalness: 1, roughness: 0.42, roughnessMap: T.brosse(true) }),
    noir: std({ color: 0x0c0a09, roughness: 0.6 }),
    velours: std({ color: 0x6b1722, roughness: 0.95, side: THREE.DoubleSide }),
    feuille: std({ color: 0x2f6137, roughness: 0.5, side: THREE.DoubleSide }),
    ceramique: std({ color: 0x1b4a48, roughness: 0.18 }),
    tableau: std({ map: T.tableaux(), roughness: 0.35 }),
    verre: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.74, 0.42).multiplyScalar(3.4) }),
    spot: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.86, 0.66).multiplyScalar(5) }),
    plafonnier: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.88, 0.7).multiplyScalar(2) }),
    ville: new THREE.MeshBasicMaterial({ map: T.ville(), color: 0xcccccc }),
  };

  // ---- Outils : tout ce qui est fixe est fusionné par matériau (peu d'appels de dessin).
  const lots = new Map();
  const v = new THREE.Vector3();
  function poser(geo, mat, { uv = 'monde', tourne = false } = {}) {
    geo = geo.index ? geo.toNonIndexed() : geo;
    const p = geo.attributes.position, n = geo.attributes.normal, t = geo.attributes.uv;
    if (uv === 'monde') for (let i = 0; i < p.count; i += 3) {
      v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(new THREE.Vector3().fromBufferAttribute(n, i + k));
      const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z);
      for (let k = i; k < i + 3; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
        const a = ax > ay && ax > az ? [z, y] : ay > az ? [x, z] : [x, y];
        tourne ? t.setXY(k, a[1], a[0]) : t.setXY(k, a[0], a[1]);
      }
    }
    if (!lots.has(mat)) lots.set(mat, []);
    lots.get(mat).push(geo);
  }
  // Boîte définie par son centre ; r = rayon des arêtes arrondies.
  const boite = (mat, x, y, z, w, h, d, r = 0, o) =>
    poser((r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d)).translate(x, y, z), mat, o);
  const H = { tourne: true };

  // Boîte plaquée sur un mur : (a = position le long du mur, y, saillie e, longueur l, hauteur h, épaisseur d)
  const murLat = (s) => (mat, a, y, e, l, h, d, r, o) => boite(mat, s * (X - e), y, a, d, h, l, r, o);
  const murBout = (z, s) => (mat, a, y, e, l, h, d, r, o) => boite(mat, a, y, z + s * e, l, h, d, r, o);

  function lambris(mur, a0, a1) {
    const l = a1 - a0, c = (a0 + a1) / 2;
    if (l < 0.08) return;
    mur(M.noyer, c, 0.5, 0.01, l, 1, 0.02);
    mur(M.noyer, c, 0.08, 0.025, l, 0.16, 0.05, 0.012, H);
    mur(M.noyer, c, 0.175, 0.02, l, 0.03, 0.04, 0.012, H);
    mur(M.noyer, c, 1.0, 0.03, l, 0.05, 0.06, 0.018, H);
    mur(M.noyer, c, 0.955, 0.02, l, 0.04, 0.04, 0.015, H);
    mur(M.laiton, c, 1.035, 0.012, l, 0.012, 0.024, 0.004);
    const n = Math.max(1, Math.round(l / 0.72)), p = l / n;
    for (let i = 0; i < n; i++) {
      const m = a0 + p * (i + 0.5), w = p - 0.16;
      if (w < 0.08) continue;
      for (const y of [0.27, 0.86]) mur(M.noyer, m, y, 0.026, w, 0.03, 0.026, 0.011, H);
      for (const k of [-1, 1]) mur(M.noyer, m + k * (w / 2 - 0.015), 0.565, 0.026, 0.03, 0.62, 0.026, 0.011);
      mur(M.noyer, m, 0.565, 0.022, w - 0.12, 0.47, 0.02, 0.009);
    }
  }

  // ---- Sol et plafond
  boite(M.moquette, 0, -0.05, -LONG / 2, LARG, 0.1, LONG);
  for (const p of PORTES) for (const s of [-1, 1]) boite(M.marbre, s * (X + 0.15), -0.045, p, 0.3, 0.1, OUV);
  boite(M.platre, 0, HAUT + 0.05, -LONG / 2, LARG + 0.4, 0.1, LONG + 0.4);

  // Corniche profilée
  const profil = new THREE.Shape([[0, 0], [0.17, 0], [0.17, -0.025], [0.14, -0.03], [0.12, -0.055], [0.08, -0.075], [0.05, -0.11], [0.045, -0.145], [0.025, -0.15], [0.025, -0.19], [0, -0.19]].map((q) => new THREE.Vector2(...q)));
  const corniche = (l) => new THREE.ExtrudeGeometry(profil, { depth: l, bevelEnabled: false });
  poser(corniche(LONG).translate(-X, HAUT, -LONG), M.platre);
  poser(corniche(LONG).rotateY(Math.PI).translate(X, HAUT, 0), M.platre);
  poser(corniche(LARG).rotateY(Math.PI / 2).translate(-X, HAUT, 0), M.platre);
  poser(corniche(LARG).rotateY(-Math.PI / 2).translate(X, HAUT, -LONG), M.platre);
  // Poutres de plafond au droit des appliques
  for (const z of APPLIQUES) {
    boite(M.platre, 0, HAUT - 0.05, z, LARG, 0.1, 0.34, 0.01);
    boite(M.platre, 0, HAUT - 0.11, z, LARG, 0.03, 0.24, 0.01);
  }

  // ---- Murs latéraux
  const interactifs = [], obstacles = [];
  const zone = (x, y, z, w, h, d, infos) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, y, z);
    m.updateMatrixWorld(); m.userData = infos; interactifs.push(m); return m;
  };
  let affiche = 0;
  for (const s of [-1, 1]) {
    const mur = murLat(s);
    let a = 0;
    const bornes = [...PORTES.map((p) => [p + OUV / 2, p - OUV / 2]), [-LONG, null]];
    for (const [z0, z1] of bornes) {
      boite(M.papier, s * (X + 0.15), HAUT / 2, (a + z0) / 2, 0.3, HAUT, a - z0);
      lambris(mur, z0 + (z1 === null ? 0 : 0.11), a - (a ? 0.11 : 0));
      if (z1 !== null) boite(M.papier, s * (X + 0.15), (HP + HAUT) / 2, (z0 + z1) / 2, 0.3, HAUT - HP, z0 - z1);
      a = z1;
    }
    PORTES.forEach((p, i) => {
      // Chambranle
      for (const k of [-1, 1]) {
        mur(M.noyer, p + k * (OUV / 2 + 0.05), HP / 2 + 0.03, 0.02, 0.12, HP + 0.06, 0.06, 0.014);
        mur(M.noyer, p + k * (OUV / 2 + 0.095), HP / 2 + 0.03, 0.035, 0.03, HP + 0.06, 0.05, 0.012);
        mur(M.noyer, p + k * (OUV / 2 - 0.012), HP / 2, -0.09, 0.03, HP, 0.2);
        mur(M.noyer, p + k * (OUV / 2 + 0.05), 0.1, 0.03, 0.14, 0.2, 0.09, 0.01);
      }
      mur(M.noyer, p, HP - 0.012, -0.09, OUV, 0.03, 0.2, 0, H);
      mur(M.noyer, p, HP + 0.08, 0.025, OUV + 0.24, 0.13, 0.07, 0.014, H);
      mur(M.noyer, p, HP + 0.16, 0.045, OUV + 0.32, 0.035, 0.11, 0.014, H);
      // Vantail et ses panneaux moulurés
      const e = -NICHE;
      mur(M.porte, p, HP / 2, e - 0.02, OUV - 0.05, HP - 0.03, 0.05, 0.004);
      for (const [y, h] of [[0.52, 0.66], [1.5, 1.02]]) {
        const w = OUV - 0.3;
        for (const k of [-1, 1]) {
          mur(M.porte, p, y + k * h / 2, e + 0.012, w + 0.035, 0.035, 0.026, 0.011, H);
          mur(M.porte, p + k * w / 2, y, e + 0.012, 0.035, h, 0.026, 0.011);
        }
        mur(M.porte, p, y, e + 0.008, w - 0.14, h - 0.14, 0.022, 0.01);
      }
      mur(M.laiton, p, 0.09, e + 0.008, OUV - 0.12, 0.15, 0.006);
      // Poignée
      const q = p + 0.41;
      mur(M.laiton, q, 0.98, e + 0.01, 0.045, 0.24, 0.014, 0.006);
      poser(new THREE.CylinderGeometry(0.011, 0.011, 0.055, 14).rotateZ(Math.PI / 2).translate(s * (X + NICHE - 0.04), 1.02, q), M.laiton);
      poser(new THREE.CapsuleGeometry(0.012, 0.1, 6, 14).rotateX(Math.PI / 2).translate(s * (X + NICHE - 0.07), 1.02, q - 0.045), M.laiton);
      mur(M.noir, q, 0.92, e + 0.018, 0.008, 0.02, 0.002);
      // Numéro
      const num = 401 + i * 2 + (s > 0 ? 1 : 0);
      const pq = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), std({ map: T.plaque(num), roughness: 0.35 }));
      pq.position.set(s * (X + NICHE - 0.026), 1.72, p); pq.rotation.y = -s * Math.PI / 2; scene.add(pq);
      zone(s * (X + 0.14), 1.1, p, 0.12, HP, OUV, { type: 'chambre', num, texte: 'Ouvrir la ' + num });
      // Lumière sous certaines portes : quelqu'un est là
      if ((i + (s > 0 ? 1 : 0)) % 3 === 0) mur(M.plafonnier, p, 0.008, e + 0.007, OUV - 0.08, 0.008, 0.004);
    });

    // Appliques
    for (const z of APPLIQUES) {
      mur(M.laiton, z, 1.9, 0.012, 0.11, 0.42, 0.024, 0.01);
      mur(M.laiton, z, 1.9, 0.03, 0.06, 0.34, 0.03, 0.01);
      const x = s * (X - 0.12), cyl = (m, r1, r2, h, y) => poser(new THREE.CylinderGeometry(r1, r2, h, 24).translate(x, y, z), m);
      mur(M.laiton, z, 1.76, 0.07, 0.025, 0.02, 0.1, 0.006);
      cyl(M.laiton, 0.055, 0.03, 0.05, 1.775); cyl(M.laiton, 0.06, 0.06, 0.012, 1.8);
      cyl(M.verre, 0.047, 0.047, 0.26, 1.935);
      cyl(M.laiton, 0.06, 0.06, 0.012, 2.065); cyl(M.laiton, 0.02, 0.055, 0.04, 2.09);
      for (let k = 0; k < 6; k++) {
        const t = k * Math.PI / 3; poser(new THREE.CylinderGeometry(0.004, 0.004, 0.26, 6).translate(x + Math.cos(t) * 0.054, 1.935, z + Math.sin(t) * 0.054), M.laiton);
      }
    }
    // Affiches encadrées de part et d'autre des appliques
    for (const z of APPLIQUES.slice(1, 4)) for (const k of [-1, 1]) {
      const c = z + k * 0.92, y = 1.72, w = 0.6, h = 0.72;
      for (const j of [-1, 1]) {
        mur(M.laiton, c, y + j * h / 2, 0.02, w + 0.05, 0.05, 0.04, 0.012, H);
        mur(M.laiton, c + j * w / 2, y, 0.02, 0.05, h, 0.04, 0.012);
      }
      const g = new THREE.PlaneGeometry(w, h), t = g.attributes.uv, n = affiche++ * 3 % 4;
      for (let i = 0; i < 4; i++) t.setXY(i, (t.getX(i) + n % 2) / 2, (t.getY(i) + (n >> 1)) / 2);
      poser(g.rotateY(-s * Math.PI / 2).translate(s * (X - 0.012), y, c), M.tableau, { uv: 'propre' });
    }
  }

  // ---- Fond côté départ : fenêtre de nuit et rideaux
  {
    const mur = murBout(0, -1);
    boite(M.papier, 0, HAUT / 2, 0.1, LARG, HAUT, 0.2);
    lambris(mur, -X, X);
    poser(new THREE.PlaneGeometry(1.2, 1.5).rotateY(Math.PI).translate(0, 1.85, -0.006), M.ville, { uv: 'propre' });
    for (const k of [-1, 1]) {
      mur(M.noyer, k * 0.62, 1.85, 0.03, 0.08, 1.6, 0.07, 0.014);
      mur(M.noyer, 0, 1.85 + k * 0.78, 0.03, 1.32, 0.08, 0.07, 0.014, H);
      mur(M.noyer, k * 0.2, 1.85, 0.018, 0.03, 1.5, 0.03, 0.008);
      mur(M.noyer, 0, 1.85 + k * 0.28, 0.018, 1.2, 0.03, 0.03, 0.008, H);
      const r = new THREE.PlaneGeometry(0.42, 2.62, 70, 1), q = r.attributes.position;
      for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 95) * 0.028);
      r.computeVertexNormals(); poser(r.rotateY(Math.PI).translate(k * 0.86, 1.36, -0.13), M.velours);
    }
    poser(new THREE.CylinderGeometry(0.016, 0.016, 2.3, 14).rotateZ(Math.PI / 2).translate(0, 2.69, -0.13), M.laiton);
    for (const k of [-1, 1]) poser(new THREE.SphereGeometry(0.035, 20, 14).translate(k * 1.16, 2.69, -0.13), M.laiton);
  }

  // ---- Consoles, vases et plantes
  const tour = (pts, mat, x, y, z) => poser(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((q) => new THREE.Vector2(...q))).getPoints(40), 40).translate(x, y, z), mat, { uv: 'propre' });
  function plante(x, y, z, n, taille, graine) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + graine, l = taille * (0.65 + 0.35 * Math.abs(Math.sin(i * 7.3))), ouv = 0.25 + 0.75 * (i / n);
      const g = new THREE.PlaneGeometry(1, 1, 2, 10), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const t = p.getY(k) + 0.5, w = p.getX(k) * taille * 0.13 * Math.sin(Math.PI * Math.min(1, t * 0.88 + 0.1));
        const r = l * ouv * t * 0.8, h = l * (t * (1.25 - ouv * 0.45) - ouv * 0.65 * t * t);
        p.setXYZ(k, w, h - Math.abs(w) * -0.35, r);
      }
      g.computeVertexNormals();
      let gx = 0, gz = 0; { g.rotateY(a); g.computeBoundingBox(); const b = g.boundingBox;
        // La plante reste du bon côté du mur
        gx = Math.max(0, -X + 0.07 - (x + b.min.x)) - Math.max(0, x + b.max.x - X + 0.07); }
      if (Math.abs(gx) > 0.06) continue;
      poser(g.translate(x + gx, y, z + gz), M.feuille);
    }
  }
  function console_(s, z) {
    const x = s * (X - 0.2);
    boite(M.marbre, x, 0.83, z, 0.3, 0.035, 0.95, 0.008);
    boite(M.noyer, x, 0.765, z, 0.25, 0.09, 0.86, 0.006, H);
    boite(M.laiton, x - s * 0.126, 0.765, z, 0.006, 0.012, 0.8);
    for (const k of [-1, 1]) for (const j of [-1, 1]) {
      poser(new THREE.CylinderGeometry(0.02, 0.011, 0.72, 16).translate(x + j * 0.1, 0.36, z + k * 0.39), M.noyer);
      poser(new THREE.CylinderGeometry(0.0135, 0.012, 0.07, 16).translate(x + j * 0.1, 0.035, z + k * 0.39), M.laiton);
    }
    tour([[0.001, 0], [0.05, 0], [0.085, 0.07], [0.09, 0.13], [0.04, 0.22], [0.032, 0.26], [0.05, 0.29], [0.044, 0.288], [0.028, 0.25]], M.ceramique, x, 0.848, z);
    plante(x, 1.1, z, 12, 0.3, s);
    obstacles.push([x - 0.16, x + 0.16, z - 0.48, z + 0.48]);
  }
  console_(1, APPLIQUES[1]); console_(-1, APPLIQUES[3]);
  function pot(x, z) {
    tour([[0.001, 0], [0.11, 0], [0.13, 0.03], [0.17, 0.2], [0.18, 0.36], [0.185, 0.38], [0.165, 0.385], [0.16, 0.33]], M.ceramique, x, 0, z);
    poser(new THREE.TorusGeometry(0.182, 0.008, 10, 40).rotateX(Math.PI / 2).translate(x, 0.372, z), M.laiton);
    poser(new THREE.CircleGeometry(0.165, 30).rotateX(-Math.PI / 2).translate(x, 0.34, z), M.noir);
    plante(x, 0.33, z, 34, 0.85, x);
    obstacles.push([x - 0.18, x + 0.18, z - 0.18, z + 0.18]);
  }
  pot(-1.1, -LONG + 0.32); pot(1.1, -0.42);

  // ---- Mur de l'ascenseur
  const Z = -LONG, O = CAB.ouv, mur = murBout(Z, 1);
  for (const s of [-1, 1]) {
    boite(M.papier, s * (O + X) / 2, HAUT / 2, Z - 0.06, X - O, HAUT, 0.12);
    lambris(mur, s > 0 ? O + 0.27 : -X, s > 0 ? X : -O - 0.27);
    // Portail de marbre à gradins
    mur(M.marbre, s * (O + 0.09), CAB.hp / 2 + 0.03, 0.045, 0.18, CAB.hp + 0.06, 0.09, 0.006);
    mur(M.marbre, s * (O + 0.225), CAB.hp / 2 + 0.03, 0.025, 0.09, CAB.hp + 0.06, 0.05, 0.006);
    mur(M.laiton, s * (O + 0.181), CAB.hp / 2 + 0.03, 0.05, 0.012, CAB.hp + 0.06, 0.09);
    boite(M.laiton, s * (O + 0.004), CAB.hp / 2, Z - 0.015, 0.012, CAB.hp, 0.21);
  }
  boite(M.papier, 0, (CAB.hp + HAUT) / 2, Z - 0.06, 2 * O, HAUT - CAB.hp, 0.12);
  mur(M.marbre, 0, CAB.hp + 0.11, 0.05, 2 * O + 0.36, 0.2, 0.1, 0.006);
  mur(M.marbre, 0, CAB.hp + 0.085, 0.025, 2 * O + 0.54, 0.15, 0.05, 0.006);
  mur(M.laiton, 0, CAB.hp + 0.215, 0.055, 2 * O + 0.4, 0.016, 0.12, 0.004);
  mur(M.laiton, 0, CAB.hp + 0.004, 0, 2 * O, 0.012, 0.18);
  boite(M.laiton, 0, -0.045, Z - 0.13, 2 * O + 0.02, 0.1, 0.27);
  for (const d of [-0.13, -0.16, -0.19]) boite(M.noir, 0, 0.0055, Z + d, 2 * O, 0.001, 0.008);

  // Cadran d'étage à aiguille
  const yc = CAB.hp + 0.235, R = 0.32;
  const gc = new THREE.CircleGeometry(R, 48, 0, Math.PI), uvc = gc.attributes.uv, pc = gc.attributes.position;
  for (let i = 0; i < pc.count; i++) uvc.setXY(i, pc.getX(i) / R / 2 + 0.5, pc.getY(i) / R);
  const tc = T.cadran();
  const cadran = new THREE.Mesh(gc, new THREE.MeshStandardMaterial({ map: tc, emissiveMap: tc, emissive: 0xffb866, emissiveIntensity: 0.55, roughness: 0.4 }));
  cadran.position.set(0, yc, Z + 0.03); scene.add(cadran);
  poser(new THREE.TorusGeometry(R, 0.02, 14, 60, Math.PI).translate(0, yc, Z + 0.03), M.laiton);
  poser(new THREE.TorusGeometry(R + 0.045, 0.009, 10, 60, Math.PI).translate(0, yc, Z + 0.015), M.laiton);
  poser(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 28).rotateX(Math.PI / 2).translate(0, yc + 0.02, Z + 0.05), M.laiton);
  const aiguille = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.24, 4).translate(0, 0.12, 0).scale(1, 1, 0.3), M.noir);
  aiguille.position.set(0, yc + 0.005, Z + 0.048); scene.add(aiguille);

  // Bouton d'appel
  const xb = 1.13;
  mur(M.laiton, xb, 1.24, 0.008, 0.11, 0.22, 0.016, 0.006);
  const bouton = (x, y, z, ry, r, tex) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const an = new THREE.MeshStandardMaterial({ color: 0x2a2018, emissive: 0xffa030, emissiveIntensity: 0, roughness: 0.4 });
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.16, 10, 32), an);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.92, 0.014, 32).rotateX(Math.PI / 2), M.laiton);
    const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.74, 28), new THREE.MeshStandardMaterial({ map: T.pastille(tex), roughness: 0.4 }));
    face.position.z = 0.0075; const c = new THREE.Group(); c.add(cap, face); g.add(anneau, c); scene.add(g);
    return { cap: c, allumer: (o) => { an.emissiveIntensity = o ? 3 : 0; } };
  };
  const appel = bouton(xb, 1.24, Z + 0.018, 0, 0.03, '▲');
  zone(xb, 1.24, Z + 0.04, 0.3, 0.4, 0.08, { type: 'appel', texte: "Appeler l'ascenseur" });

  // ---- Cabine
  const cz = (CAB.z0 + CAB.z1) / 2, cp = CAB.z0 - CAB.z1;
  const g1 = std({ map: mb, roughness: 0.12 }), g2 = std({ color: 0xd8ccb4, roughness: 0.14 });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++)
    boite((i + j) % 2 ? g1 : g2, -CAB.x + (i + 0.5) * CAB.x / 3, -0.045, CAB.z1 + (j + 0.5) * cp / 6, CAB.x / 3, 0.1, cp / 6);
  const paroi = (m2) => {
    const l = m2.l, f = m2.f;
    f(M.porte, 0, CAB.y / 2, -0.02, l, CAB.y, 0.04);
    f(M.bronze, 0, 1.68, 0.006, l - 0.16, 1.16, 0.012, 0.004);
    f(M.laiton, 0, 0.07, 0.012, l, 0.14, 0.024, 0.005);
    f(M.laiton, 0, 1.075, 0.01, l, 0.02, 0.02, 0.005); f(M.laiton, 0, 2.28, 0.01, l, 0.02, 0.02, 0.005);
    for (let i = 0; i < 3; i++) {
      const w = l / 3; f(M.porte, (i - 1) * w, 0.6, 0.008, w - 0.09, 0.74, 0.024, 0.01);
      if (i) f(M.laiton, (i - 1.5) * w, 1.68, 0.012, 0.012, 1.16, 0.01);
    }
  };
  for (const s of [-1, 1]) paroi({ l: cp, f: (m, a, y, e, l, h, d, r) => boite(m, s * (CAB.x - e), y, cz + a, d, h, l, r) });
  paroi({ l: 2 * CAB.x, f: (m, a, y, e, l, h, d, r) => boite(m, a, y, CAB.z1 + e, l, h, d, r) });
  // Main courante
  poser(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 18).rotateZ(Math.PI / 2).translate(0, 0.98, CAB.z1 + 0.07), M.laiton);
  poser(new THREE.CylinderGeometry(0.018, 0.018, 1.2, 18).rotateX(Math.PI / 2).translate(-CAB.x + 0.07, 0.98, cz), M.laiton);
  for (const k of [-0.6, 0, 0.6]) boite(M.laiton, k, 0.98, CAB.z1 + 0.035, 0.02, 0.02, 0.07);
  // Retours de façade, linteau, plafond lumineux
  for (const s of [-1, 1]) boite(M.bronze, s * (O + CAB.x) / 2, CAB.y / 2, CAB.z0 + 0.02, CAB.x - O, CAB.y, 0.04);
  boite(M.bronze, 0, (CAB.hp + CAB.y) / 2, CAB.z0 + 0.02, 2 * O, CAB.y - CAB.hp, 0.04);
  boite(M.platre, 0, CAB.y + 0.05, cz, 2 * CAB.x, 0.1, cp + 0.1);
  const halo = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 1.1), M.plafonnier); halo.position.set(0, CAB.y - 0.012, cz); scene.add(halo);
  for (const k of [-1, 1]) {
    boite(M.laiton, 0, CAB.y - 0.015, cz + k * 0.56, 1.16, 0.04, 0.03, 0.006); boite(M.laiton, k * 0.56, CAB.y - 0.015, cz, 0.03, 0.04, 1.1, 0.006);
    boite(M.laiton, k * 0.185, CAB.y - 0.024, cz, 0.012, 0.016, 1.1);
  }
  // Tableau de commande, sur la paroi droite
  const zp = CAB.z0 - 0.42, xp = CAB.x - 0.02;
  boite(M.laiton, xp, 1.36, zp, 0.014, 0.62, 0.28, 0.006);
  const etages = [];
  for (let e = 1; e <= 8; e++) etages[e] = bouton(xp - 0.012, 1.24 + ((e - 1) >> 1) * 0.105, zp + (e % 2 ? -0.06 : 0.06), -Math.PI / 2, 0.036, String(e));
  etages[4].allumer(true);
  const commande = bouton(xp - 0.012, 1.12, zp, -Math.PI / 2, 0.036, '◆');
  zone(xp, 1.11, zp, 0.05, 0.13, 0.28, { type: 'portes', texte: 'Fermer les portes', cabine: true });
  zone(xp, 1.41, zp, 0.05, 0.46, 0.28, { type: 'etages', texte: 'Choisir un étage', cabine: true });

  // Vantaux coulissants
  const mv = std({ ...T.portesAscenseur(), metalness: 0.95, roughness: 1 });
  const vantaux = [-1, 1].map((s) => {
    const g = new THREE.BoxGeometry(O, CAB.hp, 0.045), p = g.attributes.position, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) t.setXY(i, (p.getX(i) + s * O / 2 + O) / (2 * O), p.getY(i) / CAB.hp + 0.5);
    const m = new THREE.Mesh(g, mv); m.castShadow = m.receiveShadow = true; m.position.set(s * O / 2, CAB.hp / 2, Z - 0.16); scene.add(m); return m;
  });
  const ouvrir = (t) => vantaux.forEach((m, i) => { m.position.x = (i ? 1 : -1) * (O / 2 + t * (O - 0.02)); });

  // ---- Plafonniers encastrés : vraies lumières avec ombres
  const spots = [...PORTES.map((z) => [z, HAUT]), [-19.75, HAUT], [cz, CAB.y]];
  for (const [z, y] of spots) {
    const cab = y !== HAUT;
    if (!cab) {
      poser(new THREE.TorusGeometry(0.085, 0.014, 12, 40).rotateX(Math.PI / 2).translate(0, y - 0.004, z), M.laiton);
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.078, 32).rotateX(Math.PI / 2), M.spot); d.position.set(0, y - 0.004, z); scene.add(d);
    }
    const l = new THREE.SpotLight(0xffdcb0, cab ? 14 : 30, 9, cab ? 1.25 : 1.05, cab ? 0.5 : 0.9, 2);
    l.position.set(0, y - 0.04, z); l.target.position.set(0, 0, z);
    l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = 0.08; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; l.shadow.radius = 4;
    scene.add(l, l.target);
  }

  const lumineux = new Set([M.verre, M.spot, M.plafonnier, M.ville]);
  for (const [mat, geos] of lots) {
    const m = new THREE.Mesh(mergeGeometries(geos.map((g) => { g.clearGroups(); return g; })), mat);
    m.castShadow = m.receiveShadow = !lumineux.has(mat); scene.add(m);
  }
  return { M, mv, interactifs, obstacles, aiguille, appel, commande, ouvrir };
}
