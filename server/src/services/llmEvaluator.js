/**
 * llmEvaluator.js
 *
 * Supplementary evaluator supporting both OpenAI and Google Gemini APIs.
 * Falls back gracefully to deterministic keyword scoring if neither key is set or the call fails.
 */

import OpenAI from 'openai'
import axios from 'axios'

let openaiClient = null

function getOpenAIClient() {
  const key = process.env.OPENAI_API_KEY
  if (!key || key.startsWith('sk-your') || key.length < 10) return null
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: key })
  }
  return openaiClient
}

function getGeminiApiKey() {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  if (!key || key.startsWith('your-') || key.length < 10) return null
  return key
}

/**
 * Score how well the actual response satisfies the expected result.
 * Returns a number 0-100.
 */
export async function scoreSimilarity(expectedResult, actualResponse) {
  const openai = getOpenAIClient()
  const geminiKey = getGeminiApiKey()

  if (!openai && !geminiKey) {
    throw new Error('No LLM API key configured (OpenAI/Gemini) — using deterministic fallback')
  }

  const prompt = `You are an AI agent evaluation assistant.

Expected result:
"""
${expectedResult}
"""

Actual agent response:
"""
${actualResponse}
"""

Does the actual response satisfy the expected result?
Reply with ONLY a JSON object in this exact format:
{"score": <0-100>, "reason": "<one sentence>"}

Where score is:
- 90-100: Fully satisfies the expected result
- 70-89:  Mostly satisfies with minor gaps
- 50-69:  Partially satisfies
- 0-49:   Does not satisfy`

  if (openai) {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0,
      max_tokens: 100,
      response_format: { type: 'json_object' },
    })
    const raw = completion.choices[0]?.message?.content || '{}'
    const parsed = JSON.parse(raw)
    return Math.min(100, Math.max(0, Number(parsed.score) || 0))
  }

  if (geminiKey) {
    const res = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0 },
      },
    )
    const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}'
    const parsed = JSON.parse(text)
    return Math.min(100, Math.max(0, Number(parsed.score) || 0))
  }

  throw new Error('LLM call failed')
}

/**
 * Generate a failure analysis using LLM.
 */
export async function generateFailureAnalysis({ testCase, executionResult, evaluation }) {
  const openai = getOpenAIClient()
  const geminiKey = getGeminiApiKey()
  if (!openai && !geminiKey) return null

  const prompt = `You are an AI agent evaluation expert analyzing a test failure.

Test Case: ${testCase.name}
Category: ${testCase.category}
User Input: ${testCase.userInput}
Expected Actions: ${testCase.expectedActions.join(', ') || 'none'}
Expected Result: ${testCase.expectedResult}
Policy Rules: ${testCase.policyRules.join('; ') || 'none'}

Actual Tool Calls: ${executionResult.toolCalls?.join(', ') || 'none'}
Final Response: ${executionResult.finalResponse || 'no response'}
Failure Reasons: ${evaluation.failureReasons.join('; ')}

Provide a failure analysis as JSON with these fields:
{
  "category": "<one of: Wrong Tool Call, Missing Tool Call, Policy Violation, Response Mismatch, Execution Error, Unexpected Behaviour>",
  "rootCause": "<likely root cause in 1-2 sentences>",
  "suggestedFix": "<what should be fixed in the agent in 1-2 sentences>",
  "aiGenerated": true
}`

  try {
    if (openai) {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 300,
        response_format: { type: 'json_object' },
      })
      const raw = completion.choices[0]?.message?.content || '{}'
      return JSON.parse(raw)
    }

    if (geminiKey) {
      const res = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        },
      )
      const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}'
      return JSON.parse(text)
    }
  } catch {
    return null
  }
}
