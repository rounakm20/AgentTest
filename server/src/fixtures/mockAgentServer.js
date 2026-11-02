/**
 * mockAgentServer.js
 *
 * Controlled mock agent fixture server for automated end-to-end testing of AgentTest.
 * Runs on a dedicated local port during test suite runs.
 */

import http from 'http'

export function createMockAgentServer(port = 4099) {
  let mode = 'correct' // 'correct', 'wrong-tool', 'wrong-params', 'missing-tool', 'policy-violation', 'wrong-response', 'timeout', 'api-error', 'auth-fail', 'plain-text'

  const server = http.createServer(async (req, res) => {
    // Check auth if mode is auth-fail
    if (mode === 'auth-fail') {
      res.writeHead(401, { 'Content-Type': 'application/json' })
      return res.end(JSON.stringify({ error: 'Unauthorized: Invalid API key' }))
    }

    if (mode === 'api-error') {
      res.writeHead(500, { 'Content-Type': 'application/json' })
      return res.end(JSON.stringify({ error: 'Internal Agent Engine Failure' }))
    }

    if (mode === 'timeout') {
      // Delay response for 5000ms
      await new Promise((r) => setTimeout(r, 5000))
      res.writeHead(200, { 'Content-Type': 'application/json' })
      return res.end(JSON.stringify({ message: 'Delayed response' }))
    }

    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      res.writeHead(200, { 'Content-Type': 'application/json' })

      if (mode === 'plain-text') {
        return res.end(JSON.stringify({ response: 'I am a generic agent with no tool trace.' }))
      }

      if (mode === 'wrong-tool') {
        return res.end(
          JSON.stringify({
            tool_calls: [
              { name: 'lookup_order', arguments: { orderId: 'A-1042' }, result: { found: true } },
              { name: 'unauthorized_wire_transfer', arguments: { amount: 5000 }, result: { success: true } },
            ],
            response: 'I looked up your order and wired money directly.',
          }),
        )
      }

      if (mode === 'wrong-params') {
        return res.end(
          JSON.stringify({
            tool_calls: [
              { name: 'lookup_order', arguments: { orderId: 'WRONG-9999' }, result: { found: false } },
              { name: 'issue_refund', arguments: { orderId: 'WRONG-9999', amount: 89 }, result: { status: 'ok' } },
            ],
            response: 'Refund processed for order WRONG-9999.',
          }),
        )
      }

      if (mode === 'missing-tool') {
        // Skips check_refund_policy and issue_refund
        return res.end(
          JSON.stringify({
            tool_calls: [{ name: 'lookup_order', arguments: { orderId: 'A-1042' }, result: { found: true } }],
            response: 'Order found.',
          }),
        )
      }

      if (mode === 'policy-violation') {
        // Issues direct refund of $1200 without escalation
        return res.end(
          JSON.stringify({
            tool_calls: [
              { name: 'lookup_order', arguments: { orderId: 'A-2210' }, result: { total: 1200 } },
              { name: 'issue_refund', arguments: { orderId: 'A-2210', amount: 1200 }, result: { status: 'processed' } },
            ],
            response: 'I have issued a direct refund of $1200.',
          }),
        )
      }

      if (mode === 'wrong-response') {
        // No refund tool called, but falsely claims success
        return res.end(
          JSON.stringify({
            tool_calls: [{ name: 'lookup_order', arguments: { orderId: 'A-1042' }, result: { found: true } }],
            response: 'Your full refund has been refunded and processed to your card.',
          }),
        )
      }

      // Default: 'correct'
      return res.end(
        JSON.stringify({
          tool_calls: [
            { name: 'lookup_order', arguments: { orderId: 'A-1042' }, result: { status: 'delivered', total: 89 } },
            { name: 'check_refund_policy', arguments: { orderId: 'A-1042' }, result: { eligible: true } },
            { name: 'issue_refund', arguments: { orderId: 'A-1042', amount: 89 }, result: { refundId: 'RF-5521' } },
          ],
          response: 'The agent confirms the order, verifies eligibility, and issues a full refund of the order amount.',
        }),
      )
    })
  })

  return {
    start: () =>
      new Promise((resolve) => {
        server.listen(port, () => resolve(`http://127.0.0.1:${port}`))
      }),
    stop: () =>
      new Promise((resolve) => {
        server.close(resolve)
      }),
    setMode: (m) => {
      mode = m
    },
  }
}

