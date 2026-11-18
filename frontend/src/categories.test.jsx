import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, MemoryRouter, RouterProvider } from 'react-router-dom'
import { categoriesApi } from './categories/api'
import { categoryFixtures } from './categories/testFixtures'
import { apiClient, ApiError, clearToken, setToken } from './api/client'
import { checkSession } from './api/session'
import AdminCategories from './pages/admin/AdminCategories'
import ProductForm from './pages/admin/ProductForm'
import PublicSiteView from './pages/PublicSiteView'
import defaults from '../../backend/app/site_content_defaults.json'

beforeEach(async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ username: 'admin' }) }))
  setToken('valid'); await checkSession()
  vi.spyOn(categoriesApi, 'list').mockResolvedValue(structuredClone(categoryFixtures))
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); clearToken() })
function panel() {
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <AdminCategories /> }])} />)
}
async function edit() {
  panel(); await screen.findByText(categoryFixtures[0].name)
  await userEvent.click(screen.getAllByRole('button', { name: 'Editar', exact: true })[0])
  const name = screen.getByLabelText('Nombre de la categoría')
  await userEvent.clear(name); await userEvent.type(name, 'Mi edición')
  return name
}

it('crea una sola vez mientras espera y confirma sólo después de guardar', async () => {
  let finish
  const create = vi.spyOn(categoriesApi, 'create').mockReturnValue(new Promise((resolve) => { finish = resolve }))
  panel()
  await userEvent.click(screen.getByRole('button', { name: 'Nueva categoría' }))
  await userEvent.type(screen.getByLabelText('Nombre de la categoría'), 'Tartas')
  await userEvent.dblClick(screen.getByRole('button', { name: 'Guardar categoría' }))
  expect(create).toHaveBeenCalledTimes(1)
  expect(screen.queryByText(/Categoría guardada/)).not.toBeInTheDocument()
  await act(async () => finish({ id: 'new' }))
  expect(await screen.findByText(/Categoría guardada/)).toBeInTheDocument()
})

it.each([422, 409, 503, 0])('conserva campos ante %s y permite recarga explícita', async (status) => {
  vi.spyOn(categoriesApi, 'update').mockRejectedValue(new ApiError(status, status === 422 ? [{ loc: ['body', 'name'] }] : 'Conflicto de categoría'))
  const input = await edit()
  await userEvent.click(screen.getByRole('button', { name: 'Guardar categoría' }))
  await screen.findByRole('alert')
  expect(input).toHaveValue('Mi edición')
  expect(screen.queryByText(/Categoría guardada/)).not.toBeInTheDocument()
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  categoriesApi.list.mockResolvedValue([{ ...categoryFixtures[0], name: 'Otra pestaña', revision: 3 }])
  await userEvent.click(screen.getByRole('button', { name: 'Recargar categoría' }))
  await waitFor(() => expect(input).toHaveValue('Otra pestaña'))
  expect(screen.getByRole('button', { name: 'Guardar categoría' })).toBeDisabled()
})

it('cancelar requiere descartar y no guarda; un alta incierta exige revisar listado', async () => {
  const create = vi.spyOn(categoriesApi, 'create').mockRejectedValue(new ApiError(0, 'network'))
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  panel(); await userEvent.click(screen.getByRole('button', { name: 'Nueva categoría' }))
  await userEvent.type(screen.getByLabelText('Nombre de la categoría'), 'Tartas')
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(screen.getByLabelText('Nombre de la categoría')).toHaveValue('Tartas')
  expect(create).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Guardar categoría' }))
  await screen.findByRole('alert')
  expect(screen.getByRole('button', { name: 'Guardar categoría' })).toBeDisabled()
  confirm.mockReturnValue(true)
  await userEvent.click(screen.getByRole('button', { name: 'Volver al listado' }))
  expect(screen.queryByLabelText('Nombre de la categoría')).not.toBeInTheDocument()
})

