"""Compile reviewed content/ into split web/public/data/ JSON payloads with gzip budgets."""

from __future__ import annotations

import argparse
import gzip
import json
import shutil
import sys
from pathlib import Path

from pipeline.episodes import format_episode_code
from pipeline.paths import CONTENT_DIR, WEB_DATA_DIR
from pipeline.schema import (
    CategoriesConfig,
    EpisodeRecord,
    GoldenLine,
    GuestJourney,
    LearningTrack,
    Playbook,
    PublishedDigest,
    SafetyConfig,
)

BOOT_BUDGET_GZIP_BYTES = 80 * 1024
SEARCH_BUDGET_GZIP_BYTES = 250 * 1024


def _gzip_size(data: bytes) -> int:
    return len(gzip.compress(data, compresslevel=9))


def _write_json(path: Path, payload: object) -> bytes:
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    path.write_bytes(raw)
    return raw


def _read_phrases(slug: str, content_dir: Path) -> list[str]:
    phrase_path = content_dir / "phrases" / f"{slug}.txt"
    if not phrase_path.exists():
        return []
    return [
        line.strip()
        for line in phrase_path.read_text(encoding="utf-8").splitlines()
        if line.strip() and not line.strip().startswith("#")
    ]


def build_web_data(content_dir: Path = CONTENT_DIR, out_dir: Path = WEB_DATA_DIR) -> dict[str, int]:
    """Build split JSON payloads and enforce gzip budgets. Returns gzip sizes in bytes."""
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    categories = CategoriesConfig.model_validate_json(
        (content_dir / "categories.json").read_text(encoding="utf-8")
    )
    safety = SafetyConfig.model_validate_json(
        (content_dir / "safety.json").read_text(encoding="utf-8")
    )
    episodes_raw = json.loads((content_dir / "episodes.json").read_text(encoding="utf-8"))
    episodes = [EpisodeRecord.model_validate(r) for r in episodes_raw]
    ep_by_vid = {ep.video_id: ep for ep in episodes}

    playbooks: list[Playbook] = []
    pb_dir = content_dir / "playbooks"
    if pb_dir.exists():
        for p in sorted(pb_dir.glob("*.json")):
            pb = Playbook.model_validate_json(p.read_text(encoding="utf-8"))
            playbooks.append(pb)
            _write_json(out_dir / "playbooks" / f"{pb.slug}.json", pb.model_dump(mode="json"))

    digests: list[PublishedDigest] = []
    dg_dir = content_dir / "digests"
    if dg_dir.exists():
        for p in sorted(dg_dir.glob("*.json")):
            dg = PublishedDigest.model_validate_json(p.read_text(encoding="utf-8"))
            digests.append(dg)
            ep = ep_by_vid.get(dg.video_id)
            digest_payload = dg.model_dump(mode="json")
            digest_payload["chapters"] = [c.model_dump(mode="json") for c in ep.chapters] if ep else []
            _write_json(out_dir / "digests" / f"{format_episode_code(dg.episode_no)}.json", digest_payload)

    digests.sort(key=lambda d: d.published_at, reverse=True)

    playbook_summaries = [
        {
            "slug": pb.slug,
            "pillar": pb.pillar,
            "subcategory": pb.subcategory,
            "their_words_hinglish": pb.their_words_hinglish,
            "their_words_en": pb.their_words_en,
            "tags": pb.tags,
            "tool_type": pb.tonight.type,
            "last_reviewed": pb.last_reviewed.isoformat(),
        }
        for pb in playbooks
    ]

    digest_summaries = [
        {
            "episode_no": dg.episode_no,
            "code": format_episode_code(dg.episode_no),
            "video_id": dg.video_id,
            "title": dg.title,
            "guest": dg.guest,
            "published_at": dg.published_at.isoformat(),
            "duration_s": dg.duration_s,
            "pillar": dg.pillar,
            "one_action": dg.one_action,
            "has_market_views": dg.has_market_views,
            "has_medical_content": dg.has_medical_content,
            "fact_card_text": dg.fact_card_text,
        }
        for dg in digests
    ]

    vault_items: list[GoldenLine] = []
    vault_path = content_dir / "vault.json"
    if vault_path.exists():
        vault_items = [GoldenLine.model_validate(r) for r in json.loads(vault_path.read_text(encoding="utf-8"))]
    _write_json(out_dir / "vault.json", [v.model_dump(mode="json") for v in vault_items])

    journey_items: list[GuestJourney] = []
    journeys_path = content_dir / "journeys.json"
    if journeys_path.exists():
        journey_items = [GuestJourney.model_validate(r) for r in json.loads(journeys_path.read_text(encoding="utf-8"))]
    _write_json(out_dir / "journeys.json", [j.model_dump(mode="json") for j in journey_items])

    track_items: list[LearningTrack] = []
    tracks_path = content_dir / "tracks.json"
    if tracks_path.exists():
        track_items = [LearningTrack.model_validate(r) for r in json.loads(tracks_path.read_text(encoding="utf-8"))]
    _write_json(out_dir / "tracks.json", [t.model_dump(mode="json") for t in track_items])

    boot_payload = {
        "categories": categories.model_dump(mode="json"),
        "safety": safety.model_dump(mode="json"),
        "playbooks": playbook_summaries,
        "latest_digests": digest_summaries[:6],
        "all_digests": digest_summaries,
        "episodes_count": len(episodes),
        "vault_count": len(vault_items),
        "journeys_count": len(journey_items),
        "tracks_count": len(track_items),
    }
    boot_bytes = _write_json(out_dir / "boot.json", boot_payload)
    boot_gzip = _gzip_size(boot_bytes)

    search_docs: list[dict[str, object]] = []
    for pb in playbooks:
        phrases = _read_phrases(pb.slug, content_dir)
        search_docs.append(
            {
                "id": f"pb:{pb.slug}",
                "kind": "playbook",
                "slug": pb.slug,
                "pillar": pb.pillar,
                "subcategory": pb.subcategory,
                "title": pb.their_words_en,
                "hinglish": pb.their_words_hinglish,
                "phrases": " | ".join(phrases),
                "steps": " ".join([pb.if_then, pb.sprint.day1, pb.sprint.day3, pb.sprint.day7, *pb.why_it_happens]),
                "tags": " ".join(pb.tags),
            }
        )
    for dg in digests:
        search_docs.append(
            {
                "id": f"dg:{format_episode_code(dg.episode_no)}",
                "kind": "digest",
                "slug": format_episode_code(dg.episode_no),
                "pillar": dg.pillar,
                "subcategory": dg.guest,
                "title": dg.title,
                "hinglish": "",
                "phrases": dg.guest,
                "steps": " ".join([dg.one_action, *(t.text for t in dg.takeaways)]),
                "tags": dg.pillar,
            }
        )

    search_bytes = _write_json(out_dir / "search-index.json", search_docs)
    search_gzip = _gzip_size(search_bytes)

    if boot_gzip > BOOT_BUDGET_GZIP_BYTES:
        raise ValueError(f"boot.json gzip size {boot_gzip} B exceeds budget {BOOT_BUDGET_GZIP_BYTES} B")
    if search_gzip > SEARCH_BUDGET_GZIP_BYTES:
        raise ValueError(f"search-index.json gzip size {search_gzip} B exceeds budget {SEARCH_BUDGET_GZIP_BYTES} B")

    return {"boot_gzip": boot_gzip, "search_gzip": search_gzip}


def main() -> int:
    parser = argparse.ArgumentParser(description="Compile content/ into web/public/data/.")
    parser.parse_args()
    try:
        sizes = build_web_data()
        print(
            f"Built web/public/data/ (boot.json={sizes['boot_gzip']} B gz, "
            f"search-index.json={sizes['search_gzip']} B gz)"
        )
    except Exception as exc:
        print(f"Build error: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
