"""Monte la voix off : montage_voix.py <épisode.json> <dossier> <timing.json> prise0 prise1 … → voix.wav + timing.json (mots calés)."""
import sys, json, re, difflib, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt, lfilter
EPJ, D, OUT, *P = sys.argv[1:]; SR = 48000
EP = json.load(open(EPJ, encoding='utf8')); TXT, GAP = EP['texte'], EP['pauses']; mots = json.load(open(D + '/mots.json')); norm = lambda s: re.sub(r"[^\w']", '', s.lower())
def propre(a):                            # coupe les silences, adoucit et égalise le volume
    e = np.convolve(np.abs(a), np.ones(960) / 960, 'same'); on = np.where(e > .012)[0]; i0 = max(0, on[0] - 1500); i1 = min(len(a), on[-1] + 4500); a = a[i0:i1].copy(); a[:400] *= np.linspace(0, 1, 400); a[-2400:] *= np.linspace(1, 0, 2400)
    a = sosfilt(butter(2, 75, 'high', fs=SR, output='sos'), a); a = a + .22 * sosfilt(butter(1, 3500, 'high', fs=SR, output='sos'), a)
    a *= .13 / np.sqrt(np.mean(a[np.abs(a) > .01] ** 2)); k = np.exp(-1 / (.02 * SR)); v = np.sqrt(lfilter([1 - k], [1, -k], a ** 2)) + 1e-6; a = a * np.minimum(1, (.13 / v) ** .45); a *= .14 / np.sqrt(np.mean(a[np.abs(a) > .01] ** 2)); a = np.tanh(a * 1.3) / 1.3
    return a, i0
t = 0; parts = []; lines = []; words = []
for i, take in enumerate(P):
    f = f'c{i}_{take}.wav'; a, sr = sf.read(f'{D}/{f}'); a = resample_poly(a, SR // 1000, sr // 1000)
    a, i0 = propre(a)
    t += GAP[i]; s = t; dur = len(a) / SR; parts.append((s, a)); lines.append({'s': round(s, 3), 'e': round(s + dur, 3)})
    # les mots affichés sont ceux du script, calés sur les temps reconnus
    ws = [w for w in TXT[i].replace('« ', '«').replace(' »', '»').replace(' !', '!').split()]; h = mots[f]; off = i0 / SR
    sm = difflib.SequenceMatcher(None, [norm(w) for w in ws], [norm(w[0]) for w in h]); T = [None] * len(ws)
    for b in sm.get_matching_blocks():
        for q in range(b.size): T[b.a + q] = (max(0, h[b.b + q][1] - off), min(dur, h[b.b + q][2] - off))
    print(i, f, round(dur, 2), 'mots calés %d/%d' % (sum(x is not None for x in T), len(T)))
    for j in range(len(T)):
        if T[j] is None:
            a0 = T[j - 1][1] if j else 0; n = next((q for q in range(j, len(T)) if T[q]), None); a1 = T[n][0] if n else dur; n = n or len(T); st = (a1 - a0) / (n - j); T[j] = (a0, a0 + st)
    h = SR // 50; e = np.sqrt(np.convolve(a ** 2, np.ones(h) / h, 'same'))   # un mot ne commence pas dans un silence : on attend que la voix reprenne
    for j, (p, q) in enumerate(T):
        i1, i2 = int(p * SR), int(q * SR); on = np.concatenate([[0], np.where(e[i1:i2] > .012)[0]]); d = np.diff(on)
        if len(d) and d.max() > .2 * SR and np.sum(d[:d.argmax()]) < .15 * SR: T[j] = (p + on[d.argmax() + 1] / SR, q)
    words += [{'w': re.sub('[«»!]', '', w), 's': round(s + x[0], 3), 'e': round(s + x[1], 3), 'l': i} for w, x in zip(ws, T)]; t += dur
if EP.get('nom'):                         # le nom du village (nom.wav), dit à la fin du roulement de tambour
    a, sr = sf.read(D + '/nom.wav'); a, _ = propre(resample_poly(a, SR // 1000, sr // 1000)); s = lines[1]['e'] + .78; parts.append((s, a)); n = EP['nom'].split(); d = len(a) / SR
    assert s + d < lines[2]['s'] - .3, 'nom trop long pour la pause'; k = next(q for q, w in enumerate(words) if w['l'] == 2); c = [sum(map(len, n[:q])) / sum(map(len, n)) for q in range(len(n) + 1)]
    words[k:k] = [{'w': w, 's': round(s + c[q] * d, 3), 'e': round(s + c[q + 1] * d, 3), 'l': 1} for q, w in enumerate(n)]; print('nom', round(s, 2), round(d, 2))
end = t + EP['fin']; out = np.zeros(int(end * SR))
for s, a in parts: i = int(s * SR); out[i:i + len(a)] += a
sf.write(D + '/voix.wav', out, SR)
T = {'end': round(end, 3), 'nom': EP.get('nom'), 'lines': lines, 'words': words}
if len(TXT) == 7 and 'veux' in TXT[4]:                         # épisode 1 : la frappe du commentaire (sons de clavier)
    W = lambda r: next(w['s'] for w in words if w['l'] == 4 and re.search(r, w['w'], re.I)); T['type'] = [W('veux') - .35, W('roi') + .2]
json.dump(T, open(OUT, 'w'), ensure_ascii=False)
print('durée', round(end, 1))
