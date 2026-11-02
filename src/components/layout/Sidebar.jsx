import { NavLink } from 'react-router-dom'
import { Bot, ClipboardCheck, ListChecks, LayoutDashboard, Play, FileText, LogOut, User } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/agents', label: 'Agents', icon: Bot },
  { to: '/test-cases', label: 'Test cases', icon: ListChecks },
  { to: '/run', label: 'Run test', icon: Play },
  { to: '/results', label: 'Results', icon: ClipboardCheck },
  { to: '/reports', label: 'Reports', icon: FileText },
]

export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-7 place-items-center rounded-md bg-neutral-900 text-white">
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
          <path d="M3 8.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="text-base font-semibold tracking-tight">AgentTest</span>
    </div>
  )
}

export default function Sidebar() {
  const { user, logout } = useAuth()

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center px-5">
        <Brand />
      </div>
      <nav aria-label="Main" className="mt-2 flex-1 px-3">
        <ul className="space-y-0.5">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2 ${
                    isActive
                      ? 'bg-neutral-200/70 font-medium text-neutral-900'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                  }`
                }
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {user && (
        <div className="border-t border-neutral-200 p-3">
          <div className="flex items-center justify-between rounded-lg bg-neutral-100/80 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-neutral-300 text-xs font-semibold text-neutral-800">
                {user.name?.[0]?.toUpperCase() || 'U'}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-neutral-900">{user.name}</p>
                <p className="truncate text-[10px] text-neutral-500">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded p-1 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800"
            >
              <LogOut className="size-3.5" aria-hidden />
            </button>
          </div>
        </div>
      )}

      <p className="border-t border-neutral-200 px-5 py-3 text-[11px] leading-relaxed text-neutral-500">
        AgentTest Platform v1.0. Connected to MongoDB.
      </p>
    </div>
  )
}
