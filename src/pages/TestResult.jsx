import { useParams } from 'react-router-dom'
import { RotateCcw } from 'lucide-react'
import { getRun } from '../services/api.js'
import { useFetch } from '../hooks/useFetch.js'
import { criteriaMet, formatDateTime, formatDuration } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Button from '../components/ui/Button.jsx'
import Async from '../components/ui/Async.jsx'
import Section from '../components/ui/Section.jsx'
import Timeline from '../components/ui/Timeline.jsx'
import MetricList from '../components/runs/MetricList.jsx'
import ExpectedVsActual from '../components/runs/ExpectedVsActual.jsx'

function ResultBody({ run }) {
  const passed = run.verdict === 'PASS'
  const responseMatches = run.metrics.find((m) => m.key === 'responseAccuracy')?.passed ?? true

  return (
    <>
      <PageHeader
        backTo="/results"
        backLabel="Results"
        title={run.testCaseName}
        description={`${run.agentName}, run #${run.number}, ${formatDateTime(run.startedAt)}`}
        actions={
          <Button variant="secondary" to={`/run?testCase=${run.testCaseId}`}>
            <RotateCcw className="size-4" aria-hidden />
            Run again
          </Button>
        }
      />

      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <p className={`text-6xl font-semibold tracking-tight ${passed ? 'text-emerald-700' : 'text-red-700'}`}>
          {run.verdict}
        </p>
        <p className="text-neutral-600">
          {criteriaMet(run)} of {run.metrics.length} criteria met in {formatDuration(run.durationMs)}
        </p>
      </div>

      <Section title="Evaluation">
        <MetricList metrics={run.metrics} />
      </Section>

      <Section title="Expected vs actual">
        <ExpectedVsActual expected={run.expected} actual={run.actual} responseMatches={responseMatches} />
      </Section>

      <Section title="Failure reason">
        {passed ? (
          <p className="text-neutral-600">No failures. All evaluation criteria were met.</p>
        ) : (
          <div className="rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-red-900">
            <ul className="list-disc space-y-1 pl-5">
              {run.failureReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        )}
        {run.policyRules.length > 0 && (
          <div className="mt-4">
            <p className="mb-1.5 text-xs text-neutral-500">Policy rules checked</p>
            <ul className="list-disc space-y-1 pl-5 text-neutral-700">
              {run.policyRules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      <Section title="Execution timeline">
        <div className="max-w-3xl">
          <Timeline steps={run.timeline} />
        </div>
      </Section>
    </>
  )
}

export default function TestResult() {
  const { runId } = useParams()
  const state = useFetch(() => getRun(runId), [runId])

  return <Async state={state}>{(run) => <ResultBody run={run} />}</Async>
}
