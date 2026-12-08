"""'Hot' JSON files: tiny documents the home page loads instantly (no DuckDB needed).

`hot/current.json` holds the current championship, points progression, last race and next race.
The site reads it at runtime, so a data update never requires rebuilding the web app.
"""

from __future__ import annotations

import json
from datetime import UTC, datetime

import pandas as pd

from . import config
from .store import read_table, write_json


def _ms_to_clock(ms: float | None) -> str | None:
    """Format milliseconds as m:ss.mmm (laps) or h:mm:ss.mmm (races)."""
    if ms is None or pd.isna(ms):
        return None
    ms = int(ms)
    h, rem = divmod(ms, 3_600_000)
    m, rem = divmod(rem, 60_000)
    s, milli = divmod(rem, 1000)
    return f"{h}:{m:02d}:{s:02d}.{milli:03d}" if h else f"{m}:{s:02d}.{milli:03d}"


def build_current(year: int | None = None) -> dict:
    """Assemble the current-season document from the history tables."""
    races = read_table("dim/races.parquet")
    drivers = read_table("dim/drivers.parquet").set_index("driver_id")
    teams = read_table("dim/teams.parquet").set_index("team_id")
    circuits = read_table("dim/circuits.parquet").set_index("circuit_id")
    results = read_table("history/results.parquet")
    sd = read_table("history/standings_drivers.parquet")
    sc = read_table("history/standings_constructors.parquet")
    fl = read_table("history/fastest_laps.parquet")
    quali = read_table("history/qualifying.parquet")

    # The championship moves to a new season with its first Grand Prix result, not with its calendar.
    year = year or int(results.loc[results["session"] == "R", "year"].max())
    season_races = races[races["year"] == year].sort_values("round")
    done_rounds = sorted(results[(results["year"] == year) & (results["session"] == "R")]["round"].unique())
    last_round = int(done_rounds[-1]) if done_rounds else 0
    total = int(season_races["round"].max())

    def team_of(driver_id: str) -> str | None:
        r = results[(results["year"] == year) & (results["driver_id"] == driver_id)].sort_values("round")
        return r["team_id"].iloc[-1] if len(r) else None

    # ---- final / current standings --------------------------------------------------------
    cur_d = sd[(sd["year"] == year) & (sd["round"] == last_round)].sort_values("position")
    wins = results[(results["year"] == year) & (results["session"] == "R") & (results["position"] == 1)].groupby("driver_id").size()
    podiums = results[(results["year"] == year) & (results["session"] == "R") & (results["position"] <= 3)].groupby("driver_id").size()
    leader_pts = float(cur_d["points"].max()) if len(cur_d) else 0.0
    drivers_out = []
    for r in cur_d.itertuples():
        d = drivers.loc[r.driver_id]
        tid = team_of(r.driver_id)
        drivers_out.append({
            "pos": int(r.position), "driver_id": r.driver_id, "code": d["code"], "name": d["name"],
            "country": d["country_iso2"], "team_id": tid, "points": float(r.points),
            "gap": round(leader_pts - float(r.points), 1), "wins": int(wins.get(r.driver_id, 0)),
            "podiums": int(podiums.get(r.driver_id, 0)),
        })
    cur_c = sc[(sc["year"] == year) & (sc["round"] == last_round)].sort_values("position")
    cwins = results[(results["year"] == year) & (results["session"] == "R") & (results["position"] == 1)].groupby("team_id").size()
    cons_out = [
        {"pos": int(r.position), "team_id": r.team_id, "name": teams.loc[r.team_id, "name"], "points": float(r.points),
         "wins": int(cwins.get(r.team_id, 0)), "country": teams.loc[r.team_id, "country_iso2"],
         "color": teams.loc[r.team_id, "color_hex"]}
        for r in cur_c.itertuples()
    ]

    # ---- points progression (cumulative standings after each round) ----------------------
    sdy = sd[sd["year"] == year]
    scy = sc[sc["year"] == year]
    prog_d = {did: [float(p) for p in g.sort_values("round")["points"]] for did, g in sdy.groupby("driver_id")}
    prog_c = {tid: [float(p) for p in g.sort_values("round")["points"]] for tid, g in scy.groupby("team_id")}
    rounds = [
        {"round": int(r.round), "name": r.gp_name, "date": r.date, "circuit_id": r.circuit_id, "country": r.country_iso2}
        for r in season_races.itertuples()
    ]

    # ---- last race -----------------------------------------------------------------------
    last = season_races[season_races["round"] == last_round]
    last_race = None
    if len(last):
        lr = last.iloc[0]
        rr = results[(results["race_id"] == lr["race_id"]) & (results["session"] == "R")].sort_values("position")
        pod = []
        for r in rr.head(3).itertuples():
            pod.append({"pos": int(r.position), "driver_id": r.driver_id, "code": drivers.loc[r.driver_id, "code"],
                        "name": drivers.loc[r.driver_id, "name"], "team_id": r.team_id,
                        "time": _ms_to_clock(r.time_ms) if r.position == 1 else (f"+{r.gap_ms / 1000:.3f}s" if pd.notna(r.gap_ms) else None)})
        flrow = fl[fl["race_id"] == lr["race_id"]].sort_values("position").head(1)
        pole = quali[(quali["race_id"] == lr["race_id"]) & (quali["session"] == "Q") & (quali["position"] == 1)]
        last_race = {
            "round": int(lr["round"]), "name": lr["gp_name"], "official_name": lr["official_name"], "date": lr["date"],
            "circuit_id": lr["circuit_id"], "circuit": circuits.loc[lr["circuit_id"], "name"],
            "country": lr["country_iso2"], "laps": int(lr["laps"]) if pd.notna(lr["laps"]) else None, "podium": pod,
            "fastest_lap": ({"driver_id": flrow.iloc[0]["driver_id"], "code": drivers.loc[flrow.iloc[0]["driver_id"], "code"],
                             "time": _ms_to_clock(flrow.iloc[0]["time_ms"]), "lap": int(flrow.iloc[0]["lap"])} if len(flrow) else None),
            "pole": ({"driver_id": pole.iloc[0]["driver_id"], "code": drivers.loc[pole.iloc[0]["driver_id"], "code"],
                      # f1db leaves the overall time empty for some sessions: the pole time is the Q3 time then.
                      "time": _ms_to_clock(pole.iloc[0]["best_ms"] if pd.notna(pole.iloc[0]["best_ms"]) else pole.iloc[0]["q3_ms"])}
                     if len(pole) else None),
        }

    nxt = season_races[season_races["round"] == last_round + 1]
    next_race = None
    if len(nxt):
        n = nxt.iloc[0]
        next_race = {"round": int(n["round"]), "name": n["gp_name"], "date": n["date"], "time_utc": n["time_utc"],
                     "circuit_id": n["circuit_id"], "country": n["country_iso2"]}

    champion = next((d for d in drivers_out if d["pos"] == 1), None) if last_round == total else None
    champion_team = next((c for c in cons_out if c["pos"] == 1), None) if last_round == total else None
    rel_path = config.DATA_DIR / "dim" / "f1db_release.json"
    release = json.loads(rel_path.read_text(encoding="utf-8")) if rel_path.exists() else {}

    return {
        "season": year, "status": "complete" if last_round == total else "in_progress",
        "rounds_total": total, "rounds_done": last_round,
        "drivers": drivers_out, "constructors": cons_out,
        "progression": {"rounds": rounds[:last_round], "drivers": prog_d, "constructors": prog_c},
        "last_race": last_race, "next_race": next_race,
        "champion": champion, "champion_team": champion_team,
        "calendar": rounds,
        "last_update": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "pipeline_version": config.PIPELINE_VERSION,
        "f1db_release": release.get("release"),
    }


