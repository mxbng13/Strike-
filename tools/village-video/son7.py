"""Bande-son de l'épisode 7 (film d'orage). Usage : son7.py <dossier voix> <timing.json> <sortie.wav>"""
import instruments, re
from instruments import *
m = instruments.m
def w(l, r, k=0): return [x['s'] for x in T['words'] if x['l'] == l and re.search(r, x['w'], re.I)][k]
# mêmes repères que film7.js
arm = L[1]['s'] - .45; seul = w(1, "n'est") - .45; drag = L[1]['e'] + .3; roar = drag + 1.15; fly = L[2]['s'] - .4; murs = w(2, 'murs') - .35; sold = w(2, 'soldats') - .35; cent = L[3]['s'] - .4; n67 = w(3, 'soixante') - .05
vide = L[4]['s'] - .4; n33 = w(4, 'trente'); vous = w(4, 'vous'); abo = L[5]['s'] - .45; like = w(5, 'likez') - .05; tap = like - .25; tard = w(5, 'avant') - .3; feu = L[5]['e'] + .35; noir = feu + 1.0; end = T['end']
r = np.random.default_rng(7); fx = np.zeros(N + SR * 3); q = np.arange(N) / SR
tt = lambda d: np.arange(int(d * SR)) / SR
def env(t, a, d, z): return np.clip(t / a, 0, 1) * np.clip((d - t) / z, 0, 1)
def cordes(ns, d, g0=0, g1=1, trem=0):         # ensemble de cordes : dents de scie désaccordées, filtrées
    t = tt(d); s = sum(2 * ((f(n) * 2 ** (c / 1200) * t + r.random()) % 1) - 1 for n in ns for c in (-9, -3, 4, 10)); s = filt(s, 60, 1500) / (len(ns) * 2)
    g = g0 + (g1 - g0) * (t / d) ** 1.5; return s * g * env(t, .06, d, min(.4, d / 2)) * (1 - trem * (.5 + .5 * np.sin(2 * np.pi * 11 * t)))
def basson(n, d, g0=1, g1=1):                  # nappe grave
    t = tt(d); return sum(np.sin(2 * np.pi * f(n) * k * (1 + z) * t) / k ** 1.3 for k in range(1, 7) for z in (-.003, .003)) * (g0 + (g1 - g0) * t / d) * env(t, .3, d, .4) * .3
def cor(n, d):                                 # cuivres graves qui grondent
    t = tt(d); s = sum(np.sin(2 * np.pi * f(n) * k * t * (1 + z)) / k ** .8 for k in range(1, 14) for z in (-.004, 0, .005)); s = np.tanh(s * .5); return filt(s, 40, 1900) * env(t, .05, d, d * .5)
def tonnerre(d=3.2, near=1):
    t = tt(d); n = r.normal(size=len(t)); g = np.exp(-t * 1.3) * (.6 + .4 * np.interp(t, np.linspace(0, d, 26), r.random(26))); s = filt(n, 28, 190) * 3.2 * g; return s + near * filt(n, 500, 6000) * np.exp(-t * 16) * .9
def rugir(d=2.4, h=1.0):                       # rugissement : grondement rauque, plusieurs gorges, formants qui s'ouvrent
    t = tt(d); u = t / d; f0 = h * np.interp(u, [0, .12, .45, 1], [58, 96, 82, 44]) * (1 + .05 * np.sin(2 * np.pi * 7 * t)); s = np.zeros(len(t)); n = r.normal(size=len(t))
    for k, a in ((1, 1), (1.49, .6), (2.03, .5), (.5, .8)): p = np.cumsum(f0 * k * (1 + .02 * np.interp(t, np.linspace(0, d, 90), r.normal(size=90)))) / SR; s += a * (2 * (p % 1) - 1)
    s = s * (.62 + .38 * np.sin(2 * np.pi * np.cumsum(f0 * .27) / SR)) + n * .55; a = filt(s, 45, 420) * 1.3 + filt(s, 480, 1250) * np.interp(u, [0, .2, .6, 1], [.1, 1, .8, .1]) + filt(s, 1700, 3400) * np.interp(u, [0, .2, .5, 1], [0, .35, .25, 0]); return np.tanh(a * 1.1) * np.clip(t / .09, 0, 1) * np.clip((d - t) / (d * .5), 0, 1)
def aile(): t = tt(.55); return filt(r.normal(size=len(t)), 50, 420) * np.sin(np.pi * np.clip(t / .55, 0, 1)) ** 2 * 2
def souffle(d):                                # jet de feu
    t = tt(d); n = r.normal(size=len(t)); return (filt(n, 60, 600) * 1.6 + filt(n, 900, 3800) * .3) * env(t, .12, d, .4) * (.8 + .2 * np.interp(t, np.linspace(0, d, int(d * 24)), r.random(int(d * 24))))
