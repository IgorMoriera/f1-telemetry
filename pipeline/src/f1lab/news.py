"""Formula 1 headlines for the News page (`news/news.json`): title, short summary and link, never the article.

Two sources: the FIA's public RSS feeds, which cover all of motor sport and are filtered here to Formula 1, and the
BBC Sport Formula 1 feed. formula1.com is deliberately absent: the terms of its feed forbid a page that gathers it.
Browsers are not allowed to read these feeds (no CORS), so a scheduled workflow does and publishes this small file on
its own, outside the data manifest. See docs/news.md.
"""

from __future__ import annotations

import html
import json
import re
import xml.etree.ElementTree as ET
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from email.utils import parsedate_to_datetime

from . import config
from .http import HttpClient
from .store import write_json

REL_PATH = "news/news.json"
KEEP_DAYS = 30
MAX_ITEMS = 200
SUMMARY_CHARS = 220

SOURCES = [
    {"id": "fia", "name": "FIA", "home": "https://www.fia.com/news",
     "feeds": ["https://www.fia.com/rss/news", "https://www.fia.com/rss/press-release"],
     "links": ("https://www.fia.com/",), "f1_only": False},
    {"id": "bbc", "name": "BBC Sport", "home": "https://www.bbc.co.uk/sport/formula1",
     "feeds": ["https://feeds.bbci.co.uk/sport/formula1/rss.xml"],
     # Articles and sport videos only: iPlayer and Sounds links in this feed do not play outside the United Kingdom.
     "links": ("https://www.bbc.co.uk/sport/", "https://www.bbc.com/sport/"), "f1_only": True},
]

_F1 = re.compile(r"\b(F1|Formula (1|One))\b", re.I)
_OTHER_SERIES = re.compile(r"\bF1 Academy\b", re.I)

# Rough subjects for the filter buttons, read from the headline and the summary. One story can have several.
TOPICS = {
    "drivers": r"sign(s|ed|ing)?|contract|extension|extends?|renew(s|ed|al)?|joins?(?! forces)|joined|to leave|leaves|leaving|exit|"
               r"replace(s|d|ment)?|seat|line-?up|driver market|reserve driver|retirement|retires? from|"
               r"team (principal|boss|chief)|appoint(s|ed|ment)?|junior programme|prospect|new role",
    "cars": r"launch(es|ed)?|livery|liveries|unveil(s|ed)?|testing|(pre|post)-season tests?|test (days?|sessions?)|"
            r"shakedown|new car|upgrades?|chassis|"
            r"engines?|power units?",
    "rules": r"regulations?|rules?|penalt(y|ies)|stewards?|decisions?|appeals?|ICA|court|cost cap|"
             r"motor sport council|banned|protest|disqualif\w+|framework",
    "weekend": r"grand prix|GP|practice|qualifying|pole|sprint|victory|wins?|podium|press conference|FP[123]",
}
_TOPICS = {name: re.compile(rf"\b({words})\b", re.I) for name, words in TOPICS.items()}

Fetch = Callable[[str], bytes]


def _plain(fragment: str) -> str:
    """HTML fragment -> one line of text."""
    text = html.unescape(re.sub(r"<[^>]+>", " ", fragment or ""))
    return re.sub(r"\s+", " ", text.replace("\xa0", " ")).strip()


def _shorten(text: str, limit: int = SUMMARY_CHARS) -> str:
    if len(text) <= limit:
        return text
    return text[:limit].rsplit(" ", 1)[0].rstrip(" ,;:.-") + "…"


def summarise(title: str, description: str) -> str:
    """A short extract. FIA descriptions hold the whole article, so only the opening paragraph is used."""
    if "transcript" in title.lower():
        return ""  # a transcript opens with a list of names, which says nothing
    paragraphs = re.findall(r"(?is)<p\b[^>]*>(.*?)</p>", description or "")
    if not paragraphs:
        return _shorten(_plain(description))
    texts = [_plain(p) for p in paragraphs]
    return _shorten(next((t for t in texts if len(t) >= 60), texts[0]))


def topics_of(title: str, summary: str) -> list[str]:
    text = f"{title}. {summary}"
    return [name for name, pattern in _TOPICS.items() if pattern.search(text)]


def _published(value: str | None) -> datetime | None:
    try:
        moment = parsedate_to_datetime(value or "")
    except (TypeError, ValueError):
        return None
    return (moment if moment.tzinfo else moment.replace(tzinfo=UTC)).astimezone(UTC)


def _stamp(moment: datetime) -> str:
    return moment.strftime("%Y-%m-%dT%H:%M:%SZ")


def _key(url: str) -> str:
    """The same story arrives with different tracking parameters: identify it by its address alone."""
    return url.split("?", 1)[0].split("#", 1)[0]


def parse_feed(source: dict, body: bytes, now: datetime) -> list[dict]:
    """The Formula 1 stories of one RSS document."""
    out = []
    for item in ET.fromstring(body).iterfind("channel/item"):
        title = _plain(item.findtext("title") or "")
        url = (item.findtext("link") or "").strip()
        if not title or not url.startswith(source["links"]):
            continue
        if _OTHER_SERIES.search(title) or not (source["f1_only"] or _F1.search(title)):
            continue
        summary = summarise(title, item.findtext("description") or "")
        out.append({
            "source": source["id"], "title": title, "summary": summary, "url": url,
            "published": _stamp(_published(item.findtext("pubDate")) or now),
            "topics": topics_of(title, summary),
        })
    return out


def merge(previous: list[dict], fresh: list[dict], now: datetime) -> list[dict]:
    """Newest first, one entry per story. Feeds hold only a few items, so recent ones are remembered for a while."""
    stories = {_key(i["url"]): i for i in previous}
    stories.update({_key(i["url"]): i for i in fresh})
    oldest = _stamp(now - timedelta(days=KEEP_DAYS))
    kept = [i for i in stories.values() if i["published"] >= oldest]
    return sorted(kept, key=lambda i: (i["published"], i["url"]), reverse=True)[:MAX_ITEMS]


def _download(url: str) -> bytes:
    client = HttpClient(timeout=30, max_retries=3)
    return client.get(url, headers={"Accept": "application/rss+xml, application/xml;q=0.9"}).content


def read_previous() -> dict:
    path = config.DATA_DIR / REL_PATH
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


def build(previous: dict, fetch: Fetch = _download, now: datetime | None = None) -> tuple[dict, list[str], int]:
    """The new document, what went wrong, and how many feeds answered. A silent feed keeps its earlier stories."""
    now = now or datetime.now(UTC)
    fresh: list[dict] = []
    problems: list[str] = []
    answered = 0
    for source in SOURCES:
        for url in source["feeds"]:
            try:
                fresh += parse_feed(source, fetch(url), now)
                answered += 1
            except Exception as exc:  # one publisher being down must not stop the other
                problems.append(f"{url}: {type(exc).__name__}: {exc}")
    doc = {
        "generated_at": _stamp(now),
        "sources": [{k: s[k] for k in ("id", "name", "home")} for s in SOURCES],
        "items": merge(previous.get("items", []), fresh, now),
    }
    return doc, problems, answered


def write(doc: dict, previous: dict) -> bool:
    """Save only when the stories changed, so that an idle run publishes nothing."""
    if all(previous.get(k) == doc[k] for k in ("sources", "items")):
        return False
    write_json(doc, REL_PATH)
    return True
