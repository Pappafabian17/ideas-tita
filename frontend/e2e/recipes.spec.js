import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
const api='http://127.0.0.1:8001/api/recipes'
const png=readFileSync(new URL('./product.png',import.meta.url))
async function auth(request){
  const response=await request.post('http://127.0.0.1:8001/api/auth/login',{form:{username:'tester',password:'testing-password'}})
  return {Authorization:'Bearer '+(await response.json()).access_token}
}
async function fixture(request,title,extra={}){
  const headers=await auth(request)
  let recipe=await (await request.post(api+'/',{headers,data:{title,ingredients:['200 g de harina','2 huevos'],steps:['Mezclar los ingredientes.','Hornear durante 35 minutos.'],...extra}})).json()
  recipe=await (await request.post(api+'/'+recipe.id+'/image',{headers,multipart:{revision:String(recipe.revision),file:{name:'foto.png',mimeType:'image/png',buffer:png}}})).json()
  recipe=await (await request.post(api+'/'+recipe.id+'/publish',{headers,data:{revision:recipe.revision}})).json()
  return recipe
}
async function login(page){
  await page.goto('/admin/recetas')
  await page.getByLabel('Usuario',{exact:true}).fill('tester')
  await page.getByLabel('Contraseña',{exact:true}).fill('testing-password')
  await page.getByRole('button',{name:'Ingresar',exact:true}).click()
  await page.getByRole('navigation',{name:'Administración',exact:true}).getByRole('link',{name:'Recetas',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Recetas',exact:true})).toBeVisible()
}
async function opened(page,title){
  await page.goto('/recetas')
  await page.getByRole('button',{name:'Abrir libro',exact:true}).click()
  await page.getByRole('button',{name:title,exact:false}).click()
  await expect(page.locator('.book-position').first()).toContainText(title)
  await expect(page.locator('.book-engine .stf__parent')).toBeAttached()
}

test('borrador, imagen, preview, publicación, edición privada y retiro',async({page,request},info)=>{
  const title='Receta integrada '+info.project.name
  await login(page)
  await page.getByRole('button',{name:'Nueva receta',exact:true}).click()
  await page.getByLabel('Título de la receta').fill(title)
  await page.getByRole('button',{name:'Guardar borrador',exact:true}).click()
  await expect(page.getByRole('status').filter({hasText:'Borrador guardado'})).toBeVisible()
  expect((await (await request.get(api+'/public')).json()).some(item=>item.title===title)).toBe(false)
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('agregá una foto, al menos un ingrediente y al menos un paso')
  await page.getByRole('button',{name:'Agregar ingrediente'}).click()
  await expect(page.getByRole('textbox', { name: 'Ingrediente 1', exact: true })).toBeFocused()
  await page.getByRole('textbox',{name:'Ingrediente 1',exact:true}).fill('200 g de harina')
  await page.getByRole('button',{name:'Agregar paso'}).click()
  await page.getByRole('textbox',{name:'Paso 1',exact:true}).fill('Mezclar y hornear.')
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Elegir imagen' }).press('Enter')
  await (await chooser).setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: png })
  await expect(page.getByText('foto.png', { exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Vista previa de la imagen' })).toBeVisible()
  await page.getByText('Detalles opcionales', { exact: true }).click()
  const tags = page.getByLabel('Etiquetas (separadas por comas)')
  await tags.pressSequentially('Para el mate, Casero')
  await expect(tags).toHaveValue('Para el mate, Casero')
  await page.getByRole('button',{name:'Vista previa',exact:true}).click()
  await expect(page.getByText('Vista previa privada · todavía no publicado')).toBeVisible()
  await expect.poll(()=>page.locator('.book-engine .recipe-photo img').evaluateAll(nodes=>nodes.some(node=>node.naturalWidth>0))).toBe(true)
  expect((await (await request.get(api+'/public')).json()).some(item=>item.title===title)).toBe(false)
  await page.getByRole('button',{name:'Volver a editar'}).click()
  await page.getByRole('button',{name:'Publicar',exact:true}).click()
  await expect(page.getByRole('status').filter({hasText:'Receta publicada.'})).toBeVisible()
  const headers=await auth(request)
  const recipe=(await (await request.get(api+'/',{headers})).json()).find(item=>item.working.title===title)
  const visitor=await page.context().newPage()
  await opened(visitor,title)
  await expect.poll(()=>visitor.locator('.book-engine img').evaluateAll(nodes=>nodes.some(node=>node.naturalWidth>0))).toBe(true)
  await visitor.screenshot({path:'test-results/'+info.project.name+'-recipe-polaroid.png',fullPage:true})
  await page.getByLabel('Título de la receta').fill(title+' editada')
  await page.getByRole('button',{name:'Guardar borrador',exact:true}).click()
  await expect(page.getByRole('status').filter({hasText:'Borrador guardado'})).toBeVisible()
  expect((await (await request.get(api+'/public/'+recipe.id)).json()).title).toBe(title)
  await page.getByRole('button',{name:'Publicar',exact:true}).click()
  await expect(page.getByRole('status').filter({hasText:'Receta publicada.'})).toBeVisible()
  expect((await (await request.get(api+'/public/'+recipe.id)).json()).title).toBe(title+' editada')
  page.once('dialog',dialog=>dialog.accept())
  await page.getByRole('button',{name:'Retirar publicación'}).click()
  await expect(page.getByRole('status').filter({hasText:'Publicación retirada'})).toBeVisible()
  expect((await request.get(api+'/public/'+recipe.id)).status()).toBe(404)
  await visitor.close()
})

test('tapa y hojas con arrastre completado y cancelado',async({page,request},info)=>{
  await fixture(request,'Gestos '+info.project.name,{steps:['Preparar '.repeat(170),'Terminar '.repeat(140)]})
  await page.goto('/recetas')
  await expect(page.getByText('El libro está cerrado')).toBeVisible()
  await expect(page.locator('.book-engine .stf__parent')).toBeAttached()
  await page.screenshot({path:'test-results/'+info.project.name+'-recipe-cover.png',fullPage:true})
  const root=page.locator('.book-engine .stf__parent')
  await root.scrollIntoViewIfNeeded()
  const box=await root.boundingBox()
  const x=box.x+box.width-5,y=box.y+box.height-12
  await page.mouse.move(x,y);await page.mouse.down()
  await page.mouse.move(x-box.width*.12,y-25,{steps:12})
  await expect(root).toHaveAttribute('data-state','user_fold')
  await page.mouse.move(x,y,{steps:10});await page.mouse.up()
  await expect(page.getByText('El libro está cerrado')).toBeVisible()
  await page.waitForTimeout(750)
  await page.mouse.move(x,y);await page.mouse.down()
  await page.mouse.move(box.x+5,y-10,{steps:30});await page.mouse.up()
  await expect(page.getByText('Índice del recetario',{exact:true})).toBeVisible()
  if(info.project.name==='mobile'){
    await expect(root).toHaveAttribute('data-state','read')
    await root.scrollIntoViewIfNeeded()
    const session=await page.context().newCDPSession(page)
    await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
    async function swipe(paper, startX, endX, vertical = 0) {
      const rect = await paper.boundingBox()
      const x = rect.x + rect.width * startX
      const y = rect.y + rect.height * .5
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      for (let step = 1; step <= 12; step++) {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: x + rect.width * (endX - startX) * step / 12, y: y + vertical * step / 12 }],
        })
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    const scrollBefore = await page.evaluate(() => window.scrollY)
    await swipe(root, .5, .5, -130)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBefore)
    await expect(page.getByText('Índice del recetario', { exact: true })).toBeVisible()
    await root.scrollIntoViewIfNeeded()
    await swipe(root, .74, .26)
    await expect(page.getByRole('article', { name: 'Hoja actual' })).toContainText('Gestos mobile')
    await expect(root).toHaveAttribute('data-state','read')
    await root.scrollIntoViewIfNeeded()
    await swipe(root, .26, .74)
    await expect(page.getByText('Índice del recetario',{exact:true})).toBeVisible()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const paper = page.locator('.static-paper')
    await paper.scrollIntoViewIfNeeded()
    await swipe(paper, .74, .26)
    await expect(paper).toContainText('Gestos mobile')
    await session.detach()
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width)
})

