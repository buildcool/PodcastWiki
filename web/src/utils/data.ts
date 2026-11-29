import type {
  BootPayload,
  GoldenLine,
  GuestJourney,
  LearningTrack,
  Playbook,
  PublishedDigest,
  SearchDocument,
} from '../types/wiki'

const BASE = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`

let bootCache: BootPayload | null = null
let searchCache: SearchDocument[] | null = null
let vaultCache: GoldenLine[] | null = null
let journeysCache: GuestJourney[] | null = null
let tracksCache: LearningTrack[] | null = null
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

export async function loadVault(): Promise<GoldenLine[]> {
  if (!vaultCache) {
    vaultCache = await fetchJson<GoldenLine[]>('data/vault.json')
  }
  return vaultCache
}

export async function loadJourneys(): Promise<GuestJourney[]> {
  if (!journeysCache) {
    journeysCache = await fetchJson<GuestJourney[]>('data/journeys.json')
  }
  return journeysCache
}

export async function loadTracks(): Promise<LearningTrack[]> {
  if (!tracksCache) {
    tracksCache = await fetchJson<LearningTrack[]>('data/tracks.json')
  }
  return tracksCache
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
