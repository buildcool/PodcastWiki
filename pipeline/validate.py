"""Schema, timestamp-span, and safety/editorial validator for content/ and drafts."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Iterable

from rapidfuzz import fuzz

from pipeline.paths import CONTENT_DIR, RAW_DIR
from pipeline.schema import (
    CategoriesConfig,
    EpisodeRecord,
    Evidence,
    GoldenLine,
    GuestJourney,
    LearningTrack,
    Playbook,
    PublishedDigest,
    RawEpisode,
    SafetyConfig,
)

DOSAGE_RE = re.compile(r"\b\d+(?:\.\d+)?\s?(?:mg|mcg|iu|ml)\b", re.IGNORECASE)
MONEY_CALL_RE = re.compile(
    r"\b(?:buy|sell|target price|guaranteed return|multibagger|intraday|put option|call option)\b",
    re.IGNORECASE,
)


def verify_source_span(
    evidence: Evidence,
    raw_episode: RawEpisode | None,
    window_seconds: int = 45,
    min_score: int = 85,
) -> tuple[bool, int]:
    """Check whether source_span fuzzy-matches transcript text within ±window_seconds.

    Returns (matched, best_score).
    """
    if raw_episode is None or not raw_episode.segments:
        return False, 0

    lo = max(0.0, evidence.start_seconds - window_seconds)
    hi = evidence.start_seconds + window_seconds
    nearby_text = " ".join(
        seg.text for seg in raw_episode.segments if lo <= seg.start_seconds <= hi
    )
    if not nearby_text.strip():
        return False, 0

    score = int(fuzz.partial_ratio(evidence.source_span.lower(), nearby_text.lower()))
    return score >= min_score, score


def validate_evidence_item(
    ev: Evidence,
    episodes_by_id: dict[str, EpisodeRecord],
    raw_by_id: dict[str, RawEpisode],
    context_label: str,
    pillar: str | None = None,
) -> tuple[list[str], list[str]]:
    """Return (errors, warnings) for a single Evidence record."""
    errors: list[str] = []
    warnings: list[str] = []

    ep = episodes_by_id.get(ev.video_id)
    if ep is None:
        errors.append(f"{context_label}: unknown video_id '{ev.video_id}'")
    else:
        if ev.start_seconds >= ep.duration_s:
            errors.append(
                f"{context_label}: start_seconds {ev.start_seconds} >= duration_s {ep.duration_s}"
            )
        if ev.episode_no != ep.episode_no:
            errors.append(
                f"{context_label}: episode_no {ev.episode_no} != episode record {ep.episode_no}"
            )

    if ev.quote_type == "verbatim" and ev.source_lang != "en":
        errors.append(
            f"{context_label}: quote_type='verbatim' is only allowed when source_lang=='en'"
        )

    if pillar in ("money", "health") and ev.claim_type == "belief_practice":
        errors.append(
            f"{context_label}: claim_type='belief_practice' is forbidden in '{pillar}' playbooks"
        )

    if len(ev.source_span) > 200:
        errors.append(f"{context_label}: source_span exceeds 200 chars")

    raw_ep = raw_by_id.get(ev.video_id)
    if raw_ep is not None and ev.verification == "span_matched":
        matched, score = verify_source_span(ev, raw_ep)
        if not matched:
            errors.append(
                f"{context_label}: source_span failed ±45s transcript match "
                f"(score={score} < 85) for {ev.video_id}@{ev.start_seconds}s"
            )

    return errors, warnings


def lint_text_block(text: str, pillar: str, context_label: str) -> list[str]:
    """Produce non-fatal editorial review lints for health dosages and money calls."""
    warnings: list[str] = []
    if pillar == "health" and DOSAGE_RE.search(text):
        warnings.append(f"{context_label}: contains dosage-like pattern ({DOSAGE_RE.search(text).group(0)})")
    if pillar == "money" and MONEY_CALL_RE.search(text):
        warnings.append(f"{context_label}: contains market call language ({MONEY_CALL_RE.search(text).group(0)})")
    return warnings


def validate_playbook(
    pb: Playbook,
    episodes_by_id: dict[str, EpisodeRecord],
    raw_by_id: dict[str, RawEpisode],
) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []

    if pb.pillar == "world":
        errors.append(f"playbook/{pb.slug}: playbooks cannot use 'world' pillar")

    if len(pb.proof) < 2:
        errors.append(f"playbook/{pb.slug}: requires >= 2 proof items")
    if not any(p.verification in ("span_matched", "human_verified") for p in pb.proof):
        errors.append(f"playbook/{pb.slug}: requires >= 1 span_matched or human_verified proof item")

    if pb.tonight.type == "scorecard" and not (5 <= len(pb.tonight.questions) <= 7):
        errors.append(f"playbook/{pb.slug}: scorecard must have 5-7 questions")

    if pb.tonight.type == "fill_script":
        tones = {s.tone for s in pb.tonight.scripts}
        if tones != {"polite", "firm"}:
            errors.append(f"playbook/{pb.slug}: fill_script must have both polite and firm scripts")

    for idx, ev in enumerate(pb.proof):
        errs, warns = validate_evidence_item(
            ev, episodes_by_id, raw_by_id, f"playbook/{pb.slug}.proof[{idx}]", pillar=pb.pillar
        )
        errors.extend(errs)
        warnings.extend(warns)

    for idx, dis in enumerate(pb.disagreements):
        for side_name, side_ev in (("side_a", dis.side_a), ("side_b", dis.side_b)):
            errs, warns = validate_evidence_item(
                side_ev,
                episodes_by_id,
                raw_by_id,
                f"playbook/{pb.slug}.disagreements[{idx}].{side_name}",
                pillar=pb.pillar,
            )
            errors.extend(errs)
            warnings.extend(warns)

    combined_text = " ".join(
        [
            pb.their_words_en,
            pb.if_then,
            *pb.why_it_happens,
            pb.sprint.day1,
            pb.sprint.day3,
            pb.sprint.day7,
            pb.fact_card_text,
            *(s.template for s in pb.tonight.scripts),
        ]
    )
    warnings.extend(lint_text_block(combined_text, pb.pillar, f"playbook/{pb.slug}"))
    return errors, warnings


def validate_digest(
    dg: PublishedDigest,
    episodes_by_id: dict[str, EpisodeRecord],
    raw_by_id: dict[str, RawEpisode],
) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    label = f"digest/FO{dg.episode_no}"

    for idx, tk in enumerate(dg.takeaways):
        errs, warns = validate_evidence_item(
            tk.evidence, episodes_by_id, raw_by_id, f"{label}.takeaways[{idx}]", pillar=dg.pillar
        )
        errors.extend(errs)
        warnings.extend(warns)
        warnings.extend(lint_text_block(tk.text, dg.pillar, f"{label}.takeaways[{idx}]"))

    for idx, bm in enumerate(dg.best_moments):
        errs, warns = validate_evidence_item(
            bm, episodes_by_id, raw_by_id, f"{label}.best_moments[{idx}]", pillar=dg.pillar
        )
        errors.extend(errs)
        warnings.extend(warns)

    return errors, warnings


def load_raw_episodes(raw_dir: Path = RAW_DIR) -> dict[str, RawEpisode]:
    raw_by_id: dict[str, RawEpisode] = {}
    if not raw_dir.exists():
        return raw_by_id
    for p in raw_dir.glob("*.json"):
        if p.name == "channel_catalog.json":
            continue
        raw_ep = RawEpisode.model_validate_json(p.read_text(encoding="utf-8"))
        raw_by_id[raw_ep.video_id] = raw_ep
    return raw_by_id


def validate_content_tree(content_dir: Path = CONTENT_DIR, check_raw: bool = True) -> tuple[list[str], list[str]]:
    """Validate everything in content/ and return (errors, warnings)."""
    errors: list[str] = []
    warnings: list[str] = []

    categories_path = content_dir / "categories.json"
    episodes_path = content_dir / "episodes.json"
    safety_path = content_dir / "safety.json"

    if not categories_path.exists():
        errors.append("Missing content/categories.json")
    else:
        CategoriesConfig.model_validate_json(categories_path.read_text(encoding="utf-8"))

    if not safety_path.exists():
        errors.append("Missing content/safety.json")
    else:
        SafetyConfig.model_validate_json(safety_path.read_text(encoding="utf-8"))

    episodes_by_id: dict[str, EpisodeRecord] = {}
    if not episodes_path.exists():
        errors.append("Missing content/episodes.json")
    else:
        raw_list = json.loads(episodes_path.read_text(encoding="utf-8"))
        for row in raw_list:
            ep = EpisodeRecord.model_validate(row)
            episodes_by_id[ep.video_id] = ep

    raw_by_id = load_raw_episodes() if check_raw else {}

    playbook_slugs: set[str] = set()
    pb_dir = content_dir / "playbooks"
    if pb_dir.exists():
        for p in sorted(pb_dir.glob("*.json")):
            pb = Playbook.model_validate_json(p.read_text(encoding="utf-8"))
            playbook_slugs.add(pb.slug)
            errs, warns = validate_playbook(pb, episodes_by_id, raw_by_id)
            errors.extend(errs)
            warnings.extend(warns)

    dg_dir = content_dir / "digests"
    if dg_dir.exists():
        for p in sorted(dg_dir.glob("*.json")):
            dg = PublishedDigest.model_validate_json(p.read_text(encoding="utf-8"))
            errs, warns = validate_digest(dg, episodes_by_id, raw_by_id)
            errors.extend(errs)
            warnings.extend(warns)

    vault_path = content_dir / "vault.json"
    if vault_path.exists():
        for idx, row in enumerate(json.loads(vault_path.read_text(encoding="utf-8"))):
            gl = GoldenLine.model_validate(row)
            errs, warns = validate_evidence_item(
                gl.evidence, episodes_by_id, raw_by_id, f"vault[{idx}]({gl.id})", pillar=gl.pillar
            )
            errors.extend(errs)
            warnings.extend(warns)
            warnings.extend(lint_text_block(f"{gl.line} {gl.apply_today}", gl.pillar, f"vault[{idx}]({gl.id})"))

    journeys_path = content_dir / "journeys.json"
    if journeys_path.exists():
        for idx, row in enumerate(json.loads(journeys_path.read_text(encoding="utf-8"))):
            gj = GuestJourney.model_validate(row)
            errs, warns = validate_evidence_item(
                gj.evidence, episodes_by_id, raw_by_id, f"journeys[{idx}]({gj.id})", pillar=gj.pillar
            )
            errors.extend(errs)
            warnings.extend(warns)

    tracks_path = content_dir / "tracks.json"
    if tracks_path.exists():
        for idx, row in enumerate(json.loads(tracks_path.read_text(encoding="utf-8"))):
            tr = LearningTrack.model_validate(row)
            for s_idx, step in enumerate(tr.steps):
                if playbook_slugs and step.playbook_slug not in playbook_slugs:
                    errors.append(
                        f"tracks[{idx}]({tr.slug}).steps[{s_idx}]: unknown playbook_slug '{step.playbook_slug}'"
                    )

    return errors, warnings


def main(argv: Iterable[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate PodcastWiki content/ tree.")
    parser.add_argument("--no-raw", action="store_true", help="Skip ±45s raw transcript span verification")
    args = parser.parse_args(list(argv) if argv is not None else None)

    errors, warnings = validate_content_tree(check_raw=not args.no_raw)
    for w in warnings:
        print(f"WARN: {w}")
    for e in errors:
        print(f"ERROR: {e}", file=sys.stderr)

    if errors:
        print(f"Validation failed with {len(errors)} error(s) and {len(warnings)} warning(s).", file=sys.stderr)
        return 1
    print(f"Validation passed with 0 errors and {len(warnings)} warning(s).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
