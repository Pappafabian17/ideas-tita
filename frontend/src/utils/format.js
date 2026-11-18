export function formatPrice(price) {
  return `$${Math.round(price).toLocaleString('es-AR')}`
}
