"""Post-production : volumétrie, rayons, bloom, optique, étalonnage. usage: post.py entree sortie plan [frames...]"""
import numpy as np, cv2, json, sys, os, math, OpenEXR, glob
from numba import njit, prange, set_num_threads
from scipy.ndimage import gaussian_filter
C = os.environ['FILM_CACHE']; HM = np.load(C + '/hmap.npy')
_r = np.random.default_rng(2)
N3 = gaussian_filter(_r.standard_normal((96, 96, 96)).astype('f4'), .85, mode='wrap'); N3 /= N3.std()
@njit(fastmath=True, inline='always')
def tri(N, x, y, z):
    fx, fy, fz = math.floor(x), math.floor(y), math.floor(z); x -= fx; y -= fy; z -= fz
    i, j, k = int(fx) % 96, int(fy) % 96, int(fz) % 96; a, b, c = (i + 1) % 96, (j + 1) % 96, (k + 1) % 96
    p = (N[i, j, k] * (1 - x) + N[a, j, k] * x) * (1 - y) + (N[i, b, k] * (1 - x) + N[a, b, k] * x) * y
    q = (N[i, j, c] * (1 - x) + N[a, j, c] * x) * (1 - y) + (N[i, b, c] * (1 - x) + N[a, b, c] * x) * y
    return p * (1 - z) + q * z
