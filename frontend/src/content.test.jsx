import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, MemoryRouter, RouterProvider } from 'react-router-dom'
import defaults from '../../backend/app/site_content_defaults.json'
import { contentApi } from './content/api'
import { apiClient, ApiError, clearToken, setToken } from './api/client'
import { checkSession } from './api/session'
import { buildWhatsAppUrl, buildProductOrderMessage } from './config/siteConfig'
import fields from './content/fields.json'
import { categoriesApi } from './categories/api'
import { categoryFixtures } from './categories/testFixtures'
import AdminContent from './pages/admin/AdminContent'
import PublicSite from './pages/PublicSite'
import PublicSiteView from './pages/PublicSiteView'

const clone = (value) => structuredClone(value)
const initial = () => ({ content: clone(defaults), revision: 1, schema_version: 1, updated_at: '2026-11-02T00:00:00Z' })

beforeEach(async () => {
  vi.spyOn(categoriesApi, 'list').mockResolvedValue(categoryFixtures)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ username: 'admin' }) }))
  setToken('valid')
  await checkSession()
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); clearToken() })

async function editor() {
  vi.spyOn(contentApi, 'read').mockResolvedValue(initial())
  const router = createMemoryRouter([
    { path: '/admin/contenido', element: <><Link to="/admin/productos">Ir a productos</Link><AdminContent /></> },
    { path: '/admin/productos', element: <p>Productos de prueba</p> },
  ], { initialEntries: ['/admin/contenido'] })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { name: 'Contenido del sitio', exact: true })
  return router
}

describe('contenido público', () => {
  it('carga sin token, muestra error sin contacto alternativo y permite reintentar', async () => {
    const publicRead = vi.spyOn(contentApi, 'public').mockRejectedValueOnce(new ApiError(0, 'network')).mockResolvedValue({ content: defaults })
    vi.spyOn(apiClient, 'get').mockResolvedValue([])
    render(<MemoryRouter><PublicSite /></MemoryRouter>)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
    await screen.findByRole('alert')
    expect(screen.queryByText('+5491140000000')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('El sabor del')
    expect(publicRead).toHaveBeenCalledTimes(2)
  })

  it('usa contenido publicado, oculta bloques y muestra etiquetas como texto literal', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue([])
    const content = clone(defaults)
    content.announcement.text = '<script>alert("literal")</script>'
    content.history.enabled = false
    content.events.enabled = false
    content.ordering.guaranteeEnabled = false
    content.hero.testimonialEnabled = false
    content.contact.email = ''
    content.contact.instagram = ''
    content.catalogs.budin.title = 'Texto heredado ignorado'
    categoriesApi.list.mockResolvedValue(categoryFixtures.map((item) => item.id === 'budin' ? { ...item, name: 'Título editado' } : item))
    render(<MemoryRouter><PublicSiteView content={content} /></MemoryRouter>)
    expect(screen.getByText(content.announcement.text)).toBeInTheDocument()
    expect(document.querySelector('script')).toBeNull()
    expect(screen.queryByText(defaults.history.title)).not.toBeInTheDocument()
    expect(screen.queryByText(defaults.events.title)).not.toBeInTheDocument()
    expect(screen.queryByText(defaults.ordering.guaranteeTitle)).not.toBeInTheDocument()
    expect(screen.queryByText(defaults.hero.testimonial)).not.toBeInTheDocument()
    expect(document.querySelector('a[href="#filosofia"]')).toBeNull()
    expect(await screen.findByText('Título editado')).toBeInTheDocument()
    expect(screen.queryByText(defaults.contact.email)).not.toBeInTheDocument()
    expect(screen.getByText('WhatsApp: +' + defaults.contact.whatsappNumber)).toBeInTheDocument()
    for (const anchor of document.querySelectorAll('a[href^="https://wa.me/"]')) {
      expect(anchor.href).toContain('/' + defaults.contact.whatsappNumber)
    }
    await screen.findByText(/Pronto vamos a tener/)
  })

  it('codifica mensajes con nombre de producto, llaves y signos sin alterar el destino', () => {
    const name = 'Limón & té? {especial} + regalo'
    const contact = { ...defaults.contact, whatsappNumber: '5492231234567' }
    const url = new URL(buildWhatsAppUrl(contact, buildProductOrderMessage(contact, name)))
    expect(url.pathname).toBe('/5492231234567')
    expect(url.searchParams.get('text')).toBe('Hola! Quiero encargar: ' + name)
    expect(new URL(buildWhatsAppUrl(contact)).searchParams.get('text')).toBe(contact.generalMessage)
    expect(new URL(buildWhatsAppUrl(contact, contact.eventsMessage)).searchParams.get('text')).toBe(contact.eventsMessage)
  })

  it('ignora una respuesta vieja al desmontar y volver a abrir', async () => {
    let finish
    vi.spyOn(contentApi, 'public').mockReturnValueOnce(new Promise((resolve) => { finish = resolve }))
      .mockResolvedValueOnce({ content: { ...defaults, brand: { ...defaults.brand, name: 'Actual' } } })
    vi.spyOn(apiClient, 'get').mockResolvedValue([])
    const first = render(<MemoryRouter><PublicSite /></MemoryRouter>)
    first.unmount()
    render(<MemoryRouter><PublicSite /></MemoryRouter>)
    await screen.findAllByText('Actual')
    await act(async () => { finish({ content: defaults }) })
    expect(screen.queryByText(defaults.brand.name, { exact: true })).not.toBeInTheDocument()
  })
})

