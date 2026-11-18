import { useEffect, useRef, useState } from 'react'
import { usePublishedCategories } from '../../categories/context'

export default function CategoryMenu() {
  const { categories, loading, error } = usePublishedCategories()
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  const links = useRef(null)
  useEffect(() => { if (open) links.current?.querySelector('a')?.focus() }, [open])
  function close() { setOpen(false); trigger.current?.focus() }
  function keyboard(event) {
    if (event.key === 'Escape' && open) { event.preventDefault(); close() }
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault()
      if (!open) { setOpen(true); return }
      const items = [...links.current.querySelectorAll('a')]
      const index = items.indexOf(event.currentTarget.ownerDocument.activeElement)
      items[(index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus()
    }
  }
  return <div className="relative" onKeyDown={keyboard}>
    <button ref={trigger} type="button" aria-expanded={open} aria-controls="category-menu" onClick={() => setOpen(!open)}
      className="px-space-md py-space-sm rounded-xl font-label-lg hover:bg-[#E1BEE7]/40">Catálogo</button>
    {open && <nav id="category-menu" aria-label="Categorías del catálogo" ref={links}
      className="absolute z-50 top-full left-0 bg-surface-card border border-lavender-border rounded-xl shadow-lg p-3 w-72 max-w-[80vw] max-h-72 overflow-y-auto flex flex-col gap-3">
      {loading && <span>Cargando categorías...</span>}
      {error && <span>No se pudieron cargar las categorías.</span>}
      {categories.map((category) => <a key={category.id} href={'#' + category.anchor} onClick={close}
        className="break-words">{category.navigationLabel || category.name}</a>)}
    </nav>}
  </div>
}