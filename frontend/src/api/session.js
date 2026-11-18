import { apiClient, getToken } from './client'

let snapshot = { status: 'checking', message: '' }
let generation = 0
const listeners = new Set()
function publish(value) {
  snapshot = value
  listeners.forEach((listener) => listener())
}
export const subscribeSession = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const getSession = () => snapshot

window.addEventListener('admin-token-changed', () => {
  generation++
  publish({ status: getToken() ? 'checking' : 'anonymous', message: '' })
})
window.addEventListener('admin-session-expired', () => {
  publish({ status: 'anonymous', message: 'Tu sesión venció. Iniciá sesión nuevamente. Los cambios sin publicar no se conservaron.' })
})
window.addEventListener('storage', (event) => {
  if (event.key === 'ideastita_admin_token' || event.key === null) checkSession()
})

export async function checkSession() {
  const current = ++generation
  if (!getToken()) {
    publish({ status: 'anonymous', message: snapshot.message })
    return
  }
  publish({ status: 'checking', message: '' })
  try {
    const user = await apiClient.get('/api/auth/me')
    if (current === generation) publish({ status: 'authenticated', user, message: '' })
  } catch (error) {
    if (current === generation) publish({ status: 'error', message: error.message })
  }
}
