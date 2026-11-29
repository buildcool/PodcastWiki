"""HOME fetcher: pull YouTube metadata, chapters, and json3 captions into private/raw/."""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

from yt_dlp import YoutubeDL

from pipeline.episodes import parse_episode_no
from pipeline.paths import RAW_DIR
from pipeline.schema import EpisodeChapter, RawCaptionSegment, RawEpisode

CHANNEL_VIDEOS_URL = "https://www.youtube.com/@RajShamani/videos"
UPLOADS_PLAYLIST_URL = "https://www.youtube.com/playlist?list=UUzwCEE_PchiBULMnAJqhGVg"

# Seed video IDs from PLAN.md Section 8
SEED_VIDEO_IDS = [
    "5UTkieEX-bA",  # FO540 Alok Sama
    "YIszsqhLGIs",  # FO389 Kunal Shah
    "XwawXRaNfzM",  # FO558 Sauvik Banerjjee
    "8ol3j7o1U7o",  # FO589 Sachin Puri
    "BgeNDG5jD60",  # FO588 Vinh Giang
    "YMTJw1G3yOM",  # FO549 Mark Bowden
    "RR2bORcvzKs",  # FO584 Mel Robbins
    "d6mAi5kHsxc",  # FO570 Scott Galloway
    "4Vz6L8B73i4",  # FO559 Dr Sahar Yousef
    "fHBR1j1kJ1I",  # FO403 Dr Sweta
    "GhZgfEfz8og",  # FO567 Asish Mohapatra
    "0-FUhQKe-eU",  # FO376 Vaibhav Sisinty
    "t8sS6Lk3cYo",  # FO541 Dr. K
    "khp7AnOJn8g",  # FO576 Adam Grant
    "5pZuXAUke9w",  # FO543 Sunil Bajpai
    "gndV_d_Q1SE",  # FO126 Revant Himatsingka
]


def upgrade_yt_dlp() -> None:
    """Best-effort upgrade of yt-dlp before fetching (per PLAN.md §5.1)."""
    try:
        subprocess.run(
            [sys.executable, "-m", "pip", "install", "--quiet", "--upgrade", "yt-dlp"],
            check=False,
            timeout=60,
        )
    except Exception:
        pass


def parse_json3_segments(payload: dict[str, Any]) -> list[RawCaptionSegment]:
    """Parse YouTube json3 timedtext payload into normalized RawCaptionSegment list."""
    segments: list[RawCaptionSegment] = []
    for event in payload.get("events", []):
        segs = event.get("segs")
        if not segs:
            continue
        text = "".join(s.get("utf8", "") for s in segs).replace("\n", " ").strip()
        text = re.sub(r"\s+", " ", text)
        if not text:
            continue
        start_s = round((event.get("tStartMs") or 0) / 1000.0, 2)
        dur_s = round((event.get("dDurationMs") or 0) / 1000.0, 2)
        segments.append(
            RawCaptionSegment(
                start_seconds=max(0.0, start_s),
                duration_seconds=max(0.0, dur_s),
                text=text,
            )
        )
    return segments


def _pick_caption_track(info: dict[str, Any]) -> tuple[str, str, str] | None:
    """Return (lang_code, source_kind, url), preferring manual or non-translated native auto-captions."""
    preferred_langs = ["en", "en-IN", "en-US", "en-GB", "hi"]
    # 1. Manual subtitles first
    manual = info.get("subtitles") or {}
    for lang in preferred_langs:
        for entry in manual.get(lang) or []:
            if entry.get("ext") == "json3" and entry.get("url"):
                return lang, "manual", entry["url"]

    # 2. Native automatic captions (exclude machine-translated tlang= endpoints which 429 heavily)
    auto = info.get("automatic_captions") or {}
    for lang in preferred_langs:
        for entry in auto.get(lang) or []:
            url = entry.get("url") or ""
            if entry.get("ext") == "json3" and url and "tlang=" not in url:
                return lang, "auto", url

    # 3. Fallback to any available preferred auto track
    for lang in preferred_langs:
        for entry in auto.get(lang) or []:
            if entry.get("ext") == "json3" and entry.get("url"):
                return lang, "auto", entry["url"]
    return None


def _normalize_lang(lang_code: str, segments: list[RawCaptionSegment]) -> str:
    if not segments:
        return "none"
    if lang_code.startswith("hi"):
        return "hi"
    sample = " ".join(s.text for s in segments[:25])
    if re.search(r"[\u0900-\u097F]", sample):
        return "hi"
    return "en"


def _parse_upload_date(raw_date: str | None) -> date:
    if raw_date and len(raw_date) == 8 and raw_date.isdigit():
        return date(int(raw_date[:4]), int(raw_date[4:6]), int(raw_date[6:8]))
    return date.today()


