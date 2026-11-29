import { describe, expect, test, beforeAll, afterAll, beforeEach } from '@jest/globals'
import http from 'http'
import { app } from '../app.js'
import { Post } from '../db/models/post.js'
import { generateToken } from '../middleware/auth.js'

describe('Author-Based Article Ownership & Authorization Tests', () => {
  let server
  let baseUrl

  const userA = { id: 'user-author-a', username: 'authorA', name: 'Author Alice' }
  const userB = { id: 'user-author-b', username: 'authorB', name: 'Author Bob' }

  const tokenUserA = generateToken(userA)
  const tokenUserB = generateToken(userB)

  let articleA
  let articleB
  let legacyArticleA

  beforeAll((done) => {
    server = http.createServer(app)
    server.listen(0, () => {
      const { port } = server.address()
      baseUrl = `http://127.0.0.1:${port}`
      done()
    })
  })

  afterAll((done) => {
    server.close(done)
  })

  beforeEach(async () => {
    await Post.deleteMany({})

    // Article owned by User A
    articleA = await new Post({
      title: "Alice's First Essay",
      contents: "Thoughts on distributed architecture by Alice.",
      author: userA.name,
      authorId: userA.id,
      category: 'Engineering',
      tags: ['architecture'],
    }).save()

    // Article owned by User B
    articleB = await new Post({
      title: "Bob's Guide to Typography",
      contents: "Editorial design thoughts by Bob.",
      author: userB.name,
      authorId: userB.id,
      category: 'Design',
      tags: ['design'],
    }).save()

    // Legacy article without authorId, but with author name matching Alice
    legacyArticleA = await new Post({
      title: "Alice's Legacy Article Without AuthorId",
      contents: "A post saved before authorId was introduced.",
      author: userA.name,
      category: 'Culture',
      tags: ['legacy'],
    }).save()
  })

  // 1. Author deletes their own article -> Allowed (200 OK)
  test('Scenario 1: Author deletes their own article -> Allowed', async () => {
    const res = await fetch(`${baseUrl}/api/v1/posts/${articleA._id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${tokenUserA}`,
      },
    })

    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.deletedCount).toBe(1)

    // Confirm it is gone from the database
    const postInDb = await Post.findById(articleA._id)
    expect(postInDb).toBeNull()
  })

  // 2. User A deletes User B's article -> Blocked with 403 Forbidden
  test("Scenario 2: User A deletes User B's article -> Blocked with 403", async () => {
    const res = await fetch(`${baseUrl}/api/v1/posts/${articleB._id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${tokenUserA}`,
      },
    })

    expect(res.status).toBe(403)
    const data = await res.json()
    expect(data.error).toMatch(/forbidden|not authorized/i)

    // Confirm article B was NOT deleted
    const postInDb = await Post.findById(articleB._id)
    expect(postInDb).not.toBeNull()
  })

  // 3. Unauthenticated user deletes an article -> Blocked with 401 Unauthorized
  test('Scenario 3: Unauthenticated user deletes an article -> Blocked with 401', async () => {
    const res = await fetch(`${baseUrl}/api/v1/posts/${articleA._id}`, {
      method: 'DELETE',
    })

    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.error).toMatch(/unauthorized|authentication/i)

    // Confirm article was NOT deleted
    const postInDb = await Post.findById(articleA._id)
    expect(postInDb).not.toBeNull()
  })

  // 4. User deletes a nonexistent article -> 404 Not Found
  test('Scenario 4: User deletes a nonexistent article -> 404', async () => {
    const nonExistentId = '60c72b2f9b1d8b0015b6d999'
    const res = await fetch(`${baseUrl}/api/v1/posts/${nonExistentId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${tokenUserA}`,
      },
    })

    expect(res.status).toBe(404)
    const data = await res.json()
    expect(data.error).toMatch(/not found/i)
  })

  // 5. User edits another author's article -> Blocked with 403
  test("Scenario 5: User edits another author's article -> Blocked with 403", async () => {
    const res = await fetch(`${baseUrl}/api/v1/posts/${articleB._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenUserA}`,
      },
      body: JSON.stringify({ title: 'Tampered Title by User A' }),
    })

    expect(res.status).toBe(403)
    const data = await res.json()
    expect(data.error).toMatch(/forbidden|not authorized/i)

    // Confirm article was NOT modified
    const postInDb = await Post.findById(articleB._id)
    expect(postInDb.title).toBe("Bob's Guide to Typography")
  })

  // 5b. Author edits their own article -> Allowed (200 OK)
  test('Scenario 5b: Author edits their own article -> Allowed', async () => {
    const res = await fetch(`${baseUrl}/api/v1/posts/${articleA._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenUserA}`,
      },
      body: JSON.stringify({ title: "Alice's Revised Essay" }),
    })

    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.title).toBe("Alice's Revised Essay")

    const postInDb = await Post.findById(articleA._id)
    expect(postInDb.title).toBe("Alice's Revised Essay")
  })

  // 6. User views another author's article -> Allowed (200 OK)
  test("Scenario 6: User views another author's article -> Allowed", async () => {
    // Authenticated user A viewing user B's article
    const resAuth = await fetch(`${baseUrl}/api/v1/posts/${articleB._id}`, {
      headers: {
        Authorization: `Bearer ${tokenUserA}`,
      },
    })
    expect(resAuth.status).toBe(200)
    const dataAuth = await resAuth.json()
    expect(dataAuth._id).toBe(String(articleB._id))
    expect(dataAuth.title).toBe(articleB.title)

    // Unauthenticated visitor viewing user B's article
    const resPublic = await fetch(`${baseUrl}/api/v1/posts/${articleB._id}`)
    expect(resPublic.status).toBe(200)
    const dataPublic = await resPublic.json()
    expect(dataPublic._id).toBe(String(articleB._id))
  })

  // 7. User views their own article -> Allowed (200 OK)
  test('Scenario 7: User views their own article -> Allowed', async () => {
    const res = await fetch(`${baseUrl}/api/v1/posts/${articleA._id}`, {
      headers: {
        Authorization: `Bearer ${tokenUserA}`,
      },
    })
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data._id).toBe(String(articleA._id))
    expect(data.title).toBe(articleA.title)
  })

  // 8. Article creation stores authenticated user's unique ID as authorId and never trusts request body
  test('Article creation derives authorId from token and ignores client-supplied authorId spoofing', async () => {
    const res = await fetch(`${baseUrl}/api/v1/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenUserA}`,
      },
      body: JSON.stringify({
        title: 'New Secure Story',
        contents: 'Verified ownership test content',
        category: 'Engineering',
        authorId: 'spoofed-id-attacker', // Attempting to spoof authorId
        author: 'Spoofed Name',
      }),
    })

    expect(res.status).toBe(201)
    const created = await res.json()
    expect(created._id).toBeDefined()
    // Must be userA's real ID, NOT spoofed-id-attacker!
    expect(created.authorId).toBe(userA.id)
    expect(created.authorId).not.toBe('spoofed-id-attacker')
  })

  // 9. Legacy article handling: verifiable author relationship allows deletion, others are blocked
  test('Legacy article handling: verifiable author matches and deletes; unrelated user is blocked with 403', async () => {
    // Bob tries to delete Alice's legacy article -> Blocked 403
    const resBob = await fetch(`${baseUrl}/api/v1/posts/${legacyArticleA._id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${tokenUserB}`,
      },
    })
    expect(resBob.status).toBe(403)

    // Alice (verifiable author name match) deletes her legacy article -> Allowed 200
    const resAlice = await fetch(`${baseUrl}/api/v1/posts/${legacyArticleA._id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${tokenUserA}`,
      },
    })
    expect(resAlice.status).toBe(200)

    const postInDb = await Post.findById(legacyArticleA._id)
    expect(postInDb).toBeNull()
  })

  // 10. Unauthenticated article creation returns 401
  test('Unauthenticated article creation returns 401', async () => {
    const res = await fetch(`${baseUrl}/api/v1/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Anonymous Unauthenticated Story',
        contents: 'Should fail',
      }),
    })
    expect(res.status).toBe(401)
  })
})
