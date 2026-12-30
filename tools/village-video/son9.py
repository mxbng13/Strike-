"""Bande-son de l'épisode 9 (on lui ouvre ?). Usage : son9.py <dossier voix> <timing.json> <sortie.wav>"""
import instruments, re
from instruments import *
m = instruments.m
def w(l, r, k=0): return [x['s'] for x in T['words'] if x['l'] == l and re.search(r, x['w'], re.I)][k]
# mêmes repères que film9.js
z2 = w(0, 'zéro', 1); tq = L[1]['s'] - .3; p1 = L[2]['s'] - .2; p2 = w(2, '^sans', 1) - .15; p3 = w(2, '^et') - .15; tn = L[2]['e'] + .35; tk = L[3]['e'] + .25; K = [tk + .3, tk + .85, tk + 1.4]
tm = L[4]['s'] - .75; mk = w(4, 'marque') - .1; te = w(4, '^et') - .1; to = w(4, 'œuf') - .15; ta = L[5]['s'] - .3; tu = w(5, 'écris') - .2; ty = w(5, '^oui') - .1; tno = w(5, '^non') - .1; tc = L[5]['e'] + .55; end = T['end']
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
def clameur(d, seed=1):
    z = np.random.default_rng(seed); t = tt(d); s = np.zeros(len(t))
    for i in range(34): f0 = z.uniform(95, 200); a = z.uniform(0, d * .3); g = np.clip((t - a) / .12, 0, 1) * np.clip((a + d * .55 - t) / .4, 0, 1); ph = 2 * np.pi * np.cumsum(f0 * (1 + .1 * np.sin(np.pi * np.clip((t - a) / d, 0, 1)) + .012 * np.sin(2 * np.pi * z.uniform(4, 8) * t))) / SR; s += g * sum(np.sin(ph * h) * np.exp(-((f0 * h - 720) / 330) ** 2) + .5 * np.sin(ph * h) * np.exp(-((f0 * h - 1150) / 260) ** 2) for h in range(2, 11))
    return s / np.abs(s).max()
def toc(t, g=.3, f0=230): add(fx, drum(f0, .05), t, g); add(fx, filt(r.normal(size=int(.03 * SR)), 900, 4000) * np.exp(-tt(.03) * 150), t, g * .6)
def oiseau(t): f0 = r.uniform(2600, 3900); a = tt(.09); [add(fx, np.sin(2 * np.pi * (f0 * a + 900 * np.sin(a * 60) / 60 * 6)) * np.sin(np.pi * a / .09), t + i * .12, .02) for i in range(3)]
def coup():                                    # un poing sur une lourde porte de chêne
    t = tt(1.6); a = np.sin(2 * np.pi * (52 * t + 2.4 * (1 - np.exp(-t * 22)))) * np.exp(-t * 5) * 1.3 + np.sin(2 * np.pi * 118 * t) * np.exp(-t * 13) * .8 + filt(r.normal(size=len(t)), 120, 900) * np.exp(-t * 22) * 1.6; e = int(.19 * SR); a[e:] += .3 * a[:-e]; return a
