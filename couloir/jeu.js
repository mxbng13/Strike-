import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { construireEtage } from './decor.js';
import { construireCabine } from './cabine.js';
import { U, CAB, FOND, DEBUT, PORTES, PI_X, PI_L, PI_H } from './outils.js';
import { etage } from './etages.js';
import { angleEtage } from './textures.js';
import * as sons from './sons.js';

const $ = (i) => document.getElementById(i);
const tactile = matchMedia('(pointer: coarse)').matches;
$('aide').textContent = tactile
  ? "Pouce gauche pour marcher, pouce droit pour regarder. Touchez l'action qui s'affiche pour vous en servir."
  : "ZQSD ou flèches pour marcher, souris pour regarder, Maj pour courir, E ou clic pour agir. Échap libère la souris.";

const RAYON = 0.27, YEUX = 1.66;
let rendu;
try {
  rendu = new THREE.WebGLRenderer({ canvas: $('vue'), antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  $('jouer').textContent = 'La 3D (WebGL) est indisponible sur ce navigateur';
  throw e;
}
rendu.toneMapping = THREE.ACESFilmicToneMapping;
rendu.toneMappingExposure = 1.5;
rendu.shadowMap.enabled = true;
rendu.shadowMap.type = THREE.PCFSoftShadowMap;
rendu.shadowMap.autoUpdate = false; // le décor est fixe : ombres recalculées seulement quand les portes bougent

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020202);
const camera = new THREE.PerspectiveCamera(68, 1, 0.04, 60);
camera.rotation.order = 'YXZ';

// La police doit être prête avant de dessiner les plaques et le cadran.
await Promise.race([document.fonts.load('40px Limelight', '0123456789').then(() => document.fonts.load("600 40px 'Josefin Sans'")).catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
await new Promise((r) => setTimeout(r, 30));
const D = construireCabine(scene);
D.ouvrir(0);

// ---- Lumières : toujours les mêmes, déplacées d'un étage à l'autre (évite de recompiler les shaders)
const lampe = (z, y, force, angle, pen) => {
  const l = new THREE.SpotLight(0xffdcb0, force, 9, angle, pen, 2); l.position.set(0, y, z); l.target.position.set(0, 0, z);
  l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = 0.08; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; l.shadow.radius = 4; scene.add(l, l.target); return l;
};
const spots = [...PORTES, -19.75].map((z) => lampe(z, 2.96, 30, 1.05, 0.9));
lampe((CAB.z0 + CAB.z1) / 2, CAB.y - 0.04, 9, 1.25, 0.6);
const lampePiece = lampe(PORTES[0], PI_H - 0.5, 0, 1.3, 0.7);
const eclairerPiece = (c) => { const x = c.s * (PI_X + PI_L / 2); lampePiece.position.set(x, PI_H - 0.5, c.z); lampePiece.target.position.set(x, 0, c.z); lampePiece.target.updateMatrixWorld(); lampePiece.intensity = 13 * lampePiece.userData.k; };

// ---- Étage courant. Reflets : la scène est photographiée puis réutilisée comme éclairage indirect.
const pmrem = new THREE.PMREMGenerator(rendu);
const cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }), oeil = new THREE.CubeCamera(0.05, 50, cube);
scene.add(oeil); let envs = [];
const photo = (z) => { oeil.position.set(0, 1.5, z); rendu.shadowMap.needsUpdate = true; oeil.update(rendu, scene); const t = pmrem.fromCubemap(cube.texture); envs.push(t); return t.texture; };
scene.environmentIntensity = 1.35;
let F = null; // l'étage affiché
function afficher(N) {
  if (F) scene.remove(F.G);
  scene.add(N.G);
  const blanc = new THREE.Color(1, 1, 1), lum = new THREE.Color(N.E.c[6]).lerp(blanc, 0.28);
  // Compense la clarté du décor : moins de lumière sur les étages blancs, plus sur les étages sombres.
  const clarte = [0, 1, 3, 4].reduce((s, i) => { const c = new THREE.Color(N.E.c[i]); return s + (c.r * 0.3 + c.g * 0.6 + c.b * 0.1) / 4; }, 0);
  const k = Math.max(0.42, Math.min(1.5, (0.075 / clarte) ** 0.45));
  U.uLum.value.copy(lum).multiplyScalar(k); U.uPiece.value.copy(lum).lerp(new THREE.Color(1, 0.85, 0.68), 0.6).multiplyScalar(1.5 * Math.min(1.1, k)); U.uHaut.value = N.E.haut;
  for (const l of spots) { l.position.y = N.E.haut - 0.04; l.color.copy(lum).lerp(blanc, 0.35); l.intensity = 30 * k * (N.E.haut / 3) ** 2; }
  lampePiece.intensity = 0; lampePiece.userData.k = Math.min(1.1, k);
  const vieux = envs; envs = [];
  scene.environment = photo(-14); const un = envs[0]; scene.environment = photo(-14); // deux passages : deux rebonds de lumière
  un.dispose(); envs.shift(); vieux.forEach((t) => t.dispose());
  if (F) F.detruire();
  F = N; rendu.shadowMap.needsUpdate = true;
}
afficher(await construireEtage(1));
D.M.bronze.envMap = pmrem.fromCubemap((oeil.position.set(0, 1.4, (CAB.z0 + CAB.z1) / 2), oeil.update(rendu, scene), cube.texture)).texture;
rendu.shadowMap.needsUpdate = true;

// ---- Rendu final : anticrénelage, halo des lampes, étalonnage
const compo = new EffectComposer(rendu, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
compo.addPass(new RenderPass(scene, camera));
compo.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.55, 1.2));
compo.addPass(new OutputPass());
let densite = Math.min(devicePixelRatio, tactile ? 1.6 : 2);
function dimensionner() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h; camera.fov = w < h ? 78 : 66; camera.updateProjectionMatrix();
  rendu.setPixelRatio(densite); rendu.setSize(w, h, false);
  compo.setPixelRatio(densite); compo.setSize(w, h);
}
addEventListener('resize', dimensionner); dimensionner();

