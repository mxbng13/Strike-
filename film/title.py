"""Carton de titre. usage: title.py dossier [frames...]"""
import numpy as np, cv2, sys, os
from PIL import Image, ImageDraw, ImageFont
EP = os.environ.get('EPISODE', '')      # ex. « ÉPISODE 1  —  LE SIGNAL » : sous-titre, sans flash
W, H, N = 1920, 804, 134 if EP else 74; out = sys.argv[1]; os.makedirs(out, exist_ok=True)
TXT = "L’ÉVEIL"; F = ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Light.otf', 300)
def text(tr):
    ws = [F.getlength(c) for c in TXT]; tk = [tr * (.38 if '’' in TXT[i:i + 2] else 1) for i in range(len(TXT))]; tot = sum(ws) + sum(tk[:-1]); im = Image.new('L', (W * 2, H * 2)); d = ImageDraw.Draw(im); x = W - tot / 2
    pos = []
    for c, w, tr in zip(TXT, ws, tk): d.text((x, H + 105), c, font=F, fill=255, anchor='ls'); pos.append((x + w / 2) / 2); x += w + tr
    return np.asarray(im).astype('f4') / 255, pos
sm = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
q = np.random.default_rng(4); P = q.random((260, 3)); V = q.normal(size=(260, 2)) * [.018, .008] + [.02, -.012]
yy, xx = np.mgrid[0:H, 0:W].astype('f4'); r = np.hypot((xx - W / 2) / W, (yy - H / 2) / H * .55)
for f in map(int, sys.argv[2:] or range(N)):
    t = f / 24; T, pos = text(150 + 26 * t); T = cv2.resize(T, (W, H), interpolation=cv2.INTER_AREA)
    rev = np.ones(W, 'f4')                       # chaque lettre s'allume du centre vers les bords
    e = sm(0, .55, t - .10 - np.abs(np.arange(W) / W - .5) * .9); T = T * e[None]
    if EP:
        im_ = Image.new('L', (W, H)); d_ = ImageDraw.Draw(im_); f2 = F.font_variant(size=34); x_ = (W - sum(f2.getlength(c) + 13 for c in EP) + 13) / 2
        for c in EP: d_.text((x_, 565), c, font=f2, fill=255, anchor='ls'); x_ += f2.getlength(c) + 13
        T = T + np.asarray(im_).astype('f4') / 255 * .62 * sm(1.3, 2.3, t)
    s = np.exp(-((xx + (yy - H / 2) * .4 - W * (-.1 + 1.3 * sm(.5, 2.4, t))) / 130)**2)      # éclat qui balaie le titre
    warm, cyan = np.array([1., .90, .78], 'f4'), np.array([.25, .65, 1.], 'f4'); h0 = np.exp(-t * 1.8)
    col = warm * (1 - .75 * h0) + cyan * .75 * h0
    im = T[..., None] * col * (.80 + 1.7 * s[..., None] + 3.5 * h0)
    small = cv2.resize(im, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    gl = .22 * cv2.GaussianBlur(small, (0, 0), 3) + .16 * cv2.GaussianBlur(small, (0, 0), 14) + .12 * cv2.GaussianBlur(small, (0, 0), 42)
    gl += cv2.GaussianBlur(small, (0, 0), sigmaX=60, sigmaY=1.6) * cyan * .16; im = im + cv2.resize(gl, (W, H), interpolation=cv2.INTER_CUBIC)
    dust = np.zeros((H, W), 'f4')
    for (a, b, c), v in zip(P, V):
        x, y = ((a + v[0] * t * (1 + 3 * c)) % 1) * W, ((b + v[1] * t * (1 + 3 * c)) % 1) * H; cv2.circle(dust, (int(x * 16), int(y * 16)), int((.7 + 2.2 * c**6) * 16), .10 + .35 * c**3 * (.6 + .4 * np.sin(9 * a + 5 * t)), -1, cv2.LINE_AA, 4)
    dust = cv2.GaussianBlur(dust, (0, 0), 1.1); im = im + dust[..., None] * (warm * .5 + cyan * h0 * 1.2) * np.exp(-r * 2.2)[..., None]
    fl = 0. if EP else np.exp(-f / 3.6); im = im + fl * 5. * np.array([.72, .95, 1.1], 'f4') * np.exp(-(r / (.16 + .8 * fl + 1e-3))**2)[..., None] + .02 * np.exp(-(r / .3)**2)[..., None] * cyan
    if f < 2 and not EP: im += 3
    x = (1 - np.exp(-1.35 * im))**(1 / 1.7) * (1 - (sm(4.5, 5.45, t) if EP else sm(2.35, 3.0, t)))
    g = np.random.default_rng(f); x = x + cv2.GaussianBlur(g.standard_normal((H, W, 1)).astype('f4'), (0, 0), .8)[..., None] * .010
    cv2.imwrite(f'{out}/T_{f + 1:04d}.png', (np.clip(x, 0, 1) * 255 + .5).astype('u1')[..., ::-1])
