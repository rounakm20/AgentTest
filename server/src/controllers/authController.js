import User from '../models/User.js'
import { signToken } from '../middleware/auth.js'
import { seedUserData } from '../utils/seedUserData.js'

// POST /api/auth/register
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' })
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' })
    }

    const existing = await User.findOne({ email: email.toLowerCase() })
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' })
    }

    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash: password, // will be hashed by pre-save hook
    })
    await user.save()

    // Auto-seed initial template agents and test cases for new user
    try {
      await seedUserData(user._id)
    } catch (seedErr) {
      console.warn('Initial seed error:', seedErr.message)
    }

    const token = signToken(user._id)
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } })
  } catch (err) {
    next(err)
  }
}

// POST /api/auth/login
export async function login(req, res, next) {
  try {
    const { email, password } = req.body

    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required.' })
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash')
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    const ok = await user.comparePassword(password)
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    const token = signToken(user._id)
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } })
  } catch (err) {
    next(err)
  }
}

// GET /api/auth/me
export async function me(req, res) {
  res.json({ id: req.user._id, name: req.user.name, email: req.user.email })
}