def coeur(): t = tt(.5); a = np.sin(2 * np.pi * (48 * t + 1.6 * (1 - np.exp(-t * 30)))) * np.exp(-t * 14); a[int(.2 * SR):] += .7 * a[:len(a) - int(.2 * SR)]; return a
def braam(n=26, d=2.6): t = tt(d); return (cor(n, d) + cor(n + 12, d) * .7 + cor(n + 19, d) * .35) * np.exp(-t * .9)
def lame(seed):
    z = np.random.default_rng(seed); t = tt(.4); h = z.uniform(.7, 1.45); return sum(np.sin(2 * np.pi * p * h * t + z.uniform(0, 6)) * np.exp(-t * z.uniform(22, 48)) for p in (2130, 3170, 4390, 5630, 7010)) * .22 + filt(z.normal(size=len(t)), 2500, 9000) * np.exp(-t * 60) * .8
def montee(d): t = tt(d); return (filt(r.normal(size=len(t)), 300, 2400) * .5 + np.sin(2 * np.pi * np.cumsum(90 + 330 * (t / d) ** 2) / SR) * .35) * (t / d) ** 2.4
# ---- musique ----
add(m, basson(26, arm + .4, .4, 1), .3, .55); add(m, cordes((62,), arm - .4, .15, .5), .8, .22)          # une seule note, fragile
for i, n in enumerate((69, 65, 62, 64)): add(m, lute(n, 1.8), .9 + i * .85, .15)
t = arm                                                                                                    # marche ennemie
while t < drag - .9: add(m, drum(44, .8), t, .85); add(m, drum(58, .3), t + .42, .35); t += .84
add(m, basson(26, drag - arm - .2), arm, .7); add(m, cordes((38, 45, 46), drag - arm - .3, .2, 1, .5), arm, .5)
for t in (drag - .75, drag + .15): add(m, coeur(), t, .9)                                                  # tout s'arrête, sauf le cœur
add(m, montee(1.0), roar - 1.0, .4); add(m, braam(26, 2.8), roar, 1.0); add(m, boom(), roar, 1.1)
B = .5; k = 0; t = fly                                                                                     # attaque : ostinato de cordes et tambours
OST = (50, 50, 53, 50, 57, 50, 56, 53); BAS = (26, 26, 22, 24)
while t < cent - .3:
    n = OST[k % 8] + (0, 0, -4, -2)[k // 8 % 4]; add(m, cordes((n, n + 12), .23), t, .55)
    if k % 8 in (0, 3, 6): add(m, drum(50, .6), t, .85)
    if k % 2: add(m, drum(95, .16), t, .22)
    if k % 8 == 0: add(m, basson(BAS[k // 8 % 4], 2.1), t, .6); add(m, cor(BAS[k // 8 % 4] + 24, 1.4), t, .1)
    t += B / 2; k += 1
add(m, braam(22, 2), murs, .55); add(m, braam(24, 2.2), sold, .55)
CHO = [(38, (57, 62, 65)), (34, (58, 62, 65)), (29, (57, 60, 65)), (36, (55, 60, 64))]                    # les cent places : tristesse, puis espoir
t = cent; k = 0
while t < abo - .5: d = min(2.1, abo - t); ba, tr = CHO[k % 4]; add(m, cordes(tr, d + .35, .5, .75), t, .5); add(m, basson(ba, d + .2), t, .4); [add(m, lute(x + 12, 1.6), t + i * .35, .2) for i, x in enumerate((tr[0], tr[1], tr[2], tr[1], tr[2], tr[1])) if t + i * .35 < abo - .4]; t += 2.1; k += 1
add(m, montee(1.4), abo - 1.4, .4); add(m, boom(), abo, 1.1); add(m, braam(26, 2.2), abo, .5)             # le sursaut héroïque
t = abo; k = 0
HER = [(38, (62, 65, 69), 74), (34, (62, 65, 70), 77), (29, (60, 65, 69), 76), (36, (60, 64, 67), 72)]
while t < feu - .1:
    ba, tr, me = HER[k // 8 % 4]
    if k % 8 == 0: d = min(2.05, feu - t); add(m, cordes(tr, d, .8, 1), t, .75); add(m, basson(ba, d), t, .6); add(m, cor(me, d), t, .22); add(m, cor(me - 12, d), t, .2)
    n = tr[k % 3]; add(m, cordes((n, n - 12), .23), t, .4); add(m, drum((50, 95)[k % 2], (.6, .16)[k % 2]), t, (.8, .25)[k % 2]); t += B / 2; k += 1
add(m, montee(feu - tard), tard, .45)
m = salle(m)
# ---- bruitages ----
rain = filt(r.normal(size=N), 900, 6500); rg = np.interp(q, [0, .5, drag - .2, drag, roar, fly, murs, sold, cent, cent + .8, vide, vous, abo, tard, noir - .05, noir + .05, end], [0, .06, .06, .03, .05, .045, .03, .055, .04, .03, .025, .015, .045, .06, .06, .012, .012]); fx[:N] += rain * rg
for i in range(int(end * 26)):                 # gouttes
    a = r.uniform(0, noir); add(fx, np.sin(2 * np.pi * r.uniform(1400, 3400) * tt(.018)) * np.exp(-tt(.018) * 260), a, r.uniform(.004, .03))
for a, g, n in ((.12, .9, .8), (arm + .55, .6, .6), (seul + .3, .3, .1), (drag + .6, .5, .5), (roar + .55, .45, .5), (fly + .5, .25, .1), (sold + 1.2, .3, .3), (abo + .18, .55, .6), (tard + .5, .4, .4)): add(fx, tonnerre(near=n), a, g)
t = arm
while t < seul: [add(fx, drum(r.uniform(75, 120), .1), t + r.uniform(0, .05), .12) for _ in range(7)]; add(fx, lame(int(t * 99)), t + .03, .02); t += .42
add(fx, souffle(1.1) * 1.0, seul + .35, .35); add(fx, aile(), seul + .5, .8)                               # une ombre passe
add(fx, rugir(1.0, .6), drag + .15, .28); add(fx, rugir(2.4), roar, 1.15); add(fx, rugir(2.2, 1.5), roar + .06, .35); add(fx, souffle(1.6), roar + .7, .5)
add(fx, rugir(1.3, 1.15), murs - .5, .3); t = fly
while t < sold: add(fx, aile(), t, .45); t += 2 * np.pi / 5.2 / 1.0
add(fx, souffle(murs - fly), fly, .5); add(fx, souffle(sold - murs + .2), murs, .45); t = fly
while t < cent: add(fx, drum(r.uniform(400, 1000), .02), t, r.uniform(.03, .1)); t += r.uniform(.03, .16)
t = sold
while t < cent - .1: add(fx, lame(int(t * 100)), t, r.uniform(.05, .12)); t += r.uniform(.12, .34)
for i in range(33): add(fx, bell(62 + i % 12, .25), cent + .9 + i * .03, .02)
add(fx, boom(), n67 + .75, .5); add(fx, boom(), n33, .6)
t = vide + .3
while t < abo - .4: add(fx, coeur(), t, .55); t += .92
add(fx, lame(4), vous, .1)
def clameur(d, seed=1):
    z = np.random.default_rng(seed); t = tt(d); s = np.zeros(len(t))
    for i in range(34): f0 = z.uniform(95, 200); a = z.uniform(0, d * .3); g = np.clip((t - a) / .12, 0, 1) * np.clip((a + d * .55 - t) / .4, 0, 1); ph = 2 * np.pi * np.cumsum(f0 * (1 + .1 * np.sin(np.pi * np.clip((t - a) / d, 0, 1)) + .012 * np.sin(2 * np.pi * z.uniform(4, 8) * t))) / SR; s += g * sum(np.sin(ph * h) * np.exp(-((f0 * h - 720) / 330) ** 2) + .5 * np.sin(ph * h) * np.exp(-((f0 * h - 1150) / 260) ** 2) for h in range(2, 11))
    return s / np.abs(s).max()
add(fx, clameur(1.9, 3), abo + .2, .4); add(fx, bell(81, .7) + bell(88, .7), tap, .12); add(fx, bell(84, .7), like, .1)
t = tard + .1
while t < feu: add(fx, aile(), t, .5 + .5 * (t - tard) / (feu - tard)); t += .48
add(fx, rugir(1.5, 1.05), feu - .45, 1.1); add(fx, souffle(1.35), feu, 1.0)
k = np.clip((noir - q) / .06, 0, 1); fx[:N] *= np.where(q < noir, k, 1); m[:N] *= k                         # coupure nette
fx[int(noir * SR):N] = 0; add(fx, boom(), noir + .3, .75); add(fx, tonnerre(2.8, 0), noir + .3, .35); add(fx, coeur(), noir + 1.6, .55); add(fx, coeur(), noir + 2.5, .4)
# niveaux : plein son sans la voix, retenue pendant la voix
mixer(m, fx, 1.0 + .5 * ((q > roar) & (q < fly)) + .4 * np.clip((q - feu) / .2, 0, 1))
