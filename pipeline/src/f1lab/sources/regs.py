"""FIA regulations: an index of every published edition of the Formula 1 regulations (titles and links only).

The FIA publishes each edition of each regulation as a dated PDF on one public page. This module reads that page
(one request, through the throttled client that keeps the 10 s crawl delay of fia.com) and writes
`regs/editions.json`. The documents themselves are never copied: the JSON holds the title, the edition number,
the dates and the link to fia.com, so the site can list every edition and send readers to the official PDF.
"""

from __future__ import annotations

import json
import re
from datetime import UTC, date, datetime
from pathlib import Path
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from ..config import DATA_DIR, FIA_BASE
from .fia import fetch_html

REGS_INDEX = "/regulation/category/110"

# "Section B [Sporting]" -> kind of document. Sections A-F exist since the 2026 rules.
SECTION_KIND = {
    "A": "general",
    "B": "sporting",
    "C": "technical",
    "D": "financial_teams",
    "E": "financial_pu",
    "F": "operational",
}
KIND_ORDER = list(SECTION_KIND.values()) + ["other"]

_ISO = re.compile(r"\b(\d{4})-(\d{2})-(\d{2})\b")
_DMY = re.compile(r"\b(\d{2})\.(\d{2})\.(\d{4}|\d{2})\b")
_ISSUE = re.compile(r"\bis(?:s|sue)\.?\s*0*(\d+)", re.IGNORECASE)  # "Iss 01", "iss03", "Issue 6", "issue 13"
_SECTION = re.compile(r"\bSection\s+([A-F])\b", re.IGNORECASE)
_SEASON = re.compile(r"\b(20[12]\d)\b")
_PU = re.compile(r"\bpu\b|power\s+unit", re.IGNORECASE)


def _clean(text: str) -> str:
    """Collapse the white space of a title (the FIA titles contain double spaces and non-breaking spaces)."""
    return re.sub(r"\s+", " ", text.replace(" ", " ")).strip()


def _iso_date(y: int, m: int, d: int) -> str | None:
    try:
        return date(y, m, d).isoformat()
    except ValueError:
        return None


def parse_published(text: str) -> str | None:
    """'Published on 19.10.26' -> '2026-10-19'."""
    m = _DMY.search(text)
    if not m:
        return None
    day, month, year = int(m.group(1)), int(m.group(2)), int(m.group(3))
    return _iso_date(year + 2000 if year < 100 else year, month, day)


def classify(title: str) -> tuple[str, str | None, bool]:
    """(kind, section letter, power-unit document?) of one regulation title."""
    section = _SECTION.search(title)
    letter = section.group(1).upper() if section else None
    pu = bool(_PU.search(title))
    if letter:
        return SECTION_KIND[letter], letter, pu
    t = title.lower()
    if "financial" in t:
        return ("financial_pu" if pu else "financial_teams"), None, pu
    for word in ("sporting", "technical", "operational", "general"):
        if word in t:
            return word, None, pu
    return "other", None, pu


def season_of(title: str) -> int | None:
    """Season the regulation applies to; None for documents that name none (the financial regulations)."""
    stripped = _DMY.sub(" ", _ISO.sub(" ", title))
    m = _SEASON.search(stripped)
    return int(m.group(1)) if m else None


def parse_index(html: str) -> list[dict]:
    """Every distinct regulation PDF of the index page (the page repeats the list in several views)."""
    soup = BeautifulSoup(html, "html.parser")
    seen: set[str] = set()
    out: list[dict] = []
    for li in soup.select("li.list-item"):
        a = li.find("a", href=True)
        if a is None or not a["href"].lower().split("?")[0].endswith(".pdf"):
            continue
        url = urljoin(FIA_BASE, a["href"])
        if url in seen:
            continue
        seen.add(url)
        title = _clean((li.select_one(".title") or a).get_text(" ", strip=True))
        pub = li.select_one(".published")
        published = parse_published(pub.get_text(" ", strip=True)) if pub else None
        in_title = _ISO.search(title)
        issue = _ISSUE.search(title)
        kind, letter, pu = classify(title)
        out.append({
            "season": season_of(title),
            "kind": kind,
            "section": letter,
            "pu": pu,
            "issue": int(issue.group(1)) if issue else None,
            "published": published,
            # The date written in the title is the edition date; it is sometimes mistyped (day and month swapped).
            "edition_date": _iso_date(int(in_title.group(1)), int(in_title.group(2)), int(in_title.group(3))) if in_title else None,
            "title": title,
            "url": url,
        })
    return out


def build_editions(rows: list[dict]) -> list[dict]:
    """Sort the editions (newest season first, newest edition first) and flag the latest one of each document."""
    groups: dict[tuple, list[dict]] = {}
    for e in rows:
        groups.setdefault((e["season"], e["kind"], e["pu"]), []).append(e)
    out: list[dict] = []
    for _, items in sorted(groups.items(), key=lambda kv: (-(kv[0][0] or 0), KIND_ORDER.index(kv[0][1]), kv[0][2])):
        items.sort(key=lambda e: (e["published"] or "", e["issue"] or 0), reverse=True)
        for i, e in enumerate(items):
            out.append({**e, "latest": i == 0})
    return out


def build() -> dict:
    """Read the FIA index page and build the document written to `regs/editions.json`."""
    rows = parse_index(fetch_html(REGS_INDEX))
    return {
        "generated_at": datetime.now(UTC).replace(microsecond=0, tzinfo=None).isoformat() + "Z",
        "source": urljoin(FIA_BASE, REGS_INDEX),
        "editions": build_editions(rows),
    }


def write(doc: dict) -> Path:
    path = DATA_DIR / "regs" / "editions.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    # Same editions as the last run: keep the old timestamp so the file stays byte-identical and is not uploaded again.
    if path.exists():
        try:
            old = json.loads(path.read_text(encoding="utf-8"))
        except ValueError:
            old = {}
        if old.get("editions") == doc["editions"] and old.get("source") == doc["source"]:
            doc["generated_at"] = old.get("generated_at", doc["generated_at"])
    path.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return path
