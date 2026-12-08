"""Parquet writer and manifest builder.

Design notes (all measured on real telemetry):
* zstd at a high level + DELTA_BINARY_PACKED for integer series gives ~2x smaller files than the defaults.
* Tables are sorted by the columns the browser filters on, so min/max row-group statistics let
  DuckDB-WASM skip whole row groups when it reads a remote file with HTTP range requests.
"""

from __future__ import annotations

import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

from . import config


def _is_integer(t: pa.DataType) -> bool:
    return pa.types.is_integer(t)


def write_table(
    df: pd.DataFrame,
    rel_path: str,
    *,
    schema: pa.Schema | None = None,
    sort_by: list[str] | None = None,
    row_group_size: int = 200_000,
    root: Path | None = None,
) -> dict:
    """Write `df` as Parquet under `root/rel_path` and return its manifest entry.

    `schema` (when given) fixes column order and types, so the output never drifts with the input.
    """
    root = root or config.DATA_DIR
    path = root / rel_path
    path.parent.mkdir(parents=True, exist_ok=True)

    if sort_by:
        df = df.sort_values(sort_by, kind="stable", na_position="last")
    table = pa.Table.from_pandas(df, preserve_index=False)
    if schema is not None:
        table = _conform(table, schema)

    int_cols = [f.name for f in table.schema if _is_integer(f.type)]
    other_cols = [f.name for f in table.schema if not _is_integer(f.type)]
    # Integers use delta encoding (needs dictionary off for those columns); text keeps its dictionary.
    pq.write_table(
        table,
        path,
        compression="zstd",
        compression_level=9,
        use_dictionary=other_cols,
        column_encoding={c: "DELTA_BINARY_PACKED" for c in int_cols},
        row_group_size=row_group_size,
        write_statistics=True,
        data_page_version="2.0",
    )
    return file_entry(path, root)


def _conform(table: pa.Table, schema: pa.Schema) -> pa.Table:
    """Reorder/cast columns to `schema`; missing columns become null, extras are dropped."""
    cols = []
    for field in schema:
        if field.name in table.column_names:
            col = table.column(field.name)
            if col.type != field.type:
                col = col.cast(field.type, safe=False)
        else:
            col = pa.nulls(table.num_rows, type=field.type)
        cols.append(col)
    return pa.Table.from_arrays(cols, schema=schema)


def sha256_file(path: Path) -> str:
    """Streaming SHA-256 of a file."""
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def file_entry(path: Path, root: Path) -> dict:
    """Manifest entry (bytes, rows, sha256) for one Parquet file."""
    rows = pq.ParquetFile(path).metadata.num_rows if path.suffix == ".parquet" else None
    return {"bytes": path.stat().st_size, "rows": rows, "sha256": sha256_file(path)}


def build_manifest(root: Path | None = None, extra: dict | None = None, keep: dict | None = None) -> dict:
    """Scan `root` and build manifest.json content (schema version, freshness, per-file hashes).

    `keep` is the file map of the previous publication. Incremental CI runs download only part of the
    dataset (no telemetry), so entries of files that are not on disk are carried over unchanged;
    otherwise the manifest would forget files that still exist on Hugging Face.
    """
    root = root or config.DATA_DIR
    files: dict[str, dict] = dict(keep or {})
    for p in sorted(root.rglob("*")):
        if ".cache" in p.parts:  # download bookkeeping of huggingface_hub
            continue
        if p.is_file() and p.suffix in {".parquet", ".json"} and p.name != "manifest.json":
            rel = p.relative_to(root).as_posix()
            if not rel.startswith(config.SELF_PUBLISHED):
                files[rel] = file_entry(p, root)
    manifest = {
        "schema_version": config.SCHEMA_VERSION,
        "pipeline_version": config.PIPELINE_VERSION,
        "generated_at": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "files": files,
    }
    if extra:
        manifest.update(extra)
    return manifest


def write_manifest(root: Path | None = None, extra: dict | None = None, keep: dict | None = None) -> dict:
    """Build and save manifest.json at the root of the data directory."""
    root = root or config.DATA_DIR
    manifest = build_manifest(root, extra, keep)
    (root / "manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    return manifest


def read_table(rel_path: str, root: Path | None = None) -> pd.DataFrame:
    """Read a Parquet file written by this module (empty frame if it does not exist)."""
    path = (root or config.DATA_DIR) / rel_path
    return pd.read_parquet(path) if path.exists() else pd.DataFrame()


def write_json(obj: object, rel_path: str, root: Path | None = None) -> None:
    """Write compact UTF-8 JSON (used for the small 'hot' files read by the home page)."""
    path = (root or config.DATA_DIR) / rel_path
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
