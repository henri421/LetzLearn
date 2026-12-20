# Suivi des demandes (ne plus rien perdre)

Dernière mise à jour : restauration post-audit (ASR, personnalisation, réponses alternatives).
Cocher / dater chaque ligne quand c'est livré et poussé sur `main`.

## UI / navigation
- [x] Max 4 onglets en bas (Accueil, Session, Thèmes, S'entraîner)
- [x] Swipe horizontal entre onglets sur mobile (gauche = suivant, droite = précédent)
- [x] Page Paramètres dédiée, accessible par un bouton engrenage en haut à droite
- [x] Sélecteur de langue : un seul bouton (nom de la langue en cours) entre le titre et l'engrenage, volet déroulant au clic ; plus de choix de langue ailleurs
- [x] Session : le clavier ne s'ouvre plus automatiquement à l'arrivée sur l'onglet
- [x] Bouton « Commencer la session » en rectangle arrondi (plus de pilule)
- [x] Rectangles arrondis partout, aucun ovale (badges CEFR en rectangle aussi)
- [x] Thèmes : plus de rond à première lettre ; badge CEFR aligné à droite, centré verticalement
- [x] Personnalisation dashboard : lignes pleine largeur, rond gris à gauche, ✓ blanc sur fond bleu quand sélectionné (bouton « Personnaliser » / « Terminé »)
- [ ] Mode sombre (version ultérieure, après la version blanche)

## Contenu / niveaux
- [x] 11 thèmes généraux avec sous-thèmes en accordéon (catégories Vie quotidienne / Travail)
- [x] 16 unités de parcours avec badges CEFR, tableaux de conjugaison
- [x] Parcours : aucune unité verrouillée (tout est ouvert, ordre indicatif + « Reprendre »)
- [x] Options de révision UNIQUEMENT dans la page Paramètres (retirées du dashboard)
- [x] Boutons « palier 1 hors ligne », « Exporter », « Importer » UNIQUEMENT dans la page Paramètres (retirés de l'accueil)
- [x] Badges CEFR sur thèmes/unités/grammaire — PAS sur les paliers « Top N mots » (séparés)
- [x] Niveaux CECR A1 à C2 (pas seulement A1/A2)
- [x] Réponses insensibles à la casse (majuscule oubliée jamais pénalisée)
- [x] Réponses alternatives acceptées par lexème (`accepted_answers`, voir `content-src/accepted_answers.json`)
- [x] Barre de progression de longueur identique partout ; numéros alignés en hauteur

## Exercices
- [x] Quiz vocabulaire style Anki (répétition espacée,iyo FSRS)
- [x] Quiz : option « Question suivante auto » dans Paramètres (manuel / 1 s / 2 s / 3 s) après la réponse notée
- [x] Quiz : les noms communs affichent singulier + pluriel dans le feedback (pluriels LOD + dictionnaire vérifié, scripts/add_plurals.py)
- [x] Écoute (mot) et écoute de phrases
- [x] Phrases à trous / remise en ordre
- [x] Prononciation : audio modèle en autoplay, enregistrement micro, reconnaissance vocale automatique (Whisper tiny LB, dans le navigateur) — PAS d'auto-évaluation manuelle
- [x] Session : réponse cachée jusqu'au feedback, « Encore » remet la carte en file

## Technique
- [x] PWA locale (Dexie/IndexedDB), déploiement GitHub Pages
- [x] Fix URLs audio : préfixe /LetzLearn/ (BASE) partout — les audios ne passaient pas en ligne (404)
- [x] Boucle de vérification de version (build id) + bannière « Nouvelle version — Recharger » à l'ouverture et en horaire
- [x] Licence All Rights Reserved
- [ ] Traductions des 273 exemples palier 1 (`content-src/examples_palier1_a_traduire.txt`)
- [ ] Étape 4 (DERNIÈRE) : nouvelles sources audio gratuites externes (radio, YouTube) — après contenu top
- [ ] 2e langue (anglais)
