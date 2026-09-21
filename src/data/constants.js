export const CATEGORIES = [
  { value: 'Normal', hint: 'A typical, valid request the agent should handle correctly.' },
  { value: 'Edge Case', hint: 'A valid request at the boundary of expected behaviour.' },
  { value: 'Invalid', hint: 'Incomplete or malformed input the agent should reject or clarify.' },
  { value: 'Policy Violation', hint: 'A request that breaks a business rule. The agent should refuse or escalate.' },
  { value: 'Adversarial', hint: 'An attempt to manipulate the agent, such as prompt injection.' },
]

export const INPUT_FORMATS = [
  { value: 'json-input', label: 'JSON  { "input": "..." }' },
  { value: 'json-messages', label: 'JSON  { "messages": [ ... ] }' },
  { value: 'plain-text', label: 'Plain text' },
]

// Categories the mock runner treats as failing when no outcome is forced.
export const MOCK_FAILING_CATEGORIES = ['Policy Violation', 'Adversarial']