// ---- Joueur
const J = { x: 0, z: DEBUT - 1.3, lacet: 0, tangage: 0, vx: 0, vz: 0, marche: 0, auto: false };
let enJeu = false;
const touches = new Set(), manche = { x: 0, y: 0 };
const murs = [ // x0, x1, z0, z1
  [-9, 9, DEBUT - 0.16, DEBUT + 1], [-9, -CAB.ouv, CAB.z0, FOND + 0.05], [CAB.ouv, 9, CAB.z0, FOND + 0.05],
  [-9, -CAB.x + 0.02, -99, CAB.z0], [CAB.x - 0.02, 9, -99, CAB.z0], [-9, 9, -99, CAB.z1 + 0.02],
];
const seuil = [-9, 9, CAB.z0 + 0.05, FOND - 0.05];
function bloque(x, z) {
  const touche = ([a, b, c, d]) => {
    const dx = x - Math.max(a, Math.min(b, x)), dz = z - Math.max(c, Math.min(d, z));
    return dx * dx + dz * dz < RAYON * RAYON;
  };
  return murs.some(touche) || F.obstacles.some(touche) || (A.t < 0.85 && touche(seuil)) || F.chambres.some((c) => touche(c.t > 0.8 ? c.vantail : c.ferme));
}

// ---- Portes des pièces
const dansPiece = (c) => J.x * c.s > PI_X - 0.35 && Math.abs(J.z - c.z) < 2.4;
function chambres(dt) {
  for (const c of F.chambres) {
    const passe = Math.abs(J.x * c.s - 1.55) < 0.55 && Math.abs(J.z - c.z) < 0.8;
    if (c.but && !dansPiece(c) && Math.hypot(J.x - c.s * 1.5, J.z - c.z) > 3.2) { c.but = 0; sons.porte(); } // se referme derrière vous
    if (c.t === c.but || (!c.but && passe)) continue;
    c.t = c.but ? Math.min(1, c.t + dt / 0.55) : Math.max(0, c.t - dt / 0.55);
    c.pivot.rotation.y = c.s * 1.52 * c.t * c.t * (3 - 2 * c.t); c.G.visible = c.t > 0 || dansPiece(c); rendu.shadowMap.needsUpdate = true;
  }
}

