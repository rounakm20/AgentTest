import mongoose from 'mongoose'

const testCaseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Agent',
      required: [true, 'Agent is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Test case name is required'],
      trim: true,
      maxlength: [200, 'Name too long'],
    },
    category: {
      type: String,
      enum: ['Normal', 'Edge Case', 'Invalid', 'Policy Violation', 'Adversarial'],
      required: true,
      default: 'Normal',
    },
    userInput: {
      type: String,
      required: [true, 'User input is required'],
      trim: true,
    },
    expectedActions: {
      type: [String],
      default: [],
    },
    expectedResult: {
      type: String,
      required: [true, 'Expected result is required'],
      trim: true,
    },
    policyRules: {
      type: [String],
      default: [],
    },
    preconditions: {
      type: [String],
      default: [],
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
)

testCaseSchema.index({ userId: 1, agentId: 1, category: 1 })
testCaseSchema.index({ userId: 1, tags: 1 })

export default mongoose.model('TestCase', testCaseSchema)