@njit(parallel=True, fastmath=True)
def march(Zd, M, tx, ty, N, H, sun, t, base, hs, gnd, shock, rc, eng, suncol, amb, far, steps):
    h, w = Zd.shape; out = np.zeros((h, w, 4), np.float32)
    for v in prange(h):
        for u in range(w):
            cx = (2 * (u + .5) / w - 1) * tx; cy = (1 - 2 * (v + .5) / h) * ty; L = math.sqrt(cx * cx + cy * cy + 1)
            dx = (M[0, 0] * cx + M[0, 1] * cy - M[0, 2]) / L; dy = (M[1, 0] * cx + M[1, 1] * cy - M[1, 2]) / L; dz = (M[2, 0] * cx + M[2, 1] * cy - M[2, 2]) / L
            D = min(Zd[v, u] * L, far); cs = dx * sun[0] + dy * sun[1] + dz * sun[2]
            g = .62; ph = .30 * (1 - g * g) / (1 + g * g - 2 * g * cs)**1.5 * .25 + .10
            q = math.sin(u * 12.9898 + v * 78.233 + t * 37.7) * 43758.5453; jit = q - math.floor(q)
            Tg = 1.; Dg = min(D, 170.)                 # sable soufflé au ras du sol, pas fins
            if gnd > 0 and dz < .12:
                p = 1.
                for s in range(110):
                    n = p * 1.0483; ds = min(n, Dg) - p
                    if ds <= 0: break
                    d = p + ds * jit; x = M[0, 3] + dx * d; y = M[1, 3] + dy * d; z = M[2, 3] + dz * d
                    X = (x + 500) * 2; Y = (y + 500) * 2; i = int(X); j = int(Y); fx = X - i; fy = Y - j
                    zr = z - ((H[i, j] * (1 - fx) + H[i + 1, j] * fx) * (1 - fy) + (H[i, j + 1] * (1 - fx) + H[i + 1, j + 1] * fx) * fy)
                    if zr < 5:
                        a = tri(N, x * .10 - t * .95, y * .30 + t * .35, z * .5) + .6 * tri(N, x * .33 - t * 3.1, y * .9 + t * 1.1, z * 1.6 + 5) + .35 * tri(N, x * 1.1 - t * 8., y * 2.6 + t * 2., z * 4.)
                        Tg *= math.exp(-ds * gnd * max(0., a - .15) * (math.exp(-max(zr, 0) / .38) + .10 * math.exp(-max(zr, 0) / 1.8)) * math.exp(-(d / 60)**2))
                    p = n
            T = 1.; r = 0.; gg = 0.; b = 0.; p = .6
            K = (D / p)**(1. / steps) if D > p else 1.
            for s in range(steps):
                n = p * K; ds = n - p
                if ds <= 0: break
                d = p + ds * jit; x = M[0, 3] + dx * d; y = M[1, 3] + dy * d; z = M[2, 3] + dz * d
                den = base * math.exp(-max(z + 12, 0) / hs)
                qx, qy, qz = x - rc[0], y - rc[1], z - rc[2]; ir = eng / (1 + (qx * qx + qy * qy + qz * qz) / 160000.)
                A = 1 - math.exp(-den * ds); f = T * A
                r += f * (suncol[0] * ph + amb[0] + .16 * ir); gg += f * (suncol[1] * ph + amb[1] + .52 * ir); b += f * (suncol[2] * ph + amb[2] + 1. * ir)
                T *= 1 - A; p = n
                if T < .01: break
            if shock > 0:                              # mur de poussière : pas uniformes dans la coquille
                wd = 26 + shock * .06; dc = math.sqrt((M[0, 3] - rc[0])**2 + (M[1, 3] - rc[1])**2)
                d0 = max(.5, (dc - shock - 1.5 * wd)); d1 = min(D, max(d0, dc - shock + 9 * wd)); Ns = 90; ds = (d1 - d0) / Ns
                if ds > 0:
                    Ts = 1.; sr = 0.; sg = 0.; sb = 0.
                    for s in range(Ns):
                        d = d0 + (s + jit) * ds; x = M[0, 3] + dx * d; y = M[1, 3] + dy * d; z = M[2, 3] + dz * d
                        if z > 260: continue
                        rr = math.sqrt((x - rc[0])**2 + (y - rc[1])**2); e = rr - shock
                        a = 1 + 1.25 * (tri(N, x * .016, y * .016 + t * .5, z * .022 - t * .7) + .6 * tri(N, x * .05, y * .05 + t * 1.4, z * .06 - t * 1.6) + .35 * tri(N, x * .16, y * .16 + t * 3, z * .17 - t * 3))
                        pr = math.exp(-(e / wd)**2) if e > 0 else math.exp(e / (3.2 * wd))
                        hh = 22 + 34 * math.exp(-(e / wd)**2) + 15 * a
                        den = .055 * max(0., a) * pr * math.exp(-(max(z + 14, 0.) / hh)**2)
                        if den <= 0: continue
                        A = 1 - math.exp(-den * ds); f = Ts * A; Ts *= 1 - A
                        hz = max(0., min(1., (z + 14) / (1.6 * hh)))       # crête éclairée, base sombre
                        lp = (.25 + 1.2 * hz) * eng * .33
                        sr += f * (suncol[0] * ph * .5 * (.15 + hz) + .06 + .34 * lp); sg += f * (suncol[1] * ph * .5 * (.15 + hz) + .045 + .50 * lp); sb += f * (suncol[2] * ph * .5 * (.15 + hz) + .04 + .62 * lp)
                    r = r * (.5 + .5 * Ts) + sr; gg = gg * (.5 + .5 * Ts) + sg; b = b * (.5 + .5 * Ts) + sb; T *= Ts
            ir = eng * .055; e = 1 - Tg; w0 = ph * 1.6
            out[v, u, 0] = r * Tg + e * (suncol[0] * w0 + amb[0] + .16 * ir); out[v, u, 1] = gg * Tg + e * (suncol[1] * w0 + amb[1] + .52 * ir)
            out[v, u, 2] = b * Tg + e * (suncol[2] * w0 + amb[2] + ir); out[v, u, 3] = T * Tg
    return out
def blur(a, s):
    k = 1
    while s / k > 6 and k < 32: k *= 2
    q = cv2.resize(a, None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA) if k > 1 else a
    q = cv2.GaussianBlur(q, (0, 0), s / k, borderType=cv2.BORDER_REPLICATE)
    return cv2.resize(q, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_CUBIC) if k > 1 else q
def rays(a, c, n=6, z=.86):
    """flou radial vers une source écran c (px)"""
    q = cv2.resize(a, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); c = (c[0] / 2, c[1] / 2); s = z**(1 / 2**(n - 1)) if False else .995
    for i in range(n):
        M = np.float32([[s, 0, c[0] * (1 - s)], [0, s, c[1] * (1 - s)]])
        q = .5 * (q + cv2.warpAffine(q, M, (q.shape[1], q.shape[0]), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)); s = s * s
    return cv2.resize(q, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR)
