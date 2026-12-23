"""Bande-son : voix off + musique médiévale originale (synthétisée ici) + effets.
Usage : son.py <dossier voix> <timing.json> <sortie.wav>   (la voix est déjà montée dans voix.wav, 48 kHz)"""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
D, TJ, OUT = sys.argv[1:]
SR = 48000; T = json.load(open(TJ)); L = T['lines']; N = int(T['end'] * SR); rng = np.random.default_rng(3)
f = lambda n: 440 * 2 ** ((n - 69) / 12)
def add(b, s, t, g=1.0):
    i = int(t * SR)
    if i < 0 or i >= len(b): return
    e = min(len(b), i + len(s)); b[i:e] += s[:e - i] * g
def filt(s, lo=None, hi=None):
    if lo: s = sosfilt(butter(2, lo, 'high', fs=SR, output='sos'), s)
    if hi: s = sosfilt(butter(2, hi, 'low', fs=SR, output='sos'), s)
    return s
def lute(n, d=1.8):                       # corde pincée (Karplus-Strong)
    p = int(SR / f(n)); ex = np.zeros(int(d * SR)); ex[:p] = filt(rng.uniform(-1, 1, p), hi=4200)
    a = np.zeros(p + 2); a[0] = 1; a[p] = a[p + 1] = -.4975
    s = lfilter([1], a, ex); return s / (np.abs(s).max() + 1e-9) * np.minimum(1, np.linspace(8, 0, len(s)))
def flute(n, d):
    t = np.arange(int(d * SR)) / SR; vib = 1 + .004 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t * 3); ph = 2 * np.pi * np.cumsum(f(n) * vib) / SR
    s = np.sin(ph) + .28 * np.sin(2 * ph) + .1 * np.sin(3 * ph) + .02 * filt(rng.normal(size=len(t)), 1500, 6000)
    return s * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .09)
def brass(n, d):
    t = np.arange(int(d * SR)) / SR; s = sum(np.sin(2 * np.pi * f(n) * k * (1 + dt) * t) / k ** 1.25 for k in range(1, 9) for dt in (0, .003)); return filt(s, hi=2600) * np.minimum(1, t / .04) * np.minimum(1, (d - t) / .12) * .5
def pad(ns, d):
    t = np.arange(int(d * SR)) / SR; s = sum(np.sin(2 * np.pi * f(n) * (1 + q) * t + k) / k ** 1.7 for n in ns for k in (1, 2, 3) for q in (-.002, .002)); return s * np.minimum(1, t / .5) * np.minimum(1, (d - t) / .6) / len(ns)
def drum(fr=62, d=.5):
    t = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * (fr * t + 3 * (1 - np.exp(-t * 26)))) * np.exp(-t * 8) + .15 * filt(rng.normal(size=len(t)), 200, 2500) * np.exp(-t * 60)
def tamb():
    t = np.arange(int(.13 * SR)) / SR; return filt(rng.normal(size=len(t)), 6500) * np.exp(-t * 38)
def whoosh(d=.7):
    t = np.linspace(0, 1, int(d * SR)); return filt(rng.normal(size=len(t)), 350, 3200) * np.sin(np.pi * t) ** 3
def boom():
    t = np.arange(int(1.3 * SR)) / SR; return np.sin(2 * np.pi * (45 * t + 2 * (1 - np.exp(-t * 14)))) * np.exp(-t * 4) + .5 * filt(rng.normal(size=len(t)), 60, 900) * np.exp(-t * 6) + .1 * filt(rng.normal(size=len(t)), 3000) * np.exp(-((t - .4) * 5) ** 2)
def bell(n, d=1.6):
    t = np.arange(int(d * SR)) / SR; return sum(np.sin(2 * np.pi * f(n) * r * t) * a * np.exp(-t * k) for r, a, k in ((1, 1, 3), (2.01, .5, 5), (3.02, .3, 7), (5.4, .12, 11)))

