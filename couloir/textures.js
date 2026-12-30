// Toutes les matières sont dessinées par le code : aucune image à télécharger.
import * as THREE from 'three';

export const hash = (x, y, s) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// Bruit raccordable (période px × py), u et v entre 0 et 1.
function bruit(u, v, px, py, s) {
  const x = u * px, y = v * py, xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const m = (a, n) => ((a % n) + n) % n;
  const x0 = m(xi, px), x1 = m(xi + 1, px), y0 = m(yi, py), y1 = m(yi + 1, py);
  const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(u, v, px, py, oct, s = 1) {
  let t = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { t += a * bruit(u, v, px << i, py << i, s + i); n += a; a *= 0.5; }
  return t / n;
}

export function toile(w, h, dessin) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dessin(c.getContext('2d'), w, h);
  return c;
}
// tailleX/tailleY : dimensions réelles du motif, en mètres.
export function texture(c, { couleur = true, x = 1, y = x } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / x, 1 / y);
  t.anisotropy = 8;
  if (couleur) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const pixels = (n, f) => toile(n, n, (g) => {
  const im = g.createImageData(n, n);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) {
    const p = f(x / n, y / n);
    im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
});
// Relief (normal map) calculé depuis une image de hauteur en niveaux de gris.
export function relief(c, force) {
  const { width: w, height: h } = c;
  const s = c.getContext('2d').getImageData(0, 0, w, h).data;
  const H = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  return toile(w, h, (g) => {
    const im = g.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const dx = (H(x - 1, y) - H(x + 1, y)) * force, dy = (H(x, y + 1) - H(x, y - 1)) * force;
      const l = 127.5 / Math.hypot(dx, dy, 1);
      im.data[i] = 127.5 + dx * l; im.data[i + 1] = 127.5 + dy * l; im.data[i + 2] = 127.5 + l; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const gris = (v) => [v * 255, v * 255, v * 255];

export function bois(sombre, clair) {
  const grain = (u, v) => {
    const w = u + 0.05 * fbm(u, v, 3, 2, 3, 9);
    const veines = 0.5 + 0.5 * Math.sin((fbm(w, v, 4, 1, 3, 3) * 9 + w * 4) * Math.PI * 2);
    return veines * 0.2 + fbm(u, v, 90, 3, 3, 20) * 0.8;
  };
  const c = pixels(512, (u, v) => mix(sombre, clair, grain(u, v)));
  const h = pixels(512, (u, v) => gris(fbm(u, v, 110, 4, 2, 20)));
  return {
    map: texture(c), normalMap: texture(relief(h, 0.7), { couleur: false }),
    roughnessMap: texture(pixels(256, (u, v) => gris(0.62 + 0.38 * fbm(u, v, 30, 3, 3, 5))), { couleur: false }),
  };
}

export function marbre() {
  return texture(pixels(512, (u, v) => {
    const d = fbm(u, v, 4, 4, 5, 40);
    const veine = Math.pow(1 - Math.abs(Math.sin((u * 2 + v * 3 + d * 2.2) * Math.PI)), 14);
    const fine = Math.pow(1 - Math.abs(fbm(u + d * 0.3, v, 6, 6, 4, 60) * 2 - 1), 22);
    return mix(mix([15, 17, 18], [40, 45, 46], d), [214, 190, 142], Math.min(1, veine * 0.75 + fine * 0.35));
  }), { x: 1.1 });
}

export function platre() {
  return texture(relief(pixels(256, (u, v) => gris(fbm(u, v, 24, 24, 4, 70))), 0.9), { couleur: false, x: 0.8 });
}
export const brosse = (horizontal) => texture(pixels(256, (u, v) =>
  gris(0.8 + 0.2 * (horizontal ? fbm(u, v, 2, 128, 2, 80) : fbm(u, v, 128, 2, 2, 80)))), { couleur: false, x: 0.5 });

// Portes d'ascenseur : soleil rayonnant incrusté, réparti sur les deux vantaux.
export function portesAscenseur() {
  const w = 768, h = 1300;
  const motif = (g, trait, traitFin) => {
    const cx = w / 2, cy = h * 0.7;
    g.strokeStyle = trait; g.lineCap = 'butt';
    g.lineWidth = 9; g.strokeRect(26, 26, w - 52, h - 52);
    g.lineWidth = 3; g.strokeRect(44, 44, w - 88, h - 88);
    g.save(); g.beginPath(); g.rect(46, 46, w - 92, h - 92); g.clip();
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI + i * Math.PI / 24, fin = i % 2;
      g.strokeStyle = fin ? traitFin : trait; g.lineWidth = fin ? 4 : 10;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * 190, cy + Math.sin(a) * 190);
      g.lineTo(cx + Math.cos(a) * (fin ? 620 : 1200), cy + Math.sin(a) * (fin ? 620 : 1200)); g.stroke();
    }
    g.strokeStyle = trait;
    for (const [r, l] of [[190, 12], [166, 4], [120, 8], [70, 12]]) { g.lineWidth = l; g.beginPath(); g.arc(cx, cy, r, Math.PI, 0); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.lineWidth = i ? 4 : 12; g.beginPath(); g.moveTo(46, cy + i * 26); g.lineTo(w - 46, cy + i * 26); g.stroke(); }
    for (let x = 90; x < w - 60; x += 49) { g.lineWidth = 5; g.beginPath(); g.moveTo(x, cy + 130); g.lineTo(x, h - 46); g.stroke(); }
    g.restore();
  };
  const o = { x: 1 };
  return {
    map: texture(toile(w, h, (g) => { g.fillStyle = '#6d6a66'; g.fillRect(0, 0, w, h); motif(g, '#f6dcae', '#e2c188'); }), o),
    roughnessMap: texture(toile(w, h, (g) => {
      for (let x = 0; x < w; x++) { const v = 96 + 44 * hash(x, 0, 3) | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); }
      motif(g, '#484848', '#484848');
    }), { ...o, couleur: false }),
    normalMap: texture(relief(toile(w, h, (g) => { g.fillStyle = '#444'; g.fillRect(0, 0, w, h); g.filter = 'blur(1px)'; motif(g, '#ccc', '#aaa'); }), 1.6), { ...o, couleur: false }),
  };
}

