#!/usr/bin/env python3
"""Génère examples_fr.json : traductions FR cumulatives des exemples du paquet.

Fichier séparé, marqué « draft » tant que non relu (plan v2). Les traductions
proviennent de contenus validés du projet (mini-dialogues, fiches). Les exemples
non encore traduits restent sans entrée et s'affichent sans traduction.

Usage : python3 scripts/build_translations.py
"""

from __future__ import annotations

import json
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent

# Phrases des mini-dialogues (content-src/fiches/mini_dialogues.pdf) -> traduction FR.
SEED = {
    "Moien! Wéi geet et?": "Salut ! Comment ça va ?",
    "Gutt, merci, an dir?": "Bien, merci, et toi ?",
    "Och gutt.": "Bien aussi.",
    "Wéi heeschs du?": "Comment tu t'appelles ?",
    "Ech heeschen Tom. An du?": "Je m'appelle Tom. Et toi ?",
    "Ech sinn d'Anne. Et freet mech.": "Moi c'est Anne. Enchantée.",
    "Wou kénns du hier?": "D'où viens-tu ?",
    "Ech kommen aus der Belsch.": "Je viens de Belgique.",
    "Moien, wat hätt dir gär?": "Bonjour, que désirez-vous ?",
    "Ech hätt gär e Brout, wann ech gelift.": "Je voudrais un pain, s'il vous plaît.",
    "Soss nach eppes?": "Autre chose ?",
    "Jo, zwee Kaffien. Wéi vill kascht dat?": "Oui, deux cafés. Combien ça coûte ?",
    "Dat mécht fënnef Euro.": "Cela fait cinq euros.",
    "Hei, wann ech gelift. Merci villmols.": "Voici, s'il vous plaît. Merci beaucoup.",
    "Gär geschitt. Schéinen Dag nach!": "De rien. Bonne journée !",
    "Pardon, kännt dir mir hëllefen?": "Pardon, pouvez-vous m'aider ?",
    "Jo, natierlech.": "Oui, bien sûr.",
    "Wou ass d'Gare, wann ech gelift?": "Où est la gare, s'il vous plaît ?",
    "Émmer riicht eraus, dann lénks.": "Toujours tout droit, puis à gauche.",
    "Ass et wäit?": "Est-ce loin ?",
    "Nee, fënnef Minutten zu Fouss.": "Non, cinq minutes à pied.",
    "Merci villmols!": "Merci beaucoup !",
    "Moien, wat ass de Problem?": "Bonjour, quel est le problème ?",
    "Ech fille mech net gutt.": "Je ne me sens pas bien.",
    "Wat hutt dir genee?": "Qu'avez-vous exactement ?",
    "Ech hu Kappwéi a sinn midd.": "J'ai mal à la tête et je suis fatigué.",
    "Zënter wéini?": "Depuis quand ?",
    "Zënter gëschter.": "Depuis hier.",
    "Dir musst vill drénken an dech ausrouen.": "Vous devez boire beaucoup et vous reposer.",
    "Moien! Alles gutt?": "Salut ! Tout va bien ?",
    "Jo, merci. Vill Aarbecht haut?": "Oui, merci. Beaucoup de travail aujourd'hui ?",
    "Ech muss e Rapport schreiwen.": "Je dois écrire un rapport.",
    "Mir hunn haut eng Reunioun.": "Nous avons une réunion aujourd'hui.",
    "Richteg. Bis herno!": "C'est vrai. À tout à l'heure !",
    "Also, mir fänken un.": "Bon, nous commençons.",
    "Pardon, ech verstinn dat net ganz.": "Pardon, je ne comprends pas tout à fait.",
    "Kee Problem. Ech erklären et nach eng Kéier.": "Pas de problème. Je l'explique encore une fois.",
    "Kënnt dir méi lues schwätzen, wann ech gelift?": "Pouvez-vous parler plus lentement, s'il vous plaît ?",
    "Natierlech. Ass et elo méi kloer?": "Bien sûr. Est-ce plus clair maintenant ?",
    "Jo, merci. Ech hunn nach eng Fro.": "Oui, merci. J'ai encore une question.",
    "Moien, hei ass den Tom.": "Bonjour, c'est Tom.",
    "Moien Tom, wat kann ech fir dech maachen?": "Bonjour Tom, que puis-je faire pour toi ?",
    "Ech hätt gär en Termin d'nächst Woch.": "Je voudrais un rendez-vous la semaine prochaine.",
    "Méindeg um néng Auer, geet dat?": "Lundi à neuf heures, ça convient ?",
    "Jo, dat passt gutt.": "Oui, cela convient bien.",
    "Perfekt. Ech schécken dir eng Confirmatioun.": "Parfait. Je t'envoie une confirmation.",
    "Merci. Bis Méindeg!": "Merci. À lundi !",
    "Esou, ech muss elo goen.": "Voilà, je dois partir maintenant.",
    "Schonn? Et ass eréischt fënnef Auer.": "Déjà ? Il n'est que cinq heures.",
    "Jo, ech hunn nach eppes ze maachen.": "Oui, j'ai encore quelque chose à faire.",
    "Kee Problem. Schéinen Owend!": "Pas de problème. Bonne soirée !",
    "Merci, dir och. Bis muer!": "Merci, à toi aussi. À demain !",
    "Wéi geet et?": "Comment ça va ?",
    "Ech kommen aus ...": "Je viens de ...",
    "Wéi heescht dir?": "Comment vous appelez-vous ?",
    "Ech sinn midd.": "Je suis fatigué.",
    "Mir hunn Zäit.": "Nous avons le temps.",
    "Hatt huet en Hond.": "Il/elle a un chien.",
    "Ech verstinn dat net ganz.": "Je ne comprends pas tout à fait.",
    "Wéi vill Auer ass et?": "Quelle heure est-il ?",
    "Et ass dräi Auer.": "Il est trois heures.",
    "Ech schaffen op engem Projet.": "Je travaille sur un projet.",
    "Ech hunn eng Fro.": "J'ai une question.",
    "Ech schécken dir d'Dokument.": "Je t'envoie le document.",
    "Ech muss mam Chef schwätzen.": "Je dois parler au chef.",
    "Kee Problem.": "Pas de problème.",
}



