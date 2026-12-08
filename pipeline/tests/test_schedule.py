"""The calendar document: rounds, sprints, cancelled events, testing, and what happens when OpenF1 is silent."""

from __future__ import annotations

import json
from datetime import UTC, datetime

import pandas as pd

from f1lab import schedule
from f1lab.store import write_table
from f1lab.transform import crosswalk

NOW = datetime(2026, 12, 8, tzinfo=UTC)


def _meeting(key: int, name: str, circuit_key: int, start: str, **extra) -> dict:
    return {"meeting_key": key, "meeting_name": name, "circuit_key": circuit_key, "circuit_short_name": name.split()[0],
            "location": name.split()[0], "gmt_offset": "04:00:00", "date_start": f"{start}T08:00:00+00:00",
            "date_end": f"{start}T18:00:00+00:00", "is_cancelled": False, **extra}


def _session(meeting: int, name: str, start: str, cancelled: bool = False) -> dict:
    return {"meeting_key": meeting, "session_name": name, "date_start": f"{start}+00:00", "date_end": f"{start}+00:00",
            "is_cancelled": cancelled}


MEETINGS = pd.DataFrame([
    _meeting(1, "Pre-Season Testing", 63, "2027-02-24"),
    _meeting(3, "Portimao Grand Prix", 147, "2027-04-02"),
    _meeting(2, "Sakhir Grand Prix", 63, "2027-03-12"),
    _meeting(4, "Nowhere Grand Prix", 999, "2027-05-01", is_cancelled=True),
])
SESSIONS = pd.DataFrame([
    _session(2, "Sprint", "2027-03-13T08:00:00"),
    _session(2, "Race", "2027-03-14T11:00:00"),
    _session(3, "Race", "2027-04-04T14:00:00"),
    _session(4, "Race", "2027-05-03T14:00:00", cancelled=True),
])


def _tables() -> None:
    write_table(pd.DataFrame({"circuit_id": ["bahrain", "portimao"], "name": ["Bahrain", "Portimão"], "place": ["Sakhir", "Portimão"],
                              "country_iso2": ["bh", "pt"]}), "dim/circuits.parquet")
    write_table(pd.DataFrame({"race_id": [1, 2], "year": [2021, 2026], "circuit_id": ["portimao", "bahrain"],
                              "date": ["2021-05-02", "2026-04-12"]}), "dim/races.parquet")
    write_table(pd.DataFrame({"openf1_circuit_key": [63], "circuit_id": ["bahrain"], "start_utc": ["2026-04-10"]}), "dim/sessions.parquet")
    write_table(pd.DataFrame({"race_id": [1], "year": [2021], "session": ["R"], "position": [1], "driver_id": ["lewis-hamilton"],
                              "team_id": ["mercedes"]}), "history/results.parquet")
    write_table(pd.DataFrame({"driver_id": ["lewis-hamilton"], "name": ["Lewis Hamilton"], "code": ["HAM"]}), "dim/drivers.parquet")


def _build(meetings=MEETINGS, sessions=SESSIONS) -> dict:
    return schedule.build(NOW, lambda y: meetings if y == 2027 else pd.DataFrame(), lambda y: sessions)


def test_calendar_of_next_season(data_dir):
    _tables()
    [season] = _build()["seasons"]
    assert season["season"] == 2027
    assert [t["name"] for t in season["testing"]] == ["Pre-Season Testing"]
    sakhir, portimao, nowhere = season["events"]
    assert (sakhir["round"], portimao["round"], nowhere["round"]) == (1, 2, None)
    assert sakhir["sprint"] and not portimao["sprint"]
    assert (sakhir["circuit_id"], sakhir["country"], sakhir["utc_offset_min"]) == ("bahrain", "bh", 240)
    assert sakhir["start"] == "2027-03-13T08:00:00Z"
    # Portimão has no ingested session: it is found by name, it returns, and its last winner is known.
    assert (portimao["circuit_id"], portimao["returns"], portimao["new"]) == ("portimao", True, False)
    assert portimao["last_winner"]["code"] == "HAM"
    assert (sakhir["returns"], sakhir["new"]) == (False, False)
    assert nowhere["cancelled"] and nowhere["circuit_id"] is None and nowhere["last_winner"] is None


def test_an_unanswered_season_is_kept_and_an_idle_run_writes_nothing(data_dir):
    _tables()
    first = _build()
    assert schedule.write(first)
    assert not schedule.write(_build())
    silent = _build(meetings=pd.DataFrame())
    assert silent["seasons"] == json.loads(json.dumps(first["seasons"]))


def test_nothing_is_written_before_anything_is_published(data_dir):
    doc = _build(meetings=pd.DataFrame())
    assert doc["seasons"] == [] and not schedule.write(doc)
    assert not (data_dir / "hot" / "calendar.json").exists()


def test_identical_race_times_are_placeholders():
    def event(hour: int) -> dict:
        return {"cancelled": False, "utc_offset_min": 120, "sessions": [{"code": "R", "start": f"2027-06-06T{hour:02d}:00:00Z"}]}

    assert not schedule._times_confirmed([event(13)] * 8)
    assert schedule._times_confirmed([event(13)] * 5 + [event(18)] * 3)
    assert schedule._times_confirmed([event(13)] * 2)  # too few races to tell


def test_season_without_f1db_calendar_has_no_sessions():
    """In January OpenF1 already lists the new season while f1db does not: that must be empty, not a crash."""
    races = pd.DataFrame({"year": [2026], "round": [1], "date": ["2026-03-08"], "race_id": [1], "circuit_id": ["a"], "gp_name": ["A"]})
    of1 = pd.DataFrame({"meeting_key": [1], "session_name": ["Race"], "date_start": ["2027-03-14T15:00:00+00:00"], "is_cancelled": [False]})
    assert crosswalk.build_sessions(2027, races, of1).empty
