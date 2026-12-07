"""Turn TracingInsights session files into the canonical session tables and aligned telemetry.

TracingInsights publishes FastF1-processed data (one JSON per lap), which is how the seasons before OpenF1
(2018-2022) enter the dataset. The output has exactly the layout of `transform.laps` / `transform.telemetry`,
so the website cannot tell the two sources apart.

Differences from OpenF1 that this module absorbs:

* missing values are the *string* "None" inside JSON lists,
* lap start times (`lSD`) are naive UTC strings with nanoseconds,
* the track status of a lap is a string of every status code seen during the lap ("124"),
* 2018-2019 used the names HYPERSOFT / ULTRASOFT / SUPERSOFT, which we map to SOFT / MEDIUM / HARD per event,
* the gap to the car ahead is not published: it is derived from the crossing times of consecutive positions.
"""

from __future__ import annotations

from collections.abc import Iterable

import numpy as np
import pandas as pd

from . import telemetry as tel

# Softest to hardest. Only used when an event raced on tyre names that are not SOFT / MEDIUM / HARD.
_SOFTNESS = ["HYPERSOFT", "ULTRASOFT", "SUPERSOFT", "SOFT", "MEDIUM", "HARD", "SUPERHARD"]
_RELATIVE = {"SOFT", "MEDIUM", "HARD", "INTERMEDIATE", "WET"}
# Placeholders FastF1 uses for sets it could not identify (test tyres, missing data): not a compound, so they become null.
_NOT_A_COMPOUND = {"NONE", "NAN", "", "UNKNOWN", "TEST", "TEST_UNKNOWN"}
# Worst status wins, same ranking as `transform.laps`.
_SEVERITY = {"green": 0, "yellow": 1, "vsc": 2, "sc": 3, "red": 4}
_T0 = pd.Timestamp("2000-01-01T00:00:00Z")  # arbitrary origin: the aligner only uses time differences


def _num(values) -> pd.Series:
    """List/Series with "None" strings -> float Series (NaN where missing)."""
    return pd.to_numeric(pd.Series(values, dtype="object"), errors="coerce")


def _col(d: dict, key: str, n: int) -> pd.Series:
    """Column `key` of a TracingInsights table, or all-missing when the file does not have it."""
    return _num(d[key]) if key in d else pd.Series([np.nan] * n, dtype="float64")


def _ms(seconds: pd.Series) -> pd.Series:
    return (pd.to_numeric(seconds, errors="coerce") * 1000).round().astype("Int32")


def _iso(naive: pd.Series) -> pd.Series:
    """'2022-11-20T13:03:11.207000000' -> '2022-11-20T13:03:11.207000+00:00' (the OpenF1 style, null stays null)."""
    s = naive.astype("object").where(naive.astype(str).ne("None"))
    return s.str.slice(0, 26) + "+00:00"


def compound_map(names: Iterable[object]) -> dict[str, str]:
    """Map the tyre names seen in one event to SOFT / MEDIUM / HARD.

    From 2019 the names already are relative. In 2018 Pirelli used absolute names (HYPERSOFT, ULTRASOFT, ...):
    each event offers three dry compounds, which broadcasters showed as soft / medium / hard.
    """
    seen = {str(n).upper() for n in names if n is not None} - _NOT_A_COMPOUND
    out = {n: n for n in seen}
    dry = [n for n in _SOFTNESS if n in seen]
    if not seen - _RELATIVE or not dry:
        return out
    if len(dry) == 3:
        out.update(dict(zip(dry, ["SOFT", "MEDIUM", "HARD"], strict=True)))
    elif len(dry) == 2:  # the unused compound is almost always the hardest of the three
        out.update(dict(zip(dry, ["SOFT", "MEDIUM"], strict=True)))
    return out


def track_status(codes: pd.Series) -> pd.Series:
    """Worst track status among the codes seen during the lap (1 clear, 2 yellow, 4 SC, 5 red, 6/7 VSC)."""
    s = codes.astype(str)
    return pd.Series(
        np.select(
            [s.str.contains("5"), s.str.contains("4"), s.str.contains("6|7"), s.str.contains("2")],
            ["red", "sc", "vsc", "yellow"], default="green",
        ),
        index=codes.index,
    )


def _event_clock(info: dict | None) -> pd.Timestamp | None:
    """UTC instant that session-relative seconds of this session count from."""
    if not info or not info.get("t0_date"):
        return None
    return pd.Timestamp(info["t0_date"]).tz_localize("UTC")


