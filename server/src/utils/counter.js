import mongoose from 'mongoose'

// Simple atomic counter collection for auto-incrementing sequences
const counterSchema = new mongoose.Schema({
  _id: String,
  seq: { type: Number, default: 0 },
})

const Counter = mongoose.model('Counter', counterSchema)

export async function getNextSequence(name) {
  const result = await Counter.findByIdAndUpdate(
    name,
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  )
  return result.seq
}
