import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { contentApi } from '../content/api'
import PublicSiteView from './PublicSiteView'

export default function PublicSite() {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    contentApi.public(controller.signal)
      .then(({ content }) => { if (active) setResult({ attempt, content }) })
      .catch((error) => {
        if (active && error.name !== 'AbortError') setResult((previous) => ({ attempt, error, content: previous?.content }))
      })
    return () => { active = false; controller.abort() }
  }, [attempt])
  if (!result?.content) {
    return <main className="p-6 min-h-screen bg-surface">
      <Link to="/admin/login">Administración</Link>
      {result?.attempt === attempt && result.error
        ? <div role="alert"><p>No pudimos cargar el contenido del sitio. Reintentá en unos momentos.</p><button onClick={() => setAttempt((value) => value + 1)}>Reintentar</button></div>
        : <p role="status">Cargando el sitio...</p>}
    </main>
  }
  return <>
    {result.error && <div role="alert" className="p-4">No pudimos actualizar el contenido. Mostramos la última lectura de esta visita. <button onClick={() => setAttempt((value) => value + 1)}>Reintentar</button></div>}
    <PublicSiteView content={result.content} />
  </>
}