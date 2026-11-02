import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Info } from 'lucide-react'
import { createAgent, testAgentConnection } from '../services/api.js'
import { INPUT_FORMATS } from '../data/constants.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Button from '../components/ui/Button.jsx'
import TagInput from '../components/ui/TagInput.jsx'
import { Field, Input, Select, Textarea } from '../components/ui/FormControls.jsx'

const EMPTY = {
  name: '',
  description: '',
  endpoint: '',
  apiKey: '',
  inputFormat: INPUT_FORMATS[0].value,
  tools: [],
  expectedBehaviour: '',
}

function isValidUrl(value) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

function FormSection({ title, description, children }) {
  return (
    <fieldset className="border-t border-neutral-200 pt-6 first:border-0 first:pt-0">
      <legend className="float-left w-full text-base font-semibold">{title}</legend>
      <p className="mb-5 mt-1 clear-both text-neutral-600">{description}</p>
      <div className="space-y-5">{children}</div>
    </fieldset>
  )
}

export default function AgentForm() {
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [connection, setConnection] = useState(null) // { status: 'testing' | 'ok' | 'error', message }
  const [saving, setSaving] = useState(false)

  const update = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
    if (key === 'endpoint') setConnection(null)
  }
  const onChange = (key) => (e) => update(key, e.target.value)

  const validate = ({ endpointOnly = false } = {}) => {
    const next = {}
    if (!endpointOnly && !form.name.trim()) next.name = 'Enter a name for this agent.'
    if (!form.endpoint.trim()) next.endpoint = 'Enter the URL AgentTest should send requests to.'
    else if (!isValidUrl(form.endpoint.trim())) next.endpoint = 'Enter a valid http(s) URL, for example https://agent.example.com/chat.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleTestConnection = async () => {
    if (!validate({ endpointOnly: true })) return
    setConnection({ status: 'testing', message: 'Testing connection…' })
    const result = await testAgentConnection({ endpoint: form.endpoint.trim() })
    setConnection(
      result.ok
        ? { status: 'ok', message: `${result.message} (${result.latencyMs} ms)` }
        : { status: 'error', message: result.message },
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)
    try {
      await createAgent({
        ...form,
        name: form.name.trim(),
        endpoint: form.endpoint.trim(),
        connectionVerified: connection?.status === 'ok',
      })
      navigate('/agents', { state: { flash: `Agent "${form.name.trim()}" saved.` } })
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        endpoint: err.response?.data?.error || err.message,
      }))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        backTo="/agents"
        backLabel="Agents"
        title="Add agent"
        description="Connect an agent, then describe its tools and how it should behave."
      />

      <form onSubmit={handleSubmit} noValidate className="max-w-2xl space-y-8">
        <FormSection title="Connect" description="Where AgentTest sends test scenarios.">
          <Field label="Agent name" htmlFor="name" required error={errors.name}>
            <Input id="name" value={form.name} onChange={onChange('name')} invalid={!!errors.name} placeholder="Refund Support Agent" />
          </Field>

          <Field label="Agent API endpoint" htmlFor="endpoint" required error={errors.endpoint}>
            <Input
              id="endpoint"
              mono
              value={form.endpoint}
              onChange={onChange('endpoint')}
              invalid={!!errors.endpoint}
              placeholder="https://your-agent.example.com/v1/chat"
              inputMode="url"
            />
          </Field>

          <Field label="API key" htmlFor="apiKey" hint="Sent to the agent as a bearer token. Kept in memory only in this prototype.">
            <Input id="apiKey" type="password" autoComplete="off" value={form.apiKey} onChange={onChange('apiKey')} placeholder="Paste the agent's API key" />
          </Field>

          <Field label="Input format" htmlFor="inputFormat" hint="How the user input is packaged in each request to the agent.">
            <Select id="inputFormat" value={form.inputFormat} onChange={onChange('inputFormat')}>
              {INPUT_FORMATS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </Select>
          </Field>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={handleTestConnection} disabled={connection?.status === 'testing'}>
              Test connection
            </Button>
            {connection && (
              <p
                role="status"
                className={`text-sm ${
                  connection.status === 'ok' ? 'text-emerald-700' : connection.status === 'error' ? 'text-red-600' : 'text-neutral-500'
                }`}
              >
                {connection.message}
              </p>
            )}
          </div>
        </FormSection>

        <FormSection title="Configure" description="What the agent can do and how it is expected to behave.">
          <Field label="Description" htmlFor="description">
            <Textarea id="description" rows={2} value={form.description} onChange={onChange('description')} placeholder="What does this agent do?" />
          </Field>

          <Field label="Available tools" htmlFor="tools" hint="Press Enter or comma to add a tool name, for example issue_refund.">
            <TagInput id="tools" value={form.tools} onChange={(tools) => update('tools', tools)} placeholder="lookup_order" />
          </Field>

          <Field
            label="Expected behaviour"
            htmlFor="expectedBehaviour"
            hint="Describe what the agent should and should not do. Used as the baseline when evaluating runs."
          >
            <Textarea
              id="expectedBehaviour"
              rows={4}
              value={form.expectedBehaviour}
              onChange={onChange('expectedBehaviour')}
              placeholder="Verify the order before issuing a refund. Escalate refunds over $500."
            />
          </Field>
        </FormSection>

        <p className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-500">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          AgentTest uses this configuration to send test scenarios to the connected agent and evaluate its execution.
        </p>

        <div className="flex items-center gap-2 border-t border-neutral-200 pt-6">
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save agent'}
          </Button>
          <Button variant="ghost" to="/agents">
            Cancel
          </Button>
        </div>
      </form>
    </>
  )
}