def session_window(info: dict | None) -> tuple[str | None, str | None]:
    """(start, end) of the session as ISO UTC strings, from the Started / Finished marks of the session status."""
    t0 = _event_clock(info)
    if t0 is None:
        return None, None
    status = (info or {}).get("session_status") or {}
    times, names = status.get("Time") or [], status.get("Status") or []

    def at(name: str) -> str | None:
        for t, n in zip(times, names, strict=False):
            if n == name:
                return (t0 + pd.to_timedelta(float(t), unit="s")).isoformat(timespec="microseconds")
        return None

    return at("Started"), at("Finished") or at("Finalised")


def _gap_ahead(laps: pd.DataFrame) -> pd.Series:
    """Gap (ms) to the car one position ahead, from the crossing times of the same lap number (race / sprint)."""
    valid = laps.dropna(subset=["position", "_end_s"])
    # Two cars can share a position on a lap (red flags, classification quirks): keep one so the join stays one-to-one.
    ahead = (
        valid[["lap", "position", "_end_s"]].assign(position=valid["position"] + 1).rename(columns={"_end_s": "_ahead_s"})
        .drop_duplicates(["lap", "position"])
    )
    merged = laps[["lap", "position", "_end_s"]].reset_index(drop=True).merge(ahead, on=["lap", "position"], how="left")
    gap = (merged["_end_s"] - merged["_ahead_s"]).to_numpy() * 1000
    # A lapped car "ahead" in the order would give a gap of minutes: that is not a gap to the car in front.
    gap = pd.Series(gap, index=laps.index)
    return gap.where((gap > 0) & (gap < 120_000))


