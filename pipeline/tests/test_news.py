"""Headlines: only Formula 1, only an extract, only the publisher's own address."""

import json
from datetime import UTC, datetime

import pytest

from f1lab import config, news, store

NOW = datetime(2026, 12, 8, 12, 0, tzinfo=UTC)
SOURCE = {s["id"]: s for s in news.SOURCES}
FIA, BBC = SOURCE["fia"], SOURCE["bbc"]


def _feed(*items: tuple[str, str, str, str]) -> bytes:
    body = "".join(
        f"<item><title>{t}</title><link>{u}</link><pubDate>{d}</pubDate><description><![CDATA[{x}]]></description></item>"
        for t, u, d, x in items
    )
    return f'<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel>{body}</channel></rss>'.encode()


DATE = "Sun, 06 Dec 2026 17:35:00 +0000"


def test_the_fia_feed_is_filtered_to_formula_one():
    body = _feed(
        ("F1 – Verstappen wins in Abu Dhabi", "https://www.fia.com/news/a", DATE, "x"),
        ("V8 future: FIA's 2030 Formula 1 power unit framework", "https://www.fia.com/news/b", DATE, "x"),
        ("F1 Academy: a new champion", "https://www.fia.com/news/c", DATE, "x"),
        ("WEC: 2027 entry list", "https://www.fia.com/news/d", DATE, "x"),
        ("Formula E returns to London", "https://www.fia.com/news/e", DATE, "x"),
    )
    assert [i["url"][-1] for i in news.parse_feed(FIA, body, NOW)] == ["a", "b"]


def test_only_the_publishers_own_pages_are_linked():
    body = _feed(
        ("Team boss to leave", "https://www.bbc.co.uk/sport/formula1/articles/abc?at_medium=RSS", DATE, "x"),
        ("A TV episode", "https://www.bbc.co.uk/iplayer/episode/xyz", DATE, "x"),
        ("Elsewhere", "https://example.com/sport/formula1", DATE, "x"),
        ("Script", "javascript:alert(1)", DATE, "x"),
    )
    assert [i["title"] for i in news.parse_feed(BBC, body, NOW)] == ["Team boss to leave"]


def test_only_the_fia_and_the_bbc_have_their_summary_published():
    assert {s["id"] for s in news.SOURCES if s.get("excerpt")} == {"fia", "bbc"}
    body = _feed(("Vasseur quits", "https://www.autosport.com/f1/news/a", DATE, "The team principal will leave Ferrari."))
    (story,) = news.parse_feed(SOURCE["autosport"], body, NOW)
    assert story["summary"] == ""
    assert "drivers" in story["topics"]  # the summary still says what the story is about ("leave")
    body = _feed(("A story", "https://www.bbc.co.uk/sport/formula1/articles/a", DATE, "Its summary."))
    assert news.parse_feed(BBC, body, NOW)[0]["summary"] == "Its summary."


def test_a_site_with_an_f1_section_is_cut_down_by_its_addresses():
    body = _feed(
        ("Why the boss finds F2 drivers harder to manage", "https://www.autosport.com/f1/news/a", DATE, "x"),
        ("A new IndyCar seat", "https://www.autosport.com/indycar/news/b", DATE, "x"),
        ("F1 Academy: who won", "https://www.autosport.com/f1/news/c", DATE, "x"),
    )
    assert [i["url"][-1] for i in news.parse_feed(SOURCE["autosport"], body, NOW)] == ["a"]


def test_a_site_that_is_mostly_f1_loses_the_headlines_about_other_series():
    titles = [
        "Hamilton sets clear goals for the off-season",
        "Alex Dunne crowned F2 champion",
        "Porsche reveal 2027 Formula E livery",
        "MotoGP chega a Valência para a última etapa",
        "Enzo Fittipaldi fala sobre chegada à Fórmula E",
        "Alonso, Loeb e Moraes formam trio para o Dakar 2027",
        "Doohan gives F1 update after Super Formula test",
    ]
    body = _feed(*((t, f"https://racingnews365.com/{n}", DATE, "x") for n, t in enumerate(titles)))
    kept = [i["title"] for i in news.parse_feed(SOURCE["racingnews365"], body, NOW)]
    assert kept == [titles[0], titles[6]]


