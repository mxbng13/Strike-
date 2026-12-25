"""Etape 1 : anatomie et sculpture du visage (base MakeHuman CC0 via MPFB)."""
import bpy, sys, os
W = os.environ['WORK']
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T

macro = dict(gender=1.0, age=0.47, muscle=0.54, weight=0.46, proportions=0.60, height=0.56,
             cupsize=0.5, firmness=0.5, race=dict(asian=0.04, caucasian=0.86, african=0.10))
body = H.create_human(mask_helpers=True, macro_detail_dict=macro)
body.name = 'Corps'
# Sculpture : valeurs + legere asymetrie gauche/droite naturelle
D = {
 'head-oval':.25,'head-rectangular':.20,'head-scale-horiz-decr':.12,'head-fat-decr':.22,
 'forehead-temple-decr':.10,'forehead-scale-vert-decr':.25,
 'chin-width-incr':.18,'chin-prominent-incr':.18,'chin-bones-incr':.30,'chin-height-incr':.05,'chin-cleft-incr':.10,
 'nose-hump-incr':.16,'nose-scale-vert-incr':.08,'nose-width2-decr':.15,'nose-point-width-decr':.20,'nose-flaring-decr':.20,'nose-point-up':.10,'nose-trans-in':.04,
 'mouth-scale-horiz-incr':.15,'mouth-lowerlip-volume-incr':.15,'mouth-upperlip-volume-incr':.10,'mouth-cupidsbow-incr':.25,'mouth-philtrum-volume-incr':.2,'mouth-angles-up':.06,
 'eyebrows-trans-down':.10,'eyebrows-trans-forward':.20,
 'l-cheek-bones-incr':.30,'r-cheek-bones-incr':.26,'l-cheek-volume-decr':.25,'r-cheek-volume-decr':.29,
 'l-eye-scale-incr':.10,'r-eye-scale-incr':.10,'l-eye-height2-incr':.10,'r-eye-height2-incr':.05,'l-eye-height1-incr':.12,'r-eye-height1-incr':.12,
 'l-eye-corner1-up':.05,'r-eye-corner1-up':.09,'l-eye-bag-decr':.2,'r-eye-bag-decr':.2,
 'l-ear-scale-decr':.12,'r-ear-scale-decr':.10,'l-ear-wing-decr':.20,'r-ear-wing-decr':.12,
 'torso-scale-horiz-decr':.22,'neck-scale-horiz-incr':.10,'neck-scale-depth-incr':.10}
import json
json.dump(D, open(W+'/visage.json','w'), indent=1)
for k,v in D.items():
    p=T.target_full_path(k); assert p, k
    T.load_target(body, p, weight=v, name=k)
dg=bpy.context.evaluated_depsgraph_get(); me=body.evaluated_get(dg).to_mesh()
zs=[v.co.z for v in me.vertices]; print('TAILLE',max(zs)-min(zs),'verts',len(me.vertices),'full',len(body.data.vertices))
print([g.name for g in body.vertex_groups if not g.name.startswith('joint')])
print([u.name for u in body.data.uv_layers])
bpy.ops.wm.save_as_mainfile(filepath=W+'/01.blend')
