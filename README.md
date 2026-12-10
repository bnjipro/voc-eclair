# Voc Éclair ⚡

Un jeu pour réviser son vocabulaire, sur ordinateur et téléphone (sans installation, sans framework).

**Jouer :** https://bnjipro.github.io/voc-eclair/

## Les 4 modes
- 🃏 **Cartes** : retourne la carte, puis dis si tu savais.
- ⏱️ **QCM chrono** : 60 secondes, 4 réponses, le plus de bonnes réponses possible.
- ✍️ **Écrire** : tape la traduction (accents, majuscules et petites fautes pardonnés).
- 🔗 **Match** : relie les paires le plus vite possible.

Les mots ratés reviennent plus souvent (répétition espacée), et l'écran **Mots à revoir** les rassemble.

## Ajouter des mots
- Dans le fichier **`listes.js`** : une ligne par mot, `mot ; traduction`.
- Ou dans le jeu : **➕ Coller une liste** (copier deux colonnes depuis Excel, ou des lignes `mot ; traduction`).
  Ces listes sont gardées dans le navigateur.

## Les fichiers
| Fichier | Rôle |
|---|---|
| `listes.js` | les listes de mots ✏️ |
| `vocab.js` | lire une liste, vérifier une réponse, répétition espacée |
| `script.js` | le cœur du jeu : écrans, sons, XP, sauvegarde |
| `modes.js` | les 4 modes de jeu |
| `style.css` | l'apparence |
| `sw.js` | pour jouer hors ligne (change `VERSION` si tu ajoutes un fichier) |
