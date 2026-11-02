import Report from '../models/Report.js'
import TestRun from '../models/TestRun.js'
import { generateReport, formatRunsCsv, formatReportHtml } from '../services/reportService.js'

// GET /api/reports
export async function listReports(req, res, next) {
  try {
    const reports = await Report.find({ userId: req.user._id })
      .populate('agentId', 'name')
      .sort({ createdAt: -1 })
      .lean()

    res.json(reports)
  } catch (err) {
    next(err)
  }
}

// POST /api/reports
export async function createReport(req, res, next) {
  try {
    const { title, agentId, runIds } = req.body
    const result = await generateReport({
      userId: req.user._id,
      title,
      agentId: agentId || null,
      runIds: Array.isArray(runIds) ? runIds : [],
    })
    res.status(201).json(result.report)
  } catch (err) {
    next(err)
  }
}

// GET /api/reports/:id
export async function getReport(req, res, next) {
  try {
    const report = await Report.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('agentId', 'name')
      .populate({
        path: 'runIds',
        populate: [
          { path: 'testCaseId', select: 'name category' },
          { path: 'agentId', select: 'name' },
        ],
      })
      .lean()

    if (!report) return res.status(404).json({ error: 'Report not found.' })
    res.json(report)
  } catch (err) {
    next(err)
  }
}

// GET /api/reports/:id/export
export async function exportReport(req, res, next) {
  try {
    const format = (req.query.format || 'json').toLowerCase()
    const report = await Report.findOne({ _id: req.params.id, userId: req.user._id })
    if (!report) return res.status(404).json({ error: 'Report not found.' })

    const runs = await TestRun.find({ _id: { $in: report.runIds } })
      .populate('testCaseId', 'name category')
      .populate('agentId', 'name')
      .lean()

    if (format === 'csv') {
      const csv = formatRunsCsv(runs)
      res.setHeader('Content-Type', 'text/csv')
      res.setHeader('Content-Disposition', `attachment; filename="report-${report._id}.csv"`)
      return res.send(csv)
    }

    if (format === 'html' || format === 'pdf') {
      const html = formatReportHtml(report, runs)
      res.setHeader('Content-Type', 'text/html')
      return res.send(html)
    }

    // Default: json
    res.json({ report, runs })
  } catch (err) {
    next(err)
  }
}

// GET /api/reports/export/all-csv
export async function exportAllRunsCsv(req, res, next) {
  try {
    const runs = await TestRun.find({ userId: req.user._id })
      .populate('testCaseId', 'name category')
      .populate('agentId', 'name')
      .sort({ createdAt: -1 })
      .lean()

    const csv = formatRunsCsv(runs)
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', `attachment; filename="agenttest-runs-${Date.now()}.csv"`)
    res.send(csv)
  } catch (err) {
    next(err)
  }
}

