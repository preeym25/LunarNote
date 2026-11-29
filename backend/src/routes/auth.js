import { generateToken, requireAuth } from '../middleware/auth.js'

export const DEMO_USERS = [
  {
    id: 'user-elena-101',
    username: 'elena',
    name: 'Elena Rostova',
    role: 'author',
    bio: 'Distributed systems architect & nocturnal essayist.',
  },
  {
    id: 'user-marcus-102',
    username: 'marcus',
    name: 'Marcus Vance',
    role: 'author',
    bio: 'Editorial designer obsessed with typographic rhythm.',
  },
  {
    id: 'user-daniel-103',
    username: 'daniel',
    name: 'Daniel Bugl',
    role: 'author',
    bio: 'Full-stack developer and open source enthusiast.',
  },
  {
    id: 'user-claire-104',
    username: 'claire',
    name: 'Claire Delacroix',
    role: 'author',
    bio: 'Product essayist exploring calm technology.',
  },
]

export function authRoutes(app) {
  // List available demo author profiles
  app.get('/api/v1/auth/users', (req, res) => {
    return res.json({ users: DEMO_USERS })
  })

  // Sign in or switch user profile
  app.post('/api/v1/auth/login', (req, res) => {
    const { username, userId } = req.body

    let matchedUser = null
    if (userId) {
      matchedUser = DEMO_USERS.find((u) => u.id === userId)
    } else if (username) {
      const cleanUser = username.trim().toLowerCase()
      matchedUser = DEMO_USERS.find(
        (u) =>
          u.username.toLowerCase() === cleanUser ||
          u.name.toLowerCase() === cleanUser ||
          u.id.toLowerCase() === cleanUser,
      )
    }

    if (!matchedUser) {
      // Allow dynamic sign-in for arbitrary user (e.g. testing)
      if (username && username.trim()) {
        const id = `user-${username.trim().toLowerCase().replace(/[^a-z0-9]/g, '-')}`
        matchedUser = {
          id,
          username: username.trim(),
          name: username.trim(),
          role: 'author',
        }
      } else {
        return res.status(400).json({ error: 'Username or userId is required' })
      }
    }

    const token = generateToken(matchedUser)
    return res.json({
      token,
      user: matchedUser,
      message: `Signed in successfully as ${matchedUser.name}`,
    })
  })

  // Register a new user
  app.post('/api/v1/auth/register', (req, res) => {
    const { username, name } = req.body
    if (!username || !username.trim()) {
      return res.status(400).json({ error: 'Username is required' })
    }

    const cleanUsername = username.trim()
    const cleanName = (name || username).trim()
    const id = `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

    const user = {
      id,
      username: cleanUsername,
      name: cleanName,
      role: 'author',
    }

    const token = generateToken(user)
    return res.status(201).json({
      token,
      user,
      message: `Registered successfully as ${cleanName}`,
    })
  })

  // Get currently authenticated user profile
  app.get('/api/v1/auth/me', requireAuth, (req, res) => {
    return res.json({ user: req.user })
  })

  // Utility endpoint for tests / clients to generate signed tokens
  app.post('/api/v1/auth/token', (req, res) => {
    const { id, username, name } = req.body
    if (!id) {
      return res.status(400).json({ error: 'User id is required to generate a token' })
    }

    const user = {
      id: String(id),
      username: username || id,
      name: name || username || id,
      role: 'author',
    }

    const token = generateToken(user)
    return res.json({ token, user })
  })
}
