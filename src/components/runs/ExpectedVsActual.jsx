import ActionChips from '../testcases/ActionChips.jsx'

function Column({ title, actions, flagged, result, resultWrong, emptyLabel }) {
  return (
    <div className="p-5">
      <h3 className="mb-4 font-medium">{title}</h3>
      <p className="mb-1.5 text-xs text-neutral-500">Actions</p>
      <ActionChips actions={actions} flagged={flagged} emptyLabel={emptyLabel} />
      <p className="mb-1.5 mt-5 text-xs text-neutral-500">Final response</p>
      <p className={`border-l-2 pl-3 ${resultWrong ? 'border-red-400 text-red-800' : 'border-neutral-300 text-neutral-700'}`}>
        {result}
      </p>
    </div>
  )
}

/** Side-by-side comparison. Missing expected actions and unexpected actual actions are highlighted. */
export default function ExpectedVsActual({ expected, actual, responseMatches }) {
  const missing = expected.actions.filter((a) => !actual.actions.includes(a))
  const unexpected = actual.actions.filter((a) => !expected.actions.includes(a))

  return (
    <div className="grid divide-y divide-neutral-200 rounded-lg border border-neutral-200 md:grid-cols-2 md:divide-x md:divide-y-0">
      <Column
        title="Expected"
        actions={expected.actions}
        flagged={missing}
        result={expected.result}
        emptyLabel="No tool calls expected"
      />
      <Column
        title="Actual"
        actions={actual.actions}
        flagged={unexpected}
        result={actual.result}
        resultWrong={!responseMatches}
        emptyLabel="No tool calls made"
      />
    </div>
  )
}
