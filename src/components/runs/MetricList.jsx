import { StatusBadge } from '../ui/Badge.jsx'

/** Evaluation breakdown: one row per metric with a score bar and pass/fail. */
export default function MetricList({ metrics }) {
  return (
    <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
      {metrics.map((m) => (
        <li key={m.key} className="grid gap-x-8 gap-y-2 py-4 sm:grid-cols-[11rem_1fr_9rem] sm:items-center">
          <span className="font-medium">{m.label}</span>
          <div>
            <div className="h-1.5 rounded-full bg-neutral-100">
              <div
                className={`h-full rounded-full ${m.passed ? 'bg-emerald-600' : 'bg-red-500'}`}
                style={{ width: `${m.score}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-neutral-500">{m.note}</p>
          </div>
          <div className="flex items-center gap-3 sm:justify-end">
            <span className="font-mono tabular-nums">{m.score}%</span>
            <StatusBadge status={m.passed ? 'PASS' : 'FAIL'} />
          </div>
        </li>
      ))}
    </ul>
  )
}
