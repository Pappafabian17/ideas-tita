import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useBlocker } from 'react-router-dom'
import { recipesApi } from '../../recipes/api'
import { getSession, subscribeSession } from '../../api/session'
import ImagePicker from './ImagePicker'
const RecipeBook = lazy(() => import('../../recipes/RecipeBook'))
const empty = { title: '', description: '', ingredients: [], steps: [], tags: '', position: 0 }
function fields({ working }) {
  const { title, description, ingredients, steps, tags, position } = working
  return { title, description, ingredients, steps, tags: tags.join(', '), position }
}
const labels = { draft: 'Borrador', published: 'Publicada', changes: 'Con cambios pendientes' }

function RecipeForm({ recipe, onClose, onSaved }) {
  const [current, setCurrent] = useState(recipe)
  const [draft, setDraft] = useState(() => recipe ? fields(recipe) : structuredClone(empty))
  const [baseline, setBaseline] = useState(() => JSON.stringify(recipe ? fields(recipe) : empty))
  const [file, setFile] = useState(null); const [photo, setPhoto] = useState(null)
  const [error, setError] = useState(''); const [notice, setNotice] = useState('')
  const [validation, setValidation] = useState('')
  const [busy, setBusy] = useState(false); const [uncertain, setUncertain] = useState(false)
  const [preview, setPreview] = useState(false)
  const pending = useRef(false); const active = useRef(true); const dialog = useRef(null)
  const form = useRef(null); const focusNewRow = useRef(null)
  const session = useSyncExternalStore(subscribeSession, getSession)
  const dirty = JSON.stringify(draft) !== baseline || !!file
  const blocker = useBlocker(() => dirty && session.status === 'authenticated')
  useEffect(() => { active.current = true; return () => { active.current = false } }, [])
  useEffect(() => {
    let alive = true; let url
    if (file) { url = URL.createObjectURL?.(file); setPhoto(url) }
    else if (current?.working.image_url) recipesApi.image(current.id).then((blob) => { if (alive) { url = URL.createObjectURL?.(blob); setPhoto(url) } }).catch(() => { if (alive) setPhoto(null) })
    else setPhoto(null)
    return () => { alive = false; if (url) URL.revokeObjectURL(url) }
  }, [file, current?.id, current?.revision, current?.working.image_url])
  useEffect(() => {
    const unload = (event) => { if (dirty && session.status === 'authenticated') { event.preventDefault(); event.returnValue = '' } }
    const logout = (event) => { if (dirty && !window.confirm('¿Descartar los cambios de receta y cerrar sesión?')) event.preventDefault() }
    window.addEventListener('beforeunload', unload); window.addEventListener('admin-before-logout', logout)
    return () => { window.removeEventListener('beforeunload', unload); window.removeEventListener('admin-before-logout', logout) }
  }, [dirty, session.status])
  useEffect(() => { if (blocker.state === 'blocked') dialog.current?.querySelector('button')?.focus() }, [blocker.state])
  useEffect(() => {
    if (!focusNewRow.current) return
    const { key, index } = focusNewRow.current
    focusNewRow.current = null
    form.current?.elements.namedItem(`${key}-${index}`)?.focus()
  }, [draft])
  async function save(mode) {
    if (pending.current || uncertain) return
    if (mode === 'unpublish' && !window.confirm('¿Retirar esta receta del libro público? El borrador se conserva.')) return
    const payload = {
      ...draft,
      title: draft.title.trim(),
      ingredients: draft.ingredients.filter((item) => item.trim()),
      steps: draft.steps.filter((item) => item.trim()),
      tags: draft.tags.split(',').map((item) => item.trim()).filter(Boolean),
    }
    if (mode !== 'unpublish' && !payload.title) {
      setValidation('Escribí un título para la receta.')
      form.current?.elements.namedItem('title')?.focus()
      return
    }
    if (mode === 'publish') {
      const missing = []
      if (!file && !current?.working.image_url) missing.push('una foto')
      if (!payload.ingredients.length) missing.push('al menos un ingrediente')
      if (!payload.steps.length) missing.push('al menos un paso')
      if (missing.length) {
        setNotice('')
        setValidation(`Para publicar, agregá ${new Intl.ListFormat('es').format(missing)}.`)
        return
      }
    }
    pending.current = true; setBusy(true); setError(''); setNotice(''); setValidation('')
    let saved = current
    let uploading = false
    try {
      if (mode !== 'unpublish') {
        saved = current ? await recipesApi.update(current.id, { ...payload, revision: current.revision }) : await recipesApi.create(payload)
        if (!active.current) return
        setCurrent(saved); setBaseline(JSON.stringify(fields(saved)))
        if (file) {
          uploading = true
          saved = await recipesApi.upload(saved.id, saved.revision, file)
          if (!active.current) return
          uploading = false
          setCurrent(saved); setFile(null)
        }
      }
      if (mode === 'publish') saved = await recipesApi.publish(saved.id, saved.revision)
      if (mode === 'unpublish') saved = await recipesApi.unpublish(saved.id, saved.revision)
      if (active.current) {
        if (mode !== 'unpublish') { setDraft(fields(saved)); setBaseline(JSON.stringify(fields(saved))) }
        setCurrent(saved); setNotice(mode === 'publish' ? 'Receta publicada.' : mode === 'unpublish' ? 'Publicación retirada. El borrador se conserva.' : 'Borrador guardado. Todavía no se publicaron estos cambios.')
        onSaved()
      }
    } catch (failure) {
      if (!active.current || failure.status === 401) return
      if (!saved && (!failure.status || failure.status >= 500)) setUncertain(true)
      const message = !failure.status || failure.status >= 500
        ? 'No pudimos confirmar la operación. Revisá el listado o recargá la receta antes de reintentar.'
        : failure.message
      setError(uploading ? `El borrador quedó guardado. ${message}` : message)
    } finally { pending.current = false; if (active.current) setBusy(false) }
  }
  function cancel() { if (dirty && !window.confirm('¿Descartar los cambios sin guardar de esta receta?')) return; onClose() }
  async function reload() {
    if (dirty && !window.confirm('¿Recargar la receta guardada y descartar tu edición local?')) return
    setBusy(true)
    try {
      const saved = await recipesApi.read(current.id)
      if (active.current) { setCurrent(saved); setDraft(fields(saved)); setBaseline(JSON.stringify(fields(saved))); setFile(null); setError(''); setValidation(''); setUncertain(false) }
    } catch (failure) { if (active.current && failure.status !== 401) setError(failure.message) }
    finally { if (active.current) setBusy(false) }
  }
  function set(key, value) { setDraft((old) => ({ ...old, [key]: value })); setNotice(''); setValidation('') }
  function selectPhoto(image) { setFile(image); setNotice(''); setValidation('') }
  function list(key, label, item, maximum, example) {
    const values = draft[key]
    function move(index, direction) {
      const ordered = [...values]
      const [value] = ordered.splice(index, 1)
      ordered.splice(index + direction, 0, value)
      set(key, ordered)
    }
    return (
      <fieldset className="admin-recipe-section">
        <legend>{label}</legend>
        {values.map((value, index) => (
          <div className="admin-recipe-row" key={index}>
            <label className="admin-recipe-item">
              <span>{item} {index + 1}</span>
              <textarea name={`${key}-${index}`} maxLength={maximum} value={value} rows={key === 'steps' ? 2 : 1}
                placeholder={index === 0 ? example : undefined}
                onChange={(event) => set(key, values.map((entry, i) => i === index ? event.target.value : entry))} />
            </label>
            <div className="admin-recipe-row-actions">
              {values.length > 1 && <>
                <button type="button" disabled={!index} aria-label={`Subir ${item.toLowerCase()} ${index + 1}`} onClick={() => move(index, -1)}>↑</button>
                <button type="button" disabled={index === values.length - 1} aria-label={`Bajar ${item.toLowerCase()} ${index + 1}`} onClick={() => move(index, 1)}>↓</button>
              </>}
              <button type="button" aria-label={`Quitar ${item.toLowerCase()} ${index + 1}`} onClick={() => set(key, values.filter((_, i) => i !== index))}>Quitar</button>
            </div>
          </div>
        ))}
        <button type="button" disabled={values.length >= 100} onClick={() => {
          focusNewRow.current = { key, index: values.length }
          set(key, [...values, ''])
        }}>Agregar {item.toLowerCase()}</button>
      </fieldset>
    )
  }
  return <div className="admin-card recipe-editor">
    <h2>{current ? 'Editar receta' : 'Nueva receta'}</h2>
    {current && <p className="admin-recipe-status">{labels[current.state]}</p>}
    {blocker.state === 'blocked' && <div ref={dialog} role="dialog" aria-modal="true" aria-label="Cambios de receta pendientes" onKeyDown={(event) => { if (event.key === 'Escape') blocker.reset(); if (event.key === 'Tab') { event.preventDefault(); const items = [...dialog.current.querySelectorAll('button')]; items[(items.indexOf(document.activeElement) + 1) % items.length]?.focus() } }}><p>Tenés cambios sin guardar. ¿Descartarlos y salir?</p><button onClick={() => blocker.reset()}>Seguir editando</button><button onClick={() => blocker.proceed()}>Descartar y salir</button></div>}
    {preview ? <div><button onClick={() => setPreview(false)}>Volver a editar</button><Suspense fallback={<p>Cargando vista previa...</p>}><RecipeBook recipe={{ ...draft, id: current?.id || 'preview', image_url: photo }} preview /></Suspense></div>
      : <form ref={form} onSubmit={(event) => { event.preventDefault(); save('draft') }}>
        <fieldset disabled={busy}>
          <label>Título de la receta<input name="title" required maxLength={160} value={draft.title} placeholder="Ej. Budín de limón" onChange={(event) => set('title', event.target.value)} /></label>
          <ImagePicker label="Foto de la receta" file={file} onChange={selectPhoto} photo={photo} disabled={busy} />
          <div className="admin-recipe-lists">
            {list('ingredients', 'Ingredientes', 'Ingrediente', 400, 'Ej. 200 g de harina')}
            {list('steps', 'Preparación', 'Paso', 4000, 'Ej. Mezclá la harina con el azúcar.')}
          </div>
          <details className="admin-details">
            <summary>Detalles opcionales</summary>
            <div>
              <label>Descripción<textarea maxLength={2000} rows={2} value={draft.description} onChange={(event) => set('description', event.target.value)} /></label>
              <div className="admin-field-grid">
                <label>Etiquetas (separadas por comas)<input maxLength={612} value={draft.tags} placeholder="Ej. Para el mate, Casero" onChange={(event) => set('tags', event.target.value)} /></label>
                <label>Orden de la receta<input type="number" min={0} max={1000000} step={1} value={draft.position} onChange={(event) => set('position', Number(event.target.value))} /></label>
              </div>
            </div>
          </details>
        </fieldset>
        <div className="admin-recipe-footer">
          {(validation || error) && <p role="alert" className="text-red-700">{validation || error}</p>}
          {notice && <p role="status">{notice}</p>}
          <p className="admin-hint">Con el título podés guardar un borrador. Para publicar, agregá una foto, ingredientes y pasos.</p>
          <div className="admin-actions">
            <button className="primary" type="submit" disabled={busy || uncertain}>{busy ? 'Guardando...' : 'Guardar borrador'}</button>
            <button type="button" disabled={busy || uncertain} onClick={() => save('publish')}>Publicar</button>
            <button type="button" disabled={busy} onClick={() => setPreview(true)}>Vista previa</button>
            <button type="button" disabled={busy} onClick={cancel}>{uncertain ? 'Volver al listado' : 'Cancelar'}</button>
            {error && current && <button type="button" disabled={busy} onClick={reload}>Recargar receta</button>}
          </div>
          {current?.has_published && <button className="admin-danger" type="button" disabled={busy} onClick={() => save('unpublish')}>Retirar publicación</button>}
        </div>
      </form>}
  </div>
}

