# PodcastWiki v3 — Product, Data & Engineering Plan

> **Mission:** Turn long episodes of **Figuring Out with Raj Shamani** (`@RajShamani`) into a mobile-first, Hinglish-first wiki for real-life problems. Every visit ends with something *done* (a number, a filled-in script, a decision, a reminder), and every claim links to the exact moment in the episode.
>
> **Status (2026-11-29):** v3 replaces v2 after a review against real channel data, the FO126 transcript, PyPI, and a test of v2's search design (Appendix A). Nothing is built yet.

---

## 0. What changed from v2

| Area | v2 | v3 | Why |
|---|---|---|---|
| Core loop | Reading surfaces (Vault, Journeys, Tracks) | "Do it tonight" tools + 7-day sprint with calendar / WhatsApp reminders | Reading about an action isn't doing it; browser-only checklists die by Day 2 |
| Return visits | None | "This week in 3 minutes" digests + WhatsApp Channel | The show ships ~3 long episodes a week |
| Taxonomy | 7 pillars incl. "Health, AI & Big Picture" | 8 problem pillars incl. Scams & Safety, plus a browse-only "Understand the World" shelf | Junk-drawer pillar; scams are high-stakes and widely forwarded |
| Search | MiniSearch + 12-word synonym map | Crisis route → transliteration → Hinglish normalizer → stopwords → stemming → phrase banks | v2's design found the right playbook for 9 of 19 messy queries; 5 returned nothing |
| Search eval | 25 self-written queries, in Python | 150+ real-user queries, held-out split, Node eval of the shipped index | Python can't test the JS search; self-written queries test memory |
| Raw data | Transcripts committed to the public repo | `private/` (git-ignored); the public repo holds reviewed paraphrase + short spans | Copyright / takedown risk; free GitHub Pages needs a public repo |
| Extraction | Unspecified "reasoning pass" | Claude API Message Batches + structured outputs + source-span validation | No model, prompt or cost was defined; AI timestamps drift |
| Sync | Auto-ingest in GitHub Actions | CI only detects new episodes (RSS) and opens an issue; fetch + extract run at home | YouTube bot-walls cloud IPs |
| Data layers | Bronze / Silver / Gold + `clone_raw.py` + SHA-256 tests | `private/raw` → `private/runs/<hash>` → `content/` via reviewed PR | Copying a read-only folder protects nothing |
| Publishing | Fully autonomous | Autonomous code; human PR gate for content | Health, money and safety advice must be reviewed |
| Runtime | `.venv` on this machine's Python 3.9.0 | Python 3.12+ | yt-dlp 2026.11.23 needs ≥ 3.11; pydantic 2.14 needs ≥ 3.10 |

---

## 1. Channel & data reality (verified 2026-11-18 and 2026-11-29)

- **Channel:** `@RajShamani`, ID `UCzwCEE_PchiBULMnAJqhGVg`. Uploads playlist `UUzwCEE_PchiBULMnAJqhGVg`. RSS: `https://www.youtube.com/feeds/videos.xml?channel_id=UCzwCEE_PchiBULMnAJqhGVg` (latest ~15 uploads, no key needed).
- **Episodes:** numbered full episodes reached **FO589 on 2026-11-17**, about 3 a week (FO583–FO589 came out Nov 3–17). Lengths run from **40 min (FO473) to 4 h 19 min (FO364)**; most are 1.5–3 h. v2 research counted 2,600+ uploads including Shorts.
- **Episode codes are inconsistent in titles:** `FO589`, `FO 239`, `FO 85 -`, `| FO 147 |`, `F0572` (zero, not O), `FO566Raj Shamani`. Titles are also edited after release.
  → Key everything on `video_id`; parse `\bF[O0]\s?(\d{1,4})` into `episode_no`; send long uploads without a code to manual triage.
- **Captions:** `hi` auto-captions are **pure Devanagari, English words included** ("दिस इज़ ओनली अ ब्रांड नेम"). Names come out garbled (Revant → "रेवन", Parle-G → "Parleg", Raj Shamani → "राजमानी"); numbers survive ("1.4%", "52%"); segments are ~15 s apart (verified on FO126, `gndV_d_Q1SE`).
  → Never keyword-match transcripts against English or romanized text. English lines from Hindi episodes are translations. Guest names come from the title and description, never from captions.
- **Popularity ≠ usefulness:** 8 of the 12 most-viewed episodes in a 50-video sample are geopolitics, military, crime or a business saga. Seed by problem, not by views (§8).
- **Guest type sets the default evidence label** (overridable per claim):

