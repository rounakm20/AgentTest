import { Plus } from 'lucide-react'
import { getAgents } from '../services/api.js'
import { useFetch } from '../hooks/useFetch.js'
import { useFlash } from '../hooks/useFlash.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Button from '../components/ui/Button.jsx'
import Async from '../components/ui/Async.jsx'
import Notice from '../components/ui/Notice.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import AgentCard from '../components/agents/AgentCard.jsx'

export default function Agents() {
  const state = useFetch(getAgents)
  const [flash, dismissFlash] = useFlash()

  return (
    <>
      <PageHeader
        title="Agents"
        description="Agents connected to AgentTest. Each one receives test scenarios and is evaluated on how it responds."
        actions={
          <Button to="/agents/new">
            <Plus className="size-4" aria-hidden />
            Add agent
          </Button>
        }
      />
      {flash && <Notice onDismiss={dismissFlash}>{flash}</Notice>}
      <Async state={state}>
        {(agents) =>
          agents.length === 0 ? (
            <EmptyState
              title="No agents yet"
              description="Connect your first agent to start creating test cases."
              action={<Button to="/agents/new">Add agent</Button>}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {agents.map((agent) => (
                <AgentCard key={agent.id} agent={agent} />
              ))}
            </div>
          )
        }
      </Async>
    </>
  )
}