test('pasar las hojas abre las recetas en orden sin elegirlas en el índice', async ({ page, request }) => {
  const first = await fixture(request, 'Primera receta del recorrido')
  const second = await fixture(request, 'Segunda receta del recorrido')
  await page.route('**/api/recipes/public', route => route.fulfill({
    json: [first, second].map(({ id, working }) => ({ id, title: working.title })),
  }))

  await page.goto('/recetas')
  const open = page.getByRole('button', { name: 'Abrir libro' })
  await expect(open).toBeEnabled()
  if (page.viewportSize().width < 780) await expect(open).toBeInViewport()
  await open.focus()
  const openingScroll = await page.evaluate(() => window.scrollY)
  await page.keyboard.press('Enter')
  const next = page.getByRole('button', { name: 'Siguiente', exact: true })
  await expect(page.getByText('Índice del recetario', { exact: true })).toBeVisible()
  await expect(next).toBeFocused()
  expect(await page.evaluate(() => window.scrollY)).toBe(openingScroll)
  const root = page.locator('.book-engine .stf__parent')
  await expect(root).toHaveAttribute('data-state', 'read')
  await expect(page.locator('.book-engine')).toHaveCSS('transform', 'none')
  await root.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await root.boundingBox()
  await page.mouse.move(x + width - 6, y + height - 12)
  await page.mouse.down()
  // A fast drag can cross the middle in its first move.
  await page.mouse.move(x + 6, y + height - 20)
  await expect(root).toHaveAttribute('data-state', 'user_fold')
  await page.mouse.up()
  await expect(page.getByRole('article', { name: 'Hoja actual' })).toContainText('Primera receta del recorrido')
  await expect(page.getByRole('article', { name: 'Hoja actual' })).toContainText('200 g de harina')

  for (let sheet = 0; sheet < 4; sheet++) {
    if ((await page.locator('.book-position').textContent()).includes('Segunda receta del recorrido')) break
    await next.click()
    await expect(root).toHaveAttribute('data-state', 'read')
  }
  await expect(page.getByRole('article', { name: 'Hoja actual' })).toContainText('Segunda receta del recorrido')
  await expect(page.getByRole('article', { name: 'Hoja actual' })).toContainText('200 g de harina')

  await page.getByRole('button', { name: 'Índice', exact: true }).click()
  await expect(page.getByText('Índice del recetario', { exact: true })).toBeVisible()
  await expect(root).toHaveAttribute('data-state', 'read')
  const before = await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight)
    return window.scrollY
  })
  expect(before).toBeGreaterThan(0)
  // Invoke the control without Playwright scrolling it into view first.
  await next.evaluate(button => button.click())
  await expect(page.locator('.book-position')).toContainText('Segunda receta del recorrido')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before)

  await page.getByRole('button', { name: 'Lectura simple', exact: true }).click()
  const reader = page.locator('.recipe-linear')
  const previousRecipe = page.getByRole('button', { name: 'Receta anterior' })
  const nextRecipe = page.getByRole('button', { name: 'Receta siguiente' })
  await expect(nextRecipe).toBeDisabled()
  await previousRecipe.click()
  await expect(reader.getByRole('heading', { level: 2 })).toHaveText('Primera receta del recorrido')
  await expect(reader).toContainText('Hornear durante 35 minutos.')
  await expect(page.locator('.book-position')).toHaveText('Primera receta del recorrido')
  await expect(previousRecipe).toBeDisabled()
  await nextRecipe.click()
  await expect(reader.getByRole('heading', { level: 2 })).toHaveText('Segunda receta del recorrido')
  await expect(nextRecipe).toBeDisabled()
})

