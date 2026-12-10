// =====================================================
//  Voc Éclair ⚡ — LES LISTES DE MOTS
//
//  ✏️ C'est ici que tu ajoutes ou modifies tes listes !
//
//  Chaque liste ressemble à ça :
//
//    {
//      titre: "Anglais · La maison",   ← le nom affiché
//      drapeau: "🇬🇧",                  ← un emoji (facultatif)
//      voix: "en-GB",                   ← la langue pour lire les mots à voix haute
//                                          (en-GB, de-DE, es-ES, it-IT…) (facultatif)
//      mots: `
//        the house ; la maison
//        the door ; la porte
//      `,
//    },
//
//  Règles pour les mots :
//   - une ligne = un mot : le mot à apprendre, puis " ; ", puis la traduction
//   - plusieurs traductions acceptées ? sépare-les par une virgule : "beau, joli"
//   - un bout facultatif ? mets-le entre parenthèses : "le (petit) pois"
//   - les pluriels allemands après une virgule ("-n", "¨e") ne sont pas demandés
//   - une ligne qui commence par # coupe la liste en plusieurs listes
//     (le titre après # devient le nom de la petite liste)
//
//  ⚠️ N'oublie pas la virgule après chaque liste, et les ` autour des mots.
//  Astuce : tu peux aussi coller une liste directement dans le jeu
//  (bouton « ➕ Coller une liste ») : elle est gardée dans le navigateur.
// =====================================================

