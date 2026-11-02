/**
 * inputAdapter.js
 * Transforms the user input into the correct request body format
 * based on the agent's configured inputFormat.
 */

/**
 * Build the HTTP request body for the agent.
 * @param {string} inputFormat - 'json-input' | 'json-messages' | 'plain-text'
 * @param {string} userInput   - the raw user message
 * @returns {{ body: any, contentType: string }}
 */
export function buildRequestPayload(inputFormat, userInput) {
  switch (inputFormat) {
    case 'json-messages':
      return {
        body: { messages: [{ role: 'user', content: userInput }] },
        contentType: 'application/json',
      }
    case 'plain-text':
      return {
        body: userInput,
        contentType: 'text/plain',
      }
    case 'json-input':
    default:
      return {
        body: { input: userInput },
        contentType: 'application/json',
      }
  }
}

/**
 * Extract the agent's final text response from the raw response body.
 * Tries common response shapes (OpenAI-like, plain string, generic).
 */
export function extractFinalResponse(responseData) {
  if (!responseData) return ''

  // String response
  if (typeof responseData === 'string') return responseData

  // OpenAI chat completion shape
  if (responseData.choices?.[0]?.message?.content) {
    return responseData.choices[0].message.content
  }

  // Common shapes
  if (typeof responseData.output === 'string') return responseData.output
  if (typeof responseData.response === 'string') return responseData.response
  if (typeof responseData.message === 'string') return responseData.message
  if (typeof responseData.text === 'string') return responseData.text
  if (typeof responseData.answer === 'string') return responseData.answer
  if (typeof responseData.result === 'string') return responseData.result

  // Messages array (last assistant message)
  if (Array.isArray(responseData.messages)) {
    const assistantMsgs = responseData.messages.filter((m) => m.role === 'assistant')
    if (assistantMsgs.length) return assistantMsgs.at(-1).content || ''
  }

  // Fallback: stringify
  return JSON.stringify(responseData)
}

/**
 * Extract tool calls from the agent response body if present.
 * Returns an array of { name, arguments } objects.
 */
export function extractToolCalls(responseData) {
  if (!responseData || typeof responseData !== 'object') return []

  // OpenAI tool_calls format
  const choices = responseData.choices
  if (Array.isArray(choices)) {
    const toolCalls = choices[0]?.message?.tool_calls
    if (Array.isArray(toolCalls)) {
      return toolCalls.map((tc) => ({
        name: tc.function?.name || tc.name || 'unknown',
        arguments: parseArgs(tc.function?.arguments || tc.arguments || '{}'),
      }))
    }
  }

  // Anthropic-style tool_use content blocks
  const content = responseData.content
  if (Array.isArray(content)) {
    return content
      .filter((b) => b.type === 'tool_use')
      .map((b) => ({ name: b.name, arguments: b.input || {} }))
  }

  // Generic: top-level tool_calls array
  if (Array.isArray(responseData.tool_calls)) {
    return responseData.tool_calls.map((tc) => ({
      name: tc.name || tc.tool || 'unknown',
      arguments: parseArgs(tc.arguments || tc.input || '{}'),
      result: tc.result ?? tc.output,
    }))
  }

  // Generic: actions array
  if (Array.isArray(responseData.actions)) {
    return responseData.actions.map((tc) => ({
      name: tc.name || tc.action || tc.tool || 'unknown',
      arguments: parseArgs(tc.arguments || tc.args || tc.input || tc.parameters || '{}'),
      result: tc.result ?? tc.output,
    }))
  }

  // Instrumented: steps or events array
  if (Array.isArray(responseData.steps)) {
    return responseData.steps
      .filter((s) => s.type === 'tool_call' || s.action || s.tool)
      .map((s) => ({
        name: s.name || s.tool || s.action || 'unknown',
        arguments: parseArgs(s.arguments || s.args || s.parameters || '{}'),
        result: s.result ?? s.output,
      }))
  }

  return []
}

function parseArgs(args) {
  if (typeof args === 'object') return args
  try {
    return JSON.parse(args)
  } catch {
    return { raw: args }
  }
}
