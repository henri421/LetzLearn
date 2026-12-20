#!/usr/bin/env python3
"""Génère les fiches de grammaire téléchargeables (HTML imprimable) dans public/fiches/.

Chaque fiche est une page HTML autonome, stylée comme l'app (blanc minimal, rectangles
arrondis, bleu #2563eb), imprimable / enregistrable en PDF par le navigateur.

Usage : python3 scripts/build_fiches.py
"""

from __future__ import annotations

import html
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
OUT = REPO / "public" / "fiches"

CSS = """
:root { --accent:#2563eb; --ink:#111; --muted:#555; --border:#e2e0d8; --surface:#f6f4ee; }
* { box-sizing: border-box; }
body { font-family: system-ui, -apple-system, sans-serif; color: var(--ink); margin: 0; padding: 1.5rem; max-width: 46rem; background: #fff; }
h1 { font-size: 1.4rem; margin: 0 0 .25rem; }
h2 { font-size: 1.05rem; margin: 1.4rem 0 .4rem; color: var(--accent); }
p.sub { color: var(--muted); margin: 0 0 1rem; }
table { border-collapse: collapse; width: 100%; margin: .5rem 0; }
th, td { border: 1px solid var(--border); border-radius: .4rem; padding: .4rem .6rem; text-align: left; font-size: .95rem; }
th { background: var(--surface); }
code, .lb { font-weight: 600; }
.ex { background: var(--surface); border-radius: .65rem; padding: .6rem .9rem; margin: .4rem 0; font-size: .95rem; }
.ex .fr { color: var(--muted); }
.badge { display: inline-block; background: var(--accent); color: #fff; border-radius: .5rem; padding: .1rem .5rem; font-size: .8rem; font-weight: 700; }
.note { border-left: 3px solid var(--accent); background: var(--surface); border-radius: .4rem; padding: .5rem .8rem; font-size: .9rem; }
@media print { body { padding: 0; } }
"""

