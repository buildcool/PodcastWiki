import { Link, NavLink } from 'react-router-dom'
import { Search } from 'lucide-react'

interface Props {
  onOpenQuickSearch?: () => void
}

export function Navbar({ onOpenQuickSearch }: Props) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition sm:px-3 sm:text-sm ${
      isActive ? 'bg-stone-900 text-white' : 'text-stone-700 hover:bg-stone-200/70'
    }`

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#FAF8F4]/95 backdrop-blur">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-bold tracking-tight text-stone-900">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-600 text-xs font-extrabold text-white">
            FO
          </span>
          <span>PodcastWiki</span>
        </Link>

        <nav className="no-scrollbar flex items-center gap-1 overflow-x-auto">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/pillars/" className={linkClass}>
            Problems
          </NavLink>
          <NavLink to="/tracks/" className={linkClass}>
            Tracks
          </NavLink>
          <NavLink to="/vault/" className={linkClass}>
            Vault
          </NavLink>
          <NavLink to="/journeys/" className={linkClass}>
            Journeys
          </NavLink>
          <NavLink to="/this-week/" className={linkClass}>
            This week
          </NavLink>
          {onOpenQuickSearch && (
            <button
              type="button"
              onClick={onOpenQuickSearch}
              title="Search problems (Ctrl/Cmd + K)"
              className="ml-2 hidden items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-500 hover:border-stone-300 hover:text-stone-800 sm:inline-flex"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px]">⌘K</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  )
}
