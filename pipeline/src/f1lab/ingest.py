"""Ingestion orchestration: OpenF1 sessions and telemetry -> Parquet tables.

State is derived from the tables themselves (no separate state file), which keeps runs idempotent
and resumable: a session that already has rows in `sessions/laps/{year}` is skipped unless forced.
"""

from __future__ import annotations

import time
from datetime import UTC, datetime, timedelta

import numpy as np
import pandas as pd

from . import schemas
from .sources import f1db, openf1
from .store import read_table, write_table
from .transform import crosswalk
from .transform import laps as laps_t
from .transform import telemetry as tel

# Tables derived from a session bundle, in the order we write them.
SESSION_TABLES = ["laps", "stints", "pit", "weather", "race_control", "overtakes", "results", "drivers"]
# Sort order per table: the browser filters by session first, then driver.
_SORT = {
    "laps": ["session_id", "driver", "lap"], "stints": ["session_id", "driver", "stint"],
    "pit": ["session_id", "driver", "lap"], "weather": ["session_id", "date_utc"],
    "race_control": ["session_id", "date_utc"], "overtakes": ["session_id", "date_utc"],
    "results": ["session_id", "position"], "drivers": ["session_id", "driver_number"],
}


def upsert(rel_path: str, new: pd.DataFrame, schema_name: str, sort_by: list[str], keys: list[str] | None = None,
           row_group_size: int = 200_000) -> None:
    """Replace the rows of the sessions present in `new` and write the table back."""
    keys = keys or ["session_id"]
    old = read_table(rel_path)
    if not old.empty:
        drop = old.set_index(keys).index.isin(new.set_index(keys).index.unique())
        old = old[~drop]
    merged = pd.concat([old, new], ignore_index=True) if not old.empty else new
    write_table(merged, rel_path, schema=schemas.schema(schema_name), sort_by=sort_by, row_group_size=row_group_size)


def refresh_dim_sessions(years: list[int]) -> pd.DataFrame:
    """Rebuild `dim/sessions` rows for `years` from OpenF1 + the f1db calendar and save the table."""
    races = read_table("dim/races.parquet")
    if races.empty:
        raise SystemExit("dim/races.parquet missing: run `f1lab base` first")
    old = read_table("dim/sessions.parquet")
    frames = []
    for y in years:
        s = crosswalk.build_sessions(y, races, openf1.sessions(y))
        if not s.empty:
            frames.append(s)
    if not frames:
        return old
    new = pd.concat(frames, ignore_index=True)
    if not old.empty:
        keep = old[~old["year"].isin(years)]
        # Keep telemetry flags of rows we are rebuilding.
        flags = old.set_index("session_id")[["ref_length_m", "has_telemetry"]]
        new = new.join(flags, on="session_id")
        new = pd.concat([keep, new], ignore_index=True)
    for col, default in (("ref_length_m", np.nan), ("has_telemetry", False)):
        if col not in new:
            new[col] = default
    new["has_telemetry"] = new["has_telemetry"].fillna(False).astype(bool)
    new["telemetry_path"] = [crosswalk.telemetry_path(r) for _, r in new.iterrows()]
    write_table(new, "dim/sessions.parquet", schema=schemas.schema("dim/sessions"), sort_by=["year", "round", "start_utc"])
    return new


def _finished(row: pd.Series, grace_min: int = 45) -> bool:
    """A session is ingestible once it ended more than `grace_min` minutes ago."""
    end = pd.to_datetime(row["end_utc"], format="ISO8601", utc=True)
    return end < datetime.now(UTC) - timedelta(minutes=grace_min)


def ingest_sessions(years: list[int], rounds: list[int] | None = None, force: bool = False,
                    max_sessions: int | None = None, log=print) -> int:
    """Download and transform every finished session of `years` that is not in the tables yet."""
    dim = refresh_dim_sessions(years)
    team_map = f1db.team_name_map()
    done = 0
    for year in years:
        existing = read_table(f"sessions/laps/{year}.parquet")
        have = set(existing["session_id"]) if not existing.empty else set()
        todo = dim[(dim["year"] == year)]
        if rounds:
            todo = todo[todo["round"].isin(rounds)]
        buffers: dict[str, list[pd.DataFrame]] = {t: [] for t in SESSION_TABLES}

        def flush(year: int = year, buffers: dict[str, list[pd.DataFrame]] = buffers) -> None:
            """Write the buffered sessions to disk so a crash or a timeout never loses finished work."""
            for name in SESSION_TABLES:
                if buffers[name]:
                    upsert(f"sessions/{name}/{year}.parquet", pd.concat(buffers[name], ignore_index=True),
                           f"sessions/{name}", _SORT[name])
                    buffers[name].clear()

        try:
            for _, s in todo.iterrows():
                if s["session_id"] in have and not force:
                    continue
                if not _finished(s):
                    continue
                if max_sessions is not None and done >= max_sessions:
                    break
                t_start = time.time()
                try:
                    bundle = openf1.session_bundle(int(s["openf1_session_key"]), with_intervals=s["session_type"] in ("R", "S"))
                    tables = laps_t.build_laps(s["session_id"], s["session_type"], bundle, team_map)
                except Exception as exc:  # one broken session must not stop the run: it is retried next time
                    log(f"  {s['session_id']}: FAILED ({type(exc).__name__}: {exc}), will be retried by the next run")
                    continue
                if "laps" not in tables or tables["laps"].empty:
                    log(f"  {s['session_id']}: no laps, skipped")
                    continue
                for name, df in tables.items():
                    buffers[name].append(df)
                done += 1
                log(f"  {s['session_id']} {s['gp_name']:<28s} {len(tables['laps']):>5d} laps  {time.time() - t_start:4.1f}s")
                if len(buffers["laps"]) >= 4:
                    flush()
        finally:
            flush()
    return done


