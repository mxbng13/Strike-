"""Rendu Cycles. usage: scene.py PLAN(A|B|C) debut fin pas largeur spp dossier"""
import bpy, numpy as np, os, sys, json, math, struct
from mathutils import Vector, Matrix, Euler
import terrain as T
C = os.environ['FILM_CACHE']
SHOT, F0, F1, STEP, WID, SPP, OUT = sys.argv[1], *map(int, sys.argv[2:7]), sys.argv[7]
os.makedirs(OUT, exist_ok=True)
NF = dict(P=144, D=192, E=144, F=168, G=156, H=240)[SHOT]
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.fps = 24; S.frame_start = 1; S.frame_end = NF
rad = math.radians
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))

# ------------------------------------------------------------ outils
def mesh(name, v, f, mat=None, smooth=True, parent=None):
    m = bpy.data.meshes.new(name); v = np.asarray(v, 'f4'); f = np.asarray(f, 'i4'); k = f.shape[1]
    m.vertices.add(len(v)); m.vertices.foreach_set('co', v.ravel())
    m.loops.add(f.size); m.loops.foreach_set('vertex_index', f.ravel())
    m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(len(f), dtype='i4') * k)
    m.polygons.foreach_set('use_smooth', np.full(len(f), smooth)); m.update(calc_edges=True)
    o = bpy.data.objects.new(name, m); S.collection.objects.link(o)
    if mat: m.materials.append(mat)
    if parent: o.parent = parent
    return o
def empty(name, parent=None):
    o = bpy.data.objects.new(name, None); S.collection.objects.link(o); o.parent = parent; return o
class G:
    """petit assembleur de nœuds"""
    def __init__(s, tree): s.t = tree; s.n = tree.nodes; s.n.clear()
    def __call__(s, typ, out=0, props={}, **inp):
        n = s.n.new('ShaderNode' + typ)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in inp.items():
            k = int(k[1:]) if k[0] == '_' and k[1:].isdigit() else k.replace('_', ' ')
            s.link(v, n.inputs[k])
        return n.outputs[out] if out is not None else n
    def link(s, v, sock):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
        else: sock.default_value = v
    def m(s, op, a, b=0., c=0., clamp=False): return s('Math', props=dict(operation=op, use_clamp=clamp), _0=a, _1=b, _2=c)
    def vm(s, op, a, b=(0, 0, 0), out=0): return s('VectorMath', out, dict(operation=op), _0=a, _1=b)
    def ramp(s, x, a, b, lo=0., hi=1.):
        n = s('MapRange', None, dict(interpolation_type='SMOOTHSTEP')); s.link(x, n.inputs[0])
        for i, v in enumerate((a, b, lo, hi)): s.link(v, n.inputs[1 + i])
        return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.n.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode
        s.link(f, n.inputs[0]); s.link(a, n.inputs[6]); s.link(b, n.inputs[7]); return n.outputs[2]
    def noise(s, vec, scale, detail=4., rough=.55, dist=0., out=0): return s('TexNoise', out, Vector=vec, Scale=scale, Detail=detail, Roughness=rough, Distortion=dist)
    def scale(s, v, k): return s.vm('MULTIPLY', v, k)
    def xyz(s, v): return s('SeparateXYZ', None, _0=v).outputs
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; g = G(m.node_tree)
    g.co = g('TexCoord', 3); g.out = lambda sh: g('OutputMaterial', None, Surface=sh); return m, g
def pbr(g, col, rough, metal=0., normal=None, **k):
    d = dict(Base_Color=col, Roughness=rough, Metallic=metal, **k)
    if normal is not None: d['Normal'] = normal
    return g('BsdfPrincipled', **d)
def key(sock_owner, path, fn, frames=None):
    for f in (frames or range(0, NF + 2)):
        setattr(sock_owner, path, fn(f)) if path != 'default_value' else setattr(sock_owner, 'default_value', fn(f))
        sock_owner.keyframe_insert(path, frame=f)

# ------------------------------------------------------------ calendrier de l'éveil
Zr = lambda f: 0.
LIT, CORE, OPEN, SPIN = dict(
    P=(Zr,) * 4, D=(Zr,) * 4,
    E=(lambda f: 1., Zr, Zr, lambda f: 2 * f / 24 + 60 * sm(96, 144, f)),
    F=(lambda f: 1., Zr, Zr, lambda f: 60 + 50 * f / 24),
    G=(lambda f: sm(20, 110, f), Zr, Zr, lambda f: 9 * (sm(10, 80, f) * f / 24)),
    H=(lambda f: 1., lambda f: .5, lambda f: 1., lambda f: 90 + 3 * f / 24))[SHOT]
PULSE = lambda f: .25 + .75 * max(0, math.sin(2 * math.pi * f / 34 - 1))**3 if f < 96 else .25 + 1.5 * sm(96, 125, f)