| Guest type | Examples (from titles) | Default `claim_type` |
|---|---|---|
| Researchers & clinicians | Andrew Huberman, Dr Sahar Yousef, Vidita Vaidya, Adam Grant, Dr. K | `research` or `practitioner`, per claim |
| Practitioners & coaches | Vinh Giang, Mark Bowden, Mel Robbins | `practitioner` |
| Founders & investors | Kunal Shah, Asish Mohapatra, Saurabh Mukherjea | `personal_story` / `practitioner`; market calls go to digests only |
| Manifestation & spiritual | Mitesh & Indu (FO196, Law of Attraction) | `belief_practice`, never in Money or Health steps |
| Public figures & leaders | Khan Sir, Dr S. Jaishankar, Emmanuel Macron, Sam Altman | opinion → "Understand the World" shelf |

  Mind-healing claims (e.g. FO475) default to `contested` until checked against research.
- **Tooling:** this machine runs Python 3.9.0 (end of life). On 2026-11-29, yt-dlp 2026.11.23 required Python ≥ 3.11 and pydantic 2.14.4 required ≥ 3.10. YouTube often blocks yt-dlp and caption fetchers on cloud IPs such as GitHub Actions (youtube-transcript-api's docs warn about this).
  → Python 3.12+ locally; all YouTube fetching runs from a home connection.

---

## 2. Behavior design principles

1. **One primary action, mobile-first.** A tired 23-year-old at 11 PM sees one search box and six Hinglish-first problem cards. Nothing else competes above the fold.
2. **Do, don't read.** Every playbook opens with a tool that gives a usable output in under 3 minutes: a number, a filled-in script, or a decision.
3. **Follow-through lives outside the site.** Each action ends with an if-then plan ("When my salary comes on the 1st, I will…") and a reminder handed to Google Calendar / `.ics` or WhatsApp ("Message yourself"). Sprints are 7 days (Day 1 / 3 / 7), not 30.
4. **Normalize before correcting.** "Why this keeps happening (it's not just you)" → "What actually works" → "Do this tonight". No "the lie you're told" framing.
5. **Fill-in scripts, two tones.** Scripts reuse what the user typed into the tool, in a polite and a firm version, with a send button.
6. **Context boundaries.** Every playbook has "Don't use this if…" with an alternative, plus an exit for unsafe situations.
7. **Evidence honesty.** Every claim shows its evidence type, whether the words are verbatim, translated or paraphrased, and when it was recorded. What a guest said stays separate from our editorial read.
8. **Safety before search.** Crisis language routes to a helpline card before any result. Health pages give no doses; money pages give no buy/sell calls.

---

## 3. Taxonomy

Every playbook maps to **one pillar** + one subcategory + life-stage tags (`#student`, `#20s`, `#corporate`, `#founder`) + language tags (`#hinglish`, `#english`).

| Pillar · label | Slug | Subcategories (as problems) | Example card (Hinglish / English) |
|---|---|---|---|
| Money · *Paisa* | `money` | Broke by month-end · Debt, EMIs & credit cards · First ₹10k invested · Salary & raises | "Salary aati hai, 20 tarikh tak khatam" / "I earn okay but I'm broke by month-end" |
| Career & Studies · *Career aur Padhai* | `career` | Which course or college · Exams (UPSC/JEE/NEET) · First job · Stuck or switching · AI and my job | "Naukri chhodun ya nahi?" / "Should I quit my job?" |
| Work & People · *Office aur Log* | `work-people` | Ignored or talked over · Manager problems · Negotiating · Networking | "Meeting mein koi sunta nahi" / "People talk over me" |
| Own Income · *Apna Kaam* | `own-work` | Start with zero capital · First 10 customers · Pricing | "Bina paise ke kuch shuru karna hai" / "I want to start with zero capital" |
| Mind · *Dimaag* | `mind` | Overthinking & anxiety · Focus & scrolling · Rejection & failure · Feeling behind | "Sab mujhse aage nikal gaye" / "I feel behind everyone my age" |
| Relationships & Family · *Rishte* | `relationships` | Family pressure · Crush, breakup & dating · Loneliness · Toxic people | "Ghar wale shaadi ka pressure daal rahe hain" / "Family is pushing me to marry" |
| Health & Energy · *Sehat* | `health` | Sleep · Energy & food labels · Weight · Sexual health | "Hamesha thakaan rehti hai" / "I'm always tired" |
| Scams & Safety · *Dhokha* | `scams-safety` | Fraud calls & UPI · Fake jobs & loan apps · Investment scams & finfluencers · Label tricks | "Bank se call aaya, OTP maanga" / "A 'bank' caller asked for my OTP" |
| Understand the World *(browse only, not in triage)* | `world` | Geopolitics · Future of AI · True stories (crime, military, space) | — |

**Home cards (6), matched to the seed playbooks:** broke by month-end · people talk over me · should I quit my job · I feel behind · start with zero capital · can't focus, always on my phone. Crisis is a **route**, not a pillar (§4.6).

---

## 4. v1 features

### 4.1 Triage home
- Above the fold: one search box ("Apna problem likho, jaise dost ko text karte ho"), the six cards, and "None of these" → three tap-questions → best playbook. A slim strip: "Suspicious call or message? Check it here →" (Scams & Safety).
- Below: "This week in 3 minutes" (latest 3 digests), then the pillars.
- Nav: Home · Problems · This week. No separate diagnostic. Ctrl/Cmd+K is a desktop extra, added after mobile search ships.

### 4.2 Playbook page (mobile order)
1. Their words (Hinglish, then English) · tags · "Last reviewed".
2. **Do this tonight (10 min):** tool → output card → **[Remind me Day 3]** (Google Calendar link + `.ics`) **[Send to my WhatsApp]** (`https://wa.me/?text=…`). Reminder links carry `?day=3` / `?day=7`, so the page opens on the right step in any browser. `localStorage` is only a convenience (wrapped in try/catch).
3. Why this keeps happening (it's not just you): 3 lines max.
4. What works: 7-day sprint (Day 1 / 3 / 7).
5. Say this: fill-in script, polite + firm → [Copy] [WhatsApp] [Email].
6. Don't use this if… (each condition → alternative; unsafe → safety card).
7. Proof: ▶ chips such as `▶ FO588 · 34:10 · Vinh Giang · practitioner · English`. Only `span_matched` or `human_verified` claims get a timestamp chip; chapter-level links read "Discussed in this 12-min chapter".
8. Guests disagree (only when they do): each side with its ▶ chip.

On mobile, everything after step 2 is collapsed.

**Tool types** (logic lives in `web/src/tools/`, never in data):

| Type | Data | Example |
|---|---|---|
| `money_split` | labelled ₹ inputs (take-home, fixed costs, EMIs, variable spend) + output template | Broke by month-end → "Auto-transfer ₹X on salary day" |
| `fill_script` | inputs + polite and firm templates with `{blanks}` | Underpaid → raise-ask message |
| `scorecard` | 5–7 yes/no questions + verdict bands | Should I quit? → stay / prepare / leave |

**Video:** thumbnail facade (`i.ytimg.com/vi/<id>/hqdefault.jpg` + play button); `youtube-nocookie.com/embed/<id>?start=<s>&autoplay=1` loads only on tap; always show **Open in YouTube @ MM:SS ↗** (`youtube.com/watch?v=<id>&t=<s>s`, opens the app on Android).

### 4.3 "This week in 3 minutes" (episode digests)
- Every new episode gets a digest **within 48 h of release**: 3 takeaways (each with evidence), 1 action, the 2 best moments (▶), "Watch if…", "Skip if…", optional fact card.
- Market views → banner "Recorded <date>. Market views go stale." Medical content → "Talk to a doctor before changing medication, diet or supplements."
- Pages: `/this-week/` (latest 6) and `/episodes/FO<no>/`.
- The back catalog is digested later, in the order playbooks need proof.

### 4.4 Hinglish search (tested design, Appendix A)
Same code at index and query time, in `web/src/search/`:
1. **Crisis check first** (English, romanized Hindi, Devanagari) → safety card instead of results.
2. **Devanagari → Latin** transliteration.
3. **Spelling normalizer:** lowercase; `aa→a`, `ee→i`, `oo→u`, `ai→e`, `au/ou→o`, `w→v`, `z→j`, `ph→f`, `q→k`; collapse repeated letters; `nhi/nai/nahin/nahee→nahi`. **Protect acronyms:** AI, EMI, SIP, UPI, OTP, KYC, CA, MBA, IAS, UPSC, NEET, JEE.
4. **Stopwords:** ~120 Hinglish particles (hai, ke, ne, se, ko, le, kya, raha, nahi…) + English stopwords.
5. **English stemming** (save / saving / savings).
6. **Index curated text only:** phrase bank ×3, title ×3, subcategory ×2, steps ×1, digest titles and takeaways ×1. Never transcripts.
7. **Prefix** only on the last typed word (≥ 3 letters); **fuzzy** (0.2) only on words of ≥ 5 letters.
8. **Phrase banks:** 30–50 ways people actually say each problem (Hinglish, English, Devanagari) in `content/phrases/<slug>.txt`. Extraction proposes them, review approves them, "None of these?" feedback grows them.
9. **No result →** three tap-questions + "Tell us your problem in one line" (a form the user owns).

**Eval gate:** `content/search-eval/queries.jsonl` rows carry `query`, `expected`, `split` (`dev` | `test`) and `source` (`real_user` | `synthetic` | `probe`).
- Collect **150+ queries from ~20 real target users** ("type it the way you'd text a friend") *before* writing phrase banks; hold out half as `test`.
- `web/tests/search.eval.mjs` runs in Node against the built index.
- Gates: test-split top-3 ≥ 85%, zero-result rate < 5%, crisis recall 100%. Until real queries exist, the dev split (probe + synthetic) is a smoke test only.

### 4.5 Share & return loop
- **Fact cards:** one per playbook and digest (1080×1350 PNG, built at deploy), e.g. FO126 at 11:27: "'Cashew almond' cookies: 1.4% almond, 0.4% cashew. Flip the pack." + episode, timestamp, URL. Tool outputs export as personal cards ("My month-end leak: ₹6,200").
- **Link previews:** per-route `og:image` (1200×630, ≤ 200 KB) plus title and description in the static route shells.
- **Share text** (Hinglish, friend tone): "Ye 7 din ka challenge saath karein? <title> <url>".
- **WhatsApp Channel** (user-run): 1 problem + 1 action + link, 3× a week, timed with new episodes. `pipeline/channel_post.py` drafts the post from a digest.
- **Return triggers:** Day 3 / Day 7 reminders, weekly digests, the Channel.

### 4.6 Trust & safety rules
- **Evidence chip on every claim:** `research` · `practitioner` · `personal_story` · `belief_practice` · `contested`. `belief_practice` never appears in Money or Health steps.
- **Quote types:** quotation marks only for `verbatim` English. `translated` lines show the original (≤ 200 chars) and timestamp underneath.
- **Staleness:** `recorded_on` on every claim; `ages_fast` claims (prices, laws, products, markets) show "May be outdated" after 12 months.
- **Money:** lasting mechanics only (cash flow, emergency fund, high-interest debt, term insurance, how to check an adviser is SEBI-registered). No buy/sell/timing calls; market views live only in digests.
- **Health:** no doses or protocols. "Questions to ask your doctor", red flags, and "See a doctor first if you're pregnant, diabetic, on medication or under 18."
- **Safety card** (`content/safety.json`, each number with `verified_on`): Tele-MANAS **14416** / 1-800-891-4416 (free, 24×7), **112** emergency, **181** women's helpline. Re-verify before launch and every 6 months. Boundary and confrontation scripts carry "Don't use this if you feel unsafe" → safety card.
- **What they said vs. our read:** editorial interpretation is labelled and never attributed to a guest.

### Cut from v1 (v2 backlog)
Guest Journey Matrix + Comparison Mode · Golden Lines Vault as a destination (1–2 proof lines live inside playbooks) · 4 Learning Tracks + "Pick Your Bottleneck" · Shorts ingestion · Ctrl/Cmd+K until mobile search ships · print cheat sheet (replaced by "Save as image") · embedding search · accounts and cross-device sync.

---

## 5. Architecture

### 5.1 Repo layout
```text
PodcastWiki/                              public repo → GitHub Pages
├── .github/
│   ├── workflows/deploy.yml              tests + search eval + build + budgets + deploy (push to main)
│   ├── workflows/detect_new.yml          daily + manual: RSS → "FO<no> is out" issue (no YouTube scraping)
│   └── pull_request_template.md          content review checklist (§6)
├── .gitignore                            private/, .venv/, node_modules/, dist/, web/public/data/, .env, CLAUDE_TO_GEMINI_HANDOFF.md
├── PLAN.md · README.md
├── pyproject.toml                        requires-python >= 3.11; yt-dlp (minimum pin; run.py upgrades it before each fetch), anthropic, pydantic >= 2.14, rapidfuzz, pytest
├── content/                              reviewed, publishable; changes only via PR
│   ├── categories.json                   pillars, subcategories, Hinglish labels, home cards
│   ├── episodes.json                     video_id, episode_no, title, published_at, duration_s, caption_lang, digest status
│   ├── playbooks/<slug>.json
│   ├── digests/FO<no>.json
│   ├── phrases/<slug>.txt                phrase banks (en / hinglish / देवनागरी)
│   ├── safety.json                       crisis patterns + helplines with verified_on
│   └── search-eval/queries.jsonl
├── pipeline/
│   ├── schema.py                         Pydantic models (§5.4) + JSON Schema export
│   ├── episodes.py                       title parser + full-episode check (code present, duration ≥ 25 min)
│   ├── detect_new.py                     CI: RSS → FO codes not in episodes.json → GitHub issue (dedupe by episode_no)
│   ├── fetch.py                          HOME: yt-dlp metadata + chapters + captions (json3) → private/raw/<video_id>.json
│   ├── extract.py                        HOME: Claude Message Batches → private/runs/<hash>/<video_id>.json
│   ├── validate.py                       schema + source-span re-match + guardrail lints
│   ├── propose_pr.py                     HOME: validated candidates → content/ on a branch + Markdown summary → PR
│   ├── run.py                            python pipeline/run.py FO590 [FO591 …] = fetch → extract → validate → propose_pr
│   ├── build_web_data.py                 content/ → web/public/data/ split payloads + size budgets
│   └── channel_post.py                   digest → WhatsApp Channel post text
├── private/                              git-ignored, never published
│   ├── raw/<video_id>.json               verbatim metadata, chapters, captions
│   └── runs/<hash>/<video_id>.json       extraction output; <hash> = sha256(prompt + model + schema version)
├── research/search_probe.mjs             2026-11-29 probe of the v2 search design (Appendix A)
├── tests/                                pytest: schema, title parser (real variants), span validator, private/ not tracked
└── web/
    ├── package.json                      React 18, TypeScript, Vite, Tailwind CSS, MiniSearch, Lucide
    ├── src/search/                       normalize.ts, stopwords.ts, crisis.ts, index config (ported from research/search_probe.mjs)
    ├── src/tools/                        MoneySplit, FillScript, Scorecard
    ├── scripts/generate_static_routes.mjs   per-route HTML shells + OG tags + 404.html
    ├── scripts/generate_cards.mjs           fact cards (1080×1350) + og:image (1200×630)
    ├── tests/search.eval.mjs                Node eval against the built index
    └── public/data/                      built: boot.json, search-index.json, playbooks/<slug>.json, digests/FO<no>.json
```
Optional: back up `private/` to a separate private repo (ask the user before creating it).

### 5.2 Weekly flow
```text
detect_new.yml (CI, daily) ──► issue "FO590 is out"
                                   │  on the home connection
                                   ▼
python pipeline/run.py FO590:  fetch ─► extract (Batch) ─► validate ─► propose_pr ─► PR "Digest FO590"
                                   │
                                   ▼
user reviews (PR checklist) ─► merge ─► deploy.yml ─► live within 48 h of release
                                   │
                                   ▼
channel_post.py ─► user posts to the WhatsApp Channel
```

### 5.3 Extraction (Claude API)
- **Model:** `claude-opus-5-5` with `output_config.effort: "high"` (its default is `medium`); adaptive thinking is on by default.
- **Endpoint:** Message Batches (50% off). `custom_id` = `video_id`; results arrive in any order. Check each result's status and `stop_reason` (`refusal`, `max_tokens`) and re-queue failures.
- **Output:** structured outputs (`output_config.format`) with a JSON Schema exported from `EpisodeExtraction` (§5.4). Keep that schema simple (no free-form dicts or tuples) and check the SDK docs for the exact request shape before coding.
- **Input per request:** title, description, chapters, full timestamped transcript, plus `video_id`, `episode_no` and publish date. A 4-hour Devanagari transcript fits in the 1M-token context, so no chunking.
- **Prompt rules:** names only from title and description; every claim returns `source_span` (exact original-script text) + `start_seconds`; label `claim_type` and `quote_type`; no doses, no buy/sell calls; propose phrase-bank lines for related playbooks.
- **Caching:** keep the system prompt and schema byte-identical across requests.
- **Credentials:** `ANTHROPIC_API_KEY` (or `ant auth login`) on the home machine only. Never in CI or the repo.
- **Cost (rough, batch rates $2 / $10 per million input / output tokens):** ~$0.10–0.30 per episode → seed set (16) ≈ $2–5; full back catalog (~590) ≈ $60–180. Run `count_tokens` on 5 real transcripts before the seed batch: Devanagari uses noticeably more tokens than English.

### 5.4 Schema (`pipeline/schema.py`, Pydantic v2)
```python
from datetime import date
from typing import Literal
from pydantic import BaseModel, Field

ClaimType = Literal["research", "practitioner", "personal_story", "belief_practice", "contested"]
Pillar = Literal["money", "career", "work-people", "own-work", "mind",
                 "relationships", "health", "scams-safety", "world"]

class Evidence(BaseModel):
    video_id: str                                   # copied from the input; validate.py overwrites from metadata
    episode_no: int                                 # from \bF[O0]\s?(\d{1,4}); overwritten from metadata
    start_seconds: int = Field(ge=0)
    source_span: str = Field(min_length=12, max_length=200)   # original-script text, re-found within ±45 s
    source_lang: Literal["en", "hi", "hinglish"]
    quote_type: Literal["verbatim", "translated", "paraphrase"]
    claim_type: ClaimType
    speaker: str                                    # from title/description, never from captions
    recorded_on: date                               # overwritten from metadata
    ages_fast: bool = False                         # prices, laws, products, markets
    verification: Literal["span_matched", "human_verified", "chapter_only"] = "span_matched"

# ---- what Claude returns per episode (the structured-output schema) ----
class Claim(BaseModel):
    text: str                                       # our paraphrase, in English
    pillar: Pillar
    subcategory: str
    evidence: Evidence

class Takeaway(BaseModel):
    text: str
    evidence: Evidence

class Digest(BaseModel):
    takeaways: list[Takeaway] = Field(min_length=3, max_length=3)
    one_action: str
    best_moments: list[Evidence] = Field(min_length=2, max_length=2)
    watch_if: str
    skip_if: str
    has_market_views: bool
    has_medical_content: bool
    fact_card_text: str | None = Field(default=None, max_length=140)

class PhraseSuggestion(BaseModel):
    playbook_slug: str
    phrases: list[str]                              # Hinglish / English / Devanagari

class EpisodeExtraction(BaseModel):
    digest: Digest
    claims: list[Claim]
    phrase_suggestions: list[PhraseSuggestion] = []

# ---- what reviewers publish (validated at build time) ----
class ToolInput(BaseModel):
    id: str
    label: str
    kind: Literal["rupees", "number", "text", "choice"]
    choices: list[str] = []

class Script(BaseModel):
    tone: Literal["polite", "firm"]
    template: str                                   # {blanks} bound to tool inputs

class Tool(BaseModel):
    type: Literal["money_split", "fill_script", "scorecard"]
    inputs: list[ToolInput] = []
    output_template: str = ""                       # money_split: "Auto-transfer ₹{save} on salary day"
    scripts: list[Script] = []                      # fill_script: polite + firm
    questions: list[str] = []                       # scorecard: 5–7 yes/no questions
    bands: list[str] = []                           # scorecard: verdict + next step per score band

class Sprint(BaseModel):
    day1: str
    day3: str
    day7: str

class Backfire(BaseModel):
    condition: str
    instead: str

class Disagreement(BaseModel):
    summary: str
    side_a: Evidence
    side_b: Evidence

class Playbook(BaseModel):
    slug: str
    pillar: Pillar                                  # never "world" (validate.py)
    subcategory: str
    their_words_hinglish: str
    their_words_en: str
    tags: list[str]
    tonight: Tool
    if_then: str                                    # "When ___, I will ___"
    why_it_happens: list[str] = Field(max_length=3)
    sprint: Sprint
    dont_use_if: list[Backfire] = Field(min_length=1)
    proof: list[Evidence] = Field(min_length=2)
    disagreements: list[Disagreement] = []
    fact_card_text: str = Field(max_length=140)
    last_reviewed: date
```

### 5.5 Validation rules (`validate.py` + tests)
- Bounds: `0 ≤ start_seconds < duration_s`; every `video_id` exists in `content/episodes.json`.
- **Span check:** `source_span` must fuzzy-match (rapidfuzz `partial_ratio` ≥ 85) transcript text within `start_seconds ± 45 s`. Otherwise the claim drops to `chapter_only` (no timestamp chip) or is rejected.
- `quote_type == "verbatim"` only when `source_lang == "en"`.
- `belief_practice` claims can't be proof in `money` or `health` playbooks. Playbooks never use the `world` pillar.
- **Lints** (warnings in the PR): dosage patterns (`\b\d+\s?(mg|mcg|iu)\b`) in health text; buy/sell/target-price language in money text; transcript text longer than 200 chars copied into `content/`.
- Every playbook: ≥ 2 proof items, ≥ 1 `span_matched`, ≥ 1 `dont_use_if`; `scorecard` tools have 5–7 questions; `fill_script` tools have a polite and a firm script.
- **Repo guard:** `git ls-files private/` must be empty (pytest + CI).

### 5.6 Web build, budgets & routes
- `build_web_data.py` emits `boot.json` (≤ 80 KB gzipped: categories, home cards, latest digest summaries), `search-index.json` (≤ 250 KB gzipped, lazy-loaded on focus or idle), and per-slug playbook and digest JSON. CI fails if a budget is exceeded.
- `BrowserRouter` with `base: '/PodcastWiki/'`. `generate_static_routes.mjs` writes HTML shells for `/playbooks/<slug>/`, `/pillars/<slug>/`, `/episodes/FO<no>/` and `/this-week/` with route-specific `<title>`, description and `og:image`, plus `404.html`.
- `generate_cards.mjs` renders fact cards and og images at build time (e.g. satori + resvg).
- Targets: Lighthouse mobile performance ≥ 90 on the home page and one playbook; no iframe loads before a tap.

### 5.7 CI
- `deploy.yml` (push to `main`): `pytest` → `node web/tests/search.eval.mjs` → `npx tsc --noEmit` → build (data, routes, cards) → budget checks → deploy to Pages. Needs only the default token.
- `detect_new.yml` (daily + manual): `python pipeline/detect_new.py` reads the RSS feed and opens one issue per new FO code (label `new-episode`, deduped by episode_no). If the feed is blocked, fall back to the Data API `playlistItems.list` on `UUzwCEE_PchiBULMnAJqhGVg` (1 quota unit per call; API key in repo secrets, provided by the user).

---

## 6. Execution policy, git & deployment

- **Code is autonomous:** environment setup, pipeline, web app, tests, CI, checkpoint commits and pushes run end-to-end without interrupting the user, unless a hard blocker occurs (missing credentials, CAPTCHA/bot gate, unresolvable network or permission failure, Python < 3.11).
- **Content has a human gate:** anything that adds or changes `content/` goes through a PR the user reviews and merges. The agent may open content PRs but never merges them. The PR template's checklist: evidence chips correct · timestamps land on the claim · no doses, no buy/sell calls · safety card on confrontation scripts · translations marked · nothing over 200 chars copied from a transcript.
- **User-owned tasks:** install Python 3.12+ (e.g. `winget install Python.Python.3.12`) · set `ANTHROPIC_API_KEY` locally · collect 150+ real search queries from ~20 people · create the WhatsApp Channel and the feedback form · approve any private backup repo · re-verify helpline numbers · review and merge content PRs.
- **Repo:** `https://github.com/buildcool/PodcastWiki.git` (local `main` branch initialized at `d:\Claude\github\PodcastWiki`).
- **Commit Author Policy:** All commits authored and pushed strictly as `buildcool <331665223+buildcool@users.noreply.github.com>` (no Gemini authorship or co-author trailers).
- **Checkpoints:** commit and push to `origin/main` at the end of each phase in §7, so GitHub keeps a clean, auditable history.

---

## 7. Phases & acceptance checks

**Phase 0 — Prerequisites (user + agent)**
- Python 3.12+ venv; `ANTHROPIC_API_KEY` set locally; `.gitignore` committed before any fetch.
- User starts collecting real queries (a WhatsApp message to ~20 people: "Apna sabse bada problem waise likho jaise dost ko text karte ho").
- ✅ venv `python --version` ≥ 3.11; `git check-ignore private/` succeeds.

**Phase 1 — Foundation & pipeline → Checkpoint 1**
- `pyproject.toml`, `pipeline/*` (§5.1), `tests/*`, PR template, `detect_new.yml`.
- ✅ Title-parser tests pass on the real variants (`FO589`, `FO 239`, `FO 85 -`, `F0572`, `FO566Raj Shamani`); the span validator rejects a shifted timestamp in a fixture; `git ls-files private/` is empty.

**Phase 2 — Seed content → Checkpoint 2 (after the user merges)**
- Fetch the 16 seed episodes (§8) into `private/raw/`; `count_tokens` on 5; one extraction batch; validate.
- From validated claims, draft **10 playbooks** (at least one per problem pillar, incl. Scams & Safety and one per home card), **16 digests**, phrase banks (30–50 per playbook) and `safety.json`; open content PR(s) for the user to review and merge.
- ✅ All models validate; every playbook has a tool, an if-then line, ≥ 2 proof items with ≥ 1 `span_matched`; no unexplained lint warnings in the PR.

**Phase 3 — Web app → Checkpoint 3**
- Triage home, pillar pages, playbook page (§4.2 order) with the three tool types, reminders (calendar, `.ics`, WhatsApp), fact cards and og images, "This week" and episode pages, Scams strip, video facade, search pipeline (§4.4) ported from `research/search_probe.mjs`.
- ✅ At 390×844 the tool is visible without scrolling on every playbook; `?day=3` opens the Day 3 step in a fresh browser; Devanagari, Hinglish and crisis queries behave as in Appendix A.

**Phase 4 — Verification & CI → Checkpoint 4**
- `pytest`; `node web/tests/search.eval.mjs` (dev-split smoke test now, test-split gate once real queries are in); `npx tsc --noEmit`; `npm run build`; payload budgets; Lighthouse mobile; browser QA on mobile and desktop viewports; WhatsApp preview check on a real phone (user); `deploy.yml` live.
- ✅ All gates green; first deploy live on GitHub Pages.

**Phase 5 — Weekly operation**
- Each `new-episode` issue → `python pipeline/run.py FO<no>` at home → PR → review → merge → deploy → Channel post. Target: digest live within 48 h of release.
- Monthly: re-run the search eval and review `ages_fast` claims older than 12 months.

---

## 8. Seed episodes (Phase 2)

Picked by home card and pillar, not by views. The English/Hinglish mix is deliberate: FO126 has verified Devanagari captions, so the hard path gets tested first.

| Problem (pillar) | Episode | `video_id` | Guest | Expected captions (verify on fetch) |
|---|---|---|---|---|
| Broke by month-end (money) | FO540 Money Trap: Why More Money Won't Make You Rich | `5UTkieEX-bA` | Alok Sama | English |
| Money mindset (money) | FO389 Why the Rich Think Differently | `YIszsqhLGIs` | Kunal Shah | Hinglish |
| Should I quit / not growing (career) | FO558 Top CTO's Advice: The Real Reason You Are Not Growing | `XwawXRaNfzM` | Sauvik Banerjjee | Hinglish |
| AI and my job (career) | FO589 Why AI Will Replace These Jobs: The Skills You Need Next | `8ol3j7o1U7o` | Sachin Puri | Hinglish |
| People ignore me (work-people) | FO588 Why Your Communication Makes People Ignore You | `BgeNDG5jD60` | Vinh Giang | English |
| People dislike me (work-people) | FO549 Habits That Make People Dislike You | `YMTJw1G3yOM` | Mark Bowden | English |
| Feeling behind (mind) | FO584 How To Make The Next 10 Years The Best Years Of Your Life | `RR2bORcvzKs` | Mel Robbins | English |
| Dark place, anxiety (mind) | FO570 How To Escape A Dark Place, Beat Anxiety & Take Back Control | `d6mAi5kHsxc` | Scott Galloway | English |
| Focus & memory (mind) | FO559 Neuroscientist's Guide To 10X Your Focus & Memory | `4Vz6L8B73i4` | Dr Sahar Yousef | English |
| Focus & addiction (mind) | FO403 Billionaire's Brain vs Your Brain | `fHBR1j1kJ1I` | Dr Sweta | Hinglish |
| Zero capital (own-work) | FO567 Boring Business Masterclass: ₹1000 Cr Opportunity | `GhZgfEfz8og` | Asish Mohapatra | Hinglish |
| Earning with AI (own-work) | FO376 Start Earning Money With AI: Free Tools & Business Ideas | `0-FUhQKe-eU` | Vaibhav Sisinty | Hinglish |
| Choosing the wrong partner (relationships) | FO541 Psychology Behind Cheating & Choosing Wrong Partner | `t8sS6Lk3cYo` | Dr. K | English |
| Reading people, better friends (relationships) | FO576 How to Read People, Build Trust & Choose Better Friends | `khp7AnOJn8g` | Adam Grant | English |
| Fraud calls (scams-safety) | FO543 Why Fraud Calls Work: The Psychology of Trust & Authority | `5pZuXAUke9w` | Sunil Bajpai | Hinglish |
| Food label tricks (health) | FO126 Exposing Food Items You Consume Daily | `gndV_d_Q1SE` | Revant Himatsingka (Foodpharmer) | `hi` Devanagari (verified) |

FO126 was recorded in September 2023, so its product facts get `ages_fast: true`.

---

## 9. How we'll know it works

Starting targets for v1 (revise after a month of data):
- **Activation:** ≥ 30% of playbook visits produce a tool output.
- **Follow-through:** ≥ 15% of tool outputs add a reminder (calendar or WhatsApp).
- **Return:** share of visitors who come back within 7 days (reminder links, digests, Channel).
- **Search:** production zero-result rate < 5%.
- **Sharing:** share taps per 100 playbook visits.

Use a cookie-free analytics tool (the user picks one in Phase 4). Record event counts only, never raw search text, tool inputs or money figures: those can carry crisis, health or financial details.

---

## Appendix A — Search probe (2026-11-29)

`research/search_probe.mjs`: MiniSearch 7.1.0 over 21 sample playbooks written from v2's pain triggers, 19 messy queries (romanized Hinglish, Devanagari, spelling variants, one crisis).

| Design | Right playbook in top 3 | Zero-result queries |
|---|---|---|
| v2 as written (prefix + fuzzy 0.2 + 12-word synonym map) | 9 / 19 | 5: both Devanagari queries, two spelling variants, the crisis query |
| + normalizer, stopwords, small lexicon, limited prefix/fuzzy, crisis route | 18 / 19 (optimistic: the lexicon was written after seeing the queries) | 0 (the crisis query routes to the safety card) |

- **v2 failure classes:** Devanagari never matched; spelling variants (`pese`, `nokri`) returned nothing; short Hindi words acted as wildcards (`hai`→`ai`, `ke`→`keep`, `ne`→`negotiation`, `log`→`fog`, `band`→`and`); no crisis route.
- **Still failing after the fix:** `paisa save nahi hota` (`save` ≠ `savings`; "money" appears in every money playbook). Needs stemming + phrase banks.
- **Run:** `cd research && npm init -y && npm i minisearch@7.1.0 && node search_probe.mjs`