def tone(x):   # courbe filmique (Hable-ACES) avec désaturation des hautes lumières
    A = np.array([[.59719, .35458, .04823], [.07600, .90834, .01566], [.02840, .13383, .83777]], 'f4'); B = np.array([[1.60475, -.53108, -.07367], [-.10208, 1.10813, -.00605], [-.00327, -.07276, 1.07602]], 'f4')
    x = x @ A.T; x = (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .4329510) + .238081); return np.clip(x @ B.T, 0, 1)
P = dict(
    A=dict(exp=.72, base=1 / 3000., hs=150., gnd=.12, sun=(5.2, 2.6, 1.15), amb=(.30, .23, .22), far=9000.),
    B=dict(exp=1.0, base=1 / 3500., hs=120., gnd=0., sun=(4.2, 2.1, 1.), amb=(.26, .22, .22), far=6000.),
    C=dict(exp=.50, base=1 / 5200., hs=170., gnd=.055, sun=(4.6, 2.2, .95), amb=(.26, .19, .19), far=7000.))
P |= dict(
    P=dict(exp=1.0, base=0., hs=100., gnd=0., sun=(0., 0., 0.), amb=(0., 0., 0.), far=1.),
    D=dict(exp=.70, base=1 / 1500., hs=120., gnd=.07, sun=(5.2, 2.6, 1.15), amb=(.30, .23, .22), far=9000.),
    E=dict(exp=1.0, base=1 / 3000., hs=120., gnd=0., sun=(5.2, 2.6, 1.15), amb=(.28, .22, .22), far=6000.),
    F=dict(exp=.85, base=1 / 3500., hs=120., gnd=0., sun=(4.2, 2.1, 1.), amb=(.26, .22, .22), far=6000.),
    G=dict(exp=.56, base=1 / 3600., hs=190., gnd=0., sun=(4.6, 2.2, .95), amb=(.26, .19, .19), far=7000.),
    H=dict(exp=1.05, base=1 / 2600., hs=120., gnd=.0, sun=(.35, .16, .10), amb=(.022, .030, .045), far=7000.))
def load(src):
    ch = {k: c for q in OpenEXR.File(src).parts for k, c in q.channels.items()}; img = [ch[k].pixels for k in ch if 'Combined' in k][0][..., :3].astype('f4')
    Z = [ch[k].pixels for k in ch if k.endswith('.Z')][0].astype('f4'); return np.minimum(np.nan_to_num(img, posinf=300), 300), (Z[..., 0] if Z.ndim == 3 else Z), json.load(open(src[:-4] + '.json'))
def between(a, b):
    """image médiane entre deux rendus voisins, par flot optique bidirectionnel"""
    A, B = load(a), load(b); g = [(np.clip(tone(X[0] * .6), 0, 1)**(1 / 2.2) * 255).astype('u1') for X in (A, B)]; g = [cv2.cvtColor(x, cv2.COLOR_RGB2GRAY) for x in g]
    D = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); D.setFinestScale(1); ab, ba = D.calc(g[0], g[1], None), D.calc(g[1], g[0], None)
    h, w = g[0].shape; xx, yy = np.meshgrid(np.arange(w, dtype='f4'), np.arange(h, dtype='f4'))
    wp = lambda X, F, i=cv2.INTER_LINEAR: cv2.remap(X, xx - F[..., 0] * .5, yy - F[..., 1] * .5, i, borderMode=cv2.BORDER_REPLICATE)
    ia, ib = wp(A[0], ab), wp(B[0], ba); za, zb = wp(A[1], ab, cv2.INTER_NEAREST), wp(B[1], ba, cv2.INTER_NEAREST)
    ea = np.abs(wp(ab, ab) + wp(ba, ab)).sum(-1); eb = np.abs(wp(ba, ba) + wp(ab, ba)).sum(-1)     # cohérence aller-retour
    wa = (np.exp(-.5 * ea) + 1e-3); wb = (np.exp(-.5 * eb) + 1e-3); q = (wa / (wa + wb)).astype('f4'); q = cv2.GaussianBlur(q, (0, 0), 1.5)
    # zones fixes (crête devant le vortex) : si les images non déformées concordent mieux, on les moyenne
    lum = lambda x: cv2.GaussianBlur(np.clip(tone(np.maximum(x, 0) * .6), 0, 1)**(1 / 2.2), (0, 0), 1.2)
    ew, es = np.abs(lum(ia) - lum(ib)).sum(-1), np.abs(lum(A[0]) - lum(B[0])).sum(-1)
    st = cv2.GaussianBlur(np.clip((ew - es) / .05 + .5 * (es < .02), 0, 1).astype('f4'), (0, 0), 1.2)[..., None]
    im = (ia * q[..., None] + ib * (1 - q[..., None])) * (1 - st) + .5 * (A[0] + B[0]) * st
    J = dict(A[2]); 
    for k in ('lens', 'f', 'lit', 'core', 'open'): J[k] = (A[2][k] + B[2][k]) / 2
    J['f'] = int(round(J['f']))
    J['m'] = ((np.array(A[2]['m']) + np.array(B[2]['m'])) / 2).tolist(); return im, np.where(q > .5, za, zb), J