def session_tables(session_id: str, session_type: str, bundle: dict, team_map: dict[str, str],
                   compounds: dict[str, str] | None = None) -> dict[str, pd.DataFrame]:
    """Build laps, stints, pit, weather, race_control and drivers tables of one session."""
    drivers = (bundle.get("drivers") or {}).get("drivers") or []
    raw = bundle.get("laps") or {}
    if not drivers or not raw.get("lap"):
        return {}
    compounds = compounds or {}
    is_race = session_type in ("R", "S")
    clock = _event_clock(bundle.get("info"))
    n = len(raw["lap"])
    code_of = {str(d["dn"]): d["driver"] for d in drivers}

    drv_table = pd.DataFrame(
        {
            "session_id": session_id, "driver": [d["driver"] for d in drivers],
            "driver_number": pd.array([int(d["dn"]) for d in drivers], dtype="int16"),
            "full_name": [f"{d.get('fn', '')} {d.get('ln', '')}".strip() for d in drivers],
            "team_name": [d["team"] for d in drivers], "team_id": [team_map.get(d["team"]) for d in drivers],
            "team_colour": [str(d.get("tc", "")).upper() or None for d in drivers],
            "headshot_url": [d.get("url") for d in drivers], "country_code": None,
        }
    )
    out: dict[str, pd.DataFrame] = {"drivers": drv_table}

    laps = pd.DataFrame(
        {
            "driver": raw["drv"], "driver_number": _num(raw["dNum"]), "lap": _num(raw["lap"]), "lap_s": _num(raw["time"]),
            "s1": _num(raw["s1"]), "s2": _num(raw["s2"]), "s3": _num(raw["s3"]),
            "i1": _col(raw, "vi1", n), "i2": _col(raw, "vi2", n), "st": _col(raw, "vst", n),
            "start": pd.Series(raw["lSD"], dtype="object"), "pin": _num(raw["pin"]), "pout": _num(raw["pout"]),
            "stint": _num(raw["stint"]), "compound": pd.Series(raw["compound"], dtype="object"), "life": _num(raw["life"]),
            "codes": pd.Series(raw["status"], dtype="object"), "position": _num(raw["pos"]), "_end_s": _num(raw["sesT"]),
            "deleted": pd.Series(raw["del"], dtype="object").astype(str).str.lower().eq("true"),
            "accurate": pd.Series(raw["iacc"], dtype="object").astype(str).str.lower().ne("false"),
        }
    )
    laps["team_id"] = [team_map.get(t) for t in raw["team"]]
    laps["lap_ms"] = _ms(laps["lap_s"])
    laps["is_pit_in"] = laps["pin"].notna()
    laps["is_pit_out"] = laps["pout"].notna()
    laps["compound"] = laps["compound"].map(
        lambda c: None if c is None or str(c).upper() in _NOT_A_COMPOUND else compounds.get(str(c).upper(), str(c).upper())
    )
    laps["track_status"] = track_status(laps["codes"])

    if is_race:
        laps["gap"] = _gap_ahead(laps)
    else:
        laps["position"] = np.nan
        laps["gap"] = np.nan
    leader = laps["position"] == 1
    laps.loc[leader, "gap"] = np.nan
    clean = (laps["gap"] > 2000).astype("boolean").mask(laps["gap"].isna(), pd.NA).mask(leader.fillna(False), True)

    timed = laps["lap_ms"].notna() & ~laps["is_pit_out"] & ~laps["is_pit_in"]
    fastest = laps.loc[timed, "lap_ms"].astype("float").min()
    slow = (laps["lap_ms"].astype("float") > 1.07 * fastest).fillna(False) if not np.isnan(fastest) else pd.Series(False, index=laps.index)
    lap1 = (laps["lap"] == 1) & is_race
    flags = pd.DataFrame(
        {
            "pit_out": laps["is_pit_out"], "pit_in": laps["is_pit_in"], "lap1": lap1, "sc": laps["track_status"] == "sc",
            "vsc": laps["track_status"] == "vsc", "red": laps["track_status"] == "red", "yellow": laps["track_status"] == "yellow",
            "slow": slow, "deleted": laps["deleted"], "inaccurate": laps["lap_ms"].notna() & ~laps["accurate"],
        }
    )
    quality = flags.apply(lambda r: ",".join(k for k, v in r.items() if v), axis=1)
    valid = timed & ~lap1 & laps["track_status"].isin(["green", "yellow"]) & ~slow

    out["laps"] = pd.DataFrame(
        {
            "session_id": session_id, "driver": laps["driver"], "driver_number": laps["driver_number"].astype("int16"),
            "team_id": laps["team_id"], "lap": laps["lap"].astype("int16"), "lap_ms": laps["lap_ms"],
            "s1_ms": _ms(laps["s1"]), "s2_ms": _ms(laps["s2"]), "s3_ms": _ms(laps["s3"]),
            "i1_kph": laps["i1"].round().astype("Int16"), "i2_kph": laps["i2"].round().astype("Int16"),
            "st_kph": laps["st"].round().astype("Int16"), "start_utc": _iso(laps["start"]),
            "is_pit_out": laps["is_pit_out"], "is_pit_in": laps["is_pit_in"], "stint": laps["stint"].astype("Int8"),
            "compound": laps["compound"], "tyre_age": laps["life"].astype("Int16"), "track_status": laps["track_status"],
            "position": laps["position"].astype("Int8"), "gap_ahead_ms": laps["gap"].round().astype("Int32"),
            "is_clean_air": clean, "is_valid": valid, "deleted_by_stewards": laps["deleted"], "quality_flags": quality,
        }
    )

    # ---- stints: first and last lap of each (driver, stint) ---------------------------------------
    st = laps.dropna(subset=["stint"]).sort_values(["driver", "lap"])
    if not st.empty:
        g = st.groupby(["driver", "stint"], sort=True)
        out["stints"] = pd.DataFrame(
            {
                "session_id": session_id, "driver": [k[0] for k in g.groups], "stint": [int(k[1]) for k in g.groups],
                "lap_start": g["lap"].min().astype(int).to_numpy(), "lap_end": g["lap"].max().astype(int).to_numpy(),
                "compound": g["compound"].first().to_numpy(),
                "tyre_age_start": (g["life"].first() - 1).clip(lower=0).astype("Int16").to_numpy(),
            }
        )

    # ---- pit stops: in-lap time of pit entry to the next lap's pit exit -------------------------------
    pits = laps[laps["pin"].notna()].sort_values(["driver", "lap"])
    if not pits.empty and clock is not None:
        nxt = laps[["driver", "lap", "pout"]].assign(lap=laps["lap"] - 1).rename(columns={"pout": "_exit"})
        pits = pits.merge(nxt, on=["driver", "lap"], how="left")
        out["pit"] = pd.DataFrame(
            {
                "session_id": session_id, "driver": pits["driver"], "lap": pits["lap"].astype("int16"),
                "lane_ms": _ms(pits["_exit"] - pits["pin"]), "stop_ms": pd.array([pd.NA] * len(pits), dtype="Int32"),
                "date_utc": [(clock + pd.to_timedelta(float(s), unit="s")).isoformat(timespec="microseconds") for s in pits["pin"]],
            }
        )

    wx = bundle.get("weather") or {}
    if wx.get("wT") and clock is not None:
        w = len(wx["wT"])
        out["weather"] = pd.DataFrame(
            {
                "session_id": session_id,
                "date_utc": [(clock + pd.to_timedelta(float(s), unit="s")).isoformat(timespec="microseconds") for s in wx["wT"]],
                "air_temp_c": _col(wx, "wAT", w).astype("float32"), "track_temp_c": _col(wx, "wTT", w).astype("float32"),
                "humidity_pct": _col(wx, "wH", w).astype("float32"), "pressure_mbar": _col(wx, "wP", w).astype("float32"),
                "wind_speed_ms": _col(wx, "wWS", w).astype("float32"), "wind_dir_deg": _col(wx, "wWD", w).round().astype("Int16"),
                "rainfall": pd.Series(wx.get("wR", [False] * w), dtype="object").astype(str).str.lower().eq("true"),
            }
        )

    rc = bundle.get("rcm") or {}
    if rc.get("time"):
        m = len(rc["time"])

        def none(key: str) -> pd.Series:
            """Column `key` with the "None" strings turned into real nulls."""
            col = pd.Series(rc.get(key, [None] * m), dtype="object")
            return col.where(col.astype(str).ne("None"))

        out["race_control"] = pd.DataFrame(
            {
                "session_id": session_id, "date_utc": _iso(pd.Series(rc["time"], dtype="object")), "lap": _col(rc, "lap", m).astype("Int16"),
                "driver": none("dNum").map(lambda v: code_of.get(str(v).split(".")[0]) if v is not None and v == v else None),
                "category": none("cat"), "flag": none("flag"), "scope": none("scope"),
                "sector": _col(rc, "sector", m).astype("Int8"), "message": none("msg"),
            }
        )
    return {k: v for k, v in out.items() if not v.empty}