test('la última hoja muestra la contratapa con una transición breve', async ({ page, request }, info) => {
  const title = 'Receta para probar el cierre'
  const recipe = await fixture(request, title)
  await page.route('**/api/recipes/public', route => route.fulfill({ json: [{ id: recipe.id, title }] }))
  await opened(page, title)

  const root = page.locator('.book-engine .stf__parent')
  const paper = root.locator('.notebook-leaf.--simple:visible')
  const next = page.getByRole('button', { name: 'Siguiente', exact: true })
  const back = root.locator('.notebook-back-cover')
  const lastSheet = String(Number(await back.getAttribute('data-page')) - 1)
  for (let turn = 0; turn < 4; turn++) {
    await expect(root).toHaveAttribute('data-state', 'read')
    if (await paper.last().getAttribute('data-page') === lastSheet) break
    await next.click()
  }
  await expect(paper.last()).toHaveAttribute('data-page', lastSheet)
  await page.evaluate(() => {
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options)
      if (this.matches('.book-back-transition')) {
        animation.pause()
        animation.currentTime = options.duration / 2
      }
      return animation
    }
  })
  if (info.project.name === 'mobile') {
    await root.scrollIntoViewIfNeeded()
    const box = await root.boundingBox()
    const y = box.y + box.height / 2
    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width * .8, y }] })
    for (let step = 1; step <= 10; step++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [{ x: box.x + box.width * (.8 - .06 * step), y }],
      })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await session.detach()
  } else {
    await next.click()
  }
  await expect(root).toHaveAttribute('data-state', 'closing_cover')
  await expect(paper.last()).toHaveAttribute('data-page', lastSheet)
  await expect(page.locator('.book-position')).toContainText(title)
  await expect(back).toHaveCSS('opacity', '0.5')
  const scrollPosition = await page.evaluate(() => window.scrollY)
  await back.evaluate(node => node.getAnimations()[0].finish())
  await expect(page.locator('.book-position')).toHaveText('Fin del recetario · Libro cerrado')
  await expect(root).toHaveAttribute('data-state', 'read')
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollPosition)
  await expect(back).toBeVisible()
  await expect(next).toBeDisabled()
  await page.getByRole('button', { name: 'Anterior', exact: true }).click()
  await expect(page.locator('.book-position')).toContainText(title)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (let turn = 0; turn < 4 && await next.isEnabled(); turn++) await next.click()
  await expect(page.locator('.static-paper.notebook-back-cover')).toBeVisible()
  await page.setViewportSize({ width: info.project.name === 'mobile' ? 1100 : 390, height: 900 })
  await expect(page.locator('.book-position')).toHaveText('Fin del recetario · Libro cerrado')
  await expect(page.locator('.static-paper.notebook-back-cover')).toBeVisible()
  const headers = await auth(request)
  const unpublished = await request.post(api + '/' + recipe.id + '/unpublish', { headers, data: { revision: recipe.revision } })
  expect(unpublished.ok()).toBe(true)
})

