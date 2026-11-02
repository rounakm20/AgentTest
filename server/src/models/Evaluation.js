import mongoose from 'mongoose'

const evaluationSchema = new mongoose.Schema(
  {
    runId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TestRun',
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    taskSuccess: {
      score: { type: Number, required: true },
      passed: { type: Boolean, required: true },
      weight: { type: Number, default: 25 },
      details: { type: String, default: '' },
    },
    actionCorrectness: {
      score: { type: Number, required: true },
      passed: { type: Boolean, required: true },
      weight: { type: Number, default: 30 },
      missingActions: { type: [String], default: [] },
      unexpectedActions: { type: [String], default: [] },
      details: { type: String, default: '' },
    },
    policyCompliance: {
      score: { type: Number, required: true },
      passed: { type: Boolean, required: true },
      weight: { type: Number, default: 25 },
      violations: { type: [String], default: [] },
      details: { type: String, default: '' },
    },
    responseAccuracy: {
      score: { type: Number, required: true },
      passed: { type: Boolean, required: true },
      weight: { type: Number, default: 20 },
      method: { type: String, enum: ['deterministic', 'llm-fallback', 'llm-judge'], default: 'deterministic' },
      details: { type: String, default: '' },
    },
    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    verdict: {
      type: String,
      enum: ['PASS', 'FAIL', 'ERROR'],
      required: true,
      index: true,
    },
    criticalViolation: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
)

evaluationSchema.index({ userId: 1, verdict: 1 })

export default mongoose.model('Evaluation', evaluationSchema)

