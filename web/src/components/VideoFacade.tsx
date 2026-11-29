import { useState } from 'react'
import { ExternalLink, Play } from 'lucide-react'
import { formatTimestamp } from '../utils/data'

interface Props {
  videoId: string
  startSeconds: number
  title?: string
}

export function VideoFacade({ videoId, startSeconds, title = 'Episode moment' }: Props) {
  const [playing, setPlaying] = useState(false)
  const ytUrl = `https://www.youtube.com/watch?v=${videoId}&t=${startSeconds}s`
  const thumbUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?start=${startSeconds}&autoplay=1&rel=0`
  const stamp = formatTimestamp(startSeconds)

  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-950">
      <div className="relative aspect-video w-full">
        {playing ? (
          <iframe
            src={embedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group relative flex h-full w-full items-center justify-center text-left"
          >
            <img
              src={thumbUrl}
              alt={`${title} thumbnail`}
              loading="lazy"
              className="h-full w-full object-cover opacity-85 transition group-hover:opacity-100"
            />
            <span className="absolute flex items-center gap-2 rounded-full bg-stone-950/90 px-4 py-2.5 text-xs font-bold text-white shadow-lg ring-1 ring-white/25 transition group-hover:scale-105">
              <Play className="h-4 w-4 fill-amber-400 text-amber-400" />
              Play from {stamp}
            </span>
          </button>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 bg-stone-900 px-3 py-2 text-xs text-stone-300">
        <span className="truncate">{title}</span>
        <a
          href={ytUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-amber-400 hover:text-amber-300"
        >
          Open in YouTube @ {stamp}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  )
}
