#!/usr/bin/env python3
"""Fusionne plusieurs paquets partiels (chunks) en un seul paquet valide.

Usage :
  python3 scripts/merge_packs.py --out public/packs/en-fr /tmp/en-chunk-0 /tmp/en-chunk-250 ...

- lexemes : dédoublonnés par id, triés par freq.rank
- audio/   : copié depuis chaque chunk (fichiers déjà téléchargés)
- LICENSES.json : repris du premier chunk
- validation jsonschema contre le schéma pivot en fin de merge
"""

from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SCHEMA = REPO / "src" / "schema" / "pack.schema.json"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("chunks", nargs="+")
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    out = Path(args.out)
    audio_dir = out / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)

    base = json.loads((Path(args.chunks[0]) / "pack.json").read_text(encoding="utf-8"))
    lexemes: list[dict] = []
    seen: set[str] = set()
    for chunk in args.chunks:
        cdir = Path(chunk)
        pack = json.loads((cdir / "pack.json").read_text(encoding="utf-8"))
        for lex in pack["lexemes"]:
            if lex["id"] in seen:
                continue
            seen.add(lex["id"])
            lexemes.append(lex)
        src_audio = cdir / "audio"
        if src_audio.is_dir():
            for f in src_audio.iterdir():
                dest = audio_dir / f.name
                if not dest.exists():
                    shutil.copy2(f, dest)
    lexemes.sort(key=lambda l: l["freq"]["rank"])

    pack = dict(base)
    pack["lexemes"] = lexemes

    import jsonschema

    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    jsonschema.validate(pack, schema)
    print("Validation du schéma pivot : OK")

    (out / "pack.json").write_text(json.dumps(pack, ensure_ascii=False, indent=1), encoding="utf-8")
    lic = Path(args.chunks[0]) / "LICENSES.json"
    if lic.exists():
        shutil.copy2(lic, out / "LICENSES.json")
    n_audio = len(list(audio_dir.glob("*")))
    print(f"Paquet fusionné : {out/'pack.json'} ({len(lexemes)} lexèmes, {n_audio} audios)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
