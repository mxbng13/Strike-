"""Etape 5 : materiaux PBR, corrections de vetements, controleurs du visage, studio et cameras."""
import bpy, os, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
W=os.environ['WORK']; T=os.environ['TEX']; VT=os.environ['VET']
bpy.ops.wm.open_mainfile(filepath=W+'/04.blend'); sc=bpy.context.scene; O=bpy.data.objects; body=O['Corps']; rig=O['Rig_Corps']
def img(p,nc=False):
    i=bpy.data.images.load(p,check_existing=True)
    if nc: i.colorspace_settings.name='Non-Color'
    return i
class G:
    def __init__(s,name):
        s.m=bpy.data.materials.get(name) or bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear(); s.out=s('OutputMaterial'); s.x=0
    def __call__(s,typ,inp={},**k):
        n=s.t.nodes.new('ShaderNode'+typ)
        for a,b in k.items(): setattr(n,a,b)
        for a,b in inp.items():
            if isinstance(b,bpy.types.NodeSocket): s.t.links.new(b,n.inputs[a])
            else: n.inputs[a].default_value=b
        n.location=(len(s.t.nodes)*60-900,(len(s.t.nodes)%6)*-190); return n
    def tex(s,p,nc=False,uv=None): return s('TexImage',{'Vector':uv} if uv else {},image=img(p,nc))
    def math(s,op,a,b=0,c=0): return s('Math',{0:a,1:b,2:c},operation=op).outputs[0]
    def mix(s,f,a,b,blend='MIX'):
        n=s('Mix',data_type='RGBA',blend_type=blend)
        for i,v in ((0,f),(6,a),(7,b)):
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,n.inputs[i])
            else: n.inputs[i].default_value=v
        return n.outputs[2]
    def end(s,sh): s.t.links.new(sh.outputs[0] if hasattr(sh,'outputs') else sh,s.out.inputs[0]); return s.m
