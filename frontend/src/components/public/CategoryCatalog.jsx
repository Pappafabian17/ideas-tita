import { usePublishedCategories } from '../../categories/context'
import BudinesSection from './BudinesSection'
import CosasDulcesSection from './CosasDulcesSection'
import CategorySection from './CategorySection'

export default function CategoryCatalog() {
  const { categories, loading, error, retry } = usePublishedCategories()
  if (loading) return <p role="status" className="p-6">Cargando categorías...</p>
  if (error) return <div role="alert" className="p-6"><p>No pudimos cargar las categorías. Reintentá en unos momentos.</p><button onClick={retry}>Reintentar categorías</button></div>
  if (!categories.length) return <p className="p-6">Todavía no hay categorías disponibles.</p>
  return categories.map((category) => category.id === 'budin' ? <BudinesSection key={category.id} category={category} />
    : category.id === 'cosa-dulce' ? <CosasDulcesSection key={category.id} category={category} />
      : <CategorySection key={category.id} category={category} />)
}