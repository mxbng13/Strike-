"""Découpe une lecture complète en phrases : decoupe_voix.py <lecture.wav> <mots.json> <dossier> → c0_0.wav … + mots.json"""
import sys, json, re, difflib, numpy as np, soundfile as sf
F, MJ, D = sys.argv[1:]
src = open(__file__.replace('decoupe_voix', 'montage_voix'), encoding='utf8').read(); TXT = eval(re.search(r'TXT = (\[.*?\])\n', src, re.S).group(1))
norm = lambda s: re.sub(r"[^\w']", '', s.lower()); h = [w for w in json.load(open(MJ))[F.split('/')[-1]] if norm(w[0])]
ws = [(norm(w), i) for i, t in enumerate(TXT) for w in t.split() if norm(w)]
m = {}
for b in difflib.SequenceMatcher(None, [w for w, _ in ws], [norm(w[0]) for w in h], autojunk=False).get_matching_blocks():
    for q in range(b.size): m[b.a + q] = b.b + q
a, sr = sf.read(F); st = [0]
for i in range(1, len(TXT)):
    j = next(k for k, (_, l) in enumerate(ws) if l == i); assert j in m, ('début de phrase non reconnu', i); st.append(m[j])
cuts = [0]; e = np.convolve(np.abs(a), np.ones(sr // 50) / (sr // 50), 'same')
for k in st[1:]:
    x, y = int((h[k - 1][1] + .15) * sr), int((h[k][1] + .12) * sr); q = e[x:y]; low = np.where(q <= max(q.min() * 1.5, .002))[0]; cuts.append(x + int(low[len(low) // 2]))
cuts.append(len(a)); st.append(len(h)); out = {}
for i in range(len(TXT)):
    sf.write(f'{D}/c{i}_0.wav', a[cuts[i]:cuts[i + 1]], sr); o = cuts[i] / sr; out[f'c{i}_0.wav'] = [[w[0], w[1] - o, w[2] - o, w[3]] for w in h[st[i]:st[i + 1]]]
    print(i, round(o, 2), round((cuts[i + 1] - cuts[i]) / sr, 2), ' '.join(w[0] for w in h[st[i]:st[i + 1]]))
json.dump(out, open(D + '/mots.json', 'w'))
