import { Link } from 'react-router-dom'
import { ArrowRight, Clock } from 'lucide-react'
import type { BootPayload } from '../types/wiki'
import { formatDuration } from '../utils/data'

interface Props {
  boot: BootPayload
}

export function ThisWeekPage({ boot }: Props) {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-6">
      <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
        This week in 3 minutes
      </p>
      <h1 className="mt-1 text-2xl font-extrabold text-stone-900">Episode Digests</h1>
      <p className="mt-1 text-sm text-stone-600">
        3 evidence-tagged takeaways, 1 concrete action, and the 2 best timestamped moments per episode.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {boot.all_digests.map((dg) => (
          <Link
            key={dg.code}
            to={`/episodes/${dg.code}/`}
            className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-amber-400"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-amber-700">
                  {dg.code} · {dg.pillar}
                </span>
                <span className="inline-flex items-center gap-1 text-stone-500">
                  <Clock className="h-3 w-3" />
                  {formatDuration(dg.duration_s)}
                </span>
              </div>
              <h2 className="mt-1.5 text-base font-bold text-stone-900">{dg.guest}</h2>
              <p className="mt-0.5 line-clamp-2 text-xs text-stone-500">{dg.title}</p>
              <p className="mt-2.5 rounded-xl bg-amber-50/70 p-2.5 text-xs font-medium text-stone-800">
                <span className="font-bold text-amber-900">1 Action: </span>
                {dg.one_action}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs font-semibold text-stone-800">
              <span>{dg.published_at}</span>
              <span className="inline-flex items-center gap-1 text-amber-800">
                Open digest <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
