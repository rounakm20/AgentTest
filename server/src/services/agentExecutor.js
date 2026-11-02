/**
 * agentExecutor.js
 *
 * Sends a REAL HTTP request to the configured agent endpoint.
 * Records every event (request, response, tool calls, errors).
 * Never fabricates tool calls.
 */

import axios from 'axios'
import { decrypt } from '../utils/crypto.js'
import { assertSafeUrl } from '../utils/ssrfGuard.js'
import { redact } from '../utils/redact.js'
import { buildRequestPayload, extractFinalResponse, extractToolCalls } from './inputAdapter.js'

/**
 * Execute a single test against a real agent endpoint.
 *
 * @param {{ agent: Object, testCase: Object }} params
 * @returns {Promise<{
 *   request: Object,
 *   response: Object | null,
 *   toolCalls: Array,
 *   finalResponse: string,
 *   durationMs: number,
 *   error: string | null,
 *   timeline: Array
 * }>}
 */
export async function executeAgent({ agent, testCase }) {
  const timeline = []
  let sequence = 0
  const startTime = Date.now()

  const pushEvent = (event) => {
    timeline.push({ ...event, sequence: sequence++, atMs: Date.now() - startTime })
  }

  // --- Validate agent URL (SSRF protection) ---
  try {
    assertSafeUrl(agent.endpoint)
  } catch (err) {
    return buildErrorResult(
      timeline,
      pushEvent,
      `SSRF guard blocked request: ${err.message}`,
      Date.now() - startTime,
      testCase.userInput,
      agent,
    )
  }

  // --- Build request ---
  const { body, contentType } = buildRequestPayload(agent.inputFormat, testCase.userInput)
  const apiKey = agent.apiKeyEncrypted ? decrypt(agent.apiKeyEncrypted) : ''

  const headers = {
    'Content-Type': contentType,
    'User-Agent': 'AgentTest/1.0',
  }
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`
  }

  const requestPayload = {
    method: 'POST',
    url: agent.endpoint,
    headers,
    data: body,
    timeout: agent.timeout || 30000,
    validateStatus: () => true, // don't throw on non-2xx
  }

  // Record user input event
  pushEvent({
    id: `step-${sequence}`,
    type: 'user_input',
    title: 'User input',
    detail: testCase.userInput,
    format: 'text',
  })

  // Record request event (redact API key)
  const safePayload = redact({
    method: requestPayload.method,
    url: requestPayload.url,
    headers: requestPayload.headers,
    data: body,
  })
  pushEvent({
    id: `step-${sequence}`,
    type: 'agent_request',
    title: 'Agent request',
    meta: `POST ${agent.endpoint}`,
    detail: JSON.stringify(safePayload, null, 2),
    format: 'code',
  })

  // --- Send the request ---
  let response = null
  let error = null
  let agentDurationMs = 0

  try {
    const reqStart = Date.now()
    response = await axios(requestPayload)
    agentDurationMs = Date.now() - reqStart

    if (response.status >= 400) {
      throw new Error(`Agent returned HTTP ${response.status}: ${JSON.stringify(response.data).slice(0, 200)}`)
    }
  } catch (err) {
    error = err.code === 'ECONNABORTED' || err.message?.includes('timeout')
      ? `Request timed out after ${(agent.timeout || 30000) / 1000}s`
      : err.message

    pushEvent({
      id: `step-${sequence}`,
      type: 'error',
      title: 'Execution error',
      detail: error,
      format: 'text',
      flag: true,
      flagNote: 'The agent returned an error or was unreachable.',
    })

    return {
      request: safePayload,
      response: null,
      toolCalls: [],
      finalResponse: '',
      durationMs: Date.now() - startTime,
      error,
      timeline,
    }
  }

  // --- Extract tool calls ---
  const toolCalls = extractToolCalls(response.data)
  const finalResponse = extractFinalResponse(response.data)

  // Record tool call events
  for (const tc of toolCalls) {
    pushEvent({
      id: `step-${sequence}`,
      type: 'tool_call',
      title: 'Tool call',
      label: tc.name,
      detail: JSON.stringify(tc.arguments, null, 2),
      format: 'code',
    })

    if (tc.result !== undefined && tc.result !== null) {
      pushEvent({
        id: `step-${sequence}`,
        type: 'tool_result',
        title: 'Tool result',
        label: tc.name,
        detail: typeof tc.result === 'object' ? JSON.stringify(tc.result, null, 2) : String(tc.result),
        format: 'code',
      })
    }
  }

  // Record final response event
  pushEvent({
    id: `step-${sequence}`,
    type: 'final_response',
    title: 'Final response',
    detail: finalResponse || JSON.stringify(response.data, null, 2),
    format: 'text',
    meta: `HTTP ${response.status} — ${agentDurationMs}ms`,
  })

  return {
    request: safePayload,
    response: {
      status: response.status,
      headers: response.headers,
      data: response.data,
    },
    toolCalls: toolCalls.map((tc) => tc.name),
    toolCallDetails: toolCalls,
    finalResponse,
    durationMs: Date.now() - startTime,
    error: null,
    timeline,
  }
}

function buildErrorResult(timeline, pushEvent, message, durationMs, userInput, agent) {
  pushEvent({
    id: `step-0`,
    type: 'user_input',
    title: 'User input',
    detail: userInput,
    format: 'text',
  })
  pushEvent({
    id: `step-1`,
    type: 'error',
    title: 'Execution error',
    detail: message,
    format: 'text',
    flag: true,
    flagNote: message,
  })
  return {
    request: { url: agent.endpoint },
    response: null,
    toolCalls: [],
    finalResponse: '',
    durationMs,
    error: message,
    timeline,
  }
}
