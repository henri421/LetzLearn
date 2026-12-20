#!/usr/bin/env python3
"""Génère parcours.json pour le paquet en-fr : parcours guidé (unités ordonnées).

Unités « lesson » rédigées pour l'anglais (points de grammaire) et unités
« themes » adossées aux catégories de themes.json (build_themes_en.py).

Usage : python3 scripts/build_parcours_en.py [--out public/packs/en-fr/parcours.json]
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent

UNIT_CEFR = {
    "en-u1-greetings": "A1",
    "en-u2-pronunciation": "A1",
    "en-u3-be-have": "A1",
    "en-u4-present": "A1",
    "en-u5-questions": "A1",
    "en-u6-articles": "A1",
    "en-u7-numbers-time": "A1",
    "en-u8-modals": "A2",
    "en-u9-work": "A2",
    "en-u10-future": "A2",
    "en-u11-pronouns": "A1",
    "en-u12-past": "A2",
    "en-u13-negation": "A1",
    "en-u14-themes-daily": "A1",
    "en-u15-themes-work": "A2",
}

UNITS = [
    {
        "id": "en-u1-greetings",
        "kind": "lesson",
        "title": "Greetings and introductions",
        "subtitle": "The first sentences you can use",
        "points": [
            "Hello / Hi = bonjour ; Goodbye / Bye = au revoir ; Please ; Thank you ; Sorry ; Excuse me.",
            "How are you? / Fine, thanks. And you?",
            "I'm Tom. / What's your name? / I come from ...",
            "Nice to meet you = enchanté.",
        ],
    },
    {
        "id": "en-u2-pronunciation",
        "kind": "lesson",
        "title": "Pronunciation basics",
        "subtitle": "th, r, vowel length",
        "points": [
            "th (think, this) : langue entre les dents — deux prononciations (sourd/sonore).",
            "r anglais : pointe de la langue repliée, ne se prononce pas en fin de mot (car = « kaa »).",
            "Voyelles longues/courtes : ship / sheep, full / fool.",
        ],
    },
    {
        "id": "en-u3-be-have",
        "kind": "lesson",
        "title": "be and have",
        "subtitle": "The two most frequent verbs",
        "points": [
            "Model sentences: I'm tired. We have time. She has a dog.",
        ],
        "table": {
            "headers": ["", "be (être)", "have (avoir)"],
            "rows": [
                ["I", "am", "have"],
                ["you", "are", "have"],
                ["he/she/it", "is", "has"],
                ["we", "are", "have"],
                ["they", "are", "have"],
            ],
        },
    },
    {
        "id": "en-u4-present",
        "kind": "lesson",
        "title": "The present simple",
        "subtitle": "Subject + verb, with a 3rd person -s",
        "points": [
            "I/you/we/they work ; he/she/it works.",
            "Negatives and questions use do/does: I don't work. Do you work? Does she work?",
        ],
    },
    {
        "id": "en-u5-questions",
        "kind": "lesson",
        "title": "Asking questions",
        "subtitle": "Question word + do/does + subject + verb",
        "points": [
            "What / where / when / why / how + do/does: What do you do? Where do you live?",
            "Yes/no questions: Do you speak English? Is it far?",
            "Negation: not after the verb or auxiliary (I don't understand).",
        ],
    },
    {
        "id": "en-u6-articles",
        "kind": "lesson",
        "title": "Articles",
        "subtitle": "a / an / the",
        "points": [
            "a devant une consonne, an devant une voyelle : a car, an apple.",
            "the pour le connu / déjà mentionné : the station, the bill.",
            "Pas d'article devant les noms abstraits/pluriels généraux : I like coffee.",
        ],
    },
    {
        "id": "en-u7-numbers-time",
        "kind": "lesson",
        "title": "Numbers, days and telling the time",
        "subtitle": "Counting to ten, saying the time",
        "points": [
            "one, two, three, four, five, six, seven, eight, nine, ten ; eleven, twelve ; twenty, thirty.",
            "Days: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.",
            "What time is it? → It's three o'clock.",
        ],
    },
    {
        "id": "en-u8-modals",
        "kind": "lesson",
        "title": "Modal verbs",
        "subtitle": "can, must, want, should",
        "points": [
            "Modal + base verb (no to, no -s): I can swim. She must go.",
            "Polite request: Could you help me? I'd like a coffee (more polite than want).",
        ],
        "table": {
            "headers": ["", "can", "must", "want"],
            "rows": [
                ["I", "can", "must", "want"],
                ["you", "can", "must", "want"],
                ["he/she/it", "can", "must", "wants"],
                ["we", "can", "must", "want"],
            ],
        },
    },
    {
        "id": "en-u9-work",
        "kind": "lesson",
        "title": "Useful phrases at work",
        "subtitle": "Ready-to-use blocks",
        "points": [
            "I work on a project. / I have a question. / We have a meeting today.",
            "Could you explain that? / Could you repeat that, please?",
            "I don't quite understand. / When is the appointment? / No problem.",
        ],
    },
    {
        "id": "en-u10-future",
        "kind": "lesson",
        "title": "Talking about the future",
        "subtitle": "be going to + present with a time word",
        "points": [
            "Present + time word: I'm working tomorrow.",
            "Intention: be going to + verb (I'm going to work now).",
            "Prediction: will + verb (It will be colder tomorrow).",
        ],
    },
    {
        "id": "en-u11-pronouns",
        "kind": "lesson",
        "title": "Personal pronouns",
        "subtitle": "I, you, he, she, it, we, they",
        "points": [
            "it = neutre, pour les choses et les animaux (the dog → it).",
        ],
        "table": {
            "headers": ["", "subject", "object"],
            "rows": [
                ["I", "I", "me"],
                ["you", "you", "you"],
                ["he", "he", "him"],
                ["she", "she", "her"],
                ["we", "we", "us"],
                ["they", "they", "them"],
            ],
        },
    },
    {
        "id": "en-u12-past",
        "kind": "lesson",
        "title": "The past simple",
        "subtitle": "The spoken past tense",
        "points": [
            "Regular: -ed (I worked). Irregulars to learn: go → went, have → had, be → was/were.",
            "Negative/question with did: I didn't work. Did you work?",
        ],
    },
    {
        "id": "en-u13-negation",
        "kind": "lesson",
        "title": "Negation",
        "subtitle": "not, no, don't",
        "points": [
            "not after be/auxiliary: I'm not tired. I don't understand.",
            "no devant un nom : I have no time. There is no bus.",
        ],
    },
    {
        "id": "en-u14-themes-daily",
        "kind": "themes",
        "title": "Everyday scenes",
        "subtitle": "Café, bakery, directions, doctor, market",
        "theme_category": "Daily life",
    },
    {
        "id": "en-u15-themes-work",
        "kind": "themes",
        "title": "Work scenes",
        "subtitle": "Office, meeting, appointment, leaving work",
        "theme_category": "Work",
    },
]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(REPO / "public/packs/en-fr/parcours.json"))
    args = ap.parse_args()
    units = [{**u, "cefr": UNIT_CEFR[u["id"]]} for u in UNITS]
    doc = {"schema_version": 1, "lang": "en", "source_lang": "fr", "units": units}
    Path(args.out).write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(UNITS)} unités écrites dans {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