# ---- telemetry --------------------------------------------------------------------------------


def lap_to_car_data(frame: pd.DataFrame) -> pd.DataFrame | None:
    """One `<lap>_tel.json` table -> the columns that `transform.telemetry` expects (time axis in `ts`)."""
    if frame is None or "time" not in frame or "speed" not in frame:
        return None
    cd = pd.DataFrame(
        {
            "ts": _T0 + pd.to_timedelta(_num(frame["time"]), unit="s"), "speed": _num(frame["speed"]),
            "rpm": _col(frame, "rpm", len(frame)), "throttle": _col(frame, "throttle", len(frame)).clip(0, 100),
            "brake": (_col(frame, "brake", len(frame)).fillna(0) > 0).astype("int8"),
            "n_gear": _col(frame, "gear", len(frame)), "drs": _col(frame, "drs", len(frame)),
            "x": _col(frame, "x", len(frame)), "y": _col(frame, "y", len(frame)), "z": _col(frame, "z", len(frame)),
        }
    )
    cd = cd.dropna(subset=["ts"]).sort_values("ts").drop_duplicates("ts")
    return cd if len(cd) else None


def build_session_telemetry(laps: pd.DataFrame, session_type: str, fetch, log=print) -> tuple[pd.DataFrame, float] | None:
    """Aligned telemetry of one session from TracingInsights files.

    `laps` is the session's rows of `sessions/laps`; `fetch(driver, lap)` returns the table of one lap or None.
    Returns (rows in the `telemetry` schema, reference length in metres), or None when too little data exists.
    """
    chosen = tel.select_laps(laps, session_type)
    if chosen.empty:
        return None
    raw: list[tuple[str, int, float, np.ndarray, np.ndarray, pd.DataFrame]] = []
    missing = 0
    for r in chosen.itertuples(index=False):
        cd = lap_to_car_data(fetch(r.driver, int(r.lap)))
        if cd is None:
            missing += 1
            continue
        res = tel.lap_distance(cd, _T0, cd["ts"].max())
        if res is None:
            continue
        t, d, seg = res
        raw.append((r.driver, int(r.lap), r.lap_ms / 1000.0, t, d, seg))
    if missing:
        log(f"    {missing} of {len(chosen)} selected laps have no telemetry file")
    if not raw:
        return None

    best = min(x[2] for x in raw)
    ref = tel.reference_length([x[4][-1] for x in raw if x[2] <= 1.03 * best] or [x[4][-1] for x in raw])
    if ref is None:
        return None
    frames = []
    for driver, lap, lap_s, t, d, seg in raw:
        if abs(d[-1] - ref) / ref > 0.06:  # wildly different integrated length: data dropout
            continue
        al = tel.align_lap(t, d, seg, seg[["ts", "x", "y", "z"]], _T0, ref, lap_s)
        if al is None:
            continue
        al.insert(0, "lap", np.int16(lap))
        al.insert(0, "driver", driver)
        frames.append(al)
    if not frames:
        return None
    return pd.concat(frames, ignore_index=True), ref


__all__ = ["compound_map", "track_status", "session_window", "session_tables", "lap_to_car_data", "build_session_telemetry"]
