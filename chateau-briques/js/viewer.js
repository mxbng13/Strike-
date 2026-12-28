// Rendu : une instance par pièce, joints et chanfreins calculés d'après les vraies arêtes, lumière propagée.
import * as T from 'three';
import { W, H, KIND as K } from './builder.js';
import { SH, PAL, REFS } from './parts.js';
import { LX, LY, LZ } from './light.js';
import { stageOf } from './hall.js';
export const PY = .4; // hauteur d'une plaque en tenons

const merge = gs => { const pos = [], nor = [], col = []; for (const [g, c = 1] of gs) { const q = g.index ? g.toNonIndexed() : g; pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) col.push(c, c, c); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return o; };
const bx = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z);
const cy = (r1, r2, h, n, y = 0) => new T.CylinderGeometry(r1, r2, h, n).translate(0, y, 0);
const prism = p => { const s = new T.Shape(p.map(([z, y]) => new T.Vector2(-z, y))); return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5).rotateY(Math.PI / 2); };
const arch = (leg, rise) => { const s = new T.Shape(); s.moveTo(-.5, -.5); s.lineTo(-.5, .5); s.lineTo(.5, .5); s.lineTo(.5, -.5); s.lineTo(.5 - leg, -.5); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; s.lineTo((.5 - leg) * Math.cos(a), -.5 + rise * Math.sin(a)); } s.lineTo(-.5, -.5); return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5); };
const G = {
  box: merge([[bx(1, 1, 1)]]), slope: merge([[prism([[-.5, -.5], [.5, -.5], [.5, -.38], [0, .5], [-.5, .5]])]]),
  chz: merge([[prism([[-.5, -.5], [.5, -.5], [.5, -.3], [-.5, .5]])]]), ridge: merge([[prism([[-.5, -.5], [.5, -.5], [.5, -.4], [.04, .5], [-.04, .5], [-.5, -.4]])]]),
  cyl: merge([[cy(.5, .5, .86, 14, .07)], [cy(.42, .42, .16, 14, -.42)]]), disc: merge([[cy(.5, .5, 1, 14)]]), cone: merge([[cy(.26, .5, 1, 14)]]),
  win: merge([[bx(.12, 1, .7, -.44)], [bx(.12, 1, .7, .44)], [bx(.76, .06, .7, 0, .47)], [bx(.76, .06, .7, 0, -.47)], [bx(.05, .9, .3)], [bx(.76, .035, .3, 0, .16)], [bx(.76, .035, .3, 0, -.16)]]),
  glass: merge([[bx(.78, .9, .08)]]), a6: merge([[arch(1 / 6, .62)]]), a12: merge([[arch(1 / 12, .74)]]),
  fence: merge([[bx(1, .16, .5, 0, .42)], [bx(1, .16, 1, 0, -.42)], ...[-.42, -.25, -.08, .08, .25, .42].map(x => [bx(.05, .7, .22, x)])]),
  legs: merge([[bx(.42, .78, .8, -.22, -.11)], [bx(.42, .78, .8, .22, -.11)], [bx(.9, .22, .8, 0, .39)]]),
  seat: merge([[bx(.42, .5, 1.7, -.22, -.2, .4)], [bx(.42, .5, 1.7, .22, -.2, .4)]]),
  torso: merge([[new T.CylinderGeometry(.42, .62, 1, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 1)], [bx(.2, .75, .5, -.55, -.02, .12)], [bx(.2, .75, .5, .55, -.02, .12)], [bx(.05, .9, .1, 0, 0, .4), .5]]),
  head: merge([[cy(.29, .29, .8, 14)], [bx(.05, .16, .08, -.1, .08, .57), .05], [bx(.05, .16, .08, .1, .08, .57), .05]]),
  hat: merge([[cy(.36, .46, .28, 14, -.32)], [cy(.2, .32, .8, 12, .1)]]),
};
G.head.attributes.position.needsUpdate = true;
const geo = (sh, key) => sh === SH.SLOPE ? (key[0] === 'c' ? 'chz' : 'slope') : sh === SH.ARCH ? key : ({ [SH.BOX]: 'box', [SH.TILE]: 'box', [SH.RIDGE]: 'ridge', [SH.CYL]: 'cyl', [SH.CYLT]: 'disc', [SH.CONE]: 'cone', [SH.WIN]: 'win', [SH.GLASS]: 'glass', [SH.FENCE]: 'fence', [SH.LEGS]: 'legs', [SH.SEAT]: 'seat', [SH.TORSO]: 'torso', [SH.HEAD]: 'head', [SH.HAT]: 'hat' })[sh] ?? 'box';
const stud = merge([[new T.CylinderGeometry(.3, .3, .2, 10, 1, true).translate(0, .1, 0)], [new T.CircleGeometry(.3, 10).rotateX(-Math.PI / 2).translate(0, .2, 0)]]);

