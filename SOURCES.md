# Sources et méthode

L’anthologie réunit 161 textes de 37 auteurs, dont 37 textes de 12 poétesses. Les 27 premières fiches présentent chacune une voix différente. Le choix de cinq textes de Renée Vivien couvre la solitude, la strophe saphique, le sonnet, l’hymne et la déclaration amoureuse. Les 25 autres textes ont quitté le catalogue. Leurs identifiants restent réservés. Les copies personnelles et la progression sont conservées.

Les trois poèmes historiques reprennent exactement les titres, les vers, les sources et les identifiants de `data/initial.json`. Le contrôle compare ces fiches à la version initiale de Verso. Les pages de référence externes n’ont pas pu être revérifiées.

## Parcours des 30 auteurs

Les notices biographiques et les rapprochements littéraires sont des choix éditoriaux. Chaque fiche oriente vers des poèmes de Verso ou vers des titres à rechercher séparément, dont certains recueils et essais. Les liens BnF ouvrent une recherche par nom. Ils ne constituent pas une vérification des éditions. Les références seules ne comptent pas dans les 161 textes.

Sur les 30 auteurs, 17 ont trois à cinq textes sélectionnés sur leur fiche et Malherbe en a un. Les deux autres textes de Malherbe repérés dans *French Lyrics* présentent un refrain abrégé ou un vers manifestement tronqué. Élisa Mercœur attend une transcription fiable. Les onze autres fiches sans texte concernent des œuvres protégées ou nécessitant un examen particulier des droits, notamment pour Robert Desnos. Aucun texte de ces auteurs n’est reproduit.

## Les grands classiques de la poésie française

