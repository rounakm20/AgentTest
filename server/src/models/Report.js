import mongoose from 'mongoose'

const reportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Agent',
      default: null,
      index: true,
    },
    runsCount: {
      type: Number,
      required: true,
      default: 0,
    },
    passedCount: {
      type: Number,
      required: true,
      default: 0,
    },
    failedCount: {
      type: Number,
      required: true,
      default: 0,
    },
    passRate: {
      type: Number,
      required: true,
      default: 0,
    },
    avgScore: {
      type: Number,
      required: true,
      default: 0,
    },
    avgDurationMs: {
      type: Number,
      required: true,
      default: 0,
    },
    summary: {
      type: String,
      default: '',
    },
    runIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'TestRun',
      },
    ],
  },
  { timestamps: true },
)

reportSchema.index({ userId: 1, createdAt: -1 })

export default mongoose.model('Report', reportSchema)

