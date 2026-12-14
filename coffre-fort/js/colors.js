// Retouche des couleurs : matrices 3x4 (r, g, b + décalage) composées, puis vignette.
// Même moteur pour les photos et pour chaque image des vidéos.

export const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

// Applique B puis A.
export function compose(A, B) {
  const o = new Array(12);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      let v = 0;
      for (let k = 0; k < 3; k++) v += A[r * 4 + k] * B[k * 4 + c];
      if (c === 3) v += A[r * 4 + 3];
      o[r * 4 + c] = v;
    }
  }
  return o;
}

const LR = 0.2126, LG = 0.7152, LB = 0.0722;

function saturation(s) {
  const a = 1 - s;
  return [
    LR * a + s, LG * a, LB * a, 0,
    LR * a, LG * a + s, LB * a, 0,
    LR * a, LG * a, LB * a + s, 0,
  ];
}
function contrast(c) { // c : facteur (1 = neutre)
  const t = 128 * (1 - c);
  return [c, 0, 0, t, 0, c, 0, t, 0, 0, c, t];
}
function brightness(b) { // b : décalage en niveaux
  return [1, 0, 0, b, 0, 1, 0, b, 0, 0, 1, b];
}
function warmth(w) {
  return [1, 0, 0, w, 0, 1, 0, w * 0.15, 0, 0, 1, -w];
}
function exposure(e) { // e : multiplicateur
  return [e, 0, 0, 0, 0, e, 0, 0, 0, 0, e, 0];
}
const SEPIA = [0.393, 0.769, 0.189, 0, 0.349, 0.686, 0.168, 0, 0.272, 0.534, 0.131, 0];
function mix(A, k) { // mélange la matrice A avec l'identité (k = force 0..1)
  return A.map((v, i) => v * k + IDENTITY[i] * (1 - k));
}
function fade(f) { // éclaircit les noirs
  const s = 1 - f;
  return [s, 0, 0, 255 * f, 0, s, 0, 255 * f, 0, 0, s, 255 * f];
}
function tint(r, g, b) { return [1, 0, 0, r, 0, 1, 0, g, 0, 0, 1, b]; }

const chain = (...ms) => ms.reduce((acc, m) => compose(m, acc), IDENTITY);

export const FILTERS = [
  { id: 'aucun', name: 'Original', m: IDENTITY },
  { id: 'vif', name: 'Vif', m: chain(saturation(1.45), contrast(1.12)) },
  { id: 'chaud', name: 'Chaud', m: chain(warmth(22), saturation(1.1)) },
  { id: 'froid', name: 'Froid', m: chain(warmth(-22), contrast(1.05)) },
  { id: 'nb', name: 'N&B', m: chain(saturation(0), contrast(1.12)) },
  { id: 'noir', name: 'Noir', m: chain(saturation(0), contrast(1.5), brightness(-10)) },
  { id: 'sepia', name: 'Sépia', m: chain(SEPIA, contrast(1.05)) },
  { id: 'vintage', name: 'Vintage', m: chain(mix(SEPIA, 0.45), fade(0.1), contrast(0.92)) },
  { id: 'fane', name: 'Fané', m: chain(saturation(0.7), fade(0.14), contrast(0.88)) },
  { id: 'drame', name: 'Drame', m: chain(contrast(1.4), saturation(0.75), brightness(-8)) },
  { id: 'dore', name: 'Doré', m: chain(tint(18, 8, -20), contrast(1.08), saturation(1.15)) },
  { id: 'nuit', name: 'Nuit', m: chain(tint(-12, 0, 22), saturation(0.8), contrast(1.15), brightness(-12)) },
];

export const ADJUST = [
  { id: 'exposure', name: 'Exposition', min: -100, max: 100 },
  { id: 'brightness', name: 'Luminosité', min: -100, max: 100 },
  { id: 'contrast', name: 'Contraste', min: -100, max: 100 },
  { id: 'saturation', name: 'Saturation', min: -100, max: 100 },
  { id: 'warmth', name: 'Chaleur', min: -100, max: 100 },
  { id: 'vignette', name: 'Vignette', min: 0, max: 100 },
];

export function defaultLook() {
  return { filter: 'aucun', exposure: 0, brightness: 0, contrast: 0, saturation: 0, warmth: 0, vignette: 0 };
}

export function lookMatrix(look) {
  const f = FILTERS.find((x) => x.id === look.filter) || FILTERS[0];
  return chain(
    f.m,
    exposure(2 ** (look.exposure / 100)),
    brightness(look.brightness * 0.8),
    contrast(look.contrast >= 0 ? 1 + look.contrast / 100 : 1 + look.contrast / 150),
    saturation(1 + look.saturation / 100),
    warmth(look.warmth * 0.35),
  );
}

export function isNeutral(look) {
  return look.filter === 'aucun' && !look.exposure && !look.brightness && !look.contrast
    && !look.saturation && !look.warmth && !look.vignette;
}

// Applique le rendu sur une zone de canvas (sur place).
export function applyLook(ctx, w, h, look) {
  if (isNeutral(look)) return;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const m = lookMatrix(look);
  const [a, b, c, o1, e, f, g, o2, i, j, k, o3] = m;
  const v = look.vignette / 100;
  if (v > 0) {
    const cx = w / 2, cy = h / 2, inv = 1 / Math.hypot(cx, cy);
    for (let y = 0, p = 0; y < h; y++) {
      const dy = (y - cy);
      for (let x = 0; x < w; x++, p += 4) {
        const dist = Math.sqrt((x - cx) * (x - cx) + dy * dy) * inv;
        let t = (dist - 0.45) / 0.55; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const s = 1 - v * 0.85 * t * t * (3 - 2 * t);
        const R = d[p], G = d[p + 1], B = d[p + 2];
        d[p] = (a * R + b * G + c * B + o1) * s;
        d[p + 1] = (e * R + f * G + g * B + o2) * s;
        d[p + 2] = (i * R + j * G + k * B + o3) * s;
      }
    }
  } else {
    for (let p = 0; p < d.length; p += 4) {
      const R = d[p], G = d[p + 1], B = d[p + 2];
      d[p] = a * R + b * G + c * B + o1;
      d[p + 1] = e * R + f * G + g * B + o2;
      d[p + 2] = i * R + j * G + k * B + o3;
    }
  }
  ctx.putImageData(img, 0, 0);
}
