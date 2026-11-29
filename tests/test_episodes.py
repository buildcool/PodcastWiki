"""Tests for episode code parsing and full-episode filtering."""

from pipeline.episodes import is_full_episode, parse_episode_no


def test_parse_episode_no_real_variants() -> None:
    cases = [
        ("FO589 Why AI Will Replace These Jobs", 589),
        ("FO 239 | How To Build A Brand", 239),
        ("FO 85 - Business Lessons", 85),
        ("Deep Talk | FO 147 | Raj Shamani", 147),
        ("F0572 Startup Secrets", 572),
        ("FO566Raj Shamani Podcast", 566),
        ("Random Short Without Code", None),
    ]
    for title, expected in cases:
        assert parse_episode_no(title) == expected, f"Failed on: {title}"


def test_is_full_episode_duration_gate() -> None:
    assert is_full_episode("FO589 Full Episode", 3600) is True
    assert is_full_episode("FO589 Short Clip", 300) is False
    assert is_full_episode("Clip without episode code", 3600) is False
