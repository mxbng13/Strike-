"""Bande-son de l'épisode 1. usage: audio_ep1.py dossier_voix sortie.wav   (voix : voix.py, Piper fr_FR-siwis)"""
import numpy as np, sys
from numba import njit
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
from scipy.io import wavfile
sr = 48000; DUR = 60.; n = int(sr * DUR); t = np.arange(n) / sr; R = np.random.default_rng(17)
D, A, E, F, B, G, C, H, T = 6, 14, 17.5, 23.5, 30.5, 33.25, 39.75, 44.417, 54.417; IG, HIT = C + 2.5, C + 110 / 24
sm = lambda a, b: (lambda u: u * u * (3 - 2 * u))(np.clip((t - a) / (b - a), 0, 1))
win = lambda a, b, i=.05, o=.05: sm(a - i / 2, a + i / 2) * (1 - sm(b - o / 2, b + o / 2))
def f(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=sr, output='sos'), x)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=sr, output='sos'), x)
    return x
nz = lambda: R.standard_normal(n)
pan = lambda x, p: np.stack([x * np.sqrt(.5 - p / 2), x * np.sqrt(.5 + p / 2)], 1)
@njit
def svf(x, g, q):
    o = np.zeros(len(x)); lo = b = 0.
    for i in range(len(x)): lo += g[i] * b; b += g[i] * (x[i] - lo - q * b); o[i] = b
    return o
sweep = lambda x, fc, q=.35: svf(x, 2 * np.sin(np.pi * np.clip(fc, 20, 7000) / sr) * np.ones(n), q)
mix, wet = np.zeros((n, 2)), np.zeros((n, 2))
def tone(fr, t0, d, a, p=0, att=30, fm=0.):
    u = np.maximum(t - t0, 0); return pan(np.sin(2 * np.pi * fr * u + fm * np.sin(2 * np.pi * fr * 2.01 * u) * np.exp(-u * 4)) * np.exp(-u / d) * (1 - np.exp(-u * att)) * a, p)
def pad(fr, a0, a1, r0, r1, cut, a):
    o = np.zeros((n, 2))
    for k in range(7): o += pan(2 * ((fr * 2**((k - 3) * 6 / 1200) * t + R.random()) % 1) - 1, (k - 3) / 3.5)
    return np.stack([f(o[:, c], 30, cut, 3) for c in (0, 1)], 1) * (sm(a0, a1) * (1 - sm(r0, r1)))[:, None] * a
def boom(t0, amp, f0=95, f1=30, d=1.3):
    u = np.maximum(t - t0, 0); on = t >= t0; ph = 2 * np.pi * (f1 * u + (f0 - f1) / 9 * (1 - np.exp(-9 * u)))
    return pan((np.tanh(1.8 * np.sin(ph)) * np.exp(-u / d * 2) + f(nz() * np.exp(-u * 9) * on, 60, 2600) * .5) * on * amp, 0)
def braam(t0, amp, d=2.2, base=36.71):
    u = np.maximum(t - t0, 0); on = t >= t0; e = (1 - np.exp(-u * 28)) * np.exp(-u / d * 2.2) * on; o = np.zeros((n, 2))
    for m, a in ((1, 1), (2, .9), (3, .5), (4, .5), (6, .2)):
        for k in range(4): o += pan((2 * ((base * m * 2**((k - 1.5) * 9 / 1200) * t + R.random()) % 1) - 1) * a, (k - 1.5) / 2)
    o = np.tanh(o * .5); return np.stack([f(o[:, c], 28, 420) + f(o[:, c], 200, 2300) * np.exp(-u * 2.4) * .8 for c in (0, 1)], 1) * e[:, None] * amp
def riser(t0, t1, a, lo=200, hi=6500):
    u = np.clip((t - t0) / (t1 - t0), 0, 1); return pan(sweep(nz(), lo * (hi / lo)**u, .5) * u**2.6 * a * (t < t1), 0)
def heart(t0, a=.28):
    for d, k in ((0, 1), (.2, .7)):
        u = np.maximum(t - t0 - d, 0); mix[:] += pan(np.sin(2 * np.pi * (46 * u + 1.2 * (1 - np.exp(-u * 40)))) * np.exp(-u * 15) * (u > 0) * a * k, 0)
