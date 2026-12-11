import assert from 'node:assert/strict'
import test from 'node:test'
import { buildInvitationMessage, sendInvitation } from '../src/utils/email.js'

const input = () => ({
  to: 'test.user1@tntra.io',
  name: 'Test User',
  temporaryPassword: 'Abc23Xyz45Qr',
  expiresAt: new Date('2030-01-01T00:00:00Z')
})

function withEnv(values, fn) {
  const saved = {}
  for (const key of Object.keys(values)) saved[key] = process.env[key]
  Object.assign(process.env, values)
  const restore = () => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
  return Promise.resolve(fn()).finally(restore)
}

test('console transport reports delivered and logs status without the password', () =>
  withEnv({ EMAIL_TRANSPORT: 'console', EMAIL_CONSOLE_SHOW_PASSWORD: undefined, NODE_ENV: 'test' }, async () => {
    const logged = []
    const result = await sendInvitation(input(), { log: line => logged.push(line) })
    assert.deepEqual(result, { delivered: true, transport: 'console' })
    assert.equal(logged.length, 1)
    assert.match(logged[0], /test\.user1@tntra\.io/)
    assert.doesNotMatch(logged.join('\n'), /Abc23Xyz45Qr/)
  }))

test('console transport only shows the message when asked, and never in production', async () => {
  await withEnv({ EMAIL_TRANSPORT: 'console', EMAIL_CONSOLE_SHOW_PASSWORD: 'true', NODE_ENV: 'development' }, async () => {
    const logged = []
    await sendInvitation(input(), { log: line => logged.push(line) })
    assert.match(logged.join('\n'), /Abc23Xyz45Qr/)
  })
  await withEnv({ EMAIL_TRANSPORT: 'console', EMAIL_CONSOLE_SHOW_PASSWORD: 'true', NODE_ENV: 'production' }, async () => {
    const logged = []
    await sendInvitation(input(), { log: line => logged.push(line) })
    assert.doesNotMatch(logged.join('\n'), /Abc23Xyz45Qr/)
  })
})

test('a transport that throws gives delivered false and never throws', () =>
  withEnv({ EMAIL_TRANSPORT: 'broken' }, async () => {
    const transports = { broken: async () => { throw new Error('SMTP down, password Abc23Xyz45Qr') } }
    const result = await sendInvitation(input(), { transports, log: () => {} })
    assert.deepEqual(result, { delivered: false, transport: 'broken', error: 'DELIVERY_FAILED' })
    assert.doesNotMatch(JSON.stringify(result), /Abc23Xyz45Qr/)
  }))

test('an unknown transport is reported, not ignored', () =>
  withEnv({ EMAIL_TRANSPORT: 'carrier-pigeon' }, async () => {
    const result = await sendInvitation(input(), { log: () => {} })
    assert.deepEqual(result, { delivered: false, transport: 'carrier-pigeon', error: 'UNKNOWN_TRANSPORT' })
  }))

test('invalid input is reported as delivered false', async () => {
  for (const bad of [undefined, null, {}, { ...input(), to: '' }, { ...input(), temporaryPassword: '' }, { ...input(), expiresAt: 'tomorrow' }, { ...input(), expiresAt: new Date('nope') }]) {
    const result = await sendInvitation(bad, { log: () => {} })
    assert.equal(result.delivered, false)
    assert.equal(result.error, 'INVALID_INPUT')
  }
})

test('the message contains the recipient, expiry and temporary password', () => {
  const message = buildInvitationMessage(input())
  assert.equal(message.to, 'test.user1@tntra.io')
  assert.match(message.text, /Test User/)
  assert.match(message.text, /Abc23Xyz45Qr/)
  assert.match(message.text, /2030/)
})
