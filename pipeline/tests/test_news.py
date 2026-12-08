"""Headlines: only Formula 1, only an extract, only the publisher's own address."""

import json
from datetime import UTC, datetime

from f1lab import config, news, store

NOW = datetime(2026, 12, 8, 12, 0, tzinfo=UTC)
FIA, BBC = news.SOURCES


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


def _story(url: str, published: str, title: str = "t") -> dict:
    return {"source": "bbc", "title": title, "summary": "", "url": url, "published": published, "topics": []}


def test_merge_keeps_recent_stories_once_and_drops_old_ones():
    previous = [_story("https://a?x=1", "2026-12-01T10:00:00Z", "old title"), _story("https://gone", "2026-10-01T10:00:00Z")]
    fresh = [_story("https://a?x=2", "2026-12-01T10:00:00Z", "new title"), _story("https://b", "2026-12-07T10:00:00Z")]
    assert [i["title"] for i in news.merge(previous, fresh, NOW)] == ["t", "new title"]


def test_a_silent_feed_keeps_the_earlier_stories_and_an_idle_run_writes_nothing(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)

    def fetch(url: str) -> bytes:
        if "fia.com" in url:
            raise OSError("down")
        return _feed(("A story", "https://www.bbc.co.uk/sport/formula1/articles/abc", DATE, "x"))

    earlier = _story("https://www.fia.com/news/z", "2026-12-05T10:00:00Z")
    doc, problems, answered = news.build({"items": [earlier]}, fetch=fetch, now=NOW)
    assert answered == 1 and len(problems) == 2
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
