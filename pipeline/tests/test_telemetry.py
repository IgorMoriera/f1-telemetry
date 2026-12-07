"""Properties of the distance-aligned telemetry (the central algorithm of the project)."""

from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from f1lab import config
from f1lab.transform import telemetry as tel

T0 = pd.Timestamp("2026-12-06T13:00:00Z")


def _car_data(seconds: float = 60.0, hz: float = 4.0, speed_kph: float = 180.0) -> pd.DataFrame:
    """A lap driven at constant speed, sampled like OpenF1 (ISO strings, brake 0/100)."""
    n = int(seconds * hz) + 1
    ts = [T0 + pd.Timedelta(seconds=i / hz) for i in range(n)]
    return pd.DataFrame(
        {
            "date": [t.strftime("%Y-%m-%dT%H:%M:%S.%f+00:00") for t in ts],
            "speed": [speed_kph] * n,
            "rpm": [10_000] * n,
            "throttle": [100] * n,
            "brake": [0] * n,
            "n_gear": [7] * n,
        }
    )


def test_clean_car_data_fixes_sentinels():
    raw = _car_data(seconds=1.0)
    raw.loc[0, "brake"] = 100
    raw.loc[1, "brake"] = 104
    raw.loc[2, "throttle"] = 117  # OpenF1 occasionally reports more than 100 %
    cd = tel.clean_car_data(raw)
    assert set(cd["brake"].unique()) <= {0, 1}
    assert cd["brake"].iloc[0] == 1 and cd["brake"].iloc[1] == 1
    assert cd["throttle"].max() == 100
    assert "drs" in cd  # the column exists even though 2026 cars have no DRS


def test_clean_car_data_drops_duplicate_and_bad_timestamps():
    raw = pd.concat([_car_data(seconds=1.0), _car_data(seconds=1.0).iloc[:2]], ignore_index=True)
    raw.loc[0, "date"] = "not a date"
    cd = tel.clean_car_data(raw)
    assert cd["ts"].is_monotonic_increasing
    assert cd["ts"].is_unique
    assert cd["ts"].notna().all()


def test_lap_distance_integrates_speed():
    cd = tel.clean_car_data(_car_data(seconds=60.0, speed_kph=180.0))
    t, d, seg = tel.lap_distance(cd, T0, T0 + pd.Timedelta(seconds=60))
    assert t[0] == 0.0 and d[0] == 0.0
    assert d[-1] == pytest.approx(50.0 * 60.0, rel=1e-6)  # 180 km/h = 50 m/s for 60 s
    assert (np.diff(d) >= 0).all()
    assert len(seg) == len(t)


def test_lap_distance_rejects_sparse_data():
    cd = tel.clean_car_data(_car_data(seconds=5.0, hz=4.0))  # 21 samples: a lap needs at least 40
    assert tel.lap_distance(cd, T0, T0 + pd.Timedelta(seconds=5)) is None


def test_reference_length_is_robust_to_outliers():
    # 40 m is dropped as unusable; the median of the other four laps is not pulled up by the 12 km outlier.
    assert tel.reference_length([5280, 5290, 5275, 12_000, 40]) == pytest.approx(5285)
    assert tel.reference_length([5280, 5290]) is None  # fewer than three usable laps


def test_align_lap_resamples_on_a_regular_grid():
    cd = tel.clean_car_data(_car_data(seconds=60.0, speed_kph=180.0))
    t, d, seg = tel.lap_distance(cd, T0, T0 + pd.Timedelta(seconds=60))
    ref_len = 3000.0
    lap = tel.align_lap(t, d, seg, None, T0, ref_len=ref_len, lap_s=60.0)

    step = config.TELEMETRY_STEP_M
    assert lap["d_m"].iloc[0] == 0
    assert (lap["d_m"].diff().dropna() == step).all()
    assert lap["d_m"].iloc[-1] < ref_len <= lap["d_m"].iloc[-1] + step
    assert lap["t_ms"].is_monotonic_increasing
    assert lap["t_ms"].iloc[0] == 0
    # The time axis is stretched to the official lap time, so the last grid point is just below 60 s.
    assert 59_000 <= lap["t_ms"].iloc[-1] <= 60_000
    assert lap["speed_kph"].between(179, 181).all()
    assert lap["gear"].eq(7).all()
    assert lap["brake"].isin([0, 1]).all()
    assert lap["throttle"].between(0, 100).all()
    assert lap["x"].isna().all()  # no location data was given


