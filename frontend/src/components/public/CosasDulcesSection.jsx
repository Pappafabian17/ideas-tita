import { useProducts } from '../../hooks/useProducts'
import CosaDulceCard from './CosaDulceCard'

function CosasDulcesSection({ category }) {
  const text = category
  const { products, loading, error, retry } = useProducts(category.id)

  return (
    <section className="w-full bg-vanilla-cream py-space-xxl border-y border-lavender-border/70" id="cosas-dulces">
      <div className="max-w-7xl mx-auto px-margin-mobile md:px-margin">
        <div className="text-center max-w-2xl mx-auto mb-space-xl">
          <span className="inline-block font-label-sm text-label-sm uppercase tracking-widest text-plum-deep bg-[#E1BEE7] px-3.5 py-1 rounded-full border border-lavender-border font-bold">
            {text.eyebrow}
          </span>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-ink-dark mt-space-sm font-serif">
            {text.name}
          </h2>
          <p className="font-body-md text-body-md text-ink-muted mt-space-xs">
            {text.description}
          </p>
        </div>

        {text.note && <p className="text-center mb-4">{text.note}</p>}
        {loading && <p role="status">Cargando cosas dulces...</p>}
        {error && <div role="alert"><p>No pudimos cargar las cosas dulces. Revisá tu conexión.</p><button onClick={retry} className="px-4 py-2 border rounded-xl">Reintentar</button></div>}
        {!loading && !error && products.length === 0 && (
          <p className="font-body-sm text-body-sm text-ink-muted text-center py-space-xl">
            {text.emptyText}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
          {products.map((product) => (
            <CosaDulceCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  )
}

export default CosasDulcesSection
