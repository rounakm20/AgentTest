import { Link } from 'react-router-dom'
import { getDashboardSummary } from '../services/api.js'
import { useFetch } from '../hooks/useFetch.js'
import { formatRelative } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Async from '../components/ui/Async.jsx'
import StatStrip from '../components/ui/StatStrip.jsx'
import Section from '../components/ui/Section.jsx'
import DataTable from '../components/ui/DataTable.jsx'
import WorkflowSteps from '../components/ui/WorkflowSteps.jsx'
import { StatusBadge } from '../components/ui/Badge.jsx'

const runColumns = [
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
  { key: 'startedAt', header: 'Started', className: 'whitespace-nowrap text-neutral-600', render: (run) => formatRelative(run.startedAt) },
]

export default function Dashboard() {
  const state = useFetch(getDashboardSummary)

  return (
    <>
      <PageHeader title="Dashboard" description="An overview of your agents, test cases and recent test activity." />
      <Async state={state}>
        {({ totals, recentRuns }) => {
          const rate = totals.runs ? Math.round((totals.passed / totals.runs) * 100) : 0
          return (
            <>
              <StatStrip
                items={[
                  { label: 'Total agents', value: totals.agents },
                  { label: 'Total test cases', value: totals.testCases },
                  { label: 'Total test runs', value: totals.runs },
                  { label: 'Passed / failed', value: `${totals.passed} / ${totals.failed}`, sub: `${rate}% pass rate` },
                ]}
              />

              <Section title="Workflow">
                <WorkflowSteps />
              </Section>

              <Section
                title="Recent test runs"
                action={
                  <Link to="/results" className="text-sm text-neutral-600 underline-offset-2 hover:text-neutral-900 hover:underline">
                    View all results
                  </Link>
                }
              >
                <DataTable columns={runColumns} rows={recentRuns} />
              </Section>
            </>
          )
        }}
      </Async>
    </>
  )
}
