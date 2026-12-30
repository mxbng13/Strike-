// Sons synthétisés (Web Audio), sans fichier.
let ctx, sortie, souffle, moteur;
export function demarrer() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC(); sortie = ctx.createGain(); sortie.gain.value = 0.7; sortie.connect(ctx.destination);
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  souffle = b;
  boucle(180, 0.035);          // ventilation
  moteur = boucle(95, 0);      // machinerie de l'ascenseur
}
function boucle(freq, vol) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = souffle; s.loop = true; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(sortie); s.start(); return g;
}
function bruit(type, freq, vol, duree, attaque = 0.005) {
  if (!ctx) return;
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = souffle; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attaque); g.gain.exponentialRampToValueAtTime(0.0005, t + duree);
  s.connect(f).connect(g).connect(sortie); s.start(t, Math.random()); s.stop(t + duree);
}
function note(freq, vol, duree, retard = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + retard, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0003, t + duree);
  o.connect(g).connect(sortie); o.start(t); o.stop(t + duree);
}
export const pas = (dur) => dur ? bruit('bandpass', 900, 0.35, 0.09) : bruit('lowpass', 260, 0.55, 0.14, 0.012);
export const clic = () => bruit('highpass', 2200, 0.25, 0.04);
export const poignee = () => { bruit('bandpass', 1500, 0.5, 0.07); setTimeout(() => bruit('bandpass', 1100, 0.5, 0.09), 110); };
export const sonnette = () => { for (const [f, v] of [[1318, 0.2], [2637, 0.07], [3951, 0.03]]) note(f, v, 1.8); for (const [f, v] of [[1046, 0.2], [2093, 0.07]]) note(f, v, 2.2, 0.38); };
export const portes = () => bruit('bandpass', 420, 0.32, 1.3, 0.25);
export const porte = () => bruit('lowpass', 480, 0.4, 0.5, 0.12);
export const machinerie = (on) => { if (ctx) moteur.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.35); };
export const touche = (i) => note([262, 330, 392, 523, 587, 659, 784, 880, 1046][i], 0.18, 0.45);
export const reussite = () => [523, 659, 784, 1046].forEach((f, i) => note(f, 0.14, 0.7, i * 0.11));
export const rate = () => { note(150, 0.25, 0.3); note(142, 0.2, 0.35, 0.05); };
export const cle = () => { for (let i = 0; i < 4; i++) note(2400 + i * 530, 0.07, 0.35, i * 0.07); };
