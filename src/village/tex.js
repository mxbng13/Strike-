// Textures photo (Poly Haven, licence CC0) et matières du village.
import * as THREE from 'three';

/** Matières texturées et taille d'un carreau de texture, en mètres. */
export const TILE = { castle: 3.2, rubble: 2.6, tile: 1.8, slate: 2.5, thatch: 2.6, plaster: 3.5, plank: 1.7, beam: 1.3, cobble: 2.8, rock: 6, bark: 1.6 };
const url = (n) => new URL(`./tex/${n}.webp`, import.meta.url).href;
const FILES = Object.fromEntries(['castle', 'rubble', 'tile', 'slate', 'thatch', 'plaster', 'plank', 'beam', 'cobble', 'rock', 'bark', 'grass', 'dirt'].map((n) => [n, [n, n + '_n']]));

export async function loadTextures() {
  const tl = new THREE.TextureLoader(), T = {};
  await Promise.all(Object.entries(FILES).map(async ([n, [a, b]]) => {
    const [map, nor] = await Promise.all([tl.loadAsync(url(a)), tl.loadAsync(url(b))]);
    for (const t of [map, nor]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
    map.colorSpace = THREE.SRGBColorSpace; T[n] = { map, nor };
  }));
  return T;
}

export const NOISE = `
  float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ return .5*vn(p)+.3*vn(p*2.1+7.)+.2*vn(p*4.3+3.); }`;

export function makeMaterials(T) {
  const mats = {
    paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }),
    glow: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .15, metalness: .1, emissive: '#ffb347', emissiveIntensity: 0 }),
  };
  const depth = { castle: 1, rubble: 1.3, tile: 1.4, slate: 1.3, thatch: 1.6, plaster: .7, plank: 1.2, beam: 1.2, cobble: 1.4, rock: 1.6, bark: 1.6 };
  for (const n in TILE) {
    const m = mats[n] = new THREE.MeshStandardMaterial({ map: T[n].map, normalMap: T[n].nor, vertexColors: true, roughness: n === 'slate' ? .62 : .92 });
    m.normalScale.setScalar(depth[n]);
    // usure : grandes taches, coulures verticales, pied des murs sali
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float base; varying float vBase; varying vec3 vW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvBase = base; vW = (modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBase; varying vec3 vW;' + NOISE)
        .replace('#include <map_fragment>', `#include <map_fragment>
          { float a = fbm(vW.xz*.45+vW.y*.31), st = vn(vec2((vW.x+vW.z)*1.7, vW.y*.16));
            diffuseColor.rgb *= mix(.76,1.16,a)*mix(.86,1.05,st);
            float g = 1.-smoothstep(.0,1.5,vBase+(a-.5)*1.3); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.55,.58,.44), g*.75); }`);
    };
  }
  return mats;
}

/** Éclairage d'ambiance : un ciel dégradé, flouté par three. */
export function skyEnv(renderer) {
  const w = 256, h = 128, d = new Float32Array(w * h * 4), S = THREE.MathUtils.smoothstep, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (let j = 0; j < h; j++) { const y = Math.sin((j + .5) / h * Math.PI - Math.PI / 2), c = mix(mix([.95, .93, .86], [.32, .52, .86], S(y, 0, .7)), [.2, .2, .13], 1 - S(y, -.12, .02)); for (let i = 0; i < w; i++) d.set([...c, 1], (j * w + i) * 4); }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.needsUpdate = true;
  const p = new THREE.PMREMGenerator(renderer), env = p.fromEquirectangular(t).texture; p.dispose(); t.dispose(); return env;
}
