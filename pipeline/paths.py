"""Shared repository path constants for PodcastWiki pipeline."""

from __future__ import annotations

from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT_DIR / "content"
PRIVATE_DIR = ROOT_DIR / "private"
RAW_DIR = PRIVATE_DIR / "raw"
RUNS_DIR = PRIVATE_DIR / "runs"
WEB_DIR = ROOT_DIR / "web"
WEB_DATA_DIR = WEB_DIR / "public" / "data"
