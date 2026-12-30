// Construit un étage complet : couloir, façade d'ascenseur, quatre portes et quatre pièces.
import * as THREE from 'three';
import * as T from './textures.js';
import * as F from './motifs.js';
import { std, lueur, chantier, zone, hasard, H, U, X, DEBUT, FOND, PORTES, OUV, HP, APPLIQUES, PI_X, PI_L, PI_Z, CAB } from './outils.js';
import { LAMPES, OBJETS } from './objets.js';
import { piece, typePiece } from './pieces.js';
import { etage } from './etages.js';
import { coffret } from './coffret.js';

const LONG = DEBUT - FOND, MIL = (DEBUT + FOND) / 2, NICHE = 0.16;
// Textures communes à tous les étages (créées une seule fois)
let B;
function base() {
  if (B) return B;
  const bois = T.bois([150, 140, 132], [250, 244, 238]), ns = new THREE.Vector2(0.5, 0.5);
  B = { bois: { ...bois, normalScale: ns }, platre: T.platre(), marbre: T.marbre(), brosse: T.brosse(false), brosseH: T.brosse(true) };
  B.communs = { // matériaux qui ne changent pas d'un étage à l'autre
    laiton: std({ color: 0xf0c983, metalness: 1, roughness: 0.4, envMapIntensity: 2.2, roughnessMap: B.brosse }),
    marbre: std({ map: B.marbre, roughness: 0.14 }), noir: std({ color: 0x0c0a09, roughness: 0.6 }), blanc: std({ color: 0xe9e4d8, roughness: 0.45 }),
    fer: std({ color: 0x3a3836, metalness: 0.9, roughness: 0.55, envMapIntensity: 1.6 }), metal: std({ color: 0xb4bcc2, metalness: 1, roughness: 0.42, roughnessMap: B.brosseH, envMapIntensity: 1.8 }),
    rouge: std({ color: 0xb8201e, roughness: 0.4 }), orange: std({ color: 0xe07018, roughness: 0.5 }), cuir: std({ color: 0x7a4526, roughness: 0.5 }), terre: std({ color: 0xb0603a, roughness: 0.85 }),
    feutre: std({ color: 0x14653c, roughness: 1 }), miroir: std({ color: 0xffffff, metalness: 1, roughness: 0.04, envMapIntensity: 1.6 }), spot: lueur(0xffdcaa, 5),
    portes: std({ ...T.portesAscenseur(), metalness: 0.95, roughness: 1, envMapIntensity: 2.2 }), bronze: std({ color: 0xb5a58c, metalness: 1, roughness: 0.42, roughnessMap: B.brosseH, envMapIntensity: 1.5 }),
  };
  return B;
}
export const communs = () => base().communs;
export const texturesBase = () => base();
const melange = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);

function materiaux(E) {
  const [m1, m2, t, s1, s2, w, lum] = E.c, { bois, platre } = base(), nt = new THREE.Vector2(0.35, 0.35);
  const clair = new THREE.Color(w).multiplyScalar(1.5), sombre = E.plafond === 'ciel' ? 0.6 : 1;
  const vert = E.pal === 'glace' || E.pal === 'neige' ? 0x5c8a78 : E.pal === 'prune' || E.pal === 'lilas' ? 0x6a4a8a : 0x2f6137;
  const motif2 = ['rayures', 'uni', 'points', 'quadrille', 'losanges', 'fleurs', 'chevrons', 'planches'].filter((q) => q !== E.motif)[E.n % 7];
  return { ...communs(),
    papier: std(F.mur(E.motif, [m1, m2, t])), papier2: std(F.mur(motif2, [m2, '#' + melange(m2, '#ffffff', 0.14).getHexString(), t])),
    sol: std(F.sol(E.sol, E.c)), solPiece: std({ ...F.sol(E.n % 2 ? 'planches' : 'chevron', E.c) }),
    bois: std({ ...bois, color: clair, roughness: 0.52 }), porte: std({ ...bois, color: E.bas === 'metal' ? melange(m2, '#c8d0d8', 0.35) : melange(clair, t, 0.22), roughness: 0.46 }),
    platre: std({ color: melange('#eadfc8', m2, E.n % 3 ? 0.18 : 0.4), normalMap: platre, normalScale: nt, roughness: 0.9 }),
    pierre: std({ color: melange(m2, '#8a8680', 0.45), normalMap: platre, normalScale: new THREE.Vector2(1.6, 1.6), roughness: 0.85, flatShading: false }),
    deco: std({ color: melange(t, m1, 0.1), roughness: 0.6 }), tissu: std({ color: melange(s1, s2, 0.25), roughness: 0.95 }), tissu2: std({ color: melange(s1, m2, 0.2), roughness: 0.95, side: THREE.DoubleSide }),
    feuille: std({ color: vert, roughness: 0.5, side: THREE.DoubleSide }), ceramique: std({ color: melange(m2, s2, 0.4), roughness: 0.18 }), cristal: std({ color: melange(lum, '#ffffff', 0.4), roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.72, envMapIntensity: 2 }),
    tableau: std({ map: F.tableaux(E.c, E.n), roughness: 0.35 }), verre: lueur(lum, 3.2 * sombre + 0.4), verre2: lueur(melange(t, lum, 0.4), 1.5), panneau: lueur(melange(lum, '#ffffff', 0.4), 1.7),
    vue: new THREE.MeshBasicMaterial({ map: F.vue(E.vue, E.n), color: 0xcccccc }), ciel: E.plafond === 'ciel' ? new THREE.MeshBasicMaterial({ map: F.vue(E.vue, E.n + 200, true), color: 0xb0b0b0 }) : null,
  };
}

