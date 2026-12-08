"""Race calendar of the current and the next season, for the home page (`hot/calendar.json`).

OpenF1 publishes a season's weekends and session start times months before f1db lists the races, so the calendar
comes from OpenF1 and is completed with what the history tables know about each circuit. The site chooses which season
to show from the visitor's clock: the switch to a new year needs no pipeline run and no rebuild.
"""

from __future__ import annotations

import json
from collections import Counter
from collections.abc import Callable
from datetime import UTC, datetime

import pandas as pd

from . import config
from .sources import openf1
from .store import read_table, write_json
from .transform.crosswalk import SESSION_TYPES, slugify

REL_PATH = "hot/calendar.json"

Fetch = Callable[[int], pd.DataFrame]


def _utc(value: object) -> str:
    return pd.Timestamp(value).tz_convert("UTC").strftime("%Y-%m-%dT%H:%M:%SZ")


def _offset_minutes(text: object) -> int | None:
    """'04:00:00' -> 240, '-05:00:00' -> -300."""
    if not isinstance(text, str) or ":" not in text:
        return None
    sign = -1 if text.startswith("-") else 1
    hours, minutes = text.lstrip("+-").split(":")[:2]
    return sign * (int(hours) * 60 + int(minutes))


def _circuit_keys() -> dict[int, str]:
    """OpenF1 circuit key -> f1db circuit id, learnt from the sessions already ingested (the latest use wins)."""
    s = read_table("dim/sessions.parquet")
    if s.empty:
        return {}
    s = s.dropna(subset=["openf1_circuit_key", "circuit_id"]).sort_values("start_utc")
    return {int(k): c for k, c in zip(s["openf1_circuit_key"], s["circuit_id"], strict=True)}


def _match_by_name(meeting: dict, circuits: pd.DataFrame) -> str | None:
    """Fallback for a venue with no ingested session yet: match the place or circuit name."""
    wanted = {slugify(str(meeting.get(k) or "")) for k in ("circuit_short_name", "location")} - {""}
    for circuit_id, row in circuits.iterrows():
        if wanted & {circuit_id, slugify(str(row.get("name") or "")), slugify(str(row.get("place") or ""))}:
            return circuit_id
    return None


def _last_winners() -> dict[str, dict]:
    """The most recent Grand Prix winner at each circuit."""
    results = read_table("history/results.parquet")
    races = read_table("dim/races.parquet")
    drivers = read_table("dim/drivers.parquet")
    if results.empty or races.empty or drivers.empty:
        return {}
    drivers = drivers.set_index("driver_id")
    won = results[(results["session"] == "R") & (results["position"] == 1)]
    won = won.merge(races[["race_id", "circuit_id", "date"]], on="race_id").sort_values("date", kind="stable")
    return {
        r.circuit_id: {"year": int(r.year), "driver_id": r.driver_id, "name": drivers.loc[r.driver_id, "name"],
                       "code": drivers.loc[r.driver_id, "code"], "team_id": r.team_id}
        for r in won.drop_duplicates("circuit_id", keep="last").itertuples()
    }


def _times_confirmed(events: list[dict]) -> bool:
    """False while the session times are placeholders.

    Before Formula 1 publishes the timetable, OpenF1 fills every weekend with the same local start times. A real season
    has day, twilight and night races, so one where (nearly) all of them start at the same local time has no timetable
    yet: the site then shows the days without the hours.
    """
    starts = []
    for event in events:
        race = next((s for s in event["sessions"] if s["code"] == "R"), None)
        if event["cancelled"] or race is None or event["utc_offset_min"] is None:
            continue
        local = pd.Timestamp(race["start"]) + pd.Timedelta(minutes=event["utc_offset_min"])
        starts.append((local.hour, local.minute))
    return len(starts) < 5 or max(Counter(starts).values()) < 0.9 * len(starts)


