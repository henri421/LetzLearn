#!/usr/bin/env python3
"""Répare les audios manquants d'un paquet : retélécharge ceux référencés mais absents.

Usage : python3 scripts/fix_audio_pack.py --pack public/packs/en-fr

- lit pack.json, repère les lexèmes dont le fichier audio est absent de audio/
- résout les URLs par lots via l'API Commons (imageinfo, 50 titres par appel)
- télécharge en parallèle (taille < 2 Mo), sinon passe le lexème en audio: null
- réécrit pack.json après validation jsonschema
"""

from __future__ import annotations

import argparse
import concurrent.futures as cf
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SCHEMA = REPO / "src" / "schema" / "pack.schema.json"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"
USER_AGENT = "letzlearn-pipeline/0.1"
MAX_SIZE = 2_000_000


def _get_json(url: str, timeout: int = 30, max_retries: int = 4) -> dict | None:
    import time
    import urllib.error
    for attempt in range(max_retries + 1):
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < max_retries:
                time.sleep(5 * (attempt + 1))
                continue
            return None
        except Exception:
            if attempt < max_retries:
                time.sleep(2 * (attempt + 1))
                continue
            return None
    return None


def resolve_urls(titles: list[str]) -> dict[str, tuple[str, int]]:
    """Résout (url, taille) pour une liste de titres File: par lots de 50."""
    out: dict[str, tuple[str, int]] = {}
    import time
    for i in range(0, len(titles), 50):
        batch = titles[i: i + 50]
        time.sleep(0.5)
        params = {
            "action": "query",
            "titles": "|".join(batch),
            "prop": "imageinfo",
            "iiprop": "url|size",
            "format": "json",
            "formatversion": "2",
        }
        data = _get_json(f"{COMMONS_API}?{urllib.parse.urlencode(params)}")
        for p in (data or {}).get("query", {}).get("pages", []):
            title = p.get("title", "")
            ii = (p.get("imageinfo") or [{}])[0]
            url = ii.get("url")
            if url:
                out[title] = (url.split("?")[0], ii.get("size") or 0)
    return out


def download(url: str, dest: Path) -> bool:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=30) as resp, open(dest, "wb") as f:
            f.write(resp.read())
        return dest.stat().st_size > 0
    except Exception:
        return False


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--pack", default=str(REPO / "public/packs/en-fr"))
    ap.add_argument("--max-workers", type=int, default=4)
    args = ap.parse_args()

    pdir = Path(args.pack)
    pack = json.loads((pdir / "pack.json").read_text(encoding="utf-8"))
    audio_dir = pdir / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    have = {f.name for f in audio_dir.glob("*")}

    missing_titles = sorted({
        lex["audio"]["file"] if lex["audio"]["file"].startswith("File:") else f"File:{lex['audio']['file']}"
        for lex in pack["lexemes"]
        if lex["audio"] and lex["audio"]["file"] not in have
    })
    print(f"{len(missing_titles)} fichiers audio manquants à retélécharger")

    resolved = resolve_urls(missing_titles)
    jobs = [(title, url, size) for title, (url, size) in resolved.items() if 0 < size < MAX_SIZE]
    skipped = len(missing_titles) - len(jobs)
    ok = 0
    with cf.ThreadPoolExecutor(max_workers=args.max_workers) as ex:
        # nom de fichier conservé tel quel (avec le préfixe « File: »)
        futures = {
            ex.submit(download, url, audio_dir / title): title
            for title, url, _size in jobs
        }
        for fut in cf.as_completed(futures):
            if fut.result():
                ok += 1
    print(f"Audios réparés : {ok}/{len(jobs)} téléchargés ({skipped} ignorés : taille/existe déjà)")

    have = {f.name for f in audio_dir.glob("*")}
    still_missing = 0
    for lex in pack["lexemes"]:
        if lex["audio"] and lex["audio"]["file"] not in have:
            lex["audio"] = None
            still_missing += 1
    print(f"Lexèmes passés en audio null : {still_missing}")

    import jsonschema

    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    jsonschema.validate(pack, schema)
    (pdir / "pack.json").write_text(json.dumps(pack, ensure_ascii=False, indent=1), encoding="utf-8")
    print("Validation du schéma pivot : OK — pack.json réécrit")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
