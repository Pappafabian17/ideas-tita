import { useProducts } from '../../hooks/useProducts'
import BudinCard from './BudinCard'

function BudinesSection({ category }) {
  const text = category
  const { products, loading, error, retry } = useProducts(category.id)

  return (
    <section className="w-full px-margin-mobile md:px-margin py-space-xxl bg-surface" id="carta-budines">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-space-xl">
          <div>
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
          {text.note && <div className="mt-space-md md:mt-0 inline-flex items-center gap-2 text-plum-deep font-body-sm bg-lavender-subtle px-4 py-2 rounded-xl border border-lavender-border">
            <span className="material-symbols-outlined text-plum-primary text-[18px]">verified</span>
            <span>{text.note}</span>
          </div>}
        </div>

        {loading && <p role="status">Cargando budines...</p>}
        {error && <div role="alert"><p>No pudimos cargar los budines. Revisá tu conexión.</p><button onClick={retry} className="px-4 py-2 border rounded-xl">Reintentar</button></div>}
        {!loading && !error && products.length === 0 && (
          <p className="font-body-sm text-body-sm text-ink-muted text-center py-space-xl">
            {text.emptyText}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter">
          {products.map((product) => (
            <BudinCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  )
}

export default BudinesSection
