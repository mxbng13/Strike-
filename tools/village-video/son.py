"""Bande-son de l'épisode 1. Usage : son.py <dossier voix> <timing.json> <sortie.wav>"""
import instruments
from instruments import *
m, b = instruments.m, instruments.b
sad, call, like, name = L[3]['s'] - .3, L[4]['s'] - .1, L[5]['s'] - .1, L[6]['s'] - .1
section(0, sad, CH, True, MEL)
add(m, pad((50, 57, 62, 65), call - sad + .6), sad, .17); [add(m, bell(n), sad + .2 + i * .62, .05) for i, n in enumerate((81, 77, 74, 69, 65)) if sad + .2 + i * .62 < call]
section(call, like, CH, False, None, .75); [add(m, drum(50, .7), call + i * b * 2, .4) for i in range(int((like - call) / b / 2) + 1)]
M2 = [78, 0, 78, 79, 81, 0, 78, 0, 79, 0, 78, 79, 83, 0, 81, 0, 76, 0, 78, 79, 81, 0, 76, 0, 78, 0, 76, 74, 74, 0, 0, 0]
section(like, T['end'] - 1.5, CH2, True, M2)
for i, (n, d) in enumerate(((69, .25), (69, .25), (74, .9))): add(m, brass(n, d) + brass(n - 5, d) * .7, like - .02 + (0, .25, .5)[i], .11)
for n in (62, 66, 69, 74): add(m, brass(n, 1.6), T['end'] - 1.55, .06); add(m, lute(n, 2), T['end'] - 1.55, .3)
add(m, boom(), T['end'] - 1.55, .4)
m = salle(m)
fx = np.zeros(N + SR * 3)
add(fx, boom(), sad + .1, .5)
q = np.arange(int(.03 * SR)) / SR; key = filt(rng.normal(size=len(q)), 1500, 7000) * np.exp(-q * 220)
for i in range(22): add(fx, key, T['type'][0] + (T['type'][1] - T['type'][0]) * i / 22 + rng.uniform(-.01, .01), .3)
add(fx, bell(88, .9) + bell(93, .9), T['type'][1] + .15, .09)
for i in range(12): add(fx, boom(), like + .25 + i * .62 + .02, .2)
mixer(m, fx)
