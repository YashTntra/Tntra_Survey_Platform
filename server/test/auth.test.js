import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import express from 'express'
import session from 'express-session'
import { createApp } from '../src/app.js'
import {
  requireAuth,
  requirePasswordChanged,
  requireRole
} from '../src/middleware/auth.middleware.js'

async function startTestApp(t, account) {
  const pool = {
    query: async () => ({ rows: [account] })
  }

  const sessionMiddleware = session({
    name: 'tntra.sid',
    secret: 'test-only-secret',
    resave: false,
    saveUninitialized: false
  })

  const app = express()

  app.get(
    '/test/admin',
    sessionMiddleware,
    requireAuth(pool),
    requirePasswordChanged,
    requireRole('ADMIN'),
    (req, res) => res.sendStatus(204)
  )

  app.use(createApp({
    pool,
    sessionMiddleware,
    verifyPassword: async (password, hash) =>
      password === 'test-password' && hash === 'test-hash'
  }))

  const server = app.listen(0, '127.0.0.1')
  t.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve())
  }))
  await once(server, 'listening')

  const baseUrl = `http://127.0.0.1:${server.address().port}`

  function login(password) {
    return fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: account.email, password })
    })
  }

  return { baseUrl, login }
}

test('login creates a session and logout invalidates it', async t => {
  const account = {
    id: 1,
    name: 'Test Admin',
    email: 'admin@example.test',
    password_hash: 'test-hash',
    role: 'ADMIN',
    is_active: true,
    must_change_password: false
  }

  const { baseUrl, login } = await startTestApp(t, account)
  const response = await login('test-password')

  assert.equal(response.status, 200)
  const { user } = await response.json()
  assert.equal(user.role, 'ADMIN')
  assert.equal('password_hash' in user, false)

  const setCookie = response.headers.get('set-cookie')
  assert.ok(setCookie)
  const headers = { Cookie: setCookie.split(';')[0] }

  const me = await fetch(`${baseUrl}/api/auth/me`, { headers })
  assert.equal(me.status, 200)
  assert.deepEqual(await me.json(), { user })

  const logout = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers
  })
  assert.equal(logout.status, 204)

  const afterLogout = await fetch(`${baseUrl}/api/auth/me`, { headers })
  assert.equal(afterLogout.status, 401)
})

test('auth rejects invalid login and enforces account access', async t => {
  const account = {
    id: 2,
    name: 'Test Employee',
    email: 'employee@example.test',
    password_hash: 'test-hash',
    role: 'EMPLOYEE',
    is_active: true,
    must_change_password: true,
    temporary_password_expires_at: new Date(Date.now() + 60_000)
  }

  const { baseUrl, login } = await startTestApp(t, account)

  const wrongPassword = await login('wrong-password')
  assert.equal(wrongPassword.status, 401)
  assert.equal((await wrongPassword.json()).error.code, 'INVALID_CREDENTIALS')

  account.is_active = false
  const inactiveLogin = await login('test-password')
  assert.equal(inactiveLogin.status, 401)
  assert.equal((await inactiveLogin.json()).error.code, 'INVALID_CREDENTIALS')

  account.is_active = true
  const response = await login('test-password')
  assert.equal(response.status, 200)
  assert.equal((await response.json()).user.mustChangePassword, true)

  const setCookie = response.headers.get('set-cookie')
  assert.ok(setCookie)
  const headers = { Cookie: setCookie.split(';')[0] }

  const firstLogin = await fetch(`${baseUrl}/test/admin`, { headers })
  assert.equal(firstLogin.status, 403)
  assert.equal((await firstLogin.json()).error.code, 'PASSWORD_CHANGE_REQUIRED')

  account.must_change_password = false
  const employee = await fetch(`${baseUrl}/test/admin`, { headers })
  assert.equal(employee.status, 403)
  assert.equal((await employee.json()).error.code, 'FORBIDDEN')

  account.role = 'ADMIN'
  const admin = await fetch(`${baseUrl}/test/admin`, { headers })
  assert.equal(admin.status, 204)

  account.is_active = false
  const inactiveSession = await fetch(`${baseUrl}/api/auth/me`, { headers })
  assert.equal(inactiveSession.status, 401)
  assert.equal((await inactiveSession.json()).error.code, 'AUTH_REQUIRED')
})