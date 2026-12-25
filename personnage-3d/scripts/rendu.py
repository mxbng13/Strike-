"""Rendu : python rendu.py fichier.blend dossier echelle% echantillons threads Cam_1,Cam_2,..."""
import bpy, sys
f,out,pc,sp,th,cs=sys.argv[1:7]; bpy.ops.wm.open_mainfile(filepath=f,use_scripts=False); sc=bpy.context.scene; r=sc.render; r.threads_mode='FIXED'; r.threads=int(th); sc.cycles.samples=int(sp); r.resolution_percentage=int(pc); r.image_settings.file_format='PNG'
import os
if os.environ.get('CADRE'): r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=[float(v) for v in os.environ['CADRE'].split(',')]
for q in cs.split(','):
    c=[o for o in bpy.data.objects if o.type=='CAMERA' and o.name.startswith(q)][0]; sc.camera=c; r.resolution_x,r.resolution_y=c['res'][0],c['res'][1]; r.filepath=f'{out}/{c.name[4:]}.png'; bpy.ops.render.render(write_still=True); print('OK',c.name)
