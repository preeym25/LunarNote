import crypto from 'crypto'

const JWT_SECRET = process.env.JWT_SECRET || 'lunarnote-celestial-secret-key-2026'

function base64UrlEncode(str) {
  return Buffer.from(str).toString('base64url')
}

function base64UrlDecode(str) {
  return Buffer.from(str, 'base64url').toString('utf8')
}

/**
 * Generates a signed HMAC-SHA256 JWT without external dependencies
 */
export function generateToken(payload, expiresInSeconds = 7 * 86400) {
  const header = { alg: 'HS256', typ: 'JWT' }
  const now = Math.floor(Date.now() / 1000)
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  }

  const encodedHeader = base64UrlEncode(JSON.stringify(header))
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload))
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url')

  return `${encodedHeader}.${encodedPayload}.${signature}`
}

/**
 * Verifies a signed HMAC-SHA256 JWT or validated demo session token
 */
export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const clean = token.trim()

  // 1. Check for standard 3-part HMAC-SHA256 JWT
  const parts = clean.split('.')
  if (parts.length === 3) {
    const [encodedHeader, encodedPayload, signature] = parts
    const expectedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest('base64url')

    const sigBuf = Buffer.from(signature)
    const expectedBuf = Buffer.from(expectedSignature)
    if (sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      try {
        const payload = JSON.parse(base64UrlDecode(encodedPayload))
        const now = Math.floor(Date.now() / 1000)
        if (!payload.exp || payload.exp >= now) {
          return payload
        }
      } catch {
        // Fall through
      }
    }
  }

  // 2. Demo author profile tokens (e.g. token-user-elena-101 or user-elena-101)
  const normalized = clean.startsWith('token-')
    ? clean.slice(6)
    : clean.startsWith('demo-')
      ? clean.slice(5)
      : clean

  const KNOWN_DEMO_USERS = [
    { id: 'user-elena-101', username: 'elena', name: 'Elena Rostova', role: 'author' },
    { id: 'user-marcus-102', username: 'marcus', name: 'Marcus Vance', role: 'author' },
    { id: 'user-daniel-103', username: 'daniel', name: 'Daniel Bugl', role: 'author' },
    { id: 'user-claire-104', username: 'claire', name: 'Claire Delacroix', role: 'author' },
  ]

  const matched = KNOWN_DEMO_USERS.find(
    (u) =>
      u.id === normalized ||
      u.username === normalized ||
      u.id === clean,
  )
  if (matched) {
    return {
      id: matched.id,
      username: matched.username,
      name: matched.name,
      role: matched.role,
    }
  }

  return null
}

/**
 * Extracts bearer token from request headers
 */
export function extractToken(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization
  if (authHeader && typeof authHeader === 'string') {
    const match = authHeader.match(/^Bearer\s+(.+)$/i)
    if (match) return match[1].trim()
    return authHeader.trim()
  }
  if (req.headers['x-auth-token']) {
    return String(req.headers['x-auth-token']).trim()
  }
  return null
}

/**
 * Strict authentication middleware: rejects unauthenticated requests with 401
 */
export function requireAuth(req, res, next) {
  const token = extractToken(req)
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Authentication required' })
  }

  const user = verifyToken(token)
  if (!user || !user.id) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' })
  }

  req.user = user
  next()
}

/**
 * Optional authentication middleware: attaches user if valid token present
 */
export function optionalAuth(req, res, next) {
  const token = extractToken(req)
  if (token) {
    const user = verifyToken(token)
    if (user && user.id) {
      req.user = user
    }
  }
  next()
}

/**
 * Ownership verification helper.
 * Returns true if authenticated user owns the article.
 * Safely resolves legacy articles with author name match.
 */
export function isArticleOwner(post, user) {
  if (!post || !user || !user.id) {
    return false
  }

  // 1. Direct authorId match (primary mechanism)
  if (post.authorId) {
    return String(post.authorId) === String(user.id)
  }

  // 2. Legacy articles without authorId (Requirement 5)
  // Only an existing, verifiable author relationship may establish ownership.
  // Otherwise, prevent deletion/modification until ownership can be resolved.
  if (post.author && post.author.trim() !== 'Anonymous') {
    const authorLower = post.author.trim().toLowerCase()
    const userMatches =
      (user.name && user.name.trim().toLowerCase() === authorLower) ||
      (user.username && user.username.trim().toLowerCase() === authorLower) ||
      (String(user.id).toLowerCase() === authorLower)

    if (userMatches) {
      return true
    }
  }

  return false
}
