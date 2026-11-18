const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export async function login(username, password) {
  const body = new URLSearchParams({ username, password })
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })

  if (!res.ok) {
    let detail = 'Usuario o contraseña incorrectos'
    try {
      const data = await res.json()
      detail = data.detail || detail
    } catch {
      // response body wasn't JSON, keep default detail
    }
    throw new Error(detail)
  }

  return res.json()
}