# ------------------------------------------------------------ soleil & ciel
SUN_AZ, SUN_EL = dict(P=(0, 9), D=(-52, 10), E=(-62, 9), F=(58, 12), G=(-7., 6.6), H=(-65, 2.5))[SHOT]   # azimut depuis +Y, positif vers +X
sd = Vector((math.sin(rad(SUN_AZ)) * math.cos(rad(SUN_EL)), math.cos(rad(SUN_AZ)) * math.cos(rad(SUN_EL)), math.sin(rad(SUN_EL))))
W = bpy.data.worlds.new('W'); S.world = W; W.use_nodes = True; g = G(W.node_tree)
sky = g('TexSky', None, dict(sky_type='MULTIPLE_SCATTERING', sun_disc=False, sun_elevation=rad(SUN_EL), sun_rotation=rad(SUN_AZ), altitude=300., air_density=1.35, aerosol_density=2.6, ozone_density=2.2)).outputs[0]
dirv = g('TexCoord', 0); X, Y, Z = g.xyz(dirv)
zz = g.m('ADD', g.m('MAXIMUM', Z, 0.), .09)
pl = g('CombineXYZ', X=g.m('DIVIDE', X, zz), Y=g.m('DIVIDE', Y, zz), Z=0.)
rot = g('VectorRotate', props=dict(rotation_type='Z_AXIS'), Vector=pl, Angle=.5)
c1 = g.noise(g.scale(rot, (.35, 1.9, 1)), 1.1, 9., .62, .5); c2 = g.noise(g.scale(rot, (.25, .5, 1)), .8, 3.)
cl = g.m('MULTIPLY', g.ramp(c1, .47, .80), g.ramp(c2, .40, .64))
cl = g.m('MULTIPLY', cl, g.ramp(Z, .02, .14))
sdot = g.vm('DOT_PRODUCT', dirv, tuple(sd), out=1)
glow = g.m('POWER', g.m('MAXIMUM', sdot, 0.), 14.)
ccol = g.mix(glow, (1.5, .62, .42, 1), (9., 4.6, 2.0, 1))
skyc = g.mix(g.m('MULTIPLY', cl, .55), sky, ccol)
disc = g.ramp(sdot, math.cos(rad(.62)), math.cos(rad(.50)))
lp = g('LightPath', None); see = g.m('MAXIMUM', lp.outputs['Is Camera Ray'], lp.outputs['Is Glossy Ray'])
skyc = g.mix(g.m('MULTIPLY', disc, see), skyc, (900, 560, 260, 1))
g('OutputWorld', None, Surface=g('Background', Color=skyc, Strength=.035 if SHOT == 'H' else .12))
sl = bpy.data.lights.new('sun', 'SUN'); sl.energy = .5 if SHOT == 'H' else 5.2; sl.angle = rad(.9); sl.color = (1., .56, .27)
so = bpy.data.objects.new('sun', sl); S.collection.objects.link(so); so.rotation_euler = (-sd).to_track_quat('-Z', 'Y').to_euler(); so.visible_glossy = False

# ------------------------------------------------------------ matériaux
def m_sand():
    m, g = material('sable'); p = g.co; d = g('CameraData', 2)
    x, y, z = g.xyz(p)
    wob = g.noise(p, .55, 3.); wob2 = g.noise(p, 3.2, 2.)
    ph = g.m('ADD', g.m('ADD', g.m('MULTIPLY', y, 1.), g.m('MULTIPLY', x, .28)), g.m('ADD', g.m('MULTIPLY', wob, 1.5), g.m('MULTIPLY', wob2, .10)))
    def rip(k):
        s = g.m('SINE', g.m('MULTIPLY', ph, k)); return g.m('POWER', g.m('MULTIPLY_ADD', s, .5, .5), 1.5)
    slope = g.xyz(g('NewGeometry', 1))[2]
    flat = g.ramp(slope, .86, .95)                         # pas de rides sur les faces d'avalanche
    patch = g.ramp(g.noise(p, .16, 2.), .30, .55, .35, 1.)
    f1 = g.m('MULTIPLY', g.m('MULTIPLY', flat, patch), g.ramp(d, 14., 60., 1., 0.))
    f2 = g.m('MULTIPLY', g.m('MULTIPLY', flat, patch), g.ramp(d, 60., 420., 1., 0.))
    h = g.m('MULTIPLY', rip(46.), g.m('MULTIPLY', f1, .016))
    h = g.m('ADD', h, g.m('MULTIPLY', rip(6.1), g.m('MULTIPLY', f2, .055)))
    h = g.m('ADD', h, g.m('MULTIPLY', g.noise(p, 9., 5., .6), .012))
    gr = g.m('MULTIPLY', g.noise(p, 420., 2.), g.ramp(d, 3., 16., .0016, 0.))
    n = g('Bump', Height=g.m('ADD', h, gr), Strength=1., Distance=1.)
    col = g.mix(g.ramp(g.noise(p, .05, 6., .6), .3, .7), (.47, .235, .105, 1), (.60, .335, .165, 1))
    col = g.mix(g.m('MULTIPLY', g.ramp(g.noise(p, 260., 2.), .52, .72), g.ramp(d, 4., 20., .55, 0.)), col, (.20, .10, .06, 1))
    col = g.mix(g.m('MULTIPLY', rip(46.), g.m('MULTIPLY', f1, .30)), col, (.72, .44, .24, 1))
    g.out(pbr(g, col, .82, 0., n, Diffuse_Roughness=.6, Specular_IOR_Level=.25)); return m
def dust(g, col, amt=.8):
    nz = g.xyz(g('NewGeometry', 1))[2]
    f = g.m('MULTIPLY', g.ramp(g.m('ADD', nz, g.m('MULTIPLY', g.noise(g.co, 30., 6., .7), 1.1)), .75, 1.65), amt)
    return g.mix(f, col, (.50, .28, .145, 1)), f
def m_shell(helmet=True):
    m, g = material('coque'); p = g.co; x, y, z = g.xyz(p)
    pt = g('NewGeometry', 7)
    big = g.noise(p, 14., 8., .65); fine = g.noise(p, 90., 6., .7)
    col = g.mix(g.ramp(big, .35, .7), (.62, .59, .54, 1), (.47, .43, .38, 1))
    if helmet:
        st = g.m('MULTIPLY', g.m('LESS_THAN', g.m('ABSOLUTE', x), .0135), g.m('GREATER_THAN', z, .06))
        col = g.mix(st, col, (.40, .040, .012, 1))
    wear = g.m('MULTIPLY', g.ramp(g.m('ADD', pt, g.m('MULTIPLY', g.m('SUBTRACT', fine, .5), .07)), .512, .535), 1.)
    chip = g.m('MULTIPLY', g.ramp(fine, .585, .61), g.ramp(big, .50, .60)); wear = g.m('MAXIMUM', wear, chip)
    dirt = g.ramp(g.m('ADD', pt, g.m('MULTIPLY', g.m('SUBTRACT', big, .5), .05)), .455, .497, .9, 0.)
    col = g.mix(dirt, col, (.10, .065, .042, 1)); col = g.mix(wear, col, (.23, .21, .19, 1)); col, df = dust(g, col, .85)
    sc = g('TexNoise', 0, Vector=g.scale(p, (1, 9, 3)), Scale=120., Detail=4.)
    r = g.m('ADD', .30, g.m('MULTIPLY', big, .22)); r = g.m('MAXIMUM', r, g.m('MULTIPLY', df, .85))
    n = g('Bump', Height=g.m('ADD', g.m('MULTIPLY', fine, .00035), g.m('MULTIPLY', sc, .00015)), Strength=.55, Distance=1.)
    g.out(pbr(g, col, r, g.m('MULTIPLY', wear, .8), n, Coat_Weight=.15, Coat_Roughness=.2)); return m
