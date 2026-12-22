"""Adaptateur de langue allemand (de) pour LetzLearn.

Même architecture que adapters/en.py (patron du guide) :
  - de.wiktionary.org (API MediaWiki) : POS, IPA, traductions FR — CC BY-SA 4.0
  - fr.wiktionary.org, section « Allemand » : gloses FR — CC BY-SA 4.0
  - Tatoeba (API v0) : phrases d'exemple alignées deu -> fra — texte CC BY 2.0
  - Wikimedia Commons / Lingua Libre LL-Q188 (deu) : audio — CC BY-SA 4.0

Produit des objets du schéma pivot (voir src/schema/pack.schema.json).
Désambiguation des homographes par « | POS » dans les listes de mots.
"""

from __future__ import annotations

import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass, field

WIKTIONARY_API = "https://de.wiktionary.org/w/api.php"
FR_WIKTIONARY_API = "https://fr.wiktionary.org/w/api.php"
TATOEBA_API = "https://tatoeba.org/en/api_v0/search"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"
LL_CODE = "LL-Q188 (deu)"
TATOEBA_LANG = "deu"

LICENSE = "CC-BY-SA-4.0"
SOURCE = "Wiktionary (de)"
SOURCE_URL = "https://de.wiktionary.org"

USER_AGENT = "letzlearn-pipeline/0.1"

_AUDIO_URL_CACHE: dict[str, str] = {}

POS_MAP = {
    "Substantiv": "SUBST",
    "Eigenname": "SUBST",
    "Verb": "VRB",
    "Adjektiv": "ADJ",
    "Adverb": "ADV",
    "Gradpartikel": "ADV",
    "Fokuspartikel": "ADV",
    "Negationspartikel": "ADV",
    "Modalpartikel": "PART",
    "Antwortpartikel": "INTERJ",
    "Pronomen": "PRON",
    "Personalpronomen": "PRON",
    "Possessivpronomen": "PRON",
    "Demonstrativpronomen": "PRON",
    "Relativpronomen": "PRON",
    "Interrogativpronomen": "PRON",
    "Indefinitpronomen": "PRON",
    "Reflexivpronomen": "PRON",
    "Konjunktion": "CONJ",
    "Subjunktion": "CONJ",
    "Präposition": "PREP",
    "Numeral": "NB",
    "Zahlwort": "NB",
    "Interjektion": "INTERJ",
    "Artikel": "ART",
    "Partikel": "PART",
    "Phrase": "PART",
}

POS_SECTIONS = {
    "SUBST": {"Substantiv", "Eigenname"},
    "VRB": {"Verb"},
    "ADJ": {"Adjektiv"},
    "ADV": {"Adverb", "Gradpartikel", "Fokuspartikel", "Negationspartikel"},
    "PRON": {"Pronomen", "Personalpronomen", "Possessivpronomen", "Demonstrativpronomen", "Relativpronomen", "Interrogativpronomen", "Indefinitpronomen", "Reflexivpronomen"},
    "CONJ": {"Konjunktion", "Subjunktion"},
    "PREP": {"Präposition"},
    "NB": {"Numeral", "Zahlwort"},
    "INTERJ": {"Interjektion"},
    "ART": {"Artikel"},
    "PART": {"Partikel", "Phrase", "Modalpartikel"},
    "INTERJ": {"Interjektion", "Antwortpartikel"},
}

FR_POS_MAP = {
    "Nom commun": "SUBST",
    "Nom propre": "SUBST",
    "Verbe": "VRB",
    "Adjectif": "ADJ",
    "Adverbe": "ADV",
    "Pronom": "PRON",
    "Conjonction": "CONJ",
    "Préposition": "PREP",
    "Numéral": "NB",
    "Interjection": "INTERJ",
    "Article": "ART",
    "Particule": "PART",
}

FR_POS_SECTIONS = {
    "SUBST": {"Nom commun", "Nom propre"},
    "VRB": {"Verbe"},
    "ADJ": {"Adjectif"},
    "ADV": {"Adverbe"},
    "PRON": {"Pronom"},
    "CONJ": {"Conjonction"},
    "PREP": {"Préposition"},
    "NB": {"Numéral"},
    "INTERJ": {"Interjection"},
    "ART": {"Article"},
    "PART": {"Particule"},
}

