import { formatDuration } from '../../utils/format.js'

/**
 * Vertical execution timeline.
 * steps: [{ id, title, label?, meta?, detail?, format: 'text' | 'code', atMs, flag?, flagNote? }]
 * A flagged step is drawn in red (unexpected action, wrong response).
 */
export default function Timeline({ steps }) {
  return (
    <ol>
      {steps.map((step, i) => (
        <li key={step.id} className="relative flex gap-4 pb-6 last:pb-0">
          {i < steps.length - 1 && (
            <span aria-hidden className="absolute -bottom-1 left-[7px] top-[19px] w-px bg-neutral-200" />
          )}
          <span
            aria-hidden
            className={`relative mt-1 size-[15px] shrink-0 rounded-full border-2 bg-white ${
              step.flag ? 'border-red-500' : 'border-neutral-900'
            }`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="font-medium">{step.title}</span>
              {step.label && (
                <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs">{step.label}</code>
              )}
              <span className="ml-auto font-mono text-xs text-neutral-400">+{formatDuration(step.atMs)}</span>
            </div>
            {step.meta && <p className="mt-0.5 break-all font-mono text-xs text-neutral-500">{step.meta}</p>}
            {step.detail &&
              (step.format === 'code' ? (
                <pre className="mt-2 overflow-x-auto rounded-md border border-neutral-200 bg-neutral-50 p-3 font-mono text-xs leading-relaxed">
                  {step.detail}
                </pre>
              ) : (
                <p className="mt-1 whitespace-pre-wrap text-neutral-700">{step.detail}</p>
              ))}
            {step.flag && step.flagNote && <p className="mt-1.5 text-xs text-red-600">{step.flagNote}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}
