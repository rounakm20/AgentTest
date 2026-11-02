import mongoose from 'mongoose'
import { getNextSequence } from '../utils/counter.js'

const testRunSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    testCaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TestCase',
      required: true,
      index: true,
    },
    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Agent',
      required: true,
    },
    number: {
      type: Number,
    },
    status: {
      type: String,
      enum: ['queued', 'running', 'done', 'error', 'cancelled'],
      default: 'queued',
      index: true,
    },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    durationMs: { type: Number, default: null },

    // Verdict after evaluation
    verdict: {
      type: String,
      enum: ['PASS', 'FAIL', 'ERROR', null],
      default: null,
    },

    // Overall score 0-100
    score: { type: Number, default: null },

    // Full evaluation result (embedded for quick access)
    metrics: { type: Array, default: [] },
    failureReasons: { type: [String], default: [] },
    policyRules: { type: [String], default: [] },

    // Expected vs actual
    expected: {
      actions: { type: [String], default: [] },
      result: { type: String, default: '' },
    },
    actual: {
      actions: { type: [String], default: [] },
      result: { type: String, default: '' },
    },

    // Full timeline of execution events (embedded for result page)
    timeline: { type: Array, default: [] },

    // Failure analysis (LLM-assisted)
    failureAnalysis: { type: Object, default: null },

    // Error message if status=error
    errorMessage: { type: String, default: null },
  },
  { timestamps: true },
)

// Auto-increment run number per user
testRunSchema.pre('save', async function (next) {
  if (this.isNew && !this.number) {
    this.number = await getNextSequence(`run_${this.userId}`)
  }
  next()
})

testRunSchema.index({ userId: 1, startedAt: -1 })
testRunSchema.index({ userId: 1, verdict: 1 })

export default mongoose.model('TestRun', testRunSchema)
