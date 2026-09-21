import { Link } from 'react-router-dom'
import { getRuns } from '../services/api.js'
import { useFetch } from '../hooks/useFetch.js'
import { criteriaMet, formatDateTime, formatDuration } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Button from '../components/ui/Button.jsx'
import Async from '../components/ui/Async.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import DataTable from '../components/ui/DataTable.jsx'
import { StatusBadge } from '../components/ui/Badge.jsx'

const columns = [
  {
    key: 'number',
    header: 'Run',
    render: (run) => (
      <Link to={`/results/${run.id}`} className="font-mono underline-offset-2 hover:underline">
        #{run.number}
      </Link>
    ),
  },
  { key: 'testCaseName', header: 'Test case', render: (run) => <span className="font-medium">{run.testCaseName}</span> },
  { key: 'agentName', header: 'Agent', className: 'text-neutral-600' },
  { key: 'verdict', header: 'Result', render: (run) => <StatusBadge status={run.verdict} /> },
  {
    key: 'criteria',
    header: 'Criteria met',
    className: 'font-mono tabular-nums',
    render: (run) => `${criteriaMet(run)} / ${run.metrics.length}`,
  },
  { key: 'durationMs', header: 'Duration', className: 'whitespace-nowrap text-neutral-600', render: (run) => formatDuration(run.durationMs) },
  { key: 'startedAt', header: 'Started', className: 'whitespace-nowrap text-neutral-600', render: (run) => formatDateTime(run.startedAt) },
]

export default function Results() {
  const state = useFetch(getRuns)

  return (
    <>
      <PageHeader title="Results" description="Every test run, newest first. Open a run to see how it was evaluated." />
      <Async state={state}>
        {(runs) =>
          runs.length === 0 ? (
            <EmptyState
              title="No runs yet"
              description="Run a test case to see its result here."
              action={<Button to="/run">Run test</Button>}
            />
          ) : (
            <DataTable columns={columns} rows={runs} />
          )
        }
      </Async>
    </>
  )
}
