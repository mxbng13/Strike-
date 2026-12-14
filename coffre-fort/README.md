# Coffre — coffre-fort personnel pour photos et vidéos

Appli web installable sur le téléphone (écran d'accueil), sans serveur ni compte.
Tous les fichiers restent **sur l'appareil**, chiffrés avec ton code.

## Ce qu'elle fait

- **Code d'accès** à 4 ou 6 chiffres, demandé à chaque ouverture.
  Le coffre se verrouille dès qu'on quitte l'appli, et après 1, 3, 5 ou 10 min sans rien toucher.
  Après 5 codes faux : attente de 30 s, puis de plus en plus longue (jusqu'à 15 min).
- **Chiffrement** AES-256-GCM (WebCrypto). La clé vient du code (PBKDF2, 600 000 tours).
  Les noms, dates, vignettes et fichiers sont tous chiffrés dans IndexedDB.
- **Galerie** : photos et vidéos, filtres Tout / Photos / Vidéos / Favoris, sélection multiple
  (appui long ou « Choisir »), export ou suppression groupés.
- **Visionneuse** : balayage gauche/droite, glisser vers le bas pour fermer, favori, export (partage ou téléchargement).
- **Retouche photo** : 12 filtres, exposition, luminosité, contraste, saturation, chaleur, vignette,
  recadrage (libre, original, 1:1, 4:5, 16:9, 9:16), rotation, miroir, dessin au doigt.
- **Retouche vidéo** : couper le début et la fin, mêmes filtres et réglages, recadrage, rotation, miroir, couper le son.
  La vidéo est recréée en temps réel : garder l'appli ouverte pendant l'enregistrement.
- On enregistre en **copie** ou on **remplace** l'original.
- **Sauvegarde** : un fichier `.coffre` (toujours chiffré) à garder ailleurs ; « Restaurer » le recharge
  avec le code utilisé au moment de la sauvegarde.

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
sw.js, manifest.webmanifest, icons/   installation et fonctionnement hors ligne
```