def m_visor():
    m, g = material('visiere'); p = g.co
    sc = g.ramp(g.noise(g.scale(p, (2.5, 1, 14)), 60., 5., .7), .60, .74)
    sm_ = g.noise(p, 22., 7., .65); dd = g.ramp(g.noise(p, 520., 2.), .67, .74)
    r = g.m('ADD', .018, g.m('ADD', g.m('MULTIPLY', g.ramp(sm_, .5, .8), .05), g.m('MULTIPLY', sc, .05)))
    gold = pbr(g, (.95, .60, .27, 1), r, 1.)
    du = g('BsdfDiffuse', Color=(.45, .27, .15, 1))
    z = g.xyz(p)[2]
    f = g.m('ADD', g.m('MULTIPLY', dd, .30), g.m('MULTIPLY', g.ramp(g.m('ADD', z, g.m('MULTIPLY', sm_, .06)), .01, -.075), .30))
    g.out(g('MixShader', _0=f, _1=gold, _2=du)); return m
def m_rubber(col=(.022, .021, .021, 1), r=.55):
    m, g = material('joint'); c, f = dust(g, col, .5); g.out(pbr(g, c, r, 0., g('Bump', Height=g.noise(g.co, 200., 4.), Strength=.2, Distance=.001))); return m
def m_cloth(name, a, b, scale=900., cape=False):
    m, g = material(name); p = g.co; x, y, z = g.xyz(p)
    if cape:
        uv = g('Attribute', 1, dict(attribute_name='uvw')); u, v, _ = g.xyz(uv)
        wv = g.m('MULTIPLY', g.m('SINE', g.m('MULTIPLY', u, 2600.)), g.m('SINE', g.m('MULTIPLY', v, 2200.))); q = g.scale(uv, (1.6, 1.3, 1))
    else:
        wv = g.m('MULTIPLY', g.m('SINE', g.m('MULTIPLY', g.m('ADD', x, g.m('MULTIPLY', y, .6)), scale * 2.6)), g.m('SINE', g.m('MULTIPLY', z, scale * 2.6))); q = p
    st = g.noise(q, 5., 8., .65)
    col = g.mix(g.ramp(st, .32, .70), a, b)
    if cape: col = g.mix(g.ramp(g.m('ADD', v, g.m('MULTIPLY', st, .5)), .85, 1.35), col, (.36, .20, .11, 1))
    else: col, _ = dust(g, col, .55)
    h = g.m('ADD', g.m('MULTIPLY', wv, .00022), g.m('MULTIPLY', g.noise(q, 60., 5.), .0018))
    n = g('Bump', Height=h, Strength=.8, Distance=1.)
    sh = pbr(g, col, .9, 0., n, Sheen_Weight=.25, Sheen_Roughness=.4)
    if cape:
        tr = g('BsdfTranslucent', Color=g.mix(1., col, (2.2, 1.1, .8, 1), 'MULTIPLY'), Normal=n); sh = g('MixShader', _0=.32, _1=sh, _2=tr)
    g.out(sh); return m
def m_ring(bd=.8):
    m, g = material('anneau'); p = g.co
    isl = g('NewGeometry', 8); a = g.noise(p, .035, 8., .65); b = g.noise(p, .5, 5., .6)
    col = g.mix(isl, (.055, .050, .048, 1), (.16, .135, .115, 1)); col = g.mix(g.ramp(a, .5, .72), col, (.24, .115, .05, 1))
    r = g.m('ADD', .32, g.m('MULTIPLY', b, .35))
    g.out(pbr(g, col, r, .75, g('Bump', Height=b, Strength=.35, Distance=bd))); return m
def m_glow(name, col, fn, chase=True):
    m, g = material(name); v = g('Value', None); key(v.outputs[0], 'default_value', fn)
    s = v.outputs[0]
    if chase:   # l'énergie remonte le long de l'anneau depuis le sol
        x, y, z = g.xyz(g.co); an = g.m('DIVIDE', g.m('ABSOLUTE', g.m('ARCTAN2', x, g.m('MULTIPLY', z, -1.))), math.pi)
        s = g.ramp(g.m('SUBTRACT', g.m('MULTIPLY', v.outputs[0], 1.25), an), 0., .10)
    g.out(g('Emission', Color=col, Strength=g.m('MULTIPLY', s, 26.))); return m

