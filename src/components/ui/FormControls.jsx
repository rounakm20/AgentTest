import { ChevronDown } from 'lucide-react'

const control =
  'block w-full rounded-md border bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-1'
const state = (invalid) =>
  invalid
    ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
    : 'border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900'

export function Field({ label, htmlFor, hint, error, required, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label}
        {required && <span className="ml-0.5 text-neutral-400">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-red-600">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-neutral-500">{hint}</p>
      )}
    </div>
  )
}

export function Input({ invalid, mono, className = '', ...props }) {
  return (
    <input
      className={`${control} h-9 ${state(invalid)} ${mono ? 'font-mono text-[13px]' : ''} ${className}`}
      aria-invalid={invalid || undefined}
      {...props}
    />
  )
}

export function Textarea({ invalid, rows = 3, className = '', ...props }) {
  return (
    <textarea
      rows={rows}
      className={`${control} py-2 leading-relaxed ${state(invalid)} ${className}`}
      aria-invalid={invalid || undefined}
      {...props}
    />
  )
}

export function Select({ invalid, children, className = '', ...props }) {
  return (
    <div className="relative">
      <select
        className={`${control} h-9 appearance-none pr-9 ${state(invalid)} ${className}`}
        aria-invalid={invalid || undefined}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-neutral-500"
      />
    </div>
  )
}