def build_dims() -> dict:
    """Compact lookup of teams, drivers and circuits used by every page (names, colours, flags, portraits).

    Keys are short on purpose: n=name, c=colour/code, i=ISO2 country, l=lineage id, h=headshot URL.
    """
    teams = read_table("dim/teams.parquet")
    drivers = read_table("dim/drivers.parquet")
    circuits = read_table("dim/circuits.parquet")
    # Only seasons with a result: the data pages open on the latest one, so a published calendar alone (the next
    # season before its first race) must not move them to an empty year.
    results = read_table("history/results.parquet")

    # Latest portrait published by OpenF1 for each driver code (2023 onwards).
    heads: dict[str, str] = {}
    for p in sorted((config.DATA_DIR / "sessions" / "drivers").glob("*.parquet")):
        d = pd.read_parquet(p, columns=["driver", "headshot_url"]).dropna()
        for code, url in zip(d["driver"], d["headshot_url"], strict=False):
            heads[code] = url  # later years overwrite earlier ones (sorted by file name)

    return {
        "teams": {
            r.team_id: {"n": r.name, "c": r.color_hex, "i": r.country_iso2, "l": r.lineage_id}
            for r in teams.itertuples()
        },
        "drivers": {
            r.driver_id: {"n": r.name, "c": r.code, "i": r.country_iso2, "num": None if pd.isna(r.number) else int(r.number),
                          **({"h": heads[r.code]} if r.code in heads else {})}
            for r in drivers.itertuples()
        },
        "circuits": {
            r.circuit_id: {"n": r.name, "i": r.country_iso2, "len": None if pd.isna(r.length_km) else float(r.length_km),
                           "turns": None if pd.isna(r.turns) else int(r.turns), "type": r.type, "races": int(r.races_held)}
            for r in circuits.itertuples()
        },
        "years": sorted({int(y) for y in results.loc[results["session"] == "R", "year"]}),
    }


