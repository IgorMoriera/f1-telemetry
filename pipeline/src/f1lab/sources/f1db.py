"""f1db adapter (CC BY 4.0, https://github.com/f1db/f1db).

f1db publishes a CSV bundle after every race. It is the backbone for history (1950+) and for the
dimension tables (drivers, teams, circuits, countries, calendar). It has no lap-by-lap times.
"""

from __future__ import annotations

import zipfile
from pathlib import Path

import pandas as pd
import yaml

from .. import config
from ..http import client

# Keywords used to bucket the free-text "reason retired" field into a few comparable classes.
_MECHANICAL = (
    "engine", "gearbox", "transmission", "clutch", "hydraulic", "brake", "suspension", "electrical",
    "power unit", "turbo", "overheating", "water", "oil", "fuel", "exhaust", "mechanical", "battery",
    "drivetrain", "differential", "wheel", "puncture", "radiator", "ers", "mgu", "pneumatic", "throttle",
    "steering", "driveshaft", "cooling", "technical", "vibrations", "undertray", "floor", "tyre", "tire",
)
_INCIDENT = ("accident", "collision", "collided", "crash", "spun", "damage", "contact", "puncture damage")


def fetch_release(dest_dir: Path | None = None) -> tuple[Path, str]:
    """Download the latest f1db CSV bundle. Returns (zip path, release tag)."""
    dest_dir = dest_dir or config.RAW_DIR / "f1db"
    dest_dir.mkdir(parents=True, exist_ok=True)
    release = client.get_json(config.F1DB_RELEASE_API)
    tag = release["tag_name"]
    asset = next(a for a in release["assets"] if a["name"] == "f1db-csv.zip")
    target = dest_dir / f"f1db-csv-{tag}.zip"
    if not target.exists():
        resp = client.get(asset["browser_download_url"])
        target.write_bytes(resp.content)
    return target, tag


def load_tables(zip_path: Path) -> dict[str, pd.DataFrame]:
    """Read every CSV in the bundle. Keys are table names without the 'f1db-' prefix."""
    out: dict[str, pd.DataFrame] = {}
    with zipfile.ZipFile(zip_path) as z:
        for name in z.namelist():
            if name.endswith(".csv"):
                out[name.removeprefix("f1db-").removesuffix(".csv")] = pd.read_csv(z.open(name), low_memory=False)
    return out


def fill_knockout_best(q: pd.DataFrame) -> pd.DataFrame:
    """Fill the empty `best_ms` of a qualifying table from its Q1/Q2/Q3 times.

    f1db leaves the overall time empty for every knockout-format season: the driver's best lap of the
    session is then the fastest of the Q1/Q2/Q3 times (it is the Q3 time for the pole sitter).
    """
    best = q[["q1_ms", "q2_ms", "q3_ms"]].astype("float64").min(axis=1, skipna=True)
    q["best_ms"] = q["best_ms"].fillna(best.round().astype("Int32"))
    return q


def _ms(series: pd.Series) -> pd.Series:
    """Nullable int32 milliseconds."""
    return pd.to_numeric(series, errors="coerce").round().astype("Int32")


def classify_status(position_text: str | float, reason: str | float) -> str:
    """Bucket a result into finished / dsq / dns / mechanical / incident / other."""
    pt = str(position_text).upper()
    if pt.isdigit():
        return "finished"
    if pt in {"DSQ", "EX"}:
        return "dsq"
    if pt in {"DNS", "DNQ", "DNPQ", "WD"}:
        return "dns"
    r = str(reason).lower() if isinstance(reason, str) else ""
    if any(k in r for k in _INCIDENT):
        return "incident"
    if any(k in r for k in _MECHANICAL):
        return "mechanical"
    return "other"


def _team_colors() -> dict[str, str]:
    """Curated team colours (data_contracts/team_colors.yaml), keyed by f1db constructor id."""
    path = Path(__file__).resolve().parents[4] / "data_contracts" / "team_colors.yaml"
    return yaml.safe_load(path.read_text(encoding="utf-8")) if path.exists() else {}


def _fallback_color(key: str) -> str:
    """Deterministic muted colour for teams without a curated one."""
    # Python's built-in hash() is salted per process, so use a stable character-based hash instead.
    h = sum(ord(c) * (i + 7) for i, c in enumerate(key))
    hue = (h * 47) % 360
    return _hsl_to_hex(hue, 0.45, 0.55)


def _hsl_to_hex(hue: float, sat: float, light: float) -> str:
    import colorsys

    r, g, b = colorsys.hls_to_rgb(hue / 360, light, sat)
    return f"#{int(r * 255):02X}{int(g * 255):02X}{int(b * 255):02X}"


