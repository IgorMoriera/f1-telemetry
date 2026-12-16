"""Command line entry point: `f1lab <command>`.

Typical flow of one data update (see .github/workflows/data-update.yml):
    f1lab pull        # previous state from Hugging Face (incremental runs)
    f1lab base        # f1db -> dimensions + history
    f1lab fia         # FIA decision documents (links + penalties)
    f1lab sessions    # OpenF1 -> laps, stints, pit, weather, race control, ...
    f1lab telemetry   # OpenF1 car_data/location -> distance-aligned telemetry
    f1lab hot         # small JSON files read by the home page
    f1lab validate    # quality gate
    f1lab publish     # one atomic commit on Hugging Face
"""

from __future__ import annotations

import argparse
import sys

from . import config
from .store import write_manifest, write_table


def cmd_base(args: argparse.Namespace) -> None:
    """Download the latest f1db release and write dim/ + history/ tables."""
    from .sources import f1db

    config.ensure_dirs()
    zip_path, tag = f1db.fetch_release()
    print(f"f1db release {tag} -> {zip_path.name}")
    tables = f1db.load_tables(zip_path)
    built = f1db.build_all(tables, tag)
    meta = built.pop("_meta")
    for rel, df in built.items():
        sort = {
            "history/results.parquet": ["year", "round", "session", "position"],
            "history/qualifying.parquet": ["year", "round", "session", "position"],
            "history/practice.parquet": ["year", "round", "session", "position"],
            "history/pitstops.parquet": ["year", "round", "driver_id", "stop"],
            "history/grid.parquet": ["year", "round", "grid"],
            "history/fastest_laps.parquet": ["year", "round", "position"],
            "history/standings_drivers.parquet": ["year", "round", "position"],
            "history/standings_constructors.parquet": ["year", "round", "position"],
            "dim/races.parquet": ["year", "round"],
        }.get(rel)
        entry = write_table(df, rel, sort_by=sort, row_group_size=100_000)
        print(f"  {rel:48s} {len(df):>8,d} rows  {entry['bytes'] / 1024:>8.1f} KB")
    from .store import write_json

    write_json(meta.iloc[0].to_dict(), "dim/f1db_release.json")


def cmd_sessions(args: argparse.Namespace) -> None:
    """OpenF1 -> session tables (laps, stints, pit, weather, race control, overtakes, results)."""
    from .ingest import ingest_sessions

    n = ingest_sessions(args.years, args.rounds, args.force, args.max_sessions)
    print(f"ingested {n} sessions")


def cmd_telemetry(args: argparse.Namespace) -> None:
    """OpenF1 car_data/location -> distance-aligned telemetry files."""
    from .ingest import ingest_telemetry

    n = ingest_telemetry(args.years, args.rounds, args.types, args.force, args.max_sessions)
    print(f"built telemetry for {n} sessions")


def cmd_pull(args: argparse.Namespace) -> None:
    """Download the previous state from Hugging Face (incremental runs start from it)."""
    from . import hf_sync

    config.ensure_dirs()
    hf_sync.pull(args.patterns)
    print(f"pulled {', '.join(args.patterns)} into {config.DATA_DIR}")


def cmd_fia(args: argparse.Namespace) -> None:
    """Index the FIA decision documents of a season (links only) and read new stewards' decisions."""
    from .sources import fia

    config.ensure_dirs()
    for year in args.years:
        doc = fia.build_year(year, parse_pdfs=not args.no_pdfs, max_pdfs=args.max_pdfs, refresh_days=args.refresh_days, force=args.force)
        path = fia.write_year(doc)
        docs_n = sum(len(e["docs"]) for e in doc["events"])
        pens = sum(1 for e in doc["events"] for d in e["docs"] if d["penalty"])
        print(f"{year}: {len(doc['events'])} events, {docs_n} documents, {pens} penalties -> {path.name}")


def cmd_regs(args: argparse.Namespace) -> None:
    """Index every published edition of the FIA Formula 1 regulations (titles and links only)."""
    from .sources import regs

    config.ensure_dirs()
    doc = regs.build()
    path = regs.write(doc)
    seasons = sorted({e["season"] for e in doc["editions"] if e["season"]})
    print(f"{len(doc['editions'])} editions, seasons {seasons[0]}-{seasons[-1]} -> {path.name}")


def cmd_tracks(args: argparse.Namespace) -> None:
    """Circuit outlines, sectors and corners from telemetry + MultiViewer."""
    from . import tracks

    print(f"built {tracks.build_all(args.years or None)} track files")


def cmd_hot(args: argparse.Namespace) -> None:
    """Build hot/current.json (+ data dictionary) read by the home page."""
    from . import docs
    from .hot import write_hot

    doc = write_hot(args.year)
    docs.write_json_dictionary()
    print(f"hot/current.json: season {doc['season']} {doc['status']} ({doc['rounds_done']}/{doc['rounds_total']})")


def cmd_calendar(args: argparse.Namespace) -> None:
    """Calendar of this season and the next, with session times (hot/calendar.json)."""
    from . import schedule

    doc = schedule.build()
    changed = schedule.write(doc)
    summary = ", ".join(f"{s['season']}: {sum(1 for e in s['events'] if not e['cancelled'])} rounds" for s in doc["seasons"])
    print(f"hot/calendar.json {'written' if changed else 'unchanged'} ({summary or 'nothing published yet'})")


