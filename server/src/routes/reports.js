import express from 'express'
import {
  listReports,
  createReport,
  getReport,
  exportReport,
  exportAllRunsCsv,
} from '../controllers/reportController.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

router.use(requireAuth)

router.get('/', listReports)
router.post('/', createReport)
router.get('/export/all-csv', exportAllRunsCsv)
router.get('/:id', getReport)
router.get('/:id/export', exportReport)

export default router