def _lineage(chron: pd.DataFrame) -> dict[str, str]:
    """Map each constructor id to the id of the LAST name in its chain (e.g. benetton -> alpine)."""
    out: dict[str, str] = {}
    for parent, grp in chron.groupby("parentConstructorId"):
        last = grp.sort_values("positionDisplayOrder").iloc[-1]["constructorId"]
        out[parent] = last
    return out


def build_all(t: dict[str, pd.DataFrame], release_tag: str) -> dict[str, pd.DataFrame]:
    """Turn the raw f1db tables into our canonical dimension and history tables.

    Returns {relative parquet path: DataFrame}.
    """
    out: dict[str, pd.DataFrame] = {}

    # ---- countries -------------------------------------------------------------------------
    c = t["countries"]
    out["dim/countries.parquet"] = pd.DataFrame(
        {
            "country_id": c["id"], "iso2": c["alpha2Code"].str.lower(), "iso3": c["alpha3Code"],
            "ioc": c["iocCode"], "name": c["name"], "demonym": c["demonym"],
        }
    )
    iso2 = dict(zip(c["id"], c["alpha2Code"].str.lower(), strict=False))

    # ---- drivers ---------------------------------------------------------------------------
    d = t["drivers"]
    out["dim/drivers.parquet"] = pd.DataFrame(
        {
            "driver_id": d["id"], "code": d["abbreviation"],
            "number": pd.to_numeric(d["permanentNumber"], errors="coerce").astype("Int16"),
            "name": d["name"], "given_name": d["firstName"], "family_name": d["lastName"],
            "dob": d["dateOfBirth"], "dod": d["dateOfDeath"], "birthplace": d["placeOfBirth"],
            "country_id": d["nationalityCountryId"], "country_iso2": d["nationalityCountryId"].map(iso2),
            "titles": d["totalChampionshipWins"].astype("Int16"), "entries": d["totalRaceEntries"].astype("Int16"),
            "starts": d["totalRaceStarts"].astype("Int16"), "wins": d["totalRaceWins"].astype("Int16"),
            "podiums": d["totalPodiums"].astype("Int16"), "poles": d["totalPolePositions"].astype("Int16"),
            "fastest_laps": d["totalFastestLaps"].astype("Int16"),
            "career_points": d["totalChampionshipPoints"].astype("float32"),
        }
    )

    # ---- teams + lineage -------------------------------------------------------------------
    k = t["constructors"]
    lineage = _lineage(t["constructors-chronology"])
    colors = _team_colors()
    team_ids = k["id"].tolist()
    # A team inherits the colour of its lineage when it has none of its own.
    out["dim/teams.parquet"] = pd.DataFrame(
        {
            "team_id": k["id"], "name": k["name"], "full_name": k["fullName"],
            "country_id": k["countryId"], "country_iso2": k["countryId"].map(iso2),
            "lineage_id": [lineage.get(i, i) for i in team_ids],
            "color_hex": [colors.get(i) or colors.get(lineage.get(i, i)) or _fallback_color(lineage.get(i, i)) for i in team_ids],
            "logo_key": k["id"],
            "titles": k["totalChampionshipWins"].astype("Int16"), "starts": k["totalRaceStarts"].astype("Int32"),
            "wins": k["totalRaceWins"].astype("Int16"), "podiums": k["totalPodiums"].astype("Int16"),
            "poles": k["totalPolePositions"].astype("Int16"), "career_points": k["totalChampionshipPoints"].astype("float32"),
        }
    )

    # ---- circuits and layouts --------------------------------------------------------------
    ci = t["circuits"]
    out["dim/circuits.parquet"] = pd.DataFrame(
        {
            "circuit_id": ci["id"], "name": ci["name"], "full_name": ci["fullName"], "type": ci["type"],
            "direction": ci["direction"], "place": ci["placeName"], "country_id": ci["countryId"],
            "country_iso2": ci["countryId"].map(iso2), "lat": ci["latitude"], "lon": ci["longitude"],
            "length_km": ci["length"].astype("float32"), "turns": ci["turns"].astype("Int16"),
            "races_held": ci["totalRacesHeld"].astype("Int16"),
        }
    )
    ly = t["circuits-layouts"]
    out["dim/circuit_layouts.parquet"] = pd.DataFrame(
        {
            "layout_id": ly["id"], "circuit_id": ly["circuitId"], "effective": ly["effective"],
            "length_km": ly["length"].astype("float32"), "turns": ly["turns"].astype("Int16"),
        }
    )

    # ---- races (calendar) ------------------------------------------------------------------
    r = t["races"]
    gp = t["grands-prix"].set_index("id")
    races = pd.DataFrame(
        {
            "race_id": r["id"].astype("int32"), "year": r["year"].astype("int16"), "round": r["round"].astype("int16"),
            "date": r["date"], "time_utc": r["time"], "gp_id": r["grandPrixId"],
            "gp_name": r["grandPrixId"].map(gp["name"]), "official_name": r["officialName"],
            "circuit_id": r["circuitId"], "layout_id": r["circuitLayoutId"], "laps": r["laps"].astype("Int16"),
            "length_km": r["courseLength"].astype("float32"), "turns": r["turns"].astype("Int16"),
            "qualifying_format": r["qualifyingFormat"], "has_sprint": r["sprintRaceDate"].notna(),
            "fp1_date": r["freePractice1Date"], "fp2_date": r["freePractice2Date"],
            "fp3_date": r["freePractice3Date"], "quali_date": r["qualifyingDate"],
            "sprint_quali_date": r["sprintQualifyingDate"], "sprint_date": r["sprintRaceDate"],
        }
    )
    races["country_iso2"] = races["circuit_id"].map(dict(zip(ci["id"], ci["countryId"].map(iso2), strict=False)))
    out["dim/races.parquet"] = races

    # ---- driver/team entries per season ----------------------------------------------------
    e = t["seasons-entrants-drivers"]
    out["dim/season_entries.parquet"] = pd.DataFrame(
        {
            "year": e["year"].astype("int16"), "driver_id": e["driverId"], "team_id": e["constructorId"],
            "engine_id": e["engineManufacturerId"], "rounds": e["roundsText"], "is_test_driver": e["testDriver"].fillna(False),
        }
    )

    # ---- results (race + sprint) -----------------------------------------------------------
    def results(df: pd.DataFrame, session: str) -> pd.DataFrame:
        pos = pd.to_numeric(df["positionNumber"], errors="coerce")
        return pd.DataFrame(
            {
                "race_id": df["raceId"].astype("int32"), "year": df["year"].astype("int16"),
                "round": df["round"].astype("int16"), "session": session,
                "position": pos.astype("Int16"), "position_text": df["positionText"].astype(str),
                "driver_id": df["driverId"], "team_id": df["constructorId"],
                "driver_number": pd.to_numeric(df["driverNumber"], errors="coerce").astype("Int16"),
                "laps": pd.to_numeric(df["laps"], errors="coerce").astype("Int16"),
                "time_ms": _ms(df["timeMillis"]), "gap_ms": _ms(df["gapMillis"]),
                "points": pd.to_numeric(df["points"], errors="coerce").fillna(0).astype("float32"),
                "grid": pd.to_numeric(df["gridPositionNumber"], errors="coerce").astype("Int16"),
                "quali_position": pd.to_numeric(df["qualificationPositionNumber"], errors="coerce").astype("Int16"),
                "pit_stops": pd.to_numeric(df["pitStops"], errors="coerce").astype("Int16") if "pitStops" in df else pd.array([pd.NA] * len(df), dtype="Int16"),
                "fastest_lap": df["fastestLap"].map(lambda v: str(v).lower() == "true") if "fastestLap" in df else False,
                "pole": df["polePosition"].map(lambda v: str(v).lower() == "true") if "polePosition" in df else False,
                "reason_retired": df["reasonRetired"],
                "status_class": [classify_status(p, rr) for p, rr in zip(df["positionText"], df["reasonRetired"], strict=False)],
            }
        )

    res = pd.concat(
        [results(t["races-race-results"], "R"), results(t["races-sprint-race-results"], "S")], ignore_index=True
    )
    out["history/results.parquet"] = res

    # ---- qualifying (Q = main, SQ = sprint qualifying) -------------------------------------
    def quali(df: pd.DataFrame, session: str) -> pd.DataFrame:
        out_q = pd.DataFrame(
            {
                "race_id": df["raceId"].astype("int32"), "year": df["year"].astype("int16"),
                "round": df["round"].astype("int16"), "session": session,
                "position": pd.to_numeric(df["positionNumber"], errors="coerce").astype("Int16"),
                "position_text": df["positionText"].astype(str), "driver_id": df["driverId"], "team_id": df["constructorId"],
                "q1_ms": _ms(df["q1Millis"]), "q2_ms": _ms(df["q2Millis"]), "q3_ms": _ms(df["q3Millis"]),
                "best_ms": _ms(df["timeMillis"]),
            }
        )
        return fill_knockout_best(out_q)

    out["history/qualifying.parquet"] = pd.concat(
        [quali(t["races-qualifying-results"], "Q"), quali(t["races-sprint-qualifying-results"], "SQ")], ignore_index=True
    )

    # ---- practice (best lap per driver per session) ----------------------------------------
    pr = []
    for n in (1, 2, 3):
        df = t[f"races-free-practice-{n}-results"]
        pr.append(
            pd.DataFrame(
                {
                    "race_id": df["raceId"].astype("int32"), "year": df["year"].astype("int16"),
                    "round": df["round"].astype("int16"), "session": f"FP{n}",
                    "position": pd.to_numeric(df["positionNumber"], errors="coerce").astype("Int16"),
                    "driver_id": df["driverId"], "team_id": df["constructorId"], "best_ms": _ms(df["timeMillis"]),
                    "laps": pd.to_numeric(df["laps"], errors="coerce").astype("Int16") if "laps" in df else pd.NA,
                }
            )
        )
    out["history/practice.parquet"] = pd.concat(pr, ignore_index=True)

    # ---- pit stops, grid, fastest laps -----------------------------------------------------
    ps = t["races-pit-stops"]
    out["history/pitstops.parquet"] = pd.DataFrame(
        {
            "race_id": ps["raceId"].astype("int32"), "year": ps["year"].astype("int16"), "round": ps["round"].astype("int16"),
            "driver_id": ps["driverId"], "team_id": ps["constructorId"], "stop": ps["stop"].astype("Int16"),
            "lap": ps["lap"].astype("Int16"), "duration_ms": _ms(ps["timeMillis"]),
        }
    )
    g = t["races-starting-grid-positions"]
    out["history/grid.parquet"] = pd.DataFrame(
        {
            "race_id": g["raceId"].astype("int32"), "year": g["year"].astype("int16"), "round": g["round"].astype("int16"),
            "driver_id": g["driverId"], "team_id": g["constructorId"],
            "grid": pd.to_numeric(g["positionNumber"], errors="coerce").astype("Int16"),
            "quali_position": pd.to_numeric(g["qualificationPositionNumber"], errors="coerce").astype("Int16"),
            "grid_penalty": g["gridPenalty"],
        }
    )
    fl = t["races-fastest-laps"]
    out["history/fastest_laps.parquet"] = pd.DataFrame(
        {
            "race_id": fl["raceId"].astype("int32"), "year": fl["year"].astype("int16"), "round": fl["round"].astype("int16"),
            "position": pd.to_numeric(fl["positionNumber"], errors="coerce").astype("Int16"),
            "driver_id": fl["driverId"], "team_id": fl["constructorId"], "lap": fl["lap"].astype("Int16"),
            "time_ms": _ms(fl["timeMillis"]),
        }
    )

    # ---- standings after every race --------------------------------------------------------
    sd = t["races-driver-standings"]
    out["history/standings_drivers.parquet"] = pd.DataFrame(
        {
            "race_id": sd["raceId"].astype("int32"), "year": sd["year"].astype("int16"), "round": sd["round"].astype("int16"),
            "position": pd.to_numeric(sd["positionNumber"], errors="coerce").astype("Int16"),
            "driver_id": sd["driverId"], "points": sd["points"].astype("float32"),
            "champion": sd["championshipWon"].fillna(False),
        }
    )
    sc = t["races-constructor-standings"]
    out["history/standings_constructors.parquet"] = pd.DataFrame(
        {
            "race_id": sc["raceId"].astype("int32"), "year": sc["year"].astype("int16"), "round": sc["round"].astype("int16"),
            "position": pd.to_numeric(sc["positionNumber"], errors="coerce").astype("Int16"),
            "team_id": sc["constructorId"], "points": sc["points"].astype("float32"),
            "champion": sc["championshipWon"].fillna(False),
        }
    )

    # Release tag is written into every build so the site can show attribution + freshness.
    out["_meta"] = pd.DataFrame({"source": ["f1db"], "release": [release_tag], "license": ["CC BY 4.0"]})
    return out


def team_name_map() -> dict[str, str]:
    """OpenF1 team names -> f1db constructor ids (curated in data_contracts/team_name_map.yaml)."""
    path = Path(__file__).resolve().parents[4] / "data_contracts" / "team_name_map.yaml"
    return yaml.safe_load(path.read_text(encoding="utf-8")) if path.exists() else {}


__all__ = ["fetch_release", "load_tables", "build_all", "classify_status", "team_name_map"]
