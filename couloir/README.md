# Le couloir

Jeu 3D à la première personne (Three.js) : un immeuble de 100 étages, chacun avec son décor et ses 4 pièces (1 à 400), reliés par un ascenseur.

Lancer : `npx serve couloir` puis ouvrir l'adresse affichée (aucune compilation ; Three.js vient d'un CDN).

- `etages.js` : la liste des 100 étages, une ligne par étage, et les palettes de couleurs
- `decor.js` : construit un étage (couloir, portes, façade de l'ascenseur) ; un seul étage existe à la fois
- `pieces.js` : les 13 types de pièces meublées
- `objets.js` : lampes et objets de décoration
- `cabine.js` : la cabine, ses 100 boutons, ses portes, le cadran
- `motifs.js`, `textures.js` : murs, sols, tableaux, paysages et matières dessinés par le code
- `outils.js` : dimensions, éclairage, outils de construction
- `jeu.js` : déplacement, collisions, ascenseur, commandes
- `enigmes.js` : ordre des 400 pièces et fabrication des 10 familles d'énigmes, de difficulté croissante
- `panneau.js` : affichage et saisie des énigmes
- `coffret.js` : coffret, clé et plaques cachées dans les pièces
- `sons.js` : sons synthétisés

Seule la pièce 1 est ouverte au départ ; chaque coffret donne la clé d'une autre pièce. La progression est gardée dans le navigateur (localStorage).
