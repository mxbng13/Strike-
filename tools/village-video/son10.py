"""Bande-son de l'épisode 10 (le bébé dragon). Usage : son10.py <dossier voix> <timing.json> <sortie.wav>"""
import instruments, re
from instruments import *
m = instruments.m
def w(l, r, k=0): return [x['s'] for x in T['words'] if x['l'] == l and re.search(r, x['w'], re.I)][k]
# mêmes repères que film10.js
tv = w(0, '^vous') - .12; tnon = w(0, '^non'); tb = L[1]['s'] - .35; tz = L[2]['s'] - .4; tzn = w(2, 'zyrox') - .08; tg = w(2, '^mais') - .15; te = L[2]['e'] + .25; tcr = te + 1.55; tp = L[3]['s'] - .25; tf = w(3, '^le$') - .1
tj = L[4]['s'] - .3; tn = w(4, '^le$', 2) - .15; ta = L[5]['s'] - .3; tu = w(5, 'écris') - .15; ty = w(5, '^oui') - .1; tno = w(5, '^non') - .1; tnm = w(5, 'donne') - .2; td = L[5]['e'] + .5; end = T['end']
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
def piou(h=1.0, d=.34):                       # petit cri de bébé dragon
    t = tt(d); u = t / d; f0 = h * np.interp(u, [0, .25, .6, 1], [420, 760, 690, 380]) * (1 + .03 * np.sin(2 * np.pi * 26 * t)); p = 2 * np.pi * np.cumsum(f0) / SR
    return (np.sin(p) + .55 * np.sin(2 * p) + .3 * np.sin(3 * p) + .14 * filt(r.normal(size=len(t)), 900, 4000)) * np.sin(np.pi * u) ** .7 * .5
