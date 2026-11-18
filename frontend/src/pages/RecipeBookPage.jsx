import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { recipesApi } from '../recipes/api'
import RecipeBook from '../recipes/RecipeBook'

export default function RecipeBookPage() {
  const [tag, setTag] = useState(''); const [id, setId] = useState(null)
  const [attempt, setAttempt] = useState(0); const [catalog, setCatalog] = useState(null)
  const [detail, setDetail] = useState(null)
  const prefetched = useRef(null)
  const catalogKey = tag + ':' + attempt
  useEffect(() => {
    let active = true; const controller = new AbortController()
    Promise.all([recipesApi.publicList(tag, controller.signal), recipesApi.tags(controller.signal)])
      .then(([index, tags]) => { if (active) setCatalog({ key: catalogKey, index, tags }) })
      .catch((error) => { if (active && error.name !== 'AbortError') setCatalog({ key: catalogKey, index: [], tags: [], error }) })
    return () => { active = false; controller.abort() }
  }, [tag, attempt, catalogKey])
  useEffect(() => {
    if (!id) return
    let active = true; const controller = new AbortController()
    const cached = prefetched.current?.id === id ? prefetched.current : null
    if (cached) prefetched.current = null
    const request = cached ? Promise.resolve(cached.recipe) : recipesApi.publicRead(id, controller.signal)
    request.then((recipe) => { if (active) setDetail({ id, recipe, attempt }) })
      .catch((error) => {
        if (active && error.name !== 'AbortError') setDetail((previous) => ({ id, recipe: previous?.recipe, error, attempt }))
      })
    return () => { active = false; controller.abort() }
  }, [id, attempt])
  const current = catalog?.key === catalogKey ? catalog : null
  const selected = detail?.id === id && detail.attempt === attempt ? detail : null
  const index = current?.index
  const position = index?.findIndex((item) => item.id === id) ?? -1
  const nextId = index?.[position + 1]?.id
  const recipe = id ? detail?.recipe || null : null
  const displayedPosition = index?.findIndex((item) => item.id === recipe?.id) ?? -1
  useEffect(() => {
    if (!nextId || (id && !selected?.recipe)) return
    const controller = new AbortController()
    recipesApi.publicRead(nextId, controller.signal).then((recipe) => {
      if (!controller.signal.aborted) prefetched.current = { id: nextId, recipe }
    }).catch(() => {})
    return () => controller.abort()
  }, [id, nextId, selected?.recipe])

  function move(direction) {
    const next = index?.[position + direction]
    if (!next || (id && !selected)) return false
    setId(next.id)
    return true
  }
  return <main className="min-h-screen bg-surface">
    <nav aria-label="Navegación del recetario" className="flex flex-wrap justify-between gap-4 px-5 py-5 border-b border-lavender-border text-sm"><Link to="/">← Ideas Tita</Link><div className="flex gap-5"><Link to="/#carta-budines">Catálogo</Link><Link to="/admin/recetas">Administración</Link></div></nav>
    <RecipeBook recipe={recipe} index={index || []} tags={current?.tags || []}
      selectedTag={tag} onTag={(value) => { prefetched.current = null; setTag(value); setId(null); setDetail(null) }} onSelect={setId}
      loading={!current || (!!id && !selected)} error={current?.error || selected?.error}
      retry={() => { prefetched.current = null; setAttempt((value) => value + 1) }}
      onAdjacent={move} canReadPrevious={position > 0} canReadNext={position >= 0 && !!nextId}
      nextTitle={displayedPosition >= 0 ? index[displayedPosition + 1]?.title : null} />
  </main>
}
