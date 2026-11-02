import express from 'express'
import {
  listTestCases,
  createTestCase,
  getTestCase,
  updateTestCase,
  deleteTestCase,
  duplicateTestCase,
} from '../controllers/testCaseController.js'
import { startRun } from '../controllers/runController.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

router.use(requireAuth)

router.get('/', listTestCases)
router.post('/', createTestCase)
router.get('/:id', getTestCase)
router.put('/:id', updateTestCase)
router.delete('/:id', deleteTestCase)
router.post('/:id/duplicate', duplicateTestCase)
router.post('/:id/runs', startRun)

export default router

