// Les 100 étages. Une ligne = un étage, à modifier librement :
// nom | palette | motif des murs | sol | plafond | lampe | bas de mur | objet | vue par la fenêtre
export const PALETTES = { // mur, mur (2e ton), filet, sol, sol (2e ton), bois, lumière
  emeraude: '17423f 2a6660 cda55c 5d1620 17312f 8a5534 ffb873', rubis: '5a1420 7d2230 d8a860 1d2540 c09a55 7a4428 ffb070',
  nuit: '16203f 24335f c9b37a 2b2348 8c7fb8 5b4634 ffc890', ivoire: 'cdbf9f e0d5ba 9a7540 6d4a32 d9c8a0 a87448 ffd9a8',
  rose: 'c98a94 dba7ac f3dcc0 8a3f52 e8c3b8 b98a68 ffc9b0', ocre: 'b57a2c cf9540 5a2f14 7a3a1c d6a758 80502c ffc070',
  ocean: '0f4a63 1c6f8c 8fd8d6 123a52 3f97a8 4b6672 8fe0ff', abysse: '071c2e 0d3148 2fd0c0 0a2230 14505c 2a4450 40e0ff',
  foret: '27401f 3d5f2e b9c47a 3a4a22 5d7a35 6b4a2a ffe0a0', mousse: '556b3a 6f874b e4dca0 4c4a2c 7d8a4a 8a6a42 fff0b0',
  sable: 'c9a66b dbbc86 8a5a2c c2955a e0c48e a5764a ffd090', terre: '9a5434 b56b46 f0c890 7c3f28 c98a5c 7a482c ffb060',
  glace: '9fc4d6 c3dde8 ffffff b4d3e2 e6f3fa 8fa9b5 b8e4ff', neige: 'd3dbe2 e8edf1 8a9db0 dfe6ec f7fafc a08468 ffe2b8',
  lave: '2a1512 43201a ff6a20 1d1412 5a2415 4a2a1e ff7030', encre: '15151a 26262e d8d8e0 101014 3a3a44 3a3230 f0f0ff',
  craie: 'd8d6d0 eae8e3 30302f b9b5ac f1efe9 b89468 fff0dc', neon: '1a1030 2a1a4c ff3fa8 120c24 3a1f66 3a2a50 ff60c8',
  cyber: '0c1a26 143042 20f0e0 0c141c 1d3f50 28404c 40f0ff', acide: '1c2a14 2b4420 a8ff40 141c10 34501f 40502c b8ff70',
  acier: '5c666e 78838b c4ccd2 3e464c 6a747c 6a6a68 e0f0ff', rouille: '6b3a22 8a5030 d08a50 3f322a 6d5442 6a4028 ffb468',
  lilas: '8a78b0 a797c8 f2e6c8 5a4680 b9a8da 9a7a68 ffd8f0', prune: '3a1838 562850 e0a8c8 2c1030 7a3a6c 6a3a34 ffb0d8',
  menthe: '7fc0a8 a2d6c2 ffffff 4f9a86 d8f0e4 c09a70 fff0d0', soleil: 'e0a828 eec050 ffffff c25a28 f4dc98 b06a34 ffe090',
  corail: 'd8684c e88a6c fbe8d0 a83c38 f0c0a0 a8683c ffc098', or: '6b4a18 8a6424 ffd878 3c2410 b8862c 6a3e1c ffcf70',
  turquoise: '10807c 20a098 f4d890 0c5a60 80d0c0 9a6a40 ffe0b0', brique: '7c3428 944436 c8b8a8 4a3a34 7a6458 6a4430 ffc080',
};
const LISTE = `
Le hall art déco|emeraude|eventails|losanges|caissons|applique|lambris|plante|ville
Le petit théâtre|rubis|damas|rayures|caissons|bougies|lambris|buste|ville
La bibliothèque|ocre|rayures|chevron|bois|globe|lambris|livres|foret
Le chalet|neige|planches|planches|bois|lanterne|plinthe|sapin|neige
Le grand aquarium|ocean|vagues|carreaux|dalles|globe|metal|corail|mer
La serre tropicale|foret|feuilles|dalles|ciel|globe|pierre|plante|foret
Le palais des sables|sable|losanges|carreaux|caissons|lanterne|pierre|jarre|desert
La station orbitale|acier|panneaux|grille|dalles|neon|metal|serveur|espace
Le manoir hanté|prune|damas|damier|caissons|bougies|lambris|horloge|nuit
La salle d'arcade|neon|circuit|etoiles|dalles|neon|metal|borne|ville
Le pavillon de thé|craie|quadrille|planches|bois|lanterne|plinthe|bonsai|foret
Le château fort|acier|pierre|dalles|bois|torche|pierre|tonneau|montagne
La banquise|glace|glace|glace|ciel|cristal|pierre|cristaux|neige
Le salon rose|rose|fleurs|chevron|caissons|globe|lambris|vase|nuages
Le volcan|lave|pierre|lave|caissons|torche|pierre|rochers|lave
La brasserie|brique|briques|planches|bois|globe|plinthe|tonneau|ville
Le désert de cactus|terre|vagues|sable|ciel|lanterne|pierre|cactus|desert
La galerie blanche|craie|uni|beton|dalles|neon|plinthe|sculpture|ville
Le laboratoire|menthe|carreaux|hexagones|dalles|neon|metal|serveur|ville
L'observatoire|nuit|etoiles|chevron|ciel|globe|lambris|sculpture|espace
Le sous-marin|abysse|panneaux|grille|dalles|globe|metal|caisses|mer
Le grenier|ocre|planches|planches|bois|lanterne|plinthe|valises|nuit
La forêt enchantée|mousse|feuilles|herbe|ciel|lanterne|pierre|champignons|foret
Le casino|rubis|etoiles|losanges|caissons|applique|lambris|sculpture|ville
La pyramide|or|pierre|sable|caissons|torche|pierre|jarre|desert
La gare centrale|ivoire|carreaux|damier|caissons|globe|lambris|valises|ville
Le métro|craie|carreaux|carreaux|dalles|neon|metal|caisses|nuit
Le pays des bonbons|rose|rayures|damier|caissons|lanterne|plinthe|sucettes|nuages
Le vaisseau alien|acide|hexagones|grille|dalles|cristal|metal|oeufs|espace
La cave à vin|brique|pierre|dalles|bois|bougies|pierre|tonneau|montagne
Le jardin d'hiver|menthe|fleurs|carreaux|ciel|globe|lambris|bonsai|neige
La mine de cristal|prune|pierre|beton|bois|cristal|pierre|cristaux|lave
Le bateau pirate|terre|planches|planches|bois|lanterne|plinthe|coffre|mer2
Le ministère|foret|rayures|damier|caissons|applique|lambris|buste|ville
Halloween|lave|rayures|planches|bois|bougies|plinthe|citrouilles|nuit
Noël|rubis|etoiles|rayures|caissons|bougies|lambris|sapin|neige
Le motel des années 70|ocre|cercles|rayures|caissons|globe|plinthe|plante|desert
Tokyo la nuit|neon|briques|beton|dalles|neon|metal|borne|ville
Le temple zen|sable|quadrille|sable|bois|lanterne|plinthe|rochers|montagne
La salle des coffres|acier|hexagones|grille|caissons|applique|metal|coffre|ville
Le récif corallien|corail|vagues|sable|ciel|globe|pierre|corail|mer
Le couloir d'encre|encre|chevrons|damier|caissons|neon|plinthe|sculpture|nuit
La ferme|brique|planches|herbe|bois|lanterne|plinthe|tonneau|foret
Le palais des glaces|glace|losanges|damier|caissons|cristal|metal|cristaux|neige
La fusée|craie|panneaux|grille|dalles|neon|metal|caisses|espace
Le souk|turquoise|carreaux|losanges|bois|lanterne|lambris|jarre|desert
La crypte|encre|pierre|dalles|caissons|torche|pierre|horloge|nuit
Le champ de lavande|lilas|fleurs|herbe|ciel|globe|plinthe|vase|montagne
L'usine|rouille|panneaux|grille|bois|neon|metal|caisses|ville
Le cinquantième|or|eventails|etoiles|caissons|cristal|lambris|buste|nuages
La plage|soleil|planches|sable|ciel|lanterne|plinthe|cactus|mer2
Le conservatoire|nuit|damas|chevron|caissons|bougies|lambris|horloge|ville
Le nid de l'araignée|encre|toiles|beton|bois|lanterne|pierre|oeufs|foret
La clinique|menthe|uni|carreaux|dalles|neon|plinthe|plante|nuages
La grotte bleue|ocean|pierre|glace|caissons|cristal|pierre|cristaux|mer
L'école|soleil|quadrille|planches|dalles|globe|plinthe|livres|foret
Le cirque|rubis|rayures|etoiles|ciel|globe|plinthe|sucettes|nuit
Le data center|cyber|circuit|grille|dalles|neon|metal|serveur|nuit
La villa romaine|corail|uni|carreaux|caissons|torche|pierre|buste|mer2
Le bunker|mousse|panneaux|beton|dalles|neon|metal|caisses|montagne
Le tableau noir|craie|points|damier|caissons|applique|plinthe|sculpture|nuages
La jungle perdue|foret|pierre|herbe|ciel|torche|pierre|jarre|foret
Le train de nuit|prune|rayures|rayures|bois|applique|lambris|valises|montagne
La ruche|ocre|hexagones|hexagones|caissons|lanterne|plinthe|jarre|foret
Le jeu vidéo|cyber|briques|damier|ciel|cristal|metal|borne|nuages
Le boudoir|lilas|damas|losanges|caissons|cristal|lambris|vase|nuit
La Lune|acier|points|sable|ciel|neon|pierre|rochers|espace
Le phare|ocean|planches|damier|bois|lanterne|lambris|coffre|mer2
La cathédrale|ivoire|pierre|damier|ciel|bougies|pierre|buste|nuages
La ruelle|brique|briques|dalles|ciel|lanterne|pierre|caisses|nuit
Le safari|sable|feuilles|planches|bois|torche|plinthe|cactus|desert
La cuisine géante|menthe|damiers|carreaux|dalles|globe|plinthe|tonneau|ville
L'opéra|or|damas|losanges|caissons|cristal|lambris|sculpture|ville
Le marais|acide|vagues|herbe|ciel|lanterne|pierre|champignons|nuit
La fonderie|lave|briques|grille|bois|torche|metal|tonneau|lave
Le club de jazz|nuit|chevrons|planches|caissons|neon|lambris|horloge|ville
Le jardin japonais|rose|vagues|sable|ciel|lanterne|plinthe|bonsai|montagne
L'horloger|rouille|cercles|chevron|bois|applique|lambris|horloge|ville
La cité engloutie|turquoise|pierre|carreaux|ciel|cristal|pierre|corail|mer
Le musée|terre|uni|chevron|dalles|applique|lambris|buste|foret
Le laboratoire secret|acide|carreaux|beton|dalles|neon|metal|oeufs|lave
La maison de poupée|rose|points|carreaux|caissons|applique|lambris|livres|nuages
Le stade|foret|rayures|herbe|dalles|neon|metal|sculpture|ville
La tempête|acier|vagues|planches|ciel|lanterne|metal|valises|mer2
Le pop art|soleil|points|rayures|dalles|neon|plinthe|sucettes|ville
Le tombeau de jade|turquoise|losanges|dalles|caissons|torche|pierre|coffre|montagne
La cabane|mousse|planches|planches|bois|bougies|plinthe|champignons|foret
Mars|terre|panneaux|sable|dalles|neon|metal|serveur|desert
L'aurore boréale|abysse|etoiles|glace|ciel|cristal|pierre|sapin|neige
Le velours noir|encre|damas|etoiles|caissons|cristal|lambris|vase|ville
L'atelier du peintre|corail|cercles|planches|bois|globe|plinthe|sculpture|nuages
La salle des machines|rouille|circuit|grille|dalles|torche|metal|serveur|mer
Le champ d'étoiles|prune|etoiles|etoiles|ciel|cristal|metal|sculpture|espace
Le grand hôtel|ivoire|eventails|losanges|caissons|cristal|lambris|plante|mer2
Le labyrinthe vert|foret|quadrille|damier|ciel|torche|pierre|bonsai|nuages
Le réacteur|cyber|hexagones|hexagones|dalles|cristal|metal|oeufs|espace
La couronne|or|losanges|damier|caissons|bougies|lambris|coffre|montagne
Le paradis blanc|neige|fleurs|glace|ciel|globe|lambris|vase|nuages
La porte des enfers|lave|toiles|lave|ciel|torche|pierre|citrouilles|lave
Le penthouse|emeraude|chevrons|damier|ciel|cristal|lambris|bonsai|ville`.trim().split('\n');

export const NB = LISTE.length;
export const etage = (n) => {
  const [nom, pal, motif, sol, plafond, lampe, bas, objet, vue] = LISTE[n - 1].split('|');
  const c = PALETTES[pal].split(' ').map((h) => '#' + h);
  return { n, nom, pal, c, motif, sol, plafond, lampe, bas, objet, vue, haut: { caissons: 3, bois: 3.2, dalles: 3, ciel: 3.8 }[plafond] };
};
