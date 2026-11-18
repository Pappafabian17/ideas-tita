import { useSiteContent } from '../../content/context'
import { resolveImageUrl } from '../../api/client'
import { buildWhatsAppUrl, buildProductOrderMessage } from '../../config/siteConfig'
import { formatPrice } from '../../utils/format'

function BudinCard({ product }) {
  const { contact, brand } = useSiteContent()
  const image = resolveImageUrl(product.image_url)
  return (
    <div className="bg-surface-card rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 flex flex-col border border-lavender-border group">
      <div className="relative aspect-square w-full overflow-hidden bg-surface-container-low">
        {image && (
          <img
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            src={image}
          />
        )}
        {product.badge && (
          <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#E1BEE7] text-plum-deep border border-lavender-border shadow-md font-label-sm text-label-sm font-bold uppercase tracking-wider">
            {product.badge}
          </span>
        )}
      </div>
      <div className="p-space-md flex-1 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
            <h3 className="flex-1 min-w-0 break-words font-headline-sm text-headline-sm text-plum-deep font-serif">{product.name}</h3>
            <span className="shrink-0 whitespace-nowrap font-label-lg text-label-lg text-crust-gold font-bold">{formatPrice(product.price)}</span>
          </div>
          {product.presentation && <p className="text-sm text-ink-muted">{product.presentation}</p>}
          <p className="break-words font-body-sm text-body-sm text-ink-muted mt-space-xs leading-relaxed">{product.description}</p>
          {product.tags?.length > 0 && (
            <div className="mt-space-sm flex flex-wrap gap-1.5">
              {product.tags.map((tag, i) => (
                <span
                  key={tag}
                  className={
                    i === 0
                      ? 'px-2.5 py-1 rounded-full bg-vanilla-cream text-ink-muted border border-lavender-border/80 font-label-sm text-[10px]'
                      : 'px-2.5 py-1 rounded-full bg-[#E1BEE7]/50 text-plum-deep border border-lavender-border font-label-sm text-[10px] font-semibold'
                  }
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="pt-space-md mt-space-md">
          <a
            className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-xl bg-[#E1BEE7] text-plum-deep font-label-md text-label-md font-bold hover:bg-[#d8a8e0] border border-lavender-border transition-all duration-200 shadow-sm"
            href={buildWhatsAppUrl(contact, buildProductOrderMessage(contact, product.name))}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>{brand.productButton}</span>
            <span className="material-symbols-outlined ml-1.5 text-[16px] text-plum-deep">shopping_bag</span>
          </a>
        </div>
      </div>
    </div>
  )
}

export default BudinCard
