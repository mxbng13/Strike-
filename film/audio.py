"""Bande-son entièrement synthétisée. usage: audio.py sortie.wav  (plans : 0 / 3.5 / 6.25 / 10.92 s)"""
import numpy as np, sys
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
sr = 48000; DUR = 14.0; n = int(sr * DUR); t = np.arange(n) / sr; R = np.random.default_rng(7)
A, B, IG, HIT = 3.5, 6.25, 6.25 + 60 / 24, 6.25 + 110 / 24
sm = lambda a, b: (lambda u: u * u * (3 - 2 * u))(np.clip((t - a) / (b - a), 0, 1))
def f(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=sr, output='sos'), x)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=sr, output='sos'), x)
    return x
def nz(): return R.standard_normal(n)
def pan(x, p): return np.stack([x * np.sqrt(.5 - p / 2), x * np.sqrt(.5 + p / 2)], 1)
def sweepbp(x, fc, q=.35):          # filtre variable (SVF) par blocs
    out = np.zeros(n); lo = b = 0.
    g = 2 * np.sin(np.pi * np.clip(fc, 20, 7000) / sr)
    X, G, O = x.tolist(), g.tolist(), [0.] * n
    for i in range(n):
        lo += G[i] * b; hi = X[i] - lo - q * b; b += G[i] * hi; O[i] = b
    return np.array(O)
mix = np.zeros((n, 2)); wet = np.zeros((n, 2))
# vent stéréo, étouffé dans le casque pendant le plan 2
for p, s in ((-.7, 0.), (.7, 2.)):
    g = .5 + .3 * np.sin(1.1 * t + s) + .25 * np.sin(2.7 * t + 2 * s)
    w = sweepbp(nz(), 420 + 330 * g + 60 * np.sin(5 * t + s)) * .05 + f(nz(), 1800, 6500) * .010 * g
    inside = sm(A - .02, A + .03) * (1 - sm(B - .02, B + .03))
    w = w * (1 - inside) + f(w, None, 260) * 1.1 * inside
    mix += pan(w * sm(0, .8) * (1 - sm(HIT, HIT + .15)), p)
# pas dans le sable
for k in range(5):
    t0 = .45 + k * .58; e = np.exp(-np.maximum(t - t0, 0) * 22) * sm(t0, t0 + .03) * (t < A); mix += pan(f(nz() * e, 500, 4200) * .05, .1 * (-1)**k)
# respiration dans le casque
for t0, d, c, a in ((A + .1, .95, 900, .10), (A + 1.25, 1.15, 560, .12)):
    e = np.sin(np.pi * np.clip((t - t0) / d, 0, 1))**1.6; x = nz() * e
    mix += pan(f(x, c * .6, c * 2.4) * a * 1.2 + f(x, 2200, 5200) * a * .15, 0)
# battement de cœur
for t0 in (A + .5, A + 1.4, A + 2.2, B + .7, B + 1.4, B + 2.0):
    for d, a in ((0, 1), (.2, .7)):
        u = np.maximum(t - t0 - d, 0); mix += pan(np.sin(2 * np.pi * (46 * u + 1.2 * (1 - np.exp(-u * 40)))) * np.exp(-u * 15) * (u > 0) * .30 * a, 0)
# nappe : ré mineur, scies désaccordées très filtrées
def pad(fr, a0, a1, r0, r1, cut):
    o = np.zeros((n, 2))
    for k in range(7):
        d = 2**((k - 3) * 6 / 1200); ph = (fr * d * t + R.random()) % 1; o += pan(2 * ph - 1, (k - 3) / 3.5)
    return np.stack([f(o[:, c], 30, cut, 3) for c in (0, 1)], 1) * (sm(a0, a1) * (1 - sm(r0, r1)))[:, None]
for fr, a, c in ((36.71, .075, 260), (73.42, .05, 420), (110., .032, 700), (174.61, .020, 1000)): wet += pad(fr, 0, 3., HIT, HIT + .1, c) * a
for fr, a in ((146.83, .035), (220., .03), (293.66, .028), (349.23, .022), (440., .014)): wet += pad(fr, B + .2, IG, HIT, HIT + .1, 2400) * a
# réveil : tonalité cristalline qui monte dans la visière
for i, fr in enumerate((587.33, 880, 1174.66, 1760)):
    e = sm(A + 1.1 + .13 * i, A + 2.2) * (1 - sm(B, B + .6)); wet += pan(np.sin(2 * np.pi * fr * t + 1.5 * np.sin(2 * np.pi * 3.1 * t + i)) * e * .012, (-1)**i * .6)
