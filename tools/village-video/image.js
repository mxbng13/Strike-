// Image « cinéma » : ombres de contact calculées depuis la profondeur, reflets d'un ciel d'orage, herbe en volume.
import * as THREE from 'three';
import * as W from '/src/village/world.js';

/** Dessine la scène puis assombrit les creux et les points de contact. `render()` remplace renderer.render. */
export function makeContact(renderer, scene, camera, w, h) {
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); rt.isXRRenderTarget = true; rt.texture.colorSpace = THREE.SRGBColorSpace; rt.texture.internalFormat = 'RGBA8';   // même rendu que l'écran : tons et couleurs compris
  const ao = new THREE.WebGLRenderTarget(w / 2, h / 2, { depthBuffer: false }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(); quad.frustumCulled = false; sc.add(quad);
  const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }', U = { tD: { value: rt.depthTexture }, P: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2(1 / w, 1 / h) } }, lin = 'uniform sampler2D tD; uniform vec4 P; uniform vec2 px; float Z(vec2 q){ float d = texture2D(tD,q).r; return P.x*P.y/(P.y-d*(P.y-P.x)); } vec3 V(vec2 q){ float z = Z(q); return vec3((q*2.-1.)*P.zw*z,-z); }';
  const mA = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 u; ${lin}
    void main(){ vec3 p = V(u); if (-p.z > 70.) { gl_FragColor = vec4(1.); return; } vec3 a = V(u+vec2(px.x*1.5,0.))-p, a2 = p-V(u-vec2(px.x*1.5,0.)), b = V(u+vec2(0.,px.y*1.5))-p, b2 = p-V(u-vec2(0.,px.y*1.5)); vec3 n = normalize(cross(abs(a.z)<abs(a2.z)?a:a2, abs(b.z)<abs(b2.z)?b:b2));
      vec2 c = mod(floor(gl_FragCoord.xy),4.); float ph = (c.x+c.y*4.)/16.*6.283, j = fract(c.x*.75+c.y*.4375); float o1 = 0., o2 = 0.;
      for (int i=0;i<8;i++) { float t = (float(i)+j+.1)/8., an = ph+float(i)*2.4; vec2 d = vec2(cos(an),sin(an))/P.zw*.5/(-p.z);
        vec3 q = V(u+d*t*.30)-p; float l = length(q); o1 += max(0.,dot(q,n)/(l+1e-4)-.12)*smoothstep(.42,.1,l);
        q = V(u+d*t*1.5)-p; l = length(q); o2 += max(0.,dot(q,n)/(l+1e-4)-.12)*smoothstep(2.1,.5,l); }
      float k = 1.-smoothstep(30.,70.,-p.z); gl_FragColor = vec4(clamp(1.-o1*.20*k,0.,1.)*clamp(1.-o2*.17*k,0.,1.)); }` });
  const mC = new THREE.ShaderMaterial({ uniforms: { ...U, tC: { value: rt.texture }, tA: { value: ao.texture } }, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 u; uniform sampler2D tC, tA; ${lin}
    void main(){ vec4 c = texture2D(tC,u); float z = Z(u), s = 0., w = 0.; for (int y=0;y<4;y++) for (int x=0;x<4;x++) { vec2 q = u+(vec2(float(x),float(y))-1.5)*px*2.; float k = max(.001,1.-abs(Z(q)-z)/(.06+z*.015)); s += texture2D(tA,q).r*k; w += k; } float a = pow(s/w,1.35), lum = max(c.r,max(c.g,c.b)); a = mix(a,1.,smoothstep(.72,1.,lum)); gl_FragColor = vec4(c.rgb*mix(vec3(.10,.09,.12),vec3(1.),a),1.); }` });
  return () => {
    const f = Math.tan(camera.fov * Math.PI / 360); U.P.value.set(camera.near, camera.far, f * camera.aspect, f);
    renderer.setRenderTarget(rt); renderer.render(scene, camera); const s = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; quad.material = mA; renderer.setRenderTarget(ao); renderer.render(sc, cam); quad.material = mC; renderer.setRenderTarget(null); renderer.render(sc, cam); renderer.shadowMap.autoUpdate = s;
  };
}

