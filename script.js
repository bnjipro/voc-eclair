// =====================================================
//  Voc Éclair ⚡ — LE CŒUR DU JEU
//
//  Les autres fichiers :
//   - listes.js : les listes de mots (à modifier librement)
//   - vocab.js  : lire une liste, vérifier une réponse, répétition espacée
//   - modes.js  : les 4 modes de jeu (Cartes, QCM chrono, Écrire, Match)
//
//  Sommaire de ce fichier :
//   1. Petits outils                  7. Progression : XP, niveaux, série
//   2. Les listes de mots             8. Partie : lancer, noter, terminer
//   3. Sauvegarde                     9. Écran titre et réglages
//   4. Sons et voix                  10. Écrans Listes et Coller une liste
//   5. Effets visuels                11. Écrans Mots à revoir et Profil
//   6. Écrans, minuteurs, décompte   12. Clavier, démarrage, PWA
// =====================================================
"use strict";

// =====================================================
//  1. PETITS OUTILS
// =====================================================
const $ = (id) => document.getElementById(id);
const aleatoire = (min, max) => min + Math.random() * (max - min);
const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// "3 mots", "1 mot"
function pluriel(n, mot) {
  return n + " " + mot + (n > 1 ? "s" : "");
}

// Mélange un tableau (sans modifier l'original)
function melanger(tableau) {
  const copie = [...tableau];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

// Fabrique un élément HTML : el("b", "classe", "texte")
function el(balise, classe, texte) {
  const element = document.createElement(balise);
  if (classe) element.className = classe;
  if (texte !== undefined) element.textContent = texte;
  return element;
}

// Date du jour au format "2026-12-10" (heure locale)
function jourTexte(date = new Date()) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

// Écrit des millisecondes en secondes : 12345 → "12,3 s"
function enSecondes(ms) {
  return (ms / 1000).toFixed(1).replace(".", ",") + " s";
}

// =====================================================
//  2. LES LISTES DE MOTS
//  Une liste : { id, titre, drapeau, voix, groupe, mots: [[mot, traduction], …], perso }
//  Une carte : { id, mot, trad, liste } (une ligne d'une liste)
// =====================================================
let toutesLesListes = [];

// Transforme un titre en identifiant : "Anglais · Maison" → "anglais-maison"
function identifiant(texte) {
  return aPlat(texte).replace(/ /g, "-") || "liste";
}

function construireListes() {
  const listes = [];

  // Les listes du fichier listes.js
  (typeof LISTES !== "undefined" ? LISTES : []).forEach((def) => {
    const { parties } = lireListe(def.mots);
    const base = { drapeau: def.drapeau || "📚", voix: def.voix || "", perso: false };
    const avecTitres = parties.filter((p) => p.titre);
    if (avecTitres.length >= 2) {
      // Liste coupée en thèmes par des # : une petite liste par thème + une liste "tout"
      parties.forEach((p) => {
        const titre = p.titre || def.titre;
        listes.push({ ...base, id: "ex:" + identifiant(def.titre + " " + titre), titre, groupe: def.titre, mots: p.mots });
      });
      listes.push({
        ...base,
        id: "ex:" + identifiant(def.titre + " tout"),
        titre: "Tout (" + parties.length + " thèmes)",
        groupe: def.titre,
        mots: parties.flatMap((p) => p.mots),
      });
    } else {
      listes.push({
        ...base,
        id: "ex:" + identifiant(def.titre),
        titre: def.titre,
        groupe: "Listes intégrées",
        mots: parties.flatMap((p) => p.mots),
      });
    }
  });

  // Mes listes collées (enregistrées dans le navigateur)
  sauvegarde.mesListes.forEach((l) => {
    listes.push({ ...l, drapeau: l.drapeau || "📝", groupe: "Mes listes collées", perso: true });
  });

  toutesLesListes = listes;
}

function trouverListe(id) {
  if (typeof id === "string" && id.startsWith("multi:")) return listeMelangee(id);
  return toutesLesListes.find((l) => l.id === id);
}

// Plusieurs listes jouées ensemble : id "multi:id1,id2,id3"
// Les cartes gardent leur liste d'origine (la progression n'est pas perdue).
function listeMelangee(id) {
  const sousListes = id.slice(6).split(",").map((x) => toutesLesListes.find((l) => l.id === x)).filter(Boolean);
  if (sousListes.length === 0) return undefined;
  if (sousListes.length === 1) return sousListes[0];
  return {
    id: "multi:" + sousListes.map((l) => l.id).join(","),
    titre: sousListes.length + " listes : " + sousListes.map((l) => l.titre).join(", "),
    drapeau: "🧩",
    voix: sousListes[0].voix,
    groupe: "Plusieurs listes",
    perso: false,
    sousListes,
    mots: sousListes.flatMap((l) => l.mots),
  };
}

// La liste choisie (ou la première si elle n'existe plus)
function listeActive() {
  return trouverListe(sauvegarde.liste) || toutesLesListes[0];
}

function cartesDe(liste) {
  if (!liste) return [];
  if (liste.sousListes) {
    // Pas deux fois la même paire (ex. un verbe présent dans deux listes)
    const vues = new Set();
    return liste.sousListes.flatMap(cartesDe).filter((c) => {
      const cle = aPlat(c.mot) + "|" + aPlat(c.trad);
      if (vues.has(cle)) return false;
      vues.add(cle);
      return true;
    });
  }
  return liste.mots.map(([mot, trad]) => ({ id: liste.id + "¦" + mot, mot, trad, liste: liste.id }));
}

// La fiche de répétition espacée d'une carte (ou undefined si jamais vue)
const ficheDe = (carte) => sauvegarde.fiches[carte.id];

// Les cartes "à revoir" d'une ou de toutes les listes, les plus urgentes d'abord
function cartesARevoir(listes) {
  const maintenant = Date.now();
  return listes
    .flatMap(cartesDe)
    .filter((c) => estARevoir(ficheDe(c), maintenant))
    .sort((a, b) => ficheDe(a).b - ficheDe(b).b || (ficheDe(b).r || 0) - (ficheDe(a).r || 0));
}

// =====================================================
//  3. SAUVEGARDE (localStorage)
//  Tout est rangé dans un seul objet, enregistré en JSON.
// =====================================================
const CLE_SAUVEGARDE = "voc-eclair";

function chargerSauvegarde() {
  const defaut = {
    prenom: "",
    avatar: "🙂",
    theme: "nuit",
    xp: 0,
    son: false,          // sons coupés par défaut
    sens: "mot",         // "mot", "trad" ou "melange"
    nombre: 10,          // mots par partie (0 = tous)
    liste: "",           // id de la liste choisie
    portee: "liste",     // écran "à revoir" : "liste" ou "toutes"
    mesListes: [],       // listes collées
    fiches: {},          // répétition espacée : id de carte → { b, p, r, v }
    records: {},         // id de liste → { qcm: points, match: ms }
    serie: { jours: 0, dernier: "" },
    parties: 0,
    motsJustes: 0,
  };
  try {
    const lu = JSON.parse(localStorage.getItem(CLE_SAUVEGARDE));
    if (lu && typeof lu === "object") {
      const s = { ...defaut, ...lu };
      // Petites vérifications, au cas où la sauvegarde serait abîmée
      if (!Array.isArray(s.mesListes)) s.mesListes = [];
      if (!s.fiches || typeof s.fiches !== "object") s.fiches = {};
      if (!s.records || typeof s.records !== "object") s.records = {};
      if (!s.serie || typeof s.serie !== "object") s.serie = { jours: 0, dernier: "" };
      return s;
    }
  } catch (erreur) {
    // sauvegarde illisible : on repart de zéro
  }
  return defaut;
}

let sauvegarde = chargerSauvegarde();

function sauver() {
  try {
    localStorage.setItem(CLE_SAUVEGARDE, JSON.stringify(sauvegarde));
  } catch (erreur) {
    toast("⚠️", "Sauvegarde impossible", "Le navigateur refuse d'enregistrer (navigation privée ?)");
  }
}

// =====================================================
//  4. SONS (générés avec la Web Audio API) ET VOIX
// =====================================================
let audio = null;

// Joue une note : fréquence (Hz), durée (s) et quelques options
function note(frequence, duree, options = {}) {
  if (!sauvegarde.son) return;
  const { type = "sine", volume = 0.18, delai = 0, glisse = null } = options;
  try {
    // Le moteur audio se crée au premier son (les navigateurs l'exigent après un clic)
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();

    const debut = audio.currentTime + delai;
    const oscillateur = audio.createOscillator();
    const gain = audio.createGain();
    oscillateur.type = type;
    oscillateur.frequency.setValueAtTime(frequence, debut);
    if (glisse) oscillateur.frequency.exponentialRampToValueAtTime(glisse, debut + duree);
    // Le volume monte très vite puis redescend doucement (pas de "clac")
    gain.gain.setValueAtTime(0.0001, debut);
    gain.gain.exponentialRampToValueAtTime(volume, debut + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
    oscillateur.connect(gain);
    gain.connect(audio.destination);
    oscillateur.start(debut);
    oscillateur.stop(debut + duree + 0.05);
  } catch (erreur) {
    // pas de son disponible : pas grave
  }
}

function melodie(frequences, ecart, options) {
  frequences.forEach((f, i) => note(f, 0.22, { ...options, delai: i * ecart }));
}

const sons = {
  clic:     () => note(660, 0.07, { type: "triangle", volume: 0.12 }),
  bip:      () => note(520, 0.12, { type: "square", volume: 0.08 }),
  partez:   () => note(1046, 0.3, { type: "square", volume: 0.1 }),
  retourne: () => note(420, 0.1, { type: "triangle", volume: 0.1, glisse: 700 }),
  rate:     () => note(200, 0.35, { type: "sawtooth", volume: 0.12, glisse: 80 }),
  // Plus la série est longue, plus le son monte !
  juste: (combo = 0) => {
    const base = 660 * Math.pow(1.06, Math.min(combo, 12));
    note(base, 0.1, { type: "triangle" });
    note(base * 1.5, 0.18, { type: "triangle", delai: 0.07 });
  },
  presque:  () => note(560, 0.15, { type: "triangle", volume: 0.12 }),
  tic:      () => note(1200, 0.04, { type: "square", volume: 0.05 }),
  fin:      () => melodie([523, 659, 784, 1046], 0.12, { type: "triangle" }),
  record:   () => melodie([523, 659, 784, 1046, 784, 1046, 1318], 0.1, { type: "square", volume: 0.09 }),
  niveau:   () => melodie([392, 523, 659, 784, 1046], 0.09, { type: "triangle", volume: 0.15 }),
};

function majBoutonSon() {
  const bouton = $("bouton-son");
  bouton.textContent = sauvegarde.son ? "🔊" : "🔇";
  bouton.setAttribute("aria-pressed", sauvegarde.son ? "true" : "false");
  bouton.setAttribute("aria-label", sauvegarde.son ? "Couper le son" : "Activer le son");
}

// --- Lire un mot à voix haute (synthèse vocale du navigateur) ---
const voixDispo = "speechSynthesis" in window;

function parler(texte, langue) {
  if (!voixDispo || !langue) return;
  // On ne lit pas les indications de pluriel : "die Bohne, -n" → "die Bohne"
  const propre = String(texte).split(/,\s*[-¨]/)[0].replace(/[()]/g, "");
  speechSynthesis.cancel();
  const phrase = new SpeechSynthesisUtterance(propre);
  phrase.lang = langue;
  phrase.rate = 0.9;
  speechSynthesis.speak(phrase);
}

// =====================================================
//  5. EFFETS VISUELS : décor, éclairs, confettis, flash
// =====================================================
const canvasFond = $("fond");
const ctxFond = canvasFond.getContext("2d");
const canvasConfettis = $("confettis");
const ctxConfettis = canvasConfettis.getContext("2d");
let largeur = 0;
let hauteur = 0;
let couleurParticules = "#ffe98a";

// Ajuste la taille des canvas à la fenêtre (net aussi sur les écrans "retina")
function redimensionner() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  largeur = window.innerWidth;
  hauteur = window.innerHeight;
  [canvasFond, canvasConfettis].forEach((canvas) => {
    canvas.width = largeur * ratio;
    canvas.height = hauteur * ratio;
    canvas.getContext("2d").setTransform(ratio, 0, 0, ratio, 0, 0);
  });
}
window.addEventListener("resize", redimensionner);
redimensionner();

// --- Petites étincelles (et quelques lettres) qui flottent dans le fond ---
const LETTRES = ["A", "é", "ß", "ñ", "Ü", "?", "ç", "W", "k", "¿"];
const etincelles = [];
for (let i = 0; i < (calme ? 15 : 45); i++) {
  etincelles.push({
    x: Math.random() * largeur,
    y: Math.random() * hauteur,
    rayon: aleatoire(1, 3),
    vitesse: aleatoire(0.2, 0.8),
    phase: Math.random() * Math.PI * 2,
    lettre: i % 6 === 0 ? LETTRES[i % LETTRES.length] : null,
  });
}

let eclairs = [];
let prochainEclair = 2500;

// Fabrique un éclair : une ligne en zigzag qui descend, avec une branche
function creerEclair() {
  const points = [];
  let x = aleatoire(largeur * 0.1, largeur * 0.9);
  let y = 0;
  points.push([x, y]);
  while (y < hauteur * aleatoire(0.45, 0.8)) {
    x += aleatoire(-45, 45);
    y += aleatoire(20, 50);
    points.push([x, y]);
  }
  const milieu = points[Math.floor(points.length / 2)];
  const branche = [milieu];
  let bx = milieu[0];
  let by = milieu[1];
  for (let i = 0; i < 5; i++) {
    bx += aleatoire(-10, 50) * (Math.random() < 0.5 ? -1 : 1);
    by += aleatoire(15, 35);
    branche.push([bx, by]);
  }
  eclairs.push({ points, branche, opacite: 1 });
}

function dessinerLigne(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.stroke();
}

// La boucle d'animation du décor (environ 60 fois par seconde)
function boucleFond(temps) {
  ctxFond.clearRect(0, 0, largeur, hauteur);

  // Pendant une partie, le décor est plus discret : seulement les étincelles
  etincelles.forEach((e) => {
    e.y -= e.vitesse;
    if (e.y < -20) {
      e.y = hauteur + 20;
      e.x = Math.random() * largeur;
    }
    ctxFond.globalAlpha = (0.4 + 0.4 * Math.sin(temps / 500 + e.phase)) * (enPartie() ? 0.5 : 1);
    ctxFond.fillStyle = couleurParticules;
    if (e.lettre) {
      ctxFond.font = "20px 'Lilita One', sans-serif";
      ctxFond.fillText(e.lettre, e.x, e.y);
    } else {
      ctxFond.beginPath();
      ctxFond.arc(e.x, e.y, e.rayon, 0, Math.PI * 2);
      ctxFond.fill();
    }
  });

  // Un nouvel éclair de temps en temps, seulement sur l'écran titre
  if (!calme && ecranActuel === "ecran-titre" && temps > prochainEclair) {
    creerEclair();
    flash();
    prochainEclair = temps + aleatoire(5000, 10000);
  }

  eclairs.forEach((eclair) => {
    ctxFond.globalAlpha = eclair.opacite;
    ctxFond.lineJoin = "round";
    ctxFond.strokeStyle = "#ffd23f";
    ctxFond.lineWidth = 7;
    dessinerLigne(ctxFond, eclair.points);
    ctxFond.lineWidth = 4;
    dessinerLigne(ctxFond, eclair.branche);
    ctxFond.strokeStyle = "#ffffff";
    ctxFond.lineWidth = 2.5;
    dessinerLigne(ctxFond, eclair.points);
    eclair.opacite -= 0.03;
  });
  eclairs = eclairs.filter((eclair) => eclair.opacite > 0);
  ctxFond.globalAlpha = 1;

  requestAnimationFrame(boucleFond);
}

function flash() {
  relancerAnimation($("flash"), "actif");
}

// --- Confettis ---
let confettis = [];
let animationConfettis = null;
const COULEURS_CONFETTIS = ["#ffd23f", "#ff5fa2", "#3ec5ff", "#6dffa6", "#ffffff", "#ff8a3d"];

function lancerConfettis(nombre = calme ? 60 : 180) {
  for (let i = 0; i < nombre; i++) {
    confettis.push({
      x: largeur / 2 + aleatoire(-largeur * 0.15, largeur * 0.15),
      y: hauteur * 0.35,
      vx: aleatoire(-9, 9),
      vy: aleatoire(-17, -5),
      taille: aleatoire(6, 12),
      couleur: COULEURS_CONFETTIS[Math.floor(Math.random() * COULEURS_CONFETTIS.length)],
      angle: Math.random() * Math.PI,
      rotation: aleatoire(-0.3, 0.3),
    });
  }
  if (!animationConfettis) animationConfettis = requestAnimationFrame(boucleConfettis);
}

function boucleConfettis() {
  ctxConfettis.clearRect(0, 0, largeur, hauteur);
  confettis.forEach((c) => {
    c.vy += 0.35;   // gravité
    c.vx *= 0.99;   // frottement de l'air
    c.x += c.vx;
    c.y += c.vy;
    c.angle += c.rotation;
    ctxConfettis.save();
    ctxConfettis.translate(c.x, c.y);
    ctxConfettis.rotate(c.angle);
    ctxConfettis.fillStyle = c.couleur;
    ctxConfettis.fillRect(-c.taille / 2, -c.taille / 4, c.taille, (c.taille / 2) * Math.cos(c.angle * 3));
    ctxConfettis.restore();
  });
  confettis = confettis.filter((c) => c.y < hauteur + 30);
  if (confettis.length > 0) {
    animationConfettis = requestAnimationFrame(boucleConfettis);
  } else {
    animationConfettis = null;
    ctxConfettis.clearRect(0, 0, largeur, hauteur);
  }
}

// --- Relance une animation CSS sur un élément ---
function relancerAnimation(element, classe) {
  element.classList.remove(classe);
  void element.offsetWidth; // astuce : force le navigateur à "oublier" l'animation
  element.classList.add(classe);
}

// --- Secousse (+ petite vibration du téléphone si possible) ---
function secouer(element) {
  if (!calme) relancerAnimation(element, "secousse");
  if (navigator.vibrate) navigator.vibrate(80);
}

function pop(element) {
  relancerAnimation(element, "pop");
}

// --- Notifications ---
function toast(icone, titre, detail = "") {
  const boite = el("div", "toast");
  boite.append(el("span", "icone", icone));
  const texte = el("div");
  texte.append(el("b", "", titre));
  if (detail) texte.append(el("small", "", detail));
  boite.append(texte);
  $("toasts").append(boite);
  setTimeout(() => boite.remove(), 3400);
}

// =====================================================
//  6. ÉCRANS, MINUTEURS, DÉCOMPTE
// =====================================================
let ecranActuel = "ecran-titre";

function afficherEcran(id) {
  document.querySelectorAll(".ecran").forEach((ecran) => {
    const actif = ecran.id === id;
    ecran.classList.toggle("actif", actif);
    ecran.setAttribute("aria-hidden", actif ? "false" : "true");
  });
  ecranActuel = id;
  document.body.classList.toggle("en-jeu", id === "ecran-jeu");
  if (id === "ecran-jeu") $("toasts").innerHTML = "";
  const ecran = $(id);
  ecran.scrollTop = 0;
  // Le "focus" va sur le nouvel écran : utile au clavier et aux lecteurs d'écran
  ecran.focus({ preventScroll: true });
}

const enPartie = () => ecranActuel === "ecran-jeu";

// --- Minuteurs : on les garde pour tout annuler d'un coup si on quitte ---
let minuteurs = [];

function plusTard(fonction, delai) {
  const id = setTimeout(() => {
    minuteurs = minuteurs.filter((m) => m !== id);
    fonction();
  }, delai);
  minuteurs.push(id);
  return id;
}

function annulerMinuteurs() {
  minuteurs.forEach((id) => clearTimeout(id));
  minuteurs = [];
}

// --- Décompte 3, 2, 1, Partez ! (pour les modes chronométrés) ---
function decompte(infos, suite) {
  const boite = $("compte");
  $("compte-titre").textContent = infos.titre || "";
  $("compte-regle").textContent = infos.regle || "";
  boite.classList.add("visible");
  let n = 3;
  const etape = () => {
    const nombre = $("compte-nombre");
    if (n > 0) {
      nombre.textContent = n;
      sons.bip();
      n--;
      pop(nombre);
      plusTard(etape, 700);
    } else {
      nombre.textContent = "Partez !";
      pop(nombre);
      sons.partez();
      plusTard(() => {
        cacherDecompte();
        suite();
      }, 500);
    }
  };
  etape();
}

function cacherDecompte() {
  $("compte").classList.remove("visible");
}

// =====================================================
//  7. PROGRESSION : XP, NIVEAUX, AVATARS, THÈMES, SÉRIE
// =====================================================
const AVATARS = [
  { emoji: "🙂", niveau: 1 }, { emoji: "😎", niveau: 1 }, { emoji: "🦊", niveau: 2 },
  { emoji: "🐼", niveau: 3 }, { emoji: "🦉", niveau: 4 }, { emoji: "🤖", niveau: 5 },
  { emoji: "🦄", niveau: 6 }, { emoji: "🐙", niveau: 7 }, { emoji: "🐉", niveau: 8 },
  { emoji: "🧑‍🎓", niveau: 10 }, { emoji: "🧙", niveau: 12 }, { emoji: "👑", niveau: 15 },
];

const THEMES = [
  { id: "nuit",   nom: "Nuit violette",     niveau: 1,  couleurs: ["#4b2bb3", "#0d7fbf", "#8a1f8f", "#140a33"], particule: "#ffe98a" },
  { id: "ocean",  nom: "Océan",             niveau: 3,  couleurs: ["#0b5fa5", "#00a99d", "#1e3a8a", "#041429"], particule: "#9ff3ff" },
  { id: "soleil", nom: "Coucher de soleil", niveau: 5,  couleurs: ["#e0532d", "#a8295f", "#f29a38", "#260b25"], particule: "#ffd9a0" },
  { id: "foret",  nom: "Forêt",             niveau: 7,  couleurs: ["#11692f", "#0b5a5a", "#1a8f43", "#020d05"], particule: "#b6ffc4" },
  { id: "sakura", nom: "Sakura",            niveau: 9,  couleurs: ["#d9578f", "#8a4fd8", "#ff7fb0", "#2b0f2a"], particule: "#ffd1e3" },
  { id: "or",     nom: "Or royal",          niveau: 12, couleurs: ["#9c6f00", "#5a3d00", "#c79a1a", "#140d00"], particule: "#fff3b0" },
];

// Niveau 1 → 2 : 100 XP, puis 50 XP de plus à chaque niveau (150, 200…)
function xpPourPasser(niveau) {
  return 100 + (niveau - 1) * 50;
}

function infosNiveau(xpTotal) {
  let niveau = 1;
  let reste = xpTotal;
  while (reste >= xpPourPasser(niveau)) {
    reste -= xpPourPasser(niveau);
    niveau++;
  }
  return { niveau, reste, besoin: xpPourPasser(niveau) };
}

function appliquerTheme() {
  const theme = THEMES.find((t) => t.id === sauvegarde.theme) || THEMES[0];
  const style = document.documentElement.style;
  ["--fond-a", "--fond-b", "--fond-c", "--nuit"].forEach((variable, i) => style.setProperty(variable, theme.couleurs[i]));
  couleurParticules = theme.particule;
  document.querySelector('meta[name="theme-color"]').setAttribute("content", theme.couleurs[3]);
}

// --- Série de jours : au moins une partie par jour ---
function serieActuelle() {
  const { jours, dernier } = sauvegarde.serie;
  const hier = jourTexte(new Date(Date.now() - 864e5));
  return dernier === jourTexte() || dernier === hier ? jours : 0;
}

// Appelée à la fin d'une partie. Renvoie le nombre de jours si c'est la 1re partie du jour.
function avancerSerie() {
  const aujourdhui = jourTexte();
  if (sauvegarde.serie.dernier === aujourdhui) return 0;
  sauvegarde.serie = { jours: serieActuelle() + 1, dernier: aujourdhui };
  return sauvegarde.serie.jours;
}

// Les XP d'une partie
function calculerGainsXp(r, recordBattu, nouveauJour) {
  const gains = [{ label: "Partie terminée", xp: 10 }];
  const s = r.justes > 1 ? "s" : "";
  if (r.justes > 0) gains.push({ label: r.justes + " bonne" + s + " réponse" + s, xp: Math.min(60, r.justes * 2) });
  if (r.comboMax >= 5) gains.push({ label: "Série de " + r.comboMax, xp: Math.min(20, r.comboMax) });
  if (r.fautes === 0 && r.justes >= 5) gains.push({ label: "Sans faute", xp: 15 });
  if (recordBattu) gains.push({ label: "Record battu", xp: 20 });
  if (nouveauJour) gains.push({ label: "Série 🔥 " + pluriel(nouveauJour, "jour"), xp: Math.min(50, 5 + nouveauJour * 5) });
  return gains;
}

function afficherXp(gains, avant) {
  const total = gains.reduce((somme, g) => somme + g.xp, 0);
  const apres = infosNiveau(sauvegarde.xp);
  $("xp-gagne").textContent = "+" + total + " XP";
  $("xp-details").textContent = gains.map((g) => g.label + " +" + g.xp).join(" · ");
  $("xp-niveau").textContent = apres.niveau > avant.niveau
    ? "⭐ Niveau " + apres.niveau + " !"
    : "Niveau " + apres.niveau + " · " + apres.reste + " / " + apres.besoin + " XP";
  // La barre part de l'ancienne position, puis se remplit (animation CSS)
  const barre = $("xp-barre");
  const depart = apres.niveau > avant.niveau ? 0 : (avant.reste / avant.besoin) * 100;
  barre.style.transition = "none";
  barre.style.width = depart + "%";
  void barre.offsetWidth;
  barre.style.transition = "";
  setTimeout(() => {
    barre.style.width = (apres.reste / apres.besoin) * 100 + "%";
  }, 400);
}

function annoncerNiveaux(avant, apres) {
  if (apres.niveau <= avant.niveau) return;
  setTimeout(() => {
    sons.niveau();
    toast("⭐", "Niveau " + apres.niveau + " !", "Bravo, continue comme ça");
    AVATARS.filter((a) => a.niveau > avant.niveau && a.niveau <= apres.niveau)
      .forEach((a) => toast(a.emoji, "Nouvel avatar débloqué", "Va le choisir dans ton profil"));
    THEMES.filter((t) => t.niveau > avant.niveau && t.niveau <= apres.niveau)
      .forEach((t) => toast("🎨", "Thème « " + t.nom + " » débloqué", "Va le choisir dans ton profil"));
  }, 1200);
}

// =====================================================
//  8. PARTIE : LANCER, NOTER, TERMINER
//
//  Une partie (objet "partie") est partagée avec le mode de jeu :
//   mode     : "cartes", "qcm", "ecrire" ou "match"
//   cartes   : les cartes à jouer
//   reserve  : toutes les cartes des listes concernées (pour les mauvaises
//              réponses du QCM et les réponses acceptées en Écrire)
//   listeId  : la liste jouée (null pour "mots à revoir" : pas de record)
//   justes, fautes, combo, comboMax, rates (cartes ratées)
//
//  Chaque mode (modes.js) a une fonction demarrer(partie) et appelle
//  terminerPartie(partie, resultat) à la fin.
// =====================================================
let partie = null;
let jeuEnCours = null; // { touche(evenement), nettoyer() } rempli par le mode

// Question et réponse d'une carte, selon le sens choisi
function questionDe(carte, sens = partie.sens) {
  const inverse = sens === "trad" || (sens === "melange" && Math.random() < 0.5);
  const liste = trouverListe(carte.liste);
  const voix = liste ? liste.voix : "";
  return inverse
    ? { question: carte.trad, reponse: carte.mot, voixQuestion: "", voixReponse: voix, inverse }
    : { question: carte.mot, reponse: carte.trad, voixQuestion: voix, voixReponse: "", inverse };
}

// Toutes les bonnes réponses possibles pour une question
// (ex. "le dessert" → "der Nachtisch" et "das Dessert")
function reponsesAcceptees(carte, inverse) {
  const question = aPlat(inverse ? carte.trad : carte.mot);
  return partie.reserve
    .filter((c) => c.liste === carte.liste && aPlat(inverse ? c.trad : c.mot) === question)
    .map((c) => (inverse ? c.mot : c.trad));
}

// Enregistre une réponse : répétition espacée, série, statistiques.
// repetition = true quand un mot raté repasse dans la même partie :
// il compte pour la répétition espacée, mais pas une 2e fois dans le score.
function noter(carte, juste, repetition = false) {
  sauvegarde.fiches[carte.id] = noterReponse(sauvegarde.fiches[carte.id], juste);
  if (juste) {
    if (!repetition) partie.justes++;
    partie.combo++;
    partie.comboMax = Math.max(partie.comboMax, partie.combo);
    sons.juste(partie.combo);
  } else {
    if (!repetition) partie.fautes++;
    partie.combo = 0;
    if (!partie.rates.includes(carte)) partie.rates.push(carte);
    sons.rate();
  }
  majCombo();
}

function majCombo() {
  const boite = $("hud-combo");
  if (partie.combo >= 3) {
    boite.textContent = "🔥 " + partie.combo;
    pop(boite);
    if (partie.combo % 10 === 0) lancerConfettis(60);
  } else {
    boite.textContent = "";
  }
}

// Barre de progression en haut de l'écran de jeu (0 à 1)
function majProgression(fraction) {
  $("progression-remplie").style.width = Math.max(0, Math.min(1, fraction)) * 100 + "%";
}

// Lance un mode. source = { listeId } ou { cartes, reserve } (mots à revoir, erreurs)
function lancerMode(mode, source = {}) {
  const definition = MODES[mode];
  let cartes;
  let reserve;
  let listeId = null;
  if (source.cartes) {
    cartes = source.cartes;
    reserve = source.reserve || cartes;
  } else {
    const liste = trouverListe(source.listeId) || listeActive();
    listeId = liste.id;
    cartes = cartesDe(liste);
    reserve = cartes;
  }
  // Le QCM peut piocher ses mauvaises réponses dans toute la réserve
  if ((mode === "qcm" ? reserve.length : cartes.length) < definition.minimum) {
    toast("🙈", "Pas assez de mots", definition.nom + " demande au moins " + pluriel(definition.minimum, "mot"));
    return;
  }

  sons.clic();
  annulerMinuteurs();
  partie = {
    mode, cartes, reserve, listeId,
    source,
    sens: sauvegarde.sens,
    nombre: Number(sauvegarde.nombre) || 0,
    justes: 0, fautes: 0, combo: 0, comboMax: 0,
    rates: [],
  };
  $("hud-gauche").textContent = "";
  $("hud-droite").textContent = "";
  $("hud-combo").textContent = "";
  $("zone-jeu").innerHTML = "";
  $("zone-jeu").className = "zone-jeu mode-" + mode;
  majProgression(0);
  afficherEcran("ecran-jeu");
  definition.demarrer(partie);
}

// Quitter la partie en cours (bouton ✕ ou touche Échap) : rien n'est perdu,
// les réponses déjà données comptent pour la répétition espacée.
function quitterJeu() {
  annulerMinuteurs();
  cacherDecompte();
  if (jeuEnCours && jeuEnCours.nettoyer) jeuEnCours.nettoyer();
  jeuEnCours = null;
  if (voixDispo) speechSynthesis.cancel();
  sauver();
  sons.clic();
  allerAuMenu();
}

// --- Les rangs de fin de partie, selon le % de bonnes réponses ---
const RANGS = [
  { min: 100, emoji: "🏆", nom: "Parfait !",     couleur: "#ffd23f", conseil: "Aucune erreur, chapeau !" },
  { min: 85,  emoji: "⚡", nom: "Éclair",        couleur: "#ffd23f", conseil: "Presque parfait, tu maîtrises !" },
  { min: 65,  emoji: "🔥", nom: "Bien joué",     couleur: "#ff8a3d", conseil: "Encore un petit effort sur les mots ratés." },
  { min: 40,  emoji: "💪", nom: "Ça vient",      couleur: "#3ec5ff", conseil: "Rejoue tes erreurs : elles reviendront plus souvent." },
  { min: 0,   emoji: "🌱", nom: "Ça pousse",     couleur: "#6dffa6", conseil: "Commence par les cartes pour découvrir les mots." },
];

// resultat = {
//   titre, stats: [[nom, valeur] × 3],
//   record: { valeur, meilleur: "haut" | "bas", texte } (facultatif)
// }
function terminerPartie(p, resultat) {
  annulerMinuteurs();
  if (jeuEnCours && jeuEnCours.nettoyer) jeuEnCours.nettoyer();
  jeuEnCours = null;

  const total = p.justes + p.fautes;
  const pourcentage = total ? Math.round((p.justes / total) * 100) : 0;
  const rang = RANGS.find((r) => pourcentage >= r.min);

  // Record (seulement pour une liste entière, pas pour les mots à revoir)
  let recordBattu = false;
  let premierRecord = false;
  let ancien;
  const cle = resultat.record ? resultat.record.cle || p.mode : null;
  if (resultat.record && p.listeId && total > 0) {
    const records = sauvegarde.records[p.listeId] || (sauvegarde.records[p.listeId] = {});
    ancien = records[cle];
    const mieux = resultat.record.meilleur === "bas"
      ? ancien === undefined || resultat.record.valeur < ancien
      : ancien === undefined || resultat.record.valeur > ancien;
    if (mieux && (resultat.record.meilleur === "bas" || resultat.record.valeur > 0)) {
      records[cle] = resultat.record.valeur;
      recordBattu = ancien !== undefined;
      premierRecord = ancien === undefined;
    }
  }

  // XP et série du jour
  const avant = infosNiveau(sauvegarde.xp);
  const nouveauJour = total > 0 ? avancerSerie() : 0;
  const gains = total > 0 ? calculerGainsXp(p, recordBattu, nouveauJour) : [];
  sauvegarde.xp += gains.reduce((somme, g) => somme + g.xp, 0);
  sauvegarde.parties++;
  sauvegarde.motsJustes += p.justes;
  sauver();

  // Affichage
  const fin = $("ecran-fin");
  fin.style.setProperty("--couleur-rang", rang.couleur);
  $("badge-emoji").textContent = rang.emoji;
  $("badge-nom").textContent = rang.nom;
  $("titre-fin").textContent = resultat.titre || (sauvegarde.prenom ? "Bravo " + sauvegarde.prenom + " !" : "Partie terminée !");
  $("conseil").textContent = total ? pourcentage + " % de bonnes réponses · " + rang.conseil : "Aucune réponse cette fois-ci.";
  resultat.stats.forEach(([nom, valeur], i) => {
    $("stat-" + (i + 1) + "-nom").textContent = nom;
    $("stat-" + (i + 1)).textContent = valeur;
  });

  const messageRecord = $("nouveau-record");
  messageRecord.className = "nouveau-record";
  if (recordBattu) {
    messageRecord.textContent = "🎉 Nouveau record !";
  } else if (premierRecord) {
    messageRecord.textContent = "🏆 Premier record : " + resultat.record.texte(resultat.record.valeur) + " (à battre !)";
    messageRecord.classList.add("indice");
  } else if (resultat.record && ancien !== undefined && p.listeId) {
    messageRecord.textContent = "Record : " + resultat.record.texte(sauvegarde.records[p.listeId][cle]);
    messageRecord.classList.add("indice");
  } else {
    messageRecord.textContent = "";
  }

  // Les mots ratés
  const liste = $("liste-rates");
  liste.innerHTML = "";
  p.rates.forEach((carte) => liste.append(ligneMot(carte, { liste: !p.listeId })));
  $("bloc-rates").hidden = p.rates.length === 0;
  $("bouton-rejouer-rates").hidden = p.rates.length === 0;

  afficherXp(gains, avant);
  annoncerNiveaux(avant, infosNiveau(sauvegarde.xp));
  afficherEcran("ecran-fin");
  relancerAnimation(fin, "ecran-fin-actif");

  if (recordBattu) sons.record();
  else sons.fin();
  if (recordBattu || pourcentage >= 85) {
    flash();
    lancerConfettis();
  }
}

// Une ligne "mot → traduction" (fin de partie, mots à revoir)
function ligneMot(carte, options = {}) {
  const li = el("li", "ligne-mot");
  const mots = el("span", "ligne-mots");
  mots.append(el("b", "", carte.mot), el("span", "fleche", " → "), el("span", "", carte.trad));
  li.append(mots);
  const infos = el("span", "ligne-infos");
  const fiche = ficheDe(carte);
  if (options.liste) {
    const l = trouverListe(carte.liste);
    if (l) infos.append(el("small", "ligne-liste-nom", l.drapeau + " " + l.titre));
  }
  if (fiche) {
    if (fiche.r) infos.append(el("small", "ligne-rates", "raté " + fiche.r + "×"));
    // Boîte 0 (raté) et 1 : ●○○○○ … boîte 5 : ●●●●●
    const pleins = Math.max(1, fiche.b);
    const boite = el("span", "boite" + (fiche.b === 0 ? " ratee" : ""), "●".repeat(pleins) + "○".repeat(5 - pleins));
    boite.title = fiche.b === 0 ? "Raté récemment" : "Boîte " + fiche.b + " sur 5";
    infos.append(boite);
  }
  li.append(infos);
  // Lire le mot à voix haute
  const l = trouverListe(carte.liste);
  if (voixDispo && l && l.voix) {
    const bouton = el("button", "bouton-voix petit-voix", "🔊");
    bouton.setAttribute("aria-label", "Écouter « " + carte.mot + " »");
    bouton.addEventListener("click", () => parler(carte.mot, l.voix));
    li.append(bouton);
  }
  return li;
}

// =====================================================
//  9. ÉCRAN TITRE ET RÉGLAGES
// =====================================================
function allerAuMenu() {
  selectionListes = null;
  construireListes();
  majEcranTitre();
  afficherEcran("ecran-titre");
}

function majPuceProfil() {
  const infos = infosNiveau(sauvegarde.xp);
  $("puce-avatar").textContent = sauvegarde.avatar;
  $("puce-nom").textContent = sauvegarde.prenom || "Mon profil";
  $("puce-niveau").textContent = "Niveau " + infos.niveau + " · " + sauvegarde.xp + " XP";
  $("puce-xp").style.width = (infos.reste / infos.besoin) * 100 + "%";
  $("serie-jours").textContent = serieActuelle();
}

function majEcranTitre() {
  majPuceProfil();

  // La liste choisie
  const liste = listeActive();
  const cartes = cartesDe(liste);
  const pourcent = maitrise(cartes, ficheDe);
  $("liste-drapeau").textContent = liste ? liste.drapeau : "📚";
  $("liste-titre").textContent = liste ? (liste.groupe && !liste.groupe.startsWith("Listes") && !liste.perso && !liste.sousListes ? liste.groupe + " · " : "") + liste.titre : "Aucune liste";
  $("liste-nombre").textContent = pluriel(cartes.length, "mot");
  $("liste-maitrise").textContent = pourcent + " %";
  $("liste-barre").style.width = pourcent + "%";

  // Réglages
  document.querySelectorAll("[data-sens]").forEach((b) => b.classList.toggle("choisi", b.dataset.sens === sauvegarde.sens));
  document.querySelectorAll("[data-nombre]").forEach((b) => b.classList.toggle("choisi", Number(b.dataset.nombre) === Number(sauvegarde.nombre)));

  // Les cartes des modes
  const grille = $("grille-modes");
  grille.innerHTML = "";
  Object.entries(MODES).forEach(([id, mode]) => {
    const carte = el("button", "carte-mode");
    carte.append(el("span", "mode-icone", mode.icone), el("span", "mode-nom", mode.nom), el("span", "mode-desc", mode.description));
    const records = (liste && sauvegarde.records[liste.id]) || {};
    const record = mode.cleRecord ? records[mode.cleRecord(Number(sauvegarde.nombre) || 0, cartes)] : undefined;
    if (cartes.length < mode.minimum) {
      carte.disabled = true;
      carte.append(el("span", "mode-record", "Il faut " + pluriel(mode.minimum, "mot")));
    } else if (record !== undefined && mode.texteRecord) {
      carte.append(el("span", "mode-record", "🏆 " + mode.texteRecord(record)));
    }
    carte.addEventListener("click", () => lancerMode(id, { listeId: liste.id }));
    grille.append(carte);
  });

  // Mots à revoir
  const nbListe = cartesARevoir([liste].filter(Boolean)).length;
  const nbTout = cartesARevoir(toutesLesListes).length;
  $("compteur-revoir").textContent = nbTout;
  $("compteur-revoir").classList.toggle("zero", nbTout === 0);
  $("revoir-sous-titre").textContent = nbTout === 0
    ? "Rien à revoir pour l'instant 🎉"
    : pluriel(nbListe, "mot") + " dans cette liste · " + pluriel(nbTout, "mot") + " en tout";
}

// =====================================================
//  10. ÉCRANS LISTES ET COLLER UNE LISTE
// =====================================================
// Choisir plusieurs listes : null = mode normal, sinon un Set des ids cochés
let selectionListes = null;

function idsChoisis() {
  const id = sauvegarde.liste || "";
  return id.startsWith("multi:") ? id.slice(6).split(",") : [listeActive() && listeActive().id];
}

function majBarreSelection() {
  const barre = $("barre-selection");
  barre.hidden = !selectionListes;
  $("bouton-plusieurs").textContent = selectionListes ? "✖️ Annuler" : "☑️ Choisir plusieurs listes";
  if (!selectionListes) return;
  const ids = [...selectionListes];
  const cartes = cartesDe(listeMelangee("multi:" + ids.join(",")));
  $("bouton-jouer-selection").disabled = ids.length === 0;
  $("bouton-jouer-selection").textContent = ids.length === 0
    ? "Coche au moins une liste"
    : "✅ Choisir " + pluriel(ids.length, "liste") + " (" + pluriel(cartes.length, "mot") + ")";
}

function validerSelection() {
  const ids = [...selectionListes];
  if (ids.length === 0) return;
  sauvegarde.liste = ids.length === 1 ? ids[0] : "multi:" + ids.join(",");
  selectionListes = null;
  sauver();
  sons.clic();
  allerAuMenu();
}

function basculerPlusieurs() {
  // On part des listes déjà mélangées, sinon de zéro
  selectionListes = selectionListes ? null : new Set((sauvegarde.liste || "").startsWith("multi:") ? idsChoisis() : []);
  sons.clic();
  afficherListes();
}

function afficherListes() {
  construireListes();
  majBarreSelection();
  const conteneur = $("groupes-listes");
  conteneur.innerHTML = "";
  const groupes = [];
  toutesLesListes.forEach((l) => {
    let g = groupes.find((x) => x.nom === l.groupe);
    if (!g) groupes.push((g = { nom: l.groupe, listes: [] }));
    g.listes.push(l);
  });
  // Mes listes collées en premier
  groupes.sort((a, b) => (b.nom === "Mes listes collées") - (a.nom === "Mes listes collées"));

  groupes.forEach((g) => {
    const bloc = el("div", "groupe");
    bloc.append(el("h3", "titre-section", g.nom));
    const grille = el("div", "grille-listes");
    g.listes.forEach((l) => {
      const cartes = cartesDe(l);
      const coche = selectionListes ? selectionListes.has(l.id) : idsChoisis().includes(l.id);
      const ligne = el("div", "ligne-liste" + (coche ? " active" : ""));
      const bouton = el("button", "choisir-liste");
      if (selectionListes) {
        bouton.setAttribute("aria-pressed", coche ? "true" : "false");
        bouton.append(el("span", "case-liste", coche ? "✅" : "⬜"));
      }
      bouton.append(el("span", "liste-drapeau petit-drapeau", l.drapeau));
      const texte = el("span", "liste-texte");
      texte.append(el("b", "", l.titre));
      const aRevoir = cartesARevoir([l]).length;
      texte.append(el("small", "", pluriel(cartes.length, "mot") + " · " + maitrise(cartes, ficheDe) + " % maîtrisés" + (aRevoir ? " · 🧠 " + aRevoir : "")));
      bouton.append(texte);
      bouton.addEventListener("click", () => {
        if (selectionListes) {
          if (selectionListes.has(l.id)) selectionListes.delete(l.id);
          else selectionListes.add(l.id);
          sons.clic();
          // On garde la position dans la page (sinon on remonte en haut à chaque case)
          const position = $("ecran-listes").scrollTop;
          afficherListes();
          $("ecran-listes").scrollTop = position;
          return;
        }
        sauvegarde.liste = l.id;
        sauver();
        sons.clic();
        allerAuMenu();
      });
      ligne.append(bouton);
      if (l.perso) {
        const modifier = el("button", "bouton-rond", "✏️");
        modifier.setAttribute("aria-label", "Modifier « " + l.titre + " »");
        modifier.addEventListener("click", () => ouvrirImport(l.id));
        ligne.append(modifier);
      }
      grille.append(ligne);
    });
    bloc.append(grille);
    conteneur.append(bloc);
  });
  afficherEcran("ecran-listes");
}

let listeEnModification = null; // id de la liste modifiée, ou null pour une nouvelle

function ouvrirImport(id = null) {
  sons.clic();
  listeEnModification = id;
  const l = id ? sauvegarde.mesListes.find((x) => x.id === id) : null;
  $("titre-import").textContent = l ? "✏️ Modifier la liste" : "➕ Coller une liste";
  $("import-titre").value = l ? l.titre : "";
  $("import-texte").value = l ? l.mots.map(([a, b]) => a + " ; " + b).join("\n") : "";
  $("import-langue").value = l && l.voix ? l.voix + "|" + l.drapeau : "";
  if ($("import-langue").selectedIndex < 0) $("import-langue").value = "";
  $("import-inverser").checked = false;
  $("bouton-import-supprimer").hidden = !l;
  $("import-titre").classList.remove("erreur");
  majApercu();
  afficherEcran("ecran-import");
}

// Ce que le texte collé va donner
function analyserImport() {
  const { parties, ignorees } = lireListe($("import-texte").value);
  const inverser = $("import-inverser").checked;
  parties.forEach((p) => {
    if (inverser) p.mots = p.mots.map(([a, b]) => [b, a]);
  });
  return { parties, ignorees };
}

function majApercu() {
  const { parties, ignorees } = analyserImport();
  const boite = $("import-apercu");
  boite.innerHTML = "";
  const nombre = parties.reduce((s, p) => s + p.mots.length, 0);
  if (!$("import-texte").value.trim()) {
    boite.append(el("p", "apercu-vide", "L'aperçu apparaîtra ici dès que tu colles des mots."));
    return;
  }
  boite.append(el("p", nombre ? "txt-vert" : "txt-rouge", nombre ? "✅ " + pluriel(nombre, "mot") + " reconnu" + (nombre > 1 ? "s" : "") : "❌ Aucun mot reconnu"));
  const titres = parties.filter((p) => p.titre);
  if (!listeEnModification && titres.length >= 2) {
    boite.append(el("p", "", "📚 " + parties.length + " listes seront créées : " + parties.map((p) => p.titre || "(sans titre)").join(", ")));
  }
  if (nombre) {
    const tableau = el("table", "tableau-apercu");
    parties.flatMap((p) => p.mots).slice(0, 6).forEach(([a, b]) => {
      const tr = el("tr");
      tr.append(el("td", "", a), el("td", "fleche", "→"), el("td", "", b));
      tableau.append(tr);
    });
    boite.append(tableau);
    if (nombre > 6) boite.append(el("p", "petit", "… et " + (nombre - 6) + " autre" + (nombre - 6 > 1 ? "s" : "")));
  }
  if (ignorees.length) {
    boite.append(el("p", "txt-rouge petit", "⚠️ " + pluriel(ignorees.length, "ligne") + " ignorée" + (ignorees.length > 1 ? "s" : "") + " (pas de « ; » ni de tabulation) : « " + ignorees.slice(0, 3).join(" », « ") + (ignorees.length > 3 ? " »…" : " »")));
  }
}

function enregistrerImport() {
  const { parties } = analyserImport();
  const nombre = parties.reduce((s, p) => s + p.mots.length, 0);
  if (!nombre) {
    secouer($("import-texte"));
    sons.rate();
    toast("🙈", "Aucun mot reconnu", "Une ligne = mot ; traduction");
    return;
  }
  const titreSaisi = $("import-titre").value.trim();
  const [voix, drapeau] = ($("import-langue").value || "|").split("|");
  const base = { voix: voix || "", drapeau: drapeau || "📝" };

  let nouvelles = [];
  if (listeEnModification) {
    // Modification : tous les mots vont dans la même liste
    const l = sauvegarde.mesListes.find((x) => x.id === listeEnModification);
    Object.assign(l, base, { titre: titreSaisi || l.titre, mots: parties.flatMap((p) => p.mots) });
    nouvelles = [l];
  } else {
    const avecTitres = parties.filter((p) => p.titre).length >= 2;
    const morceaux = avecTitres ? parties : [{ titre: "", mots: parties.flatMap((p) => p.mots) }];
    morceaux.forEach((p, i) => {
      let titre = titreSaisi || (parties.length === 1 && parties[0].titre) || "Ma liste du " + new Date().toLocaleDateString("fr-FR");
      if (avecTitres) titre = titreSaisi ? titreSaisi + " · " + (p.titre || i + 1) : p.titre || "Partie " + (i + 1);
      const l = { ...base, id: "perso:" + Date.now().toString(36) + "-" + i, titre, mots: p.mots };
      sauvegarde.mesListes.push(l);
      nouvelles.push(l);
    });
  }
  sauvegarde.liste = nouvelles[0].id;
  sauver();
  construireListes();
  sons.fin();
  toast("💾", nouvelles.length > 1 ? pluriel(nouvelles.length, "liste") + " enregistrées" : "Liste enregistrée", pluriel(nombre, "mot"));
  allerAuMenu();
}

function supprimerListe() {
  const l = sauvegarde.mesListes.find((x) => x.id === listeEnModification);
  if (!l) return;
  if (!confirm("Supprimer la liste « " + l.titre + " » ? Sa progression sera aussi effacée.")) return;
  sauvegarde.mesListes = sauvegarde.mesListes.filter((x) => x !== l);
  // On efface aussi ses fiches et ses records
  Object.keys(sauvegarde.fiches).forEach((cle) => {
    if (cle.startsWith(l.id + "¦")) delete sauvegarde.fiches[cle];
  });
  delete sauvegarde.records[l.id];
  if (sauvegarde.liste === l.id) sauvegarde.liste = "";
  sauver();
  construireListes();
  toast("🗑️", "Liste supprimée", l.titre);
  afficherListes();
}

// =====================================================
//  11. ÉCRANS MOTS À REVOIR ET PROFIL
// =====================================================
function listesPourRevoir() {
  return sauvegarde.portee === "toutes" ? toutesLesListes : [listeActive()].filter(Boolean);
}

function afficherRevoir() {
  construireListes();
  const listes = listesPourRevoir();
  const cartes = cartesARevoir(listes);
  document.querySelectorAll("[data-portee]").forEach((b) => b.classList.toggle("choisi", b.dataset.portee === sauvegarde.portee));

  $("revoir-resume").textContent = cartes.length
    ? pluriel(cartes.length, "mot") + " à revoir" + (sauvegarde.portee === "toutes" ? " dans toutes tes listes" : " dans « " + listeActive().titre + " »")
    : "🎉 Rien à revoir ici pour l'instant ! Joue pour découvrir de nouveaux mots.";

  // Boutons des modes
  const modes = $("revoir-modes");
  modes.innerHTML = "";
  if (cartes.length) {
    const reserve = listes.flatMap(cartesDe);
    Object.entries(MODES).forEach(([id, mode]) => {
      const bouton = el("button", "btn " + (id === "cartes" ? "" : "secondaire") + " bouton-mode-revoir", mode.icone + " " + mode.nom);
      // Le QCM a besoin de 4 réponses différentes : on complète avec les autres mots des listes
      const possible = (id === "qcm" ? reserve.length : cartes.length) >= mode.minimum;
      bouton.disabled = !possible;
      if (!possible) bouton.title = "Il faut au moins " + pluriel(mode.minimum, "mot");
      bouton.addEventListener("click", () => lancerMode(id, { cartes, reserve }));
      modes.append(bouton);
    });
  }

  const liste = $("revoir-liste");
  liste.innerHTML = "";
  cartes.forEach((c) => liste.append(ligneMot(c, { liste: sauvegarde.portee === "toutes" })));
  afficherEcran("ecran-revoir");
}

function afficherProfil() {
  sons.clic();
  $("champ-prenom").value = sauvegarde.prenom;
  majProfil();
  afficherEcran("ecran-profil");
}

function majProfil() {
  const infos = infosNiveau(sauvegarde.xp);
  $("profil-avatar").textContent = sauvegarde.avatar;
  $("profil-niveau").textContent = "Niveau " + infos.niveau;
  $("profil-xp").textContent = infos.reste + " / " + infos.besoin + " XP";
  $("profil-xp-remplie").style.width = (infos.reste / infos.besoin) * 100 + "%";
  $("profil-barre").setAttribute("aria-valuenow", Math.round((infos.reste / infos.besoin) * 100));
  const vus = Object.keys(sauvegarde.fiches).length;
  const sus = Object.values(sauvegarde.fiches).filter((f) => f.b >= 3).length;
  $("profil-stats").textContent = pluriel(sauvegarde.parties, "partie") + " · " + pluriel(vus, "mot") + " déjà vu" + (vus > 1 ? "s" : "") + " · " + sus + " maîtrisé" + (sus > 1 ? "s" : "") + " · 🔥 " + pluriel(serieActuelle(), "jour");

  const grilleAvatars = $("grille-avatars");
  grilleAvatars.innerHTML = "";
  AVATARS.forEach((a) => {
    const debloque = infos.niveau >= a.niveau;
    const bouton = el("button", "choix" + (a.emoji === sauvegarde.avatar ? " choisi" : ""));
    bouton.textContent = debloque ? a.emoji : "🔒";
    if (!debloque) bouton.append(el("small", "", "Niv. " + a.niveau));
    bouton.disabled = !debloque;
    bouton.setAttribute("aria-label", debloque ? "Avatar " + a.emoji : "Bloqué jusqu'au niveau " + a.niveau);
    bouton.addEventListener("click", () => {
      sauvegarde.avatar = a.emoji;
      sauver();
      sons.clic();
      majProfil();
    });
    grilleAvatars.append(bouton);
  });

  const grilleThemes = $("grille-themes");
  grilleThemes.innerHTML = "";
  THEMES.forEach((t) => {
    const debloque = infos.niveau >= t.niveau;
    const bouton = el("button", "choix theme" + (t.id === sauvegarde.theme ? " choisi" : ""));
    bouton.style.background = "linear-gradient(135deg, " + t.couleurs[0] + ", " + t.couleurs[1] + ")";
    bouton.textContent = debloque ? t.nom : "🔒 " + t.nom;
    if (!debloque) bouton.append(el("small", "", "Niveau " + t.niveau));
    bouton.disabled = !debloque;
    bouton.addEventListener("click", () => {
      sauvegarde.theme = t.id;
      sauver();
      appliquerTheme();
      sons.clic();
      majProfil();
    });
    grilleThemes.append(bouton);
  });
}

function fermerProfil() {
  sauvegarde.prenom = $("champ-prenom").value.trim().slice(0, 16);
  sauver();
  sons.clic();
  allerAuMenu();
}

// =====================================================
//  12. CLAVIER, DÉMARRAGE, PWA
// =====================================================
document.addEventListener("keydown", (evenement) => {
  if (evenement.key === "Escape") {
    if (enPartie()) quitterJeu();
    else if (ecranActuel === "ecran-profil") fermerProfil();
    else if (ecranActuel === "ecran-import") afficherListes();
    else if (ecranActuel !== "ecran-titre") allerAuMenu();
    return;
  }
  if (enPartie() && jeuEnCours && jeuEnCours.touche) jeuEnCours.touche(evenement);
});

function brancherBoutons() {
  $("bouton-son").addEventListener("click", () => {
    sauvegarde.son = !sauvegarde.son;
    sauver();
    majBoutonSon();
    sons.clic();
  });
  $("puce-profil").addEventListener("click", afficherProfil);
  $("bouton-profil-ok").addEventListener("click", fermerProfil);
  $("champ-prenom").addEventListener("keydown", (e) => {
    if (e.key === "Enter") fermerProfil();
  });
  $("carte-liste").addEventListener("click", () => {
    sons.clic();
    afficherListes();
  });
  $("carte-revoir").addEventListener("click", () => {
    sons.clic();
    afficherRevoir();
  });
  $("bouton-coller").addEventListener("click", () => ouvrirImport());
  $("bouton-coller-2").addEventListener("click", () => ouvrirImport());
  $("bouton-plusieurs").addEventListener("click", basculerPlusieurs);
  $("bouton-jouer-selection").addEventListener("click", validerSelection);
  $("bouton-aide").addEventListener("click", () => {
    sons.clic();
    afficherEcran("ecran-aide");
  });
  document.querySelectorAll("[data-retour]").forEach((b) => b.addEventListener("click", () => {
    sons.clic();
    if (b.dataset.retour === "ecran-listes") afficherListes();
    else if (b.closest("#ecran-profil")) fermerProfil();
    else allerAuMenu();
  }));
  document.querySelectorAll("[data-sens]").forEach((b) => b.addEventListener("click", () => {
    sauvegarde.sens = b.dataset.sens;
    sauver();
    sons.clic();
    majEcranTitre();
  }));
  document.querySelectorAll("[data-nombre]").forEach((b) => b.addEventListener("click", () => {
    sauvegarde.nombre = Number(b.dataset.nombre);
    sauver();
    sons.clic();
    majEcranTitre();
  }));
  document.querySelectorAll("[data-portee]").forEach((b) => b.addEventListener("click", () => {
    sauvegarde.portee = b.dataset.portee;
    sauver();
    sons.clic();
    afficherRevoir();
  }));
  $("logo").addEventListener("click", () => {
    relancerAnimation($("logo"), "zap");
    flash();
    if (!calme) creerEclair();
  });

  // Écran "Coller une liste"
  ["input", "change"].forEach((type) => {
    $("import-texte").addEventListener(type, majApercu);
    $("import-inverser").addEventListener(type, majApercu);
  });
  // Dans la zone de texte, la touche Tab écrit une tabulation (comme dans Excel)
  $("import-texte").addEventListener("keydown", (e) => {
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      const zone = e.target;
      zone.setRangeText("\t", zone.selectionStart, zone.selectionEnd, "end");
      majApercu();
    }
  });
  $("bouton-import-ok").addEventListener("click", enregistrerImport);
  $("bouton-import-supprimer").addEventListener("click", supprimerListe);

  // Partie
  $("bouton-quitter-jeu").addEventListener("click", quitterJeu);
  $("bouton-rejouer").addEventListener("click", () => lancerMode(partie.mode, partie.source));
  $("bouton-rejouer-rates").addEventListener("click", () => {
    const rates = [...partie.rates];
    // Trop peu de mots ratés pour ce mode (ex. Match avec 1 seul mot) : on passe aux cartes
    const mode = partie.mode === "qcm" || rates.length >= MODES[partie.mode].minimum ? partie.mode : "cartes";
    lancerMode(mode, { cartes: rates, reserve: partie.reserve });
  });
  $("bouton-menu").addEventListener("click", () => {
    sons.clic();
    allerAuMenu();
  });
}

// --- Installation (PWA) ---
let invitationInstall = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  invitationInstall = e;
  $("bouton-installer").hidden = false;
});
$("bouton-installer").addEventListener("click", () => {
  if (!invitationInstall) return;
  invitationInstall.prompt();
  invitationInstall = null;
  $("bouton-installer").hidden = true;
});

// --- Démarrage (quand tous les fichiers sont chargés, modes.js compris) ---
document.addEventListener("DOMContentLoaded", () => {
  construireListes();
  appliquerTheme();
  majBoutonSon();
  brancherBoutons();
  majEcranTitre();
  requestAnimationFrame(boucleFond);
  setTimeout(() => {
    $("chargement").classList.add("cache");
    document.body.classList.add("pret");
  }, 350);

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
});
