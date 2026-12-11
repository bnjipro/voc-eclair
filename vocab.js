// =====================================================
//  Voc Éclair ⚡ — LE MOTEUR DU VOCABULAIRE
//  Ce fichier ne touche pas à la page : il sait seulement
//   1. lire une liste de mots (texte, Excel…)
//   2. comparer une réponse tapée à la bonne réponse
//      (sans se soucier des accents ni des majuscules)
//   3. gérer la répétition espacée (les "boîtes")
// =====================================================
"use strict";

// =====================================================
//  1. LIRE UNE LISTE DE MOTS
//  Une ligne = un mot. Séparateurs acceptés, dans cet ordre :
//   tabulation (copier depuis Excel), ";", " = ", " → ", " -> ", " – ", " : "
//  Une ligne qui commence par # commence une nouvelle partie (titre).
// =====================================================
const SEPARATEURS = ["\t", ";", " = ", " → ", " -> ", " – ", " — ", " : "];

function lireListe(texte) {
  const parties = [];
  const ignorees = [];
  let partie = null;

  String(texte || "").split(/\r?\n/).forEach((brute) => {
    const ligne = brute.trim();
    if (!ligne) return;

    // "# Légumes (19)" → nouvelle partie "Légumes"
    if (ligne.startsWith("#")) {
      const titre = ligne.replace(/^#+/, "").replace(/\(\s*\d+\s*\)\s*$/, "").trim();
      partie = { titre, mots: [] };
      parties.push(partie);
      return;
    }

    const paire = couperLigne(brute);
    if (!paire) {
      ignorees.push(ligne);
      return;
    }
    if (!partie) {
      partie = { titre: "", mots: [] };
      parties.push(partie);
    }
    // Pas deux fois exactement la même paire
    if (!partie.mots.some(([a, b]) => a === paire[0] && b === paire[1])) partie.mots.push(paire);
  });

  return { parties: parties.filter((p) => p.mots.length > 0), ignorees };
}

// Coupe une ligne en [mot, traduction], ou null si impossible
function couperLigne(ligne) {
  for (const sep of SEPARATEURS) {
    if (!ligne.includes(sep)) continue;
    // Excel peut donner plus de 2 colonnes : on prend les 2 premières non vides
    const morceaux = ligne.split(sep).map(nettoyerCase).filter(Boolean);
    if (morceaux.length >= 2) return [morceaux[0], morceaux[1]];
    return null;
  }
  return null;
}

// Enlève les espaces et les guillemets autour d'une case (copie depuis Excel ou CSV)
function nettoyerCase(texte) {
  return texte.trim().replace(/^"(.*)"$/, "$1").trim();
}

// Toutes les paires d'un texte, sans les titres
function motsDuTexte(texte) {
  return lireListe(texte).parties.flatMap((p) => p.mots);
}

// =====================================================
//  2. COMPARER LES RÉPONSES
// =====================================================

// Met un texte "à plat" : minuscules, sans accents, sans ponctuation
//   "L'Oignon !" → "l oignon"      "Süß" → "suss"      "quatre-vingts" → "quatre vingts"
function aPlat(texte) {
  return String(texte || "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // les accents détachés par NFD
    .replace(/[’'`´\-‐–—_]/g, " ")
    .replace(/[^a-z0-9\s]/g, "")     // le reste de la ponctuation (! ? ¿ ¡ . , etc.)
    .replace(/\s+/g, " ")
    .trim();
}

// Les petits mots (articles) qu'on a le droit d'oublier
const ARTICLES = new Set([
  "le", "la", "les", "l", "un", "une", "des", "du", "de",
  "der", "die", "das", "den", "dem", "ein", "eine",
  "the", "a", "an", "to",
  "el", "los", "las", "una", "unos", "unas", "lo",
]);

// Enlève les articles au début : "la pomme" → "pomme", "to eat" → "eat"
function sansArticle(plat) {
  const mots = plat.split(" ");
  while (mots.length > 1 && ARTICLES.has(mots[0])) mots.shift();
  return mots.join(" ");
}

// Toutes les façons acceptées d'écrire une réponse :
//  "qui a soif, assoiffé"   → "qui a soif" ou "assoiffé"
//  "die Bohne, -n"          → "die Bohne" (le pluriel "-n" n'est pas demandé)
//  "le (petit) pois"        → "le petit pois" ou "le pois"
//  "das/der Bonbon"         → "das Bonbon" ou "der Bonbon"
function variantes(reponse) {
  const resultats = new Set();
  String(reponse || "")
    .split(/[,;]| \/ /)
    .map((morceau) => morceau.trim())
    // On ignore les indications de pluriel allemandes : "-n", "¨e", "-", "¨"
    .filter((morceau) => morceau && !/^[-¨~]/.test(morceau))
    .forEach((morceau) => {
      // Parenthèses : avec et sans leur contenu
      const avec = morceau.replace(/[()]/g, "");
      const sans = morceau.replace(/\([^)]*\)/g, " ");
      [avec, sans].forEach((v) => {
        // "das/der Bonbon" : une variante pour chaque article
        const barre = v.match(/^(\S+)\/(\S+)\s+(.+)$/);
        if (barre) {
          resultats.add(aPlat(barre[1] + " " + barre[3]));
          resultats.add(aPlat(barre[2] + " " + barre[3]));
        } else {
          resultats.add(aPlat(v.replace(/\//g, " ")));
        }
      });
    });
  resultats.delete("");
  // Si tout a été filtré (réponse étrange), on garde la réponse entière
  if (resultats.size === 0) resultats.add(aPlat(reponse));
  return [...resultats];
}

// Distance de Levenshtein : nombre de lettres à changer pour passer d'un mot à l'autre
function distance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let precedente = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const ligne = [i];
    for (let j = 1; j <= b.length; j++) {
      const cout = a[i - 1] === b[j - 1] ? 0 : 1;
      ligne[j] = Math.min(precedente[j] + 1, ligne[j - 1] + 1, precedente[j - 1] + cout);
    }
    precedente = ligne;
  }
  return precedente[b.length];
}

// Combien de fautes de frappe on pardonne, selon la longueur du mot
function fautesPermises(longueur) {
  if (longueur >= 10) return 2;
  if (longueur >= 5) return 1;
  return 0;
}

// =====================================================
//  2 bis. LE PLURIEL DES NOMS ALLEMANDS (mode Écrire)
//  "die Tomate, -n"   → singulier "die Tomate", pluriel "die Tomaten"
//  "der Topf, ¨e"     → pluriel "die Töpfe"
//  "der Teller, -"    → pluriel "die Teller"
// =====================================================
const UMLAUTS = { a: "ä", o: "ö", u: "ü", A: "Ä", O: "Ö", U: "Ü" };

// Met l'umlaut sur la dernière voyelle a, o, u (ou au → äu) : "Topf" → "Töpf"
function avecUmlaut(nom) {
  const i = Math.max(nom.lastIndexOf("a"), nom.lastIndexOf("o"), nom.lastIndexOf("u"),
    nom.lastIndexOf("A"), nom.lastIndexOf("O"), nom.lastIndexOf("U"));
  if (i < 0) return nom;
  // "au" : c'est le a qui prend l'umlaut ("Baum" → "Bäume")
  if ((nom[i] === "u" || nom[i] === "U") && i > 0 && /[aA]/.test(nom[i - 1])) {
    return nom.slice(0, i - 1) + UMLAUTS[nom[i - 1]] + nom.slice(i);
  }
  return nom.slice(0, i) + UMLAUTS[nom[i]] + nom.slice(i + 1);
}

// { singulier, pluriel } pour un nom avec une marque de pluriel, sinon null
function formesDuNom(mot) {
  const m = String(mot || "").match(/^(.*\S)\s*,\s*([-¨][^\s,;]*)\s*$/);
  if (!m) return null;
  const singulier = m[1].trim();
  const marque = m[2];
  const nom = singulier.split(/\s+/).pop();
  const fin = marque.replace(/^[-¨]+/, "");
  const pluriel = (marque.startsWith("¨") ? avecUmlaut(nom) : nom) + fin;
  return { singulier, pluriel: "die " + pluriel };
}

// La réponse complète attendue : "die Tomate, die Tomaten" (ou le mot tel quel)
function reponseAvecPluriel(mot) {
  const f = formesDuNom(mot);
  return f ? f.singulier + ", " + f.pluriel : mot;
}

// Comme verifier(), mais pour un nom il faut taper le singulier ET le pluriel.
// "die Tomate, die Tomaten" ou "die Tomate die Tomaten" ou "die Tomate, Tomaten"
function verifierAvecPluriel(tape, bonnesReponses) {
  const liste = Array.isArray(bonnesReponses) ? bonnesReponses : [bonnesReponses];
  const sansPluriel = liste.filter((r) => !formesDuNom(r));
  const joueur = aPlat(tape);
  let presque = null;
  for (const r of liste) {
    const f = formesDuNom(r);
    if (!f) continue;
    const plurielSansArticle = sansArticle(aPlat(f.pluriel));
    const attendues = [];
    variantes(f.singulier).forEach((sing) => {
      attendues.push(sing + " " + aPlat(f.pluriel), sing + " " + plurielSansArticle);
    });
    if (attendues.includes(joueur)) return { ok: true, note: "" };
    for (const a of attendues) {
      if (distance(joueur, a) <= fautesPermises(a.length)) presque = { ok: true, note: "faute" };
    }
    // Le singulier seul est juste : il manque le pluriel
    if (!presque && verifier(tape, f.singulier).ok) presque = { ok: false, note: "pluriel" };
  }
  if (presque && presque.ok) return presque;
  if (sansPluriel.length) {
    const r = verifier(tape, sansPluriel);
    if (r.ok) return r;
  }
  return presque || { ok: false, note: "" };
}

// Compare ce qu'a tapé le joueur avec une ou plusieurs bonnes réponses.
// Renvoie { ok, note } :
//   ok = true  → la réponse compte comme juste
//   note       → "" | "article" (article oublié) | "faute" (petite faute de frappe)
//                | "mauvais-article" (le mot est bon mais pas l'article : compte faux)
function verifier(tape, bonnesReponses) {
  const joueur = aPlat(tape);
  if (!joueur) return { ok: false, note: "" };
  const liste = Array.isArray(bonnesReponses) ? bonnesReponses : [bonnesReponses];
  const toutes = liste.flatMap(variantes);
  const joueurSans = sansArticle(joueur);
  const joueurAArticle = joueurSans !== joueur;

  // 1. Exactement juste (à part accents et majuscules)
  if (toutes.includes(joueur)) return { ok: true, note: "" };

  // 2. Le bon mot, mais l'article oublié ou différent
  for (const v of toutes) {
    if (sansArticle(v) === joueurSans) {
      if (!joueurAArticle) return { ok: true, note: v !== joueurSans ? "article" : "" };
      // On ne compte un mauvais article comme faux que si la bonne réponse en avait un
      if (v !== sansArticle(v)) return { ok: false, note: "mauvais-article" };
      return { ok: true, note: "" };
    }
  }

  // 3. Une petite faute de frappe
  for (const v of toutes) {
    const cible = sansArticle(v);
    if (distance(joueurSans, cible) <= fautesPermises(cible.length)) {
      return { ok: true, note: "faute" };
    }
  }
  return { ok: false, note: "" };
}

// =====================================================
//  3. RÉPÉTITION ESPACÉE (méthode des boîtes de Leitner)
//  Chaque mot a une "fiche" : { b: boîte, p: prochaine révision, r: ratés, v: vus }
//   - boîte 0 : raté récemment → à revoir tout de suite
//   - bonne réponse : il monte d'une boîte et revient plus tard
//   - mauvaise réponse : il retombe dans la boîte 0
// =====================================================
const JOUR = 24 * 60 * 60 * 1000;
// Délai avant de revoir un mot, selon sa boîte (en jours)
const DELAIS = [0, 1, 3, 7, 14, 30];
const BOITE_MAX = DELAIS.length - 1;

function noterReponse(fiche, juste, maintenant = Date.now()) {
  const f = fiche ? { ...fiche } : { b: 0, p: 0, r: 0, v: 0 };
  f.v = (f.v || 0) + 1;
  if (juste) {
    // Un mot jamais vu et su du premier coup saute directement en boîte 2
    const nouveau = !fiche;
    f.b = Math.min(BOITE_MAX, nouveau ? 2 : (f.b || 0) + 1);
    f.p = maintenant + DELAIS[f.b] * JOUR;
  } else {
    f.b = 0;
    f.p = maintenant;
    f.r = (f.r || 0) + 1;
  }
  return f;
}

// Un mot est "à revoir" :
//  - s'il a été raté et pas encore réussi 2 fois de suite depuis (boîte 0 ou 1)
//  - ou si sa date de révision est passée
function estARevoir(fiche, maintenant = Date.now()) {
  if (!fiche) return false;
  if (fiche.b === 0) return true;
  if (fiche.b === 1 && fiche.r > 0) return true;
  return fiche.p <= maintenant;
}

// Priorité d'un mot pour la prochaine partie (plus c'est grand, plus il a de chances de sortir)
function priorite(fiche, maintenant = Date.now()) {
  if (!fiche) return 40;                         // jamais vu
  if (fiche.b === 0) return 100;                 // raté récemment
  if (fiche.b === 1 && fiche.r > 0) return 80;   // raté, réussi une seule fois depuis
  if (fiche.p <= maintenant) return 60 + (BOITE_MAX - fiche.b) * 6; // à réviser aujourd'hui
  return 12 - fiche.b * 2;                       // déjà bien su
}

// Choisit "nombre" cartes en favorisant les mots ratés et ceux à réviser.
// fiches(carte) renvoie la fiche d'une carte. hasard() est remplaçable pour les tests.
function choisirCartes(cartes, nombre, fiches, hasard = Math.random, maintenant = Date.now()) {
  return cartes
    .map((carte) => ({ carte, score: priorite(fiches(carte), maintenant) * (0.6 + hasard() * 0.8) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, nombre)
    .map((x) => x.carte);
}

// Pourcentage de mots "maîtrisés" (boîte 3 ou plus)
function maitrise(cartes, fiches) {
  if (!cartes.length) return 0;
  const sus = cartes.filter((c) => {
    const f = fiches(c);
    return f && f.b >= 3;
  }).length;
  return Math.round((sus / cartes.length) * 100);
}

// Pour pouvoir tester ce fichier avec Node.js (sans effet dans le navigateur)
if (typeof module !== "undefined") {
  module.exports = {
    lireListe, couperLigne, motsDuTexte, aPlat, sansArticle, variantes, distance, verifier,
    noterReponse, estARevoir, priorite, choisirCartes, maitrise, JOUR, DELAIS,
  };
}
