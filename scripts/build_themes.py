#!/usr/bin/env python3
"""Génère themes.json (thèmes-scénarios + dialogues) pour le paquet lb-fr.

Contenus rédigés à partir de content-src/fiches/mini_dialogues.pdf (projet personnel,
validé humainement). Les identifiants de mots sont résolus contre pack.json.

Usage : python3 scripts/build_themes.py [--pack public/packs/lb-fr/pack.json]
                                       [--out public/packs/lb-fr/themes.json]
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent

# (id, titre, contexte, [lemmes liés], [phrases clés lb/fr],
#  [étapes du dialogue : (locuteur, lb, fr, choix?) ])
THEME_CEFR = {
    "theme-restaurant": "A1",
    "theme-gare": "A1",
    "theme-dokter": "A1",
    "theme-banque": "A2",
    "theme-telefon": "A1",
    "theme-wieder": "A1",
    "theme-hotel": "A2",
    "theme-travail": "A2",
    "theme-buttek": "A1",
    "theme-schoul": "A1",
    "theme-accident": "A2",
    "theme-wunnen": "A2",
    "theme-fluch": "A2",
    "theme-loisirs": "A1",
    "theme-reclamation": "B1",
    "theme-voyage-etranger": "B1",
    "theme-entretien": "B2",
    "theme-debat": "B2",
    "theme-conference": "C1",
    "theme-lettre": "C1",
    "theme-cafe": "A1",
    "theme-boulangerie": "A1",
    "theme-chemin": "A1",
    "theme-medecin": "A1",
    "theme-marche": "A1",
    "theme-transport": "A2",
    "theme-telephone": "A2",
    "theme-bureau-matin": "A2",
    "theme-reunion": "A2",
    "theme-rendezvous": "A2",
    "theme-conge": "A1"
}

GRAMMAR_POINTS = {
    "theme-cafe": "Présentation : heeschen, sinn, kommen aus.",
    "theme-boulangerie": "Demande polie : ech hätt gär …, wann ech gelift.",
    "theme-chemin": "Questions de lieu : wou ass …?, inversion sujet-verbe.",
    "theme-medecin": "Règle de l'Eifel (hu → hu) ; modal mussen.",
    "theme-bureau-matin": "Infinitif rejeté en fin avec un modal (muss … schreiwen).",
    "theme-reunion": "Verbe à particule séparable (fänken un) ; formules de secours.",
    "theme-rendezvous": "ech hätt gär + Termin ; geet dat? / dat passt.",
    "theme-conge": "muss elo goen ; formules de salutation (bis muer).",
    "theme-marche": "Politeness et prix : wéi vill kascht dat?",
    "theme-transport": "Futur proche avec goen/kommen + heure.",
    "theme-telephone": "Se présenter au téléphone ; fixer un rendez-vous.",
    "theme-restaurant": "Commander : ech hätt gär … ; l'addition (d'Rechnung).",
    "theme-gare": "Horaires : de Zuch fiert ëm … Auer ; quai (Gleis).",
    "theme-dokter": "Décrire des symptômes : ech fille mech krank ; Schmerz (wéi/wou).",
    "theme-banque": "Argent : Sue andezahlen / ofhiewen ; wann ech gelift (poli).",
    "theme-telefon": "Au téléphone : ech ruffen dech erëm un ; bis muer.",
    "theme-wieder": "Parler du temps : et schéngt / et reent ; muer soll et … ginn.",
    "theme-hotel": "Réserver : ech hätt gär en Zëmmer fir zwou Nuechten.",
    "theme-travail": "Horaires de travail : meng Aarbecht fänkt ëm … Auer un.",
}

SCENES = [
    (
        "theme-cafe",
        "Vie quotidienne",
        "Une première rencontre au café",
        "Tu croises une connaissance d'une connaissance. Registre informel, tutoiement.",
        ["moien", "gutt", "heeschen", "kommen", "freet"],
        [("Wéi geet et?", "Comment ça va ?"), ("Ech kommen aus ...", "Je viens de ...")],
        [
            ("A", "Moien! Wéi geet et?", "Salut ! Comment ça va ?"),
            ("B", "Gutt, merci, an dir?", "Bien, merci, et toi ?"),
            ("A", "Och gutt. Wéi heeschs du?", "Bien aussi. Comment tu t'appelles ?"),
            ("B", "Ech heeschen Tom. An du?", "Je m'appelle Tom. Et toi ?"),
            ("A", "Ech sinn d'Anne. Et freet mech.", "Moi c'est Anne. Enchantée.", [
                ("Ech kommen aus der Belsch.", "Je viens de Belgique."),
                ("Ech kommen aus Frankräich.", "Je viens de France."),
                ("Ech kommen aus Lëtzebuerg.", "Je viens du Luxembourg."),
            ]),
            ("B", "Wou kënns du hier?", "D'où viens-tu ?"),
        ],
    ),
    (
        "theme-boulangerie",
        "Vie quotidienne",
        "À la boulangerie",
        "Tu commandes. On emploie la tournure polie « ech hätt gär ».",
        ["moien", "brout", "kaffi", "hunn", "kascht", "merci"],
        [("Ech hätt gär e Brout, wann ech gelift.", "Je voudrais un pain, s'il vous plaît."),
         ("Wéi vill kascht dat?", "Combien ça coûte ?")],
        [
            ("A", "Moien, wat hätt dir gär?", "Bonjour, que désirez-vous ?"),
            ("B", "Ech hätt gär e Brout, wann ech gelift.", "Je voudrais un pain, s'il vous plaît.", [
                ("Ech hätt gär e Kaffi, wann ech gelift.", "Je voudrais un café, s'il vous plaît."),
                ("Ech hätt gär eng Zopp, wann ech gelift.", "Je voudrais une soupe, s'il vous plaît."),
            ]),
            ("A", "Soss nach eppes?", "Autre chose ?"),
            ("B", "Jo, zwee Kaffien. Wéi vill kascht dat?", "Oui, deux cafés. Combien ça coûte ?"),
            ("A", "Dat mécht fënnef Euro.", "Cela fait cinq euros."),
            ("B", "Hei, wann ech gelift. Merci villmols.", "Voici, s'il vous plaît. Merci beaucoup."),
            ("A", "Gär geschitt. Schéinen Dag nach!", "De rien. Bonne journée !"),
        ],
    ),
    (
        "theme-chemin",
        "Vie quotidienne",
        "Demander son chemin",
        "Tu cherches la gare dans une ville que tu ne connais pas.",
        ["pardon", "hëllefen", "gare", "wo", "wäit", "minutt"],
        [("Wou ass d'Gare, wann ech gelift?", "Où est la gare, s'il vous plaît ?"),
         ("Ëmmer riichtaus, dann lénks.", "Toujours tout droit, puis à gauche.")],
        [
            ("A", "Pardon, kënnt dir mir hëllefen?", "Pardon, pouvez-vous m'aider ?"),
            ("B", "Jo, natierlech.", "Oui, bien sûr."),
            ("A", "Wou ass d'Gare, wann ech gelift?", "Où est la gare, s'il vous plaît ?"),
            ("B", "Ëmmer riichtaus, dann lénks.", "Toujours tout droit, puis à gauche."),
            ("A", "Ass et wäit?", "Est-ce loin ?"),
            ("B", "Nee, fënnef Minutten zu Fouss.", "Non, cinq minutes à pied."),
            ("A", "Merci villmols!", "Merci beaucoup !"),
        ],
    ),
    (
        "theme-medecin",
        "Vie quotidienne",
        "Chez le médecin",
        "Tu ne te sens pas bien. Vocabulaire du corps et de la santé.",
        ["problem", "fillen", "wéi", "zënter", "drénken", "ausrouen"],
        [("Ech fille mech net gutt.", "Je ne me sens pas bien."),
         ("Dir musst vill drénken an ausrouen.", "Vous devez boire beaucoup et vous reposer.")],
        [
            ("A", "Moien, wat ass de Problem?", "Bonjour, quel est le problème ?"),
            ("B", "Ech fille mech net gutt.", "Je ne me sens pas bien."),
            ("A", "Wat hutt dir genee?", "Qu'avez-vous exactement ?"),
            ("B", "Ech hu Kappwéi a sinn midd.", "J'ai mal à la tête et je suis fatigué."),
            ("A", "Zënter wéini?", "Depuis quand ?"),
            ("B", "Zënter gëschter.", "Depuis hier."),
            ("A", "Dir musst vill drénken an ausrouen.", "Vous devez boire beaucoup et vous reposer."),
        ],
    ),
    (
        "theme-bureau-matin",
        "Travail",
        "Arriver au bureau le matin",
        "Échange bref avec un collègue en début de journée.",
        ["moien", "arbesch", "schaffen", "rapport", "reunioun", "mussen"],
        [("Ech muss e Rapport schreiwen.", "Je dois écrire un rapport."),
         ("Mir hunn haut eng Reunioun.", "Nous avons une réunion aujourd'hui.")],
        [
            ("A", "Moien! Alles gutt?", "Salut ! Tout va bien ?"),
            ("B", "Jo, merci. Vill Aarbecht haut?", "Oui, merci. Beaucoup de travail aujourd'hui ?"),
            ("A", "E bëssen. Ech muss e Rapport schreiwen.", "Un peu. Je dois écrire un rapport."),
            ("B", "A mir hunn um zéng eng Reunioun.", "Et nous avons une réunion à dix heures."),
            ("A", "Richteg. Bis herno!", "C'est vrai. À tout à l'heure !"),
        ],
    ),
    (
        "theme-reunion",
        "Travail",
        "Pendant une réunion",
        "Tu ne saisis pas tout et tu interviens poliment.",
        ["verstinn", "widderhuelen", "luess", "froen", "erklären"],
        [("Ech verstinn dat net ganz.", "Je ne comprends pas tout à fait."),
         ("Kënnt dir dat widderhuelen, wann ech gelift?", "Pouvez-vous répéter, s'il vous plaît ?")],
        [
            ("A", "Also, mir fänken un.", "Bon, nous commençons."),
            ("B", "Pardon, ech verstinn dat net ganz.", "Pardon, je ne comprends pas tout à fait."),
            ("A", "Kee Problem. Ech erklären et nach eng Kéier.", "Pas de problème. Je l'explique encore une fois.", [
                ("Kënnt dir méi lues schwätzen, wann ech gelift?", "Pouvez-vous parler plus lentement, s'il vous plaît ?"),
                ("Kënnt dir dat widderhuelen, wann ech gelift?", "Pouvez-vous répéter, s'il vous plaît ?"),
            ]),
            ("B", "Natierlech. Ass et elo méi kloer?", "Bien sûr. Est-ce plus clair maintenant ?"),
            ("A", "Jo, merci. Ech hunn nach eng Fro.", "Oui, merci. J'ai encore une question."),
        ],
    ),
    (
        "theme-rendezvous",
        "Travail",
        "Fixer un rendez-vous",
        "Tu conviens d'un horaire, au téléphone ou en personne.",
        ["termin", "hätt", "wéi", "auer", "schécken", "confirmatioun"],
        [("Ech hätt gär en Termin d'nächst Woch.", "Je voudrais un rendez-vous la semaine prochaine."),
         ("Geet dat?", "Ça convient ?")],
        [
            ("A", "Moien, hei ass den Tom.", "Bonjour, c'est Tom."),
            ("B", "Moien Tom, wat kann ech fir dech maachen?", "Bonjour Tom, que puis-je faire pour toi ?"),
            ("A", "Ech hätt gär en Termin d'nächst Woch.", "Je voudrais un rendez-vous la semaine prochaine."),
            ("B", "Méindeg um néng Auer, geet dat?", "Lundi à neuf heures, ça convient ?"),
            ("A", "Jo, dat passt gutt.", "Oui, cela convient bien."),
            ("B", "Perfekt. Ech schécken dir eng Confirmatioun.", "Parfait. Je t'envoie une confirmation."),
            ("A", "Merci. Bis Méindeg!", "Merci. À lundi !"),
        ],
    ),
    (
        "theme-conge",
        "Travail",
        "Prendre congé en fin de journée",
        "Tu quittes le bureau.",
        ["goen", "elo", "mussen", "oend", "muer", "schéinen"],
        [("Ech muss elo goen.", "Je dois partir maintenant."),
         ("Schéinen Owend!", "Bonne soirée !")],
        [
            ("A", "Esou, ech muss elo goen.", "Voilà, je dois partir maintenant."),
            ("B", "Schonn? Et ass eréischt fënnef Auer.", "Déjà ? Il n'est que cinq heures."),
            ("A", "Jo, ech hunn nach eppes ze maachen.", "Oui, j'ai encore quelque chose à faire."),
            ("B", "Kee Problem. Schéinen Owend!", "Pas de problème. Bonne soirée !"),
            ("A", "Merci, dir och. Bis muer!", "Merci, à toi aussi. À demain !"),
        ],
    ),
    (
        "theme-marche",
        "Vie quotidienne",
        "Au marché",
        "Tu fais tes courses au marché.",
        ["kaaft", "verkafen", "präis", "frësch", "euro", "titel"],
        [("Wéi vill kascht dat?", "Combien ça coûte ?"),
         ("Hutt dir nach ...?", "Avez-vous encore ... ?")],
        [
            ("A", "Moien! Wat kaaft Dir haut?", "Bonjour ! Qu'achetez-vous aujourd'hui ?"),
            ("B", "Ech hätt gär zwee Pond Äppel, wann ech gelift.", "Je voudrais deux livres de pommes, s'il vous plaît."),
            ("A", "Soss nach eppes?", "Autre chose ?"),
            ("B", "Jo, nach e Pak Zopp. Wéi vill kascht dat zesummen?", "Oui, aussi un paquet de soupe. Combien ça fait en tout ?"),
            ("A", "Dat mécht siwen Euro.", "Ça fait sept euros."),
            ("B", "Merci villmols!", "Merci beaucoup !"),
        ],
    ),
    (
        "theme-transport",
        "Vie quotidienne",
        "Bus et train",
        "Tu prends le bus ou le train.",
        ["bus", "zuch", "bilet", "gare", "ophalen", "fueren"],
        [("Wéini fiert den nächsten Zuch?", "Quand part le prochain train ?"),
         ("Wou ass d'Statioun?", "Où est l'arrêt ?")],
        [
            ("A", "Moien, ee Billjee fir op Lëtzebuerg, wann ech gelift.", "Bonjour, un billet pour Luxembourg, s'il vous plaît."),
            ("B", "Simple ou aller-retour?", "Aller simple ou aller-retour ?"),
            ("A", "Aller-retour, wann ech gelift.", "Aller-retour, s'il vous plaît."),
            ("B", "Vun deem Gleis fiert den Zuch an 10 Minutten.", "Le train part de la voie du quai dans 10 minutes."),
            ("A", "Merci! Wou klëmmt een an?", "Merci ! Où monte-t-on ?"),
            ("B", "Um Gleis dräi.", "Au quai trois."),
        ],
    ),
    (
        "theme-telephone",
        "Vie quotidienne",
        "Un appel téléphonique",
        "Tu appelles quelqu'un et tu laisses un message.",
        ["telefon", "uruffen", "schwätzen", "message", "zeréckruffen"],
        [("Hei ass den Tom.", "C'est Tom à l'appareil."),
         ("Kënnt ech de X schwätzen?", "Puis-je parler à X ?")],
        [
            ("A", "Moien, hei ass den Tom.", "Bonjour, c'est Tom."),
            ("B", "Salut Tom! Wéi geet et?", "Salut Tom ! Comment ça va ?"),
            ("A", "Gutt, merci. Ech wollt froen, ob mer eis de Mëtteg gesinn.", "Bien, merci. Je voulais demander si on se voit cet après-midi."),
            ("B", "Jo, dat passt. Wéini a wou?", "Oui, ça va. À quelle heure et où ?"),
            ("A", "Géint fënnef Auer beim Café um Knuedler.", "À cinq heures au café sur la place Guillaume."),
            ("B", "Perfekt, bis do!", "Parfait, à tout à l'heure !"),
        ],
    ),
    (
        "theme-restaurant",
        "Vie quotidienne",
        "Au restaurant",
        "Tu commandes un repas. On réserve et on commande avec « ech hätt gär ».",
        ["restaurant", "iessen", "drénken", "zielen", "bezuelen", "chef"],
        [("Ech hätt gär e Plat du jour.", "Je voudrais le plat du jour."),
         ("Kënnt Dir eis d'Rechnung bréngen?", "Pouvez-vous nous apporter l'addition ?")],
        [
            ("A", "Gudden Owend! Hutt Dir reservéiert?", "Bonsoir ! Avez-vous réservé ?"),
            ("B", "Jo, op den Numm Muller.", "Oui, au nom de Muller."),
            ("A", "Ech hätt gär e Plat du jour.", "Je voudrais le plat du jour.", [
                ("Ech hätt gär eng Zopp.", "Je voudrais une soupe."),
                ("Ech hätt gär e Steak.", "Je voudrais un steak."),
            ]),
            ("A", "Wat wëllt dir drénken?", "Que voulez-vous boire ?"),
            ("B", "E Glas Waasser, wann ech gelift.", "Un verre d'eau, s'il vous plaît."),
            ("B", "Kënnt Dir eis d'Rechnung bréngen?", "Pouvez-vous nous apporter l'addition ?"),
            ("A", "Natierlech. Dat mécht 38 Euro.", "Bien sûr. Cela fait 38 euros."),
            ("B", "Merci. Schéinen Owend nach!", "Merci. Bonne soirée !"),
        ],
    ),
    (
        "theme-gare",
        "Déplacements",
        "À la gare",
        "Tu demandes un billet. Attention aux horaires.",
        ["gare", "zuch", "bus", "ticket", "zäit", "kommen", "goen"],
        [("Wéini fiert den nächsten Zuch op Paräis?", "À quelle heure part le prochain train pour Paris ?"),
         ("Vum wéi eng Gleis fiert den Zuch?", "De quel quai part le train ?")],
        [
            ("A", "Moien, ech hätt gär een Ticket fir op Paräis.", "Bonjour, je voudrais un billet pour Paris."),
            ("B", "Fir haut oder fir muer?", "Pour aujourd'hui ou pour demain ?"),
            ("A", "Fir muer de Moien, wann ech gelift.", "Pour demain matin, s'il vous plaît.", [
                ("Fir haut den Owend.", "Pour ce soir."),
                ("Aller-retour, wann ech gelift.", "Aller-retour, s'il vous plaît."),
            ]),
            ("B", "De Zuch fiert muer ëm aacht Auer. Vum Gleis zwee.", "Le train part demain à huit heures. Voie deux."),
            ("A", "Wéi vill kascht den Ticket?", "Combien coûte le billet ?"),
            ("B", "Véieranzwee bale Euro.", "Quarante-quatre euros."),
        ],
    ),
    (
        "theme-dokter",
        "Santé",
        "Chez le médecin",
        "Tu décris tes symptômes. Registre neutre et poli.",
        ["dokter", "krank", "schlofen", "zäit", "sinn", "hunn"],
        [("Ech fille mech krank.", "Je me sens malade."),
         ("Wou spätestens et?", "Où est-ce que ça fait mal ?")],
        [
            ("A", "Gudden Dag, wat ass lass?", "Bonjour, qu'est-ce qui ne va pas ?"),
            ("B", "Ech fille mech krank. Ech hunn de Kappwéi.", "Je me sens malade. J'ai mal à la tête."),
            ("A", "Hutt dir gutt geschlof?", "Avez-vous bien dormi ?"),
            ("B", "Nee, déi ganz Nuecht net.", "Non, pas de toute la nuit."),
            ("A", "Ech schreiwen Iech e Rezept.", "Je vous fais une ordonnance."),
            ("B", "Villmools Merci, Dokter.", "Merci beaucoup, docteur."),
        ],
    ),
    (
        "theme-banque",
        "Vie quotidienne",
        "À la banque",
        "Tu ouvres un compte ou retires de l'argent. Formules polies en « wann ech gelift ».",
        ["bank", "zielen", "bezuelen", "sinn", "kommen"],
        [("Ech wëll gär Sue op mäi Konto andezahlen.", "Je voudrais verser de l'argent sur mon compte."),
         ("Wéi vill Suen kann ech hei ofhiewen?", "Combien puis-je retirer ici ?")],
        [
            ("A", "Gudden Dag, wéi kann ech Iech hëllefen?", "Bonjour, que puis-je faire pour vous ?"),
            ("B", "Ech wëll gär Sue op mäi Konto andezahlen.", "Je voudrais verser de l'argent sur mon compte."),
            ("A", "Ganz gär. Wéi vill Suen?", "Volontiers. Combien d'argent ?"),
            ("B", "Honnert Euro, wann ech gelift.", "Cent euros, s'il vous plaît."),
            ("A", "Ass an d'Rei. Next, wann ech gelift.", "C'est fait. Suivant, s'il vous plaît."),
        ],
    ),
    (
        "theme-telefon",
        "Vie quotidienne",
        "Un appel téléphonique",
        "Tu téléphones à quelqu'un. Phrases courtes et claires.",
        ["telefon", "sinn", "kommen", "soen", "goen"],
        [("Kanns de nach eng Kéier soen?", "Tu peux répéter ?"),
         ("Ech ruffen dech muer erëm un.", "Je t'appelle demain.")],
        [
            ("A", "Moien, hei ass de Marc.", "Bonjour, c'est Marc."),
            ("B", "Moien Marc! Wéi geet et?", "Salut Marc ! Comment ça va ?"),
            ("A", "Gutt. Ech ruffen dech un, fir eist Meeting ze plangen.", "Bien. Je t'appelle pour planifier notre réunion.", [
                ("Ech ruffen dech muer erëm un.", "Je te rappelle demain."),
                ("Kanns de muer de Moien?", "Tu es libre demain matin ?"),
            ]),
            ("B", "Jo, de muer passt.", "Oui, demain ça va."),
            ("A", "Parfait. Bis muer!", "Parfait. À demain !"),
        ],
    ),
    (
        "theme-wieder",
        "Vie quotidienne",
        "Parler de la météo",
        "Tu parles du temps qu'il fait. Tournures impersonnelles.",
        ["wieder", "schlofen", "zäit", "sinn", "maachen"],
        [("Wéi ass d'Wieder haut?", "Quel temps fait-il aujourd'hui ?"),
         ("Muer soll et méi schaarf ginn.", "Demain il devrait faire plus mauvais.")],
        [
            ("A", "Wéi ass d'Wieder haut?", "Quel temps fait-il aujourd'hui ?"),
            ("B", "Et schéngt d'Sonn.", "Le soleil brille.", [
                ("Et reent an et ass kill.", "Il pleut et il fait froid."),
                ("Et ass bedeckt.", "C'est couvert."),
            ]),
            ("A", "Muer soll et méi schaarf ginn.", "Demain il devrait faire plus mauvais."),
            ("B", "Da bleiwen ech léiwer doheem!", "Alors je préfère rester à la maison !"),
        ],
    ),
    (
        "theme-hotel",
        "Voyage",
        "Réserver une chambre d'hôtel",
        "Tu réserves une chambre. On confirme les détails.",
        ["hotel", "schlofen", "zäit", "sinn", "maachen"],
        [("Ech hätt gär en Zëmmер fir zwou Nuechten.", "Je voudrais une chambre pour deux nuits."),
         ("Ass d'Fr-ist ës mat abegraff?", "Le petit-déjeuner est-il inclus ?")],
        [
            ("A", "Gudden Owend, wëllkomm. Wat kann ech fir Iech maachen?", "Bonsoir, bienvenue. Que puis-je faire pour vous ?"),
            ("B", "Ech hätt gär en Zëmmer fir zwou Nuechten.", "Je voudrais une chambre pour deux nuits."),
            ("A", "Fir wéi vill Persounen?", "Pour combien de personnes ?"),
            ("B", "Fir zwou Persounen, wann ech gelift.", "Pour deux personnes, s'il vous plaît.", [
                ("Fir eng Persoun.", "Pour une personne."),
                ("Fir dräi Persounen.", "Pour trois personnes."),
            ]),
            ("A", "Ass alles an d'Rei. Äre Schlëssel, wann ech gelift.", "C'est en ordre. Votre clé, s'il vous plaît."),
        ],
    ),
    (
        "theme-travail",
        "Travail",
        "Une journée au bureau",
        "Tu parles de ton travail avec un collègue. Vocabulaire professionnel de base.",
        ["chef", "zäit", "sinn", "maachen", "kommen", "goen"],
        [("Wéini fänkt deng Aarbecht un?", "À quelle heure commence ton travail ?"),
         ("Ech hunn haut vill ze dinn.", "J'ai beaucoup à faire aujourd'hui.")],
        [
            ("A", "Moien! Wéi ass d'Aarbecht?", "Salut ! Comment est le travail ?"),
            ("B", "Ech hunn haut vill ze dinn.", "J'ai beaucoup à faire aujourd'hui."),
            ("A", "Wéini fänkt deng Aarbecht un?", "À quelle heure commence ton travail ?", [
                ("Meng fänkt um aacht Auer un.", "La mienne commence à huit heures."),
                ("Ech schaffe bis sechs Auer.", "Je travaille jusqu'à six heures."),
            ]),
            ("B", "De Chef ass och komm.", "Le chef est arrivé aussi."),
            ("A", "Gutt, da gi mer lass!", "Bon, alors on y va !"),
        ],
    ),

    (
        "theme-buttek",
        "Vie quotidienne",
        "Dans un magasin de vêtements",
        "Tu demandes une taille ou une couleur.",
        ["buttek", "schong", "grouss", "kleng", "kafen", "zielen"],
        [("Hutt Dir dat och a gréng?", "Vous l'avez aussi en vert ?"),
         ("Wéi vill kascht d'Schong?", "Combien coûtent les chaussures ?")],
        [
            ("A", "Gudden Dag, kann ech Iech hëllefen?", "Bonjour, puis-je vous aider ?"),
            ("B", "Jo, ech sich e Schong a Grouss 42.", "Oui, je cherche des chaussures en taille 42."),
            ("A", "Hutt Dir dat och a gréng?", "Vous l'avez aussi en vert ?", [
                ("Hutt Dir dat och a schwaarz?", "Vous l'avez aussi en noir ?"),
                ("Hutt Dir dat och a 43?", "Vous l'avez aussi en 43 ?"),
            ]),
            ("B", "Jo, hei. Wéi vill kascht d'Schong?", "Oui, les voici. Combien coûtent les chaussures ?"),
            ("A", "Néngzig Euro.", "Quatre-vingt-dix euros."),
        ],
    ),
    (
        "theme-schoul",
        "Vie quotidienne",
        "À l'école",
        "Un élève parle de ses cours et de ses examens.",
        ["schoul", "léieren", "schreiwen", "zäit", "sinn", "hunn"],
        [("Wéini hues de däin Examen?", "Quand as-tu ton examen ?"),
         ("ech muss nach vill léieren.", "Je dois encore beaucoup réviser.")],
        [
            ("A", "Wéi leeft d'Schoul?", "Comment va l'école ?"),
            ("B", "Gutt. Ech muss nach vill léieren.", "Bien. Je dois encore beaucoup réviser."),
            ("A", "Wéini hues de däin Examen?", "Quand as-tu ton examen ?", [
                ("Muer de Moien.", "Demain matin."),
                ("An enger Woch.", "Dans une semaine."),
            ]),
            ("B", "Muer de Moien. Ech schreiwen en Test.", "Demain matin. J'écris un test."),
            ("A", "Vill Gléck!", "Bonne chance !"),
        ],
    ),
    (
        "theme-accident",
        "Santé",
        "Un accident — appeler les secours",
        "Situation d'urgence : phrases courtes et claires.",
        ["accident", "dokter", "zäit", "sinn", "kommen", "maachen"],
        [("Rufft d'Police!", "Appelez la police !"),
         ("Ass ee blesséiert?", "Quelqu'un est-il blessé ?")],
        [
            ("A", "Wat ass geschitt?", "Que s'est-il passé ?"),
            ("B", "Et gouf en Accident. Ass ee blesséiert?", "Il y a eu un accident. Quelqu'un est-il blessé ?", [
                ("Nee, awer et huet Péng.", "Non, mais il a mal."),
                ("Jo, schwéier blesséiert!", "Oui, grièvement blessé !"),
            ]),
            ("A", "Rufft d'Police! Ech ruffen de Rettungsdéngscht un.", "Appelez la police ! J'appelle les secours."),
            ("B", "Villmools Merci!", "Merci beaucoup !"),
        ],
    ),
    (
        "theme-wunnen",
        "Vie quotidienne",
        "Chercher un logement",
        "Tu visites un appartement à louer.",
        ["wunneng", "zëmmer" , "zielen", "sinn", "kucken", "maachen"],
        [("Wéi vill ass d'Loyer vum Zëmmer?", "Quel est le loyer de l'appartement ?"),
         ("Ass d'Kichen abegraff?", "La cuisine est-elle équipée ?")],
        [
            ("A", "Gudden Dag, ech kucken d'Wunneng un.", "Bonjour, je visite l'appartement."),
            ("B", "Wéi vill ass d'Loyer vum Zëmmer?", "Quel est le loyer ?", [
                ("Ass d'Kichen abegraff?", "La cuisine est-elle équipée ?"),
                ("Ginn et eng Garage derbäi?", "Y a-t-il un garage ?"),
            ]),
            ("A", "Nénghonnert Euro am Mount, mat der Kichen.", "Neuf cents euros par mois, cuisine incluse."),
            ("B", "Dat kléngt gutt. Wéini kann ech emzunn?", "Ça a l'air bien. Quand puis-je emménager ?"),
        ],
    ),
    (
        "theme-fluch",
        "Voyage",
        "À l'aéroport",
        "Enregistrement et contrôle des passeports.",
        ["hotel", "zäit", "sinn", "kommen", "goen", "maachen"],
        [("Wéini geet mäi Vol?", "À quelle heure est mon vol ?"),
         ("Wou ass mäi Gate?", "Où est ma porte d'embarquement ?")],
        [
            ("A", "Gudden Dag, ech hu gär mäi Koffer opgin.", "Bonjour, je voudrais enregistrer ma valise."),
            ("B", "Wéini geet mäi Vol?", "À quelle heure est votre vol ?", [
                ("Wou ass mäi Gate?", "Où est ma porte d'embarquement ?"),
                ("Ass mäi Vol pünktlech?", "Mon vol est-il à l'heure ?"),
            ]),
            ("A", "De Vol geet ëm zéng Auer. Gate zwielef.", "Le vol part à dix heures. Porte douze."),
            ("B", "Merci!", "Merci !"),
        ],
    ),
    (
        "theme-loisirs",
        "Vie quotidienne",
        "Parler de ses loisirs",
        "Tu dis ce que tu aimes faire le week-end.",
        ["zäit", "sinn", "maachen", "kucken", "kommen", "goen"],
        [("Wat méchs du gär an denger Fräizäit?", "Qu'aimes-tu faire pendant ton temps libre ?"),
         ("gees de gär an de Kino?", "Tu aimes aller au cinéma ?")],
        [
            ("A", "Wat méchs du gär an denger Fräizäit?", "Qu'aimes-tu faire pendant ton temps libre ?"),
            ("B", "Ech kucke gär Filmer a liesen.", "J'aime regarder des films et lire.", [
                ("Ech gi gär mat Frënn eraus.", "J'aime sortir avec des amis."),
                ("gees de gär an de Kino?", "Tu aimes aller au cinéma ?"),
            ]),
            ("A", "De Weekend fuere mer an d'Vakanz!", "Ce week-end, on part en vacances !"),
            ("B", "Wouhi! Wéini fuert dir?", "Super ! Quand partez-vous ?"),
        ],
    ),

    (
        "theme-reclamation",
        "Vie quotidienne",
        "Une réclamation au service client (B1)",
        "Tu expliques un problème calmement et tu demandes une solution.",
        ["zielen", "sinn", "maachen", "kommen", "hunn", "soen"],
        [("Ech wëll eng Reklamatioun maachen.", "Je veux faire une réclamation."),
         ("d'Commande ass nach net komm.", "La commande n'est pas encore arrivée.")],
        [
            ("A", "Gudden Dag, wat kann ech fir Iech maachen?", "Bonjour, que puis-je faire pour vous ?"),
            ("B", "Ech wëll eng Reklamatioun maachen. D'Commande ass nach net komm.", "Je veux faire une réclamation. La commande n'est pas encore arrivée."),
            ("A", "Wéini hues de bestallt?", "Quand as-tu commandé ?", [
                ("Virun enger Woch.", "Il y a une semaine."),
                ("Gëschter.", "Hier."),
            ]),
            ("B", "Virun enger Woch. Ech krëien eng Bestätegung per Mail.", "Il y a une semaine. J'ai reçu une confirmation par mail."),
            ("A", "Ech kucken direkt no. Dir kritt eng Äntwert bannent zwee Deeg.", "Je vérifie tout de suite. Vous aurez une réponse sous deux jours."),
        ],
    ),
    (
        "theme-voyage-etranger",
        "Voyage",
        "Voyager à l'étranger (B1)",
        "Tu racontes un voyage : transports, hébergement, impressions.",
        ["hotel", "zuch", "zäit", "sinn", "maachen", "kommen"],
        [("ech war lescht Mount an Éisträich.", "J'étais le mois dernier en Autriche."),
         ("wéi war d'Wieder do?", "Quel temps faisait-il là-bas ?")],
        [
            ("A", "Wou bass de lescht Vakanz gewiescht?", "Où étais-tu en vacances la dernière fois ?"),
            ("B", "Ech war lescht Mount an Éisträich.", "J'étais le mois dernier en Autriche.", [
                ("Ech war an der Schwäiz.", "J'étais en Suisse."),
                ("Ech war a Frankräich.", "J'étais en France."),
            ]),
            ("A", "Wéi war d'Wieder do?", "Quel temps faisait-il là-bas ?"),
            ("B", "Et huet vill gereent, awer d'Bierger ware schéin.", "Il a beaucoup plu, mais les montagnes étaient belles."),
        ],
    ),
    (
        "theme-entretien",
        "Travail",
        "Un entretien d'embauche (B2)",
        "Tu présentes ton parcours et tes motivations.",
        ["chef", "zäit", "sinn", "maachen", "kommen", "hunn"],
        [("firwat wëllt dir an eiser Firma schaffen?", "Pourquoi voulez-vous travailler dans notre entreprise ?"),
         ("ech hunn fënnef Joer Erfahrung an dësem Beruff.", "J'ai cinq ans d'expérience dans ce métier.")],
        [
            ("A", "Gudden Dag. Erzielt eis e bësse vun Iech.", "Bonjour. Parlez-nous un peu de vous."),
            ("B", "Ech hunn fënnef Joer Erfahrung an dësem Beruff.", "J'ai cinq ans d'expérience dans ce métier."),
            ("A", "Firwat wëllt dir an eiser Firma schaffen?", "Pourquoi voulez-vous travailler chez nous ?", [
                ("Ech wëll meng Karriär weiderentwéckelen.", "Je veux développer ma carrière."),
                ("D'Aarbecht bei iech interesséiert mech.", "Le travail chez vous m'intéresse."),
            ]),
            ("B", "D'Aarbecht bei iech interesséiert mech vill.", "Le travail chez vous m'intéresse beaucoup."),
            ("A", "Merci. Mir mellen eis bei Iech.", "Merci. Nous vous recontactons."),
        ],
    ),
    (
        "theme-debat",
        "Vie quotidienne",
        "Un débat d'actualité (B2)",
        "Tu exprimes une opinion et tu réagis à celle des autres.",
        ["sinn", "maachen", "soen", "zäit", "kucken", "kommen"],
        [("ech mengen, datt …", "Je pense que…"),
         ("do dergéint : ech mengen net, datt …", "Au contraire : je ne pense pas que…")],
        [
            ("A", "Wat mengt dir zum Thema Homeoffice?", "Que pensez-vous du télétravail ?"),
            ("B", "Ech mengen, datt Homeoffice praktesch ass.", "Je pense que le télétravail est pratique.", [
                ("Dodergéint: ech mengen net, datt et produktiv ass.", "Au contraire : je ne pense pas que ce soit productif."),
                ("Ech fannen et gutt, wann ee flexibel ass.", "Je trouve que c'est bien quand on est flexible."),
            ]),
            ("A", "Do dergéint: ech mengen net, datt et produktiv ass.", "Au contraire, je ne pense pas que ce soit productif."),
            ("B", "All Beruff ass anesch.", "Chaque métier est différent."),
        ],
    ),
    (
        "theme-conference",
        "Travail",
        "Suivre une conférence (C1)",
        "Tu comprends l'essentiel d'une présentation longue.",
        ["zäit", "sinn", "maachen", "soen", "hunn", "kommen"],
        [("ech versti den Haaptpunkt vun der Presentatioun.", "Je comprends le point principal de la présentation."),
         ("kënnt Dir dat nach eng Kéier erklären?", "Pouvez-vous réexpliquer ?")],
        [
            ("A", "Gudden Owend, ech presentéieren haut d'Resultater.", "Bonsoir, je présente aujourd'hui les résultats."),
            ("B", "Ech versti den Haaptpunkt vun der Presentatioun.", "Je comprends le point principal.", [
                ("Kënnt Dir dat nach eng Kéier erklären?", "Pouvez-vous réexpliquer ?"),
                ("Ginn et Zuelen dozou?", "Y a-t-il des chiffres là-dessus ?"),
            ]),
            ("A", "Jo, ech weisen elo d'Chiffren.", "Oui, je montre maintenant les chiffres."),
        ],
    ),
    (
        "theme-lettre",
        "Vie quotidienne",
        "Rédiger une lettre formelle (C1)",
        "Formules de début et de fin de lettre formelle.",
        ["schreiwen", "sinn", "maachen", "zäit", "kommen", "soen"],
        [("Hei mat deelt ech Iech mat, datt …", "Par la présente, je vous informe que…"),
         ("mat frëndleche Gréiss", "Cordialement")],
        [
            ("A", "Wéi schreift een eng formell Bréif op Lëtzebuergesch?", "Comment écrit-on une lettre formelle en luxembourgeois ?"),
            ("B", "Unfank: Hei mat deelt ech Iech mat, datt …", "Début : « Par la présente, je vous informe que… »", [
                ("Schluss: mat frëndleche Gréiss", "Fin : « Cordialement »"),
                ("An der Hoffnung op eng positiv Äntwert", "Dans l'espoir d'une réponse positive"),
            ]),
            ("A", "Merci fir däin Hëllef!", "Merci pour ton aide !"),
        ],
    ),

]


def resolve_words(pack: dict, lemmas: list[str]) -> list[str]:
    by_lemma: dict[str, str] = {}
    for lex in pack["lexemes"]:
        by_lemma.setdefault(lex["lemma"].lower(), lex["id"])
    return [by_lemma[l.lower()] for l in lemmas if l.lower() in by_lemma]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--pack", default=str(REPO / "public/packs/lb-fr/pack.json"))
    ap.add_argument("--out", default=str(REPO / "public/packs/lb-fr/themes.json"))
    args = ap.parse_args()

    pack = json.loads(Path(args.pack).read_text(encoding="utf-8"))
    themes = []
    for tid, category, title, context, lemmas, key_phrases, steps in SCENES:
        nodes = []
        for i, step in enumerate(steps):
            speaker, lb, fr = step[0], step[1], step[2]
            choices = step[3] if len(step) > 3 else None
            nodes.append(
                {
                    "id": f"{tid}-n{i}",
                    "speaker": speaker,
                    "text_lb": lb,
                    "text_fr": fr,
                    "choices": (
                        [
                            {"text_lb": c[0], "text_fr": c[1]}
                            for c in choices
                        ]
                        if choices
                        else None
                    ),
                }
            )
        themes.append(
            {
                "id": tid,
                "grammar": GRAMMAR_POINTS.get(tid),
                "cefr": THEME_CEFR.get(tid, "A1"),
                "category": category,
                "title": title,
                "context": context,
                "word_ids": resolve_words(pack, lemmas),
                "key_phrases": [{"lb": lb, "fr": fr} for lb, fr in key_phrases],
                "dialogue": {"nodes": nodes},
                "provenance": {
                    "source": "projet-manuel (content-src/fiches/mini_dialogues.pdf)",
                    "license": "All rights reserved",
                    "url": None,
                },
                "status": "validated",
            }
        )

    doc = {"schema_version": 1, "lang": "lb", "source_lang": "fr", "themes": themes}
    Path(args.out).write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(themes)} thèmes écrits dans {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
