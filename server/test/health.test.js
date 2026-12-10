import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import { createApp } from '../src/app.js'

test('API health, database readiness and missing routes', async t => {
  const pool = { query: async () => {} }
  const server = createApp({ pool }).listen(0, '127.0.0.1')
  t.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve())
  }))
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  const health = await fetch(base + '/api/health')
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { status: 'ok' })
  const ready = await fetch(base + '/api/ready')
  assert.equal(ready.status, 200)
  assert.deepEqual(await ready.json(), { status: 'ready' })

  pool.query = async () => { throw new Error('Connection failed') }
  const unavailable = await fetch(base + '/api/ready')
  assert.equal(unavailable.status, 503)
  assert.equal((await unavailable.json()).error.code, 'DATABASE_UNAVAILABLE')

  const missing = await fetch(base + '/api/missing')
  assert.equal(missing.status, 404)
  assert.equal((await missing.json()).error.code, 'NOT_FOUND')
})
