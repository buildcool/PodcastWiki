import { Link, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { BootPayload } from '../types/wiki'

interface Props {
  boot: BootPayload
}

export function PillarsPage({ boot }: Props) {
  const { slug } = useParams()
  const activePillar = slug ? boot.categories.pillars.find((p) => p.slug === slug) : undefined

  const visiblePillars = activePillar ? [activePillar] : boot.categories.pillars

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Problems &amp; Pillars
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-stone-900">
            {activePillar ? `${activePillar.title} (${activePillar.hinglish_label})` : 'All Life Problem Pillars'}
          </h1>
          {activePillar && (
            <p className="mt-1 text-sm text-stone-600">{activePillar.description}</p>
          )}
        </div>
        {activePillar && (
          <Link to="/pillars/" className="text-xs font-semibold text-amber-800 hover:underline">
            ← All pillars
          </Link>
        )}
      </div>

      {/* Filter pills */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        <Link
          to="/pillars/"
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            !activePillar ? 'bg-stone-900 text-white' : 'border border-stone-200 bg-white text-stone-700'
          }`}
        >
          All
        </Link>
        {boot.categories.pillars.map((p) => (
          <Link
            key={p.slug}
            to={`/pillars/${p.slug}/`}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              activePillar?.slug === p.slug
                ? 'bg-stone-900 text-white'
                : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
            }`}
          >
            {p.title}
          </Link>
        ))}
      </div>

      <div className="mt-6 space-y-6">
        {visiblePillars.map((pillar) => {
          const matchingPlaybooks = boot.playbooks.filter((pb) => pb.pillar === pillar.slug)
          const matchingDigests = boot.all_digests.filter((dg) => dg.pillar === pillar.slug)

          return (
            <section
              key={pillar.slug}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                    {pillar.hinglish_label}
                    {pillar.browse_only ? ' · Browse only' : ''}
                  </span>
                  <h2 className="text-lg font-bold text-stone-900">{pillar.title}</h2>
                </div>
                <span className="text-xs text-stone-500">
                  {pillar.subcategories.join(' · ')}
                </span>
              </div>
              <p className="mt-1 text-sm text-stone-600">{pillar.description}</p>

              {matchingPlaybooks.length > 0 && (
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {matchingPlaybooks.map((pb) => (
                    <Link
                      key={pb.slug}
                      to={`/playbooks/${pb.slug}/`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-[#FAF8F4] p-3 transition hover:border-amber-400"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase text-amber-800">
                          {pb.subcategory}
                        </p>
                        <p className="mt-0.5 text-sm font-bold text-stone-900">
                          {pb.their_words_hinglish}
                        </p>
                        <p className="text-xs text-stone-500">{pb.their_words_en}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
                    </Link>
                  ))}
                </div>
              )}

              {matchingDigests.length > 0 && (
                <div className="mt-4 border-t border-stone-100 pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Related episode digests
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {matchingDigests.map((dg) => (
                      <Link
                        key={dg.code}
                        to={`/episodes/${dg.code}/`}
                        className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:border-amber-400"
                      >
                        {dg.code} · {dg.guest}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
