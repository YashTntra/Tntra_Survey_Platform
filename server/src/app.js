import express from 'express'

export function createApp({ pool }) {
  const app = express()
  app.use(express.json())

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
  app.get('/api/ready', async (req, res) => {
    try {
      await pool.query('SELECT 1')
      res.json({ status: 'ready' })
    } catch {
      res.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'Database unavailable' } })
    }
  })

  app.use((req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } })
  })

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Invalid JSON body' } })
    }
    if (error.type === 'entity.too.large') {
      return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body too large' } })
    }
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error' } })
  })

  return app
}