def ingest_telemetry(years: list[int], rounds: list[int] | None = None, types: list[str] | None = None,
                     force: bool = False, max_sessions: int | None = None, log=print) -> int:
    """Build distance-aligned telemetry files for the requested sessions."""
    types = types or ["Q", "R", "SQ", "S"]
    dim = read_table("dim/sessions.parquet")
    n = 0
    for year in years:
        laps_year = read_table(f"sessions/laps/{year}.parquet")
        if laps_year.empty:
            continue
        todo = dim[(dim["year"] == year) & dim["session_type"].isin(types)]
        if rounds:
            todo = todo[todo["round"].isin(rounds)]
        for _, s in todo.iterrows():
            if bool(s["has_telemetry"]) and not force:
                continue
            laps = laps_year[laps_year["session_id"] == s["session_id"]]
            if laps.empty:
                continue
            if max_sessions is not None and n >= max_sessions:
                return n
            t0 = time.time()
            try:
                result = build_session_telemetry(s, laps, log=log)
            except Exception as exc:  # keep going: the session is retried by the next run
                log(f"  {s['session_id']}: FAILED ({type(exc).__name__}: {exc}), will be retried by the next run")
                continue
            if result is None:
                log(f"  {s['session_id']}: not enough telemetry, skipped")
                continue
            df, ref_len = result
            path = crosswalk.telemetry_path(s)
            entry = write_table(df, path, schema=schemas.schema("telemetry"), sort_by=["driver", "lap", "d_m"], row_group_size=12_000)
            dim.loc[dim["session_id"] == s["session_id"], ["ref_length_m", "has_telemetry"]] = [ref_len, True]
            write_table(dim, "dim/sessions.parquet", schema=schemas.schema("dim/sessions"), sort_by=["year", "round", "start_utc"])
            n += 1
            log(f"  {s['session_id']} {len(df):>8,d} rows {entry['bytes'] / 1e6:5.2f} MB  ref {ref_len:6.0f} m  {time.time() - t0:5.0f}s")
    return n


def build_session_telemetry(session: pd.Series, laps: pd.DataFrame, log=print) -> tuple[pd.DataFrame, float] | None:
    """Download car_data/location for the selected laps of a session and align them on distance."""
    chosen = tel.select_laps(laps, session["session_type"])
    if chosen.empty:
        return None
    chosen = chosen.assign(t0=openf1.parse_ts(chosen["start_utc"]))
    chosen["t1"] = chosen["t0"] + pd.to_timedelta(chosen["lap_ms"].astype("float"), unit="ms")
    skey = int(session["openf1_session_key"])

    raw: list[tuple[str, int, float, np.ndarray, np.ndarray, pd.DataFrame, pd.DataFrame | None, pd.Timestamp]] = []
    for driver, grp in chosen.groupby("driver"):
        number = int(grp["driver_number"].iloc[0])
        start = (grp["t0"].min() - pd.Timedelta(seconds=2)).strftime("%Y-%m-%dT%H:%M:%S")
        end = (grp["t1"].max() + pd.Timedelta(seconds=2)).strftime("%Y-%m-%dT%H:%M:%S")
        cd = tel.clean_car_data(openf1.car_data(skey, number, start, end))
        if cd.empty:
            continue
        loc = tel.clean_location(openf1.location(skey, number, start, end))
        for r in grp.itertuples(index=False):
            res = tel.lap_distance(cd, r.t0, r.t1)
            if res is None:
                continue
            t, d, seg = res
            lseg = loc[(loc["ts"] >= r.t0 - pd.Timedelta(seconds=1)) & (loc["ts"] <= r.t1 + pd.Timedelta(seconds=1))] if not loc.empty else None
            raw.append((driver, int(r.lap), r.lap_ms / 1000.0, t, d, seg, lseg, r.t0))
    if not raw:
        return None

    # Reference length: median integrated distance of laps whose time is within 3% of the best.
    best = min(x[2] for x in raw)
    ref = tel.reference_length([x[4][-1] for x in raw if x[2] <= 1.03 * best] or [x[4][-1] for x in raw])
    if ref is None:
        return None
    frames = []
    for driver, lap, lap_s, t, d, seg, lseg, t0 in raw:
        # Reject laps whose integrated length is wildly different (dropouts in the data).
        if abs(d[-1] - ref) / ref > 0.06:
            continue
        al = tel.align_lap(t, d, seg, lseg, t0, ref, lap_s)
        if al is None:
            continue
        al.insert(0, "lap", np.int16(lap))
        al.insert(0, "driver", driver)
        frames.append(al)
    if not frames:
        return None
    return pd.concat(frames, ignore_index=True), ref
