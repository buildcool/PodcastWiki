import { transliterateDevanagari } from './normalize'

const DEFAULT_CRISIS_PATTERNS = [
  'suicid',
  'khudkushi',
  'atmahatya',
  'marna chahta',
  'marna chahti',
  'mar jaun',
  'jine ka man nahi',
  'jine ka mann nahi',
  'jina nahi',
  'kill myself',
  'end my life',
  'want to die',
]

function normalizeForCrisis(raw: string): string {
  const translit = /[\u0900-\u097F]/.test(raw) ? transliterateDevanagari(raw) : raw
  return translit
    .toLowerCase()
    .replace(/aa+/g, 'a')
    .replace(/ee+/g, 'i')
    .replace(/oo+/g, 'u')
    .replace(/nhi|nahin|nahee/g, 'nahi')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function isCrisisQuery(query: string, extraPatterns: string[] = []): boolean {
  if (!query.trim()) return false
  const norm = normalizeForCrisis(query)
  const patterns = [...DEFAULT_CRISIS_PATTERNS, ...extraPatterns].map(normalizeForCrisis)
  return patterns.some((p) => p && norm.includes(p))
}