# ------------------------------------------------------------ décor
if SHOT != 'P': t = np.load(C + '/terrain.npz'); mesh('dunes', t['v'], t['f'], m_sand())
CY = (.10, .55, 1., 1)
if SHOT in 'GH':
    R = np.load(C + '/ring.npz'); mr = m_ring()
    root = empty('ringroot')
    root.location, root.scale = ((0, 1700, 255), (1, 1, 1)) if 1 else None
    for k, sp in (('0', 0.), ('1', 1.), ('2', -1.7)):
        e = empty('spin' + k, root); mesh('ring' + k, R[f'r{k}_v'], R[f'r{k}_f'], mr, False, e)
        mesh('emit' + k, R[f'e{k}_v'], R[f'e{k}_f'], m_glow('e' + k, CY, LIT), False, e)
        if sp: key(e, 'rotation_euler', lambda f: (0, rad(sp * SPIN(f)), 0))
    # membrane / cœur du portail
    m, g = material('portail'); x, y, z = g.xyz(g.co)
    v1 = g('Value', None); key(v1.outputs[0], 'default_value', CORE); v2 = g('Value', None); key(v2.outputs[0], 'default_value', OPEN)
    tm = g('Value', None); key(tm.outputs[0], 'default_value', lambda f: f / 24)
    r = g.m('DIVIDE', g.vm('LENGTH', g.co, out=1), 248.); an = g.m('ARCTAN2', x, z)
    tw = g.m('ADD', an, g.m('ADD', g.m('MULTIPLY', g.m('LOGARITHM', g.m('ADD', r, .03), 2.718), 1.5), g.m('MULTIPLY', tm.outputs[0], 1.3)))
    q = g('CombineXYZ', X=g.m('MULTIPLY', g.m('COSINE', tw), 1.6), Y=g.m('MULTIPLY', g.m('SINE', tw), 1.6), Z=g.m('ADD', g.m('MULTIPLY', r, 2.2), g.m('MULTIPLY', tm.outputs[0], .9)))
    n1 = g.noise(q, 1.7, 8., .62, .9)
    fil = g.m('POWER', g.m('SUBTRACT', 1., g.m('MULTIPLY', g.m('ABSOLUTE', g.m('SUBTRACT', n1, .5)), 5.), clamp=True), 5.)
    R0 = g.m('MULTIPLY', v2.outputs[0], 1.0)
    inside = g.ramp(g.m('SUBTRACT', R0, r), -.005, .03)
    edge = g.m('MULTIPLY', g.m('POWER', g.m('SUBTRACT', 1., g.m('MULTIPLY', g.m('ABSOLUTE', g.m('SUBTRACT', g.m('SUBTRACT', R0, .03), r)), 7.), clamp=True), 4.), g.ramp(R0, .02, .15))
    base = g.m('ADD', .08, g.m('ADD', g.m('MULTIPLY', fil, 2.8), g.m('MULTIPLY', g.m('POWER', n1, 3.), 2.4)))
    core = g.m('MULTIPLY', v1.outputs[0], g.m('DIVIDE', .012, g.m('ADD', g.m('MULTIPLY', r, r), .0009)))
    cut = g.ramp(r, .75, .22); core = g.m('MULTIPLY', core, cut)
    st = g.m('ADD', g.m('ADD', g.m('MULTIPLY', inside, base), g.m('MULTIPLY', edge, 9.)), core)
    disk_ = g.m('LESS_THAN', r, 1.); st = g.m('MULTIPLY', st, disk_)
    c = g.mix(g.m('MULTIPLY', st, .10, clamp=True), (.03, .30, 1., 1), (.55, .90, 1., 1))
    em = g('Emission', Color=c, Strength=g.m('MULTIPLY', st, 1.5))
    alpha = g.m('MULTIPLY', g.m('MULTIPLY', inside, .95), disk_)
    trn = g('BsdfTransparent', Color=g('CombineColor', _0=g.m('SUBTRACT', 1., alpha), _1=g.m('SUBTRACT', 1., alpha), _2=g.m('SUBTRACT', 1., alpha)))
    g.out(g('AddShader', _0=em, _1=trn)); m.cycles.emission_sampling = 'NONE'
    po = mesh('portail', [(-250, 0, -250), (250, 0, -250), (250, 0, 250), (-250, 0, 250)], [(0, 1, 2, 3)], m, parent=root); po.visible_shadow = False; po.visible_diffuse = False
    al = bpy.data.lights.new('coeur', 'AREA'); al.shape = 'DISK'; al.size = 440; al.color = (.22, .62, 1.)
    ao = bpy.data.objects.new('coeur', al); S.collection.objects.link(ao); ao.parent = root; ao.location = (0, -45, 0); ao.rotation_euler = (rad(-90), 0, 0)
    ao.visible_camera = False; ao.visible_glossy = False
    key(al, 'energy', lambda f: 1.5e8 * (.10 * LIT(f) + .55 * CORE(f) + 2.6 * OPEN(f) * (1 + .10 * math.sin(f * 1.7))))

# planète en croissant, additive derrière l'atmosphère
if SHOT in 'DG':
    m, g = material('planete'); nrm = g('NewGeometry', 1)
    lit = g.ramp(g.vm('DOT_PRODUCT', nrm, tuple(Vector((sd.x - .75, sd.y * .25, sd.z + .75)).normalized()), out=1), -.05, .95)
    band_ = g.noise(g.scale(g.co, (.00006, .00006, .0005)), 1.3, 6., .6, .4)
    g.out(g('AddShader', _0=g('Emission', Color=g.mix(band_, (1., .52, .34, 1), (.95, .78, .66, 1)), Strength=g.m('MULTIPLY', g.m('MULTIPLY', lit, g.m('SUBTRACT', 1., g('NewGeometry', 6))), .55)), _1=g('BsdfTransparent')))
    m.cycles.emission_sampling = 'NONE'
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=80, radius=10500)
    o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth()
    m.use_backface_culling = True
    az, el = dict(D=(-8, 17), G=(28, 24))[SHOT]; D = 60000
    o.location = (D * math.sin(rad(az)) * math.cos(rad(el)), D * math.cos(rad(az)) * math.cos(rad(el)), D * math.sin(rad(el)))
    o.scale = (.72,) * 3
    for a in ('diffuse', 'glossy', 'shadow'): setattr(o, 'visible_' + a, False)

