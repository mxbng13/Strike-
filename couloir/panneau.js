// Le panneau d'énigme : affichage et saisie.
import { basculer, voisins } from './enigmes.js';
import * as sons from './sons.js';

const $ = (i) => document.getElementById(i);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const bouton = (txt, f, cls = '') => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = f; return b; };
const symbole = (s, txt = s[0]) => { const e = el('span', 'sym', txt); e.style.color = s[1]; e.title = s[2]; return e; };
let etat = null; // { e, reussi, ferme, version, touche }
export const ouvert = () => !!etat;
export function fermer() { if (!etat) return; const f = etat.ferme; etat = null; $('panneau').hidden = true; f(); }
function dire(t, ok) { $('retour').textContent = t; $('retour').className = ok ? 'ok' : ''; }
function gagne() { if (etat.fini) return; etat.fini = true; const moi = etat; sons.reussite(); dire("Clic ! Le coffret s'ouvre.", true); setTimeout(() => { if (etat !== moi) return; moi.reussi(); fermer(); }, 900); }
function rate() { sons.rate(); const c = $('cadre'); c.classList.remove('non'); void c.offsetWidth; c.classList.add('non'); }

const GENRES = {
  code(e, z) {
    if (e.ordre) { const l = el('div', 'ligne'); for (const o of e.ordre) { const c = el('div', 'plaque'); c.append(symbole(o.s)); if (o.plus) c.append(el('small', '', '+ ' + o.plus)); l.append(c); } z.append(l); }
    if (e.suite) { const l = el('div', 'ligne grand'); for (const n of e.suite) l.append(el('span', '', n)); l.append(el('b', '', '?')); z.append(l); }
    if (e.equations) {
      const ecrire = (c, fin, cls) => { const l = el('div', 'equation ' + cls); let premier = true; c.map((k, i) => [k, i]).sort((a, b) => b[0] - a[0]).forEach(([k, i]) => { for (let q = 0; q < Math.abs(k); q++) { if (!premier || k < 0) l.append(el('span', 'op', k < 0 ? '−' : '+')); l.append(symbole(e.symboles[i])); premier = false; } }); l.append(el('span', 'op', '='), el('b', '', fin)); z.append(l); };
      e.equations.forEach((q) => ecrire(q.c, q.t, '')); ecrire(e.question, '?', 'question');
    }
    if (e.essais) { const t = el('div', 'essais'); for (const [c, b, m] of e.essais) { const l = el('div', 'essai'); l.append(el('b', '', [...c].join(' ')), el('span', '', !b && !m ? 'aucun chiffre juste' : [b && `${b} bien placé${b > 1 ? 's' : ''}`, m && `${m} mal placé${m > 1 ? 's' : ''}`].filter(Boolean).join(', '))); t.append(l); } z.append(t); }
    let val = ''; const n = e.suite || e.equations ? 0 : e.reponse.length, ecran = el('div', 'ecran');
    const maj = () => { ecran.textContent = n ? [...val.padEnd(n, '·')].join(' ') : val || '·'; };
    const valider = () => { if (!val || etat.fini) return; if (val === e.reponse) gagne(); else { rate(); dire(`${val} n'est pas la bonne réponse.`); val = ''; maj(); } };
    const taper = (c) => { if (etat.fini) return; if (c === '⌫') val = val.slice(0, -1); else if (val.length < (n || 7)) val += c; sons.clic(); maj(); };
    const p = el('div', 'pave'); for (const c of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0']) { const b = bouton(c, () => taper(c)); if (c === '⌫') b.setAttribute('aria-label', 'Effacer'); p.append(b); } p.append(bouton('OK', valider, 'ok')); maj(); z.append(ecran, p);
    etat.touche = (ev) => { if (/^\d$/.test(ev.key)) taper(ev.key); else if (ev.key === 'Backspace') taper('⌫'); else if (ev.key === 'Enter' && ev.target.tagName !== 'BUTTON') valider(); };
  },
  mot(e, z) {
    z.append(el('div', 'ligne grand code', [...e.code].join(' ')), el('div', 'alphabet', [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].join(' ')));
    const f = el('form', 'saisie'), i = el('input'); Object.assign(i, { id: 'mot', autocomplete: 'off', spellcheck: false, maxLength: 14, placeholder: 'Votre mot' }); i.setAttribute('aria-label', 'Votre mot'); i.autocapitalize = 'characters';
    const b = el('button', 'ok', 'OK'); f.append(i, b); f.onsubmit = (ev) => { ev.preventDefault(); const v = i.value.trim().normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase(); if (!v) return; if (v === e.reponse) gagne(); else { rate(); dire(`« ${v} » n'est pas le bon mot.`); i.select(); } }; z.append(f);
    if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => i.focus(), 50);
  },
  choix(e, z) {
    const l = el('div', 'coffrets'); e.enonces.forEach((o, i) => { const b = bouton('', () => { if (etat.fini) return; if (String(i + 1) === e.reponse) gagne(); else { rate(); etat.nouvelle(`Le coffret ${i + 1} était vide. Voici une autre énigme.`); } }); b.append(el('b', '', i + 1), el('span', '', o.t)); l.append(b); }); z.append(l);
  },
  memoire(e, z) {
    const g = el('div', 'grille memoire'); g.style.setProperty('--n', e.cases === 4 ? 2 : 3); let pos = 0, joue = false; const moi = etat;
    const flash = (i, cls = 'on') => { g.children[i].classList.add(cls); setTimeout(() => g.children[i].classList.remove(cls), 330); };
    const montrer = async () => { if (joue || moi.fini) return; joue = true; pos = 0; dire('Regardez bien…'); await new Promise((r) => setTimeout(r, 500)); for (const i of e.sequence) { if (etat !== moi) return; flash(i); sons.touche(i); await new Promise((r) => setTimeout(r, 560)); } joue = false; if (etat === moi) dire('À vous !'); };
    for (let i = 0; i < e.cases; i++) { const b = bouton('', () => { if (joue || moi.fini) return; sons.touche(i); if (e.sequence[pos] === i) { flash(i); if (++pos === e.sequence.length) gagne(); else dire(`${pos} sur ${e.sequence.length}`); } else { flash(i, 'faux'); rate(); pos = 0; dire('Raté. Revoyez la séquence ou recommencez depuis le début.'); } }); b.setAttribute('aria-label', 'Case ' + (i + 1)); g.append(b); }
    z.append(g, bouton('Revoir la séquence', montrer, 'texte')); setTimeout(montrer, 400);
  },
  lumieres(e, z) {
    const g = el('div', 'grille lumieres'), l = [...e.grille], reste = new Set(e.appuis); g.style.setProperty('--n', e.n);
    const maj = () => [...g.children].forEach((b, i) => { b.classList.toggle('on', l[i]); b.setAttribute('aria-pressed', l[i]); });
    l.forEach((_, i) => { const b = bouton('', () => { if (etat.fini) return; sons.clic(); basculer(l, e.n, i); reste.has(i) ? reste.delete(i) : reste.add(i); b.classList.remove('aide'); maj(); if (!l.some(Boolean)) gagne(); }); b.setAttribute('aria-label', 'Case ' + (i + 1)); g.append(b); }); maj(); z.append(g);
    etat.aide = () => { [...g.children].forEach((b) => b.classList.remove('aide')); g.children[[...reste][0]].classList.add('aide'); return 'Touchez la case entourée.'; };
  },
  taquin(e, z) {
    const g = el('div', 'grille taquin'), t = [...e.grille]; g.style.setProperty('--n', e.n);
    const jouer = (i) => { const v = t.indexOf(0); if (etat.fini || !voisins(e.n, v).includes(i)) return; t[v] = t[i]; t[i] = 0; sons.clic(); maj(); if (t.every((x, k) => x === (k + 1) % t.length)) gagne(); };
    const maj = () => t.forEach((x, i) => { g.children[i].textContent = x || ''; g.children[i].classList.toggle('vide', !x); }); t.forEach((_, i) => g.append(bouton('', () => jouer(i)))); maj(); z.append(g);
    etat.touche = (ev) => { const v = t.indexOf(0), n = e.n, c = { ArrowUp: v + n, ArrowDown: v - n, ArrowLeft: v % n < n - 1 ? v + 1 : -1, ArrowRight: v % n ? v - 1 : -1 }[ev.key]; if (c != null) { ev.preventDefault(); jouer(c); } };
  },
  sudoku(e, z) {
    const g = el('div', 'grille sudoku'), t = [...e.grille], n = e.n, [h, l] = e.bloc; g.style.setProperty('--n', n);
    const maj = () => { t.forEach((x, i) => { g.children[i].textContent = x || ''; }); if (!t.includes(0)) { if (t.every((x, i) => x === e.solution[i])) gagne(); else dire('La grille est pleine, mais il y a une erreur.'); } else dire(''); };
    t.forEach((x, i) => { const b = bouton('', () => { if (etat.fini || e.grille[i]) return; sons.clic(); t[i] = (t[i] + 1) % (n + 1); maj(); }, e.grille[i] ? 'fixe' : ''); if (i % n % l === l - 1 && i % n < n - 1) b.classList.add('bd'); if (Math.floor(i / n) % h === h - 1 && i < n * (n - 1)) b.classList.add('bb'); g.append(b); }); z.append(g); maj();
    etat.touche = (ev) => { const i = [...g.children].indexOf(document.activeElement); if (i >= 0 && !e.grille[i] && /^[0-9]$/.test(ev.key) && +ev.key <= n) { t[i] = +ev.key; maj(); } };
    etat.aide = () => { const i = t.findIndex((x, k) => x !== e.solution[k]); if (i < 0) return ''; t[i] = e.solution[i]; maj(); return `Une case remplie : ligne ${Math.floor(i / n) + 1}, colonne ${i % n + 1}.`; };
  },
};

