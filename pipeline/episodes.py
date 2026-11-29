"""Episode title parsing and classification utilities for @RajShamani."""

from __future__ import annotations

import re

EPISODE_CODE_RE = re.compile(r"\bF[O0]\s?(\d{1,4})", re.IGNORECASE)
MIN_FULL_EPISODE_SECONDS = 25 * 60


def parse_episode_no(title: str) -> int | None:
    """Extract the Figuring Out episode number from inconsistent YouTube titles.

    Handles variants such as:
    - FO589
    - FO 239
    - FO 85 -
    - | FO 147 |
    - F0572 (zero instead of letter O)
    - FO566Raj Shamani (missing space after digits)
    """
    match = EPISODE_CODE_RE.search(title or "")
    if not match:
        return None
    return int(match.group(1))


def is_full_episode(title: str, duration_s: int | None) -> bool:
    """Return True if the upload is a numbered full Figuring Out episode (>= 25 min)."""
    if parse_episode_no(title) is None:
        return False
    return (duration_s or 0) >= MIN_FULL_EPISODE_SECONDS


def format_episode_code(episode_no: int) -> str:
    return f"FO{episode_no}"
