"""Bande-son de l'épisode 3. Usage : son3.py <dossier voix> <timing.json> <sortie.wav>"""
import instruments, re
from instruments import *
m, b = instruments.m, instruments.b
w = lambda l, r: next(x['s'] for x in T['words'] if x['l'] == l and re.search(r, x['w'], re.I))
nuit, atk, war, aube, camp, arm, chef = L[1]['s'] - .35, w(1, 'village') - .2, L[1]['e'] + .15, L[2]['s'] - .55, L[3]['s'] - .3, w(3, 'créer') - .15, L[4]['s'] - .35; end = T['end']; D0 = aube - war; k = lambda x: war + D0 * x
SAD = [(50, (62, 65, 69)), (46, (58, 62, 65)), (43, (55, 58, 62)), (45, (57, 61, 64))]; HERO = [(50, (62, 65, 69)), (46, (58, 62, 65)), (53, (60, 65, 69)), (48, (60, 64, 67))]
def cloche(n=50, d=3.2):
    t = np.arange(int(d * SR)) / SR; return sum(np.sin(2 * np.pi * f(n) * r * t) * a * np.exp(-t * q) for r, a, q in ((1, .8, 1.2), (2, 1, 1.6), (2.4, .6, 2), (3, .5, 2.6), (4.2, .35, 4), (5.4, .2, 6)))
def choc(seed):                                # lames qui se heurtent : sec, aigu, jamais deux fois pareil
    r = np.random.default_rng(seed); t = np.arange(int(.4 * SR)) / SR; h = r.uniform(.7, 1.45); return sum(np.sin(2 * np.pi * q * h * r.uniform(.96, 1.04) * t + r.uniform(0, 6)) * np.exp(-t * r.uniform(22, 48)) for q in (2130, 3170, 4390, 5630, 7010)) * .22 + filt(r.normal(size=len(t)), 2500, 9000) * np.exp(-t * 60) * .8
def clameur(d, seed=1):                        # foule : beaucoup de voix désaccordées, sans souffle
    r = np.random.default_rng(seed); n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for i in range(34):
        f0 = r.uniform(105, 215); a = r.uniform(0, d * .35); g = np.clip((t - a) / .15, 0, 1) * np.clip((a + r.uniform(.7, 1.3) * d * .6 - t) / .4, 0, 1); ph = 2 * np.pi * np.cumsum(f0 * (1 + .1 * np.sin(np.pi * np.clip((t - a) / d, 0, 1)) + .012 * np.sin(2 * np.pi * r.uniform(4, 8) * t))) / SR; s += g * sum(np.sin(ph * h) * np.exp(-((f0 * h - 720) / 330) ** 2) + .5 * np.sin(ph * h) * np.exp(-((f0 * h - 1150) / 260) ** 2) for h in range(2, 11))
    return s / (np.abs(s).max() + 1e-9)
# l'échec : luth et flûte tristes, coup sourd sur « vingt-deux »
section(0, nuit - .2, SAD, False, [74, 0, 0, 0, 72, 0, 70, 0, 69, 0, 0, 0, 0, 0, 0, 0] * 2, .8); add(m, boom(), w(0, 'vingt') + .3, .9)
# la nuit : bourdon et tambour qui approche
add(m, pad((38, 45, 50), war - nuit + .4), nuit, .22); t = nuit + .2; i = 0
while t < war - .1: add(m, drum(50, .6), t, .35 + .5 * (t - nuit) / (war - nuit)); t += b * (1 if t < atk else .5)
# la bataille : tambours lourds, cuivres en ré mineur, montée vers la fin
RIFF = [(50, 1), (50, .5), (53, .5), (55, 1), (53, 1), (50, 1), (50, .5), (57, .5), (56, 1), (53, 1)]; t = war; i = 0
add(m, boom(), war, 1)
while t < aube - .9:
    n, q = RIFF[i % 10]; u = 5 if t > k(.67) else 0; d = q * b * .95; add(m, brass(n + u, d) + brass(n + u - 12, d) + .5 * brass(n + u + 7, d), t, .105); add(m, pad((n + u, n + u + 3, n + u + 7), d + .15), t, .05); t += q * b; i += 1
