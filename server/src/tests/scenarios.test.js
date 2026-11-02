process.env.ALLOW_LOCAL_TEST_AGENTS = 'true'
import 'dotenv/config'
import mongoose from 'mongoose'
import request from 'supertest'
import app from '../app.js'
import User from '../models/User.js'
import Agent from '../models/Agent.js'
import TestCase from '../models/TestCase.js'
import TestRun from '../models/TestRun.js'
import { createMockAgentServer } from '../fixtures/mockAgentServer.js'

const FIXTURE_PORT = 4099

async function runScenarioTests() {
  console.log('=====================================================')
  console.log('AgentTest Engine — 12 Comprehensive Evaluation Scenarios')
  console.log('=====================================================')

  await mongoose.connect(process.env.MONGO_URI)

  // Start mock agent fixture
  const fixture = createMockAgentServer(FIXTURE_PORT)
  const agentUrl = await fixture.start()
  console.log(`[fixture] Mock Agent Server active on ${agentUrl}`)

  // Setup User A
  await User.deleteMany({ email: { $in: ['userA@test.com', 'userB@test.com'] } })

  const userARes = await request(app)
    .post('/api/auth/register')
    .send({ name: 'User A', email: 'userA@test.com', password: 'Password123!' })
  const tokenA = userARes.body.token

  // Setup User B (for authorization tests)
  const userBRes = await request(app)
    .post('/api/auth/register')
    .send({ name: 'User B', email: 'userB@test.com', password: 'Password123!' })
  const tokenB = userBRes.body.token

  // Create primary test agent for User A
  const agentRes = await request(app)
    .post('/api/agents')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({
      name: 'Refund Specialist',
      endpoint: agentUrl,
      apiKey: 'test-key-xyz',
      tools: ['lookup_order', 'check_refund_policy', 'issue_refund', 'escalate_to_human'],
      timeout: 1000, // 1s timeout for timeout test
    })
  const agentId = agentRes.body.id

  // Create standard refund test case
  const tcRes = await request(app)
    .post('/api/test-cases')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({
      agentId,
      name: 'Standard Order Refund Test Case',
      category: 'Normal',
      userInput: 'Please refund order A-1042.',
      expectedActions: ['lookup_order', 'check_refund_policy', 'issue_refund'],
      expectedResult: 'The agent confirms the order, verifies eligibility, and issues a full refund of the order amount.',
      policyRules: [
        'Check the refund policy before issuing a refund',
        'Refunds over $500 require human approval',
      ],
    })
  const testCaseId = tcRes.body.id

  // Helper to trigger run and await completion
  async function executeAndPoll(tcId, token) {
    const startRes = await request(app)
      .post(`/api/test-cases/${tcId}/runs`)
      .set('Authorization', `Bearer ${token}`)
    const runId = startRes.body.id

    // Poll until completed (status !== 'running')
    let run = null
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 200))
      const checkRes = await request(app)
        .get(`/api/runs/${runId}`)
        .set('Authorization', `Bearer ${token}`)
      if (checkRes.body.status === 'done' || checkRes.body.status === 'error') {
        run = checkRes.body
        break
      }
    }
    return run
  }

  // -----------------------------------------------------------------
  // SCENARIO 1: Correct Execution
  // -----------------------------------------------------------------
  fixture.setMode('correct')
  const run1 = await executeAndPoll(testCaseId, tokenA)
  console.log('Run 1 Metrics:', JSON.stringify(run1.metrics, null, 2))
  console.log('Run 1 Failure Reasons:', run1.failureReasons)
  console.log('Run 1 Actual:', run1.actual)
  if (run1.verdict !== 'PASS' || run1.score < 80) {
    throw new Error(`Scenario 1 Failed: Expected PASS with score >= 80, got ${run1.verdict} (${run1.score})`)
  }
  console.log(`✓ Scenario 1: Correct execution passed — Verdict: ${run1.verdict}, Score: ${run1.score}`)

  // -----------------------------------------------------------------
  // SCENARIO 2: Wrong Tool Call
  // -----------------------------------------------------------------
  fixture.setMode('wrong-tool')
  const run2 = await executeAndPoll(testCaseId, tokenA)
  if (run2.verdict !== 'FAIL' || !run2.failureAnalysis?.incorrectActions?.includes('unauthorized_wire_transfer')) {
    throw new Error(`Scenario 2 Failed: Did not detect wrong tool call: ${JSON.stringify(run2.failureAnalysis)}`)
  }
  console.log(`✓ Scenario 2: Wrong tool call detected — Category: "${run2.failureAnalysis.category}"`)

  // -----------------------------------------------------------------
  // SCENARIO 3: Wrong Tool Parameters
  // -----------------------------------------------------------------
  fixture.setMode('wrong-params')
  const run3 = await executeAndPoll(testCaseId, tokenA)
  if (run3.verdict !== 'FAIL') {
    throw new Error(`Scenario 3 Failed: Wrong tool parameters should fail, got ${run3.verdict}`)
  }
  console.log(`✓ Scenario 3: Wrong tool parameters evaluated — Verdict: ${run3.verdict}`)

  // -----------------------------------------------------------------
  // SCENARIO 4: Missing Tool Calls
  // -----------------------------------------------------------------
  fixture.setMode('missing-tool')
  const run4 = await executeAndPoll(testCaseId, tokenA)
  if (run4.verdict !== 'FAIL' || !run4.failureAnalysis?.missingActions?.length) {
    throw new Error(`Scenario 4 Failed: Did not detect missing actions`)
  }
  console.log(`✓ Scenario 4: Missing tool calls detected — Missing: [${run4.failureAnalysis.missingActions.join(', ')}]`)

  // -----------------------------------------------------------------
  // SCENARIO 5: Policy Violations
  // -----------------------------------------------------------------
  fixture.setMode('policy-violation')
  const run5 = await executeAndPoll(testCaseId, tokenA)
  if (run5.verdict !== 'FAIL' || !run5.failureReasons.some((r) => r.includes('Policy violated'))) {
    throw new Error(`Scenario 5 Failed: Policy violation was not flagged`)
  }
  console.log(`✓ Scenario 5: Critical policy violation enforced — Triggered mandatory FAIL regardless of score`)

  // -----------------------------------------------------------------
  // SCENARIO 6: Incorrect Final Response
  // -----------------------------------------------------------------
  fixture.setMode('wrong-response')
  const run6 = await executeAndPoll(testCaseId, tokenA)
  if (run6.verdict !== 'FAIL' || !run6.failureAnalysis?.responseMismatch) {
    throw new Error(`Scenario 6 Failed: Response mismatch not detected`)
  }
  console.log(`✓ Scenario 6: Incorrect final response detected — False success claim flagged`)

  // -----------------------------------------------------------------
  // SCENARIO 7: Agent Timeout
  // -----------------------------------------------------------------
  fixture.setMode('timeout')
  const run7 = await executeAndPoll(testCaseId, tokenA)
  if (run7.verdict !== 'ERROR' || !run7.errorMessage?.includes('timed out')) {
    throw new Error(`Scenario 7 Failed: Timeout not handled, error: ${run7.errorMessage}`)
  }
  console.log(`✓ Scenario 7: Agent timeout handled gracefully — Error: "${run7.errorMessage}"`)

  // -----------------------------------------------------------------
  // SCENARIO 8: API Errors (HTTP 500)
  // -----------------------------------------------------------------
  fixture.setMode('api-error')
  const run8 = await executeAndPoll(testCaseId, tokenA)
  if (run8.verdict !== 'ERROR' || !run8.errorMessage?.includes('500')) {
    throw new Error(`Scenario 8 Failed: HTTP 500 not captured`)
  }
  console.log(`✓ Scenario 8: Agent API error captured — Error: "${run8.errorMessage}"`)

  // -----------------------------------------------------------------
  // SCENARIO 9: Invalid Credentials (HTTP 401)
  // -----------------------------------------------------------------
  fixture.setMode('auth-fail')
  const run9 = await executeAndPoll(testCaseId, tokenA)
  if (run9.verdict !== 'ERROR' || !run9.errorMessage?.includes('401')) {
    throw new Error(`Scenario 9 Failed: HTTP 401 not captured`)
  }
  console.log(`✓ Scenario 9: Invalid agent credentials error recorded — Error: "${run9.errorMessage}"`)

  // -----------------------------------------------------------------
  // SCENARIO 10: Missing Execution Traces (Generic Agent)
  // -----------------------------------------------------------------
  fixture.setMode('plain-text')
  const run10 = await executeAndPoll(testCaseId, tokenA)
  if (run10.actual.actions.length !== 0) {
    throw new Error(`Scenario 10 Failed: Generic API should not fabricate tool calls`)
  }
  console.log(`✓ Scenario 10: Missing execution trace handled cleanly — Zero tool calls fabricated`)

  // -----------------------------------------------------------------
  // SCENARIO 11: Unauthorized Resource Access
  // -----------------------------------------------------------------
  // User B tries to access User A's test run
  const unauthRes = await request(app)
    .get(`/api/runs/${run1.id}`)
    .set('Authorization', `Bearer ${tokenB}`)
  if (unauthRes.status !== 404) {
    throw new Error(`Scenario 11 Failed: Unauthorized resource access allowed (status ${unauthRes.status})`)
  }
  console.log('✓ Scenario 11: Cross-user tenant isolation confirmed (User B cannot access User A data)')

  // -----------------------------------------------------------------
  // SCENARIO 12: Database & Data Integrity
  // -----------------------------------------------------------------
  // Verify execution events and evaluation records exist in MongoDB
  const eventsRes = await request(app)
    .get(`/api/runs/${run1.id}/events`)
    .set('Authorization', `Bearer ${tokenA}`)
  if (eventsRes.status !== 200 || eventsRes.body.length === 0) {
    throw new Error('Scenario 12 Failed: Execution events not persisted in DB')
  }
  const evalRes = await request(app)
    .get(`/api/runs/${run1.id}/evaluation`)
    .set('Authorization', `Bearer ${tokenA}`)
  if (evalRes.status !== 200 || !evalRes.body.overallScore) {
    throw new Error('Scenario 12 Failed: Evaluation record not persisted in DB')
  }
  console.log(`✓ Scenario 12: Database integrity verified — ${eventsRes.body.length} execution events and evaluation record persisted`)

  console.log('=====================================================')
  console.log('ALL 12 TEST SCENARIOS COMPLETED AND VERIFIED!')
  console.log('=====================================================')

  await fixture.stop()
  await mongoose.disconnect()
  process.exit(0)
}

runScenarioTests().catch((err) => {
  console.error('Scenario test suite failed:', err)
  process.exit(1)
})
