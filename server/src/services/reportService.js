/**
 * reportService.js
 *
 * Generates and exports test execution reports in CSV, JSON, and HTML formats.
 */

import Report from '../models/Report.js'
import TestRun from '../models/TestRun.js'

export async function generateReport({ userId, title, agentId = null, runIds = [] }) {
  const query = { userId }
  if (agentId) query.agentId = agentId
  if (runIds.length > 0) query._id = { $in: runIds }

  const runs = await TestRun.find(query)
    .populate('testCaseId', 'name category priority')
    .populate('agentId', 'name endpoint')
    .sort({ createdAt: -1 })
    .lean()

  const runsCount = runs.length
  const passedCount = runs.filter((r) => r.verdict === 'PASS').length
  const failedCount = runs.filter((r) => r.verdict === 'FAIL' || r.verdict === 'ERROR').length
  const passRate = runsCount > 0 ? Math.round((passedCount / runsCount) * 100) : 0

  const totalScore = runs.reduce((sum, r) => sum + (r.score || 0), 0)
  const avgScore = runsCount > 0 ? Math.round(totalScore / runsCount) : 0

  const totalDuration = runs.reduce((sum, r) => sum + (r.durationMs || 0), 0)
  const avgDurationMs = runsCount > 0 ? Math.round(totalDuration / runsCount) : 0

  const report = new Report({
    userId,
    title: title || `Test Report — ${new Date().toLocaleDateString()}`,
    agentId,
    runsCount,
    passedCount,
    failedCount,
    passRate,
    avgScore,
    avgDurationMs,
    runIds: runs.map((r) => r._id),
    summary: `${runsCount} test runs evaluated. ${passedCount} passed (${passRate}% pass rate). Average score: ${avgScore}/100.`,
  })

  await report.save()
  return { report, runs }
}

export function formatRunsCsv(runs) {
  const headers = [
    'Run Number',
    'Test Case',
    'Category',
    'Agent',
    'Verdict',
    'Score',
    'Duration (ms)',
    'Started At',
    'Failure Reasons',
  ]

  const rows = runs.map((r) => [
    r.number,
    `"${(r.testCaseId?.name || 'Unknown').replace(/"/g, '""')}"`,
    `"${(r.testCaseId?.category || '').replace(/"/g, '""')}"`,
    `"${(r.agentId?.name || 'Unknown').replace(/"/g, '""')}"`,
    r.verdict || 'PENDING',
    r.score ?? 'N/A',
    r.durationMs ?? 0,
    r.startedAt ? new Date(r.startedAt).toISOString() : '',
    `"${(r.failureReasons || []).join('; ').replace(/"/g, '""')}"`,
  ])

  return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n')
}

export function formatReportHtml(report, runs) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${report.title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 40px; color: #171717; }
    h1 { font-size: 24px; margin-bottom: 4px; }
    .meta { color: #737373; font-size: 14px; margin-bottom: 24px; }
    .stats { display: flex; gap: 20px; margin-bottom: 30px; }
    .stat-card { border: 1px solid #e5e5e5; padding: 16px; border-radius: 8px; min-width: 120px; }
    .stat-val { font-size: 24px; font-weight: 700; }
    .stat-lbl { font-size: 12px; color: #737373; text-transform: uppercase; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
    th { text-align: left; padding: 10px; border-bottom: 2px solid #e5e5e5; color: #737373; }
    td { padding: 10px; border-bottom: 1px solid #f5f5f5; }
    .pass { color: #15803d; font-weight: 600; }
    .fail { color: #b91c1c; font-weight: 600; }
  </style>
</head>
<body>
  <h1>${report.title}</h1>
  <div class="meta">Generated: ${new Date().toLocaleString()} | AgentTest Platform</div>
  <div class="stats">
    <div class="stat-card"><div class="stat-val">${report.runsCount}</div><div class="stat-lbl">Total Runs</div></div>
    <div class="stat-card"><div class="stat-val ${report.passRate >= 80 ? 'pass' : 'fail'}">${report.passRate}%</div><div class="stat-lbl">Pass Rate</div></div>
    <div class="stat-card"><div class="stat-val">${report.avgScore}/100</div><div class="stat-lbl">Avg Score</div></div>
    <div class="stat-card"><div class="stat-val">${report.avgDurationMs}ms</div><div class="stat-lbl">Avg Duration</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Run #</th>
        <th>Test Case</th>
        <th>Agent</th>
        <th>Verdict</th>
        <th>Score</th>
        <th>Duration</th>
      </tr>
    </thead>
    <tbody>
      ${runs
        .map(
          (r) => `<tr>
        <td>#${r.number}</td>
        <td>${r.testCaseId?.name || 'Deleted'}</td>
        <td>${r.agentId?.name || 'Deleted'}</td>
        <td class="${r.verdict === 'PASS' ? 'pass' : 'fail'}">${r.verdict}</td>
        <td>${r.score ?? 'N/A'}</td>
        <td>${r.durationMs}ms</td>
      </tr>`,
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`
}

