import { ChevronRight } from 'lucide-react'

const STAGES = ['User input', 'Agent request', 'Tool call', 'Tool result', 'Final response']

/** Shown before a run starts, so the person knows what the timeline will contain. */
export default function FlowOutline() {
  return (
    <div className="rounded-lg border border-dashed border-neutral-300 px-5 py-6">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-2 text-neutral-500">
        {STAGES.map((stage, i) => (
          <li key={stage} className="flex items-center gap-1">
            <span className="rounded bg-neutral-100 px-2 py-1 text-xs text-neutral-700">{stage}</span>
            {i < STAGES.length - 1 && <ChevronRight className="size-4 text-neutral-400" aria-hidden />}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-neutral-500">Each stage appears here as the agent executes the test case.</p>
    </div>
  )
}
