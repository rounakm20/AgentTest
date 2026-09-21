import { Plus } from 'lucide-react'
import { StatusBadge } from '../ui/Badge.jsx'
import Button from '../ui/Button.jsx'

export default function AgentCard({ agent }) {
  return (
    <article className="flex flex-col rounded-lg border border-neutral-200 p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold">{agent.name}</h2>
        <StatusBadge status={agent.status} />
      </div>
      <p className="mt-1 line-clamp-2 text-neutral-600">{agent.description}</p>
      <p className="mt-4 truncate font-mono text-xs text-neutral-500" title={agent.endpoint}>
        {agent.endpoint}
      </p>
      <dl className="mt-4 flex gap-10 border-t border-neutral-100 pt-4">
        <div>
          <dt className="text-xs text-neutral-500">Tools</dt>
          <dd className="text-lg font-semibold tabular-nums">{agent.toolCount}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500">Test cases</dt>
          <dd className="text-lg font-semibold tabular-nums">{agent.testCaseCount}</dd>
        </div>
      </dl>
      <div className="mt-auto pt-4">
        <Button variant="secondary" size="sm" to={`/test-cases/new?agent=${agent.id}`}>
          <Plus className="size-3.5" aria-hidden />
          Add test case
        </Button>
      </div>
    </article>
  )
}
