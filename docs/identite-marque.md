# Identité de marque et logo — proposition

Note du 19 déc. 2026 : le nom **LetzLearn** est déjà pris par une app sur l'App Store iOS.
Il faut donc une nouvelle identité avant toute publication iOS/Android. Ce document
propose un nom, un concept de logo et des spécifications d'icône. Rien n'est figé :
à discuter et valider avant de produire les assets graphiques.

## 1. Nom proposé

### Recommandé : **Wierder**
- « Wierder » = « mots » en luxembourgeois — clin d'œil à la première langue de l'app
  et à l'origine du projet, tout en restant compréhensible pour un public francophone.
- Court (6 lettres), prononçable en français (« vi-er-der »), domaine probablement libre.
- Accroche : « Apprendre une langue, un mot à la fois. » / « Every word counts. »

### Alternatives
| Nom | Idée | Pourquoi / pourquoi pas |
|---|---|---|
| **Sprooch** | « langue » en luxembourgeois | Même esprit que Wierder, plus directement « multilingue » ; à vérifier côté App Store |
| **Klang** | « son » en allemand/luxembourgeois | Met en avant l'audio (le vrai nerf de l'app selon les priorités) ; risque de confusion avec des apps musique |
| **Babbel** / **Lingua** / **Polyglot** | noms génériques évocateurs | **Évités** : déjà des marques déposées connues |

**Vérification obligatoire avant choix définitif** : recherche sur l'App Store, Google Play,
INPI / EUIPO (classes 9 et 41) et disponibilité du domaine (`wierder.app`, `wierder.eu`...).

## 2. Concept de logo

Concept « bulle multilingue » :

- Une **bulle de dialogue arrondie** (forme de goutte/arrondie, couleur principale) contenant
  **trois lettres de trois alphabets différents** (ex. « ä », « ñ », « ł ») ou un « a/文/α »,
  symbolisant l'apprentissage de plusieurs langues.
- Variante minimaliste : bulle avec **trois points** qui sont en réalité des lettres
  miniatures — lisible même en 16 px.
- Le logo doit fonctionner en **monochrome** (icône maskable, notifications).

### Palette proposée
- **Primaire** : indigo profond `#3B4CC0` (confiance, apprentissage) — ou vert sapin
  `#1F7A5C` si l'on veut démarquer l'app des apps « tech » bleues.
- **Accent** : corail/orangé `#F2785C` (chaleur, parole, motivation — les streaks, les
  récompenses).
- **Fond** : blanc cassé `#FAFAF7` en clair, `#14161A` en sombre (dark mode prévu).
- Le logo lui-même : primaire + accent uniquement, jamais plus de 2 couleurs.

### Typographie
- **Titres / logo wordmark** : sans-serif géométrique et arrondie (ex. Nunito, Quicksand
  ou Baloo) — accueillante, pas scolaire.
- **Corps de texte (UI)** : sans-serif très lisible (ex. Inter, SF Pro système sur iOS).
- Jamais de serif dans l'interface.

## 3. Spécifications d'icône d'app

Fichiers déjà prévus par le projet (PWA) à mettre à jour avec la nouvelle identité :

| Fichier | Taille | Usage |
|---|---|---|
| `public/icon-192.png` | 192×192 | PWA Android / favicon |
| `public/icon-512.png` | 512×512 | PWA, splash |
| `public/icon-maskable-512.png` | 512×512, logo dans la **safe zone 80 %** (cercle Ø 40 %) | Android adaptive icon |
| `public/apple-touch-icon.png` | 180×180 | iOS « Ajouter à l'écran d'accueil » |
| `public/favicon.svg` (à créer) | vectoriel | navigateur |

Règles : fond plein (pas de transparence sur iOS), logo centré avec marge généreuse,
tester le rendu à 60 px (taille réelle sur l'écran d'accueil iOS).

## 4. Ton de la marque

- **Chaleureux, encouragent** (« Bravo ! », « Encore 3 mots aujourd'hui »), jamais
  moralisateur sur les erreurs.
- L'app s'adresse à des francophones qui apprennent : les messages gardent le français
  comme langue de l'interface (source_lang = fr), le nom de la marque peut rester
  luxembourgeois — c'est justement ce qui différencie.
- Éviter le drapeau luxembourgeois dans le logo (l'app vise plusieurs langues) ; le
  clin d'œil passe par le nom, pas par les symboles nationaux.
