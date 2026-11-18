import { useSiteContent } from '../../content/context'
import { resolveImageUrl } from '../../api/client'
import { buildWhatsAppUrl, buildProductOrderMessage } from '../../config/siteConfig'
import { formatPrice } from '../../utils/format'

function CosaDulceCard({ product }) {
  const { contact, brand } = useSiteContent()
  const image = resolveImageUrl(product.image_url)
  return (
    <div className="bg-surface-card rounded-2xl p-space-md shadow-md hover:shadow-xl transition-all duration-300 flex flex-col border border-lavender-border group">
      <div className="relative aspect-video w-full rounded-xl overflow-hidden mb-space-md bg-surface-container-low">
        {image && (
          <img
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            src={image}
          />
        )}
      </div>
      <div className="flex items-baseline justify-between mb-space-xs">
        <h3 className="font-headline-sm text-headline-sm text-plum-deep font-serif">{product.name}</h3>
        <span className="font-label-md text-label-md text-crust-gold font-bold">
          {product.presentation ? `${product.presentation} ` : ''}
          {formatPrice(product.price)}
        </span>
      </div>
      <p className="font-body-sm text-body-sm text-ink-muted leading-relaxed flex-1">{product.description}</p>
      <div className="mt-space-md pt-space-sm">
        <a
          className="text-plum-deep font-bold hover:text-plum-primary font-label-md text-label-md inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E1BEE7]/40 hover:bg-[#E1BEE7] transition-all"
          href={buildWhatsAppUrl(contact, buildProductOrderMessage(contact, product.name))}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>{brand.productButton}</span>
          <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">
            arrow_forward
          </span>
        </a>
      </div>
    </div>
  )
}

export default CosaDulceCard
