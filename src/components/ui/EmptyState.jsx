export default function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-lg border border-dashed border-neutral-300 px-6 py-12 text-center">
      <h2 className="font-medium">{title}</h2>
      {description && <p className="mx-auto mt-1 max-w-sm text-neutral-600">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}