# ambiances
wl = .85 * win(D, A) + 1.1 * win(A, E) + .55 * win(E, F) + .5 * win(F, B) + .5 * win(G, C, .05, .05) + .8 * win(C, HIT) + .30 * win(H, T, 1.5, .1); ins = win(B, G)
for p, s in ((-.7, 0.), (.7, 2.)):
    g = .5 + .3 * np.sin(1.1 * t + s) + .25 * np.sin(2.7 * t + 2 * s); w = sweep(nz(), 420 + 330 * g + 60 * np.sin(5 * t + s)) * .05 + f(nz(), 1800, 6500) * .010 * g
    mix += pan(w * wl + f(w, None, 260) * 1.2 * ins, p)
mix += pan(f(nz(), 25, 70, 3) * .5 * win(0, D, 2., .1), 0)                          # espace : infra-grave
creak = sweep(nz(), 210 + 90 * np.sin(1.7 * t) + 50 * np.sin(4.1 * t), .06) * np.clip(np.sin(1.35 * t + .7), 0, 1)**6 * win(D + 1, A - .3, 1, .5); wet += pan(creak * .035, .4)   # épave qui gémit
def steps(ts, a, p=0):
    for i, t0 in enumerate(ts): mix[:] += pan(f(nz() * np.exp(-np.maximum(t - t0, 0) * 22) * sm(t0, t0 + .03), 400, 3800) * a, p + .1 * (-1)**i)
steps(np.arange(D + .5, A - .2, .655), .045, -.3); steps(np.arange(A + .4, E - .1, .58), .045)
for i, t0 in enumerate(np.arange(E + .4, F - .3, .97)): steps([t0], .025 + .012 * i, -.35)
for i, t0 in enumerate(np.arange(H + 1.8, T - .5, 1.07)): steps([t0], .018 + .008 * i, .1)
# respiration dans le casque
for t0, d, c, a in ((F + 3.6, .9, 900, .05), (F + 5., 1.1, 560, .06), (B + .1, .95, 900, .11), (B + 1.25, 1.15, 560, .13), (H + .5, 1., 850, .10), (H + 5., .9, 950, .10), (H + 6.05, .75, 600, .10)):
    x = nz() * np.sin(np.pi * np.clip((t - t0) / d, 0, 1))**1.6; mix += pan(f(x, c * .6, c * 2.4) * a * 1.2 + f(x, 2200, 5200) * a * .15, 0)
for x in (B + .5, B + 1.4, B + 2.2, G + 1, G + 2.4, G + 3.7, G + 4.8, C + .7, C + 1.4, C + 2., H + 2., H + 3.6, H + 5., H + 6.2, H + 7.2, H + 8.): heart(x)
# musique : ré mineur ; motif de Naïa (ré-la-fa-mi) à la cloche
for fr, a, c in ((36.71, .06, 240), (73.42, .042, 400), (110., .028, 650)): wet += pad(fr, 0, 4, HIT, HIT + .1, c, a) + pad(fr, H + .5, H + 5, T, T + .08, c, a * 1.1)
for fr, a in ((146.83, .022), (174.61, .020), (220., .018)): wet += pad(fr, D - 1, D + 3, F, F + 3, 1100, a)
for fr, a in ((116.54, .026), (174.61, .022), (233.08, .018), (293.66, .013)): wet += pad(fr, F, F + 2.5, G - .3, G + 1.2, 1500, a)
for fr, a in ((146.83, .035), (220., .03), (293.66, .028), (349.23, .022), (440., .014)): wet += pad(fr, G + .3, IG, HIT, HIT + .1, 2400, a)
for fr, a in ((155.56, .020), (233.08, .018), (311.13, .015), (466.16, .008)): wet += pad(fr, H + 2.5, H + 7.2, T, T + .06, 1900, a * 1.5)
mot = (587.33, 880., 698.46, 659.25)
for t0, g, dt in ((1.0, .030, .75), (A + .1, .026, .62), (F + .3, .030, .7), (T + .5, .040, .55)):
    for i, fr in enumerate(mot): wet += tone(fr, t0 + i * dt, 1.3, g, (-1)**i * .4, 60, .6) + tone(fr / 2, t0 + i * dt, 1.6, g * .5, 0)
