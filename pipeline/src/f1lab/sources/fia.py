"""FIA decision documents: an index of every document of a race weekend, plus penalty extraction.

Only two kinds of pages are read: the public document list of a season, and the PDFs of the stewards'
decisions. Requests go through the shared client, which keeps the 10 s crawl delay that fia.com declares in
its robots.txt. The documents are never copied: the published JSON only holds titles and links to fia.com.

Penalty extraction is regex based and intentionally conservative: a penalty is reported only when the PDF
text names one explicitly; everything else keeps `penalty = None` and the site tells readers to open the PDF.
"""

from __future__ import annotations

import io
import json
import logging
import re
from datetime import UTC, date, datetime
from pathlib import Path
from urllib.parse import quote, urljoin

import pandas as pd
from bs4 import BeautifulSoup

from ..config import DATA_DIR, FIA_BASE
from ..http import client

log = logging.getLogger(__name__)

CHAMPIONSHIP = "/documents/championships/fia-formula-one-world-championship-14"

# "Doc 64 - Championship Points" -> (64, "Championship Points")
_DOC_TITLE = re.compile(r"^\s*Doc\s+(\d+)\s*[-–]\s*(.+?)\s*$", re.IGNORECASE | re.DOTALL)
# "Published on 06.12.26 19:55 CET"
_PUBLISHED = re.compile(r"(\d{2})\.(\d{2})\.(\d{2})\s+(\d{2}):(\d{2})")


# ---------------------------------------------------------------------------------------------------------
# Listing pages
# ---------------------------------------------------------------------------------------------------------

def fetch_html(path: str) -> str:
    """GET a page of fia.com (path or absolute URL) through the throttled client."""
    url = path if path.startswith("http") else urljoin(FIA_BASE, path)
    resp = client.get(url, headers={"Accept": "text/html"})
    return resp.text


def season_paths(html: str) -> dict[int, str]:
    """Map season year -> list page path, read from the season drop-down of the documents page."""
    soup = BeautifulSoup(html, "html.parser")
    out: dict[int, str] = {}
    for opt in soup.select("select option"):
        value = opt.get("value", "")
        m = re.search(r"/season/season-(\d{4})-\d+$", value)
        if m:
            out[int(m.group(1))] = value
    return out


def parse_published(text: str) -> str | None:
    """'Published on 06.12.26 19:55 CET' -> '2026-12-06T19:55:00' (local time of the FIA, no zone)."""
    m = _PUBLISHED.search(text or "")
    if not m:
        return None
    dd, mm, yy, hh, mi = (int(x) for x in m.groups())
    try:
        return datetime(2000 + yy, mm, dd, hh, mi).isoformat()
    except ValueError:
        return None


_TECH = ("scrutineering", "technical", "tyre", "fuel", "power unit", "pu element", "floor", "bodywork", "parc ferm", "car presentation", "weighing")
_NOTES = ("event notes", "race director", "notes", "timetable", "starting procedure", "biography", "stewards", "official notice")


def classify(title: str) -> str:
    """Bucket a document by its title (the FIA titles follow a stable 'Kind - Car N - reason' pattern)."""
    t = title.lower()
    if t.startswith("decision"):
        return "decision"
    if t.startswith("infringement") or "infringement" in t.split(" - ")[0]:
        return "infringement"
    if t.startswith("summons"):
        return "summons"
    if "classification" in t or t.startswith("championship points") or "starting grid" in t or "result" in t:
        return "classification"
    if any(k in t for k in _TECH):
        return "technical"
    if "regulation" in t or "sporting" in t:
        return "sporting"
    if any(k in t for k in _NOTES):
        return "notes"
    return "other"


def parse_listing(html: str) -> list[dict]:
    """Parse one season page into [{event, docs: [{title, number, type, published, url}]}] (newest first)."""
    soup = BeautifulSoup(html, "html.parser")
    events: list[dict] = []
    for li in soup.select("ul.event-wrapper > li"):
        head = li.find("div", recursive=False)
        name = head.get_text(" ", strip=True) if head else ""
        docs = []
        for row in li.select("li.document-row"):
            a = row.find("a", href=True)
            if not a:
                continue
            raw_title = (row.select_one(".title") or a).get_text(" ", strip=True)
            m = _DOC_TITLE.match(raw_title)
            number, title = (f"Doc {m.group(1)}", m.group(2)) if m else (None, raw_title)
            published = parse_published((row.select_one(".published") or row).get_text(" ", strip=True))
            docs.append(
                {
                    "title": re.sub(r"\s+", " ", title),
                    "number": number,
                    "type": classify(title),
                    "published": published,
                    "url": urljoin(FIA_BASE, a["href"]),
                    "penalty": None,
                    "outcome": None,
                }
            )
        if name and docs:
            events.append({"event": name, "docs": docs})
    return events


# ---------------------------------------------------------------------------------------------------------
# Matching events to championship rounds
# ---------------------------------------------------------------------------------------------------------

