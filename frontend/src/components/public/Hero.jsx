import { useSiteContent } from '../../content/context'
import { buildWhatsAppUrl } from '../../config/siteConfig'

const HERO_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida/AEtjO1Xdle6OR3EsLET8uY2hh4LZder4PZlFL7tc-j5nNna_ysgcvE1YzBwWXj1Rva9wBut7e_aeMmrnqQFEssugVzUy-Rt58CNY8R344yfCpU_pjKBlGQ1UGQXwdQXkTS0Ckx80R9B6si-HaWYTUlUkfAT1_9__XB1NMdGXy2S0S3GTcw26ktIp8vRIVt0PIHaOGNp0zvSCgQWfihjyhkYMa11pa7qhMBrdAxPtCJsDyU2q_N8C2E_tn86bNFCW'

function Hero() {
  const { hero: text, contact } = useSiteContent()
  return (
    <section className="relative w-full px-margin-mobile md:px-margin pt-space-xl pb-space-xxl bg-gradient-to-b from-lavender-subtle/50 via-surface to-surface">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter items-center">
        <div className="lg:col-span-6 flex flex-col items-start space-y-space-md z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E1BEE7]/70 border border-lavender-border text-plum-deep shadow-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-plum-deep animate-pulse"></span>
            <span className="font-label-sm text-label-sm text-plum-deep font-bold uppercase tracking-widest">
              {text.eyebrow}
            </span>
          </div>
          <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg text-ink-dark leading-tight tracking-tight">
            {text.titleBefore}{text.titleBefore && text.titleEmphasis ? ' ' : ''}
            <span className="italic font-normal text-plum-primary underline decoration-[#E1BEE7] decoration-wavy underline-offset-8">{text.titleEmphasis}</span>
            {text.titleAfter && !/^[,.;:!?]/.test(text.titleAfter) ? ' ' : ''}{text.titleAfter}
          </h1>
          <p className="font-body-lg text-body-lg text-ink-muted max-w-xl">
            {text.description}
          </p>
          <div className="pt-space-sm flex flex-wrap items-center gap-space-md w-full sm:w-auto">
            <a
              className="inline-flex items-center justify-center px-space-lg py-3 rounded-xl bg-[#E1BEE7] text-plum-deep font-bold font-label-lg text-label-lg shadow-[0_4px_16px_rgba(225,190,231,0.6)] hover:bg-[#d8a8e0] hover:shadow-xl border border-lavender-border transition-all duration-300 group"
              href="#carta-budines"
            >
              <span>{text.catalogButton}</span>
              <span className="material-symbols-outlined ml-2 text-[18px] group-hover:translate-x-1 transition-transform text-plum-deep">
                arrow_forward
              </span>
            </a>
            <a
              className="inline-flex items-center justify-center px-space-lg py-3 rounded-xl bg-surface-card text-plum-deep font-label-lg text-label-lg shadow-sm border border-lavender-border hover:bg-[#E1BEE7]/30 transition-all duration-300"
              href={buildWhatsAppUrl(contact)}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span className="material-symbols-outlined mr-2 text-[20px] text-plum-primary">chat</span>
              {text.whatsappButton}
            </a>
          </div>
          {text.testimonialEnabled && <div className="pt-space-md flex items-center gap-space-lg">
            <div className="flex items-center gap-space-xs text-crust-gold">
              {[...Array(5)].map((_, i) => (
                <span key={i} className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  star
                </span>
              ))}
            </div>
            <p className="font-body-sm text-body-sm text-ink-muted italic">
              {text.testimonial}
            </p>
          </div>}
        </div>

        <div className="lg:col-span-6 relative mt-space-lg lg:mt-0">
          <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-surface-card p-2 border-2 border-lavender-border">
            <div className="relative overflow-hidden rounded-xl aspect-[4/3] w-full">
              <img
                alt={text.imageAlt}
                className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-700 ease-out"
                src={HERO_IMAGE_URL}
              />
              <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E1BEE7]/95 text-plum-deep backdrop-blur border border-lavender-border shadow-md">
                <span className="material-symbols-outlined text-plum-deep text-[18px]">bakery_dining</span>
                <span className="font-label-sm text-label-sm text-plum-deep font-bold uppercase tracking-wider">
                  {text.imageBadge}
                </span>
              </div>
              <div className="absolute bottom-4 right-4 bg-plum-deep/90 backdrop-blur text-surface-bright px-3.5 py-1.5 rounded-xl border border-[#E1BEE7]/40 shadow-md">
                <span className="font-label-sm text-label-sm uppercase tracking-widest text-[#E1BEE7] font-semibold">
                  {text.imageCaption}
                </span>
              </div>
            </div>
          </div>
          <div className="hidden sm:flex absolute -bottom-6 -left-6 bg-surface-card p-space-md rounded-2xl shadow-xl items-center gap-space-sm max-w-xs border border-lavender-border">
            <div className="w-12 h-12 rounded-full bg-[#E1BEE7] border border-lavender-border flex items-center justify-center flex-shrink-0 text-plum-deep">
              <span className="material-symbols-outlined text-[24px]">timer</span>
            </div>
            <div>
              <span className="font-label-md text-label-md text-plum-deep font-bold block">{text.bakingTitle}</span>
              <span className="font-body-sm text-body-sm text-ink-muted">{text.bakingDescription}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
