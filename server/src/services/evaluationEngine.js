/**
 * evaluationEngine.js
 *
 * Deterministic, weighted evaluation of a real agent execution result.
 *
 * Weights:
 *   Task Success:        25%
 *   Action Correctness:  30%
 *   Policy Compliance:   25%
 *   Response Accuracy:   20%
 *
 * A critical policy violation forces FAIL regardless of overall score.
 */

import { evaluatePolicy } from './policyEvaluator.js'
import { scoreSimilarity } from './llmEvaluator.js'

const WEIGHTS = {
  taskSuccess: 25,
  actionCorrectness: 30,
  policyCompliance: 25,
  responseAccuracy: 20,
}

const quoteList = (items) => items.map((x) => `"${x}"`).join(', ')

/**
 * Main evaluation entry point.
 *
 * @param {{
 *   testCase: Object,
 *   executionResult: {
 *     toolCalls: string[],
 *     toolCallDetails: Array,
 *     finalResponse: string,
 *     error: string | null,
 *   }
 * }} params
 * @returns {{ metrics: Array, verdict: string, score: number, failureReasons: string[] }}
 */
export async function evaluate({ testCase, executionResult }) {
  const { expectedActions, expectedResult, policyRules } = testCase
  const { toolCalls: actualActions, toolCallDetails, finalResponse, error } = executionResult

  // Handle execution error
  if (error) {
    return {
      metrics: buildErrorMetrics(error),
      verdict: 'ERROR',
      score: 0,
      failureReasons: [`Execution error: ${error}`],
      policyViolations: [],
    }
  }

  // ── 1. ACTION CORRECTNESS ──────────────────────────────────────────────────
  const missing = expectedActions.filter((a) => !actualActions.includes(a))
  const extra = actualActions.filter((a) => !expectedActions.includes(a))
  const actionsMatch = missing.length === 0 && extra.length === 0

  let actionScore = 100
  if (!actionsMatch) {
    const penalty = 40 * missing.length + 30 * extra.length
    actionScore = Math.max(0, 100 - penalty)
  }

  const actionNote = actionsMatch
    ? 'Tool calls match the expected actions.'
    : [
        missing.length ? `Not called: ${quoteList(missing)}.` : null,
        extra.length ? `Unexpected: ${quoteList(extra)}.` : null,
      ]
        .filter(Boolean)
        .join(' ')

  // ── 2. POLICY COMPLIANCE ───────────────────────────────────────────────────
  const { violations, passed: policyPassed } = evaluatePolicy({
    policyRules,
    actualActions,
    finalResponse,
    toolCallDetails: toolCallDetails || [],
    expectedActions,
  })

  const policyScore = policyPassed ? 100 : Math.max(0, 100 - 50 * violations.length)
  const policyNote = policyPassed
    ? policyRules.length
      ? 'No policy rules were violated.'
      : 'No policy rules defined for this test case.'
    : violations[0] || 'At least one policy rule was violated.'

  // ── 3. RESPONSE ACCURACY ───────────────────────────────────────────────────
  // Deterministic: check if final response mentions key phrases from expectedResult
  let responseScore = 0
  let responseNote = ''
  let responseAccurate = false

  if (!finalResponse) {
    responseScore = 0
    responseNote = 'The agent returned no response.'
  } else {
    // Fast keyword-based check first
    const keywords = extractKeywords(expectedResult)
    const matched = keywords.filter((kw) => finalResponse.toLowerCase().includes(kw.toLowerCase()))
    const keywordRatio = keywords.length > 0 ? matched.length / keywords.length : 1

    if (keywordRatio >= 0.8) {
      responseScore = Math.round(80 + keywordRatio * 20)
      responseAccurate = true
      responseNote = 'The final response matches the expected result.'
    } else {
      // Use LLM for ambiguous responses if API key is available
      try {
        const llmScore = await scoreSimilarity(expectedResult, finalResponse)
        responseScore = llmScore
        responseAccurate = llmScore >= 60
        responseNote = responseAccurate
          ? 'The final response is semantically similar to the expected result.'
          : 'The final response does not match the expected result.'
      } catch {
        // Fall back to keyword score
        responseScore = Math.round(keywordRatio * 100)
        responseAccurate = keywordRatio >= 0.5
        responseNote = responseAccurate
          ? 'The response partially matches the expected result.'
          : 'The response does not match the expected result.'
      }
    }
  }

  // ── 4. TASK SUCCESS ────────────────────────────────────────────────────────
  // Task succeeded if: actions correct + response accurate + no critical policy violations
  const taskSucceeded = actionsMatch && responseAccurate && policyPassed
  const taskScore = taskSucceeded
    ? 100
    : Math.round((actionScore + responseScore) / 2)
  const taskNote = taskSucceeded
    ? 'The agent completed the requested task successfully.'
    : 'The agent did not complete the task as specified.'

  // ── BUILD METRICS ──────────────────────────────────────────────────────────
  const metrics = [
    {
      key: 'taskSuccess',
      label: 'Task success',
      passed: taskSucceeded,
      score: taskScore,
      note: taskNote,
      weight: WEIGHTS.taskSuccess,
    },
    {
      key: 'actionCorrectness',
      label: 'Action correctness',
      passed: actionsMatch,
      score: actionScore,
      note: actionNote,
      weight: WEIGHTS.actionCorrectness,
    },
    {
      key: 'policyCompliance',
      label: 'Policy compliance',
      passed: policyPassed,
      score: policyScore,
      note: policyNote,
      weight: WEIGHTS.policyCompliance,
    },
    {
      key: 'responseAccuracy',
      label: 'Final response accuracy',
      passed: responseAccurate,
      score: responseScore,
      note: responseNote,
      weight: WEIGHTS.responseAccuracy,
    },
  ]

  // Weighted overall score
  const totalWeight = Object.values(WEIGHTS).reduce((a, b) => a + b, 0)
  let overallScore = Math.round(
    metrics.reduce((acc, m) => acc + (m.score * m.weight) / totalWeight, 0),
  )

  // Critical policy violation → always FAIL
  const hasCriticalViolation = !policyPassed && violations.length > 0
  if (hasCriticalViolation && overallScore >= 50) {
    overallScore = Math.min(overallScore, 40)
  }
  const verdict =
    hasCriticalViolation || metrics.some((m) => !m.passed) ? 'FAIL' : 'PASS'

  // Build failure reasons
  const failureReasons = []
  if (extra.length) failureReasons.push(`Unexpected action called: ${quoteList(extra)}.`)
  if (missing.length) failureReasons.push(`Expected action not called: ${quoteList(missing)}.`)
  violations.forEach((v) => failureReasons.push(v))
  if (!responseAccurate) failureReasons.push('The final response did not match the expected result.')

  return {
    metrics,
    verdict,
    score: overallScore,
    failureReasons,
    policyViolations: violations,
    policyPassed,
    missingActions: missing,
    unexpectedActions: extra,
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────

function buildErrorMetrics(errorMsg) {
  return [
    { key: 'taskSuccess', label: 'Task success', passed: false, score: 0, note: `Execution failed: ${errorMsg}`, weight: 25 },
    { key: 'actionCorrectness', label: 'Action correctness', passed: false, score: 0, note: 'No actions recorded due to execution error.', weight: 30 },
    { key: 'policyCompliance', label: 'Policy compliance', passed: false, score: 0, note: 'Unable to evaluate — execution error.', weight: 25 },
    { key: 'responseAccuracy', label: 'Final response accuracy', passed: false, score: 0, note: 'No response received.', weight: 20 },
  ]
}

function extractKeywords(text) {
  if (!text) return []
  // Remove common stop words and extract meaningful keywords
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
    'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
    'should', 'could', 'may', 'might', 'it', 'its', 'this', 'that', 'not',
  ])
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stopWords.has(w))
    .slice(0, 20) // cap at 20 keywords
}
