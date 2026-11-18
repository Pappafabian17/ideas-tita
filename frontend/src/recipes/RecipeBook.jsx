import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { paginate, pageForMarker, recipeBlocks } from './pagination'
import { blockElement } from './paper'
import { pageSwipeDirection } from './swipe'
import { resolveImageUrl } from '../api/client'
import { LOGO_URL } from '../config/brand'
import './recipes.css'

export default function RecipeBook({ recipe = null, index = [], onSelect, loading = false, error = null, retry, tags = [], selectedTag = '', onTag, preview = false, onAdjacent, nextTitle, canReadPrevious = false, canReadNext = false }) {
  const stage = useRef(null); const host = useRef(null); const adapter = useRef(null)
  const staticSwipe = useRef(null)
  const focusAfterOpen = useRef(false)
  const nextButton = useRef(null)
  const marker = useRef(null); const logicalPage = useRef(0)
  const backClosed = useRef(false)
  const [layout, setLayout] = useState({ width: 300, height: 540, portrait: true })
  const [sheets, setSheets] = useState([])
  const [page, setPage] = useState(0)
  const [turning, setTurning] = useState(false)
  const [simple, setSimple] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [ready, setReady] = useState(false)
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false)
  const [indexPart, setIndexPart] = useState(0)
  const [fontAttempt, setFontAttempt] = useState(0)
  const openedRecipe = useRef(null)
  const browse = useRef({ onAdjacent, loading })
  browse.current = { onAdjacent, loading }
  const publicBook = !!onAdjacent
  const recipeStart = layout.portrait ? 2 : 3
  const preserveScroll = useCallback(() => {
    const section = stage.current
    if (!publicBook || !section) return
    if (window.scrollY === 0) {
      section.style.removeProperty('--book-scroll-floor')
      return
    }
    // Keep the current viewport reachable when the index under the book disappears.
    const floor = document.documentElement.clientHeight - section.getBoundingClientRect().top
    section.style.setProperty('--book-scroll-floor', `${Math.max(0, Math.ceil(floor))}px`)
  }, [publicBook])
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    query?.addEventListener('change', update)
    return () => query?.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    let active = true
    document.fonts?.ready.then(() => { if (active) setFontAttempt((value) => value + 1) })
    const observe = new ResizeObserver(() => {
      const available = stage.current?.clientWidth || 320
      const portrait = available < 780
      const width = Math.floor(Math.min(portrait ? available - 20 : (available - 40) / 2, 430))
      setLayout((old) => old.width === width && old.portrait === portrait ? old : { width, height: Math.round(width * 1.48 + 70), portrait })
    })
    observe.observe(stage.current)
    return () => { active = false; observe.disconnect() }
  }, [])
  useEffect(() => {
    if (!recipe) {
      if (openedRecipe.current) {
        openedRecipe.current = null
        setSheets([])
        logicalPage.current = 1
        setPage(1)
      }
      return
    }
    const measure = document.createElement('div'); measure.className = 'recipe-paper-content recipe-measure'
    measure.style.width = layout.width - 64 + 'px'; document.body.append(measure)
    const next = paginate(recipeBlocks(recipe), layout.height - 94, (block) => {
      const element = blockElement(block); measure.replaceChildren(element)
      const style = getComputedStyle(element)
      return element.getBoundingClientRect().height + parseFloat(style.marginTop || 0) + parseFloat(style.marginBottom || 0)
    })
    measure.remove()
    setSheets(next)
    const newRecipe = openedRecipe.current !== recipe.id
    if (newRecipe) preserveScroll()
    openedRecipe.current = recipe.id
    if (newRecipe) marker.current = null
    let destination = logicalPage.current
    if (newRecipe && (destination > 0 || preview)) destination = recipeStart
    else if (backClosed.current) destination = recipeStart + next.length + Number(!layout.portrait && next.length % 2 === 1)
    else if (destination > 1) destination = pageForMarker(next, marker.current) + recipeStart
    logicalPage.current = destination; setPage(destination)
  }, [recipe, layout, fontAttempt, recipeStart, preview, preserveScroll])
  const pages = useMemo(() => [
    { cover: true, blocks: [{ kind: 'photo', url: LOGO_URL, text: 'Ideas Tita', key: 'logo' }, { kind: 'title', text: 'Libro de recetas de Ideas Tita', key: 'cover-title' }, { kind: 'description', text: 'Recetas para guardar, compartir y volver a preparar.', key: 'cover-note' }] },
    { blocks: [{ kind: 'title', text: 'Nuestro recetario', key: 'index' }, { kind: 'description', text: 'Un poquito de harina, un recuerdo y muchas ganas de compartir. Elegí una receta en el índice para empezar.', key: 'welcome' }] },
    ...(!layout.portrait ? [{ blocks: [{ kind: 'title', text: 'Antes de empezar', key: 'intro' }, { kind: 'description', text: 'Prepará los ingredientes y regalate un momento para cocinar.', key: 'intro-note' }] }] : []),
    ...sheets.map((blocks) => ({ blocks })),
    ...(publicBook && !sheets.length ? [{ blocks: [{ kind: 'title', text: 'Recetas', key: 'recipes' }] }] : []),
    // The turning engine pairs odd and even pages in landscape mode.
    ...(!layout.portrait && (sheets.length || Number(publicBook)) % 2 ? [{ blocks: [], spreadSpacer: true }] : []),
    { cover: !(nextTitle && sheets.length), backCover: !(nextTitle && sheets.length), blocks: nextTitle && sheets.length
      ? [{ kind: 'heading', text: 'Siguiente receta', key: 'next' }, { kind: 'title', text: nextTitle, key: 'next-title' }]
      : [{ kind: 'title', text: 'Hecho con amor', key: 'end' }, { kind: 'description', text: 'Ideas Tita · Las mejores recetas siempre se comparten.', key: 'end-note' }] },
  ], [sheets, publicBook, layout.portrait, nextTitle])
  const last = pages.length - 1
  const hasBackCover = pages[last].backCover
  const onFlip = useCallback((value) => {
    const previous = logicalPage.current
    if (previous !== value) preserveScroll()
    logicalPage.current = value; setPage(value)
    backClosed.current = value === last && hasBackCover
    const block = sheets[value - recipeStart]?.[0]
    if (block) marker.current = { key: block.key, offset: block.offset || 0 }
    if (!sheets.length || browse.current.loading) return
    if (value === last && !hasBackCover) browse.current.onAdjacent?.(1)
    if (value === 1 && previous === recipeStart) browse.current.onAdjacent?.(-1)
  }, [sheets, last, hasBackCover, recipeStart, preserveScroll])
  useEffect(() => {
    if (!recipe && !loading && !error && page === recipeStart) {
      browse.current.onAdjacent?.(1)
    }
  }, [recipe, loading, error, page, recipeStart])
  useLayoutEffect(() => {
    if (reduced || simple) { setTurning(false); return }
    setReady(false)
    let active = true; let instance
    import('./flipAdapter').then(({ createBook }) => {
      if (active && host.current) return createBook(host.current, { ...layout, pages, initial: logicalPage.current, onFlip, onState: (value) => setTurning(value !== 'read') })
    })
      .then(async (value) => { instance = value; if (!active) { value?.destroy(); return }; const loaded = await value?.ready; if (active) { adapter.current = value; setReady(!!loaded); setTurning(false) } })
      .catch(() => { if (active) { setUnavailable(true); setTurning(false) } })
    return () => { active = false; instance?.destroy(); adapter.current = null }
  }, [pages, layout, onFlip, reduced, simple])
  const still = reduced || unavailable || simple
  useLayoutEffect(() => {
    if (!focusAfterOpen.current || page !== 1 || turning || (!still && !ready)) return
    focusAfterOpen.current = false
    nextButton.current?.focus({ preventScroll: true })
  }, [page, turning, still, ready])

  function turn(value) {
    if (turning) return
    const next = Math.max(0, Math.min(pages.length - 1, value))
    if (page !== next) preserveScroll()
    logicalPage.current = next
    if (still) onFlip(next)
    else adapter.current?.turn(next)
  }
  function openBook(moveFocus) {
    if (!still && !ready) return
    focusAfterOpen.current = moveFocus
    turn(1)
  }
  function goToBookPage(value) {
    turn(value)
    if (simple) setSimple(false)
  }
  const waitingForRecipe = loading && page >= recipeStart
  function stepWithoutAnimation(direction) {
    const destination = page + direction
    turn(pages[destination]?.spreadSpacer ? destination + direction : destination)
  }
  function next() {
    if (turning || waitingForRecipe) return
    if (simple) {
      if (canReadNext && !loading) onAdjacent(1)
    } else if (still && page === 1 && publicBook) turn(recipeStart)
    else if (still) stepWithoutAnimation(1)
    else adapter.current?.next()
  }
  function previous() {
    if (turning) return
    if (simple) {
      if (canReadPrevious && !loading) onAdjacent(-1)
      return
    }
    if (page === recipeStart && recipe && onAdjacent?.(-1)) return
    if (still && page === recipeStart && publicBook) turn(1)
    else if (still) stepWithoutAnimation(-1)
    else adapter.current?.previous()
  }
  const visible = pages[page] || pages[0]
  const facing = !layout.portrait && page > 0 && !visible.backCover ? pages[page + 1] : null
  const visibleBlocks = facing ? [...visible.blocks, ...facing.blocks] : visible.blocks
  function startStaticSwipe(event) {
    if (!layout.portrait || event.pointerType !== 'touch' || !event.isPrimary) return
    staticSwipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function finishStaticSwipe(event) {
    const start = staticSwipe.current
    if (start?.id !== event.pointerId) return
    staticSwipe.current = null
    if (event.type !== 'pointerup') return
    const direction = pageSwipeDirection(start, { x: event.clientX, y: event.clientY }, layout.width)
    if (direction === 1) next()
    if (direction === -1) previous()
  }
  const openAboveBook = layout.portrait && publicBook
  const openButton = <button className="book-forward" disabled={!still && !ready} onClick={event => openBook(event.detail === 0)}>
    Abrir libro <span aria-hidden="true">→</span>
  </button>
  return <section className="recipe-library" ref={stage} aria-label="Libro de recetas" onKeyDown={(event) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) return
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      if (page === 0) openBook(true)
      else next()
    }
    if (event.key === 'ArrowLeft') { event.preventDefault(); previous() }
  }}>
    <div className="book-heading"><span className="recipe-kicker">DE NUESTRO CUADERNO A TU COCINA</span><h1>Un libro lleno de cosas ricas</h1><p>{layout.portrait ? 'Deslizá el dedo hacia los lados sobre el libro para pasar las hojas.' : 'Abrí la tapa y pasá las hojas para leer las recetas.'}</p></div>
    {onTag && <div className="book-navigation">
      <div className="recipe-tabs" aria-label="Etiquetas del recetario" inert={page === 0}>
        <button aria-pressed={!selectedTag} onClick={() => { onTag(''); goToBookPage(1); setIndexPart(0) }}>Todas</button>
        {tags.map((tag) => <button key={tag.key} aria-pressed={selectedTag === tag.key} onClick={() => { onTag(tag.key); goToBookPage(1); setIndexPart(0) }}>{tag.label}</button>)}
      </div>
      {openAboveBook && page === 0 && <div className="book-controls book-opening">{openButton}</div>}
    </div>}
    <div className={'notebook-stage ' + (layout.portrait ? 'is-portrait ' : 'is-spread ') + (page === 0 ? 'is-closed' : '')} style={{ '--paper-width': layout.width + 'px', '--paper-height': layout.height + 'px' }}>
      {!still && <div ref={host} aria-hidden="true" className={ready ? 'book-engine' : 'book-engine is-pending'} data-testid="book-engine" />}
      {!still && !ready && <div className={'book-fallback' + (visible.backCover ? ' is-back' : '')} aria-hidden="true">
        {[visible, ...(facing ? [facing] : [])].map((sheet, index) => (
          <div key={index} className={'notebook-leaf static-paper' + (sheet.cover ? ' notebook-cover' : '') + (sheet.backCover ? ' notebook-back-cover' : '') + (facing && index === 0 ? ' --left' : '')}>
            <div className="recipe-paper-content">{sheet.blocks.map((block, i) => <Block block={block} key={i} />)}</div>
            {!sheet.cover && !sheet.spreadSpacer && <span className="paper-number">{page + index}</span>}
          </div>
        ))}
      </div>}
      {still && !simple && <div className={'static-paper notebook-leaf ' + (visible.cover ? 'notebook-cover' : '') + (visible.backCover ? ' notebook-back-cover' : '')}
        onPointerDown={startStaticSwipe} onPointerUp={finishStaticSwipe} onPointerCancel={finishStaticSwipe} onLostPointerCapture={finishStaticSwipe}>
        <div className="recipe-paper-content">{visible.blocks.map((block, i) => <Block block={block} key={i} />)}</div>
      </div>}
      {!still && <article className="sr-only" aria-label="Hoja actual">{visibleBlocks.map((block, i) => <Block block={block} key={i} />)}</article>}
      {simple && recipe && <article className="recipe-linear"><h2>{recipe.title}</h2>{recipe.image_url && <figure className="recipe-photo"><img src={resolveImageUrl(recipe.image_url)} alt={recipe.title} /><figcaption>{recipe.title}</figcaption><span aria-hidden="true" className="paper-clip" /></figure>}{recipe.description && <p>{recipe.description}</p>}<h3>Ingredientes</h3><ul>{recipe.ingredients.map((item, i) => <li key={i}>{item}</li>)}</ul><h3>Preparación</h3><ol>{recipe.steps.map((item, i) => <li key={i}>{item}</li>)}</ol></article>}
    </div>
    <div className="book-controls">
      {page === 0 && !openAboveBook && openButton}
      {page > 0 && <>
        {simple ? publicBook && <>
          <button onClick={previous} disabled={loading || !canReadPrevious}><span aria-hidden="true">←</span> Receta anterior</button>
          <button className="book-forward" onClick={next} disabled={loading || !canReadNext}>Receta siguiente <span aria-hidden="true">→</span></button>
        </> : <>
          <button onClick={previous} disabled={turning || (!still && !ready)}><span aria-hidden="true">←</span> Anterior</button>
          <button ref={nextButton} className="book-forward" onClick={next} disabled={turning || waitingForRecipe || (!still && !ready) || page === pages.length - 1}>Siguiente <span aria-hidden="true">→</span></button>
        </>}
        <button onClick={() => goToBookPage(1)} disabled={turning || (!still && !ready)}>Índice</button>
        <button onClick={() => goToBookPage(0)} disabled={turning || (!still && !ready)}>Cerrar libro</button>
      </>}
      {page > 0 && recipe && <button aria-pressed={simple} onClick={() => setSimple(!simple)}>{simple ? 'Volver al cuaderno' : 'Lectura simple'}</button>}
    </div>
    <p aria-live="polite" className="book-position">{page === 0 ? 'El libro está cerrado' : simple && recipe ? (loading ? 'Cargando receta...' : recipe.title) : visible.backCover ? 'Fin del recetario · Libro cerrado' : page === 1 ? 'Índice del recetario' : loading ? 'Cargando receta...' : `${recipe?.title || 'Recetario'} · Hoja ${Math.max(1, Math.min(sheets.length, page - recipeStart + 1))} de ${Math.max(1, sheets.length)}`}</p>
    {page > 0 && (page <= 1 || !recipe) && <div className="recipe-index">
      <h2>Índice de recetas</h2>
      {loading && <p role="status">Cargando recetas...</p>}
      {error && <div role="alert"><p>{error.status === 404 ? 'Esta receta ya no está publicada.' : 'No pudimos cargar las recetas.'}</p><button onClick={retry}>Reintentar recetas</button></div>}
      {!loading && !error && !index.length && <p>Este cuaderno todavía no tiene recetas publicadas para esta selección.</p>}
      <ol>{index.slice(indexPart * 10, indexPart * 10 + 10).map((item) => <li key={item.id}><button onClick={() => onSelect?.(item.id)}>{item.title}<span aria-hidden="true">↗</span></button></li>)}</ol>
      {indexPart > 0 && <button onClick={() => setIndexPart(indexPart - 1)}>Índice anterior</button>}
      {(indexPart + 1) * 10 < index.length && <button onClick={() => setIndexPart(indexPart + 1)}>Más recetas</button>}
    </div>}
    {page > 1 && recipe && error && <div role="alert">No pudimos actualizar la receta. <button onClick={retry}>Reintentar recetas</button><button onClick={() => goToBookPage(1)}>Volver al índice</button></div>}
    {preview && <p className="book-position">Vista previa privada · todavía no publicado</p>}
  </section>
}

function Block({ block }) {
  if (block.kind === 'photo') return <figure className="recipe-photo"><img src={resolveImageUrl(block.url)} alt={block.text} /><figcaption>{block.text}</figcaption><span className="paper-clip" aria-hidden="true" /></figure>
  const text = (block.kind === 'step' ? `${block.index + 1}${block.offset ? ' (continuación)' : ''}. ` : block.kind === 'ingredient' ? '• ' : '') + block.text
  return block.kind === 'title' ? <h2 className="recipe-title">{text}</h2> : block.kind === 'heading' ? <h3 className="recipe-heading">{text}</h3> : <p className={'recipe-block recipe-' + block.kind}>{text}</p>
}
