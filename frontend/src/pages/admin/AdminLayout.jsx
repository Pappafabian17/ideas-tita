import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { clearToken } from '../../api/client'
import { checkSession, getSession, subscribeSession } from '../../api/session'
import './admin.css'

function AdminLayout() {
  const navigate = useNavigate()
  const session = useSyncExternalStore(subscribeSession, getSession)
  const [checked, setChecked] = useState(false)
  useEffect(() => {
    let active = true
    checkSession().finally(() => { if (active) setChecked(true) })
    return () => { active = false }
  }, [])

  if (!checked) return <p role="status" className="p-6">Comprobando sesión...</p>
  if (session.status === 'anonymous') {
    return <Navigate to="/admin/login" replace state={{ message: session.message }} />
  }
  if (session.status === 'checking') {
    return <p role="status" className="p-6">Comprobando sesión...</p>
  }
  if (session.status === 'error') {
    return <div className="p-6"><p role="alert">{session.message}</p><button onClick={checkSession}>Reintentar</button></div>
  }

  function handleLogout() {
    if (!window.dispatchEvent(new Event('admin-before-logout', { cancelable: true }))) return
    clearToken()
    navigate('/admin/login')
  }

  return (
    <div className="admin-ui min-h-screen">
      <header className="admin-header">
        <div className="admin-header-inner">
          <div><strong>Ideas Tita</strong><span>Administración</span></div>
          <button onClick={handleLogout} className="admin-button">Cerrar sesión</button>
        </div>
        <nav aria-label="Administración" className="admin-nav">
          <NavLink to="/admin/productos">Productos</NavLink>
          <NavLink to="/admin/categorias">Categorías</NavLink>
          <NavLink to="/admin/recetas">Recetas</NavLink>
          <NavLink to="/admin/contenido">Contenido del sitio</NavLink>
        </nav>
      </header>
      <Outlet />
    </div>
  )
}

export default AdminLayout
