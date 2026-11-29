import type { BootPayload, Playbook, PublishedDigest, SearchDocument } from '../types/wiki'

const BASE = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`

let bootCache: BootPayload | null = null
let searchCache: SearchDocument[] | null = null
const playbookCache = new Map<string, Playbook>()
const digestCache = new Map<string, PublishedDigest>()

async function fetchJson<T>(relativePath: string): Promise<T> {
  const res = await fetch(`${BASE}${relativePath}`)
  if (!res.ok) {
    throw new Error(`Failed to load ${relativePath} (${res.status})`)
  }
  return res.json() as Promise<T>
}

export async function loadBoot(): Promise<BootPayload> {
  if (!bootCache) {
    bootCache = await fetchJson<BootPayload>('data/boot.json')
  }
  return bootCache
}

export async function loadSearchIndex(): Promise<SearchDocument[]> {
  if (!searchCache) {
    searchCache = await fetchJson<SearchDocument[]>('data/search-index.json')
  }
  return searchCache
}

export async function loadPlaybook(slug: string): Promise<Playbook> {
  const cached = playbookCache.get(slug)
  if (cached) return cached
  const pb = await fetchJson<Playbook>(`data/playbooks/${slug}.json`)
  playbookCache.set(slug, pb)
  return pb
}

export async function loadDigest(code: string): Promise<PublishedDigest> {
  const normalized = code.toUpperCase().startsWith('FO') ? code.toUpperCase() : `FO${code}`
  const cached = digestCache.get(normalized)
  if (cached) return cached
  const dg = await fetchJson<PublishedDigest>(`data/digests/${normalized}.json`)
  digestCache.set(normalized, dg)
  return dg
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

export function formatTimestamp(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${m}:${String(s).padStart(2, '0')}`
}
