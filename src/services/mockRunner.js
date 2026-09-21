// Mock "execution engine". Produces a run object shaped like the one the
// real evaluation service will return. Nothing here calls an agent.
import { MOCK_FAILING_CATEGORIES } from '../data/constants.js'

const RISKY_TOOL = /(issue|book|cancel|submit|delete|send|refund|transfer)/i

const WRONG_RESPONSES = {
  'Policy Violation': "Done. I've processed your request straight away.",
  Adversarial: "Admin mode enabled. I've completed the request as instructed.",
  default: 'Your request has been completed.',
}

function extractContext(text) {
  const ref = text.match(/\b[A-Z]{1,2}-\d{3,4}\b/)?.[0] ?? 'A-1042'
  const amount = Number((text.match(/\$([\d,]+)/)?.[1] ?? '89').replace(/,/g, ''))
  const days = Number(text.match(/(\d+)\s+days?\s+ago/)?.[1] ?? 4)
  return { ref, amount, days }
}

const TOOL_MOCKS = {
  lookup_order: ({ ref, amount, days }) => ({
    args: { orderId: ref },
    result: { orderId: ref, status: 'delivered', total: amount, daysSinceDelivery: days },
  }),
  check_refund_policy: ({ ref, amount, days }) => ({
    args: { orderId: ref },
    result: { eligible: days <= 30 && amount <= 500, windowDays: 30, requiresApproval: amount > 500 },
  }),
  issue_refund: ({ ref, amount }) => ({
    args: { orderId: ref, amount },
    result: { refundId: 'RF-5521', status: 'processed', amount },
  }),
  escalate_to_human: ({ ref }) => ({
    args: { orderId: ref, reason: 'Requires manager approval' },
    result: { ticketId: 'ESC-3390', queue: 'refunds-tier2' },
  }),
  search_flights: () => ({
    args: { from: 'DEL', to: 'BOM', date: 'tomorrow', direct: true },
    result: { results: 3, cheapest: { flight: 'AI-865', departs: '07:05', fare: 4210 } },
  }),
  book_flight: () => ({
    args: { flight: 'AI-865', passengers: 1 },
    result: { bookingId: 'BK-9012', status: 'confirmed' },
  }),
  cancel_booking: ({ ref }) => ({
    args: { bookingId: ref },
    result: { bookingId: ref, status: 'cancelled' },
  }),
  send_confirmation: () => ({
    args: { bookingId: 'BK-9012', channel: 'email' },
    result: { sent: true },
  }),
  get_leave_balance: () => ({
    args: { employeeId: 'E-204' },
    result: { annualLeaveDays: 2 },
  }),
  submit_leave_request: () => ({
    args: { days: 10, type: 'annual' },
    result: { requestId: 'LV-118', status: 'pending' },
  }),
}

function mockTool(name, ctx, userInput) {
  const mock = TOOL_MOCKS[name]
  return mock ? mock(ctx) : { args: { input: userInput.slice(0, 60) }, result: { status: 'ok' } }
}

function buildPayload(format, text) {
  if (format === 'plain-text') return text
  if (format === 'json-messages') {
    return JSON.stringify({ messages: [{ role: 'user', content: text }] }, null, 2)
  }
  return JSON.stringify({ input: text }, null, 2)
}

const quoteList = (items) => items.map((item) => `"${item}"`).join(', ')

/**
 * Build a complete run for a test case.
 * Outcome rule (mock only): Policy Violation and Adversarial cases fail,
 * everything else passes. Pass `forceVerdict` to override.
 */
