export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    mustChangePassword: user.must_change_password
  }
}

export function requireAuth(pool) {
  return async (req, res, next) => {
    const userId = req.session?.userId

    if (userId == null) {
      return res.status(401).json({
        error: { code: 'AUTH_REQUIRED', message: 'Please sign in.' }
      })
    }

    const { rows } = await pool.query(
      `SELECT id, name, email, role, is_active, must_change_password
       FROM users WHERE id = $1`,
      [userId]
    )

    if (!rows[0]?.is_active) {
      return res.status(401).json({
        error: { code: 'AUTH_REQUIRED', message: 'Please sign in.' }
      })
    }

    req.user = publicUser(rows[0])
    next()
  }
}

export function requirePasswordChanged(req, res, next) {
  if (req.user.mustChangePassword) {
    return res.status(403).json({
      error: {
        code: 'PASSWORD_CHANGE_REQUIRED',
        message: 'Set a new password first.'
      }
    })
  }

  next()
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'You do not have access.' }
      })
    }

    next()
  }
}