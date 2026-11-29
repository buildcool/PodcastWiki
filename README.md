# PodcastWiki

Mobile-first, Hinglish-first real-life problem wiki built from **Figuring Out with Raj Shamani** (`@RajShamani`). Every visit ends with something *done* (a number, a filled-in script, a decision, a reminder), and every claim links back to the exact timestamp in the episode.

See [PLAN.md](PLAN.md) for the complete product, data, and engineering specification.

## Repository Layout

- `content/` — Reviewed, publishable JSON playbooks, digests, phrase banks, safety helplines, and search eval queries.
- `pipeline/` — Python 3.11+ ingestion, extraction, validation, PR staging, and web-bundle compiler.
- `private/` — Git-ignored raw YouTube captions/metadata (`private/raw/`) and extraction outputs (`private/runs/`).
- `web/` — Mobile-first React + TypeScript + Vite + Tailwind + MiniSearch frontend.
- `tests/` — Pytest validation suite (title parser, span verification, safety lints, repo leak guards).

## Quick Start (Local)

```bash
# 1. Run Python tests
.venv/Scripts/python.exe -m pytest

# 2. Fetch raw seed episodes into private/raw/ (never committed)
.venv/Scripts/python.exe -m pipeline.fetch --seed

# 3. Validate content & compile web/public/data/
.venv/Scripts/python.exe -m pipeline.validate
.venv/Scripts/python.exe -m pipeline.build_web_data
```
