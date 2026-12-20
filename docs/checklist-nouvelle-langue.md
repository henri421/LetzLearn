# Checklist — mise en route d'une nouvelle langue

À cocher dans l'ordre. Basé sur le guide complet (`docs/guide-nouvelle-langue.md`)
et l'expérience du paquet luxembourgeois.

## Sources et licences
- [ ] Dictionnaire/source lexicale choisi, licence vérifiée et notée
- [ ] Corpus de fréquences choisi (wordfrequency.info ou équivalent), licence vérifiée
- [ ] Source audio identifiée : natif (licence CC/DP/autorisation) et/ou TTS de secours
- [ ] Sources « moins académiques » (radio, podcasts) : licence de chaque extrait vérifiée

## Contenus bruts
- [ ] `content-src/words/<lang>/mots_base.txt` + `mots_250/500/1000.txt` rédigés
      (paliers cumulés 100/250/500/1000)
- [ ] Homographes marqués `mot | POS`
- [ ] Fiches / mini-dialogues rédigés pour les thèmes et le parcours

## Pipeline
- [ ] `adapters/<lang>.py` écrit (fetch_entry + parse_word_line + LICENSE/SOURCE/SOURCE_URL)
- [ ] `scripts/build_pack_<lang>.py` adapté : SENSE_OVERRIDES, FORM_LEMMA, NORMALIZATION
      (fold_diacritics de la langue), TIER_SIZES, cefr_from_rank, exclusions de registres
- [ ] Build lancé → `public/packs/<lang>-fr/pack.json` + `audio/` + `LICENSES.json`
- [ ] Validation jsonschema du schéma pivot : OK
- [ ] Audios téléchargés et dédoublonnés ; vérifier la lecture d'au moins 10 fichiers
- [ ] `build_themes_<lang>.py` → `themes.json` (word_ids résolus contre pack.json)
- [ ] `build_parcours_<lang>.py` → `parcours.json`
- [ ] `build_translations_<lang>.py` → `examples_fr.json` (statut draft)

## Front
- [ ] Langue ajoutée à `AVAILABLE_LANGS` dans `src/App.tsx`
- [ ] Test de `normalize` pour la table de la langue (`normalize.test.ts`)
- [ ] `npm test` : OK
- [ ] `npm run typecheck` : OK
- [ ] `npm run build` : OK, paquet embarqué dans le service worker

## Recette manuelle (téléphone, hors ligne après 1er chargement)
- [ ] Langue visible dans le sélecteur
- [ ] Session FSRS du jour fonctionne (production, reconnaissance, écoute)
- [ ] Audio natif lu ; fallback synthétique si prévu
- [ ] Thèmes et dialogues affichés, branchements fonctionnels
- [ ] Parcours guidé visible avec déblocage
- [ ] Niveaux CECR et barres de progression sur le dashboard
- [ ] Écran « Sources » affiche les licences du paquet

## Publication
- [ ] Nom de marque et icônes à jour (`docs/identite-marque.md`)
- [ ] Traductions des exemples relues → `fr_status: "validated"`, lexèmes relus → `status: "validated"`
