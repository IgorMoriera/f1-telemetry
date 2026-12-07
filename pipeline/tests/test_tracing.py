"""TracingInsights (2018-2022) converter: laps tables, tyre names, session clock and aligned telemetry.

All inputs are tiny synthetic files in the same shape as the real ones (including the string "None" for nulls).
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
import pytest
import yaml

from f1lab.sources import tracing
from f1lab.transform import crosswalk
from f1lab.transform import tracing as tt

TEAMS = {"Red Bull Racing": "red-bull", "Ferrari": "ferrari"}


def _drivers() -> dict:
    return {
        "drivers": [
            {"driver": "VER", "team": "Red Bull Racing", "dn": "1", "fn": "Max", "ln": "Verstappen", "tc": "1e5bc6", "url": "http://x/v.png"},
            {"driver": "LEC", "team": "Ferrari", "dn": "16", "fn": "Charles", "ln": "Leclerc", "tc": "ed1c24", "url": "http://x/l.png"},
        ]
    }


def _laptimes() -> dict:
    """Two drivers, four laps each. VER leads. Lap 3 is under the safety car, VER pits on lap 2 (out lap = lap 3)."""
    n = 8
    return {
        "drv": ["VER"] * 4 + ["LEC"] * 4, "dNum": ["1"] * 4 + ["16"] * 4, "lap": [1, 2, 3, 4] * 2,
        "time": [95.0, 90.0, 120.0, 90.5, 96.0, 90.4, 121.0, 90.9],
        "s1": ["None", 30.0, 40.0, 30.1, "None", 30.2, 40.5, 30.3], "s2": [30.0, 30.0, 40.0, 30.2, 30.4, 30.1, 40.0, 30.3],
        "s3": [30.0, 30.0, 40.0, 30.2, 30.0, 30.1, 40.5, 30.3],
        "compound": ["ULTRASOFT", "ULTRASOFT", "SUPERSOFT", "SUPERSOFT", "ULTRASOFT", "ULTRASOFT", "ULTRASOFT", "ULTRASOFT"],
        "stint": [1, 1, 2, 2, 1, 1, 1, 1], "life": [1, 2, 8, 9, 1, 2, 3, 4], "pos": [1, 1, 1, 1, 2, 2, 2, 2],
        "status": ["1", "1", "4", "1", "1", "12", "4", "1"],
        "sesT": [95.0, 185.0, 305.0, 395.5, 96.4, 186.4, 307.0, 397.9],
        "pin": ["None", 150.0, "None", "None"] + ["None"] * 4, "pout": ["None", "None", 170.5, "None"] + ["None"] * 4,
        "vi1": [280.0] * n, "vi2": [290.0] * n, "vst": [300.0] * n,
        "lSD": [f"2018-04-08T10:0{i}:00.123456789" if i != 4 else "None" for i in range(8)],
        "del": [False, False, False, False, False, True, False, False],
        "iacc": [False, True, True, True, False, True, True, True], "team": ["Red Bull Racing"] * 4 + ["Ferrari"] * 4,
    }


def _bundle() -> dict:
    return {
        "drivers": _drivers(), "laps": _laptimes(),
        "info": {"t0_date": "2018-04-08T09:00:00.000000", "session_status": {"Time": [60.0, 3000.0], "Status": ["Started", "Finished"]}},
        "rcm": {"time": ["2018-04-08T10:01:00.000000000", "2018-04-08T10:02:00.000000000"], "cat": ["Flag", "Other"],
                "msg": ["YELLOW IN TRACK SECTOR 3", "NOTE"], "flag": ["YELLOW", "None"], "scope": ["Sector", "None"],
                "sector": [3, "None"], "dNum": ["16", "None"], "lap": [2, "None"], "status": ["None", "None"]},
        "weather": {"wT": [10.0, 70.0], "wAT": [20.0, 21.0], "wH": [50.0, 51.0], "wP": [1010.0, 1010.0], "wR": [False, True],
                    "wTT": [30.0, 31.0], "wWD": [100, 110], "wWS": [2.0, 3.0]},
    }


# ---- tyre names and status codes ---------------------------------------------------------------


def test_compound_map_ranks_the_three_2018_compounds():
    m = tt.compound_map(["HYPERSOFT", "ULTRASOFT", "SUPERSOFT", "None", None])
    assert m == {"HYPERSOFT": "SOFT", "ULTRASOFT": "MEDIUM", "SUPERSOFT": "HARD"}


def test_compound_map_leaves_relative_names_alone():
    assert tt.compound_map(["SOFT", "MEDIUM", "HARD", "INTERMEDIATE"]) == {n: n for n in ("SOFT", "MEDIUM", "HARD", "INTERMEDIATE")}


def test_compound_map_ignores_placeholders_and_laps_with_them_get_no_compound():
    assert tt.compound_map(["SOFT", "TEST_UNKNOWN", "UNKNOWN", "TEST", "None"]) == {"SOFT": "SOFT"}
    bundle = _bundle()
    bundle["laps"]["compound"][0] = "TEST_UNKNOWN"
    out = tt.session_tables("2018-05-R", "R", bundle, TEAMS, tt.compound_map(bundle["laps"]["compound"]))
    assert pd.isna(out["laps"].iloc[0]["compound"])


def test_compound_map_two_compounds_assumes_the_hardest_was_unused():
    assert tt.compound_map(["ULTRASOFT", "SUPERSOFT"]) == {"ULTRASOFT": "SOFT", "SUPERSOFT": "MEDIUM"}


def test_track_status_takes_the_worst_code():
    s = tt.track_status(pd.Series(["1", "12", "124", "126", "671", "5", "None"]))
    assert list(s) == ["green", "yellow", "sc", "vsc", "vsc", "red", "green"]


def test_session_window_reads_started_and_finished():
    start, end = tt.session_window(_bundle()["info"])
    assert start == "2018-04-08T09:01:00.000000+00:00"
    assert end == "2018-04-08T09:50:00.000000+00:00"
    assert tt.session_window({"t0_date": None}) == (None, None)


# ---- session tables ----------------------------------------------------------------------------


def test_session_tables_laps():
    cmap = tt.compound_map(_laptimes()["compound"])
    out = tt.session_tables("2018-05-R", "R", _bundle(), TEAMS, cmap)
    laps = out["laps"].set_index(["driver", "lap"])
    assert list(out) == ["drivers", "laps", "stints", "pit", "weather", "race_control"]
    assert laps.loc[("VER", 2), "lap_ms"] == 90_000
    assert laps.loc[("VER", 2), "team_id"] == "red-bull"
    assert laps.loc[("VER", 1), "s1_ms"] is pd.NA or pd.isna(laps.loc[("VER", 1), "s1_ms"])
    assert laps.loc[("VER", 1), "start_utc"] == "2018-04-08T10:00:00.123456+00:00"
    assert pd.isna(laps.loc[("LEC", 1), "start_utc"])  # lSD "None"
    # Lap 1 of a race, safety-car laps and in/out laps are not representative; the deleted lap stays valid but flagged.
    assert not laps.loc[("VER", 1), "is_valid"] and "lap1" in laps.loc[("VER", 1), "quality_flags"]
    assert laps.loc[("VER", 3), "track_status"] == "sc" and not laps.loc[("VER", 3), "is_valid"]
    assert laps.loc[("VER", 2), "is_pit_in"] and laps.loc[("VER", 3), "is_pit_out"]
    assert laps.loc[("LEC", 2), "track_status"] == "yellow" and laps.loc[("LEC", 2), "deleted_by_stewards"]
    assert "deleted" in laps.loc[("LEC", 2), "quality_flags"]
    assert "inaccurate" in laps.loc[("VER", 1), "quality_flags"]
    assert laps.loc[("VER", 2), "compound"] == "SOFT" and laps.loc[("VER", 3), "compound"] == "MEDIUM"  # two names: softest = SOFT
    assert laps.loc[("VER", 3), "tyre_age"] == 8


def test_session_tables_gap_ahead_comes_from_crossing_times():
    out = tt.session_tables("2018-05-R", "R", _bundle(), TEAMS, {})
    laps = out["laps"].set_index(["driver", "lap"])
    assert laps.loc[("LEC", 1), "gap_ahead_ms"] == 1400  # 96.4 - 95.0 s
    assert laps.loc[("LEC", 4), "gap_ahead_ms"] == 2400
    assert pd.isna(laps.loc[("VER", 2), "gap_ahead_ms"])  # the leader has nobody in front
    assert bool(laps.loc[("VER", 2), "is_clean_air"]) is True
    assert bool(laps.loc[("LEC", 1), "is_clean_air"]) is False
    assert bool(laps.loc[("LEC", 4), "is_clean_air"]) is True  # more than 2 s


def test_session_tables_qualifying_has_no_position_or_gap():
    out = tt.session_tables("2018-05-Q", "Q", _bundle(), TEAMS, {})
    assert out["laps"]["position"].isna().all() and out["laps"]["gap_ahead_ms"].isna().all()


def test_session_tables_stints_pit_weather_race_control_and_drivers():
    out = tt.session_tables("2018-05-R", "R", _bundle(), TEAMS, {})
    stints = out["stints"].set_index(["driver", "stint"])
    assert stints.loc[("VER", 2), "lap_start"] == 3 and stints.loc[("VER", 2), "lap_end"] == 4
    assert stints.loc[("VER", 2), "tyre_age_start"] == 7
    assert stints.loc[("LEC", 1), "lap_end"] == 4
    pit = out["pit"].iloc[0]
    assert (pit["driver"], pit["lap"], pit["lane_ms"]) == ("VER", 2, 20_500)  # in at 150 s, out at 170.5 s
    assert pit["date_utc"] == "2018-04-08T09:02:30.000000+00:00"
    wx = out["weather"]
    assert list(wx["rainfall"]) == [False, True] and wx["date_utc"].iloc[1] == "2018-04-08T09:01:10.000000+00:00"
    rc = out["race_control"]
    assert rc["driver"].iloc[0] == "LEC" and pd.isna(rc["driver"].iloc[1])
    assert rc["flag"].iloc[0] == "YELLOW" and pd.isna(rc["flag"].iloc[1]) and rc["sector"].iloc[0] == 3
    d = out["drivers"].set_index("driver")
    assert d.loc["VER", "full_name"] == "Max Verstappen" and d.loc["VER", "team_colour"] == "1E5BC6"
    assert d.loc["LEC", "team_id"] == "ferrari"


def test_session_tables_without_laps_is_empty():
    assert tt.session_tables("2018-05-R", "R", {"drivers": _drivers(), "laps": None}, TEAMS) == {}


def test_session_tables_matches_the_schema_columns():
    """Every column the laps table needs exists under the same name as in the OpenF1 tables."""
    from f1lab import schemas

    out = tt.session_tables("2018-05-R", "R", _bundle(), TEAMS, {})
    assert set(out["laps"].columns) == {f.name for f in schemas.schema("sessions/laps")}
    for name in ("stints", "pit", "weather", "race_control", "drivers"):
        assert set(out[name].columns) <= {f.name for f in schemas.schema(f"sessions/{name}")}


# ---- telemetry -------------------------------------------------------------------------------


def _lap_file(seconds: float = 90.0, hz: float = 8.0, speed: float = 200.0, gap: tuple[float, float] | None = None) -> pd.DataFrame:
    """A lap like a `<lap>_tel.json`: time axis from 0, ~8 Hz, constant speed on a circular path."""
    t = np.arange(0, seconds, 1 / hz)
    if gap:
        t = t[(t < gap[0]) | (t > gap[1])]
    ang = t / seconds * 2 * np.pi
    return pd.DataFrame(
        {"time": t, "speed": speed, "rpm": 11_000.0, "throttle": 100.0, "brake": 0, "gear": 7, "drs": 0,
         "x": 1000 * np.cos(ang), "y": 1000 * np.sin(ang), "z": 0.0}
    )


def _session_laps() -> pd.DataFrame:
    rows = []
    for driver in ("VER", "LEC", "HAM", "BOT"):
        for lap in (2, 3):
            rows.append({"driver": driver, "lap": lap, "lap_ms": 90_000 + lap * 10, "is_pit_out": False, "is_pit_in": False,
                         "start_utc": "2018-04-08T10:00:00+00:00", "is_valid": True, "track_status": "green"})
    return pd.DataFrame(rows)


def test_build_session_telemetry_aligns_every_selected_lap():
    laps = _session_laps()
    out = tt.build_session_telemetry(laps, "R", lambda d, lap: _lap_file(seconds=90.0 + lap / 100), log=lambda *_: None)
    assert out is not None
    df, ref = out
    assert ref == pytest.approx(200 / 3.6 * 90.0, rel=0.01)
    assert set(df["driver"]) == {"VER", "LEC", "HAM", "BOT"} and df.groupby("driver")["lap"].nunique().eq(2).all()
    assert df["d_m"].max() < ref and df["speed_kph"].between(199, 201).all()
    last = df.groupby(["driver", "lap"])["t_ms"].max()
    assert last.between(89_000, 90_100).all()  # stretched to the official lap time
    assert df["x"].notna().all()


def test_build_session_telemetry_reports_laps_without_files():
    seen = []
    out = tt.build_session_telemetry(_session_laps(), "R", lambda d, lap: None if d == "BOT" else _lap_file(), log=seen.append)
    assert out is not None and "BOT" not in set(out[0]["driver"])
    assert any("8 selected laps" in m or "2 of 8" in m for m in seen)


def test_build_session_telemetry_none_when_nothing_is_usable():
    assert tt.build_session_telemetry(_session_laps(), "R", lambda d, lap: None, log=lambda *_: None) is None
    assert tt.build_session_telemetry(_session_laps(), "R", lambda d, lap: _lap_file(seconds=3.0), log=lambda *_: None) is None


def test_build_session_telemetry_survives_a_gap_in_the_samples():
    """Real 2022 files lose about a second of samples now and then: the lap is still aligned (interpolated)."""
    out = tt.build_session_telemetry(_session_laps(), "R", lambda d, lap: _lap_file(gap=(40.0, 41.2)), log=lambda *_: None)
    assert out is not None and len(out[0]) > 0


def test_lap_to_car_data_needs_time_and_speed():
    assert tt.lap_to_car_data(pd.DataFrame({"speed": [1, 2]})) is None
    assert tt.lap_to_car_data(None) is None
    cd = tt.lap_to_car_data(_lap_file().assign(throttle=130.0, brake=100))
    assert cd["throttle"].max() == 100 and set(cd["brake"].unique()) == {1}


def test_make_fetcher_tells_failed_downloads_from_missing_files(monkeypatch):
    def fake(year, folder, session, driver, lap):
        if lap == 2:
            raise RuntimeError("network down")
        return None if lap == 3 else _lap_file()

    monkeypatch.setattr(tracing, "lap_table", fake)
    fetch = tracing.make_fetcher(2022, "X Grand Prix", "Race", [("VER", 1), ("VER", 2), ("VER", 3)])
    assert fetch.errors == 1  # lap 2 failed; lap 3 simply does not exist
    assert fetch("VER", 1) is not None and fetch("VER", 2) is None and fetch("VER", 3) is None


# ---- contract + sessions -----------------------------------------------------------------------


def test_contract_lists_every_race_with_a_race_session():
    path = Path(tracing.__file__).resolve().parents[4] / "data_contracts" / "tracing_events.yaml"
    contract = yaml.safe_load(path.read_text(encoding="utf-8"))
    assert set(contract) == set(tracing.YEARS)
    for year, rounds in contract.items():
        assert rounds, year
        for rnd, ev in rounds.items():
            assert isinstance(rnd, int) and ev["folder"].endswith("Grand Prix")
            assert "R" in ev["sessions"] and set(ev["sessions"]) <= {"FP1", "FP2", "FP3", "Q", "R", "S"}
    # 2021 and 2022 had three sprints each.
    for year in (2021, 2022):
        assert sum("S" in ev["sessions"] for ev in contract[year].values()) == 3


def test_url_encodes_every_path_part():
    assert tracing.url(2021, "São Paulo Grand Prix", "Practice 1", "drivers.json") == (
        "https://raw.githubusercontent.com/TracingInsights/2021/main/S%C3%A3o%20Paulo%20Grand%20Prix/Practice%201/drivers.json"
    )


def test_build_sessions_tracing_rows():
    races = pd.DataFrame({"year": [2022], "round": [22], "race_id": [1100], "circuit_id": ["yas-marina"], "gp_name": ["Abu Dhabi Grand Prix"],
                          "date": ["2022-11-20"]})
    events = {22: {"folder": "Abu Dhabi Grand Prix", "sessions": {"Q": "Qualifying", "R": "Race"}}}
    windows = {(22, "R"): ("2022-11-20T13:03:11+00:00", "2022-11-20T14:30:00+00:00")}
    out = crosswalk.build_sessions_tracing(2022, races, events, windows, {22: 70})
    assert list(out["session_id"]) == ["2022-22-Q", "2022-22-R"]
    race = out.set_index("session_id").loc["2022-22-R"]
    assert race["source"] == "tracinginsights" and race["openf1_circuit_key"] == 70 and race["end_utc"].startswith("2022-11-20T14:30")
    # A session without a clock falls back to the race date, so it still counts as finished.
    assert out.set_index("session_id").loc["2022-22-Q", "start_utc"].startswith("2022-11-20")