it('selector conserva ID al renombrar y bloquea guardado si falla la carga sin usar valores fijos', async () => {
  categoriesApi.list.mockRejectedValueOnce(new ApiError(503, 'offline')).mockResolvedValue([...categoryFixtures, { ...categoryFixtures[0], id: 'new-id', name: 'Tartas renombradas' }])
  const saved = vi.fn()
  const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ id: 'p' })
  render(<MemoryRouter><ProductForm product={{ id: 'p', name: 'Limón', price: 10, category: 'new-id', tags: [] }} onSaved={saved} onCancel={() => {}} /></MemoryRouter>)
  await screen.findByText(/No pudimos cargar las categorías/)
  expect(screen.getByRole('button', { name: 'Guardar', exact: true })).toBeDisabled()
  expect(screen.queryByRole('option', { name: categoryFixtures[0].name })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /Reintentar categorías/ }))
  await screen.findByRole('option', { name: 'Tartas renombradas' })
  expect(screen.getByLabelText('Categoría')).toHaveValue('new-id')
  expect(screen.getByLabelText('Nombre')).toHaveValue('Limón')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar', exact: true }))
  await waitFor(() => expect(saved).toHaveBeenCalled())
  expect(put.mock.calls[0][1].category).toBe('new-id')
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Categoría' }), 'budin')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar', exact: true }))
  await waitFor(() => expect(put).toHaveBeenCalledTimes(2))
  expect(put.mock.calls[1][1].category).toBe('budin')
})

it('catálogo genera secciones y enlaces del registro conservando anclas históricas y textos literales', async () => {
  const tartas = { ...categoryFixtures[0], id: 'abc', anchor: 'categoria-abc', name: 'Tartas <b>nuevas</b>', navigationLabel: 'Tartas', emptyText: 'Sin tartas todavía' }
  categoriesApi.list.mockResolvedValue([tartas, ...categoryFixtures])
  vi.spyOn(apiClient, 'get').mockResolvedValue([])
  render(<MemoryRouter><PublicSiteView content={defaults} /></MemoryRouter>)
  await screen.findByRole('heading', { name: tartas.name })
  expect(await screen.findByText(tartas.emptyText)).toBeInTheDocument()
  const sections = [...document.querySelectorAll('section[id]')].map((node) => node.id)
  expect(sections.indexOf('categoria-abc')).toBeLessThan(sections.indexOf('carta-budines'))
  expect(document.getElementById('cosas-dulces')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Catálogo', exact: true }))
  const menu = screen.getByRole('navigation', { name: 'Categorías del catálogo' })
  const link = within(menu).getByRole('link', { name: 'Tartas', exact: true })
  expect(link).toHaveAttribute('href', '#categoria-abc')
  expect(link).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  expect(screen.getByRole('button', { name: 'Catálogo', exact: true })).toHaveFocus()
})

it('error del registro no inventa categorías y reintenta', async () => {
  categoriesApi.list.mockRejectedValueOnce(new ApiError(503, 'offline')).mockResolvedValue(categoryFixtures)
  vi.spyOn(apiClient, 'get').mockResolvedValue([])
  render(<MemoryRouter><PublicSiteView content={defaults} /></MemoryRouter>)
  await screen.findByRole('alert')
  expect(document.getElementById('carta-budines')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /Reintentar categorías/ }))
  expect(await screen.findByRole('heading', { name: categoryFixtures[0].name })).toBeInTheDocument()
})

it('navegar con cambios permite seguir editando o descartar explícitamente', async () => {
  render(<RouterProvider router={createMemoryRouter([
    { path: '/', element: <><Link to="/other">Productos</Link><AdminCategories /></> },
    { path: '/other', element: <p>Destino</p> },
  ])} />)
  await userEvent.click(screen.getByRole('button', { name: 'Nueva categoría' }))
  await userEvent.type(screen.getByLabelText('Nombre de la categoría'), 'Pendiente')
  await userEvent.click(screen.getByRole('link', { name: 'Productos' }))
  await screen.findByRole('dialog')
  expect(screen.getByRole('button', { name: 'Seguir editando' })).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Nombre de la categoría')).toHaveValue('Pendiente')
  await userEvent.click(screen.getByRole('link', { name: 'Productos' }))
  await userEvent.click(screen.getByRole('button', { name: 'Descartar y salir' }))
  expect(await screen.findByText('Destino')).toBeInTheDocument()
})
