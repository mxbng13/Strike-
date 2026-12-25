# Personnage 3D : homme, 20 ans

Ouvrir `personnage.blend` avec **Blender 5.3 ou plus récent** (toutes les textures sont incluses dans le fichier).
Accepter l'exécution des scripts à l'ouverture pour afficher le panneau de contrôle du rig (onglet *Item*).

## Contenu
| Élément | Où |
|---|---|
| Scène source (maillage, matériaux, rig, caméras, lumières) | `personnage.blend` |
| Peau 4K : albédo, rugosité, relief, masques ; œil 2K | `textures/` |
| Textures des vêtements | `textures/vetements/` |
| Rendus et planche | `rendus/` |
| Scripts de fabrication, dans l'ordre | `scripts/` |

## Collections
`01_Personnage`, `02_Pilosite`, `03_Vetements`, `04_Rig`, `05_Studio`, `06_Cameras`, `07_Widgets` (masquée, utilisée par le rig).

## Animer
- **Corps** : armature `Rig_Corps` (Rigify, bras et jambes IK/FK). Les os `eye_common`, `jaw_master`, lèvres, paupières et sourcils contrôlent le visage.
- **Expressions** : sélectionner `Controle_Expressions`, puis *Object Properties > Custom Properties* : 52 curseurs de 0 à 1 (norme ARKit).
- **Retoucher la morphologie** : clés de forme du `Corps` (`nose-…`, `chin-…`, `mouth-…`), à 0 par défaut. Les vêtements ne suivent pas automatiquement ces retouches.
- **Couleurs** : cheveux = `Melanin` du matériau `Cheveux` ; iris = `Oeil_Albedo_2K.png`.

## Refaire un rendu
`python scripts/rendu.py personnage.blend rendus 100 256 8 Cam_1,Cam_8` (échelle %, échantillons, threads, caméras).

## Sources
Base anatomique, texture de peau d'origine, vêtements et dents : MakeHuman / MPFB, licence CC0.
Visage, yeux, cheveux, poils, cartes 4K, matériaux, éclairage et caméras : créés pour ce projet.
