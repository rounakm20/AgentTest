import 'dotenv/config'
import mongoose from 'mongoose'
import User from '../models/User.js'
import Agent from '../models/Agent.js'
import TestCase from '../models/TestCase.js'
import TestRun from '../models/TestRun.js'
import { seedUserData } from '../utils/seedUserData.js'

async function runSeed() {
  console.log('[seed] Connecting to MongoDB:', process.env.MONGO_URI)
  await mongoose.connect(process.env.MONGO_URI)

  const demoEmail = 'demo@agenttest.dev'
  let user = await User.findOne({ email: demoEmail })

  if (!user) {
    user = new User({
      name: 'AgentTest Demo Developer',
      email: demoEmail,
      passwordHash: 'Password123!',
    })
    await user.save()
    console.log(`[seed] Created demo user: ${demoEmail} (Password: Password123!)`)
    await seedUserData(user._id)
    console.log('[seed] Seeded template agents and test cases.')
  } else {
    console.log(`[seed] Demo user already exists: ${demoEmail}`)
  }

  await mongoose.disconnect()
  console.log('[seed] Completed successfully.')
  process.exit(0)
}

runSeed().catch((err) => {
  console.error('[seed] Error:', err)
  process.exit(1)
})

