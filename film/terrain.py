"""Champ de dunes procédural : hauteur(x, y) en mètres."""
import numpy as np
from scipy.ndimage import map_coordinates
_r = np.random.default_rng(11)
_L = [_r.standard_normal((256, 256)) for _ in range(6)]

def noise(x, y, k, i=0):
    s = np.shape(x)
    c = np.stack([np.ravel(x) / k + 71.3 * i, np.ravel(y) / k + 37.7 * i])
    return map_coordinates(_L[i % 6], c, order=3, mode='grid-wrap').reshape(s)

def _dune(u, crest=.70):
    p = u - np.floor(u)
    a = np.clip(p / crest, 0, 1); b = np.clip((1 - p) / (1 - crest), 0, 1)
    return np.where(p < crest, a**1.35 * (1 - .18 * a**3) / .82, b**1.12)

def raw(x, y):
    w = 46 * noise(x, y, 170, 0) + 14 * noise(x, y, 60, 1)
    amp = np.clip(.75 + .35 * noise(x, y, 260, 2), .25, 1.4)
    h = 19 * amp * _dune((y + w) / 128)
    w2 = 11 * noise(x, y, 38, 3) + .25 * x
    h2 = _dune((y + w2 + .3 * w) / 31, .74)
    h = h + 1.5 * h2 * np.clip(.5 + .6 * noise(x, y, 90, 4), 0, 1.3)
    h = h + .10 * noise(x, y, 4.5, 5) + 7 * noise(x, y, 600, 1)
    d = np.hypot(x, y)
    m = np.clip((d - 2600) / 2200, 0, 1)
    r = 1 - np.abs(noise(x, y, 900, 2)) * .9
    r2 = 1 - np.abs(noise(x, y, 260, 3))
    return h + m * np.clip(r * 330 + r2 * 60 - 130, 0, None)

def _pick():
    g = np.arange(-900, 900, 6.)
    X, Y = np.meshgrid(g, g, indexing='ij')
    H = raw(X, Y)
    from scipy.ndimage import maximum_filter
    pk = (H >= maximum_filter(H, 13)) & (np.abs(X) < 700) & (np.abs(Y) < 700)
    best = max(zip(*np.nonzero(pk)), key=lambda t: H[t])
    x0, y0 = g[best[0]], g[best[1]]
    yy = np.arange(-10, 10, .05); hh = raw(np.full_like(yy, x0), y0 + yy)
    return x0, y0 + yy[np.argmax(hh)]
OX, OY = _pick()
H0 = float(raw(np.array([OX]), np.array([OY]))[0])

def height(x, y):
    x = np.asarray(x, float); y = np.asarray(y, float)
    return raw(x + OX, y + OY) - H0

def crest_y(x, y0=0., span=6):
    """y de la crête la plus proche, à x donné."""
    yy = y0 + np.arange(-span, span, .04)
    return yy[np.argmax(height(np.full_like(yy, x), yy))]
