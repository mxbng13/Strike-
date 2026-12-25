"""Génère toute la géométrie (terrain, combinaison, casque, cape, anneau) -> cache/*.npz"""
import numpy as np, sys, os
from numba import njit
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
import terrain as T
C = os.environ['FILM_CACHE']
rng = np.random.default_rng(5)
want = sys.argv[1:] or ['terrain', 'helmet', 'body', 'cape', 'ring', 'rock']

# ---------- terrain ----------
def gridmesh(n, m):
    i = np.arange(n * m).reshape(n, m)
    return np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)

if 'terrain' in want:
    t = np.arange(-1150, 1151)
    s = 5 * np.sinh(.0064 * t)
    X, Y = np.meshgrid(s, s, indexing='ij')
    Z = T.height(X, Y)
    # empreintes de pas menant au personnage (deux pas par foulée)
    for k in range(26):
        fy = -.16 - .36 * k; fx = (.12 if k % 2 else -.12) + .10 * np.sin(k * .45) * min(k / 6, 1)
        R = (np.abs(X - fx) < .5) & (np.abs(Y - fy) < .5)
        dx, dy = X[R] - fx, Y[R] - fy
        d = np.hypot(dx / .075, dy / .155)
        Z[R] += -.045 * np.exp(-d**4) + .018 * np.exp(-((d - 1.35) / .33)**2)
    np.savez(C + '/terrain.npz', v=np.stack([X, Y, Z], -1).reshape(-1, 3).astype('f4'), f=gridmesh(len(s), len(s)).astype('i4'))
    g = np.linspace(-500, 500, 2001)
    A, B = np.meshgrid(g, g, indexing='ij')
    np.save(C + '/hmap.npy', T.height(A, B).astype('f4'))

# ---------- outils SDF ----------
def smin(a, b, k): 
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def grid(lo, hi, r):
    ax = [np.arange(l, h, r, dtype='f4') for l, h in zip(lo, hi)]
    return np.meshgrid(*ax, indexing='ij')
def mc(d, lo, r):
    v, f, _, _ = marching_cubes(d.astype('f4'), 0, spacing=(r,) * 3)
    return (v + np.array(lo)).astype('f4'), f[:, ::-1].astype('i4')
def cone(P, a, b, ra, rb):
    a, b = np.array(a, 'f4'), np.array(b, 'f4'); ba = b - a
    pa = [P[i] - a[i] for i in range(3)]
    h = np.clip(sum(pa[i] * ba[i] for i in range(3)) / (ba @ ba), 0, 1)
    return np.sqrt(sum((pa[i] - ba[i] * h)**2 for i in range(3))) - (ra + (rb - ra) * h), h
