# Sources et méthode

La sélection comprend 104 poèmes de 13 auteurs, dont 36 textes de Renée Vivien, Marceline Desbordes-Valmore et Anna de Noailles. Les trois textes historiques de Verso conservent séparément leurs propres liens dans `data/initial.json`.

## Transcriptions

Wikisource et Gallica étaient inaccessibles directement pendant la constitution du catalogue. Les vers proviennent des fichiers suivants. Les liens Gutenberg des fiches désignent les livres. Les fichiers de travail viennent des dépôts GITenberg. Pour reproduire la comparaison, télécharger les cinq fichiers dans un même dossier en conservant leurs noms, puis lancer `python3 -B scripts/compare_sources.py chemin/du/dossier`.

- [French Poetry Corpus, Marion Fechino et collaborateurs](https://github.com/MarionFech/French-Poetry-Corpus) — [French_poetry_corpus.json](https://raw.githubusercontent.com/MarionFech/French-Poetry-Corpus/a0bd09abbc87f1471bd02a5151f0cca04b8530f3/French_poetry_corpus.json), 86 textes. La fiche donne le recueil et la clé du poème. Le fichier volumineux peut nécessiter un téléchargement. Les clés des titres ont parfois perdu des signes ou des capitales. Les titres affichés sont éditorialisés.
- [55554-0.txt](https://raw.githubusercontent.com/GITenberg/Le-reve-et-la-vie-Les-filles-du-feu-La-boheme-galante_55554/master/55554-0.txt) — Nerval, cinq sonnets des *Chimères*.
- [68327-0.txt](https://raw.githubusercontent.com/GITenberg/Le-livre-des-enfants_68327/master/68327-0.txt) — Desbordes-Valmore, cinq textes du *Livre des enfants*. La transcription signale des corrections mineures possibles de ponctuation.
- [17941-8.txt](https://raw.githubusercontent.com/GITenberg/Fables-de-La-FontaineTome-Premier_17941/master/17941-8.txt) — La Fontaine, sept fables du premier livre.
- [12246-8.txt](https://raw.githubusercontent.com/GITenberg/Oeuvres-compl-tes-de-Fran-ois-VillonSuivies-d-un-choix-des-po-sies-de-ses-disciples_12246/master/12246-8.txt) — Villon, édition La Monnoye et Jannet, p. 34–35, numérisation annoncée comme issue de Gallica. Le titre de l’envoi est affiché hors des vers.

La comparaison conserve les mots et la ponctuation de ces transcriptions. Elle retire marges communes, blancs finaux, marques d’italique, pagination et indications d’illustration. Les lignes vides séparent les strophes. Les textes manifestement tronqués ou corrompus ont été écartés. Le contrôle ne certifie pas la conformité aux éditions originales imprimées. Les années indiquent une publication en recueil lorsqu’elle est identifiable, parfois postérieure à une première parution en revue. Les années incertaines restent nulles. Les mouvements, thèmes et notices sont des choix éditoriaux.

## Domaine public en France

Le contrôle porte sur les œuvres originales en français. Aucune traduction récente, annotation critique ni illustration n’est reprise. Les dates de décès figurent dans les notices. Pour les auteurs hors cas particuliers, le décès le plus récent est celui d’Anna de Noailles en 1933. Le délai patrimonial de 70 ans après l’année du décès est révolu (Code de la propriété intellectuelle, L123-1). Les prorogations ordinaires de guerre sont absorbées par le délai harmonisé lorsqu’elles n’accordaient pas une protection plus longue. Les textes posthumes retenus étaient déjà publiés au XIXᵉ siècle. Le droit moral subsiste (L121-1).

Guillaume Apollinaire, mort pour la France en 1918, bénéficie du régime spécial des articles L123-8 à L123-10. Pour *Alcools* (1913), l’ancien délai de 50 ans augmenté des deux prorogations de guerre et de 30 ans supplémentaires est expiré depuis 2013. Pour Villon, la dernière trace connue date de 1463. L’année de décès reste nulle. L’édition utilisée est elle-même ancienne. Le contrôle automatique des dates est un premier filtre et ne tranche pas les régimes spéciaux. Référence juridique à consulter pour les ajouts sur [Légifrance](https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006069414/).

## Maintenance

Ajouter une entrée dans `data/poems.json` en suivant le schéma des entrées existantes et un identifiant inédit dans les collections concernées. Lancer `python3 scripts/validate.py --update`. Les mots composés ou liés par apostrophe comptent pour un. Le niveau estimé est facile jusqu’à 12 vers ou 75 mots, puis exigeant à partir de 28 vers ou 210 mots, intermédiaire ailleurs. Il s’agit d’une approximation de longueur qui ignore la complexité lexicale et les répétitions. Vérifier les droits et la transcription indépendamment avant diffusion.
