# Guide — ajouter une nouvelle langue à l'app

Rédigé à partir de l'expérience concrète du paquet luxembourgeois (`lb-fr`).
L'architecture est **multilingue dès la conception** : le front ne connaît aucune langue,
chaque langue est un **paquet de données statique** sous `public/packs/<lang>-<source>/`,
produit par un pipeline Python hors ligne. Ajouter une langue = produire un nouveau paquet
+ l'enregistrer dans le sélecteur. Aucun changement du moteur FSRS ni de l'UI.

## 0. Vue d'ensemble du pipeline (leçons du lb)

```
content-src/words/<lang>/mots_*.txt        listes de mots ordonnées par fréquence
        │  (paliers 100 / 250 / 500 / 1000, « mot | POS » pour désambiguïer)
        ▼
adapters/<lang>.py                          interroge la source lexicale (API/dumps)
        │                                   et produit des objets du schéma pivot
        ▼
scripts/build_pack_<lang>.py                build_pack.py + spécificités langue
        │  (SENSE_OVERRIDES, FORM_LEMMA, table de normalisation, paliers, CEFR)
        ▼
public/packs/<lang>-fr/pack.json + audio/ + LICENSES.json
        │
        ├── scripts/build_themes_<lang>.py    → themes.json   (scénarios + dialogues)
        ├── scripts/build_parcours_<lang>.py  → parcours.json (unités guidées)
        └── scripts/build_translations_<lang>.py → examples_fr.json (traductions draft)
        ▼
src/App.tsx                                 ajouter la langue à AVAILABLE_LANGS
        ▼
npm test && npm run typecheck && npm run build
```

Le schéma pivot unique est `src/schema/pack.schema.json` (types TS dans `src/schema/types.ts`,
validation zod dans `src/schema/pack.ts`). **Ne jamais modifier le schéma pour une langue** :
si un besoin spécifique apparaît, l'exprimer avec les champs existants (`forms[].features`,
`register`, `status`...).

## 1. Choisir les sources (vérifier les licences AVANT tout)

| Besoin | Source type | Licence à vérifier |
|---|---|---|
| Lexique + traductions FR | dictionnaire ouvert avec API (LOD pour lb ; Wiktionary, CC-CEDICT, etc. selon la langue) | CC0 / CC-BY-SA — recopier dans `LICENSES.json` |
| Fréquences de mots | wordfrequency.info (listes par langue, zipf) | licence du site à vérifier |
| Niveaux CECR | catégories GWS du LOD, ou équivalent ; sinon estimation par rang de fréquence | — |
| Audio natif | enregistrements du dictionnaire source, radios/podcasts publics | **CC ou domaine public ou autorisation explicite uniquement** |
| Audio de secours | TTS (voix du système) | marquer `"kind": "synthetic"` dans le pack |

Règle absolue (roadmap-contenus) : **aucune récupération sans licence vérifiée**, chaque
extrait garde sa provenance dans le manifeste `LICENSES.json` du paquet. Les audios sont
**bundlés dans le dépôt** et servis en même origine (`public/packs/<lang>-fr/audio/`).

## 2. Créer les listes de mots

Créer `content-src/words/<lang>/` avec les paliers `mots_base.txt`, `mots_250.txt`,
`mots_500.txt`, `mots_1000.txt` (comme pour lb : paliers cumulés 100/250/500/1000).

Format d'une ligne (voir `parse_word_line` dans l'adaptateur) :
```
moien              ← mot seul
wéi | PRON         ← « mot | POS » pour choisir le bon homographe
# commentaire      ← lignes ignorées
```
POS normalisés : SUBST, VRB, ADJ, ADV, PRON, CONJ, PREP, NB, INTERJ, PART, ART.

**Leçon du lb** : les homographes sont le piège n°1 — prévoir la désambiguation par POS
dès la rédaction des listes, pas après.

## 3. Écrire l'adaptateur `adapters/<lang>.py`

Copier `adapters/lb.py` comme patron. Il doit exposer :

- `fetch_entry(word, pos)` → objet avec `lemma, pos, ipa, glosses_fr, examples[{text, audio}],
  audio_ogg, register, cefr`
- `parse_word_line(line)` → `(mot, pos | None)`
- Constantes `LICENSE`, `SOURCE`, `SOURCE_URL`

**Leçons du lb** :
- Sondez plusieurs identifiants (`LEMMA1..LEMMA8`) et testez la variante **sans accents**
  (strip NFD) — le LOD indexe parfois sans diacritiques.
- Reconstituez le texte des exemples partie par partie (`type: word / inflectedHeadword / text`).
- Gardez max 2 sens et 3 exemples par lexème (taille du paquet).
- Extrayez le niveau CECR des catégories (ex. `GWS A2` au LOD) ; sinon laissez `None`
  (le build applique un fallback par rang de fréquence).
- Rate-limiting poli : `time.sleep` entre les requêtes, `User-Agent` explicite, retry sur 404.