FR_LANG_NAME = {"de": "Allemand"}
FR_S_MAP = {
    "nom": "Nom commun",
    "nom commun": "Nom commun",
    "nom propre": "Nom propre",
    "verbe": "Verbe",
    "adjectif": "Adjectif",
    "adverbe": "Adverbe",
    "pronom": "Pronom",
    "pronom personnel": "Pronom",
    "conjonction": "Conjonction",
    "préposition": "Préposition",
    "numéral": "Numéral",
    "interjection": "Interjection",
    "article": "Article",
    "particule": "Particule",
}

GLOSS_OVERRIDES = {
    "und": ["et"],
    "ich": ["je"],
    "das": ["le, la, ce, cela"],
    "wenn": ["quand, si"],
    "dass": ["que"],
    "ander": ["autre"],
    "nur": ["seulement, ne … que"],
    "sehr": ["très, beaucoup"],
    "sorry": ["désolé, pardon"],
    "schüss": ["salut, au revoir"],
}


@dataclass
class DeEntry:
    lemma: str
    pos: str
    ipa: str | None
    glosses_fr: list[str] = field(default_factory=list)
    examples: list[dict] = field(default_factory=list)
    audio_url: str | None = None
    audio_file: str | None = None
    register: str | None = None
    cefr: str | None = None


def _get_json(url: str, timeout: int = 20, max_retries: int = 3) -> dict | list | None:
    for attempt in range(max_retries + 1):
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code == 429 and attempt < max_retries:
                time.sleep(5 * (attempt + 1))
                continue
            if e.code == 429:
                return None
            raise
        except Exception:
            if attempt < max_retries:
                time.sleep(2 * (attempt + 1))
                continue
            return None
    return None


def _get_wikitext(word: str, api: str = WIKTIONARY_API) -> str | None:
    params = {
        "action": "query",
        "prop": "revisions",
        "titles": word,
        "rvprop": "content",
        "rvslots": "main",
        "format": "json",
        "formatversion": "2",
    }
    data = _get_json(f"{api}?{urllib.parse.urlencode(params)}")
    if not data or not data.get("query", {}).get("pages"):
        return None
    page = data["query"]["pages"][0]
    if page.get("missing"):
        return None
    revs = page.get("revisions") or []
    if not revs:
        return None
    rev = revs[0]
    if "content" in rev:
        return rev["content"]
    return (rev.get("slots", {}).get("main") or {}).get("content")


_IPA_RE = re.compile(r"\{\{(?:IPA\|de|Lautschrift)\|([^}]*)\}\}")
_SLASH_IPA_RE = re.compile(r"/([^/]+)/")
# Traductions FR : {{t|fr|...}}, {{tt+|fr|...}}, {{Ü|fr|...}}, {{Ü-t|fr|...}}
_TRAD_FR_RE = re.compile(r"\{\{(?:[tT][tT]?|[üÜ][tT]?)\+?\|fr\|([^|}]*)(?:\|[^}]*)?\}\}")
_HEADER_RE = re.compile(r"^(={2,6})\s*([^=]+?)\s*\1\s*$", re.MULTILINE)
# de.wiktionary : « == Wasser ({{Sprache|Deutsch}}) == » après expansion → « == Wasser (Deutsch) == »
_LANG_SECTION_RE = r"^==[^=]*\(Deutsch\)\s*==\s*$"


def _expand_de_headers(wt: str) -> str:
    """Développe {{Sprache|Deutsch}} et {{Wortart|X|Deutsch}} (de.wiktionary)."""
    wt = re.sub(
        r"\{\{Sprache\|([^}|]+)[^}]*\}\}",
        lambda m: "Deutsch" if m.group(1).lower() in ("de", "deutsch") else m.group(1),
        wt,
    )
    wt = re.sub(r"\{\{Wortart\|([^}|]+)[^}]*\}\}", r"\1", wt)
    # « === Substantiv, {{n}} === » → « === Substantiv === »
    wt = re.sub(r"(?m)^(=+)\s*([A-ZÄÖÜ][^,=\n]*?),[^=\n]*?(=+)[ \t]*$", r"\1\2\3", wt)
    return wt