def test_an_atom_feed_is_read():
    body = (
        b'<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom">'
        b'<link rel="self" href="https://racingnews365.com/feed/news.xml"/>'
        b"<entry><title>Cadillac cuts ties with two senior figures</title>"
        b'<link rel="enclosure" href="https://racingnews365.com/picture.jpg"/>'
        b'<link rel="alternate" href="https://racingnews365.com/cadillac-cuts-ties"/>'
        b"<published>2026-12-08T09:30:00+01:00</published><summary>Words.</summary></entry></feed>"
    )
    (story,) = news.parse_feed(SOURCE["racingnews365"], body, NOW)
    assert (story["url"], story["published"]) == ("https://racingnews365.com/cadillac-cuts-ties", "2026-12-08T08:30:00Z")


def test_a_feed_that_declares_entities_is_refused():
    with pytest.raises(ValueError):
        news.parse_feed(BBC, b'<?xml version="1.0"?><!DOCTYPE rss [<!ENTITY a "b">]><rss/>', NOW)


def test_the_summary_is_a_short_extract():
    article = "FIA news<p>Sport news</p><p>" + "The first real paragraph of a long article. " * 12 + "</p><p>Second.</p>"
    summary = news.summarise("F1 – A report", article)
    assert summary.startswith("The first real paragraph") and summary.endswith("…") and len(summary) <= news.SUMMARY_CHARS + 1
    assert news.summarise("F1 - Post-Race Press Conference Transcript", article) == ""
    assert news.summarise("Short", "One plain&nbsp;line &amp; no markup") == "One plain line & no markup"


def test_topics_follow_the_words():
    assert news.topics_of("Hamilton signs contract extension", "") == ["drivers"]
    assert news.topics_of("McLaren to unveil new livery before testing", "") == ["cars"]
    assert news.topics_of("Stewards hand grid penalty", "after qualifying") == ["rules", "weekend"]
    assert news.topics_of("A design contest", "") == []  # "sign" inside another word does not count
    assert news.topics_of("Art and engineering join forces: test your memory", "") == []
    assert news.topics_of("Gasly on the post-season test", "") == ["cars"]
    assert news.topics_of("Aston Martin ends controversial sponsorship", "") == ["business"]
    assert news.topics_of("Why Ferrari's deficit is not just about power", "") == ["analysis"]
    assert news.topics_of("What the V8 framework really means", "") == ["cars", "rules", "analysis"]
    assert news.topics_of("Antonelli speaks", "an analysis of his season") == []  # analysis is read from the headline
    assert news.topics_of("Hamilton agradece ao francês", "uma parceria de dois anos") == []  # and so is business
    assert news.topics_of("Hamilton rules out a second career", "") == []


def test_topics_in_portuguese():
    assert news.topics_of("Cadillac anuncia saída de Pat Symonds", "") == ["drivers"]
    assert news.topics_of("FIA aprova retorno dos motores V8", "") == ["cars"]
    assert news.topics_of("FIA terá comissários em tempo integral", "") == ["rules"]
    assert news.topics_of("Fórmula 1 estabelece parceria com a Nike", "") == ["business"]
    assert news.topics_of("ANÁLISE: Red Bull encerra 2026 mais forte", "") == ["analysis"]


def _story(url: str, published: str, title: str = "t", source: str = "bbc") -> dict:
    return {"source": source, "title": title, "summary": "", "url": url, "published": published, "topics": []}


