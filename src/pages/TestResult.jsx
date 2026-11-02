import { useParams } from 'react-router-dom'
import { RotateCcw, AlertTriangle, Lightbulb, CheckCircle2 } from 'lucide-react'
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
import Badge from '../components/ui/Badge.jsx'

function ResultBody({ run }) {
  const passed = run.verdict === 'PASS'
  const isError = run.verdict === 'ERROR'
  const responseMatches = run.metrics.find((m) => m.key === 'responseAccuracy')?.passed ?? true
  const fa = run.failureAnalysis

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
        <p
          className={`text-6xl font-semibold tracking-tight ${
            passed ? 'text-emerald-700' : isError ? 'text-amber-700' : 'text-red-700'
          }`}
        >
          {run.verdict}
        </p>
        <p className="text-neutral-600">
          {criteriaMet(run)} of {run.metrics.length} criteria met in {formatDuration(run.durationMs)}
          {run.score !== null && (
            <span className="ml-2 font-mono font-medium text-neutral-900">• Overall score: {run.score}/100</span>
          )}
        </p>
      </div>

      <Section title="Evaluation criteria">
        <MetricList metrics={run.metrics} />
      </Section>

      <Section title="Expected vs actual">
        <ExpectedVsActual expected={run.expected} actual={run.actual} responseMatches={responseMatches} />
      </Section>

      {/* Failure Analysis Card */}
      {!passed && (
        <Section title="Failure analysis & diagnosis">
          <div className="space-y-4 rounded-xl border border-red-200 bg-red-50/50 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="size-5 text-red-600" aria-hidden />
                <h4 className="font-semibold text-red-900">
                  {fa?.category || 'Execution Failure'}
                </h4>
              </div>
              {fa?.aiGenerated ? (
                <Badge tone="yellow">AI-Generated Hypothesis</Badge>
              ) : (
                <Badge tone="blue">Verified Rule Engine</Badge>
              )}
            </div>

            {/* Failure reasons list */}
            {run.failureReasons?.length > 0 && (
              <div className="space-y-1 text-sm text-red-800">
                <p className="font-medium">Detected Failure Reasons:</p>
                <ul className="list-disc space-y-1 pl-5">
                  {run.failureReasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Root cause */}
            {fa?.rootCause && (
              <div className="rounded-lg border border-red-200/80 bg-white p-3.5 text-sm">
                <p className="font-medium text-neutral-900">Probable Root Cause:</p>
                <p className="mt-1 text-neutral-700">{fa.rootCause}</p>
              </div>
            )}

            {/* Suggested fix */}
            {fa?.suggestedFix && (
              <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-sm">
                <Lightbulb className="size-5 shrink-0 text-amber-600" aria-hidden />
                <div>
                  <p className="font-medium text-amber-900">Suggested Action / Correction:</p>
                  <p className="mt-0.5 text-amber-800">{fa.suggestedFix}</p>
                </div>
              </div>
            )}
          </div>

          {/* Policy Rules Checked */}
          {run.policyRules?.length > 0 && (
            <div className="mt-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Policy rules verified
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
                {run.policyRules.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>
          )}
        </Section>
      )}

      {/* Execution Timeline */}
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
