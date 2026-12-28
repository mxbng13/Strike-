"""Bande-son de l'épisode 8 (victoire et reconstruction). Usage : son8.py <dossier voix> <timing.json> <sortie.wav>"""
import instruments, re
from instruments import *
m = instruments.m
def w(l, r, k=0): return [x['s'] for x in T['words'] if x['l'] == l and re.search(r, x['w'], re.I)][k]
# mêmes repères que film8.js
clash = 1.3; imp = 1.95; cent = w(0, 'sommes') - .3; c100 = w(0, 'cent'); roi = w(1, 'avec') - .1; nom = w(1, 'napol') - .05; com = L[2]['s'] - .4; jsp = w(2, 'jsp') - .05; dur = L[3]['s'] - .5; tres = w(3, 'très') - .3
cat = L[3]['e'] + .55; hit = cat + 1.3; HT = hit + .5; fall = hit + 1.45; cr = fall + .55; gag = L[4]['s'] - .45; vic = w(4, 'gagné') - .1; rec = L[5]['s'] - .45; met = w(5, 'avec') - .2; tf = L[6]['s'] - .35; tb = w(6, 'boulanger') - .12; ta = w(6, 'archer') - .12; tl = w(6, 'bûcheron') - .12; toi = w(6, '^et') - .3; end = T['end']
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
# ---- musique ----
CH = [(26, (62, 65, 69), 74), (22, (62, 65, 70), 77), (29, (60, 65, 69), 76), (24, (60, 64, 67), 72)]    # ré mineur héroïque
def bataille(t0, t1, g=1, cuivre=.24):
    t = t0; k = 0
    while t < t1 - .05:
        ba, tr, me = CH[k // 8 % 4]; d = min(2.05, t1 - t)
        if k % 8 == 0: add(m, cordes(tr, d, .8, 1), t, .6 * g); add(m, basson(ba, d), t, .7 * g); add(m, cor(me - 12, d), t, cuivre * g); add(m, cor(me, d), t, cuivre * .7 * g)
        n = tr[k % 3]; add(m, cordes((n, n - 12), .22), t, .5 * g); add(m, drum((46, 95, 95, 58)[k % 4], (.65, .14, .14, .5)[k % 4]), t, (1, .25, .25, .8)[k % 4] * g); t += .25; k += 1
bataille(0, cent - .05, 1.0); add(m, boom(), .02, .9); add(m, braam(26, 2), 0, .5); add(m, boom(), imp, 1.4); add(m, braam(26, 2.6), imp, .8)
add(m, cordes((62, 65, 69), roi - cent + .3, .5, 1), cent, .7); add(m, basson(26, roi - cent), cent, .6); add(m, boom(), c100, 1.0); add(m, cor(62, 1.8), c100, .3); add(m, cor(69, 1.8), c100, .22)
bataille(roi, dur, .8); add(m, boom(), nom, 1.1); add(m, braam(22, 2.2), nom, .6); add(m, boom(), jsp, 1.1); add(m, braam(24, 2.2), jsp, .6)
add(m, braam(26, 2.4), dur, .6); t = dur; k = 0                                                           # la guerre : lourd et sombre
while t < cat - .1: add(m, drum(44, .8), t, 1); add(m, drum(56, .3), t + .42, .5); add(m, cordes((38, 45, 46), .8, .6, 1, .5), t, .55); t += .84
bataille(cat, HT - .1, 1.15, .3); add(m, montee(1.4), HT - 1.4, .55); add(m, boom(), HT, 1.3); add(m, braam(25, 1.5), HT + .05, .8)
add(m, montee(cr - HT - .3), HT + .3, .5); add(m, boom(), cr, 1.8); add(m, braam(26, 3), cr, .9)
VI = [(26, (62, 66, 69), 74), (31, (62, 67, 71), 79), (33, (61, 64, 69), 76), (26, (62, 66, 69), 81)]       # ré majeur : l'aube
t = gag; k = 0; st = (rec - gag) / 4
while k < 4: ba, tr, me = VI[k]; add(m, cordes(tr, st + .3, .7, 1), t, .8); add(m, cordes([x + 12 for x in tr], st + .3, .4, .8), t, .3); add(m, basson(ba, st + .2), t, .7); add(m, cor(me - 12, st + .2), t, .3); add(m, cor(me, st + .2), t, .22); add(m, drum(46, .7), t, .9); add(m, drum(58, .4), t + st / 2, .5); t += st; k += 1
add(m, boom(), vic, 1.0); add(m, bell(86, 1.6), vic, .14); add(m, bell(81, 1.6), vic, .14)
RE = [(38, (62, 66, 69)), (35, (62, 66, 71)), (31, (62, 67, 71)), (33, (61, 64, 69))]; MEL = (78, 81, 86, 85, 83, 81, 78, 76, 74, 78, 81, 79, 78, 76, 74, 73); t = rec; k = 0    # la vie reprend
while t < end - 1.4:
    ba, tr = RE[k // 8 % 4]
    if k % 8 == 0: add(m, cordes(tr, 1.9, .55, .8), t, .42); add(m, basson(ba, 1.8), t, .4)
    add(m, lute(tr[(0, 2, 1, 2)[k % 4]] + (12 if k % 8 > 3 else 0), .8), t, .3); add(m, drum((62, 95)[k % 2], (.3, .1)[k % 2]), t, (.45, .16)[k % 2])
    if k % 2 == 0: add(m, lute(MEL[k // 2 % 16], 1.1), t, .26)
    t += .22; k += 1
add(m, cordes((62, 66, 69, 74), 1.6, .8, .5), end - 1.5, .5); add(m, lute(74, 1.6), end - 1.5, .4); add(m, lute(86, 1.6), end - 1.38, .3)
m = salle(m)
# ---- bruitages ----
rain = filt(r.normal(size=N), 900, 6500); fx[:N] += rain * np.interp(q, [0, cent, com, tres, gag - .1, gag, end], [.04, .025, .035, .04, .03, 0, 0])
def galop(t0, t1, g=.5):
    t = t0
    while t < t1:
        for d in (0, .09, .2): add(fx, drum(r.uniform(70, 110), .09), t + d, g * r.uniform(.6, 1))
        t += .42
def pas(t0, t1, g=.1):
    t = t0
    while t < t1: add(fx, drum(r.uniform(70, 130), .08), t, g * r.uniform(.5, 1)); t += r.uniform(.015, .05)
def fer(t0, t1, g=.1):
    t = t0
    while t < t1: add(fx, lame(int(t * 1000)), t, g * r.uniform(.5, 1.1)); t += r.uniform(.07, .26)
galop(0, clash + .5); pas(0, imp, .16); add(fx, clameur(2.0, 3), .05, .5); add(fx, rugir(1.4, 1.1), .15, .4); add(fx, souffle(1.2), .1, .3)
for i in range(16): add(fx, lame(i + 50), imp + r.uniform(0, .16), .16)
add(fx, tonnerre(1.6, .3), imp, .5); fer(imp + .1, cent, .13); add(fx, clameur(1.5, 5), imp, .35)
for i in range(33): add(fx, bell(62 + i % 12, .25), cent + .1 + i * .016, .022)
add(fx, clameur(1.6, 7), c100, .5); add(fx, tonnerre(2, .8), nom, .55); add(fx, clameur(1.6, 9), nom + .1, .35); galop(com, dur, .5); fer(com, dur, .07); add(fx, tonnerre(2, .8), jsp, .5)
fer(dur, tres, .12); add(fx, rugir(1.6, 1.0), dur + .1, .4); add(fx, souffle(tres - dur), dur + .2, .4); add(fx, clameur(1.8, 11), dur, .2); t = dur
while t < HT: add(fx, aile(), t, .4); t += .6
add(fx, souffle(cat - tres + .1), tres, 1.0); add(fx, rugir(1.3, 1.2), tres + .1, .5)
for d in (.22, .5, .72): t = cat + d; add(fx, drum(60, .35), t + .2, .9); add(fx, filt(r.normal(size=int(.9 * SR)), 300, 1800) * env(tt(.9), .1, .9, .7), t + .2, .3)
pas(cat, hit, .1); add(fx, rugir(1.2, 1.2), cat + .1, .5)
for d in (0, .14, .2): add(fx, tonnerre(2.4, 1), HT + d, .9)
add(fx, souffle(1.0), HT, .8); add(fx, rugir(1.9, 1.35), HT + .12, 1.2); add(fx, rugir(1.0, .9), fall + .1, .7)
add(fx, tonnerre(3, .8), cr, 1.6); add(fx, filt(r.normal(size=int(1.5 * SR)), 60, 900) * env(tt(1.5), .03, 1.5, 1.2) * 1.4, cr + .05, .8); add(fx, rugir(1.1, .55), cr + .4, .5)
for i in range(30): add(fx, drum(r.uniform(150, 420), .04), cr + r.uniform(.1, 1.3), r.uniform(.08, .25))
add(fx, clameur(1.2, 13), cr + 1.05, .45); add(fx, clameur(2.4, 15), gag + .05, .5); add(fx, clameur(2.0, 17), vic, .5)
def oiseau(t): f0 = r.uniform(2600, 3900); a = tt(.09); [add(fx, np.sin(2 * np.pi * (f0 * a + 900 * np.sin(a * 60) / 60 * 6)) * np.sin(np.pi * a / .09), t + i * .12, .02) for i in range(3)]
t = rec + .1
while t < end - .5: oiseau(t); t += r.uniform(.6, 1.3)
def toc(t, g=.3, f0=230): add(fx, drum(f0, .05), t, g); add(fx, filt(r.normal(size=int(.03 * SR)), 900, 4000) * np.exp(-tt(.03) * 150), t, g * .6)
def enclume(t, g=.3): a = tt(.7); add(fx, sum(np.sin(2 * np.pi * p * a) * np.exp(-a * z) for p, z in ((1760, 7), (2790, 9), (4210, 14), (5630, 20))) * .3, t, g)
t = rec + .15
while t < met + .2: toc(t, r.uniform(.1, .28), r.uniform(190, 330)); t += r.uniform(.07, .17)
add(fx, montee(1.4), rec, .15); t = met + .3
while t < tf: enclume(t, .06); t += .62
for i in range(2): enclume(tf + .08 + i * .62, .3)
add(fx, drum(180, .08), tb + .3, .25); add(fx, filt(r.normal(size=int(.25 * SR)), 1500, 5000) * env(tt(.25), .02, .25, .2), ta + .4, .3); toc(ta + .56, .5, 260); toc(tl + .34, .9, 170); toc(tl + .42, .3, 300)
add(fx, clameur(1.5, 19), toi + .1, .16)
t = toi + .75
while t < end - .8: [add(fx, filt(r.normal(size=int(.012 * SR)), 1800, 6000), t + i * .055, .1) for i in range(7)]; t += .95
add(fx, bell(88, .5), toi + .55, .1); fin = np.clip((end - q) / .35, 0, 1); fx[:N] *= fin; m[:N] *= fin
mixer(m, fx, 1.0 + .45 * ((q < 1.5) | ((q > cat) & (q < gag))))
