# Plan PWA d’apprentissage du luxembourgeois v2 (audité)

Dec 19, 2026 · @Henri

## Synthèse de l’audit et décisions

Le plan v1 est solide sur sa philosophie (fréquence, FSRS, thèmes-scénarios, local-first) mais contient six erreurs factuelles, deux angles morts structurants et un contenu luxembourgeois d’exemple fautif. Le changement de cap majeur est l’objectif multilingue rapproché (luxembourgeois, puis anglais, allemand, italien) : l’architecture doit être pensée dès J0 comme un moteur générique alimenté par des « adaptateurs de langue », et non comme une appli luxembourgeoise que l’on généralise en J4.

Les sept décisions qui structurent la v2 sont les suivantes.

1. **Moteur unique, contenus par langue.** Le code de l’appli ne connaît aucune langue ; chaque langue est un paquet de données produit par un pipeline Python (luxembourgeois : LOD ; anglais, allemand, italien : Wiktionary via kaikki.org, Tatoeba, Lingua Libre, Leipzig).
2. **Réutiliser le pipeline Python existant** (`lod_anki.py` et la méthode des tranches, déjà éprouvés) comme premier adaptateur, au lieu d’écrire un extracteur Node. Le front reste en TypeScript.
3. **Carte FSRS = mot × compétence** (production FR→cible, reconnaissance cible→FR, écoute), et non mot seul ni mot × type d’exercice. Seuls les exercices de rappel actif notent FSRS.
4. **« Maîtrisé » défini par FSRS seul** (rétention prédite et stabilité), sans compteur d’exercices.
5. **Audios servis depuis la même origine que l’appli** (bundlés dans le dépôt quand la licence le permet), pas chargés depuis lod.lu à l’exécution.
6. **Prononciation locale et gratuite** par un modèle Whisper fine-tuné exécuté dans le navigateur, à la place de Google Cloud STT (luxembourgeois seulement en preview) et de la Web Speech API (envoie l’audio à des serveurs tiers).
7. **Validation linguistique automatique** de tout contenu généré par IA contre le dictionnaire de référence de la langue, avant la validation humaine.

## Corrections factuelles vérifiées

Chaque ligne compare l’affirmation du plan v1 à ce que montrent les sources consultées le 19 décembre 2026 (liens en fin de document).

| Point v1 | Constat | Correction |
| :-- | :-- | :-- |
| ts-fsrs « scheduler par défaut FSRS-7 » | La version publiée (5.4.x) implémente FSRS-6 et exige Node ≥ 20 pour le build | Écrire « FSRS-6 », épingler la version |
| Audios LOD sous `/uploads/OGG/{id}.ogg` | Vrai pour les lemmes (ID en minuscules, ex. `kaweechelchen2.ogg`). Les exemples sont sous `/uploads/examples/OGG/{2 premiers caractères}/{id}.ogg` | Documenter les deux schémas d’URL |
| Le LOD fournit `text_fr` des exemples | Faux : le LOD ne traduit pas ses phrases d’exemple (constat déjà fait dans `METHODE_FLASHCARDS.md`) | Traductions dans un fichier séparé, cumulatif, marqué `draft` tant que non relu |
| Tables de flexion incluses | Elles forment un jeu de données séparé sur data.public.lu ; une API REST publique existe aussi | Ajouter les deux sources au pipeline |
| `lb.txt` de frekwencja = base des paliers | Source annoncée wordfrequency.info, méthode non documentée, licence des données non précisée | Rétrograder en source secondaire ; voir § Plan révisé, sources de fréquence |
| Google STT `lb-LU` (chirp) disponible | Le luxembourgeois figure dans Chirp 3 au statut Preview, pas en disponibilité générale | Abandonner comme cible P2 au profit de Whisper luxembourgeois local |
| Web Speech API = « toujours côté client, pas de clé » | Dans Chrome, la reconnaissance part vers des serveurs distants : contradiction avec la promesse de confidentialité | Retirer de la feuille de route, ou l’afficher comme non privée |
| Skola = code à lire et réutiliser | Licence AGPL-3.0, audio non implémenté | Inspiration seulement si l’appli n’est pas AGPL |
| Couverture : 100 mots ≈ 10 à 15 % | Chiffres sans source et probablement très sous-estimés : en linguistique de corpus, les 100 formes les plus fréquentes couvrent typiquement autour de la moitié des occurrences d’un texte courant | Ne rien afficher de codé en dur : calculer la couverture sur le corpus réel de chaque langue |