def fetch_video(video_id: str, force: bool = False) -> Path:
    """Fetch metadata, chapters, and json3 captions for one video into private/raw/."""
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    out_path = RAW_DIR / f"{video_id}.json"
    if out_path.exists() and not force:
        return out_path

    url = f"https://www.youtube.com/watch?v={video_id}"
    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "writesubtitles": True,
        "writeautomaticsub": True,
        "subtitlesformat": "json3",
    }
    with YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=False)

    title = info.get("title") or ""
    chapters = [
        EpisodeChapter(
            title=str(ch.get("title") or "").strip(),
            start_seconds=max(0, int(ch.get("start_time") or 0)),
            end_seconds=int(ch["end_time"]) if ch.get("end_time") is not None else None,
        )
        for ch in (info.get("chapters") or [])
        if ch.get("title")
    ]

    segments: list[RawCaptionSegment] = []
    caption_source = ""
    picked_lang = "none"
    picked = _pick_caption_track(info)
    if picked:
        lang_code, source_kind, cap_url = picked
        caption_source = f"{source_kind}:{lang_code}:json3"
        for attempt in range(3):
            try:
                req = urllib.request.Request(
                    cap_url,
                    headers={"User-Agent": "Mozilla/5.0 (compatible; PodcastWiki/1.0)"},
                )
                with urllib.request.urlopen(req, timeout=30) as resp:
                    cap_payload = json.loads(resp.read().decode("utf-8"))
                segments = parse_json3_segments(cap_payload)
                picked_lang = _normalize_lang(lang_code, segments)
                break
            except urllib.error.HTTPError as err:
                if err.code == 429 and attempt < 2:
                    time.sleep(8 * (attempt + 1))
                    continue
                break
            except Exception:
                break

        if not segments:
            try:
                with tempfile.TemporaryDirectory() as tmpdir:
                    sub_opts = {
                        "quiet": True,
                        "no_warnings": True,
                        "skip_download": True,
                        "writesubtitles": source_kind == "manual",
                        "writeautomaticsub": source_kind == "auto",
                        "subtitleslangs": [lang_code],
                        "subtitlesformat": "json3",
                        "outtmpl": str(Path(tmpdir) / "%(id)s.%(ext)s"),
                    }
                    with YoutubeDL(sub_opts) as sub_ydl:
                        sub_ydl.download([url])
                    json3_files = list(Path(tmpdir).glob("*.json3"))
                    if json3_files:
                        cap_payload = json.loads(json3_files[0].read_text(encoding="utf-8"))
                        segments = parse_json3_segments(cap_payload)
                        picked_lang = _normalize_lang(lang_code, segments)
            except Exception as exc:
                print(f"Warning: captions unavailable for {video_id} ({exc})", file=sys.stderr)

    raw_ep = RawEpisode(
        video_id=video_id,
        episode_no=parse_episode_no(title),
        title=title,
        description=info.get("description") or "",
        published_at=_parse_upload_date(info.get("upload_date")),
        duration_s=int(info.get("duration") or 0),
        caption_lang=picked_lang,  # type: ignore[arg-type]
        caption_source=caption_source,
        chapters=chapters,
        segments=segments,
        fetched_at=datetime.now(timezone.utc),
    )
    out_path.write_text(raw_ep.model_dump_json(indent=2), encoding="utf-8")
    return out_path


def resolve_episode_codes(codes: list[str], limit: int = 80) -> dict[str, str]:
    """Resolve FO<no> codes to video_id by scanning recent channel uploads."""
    wanted = {parse_episode_no(c) or int(re.sub(r"\D", "", c)) for c in codes if re.search(r"\d", c)}
    found: dict[str, str] = {}
    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "extract_flat": True,
        "playlistend": limit,
    }
    with YoutubeDL(ydl_opts) as ydl:
        feed = ydl.extract_info(UPLOADS_PLAYLIST_URL, download=False)
    for entry in feed.get("entries") or []:
        title = entry.get("title") or ""
        ep_no = parse_episode_no(title)
        vid = entry.get("id")
        if ep_no in wanted and vid:
            found[f"FO{ep_no}"] = vid
    return found


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch raw Figuring Out episodes into private/raw/.")
    parser.add_argument("targets", nargs="*", help="Video IDs or FO<no> episode codes (e.g. FO590)")
    parser.add_argument("--seed", action="store_true", help="Fetch the 16 seed episodes from PLAN.md §8")
    parser.add_argument("--force", action="store_true", help="Re-fetch even if raw JSON already exists")
    parser.add_argument("--delay", type=float, default=6.0, help="Seconds to wait between video fetches")
    parser.add_argument("--upgrade-yt-dlp", action="store_true", help="Upgrade yt-dlp before fetching")
    args = parser.parse_args()

    if args.upgrade_yt_dlp:
        upgrade_yt_dlp()

    video_ids: list[str] = []
    if args.seed:
        video_ids.extend(SEED_VIDEO_IDS)

    code_targets: list[str] = []
    for t in args.targets:
        if re.fullmatch(r"F[O0]\s?\d{1,4}", t, re.IGNORECASE):
            code_targets.append(t)
        else:
            video_ids.append(t)

    if code_targets:
        resolved = resolve_episode_codes(code_targets)
        for code, vid in resolved.items():
            print(f"Resolved {code} -> {vid}")
            video_ids.append(vid)
        missing = [c for c in code_targets if f"FO{parse_episode_no(c)}" not in resolved]
        if missing:
            print(f"Warning: could not resolve codes in recent uploads: {missing}", file=sys.stderr)

    if not video_ids:
        parser.error("Provide video IDs, FO codes, or --seed")

    unique_ids = list(dict.fromkeys(video_ids))
    for idx, vid in enumerate(unique_ids):
        raw_exists = (RAW_DIR / f"{vid}.json").exists()
        try:
            path = fetch_video(vid, force=args.force)
            print(f"Fetched {vid} -> {path.relative_to(RAW_DIR.parent.parent)}")
        except Exception as exc:
            print(f"Error fetching {vid}: {exc}", file=sys.stderr)
        if idx < len(unique_ids) - 1 and (args.force or not raw_exists) and args.delay > 0:
            time.sleep(args.delay)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
