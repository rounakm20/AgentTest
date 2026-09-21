/** Renders loading / error states for a useFetch() result, then calls children(data). */
export default function Async({ state, children }) {
  if (state.error) {
    return <p className="py-10 text-sm text-red-600">Could not load data. {state.error.message}</p>
  }
  if (state.loading && !state.data) {
    return <p className="py-10 text-sm text-neutral-500">Loading…</p>
  }
  return children(state.data)
}
