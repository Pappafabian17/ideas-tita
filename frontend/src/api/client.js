const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const TOKEN_KEY = 'ideastita_admin_token'

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
  window.dispatchEvent(new Event('admin-token-changed'))
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
  window.dispatchEvent(new Event('admin-token-changed'))
}

export class ApiError extends Error {
  constructor(status, detail) {
    const fields = { name: 'Nombre', price: 'Precio', category: 'Categoría', image_url: 'Imagen' }
    const messages = { name: 'Ingresá un nombre con contenido.', price: 'Ingresá un precio válido mayor o igual a cero.', category: 'Seleccioná una categoría válida.', image_url: 'Ingresá una dirección de imagen válida.' }
    const errors = Array.isArray(detail) ? detail.map((item) => {
      const field = item.loc?.at(-1)
      const path = item.loc?.filter((part) => part !== 'body' && part !== 'data').join('.') || ''
      const message = messages[field] || (item.msg?.startsWith('Value error, ') ? item.msg.slice(13) : 'Revisá este valor y su longitud.')
      return { field, path, message }
    }) : []
    super(errors.length ? errors.map(({ field, message }) => `${fields[field] || 'Dato'}: ${message}`).join(' ') : typeof detail === 'string' ? detail : 'No se pudo completar la operación.')
    this.status = status
    this.fieldErrors = errors
  }
}

async function request(path, { method = 'GET', body, isFormData = false, authenticated = true, signal, binary = false } = {}) {
  const headers = {}
  const token = authenticated ? getToken() : null
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (body && !isFormData) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
    signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, 'No pudimos conectar con el servidor. Revisá tu conexión y reintentá.')
  }

  if (!res.ok) {
    let detail = 'No se pudo completar la operación. Reintentá en unos momentos.'
    try {
      const data = await res.json()
      detail = data.detail || detail
    } catch {
      // response body wasn't JSON, keep statusText
    }
    if (res.status === 401 && authenticated && getToken() === token) {
      clearToken()
      window.dispatchEvent(new Event('admin-session-expired'))
    }
    throw new ApiError(res.status, detail)
  }

  if (res.status === 204) return null
  if (binary) return res.blob()
  try {
    return await res.json()
  } catch {
    throw new ApiError(0, 'No pudimos confirmar la respuesta del servidor. Consultá lo guardado antes de reintentar.')
  }
}

export function resolveImageUrl(path) {
  if (!path) return null
  if (path.startsWith('blob:')) return path
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API_URL}${path}`
}

// El listado admin (GET /api/products/) puede traer image_url (externa) o
// image_path (ruta de disco cruda tipo "backend/uploads/x.jpg"); el listado
// público ya devuelve siempre una image_url lista para usar.
export function resolveProductImage(product) {
  if (product.image_url) return resolveImageUrl(product.image_url)
  if (product.image_path) {
    const filename = product.image_path.split(/[\\/]/).pop()
    return resolveImageUrl(`/uploads/${filename}`)
  }
  return null
}

export const apiClient = {
  get: (path, opts = {}) => request(path, opts),
  post: (path, body, opts = {}) => request(path, { method: 'POST', body, ...opts }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
}
