import { NavLink } from 'react-router-dom'
import { Bot, ClipboardCheck, ListChecks, LayoutDashboard, Play } from 'lucide-react'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/agents', label: 'Agents', icon: Bot },
  { to: '/test-cases', label: 'Test cases', icon: ListChecks },
  { to: '/run', label: 'Run test', icon: Play },
  { to: '/results', label: 'Results', icon: ClipboardCheck },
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
      <p className="border-t border-neutral-200 px-5 py-4 text-xs leading-relaxed text-neutral-500">
        Prototype build. All data is mock and resets when the page reloads.
      </p>
    </div>
  )
}
