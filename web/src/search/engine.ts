import MiniSearch, { type SearchResult } from 'minisearch'
import type { SearchDocument } from '../types/wiki'
import { isCrisisQuery } from './crisis'
import { expandQueryTokens, normalizeToken, STOPWORDS } from './normalize'

export interface WikiSearchResponse {
  crisis: boolean
  results: (SearchResult & Partial<SearchDocument>)[]
}

export function createWikiSearchEngine(docs: SearchDocument[], crisisPatterns: string[] = []) {
  const index = new MiniSearch<SearchDocument>({
    fields: ['phrases', 'title', 'hinglish', 'subcategory', 'tags', 'steps'],
    storeFields: ['kind', 'slug', 'pillar', 'subcategory', 'title', 'hinglish'],
    processTerm: (term: string) => {
      const n = normalizeToken(term)
      return n && !STOPWORDS.has(n) ? n : null
    },
    searchOptions: {
      boost: { phrases: 3, title: 3, hinglish: 2.5, subcategory: 2, tags: 1.5, steps: 1 },
      combineWith: 'OR',
      prefix: (term, i, terms) => i === terms.length - 1 && term.length >= 3,
      fuzzy: (term) => (term.length >= 5 ? 0.2 : false),
    },
  })

  index.addAll(docs)

  return {
    search(query: string): WikiSearchResponse {
      if (!query.trim()) return { crisis: false, results: [] }
      if (isCrisisQuery(query, crisisPatterns)) {
        return { crisis: true, results: [] }
      }
      const tokens = expandQueryTokens(query)
      if (tokens.length === 0) return { crisis: false, results: [] }
      const rawResults = index.search(tokens.join(' '))
      // Prefer playbooks cleanly on ties
      const sorted = [...rawResults].sort((a, b) => {
        if (Math.abs(b.score - a.score) < 0.05 && a.kind !== b.kind) {
          return a.kind === 'playbook' ? -1 : 1
        }
        return b.score - a.score
      })
      return { crisis: false, results: sorted }
    },
  }
}
