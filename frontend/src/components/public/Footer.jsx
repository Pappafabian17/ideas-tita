import { useSiteContent } from '../../content/context'

function Footer() {
  const { footer: text, brand, contact } = useSiteContent()
  return (
    <footer className="w-full bg-vanilla-cream py-space-xxl border-t border-lavender-border shadow-[0_1px_8px_rgba(74,21,53,0.03)]">
      <div className="w-full px-margin-mobile md:px-margin">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter mb-space-xl">
          <div className="flex flex-col gap-space-sm">
            <span className="font-headline-sm text-headline-sm text-plum-deep font-serif">{brand.name}</span>
            <p className="font-body-sm text-body-sm text-ink-muted leading-relaxed">
              {text.description}
            </p>
            <div className="inline-flex items-center gap-space-xs mt-space-sm">
              <span className="material-symbols-outlined text-plum-primary text-[18px]">favorite</span>
              <span className="font-label-sm text-label-sm text-plum-deep uppercase tracking-wider font-semibold">
                {text.motto}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-space-sm">
            <span className="font-label-lg text-label-lg text-plum-deep font-bold">{text.deliveryTitle}</span>
            <p className="font-body-sm text-body-sm text-ink-muted leading-relaxed">
              {text.deliveryDescription}
            </p>
            <span className="font-label-md text-label-md text-crust-gold font-semibold">
              {text.deliveryNote}
            </span>
          </div>

          <div className="flex flex-col gap-space-sm">
            <span className="font-label-lg text-label-lg text-plum-deep font-bold">{text.contactTitle}</span>
            <p className="font-body-sm text-body-sm text-ink-muted">{contact.hours}</p>
            <p className="font-body-sm text-body-sm text-ink-muted">WhatsApp: {'+' + contact.whatsappNumber}</p>
            {contact.email && <p className="font-body-sm text-body-sm text-ink-muted">{contact.email}</p>}
          </div>

          <div className="flex flex-col gap-space-sm">
            <span className="font-label-lg text-label-lg text-plum-deep font-bold">{text.sealTitle}</span>
            <div className="p-space-md rounded-2xl bg-[#E1BEE7]/40 border border-lavender-border flex flex-col gap-space-xs">
              <span className="font-headline-sm text-headline-sm text-plum-deep font-serif italic">{text.sealHeading}</span>
              <p className="font-body-sm text-body-sm text-ink-muted">
                {text.sealDescription}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-space-lg flex flex-col sm:flex-row items-center justify-between gap-space-md text-center sm:text-left border-t border-lavender-border/80">
          <p className="font-body-sm text-body-sm text-ink-muted">
            © {new Date().getFullYear()} {brand.name} {text.copyright}
          </p>
          <div className="flex items-center gap-space-md">
            {contact.instagram && <span className="font-label-sm text-label-sm uppercase tracking-widest text-plum-deep bg-[#E1BEE7]/60 px-3 py-1 rounded-full border border-lavender-border font-bold">
              Instagram: {'@' + contact.instagram}
            </span>}
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
