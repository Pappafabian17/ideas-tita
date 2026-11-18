import { useProducts } from '../../hooks/useProducts'
import BudinCard from './BudinCard'

export default function CategorySection({ category }) {
  const { products, loading, error, retry } = useProducts(category.id)
  return <section id={category.anchor} className="w-full break-words px-margin-mobile md:px-margin py-space-xxl bg-surface">
    <div className="max-w-7xl mx-auto">
      {category.eyebrow && <span className="font-label-sm uppercase tracking-widest text-plum-deep">{category.eyebrow}</span>}
      <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg mt-2">{category.name}</h2>
      {category.description && <p className="mt-3 text-ink-muted">{category.description}</p>}
      {category.note && <p className="mt-2 text-sm text-ink-muted">{category.note}</p>}
      {loading && <p role="status">Cargando productos...</p>}
      {error && <div role="alert"><p>No pudimos cargar esta categoría. Revisá tu conexión.</p><button onClick={retry}>Reintentar</button></div>}
      {!loading && !error && products.length === 0 && <p className="py-6">{category.emptyText}</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter mt-6">
        {products.map((product) => <BudinCard key={product.id} product={product} />)}
      </div>
    </div>
  </section>
}