t = war; i = 0
while t < aube - .6: add(m, drum(46 if i % 4 == 0 else 72 if i % 4 == 2 else 95, .5), t, (.85, .28, .6, .34)[i % 4]); t += b / 2; i += 1
for c in (k(.17), k(.34), k(.48), k(.67), k(.85)): add(m, boom(), c, .75)
add(m, boom(), aube - .3, 1.1); add(m, cloche(38, 4), aube - .3, .25)
# l'aube : presque le silence, flûte seule, glas
add(m, pad((38, 45, 53), camp - aube + .6), aube + .2, .1)
for i, (n, d) in enumerate(((69, 1), (72, .5), (74, 1.5), (72, .5), (70, .5), (69, 2), (65, 1), (67, .5), (69, 1.5), (64, .5), (65, .5), (62, 2.2))):
    t = aube + .5 + sum((1, .5, 1.5, .5, .5, 2, 1, .5, 1.5, .5, .5, 2.2)[:i]) * .72
    if t + d * .7 < camp + .3: add(m, flute(n, d * .7), t, .12)
for t in (aube + .3, w(2, 'tatox') + .1, L[2]['e'] + .35, L[2]['e'] + 2.6): add(m, cloche(45, 3), t, .13)
# l'hommage, puis la marche héroïque
section(camp + .2, arm - .1, SAD, False, None, .8); MARCHE = [74, 0, 0, 74, 77, 0, 76, 74, 70, 0, 0, 0, 74, 0, 72, 0, 69, 0, 0, 72, 77, 0, 76, 0, 72, 0, 0, 0, 76, 0, 0, 0]
add(m, boom(), arm, .7); section(arm, end - 1.6, HERO, True, MARCHE, 1.05)
for i, (n, d) in enumerate(((62, .2), (62, .2), (69, .7))): add(m, brass(n, d) + brass(n - 5, d) * .7, arm + (0, .2, .4)[i], .1)
for n in (50, 62, 65, 69, 74): add(m, brass(n, 1.6), end - 1.65, .05); add(m, lute(n, 2), end - 1.65, .3)
add(m, boom(), end - 1.65, .5)
m = salle(m); fx = np.zeros(N + SR * 3); r = np.random.default_rng(5)
t = nuit + .5                                 # le tocsin
while t < k(.3): add(fx, cloche(57, 1.6), t, .13); t += .62
t = k(.08); i = 0
while t < k(.99): add(fx, choc(i), t, r.uniform(.2, .55) * (1 if t < k(.85) else .45)); t += r.uniform(.12, .42); i += 1
add(fx, clameur(2.4, 1), war - .3, .5); add(fx, clameur(2.2, 2), k(.36), .3); add(fx, clameur(2.6, 3), k(.83), .5); add(fx, clameur(1.5, 4), arm + .1, .35); add(fx, clameur(1.6, 5), w(4, 'tête') - .05, .35)
for i in range(16):                           # flèches enflammées
    d = .35; q = np.arange(int(d * SR)) / SR; add(fx, np.sin(2 * np.pi * np.cumsum(np.linspace(1500, 500, len(q))) / SR) * np.sin(np.pi * q / d) ** 2, k(.35) + r.uniform(0, .9), .07); add(fx, drum(120, .15), k(.35) + .9 + r.uniform(0, .9), .3)
t = atk                                       # crépitement du feu : petits claquements secs
while t < camp:
    d = np.arange(int(.012 * SR)) / SR; add(fx, np.sin(2 * np.pi * r.uniform(700, 2600) * d) * np.exp(-d * 380), t, r.uniform(.04, .22) * (1 if t < aube else .5)); t += r.exponential(.035 if t < aube else .09)
for j, a in enumerate((.0, .16, .29, .38)): add(fx, bell(88, .9) + bell(93, .9), w(2, "n'est") + .1 + a, .13 / (j + 1))   # la couronne tombe
add(fx, bell(81, .8) + bell(88, .8), w(4, 'celui') - .1, .12); add(fx, bell(86, .8) + bell(90, .8), L[4]['e'] + .15, .12)
q = np.arange(N) / SR; mixer(m, fx, 1 + .95 * np.clip((q - war) / .15, 0, 1) * np.clip((aube + .1 - q) / .3, 0, 1))
