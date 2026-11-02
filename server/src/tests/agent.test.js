import 'dotenv/config'
import mongoose from 'mongoose'
import request from 'supertest'
import app from '../app.js'
import User from '../models/User.js'
import Agent from '../models/Agent.js'

async function runAgentTests() {
  console.log('--- Starting Agent Management Verification Test ---')
  await mongoose.connect(process.env.MONGO_URI)

  // Clean up
  await User.deleteMany({ email: 'agent.tester@example.com' })

  // Register & get token
  const userRes = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Agent Tester',
      email: 'agent.tester@example.com',
      password: 'Password123!',
    })
  const token = userRes.body.token

  // 1. Create Agent with API key
  const createRes = await request(app)
    .post('/api/agents')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Refund Support Agent',
      description: 'Handles returns and customer refunds',
      endpoint: 'https://httpbin.org/post',
      apiKey: 'secret-api-key-12345',
      inputFormat: 'json-input',
      tools: ['lookup_order', 'check_refund_policy', 'issue_refund', 'escalate_to_human'],
      expectedBehaviour: 'Verify eligibility before refunding.',
      timeout: 15000,
    })

  if (createRes.status !== 201) {
    throw new Error(`Agent create failed: ${createRes.status} ${JSON.stringify(createRes.body)}`)
  }
  const agent = createRes.body
  console.log('✓ Agent created successfully with 201')

  // Verify API key is NOT returned
  if (agent.apiKey || agent.apiKeyEncrypted) {
    throw new Error('Security flaw: API key was exposed in API response!')
  }
  console.log('✓ API key is securely encrypted and not exposed in responses')

  // 2. Reject SSRF URL (e.g. localhost, 127.0.0.1, AWS metadata 169.254.169.254)
  const ssrfRes = await request(app)
    .post('/api/agents')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Malicious Agent',
      endpoint: 'http://169.254.169.254/latest/meta-data/',
    })
  if (ssrfRes.status !== 400 || (!ssrfRes.body.error?.includes('SSRF') && !ssrfRes.body.error?.includes('private/reserved'))) {
    throw new Error(`SSRF request was not rejected: got ${ssrfRes.status} ${JSON.stringify(ssrfRes.body)}`)
  }
  console.log('✓ SSRF Guard blocked internal/metadata endpoint (169.254.169.254)')

  // 3. List agents
  const listRes = await request(app)
    .get('/api/agents')
    .set('Authorization', `Bearer ${token}`)
  if (listRes.status !== 200 || listRes.body.length < 1) {
    throw new Error(`List agents failed: ${listRes.status}`)
  }
  console.log(`✓ List agents returned ${listRes.body.length} agent(s)`)

  // 4. Update agent
  const updateRes = await request(app)
    .put(`/api/agents/${agent.id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Refund Support Agent (Updated)',
      timeout: 20000,
    })
  if (updateRes.status !== 200 || updateRes.body.name !== 'Refund Support Agent (Updated)') {
    throw new Error(`Agent update failed: ${updateRes.status}`)
  }
  console.log('✓ Agent updated successfully')

  // 5. Test Agent connection (real external probe)
  const connRes = await request(app)
    .post(`/api/agents/${agent.id}/test-connection`)
    .set('Authorization', `Bearer ${token}`)
  if (connRes.status !== 200) {
    throw new Error(`Test connection failed: ${connRes.status}`)
  }
  console.log(`✓ Test connection executed (ok: ${connRes.body.ok}, message: "${connRes.body.message}")`)

  console.log('=== All Agent Management Tests Passed! ===')
  await mongoose.disconnect()
  process.exit(0)
}

runAgentTests().catch((err) => {
  console.error('Agent test failed:', err)
  process.exit(1)
})
