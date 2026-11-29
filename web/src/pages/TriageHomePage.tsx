import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Compass, Search, ShieldAlert, Sparkles } from 'lucide-react'
import type { BootPayload, SearchDocument } from '../types/wiki'
import { loadSearchIndex } from '../utils/data'
import { createWikiSearchEngine } from '../search/engine'
import { SafetyCard } from '../components/SafetyCard'

interface Props {
  boot: BootPayload
  focusSignal?: number
}

const TAP_ROUTER: {
  label: string
  options: { text: string; slug: string }[]
}[] = [
  {
    label: 'Money, Salary or Job?',
    options: [
      { text: 'Broke by 20th / EMIs', slug: 'broke-by-month-end' },
      { text: 'Ask for a raise', slug: 'salary-raise-negotiation' },
      { text: 'Should I quit my job?', slug: 'should-i-quit-my-job' },
      { text: 'Start with ₹0 capital', slug: 'start-with-zero-capital' },
    ],
  },
  {
    label: 'People, Confidence or Dating?',
    options: [
      { text: 'Ignored in meetings', slug: 'people-talk-over-me' },
      { text: 'Wrong partner / breakup', slug: 'choosing-wrong-partner' },
    ],
  },
  {
    label: 'Mind, Phone, Food or Scams?',
    options: [
      { text: 'Feel behind & overthinking', slug: 'i-feel-behind-everyone' },
      { text: 'Reels / phone addiction', slug: 'cant-focus-scrolling' },
      { text: 'Suspicious bank/police call', slug: 'spot-fraud-calls-upi' },
      { text: 'Packaged food labels', slug: 'read-food-labels-honestly' },
    ],
  },
]

