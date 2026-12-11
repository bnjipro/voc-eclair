// =====================================================
//  Voc Éclair ⚡ — LES 4 MODES DE JEU
//   1. Cartes à retourner
//   2. QCM chrono
//   3. Écrire la traduction
//   4. Match (relier les paires)
//
//  Chaque mode a :
//   nom, icone, description, minimum (nombre de mots nécessaires)
//   texteRecord(valeur) : pour afficher le record (facultatif)
//   demarrer(partie)    : lance le jeu dans la zone #zone-jeu
// =====================================================
"use strict";

// --- Outils communs aux modes ---

// Prépare la file des cartes à jouer (les mots ratés et à réviser d'abord)
function fileDeCartes(p) {
  const nombre = p.nombre > 0 ? Math.min(p.nombre, p.cartes.length) : p.cartes.length;
  return choisirCartes(p.cartes, nombre, ficheDe);
}

// Un mot raté revient 3 cartes plus loin (une seule fois par partie)
function remettreDansLaFile(file, position, carte, dejaRemis) {
  if (dejaRemis.has(carte)) return;
  dejaRemis.add(carte);
  file.splice(Math.min(file.length, position + 4), 0, carte);
}

// Bouton 🔊 pour écouter un mot (seulement si la liste a une langue)
function boutonVoix(texte, langue) {
  if (!voixDispo || !langue) return null;
  const bouton = el("button", "bouton-voix", "🔊");
  bouton.type = "button";
  bouton.setAttribute("aria-label", "Écouter le mot");
  bouton.addEventListener("click", (e) => {
    e.stopPropagation(); // ne pas retourner la carte
    parler(texte, langue);
  });
  return bouton;
}

// Ajoute une classe "long" aux textes longs, pour les écrire plus petit
function classeLongueur(texte) {
  return texte.length > 28 ? " tres-long" : texte.length > 16 ? " long" : "";
}

// Petite bulle "+12" qui s'envole
function bulle(parent, texte, classe = "") {
  if (calme) return;
  const b = el("span", "bulle " + classe, texte);
  parent.append(b);
  setTimeout(() => b.remove(), 900);
}

// =====================================================
//  1. CARTES À RETOURNER
// =====================================================
function demarrerCartes(p) {
  const file = fileDeCartes(p);
  const total = file.length;
  const dejaRemis = new Set();
  const dejaNotees = new Set();
  let index = 0;
  let retournee = false;
  let enAttente = false;
  const zone = $("zone-jeu");

  function afficher() {
    if (index >= file.length) return finir();
    const carte = file[index];
    const q = questionDe(carte);
    retournee = false;
    enAttente = false;
    zone.innerHTML = "";

    $("hud-gauche").textContent = "Carte " + Math.min(dejaNotees.size + 1, total) + " / " + total;
    $("hud-droite").textContent = "✅ " + p.justes + "  ❌ " + p.fautes;
    majProgression(dejaNotees.size / total);

    const scene = el("div", "scene-carte");
    const flip = el("button", "carte-flip");
    flip.setAttribute("aria-label", "Retourner la carte");
    const devant = el("div", "face face-avant");
    if (dejaRemis.has(carte)) devant.append(el("span", "etiquette-carte", "🔁 On le revoit"));
    devant.append(el("p", "texte-carte" + classeLongueur(q.question), q.question));
    devant.append(el("span", "aide-carte", "Touche pour retourner"));
    const derriere = el("div", "face face-arriere");
    derriere.append(el("p", "petit-rappel", q.question));
    derriere.append(el("p", "texte-carte" + classeLongueur(q.reponse), q.reponse));
    flip.append(devant, derriere);
    scene.append(flip);
    const voixAvant = boutonVoix(q.question, q.voixQuestion);
    const voixArriere = boutonVoix(q.reponse, q.voixReponse);
    if (voixAvant) devant.append(voixAvant);
    if (voixArriere) derriere.append(voixArriere);
    flip.addEventListener("click", retourner);

    const boutons = el("div", "boutons-carte");
    const non = el("button", "btn rouge", "❌ À revoir");
    const oui = el("button", "btn vert", "✅ Je savais");
    non.addEventListener("click", () => repondre(false));
    oui.addEventListener("click", () => repondre(true));
    boutons.append(non, oui);
    boutons.classList.add("cache");

    zone.append(scene, boutons, el("p", "astuce-clavier clavier", "Espace : retourner · ← à revoir · → je savais"));
    if (!calme) relancerAnimation(scene, "arrive");
  }

  function retourner() {
    if (enAttente) return;
    retournee = !retournee;
    zone.querySelector(".carte-flip").classList.toggle("retournee", retournee);
    zone.querySelector(".boutons-carte").classList.remove("cache");
    sons.retourne();
  }

  function repondre(juste) {
    if (enAttente) return;
    if (!retournee) {
      // On montre d'abord la réponse
      retourner();
      return;
    }
    enAttente = true;
    const carte = file[index];
    const premiereFois = !dejaNotees.has(carte);
    dejaNotees.add(carte);
    noter(carte, juste, !premiereFois);
    if (!juste) remettreDansLaFile(file, index, carte, dejaRemis);
    const flip = zone.querySelector(".carte-flip");
    flip.classList.add(juste ? "part-droite" : "part-gauche");
    plusTard(() => {
      index++;
      afficher();
    }, calme ? 50 : 320);
  }

  function finir() {
    majProgression(1);
    terminerPartie(p, {
      stats: [["Je savais", p.justes], ["À revoir", p.fautes], ["Meilleure série", p.comboMax]],
    });
  }

  jeuEnCours = {
    touche(e) {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        retourner();
      } else if (e.key === "ArrowRight") {
        repondre(true);
      } else if (e.key === "ArrowLeft") {
        repondre(false);
      }
    },
  };
  afficher();
}

