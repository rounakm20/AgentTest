import mongoose from 'mongoose'

let retries = 0
const MAX_RETRIES = 5

export async function connectDB() {
  const uri = process.env.MONGO_URI
  if (!uri) {
    console.error('[db] MONGO_URI is not set in .env')
    process.exit(1)
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    })
    retries = 0
    console.log(`[db] Connected to MongoDB: ${uri.replace(/\/\/[^@]+@/, '//***@')}`)
  } catch (err) {
    retries++
    console.error(`[db] Connection failed (attempt ${retries}/${MAX_RETRIES}): ${err.message}`)
    if (retries < MAX_RETRIES) {
      const delay = Math.min(retries * 2000, 10000)
      console.log(`[db] Retrying in ${delay / 1000}s…`)
      setTimeout(connectDB, delay)
    } else {
      console.error('[db] Max retries reached. Exiting.')
      process.exit(1)
    }
  }
}

mongoose.connection.on('disconnected', () => {
  console.warn('[db] Disconnected from MongoDB')
})

mongoose.connection.on('reconnected', () => {
  console.log('[db] Reconnected to MongoDB')
})
