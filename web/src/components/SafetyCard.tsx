import { HeartHandshake, Phone } from 'lucide-react'
import type { SafetyConfig } from '../types/wiki'

interface Props {
  safety: SafetyConfig
  compact?: boolean
}

export function SafetyCard({ safety, compact = false }: Props) {
  return (
    <div
      role="region"
      aria-label="Crisis and safety helplines"
      className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-4 text-rose-950 shadow-sm sm:p-5"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-xl bg-rose-200/80 p-2 text-rose-900">
          <HeartHandshake className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <h2 className="text-base font-bold text-rose-950 sm:text-lg">
            You don&apos;t have to carry this alone — talk to a real human right now
          </h2>
          <p className="mt-1 text-sm text-rose-900">{safety.disclaimer}</p>
        </div>
      </div>

      <div className={`mt-4 grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'}`}>
        {safety.helplines.map((line) => {
          const primaryTel = line.number.split('/')[0]?.trim().replace(/\s+/g, '')
          return (
            <a
              key={line.name}
              href={`tel:${primaryTel}`}
              className="flex flex-col justify-between rounded-xl border border-rose-200 bg-white p-3 transition hover:border-rose-400"
            >
              <div>
                <p className="text-xs font-semibold text-rose-800">{line.name}</p>
                <p className="mt-1 flex items-center gap-1.5 text-lg font-extrabold text-rose-950">
                  <Phone className="h-4 w-4 text-rose-700" />
                  {line.number}
                </p>
              </div>
              <p className="mt-1.5 text-xs text-stone-600">
                {line.hours} · verified {line.verified_on}
              </p>
            </a>
          )
        })}
      </div>
    </div>
  )
}