# signal bleu, puis pulsations de la Relique (synchrones de l'image)
sig = lambda t0, a: tone(1174.66, t0, .22, a, .3, 200, .3) + tone(1760, t0 + .11, .3, a * .7, .3, 200) + tone(98, t0, .3, a * 2.2, 0, 60)
wet += sig(84 / 24, .05) + sig(118 / 24, .05); mix += boom(84 / 24, .16, 70, 32, 1.)
for k in range(3): wet += sig(E + (13.9 + 34 * k) / 24, .04)
hum = sum(np.sin(2 * np.pi * fr * t + .8 * np.sin(2 * np.pi * 5.1 * t + i)) for i, fr in enumerate((146.83, 220.3, 293.2, 441))) * .012 * win(E + 4, B, 1.5, .3) * (1 + .3 * np.sin(2 * np.pi * 1.6 * t)); wet += pan(hum, .3)
for i, fr in enumerate((587.33, 880, 1174.66, 1760)): wet += pan(np.sin(2 * np.pi * fr * t + 1.5 * np.sin(2 * np.pi * 3.1 * t + i)) * win(B + 1.3 + .13 * i, G, .9, .5) * .012, (-1)**i * .6)
# anneau : mécanique, montées, déflagration
sp = np.cumsum(3 + 9 * sm(G + .4, G + 4) + 20 * sm(C + .5, IG + .6)) / sr
mc = f(nz() * np.maximum(np.sin(2 * np.pi * sp), 0)**24, 120, 1100) * .15 * win(G + .3, IG + .9, .6, 1.2); mix += pan(mc, 0); wet += pan(mc, 0) * .6
mix += pan(sweep(nz(), 80 + 280 * sm(G, IG + 1)) * .05 * win(G + .3, HIT, 1., .05), 0)
mix += riser(E + 4.2, F, .05) + riser(B + .8, G, .08) + riser(C + .9, IG, .10) + riser(IG + .4, HIT, .22, 120, 5000) + riser(H + 7.2, T, .10, 90, 3000)
mix += pan(f(nz(), 24, 110, 3) * .9 * sm(IG + .2, HIT)**2 * (t < HIT), 0)
for x, a, d, bs in ((D, .16, 2.4, 36.71), (G, .34, 2.8, 36.71), (C + .02, .30, 2.4, 34.65), (IG, .58, 3., 36.71), (IG, .24, 3., 43.65), (HIT, .32, 3.2, 36.71), (T, .42, 3.6, 36.71), (T, .16, 3.6, 43.65)): z = braam(x, a, d, bs); mix += z * .65; wet += z * .5
for x, a, f0, f1, d in ((D, .26, 80, 30, 1.2), (G, .4, 95, 30, 1.4), (C, .3, 95, 30, 1.3), (IG, .75, 120, 27, 1.8), (HIT, .95, 140, 24, 2.4), (T, .85, 130, 25, 2.4)): z = boom(x, a, f0, f1, d); mix += z; wet += z * .3
mix *= (1 - .85 * ((sm(HIT - .16, HIT - .04) * (t < HIT)) + sm(T - .22, T - .05) * (t < T)))[:, None]
m = int(sr * 3.6); tr = np.arange(m) / sr; ir = np.stack([f(R.standard_normal(m) * np.exp(-tr * 1.9), 90, 5200) for _ in (0, 1)], 1); ir /= np.sqrt((ir**2).sum(0))
conv = lambda x: np.stack([fftconvolve(x[:, c], ir[:, c])[:n] for c in (0, 1)], 1)
o = mix + wet * .8 + conv(wet) * .75
# voix de Naïa
vo = np.zeros(n)
for i, t0 in enumerate((1.0, D + 1.7, A + .25, E + 1.6, F + 1.9, G + 2.0, H + 1.9, H + 7.35)):
    r, x = wavfile.read(f'{sys.argv[1]}/v{i}.wav'); x = resample_poly(x / 32768., 320, 147); x = x / np.sqrt((x[np.abs(x) > .02]**2).mean()) * .135; k = int(t0 * sr); vo[k:k + len(x)] += x
    print(f'voix {i}: {t0:.2f}-{t0 + len(x) / sr:.2f}')
vo = f(vo, 85); vo = vo + f(vo, None, 220) * .35 + f(vo, 3200, 9000) * .30; vo = np.tanh(vo * 1.6) / 1.6 * 1.55
env = np.sqrt(np.maximum(f(vo**2, None, 3.), 0)); duck = 1 - .62 * np.clip(env / .06, 0, 1)
v2 = pan(vo, 0) * 1.414; o = np.tanh(o * 1.05) * duck[:, None] * .80 + v2 * .80 + conv(v2 * .12)
o *= (sm(0, .6) * (1 - sm(DUR - 1.8, DUR - .05)))[:, None]; pk = np.abs(o).max(); o = np.tanh(o / max(pk, 1) * 1.25); o *= .93 / np.abs(o).max()
wavfile.write(sys.argv[2], sr, (o * 32767).astype('i2')); wavfile.write(sys.argv[2][:-4] + '_voix.wav', sr, (vo * 32767 * .6).clip(-32767, 32767).astype('i2'))
print([round(20 * np.log10(np.sqrt((o[k * sr:(k + 2) * sr]**2).mean()) + 1e-6)) for k in range(0, 60, 2)])