def _parse_wikitext(wt: str, word: str, pos: str | None) -> DeEntry | None:
    wt = _expand_de_headers(wt)
    m = re.search(_LANG_SECTION_RE, wt, re.MULTILINE)
    if not m:
        return None
    section = wt[m.end():]
    nxt = re.search(r"^==\s*[^=]", section, re.MULTILINE)
    if nxt:
        section = section[: nxt.start()]

    headers: list[tuple[int, str, int]] = []
    for hm in _HEADER_RE.finditer(section):
        level = len(hm.group(1))
        if level in (3, 4):
            headers.append((level, hm.group(2).strip(), hm.start()))
    blocks: list[tuple[int, str, int, int]] = []
    for i, (level, title, start) in enumerate(headers):
        if title not in POS_MAP:
            continue
        end = len(section)
        for nlevel, _nt, nstart in headers[i + 1:]:
            if nlevel <= level:
                end = nstart
                break
        blocks.append((level, title, start, end))
    if not blocks:
        return None
    chosen: str | None = None
    body = section
    wanted = POS_SECTIONS.get(pos or "", set())
    for _level, title, start, end in blocks:
        if pos is None or title in wanted:
            chosen = title
            body = section[start:end]
            break
    if chosen is None:
        return None

    mapped_pos = POS_MAP.get(chosen or "", "PART")
    if pos and mapped_pos != pos:
        mapped_pos = pos

    ipa = None
    im = _IPA_RE.search(section)  # {{Lautschrift|...}} ou {{IPA|de|/.../}}
    if im:
        raw = im.group(1)
        if im.group(0).startswith("{{Lautschrift"):
            ipa = raw.strip("[]/")
        else:
            sm = _SLASH_IPA_RE.search(raw)
            ipa = sm.group(1) if sm else None

    glosses: list[str] = []
    for tm in _TRAD_FR_RE.finditer(body):
        g = tm.group(1).strip()
        if g and not g.startswith("("):
            glosses.append(g)
    glosses = list(dict.fromkeys(glosses))
    return DeEntry(lemma=word, pos=mapped_pos, ipa=ipa, glosses_fr=glosses)


_TEMPLATE_RE = re.compile(r"\{\{[^{}]*\}\}")
_LINK_RE = re.compile(r"\[\[([^]|]*\|)?([^]]*)\]\]")


def _clean_wikitext_line(line: str) -> str:
    out = _TEMPLATE_RE.sub("", line)
    out = _LINK_RE.sub(lambda m: m.group(2), out)
    out = re.sub(r"''[^']*''", "", out)
    out = re.sub(r"\s*\|\s*lang=[a-z-]+.*$", "", out)
    return re.sub(r"\s+", " ", out).strip(" #:*;-.")


def _expand_fr_headers(wt: str) -> str:
    def repl(m: re.Match) -> str:
        eq, inner = m.group(1), m.group(2)
        parts = [p.strip() for p in inner.split("|")]
        key = parts[1].lower() if len(parts) > 1 else ""
        if parts and parts[0].lower() == "langue" and key in FR_LANG_NAME:
            return f"{eq}{FR_LANG_NAME[key]}{eq}"
        if key in FR_S_MAP:
            return f"{eq}{FR_S_MAP[key]}{eq}"
        return m.group(0)
    return re.sub(r"(?m)^(=+)\s*\{\{([^{}]*)\}\}\s*(\1)\s*$", repl, wt)


def _parse_fr_wikitext(wt: str, pos: str | None) -> list[str]:
    wt = _expand_fr_headers(wt)
    m = re.search(r"^==\s*Allemand\s*==\s*$", wt, re.MULTILINE)
    if not m:
        return []
    section = wt[m.end():]
    nxt = re.search(r"^==\s*[^=]", section, re.MULTILINE)
    if nxt:
        section = section[: nxt.start()]
    headers: list[tuple[int, str, int]] = []
    for hm in _HEADER_RE.finditer(section):
        level = len(hm.group(1))
        if level in (3, 4):
            headers.append((level, hm.group(2).strip(), hm.start()))
    wanted = FR_POS_SECTIONS.get(pos or "", set())
    glosses: list[str] = []
    for i, (level, title, start) in enumerate(headers):
        if title not in FR_POS_MAP:
            continue
        if pos and title not in wanted:
            continue
        end = len(section)
        for nlevel, _nt, nstart in headers[i + 1:]:
            if nlevel <= level:
                end = nstart
                break
        body = section[start:end]
        for line in body.splitlines():
            ls = line.strip()
            if ls.startswith("#") and not ls.startswith("##"):
                text = _clean_wikitext_line(ls.lstrip("#"))
                if text and len(text) > 1 and "{{" not in text:
                    glosses.append(text)
            if len(glosses) >= 2:
                break
        if glosses:
            break
    return list(dict.fromkeys(glosses))[:2]


