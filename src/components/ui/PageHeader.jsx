import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

export default function PageHeader({ title, description, actions, backTo, backLabel }) {
  return (
    <header className="mb-8">
      {backTo && (
        <Link
          to={backTo}
          className="mb-3 -ml-1 inline-flex items-center gap-0.5 text-sm text-neutral-500 hover:text-neutral-900"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {backLabel}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="mt-1 max-w-xl text-neutral-600">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}
