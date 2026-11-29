import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AlertTriangle, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react'
import type { BootPayload, Playbook } from '../types/wiki'
import { loadPlaybook } from '../utils/data'
import { MoneySplit } from '../tools/MoneySplit'
import { FillScript } from '../tools/FillScript'
import { Scorecard } from '../tools/Scorecard'
import { ReminderBar } from '../components/ReminderBar'
import { EvidenceChip } from '../components/EvidenceChip'
import { SafetyCard } from '../components/SafetyCard'

interface Props {
  boot: BootPayload
}

function CollapsibleSection({
  title,
  defaultOpenMobile = false,
  children,
}: {
  title: string
  defaultOpenMobile?: boolean
  children: ReactNode
}) {
  const [openMobile, setOpenMobile] = useState(defaultOpenMobile)

  useEffect(() => {
    if (defaultOpenMobile) setOpenMobile(true)
  }, [defaultOpenMobile])

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <button
        type="button"
        onClick={() => setOpenMobile((o) => !o)}
        className="flex w-full items-center justify-between gap-2 text-left md:cursor-default"
      >
        <h2 className="text-base font-bold text-stone-900">{title}</h2>
        <span className="text-stone-500 md:hidden">
          {openMobile ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>
      <div className={`${openMobile ? 'mt-3 block' : 'hidden'} md:mt-3 md:block`}>{children}</div>
    </section>
  )
}