def test_align_lap_scales_every_lap_to_the_reference_length():
    """Two laps driven at different speeds end on the same distance after alignment."""
    cd_fast = tel.clean_car_data(_car_data(seconds=60.0, speed_kph=200.0))
    cd_slow = tel.clean_car_data(_car_data(seconds=60.0, speed_kph=190.0))
    ends = []
    for cd in (cd_fast, cd_slow):
        t, d, seg = tel.lap_distance(cd, T0, T0 + pd.Timedelta(seconds=60))
        lap = tel.align_lap(t, d, seg, None, T0, ref_len=3000.0, lap_s=60.0)
        ends.append(lap["d_m"].iloc[-1])
    assert ends[0] == ends[1]


def test_align_lap_uses_location_when_available():
    cd = tel.clean_car_data(_car_data(seconds=60.0, speed_kph=180.0))
    t, d, seg = tel.lap_distance(cd, T0, T0 + pd.Timedelta(seconds=60))
    ts = [T0 + pd.Timedelta(seconds=i) for i in range(61)]
    loc = pd.DataFrame({"ts": ts, "x": np.arange(61) * 100.0, "y": np.zeros(61), "z": np.zeros(61)})
    lap = tel.align_lap(t, d, seg, loc, T0, ref_len=3000.0, lap_s=60.0)
    assert lap["x"].notna().all()
    assert lap["x"].is_monotonic_increasing


def test_align_lap_holds_the_last_gear_over_impossible_readings():
    cd = tel.clean_car_data(_car_data(seconds=60.0, speed_kph=180.0))
    cd.loc[cd.index[100:130], "n_gear"] = 33  # a damaged car reporting nonsense
    t, d, seg = tel.lap_distance(cd, T0, T0 + pd.Timedelta(seconds=60))
    lap = tel.align_lap(t, d, seg, None, T0, ref_len=3000.0, lap_s=60.0)
    assert (lap["gear"] == 7).all()


def test_align_lap_rejects_a_standing_car():
    cd = tel.clean_car_data(_car_data(seconds=60.0, speed_kph=0.0))
    t, d, seg = tel.lap_distance(cd, T0, T0 + pd.Timedelta(seconds=60))
    assert tel.align_lap(t, d, seg, None, T0, ref_len=3000.0, lap_s=60.0) is None


def _laps() -> pd.DataFrame:
    rows = []
    for driver, times in {"VER": [90_000, 90_500, 91_000, 120_000], "NOR": [90_200, 100_000, 90_900, 90_600]}.items():
        for i, ms in enumerate(times, start=2):
            rows.append(
                {
                    "driver": driver, "lap": i, "lap_ms": ms, "is_pit_out": False, "is_pit_in": False,
                    "start_utc": "2026-12-06T13:00:00Z", "is_valid": True, "track_status": "green",
                }
            )
    rows[0]["is_pit_out"] = True  # VER's fastest lap is an out lap: it must never be used
    return pd.DataFrame(rows)


def test_select_laps_qualifying_keeps_laps_within_107_percent():
    chosen = tel.select_laps(_laps(), "Q")
    assert (chosen["lap_ms"] <= 1.07 * 90_200).all()  # best remaining lap is NOR's 90.2 s
    assert not chosen["is_pit_out"].any()
    assert 120_000 not in set(chosen["lap_ms"])


def test_select_laps_practice_keeps_three_fastest_per_driver():
    chosen = tel.select_laps(_laps(), "FP1", max_fp_laps=2)
    assert chosen.groupby("driver").size().max() <= 2


def test_select_laps_race_takes_valid_laps_only():
    laps = _laps()
    laps.loc[laps["lap_ms"] == 90_500, "is_valid"] = False
    chosen = tel.select_laps(laps, "R")
    assert 90_500 not in set(chosen["lap_ms"])
    assert not chosen["is_pit_out"].any()
