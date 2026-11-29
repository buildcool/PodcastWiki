import { Calendar, Download, MessageCircle, Share2 } from 'lucide-react'
import {
  buildFriendShareUrl,
  buildGoogleCalendarUrl,
  buildPlaybookDayUrl,
  buildWhatsAppReminderUrl,
  downloadIcsReminder,
} from '../utils/reminders'

interface Props {
  slug: string
  title: string
  day3Text: string
  day7Text: string
}

export function ReminderBar({ slug, title, day3Text, day7Text }: Props) {
  const day3Url = buildPlaybookDayUrl(slug, 3)
  const day7Url = buildPlaybookDayUrl(slug, 7)

  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 sm:p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
        Lock in Day 3 &amp; Day 7 follow-through
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <a
          href={buildGoogleCalendarUrl(title, day3Text, day3Url, 3)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
        >
          <Calendar className="h-3.5 w-3.5" />
          Remind me Day 3
        </a>
        <button
          type="button"
          onClick={() => downloadIcsReminder(slug, title, day3Text, day3Url, 3)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
        >
          <Download className="h-3.5 w-3.5" />
          .ics (Day 3)
        </button>
        <a
          href={buildWhatsAppReminderUrl(title, day3Text, day3Url, 3)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Send to my WhatsApp
        </a>
        <a
          href={buildGoogleCalendarUrl(title, day7Text, day7Url, 7)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
        >
          <Calendar className="h-3.5 w-3.5" />
          Day 7 check-in
        </a>
        <a
          href={buildFriendShareUrl(title, day3Url.replace('?day=3', ''))}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
        >
          <Share2 className="h-3.5 w-3.5" />
          Do 7-day sprint with friend
        </a>
      </div>
    </div>
  )
}
