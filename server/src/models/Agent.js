import mongoose from 'mongoose'

const agentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Agent name is required'],
      trim: true,
      maxlength: [100, 'Agent name too long'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description too long'],
      default: '',
    },
    endpoint: {
      type: String,
      required: [true, 'Agent endpoint is required'],
      trim: true,
    },
    // API key is stored encrypted — see utils/crypto.js
    apiKeyEncrypted: {
      type: String,
      default: '',
    },
    inputFormat: {
      type: String,
      enum: ['json-input', 'json-messages', 'plain-text'],
      default: 'json-input',
    },
    tools: {
      type: [String],
      default: [],
    },
    expectedBehaviour: {
      type: String,
      trim: true,
      default: '',
    },
    integrationMode: {
      type: String,
      enum: ['generic-api', 'instrumented'],
      default: 'generic-api',
    },
    status: {
      type: String,
      enum: ['Connected', 'Unreachable', 'Not tested', 'Error'],
      default: 'Not tested',
    },
    lastTestedAt: {
      type: Date,
      default: null,
    },
    timeout: {
      type: Number,
      default: 30000, // ms
      min: 1000,
      max: 120000,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
)

// Virtual: how many test cases belong to this agent
agentSchema.virtual('testCaseCount', {
  ref: 'TestCase',
  localField: '_id',
  foreignField: 'agentId',
  count: true,
})

// Compound index for user's agents list
agentSchema.index({ userId: 1, createdAt: -1 })

export default mongoose.model('Agent', agentSchema)
