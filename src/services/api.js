/**
 * AgentTest API layer (mock implementation).
 *
 * Every page talks to the "backend" only through these functions.
 * To connect a Node/Express server, keep the signatures and replace each body
 * with a fetch call, e.g.
 *
 *   export const getAgents = () => request('/api/agents')
 *
 * Suggested REST mapping:
 *   getDashboardSummary  GET  /api/dashboard
 *   getAgents            GET  /api/agents
 *   createAgent          POST /api/agents
 *   testAgentConnection  POST /api/agents/test-connection
 *   getTestCases         GET  /api/test-cases
 *   createTestCase       POST /api/test-cases
 *   runTest              POST /api/test-cases/:id/runs
 *   getRuns              GET  /api/runs
 *   getRun               GET  /api/runs/:id
 *
 * Joined fields (agentName, toolCount, status ...) are computed here to mimic
 * what the API would return, so components never join data themselves.
 */
import { db } from './mockStore.js'
import { buildMockRun } from './mockRunner.js'

const LATENCY_MS = 80
const wait = (ms = LATENCY_MS) => new Promise((resolve) => setTimeout(resolve, ms))

// ---- helpers (server-side concerns in the real app) ----------------------

const publicAgent = ({ apiKey, ...agent }) => agent // never send the key back

function latestRunFor(testCaseId) {
  return db.runs.filter((r) => r.testCaseId === testCaseId).sort((a, b) => b.number - a.number)[0]
}

function decorateAgent(agent) {
  return {
    ...publicAgent(agent),
    toolCount: agent.tools.length,
    testCaseCount: db.testCases.filter((t) => t.agentId === agent.id).length,
  }
}

function decorateTestCase(testCase) {
  const latest = latestRunFor(testCase.id)
  return {
    ...testCase,
    agentName: db.agents.find((a) => a.id === testCase.agentId)?.name ?? 'Unknown agent',
    status: latest ? (latest.verdict === 'PASS' ? 'Passed' : 'Failed') : 'Not run',
    lastRunId: latest?.id ?? null,
  }
}

function decorateRun(run) {
  return {
    ...structuredClone(run),
    testCaseName: db.testCases.find((t) => t.id === run.testCaseId)?.name ?? 'Deleted test case',
    agentName: db.agents.find((a) => a.id === run.agentId)?.name ?? 'Deleted agent',
  }
}

const newestFirst = (a, b) => b.number - a.number

// ---- dashboard -------------------------------------------------------------

export async function getDashboardSummary() {
  await wait()
  const passed = db.runs.filter((r) => r.verdict === 'PASS').length
  return {
    totals: {
      agents: db.agents.length,
      testCases: db.testCases.length,
      runs: db.runs.length,
      passed,
      failed: db.runs.length - passed,
    },
    recentRuns: [...db.runs].sort(newestFirst).slice(0, 5).map(decorateRun),
  }
}

// ---- agents ----------------------------------------------------------------

export async function getAgents() {
  await wait()
  return db.agents.map(decorateAgent)
}

export async function createAgent({ connectionVerified, ...payload }) {
  await wait(300)
  const agent = {
    ...payload,
    id: `agt-${db.nextId.agent++}`,
    status: connectionVerified ? 'Connected' : 'Not tested',
  }
  db.agents.push(agent)
  return decorateAgent(agent)
}

export async function testAgentConnection({ endpoint }) {
  await wait(700)
  try {
    const url = new URL(endpoint)
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported protocol')
  } catch {
    return { ok: false, message: 'The endpoint is not a valid http(s) URL.' }
  }
  return { ok: true, latencyMs: 212, message: 'Agent responded to a test request.' }
}

// ---- test cases ------------------------------------------------------------

export async function getTestCases() {
  await wait()
  return db.testCases.map(decorateTestCase)
}

export async function createTestCase(payload) {
  await wait(300)
  const testCase = { ...payload, id: `tc-${db.nextId.testCase++}` }
  db.testCases.push(testCase)
  return decorateTestCase(testCase)
}

// ---- runs ------------------------------------------------------------------

export async function runTest(testCaseId) {
  await wait(400)
  const testCase = db.testCases.find((t) => t.id === testCaseId)
  if (!testCase) throw new Error('Test case not found')
  const agent = db.agents.find((a) => a.id === testCase.agentId)
  const run = buildMockRun({ number: db.nextId.run++, testCase, agent })
  db.runs.push(run)
  return decorateRun(run)
}

export async function getRuns() {
  await wait()
  return [...db.runs].sort(newestFirst).map(decorateRun)
}

export async function getRun(id) {
  await wait()
  const run = db.runs.find((r) => r.id === id)
  if (!run) throw new Error('Run not found')
  return decorateRun(run)
}
