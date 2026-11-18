import { useEffect, useState } from 'react'
import { apiClient, resolveProductImage } from '../../api/client'
import { formatPrice } from '../../utils/format'
import ProductForm from './ProductForm'
import { useCategoryList } from '../../categories/useCategoryList'

function AdminProducts() {
  const categoryState = useCategoryList()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editingProduct, setEditingProduct] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [notice, setNotice] = useState('')

  function loadProducts() {
    apiClient
      .get('/api/products/')
      .then((items) => { setProducts(items); setError(null) })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadProducts()
  }, [])

  function handleNew() {
    setNotice('')
    setEditingProduct(null)
    setShowForm(true)
  }

  function handleEdit(product) {
    setNotice('')
    setEditingProduct(product)
    setShowForm(true)
  }

  function handleSaved() {
    setNotice('Producto guardado.')
    setShowForm(false)
    setEditingProduct(null)
    loadProducts()
  }

  function handleCancel(saved) {
    setShowForm(false)
    setEditingProduct(null)
    if (saved) setNotice('Los datos del producto quedaron guardados. Revisá su imagen antes de continuar.')
    loadProducts()
  }

  async function handleDelete(product) {
    if (!window.confirm(`¿Eliminar "${product.name}"? Esta acción no se puede deshacer.`)) return
    try {
      await apiClient.delete(`/api/products/${product.id}`)
      loadProducts()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className="admin-page">
      <div className="admin-page-heading">
        <h1>Productos</h1>
        {!showForm && (
          <button
            onClick={handleNew}
            className="admin-button admin-primary"
          >
            + Nuevo producto
          </button>
        )}
      </div>

      {error && <p className="font-body-sm text-body-sm text-red-700 mb-space-md">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {categoryState.error && <div role="alert">No pudimos cargar los nombres de categorías. <button onClick={categoryState.retry}>Reintentar categorías</button></div>}

      {showForm && (
        <div className="mb-space-lg">
          <ProductForm key={editingProduct?.id || 'new'} product={editingProduct} onSaved={handleSaved} onCancel={handleCancel} />
        </div>
      )}

      {!showForm && loading && <p role="status">Cargando productos...</p>}

      {!showForm && !loading && !error && products.length === 0 && (
        <p className="admin-empty">Todavía no hay productos cargados.</p>
      )}

      {!showForm && <div className="flex flex-col gap-space-sm">
        {products.map((product) => {
          const image = resolveProductImage(product)
          return (
            <div
              key={product.id}
              className="admin-row"
            >
              <div className="w-16 h-16 rounded-xl bg-surface-container-low overflow-hidden flex-shrink-0">
                {image && <img src={image} alt={product.name} className="w-full h-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-space-sm">
                  <span className="font-headline-sm text-headline-sm text-plum-deep font-serif">{product.name}</span>
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-ink-muted bg-lavender-subtle px-2 py-0.5 rounded-full">
                    {categoryState.categories.find((category) => category.id === product.category)?.name || 'Categoría no disponible'}
                  </span>
                </div>
                <span className="font-label-md text-label-md text-crust-gold font-bold">
                  {formatPrice(product.price)}
                </span>
              </div>
              <button
                onClick={() => handleEdit(product)}
                className="admin-button"
              >
                Editar
              </button>
              <button
                onClick={() => handleDelete(product)}
                className="admin-button admin-danger"
              >
                Eliminar
              </button>
            </div>
          )
        })}
      </div>}
    </main>
  )
}

export default AdminProducts