def frame(src, dst, shot):
    img, Z, J = between(*src) if isinstance(src, tuple) else load(src); p = P[shot]; h, w = Z.shape; f = J['f']; k = w / 1920; t = f / 24
    if shot in 'EFH': Z = np.exp(cv2.GaussianBlur(cv2.medianBlur(np.log(np.clip(Z, .01, 9e4)).astype('f4'), 5), (0, 0), 4 * k))   # profondeur lissée (flou optique)
    M = np.array(J['m']); tx = 18 / J['lens']; ty = tx * h / w
    img = np.nan_to_num(img, posinf=300); img = np.minimum(img, 300)
    shock = 0.; rc = np.zeros(3); eng = 0.
    if J['ring']:
        rc = np.array(J['ring'], float); eng = 1.1 * J['lit'] * .12 + 1.0 * J['core'] + 1.5 * J['open']
        if shot == 'C' and f > 60: shock = 60 + 1640 * ((f - 60) / 44)**1.35
    fog = march(Z, M, tx, ty, N3, HM, np.array(J['sun']), t, p['base'], p['hs'], p['gnd'], shock, rc, eng, np.array(p['sun']), np.array(p['amb']), p['far'], 36)
    fog = cv2.GaussianBlur(fog, (0, 0), .85)                 # anti-crénelage des bords de brume
    img = img * fog[..., 3:] + fog[..., :3]
    def proj(d, pt=False):
        q = np.linalg.inv(M) @ np.array([*d, 1. if pt else 0.]); return None if q[2] >= 0 else ((q[0] / -q[2] / tx * .5 + .5) * w, (.5 - q[1] / -q[2] / ty * .5) * h)
    # rayons crépusculaires
    if shot not in 'BP':
        br = np.minimum(np.maximum(img - 2.2, 0), 14)
        s = proj(J['sun'])
        if s: img = img + rays(br, s, 7) * .045
        if J['open'] > 0 or J['core'] > 0:
            cyan = np.minimum(np.maximum(img[..., 2:] - 1.1, 0), 8) * np.array([.16, .55, 1.], 'f4'); img = img + rays(cyan, proj(rc, True), 7) * (.10 * J['core'] + .15 * J['open'])
    # optique : bloom, halation, traînée anamorphique
    c = np.minimum(img, 60.); hi = np.maximum(c - 1.2, 0)
    img = img * .90 + .05 * blur(c, 5 * k) + .035 * blur(c, 22 * k) + .022 * blur(c, 80 * k) + .012 * blur(c, 220 * k) + .05 * blur(np.minimum(hi, 10), 9 * k) * np.array([1.5, .5, .25], 'f4')
    st = np.minimum(np.maximum(c - 3.5, 0), 26); q = cv2.resize(st, (w // 4, h), interpolation=cv2.INTER_AREA)
    q = cv2.GaussianBlur(q, (0, 0), sigmaX=70 * k, sigmaY=1.3 * k) + .6 * cv2.GaussianBlur(q, (0, 0), sigmaX=18 * k, sigmaY=.9 * k)
    q = np.maximum(cv2.resize(q, (w, h)), 0); cool = np.maximum(q[..., 2:] - .75 * q[..., :1], 0); warm = q[..., :1]
    img = img + cool * np.array([.05, .20, .42], 'f4') * dict(E=.5, F=.18, G=.16, H=.22).get(shot, 1.) + warm * np.array([.045, .020, .010], 'f4')
    if shot == 'C' and f > 92:                       # l'onde nous atteint : éblouissement
        a = ((f - 92) / 20)**2; img = img * (1 + 5 * a) + a * np.array([1.6, 3.4, 4.4], 'f4')
    # vignettage + aberration chromatique
    yy, xx = np.mgrid[0:h, 0:w].astype('f4'); nx, ny = (xx / w - .5) * 2, (yy / h - .5) * 2; r2 = nx * nx + (ny * h / w * 1.6)**2
    img = img * (1 / (1 + .30 * r2)**1.6)[..., None]
    for i, e in ((0, 1.0008), (2, .9992)):
        img[..., i] = cv2.warpAffine(img[..., i], np.float32([[e, 0, w / 2 * (1 - e)], [0, e, h / 2 * (1 - e)]]), (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    x = tone(np.maximum(img, 0) * p['exp'] * 1.0); x = x**(1 / 2.2)
    # étalonnage : ombres sarcelle, hautes lumières ambre, contraste doux
    L = x @ np.array([.2126, .7152, .0722], 'f4'); L = L[..., None]
    x = x + (1 - L)**3 * np.array([-.012, .004, .016], 'f4') + L**2 * (1 - L) * np.array([.05, .012, -.045], 'f4')
    if shot in 'CDEFGH': x = np.clip((x - .035) / .965, 0, 1)**1.10   # noirs plus denses
    x = L + (x - L) * 1.14; x = np.clip(x, 0, 1); x = x + .34 * (x * x * (3 - 2 * x) - x)
    # netteté fine + grain argentique
    x = x + .35 * (x - cv2.GaussianBlur(x, (0, 0), 1.0 * k))
    if w < 1920 and not os.environ.get('NATIVE'):    # agrandissement avant le grain, pour un grain natif
        w, h, k = 1920, 804, 1.; x = cv2.resize(x, (w, h), interpolation=cv2.INTER_LANCZOS4); L = np.clip(x @ np.array([.2126, .7152, .0722], 'f4'), 0, 1)[..., None]
    g = np.random.default_rng(1000 * ord(shot) + f); gr = cv2.GaussianBlur(g.standard_normal((h, w, 3)).astype('f4'), (0, 0), .75 * k + .01) * .5 + cv2.GaussianBlur(g.standard_normal((h, w, 1)).astype('f4'), (0, 0), .8 * k + .01)[..., None] * 1.0
    x = x + gr * .012 * (.35 + np.clip(4 * L * (1 - L), 0, 1))
    if shot == 'A' and f < 16 and not os.environ.get('NOFADE'): x = x * (f / 16)**1.3
    cv2.imwrite(dst, (np.clip(x, 0, 1) * 255 + .5).astype('u1')[..., ::-1])
if __name__ == '__main__':
    import time
    src, dst, shot = sys.argv[1:4]; os.makedirs(dst, exist_ok=True)
    have = {int(os.path.basename(s)[2:-5]) for s in glob.glob(f'{src}/{shot}_*.json')}; fn = lambda i: f'{src}/{shot}_{i:04d}.exr'
    todo = [int(a) for a in sys.argv[4:]] or range(1, max(have) + 1)
    for i in todo:
        o = f'{dst}/{shot}_{i:04d}.png'
        if os.path.exists(o): continue
        if i in have: s = fn(i)
        elif {i - 1, i + 1} <= have: s = (fn(i - 1), fn(i + 1))
        else: print('manque', shot, i); continue
        t = time.time(); frame(s, o, shot); print(shot, i, round(time.time() - t, 1), flush=True)
