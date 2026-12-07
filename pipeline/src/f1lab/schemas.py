"""PyArrow schemas: the single source of truth for every table published on Hugging Face.

The web app reads the data dictionary generated from this file (`f1lab docs`), so a column
description written here shows up on the site's /data page.
"""

from __future__ import annotations

import pyarrow as pa

# (name, arrow type, description). Plain tuples keep the file easy to scan and to diff.
_COLS: dict[str, list[tuple[str, pa.DataType, str]]] = {
    "dim/sessions": [
        ("session_id", pa.string(), "`{year}-{round:02d}-{type}`, e.g. 2026-23-R"),
        ("year", pa.int16(), "Season"),
        ("round", pa.int16(), "Championship round (f1db numbering; cancelled events are skipped)"),
        ("session_type", pa.string(), "FP1 FP2 FP3 SQ (sprint qualifying) S (sprint) Q R"),
        ("session_name", pa.string(), "Name as published by OpenF1"),
        ("start_utc", pa.string(), "Scheduled start, ISO-8601 UTC"),
        ("end_utc", pa.string(), "Scheduled end, ISO-8601 UTC"),
        ("race_id", pa.int32(), "f1db race id"),
        ("circuit_id", pa.string(), "f1db circuit id"),
        ("gp_name", pa.string(), "Grand Prix name"),
        ("openf1_session_key", pa.int32(), "OpenF1 session_key (null before 2023)"),
        ("openf1_meeting_key", pa.int32(), "OpenF1 meeting_key (null before 2023)"),
        ("openf1_circuit_key", pa.int16(), "OpenF1/MultiViewer circuit_key"),
        ("ref_length_m", pa.float32(), "Reference lap length used to align telemetry (median of clean laps)"),
        ("has_telemetry", pa.bool_(), "True when telemetry/{year}/... exists for this session"),
        ("telemetry_path", pa.string(), "Path of the telemetry Parquet file (exists only when has_telemetry)"),
        ("source", pa.string(), "Origin of the session data: openf1 (2023 onwards) or tracinginsights (2018-2022)"),
    ],
    "sessions/laps": [
        ("session_id", pa.string(), "Session key, see dim/sessions"),
        ("driver", pa.string(), "Three-letter driver code"),
        ("driver_number", pa.int16(), "Car number in that session"),
        ("team_id", pa.string(), "f1db constructor id"),
        ("lap", pa.int16(), "Lap number (1-based)"),
        ("lap_ms", pa.int32(), "Lap time in milliseconds (null when the lap was not timed)"),
        ("s1_ms", pa.int32(), "Sector 1 time, ms"),
        ("s2_ms", pa.int32(), "Sector 2 time, ms"),
        ("s3_ms", pa.int32(), "Sector 3 time, ms"),
        ("i1_kph", pa.int16(), "Speed at intermediate 1, km/h"),
        ("i2_kph", pa.int16(), "Speed at intermediate 2, km/h"),
        ("st_kph", pa.int16(), "Speed trap, km/h"),
        ("start_utc", pa.string(), "Approximate lap start (OpenF1 date_start; 2018-2022: TracingInsights lap start), ISO-8601 UTC"),
        ("is_pit_out", pa.bool_(), "Out lap (leaves the pits)"),
        ("is_pit_in", pa.bool_(), "In lap (enters the pits)"),
        ("stint", pa.int8(), "Stint number"),
        ("compound", pa.string(), "SOFT MEDIUM HARD INTERMEDIATE WET"),
        ("tyre_age", pa.int16(), "Tyre age in laps (including laps before the stint when known)"),
        ("track_status", pa.string(), "green yellow vsc sc red (worst status that touched the lap)"),
        ("position", pa.int8(), "Running position at the end of the lap (race and sprint)"),
        ("gap_ahead_ms", pa.int32(), "Gap to the car in front at the end of the lap (race and sprint; 2018-2022: derived from the line-crossing times of consecutive positions)"),
        ("is_clean_air", pa.bool_(), "Gap ahead above 2 s"),
        ("is_valid", pa.bool_(), "Representative timed lap: no in/out lap, not lap 1 of a race, green or yellow flag"),
        ("deleted_by_stewards", pa.bool_(), "Lap time deleted by the stewards (2018-2022: from the race control messages; later seasons: not yet read)"),
        ("quality_flags", pa.string(), "Comma separated flags: pit_out pit_in lap1 sc vsc red yellow slow (2018-2022 also: deleted inaccurate)"),
    ],
    "sessions/stints": [
        ("session_id", pa.string(), "Session id, e.g. 2026-23-R"),
        ("driver", pa.string(), "Three-letter driver code"),
        ("stint", pa.int8(), "Stint number, starting at 1"),
        ("lap_start", pa.int16(), "First lap of the stint"),
        ("lap_end", pa.int16(), "Last lap of the stint"),
        ("compound", pa.string(), "Tyre compound: SOFT, MEDIUM, HARD, INTERMEDIATE, WET"),
        ("tyre_age_start", pa.int16(), "Laps already on the tyre at the start of the stint"),
    ],
    "sessions/pit": [
        ("session_id", pa.string(), "Session id, e.g. 2026-23-R"),
        ("driver", pa.string(), "Three-letter driver code"),
        ("lap", pa.int16(), "Lap in which the car entered the pit lane"),
        ("lane_ms", pa.int32(), "Time spent in the pit lane (entry to exit), ms"),
        ("stop_ms", pa.int32(), "Stationary time, ms (when reported)"),
        ("date_utc", pa.string(), "Pit lane entry time, ISO-8601 UTC"),
    ],
    "sessions/weather": [
        ("session_id", pa.string(), "Session id, e.g. 2026-23-R"),
        ("date_utc", pa.string(), "Sample time, ISO-8601 UTC (about one per minute)"),
        ("air_temp_c", pa.float32(), "Air temperature, degrees Celsius"),
        ("track_temp_c", pa.float32(), "Track surface temperature, degrees Celsius"),
        ("humidity_pct", pa.float32(), "Relative humidity, %"),
        ("pressure_mbar", pa.float32(), "Air pressure, millibar"),
        ("wind_speed_ms", pa.float32(), "Wind speed, metres per second"),
        ("wind_dir_deg", pa.int16(), "Wind direction, degrees (0-359)"),
        ("rainfall", pa.bool_(), "True when it was raining at the sample time"),
    ],
    "sessions/race_control": [
        ("session_id", pa.string(), "Session id, e.g. 2026-23-R"),
        ("date_utc", pa.string(), "Message time, ISO-8601 UTC"),
        ("lap", pa.int16(), "Lap the message refers to (null outside the race)"),
        ("driver", pa.string(), "Driver code when the message concerns one driver"),
        ("category", pa.string(), "Flag, SafetyCar, Drs, CarEvent, Other, ..."),
        ("flag", pa.string(), "Flag colour or state: GREEN, YELLOW, DOUBLE YELLOW, RED, CHEQUERED, CLEAR, ..."),
        ("scope", pa.string(), "Track, Sector or Driver"),
        ("sector", pa.int8(), "Track sector the message refers to (1-3)"),
        ("message", pa.string(), "Race Control message text"),
    ],
    "sessions/overtakes": [
        ("session_id", pa.string(), "Session id, e.g. 2026-23-R"),
        ("date_utc", pa.string(), "Time of the pass, ISO-8601 UTC"),
        ("overtaking", pa.string(), "Driver code of the car that passed"),
        ("overtaken", pa.string(), "Driver code of the car that was passed"),
        ("position", pa.int8(), "Position taken"),
    ],
    "sessions/results": [
        ("session_id", pa.string(), "Session id, e.g. 2026-23-R"),
        ("position", pa.int8(), "Classified position (null when not classified)"),
        ("driver", pa.string(), "Three-letter driver code"),
        ("team_id", pa.string(), "f1db constructor id"),
        ("laps", pa.int16(), "Laps completed"),
        ("points", pa.float32(), "Championship points scored in the session"),
        ("dnf", pa.bool_(), "True when the driver did not finish"),
        ("dns", pa.bool_(), "True when the driver did not start"),
        ("dsq", pa.bool_(), "True when the driver was disqualified"),
        ("duration_ms", pa.int32(), "Race time or best qualifying time"),
        ("gap_ms", pa.int32(), "Gap to the leader"),
        ("q1_ms", pa.int32(), "Best Q1 time, ms (qualifying sessions)"),
        ("q2_ms", pa.int32(), "Best Q2 time, ms (qualifying sessions)"),
        ("q3_ms", pa.int32(), "Best Q3 time, ms (qualifying sessions)"),
    ],
    "sessions/drivers": [
        ("session_id", pa.string(), "Session id, e.g. 2026-23-R"),
        ("driver", pa.string(), "Three-letter code"),
        ("driver_number", pa.int16(), "Car number used in the session"),
        ("full_name", pa.string(), "Driver name as OpenF1 prints it"),
        ("team_name", pa.string(), "Team name as OpenF1 prints it"),
        ("team_id", pa.string(), "f1db constructor id (see data_contracts/team_name_map.yaml)"),
        ("team_colour", pa.string(), "Hex colour without #"),
        ("headshot_url", pa.string(), "Portrait URL published by OpenF1 (hot-linked, may disappear)"),
        ("country_code", pa.string(), "Three-letter country code published by OpenF1"),
    ],
    "telemetry": [
        ("driver", pa.string(), "Three-letter driver code"),
        ("lap", pa.int16(), "Lap number"),
        ("d_m", pa.int32(), "Distance along the lap, metres (10 m grid, scaled to the reference length)"),
        ("t_ms", pa.int32(), "Elapsed time since the start of the lap, ms"),
        ("speed_kph", pa.int16(), "Speed, km/h"),
        ("rpm", pa.int16(), "Engine speed, revolutions per minute"),
        ("gear", pa.int8(), "0 = neutral"),
        ("throttle", pa.int8(), "0-100 %"),
        ("brake", pa.int8(), "0 or 1 (OpenF1 reports 0/100 and sometimes 104)"),
        ("drs", pa.int8(), "DRS raw code (null from 2026: DRS no longer exists)"),
        ("x", pa.int32(), "Track X coordinate (OpenF1 location frame)"),
        ("y", pa.int32(), "Track Y coordinate"),
        ("z", pa.int32(), "Track Z coordinate"),
    ],
}


def schema(name: str) -> pa.Schema:
    """Return the PyArrow schema registered under `name` (e.g. 'sessions/laps')."""
    return pa.schema([pa.field(n, t, metadata={"description": d}) for n, t, d in _COLS[name]])


def descriptions(name: str) -> dict[str, str]:
    """Column descriptions for the data dictionary."""
    return {n: d for n, _t, d in _COLS[name]}


def all_names() -> list[str]:
    return list(_COLS)