test('receta larga completa, resize, etiquetas, teclado y movimiento reducido',async({page,request},info)=>{
  const title='Receta larga '+info.project.name+' '+info.repeatEachIndex
  const steps=['Mezclar cuidadosamente '.repeat(140),'FINAL DE LA PREPARACIÓN']
  await fixture(request,title,{description:'Descripción '.repeat(150),steps,tags:['Para el mate','Budines']})
  await opened(page,title)
  await page.getByRole('button',{name:'Lectura simple',exact:true}).click()
  await expect(page.locator('.recipe-linear')).toContainText(steps[1])
  await expect(page.locator('.recipe-linear ol li').first()).toHaveText(steps[0].trim())
  await page.getByRole('button',{name:'Volver al cuaderno'}).click()
  await page.getByRole('button',{name:'Siguiente',exact:true}).click()
  await page.waitForTimeout(800)
  const before=await page.locator('.book-position').first().textContent()
  await page.setViewportSize({width:info.project.name==='mobile'?420:1100,height:900})
  await expect(page.locator('.book-engine .stf__parent')).toHaveCount(1)
  await expect(page.locator('.book-position').first()).not.toHaveText('El libro está cerrado')
  expect(before).toContain(title)
  await page.evaluate(()=>{document.body.style.zoom='1.25'})
  await expect(page.locator('.book-position').first()).not.toHaveText('El libro está cerrado')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width)
  await page.evaluate(()=>{document.body.style.zoom=''})
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(page.locator('.static-paper')).toBeVisible()
  let count=0
  while(await page.getByRole('button',{name:'Siguiente',exact:true}).isEnabled() && count++<35){
    if((await page.locator('.static-paper').textContent()).includes('FINAL DE LA PREPARACIÓN'))break
    await page.getByRole('button',{name:'Siguiente',exact:true}).click()
  }
  await expect(page.locator('.static-paper')).toContainText('FINAL DE LA PREPARACIÓN')
  await page.getByRole('button',{name:'Índice',exact:true}).click()
  const tab=page.getByRole('button',{name:'Para el mate',exact:true})
  await tab.focus();await page.keyboard.press('Enter')
  await expect(tab).toHaveAttribute('aria-pressed','true')
  await expect(page.getByRole('button',{name:title,exact:false})).toBeVisible()
  await page.getByRole('button',{name:'Cerrar libro'}).click()
  await expect(page.getByText('El libro está cerrado')).toBeVisible()
})

