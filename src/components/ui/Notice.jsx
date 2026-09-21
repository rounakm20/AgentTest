import { X } from 'lucide-react'

export default function Notice({ children, onDismiss }) {
  return (
    <div
      role="status"
      className="mb-6 flex items-start justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900"
    >
      <p>{children}</p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  )
}