const profil = new THREE.Shape([[0, 0], [0.17, 0], [0.17, -0.025], [0.14, -0.03], [0.12, -0.055], [0.08, -0.075], [0.05, -0.11], [0.045, -0.145], [0.025, -0.15], [0.025, -0.19], [0, -0.19]].map((q) => new THREE.Vector2(...q)));

const souffle = () => new Promise((r) => setTimeout(r));
export async function construireEtage(n) {
  const E = etage(n), M = materiaux(E), h = hasard(n), G = new THREE.Group(), C = chantier(), { poser, boite } = C, HAUT = E.haut;
  await souffle();
  const interactifs = [], obstacles = [], chambres = [];

  function bas(mur, a0, a1) {
    const l = a1 - a0, c = (a0 + a1) / 2;
    if (l < 0.08) return;
    if (E.bas === 'lambris') {
      mur(M.bois, c, 0.5, 0.01, l, 1, 0.02); mur(M.bois, c, 0.08, 0.025, l, 0.16, 0.05, 0.012, H); mur(M.bois, c, 1.0, 0.03, l, 0.05, 0.06, 0.018, H); mur(M.bois, c, 0.955, 0.02, l, 0.04, 0.04, 0.015, H); mur(M.laiton, c, 1.035, 0.012, l, 0.012, 0.024, 0.004);
      const k = Math.max(1, Math.round(l / 0.72)), p = l / k;
      for (let i = 0; i < k; i++) {
        const m = a0 + p * (i + 0.5), w = p - 0.16; if (w < 0.08) continue;
        for (const y of [0.27, 0.86]) mur(M.bois, m, y, 0.026, w, 0.03, 0.026, 0.011, H);
        for (const q of [-1, 1]) mur(M.bois, m + q * (w / 2 - 0.015), 0.565, 0.026, 0.03, 0.62, 0.026, 0.011);
        mur(M.bois, m, 0.565, 0.022, w - 0.12, 0.47, 0.02, 0.009);
      }
    } else if (E.bas === 'metal') {
      mur(M.metal, c, 0.15, 0.015, l, 0.3, 0.03, 0.006); mur(M.fer, c, 0.31, 0.02, l, 0.03, 0.04, 0.01); mur(M.verre2, c, 0.345, 0.008, l, 0.012, 0.012);
      for (const y of [0.98, 1.06]) mur(M.metal, c, y, 0.035, l, 0.03, 0.03, 0.014);
    } else if (E.bas === 'pierre') {
      for (let p = a0; p < a1 - 0.01;) { let w = 0.3 + h() * 0.35; if (a1 - p - w < 0.2) w = a1 - p; const e = 0.03 + h() * 0.03; mur(M.pierre, p + w / 2, 0.17 + h() * 0.03, e / 2, w - 0.012, 0.36, e, 0.015); p += w; }
    } else { mur(M.bois, c, 0.08, 0.012, l, 0.16, 0.024, 0.008, H); if (n % 2) mur(M.deco, c, HAUT - 0.55, 0.01, l, 0.05, 0.02, 0.008); }
  }

  // ---- Sol et plafond
  boite(M.sol, 0, -0.05, MIL, 2 * X, 0.1, LONG);
  for (const p of PORTES) for (const s of [-1, 1]) boite(M.marbre, s * (X + 0.15), -0.047, p, 0.3, 0.1, OUV);
  if (M.ciel) {
    poser(new THREE.PlaneGeometry(4, LONG + 0.4).rotateX(Math.PI / 2).translate(0, HAUT + 0.02, MIL), M.ciel, { uv: 'propre' });
    for (let z = DEBUT - 0.6; z > FOND; z -= 1.6) boite(M.fer, 0, HAUT - 0.03, z, 2 * X, 0.05, 0.05); // verrière
    for (const x of [-0.7, 0, 0.7]) boite(M.fer, x, HAUT - 0.03, MIL, 0.03, 0.04, LONG);
  } else {
    boite(M.platre, 0, HAUT + 0.05, MIL, 2 * X + 0.4, 0.1, LONG + 0.4);
    if (E.plafond === 'bois') {
      for (let z = DEBUT - 0.5; z > FOND + 0.3; z -= 1.55) if (PORTES.every((p) => Math.abs(p - z) > 0.25)) boite(M.bois, 0, HAUT - 0.1, z, 2 * X, 0.2, 0.16, 0.012, H);
      for (const s of [-1, 1]) boite(M.bois, s * (X - 0.08), HAUT - 0.1, MIL, 0.16, 0.2, LONG, 0.012);
    } else {
      const co = (l) => new THREE.ExtrudeGeometry(profil, { depth: l, bevelEnabled: false });
      poser(co(LONG).translate(-X, HAUT, FOND), M.platre); poser(co(LONG).rotateY(Math.PI).translate(X, HAUT, DEBUT), M.platre);
      poser(co(2 * X).rotateY(Math.PI / 2).translate(-X, HAUT, DEBUT), M.platre); poser(co(2 * X).rotateY(-Math.PI / 2).translate(X, HAUT, FOND), M.platre);
      for (const z of APPLIQUES) if (E.plafond === 'caissons') { boite(M.platre, 0, HAUT - 0.05, z, 2 * X, 0.1, 0.34, 0.01); boite(M.platre, 0, HAUT - 0.11, z, 2 * X, 0.03, 0.24, 0.01); }
      if (E.plafond === 'dalles') for (const z of [-9.7, -10.95, -13.45, -14.7, -15.95, -18.45]) { boite(M.metal, 0, HAUT - 0.01, z, 1.3, 0.03, 0.66, 0.006); boite(M.panneau, 0, HAUT - 0.024, z, 1.2, 0.012, 0.56); }
    }
  }
  await souffle();

  // ---- Murs latéraux, portes et pièces
  for (const s of [-1, 1]) {
    const mur = C.murLat(s);
    let a = DEBUT;
    for (const [z0, z1] of [...PORTES.map((p) => [p + OUV / 2, p - OUV / 2]), [FOND, null]]) {
      boite(M.papier, s * (X + 0.15), HAUT / 2, (a + z0) / 2, 0.3, HAUT, a - z0);
      bas(mur, z0 + (z1 === null ? 0 : 0.11), a - (a === DEBUT ? 0 : 0.11));
      obstacles.push([Math.min(s * (X - 0.03), s * PI_X), Math.max(s * (X - 0.03), s * PI_X), z0, a]);
      if (z1 !== null) boite(M.papier, s * (X + 0.15), (HP + HAUT) / 2, (z0 + z1) / 2, 0.3, HAUT - HP, OUV);
      a = z1;
    }
    for (let i = 0; i < 2; i++) {
      const p = PORTES[i], D = chantier(), m = D.murLat(s), e = -NICHE, num = 4 * (n - 1) + 1 + (i ? 0 : 2) + (s > 0 ? 0 : 1);
      for (const k of [-1, 1]) {
        mur(M.bois, p + k * (OUV / 2 + 0.05), HP / 2 + 0.03, 0.02, 0.12, HP + 0.06, 0.06, 0.014); mur(M.bois, p + k * (OUV / 2 + 0.095), HP / 2 + 0.03, 0.035, 0.03, HP + 0.06, 0.05, 0.012);
        mur(M.bois, p + k * (OUV / 2 - 0.006), HP / 2, -0.15, 0.014, HP, 0.3);
      }
      mur(M.bois, p, HP - 0.006, -0.15, OUV, 0.014, 0.3, 0, H); mur(M.bois, p, HP + 0.08, 0.025, OUV + 0.24, 0.13, 0.07, 0.014, H); mur(M.bois, p, HP + 0.16, 0.045, OUV + 0.32, 0.035, 0.11, 0.014, H);
      // Vantail mobile : panneaux des deux côtés, poignées, plaque
      m(M.porte, p, HP / 2, e - 0.02, OUV - 0.03, HP - 0.02, 0.05, 0.004);
      for (const f of [1, -1]) {
        const E2 = (d) => e - 0.02 + f * (0.02 + d);
        for (const [y, hh] of [[0.52, 0.66], [1.5, 1.02]]) {
          const w = OUV - 0.3;
          for (const k of [-1, 1]) { m(M.porte, p, y + k * hh / 2, E2(0.012), w + 0.035, 0.035, 0.026, 0.011, H); m(M.porte, p + k * w / 2, y, E2(0.012), 0.035, hh, 0.026, 0.011); }
          m(M.porte, p, y, E2(0.008), w - 0.14, hh - 0.14, 0.022, 0.01);
        }
        const q = p + 0.42; m(M.laiton, q, 0.98, E2(0.01), 0.045, 0.24, 0.014, 0.006); m(M.laiton, q, 1.02, E2(0.04), 0.02, 0.02, 0.055, 0.008); m(M.laiton, q - 0.045, 1.02, E2(0.07), 0.12, 0.022, 0.022, 0.01);
      }
      m(M.laiton, p, 0.09, e + 0.008, OUV - 0.12, 0.15, 0.006);
      const pivot = new THREE.Group(), corps = D.finir(new THREE.Group()), zg = p - OUV / 2 + 0.02, xg = s * (X + NICHE + 0.02);
      const pq = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), std({ map: T.plaque(num), roughness: 0.35 })); pq.position.set(s * (X + NICHE - 0.026), 1.6, p); pq.rotation.y = -s * Math.PI / 2; corps.add(pq);
      pivot.position.set(xg, 0, zg); corps.position.set(-xg, 0, -zg); pivot.add(corps); G.add(pivot);
      const type = typePiece(n, i * 2 + (s > 0 ? 1 : 0)), P = piece(M, s, p, type, h, n), K = coffret(M, s, p);
      P.G.visible = false; P.G.add(K.G); G.add(P.G); obstacles.push(...P.obstacles, K.obstacle);
      const c = { s, z: p, num, type, t: 0, but: 0, pivot, G: P.G, coffret: K,
        ferme: [Math.min(s * X, s * PI_X), Math.max(s * X, s * PI_X), p - OUV / 2, p + OUV / 2],
        vantail: [Math.min(xg, s * 2.5), Math.max(xg, s * 2.5), zg - 0.02, zg + 0.02] };
      K.zone.userData.chambre = c; interactifs.push(K.zone); chambres.push(c);
      interactifs.push(zone(corps, xg, 1.1, p, 0.1, HP, OUV, { type: 'chambre', chambre: c }));
      await souffle();
    }
    for (const z of APPLIQUES) LAMPES[E.lampe](C, M, s, z, mur);
    for (const k of [-1, 1]) {
      const c = APPLIQUES[1] + k * 1.0, y = 1.72, w = 0.62, hh = 0.74, q = (h() * 4) | 0;
      for (const j of [-1, 1]) { mur(M.laiton, c, y + j * hh / 2, 0.02, w + 0.05, 0.05, 0.04, 0.012, H); mur(M.laiton, c + j * w / 2, y, 0.02, 0.05, hh, 0.04, 0.012); }
      const g = new THREE.PlaneGeometry(w, hh), t = g.attributes.uv; for (let i = 0; i < 4; i++) t.setXY(i, (t.getX(i) + q % 2) / 2, (t.getY(i) + (q >> 1)) / 2);
      poser(g.rotateY(-s * Math.PI / 2).translate(s * (X - 0.012), y, c), M.tableau, { uv: 'propre' });
    }
  }
  // Limites extérieures des pièces
  for (const s of [-1, 1]) obstacles.push([s > 0 ? PI_X + PI_L - 0.05 : -99, s > 0 ? 99 : -PI_X - PI_L + 0.05, FOND, DEBUT], ...[[PORTES[1] + PI_Z, PORTES[0] - PI_Z], [PORTES[0] + PI_Z, DEBUT], [FOND, PORTES[1] - PI_Z]].map(([a, b]) => [s > 0 ? PI_X : -99, s > 0 ? 99 : -PI_X, a, b]));

  // ---- Objets du couloir
  [[1.17, APPLIQUES[1]], [-1.17, APPLIQUES[1]], [1.15, DEBUT - 0.5], [-1.15, FOND + 0.55]].forEach(([x, z], i) => {
    OBJETS[E.objet](C, M, x, z, n + i, [-X + 0.07, X - 0.07]); obstacles.push([x - 0.17, x + 0.17, z - 0.36, z + 0.36]);
  });

  // ---- Fenêtre au départ du couloir
  {
    const mur = C.murBout(DEBUT, -1);
    boite(M.papier, 0, HAUT / 2, DEBUT + 0.1, 2 * X, HAUT, 0.2); bas(mur, -X, X);
    poser(new THREE.PlaneGeometry(1.2, 1.5).rotateY(Math.PI).translate(0, 1.85, DEBUT - 0.006), M.vue, { uv: 'propre' });
    for (const k of [-1, 1]) {
      mur(M.bois, k * 0.62, 1.85, 0.03, 0.08, 1.6, 0.07, 0.014); mur(M.bois, 0, 1.85 + k * 0.78, 0.03, 1.32, 0.08, 0.07, 0.014, H); mur(M.bois, k * 0.2, 1.85, 0.018, 0.03, 1.5, 0.03, 0.008); mur(M.bois, 0, 1.85 + k * 0.28, 0.018, 1.2, 0.03, 0.03, 0.008, H);
      if (E.bas === 'metal' || E.bas === 'pierre') continue;
      const r = new THREE.PlaneGeometry(0.42, 2.62, 70, 1), q = r.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 95) * 0.028);
      r.computeVertexNormals(); poser(r.rotateY(Math.PI).translate(k * 0.86, 1.36, DEBUT - 0.13), M.tissu2);
    }
    if (E.bas !== 'metal' && E.bas !== 'pierre') poser(new THREE.CylinderGeometry(0.016, 0.016, 2.3, 14).rotateZ(Math.PI / 2).translate(0, 2.69, DEBUT - 0.13), M.laiton);
  }

  // ---- Façade de l'ascenseur
  const Z = FOND, O = CAB.ouv, mur = C.murBout(Z, 1);
  for (const s of [-1, 1]) {
    boite(M.papier, s * (O + X) / 2, HAUT / 2, Z - 0.06, X - O, HAUT, 0.12); bas(mur, s > 0 ? O + 0.27 : -X, s > 0 ? X : -O - 0.27);
    mur(M.marbre, s * (O + 0.09), CAB.hp / 2 + 0.03, 0.045, 0.18, CAB.hp + 0.06, 0.09, 0.006); mur(M.marbre, s * (O + 0.225), CAB.hp / 2 + 0.03, 0.025, 0.09, CAB.hp + 0.06, 0.05, 0.006);
    mur(M.laiton, s * (O + 0.181), CAB.hp / 2 + 0.03, 0.05, 0.012, CAB.hp + 0.06, 0.09); boite(M.laiton, s * (O + 0.004), CAB.hp / 2, Z - 0.015, 0.012, CAB.hp, 0.21);
  }
  boite(M.papier, 0, (CAB.hp + HAUT) / 2, Z - 0.06, 2 * O, HAUT - CAB.hp, 0.12);
  mur(M.marbre, 0, CAB.hp + 0.11, 0.05, 2 * O + 0.36, 0.2, 0.1, 0.006); mur(M.marbre, 0, CAB.hp + 0.085, 0.025, 2 * O + 0.54, 0.15, 0.05, 0.006); mur(M.laiton, 0, CAB.hp + 0.215, 0.055, 2 * O + 0.4, 0.016, 0.12, 0.004); mur(M.laiton, 0, CAB.hp + 0.004, 0, 2 * O, 0.012, 0.18);
  // Plaque de l'étage
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2), std({ map: T.plaque('N° ' + n), roughness: 0.35 })); pl.position.set(1.15, 1.75, Z + 0.012); G.add(pl);

  if (!M.ciel) for (const z of [...PORTES, -19.75]) { poser(new THREE.TorusGeometry(0.085, 0.014, 12, 36).rotateX(Math.PI / 2).translate(0, HAUT - 0.004, z), M.laiton); poser(new THREE.CircleGeometry(0.078, 28).rotateX(Math.PI / 2).translate(0, HAUT - 0.006, z), M.spot); }
  C.finir(G, new Set([M.cristal]));

  function detruire() {
    const fixes = new Set(Object.values(communs())), gardees = new Set([B.bois.map, B.bois.normalMap, B.bois.roughnessMap, B.platre]);
    G.traverse((o) => {
      if (!o.isMesh) return; o.geometry.dispose();
      if (o.material && !fixes.has(o.material)) { for (const t of Object.values(o.material)) if (t?.isTexture && !gardees.has(t)) t.dispose(); o.material.dispose(); }
    });
  }
  return { n, E, G, interactifs, obstacles, chambres, detruire };
}
