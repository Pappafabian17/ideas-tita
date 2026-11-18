import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useBlocker } from 'react-router-dom'
import { categoriesApi } from '../../categories/api'
import { useCategoryList } from '../../categories/useCategoryList'
import { getSession, subscribeSession } from '../../api/session'

const empty = { name: '', navigationLabel: '', description: '', position: 0, eyebrow: '', note: '', emptyText: 'Pronto vamos a sumar productos en esta categoría.' }
const pick = (value) => Object.fromEntries(Object.keys(empty).map((key) => [key, value[key]]))
const fields = [
  { key: 'name', label: 'Nombre de la categoría', max: 200, required: true },
  { key: 'navigationLabel', label: 'Rótulo corto de navegación (opcional)', max: 80 },
  { key: 'description', label: 'Descripción (opcional)', max: 2000, area: true },
  { key: 'position', label: 'Orden de aparición', number: true, required: true },
  { key: 'eyebrow', label: 'Etiqueta superior (opcional)', max: 200, extra: true },
  { key: 'note', label: 'Texto complementario (opcional)', max: 200, extra: true },
  { key: 'emptyText', label: 'Mensaje cuando no hay productos', max: 2000, area: true, required: true, extra: true },
]

function CategoryForm({ category, onSaved, onCancel }) {
  const [baseline, setBaseline] = useState(() => category ? pick(category) : { ...empty })
  const [draft, setDraft] = useState(() => category ? pick(category) : { ...empty })
  const [revision, setRevision] = useState(category?.revision)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState([])
  const [saving, setSaving] = useState(false)
  const [uncertain, setUncertain] = useState(false)
  const busy = useRef(false)
  const active = useRef(true)
  const dialog = useRef(null)
  const session = useSyncExternalStore(subscribeSession, getSession)
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline)
  const blocker = useBlocker(() => dirty && session.status === 'authenticated')

  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])
  useEffect(() => {
    function unload(event) { if (dirty && session.status === 'authenticated') { event.preventDefault(); event.returnValue = '' } }
    function logout(event) { if (dirty && !window.confirm('¿Descartar los cambios de categoría y cerrar sesión?')) event.preventDefault() }
    window.addEventListener('beforeunload', unload)
    window.addEventListener('admin-before-logout', logout)
    return () => { window.removeEventListener('beforeunload', unload); window.removeEventListener('admin-before-logout', logout) }
  }, [dirty, session.status])
  useEffect(() => { if (blocker.state === 'blocked') dialog.current?.querySelector('button')?.focus() }, [blocker.state])

  function cancel() {
    if (dirty && !window.confirm('¿Descartar los cambios sin guardar de la categoría?')) return
    onCancel()
  }
  async function save(event) {
    event.preventDefault()
    if (busy.current || uncertain) return
    busy.current = true
    setSaving(true); setError(''); setFieldErrors([])
    try {
      const result = category ? await categoriesApi.update(category.id, { ...draft, revision }) : await categoriesApi.create(draft)
      if (active.current) onSaved(result)
    } catch (failure) {
      if (!active.current || failure.status === 401) return
      setFieldErrors(failure.fieldErrors || [])
      const unknown = !failure.status || failure.status >= 500
      if (unknown && !category) setUncertain(true)
      setError(unknown ? 'No pudimos confirmar el guardado. Tus campos se conservan. Revisá el listado o recargá la categoría antes de reintentar.' : failure.message)
    } finally {
      busy.current = false
      if (active.current) setSaving(false)
    }
  }
  async function reload() {
    if (dirty && !window.confirm('¿Recargar la categoría guardada y descartar tu edición local?')) return
    setSaving(true)
    try {
      const latest = (await categoriesApi.list()).find((item) => item.id === category.id)
      if (!latest) throw new Error('No se encontró la categoría.')
      if (active.current) {
        setBaseline(pick(latest)); setDraft(pick(latest)); setRevision(latest.revision)
        setError(''); setFieldErrors([]); setUncertain(false)
      }
    } catch (failure) {
      if (active.current && failure.status !== 401) setError(failure.message)
    } finally { if (active.current) setSaving(false) }
  }
  function field(input) {
    const id = 'category-' + input.key
    const failures = fieldErrors.filter((item) => item.field === input.key)
    const common = { id, value: draft[input.key], required: input.required, disabled: saving,
      'aria-invalid': failures.length > 0 || undefined, 'aria-describedby': failures.length ? id + '-error' : undefined,
      onChange: (event) => {
        const value = input.number && event.target.value !== '' ? Number(event.target.value) : event.target.value
        setDraft((current) => ({ ...current, [input.key]: value }))
        setFieldErrors((current) => current.filter((item) => item.field !== input.key))
      },
      className: 'block w-full min-w-0 mt-1 p-3 border border-lavender-border rounded-xl',
    }
    return <div key={input.key} className="my-4">
      <label htmlFor={id}>{input.label}</label>
      {input.area ? <textarea {...common} maxLength={input.max} rows={3} />
        : <input {...common} type={input.number ? 'number' : 'text'} min={input.number ? 0 : undefined} max={input.number ? 1000000 : undefined} step={input.number ? 1 : undefined} maxLength={input.max} />}
      {failures.length > 0 && <p id={id + '-error'} className="text-red-700 text-sm">{failures.map((item) => item.message).join(' ')}</p>}
    </div>
  }
  return <form onSubmit={save} className="admin-card">
    <h2 className="text-xl font-serif">{category ? 'Editar categoría' : 'Nueva categoría'}</h2>
    <p className="text-sm mt-2">El nombre se muestra en el catálogo. El rótulo corto se usa en el menú; si queda vacío, usa el nombre. Guardar actualiza las próximas visitas.</p>
    {blocker.state === 'blocked' && <div ref={dialog} role="dialog" aria-modal="true" aria-label="Cambios de categoría pendientes" className="border rounded-xl p-4 my-4"
      onKeyDown={(event) => {
        if (event.key === 'Escape') { event.preventDefault(); blocker.reset() }
        if (event.key === 'Tab') {
          const buttons = [...event.currentTarget.querySelectorAll('button')]
          const next = (buttons.indexOf(document.activeElement) + (event.shiftKey ? buttons.length - 1 : 1)) % buttons.length
          event.preventDefault(); buttons[next]?.focus()
        }
      }}>
      <p>Tenés cambios sin guardar. ¿Querés descartarlos y salir?</p>
      <button type="button" onClick={() => blocker.reset()}>Seguir editando</button>
      <button type="button" onClick={() => blocker.proceed()}>Descartar y salir</button>
    </div>}
    {error && <p role="alert" className="text-red-700 my-3">{error}</p>}
    {fields.filter((input) => !input.extra).map(field)}
    <details className="admin-details"><summary>Textos complementarios</summary>{fields.filter((input) => input.extra).map(field)}</details>
    <div className="admin-actions mt-5">
      <button type="submit" disabled={saving || uncertain || !dirty} className="admin-button admin-primary">{saving ? 'Guardando...' : 'Guardar categoría'}</button>
      <button type="button" onClick={cancel} disabled={saving} className="admin-button">{uncertain ? 'Volver al listado' : 'Cancelar'}</button>
      {error && category && <button type="button" onClick={reload} disabled={saving} className="admin-button">Recargar categoría</button>}
    </div>
  </form>
}