/** Reflets : nuit d'orage, lune derrière les nuages, lueur d'incendie côté village (−z). */
export function stormEnv(renderer) {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; void main(){ vec3 v = normalize(d); float h = v.y; vec3 c = mix(vec3(.09,.13,.23), vec3(.03,.05,.11), smoothstep(0.,.7,h)); c = mix(c, vec3(.03,.025,.022), smoothstep(.02,-.08,h));
    c += vec3(1.5,.52,.12)*smoothstep(.34,.0,abs(h-.06))*smoothstep(-.1,.9,-v.z)*.42; c += vec3(1.1,.45,.13)*smoothstep(.9,.99,dot(v,normalize(vec3(.75,.12,.6))))*1.6; c += vec3(1.7,2.2,3.4)*smoothstep(.93,.985,dot(v,normalize(vec3(.32,.55,-.77)))); c += vec3(.5,.7,1.2)*smoothstep(.75,1.,dot(v,normalize(vec3(-.6,.6,.5)))); gl_FragColor = vec4(c,1.); }` })));
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}

/** Brins d'herbe courbes, en touffes, qui plient sous le vent. */
export function makeGrass(R, n, x0, x1, z0, z1, time) {
  const v = [], c = [], nm = [], ix = []; for (let b = 0; b < 8; b++) { const a = b * 2.4 + .3, r = .05 + .09 * ((b * .618) % 1), x = Math.cos(a) * r, z = Math.sin(a) * r, h = .13 + .15 * ((b * .377) % 1), l = .05 + .1 * ((b * .73) % 1), w = .0075, k = v.length / 3, dx = Math.cos(a + 1), dz = Math.sin(a + 1); for (const t of [0, .5, .82]) for (const s of [1, -1]) { v.push(x + dx * w * s * (1 - t * .5) + Math.cos(a) * l * t * t, h * t, z + dz * w * s * (1 - t * .5) + Math.sin(a) * l * t * t); nm.push(Math.cos(a) * .3, 1, Math.sin(a) * .3); const g = .35 + .8 * t; c.push(g, g, g); } v.push(x + Math.cos(a) * l, h * .97, z + Math.sin(a) * l); nm.push(0, 1, 0); c.push(1.3, 1.3, 1.1); ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4, k + 3, k + 5, k + 4, k + 4, k + 5, k + 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .55 }); mat.onBeforeCompile = (s) => { s.uniforms.time = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;').replace('#include <begin_vertex>', 'vec3 transformed = position; { vec2 o = instanceMatrix[3].xz; float q = position.y*position.y*3.2; transformed.x += q*(.5+.5*sin(time*3.1+o.x*.7+o.y*.5)+.25*sin(time*7.3+o.x*3.)); transformed.z += q*.4*sin(time*2.3+o.y); }'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;')); };
  const m = new THREE.InstancedMesh(g, mat, n), o = new THREE.Object3D(), col = new THREE.Color(), seg = (x, z, a, b) => { const X = b[0] - a[0], Z = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z || 1))); return Math.hypot(x - a[0] - X * t, z - a[1] - Z * t); }; let k = 0;
  for (let i = 0; i < n * 3 && k < n; i++) { const x = R(x0, x1), z = R(z0, z1); let d = 9; for (const { w, p } of W.PATHS) for (let q = 1; q < p.length; q++) d = Math.min(d, seg(x, z, p[q - 1], p[q]) - w / 2); if (d < .1 || d < .5 && R() < .55 || !W.free(x, z)) continue; o.position.set(x, W.height(x, z) - .01, z); o.rotation.set(R(-.15, .15), R(0, 6.28), R(-.15, .15)); o.scale.setScalar(R(.55, 1.2) * Math.min(1, .55 + d * .5)); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k++, col.setHSL(R(.2, .27), R(.28, .42), R(.13, .24))); }
  m.count = k; m.frustumCulled = false; m.receiveShadow = true; return m;
}
