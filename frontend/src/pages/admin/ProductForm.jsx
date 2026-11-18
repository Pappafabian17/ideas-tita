import { useEffect, useState } from 'react'
import { apiClient, resolveProductImage } from '../../api/client'
import { Link } from 'react-router-dom'
import { useCategoryList } from '../../categories/useCategoryList'
import ImagePicker from './ImagePicker'

const emptyForm = {
  name: '',
  description: '',
  category: '',
  price: '',
  badge: '',
  tags: '',
  presentation: '',
}

function ProductForm({ product, onSaved, onCancel }) {
  const categoryState = useCategoryList()
  const [form, setForm] = useState(
    product
      ? {
          name: product.name,
          description: product.description || '',
          category: product.category,
          price: product.price,
          badge: product.badge || '',
          tags: (product.tags || []).join(', '),
          presentation: product.presentation || '',
        }
      : emptyForm
  )
  const [image, setImage] = useState(null)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [savedProduct, setSavedProduct] = useState(null)
  const [fieldErrors, setFieldErrors] = useState([])
  const [uncertain, setUncertain] = useState(false)
  const selectedCategory = form.category || (!product ? categoryState.categories[0]?.id || '' : '')
  const categoryValid = categoryState.categories.some((category) => category.id === selectedCategory)
  const currentProduct = savedProduct || product

  useEffect(() => {
    if (image?.url) return () => URL.revokeObjectURL(image.url)
  }, [image])

  function selectImage(file) {
    setImage(file ? { file, url: URL.createObjectURL?.(file) } : null)
  }

  function handleChange(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (categoryState.loading || categoryState.error || !categoryValid) return
    setError(null)
    setFieldErrors([])
    setSubmitting(true)
    let dataSaved = false
    try {
      const payload = {
        name: form.name,
        description: form.description || null,
        category: selectedCategory,
        price: parseFloat(form.price),
        badge: form.badge || null,
        tags: form.tags
          ? form.tags.split(',').map((t) => t.trim()).filter(Boolean)
          : null,
        presentation: form.presentation || null,
      }

      let saved
      const existing = savedProduct || product
      if (existing) {
        saved = await apiClient.put(`/api/products/${existing.id}`, payload)
      } else {
        saved = await apiClient.post('/api/products/', payload)
      }
      setSavedProduct(saved)
      dataSaved = true

      if (image) {
        const formData = new FormData()
        formData.append('file', image.file)
        saved = await apiClient.post(`/api/products/${saved.id}/image`, formData, { isFormData: true })
      }

      onSaved(saved)
    } catch (err) {
      if (!product && !savedProduct && !dataSaved && (!err.status || err.status >= 500)) {
        setUncertain(true)
        setError('No pudimos confirmar si el producto se creó. Volvé al listado y revisalo antes de crear otro.')
      } else {
        setError(dataSaved ? `Los datos del producto se guardaron, pero la imagen no. ${err.message}` : err.message)
      }
      setFieldErrors(err.fieldErrors || [])
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="admin-card admin-form">
      <h2 className="font-headline-sm text-headline-sm text-plum-deep font-serif">
        {product || savedProduct ? 'Editar producto' : 'Nuevo producto'}
      </h2>

      <label>
        Nombre
        <input
          required
          value={form.name}
          onChange={handleChange('name')}
        />
      </label>

      <label>
        Descripción (opcional)
        <textarea
          value={form.description}
          rows={3}
          onChange={handleChange('description')}
        />
      </label>

      <div className="admin-field-grid">
        <label>
          Categoría
          <select required disabled={categoryState.loading || !!categoryState.error}
            value={selectedCategory} onChange={handleChange('category')}>
            <option value="">Seleccioná una categoría</option>
            {categoryState.categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label>
          Precio
          <input required type="number" inputMode="decimal" step="0.01" min="0"
            value={form.price} onChange={handleChange('price')} />
        </label>
      </div>

      {categoryState.loading && <p role="status">Cargando categorías...</p>}
      {categoryState.error && <div role="alert"><p>No pudimos cargar las categorías. Tus campos se conservan.</p><button type="button" onClick={categoryState.retry}>Reintentar categorías</button></div>}
      {!categoryState.loading && !categoryState.error && !categoryValid && <p role="status">Elegí una categoría guardada. <Link to="/admin/categorias" className="underline">Administrar categorías</Link></p>}

      <ImagePicker label="Imagen" file={image?.file} onChange={selectImage}
        photo={image ? image.url : currentProduct && resolveProductImage(currentProduct)}
        disabled={submitting} />

      <details className="admin-details">
        <summary>Detalles opcionales</summary>
        <div className="admin-form">
          <label>
            Distintivo
            <input value={form.badge} onChange={handleChange('badge')} placeholder="Ej. El favorito" />
          </label>
          <label>
            Etiquetas (separadas por comas)
            <input value={form.tags} onChange={handleChange('tags')} placeholder="Ej. Cítrico, glaseado" />
          </label>
          <label>
            Presentación
            <input value={form.presentation} onChange={handleChange('presentation')} placeholder="Ej. Caja x6" />
          </label>
        </div>
      </details>

      {error && <p role="alert" className="font-body-sm text-body-sm text-red-700">{error}</p>}
      {fieldErrors.map(({ field, message }) => <p key={field} role="status">{field === 'name' ? 'Nombre' : field === 'price' ? 'Precio' : 'Dato'}: {message}</p>)}
      {savedProduct && error && <p role="status">El producto ya existe. Podés corregir la imagen y guardar nuevamente o volver al listado.</p>}

      <div className="admin-actions">
        <button
          type="submit"
          disabled={submitting || uncertain || categoryState.loading || !!categoryState.error || !categoryValid}
          className="admin-button admin-primary"
        >
          {submitting ? 'Guardando...' : 'Guardar'}
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={() => onCancel(savedProduct)}
          className="admin-button"
        >
          {savedProduct || uncertain ? 'Volver al listado' : 'Cancelar'}
        </button>
      </div>
    </form>
  )
}

export default ProductForm
