// Sol : un masque dessiné au démarrage mélange les textures (herbe, terre, pavés, roche, sable) ; eau animée.
import * as THREE from 'three';
import * as W from './world.js';
import { NOISE } from './tex.js';
const { S, height: H } = W;

/** Masque : rouge = terre battue, vert = pavés, bleu = terre labourée. Et ombre douce au pied des obstacles. */
function paintMasks(size = 1024) {
  const make = (bg) => { const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d'), u = size / (2 * S); c.fillStyle = bg; c.fillRect(0, 0, size, size); c.setTransform(u, 0, 0, u, size / 2, size / 2); c.lineCap = c.lineJoin = 'round'; return [cv, c]; };
  const [a, c] = make('#000'), dot = (x, z, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, z, r, 0, 7); c.fill(); };
  c.filter = 'blur(2px)';
  for (const f of W.FIELDS) { c.fillStyle = '#00f'; c.fillRect(f.x - f.w / 2, f.z - f.d / 2, f.w, f.d); }
  for (const h of W.HOUSES) dot(h.x, h.z, 4.6, '#600');
  for (const { w, p } of W.PATHS) { c.strokeStyle = '#f00'; c.lineWidth = w + .3; c.beginPath(); p.forEach(([x, z]) => c.lineTo(x, z)); c.stroke(); }
  c.strokeStyle = '#0f0'; c.lineWidth = 3.1; for (const p of [[[0, 5], [0, 32]], [[0, -5], [0, -21]], [[-13, 22], [13, 22]]]) { c.beginPath(); p.forEach(([x, z]) => c.lineTo(x, z)); c.stroke(); }
  dot(W.SQUARE.x, W.SQUARE.z, 9.6, '#0f0'); const k = W.CASTLE; c.fillStyle = '#0f0'; c.fillRect(-13.6, k.z - 13.6, 27.2, 27.2);
  const [b, o] = make('#fff'); o.fillStyle = 'rgba(0,0,0,.62)';
  for (const [grow, bl] of [[.5, 9], [0, 4]]) { o.filter = `blur(${bl}px)`; for (const q of W.obstacles) { o.save(); o.translate(q[0], q[1]); if (q.length === 3) { o.beginPath(); o.arc(0, 0, q[2] + grow + (q[2] < .5 ? .3 : 0), 0, 7); o.fill(); } else { o.rotate(-Math.atan2(q[5], q[4])); if (Math.min(q[2], q[3]) > .2) o.fillRect(-q[2] - grow, -q[3] - grow, 2 * (q[2] + grow), 2 * (q[3] + grow)); } o.restore(); } }
  return [a, b].map((cv) => { const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t; });
}

