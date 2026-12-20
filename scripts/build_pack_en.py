#!/usr/bin/env python3
"""Construction du paquet de langue en (paliers 1 à 3) — Wiktionary + Tatoeba + Lingua Libre.

Usage :
  python3 scripts/build_pack_en.py [--words content-src/words/en/mots_base.txt ...]
                                   [--out public/packs/en-fr]

Produit :
  {out}/pack.json          paquet conforme au schéma pivot
  {out}/audio/*            audios Lingua Libre bundlés (CC BY-SA), servis en même origine
  {out}/LICENSES.json      manifeste des licences (Wiktionary CC BY-SA, Tatoeba CC BY, Lingua Libre CC BY-SA)

Jalon J2 du plan v2 : l'anglais valide la généricité du moteur (aucun changement du front).
"""

from __future__ import annotations

import argparse
import concurrent.futures as cf
import json
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "adapters"))
from en import LICENSE, SOURCE, SOURCE_URL, fetch_entry, parse_word_line  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
SCHEMA = REPO / "src" / "schema" / "pack.schema.json"

EN_NORMALIZATION = {
    "lowercase": True,
    "fold_diacritics": {},
    "punctuation": " .,;:!?«»\"'()-",
    "accepted_without_diacritics": False,
}

TIER_SIZES = {1: 100, 2: 250, 3: 500, 4: 1000}

# L'anglais n'a pas de diacritiques : la désambiguation des homographes se fait
# par « | POS » dans les listes de mots (ex. « that | PRON »), pas par SENSE_OVERRIDES.
SENSE_OVERRIDES: dict = {}

# Listes en lemmes : pas de formes fléchies à rattacher pour l'instant.
FORM_LEMMA: dict = {}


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
    """Niveau CECR estimé par fréquence (pas de GWS pour l'anglais)."""
    if rank <= 300:
        return "A1"
    if rank <= 1000:
        return "A2"
    if rank <= 3000:
        return "B1"
    if rank <= 8000:
        return "B2"
    if rank <= 20000:
        return "C1"
    return "C2"


def download(url: str, dest: Path, timeout: int = 30) -> bool:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "letzlearn-pipeline/0.1"})
        with urllib.request.urlopen(req, timeout=timeout) as resp, open(dest, "wb") as f:
            f.write(resp.read())
        return dest.stat().st_size > 0
    except Exception:
        return False


def build_lexeme(word: str, pos: str | None, rank: int) -> dict | None:
    entry = fetch_entry(word, pos)
    if entry is None:
        lemma = FORM_LEMMA.get(word.lower())
        if not lemma:
            return None
        entry = fetch_entry(lemma, pos)
        if entry is None:
            return None
    if entry.register in ("FAM", "VULG"):
        return None
    senses = [{"gloss_fr": g, "register": entry.register} for g in entry.glosses_fr[:2]]
    if not senses:
        senses = [{"gloss_fr": entry.lemma, "register": entry.register}]
    examples = [
        {
            "text": ex["text"],
            "fr": ex.get("fr", ""),  # Tatoeba fournit déjà l'alignement eng -> fra
            "fr_status": "draft",
            "audio": ex.get("audio"),
        }
        for ex in entry.examples
        if ex["text"]
    ]
    return {
        "id": f"en:wikt:{entry.lemma.lower()}",
        "lang": "en",
        "lemma": entry.lemma,
        "pos": entry.pos if entry.pos in {
            "SUBST", "VRB", "ADJ", "ADV", "PRON", "CONJ", "PREP", "NB", "INTERJ", "PART", "ART",
        } else "PART",
        "senses": senses,
        "ipa": entry.ipa,
        "cefr": entry.cefr or cefr_from_rank(rank),
        "forms": [],
        "freq": {"rank": rank, "zipf": None, "corpus": "wordfrequency-info-en"},
        "tier": tier_of(rank),
        "examples": examples,
        "audio": {"file": entry.audio_file, "kind": "native"} if entry.audio_file else None,
        "provenance": {"source": SOURCE, "license": LICENSE, "url": SOURCE_URL},
        "status": "draft",
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--words", nargs="+", default=[
        str(REPO / "content-src/words/en/mots_base.txt"),
        str(REPO / "content-src/words/en/mots_250.txt"),
        str(REPO / "content-src/words/en/mots_500.txt"),
        str(REPO / "content-src/words/en/mots_1000.txt"),
    ])
    ap.add_argument("--out", default=str(REPO / "public/packs/en-fr"))
    ap.add_argument("--max-workers", type=int, default=3)
    ap.add_argument("--max-lexemes", type=int, default=0, help="0 = tout")
    ap.add_argument("--skip", type=int, default=0, help="ignorer les N premiers mots (pour découper le build en paquets)")
    ap.add_argument("--only", type=str, default="", help="liste de mots séparés par des virgules à rebuild seuls (rangs conservés)")
    args = ap.parse_args()

    out = Path(args.out)
    audio_dir = out / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)

    words = read_words(args.words)
    if args.only:
        wanted = {w.strip().lower() for w in args.only.split(",") if w.strip()}
        words = [w for w in words if w[0].lower() in wanted]
    if args.skip:
        words = words[args.skip:]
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

    # Téléchargement des audios Lingua Libre (mots uniquement pour l'instant).
    # Les URLs ont été résolues pendant fetch_entry et mises en cache par l'adaptateur.
    import en as en_adapter
    url_cache: dict[str, str] = en_adapter._AUDIO_URL_CACHE
    audio_jobs = []
    for lex in lexemes:
        if lex["audio"] and lex["audio"]["file"]:
            url = url_cache.get(lex["audio"]["file"])
            if url:
                audio_jobs.append((url, lex["audio"]["file"]))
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
        "lang": "en",
        "source_lang": "fr",
        "name": "English",
        "lexemes": lexemes,
        "normalization": EN_NORMALIZATION,
    }

    import jsonschema

    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    jsonschema.validate(pack, schema)
    print("Validation du schéma pivot : OK")

    (out / "pack.json").write_text(json.dumps(pack, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "LICENSES.json").write_text(
        json.dumps(
            {
                "pack": "en-fr",
                "sources": [
                    {
                        "name": "Wiktionary (en.wiktionary.org)",
                        "license": "CC-BY-SA-4.0",
                        "url": "https://en.wiktionary.org",
                        "content": "lemmes, POS, IPA, traductions FR",
                    },
                    {
                        "name": "Tatoeba",
                        "license": "CC-BY-2.0",
                        "url": "https://tatoeba.org",
                        "content": "phrases d'exemple alignées eng -> fra",
                    },
                    {
                        "name": "Lingua Libre (Wikimedia Commons)",
                        "license": "CC-BY-SA-4.0",
                        "url": "https://commons.wikimedia.org",
                        "content": "audios de prononciation des mots",
                    },
                ],
            },
            ensure_ascii=False,
            indent=1,
        ),
        encoding="utf-8",
    )
    print(f"Paquet écrit : {out/'pack.json'} ({len(lexemes)} lexèmes)")
    if missing:
        print(f"Mots introuvables ({len(missing)}) : {', '.join(missing[:20])}{'...' if len(missing)>20 else ''}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
