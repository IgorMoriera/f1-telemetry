"""Formula 1 headlines for the News page (`news/news.json`): title and link, never the article.

The FIA's public RSS feeds and the feeds of nine news sites, each cut down to Formula 1. A short summary is published
only for the FIA and BBC Sport; from the other sites only the headline and the link are. formula1.com is deliberately
absent: the terms of its feed forbid a page that gathers it. Browsers are not allowed to read these feeds (no CORS), so
a scheduled workflow does and publishes this small file on its own, outside the data manifest. See docs/news.md.
"""

from __future__ import annotations

import html
import json
import re
import unicodedata
import xml.etree.ElementTree as ET
from collections import Counter
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from email.utils import parsedate_to_datetime

from . import config
from .http import HttpClient
from .store import write_json

REL_PATH = "news/news.json"
KEEP_DAYS = 30
MAX_PER_SOURCE = 120  # a busy site has 20 stories a day; a quiet one keeps its whole month
SUMMARY_CHARS = 220

# How a source is cut down to Formula 1:
#   named   the feed covers all motor sport, so the headline has to name F1
#   section the addresses in `links` are the publisher's own Formula 1 section
#   mostly  an F1 site that also reports on other series, so a headline about another series is left out
# `excerpt` publishes the feed's summary too; without it only the headline and the link are published.
# `twin_of` names a sister site that runs the same stories: a story both have is shown once.
SOURCES = [
    {"id": "fia", "name": "FIA", "home": "https://www.fia.com/news", "f1": "named", "excerpt": True,
     "feeds": ["https://www.fia.com/rss/news", "https://www.fia.com/rss/press-release"],
     "links": ("https://www.fia.com/",)},
    {"id": "bbc", "name": "BBC Sport", "home": "https://www.bbc.co.uk/sport/formula1", "f1": "section", "excerpt": True,
     "feeds": ["https://feeds.bbci.co.uk/sport/formula1/rss.xml"],
     # Articles and sport videos only: iPlayer and Sounds links in this feed do not play outside the United Kingdom.
     "links": ("https://www.bbc.co.uk/sport/", "https://www.bbc.com/sport/")},
    {"id": "sky", "name": "Sky Sports", "home": "https://www.skysports.com/f1", "f1": "section",
     "feeds": ["https://www.skysports.com/rss/12433"],
     "links": ("https://www.skysports.com/f1/",)},
    {"id": "autosport", "name": "Autosport", "home": "https://www.autosport.com/f1/", "f1": "section",
     "feeds": ["https://www.autosport.com/rss/f1/news/"],
     "links": ("https://www.autosport.com/f1/",)},
    {"id": "motorsport", "name": "Motorsport.com", "home": "https://www.motorsport.com/f1/", "f1": "section",
     "twin_of": "autosport",
     "feeds": ["https://www.motorsport.com/rss/f1/news/"],
     "links": ("https://www.motorsport.com/f1/",)},
    {"id": "the-race", "name": "The Race", "home": "https://www.the-race.com/formula-1/", "f1": "section",
     "feeds": ["https://www.the-race.com/rss/"],
     "links": ("https://www.the-race.com/formula-1/",)},
    {"id": "planetf1", "name": "PlanetF1", "home": "https://www.planetf1.com/", "f1": "mostly",
     "feeds": ["https://www.planetf1.com/feed"],
     "links": ("https://www.planetf1.com/",)},
    {"id": "racingnews365", "name": "RacingNews365", "home": "https://racingnews365.com/", "f1": "mostly",
     "feeds": ["https://racingnews365.com/feed/news.xml"],
     "links": ("https://racingnews365.com/",)},
    {"id": "motorsport-br", "name": "Motorsport.com Brasil", "home": "https://motorsport.uol.com.br/f1/", "f1": "section",
     "lang": "pt",
     "feeds": ["https://motorsport.uol.com.br/rss/f1/news/"],
     "links": ("https://motorsport.uol.com.br/f1/",)},
    {"id": "boletim", "name": "Boletim do Paddock", "home": "https://boletimdopaddock.com.br/category/formula-1/",
     "f1": "mostly", "lang": "pt",
     "feeds": ["https://boletimdopaddock.com.br/category/formula-1/feed/"],
     "links": ("https://boletimdopaddock.com.br/",)},
]

_F1 = re.compile(r"\b(F1|Formula (1|One)|F[oó]rmula (1|Um))\b", re.I)
_F1_ACADEMY = re.compile(r"\bF1 Academy\b", re.I)
_OTHER_SERIES = re.compile(
    r"\b(F[2-4]|F[oó]rmula ([2-4E]|Regional|Indy)|Formula ([2-4E]|Regional)|MotoGP|Moto[23]|IndyCar|Indy ?500|NASCAR|"
    r"WEC|Le Mans|WRC|DTM|Dakar|Super Formula|Stock Car|IMSA|WSBK|Superbike|karting|kart)\b",
    re.I,
)

