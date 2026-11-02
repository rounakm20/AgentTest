import TestCase from '../models/TestCase.js'
import Agent from '../models/Agent.js'
import TestRun from '../models/TestRun.js'

// GET /api/test-cases
export async function listTestCases(req, res, next) {
  try {
    const filter = { userId: req.user._id }
    if (req.query.agentId) filter.agentId = req.query.agentId
    if (req.query.category) filter.category = req.query.category
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { userInput: { $regex: req.query.search, $options: 'i' } },
      ]
    }

    const testCases = await TestCase.find(filter)
      .populate('agentId', 'name tools')
      .sort({ createdAt: -1 })
      .lean()

    // Decorate with latest run status
    const decorated = await Promise.all(testCases.map(async (tc) => {
      const latestRun = await TestRun.findOne({ testCaseId: tc._id, userId: req.user._id })
        .sort({ createdAt: -1 })
        .select('verdict _id number')
        .lean()

      return {
        id: tc._id,
        name: tc.name,
        category: tc.category,
        userInput: tc.userInput,
        expectedActions: tc.expectedActions,
        expectedResult: tc.expectedResult,
        policyRules: tc.policyRules,
        preconditions: tc.preconditions,
        priority: tc.priority,
        tags: tc.tags,
        agentId: tc.agentId?._id || tc.agentId,
        agentName: tc.agentId?.name || 'Unknown agent',
        agentTools: tc.agentId?.tools || [],
        status: latestRun ? (latestRun.verdict === 'PASS' ? 'Passed' : latestRun.verdict === 'ERROR' ? 'Error' : 'Failed') : 'Not run',
        lastRunId: latestRun?._id || null,
        createdAt: tc.createdAt,
        updatedAt: tc.updatedAt,
      }
    }))

    res.json(decorated)
  } catch (err) {
    next(err)
  }
}

// POST /api/test-cases
export async function createTestCase(req, res, next) {
  try {
    const { name, agentId, category, userInput, expectedActions, expectedResult, policyRules, preconditions, priority, tags } = req.body

    if (!name?.trim()) return res.status(400).json({ error: 'Test case name is required.' })
    if (!agentId) return res.status(400).json({ error: 'Agent is required.' })
    if (!userInput?.trim()) return res.status(400).json({ error: 'User input is required.' })
    if (!expectedResult?.trim()) return res.status(400).json({ error: 'Expected result is required.' })

    // Verify ownership
    const agent = await Agent.findOne({ _id: agentId, userId: req.user._id })
    if (!agent) return res.status(404).json({ error: 'Agent not found.' })

    const tc = new TestCase({
      userId: req.user._id,
      agentId,
      name: name.trim(),
      category: category || 'Normal',
      userInput: userInput.trim(),
      expectedActions: Array.isArray(expectedActions) ? expectedActions : [],
      expectedResult: expectedResult.trim(),
      policyRules: Array.isArray(policyRules) ? policyRules : [],
      preconditions: Array.isArray(preconditions) ? preconditions : [],
      priority: priority || 'Medium',
      tags: Array.isArray(tags) ? tags : [],
    })
    await tc.save()

    res.status(201).json({
      id: tc._id,
      name: tc.name,
      category: tc.category,
      userInput: tc.userInput,
      expectedActions: tc.expectedActions,
      expectedResult: tc.expectedResult,
      policyRules: tc.policyRules,
      agentId: tc.agentId,
      agentName: agent.name,
      agentTools: agent.tools,
      status: 'Not run',
      lastRunId: null,
      createdAt: tc.createdAt,
    })
  } catch (err) {
    next(err)
  }
}

// GET /api/test-cases/:id
export async function getTestCase(req, res, next) {
  try {
    const tc = await TestCase.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('agentId', 'name tools')
      .lean()
    if (!tc) return res.status(404).json({ error: 'Test case not found.' })
    res.json({ ...tc, id: tc._id })
  } catch (err) {
    next(err)
  }
}

// PUT /api/test-cases/:id
export async function updateTestCase(req, res, next) {
  try {
    const tc = await TestCase.findOne({ _id: req.params.id, userId: req.user._id })
    if (!tc) return res.status(404).json({ error: 'Test case not found.' })

    const { name, agentId, category, userInput, expectedActions, expectedResult, policyRules, preconditions, priority, tags } = req.body

    if (agentId && agentId !== String(tc.agentId)) {
      const agent = await Agent.findOne({ _id: agentId, userId: req.user._id })
      if (!agent) return res.status(404).json({ error: 'Agent not found.' })
      tc.agentId = agentId
    }

    if (name !== undefined) tc.name = name.trim()
    if (category !== undefined) tc.category = category
    if (userInput !== undefined) tc.userInput = userInput.trim()
    if (expectedActions !== undefined) tc.expectedActions = expectedActions
    if (expectedResult !== undefined) tc.expectedResult = expectedResult.trim()
    if (policyRules !== undefined) tc.policyRules = policyRules
    if (preconditions !== undefined) tc.preconditions = preconditions
    if (priority !== undefined) tc.priority = priority
    if (tags !== undefined) tc.tags = tags

    await tc.save()
    res.json({ ...tc.toObject(), id: tc._id })
  } catch (err) {
    next(err)
  }
}

// DELETE /api/test-cases/:id
export async function deleteTestCase(req, res, next) {
  try {
    const tc = await TestCase.findOneAndDelete({ _id: req.params.id, userId: req.user._id })
    if (!tc) return res.status(404).json({ error: 'Test case not found.' })
    res.json({ message: 'Test case deleted.' })
  } catch (err) {
    next(err)
  }
}

// POST /api/test-cases/:id/duplicate
export async function duplicateTestCase(req, res, next) {
  try {
    const original = await TestCase.findOne({ _id: req.params.id, userId: req.user._id }).lean()
    if (!original) return res.status(404).json({ error: 'Test case not found.' })

    const { _id, createdAt, updatedAt, __v, ...rest } = original
    const copy = new TestCase({ ...rest, name: `${rest.name} (copy)`, userId: req.user._id })
    await copy.save()
    res.status(201).json({ ...copy.toObject(), id: copy._id })
  } catch (err) {
    next(err)
  }
}
