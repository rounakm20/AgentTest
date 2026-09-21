/**
 * A row of tool-name chips.
 * `flagged` is an array of names to draw in red (missing or unexpected actions).
 */
export default function ActionChips({ actions, flagged = [], emptyLabel = 'No tool calls' }) {
  if (!actions.length) return <span className="text-neutral-500">{emptyLabel}</span>
  return (
    <ul className="flex flex-wrap gap-1.5">
      {actions.map((name) => {
        const bad = flagged.includes(name)
        return (
          <li
            key={name}
            className={`rounded border px-2 py-0.5 font-mono text-xs ${
              bad ? 'border-red-300 bg-red-50 text-red-700' : 'border-neutral-200 bg-neutral-50 text-neutral-800'
            }`}
          >
            {name}
          </li>
        )
      })}
    </ul>
  )
}
