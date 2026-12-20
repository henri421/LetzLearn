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