def fetch_tatoeba_examples(word: str, limit: int = 3) -> list[dict]:
    params = {"query": word, "from": TATOEBA_LANG, "to": "fra", "limit": str(limit * 3)}
    data = _get_json(f"{TATOEBA_API}?{urllib.parse.urlencode(params)}")
    out: list[dict] = []
    if not data or not isinstance(data, dict):
        return out
    for r in data.get("results", []):
        text = (r.get("text") or "").strip()
        fr = ""
        for tr_group in r.get("translations", []):
            for tr in tr_group:
                if tr.get("lang") == "fra" and tr.get("text"):
                    fr = tr["text"].strip()
                    break
            if fr:
                break
        if text and len(text.split()) <= 20:
            out.append({"text": text, "fr": fr, "audio": None})
        if len(out) >= limit:
            break
    return out


def fetch_lingua_libre_audio(word: str) -> tuple[str | None, str | None]:
    for ext in (".wav", ".ogg", ".oga", ".mp3"):
        q = f'intitle:"{LL_CODE}" intitle:"-{word}{ext}" filetype:audio'
        params = {
            "action": "query",
            "list": "search",
            "srsearch": q,
            "srnamespace": "6",
            "srlimit": "5",
            "format": "json",
        }
        data = _get_json(f"{COMMONS_API}?{urllib.parse.urlencode(params)}")
        if not data:
            continue
        for hit in data.get("query", {}).get("search", []):
            title = hit.get("title", "")
            if not title.lower().endswith(f"-{word}{ext}"):
                continue
            if " " in title[len(f"File:{LL_CODE}-"):]:
                continue
            info_params = {
                "action": "query",
                "titles": title,
                "prop": "imageinfo",
                "iiprop": "url|size",
                "format": "json",
                "formatversion": "2",
            }
            info = _get_json(f"{COMMONS_API}?{urllib.parse.urlencode(info_params)}")
            for p in (info or {}).get("query", {}).get("pages", []):
                ii = (p.get("imageinfo") or [{}])[0]
                url = ii.get("url")
                size = ii.get("size") or 0
                if url and 0 < size < 2_000_000:
                    fname = title.rsplit("/", 1)[-1]
                    _AUDIO_URL_CACHE[fname] = url.split("?")[0]
                    return _AUDIO_URL_CACHE[fname], fname
    return None, None


def fetch_entry(word: str, pos: str | None = None) -> DeEntry | None:
    entry = _fetch_entry_pos(word, pos)
    if entry is None and pos is not None:
        entry = _fetch_entry_pos(word, None)
    return entry


def _fetch_entry_pos(word: str, pos: str | None) -> DeEntry | None:
    time.sleep(0.3)
    wt = _get_wikitext(word)
    if wt is None:
        for variant in (word.capitalize(), word.lower()):
            if variant != word:
                wt = _get_wikitext(variant)
                if wt is not None:
                    break
        if wt is None:
            return None
        time.sleep(0.1)
    entry = _parse_wikitext(wt, word, pos)
    if entry is not None and not entry.glosses_fr:
        time.sleep(0.3)
        wt_fr = _get_wikitext(word, api=FR_WIKTIONARY_API)
        if wt_fr:
            entry.glosses_fr = _parse_fr_wikitext(wt_fr, pos)
    if entry is not None and not entry.glosses_fr:
        entry.glosses_fr = GLOSS_OVERRIDES.get(word.lower(), [])
    if entry is None or not entry.glosses_fr:
        return None
    entry.examples = fetch_tatoeba_examples(word)
    time.sleep(0.1)
    entry.audio_url, entry.audio_file = fetch_lingua_libre_audio(word)
    return entry


def parse_word_line(line: str) -> tuple[str, str | None] | None:
    line = line.strip()
    if not line or line.startswith("#"):
        return None
    if "|" in line:
        word, pos = line.split("|", 1)
        return word.strip(), pos.strip().upper() or None
    return line, None
