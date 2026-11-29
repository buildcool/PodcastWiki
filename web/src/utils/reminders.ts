export function safeGetStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function safeSetStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function buildPlaybookDayUrl(slug: string, day: 3 | 7): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://buildcool.github.io'
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return `${origin}${base}/playbooks/${slug}/?day=${day}`
}

function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

export function buildGoogleCalendarUrl(title: string, details: string, url: string, daysAhead: 3 | 7): string {
  const start = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000)
  start.setHours(9, 0, 0, 0)
  const end = new Date(start.getTime() + 15 * 60 * 1000)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `PodcastWiki Day ${daysAhead}: ${title}`,
    dates: `${toIcsUtc(start)}/${toIcsUtc(end)}`,
    details: `${details}\n\nOpen step: ${url}`,
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export function downloadIcsReminder(slug: string, title: string, details: string, url: string, daysAhead: 3 | 7): void {
  const start = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000)
  start.setHours(9, 0, 0, 0)
  const end = new Date(start.getTime() + 15 * 60 * 1000)
  const safeDesc = `${details}\\n\\nOpen step: ${url}`.replace(/\n/g, '\\n')
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PodcastWiki//EN',
    'BEGIN:VEVENT',
    `UID:${slug}-day${daysAhead}-${Date.now()}@podcastwiki`,
    `DTSTAMP:${toIcsUtc(new Date())}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:PodcastWiki Day ${daysAhead}: ${title}`,
    `DESCRIPTION:${safeDesc}`,
    `URL:${url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const href = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = href
  a.download = `${slug}-day-${daysAhead}.ics`
  a.click()
  URL.revokeObjectURL(href)
}

export function buildWhatsAppReminderUrl(title: string, stepText: string, url: string, day: 3 | 7): string {
  const msg = `Day ${day} reminder (${title}):\n${stepText}\n\nOpen: ${url}`
  return `https://wa.me/?text=${encodeURIComponent(msg)}`
}

export function buildFriendShareUrl(title: string, url: string): string {
  const msg = `Ye 7 din ka challenge saath karein? ${title} ${url}`
  return `https://wa.me/?text=${encodeURIComponent(msg)}`
}
