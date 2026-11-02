import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getDashboardSummary, getAgents } from '../services/api.js'
import { useFetch } from '../hooks/useFetch.js'
import { formatRelative, formatDuration } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Async from '../components/ui/Async.jsx'
import StatStrip from '../components/ui/StatStrip.jsx'
import Section from '../components/ui/Section.jsx'
import DataTable from '../components/ui/DataTable.jsx'
import WorkflowSteps from '../components/ui/WorkflowSteps.jsx'
import Badge, { StatusBadge } from '../components/ui/Badge.jsx'
import { Select } from '../components/ui/FormControls.jsx'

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
  {
    key: 'testCaseName',
    header: 'Test case',
    render: (run) => <span className="font-medium text-neutral-900">{run.testCaseName}</span>,
  },
  { key: 'agentName', header: 'Agent', className: 'text-neutral-600' },
  { key: 'verdict', header: 'Result', render: (run) => <StatusBadge status={run.verdict} /> },
  {
    key: 'score',
    header: 'Score',
    className: 'font-mono text-neutral-700',
    render: (run) => (run.score !== null ? `${run.score}/100` : '—'),
  },
  {
    key: 'durationMs',
    header: 'Duration',
    className: 'text-neutral-600',
    render: (run) => (run.durationMs ? formatDuration(run.durationMs) : '—'),
  },
  {
    key: 'startedAt',
    header: 'Started',
    className: 'whitespace-nowrap text-neutral-600',
    render: (run) => formatRelative(run.startedAt),
  },
]

export default function Dashboard() {
  const [selectedAgent, setSelectedAgent] = useState('')
  const agentsState = useFetch(getAgents)
  const dashboardState = useFetch(
    () => getDashboardSummary(selectedAgent ? { agentId: selectedAgent } : {}),
    [selectedAgent],
  )

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Live overview of connected agents, test cases, real evaluation scores, and failure analytics."
        actions={
          <div className="flex items-center gap-2">
            <Select
              id="agentFilter"
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              className="text-xs"
            >
              <option value="">All agents</option>
              {agentsState.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </div>
        }
      />

      <Async state={dashboardState}>
        {({ totals, recentRuns, agentPerformance = [], failureCategories = [] }) => {
          return (
            <>
              {/* Primary Metrics Strip */}
              <StatStrip
                items={[
                  { label: 'Total agents', value: totals.agents },
                  { label: 'Total test cases', value: totals.testCases },
                  {
                    label: 'Total runs',
                    value: totals.runs,
                    sub: `${totals.passed} passed / ${totals.failed} failed`,
                  },
                  {
                    label: 'Pass rate',
                    value: `${totals.passPercentage}%`,
                    sub: `Avg score: ${totals.avgEvaluationScore || 0}/100`,
                  },
                ]}
              />

              {/* Secondary Performance Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-neutral-200 bg-white p-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">Avg execution time</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-neutral-900">
                    {totals.avgExecutionTimeMs ? `${totals.avgExecutionTimeMs} ms` : '0 ms'}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">Mean agent network latency</p>
                </div>
                <div className="rounded-lg border border-neutral-200 bg-white p-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">Evaluation quality</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-neutral-900">
                    {totals.avgEvaluationScore || 0}%
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">Weighted criteria score</p>
                </div>
                <div className="rounded-lg border border-neutral-200 bg-white p-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">Failure rate</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-red-600">
                    {totals.failurePercentage || 0}%
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">{totals.failed} non-compliant runs</p>
                </div>
                <div className="rounded-lg border border-neutral-200 bg-white p-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">Active agents</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-neutral-900">{totals.agents}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">Connected test fixtures</p>
                </div>
              </div>

              {/* Workflow Guide */}
              <Section title="Testing workflow">
                <WorkflowSteps />
              </Section>

              {/* Agent Performance & Common Failures */}
              <div className="grid gap-6 lg:grid-cols-2">
                <Section title="Agent-wise performance">
                  {agentPerformance.length === 0 ? (
                    <div className="rounded-lg border border-neutral-200 bg-white p-6 text-center text-sm text-neutral-500">
                      No agent performance data yet. Execute test cases to view scores.
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
                      {agentPerformance.map((ap) => (
                        <div key={ap.agentId} className="flex items-center justify-between p-4">
                          <div>
                            <p className="font-medium text-neutral-900">{ap.agentName}</p>
                            <p className="text-xs text-neutral-500">
                              {ap.totalRuns} run(s) • {ap.passed} passed • {ap.failed} failed
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="font-mono text-sm font-semibold text-neutral-900">
                              {ap.passRate}% pass
                            </span>
                            <p className="text-xs text-neutral-500">Score: {ap.avgScore}/100</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Section>

                <Section title="Common failure categories">
                  {failureCategories.length === 0 ? (
                    <div className="rounded-lg border border-neutral-200 bg-white p-6 text-center text-sm text-neutral-500">
                      No failures recorded. All tests are passing!
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
                      {failureCategories.map((fc) => (
                        <div key={fc.category} className="flex items-center justify-between p-3.5">
                          <span className="text-sm font-medium text-neutral-800">{fc.category}</span>
                          <Badge tone="red">{fc.count} occurrence(s)</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </Section>
              </div>

              {/* Recent Test Runs */}
              <Section
                title="Recent test runs"
                action={
                  <Link
                    to="/results"
                    className="text-sm text-neutral-600 underline-offset-2 hover:text-neutral-900 hover:underline"
                  >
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