def build_sessions() -> dict:
    """List of sessions that have lap data (and telemetry), for the Analysis selectors.

    Short keys: id, y=year, r=round, t=type, gp=Grand Prix name, c=circuit id, tel=has telemetry, p=telemetry path.
    """
    dim = read_table("dim/sessions.parquet")
    if dim.empty:
        return {"sessions": []}
    have: set[str] = set()
    for p in sorted((config.DATA_DIR / "sessions" / "laps").glob("*.parquet")):
        have |= set(pd.read_parquet(p, columns=["session_id"])["session_id"].unique())
    from .transform.crosswalk import telemetry_path

    dim = dim[dim["session_id"].isin(have)]
    return {
        "sessions": [
            {"id": r.session_id, "y": int(r.year), "r": int(r.round), "t": r.session_type, "gp": r.gp_name, "c": r.circuit_id,
             "tel": bool(r.has_telemetry), **({"p": telemetry_path(pd.Series(r._asdict()))} if r.has_telemetry else {}),
             "len": None if pd.isna(r.ref_length_m) else round(float(r.ref_length_m), 1)}
            for r in dim.itertuples()
        ]
    }


def write_hot(year: int | None = None) -> dict:
    """Build hot/current.json, hot/dims.json and hot/sessions.json and save them."""
    doc = build_current(year)
    # Keep the previous timestamp when nothing else changed, so an idle scheduled run produces
    # byte-identical files and `publish` has nothing to upload (no empty commits every 3 hours).
    previous = config.DATA_DIR / "hot" / "current.json"
    if previous.exists():
        try:
            old = json.loads(previous.read_text(encoding="utf-8"))
        except ValueError:
            old = {}
        if {k: v for k, v in old.items() if k != "last_update"} == {k: v for k, v in doc.items() if k != "last_update"}:
            doc["last_update"] = old.get("last_update", doc["last_update"])
    write_json(doc, "hot/current.json")
    write_json(build_dims(), "hot/dims.json")
    write_json(build_sessions(), "hot/sessions.json")
    return doc
