"""Bande-son de l'épisode 2. Usage : son2.py <dossier voix> <timing.json> <sortie.wav>"""
import instruments, re
from instruments import *
m, b = instruments.m, instruments.b
w = lambda l, r: next(x['s'] for x in T['words'] if x['l'] == l and re.search(r, x['w'], re.I))
crown, name, drop, war, arm, cent, dem, abo = w(0, 'tatox'), L[1]['s'] - .15, L[1]['e'] + .75, L[2]['s'] - .35, L[3]['s'] - .15, w(3, 'cent') - .1, w(3, 'avant') - .1, L[4]['s'] - .1; end = T['end']
FETE = [78, 0, 78, 79, 81, 0, 78, 0, 79, 0, 78, 79, 83, 0, 81, 0, 76, 0, 78, 79, 81, 0, 76, 0, 78, 0, 76, 74, 74, 0, 0, 0]
section(0, L[1]['e'], CH2, True, FETE)
for i, (n, d) in enumerate(((69, .2), (69, .2), (74, .8))): add(m, brass(n, d) + brass(n - 5, d) * .7, crown - .4 + (0, .2, .4)[i], .1)
t = L[1]['e'] + .1                           # roulement de tambour avant le nom
while t < drop: add(m, drum(95, .22), t, .1 + .3 * (t - L[1]['e']) / .75); t += .065
for n in (62, 66, 69, 74, 78): add(m, brass(n, 1.5), drop, .05); add(m, lute(n, 2), drop, .3)
add(m, boom(), drop, .5); section(drop + .3, war - .2, CH2, False, None, .7)
# guerre : bourdon grave, cor et tambours lourds
add(m, pad((38, 45, 50, 53), arm - war + .5), war, .24); add(m, boom(), war, .8)
for i, (n, d) in enumerate(((50, .7), (57, 1.1))): add(m, brass(n, d) + brass(n - 12, d), war + .1 + i * .7, .13)
t = war + 1.2
while t < arm - .1: add(m, drum(48, .7), t, .75); add(m, drum(60, .4), t + b * .75, .4); t += b * 1.5
# l'armée se forme, puis le compte à rebours
HERO = [(50, (62, 65, 69)), (46, (58, 62, 65)), (53, (60, 65, 69)), (48, (60, 64, 67))]
MARCHE = [74, 0, 0, 74, 77, 0, 76, 74, 70, 0, 0, 0, 74, 0, 72, 0, 69, 0, 0, 72, 77, 0, 76, 0, 72, 0, 0, 0, 76, 0, 0, 0]
section(arm, end - 1.6, HERO, True, MARCHE, 1.05)
for i, (n, d) in enumerate(((62, .2), (62, .2), (69, .7))): add(m, brass(n, d) + brass(n - 5, d) * .7, cent + (0, .2, .4)[i], .1)
for n in (50, 62, 65, 69, 74): add(m, brass(n, 1.6), end - 1.65, .05); add(m, lute(n, 2), end - 1.65, .3)
add(m, boom(), end - 1.65, .5)
m = salle(m); fx = np.zeros(N + SR * 3)
add(fx, bell(86, 1.2) + bell(90, 1.2), crown + .1, .12); add(fx, boom(), w(2, 'guerre'), .8)
for i in range(100):                          # une note par chevalier, de plus en plus aiguë
    u = next(k / 400 for k in range(401) if (k / 400) ** 2 * (3 - k / 200) >= (i + .5) / 100)
    if i % 4 == 0: add(fx, bell(74 + [0, 2, 4, 7, 9][i // 4 % 5] + 12 * (i // 50), .25), arm + .35 + u * (cent + .15 - arm - .35), .05)
t = dem
while t < abo: add(fx, bell(96, .08), t, .12); t += .5
add(fx, bell(81, .8) + bell(88, .8), L[4]['e'] + .5, .12)
mixer(m, fx)