function groundMaterial(T) {
  const [mask, shade] = paintMasks(), m = new THREE.MeshStandardMaterial({ roughness: 1, map: T.grass.map });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tMask: { value: mask }, tShade: { value: shade }, tDirt: { value: T.dirt.map }, tCob: { value: T.cobble.map }, tRock: { value: T.rock.map }, nGrass: { value: T.grass.nor }, nDirt: { value: T.dirt.nor }, nCob: { value: T.cobble.nor }, nRock: { value: T.rock.nor } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vN;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix*vec4(transformed,1.)).xyz; vN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW, vN; uniform sampler2D tMask, tShade, tDirt, tCob, tRock, nGrass, nDirt, nCob, nRock; vec3 gN; ${NOISE}
      vec2 nx(sampler2D t, vec2 u){ return texture2D(t,u).xy*2.-1.; }`)
      .replace('#include <map_fragment>', `
        vec2 p = vec2(vW.x,-vW.z), mu = clamp(vec2(vW.x+${S}.,${S}.-vW.z)/${2 * S}., .002, .998); vec3 N0 = normalize(vN);
        vec3 k = texture2D(tMask,mu).rgb; float big = fbm(p*.07), mid = fbm(p*.6), fine = vn(p*3.1);
        // herbe : deux échelles mélangées pour casser la répétition
        vec3 gr = mix(texture2D(map,p/5.).rgb, texture2D(map,p.yx/8.3+.37).rgb, smoothstep(.3,.7,vn(p*.23))); vec2 n2 = nx(nGrass,p/5.)*.9;
        gr *= mix(vec3(.60,.72,.62), vec3(.98,.95,.86), big) * mix(.8,1.2,mid);
        vec3 di = texture2D(tDirt,p/4.).rgb*mix(.78,1.08,mid); vec2 nd = nx(nDirt,p/4.);
        vec3 co = texture2D(tCob,p/2.8).rgb*mix(.72,1.1,mid); vec2 nc = nx(nCob,p/2.8)*1.4;
        float edge = (mid-.5)*.75+(fine-.5)*.3;
        float wd = smoothstep(.36,.6,k.r+edge*step(.02,k.r)), ws = smoothstep(.4,.6,k.b+edge*.4), wc = smoothstep(.38,.62,k.g+edge*.7*step(.02,k.g));
        vec3 c = mix(gr, di, wd); vec2 n = mix(n2, nd, wd);
        c = mix(c, di*vec3(.50,.40,.32), ws); n = mix(n, nd*1.6, ws); c = mix(c, co, wc); n = mix(n, nc, wc);
        // falaises
        float sl = 1.-N0.y, wr = smoothstep(.13,.27,sl+(mid-.5)*.12)*(1.-wc)*step(-.4,vW.y); vec3 bl = pow(abs(N0),vec3(4.)); bl /= bl.x+bl.y+bl.z;
        vec3 ro = texture2D(tRock,vW.zy/6.).rgb*bl.x+texture2D(tRock,p/6.).rgb*bl.y+texture2D(tRock,vW.xy/6.).rgb*bl.z; ro *= mix(vec3(.72,.76,.70), vec3(1.2,1.14,1.02), mid);
        c = mix(c, ro, wr); n = mix(n, (nx(nRock,vW.zy/6.)*bl.x+nx(nRock,p/6.)*bl.y+nx(nRock,vW.xy/6.)*bl.z)*1.8, wr);
        // berges
        float sa = 1.-smoothstep(-.32,.02,vW.y+(mid-.5)*.3); c = mix(c, di*vec3(1.05,.98,.84), sa); c *= mix(1., .55, 1.-smoothstep(-.75,-.45,vW.y));
        diffuseColor.rgb = c * texture2D(tShade,mu).r; gN = normalize(N0+vec3(n.x,0.,-n.y)*.55);`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);');
  };
  return m;
}

/** Terrain jouable + plaine autour, avec la même matière. À appeler après buildWorld (ombres au pied des murs). */
export function makeTerrain(T) {
  const mat = groundMaterial(T), n = 240, g = new THREE.PlaneGeometry(2 * S, 2 * S, n, n).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); const inner = new THREE.Mesh(g, mat); inner.receiveShadow = true;
  const o = new THREE.PlaneGeometry(624, 400, 104, 300).rotateX(-Math.PI / 2), q = o.attributes.position, keep = [], ix = o.index;
  for (let i = 0; i < q.count; i++) q.setY(i, H(q.getX(i), q.getZ(i)));
  for (let i = 0; i < ix.count; i += 3) { let x = 0, z = 0; for (let j = 0; j < 3; j++) { x += q.getX(ix.getX(i + j)) / 3; z += q.getZ(ix.getX(i + j)) / 3; } if (Math.max(Math.abs(x), Math.abs(z)) > S) keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); }
  o.setIndex(keep); o.computeVertexNormals(); const outer = new THREE.Mesh(o, mat); outer.receiveShadow = true;
  return [inner, outer];
}

export function makeWater() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, uniforms: { time: { value: 0 }, light: { value: 1 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float time, light; ${NOISE}
      void main(){
        float h = mix(0., -1.8, 1.-smoothstep(2.2,4.6,abs(w.z-4.*sin(w.x*.07))));   // même lit que riverZ/height
        float dep = ${W.WATER.toFixed(2)}-h, k = smoothstep(.1,1.3,dep);
        vec2 q = w.xz*.9; float t = time;
        vec2 g = vec2(vn(q+vec2(t*.5,t*.2))-vn(q+vec2(t*.5+.25,t*.2)), vn(q*1.0+vec2(t*.4,-t*.3))-vn(q+vec2(t*.4,.25-t*.3)))*.9 + vec2(vn(q*3.1-t*.7)-vn(q*3.1-t*.7+vec2(.3,0.)), vn(q*3.1+t*.6)-vn(q*3.1+t*.6+vec2(0.,.3)))*.5;
        vec3 n = normalize(vec3(g.x,1.,g.y)), v = normalize(cameraPosition-w), sun = normalize(vec3(-100.,180.,83.));
        float fr = .03+.97*pow(1.-max(dot(n,v),0.),5.); vec3 r = reflect(-v,n);
        vec3 deep = mix(vec3(.13,.17,.09), vec3(.025,.085,.085), smoothstep(.0,1.1,dep)), sky = mix(vec3(.75,.82,.86), vec3(.22,.42,.72), clamp(r.y,0.,1.));
        vec3 c = mix(deep, sky, clamp(fr*1.3+.10,0.,1.)); c += vec3(1.,.95,.8)*pow(max(dot(r,sun),0.),220.)*1.6;
        float foam = (1.-smoothstep(.02,.16,dep+(vn(w.xz*3.+t*.4)-.5)*.12))*.45; c = mix(c, vec3(.8,.84,.8), foam) * mix(vec3(.10,.15,.30), vec3(1.), light);
        gl_FragColor = vec4(c, mix(.35,.93,smoothstep(.0,.9,dep)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(624, 24).rotateX(-Math.PI / 2), mat); m.position.y = W.WATER; return m;
}
