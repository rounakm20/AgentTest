import { Plus } from 'lucide-react'
import { getTestCases } from '../services/api.js'
import { useFetch } from '../hooks/useFetch.js'
import { useFlash } from '../hooks/useFlash.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Button from '../components/ui/Button.jsx'
import Async from '../components/ui/Async.jsx'
import Notice from '../components/ui/Notice.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import DataTable from '../components/ui/DataTable.jsx'
import Badge, { StatusBadge } from '../components/ui/Badge.jsx'

const columns = [
  {
    key: 'name',
    header: 'Name',
    render: (tc) => (
      <div>
        <p className="font-medium">{tc.name}</p>
        <p className="mt-0.5 max-w-sm truncate text-xs text-neutral-500">{tc.userInput}</p>
      </div>
    ),
  },
  { key: 'agentName', header: 'Agent', className: 'text-neutral-600' },
  { key: 'category', header: 'Category', render: (tc) => <Badge dot={false}>{tc.category}</Badge> },
  { key: 'status', header: 'Status', render: (tc) => <StatusBadge status={tc.status} /> },
  {
    key: 'actions',
    header: <span className="sr-only">Actions</span>,
    className: 'text-right',
    render: (tc) => (
      <Button variant="secondary" size="sm" to={`/run?testCase=${tc.id}`}>
        Run
      </Button>
    ),
  },
]

export default function TestCases() {
  const state = useFetch(getTestCases)
  const [flash, dismissFlash] = useFlash()

  return (
    <>
      <PageHeader
        title="Test cases"
        description="Scenarios that describe a user request and how the agent should respond."
        actions={
          <Button to="/test-cases/new">
            <Plus className="size-4" aria-hidden />
            Create test case
          </Button>
        }
      />
      {flash && <Notice onDismiss={dismissFlash}>{flash}</Notice>}
      <Async state={state}>
        {(testCases) =>
          testCases.length === 0 ? (
            <EmptyState
              title="No test cases yet"
              description="Create a scenario to check how an agent behaves."
              action={<Button to="/test-cases/new">Create test case</Button>}
            />
          ) : (
            <DataTable columns={columns} rows={testCases} />
          )
        }
      </Async>
    </>
  )
}