def build_season(year: int, meetings: pd.DataFrame, sessions: pd.DataFrame, previous: set[str], earlier: set[str]) -> dict:
    """Turn the OpenF1 meetings and sessions of one season into the document the site reads.

    `previous` holds the circuits on the calendar of the season before, `earlier` every circuit raced before this season.
    """
    keys = _circuit_keys()
    circuits = read_table("dim/circuits.parquet")
    circuits = circuits.set_index("circuit_id") if not circuits.empty else circuits
    winners = _last_winners()
    events: list[dict] = []
    testing: list[dict] = []
    round_no = 0

    for meeting in meetings.sort_values("date_start").to_dict("records"):
        own = sessions[sessions["meeting_key"] == meeting["meeting_key"]] if not sessions.empty else sessions
        own = own.sort_values("date_start").to_dict("records") if not own.empty else []
        circuit_id = keys.get(meeting.get("circuit_key")) or _match_by_name(meeting, circuits)
        known = circuit_id is not None and circuit_id in circuits.index
        country = circuits.loc[circuit_id, "country_iso2"] if known else None
        circuit = circuits.loc[circuit_id, "name"] if known else meeting.get("circuit_short_name")
        start = _utc(own[0]["date_start"] if own else meeting["date_start"])
        end = _utc(own[-1]["date_end"] if own else meeting["date_end"])

        if "testing" in str(meeting.get("meeting_name", "")).lower():
            testing.append({"name": meeting["meeting_name"], "circuit": circuit, "country": country, "start": start, "end": end})
            continue

        cancelled = bool(meeting.get("is_cancelled") is True or (own and all(s.get("is_cancelled") is True for s in own)))
        if not cancelled:
            round_no += 1
        events.append({
            "round": None if cancelled else round_no,
            "name": meeting["meeting_name"],
            "circuit_id": circuit_id,
            "circuit": circuit,
            "place": meeting.get("location"),
            "country": country,
            "utc_offset_min": _offset_minutes(meeting.get("gmt_offset")),
            "start": start,
            "end": end,
            "sprint": any(s["session_name"] == "Sprint" for s in own),
            "cancelled": cancelled,
            "new": bool(circuit_id and earlier and circuit_id not in earlier),
            # Back after at least one season away (a cancelled race still counts as having been on the calendar).
            "returns": bool(circuit_id and circuit_id in earlier and circuit_id not in previous),
            "sessions": [
                {"code": SESSION_TYPES.get(s["session_name"], s["session_name"]), "name": s["session_name"],
                 "start": _utc(s["date_start"]), "end": _utc(s["date_end"])}
                for s in own
            ],
            "last_winner": winners.get(circuit_id),
        })
    return {"season": year, "times_confirmed": _times_confirmed(events), "events": events, "testing": testing}


def _previous_document() -> dict:
    path = config.DATA_DIR / REL_PATH
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except ValueError:
        return {}


def build(now: datetime | None = None, meetings: Fetch = openf1.meetings, sessions: Fetch = openf1.sessions) -> dict:
    """The calendars of this year and the next. A season OpenF1 does not (or no longer) answer for is kept as it was."""
    now = now or datetime.now(UTC)
    old = {s["season"]: s for s in _previous_document().get("seasons", [])}
    races = read_table("dim/races.parquet")
    seasons: list[dict] = []
    for year in (now.year, now.year + 1):
        found = meetings(year)
        if found.empty:
            if year in old:
                seasons.append(old[year])
            continue
        previous = set() if races.empty else set(races.loc[races["year"] == year - 1, "circuit_id"])
        earlier = set() if races.empty else set(races.loc[races["year"] < year, "circuit_id"])
        listed = {e["circuit_id"] for s in seasons if s["season"] == year - 1 for e in s["events"] if e["circuit_id"]}
        seasons.append(build_season(year, found, sessions(year), previous | listed, earlier | listed))
    return {"source": "OpenF1", "generated_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "seasons": seasons}


def write(doc: dict) -> bool:
    """Save the document. Nothing is written when there is no season at all, or when only the timestamp would change."""
    if not doc["seasons"]:
        return False
    old = _previous_document()
    if old.get("seasons") == json.loads(json.dumps(doc["seasons"])):
        return False
    write_json(doc, REL_PATH)
    return True