// =====================================================
//  2. QCM CHRONO : 60 secondes, 4 réponses
// =====================================================
const DUREE_QCM = 60000;

// Choisit 3 mauvaises réponses qui ne ressemblent pas à la bonne
function mauvaisesReponses(p, carte, q) {
  const cote = (c) => (q.inverse ? c.mot : c.trad);
  const interdites = new Set(reponsesAcceptees(carte, q.inverse).map(aPlat));
  interdites.add(aPlat(q.reponse));
  const vues = new Set();
  const candidates = [];
  // Les mots de la même liste d'abord (plus difficile), puis les autres
  // Pour les verbes : une forme avec « du » (ou « er ») propose d'autres formes avec « du » (ou « er »)
  const forme = (t) => (/^(du|er)\b/.exec(aPlat(t)) || /\b(du|er)$/.exec(aPlat(t)) || [""])[0];
  const formeVoulue = forme(q.reponse);
  const score = (c) => (c.liste === carte.liste) * 2 + (forme(cote(c)) === formeVoulue);
  const tri = melanger(p.reserve).sort((a, b) => score(b) - score(a));
  for (const c of tri) {
    const texte = cote(c);
    const plat = aPlat(texte);
    if (interdites.has(plat) || vues.has(plat)) continue;
    vues.add(plat);
    candidates.push(texte);
    if (candidates.length === 3) break;
  }
  return candidates;
}

