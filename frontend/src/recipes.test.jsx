import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { recipesApi } from './recipes/api'
import { ApiError, clearToken, setToken } from './api/client'
import { checkSession } from './api/session'
import AdminRecipes from './pages/admin/AdminRecipes'
import { paginate, recipeBlocks, pageForMarker } from './recipes/pagination'

const working={title:'Budín',description:'',ingredients:['Harina','Huevos'],steps:['Mezclar','Hornear'],tags:[],position:0,image_url:'/foto.png'}
const saved={id:'a'.repeat(32),working,revision:1,state:'draft',has_published:false}
beforeEach(async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,status:200,json:async()=>({username:'admin'})}))
  setToken('valid'); await checkSession()
  vi.spyOn(recipesApi,'list').mockResolvedValue([saved])
  vi.spyOn(recipesApi,'image').mockResolvedValue(new Blob())
})
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();clearToken()})
async function panel(edit=false){
  render(<RouterProvider router={createMemoryRouter([{path:'/',element:<AdminRecipes/>}])}/> )
  await screen.findByText('Budín')
  await userEvent.click(screen.getByRole('button',{name:edit?'Editar':'Nueva receta',exact:true}))
}
it('pagina sin perder texto y conserva el marcador al cambiar capacidad',()=>{
  const recipe={...working,description:'Texto '.repeat(200),steps:['Preparar '.repeat(300),'Último paso']}
  const blocks=recipeBlocks(recipe)
  const measure=block=>Math.ceil((block.text.length+20)/30)*20
  const pages=paginate(blocks,160,measure)
  expect(pages.length).toBeGreaterThan(5)
  for(const block of blocks){
    expect(pages.flat().filter(item=>item.key===block.key).map(item=>item.text).join('')).toBe(block.text)
  }
  const marker=pages[3][0]
  const resized=paginate(blocks,240,measure)
  expect(resized[pageForMarker(resized,marker)].some(item=>item.key===marker.key)).toBe(true)
})
it('reordena pasos y publica con la última revisión solo tras guardar',async()=>{
  const update=vi.spyOn(recipesApi,'update').mockImplementation(async(id,data)=>({...saved,working:data,revision:2}))
  const publish=vi.spyOn(recipesApi,'publish').mockResolvedValue({...saved,revision:3,state:'published',has_published:true})
  await panel(true)
  await userEvent.click(screen.getByRole('button',{name:'Subir paso 2'}))
  expect(screen.getByLabelText('Paso 1')).toHaveValue('Hornear')
  await userEvent.click(screen.getByRole('button',{name:'Publicar',exact:true}))
  await screen.findByText('Receta publicada.')
  expect(update.mock.calls[0][1].steps).toEqual(['Hornear','Mezclar'])
  expect(publish).toHaveBeenCalledWith(saved.id,2)
})
it.each([422,409,503,0])('conserva campos ante %s sin publicar y recarga explícitamente',async(status)=>{
  const update = vi.spyOn(recipesApi,'update').mockRejectedValue(new ApiError(status,'Error recuperable'))
  const publish=vi.spyOn(recipesApi,'publish')
  vi.spyOn(recipesApi,'read').mockResolvedValue(saved)
  await panel(true)
  await userEvent.clear(screen.getByLabelText('Título de la receta'))
  await userEvent.type(screen.getByLabelText('Título de la receta'),'Edición local')
  await userEvent.click(screen.getByRole('button',{name:'Publicar',exact:true}))
  await expect(await screen.findByRole('alert')).toBeVisible()
  expect(update).toHaveBeenCalledTimes(1)
  expect(screen.getByLabelText('Título de la receta')).toHaveValue('Edición local')
  expect(publish).not.toHaveBeenCalled()
  vi.spyOn(window,'confirm').mockReturnValue(true)
  await userEvent.click(screen.getByRole('button',{name:'Recargar receta'}))
  await waitFor(()=>expect(screen.getByLabelText('Título de la receta')).toHaveValue('Budín'))
})
it('un solo alta pendiente y borrador incompleto no se publica',async()=>{
  let finish
  const create=vi.spyOn(recipesApi,'create').mockReturnValue(new Promise(resolve=>{finish=resolve}))
  const publish=vi.spyOn(recipesApi,'publish')
  await panel()
  await userEvent.type(screen.getByLabelText('Título de la receta'),'Solo título')
  await userEvent.dblClick(screen.getByRole('button',{name:'Guardar borrador'}))
  expect(create).toHaveBeenCalledTimes(1)
  await act(async()=>finish({...saved,working:{...working,title:'Solo título',ingredients:[],steps:[]}}))
  expect(await screen.findByText(/Borrador guardado/)).toBeInTheDocument()
  expect(publish).not.toHaveBeenCalled()
})
it('cancelar respeta el descarte y un alta incierta obliga a revisar listado',async()=>{
  vi.spyOn(recipesApi,'create').mockRejectedValue(new ApiError(0,'network'))
  const confirm=vi.spyOn(window,'confirm').mockReturnValue(false)
  await panel(); await userEvent.type(screen.getByLabelText('Título de la receta'),'Nuevo borrador')
  await userEvent.click(screen.getByRole('button',{name:'Cancelar'}))
  expect(screen.getByLabelText('Título de la receta')).toHaveValue('Nuevo borrador')
  await userEvent.click(screen.getByRole('button',{name:'Guardar borrador'})); await screen.findByRole('alert')
  expect(screen.getByRole('button',{name:'Guardar borrador'})).toBeDisabled()
  confirm.mockReturnValue(true)
  await userEvent.click(screen.getByRole('button',{name:'Volver al listado'}))
  expect(screen.queryByLabelText('Título de la receta')).not.toBeInTheDocument()
})
