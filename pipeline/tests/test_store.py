"""Parquet writer, manifest and the small helpers around them."""

from __future__ import annotations

import json

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

from f1lab import hot, store
from f1lab.sources.f1db import fill_knockout_best

SCHEMA = pa.schema([("year", pa.int16()), ("driver", pa.string()), ("lap_ms", pa.int32())])


def test_write_table_sorts_and_conforms_to_the_schema(data_dir):
    df = pd.DataFrame({"driver": ["VER", "NOR", "HAM"], "year": [2026, 2025, 2026], "extra": [1, 2, 3]})
    entry = store.write_table(df, "sessions/laps/test.parquet", schema=SCHEMA, sort_by=["year", "driver"])
    back = pq.read_table(data_dir / "sessions/laps/test.parquet")
    assert back.schema.names == ["year", "driver", "lap_ms"]  # extra column dropped, missing one added
    assert back.schema.field("year").type == pa.int16()
    assert back["lap_ms"].null_count == 3
    assert back["driver"].to_pylist() == ["NOR", "HAM", "VER"]  # sorted by (year, driver)
    assert entry["rows"] == 3 and entry["bytes"] > 0 and len(entry["sha256"]) == 64


def test_read_table_of_a_missing_file_is_empty(data_dir):
    assert store.read_table("nope.parquet").empty


def test_file_hash_is_stable_for_identical_content(data_dir):
    df = pd.DataFrame({"year": [2026], "driver": ["VER"], "lap_ms": [90_000]})
    a = store.write_table(df, "a.parquet", schema=SCHEMA)
    b = store.write_table(df, "b.parquet", schema=SCHEMA)
    assert a["sha256"] == b["sha256"]  # publish relies on this to upload only what changed


def test_manifest_lists_files_and_ignores_the_download_cache(data_dir):
    store.write_table(pd.DataFrame({"year": [2026], "driver": ["VER"], "lap_ms": [1]}), "x/y.parquet", schema=SCHEMA)
    store.write_json({"a": 1}, "hot/current.json")
    (data_dir / ".cache" / "huggingface").mkdir(parents=True)
    (data_dir / ".cache" / "huggingface" / "junk.json").write_text("{}")
    manifest = store.write_manifest()
    assert set(manifest["files"]) == {"x/y.parquet", "hot/current.json"}
    assert json.loads((data_dir / "manifest.json").read_text())["files"].keys() == manifest["files"].keys()


def test_manifest_keeps_entries_of_files_that_are_not_on_disk(data_dir):
    """Incremental CI runs do not download telemetry; the manifest must still list it."""
    store.write_json({"a": 1}, "hot/current.json")
    remote = {
        "telemetry/2026/01_x/R.parquet": {"bytes": 10, "rows": 5, "sha256": "aa"},
        "hot/current.json": {"bytes": 1, "rows": None, "sha256": "stale"},
    }
    manifest = store.write_manifest(keep=remote)
    assert "telemetry/2026/01_x/R.parquet" in manifest["files"]
    assert manifest["files"]["hot/current.json"]["sha256"] != "stale"  # what is on disk wins


def test_fill_knockout_best_uses_the_fastest_knockout_time():
    q = pd.DataFrame(
        {
            "q1_ms": pd.array([90_000, 91_000, 92_000, pd.NA], dtype="Int32"),
            "q2_ms": pd.array([89_500, pd.NA, pd.NA, pd.NA], dtype="Int32"),
            "q3_ms": pd.array([89_000, pd.NA, pd.NA, pd.NA], dtype="Int32"),
            "best_ms": pd.array([pd.NA, pd.NA, 91_500, pd.NA], dtype="Int32"),
        }
    )
    out = fill_knockout_best(q)
    assert out["best_ms"].tolist()[:3] == [89_000, 91_000, 91_500]  # an existing value is never overwritten
    assert pd.isna(out["best_ms"].iloc[3])  # no time at all stays empty


def test_hot_keeps_its_timestamp_when_nothing_changed(data_dir, monkeypatch):
    stamps = iter(["2026-12-06T10:00:00Z", "2026-12-06T13:00:00Z", "2026-12-06T16:00:00Z"])
    content = {"season": 2026, "rounds_done": 23}
    monkeypatch.setattr(hot, "build_current", lambda year=None: {**content, "last_update": next(stamps)})
    monkeypatch.setattr(hot, "build_dims", lambda: {})
    monkeypatch.setattr(hot, "build_sessions", lambda: {})

    def stored() -> dict:
        return json.loads((data_dir / "hot" / "current.json").read_text())

    hot.write_hot()
    assert stored()["last_update"] == "2026-12-06T10:00:00Z"
    hot.write_hot()  # same data: the file must stay byte-identical so that publish uploads nothing
    assert stored()["last_update"] == "2026-12-06T10:00:00Z"
    content["rounds_done"] = 24
    hot.write_hot()
    assert stored()["last_update"] == "2026-12-06T16:00:00Z" and stored()["rounds_done"] == 24
