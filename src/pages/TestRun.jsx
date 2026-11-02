import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Play } from 'lucide-react'
import { getTestCases, runTest } from '../services/api.js'
import { useFetch } from '../hooks/useFetch.js'
import { criteriaMet } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Button from '../components/ui/Button.jsx'
import Async from '../components/ui/Async.jsx'
import Section from '../components/ui/Section.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Timeline from '../components/ui/Timeline.jsx'
import { Field, Select } from '../components/ui/FormControls.jsx'
import TestCaseSummary from '../components/testcases/TestCaseSummary.jsx'
import FlowOutline from '../components/runs/FlowOutline.jsx'

const STEP_INTERVAL_MS = 700

function groupByAgent(testCases) {
  const groups = new Map()
  for (const tc of testCases) {
    if (!groups.has(tc.agentName)) groups.set(tc.agentName, [])
    groups.get(tc.agentName).push(tc)
  }
  return [...groups.entries()]
}

function Runner({ testCases }) {
  const [params] = useSearchParams()
  const [selectedId, setSelectedId] = useState(
    testCases.some((t) => t.id === params.get('testCase')) ? params.get('testCase') : '',
  )
  const [phase, setPhase] = useState('idle') // idle | running | done
  const [run, setRun] = useState(null)
  const [visible, setVisible] = useState(0)
  const [error, setError] = useState(null)
  const timer = useRef(null)

  useEffect(() => () => clearInterval(timer.current), [])

  const selected = testCases.find((t) => t.id === selectedId)
  const running = phase === 'running'

  const selectTestCase = (id) => {
    setSelectedId(id)
    setPhase('idle')
    setRun(null)
    setVisible(0)
    setError(null)
  }

  async function startRun() {
    clearInterval(timer.current)
    setError(null)
    setRun(null)
    setVisible(0)
    setPhase('running')
    try {
      // The API returns the finished run; the timeline is revealed step by step
      // so the execution reads like a live trace. A real backend could stream it.
      const result = await runTest(selectedId)
      setRun(result)
      if (!result.timeline || result.timeline.length === 0) {
        setPhase('done')
        return
      }
      setVisible(1)
      let shown = 1
      timer.current = setInterval(() => {
        shown += 1
        setVisible(shown)
        if (shown >= result.timeline.length) {
          clearInterval(timer.current)
          setPhase('done')
        }
      }, STEP_INTERVAL_MS)
    } catch (e) {
      setError(e.message)
      setPhase('idle')
    }
  }

  return (
    <>
      <div className="max-w-2xl space-y-5">
        <Field label="Test case" htmlFor="testCase">
          <Select id="testCase" value={selectedId} onChange={(e) => selectTestCase(e.target.value)} disabled={running}>
            <option value="">Select a test case</option>
            {groupByAgent(testCases).map(([agentName, items]) => (
              <optgroup key={agentName} label={agentName}>
                {items.map((tc) => (
                  <option key={tc.id} value={tc.id}>
                    {tc.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
        </Field>

        {selected && <TestCaseSummary testCase={selected} />}

        <div className="flex items-center gap-3">
          <Button onClick={startRun} disabled={!selected || running}>
            <Play className="size-4" aria-hidden />
            {running ? 'Running…' : phase === 'done' ? 'Run again' : 'Run test'}
          </Button>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </div>

      <Section title="Execution">
        {phase === 'idle' && <FlowOutline />}

        {running && !run && <p className="text-neutral-500">Sending the test case to the agent…</p>}

        {run && (
          <div className="max-w-3xl">
            <Timeline steps={run.timeline.slice(0, visible)} />
            {running && <p className="mt-4 pl-[31px] text-neutral-500">Waiting for the next event…</p>}
          </div>
        )}

        {phase === 'done' && run && (
          <div
            className={`mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border px-5 py-4 ${
              run.verdict === 'PASS' ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'
            }`}
          >
            <p>
              <span className={`text-lg font-semibold ${run.verdict === 'PASS' ? 'text-emerald-700' : 'text-red-700'}`}>
                {run.verdict}
              </span>
              <span className="ml-3 text-neutral-700">
                {criteriaMet(run)} of {run.metrics.length} criteria met
              </span>
            </p>
            <Button to={`/results/${run.id}`}>View result</Button>
          </div>
        )}
      </Section>
    </>
  )
}

export default function TestRun() {
  const state = useFetch(getTestCases)

  return (
    <>
      <PageHeader title="Run test" description="Pick a test case, run it against its agent and follow the execution." />
      <Async state={state}>
        {(testCases) =>
          testCases.length === 0 ? (
            <EmptyState
              title="No test cases to run"
              description="Create a test case first."
              action={<Button to="/test-cases/new">Create test case</Button>}
            />
          ) : (
            <Runner testCases={testCases} />
          )
        }
      </Async>
    </>
  )
}