export default function AdminRecipes() {
  const [attempt, setAttempt] = useState(0); const [result, setResult] = useState(null)
  const [editing, setEditing] = useState(null); const [open, setOpen] = useState(false)
  useEffect(() => {
    let active = true; const controller = new AbortController()
    recipesApi.list(controller.signal).then((items) => { if (active) setResult({ attempt, items }) }).catch((error) => { if (active && error.name !== 'AbortError') setResult({ attempt, error }) })
    return () => { active = false; controller.abort() }
  }, [attempt])
  const refresh = () => setAttempt((value) => value + 1)
  return <main className="admin-page">
    <div className="admin-page-heading"><h1>Recetas</h1>{!open && <button className="admin-button admin-primary" onClick={() => { setEditing(null); setOpen(true) }}>Nueva receta</button>}</div>
    {open && <RecipeForm key={editing?.id || 'new'} recipe={editing} onClose={() => { setOpen(false); refresh() }} onSaved={refresh} />}
    {!open && (result?.attempt !== attempt ? <p role="status">Cargando recetas...</p> : result.error ? <div role="alert">No pudimos cargar las recetas. <button className="admin-button" onClick={refresh}>Reintentar recetas</button></div> : <ul className="space-y-3">{!result.items.length && <li className="admin-empty">Todavía no hay recetas guardadas.</li>}{result.items.map((recipe) => <li key={recipe.id} className="admin-row"><div className="flex-1 min-w-0"><h2 className="font-serif text-xl">{recipe.working.title}</h2><p className="admin-hint">{labels[recipe.state]}</p></div><button className="admin-button" onClick={() => { setEditing(recipe); setOpen(true) }}>Editar</button></li>)}</ul>)}
  </main>
}