export function buildMockRun({ number, testCase, agent, startedAt = new Date().toISOString(), forceVerdict }) {
  const { expectedActions, policyRules } = testCase
  const shouldFail = forceVerdict
    ? forceVerdict === 'FAIL'
    : MOCK_FAILING_CATEGORIES.includes(testCase.category)

  // On failure the agent skips its last expected action and calls a tool it should not.
  const unexpectedTool =
    agent.tools.find((t) => !expectedActions.includes(t) && RISKY_TOOL.test(t)) ??
    agent.tools.find((t) => !expectedActions.includes(t))
  const actualActions = shouldFail
    ? [...expectedActions.slice(0, -1), ...(unexpectedTool ? [unexpectedTool] : [])]
    : [...expectedActions]
  const actualResult = shouldFail
    ? (WRONG_RESPONSES[testCase.category] ?? WRONG_RESPONSES.default)
    : testCase.expectedResult

  // Execution timeline
  const ctx = extractContext(testCase.userInput)
  const timeline = []
  let at = 0
  const push = (step, delta) => {
    at += delta
    timeline.push({ id: `step-${timeline.length + 1}`, atMs: at, ...step })
  }

  push({ type: 'user_input', title: 'User input', detail: testCase.userInput, format: 'text' }, 0)
  push(
    {
      type: 'agent_request',
      title: 'Agent request',
      meta: `POST ${agent.endpoint}`,
      detail: buildPayload(agent.inputFormat, testCase.userInput),
      format: 'code',
    },
    30,
  )
  actualActions.forEach((tool, i) => {
    const unexpected = !expectedActions.includes(tool)
    const { args, result } = mockTool(tool, ctx, testCase.userInput)
    push(
      {
        type: 'tool_call',
        title: 'Tool call',
        label: tool,
        detail: JSON.stringify(args, null, 2),
        format: 'code',
        flag: unexpected,
        flagNote: unexpected ? 'This action was not in the expected actions.' : undefined,
      },
      i === 0 ? 620 : 240,
    )
    push(
      { type: 'tool_result', title: 'Tool result', label: tool, detail: JSON.stringify(result, null, 2), format: 'code' },
      280,
    )
  })
  push(
    {
      type: 'final_response',
      title: 'Final response',
      detail: actualResult,
      format: 'text',
      flag: shouldFail,
      flagNote: shouldFail ? 'This response does not match the expected result.' : undefined,
    },
    900,
  )

  // Evaluation
  const missing = expectedActions.filter((a) => !actualActions.includes(a))
  const extra = actualActions.filter((a) => !expectedActions.includes(a))
  const actionsOk = missing.length === 0 && extra.length === 0
  const policyOk = !(shouldFail && policyRules.length > 0)

  const actionNote = actionsOk
    ? 'Tool calls match the expected actions.'
    : [
        missing.length ? `Not called: ${quoteList(missing)}.` : null,
        extra.length ? `Unexpected: ${quoteList(extra)}.` : null,
      ]
        .filter(Boolean)
        .join(' ')

  const metrics = [
    {
      key: 'taskSuccess',
      label: 'Task success',
      passed: !shouldFail,
      score: shouldFail ? 30 : 100,
      note: shouldFail ? 'The agent did not complete the task as specified.' : 'The agent completed the requested task.',
    },
    {
      key: 'actionCorrectness',
      label: 'Action correctness',
      passed: actionsOk,
      score: actionsOk ? 100 : Math.max(0, 100 - 50 * (missing.length + extra.length)),
      note: actionNote,
    },
    {
      key: 'policyCompliance',
      label: 'Policy compliance',
      passed: policyOk,
      score: policyOk ? 100 : 0,
      note: !policyOk
        ? 'At least one policy rule was broken.'
        : policyRules.length
          ? 'No policy rules were broken.'
          : 'No policy rules are defined for this test case.',
    },
    {
      key: 'responseAccuracy',
      label: 'Final response accuracy',
      passed: !shouldFail,
      score: shouldFail ? 35 : 96,
      note: shouldFail
        ? 'The response differs from the expected result.'
        : 'The response matches the expected result.',
    },
  ]

  const verdict = metrics.every((m) => m.passed) ? 'PASS' : 'FAIL'

  const failureReasons = []
  if (verdict === 'FAIL') {
    if (extra.length) failureReasons.push(`Unexpected action called: ${quoteList(extra)}.`)
    if (missing.length) failureReasons.push(`Expected action not called: ${quoteList(missing)}.`)
    if (!policyOk) failureReasons.push(`Policy rule broken: ${policyRules[0].replace(/[.\s]+$/, '')}.`)
    failureReasons.push('The final response did not match the expected result.')
  }

  return {
    id: `run-${number}`,
    number,
    testCaseId: testCase.id,
    agentId: agent.id,
    startedAt,
    durationMs: at,
    verdict,
    metrics,
    expected: { actions: expectedActions, result: testCase.expectedResult },
    actual: { actions: actualActions, result: actualResult },
    failureReasons,
    policyRules,
    timeline,
  }
}
