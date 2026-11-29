export type ClaimType =
  | 'research'
  | 'practitioner'
  | 'personal_story'
  | 'belief_practice'
  | 'contested'

export type PillarSlug =
  | 'money'
  | 'career'
  | 'work-people'
  | 'own-work'
  | 'mind'
  | 'relationships'
  | 'health'
  | 'scams-safety'
  | 'world'

export interface Evidence {
  video_id: string
  episode_no: number
  start_seconds: number
  source_span: string
  source_lang: 'en' | 'hi' | 'hinglish'
  quote_type: 'verbatim' | 'translated' | 'paraphrase'
  claim_type: ClaimType
  speaker: string
  recorded_on: string
  ages_fast: boolean
  verification: 'span_matched' | 'human_verified' | 'chapter_only'
  chapter_title?: string | null
  chapter_duration_s?: number | null
}

export interface ToolInput {
  id: string
  label: string
  kind: 'rupees' | 'number' | 'text' | 'choice'
  placeholder: string
  default_value?: string | number | null
  choices: string[]
}

export interface ScriptTemplate {
  tone: 'polite' | 'firm'
  label: string
  template: string
}

export interface ToolConfig {
  type: 'money_split' | 'fill_script' | 'scorecard'
  title: string
  inputs: ToolInput[]
  output_template: string
  scripts: ScriptTemplate[]
  questions: string[]
  bands: string[]
}

export interface SprintConfig {
  day1: string
  day3: string
  day7: string
}

export interface BackfireConfig {
  condition: string
  instead: string
  is_unsafe?: boolean
}

export interface DisagreementConfig {
  summary: string
  side_a: Evidence
  side_b: Evidence
}

export interface Playbook {
  slug: string
  pillar: Exclude<PillarSlug, 'world'>
  subcategory: string
  their_words_hinglish: string
  their_words_en: string
  tags: string[]
  tonight: ToolConfig
  if_then: string
  why_it_happens: string[]
  sprint: SprintConfig
  dont_use_if: BackfireConfig[]
  proof: Evidence[]
  disagreements: DisagreementConfig[]
  fact_card_text: string
  last_reviewed: string
}

export interface PlaybookSummary {
  slug: string
  pillar: Exclude<PillarSlug, 'world'>
  subcategory: string
  their_words_hinglish: string
  their_words_en: string
  tags: string[]
  tool_type: 'money_split' | 'fill_script' | 'scorecard'
  last_reviewed: string
}

export interface DigestSummary {
  episode_no: number
  code: string
  video_id: string
  title: string
  guest: string
  published_at: string
  duration_s: number
  pillar: PillarSlug
  one_action: string
  has_market_views: boolean
  has_medical_content: boolean
  fact_card_text?: string | null
}

export interface EpisodeChapter {
  title: string
  start_seconds: number
  end_seconds?: number | null
}

export interface PublishedDigest {
  episode_no: number
  video_id: string
  title: string
  guest: string
  published_at: string
  duration_s: number
  pillar: PillarSlug
  takeaways: { text: string; evidence: Evidence }[]
  one_action: string
  best_moments: Evidence[]
  watch_if: string
  skip_if: string
  has_market_views: boolean
  has_medical_content: boolean
  fact_card_text?: string | null
  last_reviewed: string
  chapters?: EpisodeChapter[]
}

export interface CategoryPillar {
  slug: PillarSlug
  title: string
  hinglish_label: string
  description: string
  subcategories: string[]
  browse_only: boolean
}

export interface HomeCard {
  playbook_slug: string
  title_hinglish: string
  title_en: string
  pillar: Exclude<PillarSlug, 'world'>
  time_label: string
}

export interface Helpline {
  name: string
  number: string
  hours: string
  notes: string
  verified_on: string
}

export interface SafetyConfig {
  crisis_patterns: string[]
  helplines: Helpline[]
  disclaimer: string
}

export interface BootPayload {
  categories: {
    pillars: CategoryPillar[]
    home_cards: HomeCard[]
  }
  safety: SafetyConfig
  playbooks: PlaybookSummary[]
  latest_digests: DigestSummary[]
  all_digests: DigestSummary[]
  episodes_count: number
  vault_count?: number
  journeys_count?: number
  tracks_count?: number
}

export interface GoldenLine {
  id: string
  line: string
  speaker: string
  pillar: PillarSlug
  mood: 'clarity' | 'courage' | 'money' | 'people'
  problem_tag: string
  apply_today: string
  works_best_when: string
  trap_or_exception: string
  evidence: Evidence
}

export interface GuestJourney {
  id: string
  guest: string
  role_company: string
  pillar: PillarSlug
  rock_bottom: string
  ugly_mistake: string
  inflection_point: string
  luck_timing_factors: string
  transferable_mechanics: string
  operating_rule: string
  evidence: Evidence
}

export interface TrackStep {
  title: string
  playbook_slug: string
  summary: string
  minutes: number
}

export interface LearningTrack {
  slug: string
  title: string
  hinglish_subtitle: string
  bottleneck_label: string
  pillar: Exclude<PillarSlug, 'world'>
  total_minutes: number
  steps: TrackStep[]
}

export interface SearchDocument {
  id: string
  kind: 'playbook' | 'digest'
  slug: string
  pillar: PillarSlug
  subcategory: string
  title: string
  hinglish: string
  phrases: string
  steps: string
  tags: string
}
