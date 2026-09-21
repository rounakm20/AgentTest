import { Link } from 'react-router-dom'

const STEPS = [
  { title: 'Connect agent', text: 'Add its endpoint and API key.', to: '/agents/new' },
  { title: 'Configure agent', text: 'Define its tools and expected behaviour.', to: '/agents/new' },
  { title: 'Create test case', text: 'Write a scenario and what should happen.', to: '/test-cases/new' },
  { title: 'Run test', text: 'Send the scenario and watch it execute.', to: '/run' },
  { title: 'View result', text: 'Review scores, differences and failures.', to: '/results' },
]

/** The AgentTest workflow as an ordered set of entry points. */
export default function WorkflowSteps() {
  return (
    <ol className="grid divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 lg:grid-cols-5 lg:divide-x lg:divide-y-0">
      {STEPS.map((step, i) => (
        <li key={step.title}>
          <Link to={step.to} className="block h-full px-4 py-3.5 hover:bg-neutral-50">
            <span className="font-mono text-xs text-neutral-400">{i + 1}</span>
            <span className="mt-0.5 block font-medium">{step.title}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-neutral-500">{step.text}</span>
          </Link>
        </li>
      ))}
    </ol>
  )
}
