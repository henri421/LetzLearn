# Feuille de route — parcours guidé (à la manière de Duolingo)

Note enregistrée le 19 déc. 2026 (à compte de Henri) : prévoir un **parcours structuré**
(unités ordonnées, progression avec déblocage, comme Duolingo), en complément du mode
libre (session FSRS + thèmes). Source de séquencement : fiches semaines 1–2
(`content-src/fiches/`) + thèmes. À concevoir après les thèmes interactifs.

# Feuille de route — UI

Note enregistrée le 19 déc. 2026 (à compte de Henri) :
- **Version de base** : thème clair, fond blanc, cartes rectangulaires à bords arrondis,
  design minimaliste et très lisible, dans l'esprit des dashboards épurés (ex. Suunto).
- **Version ultérieure** : thème sombre (dark mode), à ajouter ensuite.

# Feuille de route — contenus au-delà du LOD (à partir de J2/J4)

Note enregistrée le 19 déc. 2026 (à compte de Henri) : après la v1 (LOD, luxembourgeois
académique), il faudra des ressources **moins académiques** : de vraies personnes qui
parlent la langue de tous les jours.

## Sources envisagées
- Radios luxembourgeoises (RTL.lu et autres flux publics), podcasts, discussions.
- Vidéos/audios YouTube ou autres plateformes **uniquement cuando la licence le permet**
  (CC, domaine public, autorisation explicite) — vérifier la licence de chaque source
  avant toute récupération.

## Cas d'usage prévus
- Exercices type **discussion** : écouter un extrait, comprendre (QCM), répéter,
  s'entraîner à prononcer.
- Transcription + alignement éventuel (Whisper local, voir plan v2 J5).

## Règles
- Aucune récupération sans vérification de licence ; chaque extrait garde sa provenance
  et sa licence dans le manifeste (`LICENSES.json` du paquet).
- Audios servis en même origine (bundlés dans le dépôt), comme pour le LOD.
- Contenu marqué `draft` tant que non relu ; validation lexicale automatique contre
  l'index de la langue (plan v2, § corrections de conception n°8).
