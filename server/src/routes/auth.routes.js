import { Router } from 'express'
import { promisify } from 'node:util'
import { sessionCookieName } from '../config/session.js'
import { publicUser, requireAuth } from '../middleware/auth.middleware.js'

export function createAuthRouter({ pool, verifyPassword }) {
  const router = Router()

  router.post('/login', async (req, res) => {
    const { email, password } = req.body ?? {}

    if (typeof email !== 'string' || !email.trim() ||
        typeof password !== 'string' || !password) {
      return res.status(400).json({
        error: { code: 'INVALID_INPUT', message: 'Enter your email and password.' }
      })
    }

    const { rows } = await pool.query(
      `SELECT id, name, email, role, password_hash, is_active,
              must_change_password, temporary_password_expires_at
       FROM users WHERE email = $1`,
      [email.trim().toLowerCase()]
    )

    const user = rows[0]
    if (!user?.is_active || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' }
      })
    }

    const expiresAt = new Date(user.temporary_password_expires_at).getTime()
    if (user.must_change_password && (!expiresAt || expiresAt <= Date.now())) {
      return res.status(403).json({
        error: {
          code: 'TEMPORARY_PASSWORD_EXPIRED',
          message: 'Your temporary password expired. Contact your administrator.'
        }
      })
    }

    await promisify(req.session.regenerate).call(req.session)
    req.session.userId = user.id
    await promisify(req.session.save).call(req.session)

    res.json({ user: publicUser(user) })
  })

  router.get('/me', requireAuth(pool), (req, res) => {
    res.json({ user: req.user })
  })

  router.post('/logout', async (req, res) => {
    await promisify(req.session.destroy).call(req.session)
    res.clearCookie(sessionCookieName, { path: '/' })
    res.sendStatus(204)
  })

  return router
}