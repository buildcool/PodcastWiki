import { useState } from 'react'
import { ChevronDown, ChevronUp, ExternalLink, Play } from 'lucide-react'
import type { Evidence } from '../types/wiki'
import { formatTimestamp } from '../utils/data'
import { VideoFacade } from './VideoFacade'

interface Props {
  evidence: Evidence
  contextText?: string
}

const CLAIM_BADGE: Record<Evidence['claim_type'], string> = {
  research: 'bg-sky-100 text-sky-900',
  practitioner: 'bg-emerald-100 text-emerald-900',
  personal_story: 'bg-amber-100 text-amber-900',
  belief_practice: 'bg-purple-100 text-purple-900',
  contested: 'bg-rose-100 text-rose-900',
}

function isOlderThan12Months(recordedOn: string): boolean {
  const d = new Date(recordedOn)
  if (Number.isNaN(d.getTime())) return false
  const msInYear = 365 * 24 * 60 * 60 * 1000
  return Date.now() - d.getTime() > msInYear
}

export function EvidenceChip({ evidence, contextText }: Props) {
  const [open, setOpen] = useState(false)
  const langLabel =
    evidence.source_lang === 'en' ? 'English' : evidence.source_lang === 'hi' ? 'Hindi' : 'Hinglish'
  const stamp = formatTimestamp(evidence.start_seconds)
  const hasTimestampChip = evidence.verification !== 'chapter_only'
  const stale = evidence.ages_fast && isOlderThan12Months(evidence.recorded_on)
  const ytUrl = `https://www.youtube.com/watch?v=${evidence.video_id}&t=${evidence.start_seconds}s`

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {hasTimestampChip ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <Play className="h-3 w-3 fill-amber-400 text-amber-400" />
            FO{evidence.episode_no} · {stamp} · {evidence.speaker}
            {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        ) : (
          <a
            href={ytUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-800 hover:bg-stone-100"
          >
            Discussed in this {Math.max(1, Math.round((evidence.chapter_duration_s || 720) / 60))}-min chapter · FO
            {evidence.episode_no}
            <ExternalLink className="h-3 w-3" />
          </a>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${CLAIM_BADGE[evidence.claim_type]}`}>
            {evidence.claim_type.replace('_', ' ')}
          </span>
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700">
            {langLabel} · {evidence.quote_type}
          </span>
          {stale && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
              May be outdated ({evidence.recorded_on.slice(0, 7)})
            </span>
          )}
        </div>
      </div>

      {contextText && <p className="mt-2 text-sm text-stone-800">{contextText}</p>}

      <p className="mt-2 text-xs leading-relaxed text-stone-600">
        {evidence.quote_type === 'verbatim' ? (
          <span className="italic">&ldquo;{evidence.source_span}&rdquo;</span>
        ) : (
          <>
            <span className="font-semibold text-stone-700">
              {evidence.quote_type === 'translated' ? 'Original script:' : 'Source span:'}{' '}
            </span>
            <span>{evidence.source_span}</span>
          </>
        )}
      </p>

      {open && hasTimestampChip && (
        <div className="mt-3">
          <VideoFacade
            videoId={evidence.video_id}
            startSeconds={evidence.start_seconds}
            title={`FO${evidence.episode_no} · ${evidence.speaker}`}
          />
        </div>
      )}
    </div>
  )
}
