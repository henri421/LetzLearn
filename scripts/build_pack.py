#!/usr/bin/env python3
"""Construction du paquet de langue lb (palier 1 + 2) depuis le LOD.

Usage :
  python3 scripts/build_pack.py [--words content-src/words/mots_base.txt ...]
                                [--out public/packs/lb-fr]

Produit :
  {out}/pack.json          paquet conforme au schéma pivot
  {out}/audio/*.ogg        audios LOD bundlés (CC0), servis en même origine
  {out}/LICENSES.json      manifeste des licences
"""

from __future__ import annotations

import argparse
import concurrent.futures as cf
import json
import os
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "adapters"))
from lb import LICENSE, SOURCE, SOURCE_URL, fetch_entry, parse_word_line  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
SCHEMA = REPO / "src" / "schema" / "pack.schema.json"

LB_NORMALIZATION = {
    "lowercase": True,
    "fold_diacritics": {"ë": "e", "é": "e", "è": "e", "ä": "a", "ô": "o", "û": "u", "ç": "c"},
    "punctuation": " .,;:!?«»\"'()-",
    "accepted_without_diacritics": True,
}

TIER_SIZES = {1: 100, 2: 250, 3: 500, 4: 1000}  # paliers de fréquence

# Formes fléchies fréquentes dont le lemme diffère : on rattachera la forme au lemme.
# B2 : sens corrects vérifiés (audit) — (lod_id, sous-chaîne de la glose préférée)
SENSE_OVERRIDES = {
    "moien": ("MOIEN2", "bonjour"),
    "äddi": ("ADDI2", "au revoir"),
    "merci": ("MERCI2", "merci"),
    "goen": ("GOEN1", "aller"),
    "kommen": ("KOMMEN1", "venir"),
    "leieren": ("LEIEREN2", "apprendre"),
    "fueren": ("FUEREN1", "conduire"),
    "mënsch": ("MENSCH1", "personne"),
    "kolleeg": ("KOLLEEG1", "collègue"),
    "wat": ("WAT1", "que"),
}

FORM_LEMMA = {
    "kanner": "Kand",
    "aen": "A",
    "blummen": "Blumm",
    "suen": "Su",
    "fritten": "Fritt",
}


def read_words(paths: list[str]) -> list[tuple[str, str | None, int]]:
    """Retourne [(mot, pos, rang)] ; le rang cumulé donne le palier."""
    words: list[tuple[str, str | None, int]] = []
    rank = 0
    for p in paths:
        for line in Path(p).read_text(encoding="utf-8").splitlines():
            parsed = parse_word_line(line)
            if parsed:
                rank += 1
                words.append((parsed[0], parsed[1], rank))
    return words


def tier_of(rank: int) -> int:
    if rank <= TIER_SIZES[1]: return 1
    if rank <= TIER_SIZES[2]: return 2
    if rank <= TIER_SIZES[3]: return 3
    return 4


def cefr_from_rank(rank: int) -> str:
    """Niveau CECR estimé par fréquence quand le LOD n'a que GWS A1/A2 :
    A1 <= 100 (GWS), A2 <= 300, B1 <= 1000, B2 <= 3000, C1 <= 8000, puis C2."""
    if rank <= 100:
        return "A1"
    if rank <= 300:
        return "A2"
    if rank <= 1000:
        return "B1"
    if rank <= 3000:
        return "B2"
    if rank <= 8000:
        return "C1"
    return "C2"


def download(url: str, dest: Path, timeout: int = 20) -> bool:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "letzlearn-pipeline/0.1"})
        with urllib.request.urlopen(req, timeout=timeout) as resp, open(dest, "wb") as f:
            f.write(resp.read())
        return dest.stat().st_size > 0
    except Exception:
        return False


