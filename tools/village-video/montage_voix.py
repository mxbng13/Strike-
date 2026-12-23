"""Monte la voix off : montage_voix.py <dossier> <timing.json> prise0 prise1 … → voix.wav + timing.json (mots calés)."""
import sys, json, re, difflib, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt, lfilter
D, OUT, *P = sys.argv[1:]; SR = 48000
TXT = ["Ce village a été créé en France.", "Il a une grande place, avec son marché, des moulins, et des champs.", "Et surtout, un immense château !", "Mais malheureusement, il ne contient pas de roi.",
       "Écris « Je veux devenir le roi » dans les commentaires, pour le diriger !", "Celui qui aura le plus de likes sera nommé roi,", "et il pourra choisir le nom de ce village !"]
GAP = [.9, 1.9, .55, 1.3, .9, .7, .4]; mots = json.load(open(D + '/mots.json')); norm = lambda s: re.sub(r"[^\w']", '', s.lower())
t = 0; parts = []; lines = []; words = []
for i, take in enumerate(P):
    f = f'c{i}_{take}.wav'; a, sr = sf.read(f'{D}/{f}'); a = resample_poly(a, SR // 1000, sr // 1000)
    e = np.convolve(np.abs(a), np.ones(960) / 960, 'same'); on = np.where(e > .012)[0]; i0 = max(0, on[0] - 1500); i1 = min(len(a), on[-1] + 4500); a = a[i0:i1].copy(); a[:400] *= np.linspace(0, 1, 400); a[-2400:] *= np.linspace(1, 0, 2400)
    a = sosfilt(butter(2, 75, 'high', fs=SR, output='sos'), a); a = a + .22 * sosfilt(butter(1, 3500, 'high', fs=SR, output='sos'), a)
    a *= .13 / np.sqrt(np.mean(a[np.abs(a) > .01] ** 2)); k = np.exp(-1 / (.02 * SR)); v = np.sqrt(lfilter([1 - k], [1, -k], a ** 2)) + 1e-6; a = a * np.minimum(1, (.13 / v) ** .45); a *= .14 / np.sqrt(np.mean(a[np.abs(a) > .01] ** 2)); a = np.tanh(a * 1.3) / 1.3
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
    words += [{'w': re.sub('[«»!]', '', w), 's': round(s + x[0], 3), 'e': round(s + x[1], 3), 'l': i} for w, x in zip(ws, T)]; t += dur
end = t + 3.6; out = np.zeros(int(end * SR))
for s, a in parts: i = int(s * SR); out[i:i + len(a)] += a
sf.write(D + '/voix.wav', out, SR)
W = lambda l, r, d: next((w['s'] for w in words if w['l'] == l and re.search(r, w['w'], re.I)), d); S = [l['s'] for l in lines]
cuts = [W(0, 'france', S[0]) - .12, lines[0]['e'] + .25, S[1] - .1, W(1, 'march', S[1]), W(1, 'moulin', S[1]), W(1, 'champ', S[1]), S[2] - .15, W(2, 'immense', S[2]), S[4] - .1, S[5] - .1, S[6] - .1]
json.dump({'end': round(end, 3), 'lines': lines, 'words': words, 'cuts': cuts, 'type': [W(4, 'veux', S[4]) - .35, W(4, 'roi', S[4]) + .2]}, open(OUT, 'w'), ensure_ascii=False)
print('durée', round(end, 1))
