"""HOME extractor: run Claude Message Batches with structured outputs into private/runs/<hash>/."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import time
from pathlib import Path
from typing import Any

import anthropic

from pipeline.paths import RAW_DIR, RUNS_DIR
from pipeline.schema import EpisodeExtraction, RawEpisode, export_extraction_json_schema

DEFAULT_MODEL = "claude-opus-4-5"
SCHEMA_VERSION = "v3.0"

SYSTEM_PROMPT = """You are an editorial researcher building PodcastWiki from Figuring Out with Raj Shamani.
Given one episode's metadata, chapters, and timestamped transcript segments:
1. Extract guest names ONLY from the episode title and description—never trust garbled auto-caption spellings.
2. Produce a 3-takeaway Digest, 1 concrete action, 2 best moments, watch_if, skip_if, and optional fact_card_text (<= 140 chars).
3. Extract high-signal Claims mapped to the 9 PodcastWiki pillars (money, career, work-people, own-work, mind, relationships, health, scams-safety, world).
4. Every Evidence item MUST include an exact `source_span` (12-200 chars copied verbatim from the original transcript script around `start_seconds`), accurate `source_lang` ('en', 'hi', 'hinglish'), `quote_type` ('verbatim' ONLY when source_lang == 'en'), and honest `claim_type` ('research', 'practitioner', 'personal_story', 'belief_practice', 'contested').
5. Never invent doses or buy/sell/target-price stock calls.
6. Suggest 5-15 natural Hinglish / English / Devanagari phrases people search when facing the problems discussed.
"""


def compute_run_hash(model: str = DEFAULT_MODEL) -> str:
    payload = f"{SCHEMA_VERSION}|{model}|{SYSTEM_PROMPT}|{json.dumps(export_extraction_json_schema(), sort_keys=True)}"
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:12]


def _make_strict_schema(schema: dict[str, Any]) -> dict[str, Any]:
    """Ensure object nodes set additionalProperties=False for Anthropic structured outputs."""
    node = dict(schema)
    if node.get("type") == "object" and "additionalProperties" not in node:
        node["additionalProperties"] = False
    for key in ("properties", "$defs"):
        if isinstance(node.get(key), dict):
            node[key] = {k: _make_strict_schema(v) for k, v in node[key].items()}
    if isinstance(node.get("items"), dict):
        node["items"] = _make_strict_schema(node["items"])
    for key in ("anyOf", "oneOf", "allOf"):
        if isinstance(node.get(key), list):
            node[key] = [_make_strict_schema(item) for item in node[key]]
    return node


def format_episode_prompt(raw: RawEpisode) -> str:
    chapters_str = "\n".join(
        f"- [{ch.start_seconds}s] {ch.title}" for ch in raw.chapters
    ) or "(No YouTube chapters provided)"
    transcript_lines = "\n".join(
        f"[{int(seg.start_seconds)}s] {seg.text}" for seg in raw.segments
    )
    return (
        f"video_id: {raw.video_id}\n"
        f"episode_no: {raw.episode_no or 0}\n"
        f"published_at: {raw.published_at.isoformat()}\n"
        f"duration_s: {raw.duration_s}\n"
        f"caption_lang: {raw.caption_lang}\n"
        f"title: {raw.title}\n\n"
        f"description:\n{raw.description[:3000]}\n\n"
        f"chapters:\n{chapters_str}\n\n"
        f"transcript:\n{transcript_lines}"
    )


def build_batch_request(raw: RawEpisode, model: str = DEFAULT_MODEL) -> dict[str, Any]:
    schema = _make_strict_schema(export_extraction_json_schema())
    return {
        "custom_id": raw.video_id,
        "params": {
            "model": model,
            "max_tokens": 8192,
            "system": [
                {
                    "type": "text",
                    "text": SYSTEM_PROMPT,
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            "messages": [{"role": "user", "content": format_episode_prompt(raw)}],
            "output_config": {
                "effort": "high",
                "format": {"type": "json_schema", "schema": schema},
            },
        },
    }


def count_episode_tokens(client: anthropic.Anthropic, raw: RawEpisode, model: str) -> int:
    resp = client.messages.count_tokens(
        model=model,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": format_episode_prompt(raw)}],
    )
    return int(resp.input_tokens)


def run_batch(
    video_ids: list[str],
    model: str = DEFAULT_MODEL,
    poll_interval: int = 15,
    count_only: bool = False,
) -> Path:
    api_key = os.environ.get("ANTHROPIC_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("ANTHROPIC_API_KEY is required for Claude extraction.")

    client = anthropic.Anthropic(api_key=api_key)
    raws: list[RawEpisode] = []
    for vid in video_ids:
        raw_path = RAW_DIR / f"{vid}.json"
        if not raw_path.exists():
            raise FileNotFoundError(f"Missing raw episode file: {raw_path}")
        raws.append(RawEpisode.model_validate_json(raw_path.read_text(encoding="utf-8")))

    if count_only:
        total = 0
        for raw in raws:
            toks = count_episode_tokens(client, raw, model)
            total += toks
            print(f"{raw.video_id} (FO{raw.episode_no}): {toks:,} input tokens")
        print(f"Total: {total:,} input tokens across {len(raws)} episode(s)")
        return RUNS_DIR

    run_hash = compute_run_hash(model)
    out_dir = RUNS_DIR / run_hash
    out_dir.mkdir(parents=True, exist_ok=True)

    pending = [r for r in raws if not (out_dir / f"{r.video_id}.json").exists()]
    if not pending:
        print(f"All requested episodes already extracted in {out_dir}")
        return out_dir

    requests = [build_batch_request(r, model=model) for r in pending]
    batch = client.messages.batches.create(requests=requests)  # type: ignore[arg-type]
    print(f"Submitted batch {batch.id} ({len(requests)} episodes) -> {out_dir}")

    while batch.processing_status != "ended":
        time.sleep(poll_interval)
        batch = client.messages.batches.retrieve(batch.id)
        print(f"Batch {batch.id}: {batch.processing_status} ({batch.request_counts})")

    failed: list[str] = []
    for item in client.messages.batches.results(batch.id):
        vid = item.custom_id
        if item.result.type != "succeeded":
            failed.append(f"{vid}:{item.result.type}")
            continue
        msg = item.result.message
        if msg.stop_reason in ("refusal", "max_tokens"):
            failed.append(f"{vid}:stop_reason={msg.stop_reason}")
            continue
        text_blocks = [b.text for b in msg.content if getattr(b, "type", None) == "text"]
        parsed = EpisodeExtraction.model_validate_json("".join(text_blocks))
        (out_dir / f"{vid}.json").write_text(parsed.model_dump_json(indent=2), encoding="utf-8")
        print(f"Saved extraction -> {out_dir / f'{vid}.json'}")

    if failed:
        print(f"Batch failures needing retry: {failed}", file=sys.stderr)
    return out_dir


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract PodcastWiki claims & digests via Claude Message Batches.")
    parser.add_argument("video_ids", nargs="+", help="Raw video IDs present in private/raw/")
    parser.add_argument("--model", default=DEFAULT_MODEL)
    parser.add_argument("--count-tokens", action="store_true", help="Only count input tokens without submitting")
    args = parser.parse_args()

    try:
        run_batch(args.video_ids, model=args.model, count_only=args.count_tokens)
    except Exception as exc:
        print(f"Extraction error: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
