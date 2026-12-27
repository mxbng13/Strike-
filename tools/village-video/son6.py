"""Bande-son de l'épisode 6. Usage : son6.py <dossier voix> <timing.json> <sortie.wav>"""
import instruments, re
from instruments import *
m, b = instruments.m, instruments.b
def w(l, r, k=0): return [x['s'] for x in T['words'] if x['l'] == l and re.search(r, x['w'], re.I)][k]
new, lack, s40, foe, camp, cmd, nom, eff, cat, abo, tap = w(0, 'douze') - .5, w(0, 'manque') - .45, w(0, 'quarante'), w(0, 'vaincre') - .35, L[1]['s'] - .4, L[2]['s'] - .12, w(2, 'JSP') - .05, L[3]['s'] - .35, w(3, 'nous') - .1, L[4]['s'] - .4, L[4]['e'] + .5; end = T['end']
HERO = [(50, (62, 65, 69)), (46, (58, 62, 65)), (53, (60, 65, 69)), (48, (60, 64, 67))]; MARCHE = [74, 0, 0, 74, 77, 0, 76, 74, 70, 0, 0, 0, 74, 0, 72, 0, 69, 0, 0, 72, 77, 0, 76, 0, 72, 0, 0, 0, 76, 0, 0, 0]
def clameur(d, seed=1):                        # foule : beaucoup de voix désaccordées, sans souffle
    r = np.random.default_rng(seed); n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for i in range(34):
        f0 = r.uniform(105, 215); a = r.uniform(0, d * .35); g = np.clip((t - a) / .15, 0, 1) * np.clip((a + r.uniform(.7, 1.3) * d * .6 - t) / .4, 0, 1); ph = 2 * np.pi * np.cumsum(f0 * (1 + .1 * np.sin(np.pi * np.clip((t - a) / d, 0, 1)) + .012 * np.sin(2 * np.pi * r.uniform(4, 8) * t))) / SR; s += g * sum(np.sin(ph * h) * np.exp(-((f0 * h - 720) / 330) ** 2) + .5 * np.sin(ph * h) * np.exp(-((f0 * h - 1150) / 260) ** 2) for h in range(2, 11))
    return s / (np.abs(s).max() + 1e-9)
def choc(seed):                                # lames qui se heurtent : sec, aigu, jamais deux fois pareil
    r = np.random.default_rng(seed); t = np.arange(int(.4 * SR)) / SR; h = r.uniform(.7, 1.45); return sum(np.sin(2 * np.pi * q * h * r.uniform(.96, 1.04) * t + r.uniform(0, 6)) * np.exp(-t * r.uniform(22, 48)) for q in (2130, 3170, 4390, 5630, 7010)) * .22 + filt(r.normal(size=len(t)), 2500, 9000) * np.exp(-t * 60) * .8
def caisse(d=.12):                             # caisse claire de régiment
    t = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * 190 * t) * np.exp(-t * 40) + .5 * filt(rng.normal(size=len(t)), 900, 5000) * np.exp(-t * 34)
def hennissement():
    d = 1.15; t = np.arange(int(d * SR)) / SR; f0 = np.interp(t, [0, .12, .35, 1.15], [620, 1150, 980, 430]) * (1 + .09 * np.sin(2 * np.pi * 13 * t) * np.clip(t * 4, 0, 1)); ph = 2 * np.pi * np.cumsum(f0) / SR; return (np.sin(ph) + .55 * np.sin(2 * ph) + .3 * np.sin(3 * ph) + .12 * np.sin(5 * ph)) * np.clip(t / .05, 0, 1) * np.clip((d - t) / .5, 0, 1) * (.75 + .25 * np.sin(2 * np.pi * 26 * t))
def roule(a, b_, g0, g1):                      # roulement de caisse claire
    t = a
    while t < b_: add(m, caisse(), t, g0 + (g1 - g0) * (t - a) / (b_ - a)); t += .068
def garde(a, b_, g=1):                         # tambours de la garde
    t = a; i = 0
    while t < b_: add(m, caisse(), t, g * (.4, .14, .18, .28)[i % 4]); t += b / 4; i += 1
CH3 = [(50, (62, 66, 69)), (55, (62, 67, 71)), (45, (61, 64, 69)), (50, (62, 66, 74))]
# renforts au pas
add(m, boom(), 0, .8); section(0, foe - .1, CH3, True, None, 1); garde(0, foe - .2, .9)
for i, (n, d) in enumerate(((69, .2), (69, .2), (74, .9))): add(m, brass(n, d) + brass(n - 5, d) * .7, .05 + (0, .2, .4)[i], .1)
# l'ennemi recule
add(m, pad((38, 41, 45, 50), camp - foe + .3), foe, .24); add(m, boom(), foe, .8); t = foe + .25
while t < camp - .1: add(m, drum(48, .7), t, .6); t += b
for i, n in enumerate((57, 56, 55, 53)): add(m, brass(n, .35), foe + .5 + i * .33, .09)
# le camp, la nuit : luth, puis roulement jusqu'au nom
add(m, pad((38, 50, 57, 62, 65), cmd - camp + .2), camp, .22)
for i, n in enumerate((50, 57, 62, 65, 69, 65, 62, 57) * 3):
    if camp + .2 + i * .3 > cmd - .5: break
    add(m, lute(n, 1.1), camp + .2 + i * .3, .24)
