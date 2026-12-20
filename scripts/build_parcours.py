#!/usr/bin/env python3
"""Génère parcours.json : le parcours guidé (unités ordonnées, déblocage progressif).

Unités « lesson » inspirées des fiches semaines 1-2 (content-src/fiches/) et
unités « themes » adossées aux catégories de themes.json.

Usage : python3 scripts/build_parcours.py [--out public/packs/lb-fr/parcours.json]
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent

UNIT_CEFR = {
    "u1-salutations": "A1",
    "u2-prononciation": "A1",
    "u3-sinn-hunn": "A1",
    "u4-present": "A1",
    "u5-questions": "A1",
    "u6-articles": "A1",
    "u7-nombres": "A1",
    "u8-modaux": "A2",
    "u9-travail": "A2",
    "u10-particules": "A2",
    "u11-futur": "A2",
    "u12-themes-quotidien": "A1",
    "u13-themes-travail": "A2",
    "u14-pronoms": "A1",
    "u15-perfekt": "A2",
    "u16-negation": "A1",
    "u17-conditionnel": "B1",
    "u18-subjonctif": "B1",
    "u19-discours-indirect": "B1",
    "u20-relatives": "B1",
    "u21-reflechis": "B1",
    "u22-comparatif": "B2",
    "u23-plus-que-parfait": "B2",
    "u24-connecteurs": "B2",
    "u25-passif": "B2",
    "u26-hypotheses": "B2",
    "u27-registres": "C1",
    "u28-nominalisations": "C1",
    "u29-subjonctif-avance": "C1",
    "u30-connecteurs-avances": "C1",
    "u31-passif-avance": "C1",
    "u32-ellipse": "C1",
    "u33-idiomes": "C2",
    "u34-proverbes": "C2",
    "u35-style-soutenu": "C2",
    "u36-nuances": "C2"
}

UNITS = [
    {
        "id": "u1-salutations",
        "kind": "lesson",
        "title": "Salutations et présentation",
        "subtitle": "Les premières phrases utilisables",
        "points": [
            "Moien = bonjour (toute la journée) ; Äddi = au revoir ; Merci ; wann ech gelift ; Pardon.",
            "Wéi geet et? / Gutt, merci. An dir?",
            "Ech heeschen ... / Wéi heescht dir? / Ech kommen aus ...",
            "Vouvoiement : dir (comme l'allemand ihr, mais aussi politesse).",
        ],
    },
    {
        "id": "u2-prononciation",
        "kind": "lesson",
        "title": "Prononciation et orthographe",
        "subtitle": "ë, é, ä, ch, sch, w",
        "points": [
            "ë = voyelle centrale (ech, Frënd, fënnef) ; é = é fermé (Kéis) ; ä = è ouvert (Äddi, Mäerz).",
            "ch = guttural allemand (ech, Nuecht) ; sch = ch français (schaffen, schéin).",
            "w se prononce v (Waasser = « vaasser »).",
        ],
    },
    {
        "id": "u3-sinn-hunn",
        "kind": "lesson",
        "title": "sinn et hunn",
        "subtitle": "Les deux verbes les plus fréquents",
        "points": [
            "Phrases modèles : Ech sinn midd. Mir hunn Zäit. Hatt huet en Hond.",
        ],
        "quiz": [{"q": "« du bass » — quel verbe ?", "options": ["sinn (être)", "hunn (avoir)", "kommen (venir)"], "answer": 0}, {"q": "« hien huet » — traduction ?", "options": ["il a", "il est", "il vient"], "answer": 0}, {"q": "« mir ___ vu Lëtzebuerg » (nous sommes)", "options": ["sinn", "hunn", "kommen"], "answer": 0}],
        "table": {
            "headers": ["", "sinn (être)", "hunn (avoir)"],
            "rows": [
                ["ech", "sinn", "hunn"],
                ["du", "bass", "hues"],
                ["hien/si/hatt", "ass", "huet"],
                ["mir", "sinn", "hunn"],
                ["dir", "sidd", "hutt"],
                ["si", "sinn", "hunn"],
            ],
        },
    },
    {
        "id": "u4-present",
        "kind": "lesson",
        "title": "Le présent des verbes réguliers",
        "subtitle": "Une régularité remarquable",
        "points": [
            "Radical = infinitif moins -en ; ech, mir, si = infinitif.",
            "Quelques verbes changent de voyelle à du/hien : du känns (kommen), du gees (goen).",
        ],
        "quiz": [{"q": "Conjugaison de maachen à la 2e personne (du) ?", "options": ["méchs", "mécht", "maachen"], "answer": 0}, {"q": "« hien mächt » — infinitif ?", "options": ["maachen", "kommen", "sinn"], "answer": 0}],
        "table": {
            "headers": ["", "kucken (regarder)"],
            "rows": [
                ["ech", "kucken"],
                ["du", "kucks"],
                ["hien/si/hatt", "kuckt"],
                ["mir", "kucken"],
                ["dir", "kuckt"],
                ["si", "kucken"],
            ],
        },
    },
    {
        "id": "u5-questions",
        "kind": "lesson",
        "title": "Poser des questions",
        "subtitle": "Verbe en 2e position, inversion",
        "points": [
            "wat, wien, wou, wéini, wéi, firwat en tête, puis le verbe : Wat maachs du?",
            "Question oui/non : inversion sujet-verbe (Schaffs du haut?).",
            "Négation : net après le verbe (Ech verstinn net) ; keen/keng pour nier un nom.",
        ],
    },
    {
        "id": "u6-articles",
        "kind": "lesson",
        "title": "Articles, genre et règle de l'Eifel",
        "subtitle": "Trois genres, une règle propre au luxembourgeois",
        "points": [
            "Défini : de/den (masculin), d' (féminin et neutre) : de Mann, d'Fra, d'Kand.",
            "Indéfini : en (masc.), eng (fém.), en (neutre).",
            "Règle de l'Eifel : le -n final tombe devant la plupart des consonnes (den Auto → de Bus).",
        ],
    },
    {
        "id": "u7-nombres",
        "kind": "lesson",
        "title": "Nombres, jours et heure",
        "subtitle": "Compter jusqu'à dix, dire l'heure",
        "points": [
            "eent, zwee, dräi, véier, fënnef, sechs, siwen, aacht, néng, zéng ; eelef, zwielef ; zwanzeg, drësseg.",
            "Jours : Méindeg, Dënschdeg, Mëttwoch, Donneschdeg, Freideg, Samschdeg, Sonndeg.",
            "Wéi vill Auer ass et? → Et ass dräi Auer.",
        ],
    },
    {
        "id": "u8-modaux",
        "kind": "lesson",
        "title": "Les verbes modaux",
        "subtitle": "kënnen, mussen, wëllen, däerfen, sollen, wäerten",
        "points": [
            "Infinitif du verbe principal rejeté en fin : Ech kann Lëtzebuergesch schwätzen.",
            "Demande polie : Kënnt dir mir hëllefen? ; Ech hätt gär e Kaffi (plus poli que wëllen).",
        ],
        "quiz": [{"q": "« ech muss elo goen » — position de l'infinitif ?", "options": ["à la fin", "au milieu", "au début"], "answer": 0}, {"q": "« ech ka schwammen » = ?", "options": ["je sais nager", "je dois nager", "je veux nager"], "answer": 0}],
        "table": {
            "headers": ["", "kënnen", "mussen", "wëllen"],
            "rows": [
                ["ech", "kann", "muss", "wëll"],
                ["du", "kanns", "muss", "wëlls"],
                ["hien/si/hatt", "kann", "muss", "wëllt"],
                ["mir", "kënnen", "mussen", "wëllen"],
                ["dir", "kënnt", "musst", "wëllt"],
                ["si", "kënnen", "mussen", "wëllen"],
            ],
        },
    },
    {
        "id": "u9-travail",
        "kind": "lesson",
        "title": "Phrases utiles au travail",
        "subtitle": "Des blocs directement mobilisables",
        "points": [
            "Ech schaffen op engem Projet. / Ech hunn eng Fro. / Mir hunn haut eng Reunioun.",
            "Kënnt dir mir dat erklären? / Kënnt dir dat widderhuelen, wann ech gelift?",
            "Ech verstinn dat net ganz. / Wéini ass den Termin? / Kee Problem.",
        ],
    },
    {
        "id": "u10-particules",
        "kind": "lesson",
        "title": "Verbes à particule séparable",
        "subtitle": "La particule saute en fin de phrase",
        "points": [
            "ufänken → Ech fänken um aacht Auer un. ; opstoen → Ech stinn fréi op.",
            "ophalen → Ech halen elo op. ; zeréckkommen → Ech kommen muer zeréck.",
            "Avec un modal, le verbe reste à l'infinitif (soudé) : Ech muss fréi opstoen.",
        ],
    },
    {
        "id": "u11-futur",
        "kind": "lesson",
        "title": "Parler du futur",
        "subtitle": "Pas de futur obligatoire",
        "points": [
            "Le présent + un mot de temps suffit : Ech schaffen muer.",
            "Intention immédiate : ginn + infinitif (Ech ginn elo schaffen).",
            "Futur explicite : wäerten + infinitif (Ech wäert muer do sinn).",
        ],
    },
    {
        "id": "u12-themes-quotidien",
        "kind": "themes",
        "title": "Scènes de la vie quotidienne",
        "subtitle": "Café, boulangerie, chemin, médecin",
        "theme_category": "Vie quotidienne",
    },
    {
        "id": "u13-themes-travail",
        "kind": "themes",
        "title": "Scènes au travail",
        "subtitle": "Bureau, réunion, rendez-vous, congé",
        "theme_category": "Travail",
    },
    {
        "id": "u14-pronoms",
        "kind": "lesson",
        "title": "Pronoms personnels",
        "subtitle": "ech, du, hien, si, hatt, mir, dir, si",
        "points": [
            "hatt = neutre (d'Meedchen, grammaticalement neutre), sans équivalent français direct.",
            "Le vouvoiement se fait avec dir, comme le pluriel (à la manière de l'allemand).",
        ],
        "table": {
            "headers": ["", "pronom sujet"],
            "rows": [
                ["ech", "je"],
                ["du", "tu"],
                ["hien", "il"],
                ["si", "elle / ils"],
                ["hatt", "il/elle (neutre)"],
                ["mir", "nous"],
                ["dir", "vous"],
            ],
        },
    },
    {
        "id": "u15-perfekt",
        "kind": "lesson",
        "title": "Le passé composé (Perfekt)",
        "subtitle": "Le temps du passé parlé",
        "points": [
            "Auxiliaire sinn ou hunn au présent + participe passé en fin de phrase.",
            "Ech si mam Bus komm (venir). Ech hunn e Buch kaaft (kafen).",
            "Attention :hun + participe, sinn + participe selon le verbe (mouvement/état -> sinn).",
        ],
        "quiz": [{"q": "Perfekt de « schreiwen » (j'ai écrit) ?", "options": ["hu geschriwwen", "hu geschreiwen", "hunn geschriwwen"], "answer": 0}, {"q": "Auxiliaire du Perfekt ?", "options": ["hunn", "sinn", "ginn"], "answer": 0}],
    },
    {
        "id": "u16-negation",
        "kind": "lesson",
        "title": "La négation",
        "subtitle": "net, keen, keng",
        "points": [
            "net = ne … pas, placé après le verbe : Ech verstinn net.",
            "Pour nier un nom : keen (masc.), keng (fém.), keen (neutre) : Ech hunn keng Zäit.",
        ],
        "quiz": [{"q": "« ech versti ___ keen Englesch » ?", "options": ["net", "keen", "nämlech"], "answer": 0}, {"q": "« keen huet et gesot » = ?", "options": ["personne ne l'a dit", "quelqu'un l'a dit", "tout le monde l'a dit"], "answer": 0}],
    },
    {
        "id": "u17-conditionnel",
        "kind": "lesson",
        "title": "Le conditionnel (Konjunktiv II)",
        "subtitle": "wieren, hätt, kéint, wëllt — souhait, politesse, hypothèse",
        "points": [
            "ech wier gär … = je voudrais bien … (politesse).",
            "Kënns du mer hëllefen? = Tu pourrais m'aider?",
            "Formes de wieren (être/aurait) : wier, wiers, wier, wieren, wiert, wieren.",
        ],
        "quiz": [{"q": "« ech wier gär … » = ?", "options": ["je voudrais bien…", "je suis…", "j'étais…"], "answer": 0}, {"q": "Conditionnel de sinn, 1re personne ?", "options": ["wier", "wierst", "wieren"], "answer": 0}, {"q": "Conditionnel de hunn, 3e personne (hien) ?", "options": ["hätt", "hätt", "hätten"], "answer": 1}],
        "table": {
            "headers": ["", "sinn → wier", "hunn → hätt", "kënnen → kéint", "wëllen → wëllt"],
            "rows": [
                ["ech", "wier", "hätt", "kéint", "wëllt"],
                ["du", "wiers", "häts", "kéints", "wëlls"],
                ["hien/si", "wier", "hätt", "kéint", "wëllt"],
                ["mir", "wieren", "hätten", "kéinten", "wëllen"],
                ["dir", "wiert", "hätt", "kéint", "wëllt"],
                ["si", "wieren", "hätten", "kéinten", "wëllen"],
            ],
        },
    },
    {
        "id": "u18-subjonctif",
        "kind": "lesson",
        "title": "Le subjonctif avec wann (B1)",
        "subtitle": "Hypothèses irréelles : wann ech Zäit hätt, …",
        "points": [
            "wann + Konjunktiv II pour l'irréel : wann ech Sue hätt, géif ech … kaafen.",
            "géif … + infinitif remplace le conditionnel dans la subordonnée.",
            "Wann et reent, da ginn ech net eraus. (réel = indicatif).",
        ],
        "quiz": [{"q": "« wann ech Sue hätt, géif ech … » — type de phrase ?", "options": ["irréel (hypothèse)", "réel", "ordre"], "answer": 0}],
    },
    {
        "id": "u19-discours-indirect",
        "kind": "lesson",
        "title": "Le discours indirect (B1)",
        "subtitle": "hien seet, hie wier krank — dass + verbe en fin",
        "points": [
            "hien seet, datt hie krank ass. = Il dit qu'il est malade.",
            "Verbe rejeté en fin de subordonnée après dass.",
            "ech froen, ob hie kommen kann. = Je demande s'il peut venir.",
        ],
    },
    {
        "id": "u20-relatives",
        "kind": "lesson",
        "title": "Les pronoms relatifs (B1)",
        "subtitle": "dee/déi/datt, avec cas (datif : mat deem / mat där …)",
        "points": [
            "d'Fra, déi do sitt, ass meng Schwëster. = La femme qui est assise là est ma sœur.",
            "dat ass alles, wat ech weess. = C'est tout ce que je sais.",
            "Avec préposition + datif : d'Buch, mat deem ech schaffen, …",
        ],
    },
    {
        "id": "u21-reflechis",
        "kind": "lesson",
        "title": "Les verbes réfléchis (B1)",
        "subtitle": "sech freeën, sech undoen, sech upaken",
        "points": [
            "ech freeë mech, du frees dech, hien freet sech, mir freeën eis, dir frot iech, si freeë sech.",
            "Au Perfekt : ech hu mech gefreet.",
        ],
    },
    {
        "id": "u22-comparatif",
        "kind": "lesson",
        "title": "Comparatif et superlatif (B2)",
        "subtitle": "méi … ewéi, sou … ewéi, am …sten",
        "points": [
            "d'Stad ass méi grouss ewéi d'Duerf. = La ville est plus grande que le village.",
            "hien ass sou grouss ewéi säi Brudder. = Il est aussi grand que son frère.",
            "dat ass dat schéinst Haus am Duerf. = C'est la plus belle maison du village (am + -sten + datif).",
        ],
        "quiz": [{"q": "« d'Stad ass ___ grouss ewéi d'Duerf » ?", "options": ["méi", "manner", "sou"], "answer": 0}, {"q": "Superlatif : « dat schéinst Haus ___ Duerf » ?", "options": ["am", "op", "an"], "answer": 0}],
    },
    {
        "id": "u23-plus-que-parfait",
        "kind": "lesson",
        "title": "Le plus-que-parfait (B2)",
        "subtitle": "hat geschafft — action antérieure à une autre action passée",
        "points": [
            "ech hat geschafft, ier hie komm ass. = J'avais travaillé avant qu'il arrive.",
            "hatt + participe passé (comme Perfekt, mais auxiliaire à l'imparfait).",
        ],
    },
    {
        "id": "u24-connecteurs",
        "kind": "lesson",
        "title": "Les connecteurs logiques (B2)",
        "subtitle": "well, dofir, awer, obwuel, soss, dowéinst",
        "points": [
            "well = parce que (verbe en fin) : ech bleiwen doheem, well et reent.",
            "dofir / dofir = c'est pourquoi (inversion) : et reent, dofir ginn ech net eraus.",
            "obwuel = bien que (verbe en fin) ; awer = mais (pas d'inversion) ; soss = sinon.",
        ],
    },
    {
        "id": "u25-passif",
        "kind": "lesson",
        "title": "La voix passive (B2)",
        "subtitle": "ginn + participe passé : et gëtt gemaach",
        "points": [
            "Aktif : de Bäcker bäckt d'Brout. → Passif : d'Brout gëtt vum Bäcker gebak.",
            "Auxiliaire ginn + participe ; l'agent avec vun.",
        ],
        "quiz": [{"q": "Passif de « de Bäcker bäckt d'Brout » ?", "options": ["d'Brout gëtt vum Bäcker gebak", "d'Brout bäckt de Bäcker", "de Bäcker gëtt gebak"], "answer": 0}],
    },
    {
        "id": "u26-hypotheses",
        "kind": "lesson",
        "title": "Hypothèses avancées (B2)",
        "subtitle": "wann ech Sue hätt, géif ech … — irréel présent et passé",
        "points": [
            "Présent irréel : wann ech Zäit hätt, géif ech matkommen.",
            "Passé irréel : wann ech komm wier, hätt ech et gesinn. (Konjunktiv II du Perfekt)",
        ],
    },

    {
        "id": "u27-registres",
        "kind": "lesson",
        "title": "Les registres de langue (C1)",
        "subtitle": "soutenu, neutre, familier — adapter son ton",
        "points": [
            "Soutenu : ech hätt gär … / merci villmols ; familier : merci / danke schéin.",
            "Verbes familiers : kucken (regarder) vs kucken am Sënn vu « gucken » ; « kapott » vs « fäerdeg ».",
            "Adapter le registre à l'interlocuteur (vous de politesse : dir/Är).",
        ],
    },
    {
        "id": "u28-nominalisations",
        "kind": "lesson",
        "title": "Nominalisations (C1)",
        "subtitle": "Transformer une phrase en nom : d'Erklärung vun …",
        "points": [
            "Verb → nom : erklären → d'Erklärung ; decide → d'Entscheedung.",
            "La nominalisation allège le style soutenu : « ech entscheede mech » → « meng Entscheedung ass … ».",
        ],
    },
    {
        "id": "u29-subjonctif-avance",
        "kind": "lesson",
        "title": "Subjonctif avancé (C1)",
        "subtitle": "Qu'il parte ! — subjonctif après que, bien que, pour que",
        "points": [
            "Subjonctif après « well », « obwuel », « ier » avec sens temporel/final.",
            "« Ech freeë mech, datt s du bass komm. » — subjonctif après dass de sentiment.",
        ],
    },
    {
        "id": "u30-connecteurs-avances",
        "kind": "lesson",
        "title": "Connecteurs avancés (C1)",
        "subtitle": "néanmoins, en revanche, quant à, dans la mesure où",
        "points": [
            "néngemoluer / awer : opposition nuancée (awer = mais neutre, néngemoluer = néanmoins).",
            "« wat … ugeet » / « quant à » : ech schwätzen iwwert d'Aarbecht — wat d'Famill ugeet, …",
            "« insofern … als » = dans la mesure où.",
        ],
    },
    {
        "id": "u31-passif-avance",
        "kind": "lesson",
        "title": "Passif avancé (C1)",
        "subtitle": "ginn-Passiv vs Atributiv-Passiv (sinn + participe)",
        "points": [
            "Dynamique : d'Dier gëtt opgemaach (ginn + participe).",
            "État : d'Dier ass op (sinn + participe, attributif).",
            "« kréien » (recevoir) pour le passif du datif : ech kr recevoir… → ech kréien … gesot.",
        ],
    },
    {
        "id": "u32-ellipse",
        "kind": "lesson",
        "title": "Ellipses et style télégraphique (C1)",
        "subtitle": "Omettre le sujet ou le verbe dans les phrases courtes",
        "points": [
            "« Kommen elo! » (nous venons) — sujet « mir » implicite.",
            "Style journalistique : « kee Commentaire » (titre).",
        ],
    },
    {
        "id": "u33-idiomes",
        "kind": "lesson",
        "title": "Idiomes et expressions (C2)",
        "subtitle": "droucken hänken, op der Zant stoen",
        "points": [
            "droucken hänken = être ivre (être pendu à l'alambic).",
            "op der Zant stoen = être sur ses gardes / aux aguets.",
            "« eppes aus dem Aarm schëdden » = inventer qqch de toutes pièces.",
        ],
    },
    {
        "id": "u34-proverbes",
        "kind": "lesson",
        "title": "Proverbes luxembourgeois (C2)",
        "subtitle": "Wéi ee sech bettet, sou schléift een.",
        "points": [
            "« Wéi ee sech bettet, sou schléift een. » = Comme on fait son lit, on se couche (on récolte ce qu'on sème).",
            "« All Ufank ass schwéier. » = Tout commencement est difficile.",
            "« Stille Waasser lafen déif. » = Les eaux calmes sont profondes (les apparences trompeuses).",
        ],
    },
    {
        "id": "u35-style-soutenu",
        "kind": "lesson",
        "title": "Style soutenu et administratif (C2)",
        "subtitle": "formules de lettre, tournures officielles",
        "points": [
            "« Hei mat deelt ech Iech mat, datt … » (par la présente, je vous informe que…).",
            "« an der Hoffnung op eng positiv Äntwert » (dans l'espoir d'une réponse positive).",
            "« mat frëndleche Gréiss » (cordialement).",
        ],
    },
    {
        "id": "u36-nuances",
        "kind": "lesson",
        "title": "Nuances fines de sens (C2)",
        "subtitle": "méi/manner, schonn/eréischt, eréischt/schonn — l'ordre change le sens",
        "points": [
            "« schonn » = déjà (positif) vs « eréischt » = seulement/seulement (restrictif).",
            "« ech hun schonn gegess » (j'ai déjà mangé) vs « ech hun eréischt gegess » (je viens seulement de manger).",
            "« manner » = moins (quantité) ; « manner … ewéi » comparatif négatif.",
        ],
    },

]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(REPO / "public/packs/lb-fr/parcours.json"))
    args = ap.parse_args()
    units = [{**u, "cefr": UNIT_CEFR[u["id"]]} for u in UNITS]
    doc = {"schema_version": 1, "lang": "lb", "source_lang": "fr", "units": units}
    Path(args.out).write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(UNITS)} unités écrites dans {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