m = np.zeros(N + SR * 3); BPM = 112; b = 60 / BPM
sad, call, like, name = L[3]['s'] - .3, L[4]['s'] - .1, L[5]['s'] - .1, L[6]['s'] - .1
CH = [(50, (62, 65, 69)), (48, (60, 64, 67)), (46, (58, 62, 65)), (45, (57, 61, 64))]          # ré m, do, si b, la
CH2 = [(50, (62, 66, 69)), (55, (62, 67, 71)), (45, (61, 64, 69)), (50, (62, 66, 74))]        # ré majeur, final
MEL = [74, 0, 72, 74, 77, 0, 76, 0, 72, 0, 74, 76, 72, 0, 0, 67, 70, 0, 69, 70, 74, 0, 72, 0, 69, 0, 73, 76, 69, 0, 0, 0]
def section(t0, t1, ch, full, mel=None, g=1):
    k = 0
    while t0 + k * b / 2 < t1 - .1:
        t = t0 + k * b / 2; bass, tri = ch[(k // 8) % 4]; e = k % 8
        if e in (0, 4): add(m, lute(bass, 2.4), t, .5 * g)
        add(m, lute([tri[0], tri[2], tri[1] + 12, tri[2], tri[0] + 12, tri[2], tri[1] + 12, tri[2]][e] , 1.3), t + rng.uniform(0, .008), .3 * g)
        if e == 0: add(m, pad(tri, b * 4.3), t, .05 * g)
        if full:
            if e in (0, 3, 4): add(m, drum(), t, .55 if e != 3 else .3)
            add(m, tamb(), t, .1 if e % 2 else .05)
        if mel is not None and mel[k % 32]:
            q = 1
            while q < 4 and k + q < 1e9 and not mel[(k + q) % 32]: q += 1
            add(m, flute(mel[k % 32], q * b / 2 * .97), t, .085 * g)
        k += 1
section(0, sad, CH, True, MEL)
add(m, pad((50, 57, 62, 65), call - sad + .6), sad, .17); [add(m, bell(n), sad + .2 + i * .62, .05) for i, n in enumerate((81, 77, 74, 69, 65)) if sad + .2 + i * .62 < call]
section(call, like, CH, False, None, .75); [add(m, drum(50, .7), call + i * b * 2, .4) for i in range(int((like - call) / b / 2) + 1)]
M2 = [78, 0, 78, 79, 81, 0, 78, 0, 79, 0, 78, 79, 83, 0, 81, 0, 76, 0, 78, 79, 81, 0, 76, 0, 78, 0, 76, 74, 74, 0, 0, 0]
section(like, T['end'] - 1.5, CH2, True, M2)
for i, (n, d) in enumerate(((69, .25), (69, .25), (74, .9))): add(m, brass(n, d) + brass(n - 5, d) * .7, like - .02 + (0, .25, .5)[i], .11)
for n in (62, 66, 69, 74): add(m, brass(n, 1.6), T['end'] - 1.55, .06); add(m, lute(n, 2), T['end'] - 1.55, .3)
add(m, boom(), T['end'] - 1.55, .4)
ir = rng.normal(size=int(1.3 * SR)) * np.exp(-np.arange(int(1.3 * SR)) / SR * 5); wet = fftconvolve(m, filt(ir, 250, 5000))[:len(m)]; m = m + wet / (np.abs(wet).max() + 1e-9) * np.abs(m).max() * .28
fx = np.zeros(N + SR * 3)
for t in T['cuts']: add(fx, whoosh(), t - .33, .32)
add(fx, whoosh(2.4), .2, .4); add(fx, boom(), sad + .1, .5)
q = np.arange(int(.03 * SR)) / SR; key = filt(rng.normal(size=len(q)), 1500, 7000) * np.exp(-q * 220)
for i in range(22): add(fx, key, T['type'][0] + (T['type'][1] - T['type'][0]) * i / 22 + rng.uniform(-.01, .01), .3)
add(fx, bell(88, .9) + bell(93, .9), T['type'][1] + .15, .09)
for i in range(12): add(fx, boom(), like + .25 + i * .62 + .02, .2)
v, _ = sf.read(D + '/voix.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]
env = lfilter([1 - np.exp(-1 / (.12 * SR))], [1, -np.exp(-1 / (.12 * SR))], np.abs(v)); duck = 1 - .62 * np.clip(env / .03, 0, 1); duck = lfilter([.0006], [1, -.9994], duck, zi=[duck[0] * .9994])[0]
m = m[:N] / np.abs(m).max() * .5 * duck; mix = v * .95 + m * .62 + fx[:N] * .42 * (.45 + .55 * duck)
mix[-int(.35 * SR):] *= np.linspace(1, 0, int(.35 * SR)); mix = np.tanh(mix * 1.15) / 1.15
print('voix/musique (dB) pendant la parole : %.1f' % (20 * np.log10(np.sqrt(np.mean(v[env > .03] ** 2)) / np.sqrt(np.mean((mix - v * .95)[env > .03] ** 2)))))
sf.write(OUT, mix / max(1, np.abs(mix).max() / .95), SR)
