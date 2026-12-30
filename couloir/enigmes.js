// Parcours des 400 pièces et fabrication des énigmes (aucun affichage ici).
export const TOTAL = 400;
export const alea = (graine) => { let s = (graine * 2654435761) | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const outils = (graine) => {
  const r = alea(graine), ent = (a, b) => a + Math.floor(r() * (b - a + 1)), un = (t) => t[ent(0, t.length - 1)];
  const melange = (t) => { t = [...t]; for (let i = t.length - 1; i > 0; i--) { const j = ent(0, i); [t[i], t[j]] = [t[j], t[i]]; } return t; };
  return { r, ent, un, melange };
};

// Ordre des pièces : 1, puis 74, puis toutes les autres une seule fois. PARCOURS[k] = pièce de l'étape k.
export const PARCOURS = [1, 74, ...outils(74).melange(Array.from({ length: TOTAL }, (_, i) => i + 1).filter((n) => n !== 1 && n !== 74))];

export const SYMBOLES = [['●', '#ff5a4a', 'rond rouge'], ['▲', '#ffd23f', 'triangle jaune'], ['■', '#4aa8ff', 'carré bleu'], ['◆', '#5fdc7a', 'losange vert'], ['★', '#ff9a3c', 'étoile orange'], ['✚', '#d98aff', 'croix violette'], ['⬢', '#5ff0e6', 'hexagone turquoise'], ['♥', '#ff8ac0', 'cœur rose']];
const MOTS = {
  4: 'PORT CLEF ROSE LUNE GARE PAIN VENT LAMPE'.split(' ').filter((m) => m.length === 4),
  5: 'PORTE LAMPE ETAGE PIANO LIVRE TIGRE NUAGE ORAGE PLAGE SABLE'.split(' '),
  7: 'COULOIR FENETRE CHATEAU MYSTERE LANTERNE CRISTAL VOYAGE MACHINE BOUGIES HORLOGE'.split(' ').filter((m) => m.length === 7),
  9: 'ASCENSEUR LABYRINTHE COFFRET SERRURIER TABLEAUX PASSAGES AVENTURE CHANDELLE PYRAMIDES SOUTERRAIN'.split(' ').filter((m) => m.length >= 8),
};
const lettre = (c, k) => String.fromCharCode(65 + (((c.charCodeAt(0) - 65 + k) % 26) + 26) % 26);

// Indices possibles d'un cadenas : [bien placés, mal placés]
export function comparer(code, essai) {
  let b = 0, m = 0; for (let i = 0; i < code.length; i++) if (essai[i] === code[i]) b++; else if (code.includes(essai[i])) m++;
  return [b, m];
}
export function codesPossibles(n, chiffres) { let t = ['']; for (let i = 0; i < n; i++) t = t.flatMap((p) => chiffres.filter((c) => !p.includes(c)).map((c) => p + c)); return t; }

const BLOC = { 4: [2, 2], 6: [2, 3] };
export function solutionsSudoku(g, n, max = 2) {
  g = [...g]; const [h, l] = BLOC[n]; let nb = 0;
  const libre = (i, v) => { const y = Math.floor(i / n), x = i % n; for (let k = 0; k < n; k++) { if (g[y * n + k] === v || g[k * n + x] === v) return false; } const by = y - y % h, bx = x - x % l; for (let a = 0; a < h; a++) for (let b = 0; b < l; b++) if (g[(by + a) * n + bx + b] === v) return false; return true; };
  (function va() {
    let mieux = -1, choix = null;
    for (let i = 0; i < n * n; i++) if (!g[i]) { const c = []; for (let v = 1; v <= n; v++) if (libre(i, v)) c.push(v); if (!choix || c.length < choix.length) { mieux = i; choix = c; } if (!c.length) return; }
    if (mieux < 0) { nb++; return; }
    for (const v of choix) { g[mieux] = v; va(); g[mieux] = 0; if (nb >= max) return; }
  })();
  return nb;
}
export const vrais = (e, c) => e.enonces.filter((o) => o.f(c)).length;

// Chaque fabrique reçoit d = difficulté de 0 à 1.
const FABRIQUES = {
  chiffres(d, { ent, melange }) {
    const n = 3 + Math.floor(d * 3.99 * 0.9), leurres = d > 0.4 ? 2 : d > 0.15 ? 1 : 0, s = melange(SYMBOLES).slice(0, Math.min(8, n + leurres));
    const plaques = s.map((x) => ({ s: x, v: ent(0, 9) })), ordre = melange(plaques.slice(0, n)).map((p) => ({ s: p.s, v: p.v, plus: d > 0.25 ? ent(1, d > 0.6 ? 9 : 4) : 0 }));
    return { titre: 'Les chiffres cachés', genre: 'code', plaques: melange(plaques), ordre, reponse: ordre.map((o) => (o.v + o.plus) % 10).join(''),
      consigne: `Des plaques sont accrochées dans cette pièce, chacune avec un symbole et un chiffre. Trouvez-les et composez le code dans cet ordre.${d > 0.25 ? ' Ajoutez à chaque chiffre le nombre indiqué ; si le total dépasse 9, ne gardez que le dernier chiffre.' : ''}${leurres ? ' Toutes les plaques ne servent pas.' : ''}`,
      indice: "Fermez ce panneau et levez la tête : les plaques sont en haut des murs, près du plafond, y compris du côté de la porte." };
  },
  suite(d, { ent, un }) {
    const T = [
      () => { const a = ent(1, 12), p = ent(2, 9); return [(i) => a + p * i, 'On ajoute toujours le même nombre.']; },
      () => { const a = ent(40, 90), p = ent(2, 7); return [(i) => a - p * i, 'On retire toujours le même nombre.']; },
      () => { const a = ent(1, 5), p = ent(2, 3); return [(i) => a * p ** i, 'On multiplie toujours par le même nombre.']; },
      () => { const a = ent(1, 9), p = ent(1, 4), q = ent(1, 4); return [(i) => a + p * i + q * i * (i - 1) / 2, "Regardez les écarts : ils grandissent régulièrement."]; },
      () => { const a = ent(1, 9), p = ent(3, 9), q = ent(1, p - 1); return [(i) => a + Math.floor(i / 2) * (p - q) + (i % 2) * p, 'Deux opérations se répètent à tour de rôle.']; },
      () => { const a = ent(1, 6), b = ent(2, 9); const f = [a, b]; for (let i = 2; i < 12; i++) f.push(f[i - 1] + f[i - 2]); return [(i) => f[i], 'Chaque nombre dépend des deux précédents.']; },
      () => { const a = ent(1, 20), p = ent(2, 7), b = ent(30, 60), q = ent(2, 6); return [(i) => i % 2 ? b - q * (i - 1) / 2 : a + p * i / 2, 'Deux suites sont mélangées : prenez un nombre sur deux.', 7]; },
      () => { const a = ent(1, 4), p = ent(2, 3), q = ent(1, 7); return [(i) => { let v = a; while (i--) v = v * p + q; return v; }, 'On multiplie, puis on ajoute, toujours pareil.']; },
      () => { const k = ent(1, 5), q = ent(-3, 9) || 4; return [(i) => (i + k) ** 2 + q, 'Pensez aux carrés : 1, 4, 9, 16, 25…']; },
      () => { const a = ent(1, 5), b = ent(1, 5), q = ent(1, 6); const f = [a, b]; for (let i = 2; i < 12; i++) f.push(f[i - 1] + f[i - 2] + q); return [(i) => f[i], 'Additionnez les deux précédents, puis ajoutez un petit nombre fixe.', 7]; },
      () => { const k = ent(1, 3), q = ent(-5, 9) || 6; return [(i) => (i + k) ** 3 + q, 'Pensez aux cubes : 1, 8, 27, 64…']; },
      () => { const f = [ent(1, 3), ent(2, 4)]; for (let i = 2; i < 12; i++) f.push(2 * f[i - 1] + f[i - 2]); return [(i) => f[i], 'Le double du dernier, plus celui d\'avant.']; },
      () => { const a = ent(2, 9), p = ent(1, 3), q = ent(1, 3), z = ent(1, 3); return [(i) => a + p * i + q * i * (i - 1) / 2 + z * i * (i - 1) * (i - 2) / 6, 'Calculez les écarts, puis les écarts entre les écarts.', 7]; },
    ];
    const haut = Math.min(T.length - 1, 1 + Math.floor(d * T.length)), [f, indice, nb = 6] = T[ent(Math.max(0, haut - 3), haut)]();
    return { titre: 'La suite', genre: 'code', suite: Array.from({ length: nb }, (_, i) => f(i)), reponse: String(f(nb)), consigne: 'Quel nombre vient ensuite ?', indice };
  },
  symboles(d, { ent, melange }) {
    const n = d < 0.12 ? 2 : d < 0.55 ? 3 : 4, max = 6 + Math.round(d * 24), s = melange(SYMBOLES).slice(0, n), v = s.map(() => ent(1, max)), eq = [];
    const somme = (c) => c.reduce((t, k, i) => t + k * v[i], 0);
    if (d < 0.3) { eq.push(s.map((_, i) => i ? 0 : ent(2, 3))); for (let i = 1; i < n; i++) eq.push(s.map((_, j) => j === i ? ent(1, 2) : j === i - 1 ? 1 : 0)); } // se résout de haut en bas
    else {
      const det = (m) => m.length === 1 ? m[0][0] : m[0].reduce((t, x, j) => t + (j % 2 ? -1 : 1) * x * det(m.slice(1).map((l) => l.filter((_, k) => k !== j))), 0);
      do { eq.length = 0; for (let i = 0; i < n; i++) eq.push(s.map(() => ent(0, 2) + (d > 0.75 ? ent(-1, 0) : 0))); } while (!det(eq) || eq.some((c) => c.filter(Boolean).length < 2 || !c.some((k) => k > 0)));
    }
    let q; do q = s.map(() => ent(0, d > 0.5 ? 3 : 2)); while (q.filter(Boolean).length < 2 || somme(q) < 1 || eq.some((c) => c.every((x, i) => x * q[0] === q[i] * c[0]) || c.join() === q.join()));
    return { titre: 'Les symboles', genre: 'code', symboles: s, equations: eq.map((c) => ({ c, t: somme(c) })), question: q, reponse: String(somme(q)), consigne: 'Chaque symbole cache un nombre entier, toujours le même. Combien vaut la dernière ligne ?', indice: `Le ${s[0][2].replace(/^(étoile|croix)/, '$1')} vaut ${v[0]}.`.replace('Le étoile', "L'étoile").replace('Le croix', 'La croix').replace('Le hexagone', "L'hexagone") };
  },
  cadenas(d, { un, melange, ent }) {
    const n = d < 0.45 ? 3 : 4, chiffres = [...'0123456789'].slice(d < 0.15 ? 1 : 0, d < 0.15 ? 7 : 10), tous = codesPossibles(n, chiffres), code = un(tous);
    let reste = tous, indices = [];
    while (reste.length > 1) { const e = un(tous); if (e === code) continue; const r = comparer(code, e).join(), nv = reste.filter((c) => comparer(c, e).join() === r); if (nv.length < reste.length) { reste = nv; indices.push(e); } }
    // Plus l'énigme est avancée, moins il y a d'indices superflus.
    for (const e of melange(indices)) { const t = indices.filter((x) => x !== e); if (tous.filter((c) => t.every((x) => comparer(c, x).join() === comparer(code, x).join())).length === 1) indices = t; }
    if (d < 0.3) for (let i = 0; i < 2; i++) { const e = un(tous); if (e !== code && !indices.includes(e)) indices.push(e); }
    return { titre: 'Le cadenas', genre: 'code', essais: indices.map((e) => [e, ...comparer(code, e)]), reponse: code, consigne: `Le code a ${n} chiffres, tous différents${d < 0.15 ? ', de 1 à 6' : ''}. Déduisez-le de ces essais ratés.`, indice: `Le code commence par ${code[0]}.` };
  },
  message(d, { ent, un }) {
    const mot = un(MOTS[d < 0.12 ? 4 : d < 0.35 ? 5 : d < 0.65 ? 7 : 9]), a = ent(1, d < 0.2 ? 3 : 12), b = ent(1, 9), mode = d < 0.2 ? 0 : d < 0.45 ? 1 : d < 0.7 ? 2 : 3;
    const src = mode === 2 ? [...mot].reverse() : [...mot], code = src.map((c, i) => lettre(c, mode === 3 ? (i % 2 ? -b : a) : a)).join('');
    return { titre: 'Le message codé', genre: 'mot', code, reponse: mot,
      consigne: ['Chaque lettre a été avancée de ' + a + ' dans l\'alphabet. Quel est le mot ?', "Toutes les lettres ont été avancées du même nombre dans l'alphabet, mais lequel ? Trouvez le mot.", "Le mot a été écrit à l'envers, puis toutes les lettres ont été avancées du même nombre. Trouvez-le.", "Les lettres 1, 3, 5… ont été avancées d'un nombre ; les lettres 2, 4, 6… ont été reculées d'un autre. Trouvez le mot."][mode],
      indice: [`La première lettre est ${mot[0]}.`, `Le décalage est de ${a}.`, `Le décalage est de ${a}.`, `On avance de ${a} et on recule de ${b}.`][mode] };
  },
  coffrets(d, { ent, un, melange }) {
    const n = 3 + Math.floor(d * 4.99); // 3 à 7 coffrets
    for (;;) {
      const enonces = Array.from({ length: n }, (_, i) => {
        const x = ent(1, n), y = (x + ent(1, n - 1) - 1) % n + 1, [p, q] = [Math.min(x, y), Math.max(x, y)];
        return un([
          { t: `La clé est dans le coffret ${x}.`, f: (c) => c === x }, { t: `La clé n'est pas dans le coffret ${x}.`, f: (c) => c !== x }, { t: "La clé n'est pas ici.", f: (c) => c !== i + 1 },
          ...(d > 0.15 ? [{ t: `La clé est dans le ${p} ou dans le ${q}.`, f: (c) => c === p || c === q }] : []),
          ...(d > 0.35 ? [{ t: 'Le numéro du bon coffret est pair.', f: (c) => c % 2 === 0 }, { t: 'Le numéro du bon coffret est impair.', f: (c) => c % 2 === 1 }] : []),
          ...(d > 0.55 ? [{ t: 'La clé est dans un coffret voisin de celui-ci.', f: (c) => Math.abs(c - i - 1) === 1 }, { t: `La clé n'est ni dans le ${p}, ni dans le ${q}.`, f: (c) => c !== p && c !== q }] : []),
        ]);
      });
      if (new Set(enonces.map((e) => e.t)).size < n) continue;
      const v = d < 0.3 ? 1 : ent(1, n - 1), bons = Array.from({ length: n }, (_, i) => i + 1).filter((c) => vrais({ enonces }, c) === v);
      if (bons.length !== 1) continue;
      const faux = melange(Array.from({ length: n }, (_, i) => i + 1).filter((c) => c !== bons[0]));
      return { titre: 'Les coffrets menteurs', genre: 'choix', enonces, vrais: v, reponse: String(bons[0]), consigne: `La clé est dans un seul coffret. Sur ces ${n} phrases, ${v === 1 ? 'une seule est vraie' : `exactement ${v} sont vraies`}. Quel coffret choisir ? Une erreur change l'énigme.`, indice: `Supposez que la clé est dans le 1, comptez les phrases vraies, puis essayez le suivant. Ce n'est pas le ${faux[0]}.` };
    }
  },
  memoire(d, { ent }) {
    const cases = d < 0.3 ? 4 : d < 0.65 ? 6 : 9, n = 3 + Math.round(d * 8), seq = []; for (let i = 0; i < n; i++) { let x; do x = ent(0, cases - 1); while (x === seq[i - 1]); seq.push(x); }
    return { titre: 'La mémoire', genre: 'memoire', cases, sequence: seq, consigne: `Regardez les ${n} lumières s'allumer, puis refaites-les dans le même ordre.`, indice: "Dites les positions à voix haute, par groupes de trois. Vous pouvez revoir la séquence autant de fois que nécessaire." };
  },
  lumieres(d, { melange }) {
    const n = d < 0.25 ? 3 : d < 0.6 ? 4 : 5, nb = Math.min(n * n - 2, 2 + Math.round(d * 11)); let g, appuis;
    do { appuis = melange(Array.from({ length: n * n }, (_, i) => i)).slice(0, nb); g = Array(n * n).fill(false); appuis.forEach((i) => basculer(g, n, i)); } while (!g.some(Boolean));
    return { titre: 'Les lumières', genre: 'lumieres', n, grille: g, appuis, consigne: 'Éteignez toutes les lumières. Chaque case touchée change aussi ses voisines.', indice: null };
  },
  taquin(d, { ent, un }) {
    const n = d < 0.65 ? 3 : 4, coups = n === 3 ? 4 + Math.round(d * 80) : 24 + Math.round((d - 0.65) * 180), fini = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n)); let g, avant;
    do { g = [...fini]; avant = -1; for (let i = 0; i < coups; i++) { const v = g.indexOf(0), c = un(voisins(n, v).filter((x) => x !== avant)); g[v] = g[c]; g[c] = 0; avant = v; } } while (g.every((x, i) => x === fini[i]));
    return { titre: 'Le taquin', genre: 'taquin', n, grille: g, consigne: `Faites glisser les cases pour remettre les nombres dans l'ordre, de 1 à ${n * n - 1}, la case vide en bas à droite.`, indice: "Terminez d'abord la ligne du haut, puis la colonne de gauche. Il ne reste alors qu'un petit carré à faire tourner." };
  },
  sudoku(d, { melange, ent }) {
    const n = d < 0.45 ? 4 : 6, [h, l] = BLOC[n], ch = melange(Array.from({ length: n }, (_, i) => i + 1)), sol = [];
    const lignes = melange(Array.from({ length: n / h }, (_, i) => i)).flatMap((b) => melange(Array.from({ length: h }, (_, i) => b * h + i))), cols = melange(Array.from({ length: n / l }, (_, i) => i)).flatMap((b) => melange(Array.from({ length: l }, (_, i) => b * l + i)));
    for (const y of lignes) for (const x of cols) sol.push(ch[((y % h) * l + Math.floor(y / h) + x) % n]);
    const g = [...sol]; let trous = n === 4 ? 4 + Math.round(d * 14) : 12 + Math.round((d - 0.45) * 22);
    for (const i of melange(sol.map((_, k) => k))) { if (!trous) break; const v = g[i]; g[i] = 0; if (solutionsSudoku(g, n) === 1) trous--; else g[i] = v; }
    return { titre: 'La grille', genre: 'sudoku', n, bloc: [h, l], grille: g, solution: sol, consigne: `Complétez la grille : chaque ligne, chaque colonne et chaque bloc contient une fois les chiffres de 1 à ${n}. Touchez une case pour changer son chiffre.`, indice: null };
  },
};
export const voisins = (n, i) => { const x = i % n, y = Math.floor(i / n), r = []; if (x) r.push(i - 1); if (x < n - 1) r.push(i + 1); if (y) r.push(i - n); if (y < n - 1) r.push(i + n); return r; };
export const basculer = (g, n, i) => { for (const k of [i, ...voisins(n, i)]) g[k] = !g[k]; };

// Les dix familles reviennent tous les dix coffrets, dans un ordre différent, jamais deux fois de suite.
const FAMILLES = []; { const noms = Object.keys(FABRIQUES); for (let b = 0; b < TOTAL / 10; b++) { let t = b ? outils(b + 500).melange(noms) : ['chiffres', 'suite', 'memoire', 'symboles', 'lumieres', 'cadenas', 'message', 'taquin', 'coffrets', 'sudoku']; if (t[0] === FAMILLES[FAMILLES.length - 1]) t = [...t.slice(1), t[0]]; FAMILLES.push(...t); } }
export const famille = (k) => FAMILLES[k];
export function enigme(k, version = 0) { return { k, version, famille: FAMILLES[k], ...FABRIQUES[FAMILLES[k]]((k / (TOTAL - 1)) ** 0.8, outils(k * 101 + version * 7919 + 3)) }; }