Le LOD est bien sous licence CC0 et son contenu complet alimente l’API de lod.lu ; ce point du plan est confirmé. Le dataset signale aussi des attributs de registre (`EGS` familier, `FAM` vulgaire, `GEHUEW` soutenu) que l’extraction doit lire pour exclure ou étiqueter les mots vulgaires.

### Erreurs dans le contenu luxembourgeois d’exemple

Le contenu d’exemple du plan v1 doit être corrigé avant de servir de modèle à un agent, sinon l’erreur sera reproduite à grande échelle.

- « Ech hätt gär **een** Menu » : `een` est le numéral « un ». L’article indéfini est `e` / `eng`. Formulation proposée : « Ech hätt gär d’Menükaart, w.e.g. » ou « Ech hätt gär e Kaffi ». Lemme à vérifier dans le LOD (`Menü`).
- Le distracteur « Ech sinn e Rechnung » et son feedback sont incohérents (le feedback propose une autre phrase fautive). À réécrire.
- Le point de grammaire « den / e : de Mann, e Mann » mélange article défini et indéfini. Le `de Mann` illustre en réalité la **règle de l’Eifel** (chute du `n` final), qui doit devenir un point de grammaire à part entière et une règle de correction (accepter `den`/`de` selon le contexte).
- La normalisation « ß = s » ne concerne pas le luxembourgeois (pas de ß) ; elle concernera l’allemand.
- « Wéi kann ech hëllefen? » est compréhensible mais peu idiomatique pour un serveur ; un relecteur natif ou le LOD doit trancher (pistes : « Wat dierf et sinn? »).

## Corrections de conception

Huit défauts de conception sont à corriger avant le premier code ; les trois premiers changent le modèle de données.

**1. Le multilingue n’est pas un détail de J4.** Le v1 suppose que chaque langue disposera d’un LOD. Ce n’est le cas que du luxembourgeois. L’anglais, l’allemand et l’italien reposent sur des sources hétérogènes (Wiktionary, Tatoeba, Lingua Libre, Leipzig) aux licences différentes, dont certaines en partage à l’identique (CC BY-SA). Il faut donc un schéma pivot unique, une provenance et une licence par élément (mot, exemple, audio), et un adaptateur par langue.

**2. Identifiants instables.** `langue + slug` casse sur les homographes (`wéi` pronom vs adjectif, déjà rencontré dans la méthode des tranches). Utiliser l’identifiant de la source : ID d’entrée LOD pour le luxembourgeois, couple (lemme, POS, numéro de sens) Wiktionary ailleurs, préfixé par la langue.

**3. Unité FSRS mal définie.** Le v1 note la même carte depuis des exercices de nature différente (QCM, cloze, saisie). FSRS suppose que la note mesure la facilité de rappel ; un QCM réussi n’est pas un rappel. Proposition : trois cartes par mot (production FR→cible, reconnaissance cible→FR, écoute audio→sens), activées progressivement. Les QCM, ordres de mots et dialogues alimentent un journal de pratique et les dashboards, sans modifier l’état FSRS. Une seule mise à jour FSRS par carte et par jour.

**4. Sens des cartes contradictoire.** `METHODE_FLASHCARDS.md` a choisi le sens FR→LB pour le rappel actif et l’objectif oral ; l’annexe A du v1 montre une carte LB→FR (« Moien, audio, puis Good »). La production FR→cible doit être la carte principale, conformément à la méthode déjà validée.

**5. Fréquence de formes vs lemmes.** Les listes de fréquence comptent des formes (`hunn`, `huet`, `hues`) alors que les fiches sont des lemmes. Sans lemmatisation, les paliers et la couverture sont faux. Le pipeline doit regrouper les formes par lemme (tables de flexion LOD pour le luxembourgeois, formes fléchies Wiktionary ailleurs) et filtrer noms propres et bruit de sous-titres.

**6. Audio depuis un domaine tiers.** Charger les `.ogg` de lod.lu depuis GitHub Pages expose aux en-têtes CORS et aux réponses opaques, qui pèsent lourd dans le quota de cache et ne permettent pas de vérifier le statut. Le CC0 autorise la redistribution : bundler les audios dans le dépôt (par palier) et les servir en même origine. Pour les sources CC BY-SA, conserver l’attribution par fichier dans un manifeste.

