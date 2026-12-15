# Principes de Verso

Verso aide à retenir des poèmes par rappel actif. Privilégier la lecture, le rythme et la concentration. Écrire en français, tutoyer et donner des retours précis et bienveillants. Éviter les récompenses artificielles.

## Développement

- Conserver une application statique, sans compilation, compatible avec GitHub Pages sous un sous-chemin. Utiliser des URL relatives et des ressources locales. Aucun service payant ni secret côté client.
- Concevoir d’abord pour le téléphone. Tester dès 320 px puis sur ordinateur. Préserver les strophes et distinguer les retours automatiques des débuts de vers. Utiliser une serif pour la poésie, une sans-serif pour les commandes, un fond écru et un vert profond.
- Utiliser des éléments HTML natifs, des libellés accessibles, des cibles tactiles de 44 px et un parcours clavier. Échapper tout texte inséré dans le HTML et limiter les sources à HTTP et HTTPS.
- Garder le rendu et les interactions dans `js/app.js`, le chargement dans `js/poems.js` et les textes dans `data/`, la persistance dans `js/storage.js` et le calcul pur des échéances dans `js/scheduler.js`. Ne pas coupler la notation à un fournisseur de synchronisation.
- Ne jamais réattribuer un identifiant ni changer l’ordre des vers sans migration. Versionner le format, préserver les anciennes données et tester la migration sur une copie. Ne jamais écraser silencieusement une sauvegarde invalide.
- À chaque publication modifiant les ressources, incrémenter la version du cache dans `sw.js` et actualiser la liste des fichiers. Le cache ne contient aucune progression.
- Suivre le README pour vérifier le parcours et le fonctionnement hors ligne. Tester dans un profil vierge, jamais avec la bibliothèque personnelle. Documenter les limites et mettre à jour la feuille de route.

## Anthologie

- Conserver les trois textes de `data/initial.json` à l’identique dans `data/poems.json` avec leurs identifiants historiques. Le validateur compare les deux fichiers. Les identifiants sont immuables, y compris si le titre change. Réserver le préfixe `custom-` aux textes privés.
- Privilégier la variété des voix, des formes et des périodes. Ne pas ajouter de textes pour atteindre un quota. Lire [les critères éditoriaux](SOURCES.md) avant tout ajout. Conserver la transcription, sa provenance, son édition et la justification des droits en France. Écarter les lectures douteuses. Ne jamais compléter des vers de mémoire.
- Référencer uniquement les identifiants dans `data/collections.json`. Exécuter `python3 scripts/validate.py --update`, vérifier les différences, puis lancer la validation et les deux parcours du README. Adapter le contrôle de transcription si une nouvelle édition est utilisée.
- La consultation et les favoris ne modifient jamais la progression. Ne pas remplacer un texte du répertoire lors d’une mise à jour du catalogue. Ne pas mettre les données personnelles dans le cache PWA.

- Dans `data/authors.json`, distinguer les identifiants de textes disponibles (`selection`) des simples indications bibliographiques (`references`). Ne jamais inclure les références seules dans les exercices ou dans le décompte des poèmes. Vérifier la concordance des dates et du mouvement avec les textes sélectionnés.

## Parcours guidé

- Garder le choix des exercices, les seuils et la reprise dans `js/learning.js`, la comparaison dans `js/correction.js`, les dates dans `js/scheduler.js` et les interactions dans `js/app.js`. Vérifier les nouvelles données à l’import dans `js/storage.js`.
- Une déclaration de niveau, une remise en ordre ou un indice ne valide jamais un rappel autonome. Distinguer une autoévaluation après récitation de la consultation d’un indice. Réserver la validation du poème à une restitution intégrale autonome.
- Conserver les indices de vers de la copie privée et la version de `guide`. Tester la reprise en cours de saisie et de correction. Exécuter `node --test tests/learning.mjs` et `python3 tests/guided.py` en complément des parcours existants. Voir [le moteur pédagogique](APPRENTISSAGE.md).

## Répétition espacée

- Garder ts-fsrs local, avec sa licence, dans `js/vendor`. Passer par `js/scheduler.js` pour les cartes et par `js/reviews.js` pour la file. Vérifier les changements de version sur une copie de la sauvegarde et actualiser le cache.
- Conserver une seule carte par vers. Un oubli ou un indice pendant un rappel impose À revoir. Ne pas noter les exercices intermédiaires. Conserver les événements et les réglages dans les exports.
- Lire [Mémoire](MEMOIRE.md), exécuter `node --test tests/*.mjs` et compléter la recette par `python3 tests/reviews.py` et `python3 tests/update.py`.