# Rough subjects for the filter buttons, read from the headline and the summary, in English and Portuguese. One story
# can have several.
TOPICS = {
    "drivers": r"sign(s|ed|ing)?|contract|extension|extends?|renew(s|ed|al)?|joins?(?! forces)|joined|to leave|leaves?|"
               r"leaving|exits?|resign(s|ed|ation)?|departures?|departs?|sacked|successor|"
               r"replace(s|d|ment)?|seat|line-?up|driver market|reserve driver|retirement|retires? from|"
               r"team (principal|boss|chief)|appoint(s|ed|ment)?|junior programme|prospect|new role|"
               r"contrato|assina|renova(ção)?|saídas?|deixará|substitu\w+|vaga|chefe de equipe|piloto reserva|"
               r"aposentadoria|demissão|renuncia|sucessor",
    "cars": r"launch(es|ed)?|livery|liveries|unveil(s|ed)?|testing|(pre|post)-season tests?|test (days?|sessions?)|"
            r"shakedown|new car|2027 car|upgrades?|chassis|(front|rear) wing|wind tunnel|reliability|"
            r"engines?|power units?|V8s?|"
            r"lançamento|pintura|testes|carros?|chassi|túnel de vento|confiabilidade|motor(es)?|unidade de potência",
    "rules": r"regulations?|rules?(?! out)|penalt(y|ies)|stewards?|decisions?|appeals?|right of review|ICA|court|cost cap|"
             r"motor sport council|banned|protest|disqualif\w+|framework|"
             r"regulamentos?|regras?|punição|punições|penalidades?|comissários|recurso|teto de gastos|conselho mundial|"
             r"desclassific\w+",
    "weekend": r"grand prix|GPs?|practice|qualifying|pole|sprints?|victory|wins?|podium|press conference|FP[123]|"
               r"grande prêmio|treinos?|classificação|vitória|vence\w*|pódio|corridas?",
}
_TOPICS = {name: re.compile(rf"\b({words})\b", re.I) for name, words in TOPICS.items()}
# These two are read from the headline alone: a summary mentions a partnership or an analysis in passing.
_HEADLINE_TOPICS = {
    "business": re.compile(
        r"\b(sponsor(s|ship|ed)?|partnership|commercial|revenue|shareholders?|stake|buyout|takeover|sale|"
        r"salar(y|ies)|best[- ]paid|highest[- ]paid|prize money|broadcast(er|ers|ing)?|TV (deal|rights)|"
        r"patrocín\w+|patrocinador\w*|parceria|receita|venda|salários?|mais bem pago|direitos de transmissão)\b",
        re.I,
    ),
    "analysis": re.compile(
        r"\b(analysis|análise|opinion|opinião|verdict|explained|explainer|Q&A|ranked|ratings|in numbers|em números)\b"
        r"|^(why|how|por que|especial)\b|\bwhat\b.*\bmeans?\b",
        re.I,
    ),
}

_ATOM = "{http://www.w3.org/2005/Atom}"
_DC_DATE = "{http://purl.org/dc/elements/1.1/}date"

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
    found = [name for name, pattern in _TOPICS.items() if pattern.search(text)]
    return found + [name for name, pattern in _HEADLINE_TOPICS.items() if pattern.search(title)]


def _published(value: str | None) -> datetime | None:
    """RSS writes its dates like an e-mail, Atom in ISO 8601."""
    try:
        moment = parsedate_to_datetime(value or "")
    except (TypeError, ValueError):
        try:
            moment = datetime.fromisoformat(value or "")
        except ValueError:
            return None
    return (moment if moment.tzinfo else moment.replace(tzinfo=UTC)).astimezone(UTC)


def _stamp(moment: datetime) -> str:
    return moment.strftime("%Y-%m-%dT%H:%M:%SZ")


def _key(url: str) -> str:
    """The same story arrives with different tracking parameters: identify it by its address alone."""
    return url.split("?", 1)[0].split("#", 1)[0]


def _entries(body: bytes):
    """(title, address, date, description) of every entry of an RSS or Atom document."""
    if b"<!entity" in body.lower():  # a feed has no use for them, and they can blow up the parser
        raise ValueError("the feed declares XML entities")
    root = ET.fromstring(body)
    for node in root.iterfind("channel/item"):
        date = node.findtext("pubDate") or node.findtext(_DC_DATE)
        yield node.findtext("title"), node.findtext("link"), date, node.findtext("description")
    for node in root.iterfind(f"{_ATOM}entry"):
        links = [e.get("href") for e in node.iterfind(f"{_ATOM}link") if e.get("rel", "alternate") == "alternate"]
        date = node.findtext(f"{_ATOM}published") or node.findtext(f"{_ATOM}updated")
        text = node.findtext(f"{_ATOM}summary") or node.findtext(f"{_ATOM}content")
        yield node.findtext(f"{_ATOM}title"), (links or [None])[0], date, text


