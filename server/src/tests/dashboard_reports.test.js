import 'dotenv/config'
import mongoose from 'mongoose'
import request from 'supertest'
import app from '../app.js'
import User from '../models/User.js'

async function runDashboardReportTests() {
  console.log('--- Starting Dashboard & Reports Verification Test ---')
  await mongoose.connect(process.env.MONGO_URI)

  // Login as User A who has runs from the scenario test
  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'userA@test.com', password: 'Password123!' })
  const token = loginRes.body.token

  // 1. Dashboard summary
  const dashRes = await request(app)
    .get('/api/dashboard')
    .set('Authorization', `Bearer ${token}`)
  if (dashRes.status !== 200 || !dashRes.body.totals) {
    throw new Error(`Dashboard failed: ${dashRes.status}`)
  }
  const { totals, recentRuns, agentPerformance, failureCategories } = dashRes.body
  console.log(`✓ Dashboard metrics aggregated: ${totals.runs} runs, ${totals.passed} passed, ${totals.failed} failed (${totals.passPercentage}% pass rate)`)
  console.log(`✓ Average duration: ${totals.avgExecutionTimeMs}ms, Average score: ${totals.avgEvaluationScore}`)
  console.log(`✓ Agent-wise performance entries: ${agentPerformance.length}`)
  console.log(`✓ Failure categories tracked: ${failureCategories.length}`)

  // 2. Generate Report
  const reportRes = await request(app)
    .post('/api/reports')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Sprint 1 AI Agent Evaluation Report',
    })
  if (reportRes.status !== 201 || !reportRes.body._id) {
    throw new Error(`Create report failed: ${reportRes.status}`)
  }
  const report = reportRes.body
  console.log(`✓ Report generated: "${report.title}" (Runs: ${report.runsCount}, Pass Rate: ${report.passRate}%)`)

  // 3. List Reports
  const listReportsRes = await request(app)
    .get('/api/reports')
    .set('Authorization', `Bearer ${token}`)
  if (listReportsRes.status !== 200 || listReportsRes.body.length === 0) {
    throw new Error(`List reports failed: ${listReportsRes.status}`)
  }
  console.log(`✓ List reports returned ${listReportsRes.body.length} report(s)`)

  // 4. Export Report CSV
  const csvRes = await request(app)
    .get(`/api/reports/${report._id}/export?format=csv`)
    .set('Authorization', `Bearer ${token}`)
  if (csvRes.status !== 200 || !csvRes.text.includes('Run Number,Test Case')) {
    throw new Error(`Export CSV failed: ${csvRes.status}`)
  }
  console.log('✓ Report exported as valid CSV with proper headers')

  // 5. Export Report HTML / Printable
  const htmlRes = await request(app)
    .get(`/api/reports/${report._id}/export?format=html`)
    .set('Authorization', `Bearer ${token}`)
  if (htmlRes.status !== 200 || !htmlRes.text.includes('<!DOCTYPE html>')) {
    throw new Error(`Export HTML failed: ${htmlRes.status}`)
  }
  console.log('✓ Report exported as printable HTML document')

  // 6. Export All Runs CSV
  const allCsvRes = await request(app)
    .get('/api/reports/export/all-csv')
    .set('Authorization', `Bearer ${token}`)
  if (allCsvRes.status !== 200 || !allCsvRes.text.includes('Run Number')) {
    throw new Error(`Export All CSV failed: ${allCsvRes.status}`)
  }
  console.log('✓ Global Runs CSV export verified')

  console.log('=== All Dashboard & Reports Tests Passed! ===')
  await mongoose.disconnect()
  process.exit(0)
}

runDashboardReportTests().catch((err) => {
  console.error('Dashboard/reports test failed:', err)
  process.exit(1)
})

