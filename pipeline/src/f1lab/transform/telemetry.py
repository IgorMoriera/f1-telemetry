"""Distance-aligned telemetry: the central algorithm of the project.

OpenF1 gives car data at ~3.7 Hz on a time axis. To compare two laps we need a common *distance*
axis, so for each lap we:

1. cut the samples that fall inside the lap window,
2. integrate speed over time to get distance,
3. scale the distance so every lap of the session ends at the same reference length,
4. resample every channel on a regular 10 m grid.

Honest limit: 3.7 Hz at 300 km/h is ~22 m between samples. The 10 m grid is a smooth
interpolation, not new resolution, so time deltas carry an uncertainty of a few hundredths of a second.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from .. import config
from ..sources.openf1 import parse_ts

# Channels interpolated linearly / taken from the nearest sample.
_LINEAR = ["speed", "rpm", "throttle", "x", "y", "z"]
_NEAREST = ["n_gear", "brake", "drs"]


def clean_car_data(cd: pd.DataFrame) -> pd.DataFrame:
    """Parse timestamps and fix known sentinel values in `car_data`.

    * brake is reported as 0/100 (and sometimes 104): collapse to 0/1,
    * throttle above 100 is clipped (about 1% of samples in 2026),
    * `drs` is entirely null from 2026: keep the column but leave it null.
    """
    if cd.empty:
        return cd
    out = cd.copy()
    out["ts"] = parse_ts(out["date"])
    out = out.dropna(subset=["ts"]).sort_values("ts").drop_duplicates("ts")
    out["brake"] = (pd.to_numeric(out["brake"], errors="coerce").fillna(0) > 0).astype("int8")
    out["throttle"] = pd.to_numeric(out["throttle"], errors="coerce").clip(0, 100)
    if "drs" not in out:
        out["drs"] = np.nan
    return out


def clean_location(loc: pd.DataFrame) -> pd.DataFrame:
    """Parse timestamps of the `location` endpoint."""
    if loc.empty:
        return loc
    out = loc.copy()
    out["ts"] = parse_ts(out["date"])
    return out.dropna(subset=["ts"]).sort_values("ts").drop_duplicates("ts")


def lap_distance(cd: pd.DataFrame, t0: pd.Timestamp, t1: pd.Timestamp) -> tuple[np.ndarray, np.ndarray, pd.DataFrame] | None:
    """Return (elapsed seconds, cumulative metres, samples) for one lap, or None when unusable."""
    seg = cd[(cd["ts"] >= t0) & (cd["ts"] <= t1)]
    if len(seg) < 40:  # a 60 s lap at 3.7 Hz has >200 samples; fewer means missing data
        return None
    t = (seg["ts"] - t0).dt.total_seconds().to_numpy()
    v = pd.to_numeric(seg["speed"], errors="coerce").fillna(0).to_numpy() / 3.6  # km/h -> m/s
    # Trapezoid integration of speed over time.
    d = np.concatenate([[0.0], np.cumsum((v[1:] + v[:-1]) / 2 * np.diff(t))])
    return t, d, seg


def reference_length(lengths: list[float]) -> float | None:
    """Median integrated length of the clean laps of a session (robust to a few bad laps)."""
    arr = np.array([x for x in lengths if x and x > 500])
    return float(np.median(arr)) if len(arr) >= 3 else None


def _hold_believable_gear(gear: pd.Series) -> pd.Series:
    """Replace impossible gear numbers by the last believable reading.

    A damaged or stopping car can report nonsense (Mexico 2023 race: 33, 18, 10). Only values
    outside 0..8 are touched, so genuine gaps keep their own handling.
    """
    bad = (gear < 0) | (gear > 8)
    if not bad.any():
        return gear
    return gear.where(~bad, gear.where(~bad).ffill().bfill())


def align_lap(
    t: np.ndarray,
    d: np.ndarray,
    seg: pd.DataFrame,
    loc: pd.DataFrame | None,
    t0: pd.Timestamp,
    ref_len: float,
    lap_s: float,
) -> pd.DataFrame | None:
    """Resample one lap onto the 10 m grid. `lap_s` is the official lap time in seconds."""
    if d[-1] <= 0:
        return None
    scale = ref_len / d[-1]
    d = d * scale  # every lap now spans exactly the reference length
    # np.interp needs a strictly increasing x axis; the integral is non-decreasing, so break ties.
    d = np.maximum.accumulate(d) + np.arange(len(d)) * 1e-6
    grid = np.arange(0, ref_len, config.TELEMETRY_STEP_M, dtype="float64")

    # Time is stretched/compressed to the official lap time so deltas add up to the real gap.
    t_scaled = t * (lap_s / t[-1]) if t[-1] > 0 else t
    cols: dict[str, np.ndarray] = {
        "d_m": grid.astype("int32"),
        "t_ms": np.interp(grid, d, t_scaled * 1000).round().astype("int32"),
    }
    for c in _LINEAR:
        if c in ("x", "y", "z"):
            continue
        cols[c] = np.interp(grid, d, pd.to_numeric(seg[c], errors="coerce").ffill().bfill().to_numpy())
    idx = np.clip(np.searchsorted(d, grid), 0, len(d) - 1)
    for c in _NEAREST:
        vals = pd.to_numeric(seg[c], errors="coerce")
        if c == "n_gear":
            vals = _hold_believable_gear(vals)
        cols[c] = vals.to_numpy()[idx]

    # Position: interpolate `location` samples onto the car_data timestamps, then onto the grid.
    if loc is not None and len(loc) > 5:
        lt = (loc["ts"] - t0).dt.total_seconds().to_numpy()
        for c in ("x", "y", "z"):
            on_car = np.interp(t, lt, pd.to_numeric(loc[c], errors="coerce").to_numpy())
            cols[c] = np.interp(grid, d, on_car)
    else:
        for c in ("x", "y", "z"):
            cols[c] = np.full(len(grid), np.nan)

    df = pd.DataFrame(cols)
    return pd.DataFrame(
        {
            "d_m": df["d_m"], "t_ms": df["t_ms"],
            "speed_kph": df["speed"].round().astype("int16"), "rpm": df["rpm"].round().astype("int16"),
            "gear": df["n_gear"].fillna(0).astype("int8"), "throttle": df["throttle"].round().astype("int8"),
            "brake": df["brake"].fillna(0).astype("int8"),
            "drs": pd.array(df["drs"].to_numpy(), dtype="Int8") if df["drs"].notna().any() else pd.array([pd.NA] * len(df), dtype="Int8"),
            "x": df["x"].round().astype("Int32"), "y": df["y"].round().astype("Int32"), "z": df["z"].round().astype("Int32"),
        }
    )


def select_laps(laps: pd.DataFrame, session_type: str, max_fp_laps: int = 3) -> pd.DataFrame:
    """Choose which laps get telemetry (keeps files small, design decision D5).

    * Race / sprint: every valid lap that is not lap 1 and not an in/out lap.
    * Qualifying / sprint qualifying: every flying lap within 107% of the session best.
    * Practice: only each driver's `max_fp_laps` fastest laps.
    """
    ok = laps[laps["lap_ms"].notna() & ~laps["is_pit_out"] & ~laps["is_pit_in"] & laps["start_utc"].notna()].copy()
    if session_type in ("R", "S"):
        return ok[ok["is_valid"] | ok["track_status"].isin(["sc", "vsc"])]
    best = ok["lap_ms"].min()
    ok = ok[ok["lap_ms"] <= 1.07 * best]
    if session_type.startswith("FP"):
        ok = ok.sort_values("lap_ms").groupby("driver").head(max_fp_laps)
    return ok
