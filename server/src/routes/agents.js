import express from 'express'
import {
  listAgents,
  createAgent,
  getAgent,
  updateAgent,
  deleteAgent,
  testConnection,
} from '../controllers/agentController.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

router.use(requireAuth)

router.get('/', listAgents)
router.post('/', createAgent)
router.get('/:id', getAgent)
router.put('/:id', updateAgent)
router.delete('/:id', deleteAgent)
router.post('/:id/test-connection', testConnection)

export default router