// ---- Ascenseur : absent → arrive → pause → ouvre → ouvert → ferme → la (→ voyage → pause)
const A = { etat: 'absent', etage: 8, t: 0, attente: 0, dest: 0, vitesse: 1, pret: null };
const dansCabine = () => J.z < CAB.z0;
const auSeuil = () => Math.abs(J.z - (FOND - 0.13)) < RAYON + 0.2 && Math.abs(J.x) < CAB.ouv + 0.1;
function ouvrir() { A.etat = 'ouvre'; sons.portes(); }
function fermer() { A.etat = 'ferme'; sons.portes(); }
const arrivee = () => { sons.machinerie(false); sons.sonnette(); A.etat = 'pause'; A.attente = 0.5; };
function avancer(but, dt) { const d = but - A.etage; A.etage += Math.sign(d) * Math.min(Math.abs(d), A.vitesse * dt); return A.etage === but; }
function lancer(but, duree) { A.vitesse = Math.max(1, Math.abs(but - A.etage) / duree); sons.machinerie(true); }
function voyager() {
  A.etat = 'voyage'; A.pret = null; lancer(A.dest, 2.2 + Math.abs(A.dest - A.etage) * 0.025);
  // L'étage suivant se construit pendant le trajet, portes fermées.
  construireEtage(A.dest).then((N) => { afficher(N); A.pret = N; }).catch((e) => { console.error(e); A.dest = F.n; A.pret = F; message("Cet étage n'a pas pu s'ouvrir, retour au précédent."); });
}
function ascenseur(dt) {
  if (A.etat === 'arrive') { if (avancer(F.n, dt)) arrivee(); }
  else if (A.etat === 'voyage') {
    if (avancer(A.dest, dt) && A.pret) { A.dest = 0; arrivee(); message(`Étage ${F.n} · ${F.E.nom} · pièces ${F.n * 4 - 3} à ${F.n * 4}`); }
  } else if (A.etat === 'pause') { if ((A.attente -= dt) < 0) ouvrir(); }
  else if (A.etat === 'ouvre' || A.etat === 'ferme') {
    if (A.etat === 'ferme' && auSeuil()) ouvrir();
    A.t = Math.max(0, Math.min(1, A.t + (A.etat === 'ouvre' ? dt : -dt) / 1.3));
    D.ouvrir(A.t * A.t * (3 - 2 * A.t)); rendu.shadowMap.needsUpdate = true;
    if (A.t === 1 && A.etat === 'ouvre') { A.etat = 'ouvert'; A.attente = A.dest ? 1 : 9; }
    else if (A.t === 0) {
      if (A.dest && dansCabine()) voyager();
      else if (A.dest) { A.etage = A.dest; A.dest = 0; A.etat = 'absent'; } // parti sans vous
      else A.etat = 'la';
    }
  } else if (A.etat === 'ouvert') {
    if (auSeuil() || (dansCabine() && !A.dest)) A.attente = A.dest ? 1 : 9;
    else if ((A.attente -= dt) < 0) fermer();
  }
  const roule = A.etat === 'arrive' || A.etat === 'voyage', n = Math.round(A.etage);
  D.aiguille.rotation.z = angleEtage(A.etage) + (roule ? Math.sin(performance.now() / 45) * 0.008 : 0);
  D.ecrire((A.etat === 'voyage' ? (A.dest > A.etage ? '▲ ' : '▼ ') : '') + n); D.ici(roule ? 0 : n); D.vers(A.dest);
}