## 4. Écrire `scripts/build_pack_<lang>.py`

Copier `scripts/build_pack.py` et remplacer la partie spécifique langue :

- **`SENSE_OVERRIDES`** : `(mot, (ID_SOURCE, sous-chaîne de la glose voulue))` pour forcer
  le bon sens quand la sonde automatique prend le mauvais (ex. lb : `moien → MOIEN2`).
- **`FORM_LEMMA`** : formes fléchies fréquentes rattachées à leur lemme
  (ex. lb : `kanner → Kand`), le lemme porte alors `forms: [{form, features: {kind: "inflected"}}]`.
- **`NORMALIZATION`** : table de normalisation de la saisie, **spécifique à la langue** :
  `fold_diacritics` (ex. lb : `ë→e, é→e, ä→a, ô→o, û→u, ç→c`), `punctuation` ignorée,
  `accepted_without_diacritics: true` (réponse sans diacritiques acceptée, notée « Hard »).
- **`TIER_SIZES`** et **`cefr_from_rank()`** : paliers et niveaux CECR de repli.
- **Exclusions** : registres vulgaires (`FAM`, `VULG` pour lb) exclus du paquet.
- Validation `jsonschema` contre `src/schema/pack.schema.json` **obligatoire** en fin de build.
- Téléchargement des audios en parallèle, dédoublonnés, bundlés dans `{out}/audio/`.

Chaque lexème porte obligatoirement : `id` (préfixé `<lang>:`, ex. `lb:lod:moien2`), `lang`,
`lemma`, `pos`, `senses[].gloss_fr`, `freq.rank`, `tier`, `provenance {source, license, url}`,
`status: "draft"` tant que non relu.

Commande type :
```bash
python3 scripts/build_pack_<lang>.py --words content-src/words/<lang>/mots_base.txt ... \
                                      --out public/packs/<lang>-fr
```

## 5. Générer les contenus pédagogiques

- **`scripts/build_themes_<lang>.py`** → `themes.json` : scènes de la vie quotidienne,
  dialogues à branchements (nœuds `speaker / text_<lang> / text_fr / choices`), phrases clés,
  `word_ids` résolus contre `pack.json`. Rédiger à partir de fiches/dialogues du projet,
  validés humainement.
- **`scripts/build_parcours_<lang>.py`** → `parcours.json` : unités ordonnées
  (`kind: lesson | theme`), points de grammaire rédigés pour la langue cible.
- **`scripts/build_translations_<lang>.py`** → `examples_fr.json` : traductions FR
  cumulatives des exemples, marquées `draft` tant que non relues. Le front les applique
  par-dessus `pack.json` au chargement (`packLoader.ts`).

## 6. Enregistrer la langue dans le front

Une seule ligne dans `src/App.tsx` :
```ts
const AVAILABLE_LANGS = [{ code: 'lb', name: 'Lëtzebuergesch' }, { code: 'en', name: 'English' }] as const;
```
Le chargement est automatique : `packLoader.ts` fetch `${BASE}packs/<lang>-fr/pack.json`,
valide avec zod, charge `examples_fr.json` si présent, et construit les URLs audio
`packs/<lang>-fr/audio/<file>`.

## 7. Vérifier

```bash
npm test            # schéma, normalisation, moteur
npm run typecheck
npm run build       # build + service worker : le nouveau paquet doit être embarqué hors ligne
```

Vérifier dans le navigateur (mode avion après premier chargement) : sélecteur de langue,
session FSRS, lecture audio, thèmes, parcours, niveaux CECR sur le dashboard.

## 8. Pièges et leçons retenus du luxembourgeois

1. **Homographes** → toujours prévoir `mot | POS` dans les listes.
2. **Mauvais sens automatique** → `SENSE_OVERRIDES` avec la glose attendue.
3. **Formes fléchies fréquentes** → `FORM_LEMMA` + `forms[]` sur le lemme, sinon le mot
   n'est jamais reconnu dans les exercices de production.
4. **Doublons d'id** → dédoublonner par `id` dans le build (loggé).
5. **Registres vulgaires/familiers** → filtrer par registre, ne pas les publier dans un
   paquet destiné à l'apprentissage.
6. **CECR** → source officielle d'abord (GWS), fallback par rang de fréquence ensuite.
7. **Audio** → natif quand la source en a (LOD), sinon TTS marqué `synthetic` ; toujours
   bundlé en même origine pour le hors ligne ; les exemples sans audio restent valides.
8. **Traductions des exemples** → pipeline séparé, `fr_status: draft`, relecture humaine
   obligatoire avant `validated`.
9. **Normalisation de saisie** → chaque langue a SA table (`fold_diacritics`), testée dans
   `normalize.test.ts`.
10. **Licences** → `LICENSES.json` par paquet, affiché dans l'écran « Sources » ; aucune
    source sans licence vérifiée.
