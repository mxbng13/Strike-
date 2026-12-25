"""Etape 2 : yeux sur mesure, dents, vetements, rig Rigify, blendshapes ARKit."""
import bpy, os, math, numpy as np, bmesh
W=os.environ['WORK']
bpy.ops.wm.open_mainfile(filepath=W+'/01.blend')
for m in ('rigify','bl_ext.user_default.mpfb'): bpy.ops.preferences.addon_enable(module=m)
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.faceservice import FaceService as F
from bl_ext.user_default.mpfb.services.rigservice import RigService as R
from bl_ext.user_default.mpfb.services.locationservice import LocationService as L
data=L.get_user_data(); body=bpy.data.objects['Corps']; sc=bpy.context.scene

def mixed(o):
    kb=o.data.shape_keys.key_blocks; n=len(o.data.vertices); a=np.empty(n*3); kb[0].data.foreach_get('co',a); base=a.copy(); r=a.copy()
    for k in kb[1:]:
        if k.value: k.data.foreach_get('co',a); r+=k.value*(a-base)
    return r.reshape(-1,3)
def group(o,g):
    i=o.vertex_groups[g].index; return [v.index for v in o.data.vertices if any(x.group==i for x in v.groups)]

meta=H.add_builtin_rig(body,'rigify.human_toes')
def asset(p,t,**k):
    before=set(bpy.data.objects); H.add_mhclo_asset(os.path.join(data,p),body,asset_type=t,subdiv_levels=0,**k)
    return [o for o in bpy.data.objects if o not in before and o.type=='MESH'][0]
suit=asset('clothes/male_casualsuit06/male_casualsuit06.mhclo','Clothes')
coat=asset('clothes/male_casualsuit05/male_casualsuit05.mhclo','Clothes')
shoes=asset('clothes/shoes05/shoes05.mhclo','Clothes'); shoes.name='Baskets'
teeth=asset('teeth/teeth_base/teeth_base.mhclo','Teeth'); teeth.name='Dents'
tongue=asset('tongue/tongue01/tongue01.mhclo','Tongue'); tongue.name='Langue'

def islands(o):
    par=list(range(len(o.data.vertices)))
    def r(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for e in o.data.edges: par[r(e.vertices[0])]=r(e.vertices[1])
    d={}
    for i in range(len(par)): d.setdefault(r(i),[]).append(i)
    return sorted(d.values(),key=len,reverse=True)
def keep(o,ids,name):
    c=o.copy(); c.data=o.data.copy(); sc.collection.objects.link(c); c.name=c.data.name=name
    bm=bmesh.new(); bm.from_mesh(c.data); s=set(ids); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.index not in s],context='VERTS'); bm.to_mesh(c.data); bm.free(); return c
isl=islands(suit); print('suit',[len(i) for i in isl]); tee=keep(suit,isl[0],'Tshirt'); jean=keep(suit,isl[1],'Jean')
isl=islands(coat); print('coat',[len(i) for i in isl]); jacket=keep(coat,isl[0],'Veste')
for o in (suit,coat): bpy.data.objects.remove(o)

# --- Yeux : sclere + iris concave + pupille creuse, cornee transparente bombee
co=mixed(body); RI=.0061
def revolve(name,prof,seg=96):
    v=[];f=[];
    for r,d in prof: v+=[(r*math.cos(2*math.pi*s/seg),-d,r*math.sin(2*math.pi*s/seg)) for s in range(seg)]
    for i in range(len(prof)-1):
        for s in range(seg): f.append((i*seg+s,(i+1)*seg+s,(i+1)*seg+(s+1)%seg,i*seg+(s+1)%seg))
    f.append(tuple(range(seg))); m=bpy.data.meshes.new(name); m.from_pydata(v,[],f)
    bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(m);bm.free()
    return m
for side in 'lr':
    p=co[group(body,f'helper-{side}-eye')]; lo,hi=p.min(0),p.max(0); c=(lo+hi)/2; Rr=(hi[0]-lo[0])/2*.985
    dI=math.sqrt(Rr*Rr-RI*RI)
    inner=[(.0004,dI-.0036),(.0016,dI-.0034),(.00200,dI-.0012),(.00206,dI-.00100)]
    inner+=[(.00206+(RI-.00206)*t,dI-.00100-.0002*math.sin(math.pi*t)+.0004*t) for t in np.linspace(.08,1,14)]
    a0=math.asin(RI/Rr); inner+=[(Rr*math.sin(a),Rr*math.cos(a)) for a in np.linspace(a0*1.01,math.pi*.98,48)]
    def cor(a):
        r=Rr+.00012; x=r*math.sin(a); d=r*math.cos(a); t=max(0,1-(x/(RI*1.08))**2) if a<1.5 else 0
        return (x,d+.0013*t**1.3*1.0)
    outer=[cor(a) for a in np.concatenate([np.linspace(.01,a0*1.2,30),np.linspace(a0*1.24,math.pi*.98,36)])]
    S_='Gauche' if side=='l' else 'Droit'
    for nm,pr in (('Oeil',inner),('Cornee',outer)):
        m=revolve(f'{nm}_{S_}',pr); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
        o=bpy.data.objects.new(f'{nm}_{S_}',m); sc.collection.objects.link(o); o.location=c
        uv=m.uv_layers.new(name='UVMap')
        for l in m.loops: v=m.vertices[l.vertex_index].co; uv.data[l.index].uv=(.5+v.x/Rr/2.02,.5+v.z/Rr/2.02)
        o['rayon']=Rr
    print('oeil',side,c,Rr)

F.load_targets(body,load_microsoft_visemes=False,load_arkit_faceunits=True); 
try: F.interpolate_targets(body)
except Exception as e: print('interp',e)
rig=R.generate_rigify_rig(meta,name='Rig_Corps'); rig=rig or [o for o in bpy.data.objects if o.type=='ARMATURE' and o is not meta][0]
print('RIG',rig.name,len(rig.data.bones),'parents',{o.name:(o.parent.name if o.parent else None,[m.type for m in o.modifiers]) for o in bpy.data.objects if o.type=='MESH' and not o.name.startswith('WGT')})
print([b.name for b in rig.pose.bones if any(k in b.name for k in('head','neck','upper_arm','forearm','hand','shoulder','torso','chest')) and not b.name.startswith(('ORG','MCH','DEF','VIS'))])
print('keys',len(body.data.shape_keys.key_blocks),[k.name for k in body.data.shape_keys.key_blocks][-12:], 'teeth', teeth.data.shape_keys and len(teeth.data.shape_keys.key_blocks))
# la sculpture devient la forme de base ; ses curseurs restent disponibles a 0 comme retouches relatives
kb=body.data.shape_keys.key_blocks; m_=len(body.data.vertices); a=np.empty(m_*3); kb[0].data.foreach_get('co',a); b0=a.copy(); dl=[]; new=b0.copy()
for k in kb[1:]:
    k.data.foreach_get('co',a); dl.append(a-b0); new+=k.value*dl[-1]
body.data.vertices.foreach_set('co',new); kb[0].data.foreach_set('co',new)
for k,d in zip(kb[1:],dl): k.data.foreach_set('co',new+d); k.value=0
body.data.update()
bpy.ops.wm.save_as_mainfile(filepath=W+'/02.blend')
