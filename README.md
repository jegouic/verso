# Verso

Application personnelle de mémorisation de poésie, utilisable hors connexion. Aucun compte, serveur applicatif ou outil de compilation requis.

## Mon répertoire

Le prototype monolithique est séparé en HTML, CSS et modules JavaScript. Sur téléphone, le bouton **Choisir un poème** déplie les poèmes et la commande d’ajout. Sur ordinateur, ils restent visibles à gauche.

**Archiver** retire le poème de la liste active et des révisions sans effacer son texte ni ses résultats. Ouvre **Poèmes archivés** puis **Restaurer** pour le reprendre. Les échéances passées redeviennent immédiatement dues. L’export JSON inclut les archives, avec le champ facultatif `archived` sur chaque poème.

**Apprendre** lance un [parcours guidé](APPRENTISSAGE.md) de 5, 10, 15 ou 20 minutes. Lis le texte, choisis ton niveau de départ et suis les exercices. Tu peux écrire ou réciter de mémoire puis comparer. Utilise **Pause** pour retrouver ton brouillon avec **Reprendre la séance**.

**Vers par vers** conserve la séance libre de six vers au plus. **Réciter** parcourt le texte un vers à la fois. **Réviser aujourd’hui** rassemble les vers échus du répertoire actif. Ces commandes restent indépendantes du parcours guidé. **Progression** détaille les niveaux et les passages travaillés.

**Commencer mes révisions** propose une séance du répertoire, avec les passages échus en priorité. Récite de mémoire puis compare, ou écris ta réponse. Ouvre **Prévisions et réglages** pour choisir la durée, la limite de nouveautés, le mode et la rétention. Voir [le fonctionnement de la mémoire et la migration](MEMOIRE.md).

## Installation et utilisation hors ligne

Ouvrir la page GitHub Pages en HTTPS avec une connexion et attendre « Disponible hors connexion » en bas de page.

- Sur iOS, ouvrir Safari, puis Partager et « Sur l’écran d’accueil ».
- Sur Android, utiliser le menu de Chrome puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».

Ouvrir une première fois l’application installée en ligne. Les liens externes vers les sources nécessitent Internet. Après une publication, fermer les onglets et fenêtres Verso puis rouvrir l’application pour activer le nouveau cache.

## Sauvegarde et récupération

Dans **••• → Sauvegarde**, exporter régulièrement le fichier JSON. Il contient en clair les textes, le poème sélectionné et les résultats des réponses notées. L’import valide le fichier et demande confirmation avant de remplacer la bibliothèque entière. Il ne fusionne pas deux bibliothèques. Exporter d’abord la bibliothèque de destination.

Le stockage dépend du navigateur, du profil et de l’origine. Une application installée peut utiliser un espace distinct. Transférer alors la sauvegarde par export et import. Effacer les données du site ou manquer d’espace peut entraîner une perte de données. Une sauvegarde téléchargée reste la meilleure protection.

Au premier lancement sur la même origine, Verso reprend `verso-v1` sans le supprimer. La clé historique `verso-v2` contient désormais `{version: 3, data: …}`. Les clés de progression combinent l’identifiant du poème et l’index du vers hors lignes vides, à partir de zéro. Les échéances sont en millisecondes Unix. Une copie de l’état précédent est conservée dans `verso-v2-backup`. Si le contenu est illisible, l’application tente de récupérer une copie et suspend les écritures automatiques. Exporter la copie, la vérifier puis la réimporter. En cas de conflit entre onglets, exporter avant de recharger.

## Développement et tests

Depuis le dossier parent du dépôt nommé `verso`, lancer un serveur local dans un répertoire de travail sans fichiers sensibles.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Ouvrir le chemin `/verso/` sur le port 3000 de localhost. Dans un second terminal à la racine du dépôt, exécuter `python3 tests/smoke.py` avec Playwright pour Python et Chromium dans `/usr/bin/chromium`. Ces outils servent uniquement aux tests.

Le test couvre les largeurs de 320 à 1280 px, la migration, les séances, le rechargement hors ligne, l’import valide et invalide, la récupération après corruption, le conflit entre onglets et les critères d’installation de Chromium. Avant publication, vérifier aussi sur appareils physiques l’installation, le téléchargement JSON et la réouverture en mode avion.

