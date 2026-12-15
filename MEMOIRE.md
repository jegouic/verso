# La mémoire dans Verso

## Cartes et contrôles

Une carte correspond à un vers non vide ou à un passage de prose de la copie privée. Sa clé historique associe l’identifiant du poème et la position depuis zéro. Le vers précédent sert d’amorce, y compris au changement de strophe. Le premier vers du poème a une consigne. Le guide entraîne aussi les départs de strophes isolés.

Les strophes et le poème entier ont des contrôles de continuité. Une plage identique apparaît une seule fois. Une plage d’un vers utilise sa carte. Les contrôles suivent le calendrier pédagogique de `schedule` (reprise après dix minutes en cas d’oubli, progression de un à 120 jours). La dernière évaluation du guide ou de la file fixe la date. Sans évaluation de plage, tous les vers doivent atteindre le niveau 2. Le premier contrôle est alors prévu un jour après le dernier des deuxièmes rappels réussis, avec repli sur la date du vers si l’historique manque. Une note globale dans la file reste dans `poem.controls` et ne crée aucune carte supplémentaire. L’entretien correspond à une intégrale réussie sans aide.

## Notation

- **À revoir** pour un oubli, une erreur ou un indice. **Difficile** pour un rappel exact et hésitant. **Bien** pour un effort normal. **Facile** pour un rappel immédiat.
- En révision rapide, récite avant de comparer. Les délais affichés sont arrondis à partir des quatre projections au moment de la comparaison. L’échéance est recalculée à la validation. Une saisie incorrecte ou une réponse dévoilée sans récitation impose À revoir. L’exercice facultatif avec initiales après l’oubli ne donne aucune note. Dans la séance en cours, l’annulation retire la dernière note rapide et restaure les compteurs et la carte. Quitter ou recharger termine cette possibilité.
- Le guide conserve son évaluation binaire. Un rappel autonome réussi initialise ou actualise les vers échus avec Bien. Un échec individuel donne À revoir, y compris en cas d’indice. Sur une plage écrite incorrecte, le premier vers localisable est ciblé. Un échec oral global ne permet pas de désigner un vers. Les exercices assistés ne créditent aucune carte. Une déclaration seule ne crée aucune évaluation. La récitation libre vers par vers peut avancer une échéance uniquement après une note explicite.

## Calcul et choix de séance

[ts-fsrs 5.2.3](https://www.npmjs.com/package/ts-fsrs/v/5.2.3) est fourni sous [licence MIT](js/vendor/LICENSE-ts-fsrs). Pour reproduire la copie, extraire `dist/index.mjs` de `npm pack ts-fsrs@5.2.3` et le comparer à `js/vendor/ts-fsrs-5.2.3.js`. Le module autonome est précaché. Seul `scheduler.js` importe la bibliothèque. Les poids, étapes courtes et options sont ceux de cette version. Seule la rétention demandée varie de 85 à 95 %, avec 90 % par défaut. Un changement s’applique aux évaluations suivantes. L’objectif ne garantit aucun résultat.

`reviews.js` ordonne les réapprentissages, apprentissages courts, rappels échus, contrôles et nouveautés. À rang égal, le tri additionne le risque estimé et le retard en jours. Les difficultés incluent les vers avec une erreur passée ou une difficulté estimée d’au moins 7. Le retard commence au minuit local suivant la date due. Le plafond de cinq nouveautés par défaut diminue avec les introductions du jour et les retards de la sélection. Il régit la file automatique. Le guide et les séances libres restent accessibles. La cible de dix minutes par défaut repose sur 25 secondes par vers et 15 secondes plus dix par vers en contrôle. Une séance peut dépasser la cible pour finir le dernier passage. La file est recalculée au lancement. Les étapes devenues dues entre-temps attendent la séance suivante. Aucune échéance n’est effacée par la limite.

Les dates absolues sont en millisecondes Unix ou en ISO UTC dans les cartes et journaux. Les prévisions comptent les échéances futures connues jusqu’à la fin du septième ou trentième jour suivant, selon le calendrier local. Le pourcentage parcouru repose sur les tentatives enregistrées. Les validations reposent sur au moins un rappel autonome depuis la migration. La probabilité est la moyenne des estimations instantanées des cartes initialisées. Le taux observé exclut les premiers essais et les indices, sépare les intervalles inférieurs à 24 heures des autres et exige cinq essais par groupe.

## Conservation et limites

L’enveloppe v3 conserve la clé locale historique. La v1 reste intacte, la première migration v2 conserve le contenu brut dans `verso-before-fsrs` avant écriture. La copie tournante reste dans `verso-v2-backup`. La lecture v3 ne relance pas la migration. Les imports sont validés avant confirmation. Répertoire, archives, favoris, guide, niveaux, dates et compteurs restent en place. Les anciens résultats ne précisent pas suffisamment la note et les aides pour rejouer FSRS. Les champs `card` et `events` apparaissent à la première vraie note.

Chaque événement de carte contient un UUID, l’unité, l’instant, la note, le contexte, les aides, la version des paramètres, la rétention et le journal natif. Pour reconstruire la carte, rejouer les notes dans l’ordre avec les versions et rétentions enregistrées à partir d’une carte vide. Le stockage local et les copies JSON grandissent avec l’historique. Exporter régulièrement. La comparaison entre onglets détecte une sauvegarde modifiée mais ne fusionne pas les changements. Aucun compte ni envoi distant.

## Vérifications

Avec Node 24, lancer `node --test tests/*.mjs`. Les simulations comparent les cartes complètes à la bibliothèque jusqu’à plusieurs mois, avec retards et réapprentissage. Exécuter `python3 scripts/validate.py`. Avec le serveur du README, exécuter les scripts Python de `tests/` nommés `reviews`, `guided`, `smoke`, `anthology`, `archive`, `setup` et `update`. Les contrôles Chromium utilisent des profils vierges, y compris pour le redémarrage hors connexion. Les téléphones physiques restent à vérifier.