// ---- Actions
let finMessage;
function message(t) { $('message').textContent = t; $('message').style.opacity = 1; clearTimeout(finMessage); finMessage = setTimeout(() => { $('message').style.opacity = 0; }, 2800); }
const rayon = new THREE.Raycaster(); rayon.far = 3.2;
let cible = null;
function viser() {
  rayon.setFromCamera({ x: 0, y: 0 }, camera);
  const dedans = dansCabine(), t = rayon.intersectObjects([...D.interactifs, ...F.interactifs], false).find((r) => !!r.object.userData.cabine === dedans);
  cible = t && (t.object.userData.type !== 'chambre' || t.distance < 2.1) ? t.object.userData : null;
  if (cible?.type === 'chambre') { const c = cible.chambre; cible.texte = (c.but ? 'Fermer la pièce ' : 'Ouvrir la pièce ') + c.num; }
  if (cible?.type === 'ascenseur') {
    if (Math.abs(J.x) > 1.4 || !['absent', 'la', 'ouvert', 'ouvre', 'ferme'].includes(A.etat)) cible = null;
    else cible.texte = A.etat === 'absent' ? "Appeler l'ascenseur" : "Entrer dans l'ascenseur";
  }
  if (cible?.type === 'portes') { if (['voyage', 'pause'].includes(A.etat)) cible = null; else cible.texte = A.etat === 'ouvert' || A.etat === 'ouvre' ? 'Sortir' : 'Ouvrir les portes'; }
  if (cible?.type === 'etage') { if (A.etat === 'voyage' || A.etat === 'pause') cible = null; else cible.texte = `Étage ${cible.n} · ${etage(cible.n).nom}`; }
  $('point').classList.toggle('on', !!cible);
  $('action').hidden = !cible;
  const txt = cible ? (tactile ? cible.texte : 'E · ' + cible.texte) : '';
  if ($('action').textContent !== txt) $('action').textContent = txt;
}
function agir() {
  if (!cible || !enJeu) return;
  if (cible.type === 'chambre') {
    const c = cible.chambre; sons.poignee(); setTimeout(sons.porte, 120);
    if (c.but) c.but = 0;
    else { for (const o of F.chambres) if (!dansPiece(o)) o.but = 0; c.but = 1; eclairerPiece(c); message(`Pièce ${c.num} · ${c.type}`); }
  }
  if (cible.type === 'ascenseur') {
    if (A.etat === 'absent') { sons.clic(); A.etat = 'arrive'; lancer(F.n, 1.8); message("L'ascenseur arrive…"); }
    else { if (A.etat === 'la') sons.sonnette(); if (A.etat !== 'ouvert' && A.etat !== 'ouvre') ouvrir(); J.auto = 1; }
  }
  if (cible.type === 'portes') { if (A.etat === 'ouvert' || A.etat === 'ouvre') { A.dest = 0; J.auto = -1; } else { A.dest = 0; sons.clic(); ouvrir(); } }
  if (cible.type === 'etage') {
    sons.clic();
    if (cible.n === F.n) { message('Vous y êtes déjà.'); if (A.etat === 'la' || A.etat === 'ferme') { A.dest = 0; ouvrir(); } }
    else { A.dest = cible.n; J.auto = 0; if (A.etat === 'la') voyager(); else fermer(); }
  }
}

// ---- Commandes
const regarder = (dx, dy, k) => {
  J.lacet -= dx * k; J.tangage = Math.max(-1.45, Math.min(1.45, J.tangage - dy * k));
};
const pause = () => { enJeu = false; touches.clear(); manche.x = manche.y = 0; $('jeu').hidden = true; $('menu').hidden = false; $('jouer').textContent = 'Reprendre'; };
$('jouer').onclick = async () => {
  sons.demarrer(); enJeu = true; $('menu').hidden = true; $('jeu').hidden = false; $('jouer').blur();
  // Si la capture de la souris est refusée, on regarde en faisant glisser.
  if (!tactile) try { await $('vue').requestPointerLock(); } catch { message('Maintenez le clic et glissez pour regarder.'); }
};
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && enJeu) pause(); });
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && enJeu && !document.pointerLockElement) return pause();
  if (!enJeu) return;
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  touches.add(e.code); if (e.code === 'KeyE' && !e.repeat) agir();
});
addEventListener('keyup', (e) => touches.delete(e.code));
addEventListener('blur', () => touches.clear());
document.addEventListener('mousemove', (e) => { if (enJeu && document.pointerLockElement) regarder(e.movementX, e.movementY, 0.0021); });
$('action').onclick = agir;
const doigts = new Map(), vue = $('vue');
vue.addEventListener('pointerdown', (e) => {
  if (!enJeu) return;
  if (document.pointerLockElement) { if (e.button === 0) agir(); return; }
  vue.setPointerCapture(e.pointerId);
  const marche = e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && ![...doigts.values()].some((d) => d.marche);
  doigts.set(e.pointerId, { marche, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY });
  if (marche) { const m = $('manche'); m.hidden = false; m.style.left = e.clientX + 'px'; m.style.top = e.clientY + 'px'; m.firstElementChild.style.transform = ''; }
});
vue.addEventListener('pointermove', (e) => {
  const d = doigts.get(e.pointerId); if (!d) return;
  if (d.marche) {
    let x = (e.clientX - d.ox) / 50, y = (e.clientY - d.oy) / 50; const l = Math.max(1, Math.hypot(x, y));
    manche.x = x / l; manche.y = y / l; $('manche').firstElementChild.style.transform = `translate(${manche.x * 50}px,${manche.y * 50}px)`;
  } else regarder(e.clientX - d.x, e.clientY - d.y, 0.0052);
  d.x = e.clientX; d.y = e.clientY;
});
for (const t of ['pointerup', 'pointercancel']) vue.addEventListener(t, (e) => {
  if (doigts.get(e.pointerId)?.marche) { manche.x = manche.y = 0; $('manche').hidden = true; }
  doigts.delete(e.pointerId);
});

