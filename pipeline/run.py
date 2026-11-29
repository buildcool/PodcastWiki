"""Orchestrator: python pipeline/run.py FO590 [FO591 ...] = fetch -> extract -> validate -> propose_pr."""

from __future__ import annotations

import argparse
import sys

from pipeline.extract import DEFAULT_MODEL, compute_run_hash, run_batch
from pipeline.fetch import fetch_video, resolve_episode_codes, upgrade_yt_dlp
from pipeline.paths import RAW_DIR
from pipeline.propose_pr import render_pr_summary, stage_episode_digest
from pipeline.schema import EpisodeExtraction, RawEpisode
from pipeline.validate import validate_content_tree


def main() -> int:
    parser = argparse.ArgumentParser(description="End-to-end local episode pipeline.")
    parser.add_argument("codes", nargs="+", help="Episode codes (FO590) or YouTube video IDs")
    parser.add_argument("--model", default=DEFAULT_MODEL)
    parser.add_argument("--skip-extract", action="store_true", help="Only fetch raw metadata and captions")
    parser.add_argument("--create-pr", action="store_true", help="Open a GitHub PR after validation")
    args = parser.parse_args()

    upgrade_yt_dlp()

    code_list = [c for c in args.codes if c.upper().startswith("FO") or c.upper().startswith("F0")]
    vid_list = [c for c in args.codes if c not in code_list]

    if code_list:
        resolved = resolve_episode_codes(code_list)
        vid_list.extend(resolved.values())

    if not vid_list:
        print("No matching video IDs resolved.", file=sys.stderr)
        return 1

    for vid in vid_list:
        fetch_video(vid)

    if args.skip_extract:
        print(f"Fetched raw episodes: {vid_list}")
        return 0

    run_dir = run_batch(vid_list, model=args.model)
    run_hash = compute_run_hash(args.model)
    staged_codes: list[str] = []
    for vid in vid_list:
        raw = RawEpisode.model_validate_json((RAW_DIR / f"{vid}.json").read_text(encoding="utf-8"))
        ext = EpisodeExtraction.model_validate_json((run_dir / f"{vid}.json").read_text(encoding="utf-8"))
        stage_episode_digest(raw, ext)
        if raw.episode_no:
            staged_codes.append(f"FO{raw.episode_no}")

    errors, warnings = validate_content_tree()
    if errors:
        for e in errors:
            print(f"ERROR: {e}", file=sys.stderr)
        return 1

    print(render_pr_summary(staged_codes, warnings))
    print(f"Completed run {run_hash}. Stage/PR ready.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
