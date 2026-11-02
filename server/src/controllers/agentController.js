import axios from 'axios'
import Agent from '../models/Agent.js'
import TestCase from '../models/TestCase.js'
import { encrypt, decrypt } from '../utils/crypto.js'
import { assertSafeUrl } from '../utils/ssrfGuard.js'

// GET /api/agents
export async function listAgents(req, res, next) {
  try {
    const agents = await Agent.find({ userId: req.user._id })
      .populate('testCaseCount')
      .sort({ createdAt: -1 })
      .lean({ virtuals: true })

    res.json(agents.map(formatAgent))
  } catch (err) {
    next(err)
  }
}

// POST /api/agents
export async function createAgent(req, res, next) {
  try {
    const { name, description, endpoint, apiKey, inputFormat, tools, expectedBehaviour, integrationMode, timeout } = req.body

    if (!name?.trim()) return res.status(400).json({ error: 'Agent name is required.' })
    if (!endpoint?.trim()) return res.status(400).json({ error: 'Endpoint is required.' })

    try {
      assertSafeUrl(endpoint.trim())
    } catch (err) {
      return res.status(400).json({ error: `Invalid endpoint: ${err.message}` })
    }

    const agent = new Agent({
      userId: req.user._id,
      name: name.trim(),
      description: description?.trim() || '',
      endpoint: endpoint.trim(),
      apiKeyEncrypted: apiKey ? encrypt(apiKey) : '',
      inputFormat: inputFormat || 'json-input',
      tools: Array.isArray(tools) ? tools : [],
      expectedBehaviour: expectedBehaviour?.trim() || '',
      integrationMode: integrationMode || 'generic-api',
      timeout: timeout || 30000,
      status: 'Not tested',
    })
    await agent.save()

    const testCaseCount = await TestCase.countDocuments({ agentId: agent._id })
    res.status(201).json(formatAgent({ ...agent.toObject(), testCaseCount }))
  } catch (err) {
    next(err)
  }
}

// GET /api/agents/:id
export async function getAgent(req, res, next) {
  try {
    const agent = await Agent.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('testCaseCount')
      .lean({ virtuals: true })
    if (!agent) return res.status(404).json({ error: 'Agent not found.' })
    res.json(formatAgent(agent))
  } catch (err) {
    next(err)
  }
}

// PUT /api/agents/:id
export async function updateAgent(req, res, next) {
  try {
    const agent = await Agent.findOne({ _id: req.params.id, userId: req.user._id })
    if (!agent) return res.status(404).json({ error: 'Agent not found.' })

    const { name, description, endpoint, apiKey, inputFormat, tools, expectedBehaviour, integrationMode, timeout } = req.body

    if (endpoint && endpoint.trim() !== agent.endpoint) {
      try { assertSafeUrl(endpoint.trim()) } catch (err) {
        return res.status(400).json({ error: `Invalid endpoint: ${err.message}` })
      }
    }

    if (name !== undefined) agent.name = name.trim()
    if (description !== undefined) agent.description = description.trim()
    if (endpoint !== undefined) { agent.endpoint = endpoint.trim(); agent.status = 'Not tested' }
    if (apiKey !== undefined) agent.apiKeyEncrypted = apiKey ? encrypt(apiKey) : ''
    if (inputFormat !== undefined) agent.inputFormat = inputFormat
    if (tools !== undefined) agent.tools = Array.isArray(tools) ? tools : []
    if (expectedBehaviour !== undefined) agent.expectedBehaviour = expectedBehaviour.trim()
    if (integrationMode !== undefined) agent.integrationMode = integrationMode
    if (timeout !== undefined) agent.timeout = timeout

    await agent.save()
    const testCaseCount = await TestCase.countDocuments({ agentId: agent._id })
    res.json(formatAgent({ ...agent.toObject(), testCaseCount }))
  } catch (err) {
    next(err)
  }
}

// DELETE /api/agents/:id
export async function deleteAgent(req, res, next) {
  try {
    const agent = await Agent.findOneAndDelete({ _id: req.params.id, userId: req.user._id })
    if (!agent) return res.status(404).json({ error: 'Agent not found.' })
    res.json({ message: 'Agent deleted.' })
  } catch (err) {
    next(err)
  }
}

// POST /api/agents/:id/test-connection
export async function testConnection(req, res, next) {
  try {
    const agent = await Agent.findOne({ _id: req.params.id, userId: req.user._id })
    if (!agent) return res.status(404).json({ error: 'Agent not found.' })

    const endpoint = agent.endpoint
    try { assertSafeUrl(endpoint) } catch (err) {
      return res.json({ ok: false, message: `SSRF guard: ${err.message}` })
    }

    const apiKey = agent.apiKeyEncrypted ? decrypt(agent.apiKeyEncrypted) : ''
    const headers = { 'User-Agent': 'AgentTest/1.0' }
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`

    const start = Date.now()
    try {
      await axios({ method: 'GET', url: endpoint, headers, timeout: 8000, validateStatus: () => true })
      const latencyMs = Date.now() - start
      agent.status = 'Connected'
      agent.lastTestedAt = new Date()
      await agent.save()
      res.json({ ok: true, latencyMs, message: `Agent responded in ${latencyMs}ms.` })
    } catch (err) {
      agent.status = 'Unreachable'
      agent.lastTestedAt = new Date()
      await agent.save()
      res.json({ ok: false, message: err.code === 'ECONNABORTED' ? 'Connection timed out.' : `Could not reach agent: ${err.message}` })
    }
  } catch (err) {
    next(err)
  }
}

function formatAgent(agent) {
  return {
    id: agent._id || agent.id,
    name: agent.name,
    description: agent.description,
    endpoint: agent.endpoint,
    inputFormat: agent.inputFormat,
    tools: agent.tools,
    expectedBehaviour: agent.expectedBehaviour,
    integrationMode: agent.integrationMode,
    status: agent.status,
    timeout: agent.timeout,
    lastTestedAt: agent.lastTestedAt,
    toolCount: agent.tools?.length || 0,
    testCaseCount: agent.testCaseCount || 0,
    createdAt: agent.createdAt,
    updatedAt: agent.updatedAt,
    // Never return apiKeyEncrypted
  }
}