**7. iOS : stockage et sauvegarde.** Une appli installée sur l’écran d’accueil a son propre compteur d’usage et n’est pas soumise au plafond de 7 jours de Safari ; `navigator.storage.persist()` est accordé selon des heuristiques WebKit. La protection réelle reste une sauvegarde : export JSON automatique proposé chaque semaine et import en un clic.

**8. Validation du contenu IA insuffisante.** Zod vérifie la forme, pas la langue. Ajouter un contrôle automatique : tout token en langue cible d’un contenu généré doit exister dans l’index de la langue (formes fléchies comprises), sinon le contenu est rejeté ou marqué. C’est le filet le plus efficace contre les mots inventés, avant la relecture humaine.

## Plan révisé v2

La v2 sépare strictement trois couches : un pipeline Python hors ligne par langue, des paquets de langue statiques (JSON + audio + manifeste de licences), et une PWA TypeScript qui ne connaît aucune langue. Ajouter l’anglais, l’allemand puis l’italien doit se faire sans modifier une ligne du front.

### Architecture

1. **Adaptateurs de langue (Python, local).** `adapters/lb.py` reprend `lod_anki.py` (index LOD, lookup, contrôle hors ligne, traductions d’exemples). `adapters/wiktionary.py` est commun à l’anglais, l’allemand et l’italien, paramétré par la langue. Chaque adaptateur produit des objets du schéma pivot.
2. **Construction du paquet.** `build_pack.py` lemmatise et classe par fréquence, applique les paliers, génère les exercices déterministes, copie les audios retenus, écrit `packs/{langue}-fr/pack.json`, `audio/` et `LICENSES.json`, puis valide le tout contre le schéma.
3. **PWA.** Vite + React + TypeScript, Dexie (IndexedDB) pour l’état, ts-fsrs pour l’ordonnancement, vite-plugin-pwa. L’utilisateur choisit une langue ; l’appli charge le paquet correspondant et met en cache le palier actif.

### Sources par langue

| Besoin | Luxembourgeois | Anglais, allemand, italien |
| :-- | :-- | :-- |
| Fréquence | Corpus Leipzig `ltz` (CC BY 4.0), Grondwuertschatz A1 A2 ZLS/INLL dès sa publication, `lb.txt` en contrôle | Corpus Leipzig (CC BY 4.0), wordfreq (données CC BY-SA 4.0), listes OpenSubtitles hermitdave pour l’oral |
| Sens et traduction FR | LOD (CC0) | Wiktionary via kaikki.org/wiktextract : tables de traduction de en.wiktionary, et édition française du Wiktionary pour des gloses en français |
| IPA, flexions | LOD + jeu « Flexiounstabellen » | Wiktionary (prononciations, formes fléchies) |
| Phrases d’exemple | LOD, traductions maison marquées `draft` | Tatoeba (CC BY 2.0 FR, une partie en CC0), paires déjà alignées avec le français |
| Audio des mots | LOD (CC0) | Lingua Libre sur Wikimedia Commons (CC BY-SA 4.0) |
| Audio des phrases | LOD (CC0) | Tatoeba, en ne retenant que les contributeurs sous CC BY ou CC BY-SA (la licence varie par locuteur) |
| Repli TTS (marqué synthétique) | Voix Piper luxembourgeoises | Voix Piper allemandes, anglaises, italiennes |
| Reconnaissance vocale | Whisper luxembourgeois (ZLS, MIT ; modèles uni.lu) | Whisper multilingue standard |

Conséquence juridique : les paquets anglais, allemand et italien hériteront du partage à l’identique (CC BY-SA) via Wiktionary et Lingua Libre. Le code de l’appli peut rester sous MIT ; les paquets de données portent leur propre licence et leurs attributions, affichées dans un écran « Sources ».

### Schéma pivot (extrait)

```json
{
  "id": "lb:lod:moien1",
  "lang": "lb",
  "lemma": "Moien",
  "pos": "INTERJ",
  "senses": [{ "gloss_fr": "bonjour (jusqu'au soir), salut", "register": null }],
  "ipa": "ˈmɔɪ̯ən",
  "forms": [],
  "freq": { "rank": 12, "zipf": 6.1, "corpus": "leipzig-ltz" },
  "tier": 1,
  "examples": [{ "text": "Moien! Wéi geet et dir?", "fr": "Bonjour ! Comment ça va ?", "fr_status": "draft", "audio": "ex-ffe70832.ogg" }],
  "audio": { "file": "moien1.ogg", "kind": "native" },
  "provenance": { "source": "LOD", "license": "CC0-1.0", "url": "https://lod.lu" },
  "status": "validated"
}
```

