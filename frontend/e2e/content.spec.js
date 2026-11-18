import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const defaults = JSON.parse(readFileSync(new URL('../../backend/app/site_content_defaults.json', import.meta.url), 'utf8'))
const base = 'http://127.0.0.1:8001/api/site-content'

async function token(request) {
  const login = await request.post('http://127.0.0.1:8001/api/auth/login', { form: { username: 'tester', password: 'testing-password' } })
  return (await login.json()).access_token
}

async function reset(request) {
  const headers = { Authorization: 'Bearer ' + await token(request) }
  let result = await (await request.get(base + '/', { headers })).json()
  for (const [section, data] of Object.entries(defaults)) {
    if (section === 'catalogs') continue
    const response = await request.put(base + '/sections/' + section, { headers, data: { revision: result.revision, data } })
    expect(response.ok()).toBeTruthy()
    result = await response.json()
  }
}

async function openEditor(page) {
  await page.goto('/admin/contenido')
  await page.getByLabel('Usuario', { exact: true }).or(page.getByRole('heading', { name: 'Contenido del sitio', exact: true })).waitFor()
  if (await page.getByLabel('Usuario', { exact: true }).isVisible()) {
    await page.getByLabel('Usuario', { exact: true }).fill('tester')
    await page.getByLabel('Contraseña', { exact: true }).fill('testing-password')
    await page.getByRole('button', { name: 'Ingresar', exact: true }).click()
  }
  if (!page.url().endsWith('/admin/contenido')) {
    await page.getByRole('navigation', { name: 'Administración', exact: true }).getByRole('link', { name: 'Contenido del sitio', exact: true }).click()
  }
  await expect(page.getByRole('heading', { name: 'Contenido del sitio', exact: true })).toBeVisible()
}

test.beforeEach(async ({ request }) => reset(request))
test.afterEach(async ({ request }) => reset(request))

test('edición, vista previa, publicación, visibilidad y contacto', async ({ page, request }, info) => {
  await openEditor(page)
  const announcement = page.getByLabel('Texto del anuncio', { exact: true })
  await announcement.fill('Anuncio de prueba ' + info.project.name)
  await page.getByRole('button', { name: 'Vista previa', exact: true }).click()
  const frame = page.frameLocator('iframe[title="Vista previa del sitio"]')
  await expect(frame.getByText('Anuncio de prueba ' + info.project.name, { exact: true })).toBeVisible()
  expect((await (await request.get(base + '/public')).json()).content.announcement.text).toBe(defaults.announcement.text)
  const pagesBefore = page.context().pages().length
  await frame.getByRole('link', { name: /Hacer Pedido por WhatsApp/ }).click()
  await frame.getByRole('link', { name: /Hacer Pedido por WhatsApp/ }).focus()
  await page.keyboard.press('Enter')
  expect(page.context().pages().length).toBe(pagesBefore)
  await expect(page).toHaveURL(/admin\/contenido/)
  await page.getByRole('button', { name: 'Escritorio', exact: true }).click()
  await expect(page.locator('iframe')).toHaveJSProperty('clientWidth', 1440)
  await page.getByRole('button', { name: 'Móvil', exact: true }).click()
  await expect(page.locator('iframe')).toHaveJSProperty('clientWidth', 360)
  await page.screenshot({ path: 'test-results/' + info.project.name + '-content-preview.png', fullPage: true })
  await page.getByRole('button', { name: 'Volver a editar' }).click()
  await expect(announcement).toHaveValue('Anuncio de prueba ' + info.project.name)
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await expect(announcement).toHaveValue(defaults.announcement.text)

  await announcement.fill('Publicado ' + info.project.name)
  await page.getByRole('button', { name: 'Guardar y publicar' }).click()
  await expect(page.getByRole('status')).toHaveText('Guardado y publicado.')
  const visitor = await page.context().newPage()
  await visitor.goto('/')
  await expect(visitor.getByText('Publicado ' + info.project.name, { exact: true })).toBeVisible()

  await page.getByLabel('Sección', { exact: true }).selectOption('hero')
  await page.getByLabel('Título: texto destacado', { exact: false }).fill('nuestras recetas')
  await page.getByRole('button', { name: 'Guardar y publicar' }).click()
  await expect(page.getByRole('status')).toHaveText('Guardado y publicado.')
  await visitor.reload()
  await expect(visitor.getByRole('heading', { level: 1 })).toContainText('nuestras recetas')

  await page.getByLabel('Sección', { exact: true }).selectOption('history')
  await page.getByLabel('Título', { exact: true }).fill('Historia editada')
  await page.getByRole('button', { name: 'Guardar y publicar' }).click()
  await expect(page.getByRole('status')).toHaveText('Guardado y publicado.')
  await page.getByLabel('Mostrar esta sección', { exact: true }).uncheck()
  await page.getByRole('button', { name: 'Guardar y publicar' }).click()
  await expect(page.getByRole('status')).toHaveText('Guardado y publicado.')
  await visitor.reload()
  await expect(visitor.locator('#filosofia')).toHaveCount(0)
  await expect(visitor.locator('a[href="#filosofia"]')).toHaveCount(0)
  await page.getByLabel('Mostrar esta sección', { exact: true }).check()
  await page.getByRole('button', { name: 'Guardar y publicar' }).click()
  await expect(page.getByRole('status')).toHaveText('Guardado y publicado.')
  await visitor.reload()
  await expect(visitor.getByRole('heading', { name: 'Historia editada' })).toBeVisible()

  await page.getByLabel('Sección', { exact: true }).selectOption('contact')
  await page.getByLabel('Número de WhatsApp', { exact: true }).fill('+54 (9) 223-1234567')
  await page.getByLabel('Plantilla de pedido de producto', { exact: true }).fill('Quisiera encargar {producto}')
  await page.getByLabel('Email', { exact: false }).fill('')
  await page.getByRole('button', { name: 'Guardar y publicar' }).click()
  await expect(page.getByRole('status')).toHaveText('Guardado y publicado.')
  await visitor.reload()
  await expect(visitor.getByText('WhatsApp: +5492231234567')).toBeVisible()
  for (const href of await visitor.locator('a[href^="https://wa.me/"]').evaluateAll((anchors) => anchors.map((anchor) => anchor.href))) {
    expect(new URL(href).pathname).toBe('/5492231234567')
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width)
  await page.screenshot({ path: 'test-results/' + info.project.name + '-content-form.png', fullPage: true })
  await visitor.close()
})

