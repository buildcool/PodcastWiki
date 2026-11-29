"""CI episode detector: check @RajShamani YouTube RSS for new FO episodes and open GitHub issues."""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from dataclasses import dataclass

from pipeline.episodes import format_episode_code, parse_episode_no
from pipeline.paths import CONTENT_DIR

CHANNEL_ID = "UCzwCEE_PchiBULMnAJqhGVg"
UPLOADS_PLAYLIST_ID = "UUzwCEE_PchiBULMnAJqhGVg"
RSS_URL = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"


@dataclass
class FeedVideo:
    video_id: str
    episode_no: int
    title: str
    published: str
    link: str


def fetch_rss_videos(rss_url: str = RSS_URL) -> list[FeedVideo]:
    """Fetch recent uploads from the public YouTube Atom feed."""
    req = urllib.request.Request(
        rss_url,
        headers={"User-Agent": "PodcastWiki-Detector/1.0"},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        xml_bytes = resp.read()
    root = ET.fromstring(xml_bytes)
    ns = {
        "atom": "http://www.w3.org/2005/Atom",
        "yt": "http://www.youtube.com/xml/schemas/2015",
    }
    videos: list[FeedVideo] = []
    for entry in root.findall("atom:entry", ns):
        vid_el = entry.find("yt:videoId", ns)
        title_el = entry.find("atom:title", ns)
        pub_el = entry.find("atom:published", ns)
        if vid_el is None or title_el is None:
            continue
        vid = (vid_el.text or "").strip()
        title = (title_el.text or "").strip()
        ep_no = parse_episode_no(title)
        if not vid or ep_no is None:
            continue
        videos.append(
            FeedVideo(
                video_id=vid,
                episode_no=ep_no,
                title=title,
                published=(pub_el.text or "").strip() if pub_el is not None else "",
                link=f"https://www.youtube.com/watch?v={vid}",
            )
        )
    return videos


def fetch_data_api_videos(api_key: str) -> list[FeedVideo]:
    """Fallback to YouTube Data API playlistItems.list on uploads playlist."""
    url = (
        "https://www.googleapis.com/youtube/v3/playlistItems"
        f"?part=snippet&maxResults=25&playlistId={UPLOADS_PLAYLIST_ID}&key={api_key}"
    )
    with urllib.request.urlopen(url, timeout=20) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    videos: list[FeedVideo] = []
    for item in payload.get("items", []):
        snippet = item.get("snippet") or {}
        title = snippet.get("title") or ""
        ep_no = parse_episode_no(title)
        vid = (snippet.get("resourceId") or {}).get("videoId") or ""
        if not vid or ep_no is None:
            continue
        videos.append(
            FeedVideo(
                video_id=vid,
                episode_no=ep_no,
                title=title,
                published=snippet.get("publishedAt") or "",
                link=f"https://www.youtube.com/watch?v={vid}",
            )
        )
    return videos


def load_known_episode_nos() -> set[int]:
    ep_file = CONTENT_DIR / "episodes.json"
    if not ep_file.exists():
        return set()
    data = json.loads(ep_file.read_text(encoding="utf-8"))
    return {int(row["episode_no"]) for row in data if "episode_no" in row}


def _github_request(url: str, token: str, method: str = "GET", body: dict | None = None) -> object:
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "User-Agent": "PodcastWiki-Detector/1.0",
    }
    data_bytes = json.dumps(body).encode("utf-8") if body is not None else None
    if data_bytes is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data_bytes, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def find_existing_issue_codes(repo: str, token: str) -> set[int]:
    url = f"https://api.github.com/repos/{repo}/issues?state=all&labels=new-episode&per_page=100"
    try:
        issues = _github_request(url, token)
    except urllib.error.HTTPError:
        return set()
    codes: set[int] = set()
    if isinstance(issues, list):
        for issue in issues:
            ep_no = parse_episode_no(issue.get("title") or "")
            if ep_no is not None:
                codes.add(ep_no)
    return codes


def open_episode_issue(repo: str, token: str, video: FeedVideo) -> str:
    code = format_episode_code(video.episode_no)
    body = (
        f"New **Figuring Out** episode detected on `@RajShamani`:\n\n"
        f"- **Episode:** `{code}`\n"
        f"- **Title:** {video.title}\n"
        f"- **Video ID:** `{video.video_id}`\n"
        f"- **Published:** {video.published or 'Unknown'}\n"
        f"- **Link:** {video.link}\n\n"
        f"### Next step (run locally on home connection)\n"
        f"```bash\n"
        f"python pipeline/run.py {code}\n"
        f"```\n"
    )
    payload = {
        "title": f"{code} is out: {video.title[:100]}",
        "body": body,
        "labels": ["new-episode"],
    }
    created = _github_request(
        f"https://api.github.com/repos/{repo}/issues",
        token,
        method="POST",
        body=payload,
    )
    return str(created.get("html_url", "")) if isinstance(created, dict) else ""


def main() -> int:
    parser = argparse.ArgumentParser(description="Detect new Figuring Out episodes from RSS.")
    parser.add_argument("--dry-run", action="store_true", help="Print new episodes without creating issues")
    args = parser.parse_args()

    try:
        videos = fetch_rss_videos()
    except Exception as rss_err:
        api_key = os.environ.get("YOUTUBE_API_KEY", "").strip()
        if not api_key:
            print(f"RSS fetch failed ({rss_err}) and YOUTUBE_API_KEY is not set.", file=sys.stderr)
            return 1
        videos = fetch_data_api_videos(api_key)

    known = load_known_episode_nos()
    candidates = [v for v in videos if v.episode_no not in known]

    if not candidates:
        print("No new FO episodes detected.")
        return 0

    repo = os.environ.get("GITHUB_REPOSITORY", "buildcool/PodcastWiki")
    token = os.environ.get("GITHUB_TOKEN", "").strip()
    existing_issues = find_existing_issue_codes(repo, token) if (token and not args.dry_run) else set()

    for video in sorted(candidates, key=lambda v: v.episode_no):
        code = format_episode_code(video.episode_no)
        if video.episode_no in existing_issues:
            print(f"Skipping {code} (issue already exists).")
            continue
        if args.dry_run or not token:
            print(f"[DRY-RUN] New episode detected: {code} ({video.video_id}) — {video.title}")
        else:
            issue_url = open_episode_issue(repo, token, video)
            print(f"Opened issue for {code}: {issue_url}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
