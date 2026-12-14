// Export rapide des vidéos modifiées, avec l'encodeur vidéo du téléphone (WebCodecs) :
// – bien plus rapide que de rejouer la vidéo en temps réel ;
// – le son d'origine est recopié tel quel, il reste donc parfaitement calé sur l'image.
// En cas de souci (vieux téléphone, format non géré), l'éditeur repasse sur l'ancienne méthode.
import { lookMatrix, isNeutral } from './colors.js';

let mp4boxReady = null;
function loadMp4box() {
  if (window.MP4Box) return Promise.resolve();
  if (!mp4boxReady) {
    mp4boxReady = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = new URL('./vendor/mp4box.min.js', import.meta.url).href;
      s.onload = () => res(); s.onerror = () => { mp4boxReady = null; rej(new Error('mp4box')); };
      document.head.appendChild(s);
    });
  }
  return mp4boxReady;
}

export const fastExportSupported = () =>
  typeof VideoEncoder !== 'undefined' && typeof VideoDecoder !== 'undefined' && typeof VideoFrame !== 'undefined';

// Lit le fichier : pistes, échantillons (images et son déjà compressés) et réglages des décodeurs.
async function demux(buf) {
  await loadMp4box();
  const file = window.MP4Box.createFile();
  const samples = new Map();
  const info = await new Promise((res, rej) => {
    file.onError = (e) => rej(new Error(String(e)));
    file.onReady = res;
    buf.fileStart = 0;
    file.appendBuffer(buf);
    file.flush();
    setTimeout(() => rej(new Error('Format non reconnu')), 4000);
  });
  file.onSamples = (id, _u, list) => { const a = samples.get(id) || []; for (const s of list) a.push(s); samples.set(id, a); };
  for (const t of [...info.videoTracks.slice(0, 1), ...info.audioTracks.slice(0, 1)]) {
    file.setExtractionOptions(t.id, null, { nbSamples: 1e9 });
  }
  file.start();
  file.flush();
  return { file, info, samples };
}

function videoDescription(file, trackId) {
  const trak = file.getTrackById(trackId);
  for (const entry of trak.mdia.minf.stbl.stsd.entries) {
    const box = entry.avcC || entry.hvcC || entry.vpcC || entry.av1C;
    if (box) {
      const ds = new window.DataStream(undefined, 0, window.DataStream.BIG_ENDIAN);
      box.write(ds);
      return new Uint8Array(ds.buffer, 8); // sans l'en-tête de la boîte
    }
  }
  return undefined;
}
function audioDescription(file, trackId) {
  const trak = file.getTrackById(trackId);
  for (const entry of trak.mdia.minf.stbl.stsd.entries) {
    const esd = entry.esds?.esd;
    const dcd = esd?.descs?.find((d) => d.tag === 4);
    const dsi = dcd?.descs?.find((d) => d.tag === 5);
    if (dsi?.data) return new Uint8Array(dsi.data);
  }
  return undefined;
}

// Décalage enregistré dans la vidéo (« edit list ») : sans lui, le son et l'image se décalent.
// Renvoie les secondes à retirer à l'horodatage de chaque échantillon.
function editShift(file, info, trackId) {
  const trak = file.getTrackById(trackId);
  const ents = trak?.edts?.elst?.entries;
  if (!ents || !ents.length) return 0;
  const ts = trak.mdia.mdhd.timescale;
  const movieTs = info.timescale || 1000;
  let delay = 0, media = 0;
  for (const e of ents) {
    if (e.media_time === -1) { delay += e.segment_duration / movieTs; continue; } // temps vide au début
    media = e.media_time / ts; break;
  }
  return media - delay;
}

// Rotation enregistrée dans la vidéo (vidéos de l'iPhone filmées en portrait : 90°).
function trackRotation(track) {
  const m = track.matrix;
  if (!m) return 0;
  const a = m[0] / 65536, b = m[1] / 65536;
  const deg = Math.round(Math.atan2(b, a) * 180 / Math.PI);
  return ((deg % 360) + 360) % 360;
}

