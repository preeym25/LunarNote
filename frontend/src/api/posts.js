/**
 * Pre-signed HMAC-SHA256 tokens for demo authors (10-year validity)
 */
export const DEMO_USERS = [
  {
    id: 'user-elena-101',
    username: 'elena',
    name: 'Elena Rostova',
    role: 'author',
    bio: 'Distributed systems architect & nocturnal essayist.',
    token:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InVzZXItZWxlbmEtMTAxIiwibmFtZSI6InVzZXItZWxlbmEtMTAxIiwicm9sZSI6ImF1dGhvciIsImlhdCI6MTc5NTM2MDMzMCwiZXhwIjoyMTEwNzIwMzMwfQ.p3DhI3c_7kIKR36BdjB2LWeeP3RW2Uqj7kjnbCbxxhU',
  },
  {
    id: 'user-marcus-102',
    username: 'marcus',
    name: 'Marcus Vance',
    role: 'author',
    bio: 'Editorial designer obsessed with typographic rhythm.',
    token:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InVzZXItbWFyY3VzLTEwMiIsIm5hbWUiOiJ1c2VyLW1hcmN1cy0xMDIiLCJyb2xlIjoiYXV0aG9yIiwiaWF0IjoxNzk1MzYwMzMwLCJleHAiOjIxMTA3MjAzMzB9.LYfKdS4R_Bjrsc2Ls4KbNzJZTQ4UUDLgvb_l-_TC0ok',
  },
  {
    id: 'user-daniel-103',
    username: 'daniel',
    name: 'Daniel Bugl',
    role: 'author',
    bio: 'Full-stack developer and open source enthusiast.',
    token:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InVzZXItZGFuaWVsLTEwMyIsIm5hbWUiOiJ1c2VyLWRhbmllbC0xMDMiLCJyb2xlIjoiYXV0aG9yIiwiaWF0IjoxNzk1MzYwMzMwLCJleHAiOjIxMTA3MjAzMzB9.s6UcQla_yudyIJOGCe4z6qpBfjYneiw5-kwAU_7jM4A',
  },
  {
    id: 'user-claire-104',
    username: 'claire',
    name: 'Claire Delacroix',
    role: 'author',
    bio: 'Product essayist exploring calm technology.',
    token:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InVzZXItY2xhaXJlLTEwNCIsIm5hbWUiOiJ1c2VyLWNsYWlyZS0xMDQiLCJyb2xlIjoiYXV0aG9yIiwiaWF0IjoxNzk1MzYwMzMwLCJleHAiOjIxMTA3MjAzMzB9.6KYO8XDSPcnsWOPL-Km7QZmbp5ZKZ0IvUyKdZxEzmq0',
  },
]

/**
 * Dynamically resolves the backend API endpoint
 */
export const getBackendUrl = () => {
  let envUrl = import.meta.env.VITE_BACKEND_URL
  if (envUrl) {
    envUrl = envUrl.replace(/^["']|["']$/g, '').trim()
  }

  if (typeof window !== 'undefined') {
    const isLocalhost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1'

    if (isLocalhost) {
      // In local development with Vite dev server, route to local Express API
      if (envUrl && (envUrl.includes('localhost') || envUrl.includes('127.0.0.1'))) {
        return envUrl.replace(/\/+$/, '')
      }
      return 'http://localhost:3000/api/v1'
    }

    // Remote deployed production environment
    if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
      return envUrl.replace(/\/+$/, '')
    }
    return 'https://lunarnote-backend.onrender.com/api/v1'
  }

  return 'http://localhost:3000/api/v1'
}

const BACKEND_URL = getBackendUrl()
const RENDER_FALLBACK_URL = 'https://lunarnote-backend.onrender.com/api/v1'
const LOCAL_FALLBACK_URL = 'http://localhost:3000/api/v1'

/**
 * Robust network fetch with automatic fallback between local and remote instances
 */
async function requestWithFallback(path, options = {}) {
  const primaryUrl = `${BACKEND_URL}${path}`
  try {
    const res = await fetch(primaryUrl, options)
    return res
  } catch (primaryErr) {
    // If connection refused (local server not started) or timeout (Render sleeping), try alternate
    const altBase =
      BACKEND_URL.includes('localhost') || BACKEND_URL.includes('127.0.0.1')
        ? RENDER_FALLBACK_URL
        : LOCAL_FALLBACK_URL

    try {
      const altRes = await fetch(`${altBase}${path}`, options)
      return altRes
    } catch {
      // If both fail, throw original error
      throw primaryErr
    }
  }
}

/**
 * Authentication Storage Helpers
 */
export const getStoredAuth = () => {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem('lunarnote-auth')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed?.token && parsed?.user) return parsed
    }
  } catch {
    // ignore
  }

  // Pre-initialize with default author session (Elena Rostova)
  const defaultAuth = {
    token: DEMO_USERS[0].token,
    user: DEMO_USERS[0],
  }
  try {
    localStorage.setItem('lunarnote-auth', JSON.stringify(defaultAuth))
  } catch {
    // ignore
  }
  return defaultAuth
}

