# Plan : PWA d'apprentissage du luxembourgeois (v1, pré-audit)

> **Statut** : plan de conception consolidé après recherche web/GitHub. Aucun code écrit.
> **Objectif de ce document** : spécification de référence pour (1) un audit par un tiers (Claude), puis (2) un agent de développement.
> **Contexte** : fiches existantes en `.md` + paquets Anki déjà générés avec Claude ; données déjà partiellement extraites du LOD.

---

## 0. Résumé exécutif

PWA **local-first**, installable sur téléphone, pour apprendre le luxembourgeois en commençant par **les mots les plus fréquents** (paliers 100/200/300… jusqu'à 1000), avec :
- un **moteur de répétition espacée moderne** : **FSRS** via la lib TypeScript `ts-fsrs` (à réutiliser, ne pas réinventer SM-2) ;
- des **fiches riches** (mot, traduction, IPA, phrase d'exemple, **audio officiel du LOD**, domaine, rang de fréquence) ;
- des **exercices variés** générés à partir des données (flashcards, quiz, phrases à trous, ordre des mots, écoute, prononciation, dialogues de mise en situation) ;
- des **thèmes = scénarios de vie réelle** (contexte + vocabulaire + dialogue + grammaire), pas des catégories creuses ;
- des **dashboards** : progression globale dans la langue (paliers de fréquence), % par thème, conjugaison/grammaire, mots faibles ;
- une **boucle IA** : export des données d'entraînement (échecs, mots faibles) → agent IA génère de nouveaux exercices/contenus → import ;
- une architecture **multi-langues** dès le départ (luxembourgeois d'abord, puis allemand, italien, anglais).

**Décisions clés validées par la recherche** (voir §9 pour les sources) :
1. Les données linguistiques et **audios du LOD sont en licence CC0** (open data) : réutilisables, y compris commercialement, dans l'appli. Mention de la source recommandée.
2. **`ts-fsrs`** (FSRS, open-spaced-repetition) est le moteur SRS de référence en TypeScript ; il existe aussi une implémentation minimale (`simple-ts-fsrs`).
3. Il existe une **liste des 5000 mots les plus fréquents en luxembourgeois** (`frekwencja/most-common-words-multilingual`, fichier `lb.txt`), et des générateurs de listes de fréquence réutilisables (`hermitdave/FrequencyWords`, `rspeer/wordfreq`, `orgtre/top-open-subtitles-sentences`).
4. **Google Cloud Speech-to-Text supporte `lb-LU`** (modèle chirp) : la vérification de prononciation automatique en luxembourgeois est possible, mais payante et nécessite un petit backend (clé jamais côté client).
5. Une **communauté existe déjà** autour de l'apprentissage du luxembourgeois (Letzlift, Schwätz, Letz-learn, Luxki, OpenSprooch) et autour de PWAs de flashcards local-first (Skola, spaced-learning) : à étudier, s'inspirer, éventuellement contribuer plutôt que dupliquer.

---

## 1. Vision, objectifs et non-objectifs

### 1.1 Vision
Apprendre **vraiment** le luxembourgeois avec un outil beau, sobre et efficace, dont le contenu (données + exercices) est généré/maintenu avec l'aide d'agents IA, et réutilisable pour d'autres langues.

### 1.2 Objectifs
- Usage personnel d'abord (Henri, apprenant francophone, niveau débutant, cible Sproochentest/INL A1-A2 à terme), puis partage.
- Fonctionner **hors ligne** sur téléphone (local-first, IndexedDB).
- Hébergé sur **GitHub** (Pages), code open source.
- Maximiser la **compréhension rapide** : priorité absolue aux mots les plus fréquents.

### 1.3 Non-objectifs (v1)
- Pas de gamification envahissante (pas de mascotte, pas de vies, pas de classements).
- Pas de compte utilisateur / serveur obligatoire (les données vivent dans le navigateur ; sync optionnelle plus tard).
- Pas de TTS maison : on utilise les audios du LOD.
- Pas de reconnaissance vocale avancée au lancement (voir §7, phase optionnelle).

### 1.4 Philosophie UI
- Épuré, couleurs douces, typographie lisible (min. 16px), gros boutons tactiles.
- Feedback positif **dosé** : micro-animations ✅/❌, jauges de progression, séries discrètes. Pas de dopamine criarde.
- Mobile-first : conçu pour 10 minutes par jour dans les transports.

---

## 2. Approche pédagogique

### 2.1 Paliers de fréquence (le cœur)
- Palier 1 : **100 mots** les plus fréquents → ~10-15 % de compréhension courante.
- Palier 2 : **200 mots** (~25-30 %).
- Palier 3 : **300 mots** (~40-50 %).
- Puis 500, puis **1000** (préparer la structure dès le départ).
- Source des rangs : liste `lb` de `frekwencja/most-common-words-multilingual` (5050 mots), croisée avec `FrequencyWords` (OpenSubtitles) si besoin, puis **enrichie manuellement/par IA** (traduction, exemple, catégorie).
- Le dashboard affiche : "Tu connais 130/200 mots les plus utilisés" + jauge + estimation de couverture corpus.

### 2.2 Répétition espacée (SRS)
- Moteur : **FSRS** via `ts-fsrs` (état de l'art, battu SM-2 dans les benchmarks ; utilisé par Anki récent).
- Chaque carte a un état FSRS : `new → learning → review → relearning`, avec stabilité/difficulté/rétention.
- L'utilisateur note ses réponses (Again / Hard / Good / Easy), ou l'appl le déduit du type d'exercice (erreur = Again, hésitation = Hard, etc.).
- Les **review logs** sont stockés en local et exportables (CSV compatible FSRS/Anki) → servent aussi à l'entraînement des paramètres FSRS de l'utilisateur plus tard.

### 2.3 Thèmes = mises en situation
- **Rejeté** : les thèmes creux "Vacances / Nourriture / Famille" avec de simples listes de mots.
- **Retenu** : un thème = un **scénario de vie réelle** contenant :
  1. un contexte ("Tu es dans un café à Luxembourg-Ville...") ;
  2. le vocabulaire lié (liens vers les fiches) ;
  3. des phrases clés ;
  4. un **dialogue interactif** (l'appli joue le serveur, l'utilisateur choisit/rédige/prononce) ;
  5. des points de grammaire intégrés au contexte ;
  6. des exercices de prononciation sur les phrases du dialogue.
- Exemple "Au restaurant" : contexte restaurant ; vocabulaire (Menu, Bestellung, Rechnung, Zalot...) ; phrases clés ("Ech hätt gär...", "Wat hutt Dir fir...?") ; dialogue serveur/client à embranchements ; grammaire (articles, formules de politesse).
- Les thèmes sont produits **avec l'IA puis validés humainement** (voir §8).

### 2.4 Règle de maîtrise
- Un mot est **"maîtrisé"** à un instant t si : au moins 2 types d'exercices différents réussis **et** carte FSRS en état `review` avec intervalle ≥ N jours (proposition : 7).
- Le % d'un thème = exercices réussis / exercices totaux du thème, pondéré éventuellement par la fraîcheur SRS.
- **Question d'audit** : cette règle double (compteur + SRS) est-elle nécessaire ou le SRS suffit-il à définir "connu" ?

---

## 3. Modèle de données

### 3.1 Principes
- **Agnostique de la langue** : tout est dans des "decks" identifiés par `language` + `source_language` (langue d'apprentissage de l'utilisateur, p.ex. le français).
- Versionné (`schema_version`) pour permettre les migrations.
- Stockage local : **IndexedDB** (via Dexie.js recommandé) + export/import JSON.
- Identifiants stables : `word_id = langue + slug du mot` pour survivre aux mises à jour de deck.

### 3.2 Schémas

**Deck** (un fichier `deck.json` par langue) :
```json
{
  "schema_version": 1,
  "language": "lb",
  "source_language": "fr",
  "name": "Lëtzebuergesch (FR)",
  "words": [ /* Word[] */ ],
  "themes": [ /* Theme[] */ ],
  "grammar_points": [ /* GrammarPoint[] */ ],
  "verbs": [ /* VerbConjugation[] */ ]
}
```

**Word** :
```json
{
  "id": "lb-moien",
  "word": "Moien",
  "translation": "Bonjour (jusqu'au soir), salut",
  "ipa": "[ˈmɔɪ̯ən]",
  "pos": "expression",
  "gender": null,
  "category": "salutations",
  "frequency_rank": 12,
  "examples": [
    {
      "text_lb": "Moien! Wéi geet et dir?",
      "text_fr": "Bonjour ! Comment ça va ?",
      "audio_source": "lod://example/ffe70832cd99be656a5177023a680a7b"
    }
  ],
  "audio_source": "lod://lemma/moien",
  "tags": ["oral", "formel"],
  "cefr": "A1"
}
```

**Theme** (mise en situation) :
```json
{
  "id": "theme-restaurant",
  "title": "Au restaurant",
  "context": "Tu es dans un restaurant à Luxembourg-Ville. Le serveur arrive.",
  "word_ids": ["lb-menu", "lb-bestellung", "lb-rechnung"],
  "key_phrases": ["lb-ech-hatt-gar", "lb-wat-hutt-dir"],
  "dialogue": {
    "nodes": [
      {
        "id": "n1",
        "speaker": "server",
        "text_lb": "Gudden Owend! Wéi kann ech hëllefen?",
        "text_fr": "Bonsoir ! Comment puis-je aider ?",
        "options": [
          { "text_lb": "Ech hätt gär een Menu.", "correct": true, "feedback": "Parfait." },
          { "text_lb": "Ech sinn e Rechnung.", "correct": false, "feedback": "Presque... on dit 'Ech sinn d'Rechnung' ? Non : reformule avec 'hätt gär'." }
        ]
      }
    ]
  },
  "grammar_point_ids": ["gp-articles-masc"],
  "exercises": ["ex-t1", "ex-t2"]
}
```

**Exercise** (généré ou écrit, référencé par thème ou par mot) :
```json
{
  "id": "ex-t1",
  "type": "cloze",
  "word_id": "lb-ech-hatt-gar",
  "prompt": "Complète : « Ech _____ gär een Menu. »",
  "answer": "hätt",
  "distractors": ["hunn", "sinn"],
  "hint": "Politesse : conditionnel de 'hunn' (avoir)."
}
```
Types : `flashcard`, `translate_lb_fr`, `translate_fr_lb`, `cloze`, `word_order`, `listen_choose` (audio → mot), `listen_type`, `pronounce`, `dialogue`, `conjugate`, `match_image` (plus tard).

**ReviewLog** (SRS) :
```json
{
  "card_id": "lb-moien",
  "reviewed_at": "2026-12-19T18:03:00Z",
  "exercise_type": "cloze",
  "rating": "Good",
  "state_before": "Learning",
  "state_after": "Review",
  "scheduled_days": 4,
  "elapsed_ms": 3200
}
```

**GrammarPoint / VerbConjugation** :
```json
{
  "id": "gp-articles-masc",
  "title": "Articles définis masculins",
  "explanation_fr": "den / e : de Mann, e Mann...",
  "example_word_ids": ["lb-mann"],
  "exercise_ids": ["ex-g1"]
}
```
```json
{
  "id": "verb-hunn",
  "infinitive": "hunn",
  "translation": "avoir",
  "tenses": {
    "present": { "ech": "hunn", "du": "hues", "hien/hatt": "huet", "mir": "hunn", "dir": "hutt", "si": "hunn" },
    "passe_compose": { "...": "..." }
  },
  "mastered": { "present": false, "passe_compose": false }
}
```

### 3.3 Progrès utilisateur (local, séparé du contenu)
```json
{
  "card_states": { "lb-moien": { "fsrs_state": "...", "mastered": true } },
  "theme_progress": { "theme-restaurant": { "exercises_done": 14, "exercises_total": 20, "success_pct": 70 } },
  "streak": { "current": 5, "best": 12 },
  "time_minutes_this_week": 140
}
```

---

## 4. Sources de données (toutes identifiées et vérifiées)

### 4.1 LOD (Lëtzebuergeschen Online Dictionnaire) — source officielle
- **Licence : CC0** (dataset publié sur data.public.lu, "Lëtzebuerg Online Dictionnaire (LOD) - Linguistesch Daten"). Réutilisation et redistribution autorisées, y compris commerciale. Bonne pratique : créditer "Source : LOD / Zenter fir d'Lëtzebuergesch Sprooch" et linker vers lod.lu.
- **Contenu dispo** : définitions multilingues, exemples, proverbes, synonymes, **IPA**, **audios de prononciation**, catégories (animaux, métiers, véhicules, fruits & légumes...), tables de flexion (séparées).
- **API + dumps** : le dataset complet alimente l'API de lod.lu ; audios des lemmes sous `https://lod.lu/uploads/OGG/{id}.ogg` (ou `/AAC/{id}.m4a`), nom de fichier = ID de l'entrée. Chaque phrase d'exemple enregistrée a une ID → fichier `.ogg`/`.m4a` correspondant ; un CSV de correspondance (texte, ID, article LOD, voix H/F) est fourni.
- **→ Action agent** : écrire un script d'extraction (Node) qui, pour chaque mot du palier, récupère depuis le LOD : traduction FR, IPA, phrase d'exemple + ID audio, catégorie. Stocker l'**URL source** dans `audio_source` plutôt que de dupliquer les fichiers au début ; bundle des .ogg pour l'offline dans un second temps.
- **Raccourci possible** : le projet **lod-mcp** (OpenSprooch) expose le LOD à un assistant IA via MCP ; utile pour la génération/validation de contenu par un agent.

### 4.2 Listes de fréquence
- `frekwencja/most-common-words-multilingual` : **5050 mots les plus fréquents pour 109 langues, dont le luxembourgeois (`lb.txt`)** (source wordfrequency.info). → base des paliers 1 à 5.
- `hermitdave/FrequencyWords` : listes OpenSubtitles (parlé, utile pour le language vivant).
- `rspeer/wordfreq`, `orgtre/top-open-subtitles-sentences` (phrases les plus fréquentes), `natema/wordhoard` (fréquence + POS + genre + CEFR, multilingue) : pour enrichir et pour les **autres langues** plus tard.
- **→ Action agent** : palier 1 = items 1-100 de `lb.txt` traduits et enrichis (trad FR, catégorie, exemple) avec validation LOD + humaine. Ne jamais publier un mot non vérifié.

### 4.3 Héritage existant
- Fiches `.md` + decks Anki existants (déjà produits avec Claude) : script de conversion vers `deck.json` (CSV/TSV Anki importable aussi, voir §8.4 pour la rétrocompatibilité).
- Le paquet **Luxki** (Anki, francophones apprenant le luxembourgeois, avec audio et attention à la propriété intellectuelle) : source d'inspiration pour le contenu, à ne pas copier tel quel (vérifier sa licence avant).

---

## 5. Moteur d'exercices

### 5.1 Génération
- **Déterministe depuis les données** : chaque `Word` avec ≥1 exemple peut générer automatiquement : flashcard (2 sens), traduction (2 sens), cloze (masquer le mot dans l'exemple), word_order (mélanger les tokens), listen_choose/listen_type (via l'audio LOD).
- **Écrits à la main / par IA** : dialogues de thèmes, exercices de conjugaison, pièges classiques (confusions FR/LB).
- Un générateur `build-exercises.ts` produit les exercices au build ou à l'import (pas à runtime), pour garder le runtime simple et testable.

### 5.2 Session de révision (algorithme de file)
- Mélange : cartes **dues aujourd'hui** (FSRS) + **nouvelles cartes** du palier actif (quota/jour, proposition : 10 nouvelles, config 5-20) + cartes en erreur récente.
- Interleaving : ne pas faire 10 clozes d'affilée ; alterner les types.
- Fin de session : résumé (réussites, mots faibles, temps) + mise à jour des dashboards.

### 5.3 Correction bienveillante
- Réponse fausse → montrer la bonne réponse + l'exemple + jouer l'audio ; la carte revient dans la session (mark Again).
- Saisie libre : normalisation (minuscules, ponctuation, tréma/umlauts, ß=s, é=e acceptés ?) ; définir une table de correspondances LB (p.ex. "Moien" vs "moien"). **Question d'audit** : tolérance aux accents en saisie (recommandation : accepter sans accents mais afficher la forme correcte).

---

## 6. Dashboards (3 niveaux, mobile-first)

### 6.1 Global : "Où j'en suis dans la langue"
- Jauges par palier : "Palier 1 : 84/100 mots" ; "Palier 2 : 12/200".
- **Couverture estimée** : % du corpus courant couvert par les mots maîtrisés (calculable depuis les fréquences, affichage "≈ 18 % des mots d'une conversation").
- Vue "Top 500/1000" : liste triable (rang, mot, traduction, statut) avec filtre "à revoir aujourd'hui".
- Streak, temps cette semaine, cartes dues aujourd'hui/7 jours.

### 6.2 Par thème
- Chaque thème : % réussite (exercices faits & réussis), statut (non commencé / en cours / maîtrisé / à rafraîchir), dernière révision.
- Points faibles du thème : mots les plus ratés.

### 6.3 Conjugaison & grammaire
- Matrice verbes × temps : ✓ connu / ~ en cours / ✗ inconnu (présent, passé composé, futur, impératif...).
- Points de grammaire : acquis / en cours, avec % d'exercices réussis.
- Suggestions : "Tu rates souvent 'hunn' au passé → révision ciblée".

---

## 7. Prononciation (architecture par phases)

**Principe** : la référence audio est **toujours l'enregistrement officiel du LOD** (voix natives). La vérification de la voix de l'utilisateur se fait par **transcription** (speech-to-text) puis comparaison au texte attendu.

| Phase | Solution | Coût | Précision | Notes |
|---|---|---|---|---|
| **P0 (MVP)** | Écoute LOD + répétition libre, auto-évaluation ("Je l'ai bien dit ?") | 0 | subjective | Zéro dépendance, disponible offline |
| **P1** | **Web Speech API** (`SpeechRecognition`, `lang='lb-LU'`) | 0 | moyenne | Support lb non garanti selon navigateur (Chrome/serveurs Google souvent OK, iOS non) ; prévoir détection + fallback gracieux vers P0. Toujours côté client, pas de clé |
| **P2 (option)** | **Google Cloud Speech-to-Text V2, `lb-LU` (chirp)** | ~0,024 $/min après quota gratuit | élevée + score de confiance | Nécessite un **micro-backend** (Cloud Function / Netlify Function) : la clé API ne doit JAMAIS être dans le front. GitHub Pages ne pouvant pas héberger de backend, ajouter une fonction serverless + un `flag` client pour activer |

- **Comparaison** : transcript normalisé (minuscules, sans ponctuation) vs. texte attendu normalisé → match exact = ✅ ; distance d'édition faible = "presque" ; sinon ❌ + rejouer l'audio LOD.
- Les résultats de prononciation alimentent le ReviewLog (type `pronounce`) et le dashboard.
- **Audio de l'utilisateur jamais stocké** (traité en mémoire, jeté après transcription) : point privacy à afficher dans l'UI.

---

## 8. Boucle IA (génération de contenu + personnalisation)

### 8.1 Export d'entraînement
- Bouton "Exporter mes données d'entraînement" → JSON/Markdown dans le presse-papiers ou fichier : mots ratés (top N par nombre d'échecs), confusions récurrentes, stats par catégorie/temps, cartes bloquées en `relearning`.
- Format conçu pour être **collé directement dans un prompt** d'agent (Vibe/Claude).

### 8.2 Génération assistée
- Templates de prompts versionnés dans le repo (`prompts/`) : "génère un thème 'Au marché' (dialogue 6 nœuds, 10 mots du palier 2, 2 points de grammaire) au format JSON du schéma v1", "génère 15 clozes sur mes mots faibles suivants : ...", "génère la conjugaison présente de ces 20 verbes".
- L'agent (ou lod-mcp pour interroger le LOD en direct) produit du JSON ; un **validateur de schéma** (zod/ajv) refuse tout contenu non conforme ; validation humaine avant merge.

### 8.3 Import
- Colle le JSON généré → l'appli affiche un diff (nouvelles cartes, exercices ajoutés) → import en un clic.

### 8.4 Interopérabilité Anki
- Import : CSV/TSV Anki (2+ colonnes) → fiches. Export : le deck en TSV/CSV compatible import Anki (et review logs FSRS au format reconnu). Le `.apkg` (ZIP+SQLite) n'est pas nécessaire au MVP ; des convertisseurs existent si besoin.

---

## 9. État de l'art / inspiration (recherche GitHub & web)

À étudier avant de coder, et à créditer s'il y a réutilisation :

**Moteur SRS**
- `open-spaced-repetition/ts-fsrs` — FSRS en TypeScript (ESM/CJS/UMD), scheduler par défaut FSRS-7 ; benchmark communautaire `srs-benchmark`. **Choix recommandé.**
- `AustinShelby/simple-ts-fsrs` — implémentation FSRS minimale si on veut éviter les dépendances.

**PWAs local-first proches du projet**
- `h16nning/skola` — PWA de flashcards SRS, local-first (IndexedDB), design soigné, open source. **La plus proche de l'esprit "belle UI + local-first" ; lire son code.**
- `AntoineOparin/spaced-learning` — PWA local-first + sync Cloudflare Workers/D1, utilise `ts-fsrs`, cloze parsing. Bonne référence d'architecture sync.
- `pretzelai/openlingo` — plateforme d'apprentissage de langues open source (tuteur IA, SM-2, contenu en Markdown + frontmatter YAML, 15+ langues). Référence pour le format de contenu versionné.
- `affromero/Sotto` — auto-hébergé, BYOK, SM-2, écoute adaptative. Référence "pédagogie > gamification".

**Luxembourgeois spécifiquement**
- `Mvertig0/Letzlift` — appli A1 en français, déployée sur GitHub Pages, formulaires d'ajout de mots avec cloze. Preuve que le déploiement GH Pages fonctionne pour ce use case.
- `p4kbf8fzyb-ship-it/schwaetz` — Duolingo-like LB A1-B1, **voix réelles du LOD**, 4 langues.
- `xblaster/letz-learn` — Duolingo-like LB A1-C2 (CECR, Sproochentest INL, normes ZLS). Référence pour l'alignement CECR/INL.
- `antoinetzst/Luxki` — deck Anki LB pour francophones avec audios, attention aux droits. Inspiration contenu + preuve de la valeur des audios LOD.
- `opensprooch.lu` / `OpenSprooch` — outils libres MIT : Audio-Sync (écoute/répétition), LODVault (extension), **lod-mcp (serveur MCP qui connecte le LOD à un assistant IA)**. À réutiliser pour la génération de contenu.
- Topic GitHub `letzebuerger-online-dictionnaire` : packages NPM d'extraction des données et audios du LOD.

**Données**
- Dataset LOD sur data.public.lu (CC0) : données linguistiques + IPA + audios + API.
- `frekwencja/most-common-words-multilingual` (lb.txt, 5050 mots), `hermitdave/FrequencyWords`, `rspeer/wordfreq`, `orgtre/top-open-subtitles-sentences`, `natema/wordhoard`.
- Google Cloud STT V2 : langues supportées incluent `lb-LU` (modèle chirp).

**Conclusion de la recherche** : rien ne combine exactement **fréquence par paliers + FSRS + thèmes-scénarios + audio LOD + boucle IA + multi-langues** dans une PWA local-first ; mais chaque brique existe et est réutilisable. Le projet est donc une **intégration** de briques éprouvées, pas une invention de zéro.

---

## 10. Architecture technique

### 10.1 Stack (proposition)
- **Vite + React + TypeScript** (ou Preact pour le poids ; question d'audit).
- **Tailwind CSS** pour le design système.
- **Dexie.js** (IndexedDB) pour : cards, review logs, progress. Contenus (deck) servis en JSON statique préchargé.
- **`ts-fsrs`** pour l'ordonnanceur.
- **PWA** : manifest + service worker ( Workbox ou `vite-plugin-pwa`), cache des .ogg des mots appris.
- **Zod** pour valider les imports (decks, exercices IA).
- Tests : Vitest (moteur SRS + générateurs + normalisation).

### 10.2 Déploiement
- GitHub Actions → GitHub Pages (statique). Domaine : GitHub Pages suffit ; prévoir HTTPS obligatoire pour micro + service worker.
- Plus tard (phase P2 prononciation ou sync) : fonction serverless (Netlify/Cloudflare) avec la clé API côté serveur uniquement.

### 10.3 Répo
```
/ (app)
  src/
    engine/        (fsrs wrapper, session queue, exercise generators)
    data/          (deck JSON par langue)
    components/    (UI)
    db/            (Dexie schemas)
  scripts/         (extract-LOD, build-deck, build-exercises, anki-import/export)
  prompts/         (templates de prompts pour agents IA)
  docs/            (ce plan, schémas, décisions)
```

---

## 11. Périmètre et jalons

### J0 — Fondations (audit en cours)
1. Audit de CE document par Claude → corrections.
2. Script `extract-LOD.ts` (mots du palier 1 + traductions + IPA + exemples + URL audios).
3. `deck.json` palier 1 (100 mots) validé humainement.

### J1 — MVP (la boucle d'apprentissage)
- Import deck + IndexedDB ; flashcards avec audio LOD (P0 prononciation) ; quiz traduction (2 sens) ; cloze ; FSRS via ts-fsrs ; session quotidienne (dues + nouvelles) ; dashboard paliers minimal ; PWA installable offline ; export des review logs.
- **Critère de sortie** : Henri fait sa révision quotidienne sur son téléphone, offline, pendant 2 semaines, sans Anki.

### J2 — Thèmes & dashboards
- Thèmes-scénarios (5 thèmes A1 : salutations, café/restaurant, transports, courses, petite conversation) ; word_order, listen_choose ; dialogue interactif ; dashboards thèmes + conjugaison/grammaire ; export "données d'entraînement" pour IA.

### J3 — Boucle IA & paliers suivants
- Import d'exercices générés par IA (validateur zod) ; paliers 2-3 (200/300 mots) ; interop TSV Anki.

### J4 — Prononciation & partage (optionnel)
- Web Speech API avec fallback (P1) ; serverless + Google STT lb-LU (P2) ; partage de decks (URL/QR ou fichier) ; sync multi-appareils (modèle spaced-learning/Cloudflare) ; autres langues (de, it, en) via le même pipeline.

---

## 12. Risques et questions ouvertes (pour l'audit)

1. **Qualité de la liste de fréquence LB** : `lb.txt` (wordfrequency.info/OpenSubtitles) contient-t-il des anglicismes/nom propres à filtrer ? Filtre nécessaire + validation.
2. **Règle "maîtrisé"** : compteur d'exercices vs. état FSRS — garder les deux ou simplifier ?
3. **Web Speech API `lb-LU`** : support réel par navigateur à tester tôt (P1) ; prévoir détection propre.
4. **Volume audio offline** : 100 .ogg ≈ combien de Mo ? Stratégie de cache progressive (cache à la demande vs. bundle) ?
5. **iOS** : IndexedDB persistant ? (risque d'éviction ; prévoir export fréquent + `navigator.storage.persist()`).
6. **Saisie libre en luxembourgeois** : table de normalisation à définir (ä/ö/ü, ë, accents français).
7. **Multi-langues** : le schéma deck est-il vraiment suffisant pour l'allemand (déclinaisons !) ? Prévoir `inflection` générique dès la v1 du schéma ?
8. **Boucle IA** : seuil de validation humaine ; qui signe le contenu avant merge ?
9. **Existants** : réutiliser/contribuer à Skola ou OpenSprooch plutôt que repartir de zéro ? (Non-bloquant : les licences semblent permissives, à vérifier.)
10. **Sécurité** : import de JSON tiers → validation zod stricte, pas d'évaluation dynamique, taille max, sandbox des images.
11. **Confidentialité** : audio micro jamais stocké ; données 100 % locales ; dire le clairement dans l'UI.

---

## 13. Consignes pour l'agent développeur

- Lire CE document en entier, puis §9 (existant) avant d'écrire du code : réutiliser `ts-fsrs` et les patterns de Skola/spaced-learning.
- Ne jamais coder un moteur SRS maison.
- Toute donnée linguistique doit être sourcée (LOD ou liste de fréquence) et validée ; pas de contenu "inventé" non marqué `draft`.
- Schéma d'abord : écrire les types TypeScript + la validation zod AVANT l'UI.
- Travailler par jalons (§11) ; ne pas anticiper J2 dans J1.
- À la fin de chaque jalon : checklist de critères de sortie + test manuel sur mobile réel (iOS + Android).
- Les questions bloquantes vont dans §12 avec une proposition de réponse, pas d'attente passive.

---

## Annexe A — Parcours utilisateur type (référence UX)

1. Ouverture : "Bonjour ! 12 cartes dues aujourd'hui, 3 nouvelles." → bouton "Commencer".
2. Flashcard audio : "Moien" 🔊 → l'utilisateur se souvient → "Good".
3. Cloze : "Ech ___ gär een Bier." → tape "hätt" → ✅ + exemple + audio.
4. Mauvaise réponse : ❌ → bonne réponse + explication 1 ligne + la carte revient dans 5 min.
5. Fin de session : résumé (12/14, 2 cartes à revoir, 6 min) → jauge Palier 1 +1 mot.
6. Dashboard : courbe de couverture, matrice conjugaison, bouton "Exporter pour l'IA".