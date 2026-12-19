"""Adaptateur de langue luxembourgeois (lb) pour LetzLearn.

Interroge l'API publique du LOD (lod.lu, licence CC0-1.0) et produit des objets
du schéma pivot (voir src/schema/pack.schema.json).

Endpoints utilisés :
  GET https://lod.lu/api/fr/entry/{LOD_ID}
Les identifiants LOD sont de la forme LEMME-en-majuscules + numéro (ex. MOIEN1).
La désambiguation par classe grammaticale se fait via le suffixe « | POS »
des fichiers de mots (ex. « wéi | PRON »).
"""

from __future__ import annotations

import re
import time
import urllib.request
import urllib.error
import json
from dataclasses import dataclass, field

API_BASE = "https://lod.lu/api/fr"
LICENSE = "CC0-1.0"
SOURCE = "LOD"
SOURCE_URL = "https://lod.lu"

POS_MAP = {
    "SUBST": "SUBST",
    "VRB": "VRB",
    "ADJ": "ADJ",
    "ADV": "ADV",
    "PRON": "PRON",
    "CONJ": "CONJ",
    "PREP": "PREP",
    "NB": "NB",
    "INTERJ": "INTERJ",
    "PART": "PART",
    "ART": "ART",
}


@dataclass
class LodEntry:
    lod_id: str
    lemma: str
    pos: str
    ipa: str | None
    glosses_fr: list[str] = field(default_factory=list)
    examples: list[dict] = field(default_factory=list)  # {text, audio}
    audio_ogg: str | None = None
    register: str | None = None
    cefr: str | None = None
    synonyms: list[str] = field(default_factory=list)


def _get(url: str, timeout: int = 15) -> dict | None:
    req = urllib.request.Request(url, headers={"User-Agent": "letzlearn-pipeline/0.1"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise
    except Exception:
        return None


def _text_of_parts(parts: list[dict]) -> str:
    """Reconstitue le texte d'un exemple LOD depuis ses parties."""
    out = []
    for p in parts:
        if p.get("type") in ("word", "inflectedHeadword"):
            out.append(p.get("content", ""))
        elif p.get("type") == "text":
            out.append(_text_of_parts(p.get("parts", [])))
    return re.sub(r"\s+", " ", " ".join(out)).strip()


def _collect_registers(obj, found: set[str]) -> None:
    if isinstance(obj, dict):
        for k, v in obj.items():
            if "register" in k.lower() and isinstance(v, str):
                found.add(v)
            else:
                _collect_registers(v, found)
    elif isinstance(obj, list):
        for item in obj:
            _collect_registers(item, found)


def fetch_entry(word: str, pos: str | None = None, max_probes: int = 8) -> LodEntry | None:
    """Retrouve l'entrée LOD d'un mot en sondant LEMMA1..LEMMA8."""
    import unicodedata
    from urllib.parse import quote

    def strip_accents(s: str) -> str:
        return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")

    bases = {word.strip().upper(), strip_accents(word.strip()).upper()}
    candidates: list[LodEntry] = []
    for base in bases:
        for n in range(1, max_probes + 1):
            lod_id = f"{base}{n}"
            data = _get(f"{API_BASE}/entry/{quote(lod_id)}")
            if data is None:
                time.sleep(0.05)
                continue
            entry = _parse_entry(data.get("entry", {}))
            if entry is None:
                continue
            if pos is None or POS_MAP.get(pos) == entry.pos or entry.pos.startswith(pos):
                return entry
            candidates.append(entry)
    if pos is not None and candidates:
        return candidates[0]
    return None


def _parse_entry(e: dict) -> LodEntry | None:
    lod_id = e.get("lod_id", "")
    lemma = e.get("lemma", "")
    pos = e.get("partOfSpeech", "")
    if not lod_id or not lemma:
        return None
    glosses: list[str] = []
    examples: list[dict] = []
    synonyms: list[str] = []
    registers: set[str] = set()
    for ms in e.get("microStructures", []):
        for gu in ms.get("grammaticalUnits", []):
            _collect_registers(gu, registers)
            for m in gu.get("meanings", []):
                fr = (m.get("targetLanguages") or {}).get("fr") or {}
                for part in fr.get("parts", []):
                    if part.get("type") == "translation" and part.get("content"):
                        glosses.append(part["content"].strip())
                for syn_group in (m.get("synonyms") or []):
                    if isinstance(syn_group, str):
                        synonyms.append(syn_group)
                        continue
                    if not isinstance(syn_group, dict):
                        continue
                    for key in ("toSynonyms", "fromTerms"):
                        for syn in syn_group.get(key, []) or []:
                            if isinstance(syn, dict) and syn.get("syn"):
                                synonyms.append(syn["syn"])
                            elif isinstance(syn, str):
                                synonyms.append(syn)
                for ex in m.get("examples", []) or []:
                    text = _text_of_parts(ex.get("parts", []))
                    if not text:
                        continue
                    audio = None
                    af = ex.get("audioFiles") or {}
                    if af.get("ogg"):
                        audio = af["ogg"].rsplit("/", 1)[-1]
                    examples.append({"text": text, "audio": audio})
    audio_ogg = None
    af = e.get("audioFiles") or {}
    if af.get("ogg"):
        audio_ogg = af["ogg"].rsplit("/", 1)[-1]
    register = next(iter(registers), None)
    cefr = None
    for c in e.get("categories", []):
        m = re.match(r"GWS\s+([ABC][12])", str(c.get("code", "")))
        if m:
            cefr = m.group(1)  # niveau le plus bas du lexique (GWS)
            break
    return LodEntry(
        cefr=cefr,
        lod_id=lod_id,
        lemma=lemma,
        pos=pos,
        ipa=e.get("ipa"),
        glosses_fr=list(dict.fromkeys(glosses)),
        examples=examples[:3],
        audio_ogg=audio_ogg,
        register=register,
    )


def parse_word_line(line: str) -> tuple[str, str | None] | None:
    """Parse une ligne de fichier de mots : « word » ou « word | POS »."""
    line = line.strip()
    if not line or line.startswith("#"):
        return None
    if "|" in line:
        word, pos = line.split("|", 1)
        return word.strip(), pos.strip().upper() or None
    return line, None
