import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useBlocker } from 'react-router-dom'
import { contentApi } from '../../content/api'
import sections from '../../content/fields.json'
import { getSession, subscribeSession } from '../../api/session'
import ContentPreview from './ContentPreview'

const copy = (value) => structuredClone(value)
const getValue = (object, path) => path.split('.').reduce((value, part) => value?.[part], object)
function setValue(object, path, value) {
  const next = copy(object)
  const parts = path.split('.')
  const parent = parts.slice(0, -1).reduce((current, part) => current[part], next)
  parent[parts.at(-1)] = value
  return next
}

function ContentEditor({ initial }) {
  const [published, setPublished] = useState(initial)
  const [section, setSection] = useState('announcement')
  const [draft, setDraft] = useState(() => copy(initial.content.announcement))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState([])
  const [notice, setNotice] = useState('')
  const [comparison, setComparison] = useState(null)
  const [preview, setPreview] = useState(false)
  const [comparing, setComparing] = useState(false)
  const savingRef = useRef(false)
  const session = useSyncExternalStore(subscribeSession, getSession)
  const activeRef = useRef(true)
  const titleRef = useRef(null)
  const navigationDialog = useRef(null)
  const originalDefinition = sections.find((item) => item.id === section)
  const definition = section === 'brand' ? { ...originalDefinition, fields: originalDefinition.fields.filter((field) => !['budinLabel', 'sweetsLabel'].includes(field.path)) } : originalDefinition
  const dirty = JSON.stringify(draft) !== JSON.stringify(published.content[section])
  const blocker = useBlocker(() => dirty && session.status === 'authenticated')

  useEffect(() => {
    if (blocker.state === 'blocked') navigationDialog.current?.querySelector('button')?.focus()
  }, [blocker.state])

  useEffect(() => {
    activeRef.current = true
    function warn(event) {
      if (dirty && session.status === 'authenticated') { event.preventDefault(); event.returnValue = '' }
    }
    window.addEventListener('beforeunload', warn)
    function beforeLogout(event) {
      if (dirty && !window.confirm('Tenés cambios sin publicar. ¿Querés descartarlos y cerrar sesión?')) event.preventDefault()
    }
    window.addEventListener('admin-before-logout', beforeLogout)
    return () => {
      activeRef.current = false
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener('admin-before-logout', beforeLogout)
    }
  }, [dirty, session.status])

  function selectSection(event) {
    if (saving) return
    const value = event.target.value
    if (dirty && !window.confirm('Tenés cambios sin publicar. ¿Querés descartarlos y cambiar de sección?')) return
    setSection(value)
    setDraft(copy(published.content[value]))
    setError(''); setFieldErrors([]); setNotice(''); setComparison(null); setPreview(false)
  }

  function change(path, value) {
    setDraft((current) => setValue(current, path, value))
    setNotice('')
    setFieldErrors((current) => current.filter((item) => item.path !== path))
  }

  async function save(event) {
    event.preventDefault()
    if (savingRef.current) return
    if (section === 'hero' && ![draft.titleBefore, draft.titleEmphasis, draft.titleAfter].some((value) => value.trim())) {
      setError('Completá al menos una parte del título principal.')
      return
    }
    savingRef.current = true
    setSaving(true); setError(''); setNotice(''); setFieldErrors([])
    try {
      const updated = await contentApi.publish(section, published.revision, draft)
      if (!activeRef.current) return
      setPublished(updated)
      setDraft(copy(updated.content[section]))
      setComparison(null)
      setNotice('Guardado y publicado.')
    } catch (failure) {
      if (!activeRef.current || failure.status === 401) return
      setFieldErrors(failure.fieldErrors || [])
      setError(failure.status === 409 ? 'El contenido cambió en otra pestaña. Tus cambios siguen aquí; compará lo publicado antes de continuar.'
        : failure.status === 0 || failure.status >= 500 ? 'No pudimos confirmar la publicación. Tus cambios siguen aquí. Consultá lo publicado antes de reintentar.'
        : 'Revisá los campos indicados antes de publicar. ' + failure.message)
    } finally {
      savingRef.current = false
      if (activeRef.current) setSaving(false)
    }
  }

  async function compare() {
    setComparing(true)
    try {
      const latest = await contentApi.read()
      if (activeRef.current) { setComparison(latest); setNotice('Consultamos lo publicado. Tu edición local no fue modificada.') }
    } catch (failure) {
      if (activeRef.current && failure.status !== 401) setError(failure.message)
    } finally {
      if (activeRef.current) setComparing(false)
    }
  }

  function discard() {
    if (dirty && !window.confirm('¿Descartar los cambios sin publicar?')) return
    const latest = comparison || published
    setPublished(latest); setDraft(copy(latest.content[section]))
    setError(''); setFieldErrors([]); setNotice('Cambios locales descartados.'); setComparison(null); setPreview(false)
  }

  function closePreview() {
    setPreview(false)
    titleRef.current?.focus()
  }

  return (
    <main className="content-editor admin-page">
      <div className="admin-page-heading"><h1 ref={titleRef} tabIndex={-1}>Contenido del sitio</h1></div>
      <p className="text-sm mb-4">Revisá los datos comerciales iniciales: pueden contener textos y contactos provisionales. Guardar y publicar cambia el sitio visible para las próximas visitas.</p>
      <div className="block mb-5 max-w-sm"><label htmlFor="content-section">Sección</label>
        <select id="content-section" value={section} onChange={selectSection} disabled={saving} className="block w-full mt-2 rounded-xl border border-lavender-border p-3">
          {sections.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}
        </select>
      </div>
      {blocker.state === 'blocked' && <div ref={navigationDialog} role="dialog" aria-modal="true" aria-label="Cambios sin publicar" className="p-4 mb-4 border rounded-xl bg-surface-card"
        onKeyDown={(event) => {
          if (event.key === 'Escape') { event.preventDefault(); blocker.reset(); titleRef.current?.focus() }
          if (event.key === 'Tab') {
            const buttons = [...event.currentTarget.querySelectorAll('button')]
            const next = (buttons.indexOf(document.activeElement) + (event.shiftKey ? buttons.length - 1 : 1)) % buttons.length
            event.preventDefault(); buttons[next]?.focus()
          }
        }}>
        <p>Tenés cambios sin publicar. ¿Querés salir y descartarlos?</p>
        <button type="button" onClick={() => blocker.reset()}>Seguir editando</button>
        <button type="button" onClick={() => blocker.proceed()}>Descartar y salir</button>
      </div>}
      {error && <p role="alert" className="text-red-700 mb-4">{error}</p>}
      {notice && <p role="status" className="mb-4">{notice}</p>}
      {section === 'catalogs' && <p className="p-5 border rounded-xl">Los títulos y textos del catálogo ahora se editan en <Link to="/admin/categorias" className="underline">Categorías</Link>.</p>}
      {!preview && section !== 'catalogs' && <form onSubmit={save} className="admin-card admin-form">
        <h2 className="font-serif text-xl">{definition.label}</h2>
        {section === 'contact' && <p className="text-sm">WhatsApp incluye código de país. La plantilla de producto debe contener una sola vez {'{producto}'}. Email e Instagram son opcionales.</p>}
        {definition.fields.map((field) => {
          const value = getValue(draft, field.path)
          const id = 'content-' + field.path.replaceAll('.', '-')
          const failures = fieldErrors.filter((item) => item.path === field.path)
          const common = { id, disabled: saving, 'aria-invalid': failures.length > 0 || undefined, 'aria-describedby': failures.length ? id + '-error' : undefined }
          return <div key={field.path}>
            <label htmlFor={id} className={field.type === 'checkbox' ? 'flex items-center gap-3' : 'block'}>
              {field.type === 'checkbox' && <input {...common} type="checkbox" checked={value} onChange={(event) => change(field.path, event.target.checked)} />}
              {field.label}{field.type !== 'checkbox' && !field.required && <span className="text-sm text-ink-muted"> (opcional)</span>}
            </label>
            {field.type !== 'checkbox' && (field.type === 'textarea'
              ? <textarea {...common} value={value} maxLength={field.maxLength} required={field.required} rows={3}
                  onChange={(event) => change(field.path, event.target.value)} className="block w-full min-w-0 p-3 mt-1 border border-lavender-border rounded-xl" />
              : <input {...common} type="text" value={value} maxLength={field.maxLength} required={field.required}
                  onChange={(event) => change(field.path, event.target.value)} className="block w-full min-w-0 p-3 mt-1 border border-lavender-border rounded-xl" />)}
            {failures.length > 0 && <p id={id + '-error'} className="text-red-700 text-sm">{failures.map((item) => item.message).join(' ')}</p>}
            {field.maxLength && <small className="text-ink-muted">{String(value).length}/{field.maxLength} caracteres</small>}
          </div>
        })}
        <div className="admin-actions">
          <button type="submit" disabled={saving || !dirty} className="admin-button admin-primary">{saving ? 'Publicando...' : 'Guardar y publicar'}</button>
          <button type="button" disabled={saving} onClick={() => setPreview(true)} className="admin-button">Vista previa</button>
          <button type="button" disabled={saving} onClick={discard} className="admin-button">Cancelar</button>
        </div>
      </form>}
      {error && <button type="button" onClick={compare} disabled={comparing || saving} className="my-4 px-4 py-2 border rounded-xl">{comparing ? 'Consultando...' : 'Consultar lo publicado'}</button>}
      {comparison && <section aria-label="Comparación de cambios" className="my-4 p-4 bg-surface-card border rounded-xl">
        <h2 className="font-serif text-xl mb-3">Tu edición y lo publicado</h2>
        <dl className="space-y-4">
          {definition.fields.filter((field) => JSON.stringify(getValue(draft, field.path)) !== JSON.stringify(getValue(comparison.content[section], field.path))).map((field) => <div key={field.path}>
            <dt className="font-bold">{field.label}</dt>
            <dd className="break-words">Tu edición: {String(getValue(draft, field.path))}</dd>
            <dd className="break-words">Publicado: {String(getValue(comparison.content[section], field.path))}</dd>
          </div>)}
        </dl>
        {JSON.stringify(draft) === JSON.stringify(comparison.content[section]) && <p>Tu edición coincide con lo publicado.</p>}
        <button type="button" onClick={discard} className="mt-4 px-4 py-2 border rounded-xl">Recargar y descartar mi edición</button>
        <p className="mt-2 text-sm">Para conservar una edición diferente, copiá los textos que necesitás, recargá y volvé a editarlos. No sobrescribimos automáticamente cambios de otra pestaña.</p>
      </section>}
      {preview && <ContentPreview content={{ ...published.content, [section]: draft }} onClose={closePreview} />}
    </main>
  )
}

export default function AdminContent() {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)
  useEffect(() => {
    let active = true
    contentApi.read().then((value) => { if (active) setResult({ attempt, value }) })
      .catch((error) => { if (active && error.status !== 401) setResult({ attempt, error }) })
    return () => { active = false }
  }, [attempt])
  if (result?.attempt !== attempt) return <p role="status" className="p-6">Cargando contenido...</p>
  if (result.error) return <div className="p-6"><p role="alert">{result.error.message}</p><button onClick={() => setAttempt((value) => value + 1)}>Reintentar</button></div>
  return <ContentEditor initial={result.value} />
}
