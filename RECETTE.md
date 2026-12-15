# Recette technique du Setup

Base de comparaison `7282549` sur `main`. Tests sur Linux, Chromium 156.0.8078.79, profils temporaires. Les dimensions mobiles et les interactions tactiles simulées ne reproduisent pas Safari ou Chrome sur un appareil physique.

| Exigence | Statut | Contrôle effectué | Anomalie ou limite |
|---|---|---|---|
| Séparer HTML, CSS et JavaScript | Conforme | Relecture des fichiers et chargement des modules sans compilation | Gabarits dynamiques conservés dans le module de rendu |
| PWA installable | Partiel | Contrôle Chromium en profil standard, manifeste, portée, mode autonome et dimensions des PNG 180, 192 et 512 | Installation native à vérifier |
| Mobile et ordinateur | Corrigé | Contrôles de largeur à 320, 375, 390 et 1280 px et inspection de captures | Logo, statut et cible du menu corrigés à 320 px |
| Direction artistique | Conforme à la revue | Inspection des couleurs, de la typographie, des strophes et retraits de vers | Appréciation visuelle sur écran réel à confirmer |
| Hors connexion | Conforme sous Chromium | Rechargement, lecture, favoris, notation et import sans réseau, relance du navigateur serveur arrêté | Première visite connectée requise |
| Sauvegarde locale | Corrigé | Ancienne sauvegarde, données corrompues, écriture concurrente simulée, quota saturé et panne du JSON initial | La panne du fichier initial bloquait le démarrage avec des données existantes. En cas de quota saturé, exporter avant de fermer |
| Import et export JSON | Conforme | Téléchargement et comparaison après restauration, annulation et refus d’une source dangereuse | Remplacement intégral après confirmation |
| Fonctionnalités du prototype | Corrigé | Ajout, lecture, statistiques, apprentissage, récitation guidée, deux indices, correction, révélation, notation, fin de révision et quatre intervalles de départ testés | Élisions sans apostrophe désormais acceptées |
| GitHub Pages et gratuité | Compatible en local | Serveur statique sous /verso/, API Pages confirmant la construction de main, ressources locales sans service payant | Accès HTTP public bloqué par le proxy (403), branche de recette non déployée |
| Conservation lors des mises à jour | Conforme au scénario | Migration depuis v1, remplacement du cache 4 par le 7, comparaison de la sauvegarde après redémarrage, maintien du cache d’une autre application | Simulation locale avec anciennes ressources issues de Git et titre témoin |
| Architecture et évolutions | Conforme à la revue | Inspection de storage.js, scheduler.js et du format versionné. Calcul des échéances testé à date fixe | Supabase et FSRS restent hors périmètre |
| Documentation | Conforme | Relecture du README, des principes et conventions AGENTS.md et des sept thèmes de ROADMAP.md | L’anthologie figure déjà dans main |
| Non-régression de l’anthologie | Conforme | Validateur des 127 textes, 9 collections et 30 fiches, filtres, favoris et ajout hors ligne à deux largeurs | Aucun contrôle éditorial externe |

## Reproduire

Depuis le serveur indiqué dans le README, exécuter à la racine du dépôt les commandes suivantes.

```sh
python3 scripts/validate.py
python3 tests/smoke.py
python3 tests/anthology.py
python3 tests/setup.py
python3 tests/archive.py
python3 tests/update.py
```

Le dernier test utilise son propre serveur et nécessite l’historique Git incluant `7282549`. Il vérifie une mise à jour du service worker, indépendamment du déploiement public.

## Recette physique restante

À réaliser séparément sur iPhone avec Safari et sur Android avec Chrome, sur une version HTTPS contenant les corrections. Utiliser une bibliothèque de test.

- [ ] Installer depuis le navigateur, lancer depuis l’écran d’accueil et vérifier l’affichage autonome, l’icône et les marges.
- [ ] Ajouter un poème, noter un vers et vérifier le clavier, les indices, le défilement et la rotation.
- [ ] Exporter vers Fichiers ou Téléchargements. Réimporter la copie dans l’application installée et contrôler les échéances et favoris.
- [ ] Après le premier chargement, fermer complètement, activer le mode avion, relancer et noter une réponse. Vérifier la persistance après une seconde fermeture.
- [ ] Revenir en ligne, charger la version suivante, fermer toutes les fenêtres puis vérifier le répertoire et la progression.
