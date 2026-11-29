import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Circle, Clock } from 'lucide-react'
import type { LearningTrack } from '../types/wiki'
import { loadTracks } from '../utils/data'
import { safeGetStorage, safeSetStorage } from '../utils/reminders'

export function TracksPage() {
  const { slug } = useParams()
  const [tracks, setTracks] = useState<LearningTrack[] | null>(null)
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>(() => {
    const raw = safeGetStorage('pw:track_steps')
    if (!raw) return {}
    try {
      return JSON.parse(raw) as Record<string, boolean>
    } catch {
      return {}
    }
  })

  useEffect(() => {
    loadTracks()
      .then(setTracks)
      .catch(() => setTracks([]))
  }, [])

  const toggleStep = (key: string) => {
    const next = { ...doneMap, [key]: !doneMap[key] }
    setDoneMap(next)
    safeSetStorage('pw:track_steps', JSON.stringify(next))
  }

  const visibleTracks = tracks
    ? slug
      ? tracks.filter((t) => t.slug === slug)
      : tracks
    : []

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
            5-Minute Curated Learning Tracks
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-stone-900">
            Pick your bottleneck, finish a sprint
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Structured multi-episode paths combining our best tools and playbooks in under 15 minutes.
          </p>
        </div>
        {slug && (
          <Link to="/tracks/" className="text-xs font-semibold text-amber-800 hover:underline">
            ← All tracks
          </Link>
        )}
      </div>

      {/* Pick your bottleneck diagnostic */}
      {tracks && !slug && (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
            Pick your current bottleneck
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {tracks.map((tr) => (
              <Link
                key={tr.slug}
                to={`/tracks/${tr.slug}/`}
                className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-900 hover:bg-amber-100"
              >
                {tr.bottleneck_label} →
              </Link>
            ))}
          </div>
        </div>
      )}

      {!tracks ? (
        <p className="mt-8 text-sm text-stone-500">Loading learning tracks...</p>
      ) : (
        <div className="mt-6 space-y-5">
          {visibleTracks.map((tr) => {
            const doneCount = tr.steps.filter((_, i) => doneMap[`${tr.slug}:${i}`]).length
            return (
              <section
                key={tr.slug}
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                      {tr.hinglish_subtitle}
                    </span>
                    <h2 className="text-lg font-bold text-stone-900">{tr.title}</h2>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold text-stone-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {tr.total_minutes} min total
                    </span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-stone-800">
                      {doneCount}/{tr.steps.length} done
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {tr.steps.map((step, idx) => {
                    const key = `${tr.slug}:${idx}`
                    const isDone = Boolean(doneMap[key])
                    return (
                      <div
                        key={key}
                        className={`flex items-start justify-between gap-3 rounded-xl border p-3 ${
                          isDone ? 'border-emerald-200 bg-emerald-50/50' : 'border-stone-200 bg-[#FAF8F4]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleStep(key)}
                          aria-label={`Mark ${step.title} complete`}
                          className="mt-0.5 shrink-0 text-stone-500 hover:text-emerald-700"
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs text-stone-500">
                            <span className="font-bold text-stone-700">Step {idx + 1}</span>
                            <span>· {step.minutes} min</span>
                          </div>
                          <p className="mt-0.5 text-sm font-bold text-stone-900">{step.title}</p>
                          <p className="mt-0.5 text-xs text-stone-600">{step.summary}</p>
                        </div>
                        <Link
                          to={`/playbooks/${step.playbook_slug}/`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                        >
                          Open <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