GitHub Pages peut servir directement la racine du dépôt. Actualiser la liste et la version du cache dans `sw.js` à chaque modification publiée. Voir [les conventions](AGENTS.md) et [la feuille de route](ROADMAP.md).

## Découvrir et sélectionner

[Les grands classiques de la poésie française](https://jegouic.github.io/verso/#grands-classiques) réunit 41 textes. La sélection commence par [Liberté](https://jegouic.github.io/verso/#poeme/paul-eluard-liberte) de Paul Éluard.

[Parcourir les 161 textes sur GitHub Pages](https://jegouic.github.io/verso/#anthologie). Les 27 premiers textes présentent chacun un auteur différent. [Le Pont Mirabeau](https://jegouic.github.io/verso/#poeme/guillaume-apollinaire-le-pont-mirabeau) suit le manuscrit autographe, avec ses quatre refrains.

[30 voix de la poésie](https://jegouic.github.io/verso/#auteurs) propose un parcours chronologique. Recherche un nom, un mouvement ou un titre. Les fiches donnent accès à une sélection de textes et, le cas échéant, au reste du catalogue de l’auteur. Les ouvrages indiqués sous « En bibliothèque » ne sont pas disponibles pour les exercices. Les notices sont consultables hors connexion, les recherches à la BnF nécessitent Internet.

Ouvre **L’anthologie** (`#anthologie`). Choisis une collection ou un auteur, puis combine les filtres et la recherche dans les titres, les recueils, les noms et les vers. Les accents sont facultatifs. Chaque fiche (`#poeme/<id>`) propose un lien vers son auteur et une source. Les favoris sont accessibles depuis l’anthologie.

La lecture est libre. L’ajout copie le texte dans **Mon répertoire**. Commencer l’apprentissage effectue aussi cette copie si nécessaire. Le parcours guidé conserve la séance, y compris les réponses en cours. Les séances libres conservent uniquement les résultats notés.

Le parcours guidé passe en révision après une récitation intégrale autonome. « Maîtrisé » suppose aussi que chaque vers a atteint le niveau 3. Les révisions restent dues selon le calendrier habituel.

Les trois poèmes initiaux figurent à la fois dans l’anthologie et dans le répertoire par défaut. Les fiches retrouvent les vers déjà appris grâce aux mêmes identifiants. Si un poème quitte le catalogue, sa copie dans le répertoire reste lisible et révisable. Un favori seul conserve uniquement l’identifiant et disparaît de la liste des favoris visibles en cas de retrait. Les textes personnels et les copies du catalogue ne sont jamais publiés. Le champ facultatif `favorites` des sauvegardes contient les identifiants favoris. Les anciennes sauvegardes sans ce champ restent lisibles. Un changement du catalogue laisse les copies intactes. Pour une future synchronisation Supabase, les relations par compte pourront réutiliser ces identifiants et les index de vers de la copie privée. Aucune connexion distante ni résolution de conflits entre appareils n’est active.

Pour les poèmes en prose comme [Enivrez-vous](https://jegouic.github.io/verso/#poeme/charles-baudelaire-enivrez-vous), la lecture conserve les paragraphes. Chaque entrée de `stanzas` représente un paragraphe, chaque élément un passage à mémoriser. Les passages sont réunis par des espaces à la lecture. Leur ordre détermine les clés de progression, comme pour les vers.

## Vérifier l’anthologie

Depuis la racine du dépôt, exécuter `python3 scripts/validate.py`. Avec le serveur de développement actif, exécuter aussi `python3 tests/anthology.py` et `python3 tests/smoke.py`. Le premier parcours filtre le catalogue sur deux largeurs, contrôle l’absence de progression en lecture, puis teste favoris, ajout et apprentissage hors connexion.

Voir [Sources et méthode](SOURCES.md) pour reproduire le contrôle des transcriptions. Le chargement des JSON requiert HTTP ou HTTPS. Le cache PWA contient les fichiers publics, y compris le catalogue complet.

Voir la [recette technique du Setup](RECETTE.md) pour les tests de panne, de mise à jour et les contrôles sur téléphone.