export function PlaybookPage({ boot }: Props) {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const targetDay = searchParams.get('day')

  const [playbook, setPlaybook] = useState<Playbook | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showSafety, setShowSafety] = useState(false)
  const [saveAmount, setSaveAmount] = useState<number | null>(null)

  useEffect(() => {
    if (!slug) return
    setPlaybook(null)
    setError(null)
    loadPlaybook(slug)
      .then(setPlaybook)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load playbook'))
  }, [slug])

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-sm font-semibold text-rose-700">{error}</p>
        <Link to="/" className="mt-3 inline-block text-sm font-semibold text-amber-800 underline">
          ← Back home
        </Link>
      </div>
    )
  }

  if (!playbook) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-stone-500">Loading playbook...</div>
    )
  }

  const pillarInfo = boot.categories.pillars.find((p) => p.slug === playbook.pillar)
  const hasUnsafeBackfire = playbook.dont_use_if.some((b) => b.is_unsafe)

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 pb-16 pt-5">
      {/* 1. Their words (Hinglish, then English) + tags + Last reviewed */}
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link
            to={`/pillars/${playbook.pillar}/`}
            className="font-bold uppercase tracking-wider text-amber-700 hover:underline"
          >
            {pillarInfo ? `${pillarInfo.title} · ${pillarInfo.hinglish_label}` : playbook.pillar}
          </Link>
          <span className="text-stone-500">Last reviewed {playbook.last_reviewed}</span>
        </div>
        <h1 className="text-xl font-extrabold leading-snug text-stone-900 sm:text-2xl">
          {playbook.their_words_hinglish}
        </h1>
        <p className="text-sm text-stone-600">{playbook.their_words_en}</p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {playbook.tags.map((t) => (
            <span
              key={t}
              className="rounded-full bg-stone-200/70 px-2.5 py-0.5 text-[11px] font-medium text-stone-700"
            >
              {t}
            </span>
          ))}
        </div>
      </header>

      {/* 2. Do this tonight (10 min): visible without scrolling on 390x844 mobile */}
      {playbook.tonight.type === 'money_split' && (
        <MoneySplit slug={playbook.slug} tool={playbook.tonight} onSaveAmountChange={setSaveAmount} />
      )}
      {playbook.tonight.type === 'fill_script' && (
        <FillScript slug={playbook.slug} tool={playbook.tonight} />
      )}
      {playbook.tonight.type === 'scorecard' && (
        <Scorecard slug={playbook.slug} tool={playbook.tonight} />
      )}

      {/* Reminder bar (Calendar, .ics, WhatsApp) */}
      <ReminderBar
        slug={playbook.slug}
        title={playbook.their_words_en}
        day3Text={playbook.sprint.day3}
        day7Text={playbook.sprint.day7}
      />

      {/* 3. Why this keeps happening (it's not just you) */}
      <CollapsibleSection title="Why this keeps happening (it's not just you)">
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-stone-700">
          {playbook.why_it_happens.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </CollapsibleSection>

      {/* 4. What works: 7-day sprint (auto-expands if ?day=3 or ?day=7) */}
      <CollapsibleSection
        title="What works: 7-day sprint"
        defaultOpenMobile={targetDay === '3' || targetDay === '7'}
      >
        <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-sm text-stone-900">
          <span className="font-bold">If-then rule: </span>
          {playbook.if_then.replace(
            '₹{save}',
            saveAmount && saveAmount > 0 ? `₹${saveAmount.toLocaleString('en-IN')}` : 'my planned savings'
          )}
        </div>
        <div className="space-y-2.5">
          {[
            { day: '1', label: 'Day 1 (Tonight)', text: playbook.sprint.day1 },
            { day: '3', label: 'Day 3 (Check-in)', text: playbook.sprint.day3 },
            { day: '7', label: 'Day 7 (Lock it in)', text: playbook.sprint.day7 },
          ].map((step) => {
            const active = targetDay === step.day
            return (
              <div
                key={step.day}
                className={`rounded-xl border p-3 ${
                  active
                    ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-300/60'
                    : 'border-stone-200 bg-stone-50/70'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                  {step.label}
                  {active ? ' · Reminder step' : ''}
                </p>
                <p className="mt-1 text-sm text-stone-800">{step.text}</p>
              </div>
            )
          })}
        </div>
      </CollapsibleSection>

      {/* 5. Don't use this if... */}
      <CollapsibleSection title="Don't use this if…" defaultOpenMobile={hasUnsafeBackfire}>
        <div className="space-y-2.5">
          {playbook.dont_use_if.map((item, idx) => (
            <div
              key={idx}
              className={`rounded-xl border p-3 ${
                item.is_unsafe ? 'border-rose-300 bg-rose-50' : 'border-stone-200 bg-stone-50'
              }`}
            >
              <p className="flex items-center gap-1.5 text-xs font-bold text-stone-900">
                {item.is_unsafe ? (
                  <ShieldAlert className="h-4 w-4 text-rose-700" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-700" />
                )}
                {item.condition}
              </p>
              <p className="mt-1 text-sm text-stone-700">{item.instead}</p>
            </div>
          ))}
        </div>
        {hasUnsafeBackfire && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowSafety((s) => !s)}
              className="text-xs font-bold text-rose-800 underline"
            >
              {showSafety ? 'Hide helplines' : 'Need immediate help or unsafe? View 24x7 Indian helplines →'}
            </button>
            {showSafety && (
              <div className="mt-3">
                <SafetyCard safety={boot.safety} compact />
              </div>
            )}
          </div>
        )}
      </CollapsibleSection>

      {/* 6. Proof ▶ */}
      <CollapsibleSection title={`Proof from Figuring Out (${playbook.proof.length})`}>
        <div className="space-y-3">
          {playbook.proof.map((ev, idx) => (
            <EvidenceChip key={`${ev.video_id}-${ev.start_seconds}-${idx}`} evidence={ev} />
          ))}
        </div>
      </CollapsibleSection>

      {/* 7. Guests disagree (only when present) */}
      {playbook.disagreements.length > 0 && (
        <CollapsibleSection title="Guests disagree">
          <div className="space-y-4">
            {playbook.disagreements.map((d, idx) => (
              <div key={idx} className="space-y-2">
                <p className="text-sm font-semibold text-stone-900">{d.summary}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <EvidenceChip evidence={d.side_a} />
                  <EvidenceChip evidence={d.side_b} />
                </div>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}
    </div>
  )
}
