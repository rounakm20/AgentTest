import Agent from '../models/Agent.js'
import TestCase from '../models/TestCase.js'
import TestRun from '../models/TestRun.js'

// GET /api/dashboard
export async function getDashboardSummary(req, res, next) {
  try {
    const userId = req.user._id
    const { agentId, category, fromDate, toDate } = req.query

    // Filter for test runs
    const runFilter = { userId }
    if (agentId) runFilter.agentId = agentId
    if (fromDate || toDate) {
      runFilter.startedAt = {}
      if (fromDate) runFilter.startedAt.$gte = new Date(fromDate)
      if (toDate) runFilter.startedAt.$lte = new Date(toDate)
    }

    // Totals
    const [totalAgents, totalTestCases, totalRuns, passedRuns, failedRuns] = await Promise.all([
      Agent.countDocuments({ userId }),
      TestCase.countDocuments({ userId }),
      TestRun.countDocuments(runFilter),
      TestRun.countDocuments({ ...runFilter, verdict: 'PASS' }),
      TestRun.countDocuments({ ...runFilter, verdict: { $in: ['FAIL', 'ERROR'] } }),
    ])

    const passRate = totalRuns > 0 ? Math.round((passedRuns / totalRuns) * 100) : 0
    const failureRate = totalRuns > 0 ? Math.round((failedRuns / totalRuns) * 100) : 0

    // Average execution time & average score aggregations
    const statsAgg = await TestRun.aggregate([
      { $match: runFilter },
      {
        $group: {
          _id: null,
          avgDuration: { $avg: '$durationMs' },
          avgScore: { $avg: '$score' },
        },
      },
    ])

    const avgDuration = statsAgg[0]?.avgDuration ? Math.round(statsAgg[0].avgDuration) : 0
    const avgScore = statsAgg[0]?.avgScore ? Math.round(statsAgg[0].avgScore) : 0

    // Recent 5 executions
    const recentRuns = await TestRun.find(runFilter)
      .populate('testCaseId', 'name category')
      .populate('agentId', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()

    const formattedRecentRuns = recentRuns.map((r) => ({
      id: r._id,
      number: r.number,
      testCaseName: r.testCaseId?.name || 'Deleted test case',
      agentName: r.agentId?.name || 'Deleted agent',
      verdict: r.verdict || 'RUNNING',
      score: r.score,
      durationMs: r.durationMs,
      startedAt: r.startedAt,
    }))

    // Agent-wise performance breakdown
    const agentPerformance = await TestRun.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$agentId',
          totalRuns: { $sum: 1 },
          passed: { $sum: { $cond: [{ $eq: ['$verdict', 'PASS'] }, 1, 0] } },
          failed: { $sum: { $cond: [{ $in: ['$verdict', ['FAIL', 'ERROR']] }, 1, 0] } },
          avgScore: { $avg: '$score' },
        },
      },
      {
        $lookup: {
          from: 'agents',
          localField: '_id',
          foreignField: '_id',
          as: 'agent',
        },
      },
      { $unwind: '$agent' },
      {
        $project: {
          agentId: '$_id',
          agentName: '$agent.name',
          totalRuns: 1,
          passed: 1,
          failed: 1,
          passRate: {
            $cond: [
              { $gt: ['$totalRuns', 0] },
              { $round: [{ $multiply: [{ $divide: ['$passed', '$totalRuns'] }, 100] }, 0] },
              0,
            ],
          },
          avgScore: { $round: ['$avgScore', 0] },
        },
      },
    ])

    // Common failure categories
    const failureCategoriesAgg = await TestRun.aggregate([
      { $match: { ...runFilter, verdict: { $in: ['FAIL', 'ERROR'] } } },
      {
        $group: {
          _id: '$failureAnalysis.category',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ])

    const failureCategories = failureCategoriesAgg
      .filter((fc) => fc._id)
      .map((fc) => ({
        category: fc._id,
        count: fc.count,
      }))

    res.json({
      totals: {
        agents: totalAgents,
        testCases: totalTestCases,
        runs: totalRuns,
        passed: passedRuns,
        failed: failedRuns,
        passPercentage: passRate,
        failurePercentage: failureRate,
        avgExecutionTimeMs: avgDuration,
        avgEvaluationScore: avgScore,
      },
      recentRuns: formattedRecentRuns,
      agentPerformance,
      failureCategories,
    })
  } catch (err) {
    next(err)
  }
}