def _about_f1(source: dict, title: str) -> bool:
    if _F1_ACADEMY.search(title):
        return False
    if source["f1"] == "named":
        return bool(_F1.search(title))
    if source["f1"] == "mostly":
        return bool(_F1.search(title)) or not _OTHER_SERIES.search(title)
    return True  # the address has already placed it in the publisher's F1 section


def parse_feed(source: dict, body: bytes, now: datetime) -> list[dict]:
    """The Formula 1 stories of one RSS or Atom document."""
    out = []
    for raw_title, link, date, description in _entries(body):
        title = _plain(raw_title or "")
        url = (link or "").strip()
        if not title or not url.startswith(source["links"]) or not _about_f1(source, title):
            continue
        summary = summarise(title, description or "")
        out.append({
            "source": source["id"], "title": title, "summary": summary if source.get("excerpt") else "", "url": url,
            "published": _stamp(_published(date) or now),
            "topics": topics_of(title, summary),
        })
    return out


_SMALL_WORDS = {"f1", "the", "a", "an", "to", "of", "in", "on", "for", "and", "as", "at", "is", "s", "with", "after",
                "why", "how"}


def _words(title: str) -> set[str]:
    plain = unicodedata.normalize("NFKD", title.lower()).encode("ascii", "ignore").decode()
    return set(re.findall(r"[a-z0-9]+", plain)) - _SMALL_WORDS


def _same_story(a: dict, b: dict) -> float:
    """How alike two headlines of sister sites are, or 0 when they are not the same story.

    The sister sites run a story within minutes of each other under reworded headlines, so a little overlap is enough
    then; hours apart, the headlines have to be nearly the same."""
    gap = abs(datetime.fromisoformat(a["published"]) - datetime.fromisoformat(b["published"]))
    one, two = _words(a["title"]), _words(b["title"])
    alike = len(one & two) / max(1, len(one | two))
    needed = 0.24 if gap <= timedelta(minutes=30) else 0.6 if gap <= timedelta(hours=48) else 2
    return alike if alike >= needed else 0


def _mark_twins(items: list[dict]) -> None:
    """Sets `same_as` on a story its sister site has too. Each story is paired once, the most alike first."""
    for source in SOURCES:
        if "twin_of" not in source:
            continue
        originals = [i for i in items if i["source"] == source["twin_of"]]
        pairs = [(score, copy["url"], original["url"], copy) for copy in items if copy["source"] == source["id"]
                 for original in originals if (score := _same_story(copy, original))]
        taken: set[str] = set()
        for _, copy_url, original_url, copy in sorted(pairs, key=lambda p: p[:3], reverse=True):
            if copy_url not in taken and original_url not in taken:
                copy["same_as"] = original_url
                taken |= {copy_url, original_url}


def merge(previous: list[dict], fresh: list[dict], now: datetime) -> list[dict]:
    """Newest first, one entry per story. Feeds hold only a few items, so recent ones are remembered for a while.

    Stories of a source that is no longer listed go, so taking a publisher out of SOURCES takes it off the page."""
    stories = {_key(i["url"]): i for i in previous}
    stories.update({_key(i["url"]): i for i in fresh})
    oldest = _stamp(now - timedelta(days=KEEP_DAYS))
    known = {s["id"]: s for s in SOURCES}
    kept: list[dict] = []
    count: Counter[str] = Counter()
    for item in sorted(stories.values(), key=lambda i: (i["published"], i["url"]), reverse=True):
        source = known.get(item["source"])
        if not source or item["published"] < oldest or count[item["source"]] >= MAX_PER_SOURCE:
            continue
        count[item["source"]] += 1
        entry = {k: v for k, v in item.items() if k != "same_as"}  # a copy: `previous` is compared with the result
        if not source.get("excerpt"):
            entry["summary"] = ""
        kept.append(entry)
    _mark_twins(kept)
    return kept


def _download(url: str) -> bytes:
    client = HttpClient(timeout=30, max_retries=3)
    accept = "application/rss+xml, application/atom+xml, application/xml;q=0.9"
    return client.get(url, headers={"Accept": accept}).content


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
            except Exception as exc:  # one publisher being down must not stop the others
                problems.append(f"{url}: {type(exc).__name__}: {exc}")
    doc = {
        "generated_at": _stamp(now),
        "sources": [{"id": s["id"], "name": s["name"], "home": s["home"], "lang": s.get("lang", "en")} for s in SOURCES],
        "items": merge(previous.get("items", []), fresh, now),
    }
    return doc, problems, answered


def write(doc: dict, previous: dict) -> bool:
    """Save only when the stories changed, so that an idle run publishes nothing."""
    if all(previous.get(k) == doc[k] for k in ("sources", "items")):
        return False
    write_json(doc, REL_PATH)
    return True
