"""Tests for schema bounds, ±45s span matching, and editorial guardrails."""

from datetime import date, datetime, timezone

from pipeline.schema import (
    Backfire,
    EpisodeRecord,
    Evidence,
    Playbook,
    RawCaptionSegment,
    RawEpisode,
    Script,
    Sprint,
    Tool,
)
from pipeline.validate import validate_evidence_item, validate_playbook, verify_source_span


def _sample_raw() -> RawEpisode:
    return RawEpisode(
        video_id="vid123",
        episode_no=540,
        title="FO540 Money Trap",
        description="Guest: Alok Sama",
        published_at=date(2025, 10, 1),
        duration_s=3600,
        caption_lang="en",
        chapters=[],
        segments=[
            RawCaptionSegment(
                start_seconds=120.0,
                duration_seconds=8.0,
                text="More money never solves bad spending habits automatically",
            )
        ],
        fetched_at=datetime.now(timezone.utc),
    )


def _sample_ep() -> dict[str, EpisodeRecord]:
    return {
        "vid123": EpisodeRecord(
            video_id="vid123",
            episode_no=540,
            title="FO540 Money Trap",
            guest="Alok Sama",
            published_at=date(2025, 10, 1),
            duration_s=3600,
            caption_lang="en",
        )
    }


def test_span_validator_accepts_close_timestamp_and_rejects_shifted() -> None:
    raw = _sample_raw()
    ev_ok = Evidence(
        video_id="vid123",
        episode_no=540,
        start_seconds=135,
        source_span="More money never solves bad spending habits",
        source_lang="en",
        quote_type="verbatim",
        claim_type="practitioner",
        speaker="Alok Sama",
        recorded_on=date(2025, 10, 1),
        verification="span_matched",
    )
    matched, score = verify_source_span(ev_ok, raw)
    assert matched is True
    assert score >= 85

    ev_shifted = ev_ok.model_copy(update={"start_seconds": 300})
    errs, _ = validate_evidence_item(
        ev_shifted,
        _sample_ep(),
        {"vid123": raw},
        "test",
        pillar="money",
    )
    assert any("failed ±45s transcript match" in e for e in errs)


def test_belief_practice_blocked_in_money_playbook() -> None:
    raw = _sample_raw()
    ev_bad = Evidence(
        video_id="vid123",
        episode_no=540,
        start_seconds=120,
        source_span="More money never solves bad spending habits",
        source_lang="en",
        quote_type="paraphrase",
        claim_type="belief_practice",
        speaker="Alok Sama",
        recorded_on=date(2025, 10, 1),
        verification="human_verified",
    )
    ev_good = ev_bad.model_copy(update={"claim_type": "practitioner", "verification": "span_matched"})
    pb = Playbook(
        slug="test-money",
        pillar="money",
        subcategory="Broke by month-end",
        their_words_hinglish="Salary aati hai khatam ho jaati hai",
        their_words_en="Broke by month-end",
        tags=["#20s"],
        tonight=Tool(
            type="fill_script",
            scripts=[
                Script(tone="polite", template="Hi"),
                Script(tone="firm", template="No"),
            ],
        ),
        if_then="When salary arrives, I will transfer 10%.",
        why_it_happens=["Lifestyle creep eats raises."],
        sprint=Sprint(day1="Audit", day3="Automate", day7="Review"),
        dont_use_if=[Backfire(condition="In medical emergency", instead="Use cash")],
        proof=[ev_good, ev_bad],
        fact_card_text="Automate savings on salary day.",
        last_reviewed=date(2026, 11, 29),
    )
    errs, _ = validate_playbook(pb, _sample_ep(), {"vid123": raw})
    assert any("belief_practice" in e for e in errs)


def test_verbatim_forbidden_for_hindi_source() -> None:
    ev = Evidence(
        video_id="vid123",
        episode_no=540,
        start_seconds=120,
        source_span="दिस इज़ ओनली अ ब्रांड नेम",
        source_lang="hi",
        quote_type="verbatim",
        claim_type="practitioner",
        speaker="Guest",
        recorded_on=date(2025, 10, 1),
        verification="human_verified",
    )
    errs, _ = validate_evidence_item(ev, _sample_ep(), {}, "test", pillar="health")
    assert any("verbatim" in e for e in errs)