# ------------------------------------------------------------ personnage
hero = empty('hero'); H = np.load(C + '/helmet.npz')
suit = m_cloth('combi', (.30, .255, .20, 1), (.17, .135, .10, 1)); capem = m_cloth('cape', (.30, .030, .018, 1), (.17, .018, .013, 1), cape=True)
scarf = m_cloth('foulard', (.33, .036, .020, 1), (.18, .020, .014, 1), 700.); hardm = m_shell(False)
head = empty('head', hero); head.location = (0, .012, 1.675)
mesh('shell', H['shell_v'], H['shell_f'], m_shell(), parent=head); mesh('gask', H['gask_v'], H['gask_f'], m_rubber(), parent=head)
mesh('visor', H['vis_v'], H['vis_f'], m_visor(), parent=head)
lm, g = material('lampes'); g.out(g('Emission', Color=(1., .86, .66, 1), Strength=14.)); mesh('lamps', H['lamp_v'], H['lamp_f'], lm, parent=head)
cp = np.load(C + '/cape.npz'); cv = cp['v']; nr, nc = 84, 104
off = dict(P=0, D=0, E=5, F=8, G=0, H=0)[SHOT]
cape = mesh('cape', cv[0], cp['f'], capem, parent=hero)
at = cape.data.attributes.new('uvw', 'FLOAT_VECTOR', 'POINT')
uu, vv = np.meshgrid(np.linspace(0, 1.3, nr), np.linspace(0, 1.4, nc), indexing='ij')
at.data.foreach_set('vector', np.stack([vv, uu / 1.3, 0 * uu], -1).astype('f4').ravel())
pc = f'{OUT}/cape_{SHOT}.pc2'
seq = cv[np.abs((np.arange(NF + 4) + off + 178) % 356 - 178)]      # boucle aller-retour
with open(pc, 'wb') as fh:
    fh.write(struct.pack('<12siiffi', b'POINTCACHE2\0', 1, seq.shape[1], 0., 1., len(seq))); fh.write(seq.astype('<f4').tobytes())
mc_ = cape.modifiers.new('cache', 'MESH_CACHE'); mc_.cache_format = 'PC2'; mc_.filepath = pc; mc_.frame_start = 0; mc_.interpolation = 'LINEAR'
mc_.forward_axis = 'POS_Y'; mc_.up_axis = 'POS_Z'
so_ = cape.modifiers.new('ep', 'SOLIDIFY'); so_.thickness = .004
ss = cape.modifiers.new('sub', 'SUBSURF'); ss.levels = ss.render_levels = 1 if SHOT != 'B' else 2
B = np.load(C + '/body.npz')
WALK = SHOT in 'DEH'; STAT = SHOT in 'FH'
if STAT:
    mesh('suit', B['v'], B['f'], suit, parent=hero); mesh('hard', B['vh'], B['fh'], hardm, parent=hero)
mesh('scarf', B['vs'], B['fs'], scarf, parent=hero)
walker = None
if SHOT == 'H':                                         # l'Autre : copie complète de Naïa
    walker = empty('autre'); 
    for o in list(S.collection.objects):
        if o.parent is hero and o.name not in ('suit', 'hard', 'head'):
            c = o.copy(); S.collection.objects.link(c); c.parent = walker
    h2 = head.copy(); S.collection.objects.link(h2); h2.parent = walker
    for o in list(head.children): c = o.copy(); S.collection.objects.link(c); c.parent = h2
elif WALK: walker = hero
if WALK:
    L = np.load(C + '/limbs.npz'); mesh('torso', L['torso_v'], L['torso_f'], suit, parent=walker)
    piv = dict(thigh=(.09, 0, .93), shin=(.115, .035, .50), upper=(.185, 0, 1.415), fore=(.265, -.03, 1.165)); J = {}
    for s in (1, -1):
        for k, par in (('thigh', None), ('shin', 'thigh'), ('upper', None), ('fore', 'upper')):
            p = Vector(piv[k]); p.x *= s; e = empty(f'{k}{s}', J[(par, s)] if par else walker)
            e.location = p - (Vector((piv[par][0] * s, *piv[par][1:])) if par else Vector())
            v = L[k + '_v'] * np.array([s, 1, 1]) - np.array(p); mesh(f'm{k}{s}', v, L[k + '_f'] if s > 0 else L[k + '_f'][:, ::-1], suit, parent=e); J[(k, s)] = e
    X0, V = dict(D=((-8.2, 3.45), (1.02, -.43)), E=((-5.6, -1.5), (.72, .02)), H=((.30, 4.3), (0., -.56)))[SHOT]
    SP = math.hypot(*V); hd = math.atan2(-V[0], V[1])
    for f in range(0, NF + 2):
        ph = 2 * math.pi * SP * f / 24 / (1.45 if SHOT != 'H' else 1.2); x, y = X0[0] + V[0] * f / 24, X0[1] + V[1] * f / 24
        zg = float(np.mean([T.height(np.array([x + a * V[0] * .25]), np.array([y + a * V[1] * .25]))[0] for a in (-1, 0, 1)]))
        walker.location = (x, y, zg - .05 + .028 * math.cos(2 * ph)); walker.rotation_euler = (rad(-5), rad(1.5 * math.sin(ph)), hd)
        walker.keyframe_insert('location', frame=f); walker.keyframe_insert('rotation_euler', frame=f)
        for s in (1, -1):
            a = ph + (0 if s > 0 else math.pi)
            for k, val in dict(thigh=25 * math.sin(a) + 5, shin=-(10 + 32 * max(0, math.cos(a))**1.5), upper=-19 * math.sin(a), fore=14 + 8 * math.sin(a + 2.6)).items():
                e = J[(k, s)]; e.rotation_euler = (rad(val), 0, 0); e.keyframe_insert('rotation_euler', frame=f)
gh = lambda x, y: float(T.height(np.array([x]), np.array([y]))[0])
if SHOT == 'H': hero.location = (-.74, -10.9, gh(-.74, -10.9) + .34); key(head, 'rotation_euler', lambda f: (rad(4), 0, rad(-6 * sm(20, 90, f))))
if SHOT == 'F': hero.rotation_euler = (0, 0, rad(6)); key(head, 'rotation_euler', lambda f: (rad(-13 + 12 * sm(70, 125, f)), rad(1.5 * math.sin(f / 26)), 0))
if SHOT in 'PG':
    for o in list(S.collection.objects):
        q = o
        while q.parent: q = q.parent
        if q is hero: o.hide_render = True

