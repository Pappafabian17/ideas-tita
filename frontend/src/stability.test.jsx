import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { apiClient, ApiError, getToken, setToken, clearToken } from './api/client'
import { checkSession, getSession } from './api/session'
import AdminLayout from './pages/admin/AdminLayout'
import AdminLogin from './pages/admin/AdminLogin'
import AdminProducts from './pages/admin/AdminProducts'
import ProductForm from './pages/admin/ProductForm'
import BudinesSection from './components/public/BudinesSection'
import CosasDulcesSection from './components/public/CosasDulcesSection'
import Header from './components/public/Header'
import { useProducts } from './hooks/useProducts'
import defaults from '../../backend/app/site_content_defaults.json'
import { SiteContentContext } from './content/context'
import { CategoriesContext } from './categories/context'
import { categoriesApi } from './categories/api'
import { categoryFixtures } from './categories/testFixtures'

const product = { id: '123', name: 'Budín', category: 'budin', price: 100, tags: [] }
const response = (status, data) => ({ ok: status >= 200 && status < 300, status, json: async () => data })
beforeEach(() => { clearToken(); vi.stubGlobal('fetch', vi.fn()); vi.spyOn(categoriesApi, 'list').mockResolvedValue(categoryFixtures) })
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('sesión comprobada', () => {
  function panel() {
    return render(<MemoryRouter initialEntries={['/admin/productos']}><Routes>
      <Route path="/admin" element={<AdminLayout />}><Route path="productos" element={<><p>Gestión habilitada</p><button onClick={() => apiClient.post('/api/products/', {}).catch(() => {})}>Operar</button></>} /></Route>
      <Route path="/admin/login" element={<AdminLogin />} />
    </Routes></MemoryRouter>)
  }
  it('rechaza acceso directo con token inválido y explica la expiración', async () => {
    setToken('invalid')
    fetch.mockResolvedValue(response(401, { detail: 'Unauthorized' }))
    panel()
    expect(screen.queryByText('Gestión habilitada')).not.toBeInTheDocument()
    expect(await screen.findByText('Panel de Administración')).toBeInTheDocument()
    expect(getToken()).toBeNull()
    expect(screen.getByText(/Tu sesión venció/)).toBeInTheDocument()
  })
  it('conserva token y bloquea herramientas ante red caída, y permite reintentar', async () => {
    setToken('valid')
    fetch.mockRejectedValueOnce(new TypeError('network')).mockResolvedValue(response(200, { username: 'admin' }))
    panel()
    await screen.findByRole('alert')
    expect(getToken()).toBe('valid')
    expect(screen.queryByText('Gestión habilitada')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Gestión habilitada')).toBeInTheDocument()
  })
  it('un 401 durante una operación vuelve al login', async () => {
    setToken('valid')
    fetch.mockResolvedValueOnce(response(200, { username: 'admin' })).mockResolvedValue(response(401, { detail: 'expired' }))
    panel()
    await userEvent.click(await screen.findByRole('button', { name: 'Operar' }))
    expect(await screen.findByText('Panel de Administración')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })
  it('un 403 no invalida credenciales y una consulta pública no envía token', async () => {
    setToken('valid')
    fetch.mockResolvedValueOnce(response(403, { detail: 'No autorizado' })).mockResolvedValue(response(200, []))
    await expect(apiClient.get('/api/products/')).rejects.toMatchObject({ status: 403 })
    expect(getToken()).toBe('valid')
    await apiClient.get('/api/products/public', { authenticated: false })
    expect(fetch.mock.calls[1][1].headers.Authorization).toBeUndefined()
  })
  it('una comprobación vieja no habilita otra sesión', async () => {
    setToken('old')
    let finish
    fetch.mockReturnValue(new Promise((resolve) => { finish = resolve }))
    const pending = checkSession()
    setToken('new')
    finish(response(200, { username: 'old' }))
    await pending
    expect(getSession().status).toBe('checking')
  })
})

describe('guardado recuperable', () => {
  async function fill() {
    await userEvent.type(screen.getByLabelText('Nombre'), 'Budín')
    await userEvent.type(screen.getByLabelText('Precio'), '100')
  }
  it('reintenta la imagen sobre el ID creado y no repite el alta', async () => {
    const saved = vi.fn()
    const post = vi.spyOn(apiClient, 'post').mockResolvedValueOnce(product)
      .mockRejectedValueOnce(new ApiError(422, 'Imagen inválida')).mockResolvedValueOnce(product)
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue(product)
    render(<ProductForm onSaved={saved} onCancel={() => {}} />)
    await fill()
    await userEvent.upload(screen.getByLabelText(/Imagen/), new File(['image'], 'photo.png', { type: 'image/png' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/datos del producto se guardaron/)
    expect(screen.getByLabelText('Nombre')).toHaveValue('Budín')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(saved).toHaveBeenCalledWith(product))
    expect(post.mock.calls.filter(([path]) => path === '/api/products/')).toHaveLength(1)
    expect(put).toHaveBeenCalledWith('/api/products/123', expect.any(Object))
  })
  it('al salir de un guardado parcial refresca el listado', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce([]).mockResolvedValue([product])
    vi.spyOn(apiClient, 'post').mockResolvedValueOnce(product).mockRejectedValueOnce(new ApiError(422, 'Imagen inválida'))
    render(<AdminProducts />)
    await screen.findByText('Todavía no hay productos cargados.')
    await userEvent.click(screen.getByRole('button', { name: /Nuevo producto/ }))
    await fill()
    await userEvent.upload(screen.getByLabelText(/Imagen/), new File(['bad'], 'bad.png', { type: 'image/png' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await screen.findByRole('alert')
    await userEvent.click(screen.getByRole('button', { name: 'Volver al listado' }))
    expect(await screen.findByText('Budín')).toBeInTheDocument()
    expect(screen.getByText(/datos del producto quedaron guardados/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    expect(screen.getByLabelText('Nombre')).toHaveValue('Budín')
  })
  it('traduce 422, conserva valores y permite corregir antes de guardar', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValueOnce(new ApiError(422, [{ loc: ['body', 'name'] }])).mockResolvedValue(product)
    const saved = vi.fn()
    render(<ProductForm onSaved={saved} onCancel={() => {}} />)
    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Nombre: Ingresá un nombre con contenido.')
    expect(screen.getByLabelText('Precio')).toHaveValue(100)
    await userEvent.clear(screen.getByLabelText('Nombre'))
    await userEvent.type(screen.getByLabelText('Nombre'), 'Nombre corregido')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1))
  })
  it('un alta de resultado desconocido obliga a revisar listado', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(new ApiError(0, 'network'))
    render(<ProductForm onSaved={() => {}} onCancel={() => {}} />)
    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos confirmar')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
  })
})

describe('catálogo y navegación', () => {
  it.each([BudinesSection, CosasDulcesSection])('distingue carga, fallo y vacío después de reintentar', async (component) => {
    const Component = component
    fetch.mockRejectedValueOnce(new TypeError('network')).mockResolvedValue(response(200, []))
    render(<SiteContentContext.Provider value={defaults}><Component category={categoryFixtures[component === BudinesSection ? 0 : 1]} /></SiteContentContext.Provider>)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
    await screen.findByRole('alert')
    expect(screen.queryByText(/Pronto vamos/)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText(/Pronto vamos/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
  it('ignora respuestas obsoletas al cambiar de categoría', async () => {
    let finish
    fetch.mockReturnValueOnce(new Promise((resolve) => { finish = resolve })).mockResolvedValue(response(200, [product]))
    const { result, rerender } = renderHook(({ category }) => useProducts(category), { initialProps: { category: 'budin' } })
    rerender({ category: 'cosa-dulce' })
    await waitFor(() => expect(result.current.products).toHaveLength(1))
    await act(async () => { finish(response(200, [])) })
    expect(result.current.products).toHaveLength(1)
  })
  it('menú operable con Escape, foco, destino y acceso admin', async () => {
    render(<MemoryRouter><SiteContentContext.Provider value={defaults}><CategoriesContext.Provider value={{ categories: categoryFixtures, loading: false, error: null }}><Header /></CategoriesContext.Provider></SiteContentContext.Provider></MemoryRouter>)
    const trigger = screen.getByRole('button', { name: 'Abrir menú' })
    await userEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(screen.getByRole('navigation', { name: 'Navegación móvil' }), { key: 'Escape' })
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(trigger)
    const menu = screen.getByRole('navigation', { name: 'Navegación móvil' })
    await userEvent.click(menu.querySelector('a[href="#carta-budines"]'))
    expect(screen.queryByRole('navigation', { name: 'Navegación móvil' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Administración' })).toHaveAttribute('href', '/admin')
  })
})
