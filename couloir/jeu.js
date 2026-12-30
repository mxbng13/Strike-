import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { construire, LARG, LONG, CAB } from './decor.js';
import { angleEtage } from './textures.js';
import * as sons from './sons.js';

const $ = (i) => document.getElementById(i);
const tactile = matchMedia('(pointer: coarse)').matches;
$('aide').textContent = tactile
  ? "Pouce gauche pour marcher, pouce droit pour regarder. Touchez l'action qui s'affiche pour vous en servir."
  : "ZQSD ou flèches pour marcher, souris pour regarder, Maj pour courir, E ou clic pour agir. Échap libère la souris.";

const ETAGE = 4, RAYON = 0.27, YEUX = 1.66;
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
await Promise.race([document.fonts.load('40px Limelight', '0123456789').catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
await new Promise((r) => setTimeout(r, 30));
const D = construire(scene);
D.ouvrir(0);

// ---- Reflets et lumière indirecte : la scène est photographiée puis réutilisée comme éclairage.
{
  const pmrem = new THREE.PMREMGenerator(rendu);
  const photo = (z, y = 1.5) => {
    const c = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
    const cam = new THREE.CubeCamera(0.05, 50, c); cam.position.set(0, y, z); scene.add(cam);
    rendu.shadowMap.needsUpdate = true; cam.update(rendu, scene); scene.remove(cam);
    const t = pmrem.fromCubemap(c.texture).texture; c.dispose(); return t;
  };
  scene.environment = photo(-10);
  scene.environmentIntensity = 1.35;
  scene.environment = photo(-10); // second passage : second rebond de lumière
  D.mv.envMap = photo(-LONG + 1.6, 1.3); D.mv.envMapIntensity = 2.6;
  D.M.bronze.envMap = photo((CAB.z0 + CAB.z1) / 2, 1.4); D.M.bronze.envMapIntensity = 1.6;
  pmrem.dispose();
}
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
const J = { x: 0, z: -1.1, lacet: 0, tangage: 0, vx: 0, vz: 0, marche: 0 };
let enJeu = false;
const touches = new Set(), manche = { x: 0, y: 0 };
const murs = [ // x0, x1, z0, z1
  [-9, -LARG / 2 + 0.03, -LONG, 1], [LARG / 2 - 0.03, 9, -LONG, 1], [-9, 9, -0.16, 1],
  [-9, -CAB.ouv, CAB.z0, -LONG + 0.05], [CAB.ouv, 9, CAB.z0, -LONG + 0.05],
  [-9, -CAB.x + 0.06, -99, CAB.z0], [CAB.x - 0.03, 9, -99, CAB.z0], [-9, 9, -99, CAB.z1 + 0.08], ...D.obstacles,
];
const seuil = [-9, 9, CAB.z0 + 0.05, -LONG - 0.05];
function bloque(x, z) {
  const touche = ([a, b, c, d]) => {
    const dx = x - Math.max(a, Math.min(b, x)), dz = z - Math.max(c, Math.min(d, z));
    return dx * dx + dz * dz < RAYON * RAYON;
  };
  return murs.some(touche) || (A.t < 0.85 && touche(seuil));
}

// ---- Ascenseur : 'absent' → 'arrive' → 'ouvre' → 'ouvert' → 'ferme' → 'la'
const A = { etat: 'absent', etage: 1, t: 0, attente: 0 };
D.aiguille.rotation.z = angleEtage(A.etage);
const dansCabine = () => J.z < CAB.z0;
const auSeuil = () => Math.abs(J.z - (-LONG - 0.13)) < RAYON + 0.2 && Math.abs(J.x) < CAB.ouv + 0.1;
function ouvrir() { A.etat = 'ouvre'; sons.portes(); }
function ascenseur(dt) {
  if (A.etat === 'arrive') {
    A.etage = Math.min(ETAGE, A.etage + dt * 0.6);
    if (A.etage === ETAGE) { sons.machinerie(false); sons.sonnette(); D.appel.allumer(false); A.etat = 'pause'; A.attente = 0.8; }
  } else if (A.etat === 'pause') { if ((A.attente -= dt) < 0) ouvrir(); }
  else if (A.etat === 'ouvre' || A.etat === 'ferme') {
    if (A.etat === 'ferme' && auSeuil()) ouvrir();
    A.t = Math.max(0, Math.min(1, A.t + (A.etat === 'ouvre' ? dt : -dt) / 1.9));
    D.ouvrir(A.t * A.t * (3 - 2 * A.t)); rendu.shadowMap.needsUpdate = true;
    if (A.t === 1 && A.etat === 'ouvre') { A.etat = 'ouvert'; A.attente = 9; }
    else if (A.t === 0) A.etat = 'la';
  } else if (A.etat === 'ouvert') {
    // Les portes ne se referment seules que si personne n'est dedans ni dans le passage.
    if (auSeuil() || dansCabine()) A.attente = 9;
    else if ((A.attente -= dt) < 0) { A.etat = 'ferme'; sons.portes(); }
  }
  D.aiguille.rotation.z = angleEtage(A.etage) + (A.etat === 'arrive' ? Math.sin(performance.now() / 45) * 0.008 : 0);
}

// ---- Actions
let finMessage;
function message(t) { $('message').textContent = t; $('message').style.opacity = 1; clearTimeout(finMessage); finMessage = setTimeout(() => { $('message').style.opacity = 0; }, 2800); }
function enfoncer(b, axe) { b.cap.position[axe] = -0.006; setTimeout(() => { b.cap.position[axe] = 0; }, 160); }
const rayon = new THREE.Raycaster(); rayon.far = 1.9;
let cible = null;
function viser() {
  rayon.setFromCamera({ x: 0, y: 0 }, camera);
  const t = rayon.intersectObjects(D.interactifs, false).find((r) => !!r.object.userData.cabine === dansCabine());
  cible = t ? t.object.userData : null;
  if (cible?.type === 'appel' && A.etat !== 'absent' && A.etat !== 'la') cible = null;
  if (cible?.type === 'portes') cible.texte = A.etat === 'ouvert' || A.etat === 'ouvre' ? 'Fermer les portes' : 'Ouvrir les portes';
  $('point').classList.toggle('on', !!cible);
  $('action').hidden = !cible;
  const txt = cible ? (tactile ? cible.texte : 'E · ' + cible.texte) : '';
  if ($('action').textContent !== txt) $('action').textContent = txt;
}
function agir() {
  if (!cible || !enJeu) return;
  if (cible.type === 'chambre') { sons.poignee(); message(`La ${cible.num} est fermée à clé.`); }
  if (cible.type === 'appel') {
    sons.clic(); enfoncer(D.appel, 'z');
    if (A.etat === 'la') { sons.sonnette(); ouvrir(); }
    else { A.etat = 'arrive'; D.appel.allumer(true); sons.machinerie(true); message("L'ascenseur monte…"); }
  }
  if (cible.type === 'portes') {
    sons.clic(); enfoncer(D.commande, 'z');
    if (A.etat === 'ouvert' || A.etat === 'ouvre') { A.etat = 'ferme'; sons.portes(); } else ouvrir();
  }
  if (cible.type === 'etages') { sons.clic(); message("Les autres étages ne sont pas encore desservis."); }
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
  const l = Math.max(1, Math.hypot(ax, az)), v = k('ShiftLeft', 'ShiftRight') ? 4 : 2.3;
  ax /= l; az /= l;
  const s = Math.sin(J.lacet), c = Math.cos(J.lacet), f = 1 - Math.exp(-10 * dt);
  J.vx += ((ax * c + az * s) * v - J.vx) * f; J.vz += ((az * c - ax * s) * v - J.vz) * f;
  const x = J.x, z = J.z;
  if (!bloque(J.x + J.vx * dt, J.z)) J.x += J.vx * dt; else J.vx = 0;
  if (!bloque(J.x, J.z + J.vz * dt)) J.z += J.vz * dt; else J.vz = 0;
  const avant = J.marche; J.marche += Math.hypot(J.x - x, J.z - z) / 0.72;
  if (Math.floor(avant) !== Math.floor(J.marche)) sons.pas(J.z < -LONG);
}

// ---- Boucle
let avant = performance.now(), cumul = 0, images = 0;
function image(t) {
  const reel = (t - avant) / 1000; avant = t;
  const dt = Math.min(reel, 0.05);
  if (enJeu) { deplacer(dt); ascenseur(dt); }
  const a = Math.min(1, Math.hypot(J.vx, J.vz) / 2.3), p = J.marche * Math.PI;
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
window.__couloir = { J, A, agir, cible: () => cible, info: rendu.info };
