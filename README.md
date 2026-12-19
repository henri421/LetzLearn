# LetzLearn

PWA **local-first** d'apprentissage des langues, commençant par le luxembourgeois
(puis anglais, allemand, italien). Installable sur téléphone, fonctionnelle hors ligne.

- **Moteur de répétition espacée** : FSRS via `ts-fsrs` (FSRS-6, version épinglée).
- **Carte FSRS = mot × compétence** : production FR→cible, reconnaissance cible→FR, écoute.
  Seuls les exercices de rappel actif notent FSRS.
- **Architecture multilingue dès J0** : le front ne connaît aucune langue ; chaque langue est
  un paquet de données statique (`pack.json` + audios + manifeste de licences) produit par un
  pipeline Python hors ligne (`adapters/`, `build_pack.py`).
- **Schéma pivot unique** : `src/schema/pack.schema.json` (JSON Schema, source unique),
  avec types TypeScript (`src/schema/types.ts`) et validation zod (`src/schema/pack.ts`).
- **Données 100 % locales** : IndexedDB via Dexie, export/import JSON, aucun envoi de données.

## Licence

**Tous droits réservés** — voir [LICENSE](LICENSE). Les paquets de données (`packs/`) portent
leur propre licence (CC0 pour le LOD, etc.), affichée dans l'écran « Sources » de l'app.

## Développement

```bash
npm install
npm run dev        # serveur de dev
npm test           # tests Vitest (schéma, normalisation, moteur)
npm run typecheck  # vérification TypeScript
npm run build      # build de production + service worker PWA
```

## Structure

```
src/
  schema/    schéma pivot : JSON Schema + types TS + zod
  db/        Dexie (cartes FSRS, review logs, journal de pratique, méta)
  engine/    enveloppe ts-fsrs, normalisation de saisie par langue
  App.tsx    écran d'accueil (sélecteur de langue, session du jour)
content-src/ sources brutes : listes de mots, fiches PDF, mini-dialogues
docs/        plans v1 (pré-audit) et v2 (audité, référence)
adapters/    adaptateur lb (API LOD, CC0) — scripts/build_pack.py génère le paquet
scripts/     build_pack.py, build_themes.py, build_parcours.py, build_translations.py
public/packs/ paquets générés : pack.json (311 lexèmes) + audio/ + themes.json + parcours.json + LICENSES.json
```

Le plan de référence est [docs/plan-v2-audite.md](docs/plan-v2-audite.md).
