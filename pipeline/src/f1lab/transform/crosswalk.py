"""Id mapping between sources.

f1db is the authority for rounds and ids. OpenF1 identifies weekends by `meeting_key`, so we match
each OpenF1 meeting to an f1db race by the date of its Race session (within one day). Pre-season
testing and cancelled events never match, which is exactly what we want.
"""

from __future__ import annotations

import re

import pandas as pd

# OpenF1 session_name -> our session type code.
SESSION_TYPES = {
    "Practice 1": "FP1",
    "Practice 2": "FP2",
    "Practice 3": "FP3",
    "Sprint Qualifying": "SQ",
    "Sprint Shootout": "SQ",
    "Sprint": "S",
    "Qualifying": "Q",
    "Race": "R",
}


def slugify(text: str) -> str:
    """Lower-case ascii slug, used in telemetry folder names (`23_abu-dhabi`)."""
    text = re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")
    return text


def build_sessions(year: int, races: pd.DataFrame, of1_sessions: pd.DataFrame) -> pd.DataFrame:
    """Return the `dim/sessions` rows for one season.

    `races` is f1db `dim/races` (all years); `of1_sessions` is OpenF1 `/sessions?year=...`.
    """
    yr_races = races[races["year"] == year].copy()
    yr_races["date_ts"] = pd.to_datetime(yr_races["date"])
    # OpenF1 publishes a season before f1db does: with no f1db calendar yet there is nothing to match.
    if of1_sessions.empty or yr_races.empty:
        return pd.DataFrame()

    s = of1_sessions.copy()
    s = s[~s["is_cancelled"].fillna(False)]
    s["type"] = s["session_name"].map(SESSION_TYPES)
    s = s[s["type"].notna()]
    s["start_ts"] = pd.to_datetime(s["date_start"], format="ISO8601", utc=True)

    # Meeting -> race through the date of the meeting's Race session.
    race_day = s[s["type"] == "R"].groupby("meeting_key")["start_ts"].min().dt.tz_localize(None).dt.normalize()
    mapping: dict[int, pd.Series] = {}
    for meeting_key, day in race_day.items():
        delta = (yr_races["date_ts"] - day).abs()
        best = delta.idxmin()
        if delta.loc[best] <= pd.Timedelta(days=1):
            mapping[meeting_key] = yr_races.loc[best]

    rows = []
    for _, r in s.iterrows():
        race = mapping.get(r["meeting_key"])
        if race is None:
            continue
        rows.append(
            {
                "session_id": f"{year}-{int(race['round']):02d}-{r['type']}",
                "year": year,
                "round": int(race["round"]),
                "session_type": r["type"],
                "session_name": r["session_name"],
                "start_utc": r["date_start"],
                "end_utc": r["date_end"],
                "race_id": int(race["race_id"]),
                "circuit_id": race["circuit_id"],
                "gp_name": race["gp_name"],
                "openf1_session_key": int(r["session_key"]),
                "openf1_meeting_key": int(r["meeting_key"]),
                "openf1_circuit_key": int(r["circuit_key"]),
            }
        )
    if not rows:
        return pd.DataFrame()
    out = pd.DataFrame(rows)
    # Two OpenF1 sessions can map to the same id only if the source is inconsistent; keep the first.
    return out.drop_duplicates("session_id").sort_values(["round", "start_utc"]).reset_index(drop=True)


# TracingInsights session type -> session name shown on the site.
_TRACING_NAMES = {"FP1": "Practice 1", "FP2": "Practice 2", "FP3": "Practice 3", "Q": "Qualifying", "R": "Race", "S": "Sprint"}


def build_sessions_tracing(year: int, races: pd.DataFrame, events: dict[int, dict], windows: dict[tuple[int, str], tuple[str | None, str | None]],
                           circuit_keys: dict[int, int | None]) -> pd.DataFrame:
    """Return the `dim/sessions` rows of a TracingInsights season (2018-2022).

    `events` is the committed folder contract, `windows[(round, type)]` the (start, end) of each session read from its
    session clock, `circuit_keys[round]` the MultiViewer circuit key. When a session has no clock the race date stands in:
    the session still counts as finished and sorts inside its weekend.
    """
    yr = races[races["year"] == year].set_index("round")
    rows = []
    for rnd, ev in sorted(events.items()):
        if rnd not in yr.index:
            continue
        race = yr.loc[rnd]
        fallback = f"{pd.Timestamp(race['date']).date()}T12:00:00+00:00"
        for stype in ev["sessions"]:
            start, end = windows.get((rnd, stype), (None, None))
            rows.append(
                {
                    "session_id": f"{year}-{rnd:02d}-{stype}", "year": year, "round": rnd, "session_type": stype,
                    "session_name": _TRACING_NAMES[stype], "start_utc": start or fallback, "end_utc": end or start or fallback,
                    "race_id": int(race["race_id"]), "circuit_id": race["circuit_id"], "gp_name": race["gp_name"],
                    "openf1_session_key": None, "openf1_meeting_key": None, "openf1_circuit_key": circuit_keys.get(rnd),
                    "source": "tracinginsights",
                }
            )
    return pd.DataFrame(rows)


def telemetry_path(row: pd.Series) -> str:
    """Relative Parquet path of a session's telemetry: telemetry/2026/23_abu-dhabi/R.parquet."""
    return f"telemetry/{row['year']}/{int(row['round']):02d}_{slugify(row['gp_name'])}/{row['session_type']}.parquet"
