import pg from 'pg'
import { createApp } from './app.js'

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 2000
})

pool.on('error', () => {
  console.error('Idle database connection failed')
})

const app = createApp({ pool })
const port = Number(process.env.PORT ?? 3000)

app.listen(port, 'localhost', () => {
  console.log('Tntra Pulse API listening on localhost port ' + port)
})
