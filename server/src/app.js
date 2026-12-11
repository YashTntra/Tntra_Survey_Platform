import express from 'express'
import { createAuthRouter } from './routes/auth.routes.js'
import { errorMiddleware } from './middleware/error.middleware.js'

export function createApp({ pool, sessionMiddleware, verifyPassword }) {
  const app = express()

  app.use(express.json())

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' })
  })

  app.get('/api/ready', async (req, res) => {
    try {
      await pool.query('SELECT 1')
      res.json({ status: 'ready' })
    } catch {
      res.status(503).json({
        error: {
          code: 'DATABASE_UNAVAILABLE',
          message: 'Database unavailable'
        }
      })
    }
  })

  if (sessionMiddleware && verifyPassword) {
    app.use('/api', sessionMiddleware)
    app.use('/api/auth', createAuthRouter({ pool, verifyPassword }))
  }

  app.use((req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Route not found' }
    })
  })

  app.use(errorMiddleware)

  return app
}