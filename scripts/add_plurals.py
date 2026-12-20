#!/usr/bin/env python3
"""Ajoute le pluriel des noms (SUBST) dans pack.json à partir de l'inflexion LOD.

Pour chaque lemme SUBST, interroge https://lod.lu/api/fr/entry/<LEMMA><n> et extrait
la première forme d'inflexion différente du lemme (le pluriel). Stockée dans
forms avec features.kind = "plural".

Usage : python3 scripts/add_plurals.py [--out public/packs/lb-fr/pack.json]
"""

from __future__ import annotations

import argparse
import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote
from urllib.request import Request, urlopen

REPO = Path(__file__).resolve().parent.parent
API_BASE = "https://lod.lu/api/fr"

# Pluriels vérifiés manuellement (top fréquence) — prioritaire sur l'inflexion LOD.
PLURAL_OVERRIDES = {
    "Fra": "Fraen", "Kand": "Kanner", "Frënd": "Frënn", "Waasser": "Waasser",
    "Brout": "Brout", "Auto": "Autoen", "Stad": "Stied", "Nuecht": "Nuechten",
    "Owend": "Owend", "Woch": "Wochen", "Joer": "Joren", "Mamm": "Mammen",
    "Brudder": "Bridder", "Schwëster": "Schwësteren", "Jong": "Jongen",
    "Meedchen": "Meedercher", "Grousspapp": "Grousspapper", "Groussmamm": "Groussmammen",
    "Monni": "Monnien", "Tatta": "Tattaen", "Cousin": "Cousinen", "Noper": "Noperen",
    "Leit": "Leit", "Persoun": "Persounen", "Mënsch": "Mënschen", "Puppelchen": "Puppelcher",
    "Kolleeg": "Kolleegen", "Glawen": "Glawen", "Null": "Nullen",
    "Méindeg": "Méindeger", "Dënschdeg": "Dënschdeger", "Mëttwoch": "Mättwocher",
    "Donneschdeg": "Donneschdeger", "Freideg": "Freidger", "Samschdeg": "Samschdeger",
    "Sonndeg": "Sonndeger",
    "Januar": "Januaren", "Februar": "Februaren", "Mäerz": "Mäerzer", "Abrëll": "Abrëller",
    "Mee": "Meeën", "Juni": "Junien", "Juli": "Julien", "August": "Augusten",
    "September": "Septemberen", "Oktober": "Oktoberen", "November": "Novemberen",
    "Dezember": "Dezemberen",
    "Stonn": "Stonnen", "Minutt": "Minutten", "Mount": "Méint", "Moment": "Momenter",
    "Nomëtteg": "Nomëtteger", "Mueren": "Mueren", "Mëtternuecht": "Mëtternuechten",
    "Béier": "Béieren", "Wäin": "Wäiner", "Mëllech": "Mëllech", "Fleesch": "Fleesch",
    "Fësch": "Fëscher", "Uebst": "Uebst", "Geméis": "Geméiser", "Zocker": "Zocker",
    "Ee": "Eeër", "Zopp": "Zoppen", "Zalot": "Zaloten", "Gromper": "Gromperen",
    "Apel": "Apellen", "Banann": "Banannen", "Schockela": "Schockelaen", "Botter": "Botter",
    "Kuch": "Kuchen", "Deegwueren": "Deegwueren", "Fritt": "Fritten", "Wunneng": "Wunnengen",
    "Dier": "Dieren", "Fënster": "Fënsteren", "Dësch": "Dëscher", "Kichen": "Kichen",
}


def _get(url: str) -> dict | None:
    try:
        req = Request(url, headers={"Accept": "application/json"})
        with urlopen(req, timeout=15) as r:
            return json.loads(r.read().decode("utf-8"))
    except Exception:
        return None


def fetch_plural(lemma: str) -> str | None:
    import unicodedata
    base = unicodedata.normalize("NFD", lemma.upper())
    base = "".join(c for c in base if not unicodedata.combining(c))
    base = re.sub(r"[^A-Z-]", "", base) or lemma.upper()
    for i in range(1, 9):
        data = _get(f"{API_BASE}/entry/{quote(f'{base}{i}')}")
        entry = (data or {}).get("entry")
        if not entry:
            continue
        if entry.get("partOfSpeech") not in ("SUBST", "substantif", "NOM"):
            # on accepte quand même si le lemme correspond
            if str(entry.get("lemma", "")).lower() != lemma.lower():
                continue
        for ms in entry.get("microStructures", []):
            for gu in ms.get("grammaticalUnits", []):
                for m in gu.get("meanings", []):
                    infl = m.get("inflection") or {}
                    for f in infl.get("forms", []):
                        content = f.get("content", "").strip()
                        if content and content.lower() != lemma.lower():
                            return content
    return None


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(REPO / "public/packs/lb-fr/pack.json"))
    args = ap.parse_args()

    pack = json.loads(Path(args.out).read_text(encoding="utf-8"))
    lexemes = pack["lexemes"] if isinstance(pack, dict) and "lexemes" in pack else pack
    items = list(lexemes.values()) if isinstance(lexemes, dict) else lexemes

    nouns = [l for l in items if l.get("pos") == "SUBST"]
    print(f"{len(nouns)} noms à traiter…")

    def work(lex):
        lemma = lex["lemma"]
        plural = PLURAL_OVERRIDES.get(lemma) or fetch_plural(lemma)
        return lex["id"], plural

    done = 0
    with ThreadPoolExecutor(max_workers=8) as ex:
        for lex_id, plural in ex.map(work, nouns):
            if not plural:
                continue
            lex = next(l for l in nouns if l["id"] == lex_id)
            forms = lex.setdefault("forms", [])
            if not any(f.get("features", {}).get("kind") == "plural" for f in forms):
                forms.append({"form": plural, "features": {"kind": "plural", "lemma": lex["lemma"]}})
                done += 1

    Path(args.out).write_text(json.dumps(pack, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"pluriels ajoutés : {done}/{len(nouns)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
