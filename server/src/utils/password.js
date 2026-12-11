import bcrypt from 'bcrypt'
import { randomInt } from 'node:crypto'

// bcrypt only reads the first 72 bytes of a password and silently ignores the rest.
const MAX_PASSWORD_BYTES = 72
const MIN_PASSWORD_LENGTH = 10
const TEMP_PASSWORD_LENGTH = 12
// Letters and digits without look-alikes (0 O o 1 l I), because people read this from an email.
const TEMP_PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
const DEFAULT_COST = 12
const DEFAULT_TTL_HOURS = 72

// Settings are read on every call, not at import time, so tests can change them.
function getCost() {
  const cost = Number(process.env.BCRYPT_COST)
  return Number.isInteger(cost) && cost >= 4 && cost <= 31 ? cost : DEFAULT_COST
}

function getTtlHours() {
  const hours = Number(process.env.TEMP_PASSWORD_TTL_HOURS)
  return Number.isFinite(hours) && hours > 0 ? hours : DEFAULT_TTL_HOURS
}

function isWithinByteLimit(plain) {
  return Buffer.byteLength(plain, 'utf8') <= MAX_PASSWORD_BYTES
}

// The one place that decides what a valid new password is.
export function validateNewPassword(plain) {
  if (typeof plain !== 'string') return { ok: false, reason: 'NOT_A_STRING' }
  if (plain.length < MIN_PASSWORD_LENGTH) return { ok: false, reason: 'TOO_SHORT' }
  if (!isWithinByteLimit(plain)) return { ok: false, reason: 'TOO_LONG' }
  return { ok: true }
}

// Callers should run validateNewPassword first. This throws as a safety net.
export async function hashPassword(plain) {
  if (typeof plain !== 'string' || !isWithinByteLimit(plain)) {
    throw new Error('Invalid password input')
  }
  return bcrypt.hash(plain, getCost())
}

// Never throws: any bad input or bad stored hash simply means "not a match".
export async function verifyPassword(plain, hash) {
  if (typeof plain !== 'string' || typeof hash !== 'string') return false
  if (!isWithinByteLimit(plain)) return false
  try {
    return await bcrypt.compare(plain, hash)
  } catch {
    return false
  }
}

export function generateTemporaryPassword() {
  let password = ''
  for (let i = 0; i < TEMP_PASSWORD_LENGTH; i++) {
    password += TEMP_PASSWORD_ALPHABET[randomInt(TEMP_PASSWORD_ALPHABET.length)]
  }
  return password
}

export function getTemporaryExpiry() {
  return new Date(Date.now() + getTtlHours() * 60 * 60 * 1000)
}
