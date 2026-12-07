"""Turn one OpenF1 session bundle into the canonical session tables.

Every rule here exists because of a defect observed in the real data (see docs/PROJECT_DESIGN.md §6.2):
mixed timestamp formats, approximate lap start times, missing intervals, brake values of 104, ...
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from ..sources.openf1 import parse_ts

# Status severity, from calm to severe. A lap gets the worst status that touched it.
_SEVERITY = {"green": 0, "yellow": 1, "vsc": 2, "sc": 3, "red": 4}


def _ms(seconds: pd.Series) -> pd.Series:
    """Seconds (float) -> nullable int32 milliseconds."""
    return (pd.to_numeric(seconds, errors="coerce") * 1000).round().astype("Int32")


def driver_table(session_id: str, drivers: pd.DataFrame, team_map: dict[str, str]) -> pd.DataFrame:
    """sessions/drivers rows: number -> code, team and colour for this session."""
    if drivers.empty:
        return pd.DataFrame()
    d = drivers.drop_duplicates("driver_number")
    return pd.DataFrame(
        {
            "session_id": session_id,
            "driver": d["name_acronym"],
            "driver_number": d["driver_number"].astype("int16"),
            "full_name": d["full_name"],
            "team_name": d["team_name"],
            "team_id": d["team_name"].map(team_map),
            "team_colour": d["team_colour"].str.upper(),
            "headshot_url": d.get("headshot_url"),
            "country_code": d.get("country_code"),
        }
    )


def track_status_windows(race_control: pd.DataFrame) -> pd.DataFrame:
    """Build [start, end, status] windows (sc / vsc / red) from Race Control messages.

    Yellow flags are handled separately because they are local (sector) events.
    """
    if race_control.empty:
        return pd.DataFrame(columns=["start", "end", "status"])
    rc = race_control.copy()
    rc["ts"] = parse_ts(rc["date"])
    rc = rc.sort_values("ts")
    msg = rc["message"].fillna("").str.upper()
    flag = rc["flag"].fillna("").str.upper()
    windows: list[tuple[pd.Timestamp, pd.Timestamp, str]] = []
    open_state: dict[str, pd.Timestamp] = {}
    end_of_data = rc["ts"].max()

    def close(kind: str, ts: pd.Timestamp) -> None:
        if kind in open_state:
            windows.append((open_state.pop(kind), ts, kind))

    for ts, m, f, scope in zip(rc["ts"], msg, flag, rc["scope"].fillna(""), strict=False):
        if "VIRTUAL SAFETY CAR DEPLOYED" in m:
            open_state.setdefault("vsc", ts)
        elif "VIRTUAL SAFETY CAR ENDING" in m:
            close("vsc", ts)
        elif "SAFETY CAR DEPLOYED" in m and "VIRTUAL" not in m:
            open_state.setdefault("sc", ts)
        elif "SAFETY CAR IN THIS LAP" in m:
            # The SC picks up the pack one more lap; treat the window as closed at the message time.
            close("sc", ts)
        elif f == "RED" and scope in ("Track", ""):
            open_state.setdefault("red", ts)
        elif f in ("GREEN", "CLEAR") and scope in ("Track", "") and "red" in open_state:
            close("red", ts)
    for kind, start in list(open_state.items()):
        windows.append((start, end_of_data, kind))
    return pd.DataFrame(windows, columns=["start", "end", "status"])


def build_laps(
    session_id: str,
    session_type: str,
    bundle: dict[str, pd.DataFrame],
    team_map: dict[str, str],
) -> dict[str, pd.DataFrame]:
    """Produce laps, stints, pit, weather, race_control, overtakes, results and drivers tables."""
    drivers = bundle["drivers"]
    out: dict[str, pd.DataFrame] = {"drivers": driver_table(session_id, drivers, team_map)}
    if out["drivers"].empty:
        return out
    num2code = dict(zip(drivers["driver_number"], drivers["name_acronym"], strict=False))
    num2team = dict(zip(drivers["driver_number"], drivers["team_name"].map(team_map), strict=False))
    is_race = session_type in ("R", "S")

    laps = bundle["laps"].copy()
    if laps.empty:
        return out
    laps["driver"] = laps["driver_number"].map(num2code)
    laps["t0"] = parse_ts(laps["date_start"])
    laps["lap_ms"] = _ms(laps["lap_duration"])
    laps["t1"] = laps["t0"] + pd.to_timedelta(laps["lap_ms"].astype("float"), unit="ms")

    # ---- pit in/out -------------------------------------------------------------------------
    pit = bundle["pit"]
    pit_in = set(zip(pit["driver_number"], pit["lap_number"], strict=False)) if not pit.empty else set()
    laps["is_pit_in"] = [(n, lap) in pit_in for n, lap in zip(laps["driver_number"], laps["lap_number"], strict=False)]
    laps["is_pit_out"] = laps["is_pit_out_lap"].fillna(False).astype(bool)

    # ---- stints: compound + tyre age per lap ------------------------------------------------
    stints = bundle["stints"]
    laps["stint"] = pd.array([pd.NA] * len(laps), dtype="Int8")
    laps["compound"] = None
    laps["tyre_age"] = pd.array([pd.NA] * len(laps), dtype="Int16")
    if not stints.empty:
        for st in stints.itertuples(index=False):
            m = (laps["driver_number"] == st.driver_number) & laps["lap_number"].between(st.lap_start, st.lap_end)
            laps.loc[m, "stint"] = st.stint_number
            laps.loc[m, "compound"] = st.compound
            age0 = 0 if pd.isna(st.tyre_age_at_start) else st.tyre_age_at_start
            laps.loc[m, "tyre_age"] = (laps.loc[m, "lap_number"] - st.lap_start + age0).astype("int64")

    # ---- track status from race control ----------------------------------------------------
    windows = track_status_windows(bundle["race_control"])
    status = np.zeros(len(laps), dtype=int)
    t0 = laps["t0"].values
    t1 = laps["t1"].values
    for w in windows.itertuples(index=False):
        overl = (t0 < np.datetime64(w.end.tz_localize(None))) & (t1 > np.datetime64(w.start.tz_localize(None)))
        status = np.where(overl, np.maximum(status, _SEVERITY[w.status]), status)
    rc = bundle["race_control"]
    if not rc.empty:
        yel = rc[rc["flag"].fillna("").str.contains("YELLOW") & rc["scope"].isin(["Sector", "Track"])]
        for ts in parse_ts(yel["date"]).dropna():
            overl = (t0 <= np.datetime64(ts.tz_localize(None))) & (t1 >= np.datetime64(ts.tz_localize(None)))
            status = np.where(overl, np.maximum(status, _SEVERITY["yellow"]), status)
    inv = {v: k for k, v in _SEVERITY.items()}
    laps["track_status"] = [inv[s] for s in status]

    # ---- position + gap ahead at the end of the lap (race and sprint only) ------------------
    laps["position"] = pd.array([pd.NA] * len(laps), dtype="Int8")
    laps["gap_ahead_ms"] = pd.array([pd.NA] * len(laps), dtype="Int32")
    if is_race:
        pos = bundle["position"]
        if not pos.empty:
            pos = pos.assign(ts=parse_ts(pos["date"])).sort_values("ts")
            # `position` only records changes, so the last known value stays valid indefinitely.
            laps = _asof_by_driver(laps, pos, "ts", "position", "position", dtype="Int8", tolerance_s=None)
        itv = bundle.get("intervals", pd.DataFrame())
        if not itv.empty:
            itv = itv.assign(ts=parse_ts(itv["date"]), gap=pd.to_numeric(itv["interval"], errors="coerce") * 1000)
            itv = itv.dropna(subset=["gap"]).sort_values("ts")
            laps = _asof_by_driver(laps, itv, "ts", "gap", "gap_ahead_ms", dtype="Int32", tolerance_s=120)
    # The leader has no car ahead: OpenF1 reports 0 for it, which is not a real gap.
    leader = laps["position"] == 1
    laps.loc[leader, "gap_ahead_ms"] = pd.NA
    clean = (laps["gap_ahead_ms"] > 2000).astype("boolean")
    clean = clean.mask(laps["gap_ahead_ms"].isna(), pd.NA).mask(leader.fillna(False), True)
    laps["is_clean_air"] = clean

    # ---- validity and quality flags --------------------------------------------------------
    base = laps.loc[laps["lap_ms"].notna() & ~laps["is_pit_out"] & ~laps["is_pit_in"], "lap_ms"].astype("float")
    fastest = base.min() if len(base) else np.nan
    slow = laps["lap_ms"].astype("float") > 1.07 * fastest if not np.isnan(fastest) else pd.Series(False, index=laps.index)
    lap1 = (laps["lap_number"] == 1) & is_race
    flags = pd.DataFrame(
        {
            "pit_out": laps["is_pit_out"], "pit_in": laps["is_pit_in"], "lap1": lap1,
            "sc": laps["track_status"] == "sc", "vsc": laps["track_status"] == "vsc",
            "red": laps["track_status"] == "red", "yellow": laps["track_status"] == "yellow", "slow": slow.fillna(False),
        }
    )
    laps["quality_flags"] = flags.apply(lambda r: ",".join(k for k, v in r.items() if v), axis=1)
    laps["is_valid"] = (
        laps["lap_ms"].notna() & ~laps["is_pit_out"] & ~laps["is_pit_in"] & ~lap1
        & laps["track_status"].isin(["green", "yellow"]) & ~slow.fillna(False)
    )

    laps_out = pd.DataFrame(
        {
            "session_id": session_id, "driver": laps["driver"], "driver_number": laps["driver_number"].astype("int16"),
            "team_id": laps["driver_number"].map(num2team), "lap": laps["lap_number"].astype("int16"),
            "lap_ms": laps["lap_ms"], "s1_ms": _ms(laps["duration_sector_1"]), "s2_ms": _ms(laps["duration_sector_2"]),
            "s3_ms": _ms(laps["duration_sector_3"]),
            "i1_kph": pd.to_numeric(laps["i1_speed"], errors="coerce").round().astype("Int16"),
            "i2_kph": pd.to_numeric(laps["i2_speed"], errors="coerce").round().astype("Int16"),
            "st_kph": pd.to_numeric(laps["st_speed"], errors="coerce").round().astype("Int16"),
            "start_utc": laps["date_start"], "is_pit_out": laps["is_pit_out"], "is_pit_in": laps["is_pit_in"],
            "stint": laps["stint"], "compound": laps["compound"], "tyre_age": laps["tyre_age"],
            "track_status": laps["track_status"], "position": laps["position"], "gap_ahead_ms": laps["gap_ahead_ms"],
            "is_clean_air": laps["is_clean_air"], "is_valid": laps["is_valid"], "deleted_by_stewards": False,
            "quality_flags": laps["quality_flags"],
        }
    )
    out["laps"] = laps_out

    # ---- light tables ----------------------------------------------------------------------
    if not stints.empty:
        out["stints"] = pd.DataFrame(
            {
                "session_id": session_id, "driver": stints["driver_number"].map(num2code),
                "stint": stints["stint_number"], "lap_start": stints["lap_start"], "lap_end": stints["lap_end"],
                "compound": stints["compound"], "tyre_age_start": stints["tyre_age_at_start"],
            }
        )
    if not pit.empty:
        out["pit"] = pd.DataFrame(
            {
                "session_id": session_id, "driver": pit["driver_number"].map(num2code), "lap": pit["lap_number"],
                "lane_ms": _ms(pit["lane_duration"]) if "lane_duration" in pit else _ms(pit["pit_duration"]),
                "stop_ms": _ms(pit["stop_duration"]) if "stop_duration" in pit else pd.array([pd.NA] * len(pit), dtype="Int32"),
                "date_utc": pit["date"],
            }
        )
    wx = bundle["weather"]
    if not wx.empty:
        out["weather"] = pd.DataFrame(
            {
                "session_id": session_id, "date_utc": wx["date"], "air_temp_c": wx["air_temperature"],
                "track_temp_c": wx["track_temperature"], "humidity_pct": wx["humidity"], "pressure_mbar": wx["pressure"],
                "wind_speed_ms": wx["wind_speed"], "wind_dir_deg": wx["wind_direction"],
                "rainfall": wx["rainfall"].fillna(0).astype(float) > 0,
            }
        )
    if not rc.empty:
        out["race_control"] = pd.DataFrame(
            {
                "session_id": session_id, "date_utc": rc["date"], "lap": rc["lap_number"],
                "driver": rc["driver_number"].map(num2code), "category": rc["category"], "flag": rc["flag"],
                "scope": rc["scope"], "sector": rc["sector"], "message": rc["message"],
            }
        )
    ov = bundle["overtakes"]
    if not ov.empty:
        out["overtakes"] = pd.DataFrame(
            {
                "session_id": session_id, "date_utc": ov["date"], "overtaking": ov["overtaking_driver_number"].map(num2code),
                "overtaken": ov["overtaken_driver_number"].map(num2code), "position": ov["position"],
            }
        )
    res = bundle["session_result"]
    if not res.empty:
        out["results"] = _results_table(session_id, res, num2code, num2team, session_type)
    return out


def _results_table(session_id: str, res: pd.DataFrame, num2code: dict, num2team: dict, session_type: str) -> pd.DataFrame:
    """session_result -> results. In qualifying `duration` is a list [Q1, Q2, Q3] of seconds."""
    r = res.copy()
    # Practice sessions have no points / dnf columns: add them as empty so the schema stays stable.
    for col, default in (("points", np.nan), ("dnf", False), ("dns", False), ("dsq", False), ("number_of_laps", np.nan),
                         ("duration", np.nan), ("gap_to_leader", np.nan)):
        if col not in r:
            r[col] = default
    q = [[None, None, None] for _ in range(len(r))]
    dur: list[float | None] = [None] * len(r)
    gap: list[float | None] = [None] * len(r)
    for i, (d, g) in enumerate(zip(r["duration"], r["gap_to_leader"], strict=False)):
        if isinstance(d, list):
            q[i] = (d + [None, None, None])[:3]
            dur[i] = next((x for x in reversed(d) if x), None)
        else:
            dur[i] = d
        gap[i] = g if isinstance(g, (int, float)) else (g[-1] if isinstance(g, list) and g else None)
    return pd.DataFrame(
        {
            "session_id": session_id, "position": pd.to_numeric(r["position"], errors="coerce").astype("Int8"),
            "driver": r["driver_number"].map(num2code), "team_id": r["driver_number"].map(num2team),
            "laps": pd.to_numeric(r["number_of_laps"], errors="coerce").astype("Int16"),
            "points": pd.to_numeric(r["points"], errors="coerce").astype("float32"),
            "dnf": r["dnf"].fillna(False).astype(bool), "dns": r["dns"].fillna(False).astype(bool),
            "dsq": r["dsq"].fillna(False).astype(bool),
            "duration_ms": _ms(pd.Series(dur)), "gap_ms": _ms(pd.Series(gap)),
            "q1_ms": _ms(pd.Series([x[0] for x in q])), "q2_ms": _ms(pd.Series([x[1] for x in q])),
            "q3_ms": _ms(pd.Series([x[2] for x in q])),
        }
    )


def _asof_by_driver(laps: pd.DataFrame, events: pd.DataFrame, ts_col: str, value_col: str, out_col: str, dtype: str,
                    tolerance_s: float | None) -> pd.DataFrame:
    """For each lap, take the latest event of the same driver at or before the lap end time."""
    laps = laps.copy()
    laps["_idx"] = np.arange(len(laps))
    left = laps.dropna(subset=["t1"]).sort_values("t1")
    # Rename the event columns so they cannot collide with columns already present in `laps`.
    right = (
        events[["driver_number", ts_col, value_col]]
        .rename(columns={ts_col: "_ev_ts", value_col: "_ev_val"})
        .dropna()
        .sort_values("_ev_ts")
    )
    merged = pd.merge_asof(left, right, left_on="t1", right_on="_ev_ts", by="driver_number", direction="backward",
                           tolerance=None if tolerance_s is None else pd.Timedelta(seconds=tolerance_s))
    values = merged.set_index("_idx")["_ev_val"]
    laps[out_col] = pd.array(values.reindex(laps["_idx"]).round().to_numpy(), dtype=dtype)
    return laps.drop(columns="_idx")