def rbox(P, c, b, r):
    q = [np.abs(P[i] - c[i]) - b[i] + r for i in range(3)]
    return np.sqrt(sum(np.maximum(e, 0)**2 for e in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def vnoise(P, k, seed):
    n = np.random.default_rng(seed).standard_normal(P[0].shape).astype('f4')
    n = gaussian_filter(n, k); return n / n.std()

# ---------- casque (centre à l'origine, face vers +Y) ----------
if 'helmet' in want:
    r = .00155; lo = (-.21, -.20, -.215)
    P = grid(lo, (.21, .22, .20), r); x, y, z = P
    e = (.150, .164, .166)
    q = np.sqrt((x / e[0])**2 + (y / e[1])**2 + (z / e[2])**2) + 1e-6
    d = (q - 1) * .160
    az = np.arctan2(x, y); el = np.arcsin(np.clip(z / e[2] / q, -1, 1))
    o = ((np.abs(az) / 1.12)**2.9 + (np.abs(el + .02) / .60)**2.9)**(1 / 2.9)
    o = (o - 1) * .115                      # distance au bord de la visière
    shell = smax(np.abs(d + .004) - .010, -o, .006)
    brow = smax(np.abs(d - .008) - .009, np.abs(o - .017) - .013, .005)   # arcade épaisse
    shell = smin(shell, brow, .006)
    # crête centrale et coques latérales
    top = smax(np.abs(d - .008) - .007, np.maximum(np.abs(x) - .021, .03 - o), .005)
    top = np.where((z > 0) | (y < 0), top, 1); shell = smin(shell, top, .004)
    for g0 in (np.abs(np.abs(az) - 1.72) * .15, np.abs(np.abs(az) - 2.45) * .15,
               np.abs(el + .62) * .16 + np.where(o < .02, 1, 0), np.abs(el - .95) * .16):
        shell = smax(shell, -(np.maximum(g0 - .0013, np.abs(d - .006) - .0065)), .0016)
    ax_ = np.sqrt((y + .012)**2 + (z + .008)**2)
    def disc(R, x0, x1, k=.004): return smax(ax_ - R, np.maximum(x0 - np.abs(x), np.abs(x) - x1), k)
    pod = smin(disc(.052, .12, .163), disc(.036, .15, .174), .003)
    pod = smax(pod, -disc(.027, .169, .2, .002), .002)
    for a in np.arange(8) * np.pi / 4 + .2:
        b = np.sqrt((y + .012 - .044 * np.cos(a))**2 + (z + .008 - .044 * np.sin(a))**2)
        pod = smax(pod, -np.maximum(b - .0032, .158 - np.abs(x)), .001)
    shell = smin(shell, pod, .004)
    lamp = np.sqrt((np.abs(x) - .118)**2 + (z - .098)**2)
    hous = smax(lamp - .021, np.maximum(.045 - y, y - .104), .005)
    hous = smax(hous, -np.maximum(lamp - .0155, .096 - y), .002)
    shell = smin(shell, hous, .007)
    neck = np.hypot(x, y * .97)
    shell = smax(shell, -(z + .148), .006)
    for zc, R, h, w in ((-.153, .118, .010, .013), (-.172, .124, .007, .014), (-.190, .130, .010, .016)):
        shell = np.minimum(shell, smax(np.abs(neck - R) - w, np.abs(z - zc) - h, .005))
    for a in np.arange(20) * np.pi / 10:
        shell = np.minimum(shell, np.sqrt((x - .147 * np.cos(a))**2 + (y - .147 * np.sin(a))**2 + (z + .190)**2) - .0052)
    v, f = mc(shell, lo, r)
    gask = np.sqrt((np.abs(o - .001) * 1.)**2 + (d + .001)**2) - .0072
    vg, fg = mc(gask, lo, r)
    # visière : ellipsoïde lisse
    u, w = np.meshgrid(np.linspace(-1.32, 1.32, 260), np.linspace(-.86, .82, 180), indexing='ij')
    ev = np.array(e) * .975
    vv = np.stack([ev[0] * np.sin(u) * np.cos(w), ev[1] * np.cos(u) * np.cos(w), ev[2] * np.sin(w)], -1).reshape(-1, 3)
    # lentilles des projecteurs
    a, b = np.meshgrid(np.linspace(0, 1, 12), np.linspace(0, 2 * np.pi, 40), indexing='ij')
    L = [np.stack([sx * .118 + .0155 * a * np.cos(b), .099 + .004 * (1 - a * a), .098 + .0155 * a * np.sin(b)], -1).reshape(-1, 3) for sx in (-1, 1)]
    lf = gridmesh(12, 40)
    np.savez(C + '/helmet.npz', shell_v=v, shell_f=f, gask_v=vg, gask_f=fg, vis_v=vv, vis_f=gridmesh(260, 180)[:, ::-1],
             lamp_v=np.concatenate(L), lamp_f=np.concatenate([lf, lf + 480]))
    print('helmet', len(v), len(vg))

# ---------- combinaison ----------
SHO = (.185, 0, 1.415)
LIMBS = dict(thigh=((.09, 0, .93), (.115, .035, .50), .092, .068), shin=((.115, .035, .50), (.125, -.01, .12), .068, .055),
             upper=(SHO, (.265, -.03, 1.165), .068, .056), fore=((.265, -.03, 1.165), (.262, .06, .93), .055, .043))
def limb(P, a, b, ra, rb, wr=1.):
    d, h = cone(P, a, b, ra, rb)
    L = np.linalg.norm(np.subtract(b, a))
    fold = np.sin(h * L * 2 * np.pi / .036 + 3 * P[0] / .05) * (np.exp(-(h / .22)**2) + np.exp(-((1 - h) / .22)**2))
    return d - .0042 * wr * fold
def mirror(P, s): return (P[0] * s, P[1], P[2])
def boot(Q):
    d = smin(rbox(Q, (.13, .045, .055), (.058, .145, .055), .05), cone(Q, (.125, -.01, .10), (.122, 0, .24), .064, .068)[0], .03)
    d = np.minimum(d, rbox(Q, (.13, .045, .014), (.064, .152, .016), .012))
    return np.minimum(d, np.abs(cone(Q, (.122, 0, .225), (.122, 0, .245), .07, .07)[0]) - .006)
def glove(Q):
    d = cone(Q, (.262, .062, .925), (.258, .085, .85), .042, .036)[0]
    d = smin(d, cone(Q, (.258, .088, .85), (.25, .105, .775), .034, .022)[0], .02)
    d = smin(d, cone(Q, (.24, .09, .88), (.225, .125, .82), .018, .014)[0], .012)
    return np.minimum(d, cone(Q, (.262, .055, .945), (.262, .06, .925), .053, .053)[0])
if 'body' in want:
    r = .0042; lo = (-.40, -.26, -.01); P = grid(lo, (.40, .26, 1.60), r)
    d = smin(rbox(P, (0, 0, 1.24), (.165, .105, .235), .09), rbox(P, (0, 0, .97), (.15, .10, .12), .09), .06)
    for s in (1, -1):
        Q = mirror(P, s)
        for k in ('thigh', 'shin', 'upper', 'fore'): d = smin(d, limb(Q, *LIMBS[k]), .022 if k != 'upper' else .04)
    n = vnoise(P, 6, 1) * .0022 + vnoise(P, 2.5, 2) * .0006
    d = d + n
    hard = np.full_like(d, 9.)
    for s in (1, -1):
        Q = mirror(P, s)
        d = np.minimum(d, np.minimum(boot(Q), glove(Q)))
        hard = np.minimum(hard, smax(np.sqrt(((Q[0] - .195) / 1.)**2 + (Q[1] / 1.1)**2 + (Q[2] - 1.40)**2) - .098, 1.385 - Q[2] + .25 * (Q[0] - .2), .012))
        hard = np.minimum(hard, rbox(Q, (.118, .085, .50), (.052, .03, .065), .025))
    hard = np.minimum(hard, rbox(P, (0, .105, 1.24), (.105, .035, .07), .014))
    hard = smax(hard, -rbox(P, (0, .142, 1.25), (.07, .012, .03), .004), .003)
    hard = np.minimum(hard, np.maximum(rbox(P, (0, 0, 1.03), (.168, .122, .026), .01), -1))
    hard = np.minimum(hard, rbox(P, (0, -.13, 1.19), (.11, .055, .15), .03))
    v, f = mc(d, lo, r); vh, fh = mc(hard, lo, r)
    # col : foulard enroulé
    lo2 = (-.27, -.24, 1.36); P = grid(lo2, (.27, .25, 1.62), .003); x, y, z = P
    a = np.arctan2(x, y); sc = np.full_like(x, 9.)
    for i in range(5):
        R = .150 + .014 * np.sin(1.3 * i + 2 * a) + .012 * (i % 2)
        zc = 1.425 + .021 * i + .012 * np.sin(a * (1 + i % 2) + 2.1 * i)
        sc = smin(sc, np.sqrt((np.hypot(x, y * 1.02) - R)**2 + ((z - zc) * 1.15)**2) - .0215, .007)
    sc = sc + .0016 * np.sin(a * 23 + 60 * z) * np.sin(a * 3 + 1) + vnoise(P, 4, 4) * .0012
    vs, fs = mc(sc, lo2, .003)
    np.savez(C + '/body.npz', v=v, f=f, vh=vh, fh=fh, vs=vs, fs=fs)
    # membres séparés pour la marche (plan large)
    out = {}
    r = .012
    for k in ('torso', 'thigh', 'shin', 'upper', 'fore'):
        lo = (-.05 if k != 'torso' else -.35, -.25, -.02); P = grid(lo, (.42, .3, 1.6), r)
        if k == 'torso': q = np.minimum(smin(rbox(P, (0, 0, 1.24), (.165, .105, .235), .09), rbox(P, (0, 0, .97), (.15, .10, .12), .09), .06), rbox(P, (0, -.16, 1.24), (.14, .07, .2), .03))
        else: q = limb(P, *LIMBS[k])
        if k == 'shin': q = np.minimum(q, boot(P))
        if k == 'fore': q = np.minimum(q, glove(P))
        out[k + '_v'], out[k + '_f'] = mc(q, lo, r)
    np.savez(C + '/limbs.npz', **out); print('body', len(v))

# ---------- cape : simulation de tissu XPBD ----------
@njit(cache=True, fastmath=True)
def sim(X, V, pin, pinp, I, J, L, W, caps, nf, sub, seed, gust):
    n = len(X); dt = 1 / 24 / sub; out = np.zeros((nf, n, 3), np.float32); NR, NC = 84, 104
    for fr in range(nf):
        for s in range(sub):
            t = (fr + s / sub) / 24.
            g = gust[int(t * 240)]
            F = np.zeros((n, 3))
            for a in range(NR - 1):
                for b in range(NC - 1):
                    i0 = a * NC + b; i1 = i0 + 1; i2 = i0 + NC; i3 = i2 + 1
                    e1 = X[i3] - X[i0]; e2 = X[i2] - X[i1]
                    N = np.array([e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]])
                    A = np.sqrt((N**2).sum()) + 1e-9; N /= A
                    c = X[i0]
                    tb = np.sin(5.3 * c[2] - 9 * t + 3 * c[0]) + .7 * np.sin(11 * c[0] - 14 * t + 7 * c[2]) + .5 * np.sin(17 * c[2] + 13 * c[1] - 21 * t)
                    w = np.array([5.6 * g + .8 * tb, -2.6 * g + 1.1 * tb, .55 * g + .6 * np.sin(7 * t + 4 * c[0])])
                    rel = w - (V[i0] + V[i3]) * .5
                    p = (rel * N).sum() * A * .5 * 1.0
                    for k in (i0, i1, i2, i3): F[k] += p * N * .25
            P = X.copy()
            for i in range(n):
                if pin[i]: X[i] = pinp[i]; continue
                V[i] = (V[i] + dt * (F[i] / 1.4e-4 + np.array([0, 0, -9.81]))) * (1 - .35 * dt)
                X[i] = X[i] + V[i] * dt
            for it in range(14):
                for q in range(len(I)):
                    i, j = I[q], J[q]
                    wi, wj = 1. - pin[i], 1. - pin[j]
                    if wi + wj == 0: continue
                    dx = X[i, 0] - X[j, 0]; dy = X[i, 1] - X[j, 1]; dz = X[i, 2] - X[j, 2]
                    l = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12
                    c = (l - L[q]) / l * W[q] / (wi + wj)
                    X[i, 0] -= wi * c * dx; X[i, 1] -= wi * c * dy; X[i, 2] -= wi * c * dz
                    X[j, 0] += wj * c * dx; X[j, 1] += wj * c * dy; X[j, 2] += wj * c * dz
                if it % 3 == 0 or it == 13:
                    for i in range(n):
                        if pin[i]: continue
                        for k in range(len(caps)):
                            bx = caps[k, 3] - caps[k, 0]; by = caps[k, 4] - caps[k, 1]; bz = caps[k, 5] - caps[k, 2]
                            px = X[i, 0] - caps[k, 0]; py = X[i, 1] - caps[k, 1]; pz = X[i, 2] - caps[k, 2]
                            h = min(1., max(0., (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)))
                            px -= bx * h; py -= by * h; pz -= bz * h
                            l = np.sqrt(px * px + py * py + pz * pz) + 1e-9
                            if l < caps[k, 6]:
                                m = caps[k, 6] / l - 1
                                X[i, 0] += px * m; X[i, 1] += py * m; X[i, 2] += pz * m
                        if X[i, 2] < .03: X[i, 2] = .03
            for i in range(n):
                V[i] = (X[i] - P[i]) / dt
                sp = np.sqrt((V[i]**2).sum())
                if sp > 14: V[i] *= 14 / sp
        out[fr] = X
    return out
if 'cape' in want:
    NR, NC = 84, 104; Ln = 1.30
    a = np.linspace(-1, 1, NC); th = a * 1.95
    top = np.stack([.198 * np.sin(th) * 1.02, -.175 * np.cos(th) - .01, 1.475 - .035 * np.abs(a)**2 + .006 * np.sin(a * 24)], -1)
    s = np.linspace(0, 1, NR)[:, None, None]
    out_dir = np.stack([np.sin(th) * .75, -np.cos(th) * .55 - .12, 0 * th], -1)
    X = top[None] + s * out_dir[None] * .55 * np.array([1, 1, 0]) + s * np.array([0, 0, -1.18])
    X = X + (.018 * s) * np.stack([np.cos(th * 11), np.sin(th * 11), 0 * th], -1)[None]
    X = X.reshape(-1, 3)
    I, J, W = [], [], []
    ix = np.arange(NR * NC).reshape(NR, NC)
    def add(A, B, w): I.append(A.ravel()); J.append(B.ravel()); W.append(np.full(A.size, w))
    add(ix[:-1], ix[1:], 1.); add(ix[:, :-1], ix[:, 1:], 1.)
    add(ix[:-1, :-1], ix[1:, 1:], .35); add(ix[1:, :-1], ix[:-1, 1:], .35)
    add(ix[:-2], ix[2:], .10); add(ix[:, :-2], ix[:, 2:], .10)
    add(ix[:-5], ix[5:], .02); add(ix[:, :-5], ix[:, 5:], .02)
    I, J, W = map(np.concatenate, (I, J, W)); L = np.linalg.norm(X[I] - X[J], axis=1)
    pin = np.zeros(len(X)); pin[:NC] = 1
    caps = [(0, 0, 1.0, 0, 0, 1.36, .165), (-.10, -.11, 1.1, -.10, -.11, 1.36, .125), (.10, -.11, 1.1, .10, -.11, 1.36, .125), (0, 0, .85, 0, 0, 1., .16)]
    for sg in (1, -1):
        for k, (p, q, ra, rb) in LIMBS.items(): caps.append((sg * p[0], p[1], p[2], sg * q[0], q[1], q[2], max(ra, rb) + .016))
        caps.append((sg * .19, 0, 1.40, sg * .20, 0, 1.38, .108))
    nf = 230; tt = np.arange((nf + 1) * 10 + 5) / 240
    gust = np.clip(.95 + .22 * np.sin(2.1 * tt) + .16 * np.sin(4.7 * tt + 1), 0, 2) * np.clip(tt / 1.2, 0, 1)
    o = sim(X.copy(), np.zeros_like(X), pin, X.copy(), I, J, L, W, np.array(caps, float), nf, 8, 0, gust)
    print('cape', np.isnan(o).any(), o[-1].min(0), o[-1].max(0))
    np.savez(C + '/cape.npz', v=o[50:], f=gridmesh(NR, NC))

# ---------- anneau colossal ----------
if 'ring' in want:
    def seg(r0, r1, t0, t1, y0, y1):
        """blocs courbes vectorisés (n,) -> maillage"""
        n = len(r0); V = []
        for r in (r0, r1):
            for t in (t0, t1):
                for y in (y0, y1): V.append(np.stack([r * np.sin(t), y, r * np.cos(t)], -1))
        V = np.stack(V, 1).reshape(-1, 3)
        q = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]])
        return V, (q[None] + 8 * np.arange(n)[:, None, None]).reshape(-1, 4)
    def cells(r0, r1, nt, nr, dep, keep, gap, lo_, hi_, sub=1):
        i, j, k = np.meshgrid(np.arange(nt), np.arange(nr), np.arange(sub), indexing='ij')
        m = rng.random(i.shape) < keep; i, j = i[m], j[m]; n = len(i)
        wt = 2 * np.pi / nt; wr = (r1 - r0) / nr; g = rng.random((n, 4)) * gap
        h = lo_ + (hi_ - lo_) * rng.random(n)**2.2
        return seg(r0 + (j + g[:, 0] + .02) * wr, r0 + (j + .98 - g[:, 1]) * wr, (i + g[:, 2] + .012) * wt, (i + .988 - g[:, 3]) * wt, -dep - h, np.full(n, dep * .9))
    def band(r0, r1, y0, y1, n=720, keep=None):
        t = np.arange(n) * 2 * np.pi / n
        if keep is not None: t = t[keep(np.arange(n))]
        o = np.ones(len(t)); return seg(r0 * o, r1 * o, t, t + 2 * np.pi / n * 1.002, y0 * o, y1 * o)
    def merge(L):
        V, F, k = [], [], 0
        for v, f in L: V.append(v); F.append(f + k); k += len(v)
        return np.concatenate(V).astype('f4'), np.concatenate(F).astype('i4')
    out = {}
    out['r0'] = merge([band(326, 384, -24, 26), cells(326, 352, 60, 1, 30, .96, .0, 2, 9), cells(358, 386, 90, 1, 30, .95, .02, 1, 13),
                       cells(328, 350, 420, 3, 37, .5, .3, 0, 5), cells(359, 385, 620, 4, 38, .45, .35, 0, 8), cells(359, 385, 1500, 8, 42, .16, .4, 0, 6),
                       cells(382, 402, 48, 1, 20, .55, .12, 0, 8), cells(384, 396, 300, 1, 14, .5, .3, 0, 10),
                       cells(396, 422, 24, 1, 9, .4, .3, 0, 5)])
    out['r1'] = merge([band(284, 316, -14, 16), cells(284, 297, 72, 1, 18, .92, .02, 1, 8), cells(302, 317, 48, 1, 18, .95, .02, 1, 10),
                       cells(285, 316, 500, 5, 24, .35, .35, 0, 6), cells(285, 316, 1300, 10, 27, .12, .4, 0, 5)])
    out['r2'] = merge([band(252, 274, -8, 10), cells(252, 275, 36, 1, 12, .9, .03, 1, 8), cells(252, 275, 420, 4, 18, .35, .35, 0, 5),
                       cells(236, 254, 12, 1, 9, 1, .33, 2, 4), cells(226, 240, 12, 1, 6, 1, .41, 1, 2)])
    dash = lambda i: (i % 24) < 20
    out['e0'] = merge([band(353.4, 356.6, -34, -20, 1440, dash)])
    out['e1'] = merge([band(298.4, 300.8, -23, -12, 1440, lambda i: (i % 60) < 54)])
    out['e2'] = merge([band(249.6, 251.4, -14, 8, 1440, dash)])
    np.savez(C + '/ring.npz', **{f'{k}_{a}': v[i] for k, v in out.items() for i, a in enumerate('vf')})

if 'rock' in want:
    from skimage.measure import marching_cubes as _m
    out = {}
    for i in range(6):
        P = grid((-1.6,) * 3, (1.6,) * 3, .045); d = np.full(P[0].shape, -9., 'f4')
        g = np.random.default_rng(40 + i)
        for _ in range(15):
            n = g.standard_normal(3); n /= np.linalg.norm(n); d = smax(d, sum(P[k] * n[k] for k in range(3)) - g.uniform(.6, 1.05), .03)
        d += vnoise(P, 5, i) * .03 + vnoise(P, 1.6, 9 + i) * .012
        out[f'v{i}'], out[f'f{i}'] = mc(d, (-1.6,) * 3, .045)
    np.savez(C + '/rock.npz', **out)
