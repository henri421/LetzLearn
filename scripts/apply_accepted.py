#!/usr/bin/env python3
"""Injecte content-src/accepted_answers.json dans le pack (champ accepted_answers des lexèmes)."""
import json, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
mapping = json.loads((root / "content-src/accepted_answers.json").read_text(encoding="utf-8"))
mapping.pop("_comment", None)

pack_path = root / "public/packs/lb-fr/pack.json"
pack = json.loads(pack_path.read_text(encoding="utf-8"))
lexemes = pack["lexemes"] if isinstance(pack, dict) and "lexemes" in pack else pack
items = lexemes.values() if isinstance(lexemes, dict) else lexemes

count = 0
for lex in items:
    alts = mapping.get(lex.get("lemma"))
    if alts:
        merged = list(dict.fromkeys([lex["lemma"], *lex.get("accepted_answers", []), *alts]))
        lex["accepted_answers"] = [a for a in merged if a != lex["lemma"]]
        count += 1

pack_path.write_text(json.dumps(pack, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"accepted_answers appliqués à {count} lexèmes")
