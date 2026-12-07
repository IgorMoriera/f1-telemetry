"""Circuit geometry: the track outline, sectors and numbered corners.

The outline comes from the fastest lap's `location` samples (always available, always consistent with the
telemetry). Corner positions come from the MultiViewer circuit API (the same one OpenF1 links to) and are
projected onto that outline to get their distance along the lap. The projection error doubles as a
check that both sources share one coordinate frame (design risk R10).
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from . import config
from .http import client
from .store import read_table, write_json
from .transform import crosswalk


def _corners(circuit_key: int, year: int) -> dict | None:
    """Fetch MultiViewer's circuit description for a circuit/year (latest known layout if the year is missing)."""
    return client.get_json(f"{config.MULTIVIEWER_BASE}/circuits/{circuit_key}/{year}", allow_404=True)


def build_track(session: pd.Series, laps: pd.DataFrame, tel: pd.DataFrame) -> dict | None:
    """Build the track JSON for the circuit of `session` from its telemetry."""
    valid = laps[laps["lap_ms"].notna() & laps["is_valid"]]
    valid = valid.merge(tel.groupby(["driver", "lap"]).size().rename("n").reset_index(), on=["driver", "lap"])
    if valid.empty:
        return None
    best = valid.sort_values("lap_ms").iloc[0]
    ref = tel[(tel["driver"] == best["driver"]) & (tel["lap"] == best["lap"])].sort_values("d_m")
    d = ref["d_m"].to_numpy()
    x = ref["x"].to_numpy(dtype=float)
    y = ref["y"].to_numpy(dtype=float)

    # Sector boundaries as distances: where the elapsed time equals S1 and S1+S2 of that lap.
    t = ref["t_ms"].to_numpy(dtype=float)
    s1, s2 = best["s1_ms"], best["s2_ms"]
    sectors = []
    if pd.notna(s1) and pd.notna(s2):
        sectors = [int(np.interp(s1, t, d)), int(np.interp(s1 + s2, t, d))]

    track: dict = {
        "circuit_id": session["circuit_id"],
        "year": int(session["year"]),
        "source_session": session["session_id"],
        "ref_length_m": float(session["ref_length_m"]),
        "x": [int(v) for v in x],
        "y": [int(v) for v in y],
        "step_m": config.TELEMETRY_STEP_M,
        "start": [int(x[0]), int(y[0])],
        "sectors_m": sectors,
        "corners": [],
        "rotation": 0,
        "pit_loss": None,
    }

    key = session["openf1_circuit_key"]
    mv = _corners(int(key), int(session["year"])) if pd.notna(key) else None
    if mv:
        track["rotation"] = mv.get("rotation", 0)
        track["pit_loss"] = mv.get("pitLoss")
        cx = np.array([c["trackPosition"]["x"] for c in mv["corners"]], dtype=float)
        cy = np.array([c["trackPosition"]["y"] for c in mv["corners"]], dtype=float)
        # Nearest outline point for every corner.
        dist = np.hypot(cx[:, None] - x[None, :], cy[:, None] - y[None, :])
        nearest = dist.argmin(axis=1)
        err = dist[np.arange(len(cx)), nearest]
        track["corner_fit_median"] = float(np.median(err)) if len(err) else None
        for c, i, e in zip(mv["corners"], nearest, err, strict=False):
            track["corners"].append(
                {"n": c["number"], "letter": c.get("letter", ""), "d_m": int(d[i]), "x": int(c["trackPosition"]["x"]),
                 "y": int(c["trackPosition"]["y"]), "angle": round(float(c["angle"]), 1), "fit": round(float(e), 1)}
            )
        track["corners"].sort(key=lambda c: c["d_m"])
    return track


def build_all(years: list[int] | None = None, log=print) -> int:
    """Create `tracks/{circuit_id}.json` for every circuit that has telemetry (latest year wins)."""
    dim = read_table("dim/sessions.parquet")
    dim = dim[dim["has_telemetry"].fillna(False)]
    if years:
        dim = dim[dim["year"].isin(years)]
    n = 0
    # Prefer the qualifying session: cleaner laps; fall back to the race.
    dim = dim.assign(pref=dim["session_type"].map({"Q": 0, "SQ": 1, "R": 2, "S": 3}).fillna(9))
    for circuit, grp in dim.sort_values(["year", "pref"], ascending=[False, True]).groupby("circuit_id", sort=False):
        s = grp.iloc[0]
        laps = read_table(f"sessions/laps/{int(s['year'])}.parquet")
        laps = laps[laps["session_id"] == s["session_id"]]
        tel = read_table(crosswalk.telemetry_path(s))
        if laps.empty or tel.empty:
            continue
        track = build_track(s, laps, tel)
        if track is None:
            continue
        write_json(track, f"tracks/{circuit}.json")
        n += 1
        fit = track.get("corner_fit_median")
        log(f"  {circuit:<22s} {len(track['x']):>4d} pts  {len(track['corners']):>2d} corners  corner-fit median {fit}")
    return n
