import express from 'express'
import { listRuns, getRun, getRunEvents, getRunEvaluation } from '../controllers/runController.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

router.use(requireAuth)

router.get('/', listRuns)
router.get('/:id', getRun)
router.get('/:id/events', getRunEvents)
router.get('/:id/evaluation', getRunEvaluation)

export default router
