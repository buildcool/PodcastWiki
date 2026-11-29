"""Repository safety guard: private/ must never be tracked by git."""

import subprocess

from pipeline.paths import ROOT_DIR


def test_private_directory_not_tracked() -> None:
    res = subprocess.run(
        ["git", "-C", str(ROOT_DIR), "ls-files", "private/"],
        capture_output=True,
        text=True,
        check=True,
    )
    assert res.stdout.strip() == "", f"Tracked files found under private/: {res.stdout}"
