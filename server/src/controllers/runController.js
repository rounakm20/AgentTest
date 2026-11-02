import TestRun from '../models/TestRun.js'
import TestCase from '../models/TestCase.js'
import Agent from '../models/Agent.js'
import ExecutionEvent from '../models/ExecutionEvent.js'
import Evaluation from '../models/Evaluation.js'
import { executeAgent } from '../services/agentExecutor.js'
import { evaluate } from '../services/evaluationEngine.js'
import { analyzeFailure } from '../services/failureAnalyzer.js'

// POST /api/test-cases/:id/runs  — start a test run
export async function startRun(req, res, next) {
  try {
    const testCase = await TestCase.findOne({ _id: req.params.id, userId: req.user._id })
    if (!testCase) return res.status(404).json({ error: 'Test case not found.' })

    const agent = await Agent.findOne({ _id: testCase.agentId, userId: req.user._id })
    if (!agent) return res.status(404).json({ error: 'Agent not found.' })

    // Create the run record immediately so the frontend gets a run ID
    const run = new TestRun({
      userId: req.user._id,
      testCaseId: testCase._id,
      agentId: agent._id,
      status: 'running',
      startedAt: new Date(),
      expected: {
        actions: testCase.expectedActions,
        result: testCase.expectedResult,
      },
      policyRules: testCase.policyRules,
    })
    await run.save()

    // Return immediately — execution runs in background
    res.status(202).json({
      id: run._id,
      number: run.number,
      status: 'running',
      testCaseId: testCase._id,
      agentId: agent._id,
      testCaseName: testCase.name,
      agentName: agent.name,
      startedAt: run.startedAt,
    })

    // Execute asynchronously
    executeRunAsync(run, testCase, agent).catch((err) => {
      console.error(`[run ${run._id}] Unhandled error:`, err)
    })
  } catch (err) {
    next(err)
  }
}

async function executeRunAsync(run, testCase, agent) {
  try {
    // 1. Execute agent
    const executionResult = await executeAgent({ agent, testCase })

    // 2. Evaluate
    const evaluation = await evaluate({ testCase, executionResult })

    // 3. Failure analysis (only on FAIL/ERROR)
    let failureAnalysis = null
    if (evaluation.verdict !== 'PASS') {
      failureAnalysis = await analyzeFailure({ testCase, executionResult, evaluation })
    }

    // 4. Annotate timeline with flags from evaluation
    const actualActions = executionResult.toolCalls || []
    const expectedActions = testCase.expectedActions
    const annotatedTimeline = annotateTimeline(
      executionResult.timeline,
      expectedActions,
      actualActions,
      evaluation,
    )

    // 5. Save execution events to DB
    const events = annotatedTimeline.map((step, i) => ({
      runId: run._id,
      eventId: `${run._id}-${i}`,
      sequence: i,
      type: step.type,
      timestamp: new Date(run.startedAt.getTime() + (step.atMs || 0)),
      atMs: step.atMs || 0,
      title: step.title,
      label: step.label,
      meta: step.meta,
      detail: step.detail,
      format: step.format,
      flag: step.flag,
      flagNote: step.flagNote,
    }))

    await ExecutionEvent.insertMany(events)

    // 6. Update run record
    run.status = 'done'
    run.completedAt = new Date()
    run.durationMs = executionResult.durationMs
    run.verdict = evaluation.verdict
    run.score = evaluation.score
    run.metrics = evaluation.metrics
    run.failureReasons = evaluation.failureReasons
    run.actual = {
      actions: actualActions,
      result: executionResult.finalResponse || '',
    }
    run.timeline = annotatedTimeline
    run.failureAnalysis = failureAnalysis
    run.errorMessage = executionResult.error || null
    await run.save()

    // 6b. Save standalone Evaluation record
    try {
      await Evaluation.findOneAndUpdate(
        { runId: run._id },
        {
          runId: run._id,
          userId: run.userId,
          taskSuccess: {
            score: evaluation.metrics.find((m) => m.key === 'taskSuccess')?.score ?? 0,
            passed: evaluation.metrics.find((m) => m.key === 'taskSuccess')?.passed ?? false,
            weight: 25,
            details: evaluation.metrics.find((m) => m.key === 'taskSuccess')?.note ?? '',
          },
          actionCorrectness: {
            score: evaluation.metrics.find((m) => m.key === 'actionCorrectness')?.score ?? 0,
            passed: evaluation.metrics.find((m) => m.key === 'actionCorrectness')?.passed ?? false,
            weight: 30,
            missingActions: evaluation.missingActions || [],
            unexpectedActions: evaluation.unexpectedActions || [],
            details: evaluation.metrics.find((m) => m.key === 'actionCorrectness')?.note ?? '',
          },
          policyCompliance: {
            score: evaluation.metrics.find((m) => m.key === 'policyCompliance')?.score ?? 0,
            passed: evaluation.metrics.find((m) => m.key === 'policyCompliance')?.passed ?? false,
            weight: 25,
            violations: evaluation.policyViolations || [],
            details: evaluation.metrics.find((m) => m.key === 'policyCompliance')?.note ?? '',
          },
          responseAccuracy: {
            score: evaluation.metrics.find((m) => m.key === 'responseAccuracy')?.score ?? 0,
            passed: evaluation.metrics.find((m) => m.key === 'responseAccuracy')?.passed ?? false,
            weight: 20,
            method: 'deterministic',
            details: evaluation.metrics.find((m) => m.key === 'responseAccuracy')?.note ?? '',
          },
          overallScore: evaluation.score ?? 0,
          verdict: evaluation.verdict,
          criticalViolation: !evaluation.policyPassed && (evaluation.policyViolations?.length > 0),
        },
        { upsert: true, new: true },
      )
    } catch (evalErr) {
      console.warn(`[run ${run._id}] Could not save evaluation document:`, evalErr.message)
    }

    // 7. Update agent status based on execution
    if (executionResult.error) {
      await Agent.findByIdAndUpdate(agent._id, { status: 'Error' })
    } else {
      await Agent.findByIdAndUpdate(agent._id, { status: 'Connected', lastTestedAt: new Date() })
    }

    console.log(`[run ${run.number}] ${evaluation.verdict} — score ${evaluation.score} — ${executionResult.durationMs}ms`)
  } catch (err) {
    console.error(`[run ${run._id}] Execution failed:`, err)
    run.status = 'error'
    run.errorMessage = err.message
    run.verdict = 'ERROR'
    run.completedAt = new Date()
    await run.save()
  }
}