function dessiner(e) {
  etat.e = e; etat.touche = etat.aide = null; etat.fini = false;
  $('titre').textContent = e.titre; $('consigne').textContent = e.consigne; const z = $('zone'); z.replaceChildren(); dire(''); GENRES[e.genre](e, z); $('cadre').scrollTop = 0;
}
// fabrique(nouvelle) renvoie l'énigme ; nouvelle = true pour une autre version de même difficulté.
export function ouvrir({ rang, fabrique, reussi, ferme }) {
  etat = { reussi, ferme, nouvelle: (msg) => { const m = etat; etat.fini = true; dire(msg || ''); setTimeout(() => { if (etat === m) { dessiner(fabrique(true)); if (msg) dire(msg); } }, msg ? 700 : 0); } };
  $('rang').textContent = rang; $('panneau').hidden = false; dessiner(fabrique(false));
}
$('fermer').onclick = fermer;
$('indice').onclick = () => { if (etat && !etat.fini) dire(etat.aide ? etat.aide() : etat.e.indice); };
$('autre').onclick = () => { if (etat && !etat.fini) etat.nouvelle(); };
addEventListener('keydown', (ev) => { if (!etat) return; ev.stopImmediatePropagation(); if (ev.key === 'Escape') { ev.preventDefault(); fermer(); } else etat.touche?.(ev); }, true);