function demarrerQcm(p) {
  const zone = $("zone-jeu");
  let points = 0;
  let fin = 0;
  let enAttente = false;
  let carteActuelle = null;
  let derniers = [];      // pour ne pas reposer la même question tout de suite
  let aRepasser = [];     // les mots ratés reviennent 3 questions plus tard
  let intervalle = null;
  let derniereSeconde = 99;

  function prochaineCarte() {
    // Un mot raté dont c'est le tour ?
    aRepasser.forEach((x) => x.dans--);
    const pret = aRepasser.find((x) => x.dans <= 0);
    if (pret) {
      aRepasser = aRepasser.filter((x) => x !== pret);
      return pret.carte;
    }
    const eviter = p.cartes.length > 3 ? derniers : derniers.slice(-1);
    const possibles = p.cartes.filter((c) => !eviter.includes(c));
    const [choisie] = choisirCartes(possibles.length ? possibles : p.cartes, 1, ficheDe);
    return choisie;
  }

  function afficher() {
    if (Date.now() >= fin) return finir();
    enAttente = false;
    const carte = prochaineCarte();
    carteActuelle = carte;
    derniers = [...derniers, carte].slice(-3);
    const q = questionDe(carte);
    const choix = melanger([q.reponse, ...mauvaisesReponses(p, carte, q)]);

    zone.innerHTML = "";
    const question = el("div", "question-qcm");
    question.append(el("p", "texte-question" + classeLongueur(q.question), q.question));
    const voix = boutonVoix(q.question, q.voixQuestion);
    if (voix) question.append(voix);
    const grille = el("div", "choix-qcm");
    choix.forEach((texte, i) => {
      const bouton = el("button", "reponse-qcm" + classeLongueur(texte));
      bouton.append(el("kbd", "numero", String(i + 1)), el("span", "", texte));
      bouton.dataset.juste = texte === q.reponse ? "oui" : "non";
      bouton.addEventListener("click", () => repondre(bouton, carte));
      grille.append(bouton);
    });
    zone.append(question, grille);
    if (!calme) relancerAnimation(question, "arrive");
  }

  function repondre(bouton, carte) {
    if (enAttente || carte !== carteActuelle) return;
    enAttente = true;
    const juste = bouton.dataset.juste === "oui";
    noter(carte, juste);
    if (juste) {
      const gain = 10 + 2 * Math.min(p.combo - 1, 10);
      points += gain;
      bouton.classList.add("juste");
      bulle(bouton, "+" + gain);
      majHud();
      plusTard(afficher, calme ? 150 : 380);
    } else {
      bouton.classList.add("faux");
      zone.querySelector('[data-juste="oui"]').classList.add("juste", "montre");
      secouer(bouton);
      aRepasser.push({ carte, dans: 3 });
      plusTard(afficher, 1300);
    }
  }

  function majHud() {
    const reste = Math.max(0, fin - Date.now());
    $("hud-gauche").textContent = "⭐ " + points;
    $("hud-droite").textContent = "⏱️ " + Math.ceil(reste / 1000) + " s";
    $("hud-droite").classList.toggle("urgent", reste < 10000);
    majProgression(reste / DUREE_QCM);
    const secondes = Math.ceil(reste / 1000);
    if (secondes <= 5 && secondes < derniereSeconde && reste > 0) sons.tic();
    derniereSeconde = secondes;
  }

  function finir() {
    clearInterval(intervalle);
    $("hud-droite").classList.remove("urgent");
    terminerPartie(p, {
      stats: [["Points", points], ["Bonnes réponses", p.justes + " / " + (p.justes + p.fautes)], ["Meilleure série", p.comboMax]],
      record: { valeur: points, meilleur: "haut", texte: (v) => v + " points" },
    });
  }

  jeuEnCours = {
    touche(e) {
      const n = Number(e.key);
      if (n >= 1 && n <= 4) {
        const bouton = zone.querySelectorAll(".reponse-qcm")[n - 1];
        if (bouton) bouton.click();
      }
    },
    nettoyer() {
      clearInterval(intervalle);
      $("hud-droite").classList.remove("urgent");
    },
  };

  $("hud-gauche").textContent = "⭐ 0";
  $("hud-droite").textContent = "⏱️ 60 s";
  majProgression(1);
  decompte({ titre: "⏱️ QCM chrono", regle: "60 secondes pour trouver un maximum de traductions !" }, () => {
    fin = Date.now() + DUREE_QCM;
    intervalle = setInterval(() => {
      majHud();
      // Le temps est écoulé : on termine (même pendant l'affichage d'une correction)
      if (Date.now() >= fin) {
        annulerMinuteurs();
        finir();
      }
    }, 100);
    majHud();
    afficher();
  });
}

