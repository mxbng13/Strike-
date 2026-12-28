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
  uniform sampler2D tNoise;
  float vn(vec2 p){ return texture2D(tNoise, p/32.).g; }
  float fbm(vec2 p){ return texture2D(tNoise, p/16.).r; }`;
/** Bruit doux répétable, calculé une fois : r = trois octaves (16 mailles), g = une octave (32 mailles). */
export const tNoise = { value: (() => {
  const n = 256, d = new Uint8Array(n * n * 4), h = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (u, v, m, s) => { u *= m; v *= m; const i = Math.floor(u), j = Math.floor(v), f = (t) => t * t * (3 - 2 * t), a = f(u - i), b = f(v - j), q = (x, y) => h(x % m, y % m, s); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n, v = j / n, k = (j * n + i) * 4; d[k] = 255 * (.5 * vn(u, v, 16, 1) + .3 * vn(u, v, 32, 2) + .2 * vn(u, v, 64, 3)); d[k + 1] = 255 * vn(u, v, 32, 4); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })() };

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
      s.uniforms.tNoise = tNoise; if (n === 'plaster') { s.uniforms.tBrick = { value: T.rubble.map }; s.uniforms.nBrick = { value: T.rubble.nor }; }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float base; varying float vBase; varying vec3 vW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvBase = base; vW = (modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBase; varying vec3 vW; float eca;' + (n === 'plaster' ? 'uniform sampler2D tBrick, nBrick;' : '') + NOISE)
        .replace('#include <normal_fragment_maps>', n === 'plaster' ? THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0; { vec3 q = texture2D(nBrick, vMapUv*1.35).xyz*2.-1.; q.xy *= 2.; mapN = mix(mapN, q, eca); float e = eca*(1.-eca)*4.; mapN.xy += e*vec2(.5,-.9); }') : '#include <normal_fragment_maps>')
        .replace('#include <map_fragment>', `#include <map_fragment>
          ${n === 'plaster' ? 'eca = smoothstep(.0,.035, vn(vW.xz*.55+vW.y*.8)*.6+vn(vW.zx*2.3+vW.y*2.9)*.28+fbm(vW.xz*3.+vW.y*4.)*.12 - .665 - .06*smoothstep(0.,2.5,vBase) + .05); diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tBrick, vMapUv*1.35).rgb*.8, eca); diffuseColor.rgb *= 1.-.35*eca*(1.-eca)*4.; { float fi = smoothstep(.025,.0,abs(vn(vW.xz*1.7+vW.y*1.3+fbm(vW.yx*2.)*.9)-.5)); diffuseColor.rgb *= 1.-.28*fi*(1.-eca); }' : ''}
          ${n === 'tile' || n === 'slate' || n === 'thatch' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10,.14,.045)*(.6+vn(vW.xz*9.)), .75*smoothstep(.6,.78,fbm(vW.xz*.55+vW.y*.4)+.12*vn(vW.xz*5.)));' : ''}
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