# ---- musique ----
def fete(t0, t1, g=1):
    CF = [(38, (62, 66, 69)), (43, (62, 67, 71)), (45, (61, 64, 69)), (38, (62, 66, 69))]; t = t0; k = 0
    while t < t1 - .05:
        ba, tr = CF[k // 4 % 4]; add(m, drum((60, 95)[k % 2], (.35, .1)[k % 2]), t, (.7, .25)[k % 2] * g); add(m, lute(tr[k % 3] + 12 * (k % 4 > 1), .7), t, .4 * g)
        if k % 4 == 0: add(m, cordes(tr, min(.95, t1 - t), .7, .8), t, .5 * g); add(m, lute(ba, 1), t, .5 * g); add(m, cor(ba + 12, min(.9, t1 - t)), t, .16 * g)
        t += .22; k += 1
add(m, boom(), 0, .8); fete(0, tv)
add(m, boom(), tv, .9); t = tv; k = 0                                                                     # roulement avant le résultat
while t < tnon - .05: add(m, drum(95, .1), t, .15 + .5 * (t - tv) / (tnon - tv)); t += .075
add(m, cordes((50, 57, 62), tnon - tv, .2, .8, .5), tv, .5); add(m, montee(tnon - tv), tv, .3); add(m, boom(), tnon, 1.5); add(m, braam(26, 2.6), tnon, .8); add(m, basson(26, tb - tnon + .3), tnon, .5)
d = tz - tb; add(m, basson(26, d, .8, .6), tb, .7); add(m, cordes((62, 65, 69), d, .3, .6), tb, .4); add(m, cordes((38, 45), d, .5, .5, .4), tb, .4)
for i, n in enumerate((74, 72, 69, 65, 69, 62)): add(m, lute(n, 1.6), tb + .3 + i * d / 7, .3)
add(m, boom(), tz - .42, 1.0)
VI = [(38, (62, 66, 69)), (43, (62, 67, 71)), (45, (61, 64, 69))]; st = max(.5, (tg - tz) / 3)                    # ZYROX : cuivres fiers
for k, (ba, tr) in enumerate(VI): add(m, cordes(tr, st + .1, .7, .9), tz + k * st, .6); add(m, cor(ba + 12, st), tz + k * st, .3); add(m, cor(tr[2], st), tz + k * st, .2); add(m, drum(50, .6), tz + k * st, .8); add(m, drum(95, .12), tz + (k + .5) * st, .4)
add(m, boom(), tzn, 1.1); add(m, bell(86, 1.4), tzn, .12)
d = tcr - tg; add(m, basson(38, d, .4, .9), tg, .5); add(m, cordes((62, 63, 69), d, .15, .8, .5), tg, .45); add(m, montee(1.5), tcr - 1.5, .45); t = tg + .2
while t < tcr - .2: add(m, lute((74, 75, 81, 75)[int((t - tg) / .26) % 4], .5), t, .2); t += .26
add(m, boom(), tcr, 1.5); [add(m, bell(n, 1.8), tcr + .12 + i * .07, .1) for i, n in enumerate((74, 78, 81, 86, 90, 93))]; add(m, cordes((62, 66, 69, 74), tp - tcr + .3, .7, .7), tcr + .1, .5)
def berceuse(t0, t1, g=1):                     # thème du bébé : boîte à musique
    ME = (86, 90, 93, 90, 88, 85, 81, 85, 86, 90, 98, 97, 93, 90, 88, 85); t = t0; k = 0
    while t < t1 - .1:
        add(m, bell(ME[k % 16], .9), t, .13 * g); ba, tr = [(38, (62, 66, 69)), (45, (61, 64, 69)), (43, (62, 67, 71)), (45, (61, 64, 67))][k // 4 % 4]
        if k % 4 == 0: add(m, cordes(tr, min(1.1, t1 - t), .5, .6), t, .34 * g); add(m, lute(ba, .9), t, .45 * g)
        elif k % 2 == 0: add(m, lute(tr[1], .6), t, .3 * g)
        t += .25; k += 1
berceuse(tp, tf); add(m, boom(), tf, 1.1); add(m, braam(26, 2.6), tf, .6); add(m, basson(26, tj - tf), tf, .6); add(m, cordes((62, 65, 69), tj - tf, .8, .5), tf, .5)
d = tn - tj; add(m, boom(), tj, .9); add(m, basson(38, d, .8, .6), tj, .5); t = tj; k = 0
while t < tn - .1: add(m, cordes(((50, 57), (51, 58))[k % 4 == 3], .2), t, .5); add(m, drum((50, 95)[k % 2], .3), t, (.7, .3)[k % 2]); t += .27; k += 1
berceuse(tn, td, 1.05)
for q in (ty, tno): add(m, boom(), q, .6); add(m, bell(86 if q == ty else 74, .8), q, .15)
d = end - td; add(m, boom(), td + .1, 1.1); add(m, basson(26, d, .6, 1.2), td, .8); add(m, cordes((38, 44, 45, 51), d, .2, 1, .5), td, .6); add(m, montee(.95), td, .3); add(m, braam(25, d - .95), td + .95, 1.1); add(m, boom(), td + .95, 1.7)
m = salle(m)
# ---- bruitages ----
rain = filt(r.normal(size=N), 900, 6500); fx[:N] += rain * np.interp(q := np.arange(N) / SR, [0, tv - .05, tv + .05, tb, tb + .1, tz - .1, tz + .05, tf - .05, tf + .05, tj - .05, tj + .05, end], [0, 0, .022, .022, .045, .045, 0, 0, .025, .025, 0, 0])
add(fx, clameur(2.2, 3), 0, .5); add(fx, clameur(1.4, 7), tnon + .1, .28)
for i in range(70): add(fx, filt(r.normal(size=int(.02 * SR)), 900, 4500) * np.exp(-tt(.02) * 200), r.uniform(0, tv), r.uniform(.05, .14))      # applaudissements
for i in range(6): add(fx, drum(r.uniform(300, 420), .05), .15 + i * .26, .12)
add(fx, tonnerre(2.8, .8), tb + .15, .8); add(fx, tonnerre(2.8, 1), tz - .45, 1.0); t = tb + 1.6
while t < tz - .45: add(fx, filt(r.normal(size=int(.12 * SR)), 150, 1800) * np.exp(-tt(.12) * 38), t, .25); t += .5
def oiseau2(t0, t1):
    t = t0 + .2
    while t < t1: oiseau(t); t += r.uniform(.8, 1.5)
oiseau2(tz, te); oiseau2(tn, td); toc(tzn, .9, 120); add(fx, lame(9), tzn + .01, .2); add(fx, lame(12), tg + 1.05, .15)
t = tg + .3
while t < tcr: add(fx, coeur(), t, .8); t += .6
for i in range(20): add(fx, craque(r.uniform(.04, .15)), te + 1.5 * (i / 20) ** .7, .2 + .5 * i / 20)
add(fx, craque(.35), tcr, 1.8); add(fx, filt(r.normal(size=int(.5 * SR)), 200, 3000) * np.exp(-tt(.5) * 9), tcr, .5)
for i in range(14): add(fx, drum(r.uniform(500, 900), .03), tcr + .2 + r.uniform(0, .6), .1)
for t, h in ((tcr + .45, 1.0), (tp - .28, 1.25), (tf - .35, 1.15), (tj + .75, .8), (tn + 1.0, 1.2), (tn + 1.7, 1.4), (ta + 1.15, 1.1), (td - .35, 1.3), (td + .5, .9)): add(fx, piou(h), t, .3)
add(fx, souffle(tj - tf), tf, .35); add(fx, filt(r.normal(size=int(.5 * SR)), 2500, 8000) * env(tt(.5), .03, .5, .4), tj + .3, .2); add(fx, lame(33), tj + .35, .25)
t = td + .2
while t < end: add(fx, aile(), t, .9); t += .5
add(fx, rugir(1.9, .9), td + .95, 1.4); add(fx, clameur(1.3, 15), td + 1.3, .25); add(fx, filt(r.normal(size=int(d * SR)), 60, 500) * env(tt(d), 1, d, .2), td, .5)
fin = np.clip((end - q) / .12, 0, 1); fx[:N] *= fin; m[:N] *= fin
mixer(m, fx, 1.0 + .35 * (((q > te) & (q < tp)) | (q > td)))
