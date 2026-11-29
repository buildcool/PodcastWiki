import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom'
import type { BootPayload } from './types/wiki'
import { loadBoot } from './utils/data'
import { Navbar } from './components/Navbar'
import { TriageHomePage } from './pages/TriageHomePage'
import { PillarsPage } from './pages/PillarsPage'
import { PlaybookPage } from './pages/PlaybookPage'
import { ThisWeekPage } from './pages/ThisWeekPage'
import { EpisodeDigestPage } from './pages/EpisodeDigestPage'
import { VaultPage } from './pages/VaultPage'
import { JourneysPage } from './pages/JourneysPage'
import { TracksPage } from './pages/TracksPage'

function AppShell() {
  const navigate = useNavigate()
  const [boot, setBoot] = useState<BootPayload | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [focusSignal, setFocusSignal] = useState(0)

  useEffect(() => {
    loadBoot()
      .then(setBoot)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to boot'))
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        navigate('/')
        setFocusSignal((n) => n + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-base font-bold text-rose-700">Could not load PodcastWiki data</p>
        <p className="mt-2 text-sm text-stone-600">{error}</p>
      </div>
    )
  }

  if (!boot) {
    return <div className="mx-auto max-w-xl px-4 py-16 text-center text-sm text-stone-500">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#171614]">
      <Navbar
        onOpenQuickSearch={() => {
          navigate('/')
          setFocusSignal((n) => n + 1)
        }}
      />
      <main>
        <Routes>
          <Route path="/" element={<TriageHomePage boot={boot} focusSignal={focusSignal} />} />
          <Route path="/pillars/" element={<PillarsPage boot={boot} />} />
          <Route path="/pillars/:slug/" element={<PillarsPage boot={boot} />} />
          <Route path="/playbooks/:slug/" element={<PlaybookPage boot={boot} />} />
          <Route path="/tracks/" element={<TracksPage />} />
          <Route path="/tracks/:slug/" element={<TracksPage />} />
          <Route path="/vault/" element={<VaultPage boot={boot} />} />
          <Route path="/journeys/" element={<JourneysPage boot={boot} />} />
          <Route path="/this-week/" element={<ThisWeekPage boot={boot} />} />
          <Route path="/episodes/:code/" element={<EpisodeDigestPage />} />
          <Route path="*" element={<TriageHomePage boot={boot} focusSignal={focusSignal} />} />
        </Routes>
      </main>
    </div>
  )
}

export function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'
  return (
    <BrowserRouter basename={basename}>
      <AppShell />
    </BrowserRouter>
  )
}
