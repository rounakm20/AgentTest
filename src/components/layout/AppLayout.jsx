import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Sidebar, { Brand } from './Sidebar.jsx'

export default function AppLayout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  // Close the mobile drawer after navigating.
  useEffect(() => setOpen(false), [pathname])

  return (
    <div className="min-h-screen lg:flex">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-neutral-200 bg-white px-4 lg:hidden">
        <Brand />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation"
          className="rounded-md p-2 text-neutral-700 hover:bg-neutral-100"
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </header>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-neutral-900/30 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 border-r border-neutral-200 bg-neutral-50 transition-transform lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
          className="absolute right-3 top-3 rounded-md p-2 text-neutral-600 hover:bg-neutral-200/60 lg:hidden"
        >
          <X className="size-5" aria-hidden />
        </button>
        <Sidebar />
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