# la Relique : l'Anneau en miniature
if SHOT in 'EF':
    R = np.load(C + '/ring.npz'); mr = m_ring(.001); rel = empty('relique'); K = .00036 if SHOT == 'E' else .00021; rel.scale = (K,) * 3
    fn = PULSE if SHOT == 'E' else (lambda f: 1.1 + .35 * math.sin(f * .37) + 1.6 * sm(84, 96, f) * (1 - sm(100, 130, f)))
    for k, sp in (('0', .35), ('1', 1.), ('2', -1.7)):
        e = empty('rs' + k, rel); mesh('rr' + k, R[f'r{k}_v'], R[f'r{k}_f'], mr, False, e)
        mesh('re' + k, R[f'e{k}_v'], R[f'e{k}_f'], m_glow('g' + k, CY, lambda f: fn(f) * .55, chase=False), False, e); key(e, 'rotation_euler', lambda f: (0, rad(sp * SPIN(f)), 0))
    pl_ = bpy.data.lights.new('lr', 'POINT'); pl_.color = (.2, .62, 1.); pl_.shadow_soft_size = .07; po_ = bpy.data.objects.new('lr', pl_); S.collection.objects.link(po_); po_.parent = rel; po_.visible_glossy = False; po_.visible_camera = False
    key(pl_, 'energy', lambda f: (1.1 if SHOT == 'E' else 5.) * fn(f))
    if SHOT == 'E':
        z0 = gh(.7, -1.2); key(rel, 'location', lambda f: (.7, -1.2, z0 + .045 + .16 * sm(100, 150, f))); key(rel, 'rotation_euler', lambda f: (rad(-20 * (1 - sm(100, 146, f))), rad(6), rad(72 + 10 * sm(96, 146, f))))
    else:
        key(rel, 'location', lambda f: (.10, .46 - .05 * sm(60, 150, f), 1.41 + .012 * math.sin(f / 13) + .16 * sm(56, 130, f))); key(rel, 'rotation_euler', lambda f: (rad(12 + 6 * math.sin(f / 21)), 0, rad(30 + 22 * f / 24)))

# épave : coque éventrée, à demi ensevelie
if SHOT == 'D':
    q = np.random.default_rng(12); V_, F_, nb = [], [], 0
    Rr = lambda x: 27 * np.sqrt(np.clip(1 - (np.abs(x) / 92)**2.3, 0, 1))
    def blk(x0, x1, a0, a1, r0, r1):
        global nb
        for x in (x0, x1):
            for a in (a0, a1):
                for d in (r0, r1): V_.append((x, (Rr(x) + d) * math.cos(a), (Rr(x) + d) * math.sin(a)))
        F_.extend([[nb + i for i in t] for t in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]); nb += 8
    for i, x in enumerate(np.linspace(-84, 84, 19)):    # membrures
        lo_, hi_ = (-.3, q.uniform(1.1, 3.5) if q.random() < .55 else 3.5)
        n = 26
        for j in range(n):
            a = lo_ + (hi_ - lo_) * j / n; blk(x - .55, x + .55, a, a + (hi_ - lo_) / n * 1.01, -1.7, 0)
            if q.random() < .5: blk(x - .9, x + .9, a, a + .035, -2.2, .2)
    for a in np.linspace(-.1, 3.2, 12):                 # lisses
        for x in np.linspace(-84, 80, 42):
            if q.random() < .72: blk(x, x + 4, a, a + .018, -1., -.2)
    for x in np.linspace(-88, 86, 60):                  # bordé arraché
        for a in np.linspace(-.2, 3.3, 34):
            k_ = .22 + .5 * math.sin(x * .07 + 2) - .55 * math.sin(a * 1.4 + x * .03)
            if q.random() < k_: blk(x, x + 2.75, a, a + .098, .05, .25 + .25 * q.random())
    ep = mesh('epave', V_, F_, m_ring(.25), False); ep.location = (-50, 172, -6); ep.scale = (1.25,) * 3; ep.rotation_euler = (rad(9), rad(-7), rad(-24))

