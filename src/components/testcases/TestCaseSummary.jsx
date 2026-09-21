import ActionChips from './ActionChips.jsx'
import Badge from '../ui/Badge.jsx'

function Item({ label, wide, children }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="mb-1 text-xs text-neutral-500">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

/** Read-only summary of the selected test case on the Run page. */
export default function TestCaseSummary({ testCase }) {
  return (
    <dl className="grid gap-x-8 gap-y-4 rounded-lg border border-neutral-200 p-5 sm:grid-cols-2">
      <Item label="Agent">{testCase.agentName}</Item>
      <Item label="Category">
        <Badge dot={false}>{testCase.category}</Badge>
      </Item>
      <Item label="User input" wide>
        <p className="border-l-2 border-neutral-300 pl-3 text-neutral-700">{testCase.userInput}</p>
      </Item>
      <Item label="Expected actions" wide>
        <ActionChips actions={testCase.expectedActions} emptyLabel="None. The agent should not call any tool." />
      </Item>
    </dl>
  )
}
