"""Bande-son de l'épisode 5. Usage : son5.py <dossier voix> <timing.json> <sortie.wav>"""
import instruments, re
from instruments import *
m, b = instruments.m, instruments.b
def w(l, r, k=0): return [x['s'] for x in T['words'] if x['l'] == l and re.search(r, x['w'], re.I)][k]
new, more, rub, nom, dub, hero, miss, s48, lack, s52, war, chg, abo, tap = w(0, 'quatorze') - .35, w(0, 'quatorze', 1) - .3, L[1]['s'] - .4, w(1, 'ruben') - .08, w(1, 'devenir') - .25, L[1]['e'] + 1.15, L[2]['s'] - .35, w(2, 'quarante'), w(2, 'manque') - .35, w(2, 'cinquante'), w(2, 'vaincre') - .35, w(2, 'village') - .05, L[3]['s'] - .4, L[3]['e'] + .5; end = T['end']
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
# revue au galop puis renforts : marche triomphale
CH3 = [(50, (62, 66, 69)), (55, (62, 67, 71)), (45, (61, 64, 69)), (50, (62, 66, 74))]
add(m, boom(), 0, .8); section(0, rub - .2, CH3, True, None, 1); garde(0, rub - .3, .8)
for q in (50, 62, 66, 69): add(m, brass(q, .9), .02, .07)
for i, (n, d) in enumerate(((69, .2), (69, .2), (74, .9))): add(m, brass(n, d) + brass(n - 5, d) * .7, more + (0, .2, .4)[i], .1)
# adoubement : solennel, puis roulement jusqu'à l'apparition
add(m, pad((38, 50, 57, 62, 65), hero - rub + .2), rub, .22); t = rub + .3
while t < hero - .4: add(m, drum(50, .6), t, .45); t += b * 2
for i, n in enumerate((62, 65, 69, 74, 72, 69)): add(m, lute(n, 1.2), dub + .1 + i * .36, .26)
roule(L[1]['e'] + .15, hero - .03, .08, .5)
# Ruben, guerrier : fanfare
add(m, boom(), hero, 1)
for q in (50, 62, 66, 69, 74): add(m, brass(q, 1.1), hero, .07)
t = hero + .5
for n, d in ((69, .5), (74, .75), (78, .25), (81, 1.5)):
    if t + .3 > miss: break
    add(m, brass(n, d * b * .95) + .6 * brass(n - 12, d * b * .95), t, .12); t += d * b
section(hero, miss - .1, CH3, True, None, .8); garde(hero + .1, miss - .1)
# le compte, puis la charge
add(m, boom(), miss, .6); section(miss, war - .1, HERO, True, MARCHE, .95)
add(m, pad((38, 45, 50, 53), abo - war + .2), war, .22); add(m, boom(), war, .9); add(m, boom(), chg, .8); t = war
while t < abo - .05: add(m, drum(50, .6), t, .7); add(m, caisse(), t + b / 4, .25); add(m, caisse(), t + b * 3 / 8, .2); t += b / 2
for i, (n, d) in enumerate(((62, .4), (65, .4), (69, 1.0))): add(m, brass(n, d) + brass(n - 12, d), war + .1 + i * .42, .11)
# l'appel
add(m, boom(), abo, .7); section(abo, end - 1.7, CH3, True, None, 1.05); garde(tap, end - 1.7)
for n in (50, 62, 66, 69, 74): add(m, brass(n, 1.7), end - 1.7, .05); add(m, lute(n, 2), end - 1.7, .3)
add(m, boom(), end - 1.7, .5)
m = salle(m); fx = np.zeros(N + SR * 3); r = np.random.default_rng(5)
def galop(a, b_, g):                           # trois sabots par foulée
    t = a
    while t < b_:
        for o in (0, .11, .2): add(fx, drum(r.uniform(95, 135), .09), t + o, g * r.uniform(.8, 1.1))
        t += 2 * np.pi / 14
galop(.05, new - .05, .32); galop(war, abo - .1, .3)
for i in range(14): add(fx, bell(74 + [0, 2, 4, 7, 9][i % 5] + 12 * (i // 5 % 2), .3), new + .7 + i / 13 * (more - new - .5), .09)
for a, z, lo, hi in ((new, more, .1, .26), (war, abo - .1, .08, .22)):    # course des soldats
    t = a
    while t < z: add(fx, drum(r.uniform(85, 130), .09), t, r.uniform(lo, hi)); t += r.uniform(.04, .1)
add(fx, clameur(1.8, 3), .05, .3); add(fx, clameur(1.5, 1), more + .05, .3); add(fx, bell(86, .9) + bell(90, .9), nom, .14)
d = L[1]['e'] - dub; add(fx, choc(1), dub + .72, .1); add(fx, choc(2), dub + d * .75 + .4, .1)
add(fx, clameur(2.6, 2), hero + .1, .55); add(fx, boom(), s52, .7); add(fx, bell(81, .8), s48, .1)
for i in range(18): add(fx, bell(62 + i // 2, .18), lack + i * .036, .05)
add(fx, clameur(2.2, 6), war + .1, .4)
for a, n in ((w(3, 'like'), 81), (w(3, 'partage'), 84), (w(3, 'abonne') - .05, 88)): add(fx, bell(n, .7), a, .13)
add(fx, bell(81, .8) + bell(88, .8), tap, .14); add(fx, clameur(2.2, 7), tap + .1, .45); add(fx, hennissement(), tap + .15, .16)
for i in range(26): add(fx, bell(74 + [0, 2, 4, 7, 9][i % 5] + 12 * (i // 13), .25), tap + i * .06, .045)
q = np.arange(N) / SR; mixer(m, fx, 1 + .7 * np.clip((q - hero) / .1, 0, 1) * np.clip((miss - q) / .3, 0, 1))