const LISTES = [
  {
    titre: "Légumes et poisson",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      der Fisch, -e ; le poisson
      das Gemüse ; les légumes
      die Bohne, -n ; le haricot
      die Erbse, -n ; le (petit) pois
      die Karotte, -n ; la carotte
      die Kartoffel, -n ; la pomme de terre
      der Reis ; le riz
      die Tomate, -n ; la tomate
      die Zwiebel, -n ; l'oignon
      der Salat, -e ; la salade
      die Gurke, -n ; le concombre
    `,
  },
  {
    titre: "Fruits",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      das Obst ; les fruits
      die Frucht, ¨e ; le fruit
      reif ; mûr
      der Apfel, ¨ ; la pomme
      die Birne, -n ; la poire
      die Kirsche, -n ; la cerise
      die Pflaume, -n ; la prune
      der Pfirsich, -e ; la pêche
      die Aprikose, -n ; l'abricot
      die Erdbeere, -n ; la fraise
      die Nuss, ¨e ; la noix
      die Orange, -n ; l'orange
      die Zitrone, -n ; le citron
    `,
  },
  {
    titre: "Desserts et sucreries",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      der Nachtisch ; le dessert
      das Dessert, -s ; le dessert
      das Eis ; la glace
      das/der Bonbon, -s ; le bonbon
      die Schokolade ; le chocolat
    `,
  },
  {
    titre: "Boissons",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      der Durst ; la soif
      durstig ; qui a soif, assoiffé
      trinken ; boire
      das Getränk, -e ; la boisson
      das Mineralwasser ; l'eau minérale
      die Kohlensäure ; le gaz carbonique
      die/das Cola ; le coca
      der Saft, ¨e ; le jus
      die Limonade, -n ; la limonade
      die Milch ; le lait
      der Kaffee ; le café
      der Tee ; le thé
      das Bier ; la bière
      der Wein, -e ; le vin
      nüchtern ; sobre
      der Alkohol ; l'alcool
      betrunken ; ivre
      Prost! ; À votre santé !
      Gesundheit! ; À vos souhaits !
    `,
  },
  {
    titre: "Goût",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      probieren ; goûter
      der Geschmack ; le goût
      schmecken ; avoir un goût
      ausgezeichnet ; excellent
      fein ; fin
      das Gewürz, -e ; l'épice
      das Salz ; le sel
      salzig ; salé
      der Zucker ; le sucre
      süß ; sucré
      der Essig ; le vinaigre
      sauer ; aigre, acide
      bitter ; amer
      der Senf ; la moutarde
      der Pfeffer ; le poivre
    `,
  },
  {
    titre: "Cuisine",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      die Küche, -n ; la cuisine
      der Herd, -e ; la cuisinière
      der Topf, ¨e ; la casserole
      kochen ; faire bouillir, faire la cuisine
      die Bratpfanne, -n ; la poêle
      braten ; rôtir
      grillen ; faire griller
      roh ; cru
      gar ; cuit
      weich ; tendre, à la coque
      warm ; chaud
      heiß ; très chaud
      der Kühlschrank, ¨e ; le frigidaire
      die Dose, -n ; la boîte de conserve
      haltbar (sein) ; à consommer
      das Kochbuch, ¨er ; le livre de cuisine
      das Rezept, -e ; la recette
    `,
  },
  {
    titre: "Vaisselle",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      das Tuch, ¨er ; la nappe
      das Geschirr ; la vaisselle
      der Teller, - ; l'assiette
      das Besteck, -e ; le couvert
      das Messer, - ; le couteau
      scharf ; tranchant
      (sich) schneiden ; (se) couper
      die Gabel, -n ; la fourchette
      der Löffel, - ; la cuiller
      die Flasche, -n ; la bouteille
      voll ; plein
      leer ; vide
      die Tasse, -n ; la tasse
      das Glas, ¨er ; le verre
      die Schüssel, -n ; le plat
      abwaschen ; faire la vaisselle
      spülen ; rincer
      abtrocknen ; sécher
    `,
  },
  {
    titre: "Restaurant",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      das Restaurant, -s ; le restaurant
      das Café, -s ; le salon de thé
      die Kneipe, -n ; le bistro
      die Bar, -s ; le bar
      der Biergarten, ¨ ; la brasserie (en plein air)
      die Kantine, -n ; la cantine
      der Wirt, -e ; le patron
      der Kellner, - ; le serveur
      die Kellnerin, -nen ; la serveuse
      der Gast, ¨e ; le client
      bedienen ; servir
      die Speisekarte, -n ; la carte
      bestellen ; commander
      zahlen ; payer
      das Trinkgeld, -er ; le pourboire
    `,
  },
  {
    titre: "Fumer",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      der Raucher, - ; le fumeur
      die Zigarette, -n ; la cigarette
      die Zigarre, -n ; le cigare
      die Pfeife, -n ; la pipe
      der Tabak ; le tabac
      das Streichholz, ¨er ; l'allumette
      das Feuerzeug, -e ; le briquet
      anzünden ; allumer
      rauchen ; fumer
      der Aschenbecher, - ; le cendrier
      der Nichtraucher, - ; le non-fumeur
      die Droge, -n ; la drogue
    `,
  },
  {
    titre: "Quantité",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      die Menge, -n ; la quantité
      die Masse, -n ; la masse
      die Portion, -en ; la portion
      der Teil, -e ; la partie
      das Stück, -e ; le morceau
      bestehen ; se composer
      wie viel ; combien
      so viel ; tant
      nichts ; rien
      bisschen ; un peu
      wenig ; peu, moins, au moins
      wenigstens ; au moins
      gering ; minime
      sammeln ; collectionner
      hinzufügen ; ajouter
      abnehmen ; diminuer
      mehr ; plus, davantage
      (sich) erhöhen ; augmenter
      genug ; assez
      durchschnittlich ; en moyenne, moyen
      außerdem ; en plus
      viel (mehr, am meisten) ; beaucoup
      zahlreich ; nombreux
      zu viel ; trop
      vollständig ; complet
      gesamt ; total
      insgesamt ; au total
      das Maximum ; le maximum
      fehlen ; manquer
      knapp ; limité
      zu wenig ; pas assez
      mindestens ; au moins
      höchstens ; au maximum
      der Rest, -e ; le reste
    `,
  },
  {
    titre: "Nombres",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      die Zahl, -en ; le nombre
      die Nummer, -n ; le numéro
      einige ; quelques
      einzig ; le seul
      ein ; un, une
      beide ; les deux
      das Paar, -e ; la paire, le couple
      paar ; quelques
      doppelt ; (en) double, deux fois plus
      die Hälfte, -n ; la moitié
      halb ; demi, à moitié
      das Drittel, - ; le tiers
      das Viertel, - ; le quart
      zählen ; compter
    `,
  },
  {
    titre: "Chiffres",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      null ; zéro
      eins ; un
      zwei ; deux
      drei ; trois
      vier ; quatre
      fünf ; cinq
      sechs ; six
      sieben ; sept
      acht ; huit
      neun ; neuf
      zehn ; dix
      elf ; onze
      zwölf ; douze
      dreizehn ; treize
      vierzehn ; quatorze
      zwanzig ; vingt
      einundzwanzig ; vingt et un
      zweiundzwanzig ; vingt-deux
      dreißig ; trente
      vierzig ; quarante
      fünfzig ; cinquante
      sechzig ; soixante
      siebzig ; soixante-dix
      achtzig ; quatre-vingts
      neunzig ; quatre-vingt-dix
      (ein)hundert ; cent
      zweihundert ; deux cents
      zweihundertzehn ; deux cent dix
      (ein)tausend ; mille
      zweitausend ; deux mille
      eine Million, -en ; un million
      zwei Millionen ; deux millions
      eine Milliarde, -n ; un milliard
      zwei Milliarden ; deux milliards
    `,
  },
  {
    titre: "Ordre et calcul",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      die Reihenfolge, -n ; l'ordre
      erste ; premier
      zweite ; deuxième
      andere ; autre
      dritte ; troisième
      nächste ; prochain
      letzte ; dernier
      rechnen ; calculer
      ausrechnen ; calculer
      betragen ; s'élever (à)
      addieren ; additionner
      die Summe, -n ; la somme
      abziehen ; soustraire
      mal ; fois
      das Mal, -e ; la fois
      multiplizieren ; multiplier
      teilen ; diviser
      die Mathematik ; les mathématiques
    `,
  },
  {
    titre: "Mesures",
    drapeau: "🇩🇪",
    voix: "de-DE",
    mots: `
      messen ; mesurer
      das Maß, -e ; la mesure, l'unité
      genau ; exact, exactement
      exakt ; exact
      fast ; presque
      ungefähr ; à peu près
      etwa ; à peu près
    `,
  },
];

// -----------------------------------------------------
//  La liste « Tout » : tous les mots des listes ci-dessus.
//  Elle est fabriquée automatiquement (pas besoin d'y recopier les mots)
//  et placée en premier, pour qu'elle s'ouvre au démarrage.
// -----------------------------------------------------
LISTES.unshift({
  titre: "Tout",
  drapeau: "🇩🇪",
  voix: "de-DE",
  mots: LISTES.map((liste) => liste.mots).join("\n"),
});

// -----------------------------------------------------
//  La rubrique « Verbes » (ajoutée après « Tout », pour ne pas
//  mettre deux fois les mêmes mots dans « Tout »).
//  Les # la coupent en petites listes, rangées ensemble.
//  Pour chaque verbe, 3 cartes : le sens, la forme avec « du »,
//  la forme avec « er » (comme dans « Verbes irréguliers à apprendre »).
// -----------------------------------------------------
LISTES.push({
  titre: "Verbes",
  drapeau: "🇩🇪",
  voix: "de-DE",
  mots: `
    # Irréguliers 1 (sein → sprechen)
    sein ; être
    sein (du) ; du bist
    sein (er) ; er ist
    haben ; avoir
    haben (du) ; du hast
    haben (er) ; er hat
    werden ; devenir
    werden (du) ; du wirst
    werden (er) ; er wird
    können ; pouvoir (capacité)
    können (du) ; du kannst
    können (er) ; er kann
    müssen ; devoir (obligation)
    müssen (du) ; du musst
    müssen (er) ; er muss
    dürfen ; avoir le droit
    dürfen (du) ; du darfst
    dürfen (er) ; er darf
    wollen ; vouloir
    wollen (du) ; du willst
    wollen (er) ; er will
    sollen ; devoir (conseil)
    sollen (du) ; du sollst
    sollen (er) ; er soll
    mögen ; aimer
    mögen (du) ; du magst
    mögen (er) ; er mag
    wissen ; savoir
    wissen (du) ; du weißt
    wissen (er) ; er weiß
    gehen ; aller
    gehen (du) ; du gehst
    gehen (er) ; er geht
    stehen ; être debout, se tenir debout
    stehen (du) ; du stehst
    stehen (er) ; er steht
    sehen ; voir
    sehen (du) ; du siehst
    sehen (er) ; er sieht
    lesen ; lire
    lesen (du) ; du liest
    lesen (er) ; er liest
    essen ; manger
    essen (du) ; du isst
    essen (er) ; er isst
    geben ; donner
    geben (du) ; du gibst
    geben (er) ; er gibt
    nehmen ; prendre
    nehmen (du) ; du nimmst
    nehmen (er) ; er nimmt
    sprechen ; parler
    sprechen (du) ; du sprichst
    sprechen (er) ; er spricht

    # Irréguliers 2 (treffen → finden)
    treffen ; rencontrer
    treffen (du) ; du triffst
    treffen (er) ; er trifft
    laufen ; courir, marcher
    laufen (du) ; du läufst
    laufen (er) ; er läuft
    schlafen ; dormir
    schlafen (du) ; du schläfst
    schlafen (er) ; er schläft
    fahren ; rouler, conduire
    fahren (du) ; du fährst
    fahren (er) ; er fährt
    tragen ; porter
    tragen (du) ; du trägst
    tragen (er) ; er trägt
    schlagen ; frapper
    schlagen (du) ; du schlägst
    schlagen (er) ; er schlägt
    rufen ; appeler
    rufen (du) ; du rufst
    rufen (er) ; er ruft
    fallen ; tomber
    fallen (du) ; du fällst
    fallen (er) ; er fällt
    halten ; tenir, arrêter
    halten (du) ; du hältst
    halten (er) ; er hält
    lassen ; laisser
    lassen (du) ; du lässt
    lassen (er) ; er lässt
    waschen ; laver
    waschen (du) ; du wäschst
    waschen (er) ; er wäscht
    helfen ; aider
    helfen (du) ; du hilfst
    helfen (er) ; er hilft
    vergessen ; oublier
    vergessen (du) ; du vergisst
    vergessen (er) ; er vergisst
    gewinnen ; gagner
    gewinnen (du) ; du gewinnst
    gewinnen (er) ; er gewinnt
    beginnen ; commencer
    beginnen (du) ; du beginnst
    beginnen (er) ; er beginnt
    finden ; trouver
    finden (du) ; du findest
    finden (er) ; er findet

    # Irréguliers 3 (sitzen → bleiben)
    sitzen ; être assis
    sitzen (du) ; du sitzt
    sitzen (er) ; er sitzt
    liegen ; être couché
    liegen (du) ; du liegst
    liegen (er) ; er liegt
    ziehen ; tirer, déménager
    ziehen (du) ; du ziehst
    ziehen (er) ; er zieht
    bitten ; demander, prier
    bitten (du) ; du bittest
    bitten (er) ; er bittet
    empfehlen ; recommander
    empfehlen (du) ; du empfiehlst
    empfehlen (er) ; er empfiehlt
    schreiben ; écrire
    schreiben (du) ; du schreibst
    schreiben (er) ; er schreibt
    reiten ; monter à cheval
    reiten (du) ; du reitest
    reiten (er) ; er reitet
    singen ; chanter
    singen (du) ; du singst
    singen (er) ; er singt
    trinken ; boire
    trinken (du) ; du trinkst
    trinken (er) ; er trinkt
    schwimmen ; nager
    schwimmen (du) ; du schwimmst
    schwimmen (er) ; er schwimmt
    fliegen ; voler (avion)
    fliegen (du) ; du fliegst
    fliegen (er) ; er fliegt
    bringen ; apporter
    bringen (du) ; du bringst
    bringen (er) ; er bringt
    denken ; penser
    denken (du) ; du denkst
    denken (er) ; er denkt
    bleiben ; rester
    bleiben (du) ; du bleibst
    bleiben (er) ; er bleibt

    # Mon voc 1 (trinken → rauchen)
    trinken ; boire
    trinken (du) ; du trinkst
    trinken (er) ; er trinkt
    probieren ; goûter
    probieren (du) ; du probierst
    probieren (er) ; er probiert
    schmecken ; avoir un goût
    schmecken (du) ; du schmeckst
    schmecken (er) ; er schmeckt
    kochen ; faire bouillir, faire la cuisine
    kochen (du) ; du kochst
    kochen (er) ; er kocht
    braten ; rôtir
    braten (du) ; du brätst
    braten (er) ; er brät
    grillen ; faire griller
    grillen (du) ; du grillst
    grillen (er) ; er grillt
    (sich) schneiden ; (se) couper
    (sich) schneiden (du) ; du schneidest
    (sich) schneiden (er) ; er schneidet
    abwaschen ; faire la vaisselle
    abwaschen (du) ; du wäschst ab
    abwaschen (er) ; er wäscht ab
    spülen ; rincer
    spülen (du) ; du spülst
    spülen (er) ; er spült
    abtrocknen ; sécher
    abtrocknen (du) ; du trocknest ab
    abtrocknen (er) ; er trocknet ab
    bedienen ; servir
    bedienen (du) ; du bedienst
    bedienen (er) ; er bedient
    bestellen ; commander
    bestellen (du) ; du bestellst
    bestellen (er) ; er bestellt
    zahlen ; payer
    zahlen (du) ; du zahlst
    zahlen (er) ; er zahlt
    anzünden ; allumer
    anzünden (du) ; du zündest an
    anzünden (er) ; er zündet an
    rauchen ; fumer
    rauchen (du) ; du rauchst
    rauchen (er) ; er raucht

    # Mon voc 2 (bestehen → messen)
    bestehen ; se composer
    bestehen (du) ; du bestehst
    bestehen (er) ; er besteht
    sammeln ; collectionner
    sammeln (du) ; du sammelst
    sammeln (er) ; er sammelt
    hinzufügen ; ajouter
    hinzufügen (du) ; du fügst hinzu
    hinzufügen (er) ; er fügt hinzu
    abnehmen ; diminuer
    abnehmen (du) ; du nimmst ab
    abnehmen (er) ; er nimmt ab
    (sich) erhöhen ; augmenter
    (sich) erhöhen (du) ; du erhöhst
    (sich) erhöhen (er) ; er erhöht
    fehlen ; manquer
    fehlen (du) ; du fehlst
    fehlen (er) ; er fehlt
    zählen ; compter
    zählen (du) ; du zählst
    zählen (er) ; er zählt
    rechnen ; calculer
    rechnen (du) ; du rechnest
    rechnen (er) ; er rechnet
    ausrechnen ; calculer
    ausrechnen (du) ; du rechnest aus
    ausrechnen (er) ; er rechnet aus
    betragen ; s'élever (à)
    betragen (du) ; du beträgst
    betragen (er) ; er beträgt
    addieren ; additionner
    addieren (du) ; du addierst
    addieren (er) ; er addiert
    abziehen ; soustraire
    abziehen (du) ; du ziehst ab
    abziehen (er) ; er zieht ab
    multiplizieren ; multiplier
    multiplizieren (du) ; du multiplizierst
    multiplizieren (er) ; er multipliziert
    teilen ; diviser
    teilen (du) ; du teilst
    teilen (er) ; er teilt
    messen ; mesurer
    messen (du) ; du misst
    messen (er) ; er misst
  `,
});