// =====================================================
//  3. ÉCRIRE LA TRADUCTION
// =====================================================
function demarrerEcrire(p) {
  const file = fileDeCartes(p);
  const total = file.length;
  const dejaRemis = new Set();
  const dejaNotees = new Set();
  let index = 0;
  let etat = "question"; // "question", puis "correction"
  let q = null;
  const zone = $("zone-jeu");

  // La page est construite une seule fois : sur téléphone, le clavier reste ouvert
  // d'un mot à l'autre (il se fermerait si on recréait le champ).
  const question = el("div", "question-qcm");
  const formulaire = el("form", "formulaire-ecrire");
  formulaire.setAttribute("autocomplete", "off");
  const champ = el("input", "champ-reponse");
  champ.type = "text";
  champ.id = "champ-reponse";
  champ.placeholder = "Ta traduction…";
  champ.setAttribute("autocapitalize", "off");
  champ.setAttribute("autocorrect", "off");
  champ.setAttribute("autocomplete", "off");
  champ.setAttribute("spellcheck", "false");
  champ.setAttribute("enterkeyhint", "go");
  const valider = el("button", "btn", "Valider ⏎");
  valider.type = "submit";
  const passer = el("button", "btn secondaire", "🤷 Je ne sais pas");
  passer.type = "button";
  passer.addEventListener("click", () => {
    if (etat === "question") corriger(true);
    champ.focus();
  });
  const boutons = el("div", "boutons-ecrire");
  boutons.append(valider, passer);
  const correction = el("div", "correction");
  correction.setAttribute("aria-live", "polite");
  formulaire.append(champ, correction, boutons);
  zone.append(question, formulaire);

  formulaire.addEventListener("submit", (e) => {
    e.preventDefault();
    if (etat === "question") corriger(false);
    else suivant();
  });
  // Pendant la correction, on ne peut plus modifier sa réponse
  // (sans "readOnly", qui fermerait le clavier sur certains téléphones)
  champ.addEventListener("beforeinput", (e) => {
    if (etat !== "question") e.preventDefault();
  });
  // La touche Entrée (ou "OK" du clavier du téléphone) : valider, puis continuer
  champ.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault();
    if (etat === "question") corriger(false);
    else suivant();
  });

  function afficher() {
    if (index >= file.length) return finir();
    const carte = file[index];
    q = questionDe(carte);
    // Un nom allemand à écrire : il faut le singulier ET le pluriel
    q.pluriel = q.inverse && !!formesDuNom(carte.mot);
    if (q.pluriel) q.reponse = reponseAvecPluriel(carte.mot);
    etat = "question";

    $("hud-gauche").textContent = "Mot " + Math.min(dejaNotees.size + 1, total) + " / " + total;
    $("hud-droite").textContent = "✅ " + p.justes + "  ❌ " + p.fautes;
    majProgression(dejaNotees.size / total);

    question.innerHTML = "";
    if (dejaRemis.has(carte)) question.append(el("span", "etiquette-carte", "🔁 On le revoit"));
    question.append(el("p", "texte-question" + classeLongueur(q.question), q.question));
    const voix = boutonVoix(q.question, q.voixQuestion);
    if (voix) question.append(voix);
    if (q.pluriel) question.append(el("span", "etiquette-carte", "✍️ Singulier + pluriel"));
    if (!calme) relancerAnimation(question, "arrive");

    champ.value = "";
    champ.placeholder = q.pluriel ? "ex. die Tomate, die Tomaten" : "Ta traduction…";
    champ.classList.remove("juste", "faux");
    champ.setAttribute("aria-label", "Ta traduction de « " + q.question + " »");
    valider.textContent = "Valider ⏎";
    passer.hidden = false;
    correction.innerHTML = "";
    champ.focus();
  }

  function corriger(abandon) {
    if (etat !== "question") return;
    const tape = champ.value;
    if (!abandon && !aPlat(tape)) {
      secouer(champ);
      champ.focus();
      return;
    }
    etat = "correction";
    const carte = file[index];
    const resultat = abandon ? { ok: false, note: "" }
      : (q.pluriel ? verifierAvecPluriel : verifier)(tape, reponsesAcceptees(carte, q.inverse));
    const premiereFois = !dejaNotees.has(carte);
    dejaNotees.add(carte);
    noter(carte, resultat.ok, !premiereFois);
    if (!resultat.ok) remettreDansLaFile(file, index, carte, dejaRemis);

    champ.classList.add(resultat.ok ? "juste" : "faux");
    $("hud-droite").textContent = "✅ " + p.justes + "  ❌ " + p.fautes;
    const titre = el("p", "correction-titre");
    const reponse = el("p", "correction-reponse");
    reponse.append(el("b", "", q.reponse));
    const voix = boutonVoix(q.reponse, q.voixReponse);
    if (voix) reponse.append(voix);

    if (resultat.ok) {
      titre.textContent = resultat.note === "faute" ? "✅ Presque ! Attention à l'orthographe :"
        : resultat.note === "article" ? "✅ Juste ! N'oublie pas l'article :"
        : "✅ Juste !";
      titre.classList.add("txt-vert");
    } else {
      titre.textContent = abandon ? "📖 La réponse était :"
        : resultat.note === "mauvais-article" ? "❌ Le mot est bon, mais pas l'article :"
        : resultat.note === "pluriel" ? "❌ Il manque le pluriel :"
        : "❌ La réponse était :";
      titre.classList.add("txt-rouge");
      if (!abandon) secouer(champ);
    }
    correction.append(titre);
    // On ne répète pas la réponse si elle a été tapée parfaitement
    if (!(resultat.ok && !resultat.note)) correction.append(reponse);

    // Le bouton Valider devient Continuer
    valider.textContent = "Continuer ▸";
    passer.hidden = true;
    // Bonne réponse sans remarque : on passe tout seul
    if (resultat.ok && !resultat.note) plusTard(suivant, 700);
  }

  function suivant() {
    if (etat !== "correction") return;
    etat = "suivant";
    annulerMinuteurs();
    index++;
    afficher();
  }

  function finir() {
    majProgression(1);
    terminerPartie(p, {
      stats: [["Justes", p.justes], ["Ratés", p.fautes], ["Meilleure série", p.comboMax]],
    });
  }

  // La touche Entrée est gérée par le formulaire
  jeuEnCours = { touche() {} };
  afficher();
}