def match_round(docs: list[dict], races: pd.DataFrame) -> int | None:
    """Round whose race weekend contains the publication dates of the documents (None for tests, etc.)."""
    stamps = sorted(datetime.fromisoformat(d["published"]) for d in docs if d.get("published"))
    if not stamps:
        return None
    mid = stamps[len(stamps) // 2].date()
    best: tuple[int, int] | None = None
    for r in races.itertuples(index=False):
        race_day = date.fromisoformat(str(r.date))
        gap = abs((mid - race_day).days)
        if gap <= 4 and (best is None or gap < best[0]):
            best = (gap, int(r.round))
    return best[1] if best else None


# ---------------------------------------------------------------------------------------------------------
# Penalty extraction from the PDF text
# ---------------------------------------------------------------------------------------------------------

# Order matters: the first match is the most severe penalty named in the decision.
_PENALTY_PATTERNS: list[tuple[str, re.Pattern[str], str | None]] = [
    ("disqualification", re.compile(r"\bdisqualif(?:y|ied|ication)\b", re.I), None),
    ("drive_through", re.compile(r"\bdrive[\s-]*through\b", re.I), None),
    ("stop_and_go", re.compile(r"(\d+)?[\s-]*second[s]?[\s-]*stop[\s-]*(?:and|&)?[\s-]*go", re.I), "{0} s"),
    ("time_penalty", re.compile(r"(\d+)[\s-]*second[s]?\s+time\s+penalty", re.I), "{0} s"),
    ("grid_penalty", re.compile(r"(\d+)[\s-]*(?:grid[\s-]*)?(?:place|position)s?[\s-]*(?:grid[\s-]*)?(?:drop|penalty)", re.I), "{0} places"),
    # The amount must end on a digit, otherwise the full stop closing the sentence ends up in the value.
    ("fine", re.compile(r"\bfine\s+of\s+(?:€|EUR\s*)?\s*(\d(?:[\d.,]*\d)?)", re.I), "€{0}"),
    ("reprimand", re.compile(r"\breprimand", re.I), None),
]
_NO_ACTION = re.compile(r"no\s+further\s+action", re.I)
_CAR = re.compile(r"\bcar\s+(?:no\.?\s*)?(\d{1,2})\b", re.I)
# A line that is only the word "Decision" (optionally with a colon) opens the part of the document that states it.
_DECISION_HEADING = re.compile(r"^\s*decision\s*:?\s*$", re.I | re.M)


def _decision_scope(text: str) -> str:
    """The part of a stewards' document that states the decision.

    Facts and reasons quote regulation articles that name penalties ("a drive through penalty may be..."), so
    searching the whole text would produce false positives. The heading line "Decision" is used when it exists;
    otherwise only the second half of the text is searched.
    """
    heads = list(_DECISION_HEADING.finditer(text))
    if heads:
        return text[heads[-1].start():]
    return text[len(text) // 2:]


def penalty_from_text(text: str) -> tuple[dict | None, str | None]:
    """Return (penalty, outcome) for the text of a stewards' decision.

    outcome is "penalty", "no_further_action" or None when the text is not conclusive.
    """
    scope = re.sub(r"\s+", " ", _decision_scope(text))
    for kind, rx, fmt in _PENALTY_PATTERNS:
        m = rx.search(scope)
        if m:
            value = fmt.format(*(g or "?" for g in m.groups())) if fmt else None
            return {"kind": kind, "value": value}, "penalty"
    if _NO_ACTION.search(scope):
        return None, "no_further_action"
    return None, None


def read_pdf_text(url: str) -> str | None:
    """Download a PDF (throttled) and return its text; None when it cannot be read."""
    try:
        import pymupdf as fitz  # PyMuPDF, imported lazily: it is only needed for penalty extraction
    except ImportError:
        try:
            import fitz  # older PyMuPDF releases expose the same API under this name
        except ImportError:  # pragma: no cover - optional dependency
            log.warning("PyMuPDF is not installed: penalties are not extracted")
            return None
    try:
        resp = client.get(url, headers={"Accept": "application/pdf"})
        with fitz.open(stream=io.BytesIO(resp.content), filetype="pdf") as pdf:
            return "\n".join(page.get_text() for page in pdf)
    except Exception as exc:  # a broken PDF must not stop the whole run
        log.warning("could not read %s: %s", url, exc)
        return None


# ---------------------------------------------------------------------------------------------------------
# Season build
# ---------------------------------------------------------------------------------------------------------

def _car_map(results: pd.DataFrame, drivers: pd.DataFrame, year: int, rnd: int) -> dict[int, str]:
    """Car number -> three-letter driver code for one race (from the f1db results)."""
    r = results[(results["year"] == year) & (results["round"] == rnd) & (results["session"] == "R")]
    code = drivers.set_index("driver_id")["code"].to_dict()
    return {int(n): code.get(d) for n, d in zip(r["driver_number"], r["driver_id"], strict=False) if pd.notna(n)}


def event_paths(season_html: str) -> list[tuple[str, str]]:
    """(event name, page path) pairs from the event drop-down of a season page."""
    soup = BeautifulSoup(season_html, "html.parser")
    out: list[tuple[str, str]] = []
    for opt in soup.select("select option"):
        value = opt.get("value", "")
        if "/event/" in value:
            out.append((opt.get_text(strip=True), value))
    return out


def _settled(doc: dict, parse_pdfs: bool) -> bool:
    """True when nothing more can be learnt about a document (no PDF to read, or already read)."""
    return not parse_pdfs or doc["type"] not in {"decision", "infringement"} or doc.get("outcome") is not None


def _parse_doc_pdf(doc: dict, cars: dict[int, str]) -> None:
    """Open the PDF of one decision and fill `penalty` / `outcome` (in place).

    A PDF that was read but gave no clear answer is marked "unclear" so it is not downloaded again;
    a PDF that could not be read stays unmarked and is retried on the next run.
    """
    text = read_pdf_text(doc["url"])
    if not text:
        return
    pen, outcome = penalty_from_text(text)
    outcome = outcome or "unclear"
    car = _CAR.search(doc["title"])
    car_no = int(car.group(1)) if car else None
    if pen:
        pen.update({"car": car_no, "driver": cars.get(car_no) if car_no else None, "reason": doc["title"].split(" - ", 2)[-1][:160]})
    doc["penalty"], doc["outcome"] = pen, outcome


def build_year(
    year: int,
    *,
    parse_pdfs: bool,
    max_pdfs: int = 40,
    refresh_days: int = 21,
    force: bool = False,
    races: pd.DataFrame | None = None,
    results: pd.DataFrame | None = None,
    drivers: pd.DataFrame | None = None,
    fetch=fetch_html,
    today: date | None = None,
) -> dict:
    """Index one season, one request per race weekend.

    Finished weekends already present in the previous output are reused as they are (so a scheduled run only
    pays for the weekend in progress); PDFs are opened only for decisions and infringements not read before.
    """
    from .. import store  # local import: the store reads the data directory lazily

    races = races if races is not None else store.read_table("dim/races.parquet")
    results = results if results is not None else store.read_table("history/results.parquet")
    drivers = drivers if drivers is not None else store.read_table("dim/drivers.parquet")
    year_races = races[races["year"] == year]
    today = today or datetime.now(UTC).date()

    hub = fetch(CHAMPIONSHIP)  # newest season + the season drop-down
    paths = season_paths(hub)
    if year not in paths:
        raise ValueError(f"the FIA site has no document list for {year} (known seasons: {sorted(paths)})")
    season_html = fetch(paths[year])

    previous = {} if force else {e["event"]: e for e in _previous(year)}
    known = {d["url"]: d for e in previous.values() for d in e["docs"]}
    budget = max_pdfs
    out_events: list[dict] = []
    for name, path in event_paths(season_html):
        old = previous.get(name)
        if old and old.get("round") is not None:
            race_day = date.fromisoformat(str(year_races[year_races["round"] == old["round"]]["date"].iloc[0]))
            if (today - race_day).days > refresh_days and all(_settled(d, parse_pdfs) for d in old["docs"]):
                out_events.append(old)  # finished long ago and fully processed: no request needed
                continue
        listing = parse_listing(fetch(path))
        if not listing:
            continue
        ev = listing[0]
        rnd = match_round(ev["docs"], year_races)
        cars = _car_map(results, drivers, year, rnd) if rnd else {}
        for doc in ev["docs"]:
            prior = known.get(doc["url"])
            if prior and (prior.get("outcome") or not parse_pdfs):
                doc["penalty"], doc["outcome"] = prior.get("penalty"), prior.get("outcome")
            elif parse_pdfs and doc["type"] in {"decision", "infringement"} and budget > 0:
                budget -= 1
                _parse_doc_pdf(doc, cars)
        out_events.append({"event": name, "round": rnd, "docs": ev["docs"]})
    out_events.sort(key=lambda e: (e["round"] is None, e["round"] or 0))
    return {
        "year": year,
        "generated_at": datetime.now(UTC).replace(microsecond=0, tzinfo=None).isoformat() + "Z",
        "source": urljoin(FIA_BASE, quote(CHAMPIONSHIP)),
        "events": out_events,
    }


def _previous(year: int) -> list[dict]:
    path = DATA_DIR / "fia" / f"{year}.json"
    return json.loads(path.read_text(encoding="utf-8")).get("events", []) if path.exists() else []


def write_year(doc: dict) -> Path:
    path = DATA_DIR / "fia" / f"{doc['year']}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    # Same content as the last run: keep the old timestamp so the file stays byte-identical and is not uploaded again.
    if path.exists():
        try:
            old = json.loads(path.read_text(encoding="utf-8"))
        except ValueError:
            old = {}
        if old.get("events") == doc["events"] and old.get("source") == doc["source"]:
            doc["generated_at"] = old.get("generated_at", doc["generated_at"])
    path.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return path
