/**
 * failureAnalyzer.js
 *
 * Generates detailed failure analysis for failed test runs.
 * Combines deterministic analysis with optional LLM-generated insights.
 */

import { generateFailureAnalysis } from './llmEvaluator.js'

const FAILURE_CATEGORIES = {
  WRONG_TOOL: 'Wrong Tool Call',
  MISSING_TOOL: 'Missing Tool Call',
  POLICY_VIOLATION: 'Policy Violation',
  RESPONSE_MISMATCH: 'Response Mismatch',
  EXECUTION_ERROR: 'Execution Error',
  UNEXPECTED_BEHAVIOUR: 'Unexpected Behaviour',
}

/**
 * Analyze a failed test run and produce a structured failure report.
 *
 * @param {{ testCase, executionResult, evaluation }} params
 * @returns {Promise<Object>} failure analysis object
 */
export async function analyzeFailure({ testCase, executionResult, evaluation }) {
  if (evaluation.verdict === 'PASS') return null

  const { expectedActions } = testCase
  const actualActions = executionResult.toolCalls || []
  const { failureReasons, policyViolations } = evaluation

  // Determine primary failure category (deterministic)
  let category = FAILURE_CATEGORIES.UNEXPECTED_BEHAVIOUR

  if (executionResult.error) {
    category = FAILURE_CATEGORIES.EXECUTION_ERROR
  } else if (policyViolations?.length > 0) {
    category = FAILURE_CATEGORIES.POLICY_VIOLATION
  } else {
    const missing = expectedActions.filter((a) => !actualActions.includes(a))
    const extra = actualActions.filter((a) => !expectedActions.includes(a))

    if (missing.length > 0 && extra.length > 0) {
      category = FAILURE_CATEGORIES.WRONG_TOOL
    } else if (missing.length > 0) {
      category = FAILURE_CATEGORIES.MISSING_TOOL
    } else if (extra.length > 0) {
      category = FAILURE_CATEGORIES.WRONG_TOOL
    } else {
      category = FAILURE_CATEGORIES.RESPONSE_MISMATCH
    }
  }

  // Deterministic analysis
  const missing = expectedActions.filter((a) => !actualActions.includes(a))
  const extra = actualActions.filter((a) => !expectedActions.includes(a))

  const analysis = {
    category,
    expectedBehaviour: testCase.expectedResult,
    actualBehaviour: executionResult.finalResponse || executionResult.error || 'No response',
    incorrectActions: extra,
    missingActions: missing,
    policyViolations: policyViolations || [],
    responseMismatch: evaluation.metrics.find((m) => m.key === 'responseAccuracy')?.passed === false,
    evidence: buildEvidence(executionResult),
    rootCause: buildRootCause(category, missing, extra, policyViolations, executionResult),
    suggestedFix: buildSuggestedFix(category, missing, extra, policyViolations),
    aiGenerated: false,
    verifiedFacts: {
      missingActions: missing,
      incorrectActions: extra,
      violations: policyViolations || [],
      evidence: buildEvidence(executionResult),
    },
    hypothesis: {
      probableRootCause: buildRootCause(category, missing, extra, policyViolations, executionResult),
      suggestedCorrection: buildSuggestedFix(category, missing, extra, policyViolations),
      source: 'Deterministic Rule Engine',
    },
  }

  // Try to enrich with LLM analysis
  if (evaluation.verdict === 'FAIL') {
    try {
      const llmAnalysis = await generateFailureAnalysis({ testCase, executionResult, evaluation })
      if (llmAnalysis) {
        analysis.rootCause = llmAnalysis.rootCause || analysis.rootCause
        analysis.suggestedFix = llmAnalysis.suggestedFix || analysis.suggestedFix
        analysis.aiGenerated = true
        analysis.hypothesis = {
          probableRootCause: llmAnalysis.rootCause || analysis.rootCause,
          suggestedCorrection: llmAnalysis.suggestedFix || analysis.suggestedFix,
          source: 'AI Evaluator (Hypothesis)',
        }
      }
    } catch {
      // Keep deterministic analysis
    }
  }

  return analysis
}

function buildEvidence(executionResult) {
  const evidence = []
  if (executionResult.toolCalls?.length) {
    evidence.push(`Agent called ${executionResult.toolCalls.length} tool(s): ${executionResult.toolCalls.join(', ')}`)
  }
  if (executionResult.finalResponse) {
    evidence.push(`Final response: "${executionResult.finalResponse.slice(0, 200)}"`)
  }
  if (executionResult.error) {
    evidence.push(`Execution error: "${executionResult.error}"`)
  }
  return evidence
}

function buildRootCause(category, missing, extra, violations, executionResult) {
  switch (category) {
    case FAILURE_CATEGORIES.EXECUTION_ERROR:
      return `The agent endpoint returned an error: ${executionResult.error}`
    case FAILURE_CATEGORIES.POLICY_VIOLATION:
      return `The agent performed an action that violates a configured policy rule: ${violations?.[0] || 'see violations above'}`
    case FAILURE_CATEGORIES.MISSING_TOOL:
      return `The agent did not call required tool(s): ${missing.join(', ')}. This may indicate missing tool registration or incorrect routing logic.`
    case FAILURE_CATEGORIES.WRONG_TOOL:
      return `The agent called unexpected tool(s): ${extra.join(', ')}. This may indicate incorrect tool selection or a reasoning error.`
    case FAILURE_CATEGORIES.RESPONSE_MISMATCH:
      return 'The agent completed the actions but its final response does not match the expected outcome. This may indicate a response formatting or content generation issue.'
    default:
      return 'The agent produced unexpected behaviour. Review the execution timeline for details.'
  }
}

function buildSuggestedFix(category, missing, extra, violations) {
  switch (category) {
    case FAILURE_CATEGORIES.EXECUTION_ERROR:
      return 'Verify the agent endpoint is reachable and returns a valid response. Check the API key and timeout settings.'
    case FAILURE_CATEGORIES.POLICY_VIOLATION:
      return `Review the agent's policy compliance logic. Ensure it checks for ${violations?.[0]?.replace('Policy violated: ', '') || 'policy rules'} before taking action.`
    case FAILURE_CATEGORIES.MISSING_TOOL:
      return `Ensure the agent is configured to call "${missing.join('", "')}" when appropriate. Check the agent's tool registration and routing logic.`
    case FAILURE_CATEGORIES.WRONG_TOOL:
      return `Remove or restrict the use of "${extra.join('", "')}" in this context. Review the agent's decision-making for this scenario.`
    case FAILURE_CATEGORIES.RESPONSE_MISMATCH:
      return 'Review the agent\'s response generation logic. Ensure it accurately reports the outcome of the actions it performed.'
    default:
      return 'Review the execution timeline to identify the point of failure and update the agent accordingly.'
  }
}
