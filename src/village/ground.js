// Sol peint (texture dessinée au démarrage) et eau animée.
import * as THREE from 'three';
import * as W from './world.js';
const { S, height: H, smooth, lerp } = W;

const wob = (x, z) => Math.sin(x * .21 + Math.sin(z * .13) * 2) * Math.cos(z * .19 + Math.sin(x * .11) * 2);
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
function tint(x, z) {                 // couleur du sol : herbe, roche des falaises, sable des berges
  const h = H(x, z);
  let c = wob(x, z) > .35 ? [150, 204, 92] : [138, 194, 84];
  const sl = W.slope(x, z), near = Math.abs(x) < 3.4 && z < -5;
  if (!near) c = mix(c, [142, 134, 124], smooth(.6, .95, sl) * (h > -.1 ? 1 : 0));
  c = mix(c, [232, 208, 150], 1 - smooth(-.3, -.02, h + wob(x * 3, z * 3) * .06));
  c = mix(c, [120, 150, 130], 1 - smooth(-2.4, -1.1, h));
  return c;
}

export function paintGround(size = 2048) {
  const n = 520, small = document.createElement('canvas'); small.width = small.height = n;
  const sc = small.getContext('2d'), img = sc.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + .5) / n * 2 * S - S, z = (j + .5) / n * 2 * S - S;
    const c = tint(x, z);
    const o = (j * n + i) * 4; for (let q = 0; q < 3; q++) img.data[o + q] = c[q]; img.data[o + 3] = 255;
  }
  sc.putImageData(img, 0, 0);
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d');
  c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, size, size);
  const u = size / (2 * S); c.setTransform(u, 0, 0, u, size / 2, size / 2);  // on dessine en unités du monde
  const dot = (x, z, r, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, z, r, r, 0, 0, 7); c.fill(); };
  for (const f of W.FIELDS) { c.fillStyle = '#a87850'; c.fillRect(f.x - f.w / 2, f.z - f.d / 2, f.w, f.d); }
  // chemins, place et cour : aplats
  c.lineCap = c.lineJoin = 'round';
  for (const [grow, f] of [[.6, '#c9a56f'], [0, '#e6cb98']]) for (const { w, p } of W.PATHS) { c.strokeStyle = f; c.lineWidth = w + grow; c.beginPath(); p.forEach(([x, z]) => c.lineTo(x, z)); c.stroke(); }
  const q = W.SQUARE; for (const [r, f] of [[9.4, '#b5a88f'], [9, '#d9cdb6'], [5.4, '#c7b99e'], [5, '#d9cdb6']]) dot(q.x, q.z, r, f);
  const k = W.CASTLE; c.fillStyle = '#d2c8b6'; c.fillRect(-13.6, k.z - 13.6, 27.2, 27.2); c.fillRect(-1.9, k.z + 12, 3.8, 6);
  return cv;
}

export function makeTerrain(canvas, renderer) {
  const n = 208, g = new THREE.PlaneGeometry(2 * S, 2 * S, n, n).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); m.receiveShadow = true; return m;
}

/** Plaine autour de la carte jouable : même relief et mêmes couleurs, sans texture. */
export function makeOutskirts() {
  const g = new THREE.PlaneGeometry(624, 400, 208, 400).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), keep = [], ix = g.index;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z)); const t = tint(x, z); c.setRGB(t[0] / 255, t[1] / 255, t[2] / 255, THREE.SRGBColorSpace).toArray(col, i * 3); }
  for (let i = 0; i < ix.count; i += 3) { let x = 0, z = 0; for (let q = 0; q < 3; q++) { x += p.getX(ix.getX(i + q)) / 3; z += p.getZ(ix.getX(i + q)) / 3; } if (Math.max(Math.abs(x), Math.abs(z)) > S) keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); }
  g.setIndex(keep); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const all = new THREE.Group(), add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; all.add(m); return m; };
  add(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  for (const [w, x, z, ry] of [[2.8, 1, 20, 0], [2.8, -1, 20, 0], [3, 0, 1, 1]]) for (const [grow, f, y] of [[.6, '#c9a56f', .03], [0, '#e6cb98', .05]]) {
    const L = 230, o = S + L / 2; add(new THREE.PlaneGeometry(ry ? w + grow : L, ry ? L : w + grow).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: f, roughness: 1 })).position.set(ry ? 0 : x * o, y, ry ? o : z);
  }
  return all;
}

export function makeWater() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, uniforms: { time: { value: 0 }, light: { value: 1 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float time, light;
      void main(){
        float h = mix(0., -1.8, 1.-smoothstep(2.2,4.6,abs(w.z-4.*sin(w.x*.07))));   // même lit que riverZ/height
        float dep = ${W.WATER.toFixed(2)}-h, k = smoothstep(.1,1.3,dep);
        vec3 c = mix(vec3(.20,.68,.78), vec3(.07,.42,.62), k);
        float wave = sin(dep*7.-time*1.4+sin(w.x*.6)+sin(w.z*.5));
        float foam = (1.-smoothstep(.05,.2,dep)) + smoothstep(.75,.95,wave)*(1.-smoothstep(.2,1.3,dep))*.55;
        c = mix(c, vec3(.92,.98,.97), clamp(foam,0.,.85)) * mix(vec3(.13,.2,.42), vec3(1.), light);
        gl_FragColor = vec4(c, mix(.62,.97,smoothstep(.0,1.8,dep)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(624, 24).rotateX(-Math.PI / 2), mat); m.position.y = W.WATER; return m;
}
