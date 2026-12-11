import assert from 'node:assert/strict'
import test from 'node:test'
import {
  generateTemporaryPassword,
  getTemporaryExpiry,
  hashPassword,
  validateNewPassword,
  verifyPassword
} from '../src/utils/password.js'

// Lowest bcrypt cost keeps the suite fast. Settings are read on each call.
process.env.BCRYPT_COST = '4'

const GOOD_PASSWORD = 'correct-horse-battery'

test('hashPassword produces a salted bcrypt hash, not the plain password', async () => {
  const first = await hashPassword(GOOD_PASSWORD)
  const second = await hashPassword(GOOD_PASSWORD)
  assert.notEqual(first, GOOD_PASSWORD)
  assert.match(first, /^\$2[aby]\$04\$/)
  assert.equal(first.length, 60)
  assert.notEqual(first, second)
})

test('hashPassword rejects non-strings and passwords over 72 bytes', async () => {
  await assert.rejects(hashPassword(null))
  await assert.rejects(hashPassword(12345678901))
  await assert.rejects(hashPassword('a'.repeat(73)))
  // 40 characters but 80 bytes
  await assert.rejects(hashPassword('é'.repeat(40)))
})

test('verifyPassword accepts the right password and rejects a wrong one', async () => {
  const hash = await hashPassword(GOOD_PASSWORD)
  assert.equal(await verifyPassword(GOOD_PASSWORD, hash), true)
  assert.equal(await verifyPassword('wrong-password-here', hash), false)
  assert.equal(await verifyPassword(GOOD_PASSWORD.toUpperCase(), hash), false)
})

test('verifyPassword returns false instead of throwing on bad input', async () => {
  const hash = await hashPassword(GOOD_PASSWORD)
  assert.equal(await verifyPassword(GOOD_PASSWORD, null), false)
  assert.equal(await verifyPassword(GOOD_PASSWORD, undefined), false)
  assert.equal(await verifyPassword(GOOD_PASSWORD, ''), false)
  assert.equal(await verifyPassword(GOOD_PASSWORD, 'not-a-bcrypt-hash'), false)
  assert.equal(await verifyPassword(null, hash), false)
  assert.equal(await verifyPassword(undefined, hash), false)
  assert.equal(await verifyPassword('é'.repeat(40), hash), false)
})

test('validateNewPassword enforces type, minimum length and the 72-byte limit', () => {
  assert.deepEqual(validateNewPassword(null), { ok: false, reason: 'NOT_A_STRING' })
  assert.deepEqual(validateNewPassword(123456789012), { ok: false, reason: 'NOT_A_STRING' })
  assert.deepEqual(validateNewPassword('a'.repeat(9)), { ok: false, reason: 'TOO_SHORT' })
  assert.deepEqual(validateNewPassword('a'.repeat(10)), { ok: true })
  assert.deepEqual(validateNewPassword('a'.repeat(72)), { ok: true })
  assert.deepEqual(validateNewPassword('a'.repeat(73)), { ok: false, reason: 'TOO_LONG' })
  // 40 characters is under 72 characters, but 80 bytes
  assert.deepEqual(validateNewPassword('é'.repeat(40)), { ok: false, reason: 'TOO_LONG' })
})

test('generateTemporaryPassword is long enough, avoids look-alikes and is unique', () => {
  const seen = new Set()
  for (let i = 0; i < 1000; i++) {
    const password = generateTemporaryPassword()
    assert.equal(password.length, 12)
    assert.match(password, /^[A-HJ-NP-Za-km-np-z2-9]+$/)
    assert.equal(validateNewPassword(password).ok, true)
    seen.add(password)
  }
  assert.equal(seen.size, 1000)
})

test('getTemporaryExpiry is in the future by the configured hours', () => {
  const originalTtl = process.env.TEMP_PASSWORD_TTL_HOURS
  t_setTtl('2')
  const before = Date.now()
  const expiry = getTemporaryExpiry()
  const after = Date.now()
  const twoHours = 2 * 60 * 60 * 1000
  assert.ok(expiry instanceof Date)
  assert.ok(expiry.getTime() >= before + twoHours)
  assert.ok(expiry.getTime() <= after + twoHours)

  for (const bad of ['', 'abc', '0', '-5']) {
    t_setTtl(bad)
    const fallback = getTemporaryExpiry().getTime() - Date.now()
    assert.ok(Math.abs(fallback - 72 * 60 * 60 * 1000) < 5000, `fallback to 72 hours for "${bad}"`)
  }

  if (originalTtl === undefined) delete process.env.TEMP_PASSWORD_TTL_HOURS
  else process.env.TEMP_PASSWORD_TTL_HOURS = originalTtl
})

test('an invalid BCRYPT_COST falls back to a safe default instead of failing', async () => {
  process.env.BCRYPT_COST = 'banana'
  try {
    const hash = await hashPassword(GOOD_PASSWORD)
    assert.match(hash, /^\$2[aby]\$12\$/)
  } finally {
    process.env.BCRYPT_COST = '4'
  }
})

function t_setTtl(value) {
  process.env.TEMP_PASSWORD_TTL_HOURS = value
}