// =====================================================
//  4. MATCH : relier les paires le plus vite possible
// =====================================================
const PAIRES_PAR_MANCHE = 6;
const PENALITE_MATCH = 2000;

// Choisit des cartes dont ni le mot ni la traduction ne se répètent
// (sinon deux paires pourraient être échangées)
function cartesSansDoublon(cartes, nombre) {
  const mots = new Set();
  const trads = new Set();
  const choisies = [];
  for (const c of choisirCartes(cartes, cartes.length, ficheDe)) {
    const m = aPlat(c.mot);
    const t = aPlat(c.trad);
    if (mots.has(m) || trads.has(t)) continue;
    mots.add(m);
    trads.add(t);
    choisies.push(c);
    if (choisies.length === nombre) break;
  }
  return choisies;
}

// Nombre de paires d'une partie de Match (pour le record)
function pairesMatch(nombreReglage, nombreCartes) {
  return nombreReglage > 0 ? Math.min(nombreReglage, nombreCartes) : nombreCartes;
}

function demarrerMatch(p) {
  const zone = $("zone-jeu");
  const cartes = cartesSansDoublon(p.cartes, p.nombre > 0 ? p.nombre : Infinity);
  const total = cartes.length;
  // On répartit les paires en manches à peu près égales (ex. 10 → 5 + 5)
  const nbManches = Math.ceil(total / PAIRES_PAR_MANCHE);
  const manches = [];
  for (let i = 0; i < nbManches; i++) {
    const debut = Math.round((i * total) / nbManches);
    const finManche = Math.round(((i + 1) * total) / nbManches);
    manches.push(cartes.slice(debut, finManche));
  }
  let manche = 0;
  let trouvees = 0;
  let debut = 0;
  let penalites = 0;
  let erreurs = 0;
  let selection = null;
  let intervalle = null;
  const avecErreur = new Set();
  const inverse = p.sens === "trad";

  function temps() {
    return Date.now() - debut + penalites;
  }

  function majHud() {
    $("hud-gauche").textContent = "🔗 " + trouvees + " / " + total;
    $("hud-droite").textContent = "⏱️ " + enSecondes(temps());
    majProgression(trouvees / total);
  }

  function afficherManche() {
    zone.innerHTML = "";
    selection = null;
    const plateau = el("div", "plateau-match");
    const gauche = el("div", "colonne-match");
    const droite = el("div", "colonne-match");
    const tuile = (carte, cote) => {
      const texte = cote === "mot" ? carte.mot : carte.trad;
      const t = el("button", "tuile" + classeLongueur(texte), texte);
      t.carte = carte;
      t.cote = cote;
      t.addEventListener("click", () => choisir(t));
      return t;
    };
    const [coteGauche, coteDroit] = inverse ? ["trad", "mot"] : ["mot", "trad"];
    melanger(manches[manche]).forEach((c) => gauche.append(tuile(c, coteGauche)));
    melanger(manches[manche]).forEach((c) => droite.append(tuile(c, coteDroit)));
    plateau.append(gauche, droite);
    zone.append(plateau);
    if (nbManches > 1) zone.append(el("p", "astuce-clavier", "Manche " + (manche + 1) + " / " + nbManches));
    if (!calme) relancerAnimation(plateau, "arrive");
  }

  function choisir(t) {
    if (t.classList.contains("trouvee")) return;
    // Premier choix, ou changement d'avis dans la même colonne
    if (!selection || selection.cote === t.cote) {
      if (selection) selection.classList.remove("choisie");
      if (selection === t) {
        selection = null;
        return;
      }
      selection = t;
      t.classList.add("choisie");
      sons.clic();
      return;
    }
    const a = selection;
    selection = null;
    a.classList.remove("choisie");
    if (a.carte === t.carte) {
      // Bonne paire !
      trouvees++;
      [a, t].forEach((x) => {
        x.classList.add("trouvee");
        x.disabled = true;
      });
      if (!avecErreur.has(t.carte)) noter(t.carte, true);
      else sons.juste(p.combo);
      majHud();
      const resteManche = zone.querySelectorAll(".tuile:not(.trouvee)").length;
      if (resteManche === 0) {
        manche++;
        if (manche >= nbManches) {
          plusTard(finir, 450);
        } else {
          if (!calme) lancerConfettis(40);
          plusTard(afficherManche, 450);
        }
      }
    } else {
      // Erreur : 2 secondes de pénalité, et le mot du 1er choix est noté "raté"
      penalites += PENALITE_MATCH;
      erreurs++;
      if (!avecErreur.has(a.carte)) {
        avecErreur.add(a.carte);
        noter(a.carte, false);
      } else {
        p.combo = 0;
        majCombo();
        sons.rate();
      }
      [a, t].forEach((x) => {
        x.classList.add("erreur");
        secouer(x);
        setTimeout(() => x.classList.remove("erreur"), 450);
      });
      bulle(t, "+2 s", "rouge");
      majHud();
    }
  }

  function finir() {
    clearInterval(intervalle);
    const tempsFinal = temps();
    terminerPartie(p, {
      stats: [["Temps", enSecondes(tempsFinal)], ["Paires", total], ["Erreurs", erreurs]],
      record: { valeur: tempsFinal, meilleur: "bas", texte: enSecondes, cle: "match-" + total },
    });
  }

  jeuEnCours = {
    touche() {},
    nettoyer() {
      clearInterval(intervalle);
    },
  };

  $("hud-gauche").textContent = "🔗 0 / " + total;
  $("hud-droite").textContent = "⏱️ 0,0 s";
  decompte({ titre: "🔗 Match", regle: "Relie chaque mot à sa traduction. Une erreur = +2 s !" }, () => {
    debut = Date.now();
    intervalle = setInterval(majHud, 100);
    afficherManche();
    majHud();
  });
}

// =====================================================
//  LA LISTE DES MODES (utilisée par l'écran titre)
// =====================================================
const MODES = {
  cartes: {
    nom: "Cartes",
    icone: "🃏",
    description: "Retourne et dis si tu savais",
    minimum: 1,
    demarrer: demarrerCartes,
  },
  qcm: {
    nom: "QCM chrono",
    icone: "⏱️",
    description: "60 s, 4 réponses, vite !",
    minimum: 4,
    texteRecord: (v) => v + " pts",
    cleRecord: () => "qcm",
    demarrer: demarrerQcm,
  },
  ecrire: {
    nom: "Écrire",
    icone: "✍️",
    description: "Tape la traduction",
    minimum: 1,
    demarrer: demarrerEcrire,
  },
  match: {
    nom: "Match",
    icone: "🔗",
    description: "Relie les paires au plus vite",
    minimum: 2,
    texteRecord: enSecondes,
    cleRecord: (nombreReglage, cartes) => "match-" + pairesMatch(nombreReglage, cartesSansDoublon(cartes, Infinity).length),
    demarrer: demarrerMatch,
  },
};