export const U = { tL: { value: null }, uStep: { value: 1e5 }, uHi: { value: 0 }, uSky: { value: 1 }, uLamp: { value: 1.2 }, dim: { value: new T.Vector3(W, H * PY, W) } };
export function setLight(data) { const t = new T.Data3DTexture(data, LX, LY, LZ); t.format = T.RGFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.tL.value = t; }
function material(kind, isBox, isStud) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: 0 });
  if (kind === 't') { m.transparent = true; m.opacity = .62; m.depthWrite = false; m.roughness = .1; m.side = T.DoubleSide; }
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aStep; ${isStud ? 'attribute float aCover;' : ''} uniform float uStep; varying vec3 vW,vN2,vL2,vHf; varying float vSt;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vL2=position*sc; vHf=.5*sc; vSt=aStep;
      vN2=normalize(mat3(instanceMatrix)*(normal/(sc*sc))); vW=(instanceMatrix*vec4(position,1.)).xyz;
      if(aStep>uStep${isStud ? '||aCover<=uStep' : ''}) transformed*=0.;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler3D; uniform sampler3D tL; uniform vec3 dim; uniform float uStep,uHi,uSky,uLamp; varying vec3 vW,vN2,vL2,vHf; varying float vSt;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float dC=length(vW-cameraPosition);
      ${isBox ? `vec3 e=vHf-abs(vL2); float mn=e.x+e.y+e.z-min(e.x,min(e.y,e.z))-max(e.x,max(e.y,e.z)); float px=dC*.0011; diffuseColor.rgb*=1.-.42*(1.-smoothstep(.02,.05+px,mn))*min(1.,.09/px);` : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${isBox ? `{vec3 bv=(1.-smoothstep(0.,.085,e))*sign(vL2); normal=normalize(mix(normal,normalize((viewMatrix*vec4(bv+vN2*.6,0.)).xyz),.75*clamp(1.-dC/90.,0.,1.)));}` : ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      vec3 nw=normalize(vN2); if(!gl_FrontFacing) nw=-nw; vec2 lv=texture(tL,(vW+nw*1.7)/dim).rg;
      float sh=.72+.28*dot(nw,normalize(vec3(.35,.8,.45)));
      reflectedLight.indirectDiffuse*=mix(.24,1.,lv.g*uSky);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.77,.5)*lv.r*sh*uLamp;
      ${kind === 'l' ? 'totalEmissiveRadiance+=diffuseColor.rgb*1.7;' : kind === 't' ? 'totalEmissiveRadiance+=diffuseColor.rgb*(.12+.35*lv.g*uSky+.5*lv.r);' : ''}
      if(uHi>.5&&abs(vSt-uStep)<.5) totalEmissiveRadiance+=vec3(.42,.16,.02);`); };
  m.customProgramCacheKey = () => kind + isBox + isStud; return m;
}
export class CastleView {
  constructor(b, step, owner) { this.b = b; this.step = step; this.owner = owner; this.group = new T.Group(); this.buckets = []; this.mats = []; this.hidden = { roof: 0, walls: 0, up: 0, furn: 0, fig: 0, side: 0 }; this.stepMode = false; }
  mat(k, bx, st) { const id = k + bx + st; this.cache ??= {}; if (!this.cache[id]) { this.cache[id] = material(k, bx, st); this.mats.push(this.cache[id]); } return this.cache[id]; }
  mesh(g, m, list, key, isStud) { const { b, step } = this, n = list.length, me = new T.InstancedMesh(g.clone(), m, n), M = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color(), up = new T.Vector3(0, 1, 0), st = new Float32Array(n), cov = isStud ? new Float32Array(n) : 0;
    list.forEach((it, j) => { const i = isStud ? it[0] : it; st[j] = step[i]; c.setHex(PAL[b.col[i]].hex);
      if (isStud) { M.makeTranslation(it[1] + .5, (b.y[i] + b.h[i]) * PY - .01, it[2] + .5); cov[j] = it[3]; }
      else { const r = b.rot[i], fig = (b.ctx[i] & 7) === K.FIG, o = r & 1; s.set((o ? b.d[i] : b.w[i]) - .02, b.h[i] * PY - .008, (o ? b.w[i] : b.d[i]) - .02); if (fig && b.sh[i] >= SH.HEAD) s.x = s.z = b.sh[i] === SH.SEAT ? 1 : 1.55; if (b.sh[i] === SH.SEAT) s.set(1.9, .8, 1); q.setFromAxisAngle(up, r * Math.PI / 2); p.set(b.x[i] + b.w[i] / 2, (b.y[i] + b.h[i] / 2) * PY, b.z[i] + b.d[i] / 2); M.compose(p, q, s); }
      me.setMatrixAt(j, M); me.setColorAt(j, c); });
    me.geometry.setAttribute('aStep', new T.InstancedBufferAttribute(st, 1)); if (isStud) me.geometry.setAttribute('aCover', new T.InstancedBufferAttribute(cov, 1));
    me.computeBoundingSphere(); me.castShadow = !isStud && m.transparent === false && key.t !== 'l'; me.receiveShadow = !m.transparent; me.userData = key; if (m.transparent) me.renderOrder = 2;
    this.group.add(me); this.buckets.push(me); return me; }
  *build() { const { b, step, owner } = this, by = new Map(), studs = new Map();
    for (let i = 0; i < b.n; i++) { const t = PAL[b.col[i]].t, k = b.ctx[i] & 7, up = stageOf(b, i) === 3 || stageOf(b, i) === 5 ? 1 : 0, id = [k, b.tag[i], up, t].join(), g = geo(b.sh[i], REFS[b.ref[i]].k), key = { k, tag: b.tag[i], up, t };
      const a = by.get(id + g) ?? { g, key, l: [] }; a.l.push(i); by.set(id + g, a);
      const full = b.sh[i] === SH.BOX || b.sh[i] === SH.CYL || b.sh[i] === SH.ARCH, half = b.sh[i] === SH.SLOPE && g === 'slope'; if (!full && !half) continue;
      const y = b.y[i] + b.h[i]; for (let z = 0; z < b.d[i]; z++) for (let x = 0; x < b.w[i]; x++) { if (half && [z, x, b.d[i] - 1 - z, b.w[i] - 1 - x][b.rot[i]] !== 0) continue;
        const X = b.x[i] + x, Z = b.z[i] + z, o = y < H ? owner[(y * W + Z) * W + X] : -1, cv = o < 0 ? 1e6 : step[o], sid = id + (o < 0 ? 'e' : 'c'); const s = studs.get(sid) ?? { key: { ...key, cov: o >= 0 }, l: [] }; s.l.push([i, X, Z, cv]); studs.set(sid, s); } }
    let n = 0; const tot = by.size + studs.size;
    for (const a of by.values()) { this.mesh(G[a.g], this.mat(a.key.t, a.g === 'box', false), a.l, a.key, false); if (!(++n % 6)) yield n / tot; }
    for (const a of studs.values()) { this.mesh(stud, this.mat(a.key.t, false, true), a.l, a.key, true); if (!(++n % 3)) yield n / tot; }
    this.update(); }
  isHidden(key, cam) { const h = this.hidden, k = key.k; if (h.roof && (k === K.ROOF || key.tag === 8 && h.roof)) return true; if (h.walls && k === K.EXT) return true; if (h.up && key.up) return true; if (h.furn && (k === K.FURN)) return true; if (h.fig && k === K.FIG) return true;
    if (h.side && cam && k === K.EXT && key.tag) { const c = [0, 0, 0, 0, 0]; return (key.tag === 1 && cam.z < 78) || (key.tag === 2 && cam.z > 82) || (key.tag === 3 && cam.x < 60) || (key.tag === 4 && cam.x > 100); } return false; }
  update(cam) { const any = this.stepMode || Object.values(this.hidden).some(Boolean) || this.cut; for (const m of this.buckets) m.visible = !this.isHidden(m.userData, cam) && (!m.userData.cov || any); }
  clip(planes) { this.cut = planes.length > 0; for (const m of this.mats) { m.clippingPlanes = planes; if (!m.transparent) m.side = planes.length ? T.DoubleSide : T.FrontSide; m.needsUpdate = true; } this.update(); }
}
