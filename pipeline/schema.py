"""Pydantic v2 schemas for PodcastWiki extraction, curation, and web builds."""

from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

ClaimType = Literal[
    "research",
    "practitioner",
    "personal_story",
    "belief_practice",
    "contested",
]

Pillar = Literal[
    "money",
    "career",
    "work-people",
    "own-work",
    "mind",
    "relationships",
    "health",
    "scams-safety",
    "world",
]

ProblemPillar = Literal[
    "money",
    "career",
    "work-people",
    "own-work",
    "mind",
    "relationships",
    "health",
    "scams-safety",
]


class Evidence(BaseModel):
    """Timestamped source anchor inside a Figuring Out episode."""

    video_id: str
    episode_no: int = Field(ge=1)
    start_seconds: int = Field(ge=0)
    source_span: str = Field(min_length=12, max_length=200)
    source_lang: Literal["en", "hi", "hinglish"]
    quote_type: Literal["verbatim", "translated", "paraphrase"]
    claim_type: ClaimType
    speaker: str = Field(min_length=1)
    recorded_on: date
    ages_fast: bool = False
    verification: Literal["span_matched", "human_verified", "chapter_only"] = "span_matched"
    chapter_title: str | None = None
    chapter_duration_s: int | None = Field(default=None, ge=0)


# ---- Claude structured-output extraction models ----


class Claim(BaseModel):
    text: str = Field(min_length=10)
    pillar: Pillar
    subcategory: str
    evidence: Evidence


class Takeaway(BaseModel):
    text: str = Field(min_length=10)
    evidence: Evidence


class Digest(BaseModel):
    takeaways: list[Takeaway] = Field(min_length=3, max_length=3)
    one_action: str = Field(min_length=10)
    best_moments: list[Evidence] = Field(min_length=2, max_length=2)
    watch_if: str = Field(min_length=5)
    skip_if: str = Field(min_length=5)
    has_market_views: bool
    has_medical_content: bool
    fact_card_text: str | None = Field(default=None, max_length=140)


class PhraseSuggestion(BaseModel):
    playbook_slug: str
    phrases: list[str]


class EpisodeExtraction(BaseModel):
    digest: Digest
    claims: list[Claim]
    phrase_suggestions: list[PhraseSuggestion] = []


# ---- Published / reviewed content models ----


class EpisodeChapter(BaseModel):
    title: str
    start_seconds: int = Field(ge=0)
    end_seconds: int | None = Field(default=None, ge=0)


class EpisodeRecord(BaseModel):
    video_id: str
    episode_no: int = Field(ge=1)
    title: str
    guest: str
    published_at: date
    duration_s: int = Field(gt=0)
    caption_lang: Literal["en", "hi", "hinglish", "none"] = "en"
    digest_status: Literal["published", "pending", "skipped"] = "pending"
    pillar: Pillar | None = None
    chapters: list[EpisodeChapter] = []


class PublishedDigest(BaseModel):
    episode_no: int = Field(ge=1)
    video_id: str
    title: str
    guest: str
    published_at: date
    duration_s: int = Field(gt=0)
    pillar: Pillar
    takeaways: list[Takeaway] = Field(min_length=3, max_length=3)
    one_action: str
    best_moments: list[Evidence] = Field(min_length=2, max_length=2)
    watch_if: str
    skip_if: str
    has_market_views: bool
    has_medical_content: bool
    fact_card_text: str | None = Field(default=None, max_length=140)
    last_reviewed: date


class ToolInput(BaseModel):
    id: str
    label: str
    kind: Literal["rupees", "number", "text", "choice"]
    placeholder: str = ""
    default_value: str | int | None = None
    choices: list[str] = []


class Script(BaseModel):
    tone: Literal["polite", "firm"]
    label: str = ""
    template: str


class Tool(BaseModel):
    type: Literal["money_split", "fill_script", "scorecard"]
    title: str = "Do this tonight (10 min)"
    inputs: list[ToolInput] = []
    output_template: str = ""
    scripts: list[Script] = []
    questions: list[str] = []
    bands: list[str] = []


class Sprint(BaseModel):
    day1: str
    day3: str
    day7: str


class Backfire(BaseModel):
    condition: str
    instead: str
    is_unsafe: bool = False


class Disagreement(BaseModel):
    summary: str
    side_a: Evidence
    side_b: Evidence


class Playbook(BaseModel):
    slug: str
    pillar: ProblemPillar
    subcategory: str
    their_words_hinglish: str
    their_words_en: str
    tags: list[str]
    tonight: Tool
    if_then: str
    why_it_happens: list[str] = Field(min_length=1, max_length=3)
    sprint: Sprint
    dont_use_if: list[Backfire] = Field(min_length=1)
    proof: list[Evidence] = Field(min_length=2)
    disagreements: list[Disagreement] = []
    fact_card_text: str = Field(max_length=140)
    last_reviewed: date


class GoldenLine(BaseModel):
    id: str
    line: str = Field(min_length=12, max_length=240)
    speaker: str
    pillar: Pillar
    mood: Literal["clarity", "courage", "money", "people"]
    problem_tag: str
    apply_today: str
    works_best_when: str
    trap_or_exception: str
    evidence: Evidence


class GuestJourney(BaseModel):
    id: str
    guest: str
    role_company: str
    pillar: Pillar
    rock_bottom: str
    ugly_mistake: str
    inflection_point: str
    luck_timing_factors: str
    transferable_mechanics: str
    operating_rule: str
    evidence: Evidence


class TrackStep(BaseModel):
    title: str
    playbook_slug: str
    summary: str
    minutes: int = Field(ge=1, le=15)


class LearningTrack(BaseModel):
    slug: str
    title: str
    hinglish_subtitle: str
    bottleneck_label: str
    pillar: ProblemPillar
    total_minutes: int = Field(ge=3, le=60)
    steps: list[TrackStep] = Field(min_length=2)


class CategoryPillarConfig(BaseModel):
    slug: Pillar
    title: str
    hinglish_label: str
    description: str
    subcategories: list[str]
    browse_only: bool = False


class HomeCardConfig(BaseModel):
    playbook_slug: str
    title_hinglish: str
    title_en: str
    pillar: ProblemPillar
    time_label: str = "3 min"


class CategoriesConfig(BaseModel):
    pillars: list[CategoryPillarConfig]
    home_cards: list[HomeCardConfig]


class Helpline(BaseModel):
    name: str
    number: str
    hours: str
    notes: str
    verified_on: date


class SafetyConfig(BaseModel):
    crisis_patterns: list[str]
    helplines: list[Helpline]
    disclaimer: str


class RawCaptionSegment(BaseModel):
    start_seconds: float = Field(ge=0)
    duration_seconds: float = Field(ge=0)
    text: str


class RawEpisode(BaseModel):
    video_id: str
    episode_no: int | None = None
    title: str
    description: str
    published_at: date
    duration_s: int = Field(ge=0)
    caption_lang: Literal["en", "hi", "hinglish", "none"]
    caption_source: str = ""
    chapters: list[EpisodeChapter] = []
    segments: list[RawCaptionSegment] = []
    fetched_at: datetime


def export_extraction_json_schema() -> dict[str, Any]:
    """Export JSON Schema for Claude structured-output extraction."""
    return EpisodeExtraction.model_json_schema()
