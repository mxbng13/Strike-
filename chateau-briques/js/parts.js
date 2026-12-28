// Catalogue : couleurs, formes et références des pièces.
// Unités : 1 tenon = 8 mm en largeur/profondeur ; 1 plaque = 3,2 mm en hauteur ; 1 brique = 3 plaques.
const pal = [
  // nom, teinte, type ('' opaque, 't' transparent, 'l' lumineux)
  ['blanc','f2f1ea',''],['creme','e6d3a3',''],['sable','cdb685',''],['tanF','95876a',''],
  ['brun','5b2f1a',''],['brunC','9a6a42',''],['bois','b98652',''],['noir','20242a',''],
  ['gris','9da2a6',''],['grisF','62666a',''],['ardoise','414a55',''],
  ['teal','0b7f88',''],['tealF','0a5f69',''],['tealC','4aa7a5',''],
  ['rouge','c0271a',''],['bordeaux','7a1a1c',''],['corail','ef6f55',''],
  ['ocre','e9a72f',''],['jaune','f5cc3a',''],['or','b98a35',''],
  ['vert','2f8a48',''],['vertF','1d5636',''],['lime','a5c63f',''],['olive','84854a',''],['sauge','9bb5a2',''],
  ['bleu','1f63ae',''],['marine','123a66',''],['bleuS','65809f',''],['azur','3ba3d6',''],
  ['prune','5b3563',''],['lavande','b79ccb',''],['rose','e8a3b4',''],['peau','f3c63c',''],['cuivre','a85a35',''],
  ['tClair','dcecf0','t'],['tBleu','4fa8d8','t'],['tMer','2b86a8','t'],['tVert','5cc48a','t'],['tRouge','d8402f','t'],
  ['tAmbre','f0a63a','t'],['tViolet','9a6fc4','t'],
  ['feu','ff8a2a','l'],['lampe','ffd98a','l'],['lune','bfe6ff','l'],
];
export const PAL = pal.map(([nom, hex, t]) => ({ nom, hex: parseInt(hex, 16), t }));
export const C = Object.fromEntries(pal.map((p, i) => [p[0], i]));

export const SH = { BOX:0, TILE:1, SLOPE:2, ISLOPE:3, RIDGE:4, CYL:5, CYLT:6, CONE:7, WIN:8, ARCH:9, PANEL:10,
  FENCE:11, GLASS:12, LEGS:13, TORSO:14, HEAD:15, HAT:16, SEAT:17, WHEEL:18 };

// [clé, n° de référence usuel, nom, prix unitaire approximatif en €]
const raw = [];
const add = (k, id, nom, prix) => raw.push({ k, id, nom, prix });
const lst = (pre, nom, base, per, o) => { for (const s in o) { const [a, b] = s.split('x').map(Number); add(pre + s, o[s], `${nom} ${a}×${b}`, +(base + per * a * b).toFixed(3)); } };
lst('b', 'Brique', .055, .017, { '1x1':'3005','1x2':'3004','1x3':'3622','1x4':'3010','1x6':'3009','1x8':'3008','1x10':'6111','1x12':'6112','2x2':'3003','2x3':'3002','2x4':'3001','2x6':'2456','2x8':'3007','2x10':'3006' });
lst('p', 'Plaque', .04, .0095, { '1x1':'3024','1x2':'3023','1x3':'3623','1x4':'3710','1x6':'3666','1x8':'3460','1x10':'4477','1x12':'60479','2x2':'3022','2x3':'3021','2x4':'3020','2x6':'3795','2x8':'3034','2x10':'3832','2x12':'2445','2x16':'4282','4x4':'3031','4x6':'3032','4x8':'3035','4x10':'3030','4x12':'3029','6x6':'3958','6x8':'3036','6x10':'3033','6x12':'3028','6x16':'3027','8x8':'41539','8x16':'92438','16x16':'91405' });
lst('t', 'Tuile lisse', .045, .012, { '1x1':'3070b','1x2':'3069b','1x3':'63864','1x4':'2431','1x6':'6636','1x8':'4162','2x2':'3068b','2x3':'26603','2x4':'87079','2x6':'69729','6x6':'10202','8x16':'90498' });
lst('s', 'Pente 45°', .06, .02, { '2x1':'3040','2x2':'3039','2x3':'3038','2x4':'3037' });
[['si2x1','3665','Pente inversée 2×1',.08],['si2x2','3660','Pente inversée 2×2',.11],
 ['ch1x1','54200','Pente 1×1×⅔',.05],['ch1x2','85984','Pente 1×2×⅔',.07],
 ['rg2x1','3044','Faîtage double pente 2×1',.12],['rg2x2','3043','Faîtage double pente 2×2',.14],
 ['r1','3062b','Brique ronde 1×1',.05],['rp1','4073','Plaque ronde 1×1',.04],['rt1','98138','Tuile ronde 1×1',.04],
 ['r2','3941','Brique ronde 2×2',.14],['rp2','4032','Plaque ronde 2×2',.08],['rt2','14769','Tuile ronde 2×2',.08],
 ['c1','4589','Cône 1×1',.05],['c2','3942','Cône 2×2×2',.18],
 ['w4','60594','Fenêtre 1×4×3',.28],['g4','60603','Vitre 1×4×3',.18],['w2','60593','Fenêtre 1×2×3',.2],['g2','60602','Vitre 1×2×3',.12],
 ['a12','6108','Arche 1×12×3',1.1],['a6','3307','Arche 1×6×2',.35],
 ['fe','30055','Balustrade 1×4×2',.22],['do','60616','Porte 1×4×6',.6],['br','99207','Équerre 1×2 – 2×2',.09],
 ['wh','3464','Roue / engrenage',.2],['fig','—','Figurine (assemblée)',4]].forEach(a => add(...a));
export const REFS = raw;
export const REF = Object.fromEntries(raw.map((r, i) => [r.k, i]));