def setmat(o,m): o.data.materials.clear(); o.data.materials.append(m)
# ---- PEAU
body.add_rest_position_attribute=True  # repere de repos : cheveux et micro-relief
g=G('Peau'); al=g.tex(T+'/Peau_Albedo_4K.png'); ro=g.tex(T+'/Peau_Rugosite_4K.png',1); hi=g.tex(T+'/Peau_Relief_4K.png',1); mk=g.tex(T+'/Peau_Masques_4K.png',1); sp=g('SeparateColor',{0:mk.outputs[0]})
ra=g('Attribute',attribute_name='rest_position').outputs['Vector']
vo=g('TexVoronoi',{'Vector':ra,'Scale':1500.},feature='DISTANCE_TO_EDGE'); cell=g.math('MINIMUM',vo.outputs[0],.22)
no=g('TexNoise',{'Vector':ra,'Scale':700.,'Detail':3.}); fold=g('TexNoise',{'Vector':ra,'Scale':120.,'Detail':3.})
b1=g('Bump',{'Height':fold.outputs[0],'Strength':.10,'Distance':.0010}); b2=g('Bump',{'Height':hi.outputs[0],'Strength':.8,'Distance':.0007,'Normal':b1.outputs[0]})
b3=g('Bump',{'Height':cell,'Strength':.22,'Distance':.00025,'Normal':b2.outputs[0]}); b4=g('Bump',{'Height':no.outputs[0],'Strength':.16,'Distance':.0002,'Normal':b3.outputs[0]})
rr=g.math('ADD',ro.outputs[0],g.math('MULTIPLY',g.math('SUBTRACT',no.outputs[0],.5),.18))
hsv=g('HueSaturation',{'Saturation':.97,'Value':.80,'Color':al.outputs[0]})
p=g('BsdfPrincipled',{'Base Color':hsv.outputs[0],'Roughness':rr,'IOR':1.42,'Subsurface Weight':1.,'Subsurface Radius':(1.,.36,.19),'Subsurface Scale':.0034,'Subsurface Anisotropy':.75,'Specular IOR Level':.48,'Coat Weight':.10,'Coat Roughness':.28,'Normal':b4.outputs[0],'Coat Normal':b2.outputs[0]},subsurface_method='RANDOM_WALK_SKIN')
setmat(body,g.end(p)); body.data.polygons.foreach_set('use_smooth',[True]*len(body.data.polygons))
# ---- YEUX
g=G('Oeil'); t=g.tex(T+'/Oeil_Albedo_2K.png'); ge=g('NewGeometry')
p=g('BsdfPrincipled',{'Base Color':t.outputs[0],'Roughness':.35,'Subsurface Weight':.25,'Subsurface Radius':(1.,.5,.35),'Subsurface Scale':.0015,'Specular IOR Level':.25}); mo=g.end(p)
g=G('Cornee'); ns=g('TexNoise',{'Scale':260.,'Detail':2.}); bu=g('Bump',{'Height':ns.outputs[0],'Strength':.025,'Distance':.0004}); gl=g('BsdfGlass',{'Roughness':.015,'IOR':1.37,'Normal':bu.outputs[0]}); tr=g('BsdfTransparent'); lp=g('LightPath')
f=g.math('MAXIMUM',lp.outputs['Is Shadow Ray'],lp.outputs['Is Diffuse Ray']); mc=g.end(g('MixShader',{0:f,1:gl.outputs[0],2:tr.outputs[0]}))
for s in ('Gauche','Droit'): setmat(O['Oeil_'+s],mo); setmat(O['Cornee_'+s],mc)
# ---- POILS
def hair(name,mel,red,rough,var=.12,tint=None):
    g=G(name); a=g('Attribute',attribute_name='alea',attribute_type='GEOMETRY').outputs['Fac']; hi=g('HairInfo') if hasattr(bpy.types,'ShaderNodeHairInfo') else None
    m=g.math('ADD',mel,g.math('MULTIPLY',g.math('SUBTRACT',a,.5),var)); 
    return g.end(g('BsdfHairPrincipled',{'Melanin':m,'Melanin Redness':red,'Roughness':rough,'Radial Roughness':.38,'Random Roughness':.15,'Coat':.0,'IOR':1.55,'Offset':math.radians(2.5)},model='CHIANG',parametrization='MELANIN'))
hair('Cheveux',.994,.0,.34,.006); hair('Poils_Visage',.955,.12,.35,.04); hair('Cils',.95,.4,.3); hair('Duvet',.22,.45,.45)
# ---- VETEMENTS
def cloth(name,base,normal,scale,strength,rough,sheen,nstr=1.,ao=None,uvs=(1,1),weave='WAVE'):
    g=G(name); uv=g('UVMap'); col=base(g); mp=g('Mapping',{0:uv.outputs[0],'Scale':(scale,scale*uvs[1],1)})
    w1=g('TexWave',{'Vector':mp.outputs[0],'Scale':1.,'Distortion':.6,'Detail Scale':2.},bands_direction='X' if weave=='WAVE' else 'DIAGONAL'); w2=g('TexWave',{'Vector':mp.outputs[0],'Scale':1.,'Distortion':.6},bands_direction='Y')
    h=g.math('MULTIPLY',w1.outputs[1],w2.outputs[1]) if weave=='WAVE' else w1.outputs[1]
    N={}
    if normal: N={'Normal':g('NormalMap',{'Color':g.tex(normal,1).outputs[0],'Strength':nstr}).outputs[0]}
    ra=g('TexCoord').outputs['Object']; nz=g('TexNoise',{'Vector':ra,'Scale':38.,'Detail':5.}); b0=g('Bump',{'Height':nz.outputs[0],'Strength':.22,'Distance':.006,**N}); b=g('Bump',{'Height':h,'Strength':strength,'Distance':.0004,'Normal':b0.outputs[0]})
    var=g.mix(1.,col,g('ValToRGB',{0:h}).outputs[0] if False else g('CombineColor',{0:g.math('MULTIPLY_ADD',h,.28,.74),1:g.math('MULTIPLY_ADD',h,.28,.74),2:g.math('MULTIPLY_ADD',h,.28,.74)}).outputs[0],'MULTIPLY')
    if ao: var=g.mix(.7,var,g.tex(ao).outputs[0],'MULTIPLY')
    return g.end(g('BsdfPrincipled',{'Base Color':var,'Roughness':rough,'Sheen Weight':sheen,'Sheen Roughness':.45,'Specular IOR Level':.25,'Normal':b.outputs[0]}))
