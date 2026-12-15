# Apprendre un poème avec Verso

Lis le poème dans le répertoire. Pour les textes du catalogue, le recueil et la notice donnent le contexte. Pour un texte personnel, sépare les strophes par une ligne vide.

Choisis ton point de départ. Si tu connais quelques passages, essaie chaque strophe de mémoire. Les strophes réussies sans indice échappent aux exercices débutants. Si tu connais tout le poème, tente directement la récitation intégrale. En cas de difficulté, Verso propose le test par strophe. Une simple déclaration ne donne aucun point de progression.

## Déroulement

1. Lis une strophe puis retrouve l’ordre des vers et des mots. Touche un élément choisi pour le retirer.
2. Complète les trous dans l’ordre, puis retrouve le vers avec ses initiales. Tu peux aussi réciter mentalement ou à voix haute avant de choisir **J’ai récité · comparer**. Évalue alors ta réponse en regardant le texte. Aucun son n’est enregistré.
3. Retrouve les débuts de strophes, le vers suivant et les enchaînements par deux. À une frontière de strophes, le dernier vers de la précédente sert aussi d’amorce.
4. Récite la strophe entière, puis enchaîne depuis le début. La dernière chaîne est la récitation intégrale. Seule sa réussite sans indice valide le poème.

La durée cible se vérifie après chaque exercice. Le temps passé en arrière-plan est exclu. Une interruption brutale peut perdre jusqu’à environ dix secondes de chronométrage. La réponse, les tuiles, les indices et la correction sont sauvegardés au fil des interactions. Après fermeture, reviens au poème et sélectionne **Reprendre la séance**. Une nouvelle séance donne priorité aux passages échus de ce poème. **Réviser aujourd’hui** reste la révision rapide des vers de tout le répertoire.

## Règles du moteur

Les paramètres de `rules` dans `js/learning.js` fixent les durées, les masques de 20, 40, 60 et 80 %, le délai de reprise et le seuil d’allègement. Les premiers trous ciblent les mots longs. Le tirage varie ensuite. Deux réussites fluides à 20 et 40 % permettent de passer à 80 %. Sur les vers courts, les arrondis peuvent donner le même nombre de trous.

Une erreur ou un indice fait revenir l’exercice après deux activités au maximum, avant la prochaine validation. Si la file est trop courte, une aide intermédiaire prend le relais. Après deux échecs, une lecture ou les initiales facilitent la reprise. Une erreur écrite dans une récitation longue entraîne un travail ciblé sur le premier vers en difficulté. Le placement suit ses propres règles pour isoler les strophes à apprendre.

Les cinq indices donnent la première lettre, le premier mot, les initiales, une partie du texte puis toute la réponse. Chaque niveau inclut la trace des indices précédents puisque le parcours est séquentiel. Les indices et les exercices assistés excluent toute validation autonome. L’autoévaluation repose sur une récitation effectuée avant la comparaison.

`js/correction.js` compare des copies normalisées. La casse, les accents et la ponctuation sont neutralisés, les apostrophes séparent les mots. L’alignement par sous-séquence commune distingue omissions, ajouts, déplacements et substitutions. Les transpositions de lettres voisines et doubles frappes sur des mots d’au moins cinq lettres peuvent être tolérées et signalées. Cette heuristique peut confondre deux mots proches. Les homophones ne sont pas analysés. Les retours à la ligne ne sont pas notés. Au-delà de quatre millions de cellules, un alignement simplifié borne la mémoire et peut rendre le diagnostic moins précis.

## Données et rétention

La sauvegarde v2 accepte dans chaque copie les champs facultatifs `declared` et `guide` (version interne 1). Les anciennes copies sans ces champs restent valides. Le premier lancement guidé initialise uniquement les données manquantes. Les anciens niveaux, échéances et identifiants sont réutilisés. Aucun historique fictif n’est créé.

Chaque événement noté du guide conserve le passage `idPoème:début-fin` (indices inclusifs depuis zéro), le type, la date en millisecondes, le résultat, le niveau d’indice, le mode oral ou écrit et l’autonomie. Les compteurs et la dernière tentative se déduisent des événements. Les plages identiques partagent un suivi. Une lecture seule n’est pas notée. Les réponses libres classiques restent dans les compteurs historiques de vers.

Le calendrier de `js/scheduler.js` reste distinct du choix des exercices. Le premier rappel autonome réussi fixe une échéance à un jour. Une réussite anticipée ne multiplie pas les niveaux. Un échec de rappel programme une reprise à dix minutes. Les rappels suivants peuvent atteindre 120 jours. Le niveau 3 indique une consolidation à plusieurs échéances. Le bilan distingue les passages rappelés pendant la séance des vers consolidés dans la durée.

Les exports contiennent les brouillons et l’historique privés. Le cache PWA ne contient que les ressources publiques. Le stockage local est limité par le navigateur et l’historique grandit avec l’usage. En cas d’alerte, exporte une copie avant de quitter. Une future synchronisation devra associer les identifiants au compte, dédupliquer les événements et traiter les conflits. Aucun service distant, FSRS ou système de reconnaissance vocale n’est actif.

## Vérification

À la racine du dépôt, lance `node --test tests/learning.mjs` avec Node 24. Avec le serveur du README, exécute `python3 tests/guided.py` pour vérifier la reprise hors connexion à 320 px. Les tests utilisent des profils vierges.