# Séhra vue de l'espace
if SHOT == 'P':
    az_, el_ = rad(-10), rad(10.2); PS = Vector((math.sin(az_) * math.cos(el_), math.cos(az_) * math.cos(el_), math.sin(el_)))
    W.node_tree.nodes.clear(); g = G(W.node_tree); d_ = g('TexCoord', 0)
    st = g.m('MULTIPLY', g.ramp(g.noise(d_, 420., 1.), .735, .80), g.ramp(g.noise(d_, 3., 3.), .3, .7, .25, 1.))
    mw = g.m('MULTIPLY', g.ramp(g.noise(d_, 2.2, 9., .65), .48, .8), .05)
    g('OutputWorld', None, Surface=g('Background', Color=g.mix(st, (.5, .32, .30, 1), (1, .93, .85, 1)), Strength=g.m('ADD', g.m('ADD', g.m('MULTIPLY', st, 2.2), mw), g.m('MULTIPLY', g.ramp(g.vm('DOT_PRODUCT', d_, tuple(PS), out=1), math.cos(rad(.62)), math.cos(rad(.5))), 260.))))
    so.rotation_euler = (-PS).to_track_quat('-Z', 'Y').to_euler(); sl.color = (1., .86, .70); sl.energy = 6.; sl.angle = rad(.4)
    m, g = material('sehra'); p = g.co
    w1 = g.noise(p, .035, 9., .62, .6); w2 = g.noise(g.scale(p, (1, 1, 2.2)), .012, 6., .55, .8); w3 = g.noise(p, .35, 8., .7, .4)
    col = g.mix(g.ramp(w2, .35, .65), (.20, .085, .04, 1), (.60, .34, .17, 1)); col = g.mix(g.m('MULTIPLY', g.ramp(w1, .5, .68), .7), col, (.09, .042, .028, 1))
    cl = g.m('MULTIPLY', g.ramp(g.noise(g.scale(p, (1, 1, 3.4)), .028, 11., .66, 1.6), .52, .74), .75); col = g.mix(cl, col, (.86, .70, .56, 1))
    v = g('Value', None); key(v.outputs[0], 'default_value', lambda f: sm(84, 96, f) * (.55 + .45 * max(0, math.sin((f - 84) / 5.2))**2))
    o_ = Vector((15, -188, 70.5)); u_ = Vector((math.sin(rad(6)), math.cos(rad(6)), math.tan(rad(-1.5)))).normalized(); b_ = o_.dot(u_); SPOT = o_ + u_ * (-b_ - math.sqrt(b_ * b_ - o_.length_squared + 1e4)); SPOT.rotate(Euler((0, 0, rad(1.))))
    ds = g.vm('LENGTH', g.vm('SUBTRACT', p, tuple(SPOT)), out=1); e_ = g.m('DIVIDE', .020, g.m('ADD', g.m('MULTIPLY', ds, ds), .004)); e_ = g.m('MULTIPLY', g.m('MULTIPLY', e_, g.ramp(ds, 7., .3)), v.outputs[0])
    n = g('Bump', Height=g.m('ADD', g.m('MULTIPLY', w3, .7), g.m('MULTIPLY', w1, 2.4)), Strength=.55, Distance=1.)
    g.out(pbr(g, col, .9, 0., n, Emission_Color=(.10, .55, 1., 1), Emission_Strength=g.m('MULTIPLY', e_, 26.)))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=512, ring_count=256, radius=100); pn = bpy.context.object; pn.data.materials.append(m); bpy.ops.object.shade_smooth()
    m, g = material('atmo'); nr_ = g('NewGeometry', 1); inc = g('NewGeometry', 4)
    fc = g.m('ABSOLUTE', g.vm('DOT_PRODUCT', nr_, inc, out=1)); sl_ = g.ramp(g.vm('DOT_PRODUCT', nr_, tuple(PS), out=1), -.22, .55)
    lim = g.m('MULTIPLY', g.ramp(fc, 0., .20), g.m('POWER', g.m('SUBTRACT', 1., fc), 5.))
    fw = g.m('POWER', g.m('MAXIMUM', g.m('MULTIPLY', g.vm('DOT_PRODUCT', inc, tuple(PS), out=1), -1.), 0.), 7.)
    sg = g.m('MULTIPLY', g.m('MULTIPLY', lim, sl_), g.m('ADD', .9, g.m('MULTIPLY', fw, 9.))); sg = g.m('MULTIPLY', g.m('MULTIPLY', sg, 5.), g.m('SUBTRACT', 1., g('NewGeometry', 6)))
    g.out(g('AddShader', _0=g('Emission', Color=g.mix(fc, (1., .50, .22, 1), (.62, .62, .85, 1)), Strength=sg), _1=g('BsdfTransparent'))); m.cycles.emission_sampling = 'NONE'
    bpy.ops.mesh.primitive_uv_sphere_add(segments=512, ring_count=256, radius=102.2); at_ = bpy.context.object; at_.data.materials.append(m); bpy.ops.object.shade_smooth(); at_.visible_shadow = at_.visible_diffuse = False
    key(pn, 'rotation_euler', lambda f: (0, 0, rad(-.010 * f)))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=9, location=(-95, 210, 118)); bpy.context.object.data.materials.append(pn.data.materials[0]); bpy.ops.object.shade_smooth()

# roches en lévitation
if SHOT == 'C':
    Rk = np.load(C + '/rock.npz'); rm, g = material('roche'); n = g.noise(g.co, 2.2, 9., .7)
    c, _ = dust(g, g.mix(n, (.05, .036, .028, 1), (.20, .12, .075, 1)), .7); g.out(pbr(g, c, .85, 0., g('Bump', Height=n, Strength=.6, Distance=.15)))
    ms = [mesh(f'rk{i}', Rk[f'v{i}'], Rk[f'f{i}'], rm).data for i in range(6)]
    for i in range(6): bpy.data.objects.remove(bpy.data.objects[f'rk{i}'])
    q = np.random.default_rng(21); n = 95
    for i in range(n):
        near = i < 34
        y = q.uniform(2.5, 16) if near else 14 * (38**q.random()); x = q.uniform(-.62, .62) * (y + 8)
        if near and abs(x) < 1.6: x = math.copysign(1.6 + q.random() * 2, x)
        s = (q.uniform(.02, .085) if near else q.uniform(.05, .22) * (1 + y / 26)); z0 = float(T.height(np.array([x]), np.array([y]))[0])
        o = bpy.data.objects.new(f'roche{i}', ms[i % 6]); S.collection.objects.link(o); o.scale = Vector(q.uniform(.7, 1.3, 3)) * s
        st, up, w, r0 = q.uniform(44, 66) + y * .02, q.uniform(.25, 1.) * (2.4 if near else 1.3 + y * .10), q.uniform(-1, 1, 3), q.uniform(0, 6, 3)
        def pos(f):
            tt = max(0, f - st) / 24; return z0 - s * .55 + up * (tt**2 / (tt + .6))
        key(o, 'location', lambda f: (x, y - .35 * max(0, f - 78) / 24 * (1 if near else 2), pos(f)))
        key(o, 'rotation_euler', lambda f: tuple(r0 + w * max(0, f - st) / 24))

# grains de poussière proches (vrais objets, donc vrai flou)
if SHOT == 'B':
    dm, g = material('grain'); g.out(pbr(g, (.7, .42, .22, 1), .9)); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1); gm = bpy.context.object.data; gm.materials.append(dm); bpy.data.objects.remove(bpy.context.object)
    q = np.random.default_rng(3)
    for i in range(170):
        o = bpy.data.objects.new(f'g{i}', gm); S.collection.objects.link(o); o.scale = (q.uniform(.0003, .0011),) * 3
        p = np.array([q.uniform(-1.6, .5), q.uniform(.05, .85), q.uniform(1.4, 1.95)]); v = np.array([q.uniform(.25, .6), q.uniform(-.1, .1), q.uniform(-.03, .07)]); fz = q.uniform(0, 6)
        key(o, 'location', lambda f: tuple(p + v * f / 24 + np.array([0, 0, .012 * math.sin(f / 9 + fz)])))