c6=VT+'/male_casualsuit06/male_casualsuit06_'; c5=VT+'/male_casualsuit05/male_casualsuit05_'
def heather(g):
    n=g('TexNoise',{'Vector':g('TexCoord').outputs['Object'],'Scale':900.,'Detail':2.}); return g.mix(n.outputs[0],(.26,.265,.275,1),(.50,.505,.515,1))
setmat(O['Tshirt'],cloth('Tshirt_Coton',heather,c6+'normal.png',420,.35,.88,.12,.9))
setmat(O['Jean'],cloth('Jean_Denim',lambda g:g('HueSaturation',{'Saturation':.62,'Value':.50,'Color':g.tex(c6+'diffuse.png').outputs[0]}).outputs[0],c6+'normal.png',520,.5,.82,.10,1.2,weave='TWILL'))
setmat(O['Veste'],cloth('Veste_Toile',lambda g:g('HueSaturation',{'Hue':.5,'Saturation':.9,'Value':.85,'Color':g.tex(c5+'diffuse.png').outputs[0]}).outputs[0],c5+'normal.png',430,.55,.78,.10,1.3))
g=G('Baskets'); t=g.tex(VT+'/shoes05/shoes05_diffuse.png'); h=g('HueSaturation',{'Saturation':.12,'Value':.85,'Color':t.outputs[0]}); b=g('Bump',{'Height':t.outputs[0],'Strength':.35,'Distance':.0015}); setmat(O['Baskets'],g.end(g('BsdfPrincipled',{'Base Color':h.outputs[0],'Roughness':.55,'Normal':b.outputs[0]})))
for nm in ('Dents','Langue'):
    for m in O[nm].data.materials:
        if m and m.use_nodes:
            for nd in m.node_tree.nodes:
                if nd.type=='BSDF_PRINCIPLED': nd.inputs['Roughness'].default_value=.25; nd.inputs['Subsurface Weight'].default_value=.2; nd.inputs['Subsurface Scale'].default_value=.002
    if O[nm].data.materials: O[nm].data.materials[0].name=nm
# ---- superposition : masques non destructifs sous la veste
def bv(o): d=o.data; return BVHTree.FromPolygons([v.co.copy() for v in d.vertices],[tuple(p.vertices) for p in d.polygons])
Jb=bv(O['Veste']); Tb=bv(O['Tshirt']); Ln=bv(O['Jean'])
def cover(o,co,nn,bvh,rout,rin):
    out=[]
    for c,n in zip(co,nn): out.append(bvh.ray_cast(c-n*rin,n,rout+rin)[0] is not None)
    return np.array(out)
def erode(o,c,k):
    E=np.array([e.vertices[:] for e in o.data.edges])
    for _ in range(k): b=c.copy(); np.logical_and.at(b,E[:,0],c[E[:,1]]); np.logical_and.at(b,E[:,1],c[E[:,0]]); c=b
    return c
def hide(o,c,name):
    vg=o.vertex_groups.new(name=name); vg.add([int(i) for i in np.where(c)[0]],1.,'REPLACE'); m=o.modifiers.new(name,'MASK'); m.vertex_group=name; m.invert_vertex_group=True
tee=O['Tshirt']; tc=[v.co.copy() for v in tee.data.vertices]; tn=[v.normal.copy() for v in tee.data.vertices]; cj=cover(tee,tc,tn,Jb,.06,.03); hide(tee,erode(tee,cj,3),'Cache_sous_veste')
# le t-shirt couvert passe 16 mm sous la couche la plus interne de la veste, avec raccord progressif
nt_=len(tc); depth=np.zeros(nt_); E_=np.array([e.vertices[:] for e in tee.data.edges])
for i,(q,n) in enumerate(zip(tc,tn)):
    h=Jb.ray_cast(q-n*.045,n,.105)
    if h[0] is not None: depth[i]=max(0.,.045-h[3]+.016)