Les champs propres à une langue (genre, cas, verbes séparables allemands, auxiliaire italien, règle de l’Eifel) vont dans `forms` et `features`, génériques, et non dans des colonnes spécifiques. L’état utilisateur reste séparé : cartes FSRS identifiées par `{lexeme_id}#{skill}`, journaux de révision, journal de pratique.

### Règles d’apprentissage

- **Session** : cartes dues + 10 nouvelles par jour par langue active (réglable 5 à 20), entrelacement des compétences, plafond de durée de 10 minutes.
- **Notation** : la carte de production est notée par saisie libre ou auto-évaluation après écoute ; erreur = Again, réponse correcte lente ou sans diacritiques = Hard.
- **Saisie** : comparaison normalisée par langue (`ë/é/ä` en luxembourgeois, `ä/ö/ü/ß` en allemand, accents italiens) ; réponse sans diacritiques acceptée en Hard avec affichage de la forme correcte ; majuscule des noms vérifiée en luxembourgeois et allemand.
- **Maîtrise** : un mot est « connu » si la rétention prédite FSRS de sa carte de production est ≥ 0,9 aujourd’hui, et « maîtrisé » si sa stabilité dépasse 21 jours.

### Jalons révisés

1. **J0, fondations (1 à 2 semaines).** Schéma pivot en TypeScript + zod et en Python (pydantic), généré depuis une source unique (JSON Schema). Adaptateur `lb` sur `lod_anki.py`. Paquet `lb` palier 1 construit à partir des 59 + 250 mots déjà validés dans les fichiers du projet. Contenu d’exemple corrigé. **Sortie** : `pack.json` valide, zéro mot introuvable, audios en même origine.
2. **J1, MVP luxembourgeois.** Cartes production et écoute, session quotidienne, FSRS, PWA hors ligne installable, export et import JSON. **Sortie** : deux semaines de révision quotidienne sur téléphone sans Anki.
3. **J2, anglais.** Adaptateur Wiktionary + Tatoeba + Lingua Libre, paquet `en` 500 mots. L’anglais vient en premier parce que ses données sont les plus abondantes : c’est le test de généricité. **Sortie** : aucune modification du code front pour ajouter la langue ; sélecteur de langue et progression séparée par langue.
4. **J3, allemand puis italien.** Mêmes adaptateurs ; ajout des traits morphologiques (genre et cas allemands, conjugaisons italiennes) dans `features`, et du tableau de bord conjugaison générique. Passerelles luxembourgeois ↔ allemand (cognats, faux amis) comme exercice dédié.
5. **J4, thèmes et boucle IA.** Thèmes-scénarios par langue, dialogues à embranchements, export des points faibles, import de contenu généré après validation zod + validation lexicale automatique + relecture.
6. **J5, prononciation et synchronisation (optionnel).** Whisper dans le navigateur (Transformers.js, WebGPU avec repli WASM), modèle luxembourgeois `tiny` ou `base` ; serveur LuxASR ou faster-whisper local en option ; sync multi-appareils.

## Projets à reprendre ou dont s’inspirer

Aucun projet existant ne combine fréquence par paliers, FSRS, scénarios, audio natif et multilingue ; la bonne stratégie reste d’intégrer des briques. Le tableau classe chaque projet selon l’usage recommandé.