FICHES = [
    {
        "file": "a1-articles-genre.html",
        "titre": "Articles et genre (A1)",
        "cefr": "A1",
        "resume": "de / d' (masculin), d' (féminin), en (neutre) — et la règle de l'Eifel.",
        "sections": [
            ("Articles définis", [
                ("de Mann — l'homme", "d'Fra — la femme", "d'Haus — la maison"),
                ("de/d' devant voyelle : d'Auto, d'Stad", "", ""),
            ], "Le masculin et le féminin utilisent tous deux d' devant une voyelle. Le neutre emploie en (en Haus)."),
            ("Règle de l'Eifel", [
                ("hu → hu (pas de -n) : hu scho méi", "kachen → kachen", ""),
            ], "Après hu (avoir), le participe passé ne prend pas de -n final : « hu scho gegess » et non « gegessen » en luxembourgeois standard… attention : on garde la forme pleine du participe."),
            ("Articles indéfinis", [
                ("en / eng / en : en Auto, eng Fra, en Haus", "", ""),
            ], "en (masculin/neutre), eng (féminin). Au pluriel, pas d'article indéfini : « Kanner » (des enfants)."),
        ],
    },
    {
        "file": "a1-pluriels.html",
        "titre": "Les pluriels des noms (A1)",
        "cefr": "A1",
        "resume": "-en, -er (avec parfois umlaut), -n, ou inchangé. Exemples vérifiés.",
        "sections": [
            ("Pluriels fréquents", [
                ("Haus → Haiser ; Buch → Bicher ; Frënd → Frënn", "", ""),
                ("Kand → Kanner ; Mënsch → Mënschen ; Fra → Fraen", "", ""),
                ("Woch → Wochen ; Joer → Joren ; Stonn → Stonnen", "", ""),
                ("Waasser → Waasser ; Brout → Brout ; Mëllech → Mëllech (inchangés)", "", ""),
            ], "Le pluriel se forme le plus souvent avec -en ; les masculins en -el/-er prennent -er avec umlaut quand il y en a un (Frënd → Frënn). Certains noms de matière restent inchangés."),
        ],
    },
    {
        "file": "a1-sinn-hunn.html",
        "titre": "sinn et hunn (A1)",
        "cefr": "A1",
        "resume": "Les deux verbes les plus fréquents : être et avoir.",
        "sections": [
            ("sinn (être)", [
                ("ech sinn, du bass, hien/si/hatt ass", "mir sinn, dir sidd, si sinn", ""),
            ], "« bass » (sans -t) pour du, « sidd » pour dir."),
            ("hunn (avoir)", [
                ("ech hunn, du hues, hien huet", "mir hunn, dir hutt, si hunn", ""),
            ], "Attention : hues/huet se déclinent sans -t final."),
        ],
    },
    {
        "file": "a1-present.html",
        "titre": "Le présent des verbes réguliers (A1)",
        "cefr": "A1",
        "resume": "Terminaisons : -en, -s, -t, -en, -t, -en (avec -t intercalé après t/d).",
        "sections": [
            ("maachen (faire)", [
                ("ech maachen, du méchs, hien mécht", "mir maachen, dir maacht, si maachen", ""),
            ], "Après -t/-d, on ajoute un -t intercalé : du maachs → « méchs », hien mächt, dir maacht."),
            ("kommen (venir)", [
                ("ech kommen, du kënns, hien kënnt", "mir kommen, dir kommt, si kommen", ""),
            ], "kënns/kënnt : le -m- tombe et un -t s'ajoute."),
        ],
    },
    {
        "file": "a1-questions.html",
        "titre": "Poser des questions (A1)",
        "cefr": "A1",
        "resume": "Mots interrogatifs + inversion sujet-verbe.",
        "sections": [
            ("Mots interrogatifs", [
                ("wéi — comment ; wou — où ; wéini — quand", "wat — quoi ; firwat — pourquoi ; wien — qui", "wéi vill — combien"),
            ], "« Wéi geet et? » (Comment ça va ?), « Wou ass d'Gare? » (Où est la gare ?)."),
            ("Inversion", [
                ("Normal : ech kommen. → Question : kommen ech?", "", ""),
            ], "Dans une question oui/non, le verbe passe devant le sujet : « Hues de en Ticket? » (Tu as un billet ?)."),
        ],
    },
    {
        "file": "a1-negation.html",
        "titre": "La négation (A1)",
        "cefr": "A1",
        "resume": "net (ne…pas) se place devant le verbe conjugué.",
        "sections": [
            ("Exemples", [
                ("ech versti keen Englesch. — Je ne comprends pas l'anglais.", "", ""),
                ("keen … net : keen huet et gesot. — Personne ne l'a dit.", "", ""),
            ], "« keen » devant le nom annule : keen Englesch = pas d'anglais du tout."),
        ],
    },
    {
        "file": "a2-parfait.html",
        "titre": "Le passé composé — Perfekt (A2)",
        "cefr": "A2",
        "resume": "hunn + participe passé ; participe en ge-…-t (réguliers).",
        "sections": [
            ("Formation", [
                ("ech hunn geschafft — j'ai travaillé", "du hues geschafft, hien huet geschafft", ""),
            ], "Auxiliaire hunn + participe. Verbes en -iper/-ier : pas de ge- (telefonéiert)."),
            ("Verbes à particule séparable", [
                ("ech hunn ugefaangen — j'ai commencé", "hien huet nogekuckt — il a revérifié", ""),
            ], "La particule se met à la fin : ugefaangen, opgehéiert, nokucken."),
        ],
    },
    {
        "file": "a2-modaux.html",
        "titre": "Les verbes modaux (A2)",
        "cefr": "A2",
        "resume": "kënnen, wëllen, mussen, däerfen, sollen, iwwelen — infinitif rejeté en fin de phrase.",
        "sections": [
            ("Règle de position", [
                ("ech muss elo goen — je dois partir maintenant", "hie wëll muer kommen — il veut venir demain", ""),
            ], "Le modal se conjugue, l'infinitif va à la fin : « ech ka schwammen » (je sais nager)."),
            ("Sens", [
                ("kënnen = pouvoir/savoir ; wëllen = vouloir", "mussen = devoir ; däerfen = pouvoir (permission)", "sollen = devoir (conseil) ; iwwelen = vouloir bien"),
            ], ""),
        ],
    },
    {
        "file": "a2-pronoms.html",
        "titre": "Les pronoms personnels (A2)",
        "cefr": "A2",
        "resume": "Sujet, accusatif, datif.",
        "sections": [
            ("Tableau", [
                ("Sujet : ech, du, hien/si, mir, dir, si", "Accusatif : mech, dech, hien/si/hatt, eis, iech, si", "Datif : mir, der, him/hir, eis, iech, hinnen"),
            ], "« ech gesinn hien » (je le vois) mais « ech hëllefen him » (je l'aide — datif)."),
        ],
    },
    {
        "file": "b1-conditionnel.html",
        "titre": "Le conditionnel — Konjunktiv II (B1)",
        "cefr": "B1",
        "resume": "wier, hätt, kéint, wëllt — souhait et politesse.",
        "sections": [
            ("Conjugaison (Konjunktiv II)", [
                ("sinn : wier, wiers, wier, wieren, wiert, wieren", "hunn : hätt, häts, hätt, hätten, hätt, hätten", ""),
                ("kënnen : kéint, kéints, kéint, kéinten, kéint, kéinten", "wëllen : wëllt, wëlls, wëllt, wëllen, wëllt, wëllen", ""),
            ], "Utilisé pour la politesse : « ech wier gär … » (je voudrais bien…)."),
        ],
    },
    {
        "file": "b1-subjonctif.html",
        "titre": "Le subjonctif avec wann (B1)",
        "cefr": "B1",
        "resume": "Irréel : wann ech Zäit hätt, géif ech matkommen.",
        "sections": [
            ("Irréel présent", [
                ("wann ech Sue hätt, géif ech en Auto kaafen.", "Si j'avais de l'argent, j'achèterais une voiture.", ""),
            ], "géif + infinitif dans la subordonnée ; le réel prend l'indicatif : « wann et reent, ginn ech net eraus »."),
        ],
    },
    {
        "file": "b1-discours-indirect.html",
        "titre": "Le discours indirect (B1)",
        "cefr": "B1",
        "resume": "dass / ob + verbe rejeté en fin de subordonnée.",
        "sections": [
            ("Exemples", [
                ("hien seet, datt hie krank ass.", "Il dit qu'il est malade.", ""),
                ("ech froen, ob hie kommen kann.", "Je demande s'il peut venir.", ""),
            ], ""),
        ],
    },
    {
        "file": "b1-relatives.html",
        "titre": "Les pronoms relatifs (B1)",
        "cefr": "B1",
        "resume": "dee / déi / datt ; avec cas et prépositions (mat deem…).",
        "sections": [
            ("Exemples", [
                ("d'Fra, déi do sitt, ass meng Schwëster.", "La femme assise là est ma sœur.", ""),
                ("d'Buch, mat deem ech schaffen, ass gutt.", "Le livre avec lequel je travaille est bon (datif).", ""),
            ], ""),
        ],
    },
    {
        "file": "b1-reflechis.html",
        "titre": "Les verbes réfléchis (B1)",
        "cefr": "B1",
        "resume": "sech freeën, sech undoen — pronom réfléchi selon le sujet.",
        "sections": [
            ("sech freeën (se réjouir)", [
                ("ech freeë mech, du frees dech, hien freet sech", "mir freeën eis, dir frot iech, si freeë sech", ""),
                ("Perfekt : ech hu mech gefreet.", "", ""),
            ], ""),
        ],
    },
    {
        "file": "b2-comparatif.html",
        "titre": "Comparatif et superlatif (B2)",
        "cefr": "B2",
        "resume": "méi … ewéi, sou … ewéi, am …sten (+ datif).",
        "sections": [
            ("Exemples", [
                ("d'Stad ass méi grouss ewéi d'Duerf.", "La ville est plus grande que le village.", ""),
                ("dat ass dat schéinst Haus am Duerf.", "C'est la plus belle maison du village.", ""),
            ], ""),
        ],
    },
    {
        "file": "b2-plus-que-parfait.html",
        "titre": "Le plus-que-parfait (B2)",
        "cefr": "B2",
        "resume": "hat + participe — action antérieure dans le passé.",
        "sections": [
            ("Exemples", [
                ("ech hat geschafft, ier hie komm ass.", "J'avais travaillé avant qu'il arrive.", ""),
            ], "Auxiliaire hat (imparfait de hunn) + participe passé."),
        ],
    },
    {
        "file": "b2-passif.html",
        "titre": "La voix passive (B2)",
        "cefr": "B2",
        "resume": "ginn + participe passé, agent avec vun.",
        "sections": [
            ("Exemples", [
                ("d'Brout gëtt vum Bäcker gebak.", "Le pain est cuit par le boulanger.", ""),
            ], ""),
        ],
    },
    {
        "file": "b2-connecteurs.html",
        "titre": "Les connecteurs logiques (B2)",
        "cefr": "B2",
        "resume": "well, dofir, obwuel, awer, soss — et la place du verbe.",
        "sections": [
            ("Règles de position du verbe", [
                ("well, obwuel : verbe en FIN (ech bleiwen doheem, well et reent)", "", ""),
                ("dofir : inversion (et reent, dofir ginn ech net eraus)", "", ""),
                ("awer : pas d'inversion (et reent, awer ech ginn eraus)", "", ""),
            ], ""),
        ],
    },

    {
        "file": "c1-registres.html",
        "titre": "Les registres de langue (C1)",
        "cefr": "C1",
        "resume": "soutenu / neutre / familier — adapter son ton.",
        "sections": [
            ("Exemples", [
                ("Soutenu : ech hätt gär … ; merci villmols", "Familier : merci ; danke schéin", ""),
                ("Politesse : dir / Är (vous)", "", ""),
            ], ""),
        ],
    },
    {
        "file": "c1-nominalisations.html",
        "titre": "Nominalisations (C1)",
        "cefr": "C1",
        "resume": "Verbe → nom pour un style soutenu.",
        "sections": [
            ("Exemples", [
                ("erklären → d'Erklärung ; entscheeden → d'Entscheedung", "", ""),
            ], ""),
        ],
    },
    {
        "file": "c1-connecteurs-avances.html",
        "titre": "Connecteurs avancés (C1)",
        "cefr": "C1",
        "resume": "néngemoluer, wat … ugeet, insofern … als.",
        "sections": [
            ("Exemples", [
                ("awer = mais (neutre) ; néngemoluer = néanmoins (opposition nuancée)", "", ""),
                ("wat d'Famill ugeet, ech weess näischt. = Quant à la famille, je ne sais rien.", "", ""),
            ], ""),
        ],
    },
    {
        "file": "c1-passif-avance.html",
        "titre": "Passif avancé (C1)",
        "cefr": "C1",
        "resume": "ginn-Passif (action) vs sinn + participe (état).",
        "sections": [
            ("Exemples", [
                ("d'Dier gëtt opgemaach. (action)", "d'Dier ass op. (état)", ""),
                ("ech kréien d'Rechnung geschéckt. (passif du datif avec kréien)", "", ""),
            ], ""),
        ],
    },
    {
        "file": "c2-idiomes.html",
        "titre": "Idiomes et expressions (C2)",
        "cefr": "C2",
        "resume": "Expressions imagées du luxembourgeois.",
        "sections": [
            ("Exemples", [
                ("droucken hänken = être ivre", "op der Zant stoen = être aux aguets", ""),
                ("eppes aus dem Aarm schëdden = inventer de toutes pièces", "", ""),
            ], ""),
        ],
    },
    {
        "file": "c2-proverbes.html",
        "titre": "Proverbes luxembourgeois (C2)",
        "cefr": "C2",
        "resume": "Sagesses populaires.",
        "sections": [
            ("Exemples", [
                ("Wéi ee sech bettet, sou schléift een. = On récolte ce qu'on sème.", "", ""),
                ("All Ufank ass schwéier. = Tout commencement est difficile.", "", ""),
                ("Stille Waasser lafen déif. = Les apparences sont trompeuses.", "", ""),
            ], ""),
        ],
    },
    {
        "file": "c2-style-soutenu.html",
        "titre": "Style soutenu et administratif (C2)",
        "cefr": "C2",
        "resume": "Formules de lettre officielles.",
        "sections": [
            ("Formules", [
                ("Hei mat deelt ech Iech mat, datt … = Par la présente, je vous informe que…", "", ""),
                ("mat frëndleche Gréiss = cordialement", "an der Hoffnung op eng positiv Äntwert = dans l'espoir d'une réponse positive", ""),
            ], ""),
        ],
    },
    {
        "file": "c2-nuances.html",
        "titre": "Nuances fines de sens (C2)",
        "cefr": "C2",
        "resume": "schonn / eréischt — l'ordre change le sens.",
        "sections": [
            ("Exemples", [
                ("ech hun schonn gegess = j'ai déjà mangé", "ech hun eréischt gegess = je viens seulement de manger", ""),
            ], ""),
        ],
    },

]


