import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import type { ToolConfig } from '../types/wiki'
import { downloadPersonalCardPng } from '../utils/cardExport'
import { safeGetStorage, safeSetStorage } from '../utils/reminders'

interface Props {
  slug: string
  tool: ToolConfig
  onSaveAmountChange?: (saveAmount: number) => void
}

export function MoneySplit({ slug, tool, onSaveAmountChange }: Props) {
  const storageKey = `pw:tool:${slug}`
  const [values, setValues] = useState<Record<string, number>>(() => {
    const raw = safeGetStorage(storageKey)
    if (raw) {
      try {
        return JSON.parse(raw) as Record<string, number>
      } catch {
        // ignore
      }
    }
    const init: Record<string, number> = {}
    for (const inp of tool.inputs) {
      init[inp.id] = Number(inp.default_value ?? 0)
    }
    return init
  })

  const updateVal = (id: string, val: number) => {
    const next = { ...values, [id]: Math.max(0, Number.isFinite(val) ? val : 0) }
    setValues(next)
    safeSetStorage(storageKey, JSON.stringify(next))
  }

  const calc = useMemo(() => {
    const takeHome = values.take_home || 0
    const fixed = values.fixed_costs || 0
    const emis = values.emis || 0
    const variable = values.variable_spend || 0
    const surplus = takeHome - fixed - emis
    const rawLeak = Math.max(0, fixed + emis + variable - takeHome)
    // Recommend 20% of take-home or 70% of positive surplus, whichever is realistic
    const recommendedSave = surplus > 0 ? Math.min(Math.round(surplus * 0.7), Math.round(takeHome * 0.25)) : 0
    const remainingForMonth = Math.max(0, surplus - recommendedSave)
    const weeklyCap = Math.round(remainingForMonth / 4)
    const emiRatio = takeHome > 0 ? Math.round((emis / takeHome) * 100) : 0
    return { takeHome, fixed, emis, variable, surplus, rawLeak, recommendedSave, weeklyCap, emiRatio }
  }, [values])

  useEffect(() => {
    onSaveAmountChange?.(calc.recommendedSave)
  }, [calc.recommendedSave, onSaveAmountChange])

  const outputLine =
    calc.surplus <= 0
      ? `Essentials + EMIs exceed take-home by ₹${Math.abs(calc.surplus).toLocaleString('en-IN')}. Freeze new EMIs and cut variable spend first.`
      : `Auto-transfer ₹${calc.recommendedSave.toLocaleString('en-IN')} on salary day. Weekly guilt-free UPI cap: ₹${calc.weeklyCap.toLocaleString('en-IN')}.`

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
          Do this tonight (10 min)
        </span>
        {calc.emiRatio > 30 && (
          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800">
            EMI load {calc.emiRatio}%
          </span>
        )}
      </div>
      <h2 className="mt-1 text-base font-semibold text-stone-900 sm:text-lg">{tool.title}</h2>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {tool.inputs.map((inp) => (
          <label key={inp.id} className="block">
            <span className="block text-xs font-medium text-stone-600">{inp.label}</span>
            <div className="relative mt-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-stone-400">
                ₹
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={values[inp.id] ?? 0}
                onChange={(e) => updateVal(inp.id, Number(e.target.value))}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-7 pr-3 text-sm font-medium text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>
          </label>
        ))}
      </div>

      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Your salary-day plan</p>
        <p className="mt-1 text-sm font-semibold text-stone-900 sm:text-base">{outputLine}</p>
        {calc.variable > Math.max(0, calc.surplus - calc.recommendedSave) && calc.surplus > 0 && (
          <p className="mt-1 text-xs text-stone-600">
            Estimated monthly leak: ₹
            {(calc.variable - Math.max(0, calc.surplus - calc.recommendedSave)).toLocaleString('en-IN')} going to
            untracked variable spend.
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              downloadPersonalCardPng({
                eyebrow: 'My Salary-Day Plan · PodcastWiki',
                headline:
                  calc.recommendedSave > 0
                    ? `Auto-transfer ₹${calc.recommendedSave.toLocaleString('en-IN')} on salary day`
                    : 'Stabilize cashflow before new EMIs',
                body: outputLine,
                footer: `buildcool.github.io/PodcastWiki/playbooks/${slug}/`,
                filename: `${slug}-plan.png`,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-amber-100"
          >
            <Download className="h-3.5 w-3.5" />
            Save as image
          </button>
        </div>
      </div>
    </div>
  )
}
