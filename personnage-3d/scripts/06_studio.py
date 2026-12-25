"""Etape 6 : liaison des yeux au rig, controleur d'expressions, pose, studio 3 points, cameras, organisation."""
import bpy, os, math
from mathutils import Vector, Matrix, Quaternion
W=os.environ['WORK']; bpy.ops.wm.open_mainfile(filepath=W+'/05.blend'); sc=bpy.context.scene; O=bpy.data.objects; rig=O['Rig_Corps']; body=O['Corps']
for s,b in (('Gauche','L'),('Droit','R')):
    for n in ('Oeil_','Cornee_'):
        o=O[n+s]; o.parent=rig; vg=o.vertex_groups.new(name='DEF-eye.'+b); vg.add(range(len(o.data.vertices)),1,'REPLACE'); m=o.modifiers.new('Armature','ARMATURE'); m.object=rig
# expressions : 51 curseurs + pilotes
c=bpy.data.objects.new('Controle_Expressions',None); sc.collection.objects.link(c); c.empty_display_type='CIRCLE'; c.empty_display_size=.06; c.location=(.30,-.05,1.66); c.rotation_euler=(math.pi/2,0,0); c.parent=rig
import json; D=json.load(open(W+'/visage.json')); kb=body.data.shape_keys.key_blocks
ex=[k.name for k in kb if k.name[:3] in('bro','che','eye','jaw','mou','nos','ton') and k.name not in D and '-' not in k.name and '$' not in k.name]
for n in ex:
    c[n]=0.0; c.id_properties_ui(n).update(min=0,max=1,soft_min=0,soft_max=1)
    for o in (body,O['Dents'],O['Langue']):
        k=o.data.shape_keys and o.data.shape_keys.key_blocks.get(n)
        if k:
            d=k.driver_add('value').driver; d.type='SUM'; v=d.variables.new(); v.type='SINGLE_PROP'; v.targets[0].id=c; v.targets[0].data_path=f'["{n}"]'
print('expressions',len(ex))
for k,v in dict(mouthSmileLeft=.07,mouthSmileRight=.045,browDownLeft=.05,browDownRight=.05,eyeSquintLeft=.06,eyeSquintRight=.09).items(): 
    if k in c: c[k]=v
# pose detendue
B=rig.pose.bones
for s in 'LR': B['upper_arm_parent.'+s]['IK_FK']=1.0
def aim(name,d,k=1.):
    bpy.context.view_layer.update(); b=B[name]; cur=(b.tail-b.head).normalized(); q=cur.rotation_difference(Vector(d).normalized()); q=Quaternion().slerp(q,k); h=b.head.copy(); b.matrix=Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@b.matrix; bpy.context.view_layer.update()
for s,x in (('L',1),('R',-1)):
    aim('shoulder.'+s,(x*1.0,.12,-.02),.25); aim('upper_arm_fk.'+s,(x*.25,.04,-1)); aim('forearm_fk.'+s,(x*.10,-.27-.05*(x>0),-1)); aim('hand_fk.'+s,(x*.02,-.20,-1))
def vrille(n,a):
    bpy.context.view_layer.update(); b=B[n]; h=b.head.copy(); b.matrix=Matrix.Translation(h)@Matrix.Rotation(math.radians(a),4,(b.tail-b.head).normalized())@Matrix.Translation(-h)@b.matrix; bpy.context.view_layer.update()
for s,x in (('L',1),('R',-1)): vrille('forearm_fk.'+s,-x*10); vrille('hand_fk.'+s,-x*6)
def rot(n,x=0,y=0,z=0):
    b=B[n]; b.rotation_mode='XYZ'; b.rotation_euler=[math.radians(v) for v in (x,y,z)]
rot('head',1.5,-1.5,1.2)
for s,x in (('L',1),('R',-1)): b=B['foot_ik.'+s]; bpy.context.view_layer.update(); b.matrix=Matrix.Translation((-x*.080,-.03 if x>0 else .015,0))@b.matrix
for b in B:
    if b.name.startswith(('f_','thumb')) and '_master' in b.name: b.scale=(1,{'f_i':.93,'f_m':.90,'f_r':.87,'f_p':.86}.get(b.name[:3],.95),1)
# studio
col=lambda n: (bpy.data.collections.new(n))
C={n:col(n) for n in ('01_Personnage','02_Pilosite','03_Vetements','04_Rig','05_Studio','06_Cameras','07_Widgets')}
for q in C.values(): sc.collection.children.link(q)
import bmesh
R_=2.2; F_=6.5; pr=[(F_*i/8,0) for i in range(9)]+[(F_+R_*math.sin(a),R_-R_*math.cos(a)) for a in [i*math.pi/2/16 for i in range(1,17)]]+[(F_+R_,9)]; SG=96
me=bpy.data.meshes.new('Cyclo'); me.from_pydata([(r*math.cos(2*math.pi*k/SG),r*math.sin(2*math.pi*k/SG),z) for r,z in pr for k in range(SG)],[],[(i*SG+k,i*SG+(k+1)%SG,(i+1)*SG+(k+1)%SG,(i+1)*SG+k) for i in range(len(pr)-1) for k in range(SG)]); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); cy=bpy.data.objects.new('Fond_Studio',me); sc.collection.objects.link(cy)
m=bpy.data.materials.new('Fond_Studio'); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(.085,.088,.094,1); p.inputs['Roughness'].default_value=.75; p.inputs['Emission Color'].default_value=(.55,.62,.72,1); p.inputs['Emission Strength'].default_value=.022; me.materials.append(m)
rg=bpy.data.objects.new('Rig_Eclairage',None); sc.collection.objects.link(rg)
def light(n,loc,tgt,sx,sy,e,colr,spread=180):
    d=bpy.data.lights.new(n,'AREA'); d.shape='RECTANGLE'; d.size=sx; d.size_y=sy; d.energy=e; d.color=colr; d.spread=math.radians(spread); o=bpy.data.objects.new(n,d); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.parent=rg; return o