export function TriageHomePage({ boot, focusSignal = 0 }: Props) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [searchDocs, setSearchDocs] = useState<SearchDocument[] | null>(null)
  const [showRouter, setShowRouter] = useState(false)
  const [routerStep, setRouterStep] = useState(0)

  const ensureSearchLoaded = () => {
    if (!searchDocs) {
      loadSearchIndex()
        .then(setSearchDocs)
        .catch(() => setSearchDocs([]))
    }
  }

  useEffect(() => {
    const timer = setTimeout(ensureSearchLoaded, 1200)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (focusSignal > 0) {
      ensureSearchLoaded()
      inputRef.current?.focus()
      inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [focusSignal])

  const engine = useMemo(() => {
    if (!searchDocs) return null
    return createWikiSearchEngine(searchDocs, boot.safety.crisis_patterns)
  }, [searchDocs, boot.safety.crisis_patterns])

  const searchOut = useMemo(() => {
    if (!query.trim()) return null
    if (!engine) return { crisis: false, results: [] }
    return engine.search(query)
  }, [query, engine])

  const pillarTitleMap = useMemo(
    () => new Map(boot.categories.pillars.map((p) => [p.slug, p])),
    [boot.categories.pillars]
  )

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:pt-10">
      {/* Above the fold: One search box + 6 Hinglish-first problem cards */}
      <section aria-label="Triage search">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
          Figuring Out · Problem Wiki
        </p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
          What are you figuring out tonight?
        </h1>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onFocus={ensureSearchLoaded}
            onChange={(e) => {
              ensureSearchLoaded()
              setQuery(e.target.value)
            }}
            placeholder="Apna problem likho, jaise dost ko text karte ho..."
            aria-label="Search your problem in Hinglish, Hindi, or English"
            className="w-full rounded-2xl border-2 border-stone-300 bg-white py-3.5 pl-11 pr-4 text-base text-stone-900 shadow-sm placeholder:text-stone-400 focus:border-amber-600 focus:outline-none"
          />
        </div>

        {/* Crisis card or instant search results */}
        {searchOut?.crisis && (
          <div className="mt-4">
            <SafetyCard safety={boot.safety} />
          </div>
        )}

        {searchOut && !searchOut.crisis && query.trim() && (
          <div className="mt-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm">
            {searchOut.results.length > 0 ? (
              <ul className="divide-y divide-stone-100">
                {searchOut.results.slice(0, 6).map((res) => {
                  const target =
                    res.kind === 'playbook' ? `/playbooks/${res.slug}/` : `/episodes/${res.slug}/`
                  const pillarInfo = res.pillar ? pillarTitleMap.get(res.pillar) : undefined
                  return (
                    <li key={res.id}>
                      <Link
                        to={target}
                        className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-amber-50/70"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-stone-700">
                              {res.kind === 'playbook' ? 'Playbook' : res.slug}
                            </span>
                            {pillarInfo && (
                              <span className="text-xs font-medium text-amber-800">
                                {pillarInfo.title}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-sm font-semibold text-stone-900">
                            {res.hinglish || res.title}
                          </p>
                          {res.hinglish && (
                            <p className="truncate text-xs text-stone-500">{res.title}</p>
                          )}
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="p-2 text-sm text-stone-700">
                <p className="font-semibold text-stone-900">
                  No exact match yet for &ldquo;{query}&rdquo;.
                </p>
                <p className="mt-1 text-xs text-stone-600">
                  Pick your area below or tell us your problem in one line so we add it next.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {TAP_ROUTER.map((grp, i) => (
                    <button
                      key={grp.label}
                      type="button"
                      onClick={() => {
                        setShowRouter(true)
                        setRouterStep(i)
                      }}
                      className="rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                    >
                      {grp.label}
                    </button>
                  ))}
                  <a
                    href={`mailto:?subject=${encodeURIComponent('PodcastWiki Problem Request')}&body=${encodeURIComponent(query)}`}
                    className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900"
                  >
                    Tell us your problem in 1 line →
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Slim scams & safety strip */}
        <Link
          to="/playbooks/spot-fraud-calls-upi/"
          className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2 text-xs font-semibold text-rose-900 transition hover:bg-rose-100/70"
        >
          <span className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-700" />
            Suspicious bank, police, or UPI call? Check it here in 90 seconds
          </span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </Link>

        {/* 6 Hinglish-first home cards */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {boot.categories.home_cards.map((card) => (
            <Link
              key={card.playbook_slug}
              to={`/playbooks/${card.playbook_slug}/`}
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-amber-400 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                    {pillarTitleMap.get(card.pillar)?.hinglish_label || card.pillar}
                  </span>
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                    {card.time_label}
                  </span>
                </div>
                <h2 className="mt-1.5 text-base font-bold leading-snug text-stone-900 group-hover:text-amber-800">
                  {card.title_hinglish}
                </h2>
                <p className="mt-1 text-xs text-stone-500">{card.title_en}</p>
              </div>
              <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-stone-700 group-hover:text-amber-800">
                Open 10-min tool <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>

        {/* None of these? 3-tap router */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowRouter((s) => !s)}
            className="text-xs font-semibold text-stone-600 underline decoration-stone-300 underline-offset-4 hover:text-stone-900"
          >
            {showRouter ? 'Hide quick picker' : 'None of these? Answer 1 quick question →'}
          </button>

          {showRouter && (
            <div className="mt-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap gap-2">
                {TAP_ROUTER.map((grp, idx) => (
                  <button
                    key={grp.label}
                    type="button"
                    onClick={() => setRouterStep(idx)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      routerStep === idx
                        ? 'bg-stone-900 text-white'
                        : 'border border-stone-200 bg-stone-50 text-stone-700'
                    }`}
                  >
                    {idx + 1}. {grp.label}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {TAP_ROUTER[routerStep]?.options.map((opt) => (
                  <button
                    key={opt.slug}
                    type="button"
                    onClick={() => navigate(`/playbooks/${opt.slug}/`)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-stone-900 hover:bg-amber-100"
                  >
                    {opt.text}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Below the fold: This week in 3 minutes */}
      <section className="mt-12" aria-label="This week in 3 minutes">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-stone-900">
            <Sparkles className="h-4 w-4 text-amber-600" />
            This week in 3 minutes
          </h2>
          <Link to="/this-week/" className="text-xs font-semibold text-amber-800 hover:underline">
            All digests ({boot.all_digests.length}) →
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {boot.latest_digests.slice(0, 3).map((dg) => (
            <Link
              key={dg.code}
              to={`/episodes/${dg.code}/`}
              className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-stone-300"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold text-amber-700">
                  <span>{dg.code}</span>
                  <span className="text-stone-400">{dg.published_at}</span>
                </div>
                <p className="mt-1 text-sm font-bold text-stone-900">{dg.guest}</p>
                <p className="mt-1 line-clamp-2 text-xs text-stone-600">{dg.one_action}</p>
              </div>
              <span className="mt-3 text-xs font-semibold text-stone-800">Read 3-min digest →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Problem Pillars */}
      <section className="mt-12" aria-label="Problem pillars">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-stone-900">
            <Compass className="h-4 w-4 text-amber-600" />
            Browse by life problem
          </h2>
          <Link to="/pillars/" className="text-xs font-semibold text-amber-800 hover:underline">
            All pillars →
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {boot.categories.pillars
            .filter((p) => !p.browse_only)
            .map((pillar) => (
              <Link
                key={pillar.slug}
                to={`/pillars/${pillar.slug}/`}
                className="rounded-xl border border-stone-200 bg-white p-3 transition hover:border-amber-400"
              >
                <p className="text-xs font-bold text-amber-700">{pillar.hinglish_label}</p>
                <p className="mt-0.5 text-sm font-bold text-stone-900">{pillar.title}</p>
                <p className="mt-1 line-clamp-2 text-[11px] text-stone-500">
                  {pillar.subcategories.slice(0, 2).join(' · ')}
                </p>
              </Link>
            ))}
        </div>
      </section>

      {/* Explore deeper (v2 destinations) */}
      <section className="mt-10" aria-label="Explore deeper">
        <h2 className="text-base font-bold text-stone-900">Go deeper</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            to="/tracks/"
            className="rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-amber-400"
          >
            <p className="text-xs font-bold uppercase text-amber-700">
              {boot.tracks_count ?? 4} Curated Tracks
            </p>
            <p className="mt-1 text-sm font-bold text-stone-900">5-Minute Learning Tracks</p>
            <p className="mt-1 text-xs text-stone-600">
              Step-by-step sprints for money, voice, building, and focus.
            </p>
          </Link>
          <Link
            to="/vault/"
            className="rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-amber-400"
          >
            <p className="text-xs font-bold uppercase text-amber-700">
              {boot.vault_count ?? 18}+ Lines
            </p>
            <p className="mt-1 text-sm font-bold text-stone-900">Golden Lines &amp; Mental Models</p>
            <p className="mt-1 text-xs text-stone-600">
              Sharp rules with exact &ldquo;works when&rdquo; and &ldquo;backfires when&rdquo; guardrails.
            </p>
          </Link>
          <Link
            to="/journeys/"
            className="rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-amber-400"
          >
            <p className="text-xs font-bold uppercase text-amber-700">
              {boot.journeys_count ?? 10} Guest Stories
            </p>
            <p className="mt-1 text-sm font-bold text-stone-900">Guest Journey Matrix</p>
            <p className="mt-1 text-xs text-stone-600">
              Compare rock-bottom mistakes, timing luck, and repeatable ₹0 mechanics.
            </p>
          </Link>
        </div>
      </section>
    </div>
  )
}
