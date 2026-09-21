const tones = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  danger: 'bg-red-50 text-red-700 ring-red-600/20',
  warning: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  neutral: 'bg-neutral-100 text-neutral-600 ring-neutral-500/20',
}

export default function Badge({ tone = 'neutral', dot = true, children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}
    >
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

const STATUS_TONES = {
  Connected: 'success',
  Unreachable: 'danger',
  'Not tested': 'neutral',
  Passed: 'success',
  Failed: 'danger',
  'Not run': 'neutral',
  PASS: 'success',
  FAIL: 'danger',
}

/** Maps any status string used in the app to a consistent badge. */
export function StatusBadge({ status }) {
  return <Badge tone={STATUS_TONES[status] ?? 'neutral'}>{status}</Badge>
}
