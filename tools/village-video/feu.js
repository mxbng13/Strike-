// Effets de guerre pour les vidéos : maisons qui brûlent (toits percés, murs noircis), flammes, fumée, braises, étincelles.
// Tout est calculé à partir du temps t : la vidéo peut être dessinée en plusieurs morceaux.
import * as THREE from 'three';
import * as W from '/src/village/world.js';
import { tNoise, NOISE } from '/src/village/tex.js';
import { Kit } from '/src/village/kit.js';

const N = 256, SPAN = 128;                    // carte des incendies : 256 × 256 cases de 50 cm, centrée sur le village
export function makeFire(g, R) {
  const { scene, mats } = g, up = { value: 0 }, light = { value: 1 };
  // ---- maisons à brûler ----
  const sites = W.HOUSES.map((h) => ({ x: h.x, z: h.z, ry: h.ry, w: h.w, d: h.d, y: W.height(h.x, h.z), h: h.h + .35, rh: h.d * .84 }));
  sites.push({ x: W.CHURCH.x, z: W.CHURCH.z, ry: Math.PI / 2, w: W.CHURCH.d + 2, d: W.CHURCH.w, y: 0, h: 5.2, rh: 5.6, big: 1 }, { x: 0, z: W.CASTLE.z - 5, ry: 0, w: 12, d: 9, y: W.CASTLE.y, h: 9.7, rh: 6.4, big: 1, keep: 1 }, { x: W.MILL.x, z: W.MILL.z, ry: 0, w: W.MILL.w, d: W.MILL.d, y: 0, h: 3.75, rh: 3.9 }, { x: W.BARN.x, z: W.BARN.z, ry: W.BARN.ry, w: W.BARN.w, d: W.BARN.d, y: W.height(W.BARN.x, W.BARN.z), h: 3.2, rh: 4.4 });
  const data = new Uint8Array(N * N * 4), map = new THREE.DataTexture(data, N, N); map.needsUpdate = true;
  sites.forEach((s) => { s.cells = []; s.a = 0; const c = Math.cos(s.ry), n = Math.sin(s.ry); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) / N * SPAN - SPAN / 2 - s.x, z = (j + .5) / N * SPAN - SPAN / 2 - s.z, u = x * c - z * n, v = x * n + z * c; if (Math.abs(u) < s.w / 2 + .9 && Math.abs(v) < s.d / 2 + 1.1) { const k = (j * N + i) * 4; s.cells.push(k); data[k + 1] = (s.y + s.h) * 10; } } });
  const holes = new Set(['tile', 'thatch', 'slate', 'plank', 'beam', 'plaster']);
  for (const n in mats) { const m = mats[n], old = m.onBeforeCompile; if (!m.isMeshStandardMaterial || n.startsWith('n_')) continue;
    m.onBeforeCompile = (s, r) => { old.call(m, s, r); Object.assign(s.uniforms, { tNoise, burnMap: { value: map }, burnT: up }); const own = s.fragmentShader.includes('float fbm(');
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;').replace('#include <project_vertex>', '#include <project_vertex>\nvF = (modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF; uniform sampler2D burnMap; uniform float burnT; vec3 ember;' + (own ? '' : NOISE))
        .replace('#include <color_fragment>', `#include <color_fragment>
          ember = vec3(0.); { vec4 q = texture2D(burnMap, vF.xz/${SPAN}.+.5); float a = q.r; if (a > .004) { float f = fbm(vF.xz*.9+vF.y*.7)*.75+vn(vF.xz*3.1+vF.y*2.7)*.25, hy = q.g*25.5, top = smoothstep(-1.6,.6,vF.y-hy);
            ${holes.has(n) ? 'float cut = f - a*(.25+.52*step(hy-.35,vF.y)); if (vF.y > hy-.35 && cut < 0.) discard; ember += vec3(1.,.28,.05)*step(hy-.35,vF.y)*smoothstep(.05,0.,cut)*2.4*q.b;' : ''}
            float ch = smoothstep(0.,.5,a)*mix(clamp(.45+f*.9-.12*(hy-vF.y),.25,1.),1.,top); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*.1+vec3(.006,.005,.005), clamp(ch,0.,.96));
            ember += vec3(1.,.25,.04)*pow(vn(vF.xz*4.+vF.y*3.+burnT*.35),6.)*q.b*2.2*top; } }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += ember;'); };
    m.customProgramCacheKey = () => 'feu' + n; m.needsUpdate = true; if (holes.has(n)) m.side = THREE.DoubleSide; }
  // charpentes calcinées sous les toits, sol brûlé
  const k = new Kit(), BK = '#120d0a';
  for (const s of sites) k.at(s.x, s.y, s.z, s.ry, () => { const D = s.d / 2, L = Math.hypot(D, s.rh), a = Math.atan2(s.rh, D), n = Math.round(s.w / .8); k.box(BK, s.w, .16, .16, 0, s.h + s.rh - .2, 0); for (let i = 0; i <= n; i++) for (const e of [1, -1]) if (R() < .86) k.box(BK, .12, .12, L * (R() < .25 ? .6 : .97), -s.w / 2 + i * s.w / n, s.h + s.rh / 2 - .24, e * D / 2, { x: e * a }); for (const e of [1, -1]) k.box(BK, s.w, .12, .14, 0, s.h + s.rh * .45, e * D * .5); });
  const frame = k.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); scene.add(frame);
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; { const c = sc.getContext('2d'); for (let i = 0; i < 70; i++) { const r = 34 * Math.sqrt(R()), b = R(0, 6.28), x = 64 + Math.cos(b) * r, y = 64 + Math.sin(b) * r, q = R(12, 28), f = c.createRadialGradient(x, y, 0, x, y, q); f.addColorStop(0, 'rgba(10,8,7,.3)'); f.addColorStop(1, 'rgba(10,8,7,0)'); c.fillStyle = f; c.fillRect(0, 0, 128, 128); } }
  const scorchT = new THREE.CanvasTexture(sc); for (const s of sites) if (!s.keep) { s.mark = new THREE.Mesh(new THREE.PlaneGeometry(s.w + 8, s.d + 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: scorchT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); s.mark.position.set(s.x, s.y + .06, s.z); s.mark.rotation.y = s.ry; scene.add(s.mark); }

  // ---- flammes et fumée : panneaux tournés vers la caméra ----
  const quads = (n, mat, order) => { const q = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); q.index = b.index; q.setAttribute('position', b.attributes.position); q.setAttribute('uv', b.attributes.uv); const A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); q.setAttribute('A', A); q.setAttribute('B', B); const m = new THREE.Mesh(q, mat); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return { m, q, A, B, n: 0, add(x, y, z, s, a, seed, h = 1.6) { if (this.n >= n) return; A.setXYZW(this.n, x, y, z, s); B.setXYZW(this.n++, a, seed, h, 0); }, done() { q.instanceCount = this.n; A.needsUpdate = B.needsUpdate = true; this.m.visible = this.n > 0; } }; };
  const head = 'attribute vec4 A, B; varying vec2 vU; varying vec4 vB; uniform float time;', U = { time: up, tNoise, light };
  const flames = quads(700, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U,
    vertexShader: head + 'void main(){ vU = uv; vB = B; vec3 c = A.xyz, d = cameraPosition-c; vec3 r = normalize(vec3(d.z,0.,-d.x)); vec3 p = c + r*position.x*A.w + vec3(0.,1.,0.)*(position.y+.42)*A.w*B.z + normalize(d)*.25; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: `varying vec2 vU; varying vec4 vB; uniform float time; ${NOISE} void main(){ vec2 p = vec2(vU.x*2.-1., vU.y); float s = vB.y*7.3; float n = fbm(vec2(p.x*1.5+s, p.y*2.0-time*2.3+s*3.)), m = vn(vec2(p.x*4.+s*2., p.y*4.5-time*4.2)); p.x += (n-.5)*1.1*p.y; float w = mix(.72,.12,pow(p.y,.85)); float f = 1.-abs(p.x)/w; f = f*1.25 + (n-.5)*1.7*(.35+p.y) + (m-.5)*.7 - p.y*.55; f *= smoothstep(0.,.13,p.y); float a = smoothstep(.05,.5,f)*vB.x; vec3 c = mix(vec3(.75,.09,.01), vec3(1.,.42,.05), smoothstep(.1,.55,f)); c = mix(c, vec3(1.,.83,.35), smoothstep(.5,1.,f)); c = mix(c, vec3(1.,.97,.8), smoothstep(1.,1.5,f)); gl_FragColor = vec4(c*a, a*.55); }` }), 20);
  const smokes = quads(420, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, tint: { value: new THREE.Color() }, glow: { value: 1 } },
    vertexShader: head + 'varying float vL; void main(){ vU = uv; vB = B; float l = fract(time*.085*(.8+.4*fract(B.y*3.7))+B.y); vL = l; vec3 c = A.xyz + vec3(l*l*5.+l*1.5, l*B.z, -l*l*3.) + vec3(sin(B.y*40.+l*4.),0.,cos(B.y*31.+l*3.))*l*1.6; float s = A.w*(.55+l*2.2), an = B.y*30.+l*1.4; vec2 q = mat2(cos(an),-sin(an),sin(an),cos(an))*position.xy*s; vec4 v = viewMatrix*vec4(c,1.); v.xy += q; gl_Position = projectionMatrix*v; }',
    fragmentShader: `varying vec2 vU; varying vec4 vB; varying float vL; uniform vec3 tint; uniform float glow, time; ${NOISE} void main(){ vec2 p = vU*2.-1.; float r = length(p), n = fbm(vU*3.+vB.y*9.+vL), a = smoothstep(1.,.1,r+(n-.5)*1.1)*(.35+n)*smoothstep(0.,.1,vL)*(1.-smoothstep(.45,1.,vL))*vB.x; vec3 c = tint*(.55+n*.8) + vec3(.9,.27,.05)*glow*pow(1.-vL,5.)*.55; gl_FragColor = vec4(c, min(a,.85)); }` }), 10);
  // ---- braises et étincelles ----
  const pts = (n, vs, order) => { const q = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), D = new THREE.BufferAttribute(new Float32Array(n * 4), 4); q.setAttribute('position', P); q.setAttribute('D', D); const m = new THREE.Points(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'attribute vec4 D; uniform float time; varying float a; void main(){ vec3 p = position; float s = 1.;' + vs + 'vec4 v = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; gl_PointSize = clamp(s*1900./-v.z, 1.5, 26.); }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord-.5)*2.; float k = (1.-smoothstep(.2,1.,d))*a; gl_FragColor = vec4(mix(vec3(1.,.36,.06),vec3(1.,.9,.6),1.-d)*k, k); }' })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return { m, q, P, D, n: 0, add(x, y, z, a, b, c, d) { if (this.n >= n) return; P.setXYZ(this.n, x, y, z); D.setXYZW(this.n++, a, b, c, d); }, done() { q.setDrawRange(0, this.n); P.needsUpdate = D.needsUpdate = true; m.visible = this.n > 0; } }; };
  const embers = pts(900, 'float l = fract(time*(.16+.12*D.x)+D.y); p += vec3(sin(l*9.+D.x*40.)*.8+l*3.5, l*(5.+D.z*7.), cos(l*7.+D.y*50.)*.8-l*2.); a = D.w*(1.-l)*(.55+.45*sin(time*17.+D.y*60.)); s = .05+.05*D.x;', 21);
  const sparks = pts(900, 'float l = D.w; p += D.xyz*l*(1.-l*.4) - vec3(0.,4.5*l*l,0.); a = max(0.,1.-l*2.4)*1.3; s = .055*a;', 22);

  sites.forEach((s) => { const c = Math.cos(s.ry), n = Math.sin(s.ry), at = (u, y, v) => [s.x + u * c + v * n, y, s.z - u * n + v * c]; s.em = []; const m = s.big ? 20 : 13; for (let i = 0; i < m; i++) { const v = R(-1, 1), y = s.y + s.h + s.rh * (1 - Math.abs(v)) * .92; s.em.push([...at((i + .5) / m * s.w - s.w / 2, y - .25, v * s.d / 2), R(1.5, 2.8) * (s.big ? 1.35 : 1), R()]); } for (const e of [1, -1]) for (const u of [-.3, .3]) s.em.push([...at(u * s.w, s.y + 1.2 + (s.h > 3.5 && R() < .5 ? 2.4 : 0), e * (s.d / 2 + .1)), 1.2, R()]); s.sm = Array.from({ length: s.big ? 16 : 11 }, (_, i) => [...at(R(-.35, .35) * s.w, s.y + s.h + s.rh * .6, R(-.3, .3) * s.d), R(1.5, 2.4) * (s.big ? 1.4 : 1), (i + R()) / (s.big ? 16 : 11)]); s.eb = Array.from({ length: 26 }, () => [...at(R(-.5, .5) * s.w, s.y + s.h + s.rh * .5, R(-.5, .5) * s.d), R(), R(), R()]); });
  const last = [];
  return {
    sites, flames, smokes, embers, sparks, light, frame,
    /** a(site) = [dégâts 0-1, feu 0-1, fumée 0-1] ; night teinte la fumée. */
    begin(t, state, night, tint) {
      up.value = t; flames.n = smokes.n = embers.n = sparks.n = 0; let dirty = false; const cam = g.camera.position;
      sites.forEach((s, i) => { const [a, f, sm] = state(s, i); if (last[i] !== a * 1000 + f) { last[i] = a * 1000 + f; dirty = true; for (const k of s.cells) { data[k] = a * 255; data[k + 2] = Math.min(1, .25 * (a > .02) + f) * 255; } } if (s.mark) { s.mark.material.opacity = Math.min(1, a * 1.6); s.mark.visible = a > .02; }
        if (f > .02) for (const [x, y, z, S, q] of s.em) flames.add(x, y - (a > .6 ? s.rh * .3 : 0), z, S * (.35 + .75 * f), Math.min(1, f * 1.6), q); if (f > .1) for (const [x, y, z, p, q, r] of s.eb) embers.add(x, y, z, p, q, r, f); if (sm > .02) for (const [x, y, z, S, q] of s.sm) smokes.add(x, y, z, S * (.6 + .5 * sm), sm * .8, q, s.big ? 22 : 15); });
      if (dirty) map.needsUpdate = true; smokes.m.material.uniforms.tint.value.set(tint); smokes.m.material.uniforms.glow.value = night;
      const o = []; for (let i = 0; i < smokes.n; i++) o.push([(smokes.A.getX(i) - cam.x) ** 2 + (smokes.A.getZ(i) - cam.z) ** 2, ...smokes.A.array.slice(i * 4, i * 4 + 4), ...smokes.B.array.slice(i * 4, i * 4 + 4)]); o.sort((p, q) => q[0] - p[0]).forEach((v, i) => { smokes.A.array.set(v.slice(1, 5), i * 4); smokes.B.array.set(v.slice(5), i * 4); });
    },
    end() { flames.done(); smokes.done(); embers.done(); sparks.done(); },
    clash(x, y, z, age, seed) { if (age < 0 || age > .42) return; for (let i = 0; i < 16; i++) { const a = seed * 9 + i * 2.4, r = 2 + (i * 37 % 11) * .4; sparks.add(x, y, z, Math.cos(a) * r, 1.5 + (i % 5) * .9, Math.sin(a) * r, age); } },
  };
}
