// Invitation sending behind one swappable function.
// Callers (Dev 2's create-user, resend-invite) only ever see the result object:
//   { delivered: true, transport } or { delivered: false, transport, error }
// sendInvitation never throws, so a delivery problem can't turn a created account into a 500.

export function buildInvitationMessage({ to, name, temporaryPassword, expiresAt }) {
  const expires = expiresAt.toUTCString()
  return {
    to,
    subject: 'Your Tntra Pulse account',
    text: [
      'Hello ' + name + ',',
      '',
      'An account has been created for you on Tntra Pulse.',
      'Temporary password: ' + temporaryPassword,
      'It expires on ' + expires + '.',
      '',
      'Sign in with your email and this password. You will be asked to choose a new password.'
    ].join('\n')
  }
}

// Development transport: nothing is sent. By default only the status is logged, never the password.
// EMAIL_CONSOLE_SHOW_PASSWORD=true prints the message to your own terminal, and is ignored in production.
async function consoleTransport(message, { log }) {
  const showMessage = process.env.EMAIL_CONSOLE_SHOW_PASSWORD === 'true' && process.env.NODE_ENV !== 'production'
  log('[email:console] invitation for ' + message.to + ' (not sent, console transport)')
  if (showMessage) log(message.text)
}

const defaultTransports = { console: consoleTransport }

function isValidInput(input) {
  return Boolean(input)
    && typeof input.to === 'string' && input.to.length > 0
    && typeof input.name === 'string'
    && typeof input.temporaryPassword === 'string' && input.temporaryPassword.length > 0
    && input.expiresAt instanceof Date && !Number.isNaN(input.expiresAt.getTime())
}

// options.transports and options.log exist so tests can inject fakes.
export async function sendInvitation(input, options = {}) {
  const transportName = process.env.EMAIL_TRANSPORT || 'console'
  const transports = options.transports ?? defaultTransports
  const log = options.log ?? console.log

  if (!isValidInput(input)) {
    return { delivered: false, transport: transportName, error: 'INVALID_INPUT' }
  }
  const transport = transports[transportName]
  if (!transport) {
    return { delivered: false, transport: transportName, error: 'UNKNOWN_TRANSPORT' }
  }
  try {
    await transport(buildInvitationMessage(input), { log, from: process.env.EMAIL_FROM })
    return { delivered: true, transport: transportName }
  } catch {
    // The error text is deliberately not returned: it could contain the message or credentials.
    return { delivered: false, transport: transportName, error: 'DELIVERY_FAILED' }
  }
}
