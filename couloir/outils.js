// Matériaux éclairés et outils de construction partagés.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Plan d'un étage, en mètres. L'ascenseur est à z = FOND, la fenêtre à z = DEBUT.
export const X = 1.4, DEBUT = -8.6, FOND = -21, PORTES = [-12.2, -17.2], OUV = 1, HP = 2.18;
export const APPLIQUES = [-9.7, -14.7, -19.7];
export const PI_X = 1.7, PI_L = 4.2, PI_Z = 2.35, PI_H = 2.8; // pièces : début, profondeur, demi-largeur, hauteur
export const CAB = { x: 0.85, y: 2.45, z0: FOND - 0.26, z1: FOND - 1.95, ouv: 0.65, hp: 2.2 };

export const U = { uLum: { value: new THREE.Color() }, uPiece: { value: new THREE.Color() }, uHaut: { value: 3 } };
const f = (n) => n.toFixed(3);
// Éclairage des appliques et des pièces + ombrage des angles, calculés dans le shader :
// bien moins cher que de vraies lumières.
function eclairer(m) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMonde = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMonde; uniform vec3 uLum, uPiece; uniform float uHaut;
      float coin(float d, float n) { return 1. - .62 * exp(-max(d, 0.) / .16) * (1. - abs(n)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 nM = inverseTransformDirection(normal, viewMatrix);
      float ax = abs(vMonde.x), pz = vMonde.z > -14.7 ? ${f(PORTES[0])} : ${f(PORTES[1])};
      bool piece = ax > 1.64 && vMonde.z > ${f(FOND)};
      vec3 diffus = diffuseColor.rgb * (1. - metalnessFactor * .8);
      if (piece) {
        vec3 L = vec3(sign(vMonde.x) * ${f(PI_X + PI_L / 2)}, 2.2, pz) - vMonde; float d2 = dot(L, L);
        totalEmissiveRadiance += diffus * uPiece * (max(dot(nM, L) / sqrt(d2), 0.) * .9 + .12) / (d2 * .55 + .5);
      } else if (vMonde.z > ${f(FOND - 0.12)}) {
        float k = floor((${f(APPLIQUES[0])} - vMonde.z) / 5.), lum = 0.;
        for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) {
          vec3 L = vec3(j == 0 ? -1.2 : 1.2, 1.93, ${f(APPLIQUES[0])} - 5. * clamp(k + float(i), 0., 2.)) - vMonde;
          float d2 = dot(L, L); lum += max(dot(nM, L) / sqrt(d2), 0.) / (d2 + .05);
        }
        totalEmissiveRadiance += diffus * uLum * lum * .42;
      }`)
      .replace('#include <opaque_fragment>', `
      bool cabine = vMonde.z < ${f(CAB.z0)};
      vec4 b = piece ? vec4(min(ax - ${f(PI_X)}, ${f(PI_X + PI_L)} - ax), ${f(PI_H)}, ${f(PI_Z)} - abs(vMonde.z - pz), 1.)
        : cabine ? vec4(${f(CAB.x)} - ax, ${f(CAB.y)}, vMonde.z - ${f(CAB.z1)}, 1.) : vec4(${f(X)} - ax, uHaut, min(vMonde.z - ${f(FOND)}, ${f(DEBUT)} - vMonde.z), 1.);
      outgoingLight *= coin(b.x, nM.x) * coin(vMonde.y, nM.y) * coin(b.y - vMonde.y, nM.y) * coin(b.z, nM.z);
      #include <opaque_fragment>`);
  };
  return m;
}
export const std = (p) => eclairer(new THREE.MeshStandardMaterial(p));
export const lueur = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
export const H = { tourne: true };

// Un « chantier » accumule des formes puis les fusionne par matériau (peu d'appels de dessin).
const v = new THREE.Vector3(), q = new THREE.Vector3();
const modeles = new Map(); // les boîtes arrondies identiques ne sont calculées qu'une fois
function arrondie(w, h, d, r) {
  const k = [w, h, d, r].map((n) => n.toFixed(3)).join();
  if (!modeles.has(k)) { if (modeles.size > 600) modeles.clear(); modeles.set(k, new RoundedBoxGeometry(w, h, d, 1, r)); }
  return modeles.get(k).clone();
}
export function chantier() {
  const lots = new Map();
  function poser(geo, mat, { uv = 'monde', tourne = false } = {}) {
    if (geo.index) geo = geo.toNonIndexed();
    const p = geo.attributes.position, n = geo.attributes.normal, t = geo.attributes.uv;
    if (uv === 'monde') for (let i = 0; i < p.count; i += 3) {
      v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(q.fromBufferAttribute(n, i + k));
      const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z), m = ax > ay && ax > az ? 0 : ay > az ? 1 : 2;
      for (let k = i; k < i + 3; k++) {
        const a = m ? p.getX(k) : p.getZ(k), b = m === 1 ? p.getZ(k) : p.getY(k);
        tourne ? t.setXY(k, b, a) : t.setXY(k, a, b);
      }
    }
    geo.clearGroups();
    if (!lots.has(mat)) lots.set(mat, []);
    lots.get(mat).push(geo);
  }
  const boite = (mat, x, y, z, w, h, d, r = 0, o) =>
    poser((r ? arrondie(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d)).translate(x, y, z), mat, o);
  return {
    poser, boite,
    cyl: (mat, x, y, z, r1, r2, h, n = 20) => poser(new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y, z), mat),
    boule: (mat, x, y, z, r, sy = 1, n = 22) => poser(new THREE.SphereGeometry(r, n, n * 0.7 | 0).scale(1, sy, 1).translate(x, y, z), mat),
    tour: (mat, x, y, z, pts) => poser(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((k) => new THREE.Vector2(...k))).getPoints(30), 32).translate(x, y, z), mat, { uv: 'propre' }),
    // Boîtes plaquées sur un mur : a = position le long du mur, e = saillie
    murLat: (s) => (mat, a, y, e, l, h, d, r, o) => boite(mat, s * (X - e), y, a, d, h, l, r, o),
    murBout: (z, s) => (mat, a, y, e, l, h, d, r, o) => boite(mat, a, y, z + s * e, l, h, d, r, o),
    finir(groupe, sansOmbre = new Set()) {
      for (const [mat, geos] of lots) {
        const m = new THREE.Mesh(mergeGeometries(geos), mat);
        m.castShadow = m.receiveShadow = !(mat.isMeshBasicMaterial || sansOmbre.has(mat)); groupe.add(m);
      }
      return groupe;
    },
  };
}
export const zone = (parent, x, y, z, w, h, d, infos) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, y, z); m.visible = false; m.userData = infos; parent.add(m); m.updateMatrixWorld(); return m;
};
export const hasard = (graine) => { let s = graine * 7919 + 13; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