def fetch_entry_by_id(lod_id: str):
    import urllib.request, json as _json
    req = urllib.request.Request(f"https://lod.lu/api/fr/entry/{lod_id}", headers={"User-Agent": "letzlearn-pipeline/0.1"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        from lb import _parse_entry
        return _parse_entry(_json.loads(resp.read().decode("utf-8")).get("entry", {}))


def _strip_accents(t: str) -> str:
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFD", t) if unicodedata.category(c) != "Mn")


def build_lexeme(word: str, pos: str | None, rank: int) -> dict | None:
    override = SENSE_OVERRIDES.get(_strip_accents(word.lower())) or next(
        (v for k, v in SENSE_OVERRIDES.items() if _strip_accents(k) == _strip_accents(word.lower())),
        None,
    )
    if override:
        lod_id, want = override
        entry = fetch_entry_by_id(lod_id)
        if entry:
            if want and any(want in g for g in entry.glosses_fr):
                entry.glosses_fr = [next(g for g in entry.glosses_fr if want in g)] + [
                    g for g in entry.glosses_fr if want not in g
                ]
    else:
        entry = fetch_entry(word, pos)
    inflected_form = None
    if entry is None:
        lemma = FORM_LEMMA.get(word.lower())
        if not lemma:
            return None
        entry = fetch_entry(lemma, pos)
        if entry is None:
            return None
        inflected_form = word
    if entry.register in ("FAM", "VULG"):
        return None  # mots vulgaires exclus du paquet (plan v2)
    senses = [{"gloss_fr": g, "register": entry.register} for g in entry.glosses_fr[:2]]
    if not senses:
        senses = [{"gloss_fr": entry.lemma, "register": entry.register}]
    examples = [
        {
            "text": ex["text"],
            "fr": "",  # traductions FR des exemples : pipeline séparé, marqué draft (plan v2)
            "fr_status": "draft",
            "audio": ex["audio"],
        }
        for ex in entry.examples
        if ex["text"]
    ]
    return {
        "id": f"lb:lod:{entry.lod_id.lower()}",
        "lang": "lb",
        "lemma": entry.lemma,
        "pos": entry.pos if entry.pos in {
            "SUBST", "VRB", "ADJ", "ADV", "PRON", "CONJ", "PREP", "NB", "INTERJ", "PART", "ART",
        } else "PART",
        "senses": senses,
        "ipa": entry.ipa,
        "cefr": entry.cefr or cefr_from_rank(rank),
        "forms": ([{"form": inflected_form, "features": {"lemma": entry.lemma, "kind": "inflected"}}] if inflected_form else []),
        "freq": {"rank": rank, "zipf": None, "corpus": "wordfrequency-info-lb"},
        "tier": tier_of(rank),
        "examples": examples,
        "audio": {"file": entry.audio_ogg, "kind": "native"} if entry.audio_ogg else None,
        "provenance": {"source": SOURCE, "license": LICENSE, "url": SOURCE_URL},
        "status": "draft",
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--words", nargs="+", default=[
        str(REPO / "content-src/words/mots_base.txt"),
        str(REPO / "content-src/words/mots_250.txt"),
        str(REPO / "content-src/words/mots_1000.txt"),
    ])
    ap.add_argument("--out", default=str(REPO / "public/packs/lb-fr"))
    ap.add_argument("--max-workers", type=int, default=12)
    ap.add_argument("--max-lexemes", type=int, default=0, help="0 = tout")
    args = ap.parse_args()

    out = Path(args.out)
    audio_dir = out / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)

    words = read_words(args.words)
    if args.max_lexemes:
        words = words[: args.max_lexemes]
    print(f"{len(words)} mots à traiter...")

    lexemes: list[dict] = []
    seen_ids: set[str] = set()
    missing: list[str] = []
    with cf.ThreadPoolExecutor(max_workers=args.max_workers) as ex:
        futures = {ex.submit(build_lexeme, w, p, r): (w, r) for w, p, r in words}
        for i, fut in enumerate(cf.as_completed(futures), 1):
            w, _ = futures[fut]
            try:
                lex = fut.result()
            except Exception as exc:
                lex = None
                print(f"  ! erreur pour {w}: {exc}", file=sys.stderr)
            if lex is None:
                missing.append(w)
            elif lex["id"] in seen_ids:
                print(f"  ! doublon ignoré : {lex['id']} ({w})")
            else:
                seen_ids.add(lex["id"])
                lexemes.append(lex)
            if i % 25 == 0:
                print(f"  {i}/{len(words)} traités, {len(lexemes)} retenus, {len(missing)} introuvables")

    lexemes.sort(key=lambda l: l["freq"]["rank"])

    # Téléchargement des audios (lemmes + exemples), en parallèle.
    audio_jobs: list[tuple[str, str]] = []  # (url, nom de fichier)
    for lex in lexemes:
        if lex["audio"] and lex["audio"]["file"]:
            audio_jobs.append((f"https://lod.lu/uploads/OGG/{lex['audio']['file']}", lex["audio"]["file"]))
        for exm in lex["examples"]:
            if exm["audio"]:
                audio_jobs.append((f"https://lod.lu/uploads/examples/OGG/{exm['audio'][:2]}/{exm['audio']}", exm["audio"]))
    seen = set()
    audio_jobs = [(u, f) for u, f in audio_jobs if not (f in seen or seen.add(f))]
    ok = 0
    with cf.ThreadPoolExecutor(max_workers=args.max_workers) as ex:
        futures = {ex.submit(download, u, audio_dir / f): f for u, f in audio_jobs}
        for fut in cf.as_completed(futures):
            if fut.result():
                ok += 1
    print(f"Audios : {ok}/{len(audio_jobs)} téléchargés")

    pack = {
        "schema_version": 1,
        "lang": "lb",
        "source_lang": "fr",
        "name": "Lëtzebuergesch",
        "lexemes": lexemes,
        "normalization": LB_NORMALIZATION,
    }

    import jsonschema

    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    jsonschema.validate(pack, schema)
    print("Validation du schéma pivot : OK")

    (out / "pack.json").write_text(json.dumps(pack, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "LICENSES.json").write_text(
        json.dumps(
            {
                "pack": "lb-fr",
                "sources": [
                    {
                        "name": SOURCE,
                        "license": LICENSE,
                        "url": SOURCE_URL,
                        "content": "lexemes, IPA, exemples, audios",
                    }
                ],
            },
            ensure_ascii=False,
            indent=1,
        ),
        encoding="utf-8",
    )
    print(f"Paquet écrit : {out/'pack.json'} ({len(lexemes)} lexèmes)")
    if missing:
        print(f"Mots introuvables au LOD ({len(missing)}) : {', '.join(missing[:20])}{'...' if len(missing)>20 else ''}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
