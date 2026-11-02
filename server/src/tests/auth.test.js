import 'dotenv/config'
import mongoose from 'mongoose'
import request from 'supertest'
import app from '../app.js'
import User from '../models/User.js'

async function runAuthTests() {
  console.log('--- Starting Auth Verification Test ---')
  await mongoose.connect(process.env.MONGO_URI)
  
  // Clean up any test user
  await User.deleteMany({ email: 'test.auth@example.com' })

  // 1. Register
  const regRes = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Test Tester',
      email: 'test.auth@example.com',
      password: 'Password123!',
    })

  if (regRes.status !== 201 || !regRes.body.token) {
    throw new Error(`Register failed: ${regRes.status} ${JSON.stringify(regRes.body)}`)
  }
  console.log('✓ Register passed with 201 and token issued')
  const token = regRes.body.token

  // 2. Reject duplicate email
  const dupRes = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Duplicate',
      email: 'test.auth@example.com',
      password: 'Password123!',
    })
  if (dupRes.status !== 409) {
    throw new Error(`Duplicate registration was not rejected with 409: got ${dupRes.status}`)
  }
  console.log('✓ Duplicate email rejected with 409')

  // 3. Login with correct password
  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'test.auth@example.com',
      password: 'Password123!',
    })
  if (loginRes.status !== 200 || !loginRes.body.token) {
    throw new Error(`Login failed: ${loginRes.status}`)
  }
  console.log('✓ Login passed with 200 and token issued')

  // 4. Login with wrong password
  const badLogin = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'test.auth@example.com',
      password: 'WrongPassword!',
    })
  if (badLogin.status !== 401) {
    throw new Error(`Bad password was not rejected with 401: got ${badLogin.status}`)
  }
  console.log('✓ Invalid password rejected with 401')

  // 5. Test protected route GET /api/auth/me
  const meRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`)
  if (meRes.status !== 200 || meRes.body.email !== 'test.auth@example.com') {
    throw new Error(`GET /api/auth/me failed: ${meRes.status}`)
  }
  console.log('✓ GET /api/auth/me authenticated and returned user profile')

  // 6. Test protected route without token
  const noTokenRes = await request(app).get('/api/auth/me')
  if (noTokenRes.status !== 401) {
    throw new Error(`Missing token was not rejected with 401: got ${noTokenRes.status}`)
  }
  console.log('✓ Missing token rejected with 401')

  console.log('=== All Auth Verification Tests Passed! ===')
  await mongoose.disconnect()
  process.exit(0)
}

runAuthTests().catch((err) => {
  console.error('Auth test failed:', err)
  process.exit(1)
})