test('conflicto entre pestañas y navegación con cambios pendientes', async ({ page, context }) => {
  await openEditor(page)
  const second = await context.newPage()
  await openEditor(second)
  await page.getByLabel('Texto del anuncio', { exact: true }).fill('Publicado por primera pestaña')
  await second.getByLabel('Texto del anuncio', { exact: true }).fill('Edición local segunda pestaña')
  await page.getByRole('button', { name: 'Guardar y publicar' }).click()
  await expect(page.getByRole('status')).toHaveText('Guardado y publicado.')
  await second.getByRole('button', { name: 'Guardar y publicar' }).click()
  await expect(second.getByRole('alert')).toContainText('otra pestaña')
  await second.getByRole('button', { name: 'Consultar lo publicado' }).click()
  await expect(second.getByText('Publicado: Publicado por primera pestaña')).toBeVisible()
  await expect(second.getByLabel('Texto del anuncio', { exact: true })).toHaveValue('Edición local segunda pestaña')
  second.once('dialog', (dialog) => dialog.accept())
  await second.getByRole('button', { name: 'Recargar y descartar mi edición' }).click()
  await expect(second.getByLabel('Texto del anuncio', { exact: true })).toHaveValue('Publicado por primera pestaña')
  await second.getByLabel('Texto del anuncio', { exact: true }).fill('Otra edición')
  second.once('dialog', (prompt) => prompt.dismiss())
  await second.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
  await expect(second.getByLabel('Texto del anuncio', { exact: true })).toHaveValue('Otra edición')
  await second.getByRole('navigation', { name: 'Administración', exact: true }).getByRole('link', { name: 'Productos', exact: true }).click()
  const dialog = second.getByRole('dialog', { name: 'Cambios sin publicar' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Seguir editando' })).toBeFocused()
  await second.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await second.getByRole('navigation', { name: 'Administración', exact: true }).getByRole('link', { name: 'Productos', exact: true }).click()
  await second.getByRole('button', { name: 'Descartar y salir' }).click()
  await expect(second).toHaveURL(/admin\/productos/)
  await expect(second.getByRole('heading', { name: 'Productos', exact: true })).toBeVisible()
  await second.goBack()
  await expect(second).toHaveURL(/admin\/contenido/)
  await expect(second.getByRole('heading', { name: 'Contenido del sitio', exact: true })).toBeVisible()
  await second.getByLabel('Texto del anuncio', { exact: true }).fill('Sin publicar')
  await second.route('**/api/site-content/sections/**', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: '{"detail":"expired"}' }))
  await second.getByRole('button', { name: 'Guardar y publicar' }).click()
  await expect(second).toHaveURL(/admin\/login/)
  await expect(second.getByText(/Tu sesión venció/)).toBeVisible()
  await expect(second.getByRole('dialog')).toHaveCount(0)
  await second.close()
})

test('formularios y preview con textos largos y error público recuperable', async ({ page }, info) => {
  await openEditor(page)
  await page.getByLabel('Sección', { exact: true }).selectOption('brand')
  await page.getByLabel('Nombre de la marca', { exact: true }).fill('Marca de prueba '.repeat(5).slice(0, 80))
  await page.getByRole('button', { name: 'Vista previa', exact: true }).click()
  const frame = page.frameLocator('iframe')
  await expect.poll(() => frame.locator('body').evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  await page.getByRole('button', { name: 'Volver a editar' }).click()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await page.route('**/api/site-content/public', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('a[href^="https://wa.me/"]')).toHaveCount(0)
  await page.unroute('**/api/site-content/public')
  await page.getByRole('button', { name: 'Reintentar' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.screenshot({ path: 'test-results/' + info.project.name + '-content-public.png', fullPage: true })
})