def cmd_news(args: argparse.Namespace) -> None:
    """F1 headlines from the FIA and news sites' feeds (news/news.json), published on their own with --publish."""
    from . import hf_sync, news

    config.ensure_dirs()
    previous = news.read_previous()
    doc, problems, answered = news.build(previous)
    for problem in problems:
        print("WARN ", problem)
    if not answered:
        sys.exit("no feed answered: the previous headlines stay")
    changed = news.write(doc, previous)
    counts = ", ".join(f"{s['name']}: {sum(1 for i in doc['items'] if i['source'] == s['id'])}" for s in doc["sources"])
    print(f"{news.REL_PATH} {'written' if changed else 'unchanged'} ({counts})")
    if changed and args.publish:
        print(hf_sync.upload_file(news.REL_PATH, message=f"News {doc['generated_at']}"))


def cmd_validate(args: argparse.Namespace) -> None:
    """Quality gate. Exit code 1 when any check fails."""
    from . import hf_sync
    from .validate import validate

    remote = {} if args.offline else hf_sync.remote_manifest().get("files", {})
    rep = validate(remote)
    for w in rep.warnings:
        print("WARN ", w)
    for e in rep.errors:
        print("FAIL ", e)
    print(f"{rep.passed} checks passed, {len(rep.warnings)} warnings, {len(rep.errors)} failures")
    if rep.errors:
        sys.exit(1)


def cmd_docs(args: argparse.Namespace) -> None:
    """Write docs/data-dictionary.md from the schemas and files."""
    from pathlib import Path

    from . import docs

    target = Path(args.out)
    docs.write_markdown(target)
    print(f"wrote {target}")


def cmd_manifest(args: argparse.Namespace) -> None:
    """Rebuild manifest.json for the local data directory."""
    m = write_manifest()
    total = sum(f["bytes"] for f in m["files"].values())
    print(f"manifest: {len(m['files'])} files, {total / 1e6:.1f} MB")


def cmd_publish(args: argparse.Namespace) -> None:
    """Upload changed files to the Hugging Face dataset in one commit."""
    import shutil
    from pathlib import Path

    from . import hf_sync

    # The dataset card (README.md) is versioned in this repository and copied next to the data on every publish.
    shutil.copyfile(Path(__file__).parent / "templates" / "hf_README.md", config.DATA_DIR / "README.md")
    # Incremental runs hold only part of the dataset: keep the manifest entries of the files they did not download.
    write_manifest(keep=hf_sync.remote_manifest().get("files", {}))
    url = hf_sync.publish(message=args.message)
    print(url or "nothing to publish")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="f1lab", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("base", help="f1db -> dim/ + history/").set_defaults(func=cmd_base)
    for name, func, helptext in (("sessions", cmd_sessions, "OpenF1 -> session tables"),
                                 ("telemetry", cmd_telemetry, "OpenF1 -> aligned telemetry")):
        sp = sub.add_parser(name, help=helptext)
        sp.add_argument("--years", type=int, nargs="+", required=True)
        sp.add_argument("--rounds", type=int, nargs="*", default=None)
        sp.add_argument("--force", action="store_true")
        sp.add_argument("--max-sessions", type=int, default=None)
        if name == "telemetry":
            sp.add_argument("--types", nargs="+", default=["Q", "R", "SQ", "S"])
        sp.set_defaults(func=func)
    pp = sub.add_parser("pull", help="download files of the Hugging Face dataset (glob patterns)")
    pp.add_argument("patterns", nargs="+", help="e.g. dim/* history/* sessions/* fia/* tracks/* hot/*")
    pp.set_defaults(func=cmd_pull)
    fp = sub.add_parser("fia", help="FIA documents index (+ penalties read from the PDFs)")
    fp.add_argument("--years", type=int, nargs="+", required=True)
    fp.add_argument("--no-pdfs", action="store_true", help="index the list only, do not open any PDF")
    fp.add_argument("--max-pdfs", type=int, default=40, help="most PDFs to download in one run (10 s each)")
    fp.add_argument("--refresh-days", type=int, default=21, help="events older than this are not requested again")
    fp.add_argument("--force", action="store_true", help="ignore the previous output")
    fp.set_defaults(func=cmd_fia)
    sub.add_parser("regs", help="index of the FIA regulation editions (titles and links)").set_defaults(func=cmd_regs)
    hp = sub.add_parser("hot", help="hot/current.json for the home page")
    hp.add_argument("--year", type=int, default=None)
    hp.set_defaults(func=cmd_hot)
    sub.add_parser("calendar", help="race calendar of this season and the next").set_defaults(func=cmd_calendar)
    np_ = sub.add_parser("news", help="F1 headlines from the FIA and news sites' feeds")
    np_.add_argument("--publish", action="store_true", help="upload the file if the headlines changed")
    np_.set_defaults(func=cmd_news)
    vp = sub.add_parser("validate", help="quality gate before publishing")
    vp.add_argument("--offline", action="store_true", help="skip the comparison with the remote manifest")
    vp.set_defaults(func=cmd_validate)
    dp = sub.add_parser("docs", help="write the data dictionary markdown")
    dp.add_argument("--out", default="docs/data-dictionary.md")
    dp.set_defaults(func=cmd_docs)
    tp = sub.add_parser("tracks", help="circuit outlines + corners")
    tp.add_argument("--years", type=int, nargs="*", default=None)
    tp.set_defaults(func=cmd_tracks)
    sub.add_parser("manifest", help="rebuild manifest.json").set_defaults(func=cmd_manifest)
    p = sub.add_parser("publish", help="upload to Hugging Face")
    p.add_argument("--message", default="Data update")
    p.set_defaults(func=cmd_publish)
    args = parser.parse_args(argv)
    args.func(args)
    return 0


if __name__ == "__main__":
    sys.exit(main())