def test_a_story_that_the_sister_site_has_too_is_marked_once():
    fresh = [
        _story("https://as/resigns", "2026-12-07T10:00:00Z", "Vasseur resigns as Ferrari F1 team principal", "autosport"),
        _story("https://ms/resigns", "2026-12-07T10:01:00Z", "Fred Vasseur resigns from Ferrari F1 team principal role", "motorsport"),
        _story("https://ms/successor", "2026-12-07T10:05:00Z", "Ferrari to name Fred Vasseur's successor before 2027", "motorsport"),
        _story("https://as/cadillac", "2026-12-06T08:00:00Z", "Cadillac overhaul continues as Hynes and Symonds leave", "autosport"),
        _story("https://ms/cadillac", "2026-12-06T15:00:00Z", "Cadillac overhaul continues as Marc Hynes and Pat Symonds leave", "motorsport"),
        _story("https://as/reaction", "2026-12-05T08:00:00Z", "Ferrari drivers react to Vasseur's exit", "autosport"),
        _story("https://ms/later", "2026-12-05T15:00:00Z", "Ferrari drivers on what the exit means for 2027", "motorsport"),
        _story("https://sky/resigns", "2026-12-07T10:02:00Z", "Vasseur resigns as Ferrari F1 team principal", "sky"),
    ]
    marked = {i["url"]: i["same_as"] for i in news.merge([], fresh, NOW) if "same_as" in i}
    assert marked == {"https://ms/resigns": "https://as/resigns", "https://ms/cadillac": "https://as/cadillac"}


def test_a_busy_source_does_not_push_a_quiet_one_out(monkeypatch):
    monkeypatch.setattr(news, "MAX_PER_SOURCE", 2)
    fresh = [_story(f"https://r/{n}", f"2026-12-07T1{n}:00:00Z", f"r{n}", "racingnews365") for n in range(5)]
    fresh.append(_story("https://b/old", "2026-11-20T10:00:00Z", "quiet", "bbc"))
    assert [i["title"] for i in news.merge([], fresh, NOW)] == ["r4", "r3", "quiet"]


def test_a_publisher_taken_off_the_list_leaves_the_page():
    previous = [_story("https://gone/a", "2026-12-07T10:00:00Z", source="gone"), _story("https://b", "2026-12-07T10:00:00Z")]
    assert [i["url"] for i in news.merge(previous, [], NOW)] == ["https://b"]


def test_a_summary_kept_from_before_is_dropped_for_a_source_without_excerpts():
    previous = [{**_story("https://as/a", "2026-12-07T10:00:00Z", source="autosport"), "summary": "Their words."}]
    assert news.merge(previous, [], NOW)[0]["summary"] == ""
    assert previous[0]["summary"] == "Their words."  # the earlier document is left as it was, to be compared with


def test_merge_keeps_recent_stories_once_and_drops_old_ones():
    previous = [_story("https://a?x=1", "2026-12-01T10:00:00Z", "old title"), _story("https://gone", "2026-10-01T10:00:00Z")]
    fresh = [_story("https://a?x=2", "2026-12-01T10:00:00Z", "new title"), _story("https://b", "2026-12-07T10:00:00Z")]
    assert [i["title"] for i in news.merge(previous, fresh, NOW)] == ["t", "new title"]


def test_a_silent_feed_keeps_the_earlier_stories_and_an_idle_run_writes_nothing(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)

    def fetch(url: str) -> bytes:
        if url not in BBC["feeds"]:
            raise OSError("down")
        return _feed(("A story", "https://www.bbc.co.uk/sport/formula1/articles/abc", DATE, "x"))

    earlier = _story("https://www.fia.com/news/z", "2026-12-05T10:00:00Z")
    doc, problems, answered = news.build({"items": [earlier]}, fetch=fetch, now=NOW)
    assert answered == 1 and len(problems) == sum(len(s["feeds"]) for s in news.SOURCES) - 1
    assert [i["title"] for i in doc["items"]] == ["A story", "t"]
    assert news.write(doc, {}) is True
    again, _, _ = news.build(news.read_previous(), fetch=fetch, now=NOW.replace(hour=15))
    assert news.write(again, news.read_previous()) is False


def test_the_data_manifest_leaves_the_news_alone(tmp_path):
    for rel in ("news/news.json", "hot/current.json"):
        path = tmp_path / rel
        path.parent.mkdir(parents=True)
        path.write_text(json.dumps({}), encoding="utf-8")
    assert list(store.build_manifest(tmp_path)["files"]) == ["hot/current.json"]
