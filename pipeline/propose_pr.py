"""Create a content branch & GitHub PR from validated extraction candidates (never auto-merges)."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from datetime import date
from pathlib import Path

from pipeline.episodes import format_episode_code
from pipeline.paths import CONTENT_DIR, RAW_DIR, ROOT_DIR, RUNS_DIR
from pipeline.schema import EpisodeExtraction, EpisodeRecord, PublishedDigest, RawEpisode
from pipeline.validate import validate_content_tree


def _infer_primary_pillar(extraction: EpisodeExtraction) -> str:
    counts: dict[str, int] = {}
    for claim in extraction.claims:
        counts[claim.pillar] = counts.get(claim.pillar, 0) + 1
    if not counts:
        return "world"
    return max(counts, key=lambda k: counts[k])


def _infer_guest(raw: RawEpisode) -> str:
    if "|" in raw.title:
        parts = [p.strip() for p in raw.title.split("|") if p.strip()]
        for part in reversed(parts):
            if "raj shamani" not in part.lower() and not part.upper().startswith("FO"):
                return part[:80]
    return "Guest"


def stage_episode_digest(raw: RawEpisode, extraction: EpisodeExtraction, content_dir: Path = CONTENT_DIR) -> Path:
    """Write validated episode metadata and digest draft into content/."""
    ep_no = raw.episode_no
    if ep_no is None:
        raise ValueError(f"Video {raw.video_id} has no FO episode number; triage manually.")

    episodes_file = content_dir / "episodes.json"
    episodes = json.loads(episodes_file.read_text(encoding="utf-8")) if episodes_file.exists() else []
    by_vid = {row["video_id"]: row for row in episodes}

    pillar = _infer_primary_pillar(extraction)
    guest = _infer_guest(raw)
    ep_record = EpisodeRecord(
        video_id=raw.video_id,
        episode_no=ep_no,
        title=raw.title,
        guest=guest,
        published_at=raw.published_at,
        duration_s=raw.duration_s,
        caption_lang=raw.caption_lang,
        digest_status="published",
        pillar=pillar,  # type: ignore[arg-type]
        chapters=raw.chapters,
    )
    by_vid[raw.video_id] = ep_record.model_dump(mode="json")
    sorted_eps = sorted(by_vid.values(), key=lambda r: r["episode_no"], reverse=True)
    episodes_file.write_text(json.dumps(sorted_eps, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    digests_dir = content_dir / "digests"
    digests_dir.mkdir(parents=True, exist_ok=True)
    digest_path = digests_dir / f"{format_episode_code(ep_no)}.json"
    published = PublishedDigest(
        episode_no=ep_no,
        video_id=raw.video_id,
        title=raw.title,
        guest=guest,
        published_at=raw.published_at,
        duration_s=raw.duration_s,
        pillar=pillar,  # type: ignore[arg-type]
        takeaways=extraction.digest.takeaways,
        one_action=extraction.digest.one_action,
        best_moments=extraction.digest.best_moments,
        watch_if=extraction.digest.watch_if,
        skip_if=extraction.digest.skip_if,
        has_market_views=extraction.digest.has_market_views,
        has_medical_content=extraction.digest.has_medical_content,
        fact_card_text=extraction.digest.fact_card_text,
        last_reviewed=date.today(),
    )
    digest_path.write_text(published.model_dump_json(indent=2) + "\n", encoding="utf-8")
    return digest_path


def render_pr_summary(codes: list[str], warnings: list[str]) -> str:
    warn_lines = "\n".join(f"- {w}" for w in warnings) if warnings else "- None"
    return (
        f"## Digest Candidate: {', '.join(codes)}\n\n"
        f"### Automated Lint Warnings\n{warn_lines}\n\n"
        f"### Reviewer Checklist (§6)\n"
        f"- [ ] Evidence chips accurate (`research` / `practitioner` / `personal_story` / `belief_practice` / `contested`)\n"
        f"- [ ] Timestamps land cleanly on the referenced claim\n"
        f"- [ ] No medical doses and no buy/sell/target-price calls\n"
        f"- [ ] Safety card linked on any confrontation/boundary script\n"
        f"- [ ] Non-English lines marked `translated` with original span (<= 200 chars)\n"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Stage extraction run outputs into content/ on a PR branch.")
    parser.add_argument("run_id", help="Run hash folder inside private/runs/")
    parser.add_argument("video_ids", nargs="+")
    parser.add_argument("--create-pr", action="store_true", help="Commit to branch, push, and open GitHub PR (never merges)")
    args = parser.parse_args()

    run_dir = RUNS_DIR / args.run_id
    staged_codes: list[str] = []
    for vid in args.video_ids:
        raw = RawEpisode.model_validate_json((RAW_DIR / f"{vid}.json").read_text(encoding="utf-8"))
        ext = EpisodeExtraction.model_validate_json((run_dir / f"{vid}.json").read_text(encoding="utf-8"))
        stage_episode_digest(raw, ext)
        if raw.episode_no:
            staged_codes.append(format_episode_code(raw.episode_no))

    errors, warnings = validate_content_tree()
    if errors:
        for e in errors:
            print(f"ERROR: {e}", file=sys.stderr)
        return 1

    summary = render_pr_summary(staged_codes, warnings)
    print(summary)

    if args.create_pr:
        branch = f"content/digest-{'-'.join(staged_codes).lower()}"
        subprocess.run(["git", "-C", str(ROOT_DIR), "checkout", "-b", branch], check=True)
        subprocess.run(["git", "-C", str(ROOT_DIR), "add", "content/"], check=True)
        subprocess.run(
            ["git", "-C", str(ROOT_DIR), "commit", "-m", f"content: stage {', '.join(staged_codes)}"],
            check=True,
        )
        subprocess.run(["git", "-C", str(ROOT_DIR), "push", "-u", "origin", branch], check=True)
        subprocess.run(
            [
                "gh",
                "pr",
                "create",
                "--title",
                f"Digest {', '.join(staged_codes)}",
                "--body",
                summary,
            ],
            cwd=str(ROOT_DIR),
            check=True,
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
