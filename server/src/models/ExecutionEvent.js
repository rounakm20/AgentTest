import mongoose from 'mongoose'
import { v4 as uuid } from 'uuid'

const executionEventSchema = new mongoose.Schema(
  {
    runId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TestRun',
      required: true,
      index: true,
    },
    eventId: {
      type: String,
      default: uuid,
      unique: true,
    },
    sequence: {
      type: Number,
      required: true,
    },
    type: {
      type: String,
      enum: [
        'user_input',
        'agent_request',
        'tool_call',
        'tool_result',
        'final_response',
        'error',
        'evaluation',
      ],
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    atMs: {
      type: Number,
      default: 0,
    },
    title: { type: String, default: '' },
    label: { type: String, default: null },
    meta: { type: String, default: null },
    detail: { type: String, default: null },
    format: { type: String, enum: ['text', 'code'], default: 'text' },
    flag: { type: Boolean, default: false },
    flagNote: { type: String, default: null },
    durationMs: { type: Number, default: null },
  },
  { timestamps: false },
)

executionEventSchema.index({ runId: 1, sequence: 1 })

export default mongoose.model('ExecutionEvent', executionEventSchema)