describe('editor de contenido', () => {
  it('ofrece nueve secciones con sus campos y restricciones', async () => {
    await editor()
    for (const section of fields) {
      await userEvent.selectOptions(screen.getByLabelText('Sección'), section.id)
      if (section.id === 'catalogs') {
        expect(screen.getByRole('link', { name: 'Categorías' })).toHaveAttribute('href', '/admin/categorias')
        expect(screen.queryByRole('button', { name: 'Guardar y publicar' })).not.toBeInTheDocument()
        continue
      }
      for (const field of section.fields.filter((field) => section.id !== 'brand' || !['budinLabel', 'sweetsLabel'].includes(field.path))) {
        const input = screen.getByLabelText((label) => label === field.label || label === field.label + ' (opcional)')
        expect(input).toBeInTheDocument()
        if (field.maxLength) expect(input).toHaveAttribute('maxlength', String(field.maxLength))
        if (field.required) expect(input).toBeRequired()
      }
    }
  })

  it('publica una sección una sola vez mientras espera y actualiza revisión', async () => {
    let finish
    const publish = vi.spyOn(contentApi, 'publish').mockReturnValue(new Promise((resolve) => { finish = resolve }))
    await editor()
    await userEvent.clear(screen.getByLabelText('Texto del anuncio', { exact: true }))
    await userEvent.type(screen.getByLabelText('Texto del anuncio', { exact: true }), 'Nuevo anuncio')
    await userEvent.dblClick(screen.getByRole('button', { name: 'Guardar y publicar' }))
    expect(publish).toHaveBeenCalledTimes(1)
    const updated = initial()
    updated.revision = 2
    updated.content.announcement.text = 'Nuevo anuncio'
    await act(async () => finish(updated))
    expect(await screen.findByRole('status')).toHaveTextContent('Guardado y publicado')
    expect(screen.getByRole('button', { name: 'Guardar y publicar' })).toBeDisabled()
  })

  it.each([422, 503, 0, 409])('conserva edición ante %s sin confirmar publicación', async (status) => {
    vi.spyOn(contentApi, 'publish').mockRejectedValue(new ApiError(status, status === 422 ? [{ loc: ['body', 'data', 'text'], msg: 'invalid' }] : 'failed'))
    await editor()
    const input = screen.getByLabelText('Texto del anuncio', { exact: true })
    await userEvent.clear(input)
    await userEvent.type(input, 'Mi edición')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar y publicar' }))
    await screen.findByRole('alert')
    expect(input).toHaveValue('Mi edición')
    expect(screen.queryByText('Guardado y publicado.')).not.toBeInTheDocument()
    if (status === 422) expect(input).toHaveAttribute('aria-invalid', 'true')
  })

  it('compara un conflicto sin sobrescribir ni actualizar revisión automáticamente', async () => {
    const publish = vi.spyOn(contentApi, 'publish').mockRejectedValue(new ApiError(409, 'conflict'))
    await editor()
    const input = screen.getByLabelText('Texto del anuncio', { exact: true })
    await userEvent.clear(input)
    await userEvent.type(input, 'Local')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar y publicar' }))
    await screen.findByRole('alert')
    const current = initial()
    current.revision = 2
    current.content.announcement.text = 'Otra pestaña'
    contentApi.read.mockResolvedValue(current)
    await userEvent.click(screen.getByRole('button', { name: 'Consultar lo publicado' }))
    expect(await screen.findByText('Publicado: Otra pestaña')).toBeInTheDocument()
    expect(input).toHaveValue('Local')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar y publicar' }))
    expect(publish.mock.calls[1][1]).toBe(1)
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Recargar y descartar mi edición' }))
    expect(input).toHaveValue('Otra pestaña')
    expect(publish).toHaveBeenCalledTimes(2)
  })

  it('cancela y bloquea cambio de sección o navegación con cambios pendientes', async () => {
    const publish = vi.spyOn(contentApi, 'publish')
    await editor()
    const input = screen.getByLabelText('Texto del anuncio', { exact: true })
    await userEvent.type(input, ' editado')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await userEvent.selectOptions(screen.getByLabelText('Sección'), 'hero')
    expect(screen.getByLabelText('Sección')).toHaveValue('announcement')
    await userEvent.click(screen.getByRole('link', { name: 'Ir a productos' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Seguir editando' }))
    expect(input).toHaveValue(defaults.announcement.text + ' editado')
    const event = new Event('beforeunload', { cancelable: true })
    fireEvent(window, event)
    expect(event.defaultPrevented).toBe(true)
    confirm.mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar', exact: true }))
    expect(input).toHaveValue(defaults.announcement.text)
    expect(publish).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('link', { name: 'Ir a productos' }))
    expect(await screen.findByText('Productos de prueba')).toBeInTheDocument()
  })

  it('vista previa no publica y vuelve a los campos locales', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue([])
    const publish = vi.spyOn(contentApi, 'publish')
    await editor()
    await userEvent.type(screen.getByLabelText('Texto del anuncio', { exact: true }), ' sin publicar')
    await userEvent.click(screen.getByRole('button', { name: 'Vista previa', exact: true }))
    expect(screen.getByText('Vista previa: cambios sin publicar')).toBeInTheDocument()
    expect(screen.getByTitle('Vista previa del sitio')).toHaveAttribute('sandbox', 'allow-same-origin')
    await userEvent.click(screen.getByRole('button', { name: 'Escritorio', exact: true }))
    expect(screen.getByTitle('Vista previa del sitio')).toHaveStyle({ width: '1440px' })
    await userEvent.click(screen.getByRole('button', { name: 'Volver a editar' }))
    expect(screen.getByLabelText('Texto del anuncio', { exact: true })).toHaveValue(defaults.announcement.text + ' sin publicar')
    expect(publish).not.toHaveBeenCalled()
  })
})