hit=depth>0; base=depth.copy()
for _ in range(6):
    s_=np.zeros(nt_); k_=np.zeros(nt_)
    for u,v in ((0,1),(1,0)): np.add.at(s_,E_[:,u],depth[E_[:,v]]); np.add.at(k_,E_[:,u],1)
    depth=np.maximum(base,.85*s_/np.maximum(k_,1))
for i in range(nt_):
    dl=tn[i]*float(min(depth[i],.05)); tee.data.vertices[i].co=tc[i]-dl
    for k in (tee.data.shape_keys.key_blocks if tee.data.shape_keys else ()): k.data[i].co=k.data[i].co-dl
# memes poids d'armature que la veste la ou elle le couvre : les deux couches bougent ensemble
from mathutils.kdtree import KDTree
jv=O['Veste'].data.vertices; kj=KDTree(len(jv)); [kj.insert(v.co,v.index) for v in jv]; kj.balance(); jg=O['Veste'].vertex_groups
for i in np.where(hit)[0]:
    j=kj.find(tc[i])[1]
    for gi in [g_.group for g_ in tee.data.vertices[i].groups]:
        nm=tee.vertex_groups[gi]
        if nm.name.startswith('DEF-'): nm.remove([int(i)])
    for g_ in jv[j].groups:
        nm=jg[g_.group].name
        if nm.startswith('DEF-') and g_.weight>0: (tee.vertex_groups.get(nm) or tee.vertex_groups.new(name=nm)).add([int(i)],g_.weight,'REPLACE')
print('t-shirt sous veste',int(hit.sum()),'enfoncement max mm',round(depth.max()*1000,1))
kb=body.data.shape_keys.key_blocks; m_=len(body.data.vertices); a=np.empty(m_*3); kb[0].data.foreach_get('co',a); b0=a.copy(); co=a.copy()
for k in kb[1:]:
    if k.value: k.data.foreach_get('co',a); co+=k.value*(a-b0)
co=[Vector(v) for v in co.reshape(-1,3)]; nn=[v.normal.copy() for v in body.data.vertices]
cb=cover(body,co,nn,Jb,.07,.015)|cover(body,co,nn,Tb,.05,.012)|cover(body,co,nn,Ln,.06,.012); feet=np.array([c.z<.10 for c in co]); hide(body,erode(body,cb,2)|feet,'Cache_sous_vetements')
print('caches tee',cj.sum(),'corps',cb.sum())
# ordre des modificateurs : armature, masques, lissage
while body.modifiers[-1].name!='Lissage':
    i=body.modifiers.find('Lissage'); body.modifiers.move(i,len(body.modifiers)-1)
for nm,th in (('Tshirt',.0011),('Jean',.0016),('Veste',.0022),('Baskets',0),('Dents',0),('Langue',0)):
    o=O[nm]; s=o.modifiers.new('Lissage','SUBSURF'); s.levels=1; s.render_levels=2; o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    if th: q=o.modifiers.new('Epaisseur','SOLIDIFY'); q.thickness=th; q.offset=-1; q.use_even_offset=False
ss=body.modifiers['Lissage']; ss.levels=1; ss.render_levels=2
# ---- cheveux accroches a la peau
gn=bpy.data.node_groups.new('Suivre_la_peau','GeometryNodeTree'); gn.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); gn.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
i=gn.nodes.new('NodeGroupInput'); d=gn.nodes.new('GeometryNodeDeformCurvesOnSurface'); u=gn.nodes.new('NodeGroupOutput'); gn.links.new(i.outputs[0],d.inputs[0]); gn.links.new(d.outputs[0],u.inputs[0])
HAIR=[o for o in O if o.type=='CURVES']
for o in HAIR: o.modifiers.new('Suivre_la_peau','NODES').node_group=gn
bpy.ops.wm.save_as_mainfile(filepath=W+'/05.blend')
