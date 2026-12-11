import session from 'express-session'
import connectPgSimple from 'connect-pg-simple'

const PgSessionStore = connectPgSimple(session)

export const sessionCookieName = 'tntra.sid'

export function createSessionMiddleware({ pool, secret, secure = false }) {
  if (!secret) throw new Error('SESSION_SECRET is required')

  return session({
    name: sessionCookieName,
    secret,
    store: new PgSessionStore({ pool, tableName: 'user_sessions' }),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      maxAge: 8 * 60 * 60 * 1000
    }
  })
}

export async function revokeUserSessions(db, userId) {
  await db.query(
    `DELETE FROM user_sessions WHERE sess ->> 'userId' = $1`,
    [String(userId)]
  )
}