import { LOGO_URL } from '../../config/brand'
import { usePublishedCategories } from '../../categories/context'
import CategoryMenu from './CategoryMenu'
import { useSiteContent } from '../../content/context'
import { buildWhatsAppUrl } from '../../config/siteConfig'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'



function Header() {
  const { brand, contact, history } = useSiteContent()
  const { categories, loading, error } = usePublishedCategories()
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  function closeMenu() {
    setOpen(false)
    trigger.current?.focus()
  }
  function handleKeyDown(event) {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      closeMenu()
    }
  }
  return (
    <header onKeyDown={handleKeyDown} className="sticky top-0 w-full z-50 bg-surface/95 backdrop-blur-xl border-b border-lavender-border/80 shadow-[0_2px_12px_rgba(225,190,231,0.25)]">
      <div className="min-h-20 w-full px-margin-mobile md:px-margin py-3 flex flex-wrap items-center justify-between gap-2">
        <a className="flex items-center gap-2 min-w-0 flex-1 lg:flex-initial group" href="#">
          <img
            src={LOGO_URL}
            alt={brand.logoAlt}
            className="h-9 sm:h-12 w-9 sm:w-12 object-contain shrink-0 drop-shadow-sm transition-transform duration-300 group-hover:scale-105"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-headline-md text-headline-md break-words text-plum-deep tracking-tight font-serif group-hover:text-plum-primary transition-colors leading-none">
              {brand.name}
            </span>
            <span className="font-label-sm text-label-sm uppercase tracking-widest text-plum-primary flex items-center gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E1BEE7] inline-block"></span>
              <span className="hidden sm:inline">{brand.tagline}</span>
            </span>
          </div>
        </a>

        <nav className="hidden lg:flex flex-wrap items-center gap-2 min-w-0 p-1.5 rounded-2xl bg-lavender-subtle/80 border border-lavender-border">
          <a
            className="transition-all duration-200 bg-[#E1BEE7] text-plum-deep font-semibold shadow-sm font-label-lg text-label-lg rounded-xl px-space-md py-space-sm"
            href="#"
            aria-current="page"
          >
            {brand.homeLabel}
          </a>
          <CategoryMenu />
          <Link to="/recetas" className="px-3 py-2 rounded-xl hover:bg-[#E1BEE7]/40">Libro de recetas</Link>
          {history.enabled && <a
            className="px-space-md py-space-sm rounded-xl font-label-lg text-label-lg text-ink-muted hover:bg-[#E1BEE7]/40 hover:text-plum-deep transition-all duration-200"
            href="#filosofia"
          >
            {brand.historyLabel}
          </a>}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button ref={trigger} type="button" aria-expanded={open} aria-controls="mobile-navigation" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setOpen(!open)} className="lg:hidden px-2 py-2 border border-lavender-border rounded-xl">Menú</button>
          <a
            className="hidden sm:inline-flex items-center justify-center gap-2 px-space-lg py-2.5 rounded-xl bg-[#E1BEE7] text-plum-deep font-label-md text-label-md font-bold hover:bg-[#d8a8e0] border border-lavender-border transition-all duration-200 shadow-[0_4px_14px_rgba(225,190,231,0.5)]"
            href={buildWhatsAppUrl(contact)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="material-symbols-outlined text-[18px] text-plum-primary">chat</span>
            {brand.whatsappLabel}
          </a>
          <Link to="/admin" aria-label="Administración" className="w-9 h-9 rounded-full bg-[#E1BEE7] border border-lavender-border flex items-center justify-center text-plum-deep shadow-sm">
            <span className="material-symbols-outlined text-plum-deep text-[20px]">person</span>
          </Link>
        </div>
      </div>
      {open && <nav id="mobile-navigation" aria-label="Navegación móvil" className="lg:hidden flex flex-col gap-2 px-margin-mobile pb-4 bg-surface">
        <a href="#" onClick={closeMenu}>{brand.homeLabel}</a>
        <Link to="/recetas" onClick={closeMenu}>Libro de recetas</Link>
        <div className="max-h-64 overflow-y-auto flex flex-col gap-3" aria-label="Categorías del catálogo">
          <span className="font-bold">Catálogo</span>
          {loading && <span>Cargando categorías...</span>}
          {error && <span>No se pudieron cargar las categorías.</span>}
          {categories.map((category) => <a key={category.id} href={'#' + category.anchor} onClick={closeMenu}>{category.navigationLabel || category.name}</a>)}
        </div>
        {history.enabled && <a href="#filosofia" onClick={closeMenu}>{brand.historyLabel}</a>}
        <a href={buildWhatsAppUrl(contact)} target="_blank" rel="noopener noreferrer" onClick={closeMenu}>{brand.whatsappLabel}</a>
      </nav>}
    </header>
  )
}

export default Header