# Phrases modèles des fiches semaines 1-2 (content-src/fiches/*.pdf)
SEED.update({
    "Ech sinn midd": "Je suis fatigué.",
    "Du bass frëndlech": "Tu es aimable.",
    "Mir hunn Zäit": "Nous avons le temps.",
    "Hatt huet en Hond": "Il/elle a un chien.",
    "Ech wunnen": "J'habite (je vis)",
    "du wunns": "tu habites",
    "hie wunnt": "il habite",
    "ech schaffe": "je travaille",
    "du schaffs": "tu travailles",
    "hie schafft": "il travaille",
    "ech spillen": "je joue",
    "du känns": "tu viens",
    "hie kännt": "il vient",
    "du gees": "tu vas",
    "hie geet": "il va",
    "Ech schaffen haut": "Je travaille aujourd'hui.",
    "Haut schaffen ech": "Aujourd'hui, je travaille.",
    "Schaffs du haut?": "Tu travailles aujourd'hui ?",
    "Wat maachs du?": "Que fais-tu ?",
    "Wien ass dat?": "Qui est-ce ?",
    "Wou wunns du?": "Où habites-tu ?",
    "Wéini kënns du?": "Quand viens-tu ?",
    "Firwat net?": "Pourquoi pas ?",
    "Ech verstinn net": "Je ne comprends pas.",
    "de Mann": "l'homme",
    "d'Fra": "la femme",
    "d'Kand": "l'enfant",
    "den Auto": "la voiture (le n tombe : de Bus)",
    "de Bus": "le bus",
    "Et ass dräi Auer": "Il est trois heures.",
    "Ech kann Lëtzebuergesch schwätzen": "Je peux parler luxembourgeois.",
    "Kanns du mir hëllefen?": "Peux-tu m'aider ?",
    "Ech muss elo goen": "Je dois partir maintenant.",
    "Mir mussen de Projet fäerdeg maachen": "Nous devons terminer le projet.",
    "Kënnt dir dat widderhuelen?": "Pouvez-vous répéter cela ?",
    "Ech wëll e Kaffi": "Je veux un café.",
    "Wëlls du eppes drénken?": "Veux-tu boire quelque chose ?",
    "Däerf ech eran?": "Puis-je entrer ?",
    "Du solls méi lues schwätzen": "Tu devrais parler plus lentement.",
    "Ech kann muer de Rapport schreiwen": "Je peux écrire le rapport demain.",
    "Muer kann ech de Rapport schreiwen": "Demain, je peux écrire le rapport.",
    "Kanns du de Rapport schreiwen?": "Peux-tu écrire le rapport ?",
    "Ech kann haut net kommen": "Je ne peux pas venir aujourd'hui.",
    "Ech hunn keng Zäit": "Je n'ai pas le temps.",
    "Ech schaffen op engem Projet": "Je travaille sur un projet.",
    "Ech hunn eng Fro": "J'ai une question.",
    "Mir hunn haut eng Reunioun": "Nous avons une réunion aujourd'hui.",
    "Ech verstinn dat net ganz": "Je ne comprends pas tout à fait.",
    "Kënnt dir dat widderhuelen, wann ech gelift?": "Pouvez-vous répéter, s'il vous plaît ?",
    "Wéini ass den Termin?": "Quand est le rendez-vous ?",
    "Ech schécken dir d'Dokument": "Je t'envoie le document.",
    "Ech muss mam Chef schwätzen": "Je dois parler au chef.",
    "Kee Problem": "Pas de problème.",
    "Ech fänken um aacht Auer un": "Je commence à huit heures.",
    "Ech stinn fréi op": "Je me lève tôt.",
    "Ech halen elo op": "J'arrête maintenant.",
    "Ech kommen muer zeréck": "Je reviens demain.",
    "Ech muss fréi opstoen": "Je dois me lever tôt.",
    "Ech schaffen muer": "Je travaille demain.",
    "Ech ginn elo schaffen": "Je vais travailler maintenant.",
    "Ech wäert muer do sinn": "Je serai là demain.",
    "Kënnt dir mir dat erklären?": "Pouvez-vous m'expliquer cela ?",
})