def render(f: dict) -> str:
    parts = [
        "<!doctype html><html lang='fr'><head><meta charset='utf-8'>",
        f"<title>{html.escape(f['titre'])} — LetzLearn</title>",
        "<meta name='viewport' content='width=device-width, initial-scale=1'>",
        f"<style>{CSS}</style></head><body>",
        f"<h1>{html.escape(f['titre'])} <span class='badge'>{f['cefr']}</span></h1>",
        f"<p class='sub'>{html.escape(f['resume'])} — fiche LetzLearn (CC réservée, projet LetzLearn)</p>",
    ]
    for titre, rows, note in f["sections"]:
        parts.append(f"<h2>{html.escape(titre)}</h2><table>")
        for row in rows:
            cells = "".join(f"<td>{html.escape(c)}</td>" for c in row if c)
            parts.append(f"<tr>{cells}</tr>")
        parts.append("</table>")
        if note:
            parts.append(f"<p class='note'>{html.escape(note)}</p>")
    parts.append("</body></html>")
    return "\n".join(parts)


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    index = ["<!doctype html><html lang='fr'><head><meta charset='utf-8'><title>Fiches de grammaire — LetzLearn</title>",
             f"<meta name='viewport' content='width=device-width, initial-scale=1'><style>{CSS}</style></head><body>",
             "<h1>Fiches de grammaire</h1><p class='sub'>Let's Learn — fiches imprimables (ou enregistrer en PDF).</p><ul>"]
    for f in FICHES:
        (OUT / f["file"]).write_text(render(f), encoding="utf-8")
        index.append(f"<li><a href='./{f['file']}'>{html.escape(f['titre'])}</a> <span class='badge'>{f['cefr']}</span></li>")
    index.append("</ul></body></html>")
    (OUT / "index.html").write_text("\n".join(index), encoding="utf-8")
    print(f"{len(FICHES)} fiches écrites dans {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
