#!/usr/bin/env python3
"""Génère themes.json (thèmes-scénarios + dialogues) pour le paquet en-fr.

Les champs text_lb/text_fr du schéma existant sont réutilisés : text_lb reçoit
l'anglais, text_fr le français (aucun changement du front).
Les identifiants de mots sont résolus contre pack.json.

Usage : python3 scripts/build_themes_en.py [--pack public/packs/en-fr/pack.json]
                                           [--out public/packs/en-fr/themes.json]
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent

# (id, catégorie, titre, contexte, [lemmes liés], [phrases clés en/fr],
#  [étapes du dialogue : (locuteur, en, fr, choix?) ])
THEME_CEFR = {
    "theme-cafe": "A1",
    "theme-bakery": "A1",
    "theme-directions": "A1",
    "theme-doctor": "A1",
    "theme-office-morning": "A2",
    "theme-meeting": "A2",
    "theme-appointment": "A2",
    "theme-leaving-work": "A1",
    "theme-market": "A1",
    "theme-transport": "A2",
    "theme-phone": "A1",
    "theme-weather": "A1",
    "theme-hotel": "A2",
    "theme-restaurant": "A1",
    "theme-station": "A2",
    "theme-bank": "A2",
}

GRAMMAR_POINTS = {
    "theme-cafe": "Greetings: Hi / Hello. How are you? I'm ... Nice to meet you.",
    "theme-bakery": "Polite request: I'd like ... please. How much is it?",
    "theme-directions": "Where is ...? Go straight ahead, then turn left.",
    "theme-doctor": "I don't feel well. I have a headache. Since when?",
    "theme-office-morning": "I have to write a report. We have a meeting today.",
    "theme-meeting": "I don't quite understand. Could you repeat that, please?",
    "theme-appointment": "I'd like an appointment next week. Does that work? / That works.",
    "theme-leaving-work": "I have to go now. Have a nice evening! See you tomorrow.",
    "theme-market": "How much is it? Do you have any more ...?",
    "theme-transport": "What time does the next train leave? Which platform?",
    "theme-phone": "Hi, it's Tom. Could I speak to X? I'll call you back tomorrow.",
    "theme-weather": "What's the weather like today? It's sunny / raining.",
    "theme-hotel": "I'd like a room for two nights. Is breakfast included?",
    "theme-restaurant": "I'd like the dish of the day. Could we have the bill?",
    "theme-station": "One ticket to Paris, please. What time / which platform?",
    "theme-bank": "I'd like to deposit money into my account. How much can I withdraw?",
}

SCENES = [
    (
        "theme-cafe", "Daily life", "Meeting at a café",
        "You meet an acquaintance. Informal register.",
        ["hello", "good", "know", "come", "happy"],
        [("How are you?", "Comment ça va ?"), ("I come from ...", "Je viens de ...")],
        [
            ("A", "Hi! How are you?", "Salut ! Comment ça va ?"),
            ("B", "Fine, thanks. And you?", "Bien, merci. Et toi ?"),
            ("A", "I'm good too. What's your name?", "Moi aussi. Comment tu t'appelles ?"),
            ("B", "I'm Tom. And you?", "Je m'appelle Tom. Et toi ?"),
            ("A", "I'm Anne. Nice to meet you.", "Moi c'est Anne. Enchantée.", [
                ("I come from Belgium.", "Je viens de Belgique."),
                ("I come from France.", "Je viens de France."),
            ]),
            ("B", "Where are you from?", "D'où viens-tu ?"),
        ],
    ),
    (
        "theme-bakery", "Daily life", "At the bakery",
        "You order. Polite form: I'd like ... please.",
        ["hello", "bread", "coffee", "have", "cost", "thank"],
        [("I'd like some bread, please.", "Je voudrais du pain, s'il vous plaît."),
         ("How much is it?", "Combien ça coûte ?")],
        [
            ("A", "Hi, what would you like?", "Bonjour, que désirez-vous ?"),
            ("B", "I'd like some bread, please.", "Je voudrais du pain, s'il vous plaît.", [
                ("I'd like a coffee, please.", "Je voudrais un café, s'il vous plaît."),
                ("I'd like a soup, please.", "Je voudrais une soupe, s'il vous plaît."),
            ]),
            ("A", "Anything else?", "Autre chose ?"),
            ("B", "Yes, two coffees. How much is that?", "Oui, deux cafés. Combien ça fait ?"),
            ("A", "That's five euros.", "Cela fait cinq euros."),
            ("B", "Here you are. Thank you very much.", "Voici. Merci beaucoup."),
            ("A", "You're welcome. Have a nice day!", "De rien. Bonne journée !"),
        ],
    ),
    (
        "theme-directions", "Daily life", "Asking for directions",
        "You are looking for the station in an unfamiliar city.",
        ["sorry", "help", "where", "far", "minute"],
        [("Where is the station, please?", "Où est la gare, s'il vous plaît ?"),
         ("Go straight ahead, then turn left.", "Tout droit, puis à gauche.")],
        [
            ("A", "Excuse me, can you help me?", "Pardon, pouvez-vous m'aider ?"),
            ("B", "Yes, of course.", "Oui, bien sûr."),
            ("A", "Where is the station, please?", "Où est la gare, s'il vous plaît ?"),
            ("B", "Go straight ahead, then turn left.", "Tout droit, puis à gauche."),
            ("A", "Is it far?", "Est-ce loin ?"),
            ("B", "No, it's five minutes on foot.", "Non, cinq minutes à pied."),
            ("A", "Thank you very much!", "Merci beaucoup !"),
        ],
    ),
    (
        "theme-doctor", "Health", "At the doctor's",
        "You don't feel well. Body and health vocabulary.",
        ["problem", "feel", "since", "drink", "rest"],
        [("I don't feel well.", "Je ne me sens pas bien."),
         ("You should drink a lot and rest.", "Vous devez boire beaucoup et vous reposer.")],
        [
            ("A", "Hello, what's the problem?", "Bonjour, quel est le problème ?"),
            ("B", "I don't feel well.", "Je ne me sens pas bien."),
            ("A", "What exactly is wrong?", "Qu'est-ce qui ne va pas exactement ?"),
            ("B", "I have a headache and I'm tired.", "J'ai mal à la tête et je suis fatigué."),
            ("A", "Since when?", "Depuis quand ?"),
            ("B", "Since yesterday.", "Depuis hier."),
            ("A", "You should drink a lot and rest.", "Vous devez boire beaucoup et vous reposer."),
        ],
    ),
    (
        "theme-office-morning", "Work", "Arriving at the office in the morning",
        "Short exchange with a colleague at the start of the day.",
        ["hello", "work", "make", "report", "meeting", "need"],
        [("I have to write a report.", "Je dois écrire un rapport."),
         ("We have a meeting today.", "Nous avons une réunion aujourd'hui.")],
        [
            ("A", "Hi! Everything good?", "Salut ! Tout va bien ?"),
            ("B", "Yes, thanks. Lots of work today?", "Oui, merci. Beaucoup de travail aujourd'hui ?"),
            ("A", "A bit. I have to write a report.", "Un peu. Je dois écrire un rapport."),
            ("B", "And we have a meeting at ten.", "Et nous avons une réunion à dix heures."),
            ("A", "Right. See you later!", "D'accord. À tout à l'heure !"),
        ],
    ),
    (
        "theme-meeting", "Work", "During a meeting",
        "You didn't catch everything and you intervene politely.",
        ["understand", "repeat", "slow", "ask", "explain"],
        [("I don't quite understand.", "Je ne comprends pas tout à fait."),
         ("Could you repeat that, please?", "Pouvez-vous répéter, s'il vous plaît ?")],
        [
            ("A", "OK, let's start.", "Bon, on commence."),
            ("B", "Sorry, I don't quite understand.", "Pardon, je ne comprends pas tout à fait."),
            ("A", "No problem. I'll explain it again.", "Pas de problème. Je l'explique encore une fois.", [
                ("Could you speak more slowly, please?", "Pouvez-vous parler plus lentement, s'il vous plaît ?"),
                ("Could you repeat that, please?", "Pouvez-vous répéter, s'il vous plaît ?"),
            ]),
            ("B", "Of course. Is it clearer now?", "Bien sûr. Est-ce plus clair maintenant ?"),
            ("A", "Yes, thanks. I have one more question.", "Oui, merci. J'ai encore une question."),
        ],
    ),
    (
        "theme-appointment", "Work", "Making an appointment",
        "You agree on a time, on the phone or in person.",
        ["want", "week", "when", "hour", "send", "thank"],
        [("I'd like an appointment next week.", "Je voudrais un rendez-vous la semaine prochaine."),
         ("Does that work?", "Ça convient ?")],
        [
            ("A", "Hi, it's Tom.", "Bonjour, c'est Tom."),
            ("B", "Hi Tom, what can I do for you?", "Bonjour Tom, que puis-je faire pour toi ?"),
            ("A", "I'd like an appointment next week.", "Je voudrais un rendez-vous la semaine prochaine."),
            ("B", "Monday at nine, does that work?", "Lundi à neuf heures, ça convient ?"),
            ("A", "Yes, that works.", "Oui, ça convient."),
            ("B", "Perfect. I'll send you a confirmation.", "Parfait. Je t'envoie une confirmation."),
            ("A", "Thanks. See you Monday!", "Merci. À lundi !"),
        ],
    ),
    (
        "theme-leaving-work", "Work", "Leaving work at the end of the day",
        "You are leaving the office.",
        ["go", "now", "need", "evening", "nice", "tomorrow"],
        [("I have to go now.", "Je dois partir maintenant."),
         ("Have a nice evening!", "Bonne soirée !")],
        [
            ("A", "Well, I have to go now.", "Bon, je dois partir maintenant."),
            ("B", "Already? It's only five o'clock.", "Déjà ? Il n'est que cinq heures."),
            ("A", "Yes, I still have something to do.", "Oui, j'ai encore quelque chose à faire."),
            ("B", "No problem. Have a nice evening!", "Pas de problème. Bonne soirée !"),
            ("A", "Thanks, you too. See you tomorrow!", "Merci, toi aussi. À demain !"),
        ],
    ),
    (
        "theme-market", "Daily life", "At the market",
        "You are shopping at the market.",
        ["buy", "sell", "price", "fresh", "euro", "thank"],
        [("How much is it?", "Combien ça coûte ?"),
         ("Do you have any more ...?", "Avez-vous encore ... ?")],
        [
            ("A", "Hi! What are you buying today?", "Bonjour ! Qu'achetez-vous aujourd'hui ?"),
            ("B", "I'd like two pounds of apples, please.", "Je voudrais deux livres de pommes, s'il vous plaît."),
            ("A", "Anything else?", "Autre chose ?"),
            ("B", "Yes, a packet of soup too. How much is that altogether?", "Oui, aussi un paquet de soupe. Combien ça fait en tout ?"),
            ("A", "That's seven euros.", "Ça fait sept euros."),
            ("B", "Thank you very much!", "Merci beaucoup !"),
        ],
    ),
    (
        "theme-transport", "Daily life", "Bus and train",
        "You take the bus or the train.",
        ["bus", "ticket", "station", "arrive", "leave", "go"],
        [("What time does the next train leave?", "À quelle heure part le prochain train ?"),
         ("Where is the stop?", "Où est l'arrêt ?")],
        [
            ("A", "Hi, one ticket to the city centre, please.", "Bonjour, un billet pour le centre-ville, s'il vous plaît."),
            ("B", "Single or return?", "Aller simple ou aller-retour ?"),
            ("A", "Return, please.", "Aller-retour, s'il vous plaît."),
            ("B", "The bus leaves in ten minutes.", "Le bus part dans dix minutes."),
            ("A", "Thanks! Where does it leave from?", "Merci ! D'où part-il ?"),
            ("B", "Stop number three.", "Arrêt numéro trois."),
        ],
    ),
    (
        "theme-phone", "Daily life", "A phone call",
        "You call someone and leave a message.",
        ["phone", "call", "speak", "call", "message"],
        [("Hi, it's Tom.", "Bonjour, c'est Tom.")],
        [
            ("A", "Hi, it's Tom.", "Bonjour, c'est Tom."),
            ("B", "Hi Tom! How are you?", "Salut Tom ! Comment ça va ?"),
            ("A", "Good. I'm calling to ask if we can meet this afternoon.", "Bien. J'appelle pour demander si on peut se voir cet après-midi."),
            ("B", "Yes, that works. What time and where?", "Oui, ça va. À quelle heure et où ?"),
            ("A", "At five at the café downtown.", "À cinq heures au café en ville."),
            ("B", "Perfect, see you then!", "Parfait, à tout à l'heure !"),
        ],
    ),
    (
        "theme-weather", "Daily life", "Talking about the weather",
        "You talk about the weather.",
        ["weather", "today", "make", "sunny", "rain"],
        [("What's the weather like today?", "Quel temps fait-il aujourd'hui ?"),
         ("It's going to be colder tomorrow.", "Demain il fera plus froid.")],
        [
            ("A", "What's the weather like today?", "Quel temps fait-il aujourd'hui ?"),
            ("B", "It's sunny.", "Il fait soleil.", [
                ("It's raining and cold.", "Il pleut et il fait froid."),
                ("It's overcast.", "Le ciel est couvert."),
            ]),
            ("A", "It's going to be colder tomorrow.", "Demain il fera plus froid."),
            ("B", "Then I'd rather stay at home!", "Alors je préfère rester à la maison !"),
        ],
    ),
    (
        "theme-hotel", "Travel", "Booking a hotel room",
        "You book a room and confirm the details.",
        ["hotel", "night", "room", "breakfast", "include"],
        [("I'd like a room for two nights.", "Je voudrais une chambre pour deux nuits."),
         ("Is breakfast included?", "Le petit-déjeuner est-il inclus ?")],
        [
            ("A", "Good evening, welcome. What can I do for you?", "Bonsoir, bienvenue. Que puis-je faire pour vous ?"),
            ("B", "I'd like a room for two nights.", "Je voudrais une chambre pour deux nuits."),
            ("A", "For how many people?", "Pour combien de personnes ?"),
            ("B", "For two people, please.", "Pour deux personnes, s'il vous plaît.", [
                ("For one person.", "Pour une personne."),
                ("For three people.", "Pour trois personnes."),
            ]),
            ("A", "All right. Here's your key, please.", "C'est en ordre. Voici votre clé, s'il vous plaît."),
        ],
    ),
    (
        "theme-restaurant", "Daily life", "At the restaurant",
        "You order a meal. Polite form: I'd like ...",
        ["restaurant", "eat", "drink", "pay", "bill", "chef"],
        [("I'd like the dish of the day.", "Je voudrais le plat du jour."),
         ("Could we have the bill?", "Pouvons-nous avoir l'addition ?")],
        [
            ("A", "Good evening! Have you booked?", "Bonsoir ! Avez-vous réservé ?"),
            ("B", "Yes, under the name Muller.", "Oui, au nom de Muller."),
            ("A", "I'd like the dish of the day.", "Je voudrais le plat du jour.", [
                ("I'd like a soup.", "Je voudrais une soupe."),
                ("I'd like a steak.", "Je voudrais un steak."),
            ]),
            ("A", "What would you like to drink?", "Que voulez-vous boire ?"),
            ("B", "A glass of water, please.", "Un verre d'eau, s'il vous plaît."),
            ("B", "Could we have the bill?", "Pouvons-nous avoir l'addition ?"),
            ("A", "Of course. That's 38 euros.", "Bien sûr. Cela fait 38 euros."),
            ("B", "Thanks. Have a nice evening!", "Merci. Bonne soirée !"),
        ],
    ),
    (
        "theme-station", "Travel", "At the train station",
        "You ask for a ticket. Watch the times.",
        ["station", "train", "bus", "ticket", "time", "arrive", "go"],
        [("What time does the next train to Paris leave?", "À quelle heure part le prochain train pour Paris ?"),
         ("Which platform does the train leave from?", "De quel quai part le train ?")],
        [
            ("A", "Hi, I'd like a ticket to Paris, please.", "Bonjour, je voudrais un billet pour Paris, s'il vous plaît."),
            ("B", "For today or for tomorrow?", "Pour aujourd'hui ou pour demain ?"),
            ("A", "For tomorrow morning, please.", "Pour demain matin, s'il vous plaît.", [
                ("For this evening.", "Pour ce soir."),
                ("Return, please.", "Aller-retour, s'il vous plaît."),
            ]),
            ("B", "The train leaves tomorrow at eight. From platform two.", "Le train part demain à huit heures. Quai deux."),
            ("A", "How much is the ticket?", "Combien coûte le billet ?"),
            ("B", "Forty-four euros.", "Quarante-quatre euros."),
        ],
    ),
    (
        "theme-bank", "Daily life", "At the bank",
        "You open an account or withdraw money. Polite forms.",
        ["bank", "pay", "account", "money", "come"],
        [("I'd like to deposit money into my account.", "Je voudrais verser de l'argent sur mon compte."),
         ("How much can I withdraw here?", "Combien puis-je retirer ici ?")],
        [
            ("A", "Good morning, how can I help you?", "Bonjour, que puis-je faire pour vous ?"),
            ("B", "I'd like to deposit money into my account.", "Je voudrais verser de l'argent sur mon compte."),
            ("A", "Of course. How much?", "Volontiers. Combien ?"),
            ("B", "A hundred euros, please.", "Cent euros, s'il vous plaît."),
            ("A", "Done. Next, please.", "C'est fait. Suivant, s'il vous plaît."),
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
    ap.add_argument("--pack", default=str(REPO / "public/packs/en-fr/pack.json"))
    ap.add_argument("--out", default=str(REPO / "public/packs/en-fr/themes.json"))
    args = ap.parse_args()

    pack = json.loads(Path(args.pack).read_text(encoding="utf-8"))
    themes = []
    for tid, category, title, context, lemmas, key_phrases, steps in SCENES:
        nodes = []
        for i, step in enumerate(steps):
            speaker, en, fr = step[0], step[1], step[2]
            choices = step[3] if len(step) > 3 else None
            nodes.append(
                {
                    "id": f"{tid}-n{i}",
                    "speaker": speaker,
                    "text_lb": en,
                    "text_fr": fr,
                    "choices": (
                        [{"text_lb": c[0], "text_fr": c[1]} for c in choices]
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
                "key_phrases": [{"lb": en, "fr": fr} for en, fr in key_phrases],
                "dialogue": {"nodes": nodes},
                "provenance": {
                    "source": "projet-manuel (traduction des scènes lb)",
                    "license": "All rights reserved",
                    "url": None,
                },
                "status": "draft",
            }
        )

    doc = {"schema_version": 1, "lang": "en", "source_lang": "fr", "themes": themes}
    Path(args.out).write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(themes)} thèmes écrits dans {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