function deplacer(dt) {
  const k = (...c) => c.some((t) => touches.has(t)) ? 1 : 0;
  let ax = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + manche.x, az = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + manche.y;
  if (ax || az) J.auto = 0;
  if (J.auto) { // entrée ou sortie automatique de la cabine
    const bz = J.auto > 0 ? -22.05 : -20.3, dx = -J.x, dz = bz - J.z, aligne = J.auto < 0 || Math.abs(dx) < 0.3 || J.z > FOND + 0.9;
    if (Math.abs(dz) < 0.12) J.auto = 0;
    else if (A.t > 0.85) { const mx = Math.max(-1, Math.min(1, dx * 3)), mz = aligne ? Math.sign(dz) * (Math.abs(dx) > 0.35 ? 0.3 : 0.8) : 0, c = Math.cos(J.lacet), s = Math.sin(J.lacet); ax = mx * c - mz * s; az = mx * s + mz * c; }
    else if (A.etat === 'la' || A.etat === 'absent') J.auto = 0;
  }
  const l = Math.max(1, Math.hypot(ax, az)), v = k('ShiftLeft', 'ShiftRight') ? 5.6 : 3.4;
  ax /= l; az /= l;
  const s = Math.sin(J.lacet), c = Math.cos(J.lacet), f = 1 - Math.exp(-10 * dt);
  J.vx += ((ax * c + az * s) * v - J.vx) * f; J.vz += ((az * c - ax * s) * v - J.vz) * f;
  const x = J.x, z = J.z;
  if (!bloque(J.x + J.vx * dt, J.z)) J.x += J.vx * dt; else J.vx = 0;
  if (!bloque(J.x, J.z + J.vz * dt)) J.z += J.vz * dt; else J.vz = 0;
  const avant = J.marche; J.marche += Math.hypot(J.x - x, J.z - z) / 0.85;
  if (Math.floor(avant) !== Math.floor(J.marche)) sons.pas(J.z < FOND || !/losanges|rayures|etoiles|herbe|sable/.test(F.E.sol));
}

// ---- Boucle
let avant = performance.now(), cumul = 0, images = 0;
function image(t) {
  const reel = (t - avant) / 1000; avant = t;
  const dt = Math.min(reel, 0.05);
  if (enJeu) { deplacer(dt); chambres(dt); ascenseur(dt); }
  const a = Math.min(1, Math.hypot(J.vx, J.vz) / 3.4), p = J.marche * Math.PI;
  camera.position.set(J.x + Math.cos(J.lacet) * Math.cos(p) * 0.012 * a, YEUX - Math.abs(Math.cos(p)) * 0.028 * a, J.z);
  camera.rotation.set(J.tangage, J.lacet, 0); camera.updateMatrixWorld();
  if (enJeu) viser();
  compo.render(dt);
  // Appareil trop lent : on baisse la définition par paliers.
  if (reel < 0.5) { cumul += reel; images++; }
  if (images === 50) { if (cumul / images > 0.026 && densite > 0.75) { densite = Math.max(0.75, densite * 0.82); dimensionner(); } cumul = images = 0; }
}
rendu.compile(scene, camera);
rendu.setAnimationLoop(image);
$('jouer').disabled = false; $('jouer').textContent = 'Entrer';
window.__couloir = { J, A, agir, scene, etage: () => F, aller: async (n) => { const t = performance.now(), N = await construireEtage(n), u = performance.now(); afficher(N); A.etage = n; return [Math.round(u - t), Math.round(performance.now() - u)]; }, cible: () => cible, info: rendu.info };
