import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { login } from '../../api/auth'
import { setToken } from '../../api/client'
import './admin.css'

function AdminLogin() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const data = await login(username, password)
      setToken(data.access_token)
      navigate('/admin/productos')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-ui min-h-screen flex items-center justify-center px-margin-mobile">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-surface-card p-space-xl rounded-2xl shadow-md border border-lavender-border flex flex-col gap-space-md"
      >
        <h1 className="font-headline-sm text-headline-sm text-plum-deep font-serif text-center">
          Panel de Administración
        </h1>

        <div className="flex flex-col gap-1">
          <label className="font-label-md text-label-md text-plum-deep" htmlFor="username">
            Usuario
          </label>
          <input
            id="username"
            autoComplete="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="px-3 py-2 rounded-xl border border-lavender-border focus:outline-none focus:ring-2 focus:ring-[#E1BEE7]"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-label-md text-label-md text-plum-deep" htmlFor="password">
            Contraseña
          </label>
          <input
            id="password"
            autoComplete="current-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="px-3 py-2 rounded-xl border border-lavender-border focus:outline-none focus:ring-2 focus:ring-[#E1BEE7]"
          />
        </div>

        {location.state?.message && <p role="status">{location.state.message}</p>}
        {error && <p role="alert" className="font-body-sm text-body-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="admin-button admin-primary mt-space-sm"
        >
          {submitting ? 'Ingresando...' : 'Ingresar'}
        </button>
      </form>
    </div>
  )
}

export default AdminLogin
