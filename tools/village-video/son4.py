"""Bande-son de l'épisode 4. Usage : son4.py <dossier voix> <timing.json> <sortie.wav>"""
import instruments, re
from instruments import *
m, b = instruments.m, instruments.b
w = lambda l, r: next(x['s'] for x in T['words'] if x['l'] == l and re.search(r, x['w'], re.I))
new, t34, chef, pse, nap, foe, miss, s66, abo, tap = w(0, 'douze') - .35, w(0, 'trente'), L[1]['s'] - .4, w(1, 'chelsimae') - .08, w(2, 'napoléon') - .05, L[3]['s'] - .35, w(3, 'manque') - .75, w(3, 'soixante'), L[4]['s'] - .35, L[4]['e'] + .45; end = T['end']
HERO = [(50, (62, 65, 69)), (46, (58, 62, 65)), (53, (60, 65, 69)), (48, (60, 64, 67))]; MARCHE = [74, 0, 0, 74, 77, 0, 76, 74, 70, 0, 0, 0, 74, 0, 72, 0, 69, 0, 0, 72, 77, 0, 76, 0, 72, 0, 0, 0, 76, 0, 0, 0]
def clameur(d, seed=1):                        # foule : beaucoup de voix désaccordées, sans souffle
    r = np.random.default_rng(seed); n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for i in range(34):
        f0 = r.uniform(105, 215); a = r.uniform(0, d * .35); g = np.clip((t - a) / .15, 0, 1) * np.clip((a + r.uniform(.7, 1.3) * d * .6 - t) / .4, 0, 1); ph = 2 * np.pi * np.cumsum(f0 * (1 + .1 * np.sin(np.pi * np.clip((t - a) / d, 0, 1)) + .012 * np.sin(2 * np.pi * r.uniform(4, 8) * t))) / SR; s += g * sum(np.sin(ph * h) * np.exp(-((f0 * h - 720) / 330) ** 2) + .5 * np.sin(ph * h) * np.exp(-((f0 * h - 1150) / 260) ** 2) for h in range(2, 11))
    return s / (np.abs(s).max() + 1e-9)
def caisse(d=.12):                             # caisse claire de régiment
    t = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * 190 * t) * np.exp(-t * 40) + .5 * filt(rng.normal(size=len(t)), 900, 5000) * np.exp(-t * 34)
def hennissement():
    d = 1.15; t = np.arange(int(d * SR)) / SR; f0 = np.interp(t, [0, .12, .35, 1.15], [620, 1150, 980, 430]) * (1 + .09 * np.sin(2 * np.pi * 13 * t) * np.clip(t * 4, 0, 1)); ph = 2 * np.pi * np.cumsum(f0) / SR; return (np.sin(ph) + .55 * np.sin(2 * ph) + .3 * np.sin(3 * ph) + .12 * np.sin(5 * ph)) * np.clip(t / .05, 0, 1) * np.clip((d - t) / .5, 0, 1) * (.75 + .25 * np.sin(2 * np.pi * 26 * t))
# renforts : marche pleine d'espoir
section(0, chef - .2, HERO, True, MARCHE, .95)
for i, (n, d) in enumerate(((62, .2), (62, .2), (69, .8))): add(m, brass(n, d) + brass(n - 5, d) * .7, t34 + (0, .2, .4)[i], .1)
# suspense : bourdon et roulement qui monte jusqu'au nom
add(m, pad((38, 45, 50, 53), nap - chef + .2), chef, .22); add(m, boom(), chef, .6); t = chef + .6
while t < pse - .1: add(m, drum(50, .6), t, .5); t += b * 1.5
t = L[1]['e'] - .1
while t < nap - .03: u = (t - L[1]['e'] + .1) / (nap - L[1]['e'] + .1); add(m, caisse(), t, .1 + .42 * u); t += .068
# Napoléon 2 : fanfare et tambours de la garde, en ré majeur
CH3 = [(50, (62, 66, 69)), (55, (62, 67, 71)), (45, (61, 64, 69)), (50, (62, 66, 74))]; add(m, boom(), nap, 1)
for q in (50, 62, 66, 69, 74): add(m, brass(q, 1.1), nap, .07)
t = nap + .55
for n, d in ((69, .5), (74, .75), (74, .25), (74, .5), (78, .5), (76, .5), (74, .5), (81, 1.5), (78, .5), (74, 1)):
    if t + d * b > foe: break
    add(m, brass(n, d * b * .95) + .7 * brass(n - 8 if n > 74 else n - 5, d * b * .95) + .6 * brass(n - 12, d * b * .95), t, .12); t += d * b
t = nap + .1; i = 0
while t < foe - .15: add(m, caisse(), t, (.5, .16, .22, .34, .16, .22, .4, .2)[i % 8]); t += b / 4; i += 1
section(nap, foe - .1, CH3, True, None, .8)
# l'ennemi : grave et lourd, boucliers frappés en cadence
add(m, pad((38, 41, 45, 50), miss - foe + .3), foe, .24); add(m, boom(), foe, .9)
for i, (n, d) in enumerate(((50, .8), (53, .6), (49, 1.3))): add(m, brass(n, d) + brass(n - 12, d), foe + .15 + (0, .8, 1.4)[i], .12)
t = foe + .2
while t < miss: add(m, drum(48, .7), t, .75); add(m, drum(82, .25), t, .3); t += np.pi / 7.5 * 2
# l'appel
add(m, boom(), miss, .6); section(miss, end - 1.7, HERO, True, MARCHE, 1.05); t = tap; i = 0
while t < end - 1.7: add(m, caisse(), t, (.4, .14, .18, .28)[i % 4]); t += b / 4; i += 1
for n in (50, 62, 66, 69, 74): add(m, brass(n, 1.7), end - 1.7, .05); add(m, lute(n, 2), end - 1.7, .3)
add(m, boom(), end - 1.7, .5)
m = salle(m); fx = np.zeros(N + SR * 3); r = np.random.default_rng(4)
for i in range(12): add(fx, bell(74 + [0, 2, 4, 7, 9][i % 5] + 12 * (i // 5), .3), new + .75 + i / 11 * (w(0, 'sommes') - .45 - new), .1)
t = new                                       # course des renforts
while t < w(0, 'sommes'): add(fx, drum(r.uniform(85, 130), .09), t, r.uniform(.12, .3)); t += r.uniform(.05, .11)
add(fx, clameur(1.5, 1), t34 + .1, .3); add(fx, bell(86, .9) + bell(90, .9), pse, .14); add(fx, clameur(2.6, 2), nap + .1, .55); add(fx, hennissement(), L[2]['e'] + .6, .2); add(fx, clameur(1.8, 6), foe + .1, .3); add(fx, boom(), s66, .7)
for i in range(22): add(fx, bell(62 + i // 2, .18), miss + .5 + i * .036, .05)
add(fx, bell(81, .8) + bell(88, .8), tap, .14); add(fx, clameur(2.2, 7), tap + .1, .45)
for i in range(33): add(fx, bell(74 + [0, 2, 4, 7, 9][i % 5] + 12 * (i // 17), .25), tap + i * .048, .045)
q = np.arange(N) / SR; mixer(m, fx, 1 + .7 * np.clip((q - nap) / .1, 0, 1) * np.clip((foe - q) / .3, 0, 1))