roule(L[1]['e'] + .05, cmd - .03, .07, .5)
# JSP, commandant : fanfare
add(m, boom(), cmd, 1); add(m, boom(), nom, .9)
for q in (50, 62, 66, 69, 74): add(m, brass(q, .9), cmd, .06); add(m, brass(q + (q > 50) * 0, 1.2), nom, .06)
t = nom + .7
for n, d in ((69, .5), (74, .75), (78, .25), (81, 1.5)):
    if t + .3 > eff: break
    add(m, brass(n, d * b * .95) + .6 * brass(n - 12, d * b * .95), t, .12); t += d * b
section(cmd, eff - .1, CH3, True, None, .8); garde(cmd + .1, eff - .1)
# le galop, puis les catapultes
add(m, boom(), eff, .6); section(eff, cat - .05, HERO, True, MARCHE, 1)
add(m, pad((38, 45, 50, 53), abo - cat + .2), cat, .24); add(m, boom(), cat, .8); t = cat
while t < abo - .05: add(m, drum(50, .6), t, .6); add(m, caisse(), t + b / 4, .22); add(m, caisse(), t + b * 3 / 8, .18); t += b / 2
for i, (n, d) in enumerate(((62, .4), (65, .4), (69, .4), (74, 1.2))): add(m, brass(n, d) + brass(n - 12, d), cat + .1 + i * .42, .11)
# l'appel
add(m, boom(), abo, .7); section(abo, end - 1.7, CH3, True, None, 1.05); garde(tap, end - 1.7)
for n in (50, 62, 66, 69, 74): add(m, brass(n, 1.7), end - 1.7, .05); add(m, lute(n, 2), end - 1.7, .3)
add(m, boom(), end - 1.7, .5)
m = salle(m); fx = np.zeros(N + SR * 3); r = np.random.default_rng(6)
def galop(a, b_, g):
    t = a
    while t < b_:
        for o in (0, .11, .2): add(fx, drum(r.uniform(95, 135), .09), t + o, g * r.uniform(.8, 1.1))
        t += 2 * np.pi / 14
def vol(d):                                    # projectile qui passe : souffle grave qui descend
    n = int(d * SR); t = np.arange(n) / SR; return filt(r.normal(size=n), 180, 900) * np.sin(np.pi * t / d) ** 2
add(fx, clameur(1.6, 3), .05, .35); t = new                                       # pas cadencé
while t < lack - .1:
    for _ in range(5): add(fx, drum(r.uniform(80, 120), .1), t + r.uniform(0, .03), .1)
    t += np.pi / 6.5
for i in range(12): add(fx, bell(74 + [0, 2, 4, 7, 9][i % 5] + 12 * (i // 5 % 2), .3), new + .45 + i // 3 / 3 * (lack - new - .9) + i % 3 * .06, .09)
for i in range(20): add(fx, bell(62 + i // 2, .18), lack + .2 + i * .024, .05)
add(fx, boom(), s40, .4); t = foe + .5
while t < camp - .1: add(fx, choc(int(t * 100)), t, .025); t += r.uniform(.05, .12)      # armures qui tremblent
t = camp
while t < cmd - .2: add(fx, drum(r.uniform(500, 900), .02), t, r.uniform(.02, .07)); t += r.uniform(.04, .2)   # feu qui crépite
add(fx, clameur(2.4, 2), nom, .55); add(fx, hennissement(), nom + .15, .18)
galop(eff, cat, .2); t = eff
while t < cat: add(fx, drum(r.uniform(85, 130), .09), t, r.uniform(.08, .22)); t += r.uniform(.04, .1)
for i, o in enumerate((.75, .3, 1.15)): add(fx, drum(70, .35), cat + o + .18, .4); add(fx, vol(1.1), cat + o + .2, .12); add(fx, boom(), cat + o + 1.25, .5); add(fx, drum(42, .9), cat + o + 1.25, .4)
add(fx, clameur(2.4, 6), cat + 1.3, .28)
for a, n in ((w(4, 'like'), 81), (w(4, 'partage'), 84), (w(4, 'abonne') - .05, 88)): add(fx, bell(n, .7), a, .13)
add(fx, bell(81, .8) + bell(88, .8), tap, .14); add(fx, clameur(2.2, 7), tap + .1, .45); add(fx, hennissement(), tap + .15, .16)
for i in range(20): add(fx, bell(74 + [0, 2, 4, 7, 9][i % 5] + 12 * (i // 10), .25), tap + i * .072, .045)
q = np.arange(N) / SR; mixer(m, fx, 1 + .7 * np.clip((q - cmd) / .1, 0, 1) * np.clip((eff - q) / .3, 0, 1))
