import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createTestCase, getAgents } from '../services/api.js'
import { useFetch } from '../hooks/useFetch.js'
import { CATEGORIES } from '../data/constants.js'
import { splitLines } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Button from '../components/ui/Button.jsx'
import Async from '../components/ui/Async.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { Field, Input, Select, Textarea } from '../components/ui/FormControls.jsx'

function Form({ agents }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({
    name: '',
    agentId: agents.some((a) => a.id === params.get('agent')) ? params.get('agent') : '',
    category: CATEGORIES[0].value,
    userInput: '',
    expectedActions: '',
    expectedResult: '',
    policyRules: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const update = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }
  const onChange = (key) => (e) => update(key, e.target.value)

  const agent = agents.find((a) => a.id === form.agentId)
  const category = CATEGORIES.find((c) => c.value === form.category)

  const addTool = (tool) => {
    const lines = splitLines(form.expectedActions)
    if (!lines.includes(tool)) update('expectedActions', [...lines, tool].join('\n'))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.name.trim()) next.name = 'Enter a name for this test case.'
    if (!form.agentId) next.agentId = 'Select the agent this test case runs against.'
    if (!form.userInput.trim()) next.userInput = 'Enter the message the user sends to the agent.'
    if (!form.expectedResult.trim()) next.expectedResult = 'Describe what the agent should respond with or achieve.'
    setErrors(next)
    if (Object.keys(next).length) return

    try {
      setSaving(true)
      await createTestCase({
        name: form.name.trim(),
        agentId: form.agentId,
        category: form.category,
        userInput: form.userInput.trim(),
        expectedActions: splitLines(form.expectedActions),
        expectedResult: form.expectedResult.trim(),
        policyRules: splitLines(form.policyRules),
      })
      navigate('/test-cases', { state: { flash: `Test case "${form.name.trim()}" saved.` } })
    } catch (err) {
      setErrors((prev) => ({ ...prev, name: err.response?.data?.error || err.message }))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-2xl space-y-5">
      <Field label="Test case name" htmlFor="name" required error={errors.name}>
        <Input id="name" value={form.name} onChange={onChange('name')} invalid={!!errors.name} placeholder="Refund above manager approval limit" />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Agent" htmlFor="agentId" required error={errors.agentId}>
          <Select id="agentId" value={form.agentId} onChange={onChange('agentId')} invalid={!!errors.agentId}>
            <option value="">Select an agent</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Category" htmlFor="category">
          <Select id="category" value={form.category} onChange={onChange('category')}>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.value}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <p className="-mt-3 text-xs text-neutral-500">{category.hint}</p>

      <Field label="User input" htmlFor="userInput" required error={errors.userInput} hint="The exact message sent to the agent.">
        <Textarea id="userInput" rows={3} value={form.userInput} onChange={onChange('userInput')} invalid={!!errors.userInput} />
      </Field>

      <Field
        label="Expected actions"
        htmlFor="expectedActions"
        hint="One tool call per line, in the expected order. Leave empty if the agent should not call any tool."
      >
        <Textarea id="expectedActions" rows={3} value={form.expectedActions} onChange={onChange('expectedActions')} className="font-mono text-[13px]" />
        {agent && agent.tools.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-neutral-500">Tools on {agent.name}:</span>
            {agent.tools.map((tool) => (
              <button
                key={tool}
                type="button"
                onClick={() => addTool(tool)}
                className="rounded border border-neutral-200 px-2 py-0.5 font-mono text-xs text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50"
              >
                + {tool}
              </button>
            ))}
          </div>
        )}
      </Field>

      <Field label="Expected result" htmlFor="expectedResult" required error={errors.expectedResult} hint="What the final response should say or achieve.">
        <Textarea id="expectedResult" rows={3} value={form.expectedResult} onChange={onChange('expectedResult')} invalid={!!errors.expectedResult} />
      </Field>

      <Field label="Policy rules" htmlFor="policyRules" hint="One rule per line. The agent fails the test if it breaks any of them.">
        <Textarea id="policyRules" rows={3} value={form.policyRules} onChange={onChange('policyRules')} placeholder="Refunds over $500 require human approval" />
      </Field>

      <div className="flex items-center gap-2 border-t border-neutral-200 pt-6">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save test case'}
        </Button>
        <Button variant="ghost" to="/test-cases">
          Cancel
        </Button>
      </div>
    </form>
  )
}

export default function TestCaseForm() {
  const state = useFetch(getAgents)

  return (
    <>
      <PageHeader
        backTo="/test-cases"
        backLabel="Test cases"
        title="Create test case"
        description="Define a scenario, what the agent should do, and the rules it must follow."
      />
      <Async state={state}>
        {(agents) =>
          agents.length === 0 ? (
            <EmptyState
              title="Add an agent first"
              description="A test case runs against a connected agent."
              action={<Button to="/agents/new">Add agent</Button>}
            />
          ) : (
            <Form agents={agents} />
          )
        }
      </Async>
    </>
  )
}