# ------------------------------------------------------------ caméra
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); S.collection.objects.link(cam); S.camera = cam
cd.sensor_width = 36; cd.clip_end = 90000; cd.clip_start = .02
hh = lambda x, y: float(T.height(np.array([x]), np.array([y]))[0])
def look(f, pos, tgt, roll=0.):
    q = (Vector(tgt) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); m = q.to_matrix() @ Matrix.Rotation(rad(roll), 3, 'Z')
    cam.location = pos; cam.rotation_euler = m.to_euler('XYZ', prev) if prev else m.to_euler(); 
    cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_euler', frame=f); return cam.rotation_euler.copy()
prev = None
n1 = lambda f, s, a: a * (math.sin(f * .071 + s) + .6 * math.sin(f * .163 + 2.1 * s) + .25 * math.sin(f * .41 + 3 * s))
for f in range(0, NF + 2):
    u = f / NF; rl = 0.
    if SHOT == 'P':
        cd.lens = 38; pos = (26 - 16 * u, -196 + 12 * u, 74 - 5 * u); tgt = (pos[0] - 8, pos[1] + 200, pos[2] + 200 * math.tan(rad(3.2))); rl = 8 - 3 * u
    elif SHOT == 'D':
        cd.lens = 34; pos = (1.4 - .9 * u, -9.6 + 1.2 * u, 1.35 + .35 * u); k = 60.; tgt = (pos[0] - .25 * k + n1(f, 1, .03), pos[1] + k, pos[2] + .040 * k + n1(f, 2, .03))
    elif SHOT == 'E':
        cd.lens = 45; e = sm(-.2, 1.2, u); z0 = gh(.7, -1.2); pos = (1.78 - .28 * e, -1.62 + .20 * e, z0 + .20 + .05 * e); tgt = (.6 + n1(f, 1, .002), -1.21, z0 + .12 + .10 * sm(100, 150, f) + n1(f, 2, .002))
    elif SHOT == 'F':
        cd.lens = 58; a = rad(48 - 34 * sm(-.15, 1.15, u)); D = 2.25 - .45 * u; pos = (D * math.sin(a), .1 + D * math.cos(a), 1.42 + .10 * u); tgt = (.02 + n1(f, 1, .004), .18, 1.49 + .07 * u + n1(f, 2, .004))
    elif SHOT == 'G':
        cd.lens = 18; e = sm(-.2, 1.2, u); pos = (-390 + 90 * e, 1235 + 50 * e, gh(-345, 1260) + 9 + 22 * e); tgt = (-10, 1700, 195 + 45 * e); rl = -7 + 5 * e; k = .5 * sm(30, 100, f); tgt = (tgt[0] + n1(f * 5, 1, k), tgt[1], tgt[2] + n1(f * 5.7, 2, k))
    else:
        cd.lens = 47; e = sm(-.1, 1.1, u); pos = (-.12 + .10 * e, -13.6 + 1.0 * e, gh(0, -13.4) + 2.15 + .15 * e); k = 14.; tgt = (.10 - .10 * e + n1(f, 1, .02), pos[1] + k, pos[2] + k * math.tan(rad(6.9 - .4 * e)) + n1(f, 2, .02))
    prev = look(f, pos, tgt, rl)
if SHOT == 'E': cd.dof.use_dof = True; cd.dof.aperture_fstop = 2.8; cd.dof.focus_distance = 1.05
if SHOT == 'F':
    cd.dof.use_dof = True; cd.dof.aperture_fstop = 3.5; key(cd.dof, 'focus_distance', lambda f: (2.25 - .45 * f / NF) - (.42 - .27 * sm(50, 90, f)))
if SHOT == 'H':
    cd.dof.use_dof = True; cd.dof.aperture_fstop = 2.; key(cd.dof, 'focus_distance', lambda f: max(3., 13.6 + 4.3 - .56 * f / 24 - f / NF)); sl.angle = rad(4)

# ------------------------------------------------------------ rendu
S.render.engine = 'CYCLES'; cy = S.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.adaptive_min_samples = max(6, SPP // 3)
cy.max_bounces = 4; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.transparent_max_bounces = 6; cy.sample_clamp_indirect = 4; cy.sample_clamp_direct = 0
cy.caustics_reflective = cy.caustics_refractive = False; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; cy.denoising_prefilter = 'FAST'
S.render.use_persistent_data = True; S.render.use_motion_blur = True; S.render.motion_blur_shutter = .5
S.render.resolution_x = WID; S.render.resolution_y = round(WID / 2.39 / 2) * 2; S.render.resolution_percentage = 100
vl = S.view_layers[0]; vl.use_pass_z = True
im = S.render.image_settings; im.media_type = 'MULTI_LAYER_IMAGE'; im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '16'; im.exr_codec = 'ZIP'
import time
for f in sorted({*range(F0, F1 + 1, STEP), *([F1] if F1 == NF else [])}):
    fn = f'{OUT}/{SHOT}_{f:04d}'
    if os.path.exists(fn + '.exr'): continue
    S.frame_set(f); t0 = time.time(); S.render.filepath = fn + '.exr'
    M = cam.matrix_world
    bpy.ops.render.render(write_still=True)
    json.dump(dict(m=[list(r) for r in M], lens=cd.lens, sun=list(sd), f=f, lit=LIT(f), core=CORE(f), open=OPEN(f), ring=list(root.location) if SHOT in 'GH' else None, rscale=root.scale[0] if SHOT in 'GH' else 0), open(fn + '.json', 'w'))
    print('FRAME', SHOT, f, round(time.time() - t0, 1), flush=True)
