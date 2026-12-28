# Brumelance : dossier de conception

Académie imaginaire de gardiens de phare, bâtie sur un îlot. Château gothique **original** :
le plan, les noms, les couleurs et les salles ne reprennent aucun lieu d'une œuvre existante.

## 1. Échelle

| Élément | Réel | Briques |
|---|---|---|
| Unité horizontale | 8 mm | 1 tenon ≈ 35 cm à l'échelle |
| Unité verticale | 3,2 mm | 1 plaque ; 1 brique = 3 plaques |
| Personnage | 1,70 m | 12 plaques ≈ 4,8 tenons |
| Porte | 0,9 × 2 m et plus | 4 tenons × 6 briques |
| Étage | ≈ 5 m | 36 plaques (dalle de 3, mur de 33) |
| Salle de cours | ≈ 10 × 7 m | 28 × 20 tenons |
| Grande salle | ≈ 30 × 18 m, 10 m sous plafond | 86 × 52 tenons, deux étages |

## 2. Plan général

Une rose des vents : quatre ailes de 88 × 56 tenons autour d'une tour-lanterne carrée de 48 × 48.

- **Sud** : vestibule sur deux étages, thermes et cachots, équipage de l'Aube, costumes.
- **Est** : cuisines, grande salle de réception, équipage du Couchant, voilerie.
- **Nord** : ateliers, deux étages de cours, équipage de Minuit, terrasse-observatoire.
- **Ouest** : archives, infirmerie, bibliothèque monumentale sur deux étages, théâtre.
- **Bout des ailes** : trois tours rondes habitées sur six niveaux.
- **Enceinte** : rempart circulaire, quatre tourelles, châtelet, pont, hameau, bois.
- **Dessous** : port souterrain, citerne, crypte, chambre forte, deux galeries dérobées.

## 3. Niveaux

−2 port et crypte · −1 cuisines, ateliers, cachots · 0 réception et cours · 1 cours et galeries ·
2 dortoirs · 3 combles et terrasse · 4 à 6 tours et lanterne.

## 4. Règles de construction

1. Une pièce occupe des cellules (tenon × plaque × tenon). Aucun chevauchement n'est permis.
2. Joints décalés d'une assise à l'autre ; dalles en deux couches de plaques croisées.
3. Les meubles sont fixés sur les tenons de la dalle, les tuiles de sol sont posées autour.
4. Toits en vraies pentes 45°, flèches en anneaux rentrants.
5. Aucune texture : la couleur vient des pièces.
6. Les comptages viennent des pièces posées, jamais d'une formule.

## 5. Modules

| Fichier | Rôle |
|---|---|
| `js/parts.js` | catalogue : couleurs, formes, références, prix |
| `js/builder.js` | grille d'occupation, pose, repères locaux |
| `js/architecture.js` | étages, murs, baies, escaliers, toits |
| `js/exterior.js` | flèches, rempart, îlot, cours, hameau |
| `js/furniture.js` | mobilier réutilisable |
| `js/rooms.js` | une recette par salle |
| `js/light.js` | lumière propagée dans le volume |
| `js/castle.js` | ordre des étapes de construction |
| `js/viewer.js` | rendu, coupe, masquage |
| `js/app.js` | navigation, visite, interface |
| `test/verifier.mjs` | contrôle : chevauchements, appuis, accès |
