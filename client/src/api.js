const apiBase = import.meta.env.VITE_API_URL || ''

async function send(path, options = {}, retry = true) {
  const headers = new Headers(options.headers || {})
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  const response = await fetch(`${apiBase}/api${path}`, {
    ...options,
    headers,
    credentials: 'include',
    body: options.body && !(options.body instanceof FormData) ? JSON.stringify(options.body) : options.body
  })
  if (response.status === 401 && retry && !['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'].includes(path)) {
    const refreshed = await fetch(`${apiBase}/api/auth/refresh`, { method: 'POST', credentials: 'include' })
    if (refreshed.ok) return send(path, options, false)
  }
  if (response.status === 204) return null
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.error || 'That request did not work. Try again.')
    error.status = response.status
    error.code = data.code
    throw error
  }
  return data
}

export const api = {
  get: path => send(path),
  post: (path, body) => send(path, { method: 'POST', body }),
  patch: (path, body) => send(path, { method: 'PATCH', body }),
  delete: path => send(path, { method: 'DELETE' })
}

export function queryString(values) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    if (value !== '' && value !== false && value != null) query.set(key, Array.isArray(value) ? value.join(',') : String(value))
  }
  return query.toString()
}
