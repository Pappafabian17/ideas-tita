// Helpers puros. Los contactos y mensajes publicados llegan desde la API.
export function buildWhatsAppUrl(contact, message = contact.generalMessage) {
  return 'https://wa.me/' + contact.whatsappNumber + (message ? '?text=' + encodeURIComponent(message) : '')
}

export function buildProductOrderMessage(contact, productName) {
  return contact.productMessage.replace('{producto}', () => productName)
}