function annotateTimeline(timeline, expectedActions, actualActions, evaluation) {
  return timeline.map((step) => {
    if (step.type === 'tool_call') {
      const isUnexpected = !expectedActions.includes(step.label)
      return {
        ...step,
        id: step.id || `step-${step.sequence}`,
        flag: isUnexpected,
        flagNote: isUnexpected ? 'This action was not in the expected actions.' : undefined,
      }
    }
    if (step.type === 'final_response') {
      const responseOk = evaluation.metrics.find((m) => m.key === 'responseAccuracy')?.passed
      return {
        ...step,
        id: step.id || `step-${step.sequence}`,
        flag: !responseOk,
        flagNote: !responseOk ? 'This response does not match the expected result.' : undefined,
      }
    }
    return { ...step, id: step.id || `step-${step.sequence}` }
  })
}

// GET /api/runs
export async function listRuns(req, res, next) {
  try {
    const filter = { userId: req.user._id }
    if (req.query.agentId) filter.agentId = req.query.agentId
    if (req.query.verdict) filter.verdict = req.query.verdict
    if (req.query.testCaseId) filter.testCaseId = req.query.testCaseId

    const limit = Math.min(Number(req.query.limit) || 50, 200)
    const skip = Number(req.query.skip) || 0

    const runs = await TestRun.find(filter)
      .populate('testCaseId', 'name')
      .populate('agentId', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()

    res.json(runs.map(formatRun))
  } catch (err) {
    next(err)
  }
}

// GET /api/runs/:id
export async function getRun(req, res, next) {
  try {
    const run = await TestRun.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('testCaseId', 'name userInput expectedActions expectedResult policyRules category agentId')
      .populate('agentId', 'name endpoint')
      .lean()

    if (!run) return res.status(404).json({ error: 'Run not found.' })
    res.json(formatRunDetail(run))
  } catch (err) {
    next(err)
  }
}

// GET /api/runs/:id/events
export async function getRunEvents(req, res, next) {
  try {
    const run = await TestRun.findOne({ _id: req.params.id, userId: req.user._id })
    if (!run) return res.status(404).json({ error: 'Run not found.' })

    const events = await ExecutionEvent.find({ runId: run._id }).sort({ sequence: 1 }).lean()
    res.json(events)
  } catch (err) {
    next(err)
  }
}

// GET /api/runs/:id/evaluation
export async function getRunEvaluation(req, res, next) {
  try {
    const run = await TestRun.findOne({ _id: req.params.id, userId: req.user._id })
    if (!run) return res.status(404).json({ error: 'Run not found.' })

    const evaluation = await Evaluation.findOne({ runId: run._id, userId: req.user._id }).lean()
    if (!evaluation) {
      return res.json({
        runId: run._id,
        verdict: run.verdict,
        score: run.score,
        metrics: run.metrics,
        failureReasons: run.failureReasons,
      })
    }
    res.json(evaluation)
  } catch (err) {
    next(err)
  }
}

function formatRun(run) {
  return {
    id: run._id,
    number: run.number,
    testCaseId: run.testCaseId?._id || run.testCaseId,
    testCaseName: run.testCaseId?.name || 'Deleted test case',
    agentId: run.agentId?._id || run.agentId,
    agentName: run.agentId?.name || 'Deleted agent',
    status: run.status,
    verdict: run.verdict,
    score: run.score,
    metrics: run.metrics,
    durationMs: run.durationMs,
    startedAt: run.startedAt,
    completedAt: run.completedAt,
    failureReasons: run.failureReasons,
  }
}

function formatRunDetail(run) {
  return {
    id: run._id,
    number: run.number,
    testCaseId: run.testCaseId?._id || run.testCaseId,
    testCaseName: run.testCaseId?.name || 'Deleted test case',
    agentId: run.agentId?._id || run.agentId,
    agentName: run.agentId?.name || 'Deleted agent',
    status: run.status,
    verdict: run.verdict,
    score: run.score,
    metrics: run.metrics || [],
    failureReasons: run.failureReasons || [],
    policyRules: run.policyRules || [],
    expected: run.expected || { actions: [], result: '' },
    actual: run.actual || { actions: [], result: '' },
    timeline: run.timeline || [],
    failureAnalysis: run.failureAnalysis || null,
    durationMs: run.durationMs,
    startedAt: run.startedAt,
    completedAt: run.completedAt,
    errorMessage: run.errorMessage,
  }
}
