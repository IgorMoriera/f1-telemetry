"""Central configuration: repository ids, local paths, and polite rate limits.

Everything here can be overridden with environment variables so that the same
code runs on a laptop and inside GitHub Actions.
"""

from __future__ import annotations

import os
from pathlib import Path

from . import __version__

# Hugging Face dataset that stores every Parquet file (the "system of record").
HF_REPO_ID = os.environ.get("F1LAB_HF_REPO", "Igor-Moreira/f1-lab-data")

# Local work area. Raw downloads and Parquet outputs live here and are never committed to Git.
DATA_DIR = Path(os.environ.get("F1LAB_DATA_DIR", Path.home() / ".f1lab" / "data"))
RAW_DIR = DATA_DIR.parent / "raw"

# Folders published on their own schedule by their own command: the data manifest and `publish` leave them alone.
SELF_PUBLISHED = ("news/",)

# Semantic version of the table layout. The web app refuses an unknown MAJOR version.
SCHEMA_VERSION = "1.0.0"
PIPELINE_VERSION = __version__

# Generic client name: it identifies the kind of client without exposing personal details.
USER_AGENT = f"f1lab-pipeline/{__version__} (open-source F1 analytics; non-commercial)"

OPENF1_BASE = "https://api.openf1.org/v1"
JOLPICA_BASE = "https://api.jolpi.ca/ergast/f1"
MULTIVIEWER_BASE = "https://api.multiviewer.app/api/v1"
F1DB_RELEASE_API = "https://api.github.com/repos/f1db/f1db/releases/latest"
FIA_BASE = "https://www.fia.com"

# Minimum seconds between two requests to the same host (OpenF1 returns HTTP 429 on bursts).
MIN_INTERVAL = {
    "api.openf1.org": 0.35,
    "api.jolpi.ca": 0.5,
    "api.multiviewer.app": 0.5,
    "www.fia.com": 10.0,  # robots.txt declares Crawl-delay: 10
    "api.github.com": 0.5,
    "raw.githubusercontent.com": 0.02,  # TracingInsights files: thousands of small downloads, run in parallel
}

# Telemetry grid: one sample every 10 metres along the lap.
TELEMETRY_STEP_M = 10

# First season covered by OpenF1 (free historical access). Earlier seasons (2018-2022) come from TracingInsights.
OPENF1_FIRST_YEAR = 2023


def ensure_dirs() -> None:
    """Create the local work directories if they do not exist yet."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    RAW_DIR.mkdir(parents=True, exist_ok=True)
