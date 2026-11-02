import 'dotenv/config'
import { createServer } from 'http'
import app from './app.js'

const PORT = process.env.PORT || 4000

const server = createServer(app)

server.listen(PORT, () => {
  console.log(`[server] AgentTest API running on http://localhost:${PORT}`)
})

// Graceful shutdown
const shutdown = (signal) => {
  console.log(`[server] ${signal} received — shutting down`)
  server.close(() => {
    console.log('[server] HTTP server closed')
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 10_000)
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