export default function AdminCategories() {
  const state = useCategoryList()
  const [editing, setEditing] = useState(null)
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState('')
  function close() { setOpen(false); setEditing(null); state.retry() }
  function saved() { close(); setNotice('Categoría guardada. Ya está disponible para productos y el catálogo público.') }
  return <main className="admin-page">
    <div className="admin-page-heading">
      <h1>Categorías</h1>
      {!open && <button onClick={() => { setEditing(null); setOpen(true); setNotice('') }} className="admin-button admin-primary">Nueva categoría</button>}
    </div>
    {notice && <p role="status" className="mb-4">{notice}</p>}
    {open && <CategoryForm key={editing?.id || 'new'} category={editing} onSaved={saved} onCancel={close} />}
    {state.loading && <p role="status">Cargando categorías...</p>}
    {state.error && <div role="alert"><p>No pudimos cargar las categorías.</p><button onClick={state.retry}>Reintentar categorías</button></div>}
    {!state.loading && !state.error && !state.categories.length && <p>Todavía no hay categorías guardadas.</p>}
    {!open && <ul className="space-y-3">{state.categories.map((category) => <li key={category.id} className="admin-row">
      <div className="flex-1 min-w-0"><h2 className="font-serif text-xl break-words">{category.name}</h2><p className="text-sm">Orden: {category.position}</p></div>
      <button onClick={() => { setEditing(category); setOpen(true); setNotice('') }} className="admin-button">Editar</button>
    </li>)}</ul>}
  </main>
}