La [liste de départ](https://www.poesie-francaise.fr/les-grands-classiques-de-la-poesie-francaise/) compte 43 titres. La collection reprend 38 correspondances identifiées, dont sept déjà dans Verso. Elle propose les deux *Chansons* de Corneille, sans pouvoir déterminer laquelle désigne la liste, et s’ouvre sur *Liberté* de Paul Éluard. Les trois titres d’Aragon figurent en bibliographie. *Es-tu brune ou blonde ?* attend une source vérifiable.

Les indications de forme, la date en fin de poème chez Hugo et l’épigraphe italienne d’*Ô mes lettres d’amour* sont écartées des exercices. Dans *La Nuit de mai*, les noms des interlocuteurs figurent sur la fiche et sont exclus du décompte des vers.

## Transcriptions

Wikisource et Gallica étaient inaccessibles directement pendant la constitution du catalogue. Les vers proviennent des fichiers suivants. Les liens Gutenberg des fiches désignent les livres. Les fichiers de travail viennent des dépôts GITenberg. Pour reproduire la comparaison, télécharger les quatorze fichiers dans un même dossier en conservant leurs noms, puis lancer `python3 -B scripts/compare_sources.py chemin/du/dossier`.

- Poésie française, copie collectée en avril 2024 par NLPoetry. [poem_data.csv](https://raw.githubusercontent.com/Romain-Jochum/NLPoetry/e261d550937df36f5fe4c43fa4e9e3c475fb8074/web-scraping/poem_data.csv) fournit 28 textes et [poem_data_with_theme.csv](https://raw.githubusercontent.com/Romain-Jochum/NLPoetry/e261d550937df36f5fe4c43fa4e9e3c475fb8074/web-scraping/poem_data_with_theme.csv) fournit *Rosa fâchée*. Le numéro d’entrée compte les enregistrements CSV à partir de zéro pour l’en-tête. Seule la dernière colonne sert à transcrire les vers.
- [French Poetry Corpus, Marion Fechino et collaborateurs](https://github.com/MarionFech/French-Poetry-Corpus) — [French_poetry_corpus.json](https://raw.githubusercontent.com/MarionFech/French-Poetry-Corpus/a0bd09abbc87f1471bd02a5151f0cca04b8530f3/French_poetry_corpus.json), 88 textes. La fiche donne le recueil et la clé du poème. Le fichier volumineux peut nécessiter un téléchargement. Les clés des titres ont parfois perdu des signes ou des capitales. Les titres affichés sont éditorialisés.
- [55554-0.txt](https://raw.githubusercontent.com/GITenberg/Le-reve-et-la-vie-Les-filles-du-feu-La-boheme-galante_55554/master/55554-0.txt) — Nerval, cinq sonnets des *Chimères*.
- [68327-0.txt](https://raw.githubusercontent.com/GITenberg/Le-livre-des-enfants_68327/master/68327-0.txt) — Desbordes-Valmore, cinq textes du *Livre des enfants*. La transcription signale des corrections mineures possibles de ponctuation.
- [17941-8.txt](https://raw.githubusercontent.com/GITenberg/Fables-de-La-FontaineTome-Premier_17941/master/17941-8.txt) — La Fontaine, sept fables du premier livre.
- [12246-8.txt](https://raw.githubusercontent.com/GITenberg/Oeuvres-compl-tes-de-Fran-ois-VillonSuivies-d-un-choix-des-po-sies-de-ses-disciples_12246/master/12246-8.txt) — Villon, édition La Monnoye et Jannet, p. 34–35, numérisation annoncée comme issue de Gallica. Le titre de l’envoi est affiché hors des vers.

- [8591-8.txt](https://raw.githubusercontent.com/GITenberg/French-Lyrics_8591/master/8591-8.txt) — *French Lyrics*, sélection d’Arthur Graves Canfield. Deux rondeaux de Charles d’Orléans, trois poèmes de Du Bellay, trois de Ronsard, trois de Musset, la *Consolation* de Malherbe et *Les Roses de Saadi*. Les titres des rondeaux et du sonnet des *Regrets* reprennent leur premier vers.
- [15112-8.txt](https://raw.githubusercontent.com/GITenberg/-uvres-compl-tes---Volume-1--13-Po-mes-Saturniens-F-tes-Galantes-Bonne-chanson-Romances-sans-__15112/master/15112-8.txt) — *Clair de lune*, dans les *Fêtes galantes*. Le deuxième vers suit la graphie « charmants » de cette édition.
- [labeSonnets.txt](https://raw.githubusercontent.com/NerdOctopus/labeTexts/016554345eb206c27847ddf0a7206d898025b47e/originalTexts/labeSonnets.txt) — Louise Labé, sonnets VIII, XVIII et XXIV. La transcription en graphie ancienne présente les quatorze vers sans blanc interne.
- [recueilpoetique_alcools.xml](https://raw.githubusercontent.com/Chartes-TNAH/apollinaire-project/191754ae37488bc3ba7b25fefd5f3dd25bff849a/recueilpoetique/dossier_complet/recueilpoetique_alcools.xml) — *Le Pont Mirabeau*, projet du master TNAH de l’École nationale des chartes, [manuscrit autographe, BnF](https://gallica.bnf.fr/ark:/12148/btv1b52505641f/f17.item). La lecture du manuscrit conserve les ajouts, écarte les mots biffés et suit les quatre tercets avec leurs quatre refrains. Les transcriptions imprimées consultées omettent le dernier refrain. Aucun vers n’a été reconstitué.

- [18061-8.txt](https://raw.githubusercontent.com/GITenberg/Oeuvres-po-tiques-Tome-1_18061/master/18061-8.txt) — Christine de Pizan, *Œuvres poétiques*, éd. Maurice Roy, tome I, 1886. Numéros de vers marginaux retirés de la ballade XI et des rondeaux V et VI.
- [68297-0.txt](https://raw.githubusercontent.com/GITenberg/Capitale-de-la-douleur-Repetitions-Mourir-de-ne-pas-mourir-Les-petits-justes-Nouveaux-poemes_68297/master/68297-0.txt) — Paul Éluard, *Capitale de la douleur*, pour *L’Amoureuse* et *La Courbe de tes yeux*. *Liberté* provient du French Poetry Corpus.

- [Baudelaire_Enivrez-vous.md](https://raw.githubusercontent.com/mbwolff/WVTI/dabd7259fb106f4c9054a39409ea2efd7bc337e4/Baudelaire_Enivrez-vous.md) — *Enivrez-vous*, XXXIII du *Spleen de Paris*. Le contrôle automatique reconstitue les trois paragraphes et les compare à cette transcription, ponctuation comprise. Les mots ont également été comparés à ceux du [texte Bibliopolis, variantes choisies par Henri Lemaitre](https://github.com/AlternativaLTDA/Acervo-Bookle/blob/1f54a0150e2ec4ee51a6d8a70d04ab73ffb437a5/autores/Charles%20Baudelaire/Le%20Spleen%20de%20Paris_%20petits%20po%C3%A8mes%20en%20prose_ID7300.pdf). Cette édition diffère en ponctuation, notamment après « quelle heure il est ».

L’extrait du chant I de *L’Art poétique* est délimité par les lignes 150 à 174 du champ source du French Poetry Corpus. Ces numéros indiquent la position dans le fichier, sans prétendre correspondre à la numérotation d’une édition imprimée.

La comparaison conserve les mots et la ponctuation de ces transcriptions. Elle retire marges communes, blancs finaux, marques d’italique, pagination et indications d’illustration. Les lignes vides séparent les strophes. Les textes manifestement tronqués ou corrompus ont été écartés. Le contrôle ne certifie pas la conformité aux éditions originales imprimées. Les années indiquent une publication en recueil lorsqu’elle est identifiable, parfois postérieure à une première parution en revue. Les années incertaines restent nulles. Les mouvements, thèmes et notices sont des choix éditoriaux.

## Domaine public en France

Le contrôle porte sur les œuvres originales en français. Aucune traduction récente, annotation critique ni illustration n’est reprise. Les dates de décès figurent dans les notices. Pour les auteurs hors cas particuliers, le décès le plus récent est celui de Paul Éluard en 1952, dont les trois textes retenus sont entrés dans le domaine public en France au 1ᵉʳ janvier 2023. Le délai patrimonial de 70 ans après l’année du décès est révolu (Code de la propriété intellectuelle, L123-1). Les prorogations ordinaires de guerre sont absorbées par le délai harmonisé lorsqu’elles n’accordaient pas une protection plus longue. Les Roses de Saadi et les vers d’Alice de Chambrier ont été publiés au XIXᵉ siècle après la mort de leurs autrices. Le droit moral subsiste (L121-1).

Guillaume Apollinaire, mort pour la France en 1918, bénéficie du régime spécial des articles L123-8 à L123-10. Pour *Alcools* (1913), l’ancien délai de 50 ans augmenté des deux prorogations de guerre et de 30 ans supplémentaires est expiré depuis 2013. Pour Villon, la dernière trace connue date de 1463. L’année de décès reste nulle. L’édition utilisée est elle-même ancienne. Le contrôle automatique des dates est un premier filtre et ne tranche pas les régimes spéciaux. Référence juridique à consulter pour les ajouts sur [Légifrance](https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006069414/).

## Maintenance

Ajouter une entrée dans `data/poems.json` en suivant le schéma des entrées existantes et un identifiant inédit dans les collections concernées. Lancer `python3 scripts/validate.py --update`. Les mots composés ou liés par apostrophe comptent pour un. Le niveau estimé est facile jusqu’à 12 vers ou 75 mots, puis exigeant à partir de 28 vers ou 210 mots, intermédiaire ailleurs. Il s’agit d’une approximation de longueur qui ignore la complexité lexicale et les répétitions. Vérifier les droits et la transcription indépendamment avant diffusion.
