import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Columns2, Sparkles } from 'lucide-react'
import type { BootPayload, GuestJourney } from '../types/wiki'
import { loadJourneys } from '../utils/data'

interface Props {
  boot: BootPayload
}

export function JourneysPage({ boot }: Props) {
  const [items, setItems] = useState<GuestJourney[] | null>(null)
  const [pillar, setPillar] = useState('all')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  useEffect(() => {
    loadJourneys()
      .then(setItems)
      .catch(() => setItems([]))
  }, [])

  const filtered = useMemo(() => {
    if (!items) return []
    return pillar === 'all' ? items : items.filter((g) => g.pillar === pillar)
  }, [items, pillar])

  const compared = useMemo(() => {
    if (!items) return []
    return items.filter((g) => selectedIds.includes(g.id))
  }, [items, selectedIds])

  const toggleCompare = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 3) return [...prev.slice(1), id]
      return [...prev, id]
    })
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-6">
      <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
        Guest Journey &amp; Failure Matrix
      </p>
      <h1 className="mt-1 text-2xl font-extrabold text-stone-900">
        Scars, timing luck &amp; repeatable mechanics
      </h1>
      <p className="mt-1 text-sm text-stone-600">
        Compare real guest trajectories side-by-side—separating survivorship luck from mechanics anyone can copy.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPillar('all')}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            pillar === 'all' ? 'bg-stone-900 text-white' : 'border border-stone-200 bg-white text-stone-700'
          }`}
        >
          All pillars
        </button>
        {boot.categories.pillars
          .filter((p) => !p.browse_only)
          .map((p) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => setPillar(p.slug)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                pillar === p.slug
                  ? 'bg-stone-900 text-white'
                  : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
              }`}
            >
              {p.title}
            </button>
          ))}
      </div>

      {/* Side-by-side comparison tray */}
      {compared.length >= 2 && (
        <section className="mt-5 overflow-x-auto rounded-2xl border-2 border-amber-300 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
              <Columns2 className="h-4 w-4 text-amber-700" />
              Side-by-side comparison ({compared.length})
            </h2>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs font-semibold text-stone-500 hover:text-stone-900"
            >
              Clear comparison
            </button>
          </div>
          <table className="mt-3 w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500">
                <th className="py-2 pr-3 font-semibold">Dimension</th>
                {compared.map((g) => (
                  <th key={g.id} className="py-2 pr-3 font-bold text-stone-900">
                    {g.guest}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {[
                ['Rock Bottom / Start', (g: GuestJourney) => g.rock_bottom],
                ['Ugly Mistake', (g: GuestJourney) => g.ugly_mistake],
                ['Inflection Point', (g: GuestJourney) => g.inflection_point],
                ['Timing / Luck Factor', (g: GuestJourney) => g.luck_timing_factors],
                ['Transferable Mechanic', (g: GuestJourney) => g.transferable_mechanics],
                ['#1 Operating Rule', (g: GuestJourney) => g.operating_rule],
              ].map(([label, getter]) => (
                <tr key={String(label)}>
                  <td className="py-2.5 pr-3 align-top font-semibold text-stone-600">{String(label)}</td>
                  {compared.map((g) => (
                    <td key={g.id} className="py-2.5 pr-3 align-top text-stone-800">
                      {(getter as (x: GuestJourney) => string)(g)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {!items ? (
        <p className="mt-8 text-sm text-stone-500">Loading guest journeys...</p>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {filtered.map((g) => {
            const isSelected = selectedIds.includes(g.id)
            return (
              <article
                key={g.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                        FO{g.evidence.episode_no} · {g.role_company}
                      </span>
                      <h2 className="text-lg font-bold text-stone-900">{g.guest}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCompare(g.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        isSelected
                          ? 'bg-amber-600 text-white'
                          : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {isSelected ? 'Comparing ✓' : '+ Compare'}
                    </button>
                  </div>

                  <dl className="mt-3 space-y-2 text-xs">
                    <div>
                      <dt className="font-bold text-stone-600">Starting Point / Struggle</dt>
                      <dd className="text-stone-800">{g.rock_bottom}</dd>
                    </div>
                    <div>
                      <dt className="font-bold text-rose-800">Ugly Mistake</dt>
                      <dd className="text-stone-800">{g.ugly_mistake}</dd>
                    </div>
                    <div>
                      <dt className="font-bold text-stone-600">Inflection Point</dt>
                      <dd className="text-stone-800">{g.inflection_point}</dd>
                    </div>
                    <div className="rounded-xl bg-stone-50 p-2.5">
                      <dt className="font-bold text-stone-700">Timing / Luck Factor</dt>
                      <dd className="text-stone-600">{g.luck_timing_factors}</dd>
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 p-2.5">
                      <dt className="flex items-center gap-1 font-bold text-emerald-900">
                        <Sparkles className="h-3.5 w-3.5" />
                        Transferable Mechanic (₹0 Network)
                      </dt>
                      <dd className="text-emerald-950">{g.transferable_mechanics}</dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
                  <span className="font-semibold text-stone-900">Rule: {g.operating_rule}</span>
                  <Link
                    to={`/episodes/FO${g.evidence.episode_no}/`}
                    className="shrink-0 font-bold text-amber-800 hover:underline"
                  >
                    FO{g.evidence.episode_no} →
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
