"""Quality gate: nothing is published to Hugging Face unless every check passes.

The checks come from defects seen in real data (see docs/PROJECT_DESIGN.md §6.2 and §13): duplicate keys,
impossible physical values, shrinking tables, and ids that do not exist in the dimensions.
"""

from __future__ import annotations

import glob
import json

import pandas as pd

from . import config
from .store import read_table


class Report:
    """Collects check results so a run prints everything that is wrong, not just the first problem."""

    def __init__(self) -> None:
        self.errors: list[str] = []
        self.warnings: list[str] = []
        self.passed = 0

    def check(self, ok: bool, message: str, *, warn_only: bool = False) -> None:
        if ok:
            self.passed += 1
        elif warn_only:
            self.warnings.append(message)
        else:
            self.errors.append(message)


def validate(remote_files: dict | None = None) -> Report:
    """Run all checks on the local data directory. `remote_files` is the previous manifest's file map."""
    rep = Report()
    root = config.DATA_DIR
    for rel in ("dim/drivers.parquet", "dim/teams.parquet", "dim/circuits.parquet", "dim/races.parquet",
                "history/results.parquet", "hot/current.json"):
        rep.check((root / rel).exists(), f"missing required file {rel}")

    teams = read_table("dim/teams.parquet")
    drivers = read_table("dim/drivers.parquet")
    results = read_table("history/results.parquet")
    if not results.empty:
        # Until 1978 a driver could drive two cars in one race (shared drives), so the car number is part of the key.
        dup = results.duplicated(["race_id", "session", "driver_id", "team_id", "driver_number"]).sum()
        rep.check(dup == 0, f"history/results has {dup} duplicate (race, session, driver, team, number) rows")
        rep.check(results["team_id"].isin(teams["team_id"]).all(), "history/results has team ids missing from dim/teams")
        rep.check(results["driver_id"].isin(drivers["driver_id"]).all(), "history/results has driver ids missing from dim/drivers")
        rep.check(results["points"].between(0, 50).all(), "history/results has implausible points")

    # ---- per-year session tables -----------------------------------------------------------
    for path in sorted(glob.glob(str(root / "sessions" / "laps" / "*.parquet"))):
        year = path.rsplit("\\", 1)[-1].rsplit("/", 1)[-1].split(".")[0]
        laps = pd.read_parquet(path)
        dup = laps.duplicated(["session_id", "driver", "lap"]).sum()
        rep.check(dup == 0, f"sessions/laps/{year}: {dup} duplicate (session, driver, lap) rows")
        # In/out laps under red flags legitimately last many minutes, so the upper bound applies to timed laps only.
        ms = laps["lap_ms"].dropna()
        rep.check((ms >= 30_000).all(), f"sessions/laps/{year}: lap_ms below 30 s")
        # A lap that spans a red flag (cars wait in the garage) can last half an hour; those are flagged invalid
        # ("red,slow") by the transform. A *valid* lap above 10 min can only come from a broken timing record.
        valid = laps["is_valid"].fillna(False).astype(bool) if "is_valid" in laps else ~laps["is_pit_out"]
        timed = laps[valid & ~laps["is_pit_out"] & ~laps["is_pit_in"]]["lap_ms"].dropna()
        rep.check((timed <= 600_000).all(), f"sessions/laps/{year}: valid laps above 10 min")
        per = laps.groupby("session_id")["driver"].nunique()
        rep.check((per >= 18).all(), f"sessions/laps/{year}: sessions with fewer than 18 drivers: {list(per[per < 18].index)[:5]}",
                  warn_only=True)
        known = set(teams["team_id"])
        rep.check(laps["team_id"].dropna().isin(known).all(),
                  f"sessions/laps/{year}: team ids not in dim/teams: {sorted(set(laps['team_id'].dropna()) - known)}")
        rep.check(laps["team_id"].notna().mean() > 0.99, f"sessions/laps/{year}: many laps without a team (update team_name_map.yaml)")

    # ---- telemetry physical ranges ---------------------------------------------------------
    for path in sorted(glob.glob(str(root / "telemetry" / "**" / "*.parquet"), recursive=True)):
        t = pd.read_parquet(path, columns=["speed_kph", "gear", "throttle", "brake", "d_m", "t_ms"])
        name = path.replace("\\", "/").split("telemetry/", 1)[-1]
        rep.check(t["speed_kph"].between(0, 400).all(), f"telemetry/{name}: speed outside 0..400 km/h")
        rep.check(t["gear"].between(0, 8).all(), f"telemetry/{name}: gear outside 0..8")
        rep.check(t["throttle"].between(0, 100).all(), f"telemetry/{name}: throttle outside 0..100")
        rep.check(t["brake"].isin([0, 1]).all(), f"telemetry/{name}: brake not 0/1")

    # ---- race calendar (absent until `f1lab calendar` has run) -----------------------------
    calendar = root / "hot" / "calendar.json"
    if calendar.exists():
        for season in json.loads(calendar.read_text(encoding="utf-8"))["seasons"]:
            rounds = [e for e in season["events"] if not e["cancelled"]]
            rep.check([e["round"] for e in rounds] == list(range(1, len(rounds) + 1)), f"calendar {season['season']}: rounds not in order")
            rep.check([e["start"] for e in rounds] == sorted(e["start"] for e in rounds), f"calendar {season['season']}: dates not in order")
            rep.check(all(e["circuit_id"] for e in rounds), f"calendar {season['season']}: events at an unknown circuit", warn_only=True)

    # ---- non-regression against the previous publication -----------------------------------
    if remote_files:
        for rel, old in remote_files.items():
            if not rel.endswith(".parquet") or not old.get("rows"):
                continue
            local = root / rel
            if local.exists():
                import pyarrow.parquet as pq

                rows = pq.ParquetFile(local).metadata.num_rows
                rep.check(rows >= 0.95 * old["rows"], f"{rel}: rows shrank from {old['rows']} to {rows}")
    return rep
