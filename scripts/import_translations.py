#!/usr/bin/env python3
"""Importe les traductions relues depuis content-src/examples_palier1_a_traduire.txt
(ou tout fichier au format « phrase lb => traduction fr ») dans examples_fr.json.

Les traductions importées passent en statut « validated » (relues par un humain).

Usage : python3 scripts/import_translations.py [--file content-src/examples_palier1_a_traduire.txt]
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent


def norm(s: str) -> str:
    return re.sub(r"\s+", " ", s.replace("’", "'")).strip().rstrip(".,;:!?").lower()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", default=str(REPO / "content-src/examples_palier1_a_traduire.txt"))
    ap.add_argument("--out", default=str(REPO / "public/packs/lb-fr/examples_fr.json"))
    args = ap.parse_args()

    pack = json.loads((REPO / "public/packs/lb-fr/pack.json").read_text(encoding="utf-8"))
    out_path = Path(args.out)
    doc = json.loads(out_path.read_text(encoding="utf-8")) if out_path.exists() else {
        "schema_version": 1,
        "lang": "lb",
        "status": "draft",
        "examples_fr": {},
    }

    # index des exemples du pack par texte normalisé -> lexeme id
    by_text: dict[str, str] = {}
    for lex in pack["lexemes"]:
        for ex in lex.get("examples", []):
            by_text[norm(ex["text"])] = lex["id"]

    count = 0
    for line in Path(args.file).read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=>" not in line:
            continue
        lb, fr = line.split("=>", 1)
        lb, fr = lb.strip(), fr.strip()
        if not lb or not fr:
            continue
        lex_id = by_text.get(norm(lb))
        if not lex_id:
            continue
        doc["examples_fr"].setdefault(lex_id, {})[lb] = {"fr": fr, "status": "validated"}
        count += 1

    out_path.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{count} traductions importées (validated) dans {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
