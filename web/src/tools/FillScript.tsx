import { useMemo, useState } from 'react'
import { Check, Copy, Mail, MessageCircle } from 'lucide-react'
import type { ToolConfig } from '../types/wiki'
import { safeGetStorage, safeSetStorage } from '../utils/reminders'

interface Props {
  slug: string
  tool: ToolConfig
}

export function FillScript({ slug, tool }: Props) {
  const storageKey = `pw:script:${slug}`
  const [values, setValues] = useState<Record<string, string>>(() => {
    const raw = safeGetStorage(storageKey)
    if (raw) {
      try {
        return JSON.parse(raw) as Record<string, string>
      } catch {
        // ignore
      }
    }
    const init: Record<string, string> = {}
    for (const inp of tool.inputs) {
      init[inp.id] = String(inp.default_value ?? inp.placeholder ?? '')
    }
    return init
  })

  const [tone, setTone] = useState<'polite' | 'firm'>('polite')
  const [copied, setCopied] = useState(false)

  const updateVal = (id: string, val: string) => {
    const next = { ...values, [id]: val }
    setValues(next)
    safeSetStorage(storageKey, JSON.stringify(next))
  }

  const activeScript = useMemo(() => {
    const found = tool.scripts.find((s) => s.tone === tone) || tool.scripts[0]
    if (!found) return ''
    return found.template.replace(/\{(\w+)\}/g, (_, key: string) => {
      const v = values[key]?.trim()
      return v || `[${key}]`
    })
  }, [tool.scripts, tone, values])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeScript)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard block
    }
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
        Do this tonight (10 min)
      </span>
      <h2 className="mt-1 text-base font-semibold text-stone-900 sm:text-lg">{tool.title}</h2>

      <div className="mt-3 space-y-2.5">
        {tool.inputs.map((inp) => (
          <label key={inp.id} className="block">
            <span className="block text-xs font-medium text-stone-600">{inp.label}</span>
            <input
              type="text"
              value={values[inp.id] ?? ''}
              placeholder={inp.placeholder}
              onChange={(e) => updateVal(inp.id, e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
            />
          </label>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-2">
        {(['polite', 'firm'] as const).map((t) => {
          const item = tool.scripts.find((s) => s.tone === t)
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTone(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                tone === t
                  ? 'bg-stone-900 text-white'
                  : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
              }`}
            >
              {item?.label || (t === 'polite' ? 'Polite' : 'Firm')}
            </button>
          )
        })}
      </div>

      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-stone-900">{activeScript}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(activeScript)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </a>
          <a
            href={`mailto:?body=${encodeURIComponent(activeScript)}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
          >
            <Mail className="h-3.5 w-3.5" />
            Email
          </a>
        </div>
      </div>
    </div>
  )
}