# cuivres (braam)
def braam(t0, amp, d=2.2, base=36.71):
    u = np.maximum(t - t0, 0); on = (t >= t0); e = (1 - np.exp(-u * 28)) * np.exp(-u / d * 2.2) * on; o = np.zeros((n, 2))
    for m, a in ((1, 1), (2, .9), (3, .5), (4, .5), (6, .2)):
        for k in range(4):
            ph = (base * m * 2**((k - 1.5) * 9 / 1200) * t + R.random()) % 1; o += pan((2 * ph - 1) * a, (k - 1.5) / 2)
    o = np.tanh(o * .5); lo_ = np.stack([f(o[:, c], 28, 420) for c in (0, 1)], 1); hi_ = np.stack([f(o[:, c], 200, 2300) for c in (0, 1)], 1)
    return (lo_ + hi_ * np.exp(-u * 2.4)[:, None] * .8) * e[:, None] * amp
def boom(t0, amp, f0=95, f1=30, d=1.3):
    u = np.maximum(t - t0, 0); on = t >= t0; ph = 2 * np.pi * (f1 * u + (f0 - f1) / 9 * (1 - np.exp(-9 * u)))
    x = np.tanh(1.8 * np.sin(ph)) * np.exp(-u / d * 2) + f(nz() * np.exp(-u * 9) * on, 60, 2600) * .5; return pan(x * on * amp, 0)
x = braam(B + .02, .42, 2.6) + braam(IG - .02, .60, 3., 36.71) + braam(IG - .02, .25, 3., 43.65); mix += x * .7; wet += x * .5
b_ = boom(B, .42) + boom(IG, .75, 120, 27, 1.8); mix += b_; wet += b_ * .25
# rotation mécanique de l'anneau
sp = np.cumsum(5 + 26 * sm(B + .5, IG + .6)) / sr
clk = np.maximum(np.sin(2 * np.pi * sp), 0)**24; mc = f(nz() * clk, 140, 1100) * .16 * sm(B, B + .5) * (1 - sm(IG + .3, IG + 1.4)); mix += pan(mc, 0); wet += pan(mc, 0) * .6
grd = sweepbp(nz(), 90 + 260 * sm(B, IG + 1)) * .05 * sm(B, IG) * (1 - sm(HIT, HIT + .05)); mix += pan(grd, 0)
# montées
def riser(t0, t1, a, lo=200, hi=6500):
    u = np.clip((t - t0) / (t1 - t0), 0, 1); return pan(sweepbp(nz(), lo * (hi / lo)**u, .5) * u**2.6 * a * (t < t1), 0)
mix += riser(B + .9, IG, .10) + riser(IG + .4, HIT, .22, 120, 5000)
rum = f(nz(), 24, 110, 3) * .9 * sm(IG + .2, HIT)**2 * (t < HIT); mix += pan(rum, 0)
# aspiration juste avant l'impact, puis impact + titre
mix *= (1 - .85 * sm(HIT - .16, HIT - .04) * (t < HIT))[:, None]
b_ = boom(HIT, 1.0, 140, 24, 2.6); br = braam(HIT, .40, 3.4, 36.71); mix += b_ + br * .6; wet += b_ * .5 + br * .6
for i, fr in enumerate((293.66, 440, 587.33, 880, 1318.5)):
    u = np.maximum(t - HIT - .25 - .07 * i, 0); wet += pan(np.sin(2 * np.pi * fr * u) * np.exp(-u * 1.1) * (1 - np.exp(-u * 30)) * .035, (i - 2) / 2.5)
# réverbération de cathédrale
m = int(sr * 3.6); tr = np.arange(m) / sr
ir = np.stack([f(R.standard_normal(m) * np.exp(-tr * 1.9), 90, 5200) for _ in (0, 1)], 1); ir /= np.sqrt((ir**2).sum(0))
rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[:n] for c in (0, 1)], 1)
o = mix + wet * .8 + rev * .75
o *= (1 - sm(DUR - 1.3, DUR - .05))[:, None]; o = np.tanh(o * 1.15) ; o *= .93 / np.abs(o).max()
wavfile.write(sys.argv[1], sr, (o * 32767).astype('i2'))
for a in np.arange(0, DUR, 1): print(a, round(20 * np.log10(np.sqrt((o[int(a * sr):int((a + 1) * sr)]**2).mean()) + 1e-6), 1), end=' | ')