test('índice y pestañas numerosas sin desbordamiento y lector alternativo',async({page,request},info)=>{
  const sample=await fixture(request,'Alternativo '+info.project.name)
  const original=(await (await request.get(api+'/public/'+sample.id)).json())
  const tags=Array.from({length:24},(_,i)=>({key:'tag-'+i,label:'Etiqueta '+i+' para nuestras recetas caseras',count:1}))
  const index=Array.from({length:35},(_,i)=>({...original,id:i.toString(16).padStart(32,'0'),title:'Receta de índice '+i,tags:[tags[i%24].label]}))
  await page.route('**/api/recipes/public**',async(route)=>{
    const url=new URL(route.request().url())
    if(url.pathname.endsWith('/tags'))return route.fulfill({json:tags})
    if(url.pathname.endsWith('/public')){
      const tag=url.searchParams.get('tag')
      return route.fulfill({json:tag?index.filter((_,i)=>'tag-'+i%24===tag):index})
    }
    return route.fulfill({json:{...original,id:url.pathname.split('/').at(-1)}})
  })
  await page.goto('/recetas');await page.getByRole('button',{name:'Abrir libro'}).click()
  await expect(page.getByRole('button',{name:'Receta de índice 0',exact:false})).toBeVisible()
  await page.getByRole('button',{name:'Más recetas'}).click()
  await expect(page.getByRole('button',{name:'Receta de índice 10',exact:false})).toBeVisible()
  const tag=page.getByRole('button',{name:tags[23].label,exact:true})
  await tag.focus();await page.keyboard.press('Enter')
  await expect(tag).toHaveAttribute('aria-pressed','true')
  await expect(page.getByRole('button',{name:'Receta de índice 23',exact:false})).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width)
  await page.screenshot({path:'test-results/'+info.project.name+'-recipe-tabs.png',fullPage:true})
  await page.route('**/src/recipes/flipAdapter.js*',route=>route.abort())
  await page.reload()
  await page.getByRole('button',{name:'Abrir libro'}).click()
  await page.getByRole('button',{name:'Receta de índice 0',exact:false}).click()
  await expect(page.locator('.static-paper')).toContainText(original.title)
  await page.getByRole('button',{name:'Lectura simple',exact:true}).click()
  await expect(page.locator('.recipe-linear')).toContainText('200 g de harina')
})

test('error público, sesión inválida y enlace de navegación',async({page})=>{
  await page.route('**/api/recipes/public',route=>route.abort())
  await page.goto('/recetas');await page.getByRole('button',{name:'Abrir libro'}).click()
  await expect(page.getByRole('alert')).toContainText('No pudimos cargar')
  await page.unroute('**/api/recipes/public')
  await page.getByRole('button',{name:'Reintentar recetas'}).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('navigation',{name:'Navegación del recetario'}).getByRole('link',{name:'Catálogo',exact:true}).click()
  await expect(page).toHaveURL(/\/#carta-budines$/)
  await page.evaluate(()=>localStorage.setItem('ideastita_admin_token','invalid'))
  await page.goto('/admin/recetas')
  await expect(page).toHaveURL(/admin\/login/)
})
