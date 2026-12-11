// api.js
export async function api(path, { method = 'GET', body } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  })

  if (response.status === 204) return

  const data = await response.json()
  if (!response.ok) {
    const error = new Error(data.error?.message ?? 'Request failed.')
    error.status = response.status
    throw error
  }

  return data
}