def norm(s: str) -> str:
    import re

    return re.sub(r"\s+", " ", s.replace("’", "'")).strip().rstrip(".,;:!?").lower()


def main() -> int:
    pack_path = REPO / "public/packs/lb-fr/pack.json"
    out = REPO / "public/packs/lb-fr/examples_fr.json"
    pack = json.loads(pack_path.read_text(encoding="utf-8"))
    seed = {norm(k): v for k, v in SEED.items()}
    doc: dict = {"schema_version": 1, "lang": "lb", "status": "draft", "examples_fr": {}}
    count = 0
    for lex in pack["lexemes"]:
        for ex in lex.get("examples", []):
            key = norm(ex["text"])
            hit = seed.get(key)
            if not hit:
                # repli : une phrase seed contenue dans l'exemple -> sa traduction
                for sk, sv in seed.items():
                    if len(sk) > 8 and sk in key:
                        hit = sv
                        break
            if hit:
                doc["examples_fr"].setdefault(lex["id"], {})[ex["text"].strip()] = {
                    "fr": hit,
                    "status": "draft",
                }
                count += 1
    out.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{count} traductions (draft) écrites dans {out}")
    # File de relecture : exemples du palier 1 sans traduction, à traduire puis à valider.
    queue = REPO / "content-src/examples_palier1_a_traduire.txt"
    lines = ["# Exemples du palier 1 à traduire (FR) — compléter la colonne après « => »",
             "# Format : phrase luxembourgeoise => traduction française", ""]
    seen_q = set()
    for lex in pack["lexemes"]:
        if lex["tier"] != 1:
            continue
        for ex in lex.get("examples", []):
            t = ex["text"].strip()
            if t in seen_q or t in doc["examples_fr"].get(lex["id"], {}):
                continue
            seen_q.add(t)
            lines.append(f"{t} =>")
    queue.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"file de relecture palier 1 : {len(seen_q)} exemples dans {queue}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