export const setStoredAuth = (authData) => {
  if (typeof window === 'undefined') return
  if (!authData) {
    localStorage.removeItem('lunarnote-auth')
  } else {
    localStorage.setItem('lunarnote-auth', JSON.stringify(authData))
  }
}

export const getCurrentUser = () => {
  const auth = getStoredAuth()
  return auth?.user || null
}

export const getAuthHeaders = () => {
  const auth = getStoredAuth()
  const headers = { 'Content-Type': 'application/json' }
  if (auth?.token) {
    headers['Authorization'] = `Bearer ${auth.token}`
  }
  return headers
}

/**
 * Authenticates user via backend or resolves demo profile
 */
export const loginUser = async (userOrId) => {
  const user =
    typeof userOrId === 'string'
      ? DEMO_USERS.find((u) => u.id === userOrId || u.username === userOrId) || {
          id: userOrId,
          name: userOrId,
        }
      : userOrId

  const preSignedToken =
    user.token || DEMO_USERS.find((u) => u.id === user.id)?.token || `token-${user.id}`

  const authPayload = {
    token: preSignedToken,
    user,
  }
  setStoredAuth(authPayload)

  // Asynchronously sync with backend if available
  try {
    const res = await requestWithFallback('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id, username: user.username || user.name }),
    })
    if (res.ok) {
      const data = await res.json()
      if (data?.token && data?.user) {
        setStoredAuth(data)
        return data.user
      }
    }
  } catch {
    // Retain pre-signed auth
  }

  return user
}

export const logoutUser = () => {
  setStoredAuth(null)
}

/**
 * Fetch paginated, filtered, and searched posts
 */
export const getPosts = async (params = {}) => {
  const cleanParams = {}
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      cleanParams[key] = val
    }
  })

  const queryString = new URLSearchParams(cleanParams).toString()
  const path = queryString ? `/posts?${queryString}` : '/posts'

  const res = await requestWithFallback(path)
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.error || `Failed to fetch posts: ${res.statusText}`)
  }

  const data = await res.json()
  if (Array.isArray(data)) {
    return {
      posts: data,
      total: data.length,
      page: 1,
      totalPages: 1,
      hasMore: false,
    }
  }

  return {
    posts: data.posts || [],
    total: data.total || 0,
    page: data.page || 1,
    totalPages: data.totalPages || 1,
    hasMore: data.hasMore || false,
    limit: data.limit || 10,
  }
}

/**
 * Fetch a single post by ID
 */
export const getPostById = async (id) => {
  const res = await requestWithFallback(`/posts/${id}`)
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.error || `Failed to fetch post: ${res.statusText}`)
  }
  return await res.json()
}

/**
 * Create a new post
 */
export const createPost = async (postData) => {
  const headers = getAuthHeaders()
  const res = await requestWithFallback('/posts', {
    method: 'POST',
    headers,
    body: JSON.stringify(postData),
  })

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    const message = errorData.error || `Failed to create post: ${res.status} ${res.statusText}`
    const err = new Error(message)
    err.status = res.status
    throw err
  }

  return await res.json()
}

/**
 * Update an existing post
 */
export const updatePost = async ({ id, ...postData }) => {
  const headers = getAuthHeaders()
  const res = await requestWithFallback(`/posts/${id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(postData),
  })

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    const message = errorData.error || `Failed to update post: ${res.status} ${res.statusText}`
    const err = new Error(message)
    err.status = res.status
    throw err
  }

  return await res.json()
}

/**
 * Delete a post
 */
export const deletePost = async (id) => {
  const headers = getAuthHeaders()
  const res = await requestWithFallback(`/posts/${id}`, {
    method: 'DELETE',
    headers,
  })

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    const message = errorData.error || `Failed to delete post: ${res.status} ${res.statusText}`
    const err = new Error(message)
    err.status = res.status
    throw err
  }

  return await res.json().catch(() => ({ success: true }))
}

/**
 * Fetch categories with post counts
 */
export const getCategories = async () => {
  const res = await requestWithFallback('/categories')
  if (!res.ok) {
    return { categories: [] }
  }
  return await res.json()
}

/**
 * Fetch tags with post counts
 */
export const getTags = async () => {
  const res = await requestWithFallback('/tags')
  if (!res.ok) {
    return { tags: [] }
  }
  return await res.json()
}

/**
 * Check backend health
 */
export const getHealth = async () => {
  const res = await requestWithFallback('/health')
  if (!res.ok) {
    throw new Error('Backend health check failed')
  }
  return await res.json()
}
