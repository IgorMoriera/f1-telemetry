"""Hugging Face synchronisation: download previous state, publish changes as ONE atomic commit.

The token is read from the HF_TOKEN environment variable (GitHub Actions secret) or from the
local Hugging Face login. It is never logged or written to disk by this code.
"""

from __future__ import annotations

import json
from pathlib import Path

from huggingface_hub import CommitOperationAdd, CommitOperationDelete, HfApi, hf_hub_download

from . import config
from .store import sha256_file


def _api() -> HfApi:
    return HfApi()


def remote_manifest(repo_id: str | None = None) -> dict:
    """Fetch manifest.json from the dataset (empty dict if it does not exist yet)."""
    repo_id = repo_id or config.HF_REPO_ID
    try:
        path = hf_hub_download(repo_id, "manifest.json", repo_type="dataset", force_download=True)
    except Exception:  # first publish: nothing there yet
        return {}
    return json.loads(Path(path).read_text(encoding="utf-8"))


def pull(patterns: list[str], root: Path | None = None, repo_id: str | None = None) -> None:
    """Download only the files matching `patterns` (glob) into the local data dir.

    Incremental runs use this to get the previous tables (dimensions, laps of earlier rounds)
    without fetching the heavy telemetry files.
    """
    from huggingface_hub import snapshot_download

    root = root or config.DATA_DIR
    root.mkdir(parents=True, exist_ok=True)
    snapshot_download(
        repo_id or config.HF_REPO_ID,
        repo_type="dataset",
        allow_patterns=patterns,
        local_dir=str(root),
    )


def upload_file(rel_path: str, message: str, root: Path | None = None, repo_id: str | None = None) -> str:
    """Commit one file by itself, without touching the manifest (for files with a schedule of their own)."""
    info = _api().upload_file(
        path_or_fileobj=str((root or config.DATA_DIR) / rel_path),
        path_in_repo=rel_path,
        repo_id=repo_id or config.HF_REPO_ID,
        repo_type="dataset",
        commit_message=message,
    )
    return info.commit_url


def publish(
    root: Path | None = None,
    repo_id: str | None = None,
    message: str = "Data update",
    delete_missing: bool = False,
) -> str | None:
    """Upload every local file whose SHA-256 differs from the remote manifest, in a single commit.

    Returns the commit URL, or None when nothing changed.
    """
    root = root or config.DATA_DIR
    repo_id = repo_id or config.HF_REPO_ID
    remote = remote_manifest(repo_id).get("files", {})

    ops: list = []
    local_paths: set[str] = set()
    for p in sorted(root.rglob("*")):
        if not p.is_file() or ".cache" in p.parts:
            continue
        rel = p.relative_to(root).as_posix()
        if rel.startswith(config.SELF_PUBLISHED):
            continue
        local_paths.add(rel)
        if rel == "manifest.json":
            ops.append(CommitOperationAdd(path_in_repo=rel, path_or_fileobj=str(p)))
            continue
        # Skip files that are identical on the remote side (manifest holds their hashes).
        if rel in remote and remote[rel].get("sha256") == sha256_file(p):
            continue
        ops.append(CommitOperationAdd(path_in_repo=rel, path_or_fileobj=str(p)))

    if delete_missing:
        for rel in remote:
            if rel not in local_paths:
                ops.append(CommitOperationDelete(path_in_repo=rel))

    # Only the manifest changed (it always differs because of the timestamp): nothing to publish.
    if all(getattr(o, "path_in_repo", "") == "manifest.json" for o in ops):
        return None

    info = _api().create_commit(
        repo_id=repo_id,
        repo_type="dataset",
        operations=ops,
        commit_message=message,
    )
    return info.commit_url
