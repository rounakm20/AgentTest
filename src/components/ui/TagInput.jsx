import { useState } from 'react'
import { X } from 'lucide-react'

/** Free-text tag entry. Enter or comma adds a tag, Backspace on empty removes the last. */
export default function TagInput({ id, value, onChange, placeholder }) {
  const [draft, setDraft] = useState('')

  const add = (raw) => {
    const tag = raw.trim().replace(/,$/, '')
    if (tag && !value.includes(tag)) onChange([...value, tag])
    setDraft('')
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add(draft)
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-2 py-1.5 focus-within:border-neutral-900 focus-within:ring-1 focus-within:ring-neutral-900">
      {value.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded bg-neutral-100 py-0.5 pl-2 pr-1 font-mono text-xs"
        >
          {tag}
          <button
            type="button"
            onClick={() => onChange(value.filter((t) => t !== tag))}
            className="rounded p-0.5 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900"
            aria-label={`Remove ${tag}`}
          >
            <X className="size-3" aria-hidden />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => add(draft)}
        placeholder={value.length ? '' : placeholder}
        className="min-w-32 flex-1 bg-transparent px-1 font-mono text-[13px] placeholder:text-neutral-400 focus:outline-none"
      />
    </div>
  )
}
