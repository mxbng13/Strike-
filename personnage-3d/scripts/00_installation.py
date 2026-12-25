"""Etape 0 : installe MPFB et les ressources MakeHuman (CC0) dans Blender (pip install bpy pillow scipy).
Variable SOURCES = dossier contenant  mpfb/ (extension MPFB 2.0.18 decompressee, https://extensions.blender.org/add-ons/mpfb/)
et  packs/ (un dossier par archive decompressee : makehuman_system_assets_cc0, faceunits01,
https://static.makehumancommunity.org/assets/assetpacks.html).
Variables des etapes suivantes : WORK (dossier temporaire), TEX (sortie des textures),
SKIN (packs/makehuman_system_assets_cc0/skins/young_caucasian_male2/young_lightskinned_male_diffuse2.png),
VET (packs/makehuman_system_assets_cc0/clothes)."""
import bpy, os, shutil, glob
S = os.environ['SOURCES']
ext = bpy.utils.user_resource('EXTENSIONS', path='user_default', create=True)
if not os.path.exists(ext + '/mpfb'): shutil.copytree(S + '/mpfb', ext + '/mpfb')
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
from bl_ext.user_default.mpfb.services.locationservice import LocationService
for p in glob.glob(S + '/packs/*/'): shutil.copytree(p, LocationService.get_user_data(), dirs_exist_ok=True)
print('Installation terminee')
