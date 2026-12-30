// Toutes les matières sont dessinées par le code : aucune image à télécharger.
import * as THREE from 'three';

const hash = (x, y, s) => {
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
function fbm(u, v, px, py, oct, s = 1) {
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
const pixels = (n, f) => toile(n, n, (g) => {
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

// Papier peint : éventails art déco aux filets dorés.
export function papierPeint() {
  const n = 512, r = n / 4;
  const eventails = (g, fond, trait, ombre) => {
    g.fillStyle = fond; g.fillRect(0, 0, n, n);
    for (let j = -1; j <= 9; j++) for (let i = -1; i <= 3; i++) {
      const x = i * 2 * r + (j & 1 ? r : 0), y = j * r / 2 + r / 2;
      g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.lineTo(x, y + r / 2); g.closePath();
      if (ombre) {
        const d = g.createRadialGradient(x, y, 0, x, y, r);
        d.addColorStop(0, '#17423f'); d.addColorStop(1, '#2a6660'); g.fillStyle = d;
      } else g.fillStyle = fond;
      g.fill();
      g.strokeStyle = trait;
      for (const [k, l] of [[0.97, 4], [0.8, 1.6], [0.4, 1.6]]) { g.lineWidth = l; g.beginPath(); g.arc(x, y, r * k, Math.PI, 0); g.stroke(); }
      g.lineWidth = 1.4;
      for (let a = 1; a < 10; a++) {
        const t = Math.PI + a * Math.PI / 10;
        g.beginPath(); g.moveTo(x + Math.cos(t) * r * 0.4, y + Math.sin(t) * r * 0.4);
        g.lineTo(x + Math.cos(t) * r * 0.8, y + Math.sin(t) * r * 0.8); g.stroke();
      }
    }
  };
  const taille = 0.72;
  return {
    map: texture(toile(n, n, (g) => eventails(g, '#1d4d49', '#cda55c', true)), { x: taille }),
    // vert = rugosité, bleu = métal
    metal: texture(toile(n, n, (g) => eventails(g, 'rgb(0,205,0)', 'rgb(0,95,235)')), { couleur: false, x: taille }),
    normalMap: texture(relief(toile(n, n, (g) => eventails(g, '#555', '#bbb')), 0.8), { couleur: false, x: taille }),
  };
}

// Moquette : 1024 px = toute la largeur du couloir.
export function moquette(largeur) {
  const c = toile(1024, 1024, (g, n) => {
    g.fillStyle = '#5d1620'; g.fillRect(0, 0, n, n);
    const p = n / 4;
    for (let j = -1; j < 5; j++) for (let i = 0; i < 4; i++) {
      const x = i * p + p / 2, y = j * p + p / 2;
      const los = (k, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(x, y - p * k); g.lineTo(x + p * k, y); g.lineTo(x, y + p * k); g.lineTo(x - p * k, y); g.fill(); };
      los(0.5, '#741f28'); los(0.44, '#b98a45'); los(0.415, '#4b1019'); los(0.3, '#1f4644'); los(0.27, '#17312f'); los(0.13, '#c79a52'); los(0.08, '#6c1a24');
      g.strokeStyle = '#b98a45'; g.lineWidth = 5;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const k of [0.36, 0.42]) {
        g.beginPath(); g.moveTo(x + a * p * k, y + b * p * 0.5); g.lineTo(x + a * p * 0.5, y + b * p * k); g.stroke();
      }
    }
    for (const s of [0, 1]) {
      const b = (d, l, f) => { g.fillStyle = f; g.fillRect(s ? n - d - l : d, 0, l, n); };
      b(0, 132, '#17312f'); b(98, 10, '#c79a52'); b(114, 4, '#c79a52'); b(128, 6, '#c79a52');
    }
    const im = g.getImageData(0, 0, n, n);
    for (let i = 0, k = 0; i < im.data.length; i += 4, k++) {
      const f = 0.78 + 0.4 * hash(k % n >> 1, (k / n | 0) >> 1, 7);
      im.data[i] *= f; im.data[i + 1] *= f; im.data[i + 2] *= f;
    }
    g.putImageData(im, 0, 0);
  });
  const map = texture(c, { x: largeur }); map.offset.set(0.5, 0);
  const poils = pixels(256, (u, v) => gris(0.5 * hash(u * 256 | 0, v * 256 | 0, 4) + 0.5 * bruit(u, v, 64, 64, 8)));
  return { map, normalMap: texture(relief(poils, 1.6), { couleur: false, x: 0.35 }) };
}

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

// Quatre affiches de paysages, dans une seule image 2 × 2.
export function tableaux() {
  const palettes = [['#f0c27a', '#d9683f', '#7b2d3b', '#2b2038'], ['#cfe0d4', '#7fb0a6', '#356b6e', '#17323d'],
    ['#f3dfb8', '#d8a24e', '#4f7a6b', '#1f3b3a'], ['#2c3a66', '#4d5f95', '#a07a9a', '#141a33']];
  return texture(toile(1024, 1024, (g) => palettes.forEach((p, q) => {
    const X = (q % 2) * 512, Y = (q >> 1) * 512;
    g.save(); g.beginPath(); g.rect(X, Y, 512, 512); g.clip(); g.translate(X, Y);
    g.fillStyle = '#eee3cb'; g.fillRect(0, 0, 512, 512);
    g.beginPath(); g.rect(50, 42, 412, 428); g.clip();
    const d = g.createLinearGradient(0, 40, 0, 400); d.addColorStop(0, p[0]); d.addColorStop(1, p[1]);
    g.fillStyle = d; g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#fbf0d2'; g.beginPath(); g.arc(q % 2 ? 330 : 190, 170, 52, 0, 7); g.fill();
    for (let k = 0; k < 4; k++) {
      g.fillStyle = p[Math.min(3, 1 + k)]; g.globalAlpha = k ? 1 : 0.6; g.beginPath(); g.moveTo(0, 512);
      for (let x = 0; x <= 512; x += 8) g.lineTo(x, 235 + k * 58 - 150 * (fbm(x / 512, 0.3, 3 + k, 2, 4, q * 10 + k) - 0.35));
      g.lineTo(512, 512); g.fill();
    }
    g.restore();
  })));
}

export function ville() {
  return texture(toile(1024, 1024, (g, n) => {
    const d = g.createLinearGradient(0, 0, 0, n); d.addColorStop(0, '#070b1c'); d.addColorStop(0.65, '#1c2446'); d.addColorStop(1, '#5a3c4c');
    g.fillStyle = d; g.fillRect(0, 0, n, n);
    for (let k = 0; k < 3; k++) for (let x = -20, i = 0; x < n; i++) {
      const w = 60 + hash(i, k, 1) * 90, h = 200 + hash(i, k, 2) * (430 - k * 90);
      g.fillStyle = ['#1a2140', '#10152b', '#080b18'][k]; g.fillRect(x, n - h, w, h);
      for (let y = n - h + 14; y < n; y += 20) for (let u = x + 9; u < x + w - 12; u += 17)
        if (hash(u | 0, y | 0, k) > 0.72) { g.fillStyle = hash(u | 0, y | 0, 9) > 0.3 ? '#ffc873' : '#b9d4ff'; g.globalAlpha = 0.35 + k * 0.3; g.fillRect(u, y, 7, 10); g.globalAlpha = 1; }
      x += w + 4;
    }
  }));
}

export const POLICE = "Limelight, Georgia, serif";
export function plaque(texte) {
  return texture(toile(256, 128, (g, w, h) => {
    g.fillStyle = '#17110b'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9b36c'; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = '#f0cd8a'; g.font = '76px ' + POLICE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texte, w / 2, h / 2 + 5);
  }));
}
export function cadran() {
  return texture(toile(1024, 512, (g) => {
    g.fillStyle = '#f0e2c0'; g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = '#3a2412'; g.fillStyle = '#2a180b';
    g.lineWidth = 6; g.beginPath(); g.arc(512, 512, 470, Math.PI, 0); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(512, 512, 290, Math.PI, 0); g.stroke();
    g.font = '104px ' + POLICE; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 8; i++) {
      const a = angleEtage(i); g.save(); g.translate(512 - Math.sin(a) * 380, 512 - Math.cos(a) * 380); g.rotate(-a); g.fillText(i, 0, 0); g.restore();
    }
  }));
}
// Angle de l'aiguille pour un étage (1 à 8), 0 = verticale.
export const angleEtage = (e) => (4.5 - e) * 0.355;
export function pastille(texte) {
  return texture(toile(128, 128, (g) => {
    g.fillStyle = '#f3e6c8'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#24170c'; g.font = '78px ' + POLICE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texte, 64, 70);
  }));
}