| Projet | Ce qu’il apporte | Licence | Usage recommandé |
| :-- | :-- | :-- | :-- |
| [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) | Ordonnanceur FSRS-6 en TypeScript, très diffusé | MIT | **Dépendance directe** |
| `lod_anki.py` (ton projet) | Index LOD, contrôle hors ligne, homographes, traductions d’exemples, cache audio | Personnel | **Reprendre comme adaptateur `lb`** |
| [wiktextract / kaikki.org](https://kaikki.org/dictionary/rawdata.html) | Wiktionary en JSONL : sens, traductions, IPA, flexions, pour des centaines de langues | Code : voir dépôt ; données : celles du Wiktionary (CC BY-SA) | **Source principale en, de, it** |
| [Tatoeba](https://tatoeba.org/downloads) | Phrases alignées avec le français, audio partiel | CC BY 2.0 FR (texte) ; audio selon le locuteur | **Exemples et phrases audio en, de, it** |
| [Lingua Libre](https://lingualibre.org) | Prononciations de mots par des locuteurs | CC BY-SA 4.0 | **Audio des mots en, de, it** |
| [Leipzig Corpora Collection](https://wortschatz.uni-leipzig.de/en/download) | Listes de fréquence par langue, dont le luxembourgeois | CC BY 4.0 | **Fréquences et couverture** |
| [lod-anki (npm)](https://www.npmjs.com/package/lod-anki) | Export LOD vers Anki, decks calqués sur « Schwätzt Dir Lëtzebuergesch? » (INL) | GPL v3 | Comparer les choix de mots ; ne pas copier le code |
| [lod-lite / lod-extract / lod-opendata](https://github.com/robertoentringer/lod-lite) | Paquets npm d’extraction du LOD | MIT | Référence si un script Node devient nécessaire |
| [Schwätz! (p4kbf8fzyb-ship-it)](https://github.com/p4kbf8fzyb-ship-it/schwaetz) | 67 leçons A1 à B1, voix LOD, GitHub Pages | À vérifier | Inspiration pédagogique (séquence des leçons, types d’exercices) |
| [Schwätz (mengxihe)](https://github.com/mengxihe/schwaetz) | Pratique orale avec ASR luxembourgeois local et voix Piper | À vérifier | **Référence technique pour J5** |
| [letz-learn / LuxLingo](https://github.com/xblaster/letz-learn) | Progression A1 à C2 alignée CECR, Sproochentest INL, normes ZLS | À vérifier | Inspiration pour le référentiel de niveaux |
| [Letzlift](https://github.com/Mvertig0/Letzlift) | Appli A1 en français, sans serveur ni dépendance, hors ligne sur GitHub Pages | À vérifier | Preuve du déploiement ; lire le guide iOS |
| [Skola](https://github.com/h16nning/skola) | PWA flashcards React + Dexie + FSRS | AGPL-3.0 | UX seulement ; ne pas importer de code |
| [Whisper luxembourgeois ZLS](https://huggingface.co/ZLSCompLing/Whisper-Large-V3-Turbo-Luxembourgish-fp16) | ASR luxembourgeois large-v3-turbo (1,6 Go, serveur) | MIT | Option serveur J5 |
| [Modèles whisper-lb de P. Gilles](https://huggingface.co/pgilles) | Variantes tiny et medium adaptées au luxembourgeois | Voir chaque fiche | **Candidat navigateur J5** |
| [whisper-web (Transformers.js)](https://github.com/xenova/whisper-web) | Reconnaissance Whisper dans le navigateur | Voir dépôt | Gabarit d’intégration J5 |
| [Piper, voix luxembourgeoises](https://huggingface.co/rhasspy/piper-voices/tree/main/lb) | TTS local de repli | Voix : vérifier la fiche de chaque voix | Repli pour phrases IA sans audio natif |

Deux ressources sont à surveiller plutôt qu’à intégrer : le **Lëtzebuerger Grondwuertschatz A1 A2** défini en 2025 par le ZLS et l’INLL, qui deviendrait la référence officielle pour les paliers 1 et 2 s’il est publié en données ouvertes, et **LuxASR** de l’Université du Luxembourg, dont l’API est ouverte en accès limité. Le projet `lod-mcp` est enregistré comme réutilisation sur data.public.lu ; son dépôt et sa licence restent à vérifier avant usage.

## Réponses aux questions ouvertes

Chaque question du §12 du plan v1 reçoit une décision ; seules deux restent ouvertes.

| # | Question v1 | Décision |
| :-- | :-- | :-- |
| 1 | Qualité de `lb.txt` | Source secondaire seulement ; liste principale issue de Leipzig, lemmatisée, filtrée (noms propres, anglicismes, mots sans entrée LOD) |
| 2 | Règle « maîtrisé » double | FSRS seul : connu si rétention ≥ 0,9, maîtrisé si stabilité > 21 jours |
| 3 | Web Speech API `lb-LU` | Abandonnée (non privée, non hors ligne) ; Whisper local en J5 |
| 4 | Volume audio hors ligne | À mesurer sur le palier 1 ; cache du palier actif uniquement, purge des paliers non utilisés |
| 5 | iOS et IndexedDB | Installation sur l’écran d’accueil + `persist()` + export hebdomadaire proposé |
| 6 | Normalisation de la saisie | Table par langue dans le paquet ; sans diacritiques = Hard |
| 7 | Schéma suffisant pour l’allemand | Oui avec `forms` et `features` génériques dès la v1 du schéma |
| 8 | Validation du contenu IA | zod + contrôle lexical automatique + relecture par toi ; statut `draft` jusqu’à validation |
| 9 | Réutiliser Skola ou OpenSprooch | Non pour Skola (AGPL) ; OpenSprooch à vérifier |
| 10 | Sécurité des imports | Validation stricte, taille max 5 Mo, aucun HTML interprété, pas d’image distante |
| 11 | Confidentialité | Audio micro traité en mémoire, jamais stocké ; aucune donnée envoyée hors de l’appareil par défaut |

**Questions qui restent ouvertes** : la licence du dépôt (MIT recommandé pour le code, avec licences de paquets séparées), et le relecteur natif pour le luxembourgeois au-delà du LOD (un collègue luxembourgeophone suffirait pour les dialogues des thèmes).

## Sources

Pages consultées le 19 décembre 2026.

- [LOD, Linguistesch Daten (data.public.lu)](https://data.public.lu/fr/datasets/6407416d041911a8915b1071) : contenu, URL des audios, attributs de registre
- [Jeux de données LOD : API publique, Flexiounstabellen, index](https://data.public.lu/en/datasets/?tag=lod-lu)
- [lod-lite (npm), mention de la licence CC0](https://www.npmjs.com/package/lod-lite)
- [Rapport d’activité ZLS 2025 (Grondwuertschatz A1 A2)](https://gouvernement.lu/dam-assets/publications/rapport-activite/minist-culture/zls/20260224-rapport-zls-2025.pdf)
- [ts-fsrs 5.4.1, README](https://cdn.jsdelivr.net/npm/ts-fsrs@5.4.1/README.md)
- [Google Cloud, Chirp 3 : langues et statut](https://docs.cloud.google.com/speech-to-text/docs/models/chirp-3)
- [frekwencja/most-common-words-multilingual](https://github.com/frekwencja/most-common-words-multilingual)
- [wordfreq, licence des données](https://docsearch.algolia.com/mcp/docs/repo/rspeer/wordfreq)
- [Wiktionary : listes de fréquence (Leipzig CC BY 4.0, OpenSubtitles CC BY-SA 4.0)](https://en.wiktionary.org/wiki/Wiktionary%3AFrequency_lists)
- [Leipzig Corpora Collection, format des fichiers](https://www.wortschatz.uni-leipzig.de/public/documents/Format_Download_File-eng.pdf)
- [LuxASR, Université du Luxembourg](https://luxasr.uni.lu/)
- [Whisper Large V3 Turbo luxembourgeois (ZLS)](https://huggingface.co/ZLSCompLing/Whisper-Large-V3-Turbo-Luxembourgish-fp16)
- [Modèles Whisper luxembourgeois de P. Gilles](https://huggingface.co/pgilles/activity/all)
- [Transformers.js sur WebGPU](https://huggingface.co/docs/transformers.js/guides/webgpu)
- [Client-side ASR : Web Speech API et confidentialité (Fora Soft)](https://www.forasoft.com/learn/ai-for-video-engineering/articles-ai/client-side-asr-faster-whisper-wasm-browser)
- [Piper, voix luxembourgeoise (data.public.lu)](https://data.public.lu/en/datasets/lb-rhasspy-piper-female-tts-2/)
- [Skola](https://github.com/h16nning/skola)
- [WebKit, politique de stockage](https://webkit.org/?p=14403) et [WebKit bug 237350](https://bugs.webkit.org/show_bug.cgi?id=237350)
- [wiktextract](https://www.github.com/tatuylonen/wiktextract)
- [Lingua Libre (Wikipedia)](https://en.wikipedia.org/wiki/Lingua_Libre)
- [Tatoeba, téléchargements et licences](https://tatoeba.org/ca/downloads) et [Tatoeba (Wikipedia)](https://en.wikipedia.org/wiki/Tatoeba)
- `METHODE_FLASHCARDS.md` (projet « Les Langues »)
