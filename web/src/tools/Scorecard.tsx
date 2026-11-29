import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import type { ToolConfig } from '../types/wiki'
import { downloadPersonalCardPng } from '../utils/cardExport'
import { safeGetStorage, safeSetStorage } from '../utils/reminders'

interface Props {
  slug: string
  tool: ToolConfig
}

export function Scorecard({ slug, tool }: Props) {
  const storageKey = `pw:scorecard:${slug}`
  const [answers, setAnswers] = useState<Record<number, boolean>>(() => {
    const raw = safeGetStorage(storageKey)
    if (raw) {
      try {
        return JSON.parse(raw) as Record<number, boolean>
      } catch {
        // ignore
      }
    }
    return {}
  })

  const toggle = (idx: number, val: boolean) => {
    const next = { ...answers, [idx]: val }
    setAnswers(next)
    safeSetStorage(storageKey, JSON.stringify(next))
  }

  const yesCount = useMemo(
    () => Object.values(answers).filter(Boolean).length,
    [answers]
  )
  const answeredCount = Object.keys(answers).length

  const verdict = useMemo(() => {
    if (tool.bands.length === 0) return ''
    const total = tool.questions.length || 5
    const ratio = yesCount / total
    if (ratio <= 0.35) return tool.bands[0]
    if (ratio <= 0.7 || tool.bands.length < 3) return tool.bands[1] ?? tool.bands[0]
    return tool.bands[2]
  }, [yesCount, tool.bands, tool.questions.length])

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
          Do this tonight (10 min)
        </span>
        <span className="text-xs font-medium text-stone-500">
          {answeredCount}/{tool.questions.length} answered
        </span>
      </div>
      <h2 className="mt-1 text-base font-semibold text-stone-900 sm:text-lg">{tool.title}</h2>

      <div className="mt-3 space-y-2">
        {tool.questions.map((q, idx) => {
          const val = answers[idx]
          return (
            <div
              key={idx}
              className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="text-sm text-stone-800">{q}</p>
              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => toggle(idx, true)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    val === true
                      ? 'bg-stone-900 text-white'
                      : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => toggle(idx, false)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    val === false
                      ? 'bg-stone-900 text-white'
                      : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  No
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
          Verdict ({yesCount}/{tool.questions.length} Yes)
        </p>
        <p className="mt-1 text-sm font-semibold text-stone-900">
          {answeredCount === 0 ? 'Tap Yes/No above to get your clear next step.' : verdict}
        </p>
        {answeredCount > 0 && (
          <button
            type="button"
            onClick={() =>
              downloadPersonalCardPng({
                eyebrow: `My Scorecard (${yesCount}/${tool.questions.length} Yes) · PodcastWiki`,
                headline: verdict.split('—')[0]?.trim() || 'My Next Step',
                body: verdict,
                footer: `buildcool.github.io/PodcastWiki/playbooks/${slug}/`,
                filename: `${slug}-scorecard.png`,
              })
            }
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-amber-100"
          >
            <Download className="h-3.5 w-3.5" />
            Save as image
          </button>
        )}
      </div>
    </div>
  )
}
