"""FIA documents: listing parser, document classifier, round matching and penalty extraction."""

from __future__ import annotations

import pandas as pd
import pytest

from f1lab.sources import fia

LISTING = """
<html><body>
<select>
  <option value="/documents/championships/fia-formula-one-world-championship-14/season/season-2026-2072">2026</option>
  <option value="/documents/championships/fia-formula-one-world-championship-14/season/season-2025-2071">2025</option>
  <option value="/documents/championships/fia-formula-one-world-championship-14/season/season-2026-2072/event/abu-dhabi-grand-prix">Abu Dhabi Grand Prix</option>
</select>
<ul class="event-wrapper">
  <li>
    <div>FIA Formula One World Championship 2026 - Abu Dhabi Grand Prix</div>
    <ul>
      <li class="document-row">
        <a href="/sites/default/files/doc_64_decision.pdf">
          <div class="title">Doc 64 - Decision - Car 44 - Unsafe release</div>
          <div class="published">Published on 06.12.26 19:55 CET</div>
        </a>
      </li>
      <li class="document-row">
        <a href="/sites/default/files/doc_70_points.pdf">
          <div class="title">Doc 70 - Championship Points</div>
          <div class="published">Published on 06.12.26 21:10 CET</div>
        </a>
      </li>
      <li class="document-row"><span>no link here</span></li>
    </ul>
  </li>
  <li><div>Empty event</div><ul></ul></li>
</ul>
</body></html>
"""


def test_parse_published():
    assert fia.parse_published("Published on 06.12.26 19:55 CET") == "2026-12-06T19:55:00"
    assert fia.parse_published("no date here") is None
    assert fia.parse_published("Published on 32.13.26 10:00 CET") is None  # impossible date
    assert fia.parse_published("") is None


@pytest.mark.parametrize(
    ("title", "kind"),
    [
        ("Decision - Car 44 - Unsafe release", "decision"),
        ("Infringement - Car 1 - Track limits", "infringement"),
        ("Summons - Car 63 - Impeding", "summons"),
        ("Race Final Classification", "classification"),
        ("Championship Points", "classification"),
        ("Technical Delegate Report - tyre pressures", "technical"),
        ("Event Notes", "notes"),
        ("Something unexpected", "other"),
    ],
)
def test_classify(title, kind):
    assert fia.classify(title) == kind


def test_parse_listing():
    events = fia.parse_listing(LISTING)
    assert len(events) == 1  # the event without documents is dropped
    event = events[0]
    assert event["event"].endswith("Abu Dhabi Grand Prix")
    docs = event["docs"]
    assert len(docs) == 2  # the row without a link is ignored
    first = docs[0]
    assert first["number"] == "Doc 64"
    assert first["title"] == "Decision - Car 44 - Unsafe release"
    assert first["type"] == "decision"
    assert first["published"] == "2026-12-06T19:55:00"
    assert first["url"] == "https://www.fia.com/sites/default/files/doc_64_decision.pdf"
    assert first["penalty"] is None and first["outcome"] is None


def test_season_and_event_paths():
    seasons = fia.season_paths(LISTING)
    assert set(seasons) == {2025, 2026}
    assert seasons[2026].endswith("season-2026-2072")
    events = fia.event_paths(LISTING)
    assert events == [("Abu Dhabi Grand Prix", events[0][1])]
    assert "/event/abu-dhabi-grand-prix" in events[0][1]


def test_match_round_uses_the_race_weekend_window():
    races = pd.DataFrame({"round": [22, 23], "date": ["2026-11-29", "2026-12-06"]})
    weekend = [{"published": "2026-12-05T10:00:00"}, {"published": "2026-12-06T19:55:00"}, {"published": "2026-12-07T09:00:00"}]
    assert fia.match_round(weekend, races) == 23
    assert fia.match_round([{"published": "2026-10-01T10:00:00"}], races) is None  # far from every race: a test event
    assert fia.match_round([{"published": None}], races) is None


@pytest.mark.parametrize(
    ("decision", "kind", "value"),
    [
        ("The Stewards impose a 5 second time penalty on Car 44.", "time_penalty", "5 s"),
        ("The Stewards impose a 10 place grid penalty for the next race.", "grid_penalty", "10 places"),
        ("The driver is given a drive through penalty.", "drive_through", None),
        ("A 10 second stop and go penalty is imposed.", "stop_and_go", "10 s"),
        ("The team is fined with a fine of €5,000.", "fine", "€5,000"),
        ("The driver is disqualified from the results.", "disqualification", None),
        ("The Stewards issue a reprimand to the driver.", "reprimand", None),
    ],
)
def test_penalty_from_text_kinds(decision, kind, value):
    text = f"Facts\nThe incident happened on lap 3.\n\nDecision\n{decision}\n"
    penalty, outcome = fia.penalty_from_text(text)
    assert outcome == "penalty"
    assert penalty == {"kind": kind, "value": value}


def test_penalty_is_not_taken_from_the_reasons():
    """Regulation articles quoted in the reasons name penalties; only the Decision part counts."""
    text = (
        "Facts\nCar 44 left the track.\n"
        "Reasons\nArticle 54.3 says a drive through penalty or a 10 second time penalty may be imposed.\n\n"
        "Decision\nThe Stewards decided to take no further action.\n"
    )
    assert fia.penalty_from_text(text) == (None, "no_further_action")


def test_most_severe_penalty_wins():
    text = "Decision\nA 5 second time penalty was replaced by a disqualification.\n"
    penalty, _ = fia.penalty_from_text(text)
    assert penalty["kind"] == "disqualification"


def test_without_a_decision_heading_only_the_second_half_is_searched():
    text = ("Reasons: a drive through penalty could be considered. " * 2) + ("Outcome: the Stewards issue a reprimand. " * 5)
    penalty, outcome = fia.penalty_from_text(text)
    assert outcome == "penalty" and penalty["kind"] == "reprimand"


def test_inconclusive_text():
    assert fia.penalty_from_text("") == (None, None)
    assert fia.penalty_from_text("Decision\nThe car was weighed.\n") == (None, None)


def test_write_year_keeps_the_timestamp_when_nothing_changed(tmp_path, monkeypatch):
    """An idle scheduled run must produce a byte-identical file, so nothing is uploaded."""
    monkeypatch.setattr(fia, "DATA_DIR", tmp_path)
    events = [{"event": "Abu Dhabi Grand Prix", "round": 23, "docs": []}]
    first = {"year": 2026, "generated_at": "2026-12-06T10:00:00Z", "source": "s", "events": events}
    path = fia.write_year(first)
    before = path.read_bytes()
    fia.write_year({**first, "generated_at": "2026-12-06T13:00:00Z"})  # a later run, same events
    assert path.read_bytes() == before
    fia.write_year({**first, "generated_at": "2026-12-06T16:00:00Z", "events": events + [{"event": "x", "round": 1, "docs": []}]})
    assert b"2026-12-06T16:00:00Z" in path.read_bytes()