// Filtres de couleur sur la carte graphique (même calcul que pour les photos, mais instantané).
function makeLook(w, h, look) {
  if (isNeutral(look)) return null;
  const c = new OffscreenCanvas(w, h);
  const gl = c.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('webgl');
  const vs = 'attribute vec2 p; varying vec2 uv; void main(){ uv = vec2((p.x+1.0)*0.5, (1.0-p.y)*0.5); gl_Position = vec4(p,0.0,1.0); }';
  const fs = `precision highp float; varying vec2 uv; uniform sampler2D t; uniform mat3 M; uniform vec3 O; uniform float V; uniform vec2 S;
    void main(){ vec3 c = texture2D(t, uv).rgb * 255.0; vec3 r = M * c + O;
      if (V > 0.0) { vec2 d = (uv - 0.5) * S; float dist = length(d) / length(S * 0.5);
        float k = clamp((dist - 0.45) / 0.55, 0.0, 1.0); r *= 1.0 - V * 0.85 * k * k * (3.0 - 2.0 * k); }
      gl_FragColor = vec4(clamp(r / 255.0, 0.0, 1.0), 1.0); }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr); gl.useProgram(pr);
  const bufp = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufp);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const [a, b, cc, o1, e, f, g, o2, i, j, k, o3] = lookMatrix(look);
  // mat3 de GLSL : colonne par colonne
  gl.uniformMatrix3fv(gl.getUniformLocation(pr, 'M'), false, new Float32Array([a, e, i, b, f, j, cc, g, k]));
  gl.uniform3f(gl.getUniformLocation(pr, 'O'), o1, o2, o3);
  gl.uniform1f(gl.getUniformLocation(pr, 'V'), look.vignette / 100);
  gl.uniform2f(gl.getUniformLocation(pr, 'S'), w, h);
  gl.viewport(0, 0, w, h);
  return {
    canvas: c,
    run(src) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

async function pickEncoderConfig(w, h, fps) {
  const bitrate = Math.round(Math.min(16e6, Math.max(4e6, w * h * 30 * 0.2)));
  for (const codec of ['avc1.640033', 'avc1.640028', 'avc1.4d0033', 'avc1.4d0028', 'avc1.42003e', 'avc1.42001f']) {
    const cfg = { codec, width: w, height: h, bitrate, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality', hardwareAcceleration: 'prefer-hardware' };
    try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg; } catch { /* suivant */ }
    delete cfg.hardwareAcceleration;
    try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg; } catch { /* suivant */ }
  }
  throw new Error('Encodeur indisponible');
}

/**
 * blob : la vidéo d'origine. draw(ctx, source, w, h) dessine une image (recadrage, rotation…)
 * sur un canevas de la taille de sortie. trim {start,end} en secondes.
 */
export async function fastExportVideo({ blob, outW, outH, srcW, srcH, trim, muted, look, draw, progress }) {
  const { Muxer, ArrayBufferTarget } = await import('./vendor/mp4-muxer.mjs');
  const { file, info, samples } = await demux(await blob.arrayBuffer());
  const vt = info.videoTracks[0];
  if (!vt) throw new Error('Pas de piste vidéo');
  const vs = samples.get(vt.id) || [];
  if (!vs.length) throw new Error('Vidéo vide');
  const at = !muted ? info.audioTracks[0] : null;
  const keepAudio = !!(at && /^mp4a/.test(at.codec) && (samples.get(at.id) || []).length);

  const decCfg = { codec: vt.codec.startsWith('avc1') || vt.codec.startsWith('hvc1') || vt.codec.startsWith('hev1') ? vt.codec : vt.codec,
    codedWidth: vt.video.width, codedHeight: vt.video.height, description: videoDescription(file, vt.id) };
  if (!(await VideoDecoder.isConfigSupported(decCfg)).supported) throw new Error('Décodeur indisponible : ' + vt.codec);

  const durS = vt.duration / vt.timescale || (vs[vs.length - 1].cts / vt.timescale);
  const fps = Math.min(60, Math.max(1, Math.round(vs.length / Math.max(0.1, durS))));
  const encCfg = await pickEncoderConfig(outW, outH, fps);
  const start = trim.start, end = trim.end;
  const vShift = editShift(file, info, vt.id);
  const aShift = keepAudio ? editShift(file, info, at.id) : 0;
  const vTime = (s) => s.cts / s.timescale - vShift;
  const aTime = (s) => s.cts / s.timescale - aShift;

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target, fastStart: 'in-memory', firstTimestampBehavior: 'cross-track-offset',
    video: { codec: 'avc', width: outW, height: outH, frameRate: fps },
    ...(keepAudio ? { audio: { codec: 'aac', numberOfChannels: at.audio.channel_count, sampleRate: at.audio.sample_rate } } : {}),
  });

  // Son : recopié sans le réencoder, entre le début et la fin choisis.
  const audioQueue = keepAudio ? (samples.get(at.id) || []).filter((s) => {
    const t = aTime(s); return t >= start - 1e-3 && t < end;
  }) : [];
  const audioMeta = keepAudio ? { decoderConfig: { codec: at.codec, numberOfChannels: at.audio.channel_count, sampleRate: at.audio.sample_rate, description: audioDescription(file, at.id) } } : null;
  let ai = 0, firstAudio = true;
  const pushAudio = (untilUs) => {
    while (ai < audioQueue.length) {
      const s = audioQueue[ai];
      const ts = Math.max(0, Math.round((aTime(s) - start) * 1e6));
      if (untilUs != null && ts > untilUs) break;
      muxer.addAudioChunkRaw(s.data, 'key', ts, Math.round(s.duration / s.timescale * 1e6), firstAudio ? audioMeta : undefined);
      firstAudio = false; ai++;
    }
  };

  // Image : rotation d'origine, puis recadrage / rotation / miroir de l'éditeur, puis couleurs.
  const rot = trackRotation(vt);
  const rc = new OffscreenCanvas(srcW, srcH);
  const rctx = rc.getContext('2d');
  const oc = new OffscreenCanvas(outW, outH);
  const octx = oc.getContext('2d');
  const lk = makeLook(outW, outH, look);

  let encErr = null, decErr = null, done = 0, lastVideoTs = 0, kf = 0;
  const total = Math.max(1, Math.round((end - start) * fps));
  const encoder = new VideoEncoder({
    output: (chunk, meta) => { try { muxer.addVideoChunk(chunk, meta); lastVideoTs = chunk.timestamp; pushAudio(lastVideoTs); } catch (e) { encErr = e; } },
    error: (e) => { encErr = e; },
  });
  encoder.configure(encCfg);

  const handle = (frame) => {
    const t = frame.timestamp / 1e6;
    const fdur = frame.duration || Math.round(1e6 / fps);
    if (t < start - 1e-3 || t >= end || encErr) { frame.close(); return; }
    rctx.save();
    if (rot === 90) { rctx.translate(srcW, 0); rctx.rotate(Math.PI / 2); }
    else if (rot === 180) { rctx.translate(srcW, srcH); rctx.rotate(Math.PI); }
    else if (rot === 270) { rctx.translate(0, srcH); rctx.rotate(-Math.PI / 2); }
    const fw = rot === 90 || rot === 270 ? srcH : srcW, fh = rot === 90 || rot === 270 ? srcW : srcH;
    rctx.drawImage(frame, 0, 0, fw, fh);
    rctx.restore();
    frame.close();
    octx.clearRect(0, 0, outW, outH);
    draw(octx, rc, outW, outH);
    let src = oc;
    if (lk) { lk.run(oc); src = lk.canvas; }
    const ts = Math.round((t - start) * 1e6);
    const vf = new VideoFrame(src, { timestamp: ts, duration: fdur });
    encoder.encode(vf, { keyFrame: kf++ % (fps * 2) === 0 });
    vf.close();
    done++;
    progress(Math.min(0.99, done / total));
  };
  const decoder = new VideoDecoder({ output: handle, error: (e) => { decErr = e; } });
  decoder.configure(decCfg);

  // On commence à l'image clé juste avant le début choisi.
  let i0 = 0;
  for (let i = 0; i < vs.length; i++) { if (vs[i].is_sync && vTime(vs[i]) <= start + 1e-3) i0 = i; }
  for (let i = i0; i < vs.length; i++) {
    const s = vs[i];
    if (s.dts / s.timescale - vShift > end + 0.5) break;
    if (encErr || decErr) break;
    decoder.decode(new EncodedVideoChunk({ type: s.is_sync ? 'key' : 'delta', timestamp: Math.round(vTime(s) * 1e6), duration: Math.round(s.duration / s.timescale * 1e6), data: s.data }));
    // ne pas tout charger d'un coup (mémoire du téléphone)
    while ((decoder.decodeQueueSize > 6 || encoder.encodeQueueSize > 6) && !encErr && !decErr) await new Promise((r) => setTimeout(r, 2));
  }
  if (!decErr) await decoder.flush();
  if (!encErr) await encoder.flush();
  decoder.close(); encoder.close();
  if (decErr || encErr) throw decErr || encErr;
  if (!done) throw new Error('Aucune image');
  pushAudio(null);
  muxer.finalize();
  progress(1);
  return { blob: new Blob([target.buffer], { type: 'video/mp4' }), type: 'video/mp4', w: outW, h: outH, duration: end - start };
}
