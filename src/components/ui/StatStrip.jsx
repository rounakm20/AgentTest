/** One bordered strip of headline numbers. items: [{ label, value, sub? }] */
export default function StatStrip({ items }) {
  return (
    <dl className="grid grid-cols-2 divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 sm:grid-cols-4 sm:divide-x">
      {items.map((item, i) => (
        <div
          key={item.label}
          className={`px-5 py-4 ${i > 0 ? 'max-sm:border-t max-sm:border-neutral-200' : ''} ${i % 2 === 1 ? 'max-sm:border-l max-sm:border-neutral-200' : ''}`}
        >
          <dt className="text-neutral-500">{item.label}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{item.value}</dd>
          {item.sub && <p className="mt-0.5 text-xs text-neutral-500">{item.sub}</p>}
        </div>
      ))}
    </dl>
  )
}