def craque(d=.12): t = tt(d); return filt(r.normal(size=len(t)), 700, 5200) * np.exp(-t * 55) * (r.random(len(t)) > .6)
def cloche(n, d=3): t = tt(d); return sum(np.sin(2 * np.pi * f(n) * p * t) * np.exp(-t * z) * a for p, z, a in ((.5, .9, .7), (1, 1.2, 1), (1.19, 1.8, .6), (1.5, 2.2, .4), (2, 2.4, .6), (2.74, 4, .3)))
# ---- musique : comédie, puis suspense ----
add(m, boom(), 0, .7); add(m, lute(62, 1.4), .02, .5); add(m, lute(65, 1.4), .02, .4); add(m, boom(), z2, .9)
for i, n in enumerate((62, 61, 60, 57)): add(m, basson(n - 12, .3 if i < 3 else .9), z2 + .5 + i * .3, .55)             # le petit « raté »
CO = [(38, (65, 69)), (45, (64, 69)), (38, (65, 69)), (43, (62, 67)), (41, (65, 69)), (40, (64, 67)), (45, (61, 64)), (38, (62, 65))]; t = tq + .25; k = 0
while t < p3 - .1:                                                                                          # pas de loup : pizzicati
    ba, tr = CO[k // 4 % 8]
    if k % 4 == 0: add(m, lute(ba, .7), t, .62); add(m, drum(70, .2), t, .3)
    elif k % 4 == 2: add(m, lute(ba + 7, .6), t, .4)
    else: [add(m, lute(n, .35), t, .3) for n in tr]
    if k % 8 in (3, 6): add(m, flute((74, 77, 76, 72)[k // 8 % 4], .16), t, .09)
    t += .27; k += 1
for q in (p1, p2, p3): add(m, boom(), q, .6); add(m, basson(38, .7, 1, .2), q, .5)
add(m, basson(38, tn - p3 + .2, .6, .9), p3, .5); add(m, cordes((62, 65, 69), tn - p3, .15, .6), p3, .45); [add(m, cloche(50), p3 + .3 + i * 1.5, .1) for i in range(int((tn - p3) / 1.5))]
add(m, montee(1.2), tn - 1.2, .3); add(m, boom(), tn, 1.3); add(m, braam(26, 3), tn, .5); d = tk - tn; add(m, basson(26, d, .8, 1), tn, .7); add(m, cordes((38, 45, 50), d, .3, .9, .6), tn, .5); add(m, cordes((74, 75), d, .02, .3, .7), tn, .3)
t = tn + .3
while t < tk - .2: add(m, coeur(), t, .8); t += .8
add(m, cordes((86, 87), tm - tk + .2, .25, .25, .5), tk, .12)                                               # presque rien : on écoute les coups
d = ta - tm; add(m, boom(), tm, 1.2); add(m, braam(25, 2.4), mk, .7); add(m, basson(26, d, .8, 1), tm, .7); add(m, cordes((38, 41, 45), d, .4, .9, .5), tm, .5); add(m, montee(to - te + .2), te - .2, .35); add(m, boom(), to, 1.4)
for i, n in enumerate((74, 77, 81, 82, 81, 77)): add(m, bell(n, 1.6), to + .1 + i * .22, .13)
add(m, cordes((62, 65, 68, 74), ta - to, .7, .9), to, .55)
t = ta; k = 0; add(m, basson(26, tc - ta, .8, 1.1), ta, .6)                                                 # la question : tic-tac
while t < tc - .1: add(m, drum((50, 95)[k % 2], (.5, .12)[k % 2]), t, (.85, .3)[k % 2]); n = (50, 53, 57, 53)[k % 4]; add(m, cordes((n, n + 12), .24), t, .4 + .25 * (t - ta) / (tc - ta)); add(fx, filt(r.normal(size=int(.02 * SR)), 2500, 7000) * np.exp(-tt(.02) * 260), t, .12); t += .3; k += 1
for q in (ty, tno): add(m, boom(), q, .8); add(m, bell(86 if q == ty else 74, .8), q, .2)
add(m, cordes((86, 87, 93), 1.0, .1, .8, .6), tc, .3); add(m, boom(), tc + 1.0, 1.5); add(m, braam(25, end - tc - 1), tc + 1.0, .8); add(m, cordes((50, 51, 57), end - tc - 1.1, .8, .9, .5), tc + 1.1, .5)
m = salle(m)
# ---- bruitages ----
rain = filt(r.normal(size=N), 900, 6500); fx[:N] += rain * np.interp(q := np.arange(N) / SR, [0, tn - .1, tn + .1, tk, tk + .1, tm, tm + .1, ta, ta + .1, tc, end], [0, 0, .045, .045, .022, .022, .045, .04, .02, .03, .03])
vent = filt(r.normal(size=N), 250, 700); fx[:N] += vent * np.interp(q, [0, .4, 1.5, tq, tq + .4, end], [0, .02, .03, .02, 0, 0])
for i in range(26): add(fx, craque(.05), .4 + i * .1, .05)                                                   # la botte de foin
t = .3
while t < p3: oiseau(t) if r.random() < .5 else None; t += r.uniform(.9, 1.7)
for i in range(6): t = tt(.11); add(fx, sum(np.sin(2 * np.pi * (3900 + 90 * h) * t) for h in range(3)) * np.sin(np.pi * t / .11) * .3, tq + (p1 - tq) * .8 + i * .16, .03)      # grillon : personne ne répond
t = p1 + .5; a = tt(.8); add(fx, filt(sum(np.sin(2 * np.pi * np.cumsum(70 + 26 * np.sin(2 * np.pi * v * a)) / SR * h) / h for h in (1, 2, 3) for v in (2.3, 3.7)), 50, 500) * env(a, .1, .8, .3), t, .28)      # ventre qui gargouille
t = p2 + .25
while t < p3 - .2: toc(t, .5, r.uniform(200, 280)); t += .48
t = p3 + .5
while t < tn - 1: a = tt(1.0); add(fx, filt(2 * ((np.cumsum(46 + 8 * np.sin(2 * np.pi * .5 * a)) / SR) % 1) - 1, 70, 700) * np.sin(np.pi * a) ** 2 * (.6 + .4 * np.sin(2 * np.pi * 24 * a)), t, .2); t += 2.1      # le garde ronfle
for t, g in ((tn + .1, 1.1), (tn + 1.95, .8), (tk - .4, .6), (tm + .1, 1.1), (mk + .1, .9), (ta + .2, .5)): add(fx, tonnerre(2.8, .8), t, g)
t = tn + .3
while t < tk: add(fx, filt(r.normal(size=int(.12 * SR)), 150, 1800) * np.exp(-tt(.12) * 38), t, .28); t += .6
for k in K:
    add(fx, coup(), k, 1.5)
    for i in range(7): add(fx, craque(), k + .06 + i * .05, .12)
for i in range(14): add(fx, lame(i + 70), K[1] + .1 + r.uniform(0, .5), .06)
t = te
while t < ta: add(fx, coeur(), t, 1.0); t += .62
a = tt(ta - to + .2); add(fx, filt(r.normal(size=len(a)), 60, 420) * env(a, .3, len(a) / SR, .4), to, .3)
for i in range(16): add(fx, craque(r.uniform(.04, .16)), tc + .1 + .85 * (i / 16) ** .7, .25 + .5 * i / 16)
add(fx, craque(.3), tc + .96, 1.6); add(fx, rugir(1.3, 1.9), tc + 1.2, .5)
fin = np.clip((end - q) / .12, 0, 1); fx[:N] *= fin; m[:N] *= fin
mixer(m, fx, 1.0 + .35 * (((q > L[3]['e']) & (q < L[4]['s'])) | (q > tc)))
