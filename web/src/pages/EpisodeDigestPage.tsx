import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertCircle, CheckCircle2, MessageCircle, XCircle } from 'lucide-react'
import type { PublishedDigest } from '../types/wiki'
import { formatDuration, formatTimestamp, loadDigest } from '../utils/data'
import { EvidenceChip } from '../components/EvidenceChip'
import { VideoFacade } from '../components/VideoFacade'

export function EpisodeDigestPage() {
  const { code } = useParams()
  const [digest, setDigest] = useState<PublishedDigest | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!code) return
    setDigest(null)
    setError(null)
    loadDigest(code)
      .then(setDigest)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load digest'))
  }, [code])

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-sm font-semibold text-rose-700">{error}</p>
        <Link to="/this-week/" className="mt-3 inline-block text-sm font-semibold text-amber-800 underline">
          ← All digests
        </Link>
      </div>
    )
  }

  if (!digest) {
    return <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-stone-500">Loading digest...</div>
  }

  const epCode = `FO${digest.episode_no}`
  const shareUrl = `https://buildcool.github.io/PodcastWiki/episodes/${epCode}/`
  const waShare = `https://wa.me/?text=${encodeURIComponent(
    `${epCode} (${digest.guest}) in 3 minutes:\n• ${digest.takeaways[0]?.text}\n\nAction: ${digest.one_action}\n${shareUrl}`
  )}`

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 pb-16 pt-6">
      <header>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold uppercase tracking-wider text-amber-700">
            {epCode} · {digest.pillar} · {formatDuration(digest.duration_s)}
          </span>
          <span className="text-stone-500">Recorded {digest.published_at}</span>
        </div>
        <h1 className="mt-1.5 text-xl font-extrabold text-stone-900 sm:text-2xl">{digest.guest}</h1>
        <p className="mt-1 text-sm text-stone-600">{digest.title}</p>
      </header>

      {/* Market / Medical banners per §4.3 */}
      {digest.has_market_views && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            Recorded {digest.published_at}. Market views go stale—never treat podcast opinions as buy/sell calls.
          </span>
        </div>
      )}
      {digest.has_medical_content && (
        <div className="flex items-start gap-2 rounded-xl border border-sky-300 bg-sky-50 p-3 text-xs text-sky-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
          <span>
            Talk to a doctor before changing medication, diet, or supplements—especially if you are pregnant, diabetic,
            on prescription medication, or under 18.
          </span>
        </div>
      )}

      {/* One action */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-800">1 Action Tonight</p>
        <p className="mt-1 text-base font-bold text-stone-900">{digest.one_action}</p>
        <a
          href={waShare}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Share 3-min digest on WhatsApp
        </a>
      </div>

      {/* 3 Takeaways */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-stone-900">3 Key Takeaways (with Proof)</h2>
        {digest.takeaways.map((tk, i) => (
          <EvidenceChip key={i} evidence={tk.evidence} contextText={tk.text} />
        ))}
      </section>

      {/* Best 2 moments */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-stone-900">2 Best Moments</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {digest.best_moments.map((bm, i) => (
            <VideoFacade
              key={i}
              videoId={bm.video_id}
              startSeconds={bm.start_seconds}
              title={`${epCode} · ${bm.speaker}`}
            />
          ))}
        </div>
      </section>

      {/* Watch if / Skip if */}
      <section className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-emerald-900">
            <CheckCircle2 className="h-4 w-4" />
            Watch if…
          </p>
          <p className="mt-1 text-sm text-stone-800">{digest.watch_if}</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-stone-700">
            <XCircle className="h-4 w-4" />
            Skip if…
          </p>
          <p className="mt-1 text-sm text-stone-700">{digest.skip_if}</p>
        </div>
      </section>

      {/* Chapters */}
      {digest.chapters && digest.chapters.length > 0 && (
        <section className="rounded-2xl border border-stone-200 bg-white p-4">
          <h2 className="text-base font-bold text-stone-900">
            Episode Chapters ({digest.chapters.length})
          </h2>
          <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
            {digest.chapters.map((ch, idx) => (
              <li key={idx}>
                <a
                  href={`https://www.youtube.com/watch?v=${digest.video_id}&t=${ch.start_seconds}s`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs text-stone-700 hover:bg-amber-50"
                >
                  <span className="font-mono font-semibold text-amber-800">
                    {formatTimestamp(ch.start_seconds)}
                  </span>
                  <span className="truncate">{ch.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
