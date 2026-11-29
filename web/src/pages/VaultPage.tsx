import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Check, CheckCircle2, Copy, Search } from 'lucide-react'
import type { BootPayload, GoldenLine } from '../types/wiki'
import { loadVault } from '../utils/data'
import { EvidenceChip } from '../components/EvidenceChip'

interface Props {
  boot: BootPayload
}

const MOODS: { id: 'all' | GoldenLine['mood']; label: string }[] = [
  { id: 'all', label: 'All moods' },
  { id: 'clarity', label: 'Need Clarity' },
  { id: 'courage', label: 'Need Courage' },
  { id: 'money', label: 'Money Rule' },
  { id: 'people', label: 'People Skill' },
]

export function VaultPage({ boot }: Props) {
  const [items, setItems] = useState<GoldenLine[] | null>(null)
  const [mood, setMood] = useState<'all' | GoldenLine['mood']>('all')
  const [pillar, setPillar] = useState<string>('all')
  const [filterText, setFilterText] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    loadVault()
      .then(setItems)
      .catch(() => setItems([]))
  }, [])

  const filtered = useMemo(() => {
    if (!items) return []
    const q = filterText.trim().toLowerCase()
    return items.filter((item) => {
      if (mood !== 'all' && item.mood !== mood) return false
      if (pillar !== 'all' && item.pillar !== pillar) return false
      if (!q) return true
      return (
        item.line.toLowerCase().includes(q) ||
        item.speaker.toLowerCase().includes(q) ||
        item.problem_tag.toLowerCase().includes(q) ||
        item.apply_today.toLowerCase().includes(q)
      )
    })
  }, [items, mood, pillar, filterText])

  const copyLine = async (item: GoldenLine) => {
    const txt = `"${item.line}" — ${item.speaker}\n\nWorks when: ${item.works_best_when}\nTrap: ${item.trap_or_exception}\nhttps://buildcool.github.io/PodcastWiki/episodes/FO${item.evidence.episode_no}/`
    try {
      await navigator.clipboard.writeText(txt)
      setCopiedId(item.id)
      setTimeout(() => setCopiedId(null), 1600)
    } catch {
      // ignore
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-6">
      <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
        Golden Lines &amp; Mental Models Vault
      </p>
      <h1 className="mt-1 text-2xl font-extrabold text-stone-900">
        Sharp lines with real-world boundaries
      </h1>
      <p className="mt-1 text-sm text-stone-600">
        Every quote includes where it works, where it backfires out of context, and the exact timestamp clip.
      </p>

      <div className="mt-4 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Search speaker, problem, or mental model..."
            className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-10 pr-4 text-sm text-stone-900 focus:border-amber-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMood(m.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                mood === m.id
                  ? 'bg-stone-900 text-white'
                  : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
              }`}
            >
              {m.label}
            </button>
          ))}
          <select
            value={pillar}
            onChange={(e) => setPillar(e.target.value)}
            aria-label="Filter by pillar"
            className="ml-auto rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-700"
          >
            <option value="all">All pillars</option>
            {boot.categories.pillars.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!items ? (
        <p className="mt-8 text-sm text-stone-500">Loading Golden Lines Vault...</p>
      ) : (
        <div className="mt-5 space-y-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  {item.speaker} · {item.problem_tag}
                </span>
                <button
                  type="button"
                  onClick={() => copyLine(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                >
                  {copiedId === item.id ? (
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === item.id ? 'Copied' : 'Copy'}
                </button>
              </div>

              <blockquote className="mt-2 text-base font-bold leading-snug text-stone-900 sm:text-lg">
                &ldquo;{item.line}&rdquo;
              </blockquote>

              <p className="mt-2 text-sm text-stone-700">
                <span className="font-semibold text-stone-900">Apply today: </span>
                {item.apply_today}
              </p>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
                  <p className="flex items-center gap-1 font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Works best when
                  </p>
                  <p className="mt-1">{item.works_best_when}</p>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-950">
                  <p className="flex items-center gap-1 font-bold">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Trap / when it backfires
                  </p>
                  <p className="mt-1">{item.trap_or_exception}</p>
                </div>
              </div>

              <div className="mt-3">
                <EvidenceChip evidence={item.evidence} />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