export const POLICE = "Limelight, Georgia, serif";
export function plaque(texte) {
  return texture(toile(256, 128, (g, w, h) => {
    g.fillStyle = '#17110b'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9b36c'; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = '#f0cd8a'; g.font = '76px ' + POLICE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texte, w / 2, h / 2 + 5);
  }));
}
const texteCentre = (g, t, x, y, police) => { g.font = police + 'px ' + POLICE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
export function cadran() {
  return texture(toile(1024, 512, (g) => {
    g.fillStyle = '#f0e2c0'; g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = '#3a2412'; g.fillStyle = '#2a180b';
    for (const [r, l] of [[485, 6], [270, 3]]) { g.lineWidth = l; g.beginPath(); g.arc(512, 512, r, Math.PI, 0); g.stroke(); }
    for (let i = 0; i <= 50; i++) {
      const a = angleEtage(i * 2), q = i % 5 ? 460 : 440; g.lineWidth = i % 5 ? 3 : 7; g.beginPath();
      g.moveTo(512 - Math.sin(a) * q, 512 - Math.cos(a) * q); g.lineTo(512 - Math.sin(a) * 480, 512 - Math.cos(a) * 480); g.stroke();
    }
    for (const i of [1, 20, 40, 60, 80, 100]) {
      const a = angleEtage(i); g.save(); g.translate(512 - Math.sin(a) * 365, 512 - Math.cos(a) * 365); g.rotate(-a); texteCentre(g, i, 0, 0, 84); g.restore();
    }
  }));
}
// Angle de l'aiguille (étages 1 à 100), 0 = verticale.
export const angleEtage = (e) => (50 - e) * 0.0265;
// Les 100 numéros de boutons dans une seule image 10 × 10.
export function numeros() {
  return texture(toile(1280, 1280, (g) => {
    g.fillStyle = '#f3e6c8'; g.fillRect(0, 0, 1280, 1280); g.fillStyle = '#24170c';
    for (let i = 0; i < 100; i++) { g.font = `600 ${i === 99 ? 58 : 74}px 'Josefin Sans', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, (i % 10 + 0.5) * 128, (Math.floor(i / 10) + 0.5) * 128 + 6); }
  }));
}
// Écran lumineux de la cabine
export function ecran() {
  const c = toile(512, 128, () => {}), t = texture(c);
  let vu = '';
  return { t, ecrire(txt) {
    if (txt === vu) return; vu = txt;
    const g = c.getContext('2d'); g.fillStyle = '#0a0603'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#ffb347'; texteCentre(g, txt, 256, 70, 88); t.needsUpdate = true;
  } };
}
