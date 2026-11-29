"""Format a published episode digest into a Hinglish WhatsApp Channel post."""

from __future__ import annotations

import argparse
import sys

from pipeline.episodes import format_episode_code
from pipeline.paths import CONTENT_DIR
from pipeline.schema import PublishedDigest


def format_whatsapp_post(digest: PublishedDigest, base_url: str = "https://buildcool.github.io/PodcastWiki") -> str:
    code = format_episode_code(digest.episode_no)
    url = f"{base_url.rstrip('/')}/episodes/{code}/"
    t1 = digest.takeaways[0].text
    t2 = digest.takeaways[1].text
    return (
        f"*{code} ({digest.guest}) — 3-minute breakdown*\n\n"
        f"• {t1}\n"
        f"• {t2}\n\n"
        f"*Aaj ka 10-min kaam:* {digest.one_action}\n\n"
        f"Watch exact moments + full checklist:\n{url}"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate WhatsApp Channel post text for a digest.")
    parser.add_argument("episode_code", help="Episode code such as FO540 or 540")
    parser.add_argument("--base-url", default="https://buildcool.github.io/PodcastWiki")
    args = parser.parse_args()

    digits = "".join(ch for ch in args.episode_code if ch.isdigit())
    if not digits:
        print("Provide a valid episode code (e.g. FO540).", file=sys.stderr)
        return 1

    code = format_episode_code(int(digits))
    path = CONTENT_DIR / "digests" / f"{code}.json"
    if not path.exists():
        print(f"Digest not found: {path}", file=sys.stderr)
        return 1

    dg = PublishedDigest.model_validate_json(path.read_text(encoding="utf-8"))
    print(format_whatsapp_post(dg, base_url=args.base_url))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