f=(0,-.08,1.62); light('Key_Light',(-1.25,-1.55,2.35),f,.9,1.1,44,(1,.94,.87)); light('Fill_Light',(1.9,-1.7,1.5),f,1.8,1.8,14,(.86,.92,1)); light('Rim_Light',(1.15,1.45,2.35),f,.35,1.3,24,(.93,.96,1),120); light('Rim_Light_2',(-1.5,1.35,2.0),f,.3,1.2,13,(1,.95,.9),120); light('Corps_Light',(-1.6,-3.0,1.9),(0,0,.7),1.8,2.2,75,(1,.96,.92)); light('Fond_Light',(0,4.2,4.6),(0,8.4,1.6),5.0,.8,60,(.80,.88,1))
w=bpy.data.worlds.new('Studio'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.55,.62,.72,1); bg.inputs[1].default_value=.09
# cameras
H=Vector((0,-.075,1.652)); b2=Vector((0,-.04,.90))
def cam(n,ang,dist,lens,t,elev=0,rx=1600,ry=2000,fs=11.):
    d=bpy.data.cameras.new(n); o=bpy.data.objects.new(n,d); sc.collection.objects.link(o); a=math.radians(ang); t=Vector(t); o.location=t+Vector((math.sin(a)*dist,-math.cos(a)*dist,elev)); o.rotation_euler=(t-o.location).to_track_quat('-Z','Y').to_euler(); d.lens=lens; d.sensor_width=36; d.sensor_fit='HORIZONTAL'
    eye=Vector((.029,-.147,1.665)) if ang>=0 else Vector((-.029,-.147,1.665)); d.dof.use_dof=fs<20; d.dof.aperture_fstop=fs; d.dof.focus_distance=max(.2,(eye-o.location).dot((t-o.location).normalized())) if ang!=180 else dist-.08; o['res']=(rx,ry); return o
T_=(0,-.05,1.606)
cams=[cam('Cam_1_Portrait_Face',0,1.75,165,T_,.01),cam('Cam_2_Portrait_Trois_Quarts',-36,1.75,165,T_,.03),cam('Cam_3_Profil_Gauche',90,1.75,165,T_,0,fs=14),cam('Cam_4_Profil_Droit',-90,1.75,165,T_,0,fs=14),cam('Cam_5_Dos',180,1.75,165,T_,.02,fs=14),
 cam('Cam_6_Corps_Face',0,6.2,150,b2,.12,1200,2000,22),cam('Cam_7_Corps_Profil',90,6.2,150,b2,.12,1200,2000,22),cam('Cam_8_Gros_Plan',-14,.95,150,(-.004,-.12,1.636),.0,2000,2000,13.)]
sc.camera=cams[0]
# organisation
def put(o,n):
    for q in list(o.users_collection): q.objects.unlink(o)
    C[n].objects.link(o)
for o in list(O):
    if o.name.startswith('WGT'): put(o,'07_Widgets')
    elif o.type=='CAMERA': put(o,'06_Cameras')
    elif o.type=='CURVES': put(o,'02_Pilosite'); o.parent=rig if False else None
    elif o.type=='LIGHT' or o in (cy,rg): put(o,'05_Studio')
    elif o.type=='ARMATURE' or o is c: put(o,'04_Rig')
    elif o.name in ('Tshirt','Jean','Veste','Baskets'): put(o,'03_Vetements')
    else: put(o,'01_Personnage')
bpy.context.view_layer.layer_collection.children['07_Widgets'].exclude=True
for o in O:
    if o.type=='ARMATURE': o.hide_render=True; o.show_in_front=True
    if o.type=='ARMATURE' and o is not rig: o.hide_viewport=True
for q in list(sc.collection.children):
    if q.name not in C and not q.objects and not q.children: bpy.data.collections.remove(q)
O['Fond_Studio'].hide_select=True
body.show_only_shape_key=False
r=sc.render; r.engine='CYCLES'; cy_=sc.cycles; cy_.samples=256; cy_.use_adaptive_sampling=True; cy_.adaptive_threshold=.015; cy_.use_denoising=True; cy_.max_bounces=10; cy_.transmission_bounces=8; cy_.transparent_max_bounces=12; cy_.caustics_refractive=False; cy_.caustics_reflective=False; cy_.sample_clamp_indirect=4; r.film_transparent=False; sc.cycles_curves.shape='RIBBONS'; cy_.denoising_prefilter='ACCURATE'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.0
sc.unit_settings.system='METRIC'
bpy.ops.outliner.orphans_purge(do_local_ids=True,do_recursive=True)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=W+'/06.blend',compress=True)
