// In-memory "database". Resets on page reload.
// Delete this file when the Express + DB backend exists.
import { seedAgents, seedTestCases, seedRunPlan } from '../data/mockData.js'
import { buildMockRun } from './mockRunner.js'

export const db = {
  agents: structuredClone(seedAgents),
  testCases: structuredClone(seedTestCases),
  runs: [],
  nextId: { agent: 4, testCase: 9, run: 1001 },
}

const plan = [...seedRunPlan].sort((a, b) => b.minutesAgo - a.minutesAgo)
for (const item of plan) {
  const testCase = db.testCases.find((t) => t.id === item.testCaseId)
  const agent = db.agents.find((a) => a.id === testCase.agentId)
  db.runs.push(
    buildMockRun({
      number: db.nextId.run++,
      testCase,
      agent,
      startedAt: new Date(Date.now() - item.minutesAgo * 60_000).toISOString(),
      forceVerdict: item.verdict,
    }),
  )
}
