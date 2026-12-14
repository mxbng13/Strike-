# Coffre — coffre-fort personnel pour photos et vidéos

Appli web installable sur le téléphone (écran d'accueil), sans serveur ni compte.
Tous les fichiers restent **sur l'appareil**, chiffrés avec ton code.

## Ce qu'elle fait

- **Code d'accès** : 4, 6 ou 8 chiffres, ou un mot de passe (le plus sûr).
  Quand on quitte l'appli : verrouillage immédiat, ou après 30 s / 2 min. Verrouillage aussi après 1 à 10 min sans activité.
  Après 5 codes faux : attente de 30 s, puis de plus en plus longue. Option : tout effacer après 10 codes faux.
- **Chiffrement** AES-256-GCM. La clé est dérivée du code par **Argon2id** (64 Mo de mémoire par essai),
  ce qui rend très coûteux de deviner le code en masse. Les noms, dates, albums, vignettes et fichiers sont tous chiffrés.
  Il n'y a aucun serveur : sans le code, personne ne peut voir les fichiers, pas même le créateur de l'appli.
  Les coffres créés avec la 1re version (PBKDF2) passent à Argon2id automatiquement à la prochaine ouverture.
- **Rien ne disparaît** : les données sont gardées dans le stockage protégé du téléphone, et en rouvrant l'appli
  on retrouve l'écran où on était (album, photo ouverte, position dans la galerie) et la retouche en cours.
- **Albums** : créer, renommer, supprimer ; ajouter depuis le coffre, depuis la sélection ou depuis la visionneuse ;
  une photo peut être dans plusieurs albums. Importer depuis un album range directement dedans.
- **Galerie** : Tout / Photos / Vidéos / Favoris / Albums, sélection multiple (appui long ou « Choisir »).
- **Visionneuse plein écran** : toucher = cacher les boutons, double-toucher = remplir tout l'écran,
  balayer = photo suivante, glisser vers le bas = fermer. Les vidéos tournent **en boucle** (bouton pour l'enlever).
- **Retouche photo** : 12 filtres, réglages, recadrage, rotation, miroir, dessin au doigt.
- **Retouche vidéo** : couper le début et la fin, filtres, réglages, recadrage, rotation, son.
- **Roue des prénoms** : 5, 10, 20 cases ou un nombre au choix (2 à 100), tirage au hasard animé,
  retirer le gagnant, mélanger. Les prénoms sont gardés (chiffrés) dans le coffre.
- **Mises à jour automatiques** : l'appli vérifie `version.json` à chaque retour ; si l'écran du code est affiché
  elle se recharge tout de suite, sinon un bouton « Mettre à jour » apparaît. Les photos ne sont jamais touchées.
  À chaque mise en ligne, augmenter `VERSION` dans `js/app.js` **et** le numéro dans `version.json`.
- **Sauvegarde** : fichier `.coffre` chiffré (albums compris), à enregistrer dans iCloud Drive ou Google Drive,
  à restaurer avec le code de l'époque. Un bandeau et un rappel (chaque jour, semaine ou mois) signalent
  les éléments pas encore sauvegardés.

⚠️ Le code ne peut pas être récupéré : sans lui, personne (pas même toi) ne peut ouvrir les fichiers.
Effacer les données du navigateur efface aussi le coffre : fais des sauvegardes.

## Lancer / installer

Il faut l'ouvrir en **https** (ou en `localhost`) pour que le chiffrement fonctionne.

```bash
cd coffre-fort
python3 -m http.server 8080     # puis http://localhost:8080
```

Pour l'avoir sur le téléphone, héberger le dossier `coffre-fort/` (GitHub Pages, Netlify, Vercel…),
l'ouvrir dans Safari (iPhone) ou Chrome (Android), puis **Partager → Sur l'écran d'accueil** /
**Installer l'application**. Elle marche ensuite hors connexion.
Le code de l'appli peut être public : il ne contient aucune photo ni aucun code.

## Fichiers

```
index.html, style.css      interface
js/app.js                  écran du code, galerie, visionneuse, réglages, verrouillage
js/store.js                chiffrement + stockage IndexedDB + sauvegarde/restauration
js/editor.js               éditeur photo et vidéo
js/colors.js               filtres et réglages de couleur
js/vendor/argon2.min.js    Argon2id (hash-wasm, licence MIT)
sw.js, manifest.webmanifest, icons/   installation et fonctionnement hors ligne
```
